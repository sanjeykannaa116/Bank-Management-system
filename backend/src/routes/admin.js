'use strict';

const router = require('express').Router();
const bcrypt = require('bcrypt');
const { z } = require('zod');
const { User, AuditLog, MfaResetRequest } = require('../models');
const { requestMfaReset, decideMfaReset } = require('../services/mfaReset');
const { authenticate, authorize } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { passwordSchema } = require('../utils/password');
const { AppError } = require('../utils/errors');

router.use(authenticate, authorize('ADMIN'));

/** Creates an EMPLOYEE or ADMIN user. Only admins can create staff; the action is audited. */
router.post('/staff', validate(z.object({
  name: z.string().min(2).max(120),
  email: z.string().email(),
  phone: z.string().regex(/^\+?\d{10,15}$/).optional(),
  role: z.enum(['EMPLOYEE', 'ADMIN']),
  password: passwordSchema,
})), async (req, res, next) => {
  try {
    const { password, ...rest } = req.body;
    const user = await User.create({ ...rest, passwordHash: await bcrypt.hash(password, 12) });
    await AuditLog.create({ actor: req.user.id, action: 'STAFF_CREATED', target: String(user._id), ip: req.ip, meta: { role: user.role } });
    res.status(201).json({ id: user._id, email: user.email, role: user.role });
  } catch (e) { next(e); }
});

const objectId = z.string().regex(/^[a-f\d]{24}$/i);
const resetView = (r) => ({ id: r._id, target: r.target, reason: r.reason, status: r.status, maker: r.maker, checker: r.checker, note: r.note, createdAt: r.createdAt, decidedAt: r.decidedAt });

// Maker step: request an MFA reset for a user who lost their authenticator and recovery codes.
router.post('/users/:id/mfa-reset', validate(z.object({ reason: z.string().trim().min(5).max(300) })), async (req, res, next) => {
  try {
    const id = objectId.safeParse(req.params.id);
    if (!id.success) throw new AppError(400, 'VALIDATION_ERROR', 'Invalid user id');
    const r = await requestMfaReset({ targetId: id.data, user: req.user, reason: req.body.reason, ip: req.ip });
    res.status(202).json(resetView(r));
  } catch (e) { next(e); }
});

router.get('/mfa-reset-requests', async (req, res, next) => {
  try {
    const status = ['PENDING', 'APPROVED', 'REJECTED'].includes(req.query.status) ? req.query.status : 'PENDING';
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const rows = await MfaResetRequest.find({ status }).sort({ createdAt: -1 }).skip((page - 1) * 20).limit(20);
    res.json(rows.map(resetView));
  } catch (e) { next(e); }
});

// Checker step: a different admin (who is not the target) approves or rejects.
router.post('/mfa-reset-requests/:id/decision', validate(z.object({
  approve: z.boolean(),
  note: z.string().trim().max(300).optional(),
})), async (req, res, next) => {
  try {
    const id = objectId.safeParse(req.params.id);
    if (!id.success) throw new AppError(400, 'VALIDATION_ERROR', 'Invalid request id');
    const r = await decideMfaReset({ id: id.data, user: req.user, approve: req.body.approve, note: req.body.note, ip: req.ip });
    res.json(resetView(r));
  } catch (e) { next(e); }
});

module.exports = router;
