'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { checkDecision } = require('../src/services/makerChecker');

const maker = 'aaaaaaaaaaaaaaaaaaaaaaaa';
const checker = 'bbbbbbbbbbbbbbbbbbbbbbbb';

test('maker-checker: a different staff member may decide a pending request', () => {
  assert.equal(checkDecision({ status: 'PENDING', maker }, checker), null);
});

test('maker-checker: maker cannot decide their own request', () => {
  assert.equal(checkDecision({ status: 'PENDING', maker }, maker), 'SELF_APPROVAL');
});

test('maker-checker: decided or missing requests are rejected', () => {
  for (const status of ['APPROVED', 'REJECTED', 'FAILED']) assert.equal(checkDecision({ status, maker }, checker), 'ALREADY_DECIDED');
  assert.equal(checkDecision(null, checker), 'NOT_FOUND');
});

test('reverse passes the in-transaction claim hook through to commit', () => {
  const src = require('node:fs').readFileSync(require.resolve('../src/services/transactions'), 'utf8');
  assert.match(src, /if \(inTransaction\) await inTransaction\(session\)/);
  assert.match(src, /inTransaction,\n  \}\);/);
});
