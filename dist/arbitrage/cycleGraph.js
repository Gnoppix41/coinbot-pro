"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.buildCycleGraph = buildCycleGraph;
exports.getAffectedCycles = getAffectedCycles;
/**
 * Her sembolün hangi cycle indekslerinde geçtiğini tutan bir harita oluşturur.
 * @param cycles tüm döngüler
 * @returns Map(symbol -> Set(cycleIndex))
 */
function buildCycleGraph(cycles) {
    const graph = new Map();
    for (let idx = 0; idx < cycles.length; idx++) {
        const cycle = cycles[idx];
        for (const step of cycle.steps) {
            const symbol = step.symbol.toLowerCase();
            if (!graph.has(symbol))
                graph.set(symbol, new Set());
            graph.get(symbol).add(idx);
        }
    }
    console.log(`🔗 Cycle graph oluşturuldu: ${graph.size} sembol, ${cycles.length} döngü`);
    return graph;
}
/**
 * Değişen semboller listesine göre etkilenen cycle indekslerini döndürür.
 */
function getAffectedCycles(changedSymbols, cycleGraph) {
    const affected = new Set();
    for (const sym of changedSymbols) {
        const indices = cycleGraph.get(sym);
        if (indices)
            indices.forEach(i => affected.add(i));
    }
    return affected;
}
