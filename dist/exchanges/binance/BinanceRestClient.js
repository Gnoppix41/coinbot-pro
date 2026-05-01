"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.BinanceRestClient = void 0;
// src/exchanges/binance/BinanceRestClient.ts - düzeltilmiş
const axios_1 = __importDefault(require("axios"));
const crypto_1 = __importDefault(require("crypto"));
const config_1 = require("../../config");
const logger_1 = require("../../utils/logger");
class BinanceRestClient {
    constructor() {
        this.baseUrl = config_1.config.binance.restBaseUrl;
    }
    async getOrderBook(symbol, limit = 100) {
        const url = `${this.baseUrl}/api/v3/depth`;
        const response = await axios_1.default.get(url, { params: { symbol: symbol.toUpperCase(), limit } });
        return response.data;
    }
    sign(params, secret) {
        const queryString = Object.keys(params).sort().map(k => `${k}=${params[k]}`).join('&');
        return crypto_1.default.createHmac('sha256', secret).update(queryString).digest('hex');
    }
    async placeMarketOrder(symbol, side, quantity, apiKey, apiSecret) {
        const timestamp = Date.now();
        const params = {
            symbol: symbol.toUpperCase(),
            side,
            type: 'MARKET',
            quantity: quantity.toString(),
            timestamp,
            recvWindow: 5000
        };
        const signature = this.sign(params, apiSecret);
        const url = `${this.baseUrl}/api/v3/order`;
        const response = await axios_1.default.post(url, null, {
            params: { ...params, signature },
            headers: { 'X-MBX-APIKEY': apiKey }
        });
        return response.data;
    }
    async getUSDTBalance(apiKey, apiSecret) {
        if (!apiSecret || !apiKey)
            return 0;
        try {
            const timestamp = Date.now();
            const params = { timestamp };
            const signature = this.sign(params, apiSecret);
            const url = `${this.baseUrl}/api/v3/account`;
            const response = await axios_1.default.get(url, {
                params: { ...params, signature },
                headers: { 'X-MBX-APIKEY': apiKey }
            });
            const usdtAsset = response.data.balances.find((b) => b.asset === 'USDT');
            return usdtAsset ? parseFloat(usdtAsset.free) : 0;
        }
        catch (err) {
            // Detaylı hata logu
            if (err.response) {
                logger_1.logger.error('Bakiye çekme hatası', {
                    status: err.response.status,
                    data: err.response.data,
                    headers: err.response.headers
                });
            }
            else {
                logger_1.logger.error('Bakiye çekme hatası', { error: err.message });
            }
            return 0;
        }
    }
}
exports.BinanceRestClient = BinanceRestClient;
