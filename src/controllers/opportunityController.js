'use strict';

const Joi = require('joi');
const { Opportunity, Project, Outreach } = require('../models');
const { defaultThresholds } = require('../services/scoring/filters');

const listSchema = Joi.object({
  status: Joi.string().valid('discovered', 'classified', 'shortlisted', 'rejected', 'in_outreach', 'won', 'lost').optional(),
  type: Joi.string().valid('directory', 'guest_post', 'forum', 'blog_comment', 'resource_page', 'unknown').optional(),
  minScore: Joi.number().min(0).max(100).default(0),
  minDA: Joi.number().min(0).max(100).optional(),
  maxSpam: Joi.number().min(0).max(100).optional(),
  minRelevance: Joi.number().min(0).max(100).optional(),
  applyDefaults: Joi.boolean().default(true),
  limit: Joi.number().integer().min(1).max(200).default(50),
  offset: Joi.number().integer().min(0).default(0),
});

async function listForProject(req, res) {
  const project = req.project;
  const t = defaultThresholds();
  const { status, type, minScore, applyDefaults, limit, offset } = req.query;
  const minDA = req.query.minDA ?? (applyDefaults ? t.minDomainAuthority : 0);
  const maxSpam = req.query.maxSpam ?? (applyDefaults ? t.maxSpamRisk : 100);
  const minRelevance = req.query.minRelevance ?? (applyDefaults ? t.minRelevanceScore : 0);

  const q = { project: project._id };
  if (status) q.status = status;
  if (type) q.type = type;
  if (minScore > 0) q.priorityScore = { $gte: minScore };
  if (minDA > 0) q.domainAuthority = { $gte: minDA };
  if (maxSpam < 100) q.spamRisk = { $lte: maxSpam };
  if (minRelevance > 0) q.relevanceScore = { $gte: minRelevance };

  const [items, total] = await Promise.all([
    Opportunity.find(q).sort({ priorityScore: -1, createdAt: -1 }).skip(offset).limit(limit).lean(),
    Opportunity.countDocuments(q),
  ]);

  // Shape each item so frontends get a flat, predictable contract.
  const shaped = items.map((o) => ({
    id: o._id,
    domain: o.domain,
    url: o.url,
    submissionUrl: o.submissionUrl || o.url,
    type: o.type,
    title: o.title,
    description: o.description,
    domainAuthority: o.domainAuthority,
    relevanceScore: o.relevanceScore,
    spamRisk: o.spamRisk,
    priorityScore: o.priorityScore,
    status: o.status,
    completedAt: o.completedAt,
    actionPlan: o.actionPlan && o.actionPlan.submissionSteps?.length ? o.actionPlan : null,
    discoveredVia: o.discoveredVia,
    keywordMatched: o.keywordMatched,
  }));

  res.json({
    total,
    limit,
    offset,
    appliedFilters: { minDA, maxSpam, minRelevance, minScore, status, type },
    items: shaped,
  });
}

const updateSchema = Joi.object({
  status: Joi.string().valid(
    'shortlisted', 'rejected', 'pending', 'in_progress', 'in_outreach', 'completed', 'won', 'lost',
  ).required(),
});

async function updateStatus(req, res) {
  const opp = await Opportunity.findOneAndUpdate(
    { _id: req.params.opportunityId, project: req.project._id },
    { $set: { status: req.body.status } },
    { new: true },
  );
  if (!opp) return res.status(404).json({ error: 'Opportunity not found' });
  res.json(opp);
}

const completeSchema = Joi.object({
  completedBy: Joi.string().max(120).default(''),
  notes: Joi.string().max(2000).allow('').default(''),
});

async function markCompleted(req, res) {
  const opp = await Opportunity.findOneAndUpdate(
    { _id: req.params.opportunityId, project: req.project._id },
    {
      $set: {
        status: 'completed',
        completedAt: new Date(),
        completedBy: req.body.completedBy || '',
        completionNotes: req.body.notes || '',
      },
    },
    { new: true },
  );
  if (!opp) return res.status(404).json({ error: 'Opportunity not found' });
  res.json(opp);
}

// Detail endpoint: fetches a single opportunity AND any related generated content
// (outreach drafts, descriptions, anchors). The frontend renders these together.
async function getDetail(req, res) {
  const opp = await Opportunity.findOne({
    _id: req.params.opportunityId,
    project: req.project._id,
  }).lean();
  if (!opp) return res.status(404).json({ error: 'Opportunity not found' });

  const content = await Outreach.find({ opportunity: opp._id }).sort({ createdAt: -1 }).lean();
  res.json({ opportunity: opp, content });
}

module.exports = {
  schemas: { listSchema, updateSchema, completeSchema },
  listForProject, updateStatus, markCompleted, getDetail,
};
