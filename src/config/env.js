'use strict';

require('dotenv').config();

const toInt = (v, fallback) => {
  const n = parseInt(v, 10);
  return Number.isFinite(n) ? n : fallback;
};

const toBool = (v, fallback = false) => {
  if (v === undefined || v === null || v === '') return fallback;
  return ['1', 'true', 'yes', 'on'].includes(String(v).toLowerCase());
};

const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: toInt(process.env.PORT, 4000),
  logLevel: process.env.LOG_LEVEL || 'info',

  mongoUri: process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/seo_ai',

  redis: {
    host: process.env.REDIS_HOST || '127.0.0.1',
    port: toInt(process.env.REDIS_PORT, 6379),
    password: process.env.REDIS_PASSWORD || undefined,
  },

  ai: {
    openaiKey: process.env.OPENAI_API_KEY || '',
    anthropicKey: process.env.ANTHROPIC_API_KEY || '',
    geminiKey: process.env.GEMINI_API_KEY || '',
  },

  serp: {
    apiKey: process.env.SERPAPI_KEY || '',
    engine: process.env.SERPAPI_ENGINE || 'google',
    timeoutMs: toInt(process.env.SERPAPI_TIMEOUT_MS, 12000),
    cacheTtlSeconds: toInt(process.env.SERPAPI_CACHE_TTL_SECONDS, 86400),
  },

  bullBoard: {
    enabled: toBool(process.env.BULL_BOARD_ENABLED, true),
    token: process.env.BULL_BOARD_TOKEN || '',
  },

  aiCache: {
    enabled: toBool(process.env.AI_CACHE_ENABLED, true),
    ttlSeconds: toInt(process.env.AI_CACHE_TTL_SECONDS, 604800),
  },

  thresholds: {
    minDomainAuthority: toInt(process.env.MIN_DOMAIN_AUTHORITY, 20),
    maxSpamRisk: toInt(process.env.MAX_SPAM_RISK, 70),
    minRelevanceScore: toInt(process.env.MIN_RELEVANCE_SCORE, 30),
  },

  auth: {
    jwtSecret: process.env.JWT_SECRET || '',
    jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
    bcryptRounds: toInt(process.env.BCRYPT_ROUNDS, 12),
  },

  plan: {
    userRateLimitPerMin: toInt(process.env.USER_RATE_LIMIT_PER_MIN, 60),
    // Legacy single-tier caps (still consulted as a default fallback).
    maxProjects: toInt(process.env.PLAN_MAX_PROJECTS, 5),
    maxAiCallsPerMonth: toInt(process.env.PLAN_MAX_AI_CALLS_PER_MONTH, 500),

    tiers: {
      free: {
        maxProjects: toInt(process.env.PLAN_FREE_PROJECTS, 1),
        maxAiCallsPerMonth: toInt(process.env.PLAN_FREE_AI_CALLS_PER_MONTH, 100),
      },
      pro: {
        maxProjects: toInt(process.env.PLAN_PRO_PROJECTS, 5),
        maxAiCallsPerMonth: toInt(process.env.PLAN_PRO_AI_CALLS_PER_MONTH, 2000),
      },
      team: {
        maxProjects: toInt(process.env.PLAN_TEAM_PROJECTS, 999),
        maxAiCallsPerMonth: toInt(process.env.PLAN_TEAM_AI_CALLS_PER_MONTH, 10000),
      },
      enterprise: {
        maxProjects: 99999,
        maxAiCallsPerMonth: 1000000,
      },
    },
  },

  stripe: {
    secretKey: process.env.STRIPE_SECRET_KEY || '',
    webhookSecret: process.env.STRIPE_WEBHOOK_SECRET || '',
    prices: {
      pro: process.env.STRIPE_PRICE_PRO || '',
      team: process.env.STRIPE_PRICE_TEAM || '',
    },
    billingReturnUrl: process.env.STRIPE_BILLING_RETURN_URL || '',
    checkoutSuccessUrl: process.env.STRIPE_CHECKOUT_SUCCESS_URL || '',
    checkoutCancelUrl: process.env.STRIPE_CHECKOUT_CANCEL_URL || '',
  },

  encryptionKey: process.env.ENCRYPTION_KEY || '',

  limits: {
    scrapeConcurrency: toInt(process.env.SCRAPE_CONCURRENCY, 2),
    aiConcurrency: toInt(process.env.AI_CONCURRENCY, 3),
    httpRateLimitPerMin: toInt(process.env.HTTP_RATE_LIMIT_PER_MIN, 120),
  },

  safety: {
    // Hard guard: when false, no real submissions ever execute, even if a worker tries.
    allowSubmissions: toBool(process.env.ALLOW_SUBMISSIONS, false),
    dryRun: toBool(process.env.DRY_RUN, true),
  },
};

module.exports = env;
