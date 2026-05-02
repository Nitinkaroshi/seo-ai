'use strict';

const env = require('../config/env');

// Hard guard. Any submission attempt MUST go through this — even queue workers.
// Blocks captcha bypass, automated logins, and real form posts unless explicitly enabled.
function assertSubmissionAllowed(reason = 'submission') {
  if (!env.safety.allowSubmissions || env.safety.dryRun) {
    const err = new Error(`Submissions disabled (${reason}). Set ALLOW_SUBMISSIONS=true and DRY_RUN=false to enable safe submissions.`);
    err.code = 'SUBMISSIONS_DISABLED';
    throw err;
  }
}

const FORBIDDEN_PATTERNS = [
  /captcha/i,
  /recaptcha/i,
  /hcaptcha/i,
  /login/i,
  /signin/i,
  /sign-in/i,
  /authenticate/i,
];

// We refuse to scrape pages that look like login or captcha walls. These are off-limits
// per the platform's safety policy regardless of user intent.
function isUrlPolicySafe(url) {
  try {
    const u = new URL(url);
    const path = u.pathname || '/';
    return !FORBIDDEN_PATTERNS.some((re) => re.test(path));
  } catch {
    return false;
  }
}

module.exports = { assertSubmissionAllowed, isUrlPolicySafe };
