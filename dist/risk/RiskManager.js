"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.RiskManager = void 0;
// src/risk/RiskManager.ts
class RiskManager {
    constructor(maxDailyLoss, maxDailyTradeCount) {
        this.maxDailyTradeCount = maxDailyTradeCount;
        this.dailyLoss = 0;
        this.tradeCount = 0;
        this.lastResetDate = new Date().toDateString();
        this.maxDailyLoss = maxDailyLoss;
    }
    canTrade(amountUSDT, expectedProfit) {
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
    recordTrade(profitUSDT) {
        this.resetIfNewDay();
        this.tradeCount++;
        if (profitUSDT < 0)
            this.dailyLoss += Math.abs(profitUSDT);
    }
    getDailyLoss() {
        return this.dailyLoss;
    }
    getTradeCount() {
        return this.tradeCount;
    }
    resetIfNewDay() {
        const today = new Date().toDateString();
        if (today !== this.lastResetDate) {
            this.dailyLoss = 0;
            this.tradeCount = 0;
            this.lastResetDate = today;
            console.log('📅 Günlük risk sayaçları sıfırlandı.');
        }
    }
}
exports.RiskManager = RiskManager;
