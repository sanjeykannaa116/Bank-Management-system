'use strict';

const { ReversalRequest, Transaction, AuditLog } = require('../models');
const { reverse } = require('./transactions');
const { AppError } = require('../utils/errors');
const { checkDecision } = require('./makerChecker');


const ERRORS = {
  NOT_FOUND: [404, 'Reversal request not found'],
  ALREADY_DECIDED: [409, 'Reversal request already decided'],
  SELF_APPROVAL: [403, 'Maker cannot approve or reject their own request'],
};

/** Maker step: records a pending reversal request. No money moves. */
async function requestReversal({ reference, user, reason, ip }) {
  const ref = String(reference);
  const original = await Transaction.findOne({ reference: ref });
  if (!original) throw new AppError(404, 'NOT_FOUND', 'Transaction not found');
  if (original.type === 'REVERSAL') throw new AppError(422, 'INVALID_REVERSAL', 'A reversal cannot be reversed');
  if (await Transaction.exists({ reverses: ref })) throw new AppError(409, 'ALREADY_REVERSED', 'Transaction already reversed');
  try {
    const req = await ReversalRequest.create({ reference: ref, reason, maker: user.id });
    await AuditLog.create({ actor: user.id, action: 'REVERSAL_REQUESTED', target: ref, ip, meta: { requestId: String(req._id), reason } });
    return req;
  } catch (e) {
    if (e?.code === 11000) throw new AppError(409, 'REVERSAL_PENDING', 'A reversal request is already pending for this transaction');
    throw e;
  }
}

/** Checker step: atomically claims the pending request, then executes or rejects it. */
async function decideReversal({ id, user, approve, note, ip }) {
  const current = await ReversalRequest.findById(id);
  const err = checkDecision(current, user.id);
  if (err) throw new AppError(ERRORS[err][0], err, ERRORS[err][1]);
  const filter = { _id: current._id, status: 'PENDING', maker: { $ne: user.id } };
  const decision = { checker: user.id, note, decidedAt: new Date() };
  const claim = (status, session) => ReversalRequest.findOneAndUpdate(filter, { ...decision, status }, { new: true, session });
  if (!approve) {
    const claimed = await claim('REJECTED');
    if (!claimed) throw new AppError(409, 'ALREADY_DECIDED', ERRORS.ALREADY_DECIDED[1]);
    await AuditLog.create({ actor: user.id, action: 'REVERSAL_REJECTED', target: claimed.reference, ip, meta: { requestId: String(claimed._id), note } });
    return { request: claimed };
  }
  // Approval: the claim and the reversal postings commit or roll back together,
  // so a crash can no longer leave an APPROVED request without its reversal.
  let claimed;
  const claimInTxn = async (session) => {
    claimed = await claim('APPROVED', session);
    if (!claimed) throw new AppError(409, 'ALREADY_DECIDED', ERRORS.ALREADY_DECIDED[1]);
  };
  try {
    const txn = await reverse({ reference: current.reference, user, reason: current.reason, ip, inTransaction: claimInTxn });
    await AuditLog.create({ actor: user.id, action: 'REVERSAL_APPROVED', target: current.reference, ip, meta: { requestId: String(current._id), note, transaction: txn.reference } });
    return { request: claimed, transaction: txn };
  } catch (e) {
    if (e?.code === 'ALREADY_DECIDED') throw e;
    // Posting failed (e.g. insufficient funds): rolled back; record FAILED only if still pending.
    await ReversalRequest.updateOne(filter, { ...decision, status: 'FAILED', note: `${note || ''} [failed: ${e.code || e.message}]`.trim() });
    throw e;
  }
}

module.exports = { requestReversal, decideReversal };
