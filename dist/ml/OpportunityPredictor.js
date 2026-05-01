"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.OpportunityPredictor = void 0;
class OpportunityPredictor {
    constructor() {
        this.weights = [];
        this.history = [];
    }
    // Özellikler: spread, volatility, volume, hourOfDay
    extractFeatures(orderBooks, cycle) {
        // Örnek: spread ortalama, volatilite, işlem hacmi, saat
        const spread = 0.001; // placeholder
        const volatility = 0.02;
        const volume = 1000000;
        const hour = new Date().getHours() / 24;
        return [spread, volatility, volume, hour];
    }
    train() {
        if (this.history.length < 50)
            return;
        // Basit lineer regresyon (gradient descent)
        const lr = 0.01;
        const epochs = 100;
        let weights = new Array(this.history[0].features.length).fill(0.1);
        for (let epoch = 0; epoch < epochs; epoch++) {
            let gradient = new Array(weights.length).fill(0);
            for (const sample of this.history) {
                const pred = weights.reduce((sum, w, i) => sum + w * sample.features[i], 0);
                const error = sample.profit - pred;
                for (let i = 0; i < weights.length; i++) {
                    gradient[i] += error * sample.features[i];
                }
            }
            for (let i = 0; i < weights.length; i++) {
                weights[i] += lr * gradient[i] / this.history.length;
            }
        }
        this.weights = weights;
    }
    predict(features) {
        if (this.weights.length === 0)
            return 0;
        return this.weights.reduce((sum, w, i) => sum + w * features[i], 0);
    }
    recordOutcome(features, profit) {
        this.history.push({ features, profit });
        if (this.history.length > 1000)
            this.history.shift();
        if (this.history.length % 50 === 0)
            this.train();
    }
}
exports.OpportunityPredictor = OpportunityPredictor;
