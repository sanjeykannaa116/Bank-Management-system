'use strict';

const crypto = require('node:crypto');
const mongoose = require('mongoose');
const { Account, Transaction, AuditLog } = require('../models');
const { buildPostings, assertBalanced, checkDebit, CASH_ACCOUNT } = require('./ledger');
const { AppError } = require('../utils/errors');

/**
 * Executes a deposit, withdrawal or transfer atomically inside a MongoDB
 * transaction (requires a replica set). Idempotent per user + key.
 */
async function execute({ type, amount, fromAccount, toAccount, user, idempotencyKey, ip }) {
  const existing = await Transaction.findOne({ initiatedBy: user.id, idempotencyKey });
  if (existing) return existing;

  const postings = buildPostings({ type, amount, fromAccount, toAccount });
  assertBalanced(postings);

  const session = await mongoose.startSession();
  try {
    let txn;
    await session.withTransaction(async () => {
      for (const p of postings) {
        if (p.account === CASH_ACCOUNT) continue;
        const acct = await Account.findOne({ number: p.account }).session(session);
        if (!acct || acct.status !== 'ACTIVE') throw new AppError(422, 'ACCOUNT_UNAVAILABLE', `Account ${p.account} is not active`);
        if (p.side === 'DEBIT') {
          if (user.role === 'CUSTOMER' && String(acct.owner) !== user.id) throw new AppError(403, 'FORBIDDEN', 'Not your account');
          const err = checkDebit({
            balance: BigInt(acct.balance),
            minimumBalance: BigInt(acct.minimumBalance),
            perTxnLimit: BigInt(acct.perTxnLimit),
          }, p.amount);
          if (err) throw new AppError(422, err, err.replace('_', ' ').toLowerCase());
        }
        const delta = p.side === 'CREDIT' ? p.amount : -p.amount;
        acct.balance = String(BigInt(acct.balance) + delta);
        await acct.save({ session });
      }
      [txn] = await Transaction.create([{
        reference: `TXN${Date.now()}${crypto.randomInt(1e6).toString().padStart(6, '0')}`,
        type,
        amount: String(postings[0].amount),
        postings: postings.map((p) => ({ ...p, amount: String(p.amount) })),
        initiatedBy: user.id,
        idempotencyKey,
      }], { session });
      await AuditLog.create([{ actor: user.id, action: `TXN_${type}`, target: txn.reference, ip }], { session });
    });
    return txn;
  } finally {
    await session.endSession();
  }
}

module.exports = { execute };
