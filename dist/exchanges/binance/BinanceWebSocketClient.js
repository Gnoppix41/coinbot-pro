"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.BinanceWebSocketClient = void 0;
const ws_1 = __importDefault(require("ws"));
const events_1 = __importDefault(require("events"));
class BinanceWebSocketClient extends events_1.default {
    constructor(baseUrl = 'wss://stream.binance.com:9443/stream') {
        super();
        this.baseUrl = baseUrl;
        this.ws = null;
        this.streams = [];
        this.reconnectInterval = 5000;
        this.isManualClose = false;
    }
    connect(streams) {
        this.streams = streams;
        this.isManualClose = false;
        const streamNames = streams.join('/');
        const url = `${this.baseUrl}?streams=${streamNames}`;
        console.log(`WebSocket bağlanıyor: ${url}`);
        this.ws = new ws_1.default(url);
        this.ws.on('open', () => {
            console.log('✅ WebSocket bağlantısı başarıyla açıldı');
            this.emit('connected');
        });
        this.ws.on('message', (data) => {
            try {
                const parsed = JSON.parse(data.toString());
                if (parsed.data && parsed.stream) {
                    this.handleDepthEvent(parsed);
                }
                else {
                    // Ping/pong gibi diğer mesajlar
                    if (parsed.ping) {
                        // Gerekirse pong gönder
                    }
                }
            }
            catch (err) {
                console.error('Mesaj işleme hatası:', err);
            }
        });
        this.ws.on('error', (error) => {
            console.error('❌ WebSocket hatası:', error);
            this.emit('error', error);
            if (!this.isManualClose)
                this.reconnect();
        });
        this.ws.on('close', (code, reason) => {
            console.log(`🔌 WebSocket kapandı. Kod: ${code}, Sebep: ${reason}`);
            if (!this.isManualClose)
                this.reconnect();
        });
    }
    handleDepthEvent(event) {
        const symbolFromStream = event.stream.split('@')[0];
        const symbol = event.data.s ? event.data.s.toLowerCase() : symbolFromStream;
        // Güvenli erişim
        const bids = Array.isArray(event.data.b) ? event.data.b : [];
        const asks = Array.isArray(event.data.a) ? event.data.a : [];
        this.emit('depth', {
            symbol,
            bids,
            asks,
            firstUpdateId: event.data.U,
            finalUpdateId: event.data.u,
            eventTime: event.data.E
        });
    }
    reconnect() {
        console.log(`⏳ ${this.reconnectInterval / 1000} saniye sonra yeniden bağlanılıyor...`);
        setTimeout(() => {
            console.log('Yeniden bağlanma deneniyor...');
            this.connect(this.streams);
        }, this.reconnectInterval);
    }
    disconnect() {
        this.isManualClose = true;
        if (this.ws) {
            this.ws.close();
            this.ws = null;
        }
    }
}
exports.BinanceWebSocketClient = BinanceWebSocketClient;
