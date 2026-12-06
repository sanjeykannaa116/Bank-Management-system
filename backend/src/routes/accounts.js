'use strict';

const router = require('express').Router();
const crypto = require('node:crypto');
const { z } = require('zod');
const { Account, Transaction, ReversalRequest } = require('../models');
const { authenticate, authorize } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { execute } = require('../services/transactions');
const { requestReversal, decideReversal } = require('../services/approvals');
const { STAFF } = require('../services/ledger');
const { parseRange, buildStatement, toCsv } = require('../services/statements');
const { formatAmount } = require('../utils/money');
const { AppError } = require('../utils/errors');

router.use(authenticate);

const view = (a) => ({ number: a.number, type: a.type, status: a.status, balance: formatAmount(a.balance) });

router.get('/', async (req, res, next) => {
  try { res.json((await Account.find({ owner: req.user.id })).map(view)); } catch (e) { next(e); }
});

router.post('/', validate(z.object({ type: z.enum(['SAVINGS', 'CURRENT']) })), async (req, res, next) => {
  try {
    const number = `50${crypto.randomInt(1e9, 1e10)}`;
    const minimumBalance = req.body.type === 'SAVINGS' ? '100000' : '1000000'; // ₹1,000 / ₹10,000
    res.status(201).json(view(await Account.create({ number, owner: req.user.id, type: req.body.type, minimumBalance })));
  } catch (e) { next(e); }
});

const amount = z.string().regex(/^\d{1,15}(\.\d{1,2})?$/, 'amount must be a decimal string, e.g. "1500.00"');
const acct = z.string().regex(/^\d{12}$/);

router.post('/transactions', validate(z.object({
  type: z.enum(['DEPOSIT', 'WITHDRAWAL', 'TRANSFER']),
  amount,
  fromAccount: acct.optional(),
  toAccount: acct.optional(),
})), async (req, res, next) => {
  try {
    const idempotencyKey = req.get('Idempotency-Key');
    if (!idempotencyKey || idempotencyKey.length > 64) throw new AppError(400, 'IDEMPOTENCY_KEY_REQUIRED', 'Idempotency-Key header required');
    const txn = await execute({ ...req.body, user: req.user, idempotencyKey, ip: req.ip });
    res.status(201).json({ reference: txn.reference, type: txn.type, amount: formatAmount(txn.amount), createdAt: txn.createdAt });
  } catch (e) { next(e); }
});

// Maker step: staff request a reversal; nothing is posted until a different staff member approves.
router.post('/transactions/:reference/reverse', authorize(...STAFF), validate(z.object({
  reason: z.string().trim().min(5).max(300),
})), async (req, res, next) => {
  try {
    const r = await requestReversal({ reference: req.params.reference, user: req.user, reason: req.body.reason, ip: req.ip });
    res.status(202).json(requestView(r));
  } catch (e) { next(e); }
});

const requestView = (r) => ({ id: r._id, reference: r.reference, reason: r.reason, status: r.status, maker: r.maker, checker: r.checker, note: r.note, createdAt: r.createdAt, decidedAt: r.decidedAt });

router.get('/reversal-requests', authorize(...STAFF), async (req, res, next) => {
  try {
    const status = ['PENDING', 'APPROVED', 'REJECTED', 'FAILED'].includes(req.query.status) ? req.query.status : 'PENDING';
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const rows = await ReversalRequest.find({ status }).sort({ createdAt: -1 }).skip((page - 1) * 20).limit(20);
    res.json(rows.map(requestView));
  } catch (e) { next(e); }
});

// Checker step.
router.post('/reversal-requests/:id/decision', authorize(...STAFF), validate(z.object({
  approve: z.boolean(),
  note: z.string().trim().max(300).optional(),
})), async (req, res, next) => {
  try {
    if (!/^[a-f\d]{24}$/i.test(req.params.id)) throw new AppError(404, 'NOT_FOUND', 'Reversal request not found');
    const { request, transaction } = await decideReversal({ id: req.params.id, user: req.user, approve: req.body.approve, note: req.body.note, ip: req.ip });
    res.status(transaction ? 201 : 200).json({
      request: requestView(request),
      transaction: transaction && { reference: transaction.reference, type: transaction.type, reverses: transaction.reverses, amount: formatAmount(transaction.amount), createdAt: transaction.createdAt },
    });
  } catch (e) { next(e); }
});

// Statement for an IST date range: opening/closing balance, totals, running balance per entry.
router.get('/:number/statement', async (req, res, next) => {
  try {
    const account = await Account.findOne({ number: String(req.params.number) });
    if (!account || (req.user.role === 'CUSTOMER' && String(account.owner) !== req.user.id)) throw new AppError(404, 'NOT_FOUND', 'Account not found');
    const { start, end } = parseRange(String(req.query.from || ''), String(req.query.to || ''));
    const txns = await Transaction.find({ 'postings.account': account.number, createdAt: { $gte: start } })
      .sort({ createdAt: 1, _id: 1 }).lean();
    const st = buildStatement({ number: account.number, balance: account.balance, start, end, txns });
    if (req.query.format === 'csv') {
      res.type('text/csv').attachment(`statement-${account.number}.csv`).send(toCsv(st));
    } else res.json(st);
  } catch (e) { next(e); }
});

router.get('/:number/transactions', async (req, res, next) => {
  try {
    const account = await Account.findOne({ number: String(req.params.number) });
    if (!account || (req.user.role === 'CUSTOMER' && String(account.owner) !== req.user.id)) throw new AppError(404, 'NOT_FOUND', 'Account not found');
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const txns = await Transaction.find({ 'postings.account': account.number })
      .sort({ createdAt: -1 }).skip((page - 1) * 20).limit(20);
    res.json(txns.map((t) => {
      const p = t.postings.find((x) => x.account === account.number);
      return { reference: t.reference, type: t.type, reverses: t.reverses, side: p.side, amount: formatAmount(p.amount), createdAt: t.createdAt };
    }));
  } catch (e) { next(e); }
});

module.exports = router;
