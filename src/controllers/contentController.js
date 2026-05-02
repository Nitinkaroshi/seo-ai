'use strict';

const Joi = require('joi');
const { Project, Opportunity, Outreach, ExecutionLog } = require('../models');
const { queues } = require('../queue');
const { assertSubmissionAllowed } = require('../utils/safety');

const generateSchema = Joi.object({
  opportunityId: Joi.string().hex().length(24).required(),
  kind: Joi.string().valid('outreach_email', 'directory_description', 'anchor_texts', 'action_plan').required(),
});

async function generate(req, res) {
  const project = req.project;

  const opp = await Opportunity.findOne({ _id: req.body.opportunityId, project: project._id });
  if (!opp) return res.status(404).json({ error: 'Opportunity not found for this project' });

  const job = await queues.content.add('generate-content', {
    projectId: project._id.toString(),
    opportunityId: opp._id.toString(),
    kind: req.body.kind,
  });

  await ExecutionLog.create({
    project: project._id,
    opportunity: opp._id,
    action: `content:${req.body.kind}:enqueued`,
    queue: 'content',
    jobId: job.id,
    status: 'queued',
  });

  res.status(202).json({ queued: true, jobId: job.id });
}

const reviewSchema = Joi.object({
  status: Joi.string().valid('approved', 'rejected', 'sent_simulated').required(),
  reviewedBy: Joi.string().max(120).default('system'),
  notes: Joi.string().max(2000).allow('').default(''),
});

// Human-in-the-loop review endpoint. The "sent_simulated" status is a placeholder
// for future safe-submission integrations; we never actually post to third-party sites.
async function reviewOutreach(req, res) {
  const out = await Outreach.findOne({ _id: req.params.outreachId, project: req.project._id });
  if (!out) return res.status(404).json({ error: 'Outreach not found' });

  if (req.body.status === 'sent_simulated') {
    // Even simulated sends respect the global safety guard so this code path is safe to wire up later.
    try { assertSubmissionAllowed('outreach_simulated_send'); }
    catch (err) {
      return res.status(403).json({ error: err.code, message: err.message });
    }
  }

  out.status = req.body.status;
  out.reviewedBy = req.body.reviewedBy;
  out.reviewedAt = new Date();
  out.notes = req.body.notes;
  await out.save();

  res.json(out);
}

async function listOutreach(req, res) {
  const items = await Outreach.find({ project: req.project._id }).sort({ createdAt: -1 }).limit(200).lean();
  res.json({ items });
}

module.exports = { schemas: { generateSchema, reviewSchema }, generate, reviewOutreach, listOutreach };
