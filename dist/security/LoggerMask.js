"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.LoggerMask = void 0;
class LoggerMask {
    static maskSensitive(data) {
        if (typeof data !== 'object' || data === null)
            return data;
        const masked = { ...data };
        const sensitiveKeys = ['apiKey', 'apiSecret', 'secret', 'key', 'password', 'token', 'signature'];
        for (const key of sensitiveKeys) {
            if (masked[key]) {
                masked[key] = '***MASKED***';
            }
        }
        return masked;
    }
    static maskString(str) {
        return str.replace(/[A-Za-z0-9]{16,}/g, '***MASKED***');
    }
}
exports.LoggerMask = LoggerMask;
