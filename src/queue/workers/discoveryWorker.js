'use strict';

const { Worker } = require('bullmq');
const { createRedisConnection } = require('../../config/redis');
const { queues, QUEUE_NAMES } = require('../queues');
const logger = require('../../utils/logger');
const { Project, Opportunity, ExecutionLog } = require('../../models');
const { ResearchAgent } = require('../../services/agents');
const { expandSeedQueriesToUrls } = require('../../services/scraping/scrapers');
const { domainOf } = require('../../services/scoring/scorer');
const serpapi = require('../../services/serp/serpapi');
const directorySeed = require('../../../seed/directories.json');

const log = logger.child({ worker: 'discovery' });

// Heuristic to label a SERP-derived URL based on its path.
function inferTypeFromUrl(url) {
  const u = url.toLowerCase();
  if (/(directory|listings?|companies)/.test(u)) return 'directory';
  if (/(blog|guest-post|write-for-us|contributors?)/.test(u)) return 'guest_post';
  if (/(forum|community|discussion)/.test(u)) return 'forum';
  if (/(resources?|tools?|awesome-)/.test(u)) return 'resource_page';
  return 'unknown';
}

async function runSerpDiscovery(project) {
  const aggregated = await serpapi.aggregateCompetitorDomains(project.keywords || [], {
    location: project.location || '',
    perKeyword: 10,
  });
  if (!aggregated) return null; // SerpAPI not configured

  return aggregated.map((entry) => ({
    url: entry.sampleUrl,
    domain: entry.domain,
    type: inferTypeFromUrl(entry.sampleUrl),
    title: entry.sampleTitle,
    description: entry.sampleSnippet,
    discoveredVia: `serpapi:position-${entry.bestPosition}`,
    keywordMatched: entry.matchedKeywords[0] || '',
    serpSignal: {
      matchedKeywords: entry.matchedKeywords,
      bestPosition: entry.bestPosition,
    },
  }));
}

async function runFallbackDiscovery(project) {
  const research = new ResearchAgent();
  let seedQueries = [];
  try {
    seedQueries = await research.suggestSeedQueries(project);
  } catch (err) {
    log.warn({ err: err.message }, 'ResearchAgent failed; falling back to keyword expansion');
    seedQueries = (project.keywords || []).flatMap((kw) => [
      { query: `best ${project.industry || ''} directories ${kw}`.trim(), type: 'directory' },
      { query: `${kw} write for us`, type: 'guest_post' },
      { query: `${kw} forum`, type: 'forum' },
      { query: `${kw} resources`, type: 'resource_page' },
    ]);
  }
  return expandSeedQueriesToUrls({ seedQueries, directorySeed, project });
}

async function processor(job) {
  const start = Date.now();
  const { projectId } = job.data;
  const project = await Project.findById(projectId);
  if (!project) throw new Error(`Project ${projectId} not found`);

  await Project.updateOne({ _id: project._id }, { $set: { status: 'analyzing' } });

  const serpDiscovered = await runSerpDiscovery(project);
  const fallback = await runFallbackDiscovery(project);

  const candidates = serpDiscovered
    ? [...serpDiscovered, ...fallback]
    : fallback;

  let queued = 0;
  for (const c of candidates) {
    const dom = c.domain || domainOf(c.url);
    if (!dom) continue;

    const op = await Opportunity.findOneAndUpdate(
      { project: project._id, domain: dom, url: c.url },
      {
        $setOnInsert: {
          project: project._id,
          domain: dom,
          url: c.url,
          type: c.type || 'unknown',
          title: c.title || '',
          description: c.description || '',
          discoveredVia: c.discoveredVia,
          keywordMatched: c.keywordMatched || '',
          status: 'discovered',
          metadata: c.serpSignal ? { serpSignal: c.serpSignal } : {},
        },
      },
      { upsert: true, new: true },
    );

    await queues.scrape.add('scrape-page', {
      opportunityId: op._id.toString(),
      projectId: project._id.toString(),
    });
    queued += 1;
  }

  await Project.updateOne({ _id: project._id }, { $set: { lastAnalyzedAt: new Date() } });

  await ExecutionLog.create({
    project: project._id,
    action: 'discovery',
    queue: QUEUE_NAMES.DISCOVERY,
    jobId: job.id,
    status: 'success',
    durationMs: Date.now() - start,
    result: {
      source: serpDiscovered ? 'serpapi+fallback' : 'fallback_only',
      serpResults: serpDiscovered?.length || 0,
      fallbackResults: fallback.length,
      queued,
    },
  });

  return { queued, source: serpDiscovered ? 'serpapi+fallback' : 'fallback_only' };
}

function start() {
  const worker = new Worker(QUEUE_NAMES.DISCOVERY, processor, {
    connection: createRedisConnection(),
    concurrency: 1,
  });
  worker.on('failed', async (job, err) => {
    log.error({ jobId: job?.id, err: err.message }, 'discovery job failed');
    if (job?.data?.projectId) {
      await ExecutionLog.create({
        project: job.data.projectId,
        action: 'discovery',
        queue: QUEUE_NAMES.DISCOVERY,
        jobId: job.id,
        status: 'failed',
        error: err.message,
      }).catch(() => {});
    }
  });
  return worker;
}

module.exports = { start };
