'use strict';

const Joi = require('joi');
const { User, Usage } = require('../models');
const { sign } = require('../utils/jwt');

const signupSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().min(8).max(200).required(),
  name: Joi.string().max(200).allow('').default(''),
});

const loginSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().min(1).required(),
});

async function signup(req, res) {
  const { email, password, name } = req.body;
  const existing = await User.findOne({ email });
  if (existing) return res.status(409).json({ error: 'EMAIL_TAKEN', message: 'Email already in use' });

  const passwordHash = await User.hashPassword(password);
  const user = await User.create({ email, passwordHash, name });
  const token = sign({ sub: user._id.toString(), email: user.email });
  res.status(201).json({ user: user.toSafeJSON(), token });
}

async function login(req, res) {
  const { email, password } = req.body;
  const user = await User.findOne({ email });
  if (!user || !user.isActive) return res.status(401).json({ error: 'INVALID_CREDENTIALS', message: 'Invalid credentials' });

  const ok = await user.verifyPassword(password);
  if (!ok) return res.status(401).json({ error: 'INVALID_CREDENTIALS', message: 'Invalid credentials' });

  user.lastLoginAt = new Date();
  await user.save();
  const token = sign({ sub: user._id.toString(), email: user.email });
  res.json({ user: user.toSafeJSON(), token });
}

async function me(req, res) {
  const usage = await Usage.findOne({ user: req.user._id, period: Usage.currentPeriod() }).lean();
  res.json({
    user: req.user.toSafeJSON(),
    usage: usage || { period: Usage.currentPeriod(), aiCalls: 0, projectsCreated: 0, opportunitiesGenerated: 0 },
  });
}

module.exports = { schemas: { signupSchema, loginSchema }, signup, login, me };
