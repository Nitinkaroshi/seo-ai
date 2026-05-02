'use strict';

const { isUrlPolicySafe, assertSubmissionAllowed } = require('../../src/utils/safety');

describe('safety guards', () => {
  test('isUrlPolicySafe blocks login / captcha-shaped paths', () => {
    expect(isUrlPolicySafe('https://example.com/login')).toBe(false);
    expect(isUrlPolicySafe('https://example.com/sign-in')).toBe(false);
    expect(isUrlPolicySafe('https://example.com/captcha')).toBe(false);
    expect(isUrlPolicySafe('https://example.com/recaptcha-challenge')).toBe(false);
  });

  test('isUrlPolicySafe allows normal pages', () => {
    expect(isUrlPolicySafe('https://example.com/about')).toBe(true);
    expect(isUrlPolicySafe('https://example.com/blog/post-1')).toBe(true);
    expect(isUrlPolicySafe('https://example.com/')).toBe(true);
  });

  test('isUrlPolicySafe rejects malformed URLs', () => {
    expect(isUrlPolicySafe('not a url')).toBe(false);
    expect(isUrlPolicySafe('')).toBe(false);
  });

  test('assertSubmissionAllowed throws by default', () => {
    expect(() => assertSubmissionAllowed('outreach')).toThrow(/Submissions disabled/);
  });
});
