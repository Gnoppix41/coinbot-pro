"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DatabaseService = void 0;
const { AppDataSource } = require('../../ormconfig.js');
const Trade_1 = require("./entities/Trade");
const OrderBookSnapshot_1 = require("./entities/OrderBookSnapshot");
const PerformanceMetric_1 = require("./entities/PerformanceMetric");
class DatabaseService {
    static async initialize() {
        if (!AppDataSource.isInitialized) {
            await AppDataSource.initialize();
            console.log('✅ Veritabanı bağlantısı kuruldu');
        }
    }
    static async saveTrade(tradeData) {
        const trade = new Trade_1.Trade();
        Object.assign(trade, tradeData);
        return await AppDataSource.getRepository(Trade_1.Trade).save(trade);
    }
    static async saveOrderBookSnapshot(symbol, bids, asks) {
        const snapshot = new OrderBookSnapshot_1.OrderBookSnapshot();
        snapshot.symbol = symbol;
        snapshot.bids = bids;
        snapshot.asks = asks;
        return await AppDataSource.getRepository(OrderBookSnapshot_1.OrderBookSnapshot).save(snapshot);
    }
    static async savePerformanceMetric(metric) {
        const metricEntity = new PerformanceMetric_1.PerformanceMetric();
        Object.assign(metricEntity, metric);
        return await AppDataSource.getRepository(PerformanceMetric_1.PerformanceMetric).save(metricEntity);
    }
    static async getRecentTrades(limit = 100) {
        return await AppDataSource.getRepository(Trade_1.Trade).find({
            order: { timestamp: 'DESC' },
            take: limit
        });
    }
    static async getPerformanceMetrics(limit = 100) {
        return await AppDataSource.getRepository(PerformanceMetric_1.PerformanceMetric).find({
            order: { timestamp: 'DESC' },
            take: limit
        });
    }
}
exports.DatabaseService = DatabaseService;
