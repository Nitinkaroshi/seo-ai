'use strict';

const request = require('supertest');
const { getApp } = require('../helpers/app');
const { createUser, authHeader } = require('../helpers/factories');

describe('Auth routes', () => {
  let app;
  beforeAll(async () => { app = await getApp(); });

  test('POST /auth/signup creates a user and returns a JWT', async () => {
    const res = await request(app)
      .post('/api/auth/signup')
      .send({ email: 'new@test.local', password: 'super-secret-pw', name: 'New' });
    expect(res.status).toBe(201);
    expect(res.body.user.email).toBe('new@test.local');
    expect(res.body.user.passwordHash).toBeUndefined();
    expect(res.body.token).toBeTruthy();
  });

  test('signup with duplicate email returns 409', async () => {
    await request(app).post('/api/auth/signup')
      .send({ email: 'dup@test.local', password: 'super-secret-pw' });
    const res = await request(app).post('/api/auth/signup')
      .send({ email: 'dup@test.local', password: 'another-pw-here' });
    expect(res.status).toBe(409);
    expect(res.body.error).toBe('EMAIL_TAKEN');
  });

  test('signup validates password length', async () => {
    const res = await request(app).post('/api/auth/signup')
      .send({ email: 'short@test.local', password: 'short' });
    expect(res.status).toBe(400);
    expect(res.body.error).toBe('VALIDATION_ERROR');
  });

  test('login returns token for valid credentials', async () => {
    await request(app).post('/api/auth/signup')
      .send({ email: 'login@test.local', password: 'super-secret-pw' });
    const res = await request(app).post('/api/auth/login')
      .send({ email: 'login@test.local', password: 'super-secret-pw' });
    expect(res.status).toBe(200);
    expect(res.body.token).toBeTruthy();
  });

  test('login rejects wrong password', async () => {
    await request(app).post('/api/auth/signup')
      .send({ email: 'wrong@test.local', password: 'super-secret-pw' });
    const res = await request(app).post('/api/auth/login')
      .send({ email: 'wrong@test.local', password: 'wrong-password' });
    expect(res.status).toBe(401);
  });

  test('GET /auth/me requires bearer token', async () => {
    const res = await request(app).get('/api/auth/me');
    expect(res.status).toBe(401);
  });

  test('GET /auth/me returns user + usage when authed', async () => {
    const { token } = await createUser();
    const res = await request(app).get('/api/auth/me').set(authHeader(token));
    expect(res.status).toBe(200);
    expect(res.body.user).toBeTruthy();
    expect(res.body.usage).toBeTruthy();
  });
});
