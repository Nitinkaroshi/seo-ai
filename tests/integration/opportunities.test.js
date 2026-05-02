'use strict';

const request = require('supertest');
const { getApp } = require('../helpers/app');
const { createUser, createProject, authHeader } = require('../helpers/factories');
const { Opportunity } = require('../../src/models');

async function seedOpportunities(project, count = 5) {
  const docs = [];
  for (let i = 0; i < count; i += 1) {
    docs.push(await Opportunity.create({
      project: project._id,
      domain: `example${i}.com`,
      url: `https://example${i}.com/page`,
      type: i % 2 === 0 ? 'directory' : 'guest_post',
      title: `Example ${i}`,
      description: 'desc',
      domainAuthority: 30 + i * 10,
      relevanceScore: 40 + i * 5,
      spamRisk: 10 + i * 8,
      priorityScore: 20 + i * 10,
      status: 'classified',
    }));
  }
  return docs;
}

describe('Opportunities routes', () => {
  let app;
  beforeAll(async () => { app = await getApp(); });

  test('GET /opportunities returns shaped items with appliedFilters', async () => {
    const { user, token } = await createUser();
    const project = await createProject(user);
    await seedOpportunities(project, 3);

    const res = await request(app)
      .get(`/api/projects/${project._id}/opportunities?applyDefaults=false`)
      .set(authHeader(token));
    expect(res.status).toBe(200);
    expect(res.body.total).toBe(3);
    expect(res.body.appliedFilters).toBeDefined();
    expect(res.body.items[0]).toHaveProperty('priorityScore');
    expect(res.body.items[0]).toHaveProperty('actionPlan');
  });

  test('GET /opportunities applies default quality thresholds', async () => {
    const { user, token } = await createUser();
    const project = await createProject(user);
    // Mix: one passes defaults, three don't.
    await Opportunity.create([
      { project: project._id, domain: 'good.com', url: 'https://good.com', domainAuthority: 80, spamRisk: 5, relevanceScore: 80, priorityScore: 75, status: 'classified' },
      { project: project._id, domain: 'lowda.com', url: 'https://lowda.com', domainAuthority: 5, spamRisk: 5, relevanceScore: 80, priorityScore: 30, status: 'classified' },
      { project: project._id, domain: 'spammy.com', url: 'https://spammy.com', domainAuthority: 80, spamRisk: 90, relevanceScore: 80, priorityScore: 40, status: 'classified' },
      { project: project._id, domain: 'irrelevant.com', url: 'https://irrelevant.com', domainAuthority: 80, spamRisk: 5, relevanceScore: 5, priorityScore: 30, status: 'classified' },
    ]);

    const res = await request(app)
      .get(`/api/projects/${project._id}/opportunities`)
      .set(authHeader(token));
    expect(res.status).toBe(200);
    expect(res.body.total).toBe(1);
    expect(res.body.items[0].domain).toBe('good.com');
  });

  test('GET /opportunities is sorted by priorityScore descending', async () => {
    const { user, token } = await createUser();
    const project = await createProject(user);
    await seedOpportunities(project, 5);

    const res = await request(app)
      .get(`/api/projects/${project._id}/opportunities?applyDefaults=false`)
      .set(authHeader(token));
    const scores = res.body.items.map((i) => i.priorityScore);
    const sorted = [...scores].sort((a, b) => b - a);
    expect(scores).toEqual(sorted);
  });

  test('cross-tenant access to opportunities returns 404', async () => {
    const { user: alice } = await createUser();
    const { token: bobToken } = await createUser();
    const aliceProj = await createProject(alice);
    await seedOpportunities(aliceProj, 1);

    const res = await request(app)
      .get(`/api/projects/${aliceProj._id}/opportunities`)
      .set(authHeader(bobToken));
    expect(res.status).toBe(404);
  });

  test('PATCH updates opportunity status', async () => {
    const { user, token } = await createUser();
    const project = await createProject(user);
    const [op] = await seedOpportunities(project, 1);

    const res = await request(app)
      .patch(`/api/projects/${project._id}/opportunities/${op._id}`)
      .set(authHeader(token))
      .send({ status: 'shortlisted' });
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('shortlisted');
  });

  test('POST /complete sets completedAt and status', async () => {
    const { user, token } = await createUser();
    const project = await createProject(user);
    const [op] = await seedOpportunities(project, 1);

    const res = await request(app)
      .post(`/api/projects/${project._id}/opportunities/${op._id}/complete`)
      .set(authHeader(token))
      .send({ completedBy: 'tester', notes: 'done' });
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('completed');
    expect(res.body.completedAt).toBeTruthy();
    expect(res.body.completedBy).toBe('tester');
  });

  test('GET /opportunities/:oid returns detail with related content', async () => {
    const { user, token } = await createUser();
    const project = await createProject(user);
    const [op] = await seedOpportunities(project, 1);

    const res = await request(app)
      .get(`/api/projects/${project._id}/opportunities/${op._id}`)
      .set(authHeader(token));
    expect(res.status).toBe(200);
    expect(res.body.opportunity._id).toBe(op._id.toString());
    expect(res.body.content).toEqual([]);
  });
});
