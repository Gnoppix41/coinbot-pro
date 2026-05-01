import { Redis } from 'ioredis';

export class RateLimiter {
  private redis: Redis;
  private windowMs: number;
  private maxRequests: number;

  constructor(windowMs: number = 60000, maxRequests: number = 1200) { // 1200 istek/dakika (Binance limiti)
    this.redis = new Redis({
      host: process.env.REDIS_HOST || 'localhost',
      port: parseInt(process.env.REDIS_PORT || '6379'),
      enableOfflineQueue: false,
      maxRetriesPerRequest: 1
    });
    this.windowMs = windowMs;
    this.maxRequests = maxRequests;
  }

  async isAllowed(key: string): Promise<boolean> {
    const now = Date.now();
    const windowStart = now - this.windowMs;
    const multi = this.redis.multi();
    multi.zremrangebyscore(key, 0, windowStart);
    multi.zadd(key, now, `${now}-${Math.random()}`);
    multi.zcard(key);
    multi.expire(key, Math.ceil(this.windowMs / 1000));
    const [, , count] = await multi.exec() as any;
    const requestCount = count[1];
    return requestCount <= this.maxRequests;
  }

  async getRemaining(key: string): Promise<number> {
    const now = Date.now();
    const windowStart = now - this.windowMs;
    await this.redis.zremrangebyscore(key, 0, windowStart);
    const count = await this.redis.zcard(key);
    return Math.max(0, this.maxRequests - count);
  }

  async disconnect() {
    await this.redis.quit();
  }
}