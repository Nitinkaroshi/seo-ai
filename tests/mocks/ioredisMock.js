'use strict';

// Re-export ioredis-mock so the moduleNameMapper in jest.config.js resolves
// `require('ioredis')` to the mock during tests. ioredis-mock implements the
// commands BullMQ uses, but we don't actually run workers in unit tests anyway.
module.exports = require('ioredis-mock');
