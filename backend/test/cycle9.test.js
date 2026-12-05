'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { parseSeedEnv, isStrongPassword } = require('../src/services/seedAdmin');

const good = { BMS_ADMIN_EMAIL: ' Admin@Bank.Example ', BMS_ADMIN_PASSWORD: 'Str0ngPassw0rd' };

test('parseSeedEnv normalizes email and defaults name', () => {
  const { error, value } = parseSeedEnv(good);
  assert.equal(error, undefined);
  assert.deepEqual(value, { email: 'admin@bank.example', name: 'Administrator', password: 'Str0ngPassw0rd' });
});

test('parseSeedEnv rejects missing/invalid input without echoing the password', () => {
  for (const env of [
    {}, { ...good, BMS_ADMIN_EMAIL: 'nope' }, { ...good, BMS_ADMIN_PASSWORD: 'short1A' },
    { ...good, BMS_ADMIN_PASSWORD: 'alllowercase1' }, { ...good, BMS_ADMIN_NAME: 'x' },
  ]) {
    const r = parseSeedEnv(env);
    assert.ok(r.error);
    assert.equal(r.value, undefined);
    if (env.BMS_ADMIN_PASSWORD) assert.ok(!r.error.includes(env.BMS_ADMIN_PASSWORD));
  }
});

test('isStrongPassword enforces length and character classes, rejects non-strings', () => {
  assert.ok(isStrongPassword('Abcdefghi1'));
  for (const p of ['Abcdefgh1', 'abcdefghi1', 'ABCDEFGHI1', 'Abcdefghij', 'A1a'.repeat(50), { $ne: 1 }, null]) {
    assert.equal(isStrongPassword(p), false);
  }
});

test('seed script only inserts when no admin exists and audits creation', () => {
  const src = fs.readFileSync(path.join(__dirname, '../src/scripts/seedAdmin.js'), 'utf8');
  assert.match(src, /findOneAndUpdate\(\s*\{ role: 'ADMIN' \}/);
  assert.match(src, /\$setOnInsert/);
  assert.match(src, /ADMIN_SEEDED/);
  assert.doesNotMatch(src, /password\s*[:=]\s*['"]/i);
  const pkg = JSON.parse(fs.readFileSync(path.join(__dirname, '../package.json'), 'utf8'));
  assert.equal(pkg.scripts['seed:admin'], 'node src/scripts/seedAdmin.js');
});
