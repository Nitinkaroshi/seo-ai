'use strict';

const env = require('../../config/env');

// Centralized quality gate. Used by:
//   - classification worker (auto-reject below thresholds)
//   - opportunity API (default filtering)
//   - strategy / shortlist endpoints
function defaultThresholds() {
  return {
    minDomainAuthority: env.thresholds.minDomainAuthority,
    maxSpamRisk: env.thresholds.maxSpamRisk,
    minRelevanceScore: env.thresholds.minRelevanceScore,
  };
}

function passesQuality(scores, overrides = {}) {
  const t = { ...defaultThresholds(), ...overrides };
  return (
    (scores.domainAuthority || 0) >= t.minDomainAuthority &&
    (scores.spamRisk || 0) <= t.maxSpamRisk &&
    (scores.relevanceScore || 0) >= t.minRelevanceScore
  );
}

// Returns the first failing reason, or null when the opportunity passes.
function rejectionReason(scores, overrides = {}) {
  const t = { ...defaultThresholds(), ...overrides };
  if ((scores.spamRisk || 0) > t.maxSpamRisk) return 'spam_risk_too_high';
  if ((scores.domainAuthority || 0) < t.minDomainAuthority) return 'domain_authority_too_low';
  if ((scores.relevanceScore || 0) < t.minRelevanceScore) return 'relevance_too_low';
  return null;
}

module.exports = { defaultThresholds, passesQuality, rejectionReason };
