'use strict';

const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const compression = require('compression');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');

const env = require('./config/env');
const routes = require('./routes');
const { notFound, errorHandler } = require('./middleware/errorHandler');
const { mountOpenApi } = require('./admin/openapi');
const { buildBullBoard } = require('./admin/bullBoard');
const billingController = require('./controllers/billingController');
const asyncHandler = require('./utils/asyncHandler');
const logger = require('./utils/logger');

function buildApp() {
  const app = express();
  app.disable('x-powered-by');

  app.use(helmet({
    // Swagger UI inlines styles; relax CSP only for the docs path.
    contentSecurityPolicy: false,
  }));
  app.use(cors());
  app.use(compression());

  // Stripe webhook MUST be mounted before the JSON body parser so the signature
  // can be verified against the raw bytes.
  app.post(
    '/api/billing/webhook',
    express.raw({ type: 'application/json' }),
    asyncHandler(billingController.handleWebhook),
  );

  app.use(express.json({ limit: '1mb' }));
  app.use(morgan(env.nodeEnv === 'production' ? 'combined' : 'dev'));

  app.use(rateLimit({
    windowMs: 60_000,
    max: env.limits.httpRateLimitPerMin,
    standardHeaders: true,
    legacyHeaders: false,
  }));

  // Operational extras (mounted before /api so they don't go through the rate limiter
  // that's applied at the router level for /api/projects).
  const board = buildBullBoard('/admin/queues');
  if (board) {
    app.use(board.mountPath, board.authGate, board.router);
    logger.info({ path: board.mountPath, auth: env.bullBoard.token ? 'token' : 'open(dev)' }, 'Bull Board mounted');
  }

  mountOpenApi(app, '/api/docs');

  app.use('/api', routes);

  app.use(notFound);
  app.use(errorHandler);

  return app;
}

module.exports = buildApp;
