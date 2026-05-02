'use strict';

const { queues, QUEUE_NAMES, closeQueues } = require('./queues');

const startWorkers = () => ({
  discovery: require('./workers/discoveryWorker').start(),
  scrape: require('./workers/scrapingWorker').start(),
  classify: require('./workers/classificationWorker').start(),
  content: require('./workers/contentWorker').start(),
});

module.exports = { queues, QUEUE_NAMES, startWorkers, closeQueues };
