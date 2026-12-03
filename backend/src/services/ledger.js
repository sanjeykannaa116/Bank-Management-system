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

module.exports = { buildPostings, buildReversalPostings, assertBalanced, checkDebit, canInitiate, STAFF, CASH_ACCOUNT };
