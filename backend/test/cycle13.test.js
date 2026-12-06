'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const { postingAlerts } = require('../src/services/notifications');
const src = (f) => fs.readFileSync(path.join(__dirname, '../src', f), 'utf8');

test('postingAlerts: one alert per customer posting, cash skipped, account masked, exact minor units', () => {
  const postings = [
    { account: '1000000001', side: 'DEBIT', amount: 123456789012345678n },
    { account: '1000000002', side: 'CREDIT', amount: 123456789012345678n },
    { account: 'CASH', side: 'CREDIT', amount: 5n },
  ];
  const owners = new Map([['1000000001', 'u1'], ['1000000002', 'u2']]);
  const out = postingAlerts(postings, owners, { reference: 'TXN1', txnType: 'TRANSFER' });
  assert.equal(out.length, 2);
  assert.deepEqual(out.map((n) => [n.user, n.type]), [['u1', 'ACCOUNT_DEBITED'], ['u2', 'ACCOUNT_CREDITED']]);
  assert.match(out[0].message, /XX0001 debited by 1234567890123456\.78 \(TRANSFER, ref TXN1\)/);
  assert.ok(!out[0].message.includes('1000000001'), 'full account number must not appear');
  assert.equal(out[0].meta.amount, '123456789012345678');
  assert.equal(typeof out[0].meta.amount, 'string');
});

test('transaction alerts are written inside the ledger transaction and allowed by the model enum', () => {
  const t = src('services/transactions.js');
  const inTxn = t.slice(t.indexOf('withTransaction'), t.indexOf('return txn;'));
  assert.match(inTxn, /Notification\.create\(postingAlerts\([^)]*\), \{ session \}\)/);
  const m = src('models/index.js');
  assert.match(m, /'ACCOUNT_DEBITED', 'ACCOUNT_CREDITED'/);
});
