export type RiskProfile = 'high' | 'medium' | 'low';

export interface UserConfig {
  profile: RiskProfile;
  maxTradeAmountUSDT: number;
  symbolCount: number;
  minProfitRatio: number;
  maxDailyLossUSDT: number;
  maxDailyTradeCount: number;
}

export const profilePresets: Record<RiskProfile, Partial<UserConfig>> = {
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

export interface PerformanceMetrics {
  avgCycleScanMs: number;
  avgDepthProcessMs: number;
  avgTradeExecMs: number;
  totalOpportunities: number;
  totalTrades: number;
}

export interface TradeRecord {
  id: number;
  cycleName: string;
  success: boolean;
  profitUSDT: number;
  amountUSDT: number;
  timestamp: Date;
}