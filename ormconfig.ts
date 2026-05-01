import { DataSource } from 'typeorm';
import { Trade } from './src/database/entities/Trade';
import { OrderBookSnapshot } from './src/database/entities/OrderBookSnapshot';
import { PerformanceMetric } from './src/database/entities/PerformanceMetric';

export const AppDataSource = new DataSource({
  type: 'postgres',
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '5432'),
  username: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || 'postgres',
  database: process.env.DB_NAME || 'arbitrage_bot',
  synchronize: process.env.DB_SYNC === 'true',
  logging: process.env.DB_LOGGING === 'true',
  entities: [Trade, OrderBookSnapshot, PerformanceMetric],
  migrations: ['src/database/migrations/*.ts'],
  subscribers: [],
});