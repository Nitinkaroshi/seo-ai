'use strict';

const rateLimit = require('express-rate-limit');
const RedisStore = require('rate-limit-redis').default;
const { sharedConnection } = require('../config/redis');
const env = require('../config/env');

// Per-user rate limiter keyed by req.user._id. Falls back to IP for unauthed routes.
// Uses Redis so limits are consistent across multiple API instances.
const userRateLimit = rateLimit({
  windowMs: 60 * 1000,
  max: env.plan.userRateLimitPerMin,
  standardHeaders: true,
  legacyHeaders: false,
  store: new RedisStore({
    sendCommand: (...args) => sharedConnection.call(...args),
    prefix: 'rl:user:',
  }),
  keyGenerator: (req) => req.user?._id?.toString() || req.ip,
  message: { error: 'RATE_LIMIT_EXCEEDED', message: 'Too many requests, slow down.' },
});

module.exports = userRateLimit;
