'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const totp = require('../src/services/totp');

// RFC 6238 Appendix B SHA-1 seed "12345678901234567890"; vectors truncated to 6 digits.
const rfcSecret = totp.base32Encode(Buffer.from('12345678901234567890'));
const KEY = 'k'.repeat(32);

test('base32 round-trips', () => {
  const buf = Buffer.from([0, 1, 2, 250, 255, 7, 9]);
  assert.deepEqual(totp.base32Decode(totp.base32Encode(buf)), buf);
  assert.equal(totp.base32Encode(Buffer.from('foobar')), 'MZXW6YTBOI');
});

test('codeAt matches RFC 6238 SHA-1 test vectors', () => {
  for (const [t, code] of [[59, '287082'], [1111111109, '081804'], [1234567890, '005924'], [2000000000, '279037']]) {
    assert.equal(totp.codeAt(rfcSecret, totp.stepAt(t * 1000)), code);
  }
});

test('verify accepts ±1 step drift, rejects others and malformed codes', () => {
  const now = 1234567890 * 1000;
  const step = totp.stepAt(now);
  assert.equal(totp.verify(rfcSecret, totp.codeAt(rfcSecret, step), { now }), step);
  assert.equal(totp.verify(rfcSecret, totp.codeAt(rfcSecret, step - 1), { now }), step - 1);
  assert.equal(totp.verify(rfcSecret, totp.codeAt(rfcSecret, step + 2), { now }), null);
  assert.equal(totp.verify(rfcSecret, '12345', { now }), null);
  assert.equal(totp.verify(rfcSecret, undefined, { now }), null);
});

test('verify rejects replay of an already-used step', () => {
  const now = 1234567890 * 1000;
  const step = totp.stepAt(now);
  const code = totp.codeAt(rfcSecret, step);
  assert.equal(totp.verify(rfcSecret, code, { now, lastStep: step }), null);
});

test('seal/open round-trips, detects tampering and requires a key', () => {
  const secret = totp.newSecret();
  const sealed = totp.seal(secret, KEY);
  assert.notEqual(sealed, secret);
  assert.equal(totp.open(sealed, KEY), secret);
  assert.throws(() => totp.open(sealed, 'x'.repeat(32)));
  const [iv, tag, data] = sealed.split('.');
  const flipped = Buffer.from(data, 'base64'); flipped[0] ^= 1;
  assert.throws(() => totp.open([iv, tag, flipped.toString('base64')].join('.'), KEY));
  assert.throws(() => totp.seal(secret, undefined), /MFA_ENC_KEY/);
});

test('otpauthUri encodes issuer and account', () => {
  assert.match(totp.otpauthUri('ABC', 'a@b.com'), /^otpauth:\/\/totp\/BankMS:a%40b\.com\?secret=ABC&issuer=BankMS/);
});
