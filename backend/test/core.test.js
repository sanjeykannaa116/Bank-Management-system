'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { parseAmount, formatAmount, divRound } = require('../src/utils/money');
const { buildPostings, assertBalanced, checkDebit, CASH_ACCOUNT } = require('../src/services/ledger');
const { isLocked, nextLoginState, MAX_FAILED } = require('../src/services/lockout');

test('parseAmount converts decimal strings to exact paise', () => {
  assert.equal(parseAmount('1500'), 150000n);
  assert.equal(parseAmount('0.1'), 10n);
  assert.equal(parseAmount('999999999999999.99'), 99999999999999999n);
});

test('parseAmount rejects invalid, negative, zero and over-precise amounts', () => {
  for (const bad of ['0', '0.00', '-5', '1.234', 'abc', '', '1e5', '1,000']) {
    assert.throws(() => parseAmount(bad), RangeError, bad);
  }
  assert.throws(() => parseAmount(null), TypeError);
});

test('no floating-point drift: 0.1 + 0.2 === 0.3', () => {
  assert.equal(formatAmount(parseAmount('0.1') + parseAmount('0.2')), '0.30');
});

test('formatAmount handles negatives and padding', () => {
  assert.equal(formatAmount(5n), '0.05');
  assert.equal(formatAmount(-12345n), '-123.45');
});

test('divRound uses banker\'s rounding', () => {
  assert.equal(divRound(25n, 10n), 2n);
  assert.equal(divRound(35n, 10n), 4n);
  assert.equal(divRound(26n, 10n), 3n);
  assert.equal(divRound(-25n, 10n), -2n);
});

test('postings are balanced for every transaction type', () => {
  const cases = [
    { type: 'DEPOSIT', amount: '100', toAccount: 'A' },
    { type: 'WITHDRAWAL', amount: '100', fromAccount: 'A' },
    { type: 'TRANSFER', amount: '100', fromAccount: 'A', toAccount: 'B' },
  ];
  for (const c of cases) {
    const p = buildPostings(c);
    assert.equal(p.length, 2);
    assertBalanced(p);
  }
  assert.equal(buildPostings(cases[0])[0].account, CASH_ACCOUNT);
});

test('postings reject self-transfer, missing accounts and unknown types', () => {
  assert.throws(() => buildPostings({ type: 'TRANSFER', amount: '1', fromAccount: 'A', toAccount: 'A' }));
  assert.throws(() => buildPostings({ type: 'TRANSFER', amount: '1', fromAccount: 'A' }));
  assert.throws(() => buildPostings({ type: 'REFUND', amount: '1', toAccount: 'A' }));
});

test('assertBalanced detects tampered postings', () => {
  assert.throws(() => assertBalanced([
    { side: 'DEBIT', amount: 100n }, { side: 'CREDIT', amount: 99n },
  ]), /Unbalanced/);
});

test('checkDebit enforces minimum balance and per-transaction limit', () => {
  const acct = { balance: 150000n, minimumBalance: 100000n, perTxnLimit: 1000000n };
  assert.equal(checkDebit(acct, 50000n), null);
  assert.equal(checkDebit(acct, 50001n), 'INSUFFICIENT_FUNDS');
  assert.equal(checkDebit(acct, 1000001n), 'LIMIT_EXCEEDED');
});

test('account locks after MAX_FAILED attempts and resets on success', () => {
  let user = { failedLogins: 0, lockUntil: null };
  const now = Date.now();
  for (let i = 1; i < MAX_FAILED; i++) {
    user = { ...user, ...nextLoginState(user, false, now) };
    assert.equal(isLocked(user, now), false);
  }
  user = { ...user, ...nextLoginState(user, false, now) };
  assert.equal(isLocked(user, now), true);
  assert.equal(isLocked(user, now + 16 * 60 * 1000), false);
  assert.deepEqual(nextLoginState(user, true, now), { failedLogins: 0, lockUntil: null });
});
