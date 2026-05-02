'use strict';

const express = require('express');
const validate = require('../middleware/validate');
const asyncHandler = require('../utils/asyncHandler');
const { requireAuth } = require('../middleware/auth');
const billing = require('../controllers/billingController');

const router = express.Router();

// Authed billing endpoints. The webhook is mounted separately at the app level
// because it needs the raw request body (signature verification), which conflicts
// with our default JSON parser.
router.post(
  '/checkout',
  requireAuth,
  validate(billing.schemas.checkoutSchema),
  asyncHandler(billing.createCheckout),
);
router.post('/portal', requireAuth, asyncHandler(billing.openPortal));
router.get('/status', requireAuth, asyncHandler(billing.getStatus));

module.exports = router;
