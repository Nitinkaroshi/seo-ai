'use strict';

const { Worker } = require('bullmq');
const { createRedisConnection } = require('../../config/redis');
const { QUEUE_NAMES } = require('../queues');
const env = require('../../config/env');
const logger = require('../../utils/logger');
const { Project, Opportunity, Outreach, ExecutionLog } = require('../../models');
const { ContentAgent, ActionAgent } = require('../../services/agents');

const log = logger.child({ worker: 'content' });

async function processor(job) {
  const start = Date.now();
  const { projectId, opportunityId, kind } = job.data;

  const [project, opportunity] = await Promise.all([
    Project.findById(projectId),
    Opportunity.findById(opportunityId),
  ]);
  if (!project || !opportunity) throw new Error('Project or opportunity missing');

  const agent = new ContentAgent();

  let outreachDoc;
  if (kind === 'outreach_email') {
    const out = await agent.generateOutreachEmail({ project, opportunity });
    outreachDoc = await Outreach.create({
      project: project._id,
      opportunity: opportunity._id,
      kind,
      subject: out.subject,
      body: out.body,
      provider: out.provider,
      model: out.model,
      tokensUsed: out.tokensUsed,
      status: 'pending_review',
    });
  } else if (kind === 'directory_description') {
    const out = await agent.generateDirectoryDescription({ project, opportunity });
    outreachDoc = await Outreach.create({
      project: project._id,
      opportunity: opportunity._id,
      kind,
      body: JSON.stringify({ short: out.short, medium: out.medium, long: out.long }, null, 2),
      provider: out.provider,
      model: out.model,
      tokensUsed: out.tokensUsed,
      status: 'pending_review',
    });
  } else if (kind === 'anchor_texts') {
    const out = await agent.generateAnchorTexts({ project, opportunity });
    outreachDoc = await Outreach.create({
      project: project._id,
      opportunity: opportunity._id,
      kind,
      anchorTexts: out.anchors.map((a) => `${a.text} [${a.type}]`),
      body: JSON.stringify({
        distribution: out.distribution,
        recommended: out.recommended,
        warning: out.warning,
      }, null, 2),
      provider: out.provider,
      model: out.model,
      tokensUsed: out.tokensUsed,
      status: 'pending_review',
    });
  } else if (kind === 'action_plan') {
    const actionAgent = new ActionAgent();
    const out = await actionAgent.planSubmission({ project, opportunity });
    opportunity.submissionUrl = out.submissionUrl;
    opportunity.actionPlan = {
      submissionSteps: out.submissionSteps,
      prefilledContent: out.prefilledContent,
      anchorText: out.anchorText,
      estimatedTimeMinutes: out.estimatedTimeMinutes,
      generatedAt: new Date(),
    };
    if (opportunity.status === 'classified' || opportunity.status === 'discovered') {
      opportunity.status = 'pending';
    }
    await opportunity.save();
    outreachDoc = await Outreach.create({
      project: project._id,
      opportunity: opportunity._id,
      kind,
      body: JSON.stringify(out, null, 2),
      provider: out.provider,
      model: out.model,
      tokensUsed: out.tokensUsed,
      status: 'pending_review',
    });
  } else {
    throw new Error(`Unknown content kind: ${kind}`);
  }

  await ExecutionLog.create({
    project: project._id,
    opportunity: opportunity._id,
    action: `content:${kind}`,
    queue: QUEUE_NAMES.CONTENT,
    jobId: job.id,
    status: 'success',
    durationMs: Date.now() - start,
    result: { outreachId: outreachDoc._id.toString() },
  });

  return { outreachId: outreachDoc._id.toString() };
}

function start() {
  const worker = new Worker(QUEUE_NAMES.CONTENT, processor, {
    connection: createRedisConnection(),
    concurrency: env.limits.aiConcurrency,
    limiter: { max: 60, duration: 60_000 },
  });
  worker.on('failed', async (job, err) => {
    log.error({ jobId: job?.id, err: err.message }, 'content job failed');
    if (job?.data?.projectId) {
      await ExecutionLog.create({
        project: job.data.projectId,
        opportunity: job.data.opportunityId,
        action: `content:${job.data.kind}`,
        queue: QUEUE_NAMES.CONTENT,
        jobId: job.id,
        status: 'failed',
        error: err.message,
      }).catch(() => {});
    }
  });
  return worker;
}

module.exports = { start };
