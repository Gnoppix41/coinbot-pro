"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AdvancedRiskManager = void 0;
const RiskManager_1 = require("./RiskManager");
class AdvancedRiskManager extends RiskManager_1.RiskManager {
    constructor(maxDailyLoss, maxDailyTradeCount) {
        super(maxDailyLoss, maxDailyTradeCount);
        this.winRate = 0.5;
        this.avgWin = 0;
        this.avgLoss = 0;
        this.tradesHistory = [];
        this.atrValues = [];
    }
    // Kelly Criterion: f* = (p * b - q) / b
    // p = win rate, b = average win / average loss
    calculateKellyFraction() {
        if (this.avgLoss === 0)
            return 0.25; // fallback
        const b = this.avgWin / this.avgLoss;
        const q = 1 - this.winRate;
        let kelly = (this.winRate * b - q) / b;
        kelly = Math.min(0.25, Math.max(0, kelly)); // cap between 0 and 0.25
        return kelly;
    }
    // Volatility-based sizing using ATR (simplified)
    calculateVolatilityFactor(currentPrice, atr) {
        if (atr === 0)
            return 1;
        const volatilityPercent = atr / currentPrice;
        // If volatility > 5%, reduce size; if < 1%, increase
        const factor = Math.min(1.5, Math.max(0.5, 0.02 / volatilityPercent));
        return factor;
    }
    updatePerformance(tradeProfit, tradePrice, atr) {
        this.tradesHistory.push(tradeProfit);
        if (this.tradesHistory.length > 100)
            this.tradesHistory.shift();
        // Update win rate
        const wins = this.tradesHistory.filter(p => p > 0).length;
        this.winRate = wins / this.tradesHistory.length;
        const positive = this.tradesHistory.filter(p => p > 0);
        const negative = this.tradesHistory.filter(p => p < 0);
        this.avgWin = positive.reduce((a, b) => a + b, 0) / (positive.length || 1);
        this.avgLoss = Math.abs(negative.reduce((a, b) => a + b, 0)) / (negative.length || 1);
        if (tradePrice && atr) {
            this.atrValues.push(atr);
            if (this.atrValues.length > 20)
                this.atrValues.shift();
        }
    }
    getDynamicTradeAmount(baseAmountUSDT, currentPrice, atr) {
        let amount = baseAmountUSDT;
        // Kelly adjustment
        const kelly = this.calculateKellyFraction();
        amount = amount * kelly;
        // Volatility adjustment
        if (currentPrice && atr) {
            const volFactor = this.calculateVolatilityFactor(currentPrice, atr);
            amount = amount * volFactor;
        }
        // Safety bounds
        amount = Math.min(amount, this.maxDailyLoss * 2);
        amount = Math.max(amount, 5);
        return amount;
    }
}
exports.AdvancedRiskManager = AdvancedRiskManager;
