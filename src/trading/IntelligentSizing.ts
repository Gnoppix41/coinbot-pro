import { BinanceOrderBook } from '../exchanges/binance/BinanceOrderBook';
import { config } from '../config';

export class IntelligentSizing {
  static calculateMaxTradeAmount(
    orderBook: BinanceOrderBook,
    maxSlippagePercent: number = 0.01,
    userMax: number = config.trading.maxTradeAmountUSDT
  ): number {
    const asks = orderBook.getAsks(50);
    if (asks.length === 0) return 0;
    let totalCost = 0, weightedPrice = 0;
    const firstPrice = asks[0][0];
    for (const [price, qty] of asks) {
      const cost = price * qty;
      totalCost += cost;
      weightedPrice += price * cost;
      const avgPrice = weightedPrice / totalCost;
      const slippage = (avgPrice - firstPrice) / firstPrice;
      if (slippage > maxSlippagePercent) {
        const maxAmount = totalCost - cost;
        return Math.min(maxAmount, userMax);
      }
    }
    return Math.min(totalCost, userMax);
  }

  static calculateDynamicTradeAmount(orderBook: BinanceOrderBook, baseAmountUSDT: number): number {
    const maxByDepth = this.calculateMaxTradeAmount(orderBook, 0.01, baseAmountUSDT);
    return Math.max(10, maxByDepth);
  }
}