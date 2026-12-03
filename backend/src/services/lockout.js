'use strict';

const MAX_FAILED = 5;
const LOCK_MS = 15 * 60 * 1000;

function isLocked(user, now = Date.now()) {
  return Boolean(user.lockUntil && user.lockUntil.getTime() > now);
}

/** Returns the field updates to apply after a login attempt. */
function nextLoginState(user, success, now = Date.now()) {
  if (success) return { failedLogins: 0, lockUntil: null };
  const failedLogins = (user.failedLogins || 0) + 1;
  return failedLogins >= MAX_FAILED
    ? { failedLogins: 0, lockUntil: new Date(now + LOCK_MS) }
    : { failedLogins, lockUntil: user.lockUntil || null };
}

module.exports = { isLocked, nextLoginState, MAX_FAILED, LOCK_MS };
