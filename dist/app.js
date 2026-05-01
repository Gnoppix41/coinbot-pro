"use strict";
// src/app.ts - Güncel tam kod (tüm iyileştirmeler entegre)
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const dotenv_1 = __importDefault(require("dotenv"));
dotenv_1.default.config();
const BinanceWebSocketClient_1 = require("./exchanges/binance/BinanceWebSocketClient");
const BinanceRestClient_1 = require("./exchanges/binance/BinanceRestClient");
const BinanceTradeWS_1 = require("./exchanges/binance/BinanceTradeWS");
const BinanceOrderBook_1 = require("./exchanges/binance/BinanceOrderBook");
const OpportunityFinder_1 = require("./arbitrage/OpportunityFinder");
const TradeExecutor_1 = require("./arbitrage/TradeExecutor");
const symbolFetcher_1 = require("./utils/symbolFetcher");
const cycleGenerator_1 = require("./arbitrage/cycleGenerator");
const cycleGraph_1 = require("./arbitrage/cycleGraph");
const config_1 = require("./config");
const AdvancedRiskManager_1 = require("./risk/AdvancedRiskManager");
const server_1 = require("./dashboard/server");
const logger_1 = require("./utils/logger");
const TelegramNotifier_1 = require("./monitoring/TelegramNotifier");
const performance_1 = require("./utils/performance");
const DatabaseService_1 = require("./database/DatabaseService");
const PrometheusExporter_1 = require("./monitoring/PrometheusExporter");
const IntelligentSizing_1 = require("./trading/IntelligentSizing");
const OpportunityPredictor_1 = require("./ml/OpportunityPredictor");
const ExchangeFactory_1 = require("./exchanges/ExchangeFactory");
const CrossExchangeCycleGenerator_1 = require("./arbitrage/CrossExchangeCycleGenerator");
(async () => {
    // Kullanıcı yapılandırmasını al
    const userConfig = await (0, config_1.loadUserConfig)();
    (0, config_1.updateConfigFromUser)(userConfig);
    console.log("🚀 Üçgen arbitraj botu başlıyor...");
    console.log(`📌 Mod: ${config_1.config.binance.tradeMode}`);
    console.log(`🎯 Risk Profili: ${userConfig.profile.toUpperCase()}`);
    console.log(`💰 Maksimum işlem: ${config_1.config.trading.maxTradeAmountUSDT} USDT`);
    console.log(`📈 Minimum kâr oranı: ${config_1.config.trading.minProfitRatio * 100}%`);
    console.log(`🪙 Taranacak coin sayısı: ${userConfig.symbolCount}`);
    if (!config_1.config.binance.apiKey || !config_1.config.binance.apiSecret) {
        console.error('❌ Binance API anahtarları eksik! .env dosyasını kontrol edin.');
        process.exit(1);
    }
    // Veritabanı başlat
    try {
        await DatabaseService_1.DatabaseService.initialize();
    }
    catch (dbErr) {
        logger_1.logger.error('Veritabanı başlatma hatası', { error: dbErr.message });
        console.warn('⚠️ Veritabanı olmadan devam ediliyor (işlemler kaydedilmeyecek)');
    }
    logger_1.logger.info('Bot başlatılıyor', {
        profile: userConfig.profile,
        maxTrade: config_1.config.trading.maxTradeAmountUSDT,
        minProfit: config_1.config.trading.minProfitRatio,
        symbolCount: userConfig.symbolCount
    });
    // Telegram bildirici
    const telegram = new TelegramNotifier_1.TelegramNotifier();
    await telegram.sendBotStart();
    // Gelişmiş risk yöneticisi
    const riskManager = new AdvancedRiskManager_1.AdvancedRiskManager(config_1.config.trading.maxDailyLossUSDT, config_1.config.trading.maxDailyTradeCount);
    // Performans izleme
    const perf = new performance_1.PerformanceMonitor();
    // Dashboard
    const dashboard = new server_1.DashboardServer(3000);
    dashboard.start();
    // Prometheus metrikleri
    const prometheus = new PrometheusExporter_1.PrometheusExporter(9090);
    // Makine öğrenmesi tahmincisi
    const predictor = new OpportunityPredictor_1.OpportunityPredictor();
    // ------------------------------------------
    // Çoklu Borsa Desteği (Binance + Kraken opsiyonel)
    // ------------------------------------------
    const exchanges = [];
    // Binance
    const binanceExchange = ExchangeFactory_1.ExchangeFactory.create('binance', {
        apiKey: config_1.config.binance.apiKey,
        apiSecret: config_1.config.binance.apiSecret,
        testnet: config_1.config.binance.tradeMode === 'TESTNET'
    });
    exchanges.push(binanceExchange);
    await binanceExchange.connect();
    console.log(`✅ ${binanceExchange.getName()} bağlantısı kuruldu`);
    // Kraken (opsiyonel)
    if (process.env.KRAKEN_API_KEY && process.env.KRAKEN_API_SECRET) {
        const krakenExchange = ExchangeFactory_1.ExchangeFactory.create('kraken', {
            apiKey: process.env.KRAKEN_API_KEY,
            apiSecret: process.env.KRAKEN_API_SECRET,
            testnet: false
        });
        exchanges.push(krakenExchange);
        await krakenExchange.connect();
        console.log(`✅ ${krakenExchange.getName()} bağlantısı kuruldu`);
    }
    else {
        console.log('⚠️ Kraken API anahtarları eksik, sadece Binance kullanılacak');
    }
    // ------------------------------------------
    // Temel değişkenler
    // ------------------------------------------
    let selectedSymbols = [];
    let cycles = [];
    let cycleGraph = new Map();
    let lastChangedSymbols = new Set();
    let throttleTimer = null;
    const CHANGE_COLLECT_MS = 100;
    const restClient = new BinanceRestClient_1.BinanceRestClient();
    const wsClient = new BinanceWebSocketClient_1.BinanceWebSocketClient(config_1.config.binance.wsStreamUrl);
    const orderBooks = new Map();
    const apiKey = config_1.config.binance.apiKey;
    const apiSecret = config_1.config.binance.apiSecret;
    let tradeExecutor = null;
    let tradeWS = null;
    // ------------------------------------------
    // Periyodik performans metriklerini veritabanına ve Prometheus'a kaydet
    // ------------------------------------------
    setInterval(async () => {
        const report = perf.getReport();
        try {
            await DatabaseService_1.DatabaseService.savePerformanceMetric({
                avgCycleScanMs: parseFloat(report.avgCycleScanMs),
                avgDepthProcessMs: parseFloat(report.avgDepthProcessMs),
                avgTradeExecMs: parseFloat(report.avgTradeExecMs),
                totalOpportunities: report.totalOpportunities,
                totalTrades: report.totalTrades
            });
        }
        catch (err) {
            logger_1.logger.error('Performans metriği kaydedilemedi', { error: err.message });
        }
        prometheus.observeCycleScan(parseFloat(report.avgCycleScanMs));
    }, 5 * 60 * 1000);
    // Günlük rapor (her 24 saatte bir)
    setInterval(async () => {
        const report = perf.getReport();
        const totalProfit = report.totalTrades * 0.01; // placeholder
        await telegram.sendDailyReport(totalProfit, report.totalTrades, 0.5, 5);
    }, 24 * 60 * 60 * 1000);
    // ------------------------------------------
    // Graceful shutdown
    // ------------------------------------------
    process.on('uncaughtException', (err) => {
        logger_1.logger.error('Yakalanmamış hata', { error: err.message, stack: err.stack });
        telegram.sendErrorAlert('Uncaught Exception: ' + err.message);
    });
    process.on('unhandledRejection', (reason) => {
        logger_1.logger.error('Yakalanmamış promise rejection', { reason: reason?.message || reason });
        telegram.sendErrorAlert('Unhandled Rejection: ' + (reason?.message || reason));
    });
    process.on('SIGINT', async () => {
        console.log('Bot kapatılıyor...');
        for (const ex of exchanges)
            ex.disconnect();
        await telegram.sendBotStop();
        prometheus.setBotStatus(false);
        process.exit(0);
    });
    // ------------------------------------------
    // Başlatma fonksiyonları
    // ------------------------------------------
    async function init() {
        try {
            console.log('1. Adım: Sembol listesi alınıyor...');
            selectedSymbols = await (0, symbolFetcher_1.fetchUSDTSPairs)(userConfig.symbolCount, true);
            console.log(`2. Adım: ${selectedSymbols.length} sembol seçildi.`);
            console.log('3. Adım: Sembol haritası alınıyor...');
            const pairMap = await (0, symbolFetcher_1.fetchSymbolMap)();
            console.log(`4. Adım: ${pairMap.size} çift haritaya eklendi.`);
            console.log('5. Adım: Döngüler oluşturuluyor (tek borsa)...');
            cycles = (0, cycleGenerator_1.generateCycles)(selectedSymbols, pairMap);
            console.log(`6. Adım: ${cycles.length} döngü oluşturuldu.`);
            // Çoklu borsa döngüleri (eğer birden fazla borsa varsa)
            if (exchanges.length > 1) {
                console.log('🔄 Çoklu borsa döngüleri oluşturuluyor...');
                const crossCycles = (0, CrossExchangeCycleGenerator_1.generateCrossExchangeCycles)(exchanges, ['BTC', 'ETH', 'SOL', 'BNB', 'XRP']);
                cycles.push(...crossCycles);
                console.log(`➕ ${crossCycles.length} çoklu borsa döngüsü eklendi. Toplam: ${cycles.length}`);
            }
            console.log('7. Adım: Cycle graph oluşturuluyor...');
            cycleGraph = (0, cycleGraph_1.buildCycleGraph)(cycles);
            console.log('8. Adım: Order book snapshotları alınıyor...');
            await initializeOrderBooks();
            console.log('9. Adım: Başlatma tamamlandı.');
            logger_1.logger.info('Bot başlatıldı', { symbolCount: selectedSymbols.length, cycleCount: cycles.length });
            dashboard.setBotStartTime(new Date());
            dashboard.sendRiskProfile(userConfig.profile, config_1.config.trading.maxTradeAmountUSDT, config_1.config.trading.minProfitRatio, userConfig.symbolCount);
            dashboard.sendSymbolList(selectedSymbols);
            setInterval(refreshSymbolsAndCycles, 6 * 60 * 60 * 1000);
        }
        catch (err) {
            const error = err;
            console.error('❌ Başlatma hatası:', error);
            logger_1.logger.error('Başlatma hatası', { error: error.message, stack: error.stack });
            telegram.sendErrorAlert('Bot başlatma hatası: ' + error.message);
            process.exit(1);
        }
    }
    async function initializeOrderBooks() {
        for (const symbol of selectedSymbols) {
            if (!orderBooks.has(symbol)) {
                console.log(`${symbol} için snapshot alınıyor...`);
                const snapshot = await restClient.getOrderBook(symbol, 100);
                const orderBook = new BinanceOrderBook_1.BinanceOrderBook(symbol);
                orderBook.loadSnapshot(snapshot);
                orderBooks.set(symbol, orderBook);
            }
        }
        console.log("✅ Tüm snapshot'lar hazır, WebSocket bağlanıyor...");
        const streams = selectedSymbols.map(sym => `${sym}@depth20@100ms`);
        wsClient.connect(streams);
    }
    async function refreshSymbolsAndCycles() {
        console.log('🔄 Sembol listesi yenileniyor...');
        try {
            const newSymbols = await (0, symbolFetcher_1.fetchUSDTSPairs)(userConfig.symbolCount, true);
            if (JSON.stringify(newSymbols.sort()) !== JSON.stringify(selectedSymbols.sort())) {
                console.log('📊 Sembol listesi değişti, yeniden başlatılıyor...');
                selectedSymbols = newSymbols;
                const pairMap = await (0, symbolFetcher_1.fetchSymbolMap)();
                cycles = (0, cycleGenerator_1.generateCycles)(selectedSymbols, pairMap);
                if (exchanges.length > 1) {
                    const crossCycles = (0, CrossExchangeCycleGenerator_1.generateCrossExchangeCycles)(exchanges, ['BTC', 'ETH', 'SOL', 'BNB', 'XRP']);
                    cycles.push(...crossCycles);
                }
                cycleGraph = (0, cycleGraph_1.buildCycleGraph)(cycles);
                await refreshOrderBooks();
                wsClient.disconnect();
                const streams = selectedSymbols.map(sym => `${sym}@depth20@100ms`);
                wsClient.connect(streams);
                logger_1.logger.info('Sembol listesi yenilendi', { newCount: selectedSymbols.length });
                dashboard.sendSymbolList(selectedSymbols);
            }
            else {
                console.log('✅ Sembol listesi değişmedi.');
            }
        }
        catch (err) {
            const error = err;
            logger_1.logger.error('Sembol yenileme hatası', { error: error.message });
            telegram.sendErrorAlert('Sembol yenileme hatası: ' + error.message);
        }
    }
    async function refreshOrderBooks() {
        for (const symbol of selectedSymbols) {
            if (!orderBooks.has(symbol)) {
                const snapshot = await restClient.getOrderBook(symbol, 100);
                const orderBook = new BinanceOrderBook_1.BinanceOrderBook(symbol);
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
    // ------------------------------------------
    // WebSocket Olayları
    // ------------------------------------------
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
                        const finder = new OpportunityFinder_1.OpportunityFinder(orderBooks, cycleGraph);
                        const opportunities = finder.scanAffectedCyclesSimple(cycles, lastChangedSymbols, config_1.config.trading.minProfitRatio, config_1.config.trading.maxTradeAmountUSDT);
                        perf.recordCycleScan(Date.now() - scanStart);
                        perf.incrementOpportunities(opportunities.length);
                        prometheus.observeCycleScan(Date.now() - scanStart);
                        lastChangedSymbols.clear();
                        if (opportunities.length > 0) {
                            console.log(`🔔 Fırsat bulundu! ${opportunities.length} adet`);
                            for (const opp of opportunities) {
                                const profitUSDT = opp.profitRatio * config_1.config.trading.maxTradeAmountUSDT;
                                // Akıllı işlem miktarı hesaplama
                                const firstSymbol = opp.cycle.steps[0].symbol.toLowerCase();
                                const ob = orderBooks.get(firstSymbol);
                                const dynamicAmount = ob ? IntelligentSizing_1.IntelligentSizing.calculateDynamicTradeAmount(ob, config_1.config.trading.maxTradeAmountUSDT) : config_1.config.trading.maxTradeAmountUSDT;
                                // ML ön tahmin
                                const features = predictor.extractFeatures(orderBooks, opp.cycle);
                                const prediction = predictor.predict(features);
                                if (prediction > 0.0005 && riskManager.canTrade(dynamicAmount, profitUSDT)) {
                                    console.log(`${opp.cycle.name} -> Kâr: ${(opp.profitRatio * 100).toFixed(4)}% (ML puan: ${prediction.toFixed(4)})`);
                                    dashboard.sendOpportunity({
                                        cycleName: opp.cycle.name,
                                        profitRatio: opp.profitRatio,
                                        timestamp: Date.now()
                                    });
                                    logger_1.logger.info('Fırsat bulundu', { cycle: opp.cycle.name, profitRatio: opp.profitRatio });
                                    telegram.sendOpportunity(opp.cycle.name, opp.profitRatio);
                                    prometheus.incOpportunities();
                                    const tradeStart = Date.now();
                                    tradeExecutor.execute(opp.cycle, dynamicAmount, opp.stepsDetails)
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
                                            logger_1.tradeLogger.info({
                                                cycle: opp.cycle.name,
                                                success: true,
                                                profitUSDT: profitUSDT,
                                                timestamp: new Date().toISOString()
                                            });
                                            telegram.sendTradeSuccess(opp.cycle.name, profitUSDT);
                                            prometheus.incTrades();
                                            prometheus.setProfit(profitUSDT);
                                            console.log(`✅ ${opp.cycle.name} işlemi başarılı.`);
                                        }
                                        else {
                                            dashboard.sendTrade({
                                                cycleName: opp.cycle.name,
                                                success: false,
                                                profitUSDT: 0,
                                                timestamp: Date.now()
                                            });
                                            logger_1.tradeLogger.info({
                                                cycle: opp.cycle.name,
                                                success: false,
                                                profitUSDT: 0,
                                                timestamp: new Date().toISOString()
                                            });
                                            telegram.sendTradeFailure(opp.cycle.name, 'Execution failed');
                                            console.log(`❌ ${opp.cycle.name} işlemi başarısız.`);
                                        }
                                    })
                                        .catch((err) => {
                                        logger_1.logger.error('İşlem yürütme hatası', { error: err.message, cycle: opp.cycle.name });
                                        telegram.sendErrorAlert('İşlem yürütme hatası: ' + err.message);
                                    });
                                }
                                else {
                                    console.log(`⚠️ Risk/ML filtresi nedeniyle ${opp.cycle.name} işlemi yapılmadı.`);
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
        console.log('✅ WebSocket bağlı, delta güncellemeleri işleniyor...');
        dashboard.sendBotStatus('online');
        prometheus.setBotStatus(true);
        tradeWS = new BinanceTradeWS_1.BinanceTradeWS(apiKey, apiSecret);
        await tradeWS.connect();
        console.log('💹 Trade WebSocket bağlandı, emirler WS üzerinden gönderilecek.');
        tradeExecutor = new TradeExecutor_1.TradeExecutor(restClient, tradeWS, orderBooks, apiKey, apiSecret, riskManager);
        logger_1.logger.info('WebSocket bağlantıları aktif');
    });
    wsClient.on('error', (err) => {
        console.error('❌ WebSocket hatası:', err);
        dashboard.sendBotStatus('offline');
        prometheus.setBotStatus(false);
        logger_1.logger.error('WebSocket hatası', { error: err.message });
        telegram.sendErrorAlert('WebSocket hatası: ' + err.message);
    });
    // Periyodik performans raporu (konsol ve dashboard)
    setInterval(() => {
        const report = perf.getReport();
        console.log('📊 Performans Raporu:', report);
        logger_1.logger.info('Performans raporu', report);
        dashboard.sendPerformanceReport(report);
    }, 5 * 60 * 1000);
    await init();
})().catch(console.error);
