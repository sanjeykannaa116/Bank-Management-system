'use strict';

const router = require('express').Router();
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const rateLimit = require('express-rate-limit');
const { z } = require('zod');
const crypto = require('node:crypto');
const { User, AuditLog, RefreshToken, LoginEvent } = require('../models');
const { notify } = require('../services/notifications');
const { validate } = require('../middleware/validate');
const { isLocked, nextLoginState } = require('../services/lockout');
const { hashToken, newRefreshToken, classifyRefresh, REFRESH_TTL_MS } = require('../services/tokens');
const { deviceOf, assessLogin, isSuspicious } = require('../services/loginRisk');
const { authenticate, authenticateForEnrollment } = require('../middleware/auth');
const { jwtSecret, jwtExpiresIn, mfaEncKey } = require('../config/env');
const totp = require('../services/totp');
const recovery = require('../services/recoveryCodes');
const { AppError } = require('../utils/errors');

const limiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 20, standardHeaders: true, legacyHeaders: false });
async function issueTokens(user, family, ip) {
  const claims = user.mfaReenrollRequired ? { role: user.role, scope: 'mfa_enroll' } : { role: user.role };
  const token = jwt.sign(claims, jwtSecret, { subject: String(user._id), expiresIn: jwtExpiresIn, algorithm: 'HS256' });
  const refreshToken = newRefreshToken();
  await RefreshToken.create({ user: user._id, tokenHash: hashToken(refreshToken), family, expiresAt: new Date(Date.now() + REFRESH_TTL_MS), ip });
  return { token, refreshToken };
}

/** Verifies a TOTP code and atomically records its step so it cannot be replayed. */
async function consumeOtp(user, code) {
  const step = totp.verify(totp.open(user.mfaSecret, mfaEncKey), code, { lastStep: user.mfaLastStep ?? -1 });
  if (step === null) return false;
  const res = await User.updateOne({ _id: user._id, mfaLastStep: { $lt: step } }, { mfaLastStep: step });
  return res.modifiedCount === 1;
}

/** Atomically burns a single-use recovery code; true only for the request that removed it. */
async function consumeRecoveryCode(user, code) {
  const hash = recovery.hashCode(code);
  if (!hash) return false;
  const res = await User.updateOne({ _id: user._id, mfaRecoveryHashes: hash }, { $pull: { mfaRecoveryHashes: hash } });
  return res.modifiedCount === 1;
}

const refreshBody = validate(z.object({ refreshToken: z.string().min(20).max(128) }));

const { passwordSchema: password } = require('../utils/password');

router.post('/register', limiter, validate(z.object({
  name: z.string().min(2).max(120),
  email: z.string().email(),
  phone: z.string().regex(/^\+?\d{10,15}$/).optional(),
  password,
})), async (req, res, next) => {
  try {
    const { password: pw, ...rest } = req.body;
    const user = await User.create({ ...rest, passwordHash: await bcrypt.hash(pw, 12) });
    await AuditLog.create({ actor: user._id, action: 'REGISTER', ip: req.ip });
    res.status(201).json({ id: user._id, email: user.email });
  } catch (e) { next(e); }
});

router.post('/login', limiter, validate(z.object({ email: z.string().email(), password: z.string().max(128), otp: z.string().regex(/^\d{6}$/).optional(), recoveryCode: z.string().max(16).optional() })), async (req, res, next) => {
  try {
    const user = await User.findOne({ email: req.body.email.toLowerCase() }).select('+passwordHash +mfaSecret +mfaLastStep');
    const invalid = new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password');
    if (!user) throw invalid;
    if (isLocked(user)) throw new AppError(423, 'ACCOUNT_LOCKED', 'Too many failed attempts. Try again later.');

    const pwOk = await bcrypt.compare(req.body.password, user.passwordHash);
    // Correct password but no code yet: ask the client for the second factor without counting a failure.
    const { otp, recoveryCode } = req.body;
    if (pwOk && user.mfaEnabled && !otp && !recoveryCode) throw new AppError(401, 'MFA_REQUIRED', 'Enter the code from your authenticator app');
    const secondOk = async () => (otp ? consumeOtp(user, otp) : consumeRecoveryCode(user, recoveryCode));
    const ok = pwOk && (!user.mfaEnabled || await secondOk());
    const usedRecovery = ok && user.mfaEnabled && !otp;
    await User.updateOne({ _id: user._id }, nextLoginState(user, ok));
    const device = deviceOf(req.get('user-agent'));
    const history = await LoginEvent.find({ user: user._id }).sort({ createdAt: -1 }).limit(50).lean();
    const reasons = ok ? assessLogin({ ip: req.ip, device }, history) : [];
    const suspicious = isSuspicious(reasons);
    await LoginEvent.create({ user: user._id, success: ok, ip: req.ip, device, suspicious, reasons });
    await AuditLog.create({ actor: user._id, action: ok ? 'LOGIN_SUCCESS' : 'LOGIN_FAILED', ip: req.ip, meta: reasons.length ? { reasons } : undefined });
    if (usedRecovery) await AuditLog.create({ actor: user._id, action: 'MFA_RECOVERY_CODE_USED', ip: req.ip });
    if (suspicious) await AuditLog.create({ actor: user._id, action: 'SUSPICIOUS_LOGIN', ip: req.ip, meta: { reasons, device } });
    if (!ok) throw invalid;

    const tokens = await issueTokens(user, crypto.randomUUID(), req.ip);
    const recoveryCodesLeft = usedRecovery ? (await User.findById(user._id).select('+mfaRecoveryHashes')).mfaRecoveryHashes.length : undefined;
    if (suspicious) await notify(user._id, 'SUSPICIOUS_LOGIN', { reasons });
    if (usedRecovery) await notify(user._id, 'MFA_RECOVERY_CODE_USED', { left: recoveryCodesLeft });
    res.json({ ...tokens, suspicious, recoveryCodesLeft, mfaReenrollRequired: user.mfaReenrollRequired || undefined, user: { id: user._id, name: user.name, role: user.role } });
  } catch (e) { next(e); }
});

router.post('/refresh', limiter, refreshBody, async (req, res, next) => {
  try {
    const record = await RefreshToken.findOne({ tokenHash: hashToken(req.body.refreshToken) });
    const state = classifyRefresh(record);
    if (state === 'REUSE') {
      await RefreshToken.updateMany({ family: record.family, revokedAt: null }, { revokedAt: new Date() });
      await AuditLog.create({ actor: record.user, action: 'REFRESH_TOKEN_REUSE', ip: req.ip });
    }
    if (state !== 'VALID') throw new AppError(401, 'INVALID_REFRESH_TOKEN', 'Session expired. Please log in again.');
    // Atomic rotation: only one concurrent request can revoke this token.
    const rotated = await RefreshToken.findOneAndUpdate({ _id: record._id, revokedAt: null }, { revokedAt: new Date() });
    if (!rotated) throw new AppError(401, 'INVALID_REFRESH_TOKEN', 'Session expired. Please log in again.');
    const user = await User.findById(record.user);
    if (!user || isLocked(user)) throw new AppError(401, 'INVALID_REFRESH_TOKEN', 'Session expired. Please log in again.');
    res.json(await issueTokens(user, record.family, req.ip));
  } catch (e) { next(e); }
});

router.post('/logout', refreshBody, async (req, res, next) => {
  try {
    const record = await RefreshToken.findOne({ tokenHash: hashToken(req.body.refreshToken) });
    if (record) {
      await RefreshToken.updateMany({ family: record.family, revokedAt: null }, { revokedAt: new Date() });
      await AuditLog.create({ actor: record.user, action: 'LOGOUT', ip: req.ip });
    }
    res.status(204).end();
  } catch (e) { next(e); }
});

router.get('/login-history', authenticate, async (req, res, next) => {
  try {
    const page = Math.max(1, Math.min(1000, Number.parseInt(req.query.page, 10) || 1));
    const items = await LoginEvent.find({ user: req.user.id }).sort({ createdAt: -1 })
      .skip((page - 1) * 20).limit(20).select('-_id success ip device suspicious reasons createdAt').lean();
    res.json({ page, items });
  } catch (e) { next(e); }
});

const otpBody = validate(z.object({ otp: z.string().regex(/^\d{6}$/) }));

// Step 1: generate a pending secret (replaces any unconfirmed one). MFA stays off until /mfa/enable.
router.post('/mfa/setup', limiter, authenticateForEnrollment, async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) throw new AppError(404, 'NOT_FOUND', 'User not found');
    if (user.mfaEnabled) throw new AppError(409, 'MFA_ALREADY_ENABLED', 'MFA is already enabled');
    const secret = totp.newSecret();
    await User.updateOne({ _id: user._id, mfaEnabled: false }, { mfaSecret: totp.seal(secret, mfaEncKey), mfaLastStep: -1 });
    res.json({ secret, otpauthUri: totp.otpauthUri(secret, user.email) });
  } catch (e) { next(e); }
});

router.post('/mfa/enable', limiter, authenticateForEnrollment, otpBody, async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id).select('+mfaSecret +mfaLastStep');
    if (!user || !user.mfaSecret) throw new AppError(400, 'MFA_NOT_SET_UP', 'Call /mfa/setup first');
    if (user.mfaEnabled) throw new AppError(409, 'MFA_ALREADY_ENABLED', 'MFA is already enabled');
    if (!await consumeOtp(user, req.body.otp)) throw new AppError(400, 'INVALID_OTP', 'Invalid or expired code');
    const { codes, hashes } = recovery.generate();
    await User.updateOne({ _id: user._id }, { mfaEnabled: true, mfaRecoveryHashes: hashes, mfaReenrollRequired: false });
    await AuditLog.create({ actor: user._id, action: 'MFA_ENABLED', ip: req.ip });
    await notify(user._id, 'MFA_ENABLED');
    // Plaintext codes are returned exactly once; only SHA-256 hashes are stored.
    res.json({ mfaEnabled: true, recoveryCodes: codes, refreshRequired: req.user.scope === 'mfa_enroll' || undefined });
  } catch (e) { next(e); }
});

// Disabling needs both the password and a current code, and revokes all sessions.
router.post('/mfa/disable', limiter, authenticate, validate(z.object({ password: z.string().max(128), otp: z.string().regex(/^\d{6}$/) })), async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id).select('+passwordHash +mfaSecret +mfaLastStep');
    if (!user || !user.mfaEnabled) throw new AppError(400, 'MFA_NOT_ENABLED', 'MFA is not enabled');
    const valid = await bcrypt.compare(req.body.password, user.passwordHash) && await consumeOtp(user, req.body.otp);
    if (!valid) throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid password or code');
    await User.updateOne({ _id: user._id }, { mfaEnabled: false, mfaSecret: null, mfaLastStep: -1, mfaRecoveryHashes: [] });
    await RefreshToken.updateMany({ user: user._id, revokedAt: null }, { revokedAt: new Date() });
    await AuditLog.create({ actor: user._id, action: 'MFA_DISABLED', ip: req.ip });
    await notify(user._id, 'MFA_DISABLED');
    res.json({ mfaEnabled: false });
  } catch (e) { next(e); }
});

// Replaces all recovery codes (old ones stop working). Needs a current TOTP code, not a recovery code.
router.post('/mfa/recovery-codes', limiter, authenticate, otpBody, async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id).select('+mfaSecret +mfaLastStep');
    if (!user || !user.mfaEnabled) throw new AppError(400, 'MFA_NOT_ENABLED', 'MFA is not enabled');
    if (!await consumeOtp(user, req.body.otp)) throw new AppError(400, 'INVALID_OTP', 'Invalid or expired code');
    const { codes, hashes } = recovery.generate();
    await User.updateOne({ _id: user._id }, { mfaRecoveryHashes: hashes });
    await AuditLog.create({ actor: user._id, action: 'MFA_RECOVERY_CODES_REGENERATED', ip: req.ip });
    res.json({ recoveryCodes: codes });
  } catch (e) { next(e); }
});

module.exports = router;
