'use strict';

const { verify } = require('../utils/jwt');
const { User, Project } = require('../models');

// requireAuth: extracts JWT from `Authorization: Bearer <token>`, loads the User,
// and attaches it to req.user. 401 on any failure.
async function requireAuth(req, _res, next) {
  try {
    const header = req.headers.authorization || '';
    const [scheme, token] = header.split(' ');
    if (scheme !== 'Bearer' || !token) {
      const err = new Error('Missing or invalid Authorization header');
      err.status = 401;
      err.code = 'AUTH_REQUIRED';
      throw err;
    }
    const payload = verify(token);
    const user = await User.findById(payload.sub);
    if (!user || !user.isActive) {
      const err = new Error('User not found or disabled');
      err.status = 401;
      err.code = 'AUTH_REJECTED';
      throw err;
    }
    req.user = user;
    next();
  } catch (err) {
    if (!err.status) {
      err.status = 401;
      err.code = err.code || 'AUTH_INVALID';
    }
    next(err);
  }
}

// requireProjectOwnership: enforces that the project in the URL belongs to req.user.
// Loads the project once and attaches it to req.project to avoid double-fetching downstream.
async function requireProjectOwnership(req, _res, next) {
  try {
    if (!req.user) {
      const err = new Error('Auth required');
      err.status = 401; throw err;
    }
    const project = await Project.findOne({ _id: req.params.id, owner: req.user._id });
    if (!project) {
      const err = new Error('Project not found');
      err.status = 404;
      err.code = 'PROJECT_NOT_FOUND';
      throw err;
    }
    req.project = project;
    next();
  } catch (err) {
    next(err);
  }
}

module.exports = { requireAuth, requireProjectOwnership };
