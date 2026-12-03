'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { buildPostings, buildReversalPostings, canInitiate } = require('../src/services/ledger');
const { hashToken, newRefreshToken, classifyRefresh } = require('../src/services/tokens');

test('customers cannot post cash deposits or withdrawals; staff can', () => {
  assert.equal(canInitiate('CUSTOMER', 'DEPOSIT'), false);
  assert.equal(canInitiate('CUSTOMER', 'WITHDRAWAL'), false);
  assert.equal(canInitiate('CUSTOMER', 'TRANSFER'), true);
  for (const role of ['EMPLOYEE', 'ADMIN']) {
    assert.equal(canInitiate(role, 'DEPOSIT'), true);
    assert.equal(canInitiate(role, 'WITHDRAWAL'), true);
  }
  assert.equal(canInitiate(undefined, 'DEPOSIT'), false);
});

test('reversal mirrors every posting and nets each account to zero', () => {
  const original = buildPostings({ type: 'TRANSFER', amount: '250.75', fromAccount: '501111111111', toAccount: '502222222222' });
  const stored = { type: 'TRANSFER', postings: original.map((p) => ({ ...p, amount: String(p.amount) })) };
  const rev = buildReversalPostings(stored);
  const net = new Map();
  for (const p of [...original, ...rev]) net.set(p.account, (net.get(p.account) || 0n) + (p.side === 'CREDIT' ? p.amount : -p.amount));
  for (const v of net.values()) assert.equal(v, 0n);
  assert.equal(rev[0].side, 'CREDIT');
  assert.equal(rev[0].amount, 25075n);
});

test('a reversal cannot itself be reversed', () => {
  assert.throws(() => buildReversalPostings({ type: 'REVERSAL', postings: [] }), RangeError);
});

test('refresh tokens are random and stored only as a hash', () => {
  const a = newRefreshToken();
  assert.notEqual(a, newRefreshToken());
  assert.ok(a.length >= 60);
  assert.match(hashToken(a), /^[0-9a-f]{64}$/);
  assert.notEqual(hashToken(a), a);
});

test('classifyRefresh detects invalid, expired, replayed and valid tokens', () => {
  const now = new Date('2026-12-04T00:00:00Z');
  const future = new Date('2026-12-05T00:00:00Z');
  assert.equal(classifyRefresh(null, now), 'INVALID');
  assert.equal(classifyRefresh({ expiresAt: new Date('2026-12-03T00:00:00Z'), revokedAt: null }, now), 'EXPIRED');
  assert.equal(classifyRefresh({ expiresAt: future, revokedAt: now }, now), 'REUSE');
  assert.equal(classifyRefresh({ expiresAt: future, revokedAt: null }, now), 'VALID');
});
