'use strict';

const MESSAGES = {
  SUSPICIOUS_LOGIN: (m) => `Unusual sign-in detected (${(m.reasons || []).join(', ') || 'unknown'}). If this was not you, change your password now.`,
  MFA_RECOVERY_CODE_USED: (m) => `A recovery code was used to sign in. ${m.left ?? 0} code(s) left.`,
  MFA_RESET_APPROVED: () => 'Your two-factor authentication was reset by bank staff. All sessions were signed out; please re-enroll MFA.',
  MFA_ENABLED: () => 'Two-factor authentication was enabled on your account.',
  MFA_DISABLED: () => 'Two-factor authentication was disabled on your account.',
};

/** Builds a notification document; throws on unknown types so callers cannot store free-form text. */
function buildNotification(user, type, meta = {}) {
  const fmt = MESSAGES[type];
  if (!fmt) throw new Error(`Unknown notification type: ${type}`);
  return { user, type, message: fmt(meta).slice(0, 300), meta };
}

/** Best-effort: a notification failure must never fail the security action that triggered it. */
async function notify(user, type, meta, session) {
  try {
    const { Notification } = require('../models'); // lazy: keeps templates usable without a DB driver
    await Notification.create([buildNotification(user, type, meta)], session ? { session } : undefined);
  } catch (e) {
    if (session) throw e; // inside a transaction, let the caller abort atomically
    console.error('notification failed', type, e.message);
  }
}

module.exports = { buildNotification, notify, NOTIFICATION_TYPES: Object.keys(MESSAGES) };
