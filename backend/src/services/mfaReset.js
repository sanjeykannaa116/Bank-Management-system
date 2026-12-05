'use strict';

const mongoose = require('mongoose');
const { User, MfaResetRequest, RefreshToken, AuditLog } = require('../models');
const { AppError } = require('../utils/errors');
const { checkMfaResetDecision } = require('./makerChecker');
const { notify } = require('./notifications');

const ERRORS = {
  NOT_FOUND: [404, 'MFA reset request not found'],
  ALREADY_DECIDED: [409, 'MFA reset request already decided'],
  SELF_APPROVAL: [403, 'Maker cannot approve or reject their own request'],
  SELF_TARGET: [403, 'You cannot decide a reset of your own MFA'],
};

/** Maker step: records a pending reset. The target's MFA is untouched until a second admin approves. */
async function requestMfaReset({ targetId, user, reason, ip }) {
  if (String(targetId) === String(user.id)) throw new AppError(403, 'SELF_TARGET', 'You cannot request a reset of your own MFA');
  const target = await User.findById(targetId);
  if (!target) throw new AppError(404, 'NOT_FOUND', 'User not found');
  if (!target.mfaEnabled) throw new AppError(400, 'MFA_NOT_ENABLED', 'MFA is not enabled for this user');
  try {
    const r = await MfaResetRequest.create({ target: target._id, reason, maker: user.id });
    await AuditLog.create({ actor: user.id, action: 'MFA_RESET_REQUESTED', target: String(target._id), ip, meta: { requestId: String(r._id), reason } });
    return r;
  } catch (e) {
    if (e?.code === 11000) throw new AppError(409, 'RESET_PENDING', 'An MFA reset is already pending for this user');
    throw e;
  }
}

/** Checker step: claim + reset + session revocation commit together in one transaction. */
async function decideMfaReset({ id, user, approve, note, ip }) {
  const current = await MfaResetRequest.findById(id);
  const err = checkMfaResetDecision(current, user.id);
  if (err) throw new AppError(ERRORS[err][0], err, ERRORS[err][1]);
  const filter = { _id: current._id, status: 'PENDING', maker: { $ne: user.id }, target: { $ne: user.id } };
  const update = { status: approve ? 'APPROVED' : 'REJECTED', checker: user.id, note, decidedAt: new Date() };
  let claimed;
  const session = await mongoose.startSession();
  try {
    await session.withTransaction(async () => {
      claimed = await MfaResetRequest.findOneAndUpdate(filter, update, { new: true, session });
      if (!claimed) throw new AppError(409, 'ALREADY_DECIDED', ERRORS.ALREADY_DECIDED[1]);
      if (approve) {
        await User.updateOne({ _id: claimed.target }, { mfaEnabled: false, mfaSecret: null, mfaLastStep: -1, mfaRecoveryHashes: [], mfaReenrollRequired: true }, { session });
        await RefreshToken.updateMany({ user: claimed.target, revokedAt: null }, { revokedAt: new Date() }, { session });
        await notify(claimed.target, 'MFA_RESET_APPROVED', {}, session);
      }
    });
  } finally { await session.endSession(); }
  await AuditLog.create({ actor: user.id, action: approve ? 'MFA_RESET_APPROVED' : 'MFA_RESET_REJECTED', target: String(claimed.target), ip, meta: { requestId: String(claimed._id), note } });
  return claimed;
}

module.exports = { requestMfaReset, decideMfaReset };
