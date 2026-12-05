'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const rc = require('../src/services/recoveryCodes');

test('generate returns 10 unique, well-formed codes with matching hashes', () => {
  const { codes, hashes } = rc.generate();
  assert.equal(codes.length, rc.COUNT);
  assert.equal(new Set(codes).size, codes.length);
  for (const [i, c] of codes.entries()) {
    assert.match(c, /^[A-Z2-9]{5}-[A-Z2-9]{5}$/);
    assert.doesNotMatch(c, /[01OIL]/);
    assert.equal(hashes[i], rc.hashCode(c));
    assert.match(hashes[i], /^[0-9a-f]{64}$/);
    assert.notEqual(hashes[i], c);
  }
});

test('hashCode is case/separator insensitive and rejects malformed input', () => {
  const { codes: [c] } = rc.generate(1);
  const h = rc.hashCode(c);
  assert.equal(rc.hashCode(c.toLowerCase().replace('-', ' ')), h);
  assert.equal(rc.hashCode(c.replace('-', '')), h);
  for (const bad of [undefined, null, 123, '', 'ABCDE-FGHJ', 'ABCDE-FGHJK1', 'ABCDE-FGH0K', '{"$ne":1}']) {
    assert.equal(rc.hashCode(bad), null);
  }
});

test('auth routes wire recovery codes into login, enable, disable and regeneration', () => {
  const src = fs.readFileSync(path.join(__dirname, '../src/routes/auth.js'), 'utf8');
  assert.match(src, /\$pull: \{ mfaRecoveryHashes: hash \}/);
  assert.match(src, /mfaRecoveryHashes: hash \}, \{ \$pull/);
  assert.match(src, /mfaRecoveryHashes: \[\] \}/);
  assert.match(src, /router\.post\('\/mfa\/recovery-codes'/);
  assert.match(src, /MFA_RECOVERY_CODE_USED/);
});
