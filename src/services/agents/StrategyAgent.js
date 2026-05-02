'use strict';

const BaseAgent = require('./BaseAgent');
const prompts = require('../ai/prompts');

const EFFORT = ['low', 'medium', 'high'];
const IMPACT = ['low', 'medium', 'high'];

function pickEnum(v, allowed, fallback) {
  return allowed.includes(v) ? v : fallback;
}

class StrategyAgent extends BaseAgent {
  constructor() { super('strategy'); }

  async planMonth({ project, topOpportunities, competitorSummary = null, correlationId, step }) {
    const out = await this.runJson({
      project,
      system: prompts.strategy.system,
      prompt: prompts.strategy.build({ project, topOpportunities, competitorSummary }),
      temperature: 0.3,
      correlationId,
      step,
    });
    const j = out.json || {};

    const priorityActions = Array.isArray(j.priorityActions) ? j.priorityActions : [];
    const expected = j.expectedImpact || {};

    return {
      summary: (j.summary || '').toString().slice(0, 800),
      priorityActions: priorityActions.slice(0, 6).map((a) => ({
        title: (a.title || '').toString().slice(0, 200),
        why: (a.why || '').toString().slice(0, 600),
        how: (a.how || '').toString().slice(0, 800),
        effort: pickEnum(a.effort, EFFORT, 'medium'),
        expectedImpact: pickEnum(a.expectedImpact, IMPACT, 'medium'),
      })),
      weeks: Array.isArray(j.weeks) ? j.weeks.slice(0, 6) : [],
      kpis: Array.isArray(j.kpis) ? j.kpis.slice(0, 10) : [],
      risks: Array.isArray(j.risks) ? j.risks.slice(0, 10) : [],
      expectedImpact: {
        newReferringDomains: pickEnum(expected.newReferringDomains, IMPACT, 'medium'),
        rankingLift: (expected.rankingLift || '').toString().slice(0, 400),
        timeToMaterialize: (expected.timeToMaterialize || '').toString().slice(0, 120),
      },
      provider: out.provider,
      model: out.model,
      tokensUsed: out.tokensUsed,
      correlationId: out.correlationId,
    };
  }
}

module.exports = StrategyAgent;
