'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Module = require('node:module');

const src = (f) => fs.readFileSync(path.join(__dirname, '../src', f), 'utf8');

// jsonwebtoken/dotenv are not installable here; stub them so the real middleware logic runs.
function loadAuthMiddleware(payload) {
  const origLoad = Module._load;
  Module._load = function (req, ...rest) {
    if (req === 'jsonwebtoken') return { verify: () => { if (!payload) throw new Error('bad'); return payload; } };
    if (req === 'dotenv') return { config() {} };
    return origLoad.call(this, req, ...rest);
  };
  process.env.MONGO_URI ||= 'mongodb://x'; process.env.JWT_SECRET ||= 'test-secret';
  try {
    for (const k of Object.keys(require.cache)) if (k.includes(`${path.sep}src${path.sep}`)) delete require.cache[k];
    return require('../src/middleware/auth');
  } finally { Module._load = origLoad; }
}

const run = (mw) => {
  const req = { headers: { authorization: 'Bearer t' } };
  let err; mw(req, {}, (e) => { err = e; });
  return { req, err };
};

test('mfa_enroll-scoped tokens are refused by normal routes but accepted by enrollment routes', () => {
  const m = loadAuthMiddleware({ sub: 'u1', role: 'CUSTOMER', scope: 'mfa_enroll' });
  const blocked = run(m.authenticate);
  assert.equal(blocked.err.status, 403);
  assert.equal(blocked.err.code, 'MFA_REENROLL_REQUIRED');
  const allowed = run(m.authenticateForEnrollment);
  assert.equal(allowed.err, undefined);
  assert.equal(allowed.req.user.scope, 'mfa_enroll');
});

test('full-scope tokens pass both middlewares; invalid tokens fail both', () => {
  const m = loadAuthMiddleware({ sub: 'u1', role: 'ADMIN' });
  assert.equal(run(m.authenticate).err, undefined);
  assert.equal(run(m.authenticateForEnrollment).err, undefined);
  const bad = loadAuthMiddleware(null);
  assert.equal(run(bad.authenticate).err.status, 401);
  assert.equal(run(bad.authenticateForEnrollment).err.status, 401);
});

test('reset sets the re-enroll flag; tokens carry the scope; only setup/enable accept it; enable clears it', () => {
  assert.match(src('services/mfaReset.js'), /mfaReenrollRequired: true \}, \{ session \}/);
  const a = src('routes/auth.js');
  assert.match(a, /user\.mfaReenrollRequired \? \{ role: user\.role, scope: 'mfa_enroll' \}/);
  assert.equal((a.match(/authenticateForEnrollment,/g) || []).length, 2);
  assert.match(a, /'\/mfa\/setup', limiter, authenticateForEnrollment/);
  assert.match(a, /'\/mfa\/enable', limiter, authenticateForEnrollment/);
  assert.match(a, /mfaReenrollRequired: false \}/);
  assert.match(src('models/index.js'), /mfaReenrollRequired: \{ type: Boolean, default: false \}/);
});
