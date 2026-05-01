"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const supertest_1 = __importDefault(require("supertest"));
const express_1 = __importDefault(require("express"));
describe('Dashboard Integration', () => {
    let app;
    let server;
    beforeAll(() => {
        app = (0, express_1.default)();
        app.get('/api/status', (req, res) => {
            res.json({ status: 'online', timestamp: Date.now() });
        });
        server = app.listen(3001);
    });
    afterAll((done) => {
        server.close(done);
    });
    test('GET /api/status returns online status', async () => {
        const response = await (0, supertest_1.default)(app).get('/api/status');
        expect(response.status).toBe(200);
        expect(response.body.status).toBe('online');
    });
});
