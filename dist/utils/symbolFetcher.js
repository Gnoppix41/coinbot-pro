"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.fetchUSDTSPairs = fetchUSDTSPairs;
exports.fetchSymbolMap = fetchSymbolMap;
const axios_1 = __importDefault(require("axios"));
const STABLE_COINS = new Set(['USDC', 'BUSD', 'DAI', 'USDP', 'TUSD', 'FDUSD', 'USDD', 'FRAX', 'LUSD']);
async function fetchUSDTSPairs(limit, excludeStables = true) {
    try {
        const exchangeInfoRes = await axios_1.default.get('https://api.binance.com/api/v3/exchangeInfo');
        let allSymbols = exchangeInfoRes.data.symbols
            .filter((s) => s.quoteAsset === 'USDT' && s.status === 'TRADING')
            .map((s) => s.symbol.toLowerCase());
        if (excludeStables) {
            allSymbols = allSymbols.filter((sym) => {
                const base = sym.replace('usdt', '').toUpperCase();
                return !STABLE_COINS.has(base);
            });
        }
        if (!limit)
            return allSymbols;
        const tickerRes = await axios_1.default.get('https://api.binance.com/api/v3/ticker/24hr');
        const volumeMap = new Map();
        for (const ticker of tickerRes.data) {
            const sym = ticker.symbol.toLowerCase();
            if (allSymbols.includes(sym)) {
                volumeMap.set(sym, parseFloat(ticker.quoteVolume));
            }
        }
        const sorted = allSymbols.sort((a, b) => (volumeMap.get(b) || 0) - (volumeMap.get(a) || 0));
        const top = sorted.slice(0, limit);
        console.log(`📊 Toplam ${allSymbols.length} USDT çifti (stablecoin'ler filtrelendi), hacme göre ilk ${top.length} seçildi.`);
        return top;
    }
    catch (err) {
        console.error('fetchUSDTSPairs hatası:', err);
        throw err;
    }
}
async function fetchSymbolMap() {
    const res = await axios_1.default.get('https://api.binance.com/api/v3/exchangeInfo');
    const map = new Map();
    for (const s of res.data.symbols) {
        if (s.status === 'TRADING') {
            map.set(s.symbol.toLowerCase(), { base: s.baseAsset, quote: s.quoteAsset });
        }
    }
    return map;
}
