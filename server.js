'use strict';

const buildApp = require('./src/app');
const env = require('./src/config/env');
const logger = require('./src/utils/logger');
const { connectMongo, disconnectMongo } = require('./src/config/db');
const { closeQueues } = require('./src/queue');

async function main() {
  await connectMongo();
  const app = buildApp();
  const server = app.listen(env.port, () => {
    logger.info({ port: env.port, env: env.nodeEnv }, 'API server listening');
  });

  const shutdown = async (signal) => {
    logger.info({ signal }, 'shutting down API');
    server.close(async () => {
      await closeQueues();
      await disconnectMongo();
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 10_000).unref();
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

main().catch((err) => {
  logger.error({ err: err.message, stack: err.stack }, 'fatal startup error');
  process.exit(1);
});
