'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { parseRange, buildStatement, toCsv, MAX_ENTRIES } = require('../src/services/statements');

const d = (s) => new Date(s);
const txn = (ref, at, side, amount, account = '500000000001') => ({ reference: ref, type: side === 'CREDIT' ? 'DEPOSIT' : 'WITHDRAWAL', createdAt: d(at), postings: [{ account, side, amount }, { account: 'CASH', side: side === 'CREDIT' ? 'DEBIT' : 'CREDIT', amount }] });

test('parseRange uses IST day boundaries and rejects bad input', () => {
  const { start, end } = parseRange('2026-12-01', '2026-12-31');
  assert.equal(start.toISOString(), '2026-11-30T18:30:00.000Z');
  assert.equal(end.toISOString(), '2026-12-31T18:30:00.000Z');
  for (const [f, t] of [['2026-02-30', '2026-03-01'], ['2026-12-05', '2026-12-01'], ['2025-01-01', '2026-12-31'], ['x', '2026-12-01'], [undefined, undefined]]) {
    assert.throws(() => parseRange(f, t), (e) => e.code === 'INVALID_RANGE');
  }
});

test('buildStatement derives opening/closing from current balance with exact BigInt arithmetic', () => {
  const big = '900000000000000001';
  const txns = [
    txn('T1', '2026-12-01T00:00:00Z', 'CREDIT', big),
    txn('T2', '2026-12-02T00:00:00Z', 'DEBIT', '150'),
    txn('T3', '2026-12-10T00:00:00Z', 'CREDIT', '1000'), // after range
  ];
  const balance = (BigInt(big) - 150n + 1000n + 500n).toString(); // 500 existed before range
  const { start, end } = parseRange('2026-12-01', '2026-12-05');
  const st = buildStatement({ number: '500000000001', balance, start, end, txns });
  assert.equal(st.openingBalance, '5.00');
  assert.equal(st.totalCredits, '9000000000000000.01');
  assert.equal(st.totalDebits, '1.50');
  assert.equal(st.closingBalance, '9000000000000003.51');
  assert.deepEqual(st.entries.map((e) => e.balance), ['9000000000000005.01', '9000000000000003.51']);
  assert.ok(st.entries.every((e) => typeof e.amount === 'string'));
});

test('buildStatement refuses oversized statements; CSV neutralises formula injection', () => {
  const { start, end } = parseRange('2026-12-01', '2026-12-01');
  const many = Array.from({ length: MAX_ENTRIES + 1 }, (_, i) => txn(`T${i}`, '2026-12-01T00:00:00Z', 'CREDIT', '1'));
  assert.throws(() => buildStatement({ number: '500000000001', balance: '0', start, end, txns: many }), (e) => e.status === 422 || e.statusCode === 422 || e.code === 'STATEMENT_TOO_LARGE');
  const st = buildStatement({ number: '500000000001', balance: '100', start, end, txns: [{ ...txn('=HYPERLINK("x")', '2026-12-01T00:00:00Z', 'CREDIT', '100') }] });
  const csv = toCsv(st);
  assert.ok(csv.includes('"\'=HYPERLINK(""x"")"'));
  assert.ok(!/\n=/.test(csv) && !/,=/.test(csv));
  assert.match(csv, /# account,500000000001,opening,0\.00,closing,1\.00/);
});
