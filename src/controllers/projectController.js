'use strict';

const Joi = require('joi');
const { Project, Opportunity, ExecutionLog, Usage, AgentTrace } = require('../models');
const { queues } = require('../queue');
const { StrategyAgent, CompetitorAgent } = require('../services/agents');
const Workflow = require('../services/agents/Workflow');
const env = require('../config/env');

const createSchema = Joi.object({
  name: Joi.string().min(1).max(200).required(),
  url: Joi.string().uri({ scheme: ['http', 'https'] }).required(),
  keywords: Joi.array().items(Joi.string().min(1).max(120)).default([]),
  industry: Joi.string().max(120).allow('').default(''),
  location: Joi.string().max(120).allow('').default(''),
  preferredProvider: Joi.string().valid('openai', 'anthropic', 'gemini').default('openai'),
  apiKeys: Joi.object({
    openai: Joi.string().allow('').default(''),
    anthropic: Joi.string().allow('').default(''),
    gemini: Joi.string().allow('').default(''),
  }).default({}),
});

const updateSchema = createSchema.fork(['name', 'url'], (s) => s.optional());

function tierLimits(plan) {
  return env.plan.tiers[plan] || env.plan.tiers.free;
}

async function create(req, res) {
  const limits = tierLimits(req.user.plan);
  const owned = await Project.countDocuments({ owner: req.user._id, status: { $ne: 'archived' } });
  if (owned >= limits.maxProjects) {
    return res.status(402).json({
      error: 'PLAN_LIMIT_REACHED',
      message: `Your "${req.user.plan}" plan supports up to ${limits.maxProjects} active projects. Upgrade to add more.`,
      currentPlan: req.user.plan,
      limit: limits.maxProjects,
    });
  }

  const project = await Project.create({ ...req.body, owner: req.user._id });
  await Usage.increment(req.user._id, { projectsCreated: 1 });
  res.status(201).json(project.toSafeJSON());
}

async function getOne(req, res) {
  // req.project is loaded by requireProjectOwnership middleware.
  res.json(req.project.toSafeJSON());
}

async function list(req, res) {
  const projects = await Project.find({ owner: req.user._id }).sort({ createdAt: -1 }).limit(100);
  res.json(projects.map((p) => p.toSafeJSON()));
}

async function update(req, res) {
  Object.assign(req.project, req.body);
  await req.project.save();
  res.json(req.project.toSafeJSON());
}

async function remove(req, res) {
  req.project.status = 'archived';
  await req.project.save();
  res.json({ archived: true, id: req.project._id });
}

// Kicks off discovery -> scrape -> classify pipeline asynchronously.
async function analyze(req, res) {
  const project = req.project;

  // Tier-aware monthly AI call cap.
  const limits = tierLimits(req.user.plan);
  const usage = await Usage.findOne({ user: req.user._id, period: Usage.currentPeriod() });
  const used = usage?.aiCalls || 0;
  if (used >= limits.maxAiCallsPerMonth) {
    return res.status(402).json({
      error: 'PLAN_LIMIT_REACHED',
      message: `Monthly AI call limit (${limits.maxAiCallsPerMonth}) reached for your "${req.user.plan}" plan.`,
      currentPlan: req.user.plan,
      limit: limits.maxAiCallsPerMonth,
      used,
    });
  }

  const job = await queues.discovery.add('discover', {
    projectId: project._id.toString(),
    ownerId: req.user._id.toString(),
  });

  await ExecutionLog.create({
    project: project._id,
    action: 'analyze:enqueued',
    queue: 'discovery',
    jobId: job.id,
    status: 'queued',
    payload: { projectId: project._id.toString() },
  });

  res.status(202).json({ queued: true, jobId: job.id, projectId: project._id });
}

async function strategy(req, res) {
  const workflow = new Workflow(req.project);
  const plan = await workflow.generateStrategyReport({ topN: 15 });
  await Usage.increment(req.user._id, { aiCalls: 1, aiTokens: plan.tokensUsed || 0 }, 'strategy');
  res.json(plan);
}

async function competitors(req, res) {
  const project = req.project;

  const keyword = req.query.keyword || (project.keywords || [])[0];
  if (!keyword) return res.status(400).json({ error: 'No keyword provided and project has none' });

  const agent = new CompetitorAgent();
  const result = await agent.run({ keyword, location: project.location || '', limit: 5 });
  await Usage.increment(req.user._id, { aiCalls: 1 }, 'competitor');
  res.json(result);
}

async function listTraces(req, res) {
  const project = req.project;
  const limit = Math.min(parseInt(req.query.limit, 10) || 100, 500);
  const correlationId = req.query.correlationId;

  const q = { project: project._id };
  if (correlationId) q.correlationId = correlationId;

  const traces = await AgentTrace.find(q).sort({ createdAt: -1 }).limit(limit).lean();

  // Group by correlationId so callers can render one row per workflow.
  const grouped = new Map();
  for (const t of traces) {
    const arr = grouped.get(t.correlationId) || [];
    arr.push(t);
    grouped.set(t.correlationId, arr);
  }
  const workflows = [...grouped.entries()].map(([cid, items]) => ({
    correlationId: cid,
    startedAt: items[items.length - 1].createdAt,
    endedAt: items[0].createdAt,
    totalDurationMs: items.reduce((s, i) => s + (i.durationMs || 0), 0),
    totalTokens: items.reduce((s, i) => s + (i.tokensUsed || 0), 0),
    cacheHits: items.filter((i) => i.fromCache).length,
    steps: items.reverse(), // chronological
  }));

  res.json({ count: traces.length, workflows });
}

module.exports = {
  schemas: { createSchema, updateSchema },
  create, getOne, list, update, remove, analyze, strategy, competitors, listTraces,
};
