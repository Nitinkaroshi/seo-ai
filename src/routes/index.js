'use strict';

const express = require('express');
const projects = require('./projects');
const auth = require('./auth');
const billing = require('./billing');

const router = express.Router();

router.get('/health', (_req, res) => res.json({ ok: true, ts: Date.now() }));
router.use('/auth', auth);
router.use('/billing', billing);
router.use('/projects', projects);

module.exports = router;
