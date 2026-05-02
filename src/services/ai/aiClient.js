'use strict';

const env = require('../../config/env');
const logger = require('../../utils/logger');
const { Usage } = require('../../models');
const cache = require('../cache/redisCache');

const providers = {
  openai: require('./providers/openai'),
  anthropic: require('./providers/anthropic'),
  gemini: require('./providers/gemini'),
};

// Resolve which provider + key to use for a given project. Per-project keys override env.
function resolveCredentials(project) {
  const preferred = project?.preferredProvider || 'openai';
  const userKeys = project?.getDecryptedKeys ? project.getDecryptedKeys() : (project?.apiKeys || {});

  const order = [preferred, ...['openai', 'anthropic', 'gemini'].filter((p) => p !== preferred)];

  for (const name of order) {
    const userKey = userKeys[name] || '';
    const envKey = env.ai[`${name}Key`] || '';
    const key = userKey || envKey;
    if (key) return { provider: name, apiKey: key };
  }

  throw new Error('No AI provider key configured. Set per-project apiKeys or env keys.');
}

function tryParseJson(text) {
  if (!text) return null;
  // Some models wrap JSON in fences despite instructions — strip them.
  const cleaned = text
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/```\s*$/, '')
    .trim();
  try {
    return JSON.parse(cleaned);
  } catch {
    // Last-ditch: extract the first {...} or [...] block.
    const match = cleaned.match(/(\{[\s\S]*\}|\[[\s\S]*\])/);
    if (!match) return null;
    try { return JSON.parse(match[1]); } catch { return null; }
  }
}

// Skip caching for high-temperature creative outputs — they're expected to vary.
function shouldCache(temperature) {
  return env.aiCache.enabled && temperature <= 0.4;
}

async function complete({ project, system, prompt, jsonMode = false, temperature = 0.4 }) {
  const { provider, apiKey } = resolveCredentials(project);

  // Cache key intentionally excludes apiKey — same prompt to the same provider+model
  // produces equivalent outputs regardless of which user paid for it.
  const cacheKey = `ai:${provider}:${cache.hashKey([system || '', prompt, temperature, jsonMode])}`;
  const useCache = shouldCache(temperature);

  if (useCache) {
    const hit = await cache.getJSON(cacheKey);
    if (hit) {
      logger.debug({ provider, cacheKey: cacheKey.slice(0, 24) }, 'AI cache hit');
      // Cached calls are free — don't increment usage.
      return { ...hit, provider, fromCache: true };
    }
  }

  const fn = providers[provider].complete;
  const start = Date.now();
  try {
    const out = await fn({ apiKey, system, prompt, jsonMode, temperature });
    logger.debug({ provider, model: out.model, ms: Date.now() - start, tokens: out.tokensUsed }, 'AI call ok');

    if (project?.owner) {
      Usage.increment(project.owner, { aiCalls: 1, aiTokens: out.tokensUsed || 0 })
        .catch((err) => logger.warn({ err: err.message }, 'usage increment failed'));
    }

    if (useCache) {
      cache.setJSON(cacheKey, { text: out.text, model: out.model, tokensUsed: out.tokensUsed }, env.aiCache.ttlSeconds)
        .catch(() => {});
    }

    return { ...out, provider, fromCache: false };
  } catch (err) {
    logger.warn({ provider, err: err.message }, 'AI call failed');
    throw err;
  }
}

async function completeJson({ project, system, prompt, temperature = 0.2 }) {
  const out = await complete({ project, system, prompt, jsonMode: true, temperature });
  const json = tryParseJson(out.text);
  if (!json) {
    throw new Error('AI response was not valid JSON');
  }
  return { ...out, json };
}

module.exports = { complete, completeJson, resolveCredentials, tryParseJson };
