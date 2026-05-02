'use strict';

const mongoose = require('mongoose');

// After each test, drop all collection contents (not the DB itself, so model
// registrations and indexes survive). Keeps tests independent without paying
// the cost of restarting Mongo per test.
afterEach(async () => {
  if (mongoose.connection.readyState === 1) {
    const collections = mongoose.connection.collections;
    await Promise.all(Object.values(collections).map((c) => c.deleteMany({})));
  }
});

afterAll(async () => {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
});
