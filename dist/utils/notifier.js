"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.notifier = void 0;
const axios_1 = __importDefault(require("axios"));
class Notifier {
    constructor() {
        this.botToken = process.env.TELEGRAM_BOT_TOKEN;
        this.chatId = process.env.TELEGRAM_CHAT_ID;
    }
    async sendTelegram(message) {
        if (!this.botToken || !this.chatId) {
            console.warn('Telegram bildirimi için token veya chat ID eksik.');
            return;
        }
        try {
            const url = `https://api.telegram.org/bot${this.botToken}/sendMessage`;
            await axios_1.default.post(url, {
                chat_id: this.chatId,
                text: message,
                parse_mode: 'HTML'
            });
        }
        catch (err) {
            console.error('Telegram mesajı gönderilemedi:', err);
        }
    }
    async sendTradeAlert(cycleName, profitUSDT, success) {
        const emoji = success ? '✅' : '❌';
        const message = `${emoji} <b>İşlem ${success ? 'Başarılı' : 'Başarısız'}</b>\nDöngü: ${cycleName}\nKâr: ${profitUSDT.toFixed(4)} USDT`;
        await this.sendTelegram(message);
    }
    async sendOpportunityAlert(cycleName, profitRatio) {
        const message = `🔔 <b>Arbitraj Fırsatı!</b>\nDöngü: ${cycleName}\nKâr: ${(profitRatio * 100).toFixed(4)}%`;
        await this.sendTelegram(message);
    }
    async sendErrorAlert(error) {
        const message = `⚠️ <b>Bot Hatası</b>\n${error}`;
        await this.sendTelegram(message);
    }
    async sendBotStart() {
        const message = `🚀 <b>Bot Başladı</b>\nMod: ${process.env.TRADE_MODE}\nMax İşlem: ${process.env.MAX_TRADE_AMOUNT_USDT} USDT`;
        await this.sendTelegram(message);
    }
    async sendBotStop() {
        const message = `🛑 <b>Bot Durduruldu</b>\nBot kapatıldı.`;
        await this.sendTelegram(message);
    }
}
exports.notifier = new Notifier();
