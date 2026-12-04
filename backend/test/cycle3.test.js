'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { applyDailyDebit, istDay } = require('../src/services/ledger');

test('istDay buckets by Asia/Kolkata calendar day', () => {
  assert.equal(istDay(new Date('2026-12-03T18:29:59Z')), '2026-12-03');
  assert.equal(istDay(new Date('2026-12-03T18:30:00Z')), '2026-12-04');
});

test('daily debit usage accumulates within a day and blocks over-limit debits', () => {
  const limit = 1000n;
  const a = applyDailyDebit({ used: 0n, date: null, limit }, 600n, '2026-12-04');
  assert.deepEqual(a, { used: 600n, date: '2026-12-04' });
  assert.deepEqual(applyDailyDebit({ ...a, limit }, 401n, '2026-12-04'), { error: 'DAILY_LIMIT_EXCEEDED' });
  assert.deepEqual(applyDailyDebit({ ...a, limit }, 400n, '2026-12-04'), { used: 1000n, date: '2026-12-04' });
});

test('daily debit usage resets on a new day', () => {
  const r = applyDailyDebit({ used: 1000n, date: '2026-12-03', limit: 1000n }, 1000n, '2026-12-04');
  assert.deepEqual(r, { used: 1000n, date: '2026-12-04' });
  assert.equal(applyDailyDebit({ used: 0n, date: null, limit: 1000n }, 1001n, '2026-12-04').error, 'DAILY_LIMIT_EXCEEDED');
});
