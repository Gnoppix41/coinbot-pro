import express from 'express';
import http from 'http';
import { Server as SocketServer } from 'socket.io';
import cors from 'cors';
import path from 'path';
import { DatabaseService } from '../database/DatabaseService';

export class DashboardServer {
  private app: express.Application;
  private server: http.Server;
  private io: SocketServer;
  private port: number;
  private lastChanges: string[] = [];

  constructor(port: number = 8080) {
    this.port = port;
    this.app = express();
    this.server = http.createServer(this.app);
    this.io = new SocketServer(this.server, {
      cors: { origin: '*', methods: ['GET', 'POST'] }
    });
    this.setupMiddleware();
    this.setupRoutes();
    this.setupSocketEvents();
  }

  private setupMiddleware() {
    this.app.use(cors());
    this.app.use(express.json());
    this.app.use(express.static(path.join(process.cwd(), 'public')));
  }

  private setupRoutes() {
    this.app.get('/api/status', (req, res) => {
      res.json({ status: 'online', timestamp: Date.now() });
    });

    // Veritabanından işlemleri getir
    this.app.get('/api/trades', async (req, res) => {
      try {
        const trades = await DatabaseService.getRecentTrades(500);
        res.json(trades);
      } catch (err) {
        console.error('Veritabanı hatası:', err);
        res.status(500).json({ error: 'Veritabanı hatası' });
      }
    });

    // Veritabanından performans metriklerini getir
    this.app.get('/api/performance', async (req, res) => {
      try {
        const metrics = await DatabaseService.getPerformanceMetrics(100);
        res.json(metrics);
      } catch (err) {
        res.status(500).json({ error: 'Veritabanı hatası' });
      }
    });
  }

  private setupSocketEvents() {
    this.io.on('connection', (socket) => {
      console.log('📱 Yeni dashboard bağlantısı:', socket.id);
      socket.on('disconnect', () => {
        console.log('📱 Dashboard bağlantısı koptu:', socket.id);
      });
    });
  }

  private addChange(change: string) {
    this.lastChanges.unshift(`${new Date().toLocaleTimeString()} - ${change}`);
    if (this.lastChanges.length > 20) this.lastChanges.pop();
    this.io.emit('lastChanges', this.lastChanges);
  }

  public start() {
    this.server.listen(this.port, () => {
      console.log(`📊 Dashboard: http://localhost:${this.port}`);
    });
  }

  public sendOpportunity(opportunity: any) {
    this.io.emit('opportunity', opportunity);
    this.addChange(`🔔 Fırsat: ${opportunity.cycleName} (${(opportunity.profitRatio*100).toFixed(2)}%)`);
  }

  public sendTrade(trade: any) {
    this.io.emit('trade', trade);
    this.addChange(`💰 İşlem: ${trade.cycleName} - ${trade.success ? 'Başarılı' : 'Başarısız'} (Kâr: ${trade.profitUSDT?.toFixed(2)} USDT)`);
  }

  public sendRiskUpdate(risk: any) {
    this.io.emit('risk', risk);
  }

  public sendBotStatus(status: string) {
    this.io.emit('botStatus', { status, timestamp: Date.now() });
    this.addChange(`🤖 Bot durumu: ${status === 'online' ? 'Çevrimiçi' : 'Çevrimdışı'}`);
  }

  public sendWalletBalance(balance: number) {
    this.io.emit('wallet', { balance, timestamp: Date.now() });
  }

  public sendPerformanceReport(report: any) {
    this.io.emit('performance', report);
  }

  public setBotStartTime(startTime: Date) {
    this.io.emit('botStartTime', { startTime: startTime.toISOString() });
  }

  public sendRiskProfile(profile: string, maxTrade: number, minProfit: number, symbolCount: number) {
    this.io.emit('riskProfile', { profile, maxTrade, minProfit, symbolCount });
  }

  public sendSymbolList(symbols: string[]) {
    this.io.emit('symbolList', symbols);
  }
}