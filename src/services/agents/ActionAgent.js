'use strict';

const BaseAgent = require('./BaseAgent');
const prompts = require('../ai/prompts');

const clampMinutes = (n) => Math.max(1, Math.min(120, Math.round(Number(n) || 5)));

class ActionAgent extends BaseAgent {
  constructor() { super('action'); }

  async planSubmission({ project, opportunity }) {
    const out = await this.runJson({
      project,
      system: prompts.action.system,
      prompt: prompts.action.build({ project, opportunity }),
      temperature: 0.3,
    });

    const j = out.json || {};
    const steps = Array.isArray(j.submissionSteps) ? j.submissionSteps : [];

    return {
      submissionUrl: (j.submissionUrl || opportunity.url || '').toString().slice(0, 2048),
      submissionSteps: steps
        .filter((s) => typeof s === 'string' && s.trim())
        .map((s) => s.trim().slice(0, 240))
        .slice(0, 8),
      prefilledContent: (j.prefilledContent || '').toString().slice(0, 800),
      anchorText: (j.anchorText || '').toString().slice(0, 120),
      estimatedTimeMinutes: clampMinutes(j.estimatedTimeMinutes),
      provider: out.provider,
      model: out.model,
      tokensUsed: out.tokensUsed,
    };
  }
}

module.exports = ActionAgent;
