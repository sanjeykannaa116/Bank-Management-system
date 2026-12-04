'use strict';

const RECENT_FAILURE_WINDOW_MS = 60 * 60 * 1000;
const FAILURE_THRESHOLD = 3;

/** Coarse device fingerprint: browser family + OS from the User-Agent (no PII beyond what the UA already holds). */
function deviceOf(userAgent = '') {
  const ua = String(userAgent).slice(0, 512);
  const browser = (/(Edg|OPR|Chrome|Firefox|Safari)\//.exec(ua) || [])[1] || 'other';
  const os = (/(Windows|Android|iPhone|iPad|Mac OS X|Linux)/.exec(ua) || [])[1] || 'other';
  return `${browser}/${os}`;
}

/**
 * Scores a successful login against the user's recent history.
 * `history` = recent LoginEvents (newest first) with {success, ip, device, createdAt}.
 * Returns the reasons it is suspicious (empty array = normal).
 */
function assessLogin({ ip, device }, history, now = Date.now()) {
  const known = history.filter((h) => h.success);
  if (known.length === 0) return []; // first login: nothing to compare against
  const reasons = [];
  if (!known.some((h) => h.ip === ip)) reasons.push('NEW_IP');
  if (!known.some((h) => h.device === device)) reasons.push('NEW_DEVICE');
  const recentFailures = history.filter((h) => !h.success && now - new Date(h.createdAt).getTime() <= RECENT_FAILURE_WINDOW_MS);
  if (recentFailures.length >= FAILURE_THRESHOLD) reasons.push('RECENT_FAILURES');
  return reasons;
}

/** Suspicious only when two independent signals coincide, to avoid flagging every new Wi-Fi network. */
const isSuspicious = (reasons) => reasons.length >= 2;

module.exports = { deviceOf, assessLogin, isSuspicious, FAILURE_THRESHOLD };
