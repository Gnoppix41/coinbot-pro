"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.DataLoader = void 0;
const fs_1 = __importDefault(require("fs"));
const csv_parser_1 = __importDefault(require("csv-parser"));
class DataLoader {
    static async loadOrderBookSnapshotsFromCSV(filePath) {
        return new Promise((resolve, reject) => {
            const results = [];
            fs_1.default.createReadStream(filePath)
                .pipe((0, csv_parser_1.default)())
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
    static async loadAllSymbolsData(symbols, dataDir) {
        const dataMap = new Map();
        for (const symbol of symbols) {
            const filePath = `${dataDir}/${symbol}.csv`;
            if (fs_1.default.existsSync(filePath)) {
                const snapshots = await this.loadOrderBookSnapshotsFromCSV(filePath);
                dataMap.set(symbol, snapshots);
            }
        }
        return dataMap;
    }
}
exports.DataLoader = DataLoader;
