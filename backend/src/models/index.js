'use strict';

const mongoose = require('mongoose');
const { Schema } = mongoose;

// Money stored as Decimal128-free integer paise in a string to keep BigInt precision.
const minor = { type: String, required: true, match: /^-?\d+$/ };

const userSchema = new Schema({
  name: { type: String, required: true, trim: true, maxlength: 120 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  phone: { type: String, trim: true },
  passwordHash: { type: String, required: true, select: false },
  role: { type: String, enum: ['CUSTOMER', 'EMPLOYEE', 'ADMIN'], default: 'CUSTOMER' },
  failedLogins: { type: Number, default: 0 },
  lockUntil: { type: Date, default: null },
}, { timestamps: true });

const accountSchema = new Schema({
  number: { type: String, required: true, unique: true },
  owner: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  type: { type: String, enum: ['SAVINGS', 'CURRENT'], required: true },
  status: { type: String, enum: ['ACTIVE', 'FROZEN', 'CLOSED'], default: 'ACTIVE' },
  balance: { ...minor, default: '0' },
  minimumBalance: { ...minor, default: '0' },
  perTxnLimit: { ...minor, default: '20000000' }, // ₹2,00,000
}, { timestamps: true });

// Immutable: entries are never updated or deleted; reversals post new entries.
const transactionSchema = new Schema({
  reference: { type: String, required: true, unique: true },
  type: { type: String, enum: ['DEPOSIT', 'WITHDRAWAL', 'TRANSFER', 'REVERSAL'], required: true },
  amount: minor,
  postings: [{ _id: false, account: String, side: { type: String, enum: ['DEBIT', 'CREDIT'] }, amount: minor }],
  initiatedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  idempotencyKey: { type: String, required: true },
  reverses: { type: String, default: null },
}, { timestamps: { createdAt: true, updatedAt: false } });
transactionSchema.index({ initiatedBy: 1, idempotencyKey: 1 }, { unique: true });
transactionSchema.index({ 'postings.account': 1, createdAt: -1 });
for (const op of ['updateOne', 'updateMany', 'findOneAndUpdate', 'deleteOne', 'deleteMany', 'findOneAndDelete']) {
  transactionSchema.pre(op, () => { throw new Error('Transactions are immutable'); });
}

const auditSchema = new Schema({
  actor: { type: Schema.Types.ObjectId, ref: 'User' },
  action: { type: String, required: true },
  target: String,
  ip: String,
  meta: Schema.Types.Mixed,
}, { timestamps: { createdAt: true, updatedAt: false } });

module.exports = {
  User: mongoose.model('User', userSchema),
  Account: mongoose.model('Account', accountSchema),
  Transaction: mongoose.model('Transaction', transactionSchema),
  AuditLog: mongoose.model('AuditLog', auditSchema),
};
