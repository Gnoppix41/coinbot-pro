"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.OpportunityFinder = void 0;
class OpportunityFinder {
    constructor(orderBooks, cycleGraph) {
        this.orderBooks = orderBooks;
        this.cycleGraph = cycleGraph;
        this.feeRate = 0.001;
    }
    // Basit (slippage'siz) değerlendirme
    evaluateCycleSimple(cycle, tradeAmountUSDT) {
        let amount = tradeAmountUSDT;
        const stepsDetails = [];
        for (const step of cycle.steps) {
            const orderBook = this.orderBooks.get(step.symbol.toLowerCase());
            if (!orderBook)
                return null;
            let price = null;
            if (step.side === 'BUY') {
                price = orderBook.getBestAsk();
                if (!price)
                    return null;
                const quantity = amount / price;
                const afterFeeQty = quantity * (1 - this.feeRate);
                amount = afterFeeQty;
                stepsDetails.push({ step, price, quantity, afterFeeQty });
            }
            else {
                price = orderBook.getBestBid();
                if (!price)
                    return null;
                const received = amount * price;
                const afterFeeRevenue = received * (1 - this.feeRate);
                amount = afterFeeRevenue;
                stepsDetails.push({ step, price, received, afterFeeRevenue });
            }
        }
        const profitRatio = (amount - tradeAmountUSDT) / tradeAmountUSDT;
        return { profitRatio, stepsDetails };
    }
    // Sadece değişen sembollerin döngülerini tara (basit versiyon)
    scanAffectedCyclesSimple(cycles, changedSymbols, minProfitRatio = 0.001, tradeAmountUSDT = 10) {
        if (!this.cycleGraph)
            return [];
        const affectedCycleIndices = new Set();
        for (const sym of changedSymbols) {
            const indices = this.cycleGraph.get(sym);
            if (indices)
                indices.forEach(i => affectedCycleIndices.add(i));
        }
        const opportunities = [];
        for (const idx of affectedCycleIndices) {
            const result = this.evaluateCycleSimple(cycles[idx], tradeAmountUSDT);
            if (result && result.profitRatio > minProfitRatio) {
                opportunities.push({ cycle: cycles[idx], profitRatio: result.profitRatio, stepsDetails: result.stepsDetails });
            }
        }
        return opportunities;
    }
    // Slippage'li değerlendirme (eski, gerekirse kullanılabilir)
    evaluateCycleWithSlippage(cycle, tradeAmountUSDT) {
        // ... (önceki kod, uzun olduğu için yazmıyorum, ama aynı kalabilir)
        return null;
    }
}
exports.OpportunityFinder = OpportunityFinder;
