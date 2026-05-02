'use strict';

const express = require('express');
const validate = require('../middleware/validate');
const asyncHandler = require('../utils/asyncHandler');
const auth = require('../controllers/authController');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

router.post('/signup', validate(auth.schemas.signupSchema), asyncHandler(auth.signup));
router.post('/login', validate(auth.schemas.loginSchema), asyncHandler(auth.login));
router.get('/me', requireAuth, asyncHandler(auth.me));

module.exports = router;
