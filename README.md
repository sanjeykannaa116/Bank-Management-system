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

## API (so far)

| Method | Path | Auth | Purpose |
|---|---|---|---|
| POST | `/api/auth/register` | – | Create customer (bcrypt-hashed password) |
| POST | `/api/auth/login` | – | Get access JWT + refresh token; locks for 15 min after 5 failures; response has `suspicious` flag |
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

Amounts are sent and returned as decimal strings (`"1500.00"`) and stored as integer paise. No floating-point math.

## Design notes

- Reversals use maker-checker: the requester can never approve their own request, a conditional update lets only one checker claim a request, and every step is audited (`REVERSAL_REQUESTED/APPROVED/REJECTED`). On approval, the claim runs inside the reversal's MongoDB transaction, so the request is never left APPROVED without its reversal; a failed posting rolls back and marks the request `FAILED`.

- **Double-entry:** every transaction stores balanced DEBIT/CREDIT postings. Deposits and withdrawals offset against a `BANK_CASH` ledger account.
- **Atomicity:** balance updates, the transaction record and the audit log are written in one MongoDB transaction.
- **Daily debit limit:** customer-initiated debits are capped per account per Asia/Kolkata calendar day (default ₹5,00,000), tracked on the account document inside the same MongoDB transaction; staff cash postings and reversals are exempt.
- **Immutability:** transaction documents block update and delete hooks. Corrections will be made as reversal entries.
- **Security:** helmet headers, rate-limited auth, strict zod validation, Mongoose `sanitizeFilter`, audit log for logins and transactions; immutable login history with suspicious-login detection (new IP + new device, or new IP/device after ≥3 failures in the last hour → `SUSPICIOUS_LOGIN` audit entry).

See [DEVELOPMENT_LOG.md](DEVELOPMENT_LOG.md) for cycle history.
