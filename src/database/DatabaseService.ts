const { AppDataSource } = require('../../ormconfig.js');
import { Trade } from './entities/Trade';
import { OrderBookSnapshot } from './entities/OrderBookSnapshot';
import { PerformanceMetric } from './entities/PerformanceMetric'; 

export class DatabaseService {
  static async initialize() {
    if (!AppDataSource.isInitialized) {
      await AppDataSource.initialize();
      console.log('✅ Veritabanı bağlantısı kuruldu');
    }
  }

  static async saveTrade(tradeData: Partial<Trade>) {
    const trade = new Trade();
    Object.assign(trade, tradeData);
    return await AppDataSource.getRepository(Trade).save(trade);
  }

  static async saveOrderBookSnapshot(symbol: string, bids: any, asks: any) {
    const snapshot = new OrderBookSnapshot();
    snapshot.symbol = symbol;
    snapshot.bids = bids;
    snapshot.asks = asks;
    return await AppDataSource.getRepository(OrderBookSnapshot).save(snapshot);
  }

  static async savePerformanceMetric(metric: Partial<PerformanceMetric>) {
    const metricEntity = new PerformanceMetric();
    Object.assign(metricEntity, metric);
    return await AppDataSource.getRepository(PerformanceMetric).save(metricEntity);
  }

  static async getRecentTrades(limit: number = 100) {
    return await AppDataSource.getRepository(Trade).find({
      order: { timestamp: 'DESC' },
      take: limit
    });
  }

  static async getPerformanceMetrics(limit: number = 100) {
    return await AppDataSource.getRepository(PerformanceMetric).find({
      order: { timestamp: 'DESC' },
      take: limit
    });
  }
}