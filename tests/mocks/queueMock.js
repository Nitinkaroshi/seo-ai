'use strict';

// In tests we don't run real workers — `queues.<name>.add(...)` becomes a no-op
// that records the call so assertions can verify it happened.
function makeFakeQueue(name) {
  const calls = [];
  return {
    name,
    calls,
    add: jest.fn(async (jobName, data) => {
      const job = { id: `${name}-${calls.length + 1}`, name: jobName, data };
      calls.push(job);
      return job;
    }),
    close: jest.fn(async () => {}),
  };
}

const queues = {
  discovery: makeFakeQueue('discovery'),
  scrape: makeFakeQueue('scrape'),
  classify: makeFakeQueue('classify'),
  content: makeFakeQueue('content'),
};

const QUEUE_NAMES = {
  DISCOVERY: 'discovery',
  SCRAPE: 'scrape',
  CLASSIFY: 'classify',
  CONTENT: 'content',
};

module.exports = {
  queues,
  QUEUE_NAMES,
  startWorkers: () => ({}),
  closeQueues: async () => {},
  buildQueueEvents: () => ({}),
  defaultJobOptions: {},
};
