"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.mockOrderResponse = exports.mockAccountBalance = exports.mockDepthEvent = exports.mockOrderBookSnapshot = void 0;
exports.mockOrderBookSnapshot = {
    bids: [["50000.00", "0.5"], ["49990.00", "1.2"]],
    asks: [["50010.00", "0.8"], ["50020.00", "1.0"]]
};
exports.mockDepthEvent = {
    stream: "btcusdt@depth20@100ms",
    data: {
        e: "depthUpdate",
        E: 123456789,
        s: "BTCUSDT",
        U: 1,
        u: 2,
        b: [["50000.00", "0.6"]],
        a: [["50010.00", "0.7"]]
    }
};
exports.mockAccountBalance = {
    balances: [
        { asset: "USDT", free: "1000.00", locked: "0.00" },
        { asset: "BTC", free: "0.01", locked: "0.00" }
    ]
};
exports.mockOrderResponse = {
    symbol: "BTCUSDT",
    orderId: 12345,
    executedQty: "0.001",
    cummulativeQuoteQty: "50.00",
    status: "FILLED"
};
