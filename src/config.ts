import dotenv from 'dotenv';
import { CredentialManager } from './security/CredentialManager';
import { getUserConfig } from './utils/userPrompts';
import { UserConfig } from './types';

dotenv.config();

console.log('Secret uzunluğu:', process.env.BINANCE_API_SECRET?.length);
console.log('API Key uzunluğu:', process.env.BINANCE_API_KEY?.length);

let userConfig: UserConfig | null = null;
const credentialManager = CredentialManager.getInstance();

// Eğer vault'ta yoksa env'den al ve vault'a kaydet
if (process.env.BINANCE_API_KEY && !credentialManager.hasCredential('BINANCE_API_KEY')) {
  credentialManager.setCredential('BINANCE_API_KEY', process.env.BINANCE_API_KEY);
}
if (process.env.BINANCE_API_SECRET && !credentialManager.hasCredential('BINANCE_API_SECRET')) {
  credentialManager.setCredential('BINANCE_API_SECRET', process.env.BINANCE_API_SECRET);
}

export async function loadUserConfig(): Promise<UserConfig> {
  if (!userConfig) {
    userConfig = await getUserConfig();
    process.env.MAX_TRADE_AMOUNT_USDT = userConfig.maxTradeAmountUSDT.toString();
    process.env.MIN_PROFIT_RATIO = userConfig.minProfitRatio.toString();
  }
  return userConfig;
}

export const config = {
  binance: {
    apiKey: credentialManager.getCredential('BINANCE_API_KEY') || '',
    apiSecret: credentialManager.getCredential('BINANCE_API_SECRET') || '',
    tradeMode: (process.env.TRADE_MODE || 'TESTNET') as 'TESTNET' | 'LIVE',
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

export function updateConfigFromUser(user: UserConfig) {
  config.trading.maxTradeAmountUSDT = user.maxTradeAmountUSDT;
  config.trading.minProfitRatio = user.minProfitRatio;
  config.trading.maxDailyLossUSDT = user.maxDailyLossUSDT;
  config.trading.maxDailyTradeCount = user.maxDailyTradeCount;
}