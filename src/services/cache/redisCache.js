'use strict';

const crypto = require('crypto');
const { sharedConnection } = require('../../config/redis');
const logger = require('../../utils/logger');

// Generic stamped-value cache. Stores JSON.stringify(value) under a key with TTL.
// On hit, returns the parsed value; on miss, calls `loader()` and persists the result.
function hashKey(parts) {
  const h = crypto.createHash('sha256');
  for (const p of parts) h.update(typeof p === 'string' ? p : JSON.stringify(p));
  return h.digest('hex').slice(0, 32);
}

async function getJSON(key) {
  try {
    const raw = await sharedConnection.get(key);
    return raw ? JSON.parse(raw) : null;
  } catch (err) {
    logger.warn({ key, err: err.message }, 'cache get failed');
    return null;
  }
}

async function setJSON(key, value, ttlSeconds) {
  try {
    await sharedConnection.set(key, JSON.stringify(value), 'EX', ttlSeconds);
  } catch (err) {
    logger.warn({ key, err: err.message }, 'cache set failed');
  }
}

async function withCache({ key, ttlSeconds, loader, enabled = true }) {
  if (!enabled) return loader();
  const hit = await getJSON(key);
  if (hit !== null) {
    logger.debug({ key }, 'cache hit');
    return hit;
  }
  const value = await loader();
  if (value !== undefined && value !== null) {
    await setJSON(key, value, ttlSeconds);
  }
  return value;
}

async function invalidate(prefix) {
  try {
    const stream = sharedConnection.scanStream({ match: `${prefix}*`, count: 200 });
    for await (const keys of stream) {
      if (keys.length) await sharedConnection.del(keys);
    }
  } catch (err) {
    logger.warn({ prefix, err: err.message }, 'cache invalidate failed');
  }
}

module.exports = { hashKey, getJSON, setJSON, withCache, invalidate };
