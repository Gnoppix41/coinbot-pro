import dotenv from 'dotenv';
dotenv.config();

import { BinanceWebSocketClient } from './exchanges/binance/BinanceWebSocketClient';
import { BinanceRestClient } from './exchanges/binance/BinanceRestClient';
import { BinanceTradeWS } from './exchanges/binance/BinanceTradeWS';
import { BinanceOrderBook } from './exchanges/binance/BinanceOrderBook';
import { OpportunityFinder } from './arbitrage/OpportunityFinder';
import { TradeExecutor } from './arbitrage/TradeExecutor';
import { fetchUSDTSPairs, fetchSymbolMap } from './utils/symbolFetcher';
import { generateCycles } from './arbitrage/cycleGenerator';
import { buildCycleGraph } from './arbitrage/cycleGraph';
import { config, loadUserConfig, updateConfigFromUser } from './config';
import { AdvancedRiskManager } from './risk/AdvancedRiskManager';
import { DashboardServer } from './dashboard/server';
import { ArbitrageCycle } from './models/Cycle';
import { logger, tradeLogger } from './utils/logger';
import { TelegramNotifier } from './monitoring/TelegramNotifier';
import { PerformanceMonitor } from './utils/performance';
import { DatabaseService } from './database/DatabaseService';
import { PrometheusExporter } from './monitoring/PrometheusExporter';
import { IntelligentSizing } from './trading/IntelligentSizing';
import { OpportunityPredictor } from './ml/OpportunityPredictor';
import { ExchangeFactory } from './exchanges/ExchangeFactory';
import { IExchange } from './exchanges/IExchange';
import { generateCrossExchangeCycles } from './arbitrage/CrossExchangeCycleGenerator';

(async () => {
  const userConfig = await loadUserConfig();
  updateConfigFromUser(userConfig);

  console.log("🚀 Üçgen arbitraj botu başlıyor...");
  console.log(`📌 Mod: ${config.binance.tradeMode}`);
  console.log(`🎯 Risk Profili: ${userConfig.profile.toUpperCase()}`);
  console.log(`💰 Maksimum işlem: ${config.trading.maxTradeAmountUSDT} USDT`);
  console.log(`📈 Minimum kâr oranı: ${config.trading.minProfitRatio * 100}%`);
  console.log(`🪙 Taranacak coin sayısı: ${userConfig.symbolCount}`);

  if (!config.binance.apiKey || !config.binance.apiSecret) {
    console.error('❌ Binance API anahtarları eksik! .env dosyasını kontrol edin.');
    process.exit(1);
  }

  try {
    await DatabaseService.initialize();
  } catch (dbErr) {
    logger.error('Veritabanı başlatma hatası', { error: (dbErr as Error).message });
    console.warn('⚠️ Veritabanı olmadan devam ediliyor (işlemler kaydedilmeyecek)');
  }

  logger.info('Bot başlatılıyor', {
    profile: userConfig.profile,
    maxTrade: config.trading.maxTradeAmountUSDT,
    minProfit: config.trading.minProfitRatio,
    symbolCount: userConfig.symbolCount
  });

  const telegram = new TelegramNotifier();
  await telegram.sendBotStart();

  const riskManager = new AdvancedRiskManager(
    config.trading.maxDailyLossUSDT,
    config.trading.maxDailyTradeCount
  );

  const perf = new PerformanceMonitor();
  const dashboard = new DashboardServer(3000);
  dashboard.start();
  const prometheus = new PrometheusExporter(9090);
  const predictor = new OpportunityPredictor();

  const exchanges: IExchange[] = [];
  let krakenExchange: IExchange | null = null;

  const binanceExchange = ExchangeFactory.create('binance', {
    apiKey: config.binance.apiKey,
    apiSecret: config.binance.apiSecret,
    testnet: config.binance.tradeMode === 'TESTNET'
  });
  exchanges.push(binanceExchange);
  await binanceExchange.connect();
  console.log(`✅ ${binanceExchange.getName()} bağlantısı kuruldu`);

  if (process.env.KRAKEN_API_KEY && process.env.KRAKEN_API_SECRET) {
    krakenExchange = ExchangeFactory.create('kraken', {
      apiKey: process.env.KRAKEN_API_KEY,
      apiSecret: process.env.KRAKEN_API_SECRET,
      testnet: false
    });
    exchanges.push(krakenExchange);
    await krakenExchange.connect();
    console.log(`✅ ${krakenExchange.getName()} bağlantısı kuruldu`);
  } else {
    console.log('⚠️ Kraken API anahtarları eksik, sadece Binance kullanılacak');
  }

  let selectedSymbols: string[] = [];
  let cycles: ArbitrageCycle[] = [];
  let cycleGraph: Map<string, Set<number>> = new Map();
  let lastChangedSymbols = new Set<string>();
  let throttleTimer: NodeJS.Timeout | null = null;
  const CHANGE_COLLECT_MS = 100;

  const restClient = new BinanceRestClient();
  const wsClient = new BinanceWebSocketClient(config.binance.wsStreamUrl);
  const orderBooks = new Map<string, BinanceOrderBook>();

  const apiKey = config.binance.apiKey;
  const apiSecret = config.binance.apiSecret;
  let tradeExecutor: TradeExecutor | null = null;
  let tradeWS: BinanceTradeWS | null = null;

  setInterval(async () => {
    const report = perf.getReport();
    try {
      await DatabaseService.savePerformanceMetric({
        avgCycleScanMs: parseFloat(report.avgCycleScanMs),
        avgDepthProcessMs: parseFloat(report.avgDepthProcessMs),
        avgTradeExecMs: parseFloat(report.avgTradeExecMs),
        totalOpportunities: report.totalOpportunities,
        totalTrades: report.totalTrades
      });
    } catch (err) {
      logger.error('Performans metriği kaydedilemedi', { error: (err as Error).message });
    }
    prometheus.observeCycleScan(parseFloat(report.avgCycleScanMs));
  }, 5 * 60 * 1000);

  setInterval(async () => {
    const report = perf.getReport();
    const totalProfit = report.totalTrades * 0.01;
    await telegram.sendDailyReport(totalProfit, report.totalTrades, 0.5, 5);
  }, 24 * 60 * 60 * 1000);

  process.on('uncaughtException', (err) => {
    logger.error('Yakalanmamış hata', { error: err.message, stack: err.stack });
    telegram.sendErrorAlert('Uncaught Exception: ' + err.message);
  });
  process.on('unhandledRejection', (reason: any) => {
    logger.error('Yakalanmamış promise rejection', { reason: reason?.message || reason });
    telegram.sendErrorAlert('Unhandled Rejection: ' + (reason?.message || reason));
  });
  process.on('SIGINT', async () => {
    console.log('Bot kapatılıyor...');
    for (const ex of exchanges) ex.disconnect();
    await telegram.sendBotStop();
    prometheus.setBotStatus(false);
    process.exit(0);
  });

  async function init() {
    try {
      console.log('1. Adım: Sembol listesi alınıyor...');
      selectedSymbols = await fetchUSDTSPairs(userConfig.symbolCount, true);
      console.log(`2. Adım: ${selectedSymbols.length} sembol seçildi.`);

      console.log('3. Adım: Sembol haritası alınıyor...');
      const pairMap = await fetchSymbolMap();
      console.log(`4. Adım: ${pairMap.size} çift haritaya eklendi.`);

      console.log('5. Adım: Döngüler oluşturuluyor...');
      cycles = generateCycles(selectedSymbols, pairMap);
      console.log(`6. Adım: ${cycles.length} döngü oluşturuldu.`);

      if (exchanges.length > 1) {
        console.log('🔄 Çoklu borsa döngüleri oluşturuluyor...');
        const crossCycles = generateCrossExchangeCycles(exchanges, ['BTC', 'ETH', 'SOL', 'BNB', 'XRP']);
        cycles.push(...crossCycles);
        console.log(`➕ ${crossCycles.length} çoklu borsa döngüsü eklendi. Toplam: ${cycles.length}`);
      }

      console.log('7. Adım: Cycle graph oluşturuluyor...');
      cycleGraph = buildCycleGraph(cycles);

      console.log('8. Adım: Order book snapshotları alınıyor...');
      await initializeOrderBooks();
      console.log('9. Adım: Başlatma tamamlandı.');

      logger.info('Bot başlatıldı', { symbolCount: selectedSymbols.length, cycleCount: cycles.length });

      dashboard.setBotStartTime(new Date());
      dashboard.sendRiskProfile(userConfig.profile, config.trading.maxTradeAmountUSDT, config.trading.minProfitRatio, userConfig.symbolCount);
      dashboard.sendSymbolList(selectedSymbols);

      setInterval(refreshSymbolsAndCycles, 6 * 60 * 60 * 1000);
    } catch (err) {
      const error = err as Error;
      console.error('❌ Başlatma hatası:', error);
      logger.error('Başlatma hatası', { error: error.message, stack: error.stack });
      telegram.sendErrorAlert('Bot başlatma hatası: ' + error.message);
      process.exit(1);
    }
  }

  async function initializeOrderBooks() {
    for (const symbol of selectedSymbols) {
      if (!orderBooks.has(symbol)) {
        const snapshot = await restClient.getOrderBook(symbol, 100);
        const orderBook = new BinanceOrderBook(symbol);
        orderBook.loadSnapshot(snapshot);
        orderBooks.set(symbol, orderBook);
      }
    }
    const streams = selectedSymbols.map(sym => `${sym}@depth20@100ms`);
    wsClient.connect(streams);
  }

  async function refreshSymbolsAndCycles() {
    try {
      const newSymbols = await fetchUSDTSPairs(userConfig.symbolCount, true);
      if (JSON.stringify(newSymbols.sort()) !== JSON.stringify(selectedSymbols.sort())) {
        console.log('📊 Sembol listesi değişti, yeniden başlatılıyor...');
        selectedSymbols = newSymbols;
        const pairMap = await fetchSymbolMap();
        cycles = generateCycles(selectedSymbols, pairMap);
        if (exchanges.length > 1) {
          const crossCycles = generateCrossExchangeCycles(exchanges, ['BTC', 'ETH', 'SOL', 'BNB', 'XRP']);
          cycles.push(...crossCycles);
        }
        cycleGraph = buildCycleGraph(cycles);
        await refreshOrderBooks();
        wsClient.disconnect();
        const streams = selectedSymbols.map(sym => `${sym}@depth20@100ms`);
        wsClient.connect(streams);
        logger.info('Sembol listesi yenilendi', { newCount: selectedSymbols.length });
        dashboard.sendSymbolList(selectedSymbols);
      }
    } catch (err) {
      const error = err as Error;
      logger.error('Sembol yenileme hatası', { error: error.message });
      telegram.sendErrorAlert('Sembol yenileme hatası: ' + error.message);
    }
  }

  async function refreshOrderBooks() {
    for (const symbol of selectedSymbols) {
      if (!orderBooks.has(symbol)) {
        const snapshot = await restClient.getOrderBook(symbol, 100);
        const orderBook = new BinanceOrderBook(symbol);
        orderBook.loadSnapshot(snapshot);
        orderBooks.set(symbol, orderBook);
      }
    }
    for (const [sym] of orderBooks) {
      if (!selectedSymbols.includes(sym)) {
        orderBooks.delete(sym);
      }
    }
  }

  wsClient.on('depth', (depthData) => {
    const start = Date.now();
    const orderBook = orderBooks.get(depthData.symbol);
    if (orderBook) {
      orderBook.applyDelta({
        bids: depthData.bids,
        asks: depthData.asks
      });
      lastChangedSymbols.add(depthData.symbol);
      if (throttleTimer === null) {
        throttleTimer = setTimeout(() => {
          if (tradeExecutor) {
            const scanStart = Date.now();
            const finder = new OpportunityFinder(orderBooks, cycleGraph);
            const opportunities = finder.scanAffectedCyclesSimple(cycles, lastChangedSymbols, config.trading.minProfitRatio, config.trading.maxTradeAmountUSDT);
            perf.recordCycleScan(Date.now() - scanStart);
            perf.incrementOpportunities(opportunities.length);
            prometheus.observeCycleScan(Date.now() - scanStart);
            lastChangedSymbols.clear();

            if (opportunities.length > 0) {
              console.log(`🔔 Fırsat bulundu! ${opportunities.length} adet`);
              for (const opp of opportunities) {
                const profitUSDT = opp.profitRatio * config.trading.maxTradeAmountUSDT;
                const firstSymbol = opp.cycle.steps[0].symbol.toLowerCase();
                const ob = orderBooks.get(firstSymbol);
                const dynamicAmount = ob ? IntelligentSizing.calculateDynamicTradeAmount(ob, config.trading.maxTradeAmountUSDT) : config.trading.maxTradeAmountUSDT;
                const features = predictor.extractFeatures(orderBooks, opp.cycle);
                const prediction = predictor.predict(features);
                if (riskManager.canTrade(dynamicAmount, profitUSDT)) {
                  console.log(`${opp.cycle.name} -> Kâr: ${(opp.profitRatio * 100).toFixed(4)}%`);
                  dashboard.sendOpportunity({
                    cycleName: opp.cycle.name,
                    profitRatio: opp.profitRatio,
                    timestamp: Date.now()
                  });
                  logger.info('Fırsat bulundu', { cycle: opp.cycle.name, profitRatio: opp.profitRatio });
                  telegram.sendOpportunity(opp.cycle.name, opp.profitRatio);
                  prometheus.incOpportunities();

                  const tradeStart = Date.now();
                  tradeExecutor!.execute(opp.cycle, dynamicAmount, opp.stepsDetails)
                    .then(success => {
                      const latency = Date.now() - tradeStart;
                      perf.recordTradeExec(latency);
                      prometheus.observeTradeLatency(latency);
                      if (success) {
                        riskManager.updatePerformance(profitUSDT);
                        predictor.recordOutcome(features, profitUSDT);
                        riskManager.recordTrade(profitUSDT);
                        dashboard.sendTrade({
                          cycleName: opp.cycle.name,
                          success: true,
                          profitUSDT: profitUSDT,
                          timestamp: Date.now()
                        });
                        dashboard.sendRiskUpdate({
                          dailyLossUSDT: riskManager.getDailyLoss(),
                          tradeCount: riskManager.getTradeCount()
                        });
                        tradeLogger.info({
                          cycle: opp.cycle.name,
                          success: true,
                          profitUSDT: profitUSDT,
                          timestamp: new Date().toISOString()
                        });
                        telegram.sendTradeSuccess(opp.cycle.name, profitUSDT);
                        prometheus.incTrades();
                        prometheus.setProfit(profitUSDT);
                        console.log(`✅ ${opp.cycle.name} işlemi başarılı.`);
                      } else {
                        dashboard.sendTrade({
                          cycleName: opp.cycle.name,
                          success: false,
                          profitUSDT: 0,
                          timestamp: Date.now()
                        });
                        tradeLogger.info({
                          cycle: opp.cycle.name,
                          success: false,
                          profitUSDT: 0,
                          timestamp: new Date().toISOString()
                        });
                        telegram.sendTradeFailure(opp.cycle.name, 'Execution failed');
                        console.log(`❌ ${opp.cycle.name} işlemi başarısız.`);
                      }
                    })
                    .catch((err: Error) => {
                      logger.error('İşlem yürütme hatası', { error: err.message, cycle: opp.cycle.name });
                      telegram.sendErrorAlert('İşlem yürütme hatası: ' + err.message);
                    });
                } else {
                  console.log(`⚠️ Risk filtresi nedeniyle ${opp.cycle.name} işlemi yapılmadı.`);
                }
              }
            }
          }
          throttleTimer = null;
        }, CHANGE_COLLECT_MS);
      }
    }
    perf.recordDepthProcess(Date.now() - start);
  });

  wsClient.on('connected', async () => {
    dashboard.sendBotStatus('online');
    prometheus.setBotStatus(true);
    tradeWS = new BinanceTradeWS(apiKey, apiSecret);
    await tradeWS.connect();
    tradeExecutor = new TradeExecutor(restClient, tradeWS, orderBooks, apiKey, apiSecret, riskManager);
    logger.info('WebSocket bağlantıları aktif');
   
    if (krakenExchange) {
      const krakenBalance = await krakenExchange.getBalance('USDT');
      console.log(`🐙 Kraken bakiyesi: ${krakenBalance} USDT`);
    }

    try {
      const balance = await restClient.getUSDTBalance();
      dashboard.sendWalletBalance(balance);
      console.log(`💰 Cüzdan bakiyesi: ${balance} USDT`);
    } catch (err) {
      logger.error('İlk bakiye alınamadı', { error: (err as Error).message });
    }
  });

  wsClient.on('error', (err) => {
    console.error('❌ WebSocket hatası:', err);
    dashboard.sendBotStatus('offline');
    prometheus.setBotStatus(false);
    logger.error('WebSocket hatası', { error: err.message });
    telegram.sendErrorAlert('WebSocket hatası: ' + err.message);
  });

  setInterval(() => {
    const report = perf.getReport();
    console.log('📊 Performans Raporu:', report);
    logger.info('Performans raporu', report);
    dashboard.sendPerformanceReport(report);
  }, 5 * 60 * 1000);

  await init();
})().catch(console.error);