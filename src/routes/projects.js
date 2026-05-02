'use strict';

const express = require('express');
const validate = require('../middleware/validate');
const asyncHandler = require('../utils/asyncHandler');
const projectController = require('../controllers/projectController');
const opportunityController = require('../controllers/opportunityController');
const contentController = require('../controllers/contentController');
const { requireAuth, requireProjectOwnership } = require('../middleware/auth');
const userRateLimit = require('../middleware/userRateLimit');

const router = express.Router();

// Every projects/* route requires auth + per-user rate limit.
router.use(requireAuth, userRateLimit);

// --- Projects ---
router.post('/', validate(projectController.schemas.createSchema), asyncHandler(projectController.create));
router.get('/', asyncHandler(projectController.list));

// Routes below resolve a specific project: enforce ownership.
router.get('/:id', requireProjectOwnership, asyncHandler(projectController.getOne));
router.patch('/:id', requireProjectOwnership, validate(projectController.schemas.updateSchema), asyncHandler(projectController.update));
router.delete('/:id', requireProjectOwnership, asyncHandler(projectController.remove));

// --- Pipeline ---
router.post('/:id/analyze', requireProjectOwnership, asyncHandler(projectController.analyze));
router.get('/:id/strategy', requireProjectOwnership, asyncHandler(projectController.strategy));
router.get('/:id/competitors', requireProjectOwnership, asyncHandler(projectController.competitors));
router.get('/:id/traces', requireProjectOwnership, asyncHandler(projectController.listTraces));

// --- Opportunities ---
router.get(
  '/:id/opportunities',
  requireProjectOwnership,
  validate(opportunityController.schemas.listSchema, 'query'),
  asyncHandler(opportunityController.listForProject),
);
router.get(
  '/:id/opportunities/:opportunityId',
  requireProjectOwnership,
  asyncHandler(opportunityController.getDetail),
);
router.patch(
  '/:id/opportunities/:opportunityId',
  requireProjectOwnership,
  validate(opportunityController.schemas.updateSchema),
  asyncHandler(opportunityController.updateStatus),
);
router.post(
  '/:id/opportunities/:opportunityId/complete',
  requireProjectOwnership,
  validate(opportunityController.schemas.completeSchema),
  asyncHandler(opportunityController.markCompleted),
);

// --- Content / outreach ---
router.post(
  '/:id/generate-content',
  requireProjectOwnership,
  validate(contentController.schemas.generateSchema),
  asyncHandler(contentController.generate),
);
router.get('/:id/outreach', requireProjectOwnership, asyncHandler(contentController.listOutreach));
router.patch(
  '/:id/outreach/:outreachId',
  requireProjectOwnership,
  validate(contentController.schemas.reviewSchema),
  asyncHandler(contentController.reviewOutreach),
);

module.exports = router;
