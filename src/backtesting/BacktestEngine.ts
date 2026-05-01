import { BinanceOrderBook } from '../exchanges/binance/BinanceOrderBook';
import { OpportunityFinder } from '../arbitrage/OpportunityFinder';
import { ArbitrageCycle } from '../models/Cycle';
import { config } from '../config';

export interface BacktestResult {
  totalProfit: number;
  totalTrades: number;
  winRate: number;
  maxDrawdown: number;
  sharpeRatio: number;
  trades: Array<{ cycleName: string; profit: number; timestamp: number }>;
}

export class BacktestEngine {
  private orderBooks: Map<string, BinanceOrderBook> = new Map();
  private cycles: ArbitrageCycle[];
  private finder: OpportunityFinder;

  constructor(cycles: ArbitrageCycle[]) {
    this.cycles = cycles;
    this.finder = new OpportunityFinder(this.orderBooks);
  }

  updateOrderBook(symbol: string, bids: [string, string][], asks: [string, string][]) {
    if (!this.orderBooks.has(symbol)) this.orderBooks.set(symbol, new BinanceOrderBook(symbol));
    const ob = this.orderBooks.get(symbol)!;
    ob.loadSnapshot({ bids, asks });
  }

  scanOpportunities(minProfitRatio: number, tradeAmount: number) {
    const changedSymbols = new Set(this.orderBooks.keys());
    return this.finder.scanAffectedCyclesSimple(this.cycles, changedSymbols, minProfitRatio, tradeAmount);
  }

  async runBacktest(
    historicalData: Map<string, Array<{ timestamp: number; bids: [string, string][]; asks: [string, string][] }>>,
    minProfitRatio: number = 0.001,
    tradeAmount: number = 10
  ): Promise<BacktestResult> {
    let totalProfit = 0, totalTrades = 0, wins = 0, peak = 0, maxDrawdown = 0;
    const trades: BacktestResult['trades'] = [];
    const returns: number[] = [];

    const allTimestamps = new Set<number>();
    for (const data of historicalData.values()) data.forEach(d => allTimestamps.add(d.timestamp));
    const sortedTimestamps = Array.from(allTimestamps).sort((a,b) => a-b);

    for (const ts of sortedTimestamps) {
      for (const [symbol, data] of historicalData.entries()) {
        const snapshot = data.find(d => d.timestamp === ts);
        if (snapshot) this.updateOrderBook(symbol, snapshot.bids, snapshot.asks);
      }
      const opportunities = this.scanOpportunities(minProfitRatio, tradeAmount);
      for (const opp of opportunities) {
        const profit = opp.profitRatio * tradeAmount;
        totalProfit += profit;
        totalTrades++;
        if (profit > 0) wins++;
        trades.push({ cycleName: opp.cycle.name, profit, timestamp: ts });
        returns.push(profit);
        if (totalProfit > peak) peak = totalProfit;
        const drawdown = peak - totalProfit;
        if (drawdown > maxDrawdown) maxDrawdown = drawdown;
      }
    }
    const winRate = totalTrades ? wins / totalTrades : 0;
    const avgReturn = returns.reduce((a,b)=>a+b,0)/(returns.length||1);
    const stdDev = Math.sqrt(returns.map(r=>Math.pow(r-avgReturn,2)).reduce((a,b)=>a+b,0)/(returns.length||1));
    const sharpeRatio = stdDev !== 0 ? (avgReturn / stdDev) * Math.sqrt(252) : 0;
    return { totalProfit, totalTrades, winRate, maxDrawdown, sharpeRatio, trades };
  }
}