'use strict';

const BaseAgent = require('./BaseAgent');
const prompts = require('../ai/prompts');

class ResearchAgent extends BaseAgent {
  constructor() { super('research'); }

  // Returns a list of search seed queries the scraping layer can run.
  async suggestSeedQueries(project) {
    const out = await this.runJson({
      project,
      system: prompts.research.system,
      prompt: prompts.research.build({
        url: project.url,
        keywords: project.keywords || [],
        industry: project.industry,
        location: project.location,
      }),
      temperature: 0.5,
    });

    const suggestions = Array.isArray(out.json?.suggestions) ? out.json.suggestions : [];
    return suggestions
      .filter((s) => s && typeof s.query === 'string')
      .map((s) => ({
        query: s.query.trim().slice(0, 256),
        type: ['directory', 'guest_post', 'forum', 'resource_page'].includes(s.type) ? s.type : 'unknown',
        rationale: (s.rationale || '').slice(0, 500),
      }))
      .slice(0, 20);
  }
}

module.exports = ResearchAgent;
