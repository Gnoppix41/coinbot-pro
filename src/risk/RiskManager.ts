// src/risk/RiskManager.ts
export class RiskManager {
  protected maxDailyLoss: number;  // private -> protected
  private dailyLoss = 0;
  private tradeCount = 0;
  private lastResetDate = new Date().toDateString();

  constructor(maxDailyLoss: number, private maxDailyTradeCount: number) {
    this.maxDailyLoss = maxDailyLoss;
  }

  canTrade(amountUSDT: number, expectedProfit: number): boolean {
    this.resetIfNewDay();
    if (this.tradeCount >= this.maxDailyTradeCount) {
      console.log('⚠️ Günlük işlem limitine ulaşıldı.');
      return false;
    }
    if (expectedProfit < 0 && (this.dailyLoss + Math.abs(expectedProfit)) > this.maxDailyLoss) {
      console.log('⚠️ Günlük zarar limiti aşılacak, işlem reddedildi.');
      return false;
    }
    return true;
  }

  recordTrade(profitUSDT: number) {
    this.resetIfNewDay();
    this.tradeCount++;
    if (profitUSDT < 0) this.dailyLoss += Math.abs(profitUSDT);
  }

  getDailyLoss(): number {
    return this.dailyLoss;
  }

  getTradeCount(): number {
    return this.tradeCount;
  }

  private resetIfNewDay() {
    const today = new Date().toDateString();
    if (today !== this.lastResetDate) {
      this.dailyLoss = 0;
      this.tradeCount = 0;
      this.lastResetDate = today;
      console.log('📅 Günlük risk sayaçları sıfırlandı.');
    }
  }
}