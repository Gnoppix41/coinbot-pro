"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PerformanceMonitor = void 0;
class PerformanceMonitor {
    constructor() {
        this.metrics = {
            cycleScanTime: [],
            depthProcessTime: [],
            tradeExecTime: [],
            totalOpportunities: 0,
            totalTrades: 0,
        };
    }
    recordCycleScan(durationMs) {
        this.metrics.cycleScanTime.push(durationMs);
        if (this.metrics.cycleScanTime.length > 100)
            this.metrics.cycleScanTime.shift();
    }
    recordDepthProcess(durationMs) {
        this.metrics.depthProcessTime.push(durationMs);
        if (this.metrics.depthProcessTime.length > 100)
            this.metrics.depthProcessTime.shift();
    }
    recordTradeExec(durationMs) {
        this.metrics.tradeExecTime.push(durationMs);
        if (this.metrics.tradeExecTime.length > 100)
            this.metrics.tradeExecTime.shift();
    }
    incrementOpportunities(count = 1) {
        this.metrics.totalOpportunities += count;
    }
    incrementTrades(count = 1) {
        this.metrics.totalTrades += count;
    }
    getReport() {
        const avg = (arr) => arr.reduce((a, b) => a + b, 0) / (arr.length || 1);
        return {
            avgCycleScanMs: avg(this.metrics.cycleScanTime).toFixed(2),
            avgDepthProcessMs: avg(this.metrics.depthProcessTime).toFixed(2),
            avgTradeExecMs: avg(this.metrics.tradeExecTime).toFixed(2),
            totalOpportunities: this.metrics.totalOpportunities,
            totalTrades: this.metrics.totalTrades,
        };
    }
}
exports.PerformanceMonitor = PerformanceMonitor;
