'use strict';

const mongoose = require('mongoose');

let _app = null;

async function getApp() {
  if (_app) return _app;

  if (mongoose.connection.readyState === 0) {
    await mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 5000 });
  }
  const buildApp = require('../../src/app');
  _app = buildApp();
  return _app;
}

module.exports = { getApp };
