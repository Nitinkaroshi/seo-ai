'use strict';

const BaseAgent = require('./BaseAgent');
const prompts = require('../ai/prompts');
const { fetchPageMetadata } = require('../scraping/scrapers');
const { domainOf } = require('../scoring/scorer');

// Extracts a small context object from the recipient site to ground outreach copy.
// Falls back to whatever metadata was already stored on the opportunity.
async function buildRecipientContext(opportunity) {
  const fallback = {
    h1: opportunity?.metadata?.h1 || '',
    about: opportunity?.description || '',
    headings: [],
    themes: [],
  };

  if (!opportunity?.url) return fallback;

  const meta = await fetchPageMetadata(opportunity.url).catch(() => null);
  if (!meta || meta.error || meta.blocked) return fallback;

  const ownDomain = domainOf(opportunity.url);
  const themes = Array.from(new Set(
    (meta.links || [])
      .map((l) => domainOf(l))
      .filter((d) => d && d !== ownDomain),
  )).slice(0, 8);

  return {
    h1: meta.h1 || fallback.h1,
    about: meta.description || fallback.about,
    headings: [meta.title, meta.h1].filter(Boolean),
    themes,
  };
}

class ContentAgent extends BaseAgent {
  constructor() { super('content'); }

  async generateOutreachEmail({ project, opportunity }) {
    const recipientContext = await buildRecipientContext(opportunity);

    const out = await this.runJson({
      project,
      system: prompts.outreach.system,
      prompt: prompts.outreach.build({ project, opportunity, recipientContext }),
      temperature: 0.6,
    });
    const j = out.json || {};
    return {
      subject: (j.subject || '').toString().slice(0, 120),
      body: (j.body || '').toString().slice(0, 4000),
      personalizationSignal: (j.personalizationSignal || '').toString().slice(0, 240),
      provider: out.provider,
      model: out.model,
      tokensUsed: out.tokensUsed,
    };
  }

  async generateDirectoryDescription({ project, opportunity }) {
    const out = await this.runJson({
      project,
      system: prompts.directoryDescription.system,
      prompt: prompts.directoryDescription.build({ project, opportunity }),
      temperature: 0.4,
    });
    const j = out.json || {};
    return {
      short: (j.short || '').toString().slice(0, 200),
      medium: (j.medium || '').toString().slice(0, 400),
      long: (j.long || '').toString().slice(0, 800),
      provider: out.provider,
      model: out.model,
      tokensUsed: out.tokensUsed,
    };
  }

  async generateAnchorTexts({ project, opportunity }) {
    const out = await this.runJson({
      project,
      system: prompts.anchorTexts.system,
      prompt: prompts.anchorTexts.build({ project, opportunity }),
      temperature: 0.5,
    });

    const j = out.json || {};
    const dist = j.distribution || {};
    const buckets = ['branded', 'generic', 'long_tail', 'partial_match', 'naked_url'];
    const distribution = {};
    const flat = [];

    for (const b of buckets) {
      const arr = Array.isArray(dist[b]) ? dist[b] : [];
      const cleaned = arr
        .filter((a) => a && typeof a.text === 'string' && a.text.trim())
        .map((a) => ({ text: a.text.trim().slice(0, 120) }))
        .slice(0, 6);
      distribution[b] = cleaned;
      cleaned.forEach((a) => flat.push({ text: a.text, type: b }));
    }

    return {
      distribution,
      anchors: flat,
      recommended: (j.recommended || '').toString().slice(0, 120),
      warning: (j.warning || '').toString().slice(0, 240),
      provider: out.provider,
      model: out.model,
      tokensUsed: out.tokensUsed,
    };
  }
}

module.exports = ContentAgent;
