"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.RateLimiter = void 0;
const ioredis_1 = require("ioredis");
class RateLimiter {
    constructor(windowMs = 60000, maxRequests = 1200) {
        this.redis = new ioredis_1.Redis({
            host: process.env.REDIS_HOST || 'localhost',
            port: parseInt(process.env.REDIS_PORT || '6379'),
            enableOfflineQueue: false,
            maxRetriesPerRequest: 1
        });
        this.windowMs = windowMs;
        this.maxRequests = maxRequests;
    }
    async isAllowed(key) {
        const now = Date.now();
        const windowStart = now - this.windowMs;
        const multi = this.redis.multi();
        multi.zremrangebyscore(key, 0, windowStart);
        multi.zadd(key, now, `${now}-${Math.random()}`);
        multi.zcard(key);
        multi.expire(key, Math.ceil(this.windowMs / 1000));
        const [, , count] = await multi.exec();
        const requestCount = count[1];
        return requestCount <= this.maxRequests;
    }
    async getRemaining(key) {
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
exports.RateLimiter = RateLimiter;
