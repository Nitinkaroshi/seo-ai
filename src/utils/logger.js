'use strict';

const pino = require('pino');
const env = require('../config/env');

const transport = env.nodeEnv === 'production'
  ? undefined
  : { target: 'pino-pretty', options: { colorize: true, translateTime: 'SYS:standard' } };

const logger = pino({
  level: env.logLevel,
  base: { pid: process.pid },
  transport,
});

module.exports = logger;
