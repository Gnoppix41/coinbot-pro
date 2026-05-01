import { OpportunityFinder } from '../../../src/arbitrage/OpportunityFinder';
import { BinanceOrderBook } from '../../../src/exchanges/binance/BinanceOrderBook';
import { ArbitrageCycle } from '../../../src/models/Cycle';
import { mockOrderBookSnapshot } from '../../mocks/BinanceMocks';

describe('OpportunityFinder', () => {
  let finder: OpportunityFinder;
  let orderBooks: Map<string, BinanceOrderBook>;
  let cycleGraph: Map<string, Set<number>>;
  let testCycle: ArbitrageCycle;

  beforeEach(() => {
    orderBooks = new Map();
    const btcusdt = new BinanceOrderBook('btcusdt');
    btcusdt.loadSnapshot(mockOrderBookSnapshot);
    orderBooks.set('btcusdt', btcusdt);
    
    const ethusdt = new BinanceOrderBook('ethusdt');
    ethusdt.loadSnapshot({ bids: [["3000", "1"] as [string, string]], asks: [["3001", "1"] as [string, string]] });
    orderBooks.set('ethusdt', ethusdt);
    
    const ethbtc = new BinanceOrderBook('ethbtc');
    ethbtc.loadSnapshot({ bids: [["0.06", "10"] as [string, string]], asks: [["0.061", "10"] as [string, string]] });
    orderBooks.set('ethbtc', ethbtc);
    
    cycleGraph = new Map();
    testCycle = {
      name: 'USDT->BTC->ETH->USDT',
      steps: [
        { symbol: 'BTCUSDT', side: 'BUY', fromAsset: 'USDT', toAsset: 'BTC' },
        { symbol: 'ETHBTC', side: 'BUY', fromAsset: 'BTC', toAsset: 'ETH' },
        { symbol: 'ETHUSDT', side: 'SELL', fromAsset: 'ETH', toAsset: 'USDT' }
      ]
    };
    cycleGraph.set('btcusdt', new Set([0]));
    cycleGraph.set('ethbtc', new Set([0]));
    cycleGraph.set('ethusdt', new Set([0]));
    
    finder = new OpportunityFinder(orderBooks, cycleGraph);
  });

  test('evaluateCycleSimple returns profit ratio', () => {
    const result = finder.evaluateCycleSimple(testCycle, 100);
    expect(result).not.toBeNull();
    expect(result!.profitRatio).toBeGreaterThan(-1);
    expect(result!.stepsDetails).toHaveLength(3);
  });

  test('scanAffectedCyclesSimple returns opportunities when profit ratio exceeds threshold', () => {
    const changedSymbols = new Set(['btcusdt']);
    const opportunities = finder.scanAffectedCyclesSimple([testCycle], changedSymbols, -0.1, 100);
    expect(opportunities.length).toBeGreaterThan(0);
    expect(opportunities[0].profitRatio).toBeDefined();
  });

  test('scanAffectedCyclesSimple returns empty when no cycles affected', () => {
    const changedSymbols = new Set(['nonexistent']);
    const opportunities = finder.scanAffectedCyclesSimple([testCycle], changedSymbols, 0.001, 100);
    expect(opportunities.length).toBe(0);
  });
});