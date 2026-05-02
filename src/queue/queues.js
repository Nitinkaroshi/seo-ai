'use strict';

const { Queue, QueueEvents } = require('bullmq');
const { sharedConnection } = require('../config/redis');

const QUEUE_NAMES = {
  DISCOVERY: 'discovery',
  SCRAPE: 'scrape',
  CLASSIFY: 'classify',
  CONTENT: 'content',
};

const defaultJobOptions = {
  attempts: 3,
  backoff: { type: 'exponential', delay: 5000 },
  removeOnComplete: { age: 3600, count: 1000 },
  removeOnFail: { age: 24 * 3600 },
};

const queues = {
  discovery: new Queue(QUEUE_NAMES.DISCOVERY, { connection: sharedConnection, defaultJobOptions }),
  scrape: new Queue(QUEUE_NAMES.SCRAPE, { connection: sharedConnection, defaultJobOptions }),
  classify: new Queue(QUEUE_NAMES.CLASSIFY, { connection: sharedConnection, defaultJobOptions }),
  content: new Queue(QUEUE_NAMES.CONTENT, { connection: sharedConnection, defaultJobOptions }),
};

function buildQueueEvents() {
  return Object.fromEntries(
    Object.values(QUEUE_NAMES).map((n) => [n, new QueueEvents(n, { connection: sharedConnection })]),
  );
}

async function closeQueues() {
  await Promise.all(Object.values(queues).map((q) => q.close().catch(() => {})));
}

module.exports = { queues, QUEUE_NAMES, defaultJobOptions, buildQueueEvents, closeQueues };
