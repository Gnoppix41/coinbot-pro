"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.config = void 0;
exports.loadUserConfig = loadUserConfig;
exports.updateConfigFromUser = updateConfigFromUser;
const dotenv_1 = __importDefault(require("dotenv"));
const CredentialManager_1 = require("./security/CredentialManager");
const userPrompts_1 = require("./utils/userPrompts");
dotenv_1.default.config();
let userConfig = null;
const credentialManager = CredentialManager_1.CredentialManager.getInstance();
// Eğer vault'ta yoksa env'den al ve vault'a kaydet
if (process.env.BINANCE_API_KEY && !credentialManager.hasCredential('BINANCE_API_KEY')) {
    credentialManager.setCredential('BINANCE_API_KEY', process.env.BINANCE_API_KEY);
}
if (process.env.BINANCE_API_SECRET && !credentialManager.hasCredential('BINANCE_API_SECRET')) {
    credentialManager.setCredential('BINANCE_API_SECRET', process.env.BINANCE_API_SECRET);
}
async function loadUserConfig() {
    if (!userConfig) {
        userConfig = await (0, userPrompts_1.getUserConfig)();
        process.env.MAX_TRADE_AMOUNT_USDT = userConfig.maxTradeAmountUSDT.toString();
        process.env.MIN_PROFIT_RATIO = userConfig.minProfitRatio.toString();
    }
    return userConfig;
}
exports.config = {
    binance: {
        apiKey: credentialManager.getCredential('BINANCE_API_KEY') || '',
        apiSecret: credentialManager.getCredential('BINANCE_API_SECRET') || '',
        tradeMode: (process.env.TRADE_MODE || 'TESTNET'),
        restBaseUrl: process.env.TRADE_MODE === 'LIVE'
            ? 'https://api.binance.com'
            : 'https://testnet.binance.vision',
        wsStreamUrl: process.env.TRADE_MODE === 'LIVE'
            ? 'wss://stream.binance.com:9443/stream'
            : 'wss://testnet.binance.vision/stream',
        wsTradeUrl: process.env.TRADE_MODE === 'LIVE'
            ? 'wss://ws-api.binance.com:443/ws-api/v3'
            : 'wss://testnet.binance.vision/ws-api/v3'
    },
    trading: {
        maxTradeAmountUSDT: parseFloat(process.env.MAX_TRADE_AMOUNT_USDT || '20'),
        minProfitRatio: parseFloat(process.env.MIN_PROFIT_RATIO || '0.002'),
        maxDailyLossUSDT: parseFloat(process.env.MAX_DAILY_LOSS_USDT || '5'),
        maxDailyTradeCount: parseInt(process.env.MAX_DAILY_TRADE_COUNT || '100'),
        orderCooldownMs: 1000
    }
};
function updateConfigFromUser(user) {
    exports.config.trading.maxTradeAmountUSDT = user.maxTradeAmountUSDT;
    exports.config.trading.minProfitRatio = user.minProfitRatio;
    exports.config.trading.maxDailyLossUSDT = user.maxDailyLossUSDT;
    exports.config.trading.maxDailyTradeCount = user.maxDailyTradeCount;
}
