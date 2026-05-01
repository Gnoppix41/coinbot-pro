"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const RiskManager_1 = require("../../../src/risk/RiskManager");
describe('RiskManager', () => {
    let riskManager;
    beforeEach(() => {
        riskManager = new RiskManager_1.RiskManager(10, 5);
    });
    test('canTrade returns true when limits not exceeded', () => {
        expect(riskManager.canTrade(1, 0.5)).toBe(true);
    });
    test('canTrade returns false when trade count exceeds limit', () => {
        for (let i = 0; i < 5; i++) {
            riskManager.recordTrade(1);
        }
        expect(riskManager.canTrade(1, 0.5)).toBe(false);
    });
    test('canTrade returns false when daily loss would exceed limit', () => {
        riskManager.recordTrade(-9);
        expect(riskManager.canTrade(1, -2)).toBe(false);
    });
    test('getDailyLoss returns correct accumulated loss', () => {
        riskManager.recordTrade(-3);
        riskManager.recordTrade(-2);
        expect(riskManager.getDailyLoss()).toBe(5);
    });
    test('getTradeCount returns correct count', () => {
        riskManager.recordTrade(1);
        riskManager.recordTrade(2);
        expect(riskManager.getTradeCount()).toBe(2);
    });
});
