import axios from 'axios';
import crypto from 'crypto';

export async function getAccountBalance(apiKey: string, apiSecret: string): Promise<{ asset: string; free: number; locked: number }[]> {
  const timestamp = Date.now();
  const recvWindow = 5000;
  const params: { [key: string]: number } = { timestamp, recvWindow };
  const queryString = Object.keys(params).sort().map(k => `${k}=${params[k]}`).join('&');
  const signature = crypto.createHmac('sha256', apiSecret).update(queryString).digest('hex');
  const url = `https://api.binance.com/api/v3/account?${queryString}&signature=${signature}`;
  const response = await axios.get(url, { headers: { 'X-MBX-APIKEY': apiKey } });
  return response.data.balances.filter((b: any) => parseFloat(b.free) > 0 || parseFloat(b.locked) > 0);
}