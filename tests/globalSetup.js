'use strict';

const { MongoMemoryServer } = require('mongodb-memory-server');

// Spins up an in-memory MongoDB once for the whole test run.
// Each test file clears collections in teardownEach to stay isolated.
module.exports = async function globalSetup() {
  const mongo = await MongoMemoryServer.create();
  process.env.MONGO_URI = mongo.getUri('seo_ai_test');
  global.__MONGO__ = mongo;
};
