"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.TimeoutManager = void 0;
class TimeoutManager {
    constructor() {
        this.timeouts = new Map();
    }
    set(key, callback, ms) {
        this.clear(key);
        const timeout = setTimeout(() => {
            this.timeouts.delete(key);
            callback();
        }, ms);
        this.timeouts.set(key, timeout);
    }
    clear(key) {
        const existing = this.timeouts.get(key);
        if (existing) {
            clearTimeout(existing);
            this.timeouts.delete(key);
        }
    }
    clearAll() {
        for (const [key, timeout] of this.timeouts.entries()) {
            clearTimeout(timeout);
            this.timeouts.delete(key);
        }
    }
}
exports.TimeoutManager = TimeoutManager;
