'use strict';

const cheerio = require('cheerio');
const { withPage } = require('./browser');
const { isUrlPolicySafe } = require('../../utils/safety');
const logger = require('../../utils/logger');

// Lightweight, policy-safe page fetcher. We do not bypass captchas or auth walls.
// If the page is gated, we return an empty result and log it.
async function fetchPageMetadata(url) {
  if (!isUrlPolicySafe(url)) {
    return { url, blocked: true, reason: 'policy_unsafe_path' };
  }

  try {
    return await withPage(async (page) => {
      const resp = await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 20000 });
      const status = resp ? resp.status() : 0;
      const html = await page.content();
      const $ = cheerio.load(html);

      const title = ($('title').first().text() || '').trim();
      const metaDesc = ($('meta[name="description"]').attr('content') || '').trim();
      const ogDesc = ($('meta[property="og:description"]').attr('content') || '').trim();
      const robots = ($('meta[name="robots"]').attr('content') || '').trim().toLowerCase();
      const h1 = ($('h1').first().text() || '').trim();

      const looksLikeAuth = /login|sign in|create account/i.test(title + ' ' + h1);
      const looksLikeCaptcha = /captcha|are you human|verify you/i.test(html);

      const links = [];
      $('a[href]').each((_, el) => {
        const href = $(el).attr('href');
        if (!href) return;
        try {
          const abs = new URL(href, url).toString();
          links.push(abs);
        } catch { /* ignore */ }
      });

      return {
        url,
        status,
        title,
        description: metaDesc || ogDesc,
        h1,
        robots,
        links: Array.from(new Set(links)).slice(0, 200),
        blocked: looksLikeAuth || looksLikeCaptcha,
        blockedReason: looksLikeAuth ? 'auth_wall' : (looksLikeCaptcha ? 'captcha_wall' : ''),
      };
    });
  } catch (err) {
    logger.warn({ url, err: err.message }, 'fetchPageMetadata failed');
    return { url, error: err.message };
  }
}

// MVP "discovery": expand seed queries into candidate URLs using known directory taxonomies.
// In production this would integrate with real search APIs (e.g., Bing Web Search, Brave Search).
// We keep this offline-friendly by combining user keywords with seed directory lists.
function expandSeedQueriesToUrls({ seedQueries, directorySeed, project }) {
  const candidates = [];
  const seen = new Set();
  const push = (url, type, via, keywordMatched = '') => {
    if (!url || seen.has(url)) return;
    seen.add(url);
    candidates.push({ url, type, discoveredVia: via, keywordMatched });
  };

  for (const dir of directorySeed) {
    push(dir.url, dir.type || 'directory', `seed:${dir.tag || 'general'}`);
  }

  for (const sq of seedQueries) {
    if (!sq.query) continue;
    const kw = (project.keywords || []).find((k) => sq.query.toLowerCase().includes(k.toLowerCase())) || '';
    push(`https://www.google.com/search?q=${encodeURIComponent(sq.query)}`, sq.type || 'unknown', 'serp_query', kw);
  }

  return candidates;
}

module.exports = { fetchPageMetadata, expandSeedQueriesToUrls };
