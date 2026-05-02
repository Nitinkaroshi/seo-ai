'use strict';

const request = require('supertest');
const { getApp } = require('../helpers/app');
const { createUser, createProject, authHeader } = require('../helpers/factories');

describe('Projects routes', () => {
  let app;
  beforeAll(async () => { app = await getApp(); });

  test('GET /projects requires auth', async () => {
    const res = await request(app).get('/api/projects');
    expect(res.status).toBe(401);
  });

  test('POST /projects creates a project owned by the caller', async () => {
    const { user, token } = await createUser();
    const res = await request(app).post('/api/projects')
      .set(authHeader(token))
      .send({
        name: 'Acme', url: 'https://acme.example.com',
        keywords: ['seo'], industry: 'saas',
      });
    expect(res.status).toBe(201);
    expect(res.body.owner).toBe(user._id.toString());
    expect(res.body.name).toBe('Acme');
  });

  test('POST /projects validates URL', async () => {
    const { token } = await createUser();
    const res = await request(app).post('/api/projects')
      .set(authHeader(token))
      .send({ name: 'Bad', url: 'not-a-url' });
    expect(res.status).toBe(400);
  });

  test('POST /projects encrypts user-supplied API keys', async () => {
    const { token, user } = await createUser();
    const res = await request(app).post('/api/projects')
      .set(authHeader(token))
      .send({
        name: 'KeysProject', url: 'https://keys.example.com',
        apiKeys: { openai: 'sk-secret-value-xyz' },
      });
    expect(res.status).toBe(201);
    expect(res.body.apiKeys.openai).toBe('***');

    // Confirm the value at rest is not the plaintext.
    const { Project } = require('../../src/models');
    const stored = await Project.findById(res.body._id);
    expect(stored.apiKeys.openai).toMatch(/^enc:/);
    expect(stored.getDecryptedKeys().openai).toBe('sk-secret-value-xyz');
  });

  test('GET /projects only returns the caller\'s projects', async () => {
    const { user: alice, token: aliceToken } = await createUser();
    const { user: bob } = await createUser();
    await createProject(alice, { name: 'Alice Project' });
    await createProject(bob, { name: 'Bob Project' });

    const res = await request(app).get('/api/projects').set(authHeader(aliceToken));
    expect(res.status).toBe(200);
    expect(res.body.length).toBe(1);
    expect(res.body[0].name).toBe('Alice Project');
  });

  test('GET /projects/:id of another user returns 404 (not 403)', async () => {
    const { user: alice } = await createUser();
    const { token: bobToken } = await createUser();
    const aliceProj = await createProject(alice);

    const res = await request(app).get(`/api/projects/${aliceProj._id}`).set(authHeader(bobToken));
    expect(res.status).toBe(404);
  });

  test('PATCH /projects/:id updates only own project', async () => {
    const { user, token } = await createUser();
    const project = await createProject(user);

    const res = await request(app).patch(`/api/projects/${project._id}`)
      .set(authHeader(token))
      .send({ industry: 'e-commerce' });
    expect(res.status).toBe(200);
    expect(res.body.industry).toBe('e-commerce');
  });

  test('DELETE /projects/:id archives instead of removing', async () => {
    const { user, token } = await createUser();
    const project = await createProject(user);

    const res = await request(app).delete(`/api/projects/${project._id}`).set(authHeader(token));
    expect(res.status).toBe(200);
    expect(res.body.archived).toBe(true);

    const { Project } = require('../../src/models');
    const stillThere = await Project.findById(project._id);
    expect(stillThere.status).toBe('archived');
  });

  test('plan cap rejects 4th project on the 3-project test plan', async () => {
    const { user, token } = await createUser();
    for (let i = 0; i < 3; i += 1) await createProject(user, { name: `P${i}` });

    const res = await request(app).post('/api/projects')
      .set(authHeader(token))
      .send({ name: 'P4', url: 'https://p4.example.com' });
    expect(res.status).toBe(402);
    expect(res.body.error).toBe('PLAN_LIMIT_REACHED');
  });

  test('POST /projects/:id/analyze enqueues a discovery job', async () => {
    const { user, token } = await createUser();
    const project = await createProject(user);

    const res = await request(app).post(`/api/projects/${project._id}/analyze`).set(authHeader(token));
    expect(res.status).toBe(202);
    expect(res.body.queued).toBe(true);
    expect(res.body.jobId).toBeTruthy();

    // The mocked queue records the call.
    const { queues } = require('../mocks/queueMock');
    expect(queues.discovery.add).toHaveBeenCalled();
  });
});
