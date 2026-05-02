'use strict';

const { chromium } = require('playwright');
const logger = require('../../utils/logger');

let _browser = null;
let _launching = null;

async function getBrowser() {
  if (_browser) return _browser;
  if (_launching) return _launching;
  _launching = chromium.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-dev-shm-usage'],
  }).then((b) => {
    _browser = b;
    _launching = null;
    logger.info('Playwright browser launched');
    return b;
  }).catch((err) => {
    _launching = null;
    throw err;
  });
  return _launching;
}

async function withPage(fn, { userAgent, timeoutMs = 20000 } = {}) {
  const browser = await getBrowser();
  const context = await browser.newContext({
    userAgent: userAgent || 'Mozilla/5.0 (compatible; SEO-AI-Bot/0.1; +respects-robots)',
    viewport: { width: 1280, height: 800 },
    javaScriptEnabled: true,
  });
  const page = await context.newPage();
  page.setDefaultTimeout(timeoutMs);
  try {
    return await fn(page);
  } finally {
    await context.close().catch(() => {});
  }
}

async function closeBrowser() {
  if (_browser) {
    await _browser.close().catch(() => {});
    _browser = null;
  }
}

module.exports = { getBrowser, withPage, closeBrowser };
