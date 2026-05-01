"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.TradeExecutor = void 0;
const config_1 = require("../config");
const DatabaseService_1 = require("../database/DatabaseService");
const logger_1 = require("../utils/logger");
class TradeExecutor {
    constructor(restClient, tradeWS, orderBooks, apiKey, apiSecret, riskManager) {
        this.restClient = restClient;
        this.tradeWS = tradeWS;
        this.orderBooks = orderBooks;
        this.apiKey = apiKey;
        this.apiSecret = apiSecret;
        this.riskManager = riskManager;
        this.maxTradeAmountUSDT = config_1.config.trading.maxTradeAmountUSDT;
        this.minProfitRatio = config_1.config.trading.minProfitRatio;
    }
    async placeOrder(symbol, side, quantity) {
        try {
            return await this.tradeWS.placeMarketOrder(symbol, side, quantity);
        }
        catch (wsError) {
            logger_1.logger.warn('WebSocket order hatası, REST deneniyor', { error: wsError.message, symbol });
            return await this.restClient.placeMarketOrder(symbol, side, quantity, this.apiKey, this.apiSecret);
        }
    }
    async execute(cycle, initialAmountUSDT, stepsDetails) {
        if (initialAmountUSDT > this.maxTradeAmountUSDT) {
            console.log(`❌ İşlem büyüklüğü limiti aştı: ${initialAmountUSDT} > ${this.maxTradeAmountUSDT}`);
            return false;
        }
        const currentProfit = this.reEvaluateProfit(cycle, initialAmountUSDT);
        if (!currentProfit || currentProfit.profitRatio < this.minProfitRatio) {
            console.log(`⚠️ Kâr eşiğin altında, işlem iptal. Kâr: ${currentProfit?.profitRatio}`);
            return false;
        }
        console.log(`🚀 İşlem başlatılıyor: ${cycle.name}, miktar: ${initialAmountUSDT} USDT, beklenen kâr: ${(currentProfit.profitRatio * 100).toFixed(4)}%`);
        let currentAmount = initialAmountUSDT;
        let currentAsset = 'USDT';
        let tradeDetails = [];
        for (let i = 0; i < cycle.steps.length; i++) {
            const step = cycle.steps[i];
            const orderBook = this.orderBooks.get(step.symbol.toLowerCase());
            if (!orderBook) {
                console.error(`Order book bulunamadı: ${step.symbol}`);
                return false;
            }
            if (step.side === 'BUY') {
                const price = orderBook.getBestAsk();
                if (!price) {
                    console.error(`Fiyat bulunamadı: ${step.symbol} ask`);
                    return false;
                }
                const quantity = currentAmount / price;
                try {
                    const result = await this.placeOrder(step.symbol, 'BUY', quantity);
                    console.log(`✅ Adım ${i + 1}: ${step.symbol} ALIM - Miktar: ${quantity} @ ${price} -> Sonuç:`, result);
                    const executedQty = parseFloat(result.executedQty);
                    currentAmount = executedQty;
                    currentAsset = step.toAsset;
                    tradeDetails.push({ step: i + 1, symbol: step.symbol, side: 'BUY', price, quantity, executedQty, result });
                }
                catch (err) {
                    console.error(`❌ Adım ${i + 1} ALIM hatası:`, err);
                    return false;
                }
            }
            else {
                const price = orderBook.getBestBid();
                if (!price) {
                    console.error(`Fiyat bulunamadı: ${step.symbol} bid`);
                    return false;
                }
                try {
                    const result = await this.placeOrder(step.symbol, 'SELL', currentAmount);
                    console.log(`✅ Adım ${i + 1}: ${step.symbol} SATIŞ - Miktar: ${currentAmount} @ ${price} -> Sonuç:`, result);
                    const receivedQuote = parseFloat(result.cummulativeQuoteQty);
                    currentAmount = receivedQuote;
                    currentAsset = step.toAsset;
                    tradeDetails.push({ step: i + 1, symbol: step.symbol, side: 'SELL', price, quantity: currentAmount, receivedQuote, result });
                }
                catch (err) {
                    console.error(`❌ Adım ${i + 1} SATIŞ hatası:`, err);
                    return false;
                }
            }
            await this.sleep(50);
        }
        const profitUSDT = currentAmount - initialAmountUSDT;
        console.log(`🎉 İşlem tamamlandı! ${cycle.name} -> ${currentAmount} ${currentAsset} (Kâr: ${profitUSDT.toFixed(4)} USDT)`);
        // Veritabanına kaydet
        try {
            await DatabaseService_1.DatabaseService.saveTrade({
                cycleName: cycle.name,
                success: true,
                profitUSDT: profitUSDT,
                amountUSDT: initialAmountUSDT,
                details: tradeDetails
            });
        }
        catch (dbError) {
            logger_1.logger.error('Veritabanına işlem kaydedilemedi', { error: dbError.message });
        }
        return true;
    }
    reEvaluateProfit(cycle, initialAmount) {
        let amount = initialAmount;
        for (const step of cycle.steps) {
            const orderBook = this.orderBooks.get(step.symbol.toLowerCase());
            if (!orderBook)
                return null;
            if (step.side === 'BUY') {
                const price = orderBook.getBestAsk();
                if (!price)
                    return null;
                amount = (amount / price) * 0.999;
            }
            else {
                const price = orderBook.getBestBid();
                if (!price)
                    return null;
                amount = (amount * price) * 0.999;
            }
        }
        return { profitRatio: (amount - initialAmount) / initialAmount };
    }
    sleep(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
}
exports.TradeExecutor = TradeExecutor;
