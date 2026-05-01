"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.KrakenExchange = void 0;
const axios_1 = __importDefault(require("axios"));
class KrakenExchange {
    constructor(config) {
        this.orderBooks = new Map();
        this.feeRate = 0.0026; // Kraken maker/taker ~0.26%
        this.apiKey = config.apiKey;
        this.apiSecret = config.apiSecret;
    }
    getName() {
        return 'kraken';
    }
    async connect() {
        // Kraken WebSocket desteği için ayrıca implementasyon gerekli
        console.log('Kraken bağlantısı hazır (REST mode)');
    }
    disconnect() { }
    subscribeOrderBook(symbol) {
        // Kraken için WebSocket ile order book dinleme (ileride eklenecek)
        // Şimdilik periyodik REST polling yapılabilir
        setInterval(async () => {
            const ob = await this.fetchOrderBookRest(symbol);
            if (ob)
                this.orderBooks.set(symbol, ob);
        }, 1000);
    }
    async fetchOrderBookRest(symbol) {
        try {
            const response = await axios_1.default.get(`https://api.kraken.com/0/public/Depth?pair=${symbol.toUpperCase()}`);
            const data = response.data.result;
            const pair = Object.keys(data)[0];
            const bids = data[pair].bids.slice(0, 20).map((b) => [parseFloat(b[0]), parseFloat(b[1])]);
            const asks = data[pair].asks.slice(0, 20).map((a) => [parseFloat(a[0]), parseFloat(a[1])]);
            return { bids, asks };
        }
        catch (err) {
            console.error('Kraken order book hatası:', err);
            return null;
        }
    }
    getOrderBook(symbol) {
        return this.orderBooks.get(symbol) || null;
    }
    async placeMarketOrder(symbol, side, quantity) {
        // Kraken REST API ile emir gönderme (implementasyon gerekli)
        console.log(`Kraken ${side} ${quantity} ${symbol}`);
        return {};
    }
    async getBalance(asset) {
        return 0;
    }
    getFeeRate() {
        return this.feeRate;
    }
}
exports.KrakenExchange = KrakenExchange;
