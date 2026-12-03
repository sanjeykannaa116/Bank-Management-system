'use strict';

const crypto = require('node:crypto');

const REFRESH_TTL_MS = 7 * 24 * 60 * 60 * 1000;

const hashToken = (token) => crypto.createHash('sha256').update(token).digest('hex');
const newRefreshToken = () => crypto.randomBytes(48).toString('base64url');

/**
 * Decides what to do with a presented refresh token record.
 * 'REUSE' means a rotated (revoked) token was replayed: likely theft, so revoke the whole family.
 */
function classifyRefresh(record, now = new Date()) {
  if (!record) return 'INVALID';
  if (record.revokedAt) return 'REUSE';
  if (record.expiresAt <= now) return 'EXPIRED';
  return 'VALID';
}

module.exports = { hashToken, newRefreshToken, classifyRefresh, REFRESH_TTL_MS };
