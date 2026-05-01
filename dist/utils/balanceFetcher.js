"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getAccountBalance = getAccountBalance;
const axios_1 = __importDefault(require("axios"));
const crypto_1 = __importDefault(require("crypto"));
async function getAccountBalance(apiKey, apiSecret) {
    const timestamp = Date.now();
    const recvWindow = 5000;
    const params = { timestamp, recvWindow };
    const queryString = Object.keys(params).sort().map(k => `${k}=${params[k]}`).join('&');
    const signature = crypto_1.default.createHmac('sha256', apiSecret).update(queryString).digest('hex');
    const url = `https://api.binance.com/api/v3/account?${queryString}&signature=${signature}`;
    const response = await axios_1.default.get(url, { headers: { 'X-MBX-APIKEY': apiKey } });
    return response.data.balances.filter((b) => parseFloat(b.free) > 0 || parseFloat(b.locked) > 0);
}
