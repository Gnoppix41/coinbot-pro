"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const OpportunityFinder_1 = require("../../../src/arbitrage/OpportunityFinder");
const BinanceOrderBook_1 = require("../../../src/exchanges/binance/BinanceOrderBook");
const BinanceMocks_1 = require("../../mocks/BinanceMocks");
describe('OpportunityFinder', () => {
    let finder;
    let orderBooks;
    let cycleGraph;
    let testCycle;
    beforeEach(() => {
        orderBooks = new Map();
        const btcusdt = new BinanceOrderBook_1.BinanceOrderBook('btcusdt');
        btcusdt.loadSnapshot(BinanceMocks_1.mockOrderBookSnapshot);
        orderBooks.set('btcusdt', btcusdt);
        const ethusdt = new BinanceOrderBook_1.BinanceOrderBook('ethusdt');
        ethusdt.loadSnapshot({ bids: [["3000", "1"]], asks: [["3001", "1"]] });
        orderBooks.set('ethusdt', ethusdt);
        const ethbtc = new BinanceOrderBook_1.BinanceOrderBook('ethbtc');
        ethbtc.loadSnapshot({ bids: [["0.06", "10"]], asks: [["0.061", "10"]] });
        orderBooks.set('ethbtc', ethbtc);
        cycleGraph = new Map();
        testCycle = {
            name: 'USDT->BTC->ETH->USDT',
            steps: [
                { symbol: 'BTCUSDT', side: 'BUY', fromAsset: 'USDT', toAsset: 'BTC' },
                { symbol: 'ETHBTC', side: 'BUY', fromAsset: 'BTC', toAsset: 'ETH' },
                { symbol: 'ETHUSDT', side: 'SELL', fromAsset: 'ETH', toAsset: 'USDT' }
            ]
        };
        cycleGraph.set('btcusdt', new Set([0]));
        cycleGraph.set('ethbtc', new Set([0]));
        cycleGraph.set('ethusdt', new Set([0]));
        finder = new OpportunityFinder_1.OpportunityFinder(orderBooks, cycleGraph);
    });
    test('evaluateCycleSimple returns profit ratio', () => {
        const result = finder.evaluateCycleSimple(testCycle, 100);
        expect(result).not.toBeNull();
        expect(result.profitRatio).toBeGreaterThan(-1);
        expect(result.stepsDetails).toHaveLength(3);
    });
    test('scanAffectedCyclesSimple returns opportunities when profit ratio exceeds threshold', () => {
        const changedSymbols = new Set(['btcusdt']);
        const opportunities = finder.scanAffectedCyclesSimple([testCycle], changedSymbols, -0.1, 100);
        expect(opportunities.length).toBeGreaterThan(0);
        expect(opportunities[0].profitRatio).toBeDefined();
    });
    test('scanAffectedCyclesSimple returns empty when no cycles affected', () => {
        const changedSymbols = new Set(['nonexistent']);
        const opportunities = finder.scanAffectedCyclesSimple([testCycle], changedSymbols, 0.001, 100);
        expect(opportunities.length).toBe(0);
    });
});
