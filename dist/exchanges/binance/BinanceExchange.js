"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.BinanceExchange = void 0;
const BinanceWebSocketClient_1 = require("./BinanceWebSocketClient");
const BinanceRestClient_1 = require("./BinanceRestClient");
const BinanceTradeWS_1 = require("./BinanceTradeWS");
const BinanceOrderBook_1 = require("./BinanceOrderBook");
class BinanceExchange {
    constructor(config) {
        this.orderBooks = new Map();
        this.feeRate = 0.001;
        this.apiKey = config.apiKey;
        this.apiSecret = config.apiSecret;
        this.wsClient = new BinanceWebSocketClient_1.BinanceWebSocketClient();
        this.restClient = new BinanceRestClient_1.BinanceRestClient();
        this.tradeWS = new BinanceTradeWS_1.BinanceTradeWS(this.apiKey, this.apiSecret);
    }
    getName() {
        return 'binance';
    }
    async connect() {
        await this.tradeWS.connect();
        // WebSocket stream bağlantısı ayrıca yapılacak (subscribeOrderBook ile)
    }
    disconnect() {
        this.wsClient.disconnect();
        this.tradeWS.disconnect();
    }
    subscribeOrderBook(symbol) {
        const stream = `${symbol.toLowerCase()}@depth20@100ms`;
        this.wsClient.connect([stream]);
        this.wsClient.on('depth', (data) => {
            let orderBook = this.orderBooks.get(data.symbol);
            if (!orderBook) {
                orderBook = new BinanceOrderBook_1.BinanceOrderBook(data.symbol);
                this.orderBooks.set(data.symbol, orderBook);
            }
            orderBook.applyDelta({ bids: data.bids, asks: data.asks });
        });
    }
    getOrderBook(symbol) {
        const ob = this.orderBooks.get(symbol.toLowerCase());
        if (!ob)
            return null;
        return {
            bids: ob.getBids(20).map(([p, q]) => [p, q]),
            asks: ob.getAsks(20).map(([p, q]) => [p, q])
        };
    }
    async placeMarketOrder(symbol, side, quantity) {
        return await this.tradeWS.placeMarketOrder(symbol, side, quantity);
    }
    async getBalance(asset) {
        // Implement using restClient.getUSDTBalance etc.
        return 0;
    }
    getFeeRate() {
        return this.feeRate;
    }
}
exports.BinanceExchange = BinanceExchange;
