'use strict';

const request = require('supertest');
const { getApp } = require('../helpers/app');
const { createUser, authHeader } = require('../helpers/factories');

describe('Billing routes (Stripe disabled in tests)', () => {
  let app;
  beforeAll(async () => { app = await getApp(); });

  test('GET /billing/status returns plan + limits + usage', async () => {
    const { token } = await createUser({ plan: 'free' });
    const res = await request(app).get('/api/billing/status').set(authHeader(token));
    expect(res.status).toBe(200);
    expect(res.body.plan).toBe('free');
    expect(res.body.limits.maxProjects).toBeGreaterThan(0);
    expect(res.body.usage).toBeTruthy();
  });

  test('POST /billing/checkout fails gracefully when Stripe is not configured', async () => {
    const { token } = await createUser();
    const res = await request(app).post('/api/billing/checkout')
      .set(authHeader(token))
      .send({ plan: 'pro' });
    expect(res.status).toBe(503);
    expect(res.body.error).toBe('STRIPE_DISABLED');
  });

  test('POST /billing/checkout validates plan', async () => {
    const { token } = await createUser();
    const res = await request(app).post('/api/billing/checkout')
      .set(authHeader(token))
      .send({ plan: 'enterprise' });
    expect(res.status).toBe(400);
  });

  test('POST /billing/portal requires auth', async () => {
    const res = await request(app).post('/api/billing/portal');
    expect(res.status).toBe(401);
  });
});
