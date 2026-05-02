'use strict';

const env = require('../../config/env');
const logger = require('../../utils/logger');
const cache = require('../cache/redisCache');

const SERPAPI_BASE = 'https://serpapi.com/search.json';

function isEnabled() {
  return Boolean(env.serp.apiKey);
}

function domainOf(url) {
  try { return new URL(url).hostname.replace(/^www\./, '').toLowerCase(); }
  catch { return ''; }
}

// Light wrapper around SerpAPI's organic results. Returns null when no key is set
// so callers can fall back cleanly without conditional sprinkles everywhere.
async function search(keyword, { location = '', num = 10, gl = 'us', hl = 'en' } = {}) {
  if (!isEnabled()) return null;
  if (!keyword) return [];

  // Cache by full request shape so a single typo or country change becomes a separate key.
  const cacheKey = `serp:${env.serp.engine}:${cache.hashKey([keyword, location, num, gl, hl])}`;

  return cache.withCache({
    key: cacheKey,
    ttlSeconds: env.serp.cacheTtlSeconds,
    enabled: true,
    loader: () => fetchFromSerpAPI({ keyword, location, num, gl, hl }),
  });
}

async function fetchFromSerpAPI({ keyword, location, num, gl, hl }) {
  const params = new URLSearchParams({
    engine: env.serp.engine,
    q: keyword,
    api_key: env.serp.apiKey,
    num: String(num),
    gl,
    hl,
  });
  if (location) params.set('location', location);

  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), env.serp.timeoutMs);
  try {
    const res = await fetch(`${SERPAPI_BASE}?${params.toString()}`, { signal: ctrl.signal });
    if (!res.ok) {
      logger.warn({ status: res.status, keyword }, 'serpapi non-200');
      return [];
    }
    const json = await res.json();
    const organic = Array.isArray(json.organic_results) ? json.organic_results : [];

    return organic
      .filter((r) => r && typeof r.link === 'string')
      .map((r) => ({
        position: r.position || 0,
        title: (r.title || '').trim(),
        link: r.link,
        domain: domainOf(r.link),
        snippet: (r.snippet || '').trim(),
        displayedLink: r.displayed_link || '',
      }))
      .filter((r) => r.domain);
  } catch (err) {
    logger.warn({ err: err.message, keyword }, 'serpapi search failed');
    return [];
  } finally {
    clearTimeout(timer);
  }
}

// Aggregate top SERP domains across keywords. Domains that show up for multiple
// keywords are stronger signals — we keep a simple frequency count for ranking.
async function aggregateCompetitorDomains(keywords, { location = '', perKeyword = 10 } = {}) {
  if (!isEnabled()) return null;
  const domainMap = new Map();

  for (const kw of keywords) {
    const results = await search(kw, { location, num: perKeyword });
    if (!results) continue;
    for (const r of results) {
      const existing = domainMap.get(r.domain) || {
        domain: r.domain,
        sampleUrl: r.link,
        sampleTitle: r.title,
        sampleSnippet: r.snippet,
        keywords: new Set(),
        bestPosition: r.position || 99,
      };
      existing.keywords.add(kw);
      existing.bestPosition = Math.min(existing.bestPosition, r.position || 99);
      domainMap.set(r.domain, existing);
    }
  }

  return [...domainMap.values()]
    .map((d) => ({
      domain: d.domain,
      sampleUrl: d.sampleUrl,
      sampleTitle: d.sampleTitle,
      sampleSnippet: d.sampleSnippet,
      matchedKeywords: [...d.keywords],
      bestPosition: d.bestPosition,
    }))
    .sort((a, b) => (b.matchedKeywords.length - a.matchedKeywords.length) || (a.bestPosition - b.bestPosition));
}

module.exports = { search, aggregateCompetitorDomains, isEnabled, domainOf };
