"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ExchangeFactory = void 0;
const BinanceExchange_1 = require("./binance/BinanceExchange");
const KrakenExchange_1 = require("./kraken/KrakenExchange");
class ExchangeFactory {
    static create(exchange, config) {
        switch (exchange) {
            case 'binance':
                return new BinanceExchange_1.BinanceExchange(config);
            case 'kraken':
                return new KrakenExchange_1.KrakenExchange(config);
            default:
                throw new Error(`Unknown exchange: ${exchange}`);
        }
    }
}
exports.ExchangeFactory = ExchangeFactory;
