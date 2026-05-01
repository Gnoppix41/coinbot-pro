import client from 'prom-client';
import express from 'express';

export class PrometheusExporter {
  private register: client.Registry;
  private app: express.Application;

  // Metrics
  private botStatusGauge: client.Gauge;
  private opportunitiesCounter: client.Counter;
  private tradesCounter: client.Counter;
  private profitGauge: client.Gauge;
  private latencyHistogram: client.Histogram;
  private cycleScanHistogram: client.Histogram;

  constructor(port: number = 9090) {
    this.register = new client.Registry();
    client.collectDefaultMetrics({ register: this.register });

    this.botStatusGauge = new client.Gauge({ name: 'bot_status', help: 'Bot online status (1=online, 0=offline)' });
    this.opportunitiesCounter = new client.Counter({ name: 'opportunities_total', help: 'Total opportunities found' });
    this.tradesCounter = new client.Counter({ name: 'trades_total', help: 'Total trades executed' });
    this.profitGauge = new client.Gauge({ name: 'total_profit_usdt', help: 'Total profit in USDT' });
    this.latencyHistogram = new client.Histogram({ name: 'trade_latency_ms', help: 'Trade execution latency', buckets: [10, 50, 100, 200, 500] });
    this.cycleScanHistogram = new client.Histogram({ name: 'cycle_scan_ms', help: 'Cycle scan duration', buckets: [1, 5, 10, 20, 50, 100] });

    this.register.registerMetric(this.botStatusGauge);
    this.register.registerMetric(this.opportunitiesCounter);
    this.register.registerMetric(this.tradesCounter);
    this.register.registerMetric(this.profitGauge);
    this.register.registerMetric(this.latencyHistogram);
    this.register.registerMetric(this.cycleScanHistogram);

    this.app = express();
    this.app.get('/metrics', async (req, res) => {
      res.set('Content-Type', this.register.contentType);
      res.end(await this.register.metrics());
    });
    this.app.listen(port, () => console.log(`📈 Prometheus metrics on port ${port}`));
  }

  setBotStatus(online: boolean) { this.botStatusGauge.set(online ? 1 : 0); }
  incOpportunities() { this.opportunitiesCounter.inc(); }
  incTrades() { this.tradesCounter.inc(); }
  setProfit(profit: number) { this.profitGauge.set(profit); }
  observeTradeLatency(ms: number) { this.latencyHistogram.observe(ms); }
  observeCycleScan(ms: number) { this.cycleScanHistogram.observe(ms); }
}