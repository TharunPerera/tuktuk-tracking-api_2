import { describe, it, expect } from '@jest/globals';
import request from 'supertest';

// We import app dynamically to avoid DB connection at top-level when DB isn't present
let app;

beforeAll(async () => {
  const mod = await import('../../src/app.js');
  app = mod.default;
});

describe('System endpoints', () => {
  it('GET / returns service info', async () => {
    const res = await request(app).get('/');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.name).toContain('Tuk-Tuk');
  });

  it('GET /api-docs.json returns Swagger spec', async () => {
    const res = await request(app).get('/api-docs.json');
    expect(res.status).toBe(200);
    expect(res.body.openapi).toBe('3.0.0');
    expect(res.body.info.title).toContain('Tuk-Tuk');
  });

  it('GET /unknown-route returns 404 with consistent shape', async () => {
    const res = await request(app).get('/this-does-not-exist');
    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toContain('not found');
  });
});

describe('Auth endpoints (without DB)', () => {
  it('POST /api/v1/auth/login rejects invalid payload', async () => {
    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'invalid', password: 'x' });
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it('GET /api/v1/auth/me without token returns 401', async () => {
    const res = await request(app).get('/api/v1/auth/me');
    expect(res.status).toBe(401);
  });

  it('GET /api/v1/tuktuks without token returns 401', async () => {
    const res = await request(app).get('/api/v1/tuktuks');
    expect(res.status).toBe(401);
  });
});

describe('Device endpoint security', () => {
  it('POST /api/v1/pings without device headers returns 401', async () => {
    const res = await request(app)
      .post('/api/v1/pings')
      .send({
        latitude: 6.9,
        longitude: 79.8,
        recordedAt: new Date().toISOString(),
      });
    expect(res.status).toBe(401);
  });
});
