import axios from 'axios';

export class TelegramNotifier {
  private botToken: string;
  private chatId: string;

  constructor() {
    this.botToken = process.env.TELEGRAM_BOT_TOKEN || '';
    this.chatId = process.env.TELEGRAM_CHAT_ID || '';
  }

  private async sendMessage(text: string) {
    if (!this.botToken || !this.chatId) return;
    try {
      await axios.post(`https://api.telegram.org/bot${this.botToken}/sendMessage`, {
        chat_id: this.chatId,
        text,
        parse_mode: 'HTML'
      });
    } catch (err) {
      console.error('Telegram hatası:', err);
    }
  }

  async sendBotStart() { await this.sendMessage('🚀 Bot Başladı'); }
  async sendBotStop() { await this.sendMessage('🛑 Bot Durduruldu'); }
  async sendOpportunity(cycleName: string, profitRatio: number) {
    await this.sendMessage(`🔔 Fırsat: ${cycleName} (${(profitRatio*100).toFixed(4)}%)`);
  }
  async sendTradeSuccess(cycleName: string, profitUSDT: number) {
    await this.sendMessage(`✅ İşlem Başarılı: ${cycleName} +${profitUSDT.toFixed(4)} USDT`);
  }
  async sendTradeFailure(cycleName: string, error: string) {
    await this.sendMessage(`❌ İşlem Başarısız: ${cycleName}\nHata: ${error}`);
  }
  async sendErrorAlert(error: string) {
    await this.sendMessage(`⚠️ Hata: ${error}`);
  }
  async sendDailyReport(profit: number, trades: number, winRate: number, drawdown: number) {
    await this.sendMessage(`📊 Günlük Rapor\nKâr: ${profit.toFixed(2)} USDT\nİşlem: ${trades}\nKazanma Oranı: ${(winRate*100).toFixed(2)}%\nMax Drawdown: ${drawdown.toFixed(2)} USDT`);
  }
}