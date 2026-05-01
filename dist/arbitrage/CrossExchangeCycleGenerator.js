"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.generateCrossExchangeCycles = generateCrossExchangeCycles;
function generateCrossExchangeCycles(exchanges, symbols) {
    const cycles = [];
    for (const asset of symbols) {
        for (const exchangeA of exchanges) {
            for (const exchangeB of exchanges) {
                if (exchangeA === exchangeB)
                    continue;
                // USDT -> asset on exchangeA (BUY)
                // asset -> USDT on exchangeB (SELL)
                cycles.push({
                    name: `USDT->${asset}(${exchangeA.getName()})->USDT(${exchangeB.getName()})`,
                    steps: [
                        { symbol: `${asset}USDT`, side: 'BUY', fromAsset: 'USDT', toAsset: asset },
                        { symbol: `${asset}USDT`, side: 'SELL', fromAsset: asset, toAsset: 'USDT' }
                    ]
                });
            }
        }
    }
    return cycles;
}
