'use strict';

const router = require('express').Router();
const mongoose = require('mongoose');
const { Notification } = require('../models');
const { authenticate } = require('../middleware/auth');
const { AppError } = require('../utils/errors');

router.use(authenticate);

router.get('/', async (req, res, next) => {
  try {
    const page = Math.max(1, Math.min(1000, Number.parseInt(req.query.page, 10) || 1));
    const filter = { user: req.user.id, ...(req.query.unread === 'true' ? { readAt: null } : {}) };
    const [items, unread] = await Promise.all([
      Notification.find(filter).sort({ createdAt: -1 }).skip((page - 1) * 20).limit(20).select('type message readAt createdAt').lean(),
      Notification.countDocuments({ user: req.user.id, readAt: null }),
    ]);
    res.json({ page, unread, items });
  } catch (e) { next(e); }
});

// Ownership is part of the filter, so a user can never mark someone else's notification.
router.post('/:id/read', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) throw new AppError(400, 'VALIDATION_ERROR', 'Invalid id');
    const n = await Notification.findOneAndUpdate({ _id: req.params.id, user: req.user.id, readAt: null }, { readAt: new Date() }, { new: true });
    if (!n && !(await Notification.exists({ _id: req.params.id, user: req.user.id }))) throw new AppError(404, 'NOT_FOUND', 'Notification not found');
    res.status(204).end();
  } catch (e) { next(e); }
});

router.post('/read-all', async (req, res, next) => {
  try {
    const r = await Notification.updateMany({ user: req.user.id, readAt: null }, { readAt: new Date() });
    res.json({ marked: r.modifiedCount });
  } catch (e) { next(e); }
});

module.exports = router;
