'use strict';

const BaseAgent = require('./BaseAgent');
const serpapi = require('../serp/serpapi');
const { fetchPageMetadata } = require('../scraping/scrapers');
const { domainOf } = require('../scoring/scorer');

const COMPETITOR_PATHS = [
  '/about', '/contact', '/partners', '/press', '/customers',
  '/integrations', '/blog', '/resources', '/in-the-news', '/media-kit',
];

// Discovers backlink sources by examining a competitor's externally-facing pages.
// We don't scrape competitor backlinks directly (that requires a paid backlink API);
// instead we surface signals from their public footprint that suggest where they
// publish or get linked from — partners, press kits, blog cross-posts, etc.
class CompetitorAgent extends BaseAgent {
  constructor() { super('competitor'); }

  async findCompetitors({ keyword, location = '', limit = 5 }) {
    if (!serpapi.isEnabled()) {
      return { enabled: false, competitors: [] };
    }
    const serpResults = await serpapi.search(keyword, { num: 10, location });
    const seen = new Set();
    const competitors = [];
    for (const r of serpResults) {
      if (seen.has(r.domain)) continue;
      seen.add(r.domain);
      competitors.push({
        domain: r.domain,
        rank: r.position,
        sampleUrl: r.link,
        title: r.title,
        snippet: r.snippet,
      });
      if (competitors.length >= limit) break;
    }
    return { enabled: true, competitors };
  }

  // Lightweight backlink-source proxy: probes a few well-known paths on the
  // competitor's domain (about, partners, press, blog) to suggest where reciprocal
  // backlinks tend to live. Each successful page becomes an opportunity hint.
  async exploreBacklinkSources(domain) {
    const origin = `https://${domain}`;
    const sources = [];
    for (const path of COMPETITOR_PATHS) {
      const url = `${origin}${path}`;
      const meta = await fetchPageMetadata(url);
      if (meta?.error || meta?.blocked) continue;
      if (!meta?.status || meta.status >= 400) continue;
      sources.push({
        url,
        path,
        title: meta.title || '',
        description: meta.description || '',
        outboundDomains: this.#extractExternalDomains(meta.links || [], domain),
      });
    }
    return sources;
  }

  #extractExternalDomains(links, ownDomain) {
    const out = new Set();
    for (const link of links) {
      const d = domainOf(link);
      if (!d || d === ownDomain) continue;
      out.add(d);
    }
    return [...out].slice(0, 25);
  }

  async run({ keyword, location = '', limit = 5 }) {
    const { enabled, competitors } = await this.findCompetitors({ keyword, location, limit });
    if (!enabled) return { enabled: false, competitors: [] };
    const enriched = [];
    for (const c of competitors) {
      const sources = await this.exploreBacklinkSources(c.domain);
      enriched.push({ ...c, backlinkSources: sources });
    }
    return { enabled: true, competitors: enriched };
  }
}

module.exports = CompetitorAgent;
