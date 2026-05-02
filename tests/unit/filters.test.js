'use strict';

const { passesQuality, rejectionReason, defaultThresholds } =
  require('../../src/services/scoring/filters');

describe('quality filters', () => {
  test('defaultThresholds reads from env config', () => {
    const t = defaultThresholds();
    expect(t.minDomainAuthority).toBeGreaterThan(0);
    expect(t.maxSpamRisk).toBeLessThanOrEqual(100);
    expect(t.minRelevanceScore).toBeGreaterThanOrEqual(0);
  });

  test('passesQuality requires all three thresholds', () => {
    expect(passesQuality({ domainAuthority: 50, spamRisk: 20, relevanceScore: 60 })).toBe(true);
    expect(passesQuality({ domainAuthority: 5,  spamRisk: 20, relevanceScore: 60 })).toBe(false);
    expect(passesQuality({ domainAuthority: 50, spamRisk: 90, relevanceScore: 60 })).toBe(false);
    expect(passesQuality({ domainAuthority: 50, spamRisk: 20, relevanceScore: 5  })).toBe(false);
  });

  test('rejectionReason flags spam first, then DA, then relevance', () => {
    expect(rejectionReason({ domainAuthority: 5, spamRisk: 90, relevanceScore: 5 }))
      .toBe('spam_risk_too_high');
    expect(rejectionReason({ domainAuthority: 5, spamRisk: 10, relevanceScore: 5 }))
      .toBe('domain_authority_too_low');
    expect(rejectionReason({ domainAuthority: 50, spamRisk: 10, relevanceScore: 5 }))
      .toBe('relevance_too_low');
    expect(rejectionReason({ domainAuthority: 50, spamRisk: 10, relevanceScore: 60 }))
      .toBeNull();
  });
});
