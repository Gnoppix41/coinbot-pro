import { generateCycles } from '../src/arbitrage/cycleGenerator';
import { fetchSymbolMap } from '../src/utils/symbolFetcher';
import { DataLoader } from '../src/backtesting/DataLoader';
import { BacktestEngine } from '../src/backtesting/BacktestEngine';
import dotenv from 'dotenv';
dotenv.config();

async function main() {
  console.log('🔄 Backtest başlatılıyor...');
  
  // Sembol listesi (backtest için küçük bir set)
  const symbols = ['btcusdt', 'ethusdt', 'ethbtc'];
  const pairMap = await fetchSymbolMap();
  const cycles = generateCycles(symbols, pairMap);
  console.log(`${cycles.length} döngü oluşturuldu.`);
  
  // Verileri yükle (CSV dosyaları data/backtest/ klasöründe olmalı)
  const dataDir = './data/backtest';
  const historicalData = await DataLoader.loadAllSymbolsData(symbols, dataDir);
  
  const engine = new BacktestEngine(cycles);
  const result = await engine.runBacktest(historicalData, 0.001, 10);
  
  console.log('📊 Backtest Sonuçları:');
  console.log(`Toplam Kâr: ${result.totalProfit.toFixed(4)} USDT`);
  console.log(`Toplam İşlem: ${result.totalTrades}`);
  console.log(`Kazanma Oranı: ${(result.winRate * 100).toFixed(2)}%`);
  console.log(`Maksimum Drawdown: ${result.maxDrawdown.toFixed(4)} USDT`);
  console.log(`Sharpe Oranı: ${result.sharpeRatio.toFixed(4)}`);
}

main().catch(console.error);