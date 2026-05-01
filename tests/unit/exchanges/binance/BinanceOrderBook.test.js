"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const BinanceOrderBook_1 = require("../../../../src/exchanges/binance/BinanceOrderBook");
const BinanceMocks_1 = require("../../../mocks/BinanceMocks");
describe('BinanceOrderBook', () => {
    let orderBook;
    beforeEach(() => {
        orderBook = new BinanceOrderBook_1.BinanceOrderBook('btcusdt');
        orderBook.loadSnapshot(BinanceMocks_1.mockOrderBookSnapshot);
    });
    test('loadSnapshot sets bids and asks correctly', () => {
        expect(orderBook.getBestBid()).toBe(50000);
        expect(orderBook.getBestAsk()).toBe(50010);
    });
    test('applyDelta updates bids and asks', () => {
        const delta = {
            bids: [["50000.00", "0.3"]],
            asks: [["50010.00", "0.0"]]
        };
        orderBook.applyDelta(delta);
        const bestBid = orderBook.getBestBid();
        const bestAsk = orderBook.getBestAsk();
        expect(bestBid).toBe(50000);
        expect(orderBook.getBids(1)[0][1]).toBe(0.3);
        expect(bestAsk).toBe(50020);
    });
    test('getBuyPriceWithSlippage returns correct average price', () => {
        const result = orderBook.getBuyPriceWithSlippage(15000);
        expect(result).not.toBeNull();
        expect(result.totalCost).toBeCloseTo(15000);
        expect(result.executedQty).toBeCloseTo(0.29994, 5);
    });
    test('getSellPriceWithSlippage returns correct average price', () => {
        const result = orderBook.getSellPriceWithSlippage(1.2);
        expect(result).not.toBeNull();
        expect(result.totalRevenue).toBeCloseTo(59993, -1);
        expect(result.executedQty).toBeCloseTo(1.2);
    });
});
