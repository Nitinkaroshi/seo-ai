'use strict';

// Inject deterministic env values for tests BEFORE any application module loads.
process.env.NODE_ENV = 'test';
process.env.LOG_LEVEL = 'silent';
process.env.PORT = '0';
process.env.ENCRYPTION_KEY = '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';
process.env.JWT_SECRET = 'test-jwt-secret-not-for-production-use';
process.env.JWT_EXPIRES_IN = '1h';
process.env.BCRYPT_ROUNDS = '4'; // fast hashes in tests
process.env.AI_CACHE_ENABLED = 'false';
process.env.SERPAPI_KEY = '';
process.env.OPENAI_API_KEY = '';
process.env.ANTHROPIC_API_KEY = '';
process.env.GEMINI_API_KEY = '';
process.env.PLAN_MAX_PROJECTS = '3';
process.env.PLAN_MAX_AI_CALLS_PER_MONTH = '50';
process.env.HTTP_RATE_LIMIT_PER_MIN = '10000';
process.env.USER_RATE_LIMIT_PER_MIN = '10000';
process.env.BULL_BOARD_ENABLED = 'false';
