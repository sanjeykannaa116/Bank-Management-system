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
  // TOTP secret sealed with AES-256-GCM; pending until confirmed with a valid code.
  mfaSecret: { type: String, select: false, default: null },
  mfaEnabled: { type: Boolean, default: false },
  mfaLastStep: { type: Number, default: -1, select: false },
  mfaRecoveryHashes: { type: [String], default: [], select: false },
  // Set when an admin MFA reset is approved; sessions are limited to MFA enrollment until cleared.
  mfaReenrollRequired: { type: Boolean, default: false },
}, { timestamps: true });

const accountSchema = new Schema({
  number: { type: String, required: true, unique: true },
  owner: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  type: { type: String, enum: ['SAVINGS', 'CURRENT'], required: true },
  status: { type: String, enum: ['ACTIVE', 'FROZEN', 'CLOSED'], default: 'ACTIVE' },
  balance: { ...minor, default: '0' },
  minimumBalance: { ...minor, default: '0' },
  perTxnLimit: { ...minor, default: '20000000' }, // ₹2,00,000
  dailyDebitLimit: { ...minor, default: '50000000' }, // ₹5,00,000 per IST calendar day
  dailyDebitUsed: { ...minor, default: '0' },
  dailyDebitDate: { type: String, default: null }, // YYYY-MM-DD (Asia/Kolkata)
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
// At most one reversal per original transaction, enforced by the database.
transactionSchema.index({ reverses: 1 }, { unique: true, partialFilterExpression: { reverses: { $type: 'string' } } });
for (const op of ['updateOne', 'updateMany', 'findOneAndUpdate', 'deleteOne', 'deleteMany', 'findOneAndDelete']) {
  transactionSchema.pre(op, () => { throw new Error('Transactions are immutable'); });
}

// Refresh tokens: only a SHA-256 hash is stored. Tokens rotate on use; a family is revoked on reuse.
const refreshTokenSchema = new Schema({
  user: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  tokenHash: { type: String, required: true, unique: true },
  family: { type: String, required: true, index: true },
  expiresAt: { type: Date, required: true },
  revokedAt: { type: Date, default: null },
  ip: String,
}, { timestamps: { createdAt: true, updatedAt: false } });
refreshTokenSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

// Maker-checker: reversals are requested by one staff member and executed only after a different one approves.
const reversalRequestSchema = new Schema({
  reference: { type: String, required: true },
  reason: { type: String, required: true, maxlength: 300 },
  maker: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  status: { type: String, enum: ['PENDING', 'APPROVED', 'REJECTED', 'FAILED'], default: 'PENDING', index: true },
  checker: { type: Schema.Types.ObjectId, ref: 'User', default: null },
  note: { type: String, maxlength: 400 },
  decidedAt: { type: Date, default: null },
}, { timestamps: true });
// Only one open request per transaction.
reversalRequestSchema.index({ reference: 1 }, { unique: true, partialFilterExpression: { status: 'PENDING' } });

// Maker-checker: an admin requests an MFA reset for a user (lost device); a different admin approves it.
const mfaResetRequestSchema = new Schema({
  target: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  reason: { type: String, required: true, maxlength: 300 },
  maker: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  status: { type: String, enum: ['PENDING', 'APPROVED', 'REJECTED'], default: 'PENDING', index: true },
  checker: { type: Schema.Types.ObjectId, ref: 'User', default: null },
  note: { type: String, maxlength: 400 },
  decidedAt: { type: Date, default: null },
}, { timestamps: true });
mfaResetRequestSchema.index({ target: 1 }, { unique: true, partialFilterExpression: { status: 'PENDING' } });

const loginEventSchema = new Schema({
  user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  success: { type: Boolean, required: true },
  ip: String,
  device: String,
  suspicious: { type: Boolean, default: false },
  reasons: [String],
}, { timestamps: { createdAt: true, updatedAt: false } });
loginEventSchema.index({ user: 1, createdAt: -1 });
for (const op of ['updateOne', 'updateMany', 'findOneAndUpdate', 'replaceOne']) {
  loginEventSchema.pre(op, () => { throw new Error('Login events are immutable'); });
}

// In-app notifications: content is immutable once created; only readAt may be set.
const notificationSchema = new Schema({
  user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  type: { type: String, required: true, enum: ['SUSPICIOUS_LOGIN', 'MFA_RECOVERY_CODE_USED', 'MFA_RESET_APPROVED', 'MFA_ENABLED', 'MFA_DISABLED', 'ACCOUNT_DEBITED', 'ACCOUNT_CREDITED'] },
  message: { type: String, required: true, maxlength: 300 },
  meta: Schema.Types.Mixed,
  readAt: { type: Date, default: null },
}, { timestamps: { createdAt: true, updatedAt: false } });
notificationSchema.index({ user: 1, createdAt: -1 });
notificationSchema.index({ user: 1, readAt: 1 });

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
  RefreshToken: mongoose.model('RefreshToken', refreshTokenSchema),
  ReversalRequest: mongoose.model('ReversalRequest', reversalRequestSchema),
  MfaResetRequest: mongoose.model('MfaResetRequest', mfaResetRequestSchema),
  LoginEvent: mongoose.model('LoginEvent', loginEventSchema),
  Notification: mongoose.model('Notification', notificationSchema),
  AuditLog: mongoose.model('AuditLog', auditSchema),
};
