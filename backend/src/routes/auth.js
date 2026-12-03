'use strict';

const router = require('express').Router();
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const rateLimit = require('express-rate-limit');
const { z } = require('zod');
const { User, AuditLog } = require('../models');
const { validate } = require('../middleware/validate');
const { isLocked, nextLoginState } = require('../services/lockout');
const { jwtSecret, jwtExpiresIn } = require('../config/env');
const { AppError } = require('../utils/errors');

const limiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 20, standardHeaders: true, legacyHeaders: false });
const password = z.string().min(10).max(128).regex(/[A-Z]/).regex(/[a-z]/).regex(/\d/);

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
    await AuditLog.create({ actor: user._id, action: ok ? 'LOGIN_SUCCESS' : 'LOGIN_FAILED', ip: req.ip });
    if (!ok) throw invalid;

    const token = jwt.sign({ role: user.role }, jwtSecret, { subject: String(user._id), expiresIn: jwtExpiresIn, algorithm: 'HS256' });
    res.json({ token, user: { id: user._id, name: user.name, role: user.role } });
  } catch (e) { next(e); }
});

module.exports = router;
