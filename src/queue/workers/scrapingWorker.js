'use strict';

const { Worker } = require('bullmq');
const { createRedisConnection } = require('../../config/redis');
const { queues, QUEUE_NAMES } = require('../queues');
const env = require('../../config/env');
const logger = require('../../utils/logger');
const { Project, Opportunity, ExecutionLog, Usage } = require('../../models');
const { fetchPageMetadata } = require('../../services/scraping/scrapers');
const { scoreOpportunity } = require('../../services/scoring/scorer');

const log = logger.child({ worker: 'scrape' });

async function processor(job) {
  const start = Date.now();
  const { opportunityId, projectId } = job.data;

  const [project, opportunity] = await Promise.all([
    Project.findById(projectId),
    Opportunity.findById(opportunityId),
  ]);
  if (!project || !opportunity) throw new Error('Project or opportunity missing');

  const meta = await fetchPageMetadata(opportunity.url);

  if (meta.blocked) {
    opportunity.status = 'rejected';
    opportunity.metadata = { ...opportunity.metadata, blocked: true, reason: meta.blockedReason || meta.reason };
    await opportunity.save();
    await ExecutionLog.create({
      project: project._id,
      opportunity: opportunity._id,
      action: 'scrape',
      queue: QUEUE_NAMES.SCRAPE,
      jobId: job.id,
      status: 'skipped',
      durationMs: Date.now() - start,
      result: { reason: meta.blockedReason || meta.reason },
    });
    return { skipped: true, reason: meta.blockedReason || meta.reason };
  }

  // First-pass scoring (heuristic + SERP signal if discovery had one) so the API
  // has something to return immediately. AI refinement happens in the classify worker.
  const scores = scoreOpportunity({
    url: opportunity.url,
    metadata: { title: meta.title, description: meta.description },
    keywords: project.keywords || [],
    serpSignal: opportunity.metadata?.serpSignal || null,
  });

  opportunity.title = meta.title || opportunity.title;
  opportunity.description = meta.description || opportunity.description;
  opportunity.domainAuthority = scores.domainAuthority;
  opportunity.relevanceScore = scores.relevanceScore;
  opportunity.spamRisk = scores.spamRisk;
  opportunity.priorityScore = scores.priorityScore;
  opportunity.metadata = { ...opportunity.metadata, status: meta.status, h1: meta.h1, robots: meta.robots };
  await opportunity.save();

  // Queue the AI classification step. This refines scores using the model.
  await queues.classify.add('classify-opportunity', { opportunityId: opportunity._id.toString(), projectId: project._id.toString() });

  if (project.owner) {
    Usage.increment(project.owner, { opportunitiesGenerated: 1 }).catch(() => {});
  }

  await ExecutionLog.create({
    project: project._id,
    opportunity: opportunity._id,
    action: 'scrape',
    queue: QUEUE_NAMES.SCRAPE,
    jobId: job.id,
    status: 'success',
    durationMs: Date.now() - start,
    result: { priorityScore: scores.priorityScore },
  });

  return scores;
}

function start() {
  const worker = new Worker(QUEUE_NAMES.SCRAPE, processor, {
    connection: createRedisConnection(),
    concurrency: env.limits.scrapeConcurrency,
    limiter: { max: 30, duration: 60_000 }, // polite default: 30 page fetches/min
  });
  worker.on('failed', async (job, err) => {
    log.error({ jobId: job?.id, err: err.message }, 'scrape job failed');
    if (job?.data?.projectId) {
      await ExecutionLog.create({
        project: job.data.projectId,
        opportunity: job.data.opportunityId,
        action: 'scrape',
        queue: QUEUE_NAMES.SCRAPE,
        jobId: job.id,
        status: 'failed',
        error: err.message,
      }).catch(() => {});
    }
  });
  return worker;
}

module.exports = { start };
