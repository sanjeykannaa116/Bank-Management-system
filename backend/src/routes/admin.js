'use strict';

const router = require('express').Router();
const bcrypt = require('bcrypt');
const { z } = require('zod');
const { User, AuditLog } = require('../models');
const { authenticate, authorize } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { passwordSchema } = require('../utils/password');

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

module.exports = router;
