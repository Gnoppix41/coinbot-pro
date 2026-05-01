"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.profilePresets = void 0;
exports.profilePresets = {
    high: {
        minProfitRatio: 0.0005,
        maxDailyLossUSDT: 20,
        maxDailyTradeCount: 200,
    },
    medium: {
        minProfitRatio: 0.001,
        maxDailyLossUSDT: 10,
        maxDailyTradeCount: 100,
    },
    low: {
        minProfitRatio: 0.002,
        maxDailyLossUSDT: 5,
        maxDailyTradeCount: 50,
    },
};
