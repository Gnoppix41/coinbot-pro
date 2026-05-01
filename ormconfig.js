"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AppDataSource = void 0;
const typeorm_1 = require("typeorm");
const Trade_1 = require("./src/database/entities/Trade");
const OrderBookSnapshot_1 = require("./src/database/entities/OrderBookSnapshot");
const PerformanceMetric_1 = require("./src/database/entities/PerformanceMetric");
exports.AppDataSource = new typeorm_1.DataSource({
    type: 'postgres',
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '5432'),
    username: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD || 'postgres',
    database: process.env.DB_NAME || 'arbitrage_bot',
    synchronize: process.env.DB_SYNC === 'true',
    logging: process.env.DB_LOGGING === 'true',
    entities: [Trade_1.Trade, OrderBookSnapshot_1.OrderBookSnapshot, PerformanceMetric_1.PerformanceMetric],
    migrations: ['src/database/migrations/*.ts'],
    subscribers: [],
});
