import axios from 'axios';

class Notifier {
  private botToken: string | undefined;
  private chatId: string | undefined;

  constructor() {
    this.botToken = process.env.TELEGRAM_BOT_TOKEN;
    this.chatId = process.env.TELEGRAM_CHAT_ID;
  }

  async sendTelegram(message: string): Promise<void> {
    if (!this.botToken || !this.chatId) {
      console.warn('Telegram bildirimi için token veya chat ID eksik.');
      return;
    }
    try {
      const url = `https://api.telegram.org/bot${this.botToken}/sendMessage`;
      await axios.post(url, {
        chat_id: this.chatId,
        text: message,
        parse_mode: 'HTML'
      });
    } catch (err) {
      console.error('Telegram mesajı gönderilemedi:', err);
    }
  }

  async sendTradeAlert(cycleName: string, profitUSDT: number, success: boolean) {
    const emoji = success ? '✅' : '❌';
    const message = `${emoji} <b>İşlem ${success ? 'Başarılı' : 'Başarısız'}</b>\nDöngü: ${cycleName}\nKâr: ${profitUSDT.toFixed(4)} USDT`;
    await this.sendTelegram(message);
  }

  async sendOpportunityAlert(cycleName: string, profitRatio: number) {
    const message = `🔔 <b>Arbitraj Fırsatı!</b>\nDöngü: ${cycleName}\nKâr: ${(profitRatio * 100).toFixed(4)}%`;
    await this.sendTelegram(message);
  }

  async sendErrorAlert(error: string) {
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

export const notifier = new Notifier();