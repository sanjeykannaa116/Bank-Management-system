'use strict';

const router = require('express').Router();
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const rateLimit = require('express-rate-limit');
const { z } = require('zod');
const crypto = require('node:crypto');
const { User, AuditLog, RefreshToken, LoginEvent } = require('../models');
const { validate } = require('../middleware/validate');
const { isLocked, nextLoginState } = require('../services/lockout');
const { hashToken, newRefreshToken, classifyRefresh, REFRESH_TTL_MS } = require('../services/tokens');
const { deviceOf, assessLogin, isSuspicious } = require('../services/loginRisk');
const { authenticate } = require('../middleware/auth');
const { jwtSecret, jwtExpiresIn } = require('../config/env');
const { AppError } = require('../utils/errors');

const limiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 20, standardHeaders: true, legacyHeaders: false });
async function issueTokens(user, family, ip) {
  const token = jwt.sign({ role: user.role }, jwtSecret, { subject: String(user._id), expiresIn: jwtExpiresIn, algorithm: 'HS256' });
  const refreshToken = newRefreshToken();
  await RefreshToken.create({ user: user._id, tokenHash: hashToken(refreshToken), family, expiresAt: new Date(Date.now() + REFRESH_TTL_MS), ip });
  return { token, refreshToken };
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

router.post('/login', limiter, validate(z.object({ email: z.string().email(), password: z.string().max(128) })), async (req, res, next) => {
  try {
    const user = await User.findOne({ email: req.body.email.toLowerCase() }).select('+passwordHash');
    const invalid = new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password');
    if (!user) throw invalid;
    if (isLocked(user)) throw new AppError(423, 'ACCOUNT_LOCKED', 'Too many failed attempts. Try again later.');

    const ok = await bcrypt.compare(req.body.password, user.passwordHash);
    await User.updateOne({ _id: user._id }, nextLoginState(user, ok));
    const device = deviceOf(req.get('user-agent'));
    const history = await LoginEvent.find({ user: user._id }).sort({ createdAt: -1 }).limit(50).lean();
    const reasons = ok ? assessLogin({ ip: req.ip, device }, history) : [];
    const suspicious = isSuspicious(reasons);
    await LoginEvent.create({ user: user._id, success: ok, ip: req.ip, device, suspicious, reasons });
    await AuditLog.create({ actor: user._id, action: ok ? 'LOGIN_SUCCESS' : 'LOGIN_FAILED', ip: req.ip, meta: reasons.length ? { reasons } : undefined });
    if (suspicious) await AuditLog.create({ actor: user._id, action: 'SUSPICIOUS_LOGIN', ip: req.ip, meta: { reasons, device } });
    if (!ok) throw invalid;

    const tokens = await issueTokens(user, crypto.randomUUID(), req.ip);
    res.json({ ...tokens, suspicious, user: { id: user._id, name: user.name, role: user.role } });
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

module.exports = router;
