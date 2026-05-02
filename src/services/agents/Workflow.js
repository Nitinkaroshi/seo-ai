'use strict';

const crypto = require('crypto');
const logger = require('../../utils/logger');
const ResearchAgent = require('./ResearchAgent');
const ClassificationAgent = require('./ClassificationAgent');
const StrategyAgent = require('./StrategyAgent');
const CompetitorAgent = require('./CompetitorAgent');
const { Opportunity } = require('../../models');

// Workflow runs multiple agents under a single correlationId so a downstream UI
// can show "this strategy plan came from these specific research + classification steps."
// Used by the strategy endpoint (synchronous) and could be wired into the discovery
// queue worker for async runs.
class Workflow {
  constructor(project) {
    this.project = project;
    this.correlationId = crypto.randomUUID();
    this.log = logger.child({ workflow: this.correlationId });
  }

  async generateStrategyReport({ topN = 10 } = {}) {
    const cid = this.correlationId;
    const project = this.project;

    const [topOpportunities, competitorSummary] = await Promise.all([
      Opportunity.find({ project: project._id, status: { $ne: 'rejected' } })
        .sort({ priorityScore: -1 })
        .limit(topN)
        .lean(),
      this.#summarizeCompetitors(cid),
    ]);

    const strategy = await new StrategyAgent().planMonth({
      project,
      topOpportunities,
      competitorSummary,
      correlationId: cid,
      step: 'strategy:plan',
    });

    return {
      ...strategy,
      correlationId: cid,
      inputsUsed: {
        topOpportunities: topOpportunities.length,
        competitorSummaryAvailable: Boolean(competitorSummary),
      },
    };
  }

  async #summarizeCompetitors(cid) {
    try {
      const main = (this.project.keywords || [])[0];
      if (!main) return null;
      const agent = new CompetitorAgent();
      const { enabled, competitors } = await agent.findCompetitors({
        keyword: main,
        location: this.project.location || '',
      });
      if (!enabled || !competitors.length) return null;
      return competitors
        .slice(0, 5)
        .map((c) => `- ${c.domain} (rank ${c.rank}) — ${c.title}`)
        .join('\n');
    } catch (err) {
      this.log.warn({ err: err.message }, 'competitor summary skipped');
      return null;
    }
  }
}

module.exports = Workflow;
