'use strict';

const { scoreOpportunity, computePriority, mockDomainAuthority, mockSpamRisk, serpSignalFor } =
  require('../../src/services/scoring/scorer');

describe('scorer', () => {
  test('mockDomainAuthority is deterministic for the same domain', () => {
    const a = mockDomainAuthority('https://example.com/foo');
    const b = mockDomainAuthority('https://www.example.com/bar?x=1');
    expect(a).toBe(b);
  });

  test('known high-authority domains score >= 80', () => {
    expect(mockDomainAuthority('https://crunchbase.com')).toBeGreaterThanOrEqual(80);
    expect(mockDomainAuthority('https://github.com/foo')).toBeGreaterThanOrEqual(80);
  });

  test('spammy TLDs score high spam risk', () => {
    expect(mockSpamRisk('https://something.xyz')).toBeGreaterThan(60);
    expect(mockSpamRisk('https://random.click')).toBeGreaterThan(60);
  });

  test('serp signal boosts DA and relevance for top-ranked domains', () => {
    const signal = serpSignalFor({ matchedKeywords: ['k1', 'k2'], bestPosition: 1, totalKeywords: 3 });
    expect(signal.daBoost).toBeGreaterThan(0);
    expect(signal.relevanceBoost).toBeGreaterThan(signal.daBoost);
  });

  test('serp signal returns zero when no keywords matched', () => {
    expect(serpSignalFor({ matchedKeywords: [], bestPosition: 99, totalKeywords: 3 }))
      .toEqual({ daBoost: 0, relevanceBoost: 0 });
  });

  test('priority is penalized hard by spam risk', () => {
    const clean = computePriority({ domainAuthority: 80, relevanceScore: 80, spamRisk: 5 });
    const spammy = computePriority({ domainAuthority: 80, relevanceScore: 80, spamRisk: 80 });
    expect(clean).toBeGreaterThan(spammy);
  });

  test('scoreOpportunity blends AI signals 60/40 with heuristics', () => {
    const result = scoreOpportunity({
      url: 'https://g2.com/categories/seo',
      metadata: { title: 'AI Writing Tools', description: 'Compare AI writing assistants' },
      keywords: ['ai writing tool'],
      aiClassification: { relevanceScore: 90, spamRisk: 10 },
    });
    expect(result.priorityScore).toBeGreaterThan(50);
    expect(result.spamRisk).toBeLessThan(40);
    expect(result.relevanceScore).toBeGreaterThan(60);
  });
});
