'use strict';

const { Worker } = require('bullmq');
const { createRedisConnection } = require('../../config/redis');
const { QUEUE_NAMES } = require('../queues');
const env = require('../../config/env');
const logger = require('../../utils/logger');
const { Project, Opportunity, ExecutionLog } = require('../../models');
const { ClassificationAgent } = require('../../services/agents');
const { scoreOpportunity } = require('../../services/scoring/scorer');
const { rejectionReason } = require('../../services/scoring/filters');

const log = logger.child({ worker: 'classify' });

async function processor(job) {
  const start = Date.now();
  const { opportunityId, projectId } = job.data;

  const [project, opportunity] = await Promise.all([
    Project.findById(projectId),
    Opportunity.findById(opportunityId),
  ]);
  if (!project || !opportunity) throw new Error('Project or opportunity missing');

  const agent = new ClassificationAgent();
  const ai = await agent.classify({ project, opportunity });

  // Re-score blending AI signals with heuristics + any SERP signal carried from discovery.
  const scores = scoreOpportunity({
    url: opportunity.url,
    metadata: { title: opportunity.title, description: opportunity.description },
    keywords: project.keywords || [],
    aiClassification: ai,
    serpSignal: opportunity.metadata?.serpSignal || null,
  });

  const reason = rejectionReason(scores);

  opportunity.type = ai.type || opportunity.type;
  opportunity.domainAuthority = scores.domainAuthority;
  opportunity.relevanceScore = scores.relevanceScore;
  opportunity.spamRisk = scores.spamRisk;
  opportunity.priorityScore = scores.priorityScore;
  opportunity.status = reason ? 'rejected' : 'classified';
  opportunity.metadata = {
    ...opportunity.metadata,
    classificationRationale: ai.rationale,
    rejectionReason: reason || undefined,
  };
  await opportunity.save();

  await ExecutionLog.create({
    project: project._id,
    opportunity: opportunity._id,
    action: 'classify',
    queue: QUEUE_NAMES.CLASSIFY,
    jobId: job.id,
    status: 'success',
    durationMs: Date.now() - start,
    result: { provider: ai.provider, model: ai.model, priorityScore: scores.priorityScore },
  });

  return scores;
}

function start() {
  const worker = new Worker(QUEUE_NAMES.CLASSIFY, processor, {
    connection: createRedisConnection(),
    concurrency: env.limits.aiConcurrency,
    limiter: { max: 60, duration: 60_000 },
  });
  worker.on('failed', async (job, err) => {
    log.error({ jobId: job?.id, err: err.message }, 'classify job failed');
    if (job?.data?.projectId) {
      await ExecutionLog.create({
        project: job.data.projectId,
        opportunity: job.data.opportunityId,
        action: 'classify',
        queue: QUEUE_NAMES.CLASSIFY,
        jobId: job.id,
        status: 'failed',
        error: err.message,
      }).catch(() => {});
    }
  });
  return worker;
}

module.exports = { start };
