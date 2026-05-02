'use strict';

const BaseAgent = require('./BaseAgent');
const prompts = require('../ai/prompts');

const ALLOWED = ['directory', 'guest_post', 'forum', 'blog_comment', 'resource_page', 'unknown'];
const clamp = (n) => Math.max(0, Math.min(100, Math.round(Number(n) || 0)));

class ClassificationAgent extends BaseAgent {
  constructor() { super('classification'); }

  async classify({ project, opportunity }) {
    const out = await this.runJson({
      project,
      system: prompts.classification.system,
      prompt: prompts.classification.build({ project, opportunity }),
      temperature: 0.1,
    });

    const j = out.json || {};
    return {
      type: ALLOWED.includes(j.type) ? j.type : 'unknown',
      relevanceScore: clamp(j.relevanceScore),
      spamRisk: clamp(j.spamRisk),
      rationale: (j.rationale || '').toString().slice(0, 1000),
      provider: out.provider,
      model: out.model,
      tokensUsed: out.tokensUsed,
    };
  }
}

module.exports = ClassificationAgent;
