'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { checkMfaResetDecision } = require('../src/services/makerChecker');

const req = { status: 'PENDING', maker: 'a1', target: 'u1' };

test('MFA reset decision: different admin who is not the target may decide', () => {
  assert.equal(checkMfaResetDecision(req, 'a2'), null);
});

test('MFA reset decision: maker, target, decided and missing requests are refused', () => {
  assert.equal(checkMfaResetDecision(req, 'a1'), 'SELF_APPROVAL');
  assert.equal(checkMfaResetDecision(req, 'u1'), 'SELF_TARGET');
  assert.equal(checkMfaResetDecision({ ...req, status: 'APPROVED' }, 'a2'), 'ALREADY_DECIDED');
  assert.equal(checkMfaResetDecision(null, 'a2'), 'NOT_FOUND');
});

test('MFA reset wiring: admin-only routes, atomic claim guards, audit events', () => {
  const routes = fs.readFileSync(path.join(__dirname, '../src/routes/admin.js'), 'utf8');
  assert.match(routes, /router\.use\(authenticate, authorize\('ADMIN'\)\)/);
  assert.match(routes, /'\/users\/:id\/mfa-reset'/);
  assert.match(routes, /'\/mfa-reset-requests\/:id\/decision'/);
  const svc = fs.readFileSync(path.join(__dirname, '../src/services/mfaReset.js'), 'utf8');
  assert.match(svc, /maker: \{ \$ne: user\.id \}, target: \{ \$ne: user\.id \}/);
  assert.match(svc, /withTransaction/);
  for (const a of ['MFA_RESET_REQUESTED', 'MFA_RESET_APPROVED', 'MFA_RESET_REJECTED']) assert.ok(svc.includes(a));
  assert.match(svc, /RefreshToken\.updateMany/);
});
