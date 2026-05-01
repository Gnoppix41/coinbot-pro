"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.DashboardServer = void 0;
const express_1 = __importDefault(require("express"));
const http_1 = __importDefault(require("http"));
const socket_io_1 = require("socket.io");
const cors_1 = __importDefault(require("cors"));
const path_1 = __importDefault(require("path"));
const DatabaseService_1 = require("../database/DatabaseService");
class DashboardServer {
    constructor(port = 3000) {
        this.lastChanges = [];
        this.port = port;
        this.app = (0, express_1.default)();
        this.server = http_1.default.createServer(this.app);
        this.io = new socket_io_1.Server(this.server, {
            cors: { origin: '*', methods: ['GET', 'POST'] }
        });
        this.setupMiddleware();
        this.setupRoutes();
        this.setupSocketEvents();
    }
    setupMiddleware() {
        this.app.use((0, cors_1.default)());
        this.app.use(express_1.default.json());
        this.app.use(express_1.default.static(path_1.default.join(process.cwd(), 'public')));
    }
    setupRoutes() {
        this.app.get('/api/status', (req, res) => {
            res.json({ status: 'online', timestamp: Date.now() });
        });
        // Veritabanından işlemleri getir
        this.app.get('/api/trades', async (req, res) => {
            try {
                const trades = await DatabaseService_1.DatabaseService.getRecentTrades(500);
                res.json(trades);
            }
            catch (err) {
                console.error('Veritabanı hatası:', err);
                res.status(500).json({ error: 'Veritabanı hatası' });
            }
        });
        // Veritabanından performans metriklerini getir
        this.app.get('/api/performance', async (req, res) => {
            try {
                const metrics = await DatabaseService_1.DatabaseService.getPerformanceMetrics(100);
                res.json(metrics);
            }
            catch (err) {
                res.status(500).json({ error: 'Veritabanı hatası' });
            }
        });
    }
    setupSocketEvents() {
        this.io.on('connection', (socket) => {
            console.log('📱 Yeni dashboard bağlantısı:', socket.id);
            socket.on('disconnect', () => {
                console.log('📱 Dashboard bağlantısı koptu:', socket.id);
            });
        });
    }
    addChange(change) {
        this.lastChanges.unshift(`${new Date().toLocaleTimeString()} - ${change}`);
        if (this.lastChanges.length > 20)
            this.lastChanges.pop();
        this.io.emit('lastChanges', this.lastChanges);
    }
    start() {
        this.server.listen(this.port, () => {
            console.log(`📊 Dashboard: http://localhost:${this.port}`);
        });
    }
    sendOpportunity(opportunity) {
        this.io.emit('opportunity', opportunity);
        this.addChange(`🔔 Fırsat: ${opportunity.cycleName} (${(opportunity.profitRatio * 100).toFixed(2)}%)`);
    }
    sendTrade(trade) {
        this.io.emit('trade', trade);
        this.addChange(`💰 İşlem: ${trade.cycleName} - ${trade.success ? 'Başarılı' : 'Başarısız'} (Kâr: ${trade.profitUSDT?.toFixed(2)} USDT)`);
    }
    sendRiskUpdate(risk) {
        this.io.emit('risk', risk);
    }
    sendBotStatus(status) {
        this.io.emit('botStatus', { status, timestamp: Date.now() });
        this.addChange(`🤖 Bot durumu: ${status === 'online' ? 'Çevrimiçi' : 'Çevrimdışı'}`);
    }
    sendWalletBalance(balance) {
        this.io.emit('wallet', { balance, timestamp: Date.now() });
    }
    sendPerformanceReport(report) {
        this.io.emit('performance', report);
    }
    setBotStartTime(startTime) {
        this.io.emit('botStartTime', { startTime: startTime.toISOString() });
    }
    sendRiskProfile(profile, maxTrade, minProfit, symbolCount) {
        this.io.emit('riskProfile', { profile, maxTrade, minProfit, symbolCount });
    }
    sendSymbolList(symbols) {
        this.io.emit('symbolList', symbols);
    }
}
exports.DashboardServer = DashboardServer;
