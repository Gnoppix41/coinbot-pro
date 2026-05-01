"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.BinanceTradeWS = void 0;
const ws_1 = __importDefault(require("ws"));
const crypto_1 = __importDefault(require("crypto"));
const config_1 = require("../../config");
class BinanceTradeWS {
    constructor(apiKey, apiSecret) {
        this.apiKey = apiKey;
        this.apiSecret = apiSecret;
        this.ws = null;
        this.isConnected = false;
        this.pendingRequests = new Map();
        this.requestId = 0;
        this.reconnectTimer = null;
        this.baseUrl = config_1.config.binance.wsTradeUrl;
    }
    connect() {
        return new Promise((resolve, reject) => {
            if (this.ws && this.ws.readyState === ws_1.default.OPEN) {
                resolve();
                return;
            }
            this.ws = new ws_1.default(this.baseUrl);
            this.ws.on('open', () => {
                console.log('✅ Trade WebSocket bağlandı');
                this.isConnected = true;
                if (this.reconnectTimer)
                    clearTimeout(this.reconnectTimer);
                resolve();
            });
            this.ws.on('message', (data) => this.handleMessage(data));
            this.ws.on('error', (err) => {
                console.error('Trade WS hatası:', err);
                reject(err);
            });
            this.ws.on('close', () => {
                console.log('Trade WS kapandı, yeniden bağlanmayı dene...');
                this.isConnected = false;
                this.reconnectTimer = setTimeout(() => this.connect().catch(console.error), 5000);
            });
        });
    }
    handleMessage(data) {
        try {
            const response = JSON.parse(data.toString());
            if (response.id && this.pendingRequests.has(response.id)) {
                const callback = this.pendingRequests.get(response.id);
                if (callback)
                    callback(response);
                this.pendingRequests.delete(response.id);
            }
            else {
                // Olası ping/pong veya diğer mesajlar
                if (response.result || response.error) {
                    console.log('İşlenmemiş yanıt:', response);
                }
            }
        }
        catch (err) {
            console.error('Mesaj parse hatası:', err);
        }
    }
    sign(params) {
        const queryString = Object.keys(params)
            .sort()
            .map(key => `${key}=${params[key]}`)
            .join('&');
        return crypto_1.default.createHmac('sha256', this.apiSecret).update(queryString).digest('hex');
    }
    sendRequest(method, params) {
        return new Promise((resolve, reject) => {
            if (!this.isConnected || !this.ws) {
                reject(new Error('WebSocket bağlı değil'));
                return;
            }
            const id = (++this.requestId).toString();
            const request = { id, method, params };
            this.pendingRequests.set(id, (response) => {
                if (response.error) {
                    reject(new Error(`API hatası: ${response.error.code} - ${response.error.msg}`));
                }
                else if (response.status && response.status !== 200) {
                    reject(new Error(`HTTP hata: ${response.status}`));
                }
                else {
                    resolve(response.result);
                }
            });
            this.ws.send(JSON.stringify(request));
        });
    }
    async placeMarketOrder(symbol, side, quantity) {
        const timestamp = Date.now();
        const recvWindow = 5000;
        const params = {
            apiKey: this.apiKey,
            symbol: symbol.toUpperCase(),
            side,
            type: 'MARKET',
            quantity: quantity.toString(),
            timestamp,
            recvWindow
        };
        const signature = this.sign(params);
        const fullParams = { ...params, signature };
        return this.sendRequest('order.place', fullParams);
    }
    disconnect() {
        if (this.ws)
            this.ws.close();
        if (this.reconnectTimer)
            clearTimeout(this.reconnectTimer);
    }
}
exports.BinanceTradeWS = BinanceTradeWS;
