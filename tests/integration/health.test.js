'use strict';

const request = require('supertest');
const { getApp } = require('../helpers/app');

describe('Health + docs', () => {
  let app;
  beforeAll(async () => { app = await getApp(); });

  test('GET /api/health returns ok', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.ok).toBe(true);
  });

  test('GET /api/openapi.json serves the spec', async () => {
    const res = await request(app).get('/api/openapi.json');
    expect(res.status).toBe(200);
    expect(res.body.openapi).toMatch(/^3/);
    expect(res.body.info.title).toBe('SEO-AI API');
  });

  test('Unknown route returns 404 with a helpful body', async () => {
    const res = await request(app).get('/api/this-does-not-exist');
    expect(res.status).toBe(404);
    expect(res.body.error).toBe('Not Found');
  });
});
