'use strict';

const jwt = require('jsonwebtoken');
const env = require('../config/env');

function getSecret() {
  if (!env.auth.jwtSecret) {
    throw new Error('JWT_SECRET is not set. Generate with: node -e "console.log(require(\'crypto\').randomBytes(48).toString(\'base64url\'))"');
  }
  return env.auth.jwtSecret;
}

function sign(payload) {
  return jwt.sign(payload, getSecret(), { expiresIn: env.auth.jwtExpiresIn });
}

function verify(token) {
  return jwt.verify(token, getSecret());
}

module.exports = { sign, verify };
