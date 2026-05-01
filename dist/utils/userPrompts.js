"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getUserConfig = getUserConfig;
const readline_1 = __importDefault(require("readline"));
const types_1 = require("../types");
const rl = readline_1.default.createInterface({
    input: process.stdin,
    output: process.stdout,
});
function question(prompt) {
    return new Promise((resolve) => {
        rl.question(prompt, resolve);
    });
}
async function getUserConfig() {
    console.log(`
========================================
   ÜÇGEN ARBITRAJ BOTU - KURULUM
========================================
`);
    // 1. Profil seçimi
    console.log(`
Risk profilleri:
1) YÜKSEK RİSK - Yüksek kazanç potansiyeli (kâr hedefi %0.05, günlük zarar limiti 20 USDT)
2) ORTA RİSK - Dengeli (kâr hedefi %0.10, günlük zarar limiti 10 USDT)
3) DÜŞÜK RİSK - Güvenli (kâr hedefi %0.20, günlük zarar limiti 5 USDT)
`);
    let profile = 'medium';
    while (true) {
        const answer = await question('Profil seçin (1/2/3): ');
        if (answer === '1') {
            profile = 'high';
            break;
        }
        if (answer === '2') {
            profile = 'medium';
            break;
        }
        if (answer === '3') {
            profile = 'low';
            break;
        }
        console.log('Geçersiz seçim. Lütfen 1, 2 veya 3 girin.');
    }
    // 2. İşlem miktarı (USDT)
    let maxTradeAmountUSDT = 20;
    while (true) {
        const input = await question('Her işlemde kullanılacak maksimum USDT miktarı (10-500): ');
        const num = parseFloat(input);
        if (!isNaN(num) && num >= 10 && num <= 500) {
            maxTradeAmountUSDT = num;
            break;
        }
        console.log('Lütfen 10 ile 500 arasında bir sayı girin.');
    }
    // 3. Coin sayısı (sembol sayısı)
    let symbolCount = 50;
    while (true) {
        const input = await question('Tarama yapılacak coin sayısı (20-200): ');
        const num = parseInt(input);
        if (!isNaN(num) && num >= 20 && num <= 200) {
            symbolCount = num;
            break;
        }
        console.log('Lütfen 20 ile 200 arasında bir sayı girin.');
    }
    rl.close();
    const preset = types_1.profilePresets[profile];
    return {
        profile,
        maxTradeAmountUSDT,
        symbolCount,
        minProfitRatio: preset.minProfitRatio,
        maxDailyLossUSDT: preset.maxDailyLossUSDT,
        maxDailyTradeCount: preset.maxDailyTradeCount,
    };
}
