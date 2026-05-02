'use strict';

module.exports = {
  testEnvironment: 'node',
  testMatch: ['**/tests/**/*.test.js'],
  globalSetup: '<rootDir>/tests/globalSetup.js',
  globalTeardown: '<rootDir>/tests/globalTeardown.js',
  setupFiles: ['<rootDir>/tests/setupEnv.js'],
  setupFilesAfterEach: ['<rootDir>/tests/teardownEach.js'],
  testTimeout: 20000,
  clearMocks: true,
  restoreMocks: true,
  moduleNameMapper: {
    // Replace ioredis with the in-memory mock during tests so we don't need a real Redis.
    '^ioredis$': '<rootDir>/tests/mocks/ioredisMock.js',
    // Stub the queue layer so route handlers can enqueue jobs without a real worker.
    '^.*src/queue$': '<rootDir>/tests/mocks/queueMock.js',
    '^\\.\\./queue$': '<rootDir>/tests/mocks/queueMock.js',
    '^\\.\\./\\.\\./queue$': '<rootDir>/tests/mocks/queueMock.js',
  },
};
