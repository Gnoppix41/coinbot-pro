"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.BacktestEngine = void 0;
const BinanceOrderBook_1 = require("../exchanges/binance/BinanceOrderBook");
const OpportunityFinder_1 = require("../arbitrage/OpportunityFinder");
class BacktestEngine {
    constructor(cycles) {
        this.orderBooks = new Map();
        this.cycles = cycles;
        this.finder = new OpportunityFinder_1.OpportunityFinder(this.orderBooks);
    }
    updateOrderBook(symbol, bids, asks) {
        if (!this.orderBooks.has(symbol))
            this.orderBooks.set(symbol, new BinanceOrderBook_1.BinanceOrderBook(symbol));
        const ob = this.orderBooks.get(symbol);
        ob.loadSnapshot({ bids, asks });
    }
    scanOpportunities(minProfitRatio, tradeAmount) {
        const changedSymbols = new Set(this.orderBooks.keys());
        return this.finder.scanAffectedCyclesSimple(this.cycles, changedSymbols, minProfitRatio, tradeAmount);
    }
    async runBacktest(historicalData, minProfitRatio = 0.001, tradeAmount = 10) {
        let totalProfit = 0, totalTrades = 0, wins = 0, peak = 0, maxDrawdown = 0;
        const trades = [];
        const returns = [];
        const allTimestamps = new Set();
        for (const data of historicalData.values())
            data.forEach(d => allTimestamps.add(d.timestamp));
        const sortedTimestamps = Array.from(allTimestamps).sort((a, b) => a - b);
        for (const ts of sortedTimestamps) {
            for (const [symbol, data] of historicalData.entries()) {
                const snapshot = data.find(d => d.timestamp === ts);
                if (snapshot)
                    this.updateOrderBook(symbol, snapshot.bids, snapshot.asks);
            }
            const opportunities = this.scanOpportunities(minProfitRatio, tradeAmount);
            for (const opp of opportunities) {
                const profit = opp.profitRatio * tradeAmount;
                totalProfit += profit;
                totalTrades++;
                if (profit > 0)
                    wins++;
                trades.push({ cycleName: opp.cycle.name, profit, timestamp: ts });
                returns.push(profit);
                if (totalProfit > peak)
                    peak = totalProfit;
                const drawdown = peak - totalProfit;
                if (drawdown > maxDrawdown)
                    maxDrawdown = drawdown;
            }
        }
        const winRate = totalTrades ? wins / totalTrades : 0;
        const avgReturn = returns.reduce((a, b) => a + b, 0) / (returns.length || 1);
        const stdDev = Math.sqrt(returns.map(r => Math.pow(r - avgReturn, 2)).reduce((a, b) => a + b, 0) / (returns.length || 1));
        const sharpeRatio = stdDev !== 0 ? (avgReturn / stdDev) * Math.sqrt(252) : 0;
        return { totalProfit, totalTrades, winRate, maxDrawdown, sharpeRatio, trades };
    }
}
exports.BacktestEngine = BacktestEngine;
