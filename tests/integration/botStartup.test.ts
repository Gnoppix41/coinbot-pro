import request from 'supertest';
import express from 'express';

describe('Dashboard Integration', () => {
  let app: express.Application;
  let server: any;

  beforeAll(() => {
    app = express();
    app.get('/api/status', (req, res) => {
      res.json({ status: 'online', timestamp: Date.now() });
    });
    server = app.listen(3001);
  });

  afterAll((done) => {
    server.close(done);
  });

  test('GET /api/status returns online status', async () => {
    const response = await request(app).get('/api/status');
    expect(response.status).toBe(200);
    expect(response.body.status).toBe('online');
  });
});