import fs from 'fs';
import csv from 'csv-parser';

export interface OrderBookSnapshot {
  timestamp: number;
  bids: [string, string][];
  asks: [string, string][];
}

export class DataLoader {
  static async loadOrderBookSnapshotsFromCSV(filePath: string): Promise<OrderBookSnapshot[]> {
    return new Promise((resolve, reject) => {
      const results: OrderBookSnapshot[] = [];
      fs.createReadStream(filePath)
        .pipe(csv())
        .on('data', (row) => {
          results.push({
            timestamp: parseInt(row.timestamp),
            bids: JSON.parse(row.bids),
            asks: JSON.parse(row.asks)
          });
        })
        .on('end', () => resolve(results))
        .on('error', reject);
    });
  }

  static async loadAllSymbolsData(symbols: string[], dataDir: string): Promise<Map<string, OrderBookSnapshot[]>> {
    const dataMap = new Map<string, OrderBookSnapshot[]>();
    for (const symbol of symbols) {
      const filePath = `${dataDir}/${symbol}.csv`;
      if (fs.existsSync(filePath)) {
        const snapshots = await this.loadOrderBookSnapshotsFromCSV(filePath);
        dataMap.set(symbol, snapshots);
      }
    }
    return dataMap;
  }
}