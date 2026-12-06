# Bank Management System

A banking application built step by step: Node.js/Express API, MongoDB (Mongoose), and later a React + Tailwind frontend.

> Learning/portfolio project. It is **not** production-certified or compliant with banking regulations.

## Quick start (backend)

```bash
docker compose up -d          # MongoDB replica set (needed for atomic transactions)
cd backend
cp .env.example .env          # then set JWT_SECRET
npm install
npm test
npm run dev
```

First admin (one-time; does nothing if an ADMIN already exists, audited as `ADMIN_SEEDED`):

```bash
BMS_ADMIN_EMAIL=admin@example.com BMS_ADMIN_PASSWORD='<strong password>' npm run seed:admin
```

## API (so far)

| Method | Path | Auth | Purpose |
|---|---|---|---|
| POST | `/api/auth/register` | – | Create customer (bcrypt-hashed password) |
| POST | `/api/auth/login` | – | Get access JWT + refresh token; locks for 15 min after 5 failures; response has `suspicious` flag |
| POST | `/api/auth/mfa/setup` | JWT | Generate a pending TOTP secret + `otpauth://` URI |
| POST | `/api/auth/mfa/enable` | JWT | Confirm with `{otp}`; MFA then required at login (`otp` field, `401 MFA_REQUIRED` if missing); returns 10 single-use `recoveryCodes` once. Login also accepts `recoveryCode` instead of `otp` |
| POST | `/api/auth/mfa/recovery-codes` | JWT | `{otp}`; replace all recovery codes (old ones invalidated) |
| POST | `/api/auth/mfa/disable` | JWT | `{password, otp}`; revokes all refresh tokens |
| POST | `/api/admin/users/:id/mfa-reset` | ADMIN | Maker: `{reason}`; request MFA reset for a user (not yourself) |
| GET | `/api/admin/mfa-reset-requests` | ADMIN | `?status=PENDING\|APPROVED\|REJECTED&page=` |
| POST | `/api/admin/mfa-reset-requests/:id/decision` | ADMIN | Checker: `{approve, note?}`; must differ from maker and target; approval clears MFA + revokes sessions in one transaction |
| GET | `/api/notifications` | any | `?page=&unread=true`; own in-app notifications + unread count |
| POST | `/api/notifications/:id/read` | any | Mark one of your notifications read |
| POST | `/api/notifications/read-all` | any | Mark all your notifications read |
| GET | `/api/auth/login-history?page=` | JWT | Own login attempts (IP, device, suspicious reasons), 20 per page |
| POST | `/api/auth/refresh` | – | Rotate refresh token (replay of an old token revokes the whole session) |
| POST | `/api/auth/logout` | – | Revoke the session's refresh tokens |
| GET | `/api/accounts` | JWT | List my accounts |
| POST | `/api/accounts` | JWT | Open SAVINGS or CURRENT account |
| POST | `/api/accounts/transactions` | JWT + `Idempotency-Key` | Transfer (customers); cash deposit / withdrawal (staff only) |
| POST | `/api/accounts/transactions/:reference/reverse` | JWT (EMPLOYEE/ADMIN) | **Maker step:** request a reversal (202, status PENDING); no money moves |
| GET | `/api/accounts/reversal-requests?status=PENDING&page=1` | JWT (EMPLOYEE/ADMIN) | List reversal requests by status |
| POST | `/api/accounts/reversal-requests/:id/decision` | JWT (EMPLOYEE/ADMIN, not the maker) | **Checker step:** `{approve, note}`; approval posts mirror entries, one reversal per transaction |
| POST | `/api/admin/staff` | JWT (ADMIN) | Create an EMPLOYEE or ADMIN user (audited) |
| GET | `/api/accounts/:number/transactions?page=` | JWT | Paginated history |
| GET | `/api/accounts/:number/statement?from=YYYY-MM-DD&to=YYYY-MM-DD[&format=csv]` | JWT (owner or staff) | Statement for an IST date range (≤366 days, ≤1000 entries): opening/closing balance, debit/credit totals, running balance per entry; CSV export with formula-injection protection |

Amounts are sent and returned as decimal strings (`"1500.00"`) and stored as integer paise. No floating-point math.

## Design notes

- **Forced MFA re-enrollment:** an approved admin MFA reset sets `mfaReenrollRequired`. Until the user re-enables MFA, login/refresh issue access tokens with scope `mfa_enroll` (login response includes `mfaReenrollRequired: true`); every route except `POST /api/auth/mfa/setup` and `/mfa/enable` answers `403 MFA_REENROLL_REQUIRED`. Enabling MFA clears the flag; the client then calls `/api/auth/refresh` (`refreshRequired: true` in the response) to get a full-scope token.
- **In-app security notifications:** suspicious login, recovery-code use, MFA enabled/disabled and admin MFA reset create a notification from fixed server templates (no free-form text). The MFA-reset notification commits in the same transaction as the reset; others are best-effort and never block login. Email/SMS/Socket.IO delivery is not implemented yet.
- **Debit/credit alerts:** every posting to a customer account (deposit, withdrawal, transfer, reversal) creates an `ACCOUNT_DEBITED`/`ACCOUNT_CREDITED` notification for the account owner, written in the same MongoDB transaction as the postings (no alert for a rolled-back transaction). Account numbers are masked (`XX1234`); amounts are stored as minor-unit strings.

- **MFA:** RFC 6238 TOTP implemented with `node:crypto` only; secrets sealed with AES-256-GCM (`MFA_ENC_KEY`), ±1 step drift, used steps recorded atomically to block replay. `TRUST_PROXY` sets Express `trust proxy` (default 0) so `req.ip` can't be spoofed via `X-Forwarded-For`.

- Reversals use maker-checker: the requester can never approve their own request, a conditional update lets only one checker claim a request, and every step is audited (`REVERSAL_REQUESTED/APPROVED/REJECTED`). On approval, the claim runs inside the reversal's MongoDB transaction, so the request is never left APPROVED without its reversal; a failed posting rolls back and marks the request `FAILED`.

- **Double-entry:** every transaction stores balanced DEBIT/CREDIT postings. Deposits and withdrawals offset against a `BANK_CASH` ledger account.
- **Atomicity:** balance updates, the transaction record and the audit log are written in one MongoDB transaction.
- **Daily debit limit:** customer-initiated debits are capped per account per Asia/Kolkata calendar day (default ₹5,00,000), tracked on the account document inside the same MongoDB transaction; staff cash postings and reversals are exempt.
- **Immutability:** transaction documents block update and delete hooks. Corrections will be made as reversal entries.
- **Security:** helmet headers, rate-limited auth, strict zod validation, Mongoose `sanitizeFilter`, audit log for logins and transactions; immutable login history with suspicious-login detection (new IP + new device, or new IP/device after ≥3 failures in the last hour → `SUSPICIOUS_LOGIN` audit entry).

See [DEVELOPMENT_LOG.md](DEVELOPMENT_LOG.md) for cycle history.
