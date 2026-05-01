// src/models/Cycle.ts
export interface TradeStep {
  symbol: string;
  side: 'BUY' | 'SELL';
  fromAsset: string;
  toAsset: string;
}

export interface ArbitrageCycle {
  name: string;
  steps: TradeStep[];
}