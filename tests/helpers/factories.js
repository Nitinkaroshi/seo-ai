'use strict';

const { User, Project } = require('../../src/models');
const { sign } = require('../../src/utils/jwt');

let counter = 0;

async function createUser(overrides = {}) {
  counter += 1;
  const email = overrides.email || `user${Date.now()}-${counter}@test.local`;
  const password = overrides.password || 'test-password-123';
  const user = await User.create({
    email,
    passwordHash: await User.hashPassword(password),
    name: overrides.name || `Test User ${counter}`,
    plan: overrides.plan || 'pro',
    isActive: overrides.isActive !== false,
  });
  const token = sign({ sub: user._id.toString(), email: user.email });
  return { user, token, password };
}

async function createProject(owner, overrides = {}) {
  return Project.create({
    owner: owner._id,
    name: overrides.name || 'Test Project',
    url: overrides.url || 'https://example.com',
    keywords: overrides.keywords || ['ai writing tool', 'seo content'],
    industry: overrides.industry || 'saas',
    location: overrides.location || 'us',
    preferredProvider: overrides.preferredProvider || 'openai',
    ...overrides,
  });
}

function authHeader(token) {
  return { Authorization: `Bearer ${token}` };
}

module.exports = { createUser, createProject, authHeader };
