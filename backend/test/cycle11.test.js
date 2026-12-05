'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const svc = require('../src/services/notifications');
const src = (f) => fs.readFileSync(path.join(__dirname, '../src', f), 'utf8');

test('notifications: messages built from fixed templates; unknown types rejected', () => {
  const n = svc.buildNotification('u1', 'SUSPICIOUS_LOGIN', { reasons: ['NEW_DEVICE', 'NEW_IP'] });
  assert.equal(n.type, 'SUSPICIOUS_LOGIN');
  assert.match(n.message, /NEW_DEVICE, NEW_IP/);
  assert.match(svc.buildNotification('u1', 'MFA_RECOVERY_CODE_USED', { left: 7 }).message, /7 code/);
  assert.throws(() => svc.buildNotification('u1', 'FREE_TEXT'), /Unknown notification type/);
  assert.ok(svc.buildNotification('u1', 'SUSPICIOUS_LOGIN', { reasons: ['x'.repeat(500)] }).message.length <= 300);
});

test('notifications wiring: templates match model enum, routes are owner-scoped and authenticated', () => {
  const s = src('services/notifications.js');
  const model = src('models/index.js');
  for (const t of ['SUSPICIOUS_LOGIN', 'MFA_RECOVERY_CODE_USED', 'MFA_RESET_APPROVED', 'MFA_ENABLED', 'MFA_DISABLED']) {
    assert.ok(s.includes(`${t}:`), t); assert.ok(model.includes(`'${t}'`), t);
  }
  const r = src('routes/notifications.js');
  assert.match(r, /router\.use\(authenticate\)/);
  assert.match(r, /_id: req\.params\.id, user: req\.user\.id/);
  assert.match(r, /isValidObjectId/);
  assert.match(src('app.js'), /'\/api\/notifications'/);
});

test('notifications triggered by security events; MFA reset notification is inside the transaction', () => {
  const auth = src('routes/auth.js');
  for (const t of ['SUSPICIOUS_LOGIN', 'MFA_RECOVERY_CODE_USED', 'MFA_ENABLED', 'MFA_DISABLED']) assert.match(auth, new RegExp(`notify\\(user\\._id, '${t}'`));
  assert.match(src('services/mfaReset.js'), /notify\(claimed\.target, 'MFA_RESET_APPROVED', \{\}, session\)/);
});
