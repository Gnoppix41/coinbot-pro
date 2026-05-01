"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.TelegramNotifier = void 0;
const axios_1 = __importDefault(require("axios"));
class TelegramNotifier {
    constructor() {
        this.botToken = process.env.TELEGRAM_BOT_TOKEN || '';
        this.chatId = process.env.TELEGRAM_CHAT_ID || '';
    }
    async sendMessage(text) {
        if (!this.botToken || !this.chatId)
            return;
        try {
            await axios_1.default.post(`https://api.telegram.org/bot${this.botToken}/sendMessage`, {
                chat_id: this.chatId,
                text,
                parse_mode: 'HTML'
            });
        }
        catch (err) {
            console.error('Telegram hatası:', err);
        }
    }
    async sendBotStart() { await this.sendMessage('🚀 Bot Başladı'); }
    async sendBotStop() { await this.sendMessage('🛑 Bot Durduruldu'); }
    async sendOpportunity(cycleName, profitRatio) {
        await this.sendMessage(`🔔 Fırsat: ${cycleName} (${(profitRatio * 100).toFixed(4)}%)`);
    }
    async sendTradeSuccess(cycleName, profitUSDT) {
        await this.sendMessage(`✅ İşlem Başarılı: ${cycleName} +${profitUSDT.toFixed(4)} USDT`);
    }
    async sendTradeFailure(cycleName, error) {
        await this.sendMessage(`❌ İşlem Başarısız: ${cycleName}\nHata: ${error}`);
    }
    async sendErrorAlert(error) {
        await this.sendMessage(`⚠️ Hata: ${error}`);
    }
    async sendDailyReport(profit, trades, winRate, drawdown) {
        await this.sendMessage(`📊 Günlük Rapor\nKâr: ${profit.toFixed(2)} USDT\nİşlem: ${trades}\nKazanma Oranı: ${(winRate * 100).toFixed(2)}%\nMax Drawdown: ${drawdown.toFixed(2)} USDT`);
    }
}
exports.TelegramNotifier = TelegramNotifier;
