'use strict';

const { createBullBoard } = require('@bull-board/api');
const { BullMQAdapter } = require('@bull-board/api/bullMQAdapter');
const { ExpressAdapter } = require('@bull-board/express');

const env = require('../config/env');
const { queues } = require('../queue');

// Mounts the Bull Board UI at `mountPath`. Protected by a static admin token —
// either via `Authorization: Bearer <BULL_BOARD_TOKEN>` header or `?token=<...>`
// query string for browser access. Returns null when disabled or unconfigured.
function buildBullBoard(mountPath = '/admin/queues') {
  if (!env.bullBoard.enabled) return null;
  if (!env.bullBoard.token) {
    // Refuse to mount without a token in production. In dev we allow it but warn.
    if (env.nodeEnv === 'production') return null;
  }

  const serverAdapter = new ExpressAdapter();
  serverAdapter.setBasePath(mountPath);

  createBullBoard({
    queues: Object.values(queues).map((q) => new BullMQAdapter(q)),
    serverAdapter,
  });

  function authGate(req, res, next) {
    if (!env.bullBoard.token) return next(); // dev mode, no token configured
    const headerToken = (req.headers.authorization || '').replace(/^Bearer\s+/i, '');
    const queryToken = req.query.token || '';
    if (headerToken === env.bullBoard.token || queryToken === env.bullBoard.token) {
      return next();
    }
    res.status(401).type('text/plain').send('admin token required');
  }

  return { mountPath, router: serverAdapter.getRouter(), authGate };
}

module.exports = { buildBullBoard };
