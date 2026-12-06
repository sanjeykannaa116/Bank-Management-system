'use strict';

const crypto = require('node:crypto');
const mongoose = require('mongoose');
const { Account, Transaction, AuditLog, Notification } = require('../models');
const { postingAlerts } = require('./notifications');
const { buildPostings, buildReversalPostings, assertBalanced, checkDebit, applyDailyDebit, istDay, canInitiate, CASH_ACCOUNT } = require('./ledger');
const { AppError } = require('../utils/errors');

const newReference = () => `TXN${Date.now()}${crypto.randomInt(1e6).toString().padStart(6, '0')}`;
const isDuplicateKey = (e) => e && e.code === 11000;

/** Applies postings to account balances inside a session. Reversals skip ownership/limit checks but not balance checks. */
async function applyPostings(postings, user, session, { isReversal = false } = {}) {
  const owners = new Map();
  for (const p of postings) {
    if (p.account === CASH_ACCOUNT) continue;
    const acct = await Account.findOne({ number: p.account }).session(session);
    if (!acct || acct.status !== 'ACTIVE') throw new AppError(422, 'ACCOUNT_UNAVAILABLE', 'Account is not available');
    if (p.side === 'DEBIT') {
      if (!isReversal && user.role === 'CUSTOMER' && String(acct.owner) !== user.id) throw new AppError(403, 'FORBIDDEN', 'Not your account');
      const err = checkDebit({
        balance: BigInt(acct.balance),
        minimumBalance: isReversal ? 0n : BigInt(acct.minimumBalance),
        perTxnLimit: isReversal ? undefined : BigInt(acct.perTxnLimit),
      }, p.amount);
      if (err) throw new AppError(422, err, err.replace('_', ' ').toLowerCase());
      // Customer-initiated debits count toward the daily limit; staff cash postings and reversals do not.
      if (!isReversal && user.role === 'CUSTOMER') {
        const daily = applyDailyDebit({
          used: BigInt(acct.dailyDebitUsed), date: acct.dailyDebitDate, limit: BigInt(acct.dailyDebitLimit),
        }, p.amount, istDay());
        if (daily.error) throw new AppError(422, daily.error, 'Daily debit limit exceeded');
        acct.dailyDebitUsed = String(daily.used);
        acct.dailyDebitDate = daily.date;
      }
    }
    const delta = p.side === 'CREDIT' ? p.amount : -p.amount;
    acct.balance = String(BigInt(acct.balance) + delta);
    await acct.save({ session });
    owners.set(acct.number, acct.owner);
  }
  return owners;
}

async function commit({ type, postings, user, idempotencyKey, ip, reverses = null, isReversal = false, meta, inTransaction }) {
  const session = await mongoose.startSession();
  try {
    let txn;
    await session.withTransaction(async () => {
      // Optional hook run inside the same transaction (e.g. claiming a maker-checker request).
      if (inTransaction) await inTransaction(session);
      const owners = await applyPostings(postings, user, session, { isReversal });
      [txn] = await Transaction.create([{
        reference: newReference(),
        type,
        amount: String(postings[0].amount),
        postings: postings.map((p) => ({ ...p, amount: String(p.amount) })),
        initiatedBy: user.id,
        idempotencyKey,
        reverses,
      }], { session });
      // Debit/credit alerts commit atomically with the postings: no alert for a rolled-back transaction.
      await Notification.create(postingAlerts(postings, owners, { reference: txn.reference, txnType: type }), { session });
      await AuditLog.create([{ actor: user.id, action: `TXN_${type}`, target: txn.reference, ip, meta }], { session });
    });
    return txn;
  } catch (e) {
    // Concurrent request with the same idempotency key won the race: return its result.
    if (isDuplicateKey(e) && e.keyPattern?.idempotencyKey) {
      const winner = await Transaction.findOne({ initiatedBy: user.id, idempotencyKey });
      if (winner) return winner;
    }
    if (isDuplicateKey(e) && e.keyPattern?.reverses) throw new AppError(409, 'ALREADY_REVERSED', 'Transaction already reversed');
    throw e;
  } finally {
    await session.endSession();
  }
}

/** Executes a deposit, withdrawal or transfer atomically (requires a replica set). Idempotent per user + key. */
async function execute({ type, amount, fromAccount, toAccount, user, idempotencyKey, ip }) {
  if (!canInitiate(user.role, type)) throw new AppError(403, 'FORBIDDEN', 'Cash transactions must be posted by bank staff');
  const existing = await Transaction.findOne({ initiatedBy: user.id, idempotencyKey });
  if (existing) return existing;
  const postings = buildPostings({ type, amount, fromAccount, toAccount });
  assertBalanced(postings);
  return commit({ type, postings, user, idempotencyKey, ip });
}

/** Reverses a transaction by posting mirror entries; the original record is never modified. Staff only. */
async function reverse({ reference, user, reason, ip, inTransaction }) {
  const original = await Transaction.findOne({ reference: String(reference) });
  if (!original) throw new AppError(404, 'NOT_FOUND', 'Transaction not found');
  if (await Transaction.exists({ reverses: original.reference })) throw new AppError(409, 'ALREADY_REVERSED', 'Transaction already reversed');
  const postings = buildReversalPostings(original);
  return commit({
    type: 'REVERSAL', postings, user, ip, isReversal: true,
    idempotencyKey: `reversal:${original.reference}`, reverses: original.reference,
    meta: { reverses: original.reference, reason }, inTransaction,
  });
}

module.exports = { execute, reverse };
