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
  // Conditional update guarantees only one checker can claim a PENDING request.
  const claimed = await ReversalRequest.findOneAndUpdate(
    { _id: current._id, status: 'PENDING', maker: { $ne: user.id } },
    { status: approve ? 'APPROVED' : 'REJECTED', checker: user.id, note, decidedAt: new Date() },
    { new: true },
  );
  if (!claimed) throw new AppError(409, 'ALREADY_DECIDED', ERRORS.ALREADY_DECIDED[1]);
  await AuditLog.create({ actor: user.id, action: approve ? 'REVERSAL_APPROVED' : 'REVERSAL_REJECTED', target: claimed.reference, ip, meta: { requestId: String(claimed._id), note } });
  if (!approve) return { request: claimed };
  try {
    const txn = await reverse({ reference: claimed.reference, user, reason: claimed.reason, ip });
    return { request: claimed, transaction: txn };
  } catch (e) {
    // Posting failed (e.g. insufficient funds): record the failure; the request is not retried silently.
    await ReversalRequest.updateOne({ _id: claimed._id }, { status: 'FAILED', note: `${note || ''} [failed: ${e.code || e.message}]`.trim() });
    throw e;
  }
}

module.exports = { requestReversal, decideReversal };
