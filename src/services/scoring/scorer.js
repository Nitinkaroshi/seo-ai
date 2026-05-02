'use strict';

// Layered scoring:
//   1. Heuristic baseline (deterministic by domain) — always works offline.
//   2. SERP signals  — if SerpAPI key is set, boost DA & relevance for ranking competitors.
//   3. AI signals    — ClassificationAgent rationale + scores blended in.
// Each layer is optional; the system stays functional with zero external APIs.

const crypto = require('crypto');

function domainOf(url) {
  try { return new URL(url).hostname.replace(/^www\./, '').toLowerCase(); }
  catch { return ''; }
}

function hashToInt(str, mod = 100) {
  const h = crypto.createHash('sha256').update(str).digest();
  return h.readUInt32BE(0) % mod;
}

const KNOWN_HIGH_AUTHORITY = new Set([
  'crunchbase.com', 'producthunt.com', 'g2.com', 'capterra.com', 'getapp.com',
  'softwareadvice.com', 'github.com', 'medium.com', 'dev.to', 'hackernews.com',
  'reddit.com', 'stackoverflow.com', 'quora.com', 'wikipedia.org',
  'forbes.com', 'techcrunch.com', 'mashable.com', 'theverge.com',
]);

const SPAMMY_TLD_HINTS = ['.xyz', '.top', '.click', '.work', '.tk', '.cf'];

function mockDomainAuthority(url) {
  const d = domainOf(url);
  if (!d) return 0;
  if (KNOWN_HIGH_AUTHORITY.has(d)) return 80 + hashToInt(d, 15);
  const baseline = 30 + hashToInt(d, 40);
  if (SPAMMY_TLD_HINTS.some((t) => d.endsWith(t))) return Math.max(5, baseline - 25);
  return baseline;
}

function mockSpamRisk(url) {
  const d = domainOf(url);
  if (!d) return 100;
  if (KNOWN_HIGH_AUTHORITY.has(d)) return 5 + hashToInt(`${d}-spam`, 10);
  if (SPAMMY_TLD_HINTS.some((t) => d.endsWith(t))) return 70 + hashToInt(`${d}-spam`, 30);
  return 15 + hashToInt(`${d}-spam`, 35);
}

function relevanceFromMetadata({ title = '', description = '', keywords = [] }) {
  if (!keywords.length) return 40;
  const haystack = `${title} ${description}`.toLowerCase();
  let hits = 0;
  for (const k of keywords) {
    if (!k) continue;
    if (haystack.includes(k.toLowerCase())) hits += 1;
  }
  const ratio = hits / Math.max(1, keywords.length);
  return Math.round(20 + ratio * 70);
}

// SERP signal: a domain that ranks for our keywords is, by definition, an authoritative
// source for our topic. Position 1 contributes most; multi-keyword matches reinforce it.
function serpSignalFor({ matchedKeywords = [], bestPosition = 99, totalKeywords = 1 }) {
  if (!matchedKeywords.length) return { daBoost: 0, relevanceBoost: 0 };
  const positionScore = Math.max(0, 11 - Math.min(10, bestPosition)) / 10; // 1.0 .. 0.1
  const coverage = matchedKeywords.length / Math.max(1, totalKeywords);    // 0..1
  return {
    daBoost: Math.round(15 * positionScore + 10 * coverage),               // 0..25
    relevanceBoost: Math.round(20 * positionScore + 25 * coverage),        // 0..45
  };
}

function clamp(n, min = 0, max = 100) { return Math.max(min, Math.min(max, Math.round(Number(n) || 0))); }

// Composite priority: weighted combination biased toward relevance and DA, penalized by spam.
function computePriority({ domainAuthority, relevanceScore, spamRisk }) {
  const da = Number(domainAuthority) || 0;
  const rel = Number(relevanceScore) || 0;
  const spam = Number(spamRisk) || 0;
  const score = (rel * 0.5) + (da * 0.4) - (spam * 0.6);
  return clamp(score);
}

function scoreOpportunity({
  url,
  metadata = {},
  keywords = [],
  aiClassification = null,
  serpSignal = null,
}) {
  const baseDA = mockDomainAuthority(url);
  const baseSpam = mockSpamRisk(url);
  const baseRelevance = relevanceFromMetadata({
    title: metadata.title,
    description: metadata.description,
    keywords,
  });

  const { daBoost = 0, relevanceBoost = 0 } = serpSignal
    ? serpSignalFor({ ...serpSignal, totalKeywords: keywords.length || 1 })
    : {};

  let domainAuthority = clamp(baseDA + daBoost);
  let relevanceScore = clamp(baseRelevance + relevanceBoost);
  let spamRisk = baseSpam;

  if (aiClassification) {
    if (aiClassification.relevanceScore != null) {
      relevanceScore = clamp(aiClassification.relevanceScore * 0.6 + relevanceScore * 0.4);
    }
    if (aiClassification.spamRisk != null) {
      spamRisk = clamp(aiClassification.spamRisk * 0.6 + spamRisk * 0.4);
    }
  }

  const priorityScore = computePriority({ domainAuthority, relevanceScore, spamRisk });
  return { domainAuthority, relevanceScore, spamRisk, priorityScore };
}

module.exports = {
  scoreOpportunity,
  computePriority,
  domainOf,
  // Exposed for tests / callers that want individual layers:
  mockDomainAuthority,
  mockSpamRisk,
  relevanceFromMetadata,
  serpSignalFor,
};
