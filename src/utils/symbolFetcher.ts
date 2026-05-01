import axios from 'axios';

const STABLE_COINS = new Set(['USDC', 'BUSD', 'DAI', 'USDP', 'TUSD', 'FDUSD', 'USDD', 'FRAX', 'LUSD']);

export async function fetchUSDTSPairs(limit?: number, excludeStables: boolean = true): Promise<string[]> {
  try {
    const exchangeInfoRes = await axios.get('https://api.binance.com/api/v3/exchangeInfo');
    let allSymbols: string[] = exchangeInfoRes.data.symbols
      .filter((s: any) => s.quoteAsset === 'USDT' && s.status === 'TRADING')
      .map((s: any) => s.symbol.toLowerCase());

    if (excludeStables) {
      allSymbols = allSymbols.filter((sym: string) => {
        const base = sym.replace('usdt', '').toUpperCase();
        return !STABLE_COINS.has(base);
      });
    }

    if (!limit) return allSymbols;

    const tickerRes = await axios.get('https://api.binance.com/api/v3/ticker/24hr');
    const volumeMap = new Map<string, number>();
    for (const ticker of tickerRes.data) {
      const sym = ticker.symbol.toLowerCase();
      if (allSymbols.includes(sym)) {
        volumeMap.set(sym, parseFloat(ticker.quoteVolume));
      }
    }
    const sorted = allSymbols.sort((a: string, b: string) => (volumeMap.get(b) || 0) - (volumeMap.get(a) || 0));
    const top = sorted.slice(0, limit);
    console.log(`📊 Toplam ${allSymbols.length} USDT çifti (stablecoin'ler filtrelendi), hacme göre ilk ${top.length} seçildi.`);
    return top;
  } catch (err) {
    console.error('fetchUSDTSPairs hatası:', err);
    throw err;
  }
}

export async function fetchSymbolMap(): Promise<Map<string, { base: string; quote: string }>> {
  const res = await axios.get('https://api.binance.com/api/v3/exchangeInfo');
  const map = new Map();
  for (const s of res.data.symbols) {
    if (s.status === 'TRADING') {
      map.set(s.symbol.toLowerCase(), { base: s.baseAsset, quote: s.quoteAsset });
    }
  }
  return map;
}