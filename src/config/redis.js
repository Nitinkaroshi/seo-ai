'use strict';

const IORedis = require('ioredis');
const env = require('./env');

// BullMQ requires maxRetriesPerRequest=null on the connection used by workers.
function createRedisConnection() {
  return new IORedis({
    host: env.redis.host,
    port: env.redis.port,
    password: env.redis.password,
    maxRetriesPerRequest: null,
    enableReadyCheck: false,
  });
}

const sharedConnection = createRedisConnection();

module.exports = { createRedisConnection, sharedConnection };
