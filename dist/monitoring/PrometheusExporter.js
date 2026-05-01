"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.PrometheusExporter = void 0;
const prom_client_1 = __importDefault(require("prom-client"));
const express_1 = __importDefault(require("express"));
class PrometheusExporter {
    constructor(port = 9090) {
        this.register = new prom_client_1.default.Registry();
        prom_client_1.default.collectDefaultMetrics({ register: this.register });
        this.botStatusGauge = new prom_client_1.default.Gauge({ name: 'bot_status', help: 'Bot online status (1=online, 0=offline)' });
        this.opportunitiesCounter = new prom_client_1.default.Counter({ name: 'opportunities_total', help: 'Total opportunities found' });
        this.tradesCounter = new prom_client_1.default.Counter({ name: 'trades_total', help: 'Total trades executed' });
        this.profitGauge = new prom_client_1.default.Gauge({ name: 'total_profit_usdt', help: 'Total profit in USDT' });
        this.latencyHistogram = new prom_client_1.default.Histogram({ name: 'trade_latency_ms', help: 'Trade execution latency', buckets: [10, 50, 100, 200, 500] });
        this.cycleScanHistogram = new prom_client_1.default.Histogram({ name: 'cycle_scan_ms', help: 'Cycle scan duration', buckets: [1, 5, 10, 20, 50, 100] });
        this.register.registerMetric(this.botStatusGauge);
        this.register.registerMetric(this.opportunitiesCounter);
        this.register.registerMetric(this.tradesCounter);
        this.register.registerMetric(this.profitGauge);
        this.register.registerMetric(this.latencyHistogram);
        this.register.registerMetric(this.cycleScanHistogram);
        this.app = (0, express_1.default)();
        this.app.get('/metrics', async (req, res) => {
            res.set('Content-Type', this.register.contentType);
            res.end(await this.register.metrics());
        });
        this.app.listen(port, () => console.log(`📈 Prometheus metrics on port ${port}`));
    }
    setBotStatus(online) { this.botStatusGauge.set(online ? 1 : 0); }
    incOpportunities() { this.opportunitiesCounter.inc(); }
    incTrades() { this.tradesCounter.inc(); }
    setProfit(profit) { this.profitGauge.set(profit); }
    observeTradeLatency(ms) { this.latencyHistogram.observe(ms); }
    observeCycleScan(ms) { this.cycleScanHistogram.observe(ms); }
}
exports.PrometheusExporter = PrometheusExporter;
