"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.RequestValidator = void 0;
class RequestValidator {
    static validateOrderParams(params) {
        const errors = [];
        const required = ['symbol', 'side', 'type', 'quantity', 'timestamp'];
        for (const field of required) {
            if (params[field] === undefined || params[field] === null) {
                errors.push(`Missing required field: ${field}`);
            }
        }
        if (params.symbol && !/^[A-Z]+$/i.test(params.symbol)) {
            errors.push('Invalid symbol format');
        }
        if (params.side && !['BUY', 'SELL'].includes(params.side)) {
            errors.push('Invalid side');
        }
        if (params.type && !['MARKET', 'LIMIT'].includes(params.type)) {
            errors.push('Invalid order type');
        }
        if (params.quantity && (isNaN(parseFloat(params.quantity)) || parseFloat(params.quantity) <= 0)) {
            errors.push('Quantity must be a positive number');
        }
        const now = Date.now();
        if (params.timestamp && (params.timestamp < now - 60000 || params.timestamp > now + 60000)) {
            errors.push('Timestamp is too far from server time');
        }
        return { valid: errors.length === 0, errors };
    }
    static sanitizeInput(input) {
        if (typeof input === 'string') {
            return input.replace(/[^\w\s.-]/g, '');
        }
        if (typeof input === 'object' && input !== null) {
            const sanitized = {};
            for (const [key, value] of Object.entries(input)) {
                sanitized[key] = this.sanitizeInput(value);
            }
            return sanitized;
        }
        return input;
    }
}
exports.RequestValidator = RequestValidator;
