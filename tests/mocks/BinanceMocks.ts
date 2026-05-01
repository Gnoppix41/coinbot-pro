export const mockOrderBookSnapshot = {
  bids: [["50000.00", "0.5"] as [string, string], ["49990.00", "1.2"] as [string, string]],
  asks: [["50010.00", "0.8"] as [string, string], ["50020.00", "1.0"] as [string, string]]
};

export const mockDepthEvent = {
  stream: "btcusdt@depth20@100ms",
  data: {
    e: "depthUpdate",
    E: 123456789,
    s: "BTCUSDT",
    U: 1,
    u: 2,
    b: [["50000.00", "0.6"] as [string, string]],
    a: [["50010.00", "0.7"] as [string, string]]
  }
};

export const mockAccountBalance = {
  balances: [
    { asset: "USDT", free: "1000.00", locked: "0.00" },
    { asset: "BTC", free: "0.01", locked: "0.00" }
  ]
};

export const mockOrderResponse = {
  symbol: "BTCUSDT",
  orderId: 12345,
  executedQty: "0.001",
  cummulativeQuoteQty: "50.00",
  status: "FILLED"
};