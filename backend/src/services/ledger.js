'use strict';

const { parseAmount } = require('../utils/money');

const TYPES = new Set(['DEPOSIT', 'WITHDRAWAL', 'TRANSFER']);
// Bank-side ledger account that offsets customer cash movements.
const CASH_ACCOUNT = 'BANK_CASH';

/**
 * Builds balanced double-entry postings for a transaction.
 * Debit decreases a customer account balance; credit increases it.
 */
function buildPostings({ type, amount, fromAccount, toAccount }) {
  if (!TYPES.has(type)) throw new RangeError(`Unknown transaction type: ${type}`);
  const minor = parseAmount(amount);
  let debit, credit;
  if (type === 'DEPOSIT') [debit, credit] = [CASH_ACCOUNT, toAccount];
  else if (type === 'WITHDRAWAL') [debit, credit] = [fromAccount, CASH_ACCOUNT];
  else [debit, credit] = [fromAccount, toAccount];

  if (!debit || !credit) throw new RangeError('Missing account for transaction');
  if (debit === credit) throw new RangeError('Cannot transfer to the same account');
  return [
    { account: debit, side: 'DEBIT', amount: minor },
    { account: credit, side: 'CREDIT', amount: minor },
  ];
}

function assertBalanced(postings) {
  let net = 0n;
  for (const p of postings) net += p.side === 'CREDIT' ? p.amount : -p.amount;
  if (net !== 0n) throw new Error('Unbalanced postings');
}

/** Validates a debit against balance, minimum balance and per-transaction limit. */
function checkDebit({ balance, minimumBalance = 0n, perTxnLimit }, amount) {
  if (perTxnLimit !== undefined && amount > perTxnLimit) return 'LIMIT_EXCEEDED';
  if (balance - amount < minimumBalance) return 'INSUFFICIENT_FUNDS';
  return null;
}

/** Calendar day in Asia/Kolkata (UTC+5:30, no DST) used to bucket daily limits. */
function istDay(now = new Date()) {
  return new Date(now.getTime() + 330 * 60 * 1000).toISOString().slice(0, 10);
}

/** Returns the updated daily usage after a debit, or an error code if the daily limit would be exceeded. */
function applyDailyDebit({ used, date, limit }, amount, today) {
  const base = date === today ? used : 0n;
  const next = base + amount;
  if (next > limit) return { error: 'DAILY_LIMIT_EXCEEDED' };
  return { used: next, date: today };
}

// Cash movements create or destroy customer money, so only bank staff (tellers) may post them.
const STAFF = new Set(['EMPLOYEE', 'ADMIN']);
function canInitiate(role, type) {
  if (type === 'TRANSFER') return true;
  return STAFF.has(role);
}

/** Mirror image of an original transaction's postings: every debit becomes a credit and vice versa. */
function buildReversalPostings(original) {
  if (original.type === 'REVERSAL') throw new RangeError('A reversal cannot be reversed');
  const postings = original.postings.map((p) => ({
    account: p.account,
    side: p.side === 'DEBIT' ? 'CREDIT' : 'DEBIT',
    amount: BigInt(p.amount),
  }));
  assertBalanced(postings);
  return postings;
}

module.exports = { buildPostings, buildReversalPostings, assertBalanced, checkDebit, applyDailyDebit, istDay, canInitiate, STAFF, CASH_ACCOUNT };
