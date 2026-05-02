'use strict';

const env = require('./src/config/env');
const logger = require('./src/utils/logger');
const { connectMongo, disconnectMongo } = require('./src/config/db');
const { startWorkers, closeQueues } = require('./src/queue');
const { closeBrowser } = require('./src/services/scraping/browser');

async function main() {
  await connectMongo();
  const workers = startWorkers();
  logger.info({ env: env.nodeEnv, workers: Object.keys(workers) }, 'Workers started');

  const shutdown = async (signal) => {
    logger.info({ signal }, 'shutting down workers');
    await Promise.all(Object.values(workers).map((w) => w.close().catch(() => {})));
    await closeBrowser();
    await closeQueues();
    await disconnectMongo();
    process.exit(0);
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

main().catch((err) => {
  logger.error({ err: err.message, stack: err.stack }, 'fatal worker startup error');
  process.exit(1);
});
