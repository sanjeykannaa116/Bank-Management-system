# Development Log

Rules: one cycle every 5 hours, at most **2,500** new meaningful source lines per cycle (a ceiling, not a target). Work goes to a monthly branch (`December-2026`, `January-2027`, …).

---

## Cycle 1 — 2026-12-03 23:00 IST

1. **Existing condition:** the repo had only a README.
2. **Problems identified:** no codebase.
3. **Features implemented:** backend foundation; registration and login (bcrypt, JWT, lockout); savings and current accounts with minimum balance; atomic double-entry deposit, withdrawal and transfer with idempotency keys; paginated transaction history; audit log.
4. **Files created:** `backend/src/**` (12 files), `backend/test/core.test.js`, `backend/package.json`, `backend/.env.example`, `docker-compose.yml`, `.gitignore`, `DEVELOPMENT_LOG.md`
5. **Files modified:** `README.md`
6. **Meaningful new lines:** about 400
7. **Tests performed:** 10 unit tests (money precision, ledger balance, debit rules, lockout), plus a syntax check of every source file
8. **Test results:** 10/10 passed. The API and database integration tests were **not run**, because dependencies could not be installed in the build environment.
9. **Security:** bcrypt cost 12, HS256 pinned, rate limiting, helmet, strict validation, NoSQL filter sanitization, no hardcoded secrets
10. **Performance:** indexes on account owner, postings.account + createdAt, and the idempotency key
11. **Remaining issues:** no integration tests yet; no refresh tokens or logout; the race between concurrent idempotent requests relies on a unique index (the duplicate returns 409 instead of the original result); no frontend
12. **Next priorities:** Supertest + mongodb-memory-server integration tests, including concurrent transfers; refresh tokens and logout; reversal workflow; RBAC for employee and admin

---

## Cycle 2 — 2026-12-04 02:10 IST

1. **Existing condition:** Cycle 1 backend (auth, savings/current accounts, double-entry transactions, audit log, 10 unit tests). No refresh tokens, reversals or role checks on cash movements.
2. **Problems identified:** **security/financial bug** — any customer could post a `DEPOSIT` from `BANK_CASH` into their own account, creating money from nothing (and a `WITHDRAWAL` with no teller); concurrent requests sharing an idempotency key returned a 500/409 instead of the original result; no reversal path; no refresh tokens or logout; error message for unavailable accounts echoed the account number.
3. **Features implemented:** cash deposits/withdrawals restricted to EMPLOYEE/ADMIN; reversal workflow (staff only, mandatory reason, mirror postings, original record untouched, DB-enforced one reversal per transaction, reversal debit still blocked if it would overdraw); refresh tokens with rotation, family-wide revocation on replay, logout; idempotency race now returns the winning transaction.
4. **Files created:** `backend/src/services/tokens.js`, `backend/test/cycle2.test.js`
5. **Files modified:** `backend/src/services/ledger.js`, `backend/src/services/transactions.js`, `backend/src/models/index.js`, `backend/src/routes/auth.js`, `backend/src/routes/accounts.js`, `README.md`, `DEVELOPMENT_LOG.md`
6. **Meaningful new lines:** about 170 source + 49 test
7. **Tests performed:** `npm test` (node:test), 5 new unit tests (cash-role rule, reversal nets to zero, no reversal of reversal, refresh token hashing, refresh classification), plus `node --check` on all source files
8. **Test results:** 15/15 passed. **Not run:** HTTP and MongoDB integration tests (refresh/logout endpoints, reversal endpoint, concurrent idempotency) — npm packages could not be installed (no network), so `node_modules` is absent and the routes were only syntax-checked.
9. **Security:** closed the self-deposit money-creation hole; refresh tokens stored as SHA-256 hashes with TTL index; atomic rotation; replay detection with audit entry; logout revokes the session family.
10. **Performance:** partial unique index on `reverses`; TTL index purges expired refresh tokens.
11. **Remaining issues:** no integration tests yet; staff accounts can only be created directly in the DB; no maker-checker on reversals; no KYC; no frontend.
12. **Next priorities:** integration test suite (Supertest + mongodb-memory-server) once installs work; admin endpoint to create staff + maker-checker for reversals; customer KYC profile; login history and suspicious-login detection; daily transfer limits.

---

## Cycle 3 — 2026-12-04 06:15 IST

1. **Existing condition:** Cycle 2 backend (auth with refresh tokens, accounts, double-entry transfers, staff-only cash postings, reversals, 15 unit tests). No daily limits; staff users could only be created directly in the database.
2. **Problems identified:** **financial-integrity gap** — only a per-transaction limit existed, so a compromised customer session could drain an account through many transfers each under the limit; no API to create EMPLOYEE/ADMIN users (role escalation required DB access, with no audit trail); password policy defined inline in one route.
3. **Features implemented:** per-account daily debit limit (default ₹5,00,000, IST calendar day) enforced atomically inside the transfer's MongoDB transaction (usage stored on the account doc, so concurrent transfers conflict and retry rather than double-spending the allowance); admin-only `POST /api/admin/staff` with audit entry `STAFF_CREATED`; shared password schema.
4. **Files created:** `backend/src/routes/admin.js`, `backend/src/utils/password.js`, `backend/test/cycle3.test.js`
5. **Files modified:** `backend/src/models/index.js`, `backend/src/services/ledger.js`, `backend/src/services/transactions.js`, `backend/src/routes/auth.js`, `backend/src/app.js`, `README.md`, `DEVELOPMENT_LOG.md`
6. **Meaningful new lines:** about 65 source + 25 test
7. **Tests performed:** `npm test` (node:test) with 3 new unit tests (IST day bucketing, accumulation/blocking, reset on new day); `node --check` on every source file
8. **Test results:** 18/18 passed. **Not run:** HTTP/MongoDB integration tests for the admin endpoint and the daily-limit enforcement inside live transactions — npm packages still cannot be installed (no network), so `node_modules` is absent. The admin route and limit wiring are syntax-checked only and should not be considered verified.
9. **Security:** daily debit cap limits loss from a hijacked session; staff creation is restricted to ADMIN and audited; registration still always creates CUSTOMER.
10. **Performance:** daily usage kept on the account document (no aggregation over the transaction history per debit).
11. **Remaining issues:** no integration tests; no endpoint for admins/customers to adjust limits; no bootstrap for the first admin (still DB seed); no maker-checker; no KYC; no frontend.
12. **Next priorities:** integration test suite (Supertest + mongodb-memory-server) once installs work; first-admin seed script; maker-checker for reversals and limit changes; login history and suspicious-login detection; customer KYC profile.

---

## Cycle 4 — 2026-12-04 11:20 IST

1. **Existing condition:** Cycle 3 backend (auth + refresh tokens, accounts, double-entry transfers, daily debit limits, staff-only cash postings, admin staff creation, 18 unit tests). Any single EMPLOYEE could reverse any transaction alone.
2. **Problems identified:** **financial-integrity / insider-risk gap** — reversals move money with no second approval, so one compromised or malicious staff account could reverse legitimate transactions unchecked; no queue to review pending corrections.
3. **Features implemented:** maker-checker for reversals — `ReversalRequest` model (PENDING/APPROVED/REJECTED/FAILED, partial unique index so only one pending request per transaction); reverse endpoint now creates a request (202); list endpoint with status filter + pagination; decision endpoint where a *different* staff member approves (executes the existing atomic reversal) or rejects; atomic claim via conditional `findOneAndUpdate` to stop double decisions; audit entries for every step; failed postings mark the request FAILED.
4. **Files created:** `backend/src/services/approvals.js`, `backend/src/services/makerChecker.js`, `backend/test/cycle4.test.js`
5. **Files modified:** `backend/src/models/index.js`, `backend/src/routes/accounts.js`, `README.md`, `DEVELOPMENT_LOG.md`
6. **Meaningful new lines:** about 115 source + 20 test
7. **Tests performed:** `npm test` (node:test) with 3 new unit tests for the maker-checker rule (different checker allowed, self-approval blocked, decided/missing requests blocked); `node --check` on every source file
8. **Test results:** 21/21 passed. **Not run:** HTTP/MongoDB integration tests for the request/list/decision endpoints and the concurrent-claim behaviour — npm packages still cannot be installed (no network), so `node_modules` is absent. These routes are syntax-checked only and are **not verified**.
9. **Security:** two-person control on reversals; self-approval blocked both in code and in the DB update filter; full audit trail; request IDs validated before querying (no NoSQL injection via path).
10. **Performance:** indexed `status` for the review queue; paginated listing.
11. **Remaining issues:** no integration tests; no first-admin seed script; limit changes not yet under maker-checker; no login history/suspicious-login detection; no KYC; no frontend; approve-then-post is not a single transaction (a crash between claim and posting leaves an APPROVED request without a reversal — needs a reconciler or in-transaction claim).
12. **Next priorities:** integration test suite (Supertest + mongodb-memory-server) once installs work; move the request claim inside the reversal's MongoDB transaction; first-admin seed script; login history + suspicious-login detection; customer KYC profile.

---

## Cycle 5 — 2026-12-04 16:15 IST

1. **Existing condition:** Cycle 4 backend with maker-checker reversals, 21 unit tests. On approval, the request was marked APPROVED in one write and the reversal posted in a separate MongoDB transaction.
2. **Problems identified:** **financial-consistency gap** — a crash or network failure between the claim and the posting left an APPROVED request with no reversal (and blocked a new request); FAILED marking could overwrite state non-conditionally.
3. **Features implemented:** `commit()`/`reverse()` accept an `inTransaction(session)` hook; approval now claims the request *inside* the reversal transaction, so claim + postings + transaction record + audit commit or roll back together. Rejection stays a single conditional update. FAILED is only written while the request is still PENDING. The approval audit entry now records the resulting transaction reference.
4. **Files created:** none
5. **Files modified:** `backend/src/services/transactions.js`, `backend/src/services/approvals.js`, `backend/test/cycle4.test.js`, `README.md`, `DEVELOPMENT_LOG.md`
6. **Meaningful new lines:** about 30 source + 5 test
7. **Tests performed:** `npm test` (node:test), 1 new test that the hook is wired from `reverse` into the transaction; `node --check` on all source files
8. **Test results:** 22/22 passed. **Not run:** MongoDB integration tests for the atomic approve path (rollback on insufficient funds, concurrent checkers) — npm packages still cannot be installed (no network), so `node_modules` is absent. The new approve path is **not verified** against a real database.
9. **Security:** no partially-applied approvals; concurrent checkers race inside the transaction and the loser gets 409.
10. **Performance:** one fewer round-trip on approval.
11. **Remaining issues:** no integration tests; no first-admin seed; limit changes not under maker-checker; no login history/suspicious-login detection; no KYC; no frontend.
12. **Next priorities:** integration test suite (Supertest + mongodb-memory-server) once installs work; first-admin seed script; login history + suspicious-login detection; customer KYC profile; maker-checker for limit changes.

---

## Cycle 6 — 2026-12-04 21:15 IST

1. **Existing condition:** Cycle 5 backend (auth + refresh tokens + lockout, accounts, double-entry transfers, daily limits, maker-checker reversals with in-transaction claim), 22 unit tests.
2. **Problems identified:** **security gap** — no per-user login history (customers can't see where their account was accessed) and no detection of suspicious logins; only aggregate audit entries existed.
3. **Features implemented:** immutable `LoginEvent` model (success, IP, coarse device = browser/OS family, suspicious flag, reasons; indexed by user+time); pure `loginRisk` service scoring each successful login against the last 50 attempts (signals: NEW_IP, NEW_DEVICE, RECENT_FAILURES ≥3 in 1 h; suspicious when ≥2 signals coincide); login writes an event for every attempt, adds a `SUSPICIOUS_LOGIN` audit entry and returns `suspicious` in the response; `GET /api/auth/login-history` (paginated, own events only).
4. **Files created:** `backend/src/services/loginRisk.js`, `backend/test/cycle6.test.js`
5. **Files modified:** `backend/src/models/index.js`, `backend/src/routes/auth.js`, `README.md`, `DEVELOPMENT_LOG.md`
6. **Meaningful new lines:** about 75 source + 40 test
7. **Tests performed:** `npm test` (node:test), 4 new unit tests (device parsing, first login, single-signal vs multi-signal, failure window); `node --check` on all source files
8. **Test results:** 26/26 passed. **Not run:** HTTP/MongoDB integration tests for the login flow and `/login-history` — npm packages still cannot be installed (no network; `node_modules` absent). The route wiring is syntax-checked only and **not verified**.
9. **Security:** per-user access trail visible to the customer; suspicious logins audited for staff review; history endpoint scoped to the authenticated user; events immutable.
10. **Performance:** compound index `{user, createdAt}`; history lookup capped at 50 lean docs per login.
11. **Remaining issues:** suspicious logins are flagged but not stepped-up (no MFA/OTP yet) and no notification is sent; `req.ip` needs `trust proxy` configured behind a load balancer; no integration tests; no first-admin seed; no KYC; no frontend.
12. **Next priorities:** integration test suite once installs work; TOTP MFA with step-up on suspicious login; `trust proxy` config; first-admin seed script; customer KYC profile.

---

## Cycle 7 — 2026-12-05 02:20 IST

1. **Existing condition:** Cycle 6 backend with login history and suspicious-login flagging, 26 unit tests. No second factor; `trust proxy` hardcoded to 1.
2. **Problems identified:** **security** — password was the only factor; hardcoded `trust proxy 1` lets a client spoof `req.ip` via `X-Forwarded-For` when the app is not behind a proxy, which undermines rate limiting, lockout audit and suspicious-login IP signals.
3. **Features implemented:** TOTP MFA (`services/totp.js`, RFC 6238 SHA-1/6 digits/30 s, no new dependency): `POST /api/auth/mfa/setup` (pending secret + otpauth URI), `/mfa/enable` (confirm with code), `/mfa/disable` (password + code, revokes all sessions); login requires `otp` once enabled (`401 MFA_REQUIRED` without counting a failure; wrong code counts toward lockout); used time-steps stored atomically (`mfaLastStep`) to block replay; secrets sealed with AES-256-GCM under `MFA_ENC_KEY`; MFA enable/disable audited. `TRUST_PROXY` env (default 0).
4. **Files created:** `backend/src/services/totp.js`, `backend/test/cycle7.test.js`
5. **Files modified:** `backend/src/routes/auth.js`, `backend/src/models/index.js`, `backend/src/config/env.js`, `backend/src/app.js`, `backend/.env.example`, `README.md`, `DEVELOPMENT_LOG.md`
6. **Meaningful new lines:** about 140 source + 55 test
7. **Tests performed:** `npm test` (node:test); 6 new unit tests (base32, RFC 6238 vectors, drift window, replay rejection, AES-GCM seal/open + tamper detection + missing key, otpauth URI); `node --check` on all source files
8. **Test results:** 32/32 passed. **Not run:** HTTP/MongoDB integration tests for the MFA routes and MFA login flow — npm packages still cannot be installed (no network; `node_modules` absent). Route wiring is syntax-checked only and **not verified**.
9. **Security:** second factor available; OTP replay blocked; secrets encrypted at rest and never selected by default; disabling MFA needs both factors and kills sessions; client IP no longer spoofable by default.
10. **Performance:** none significant (one extra conditional update per OTP login).
11. **Remaining issues:** no recovery codes (losing the device needs admin help, and no admin reset endpoint exists yet); suspicious logins still not forced into step-up for non-MFA users; no notifications; no integration tests; no first-admin seed; no KYC; no frontend.
12. **Next priorities:** integration test suite once installs work; MFA recovery codes + audited admin MFA reset (maker-checker); first-admin seed script; customer KYC profile; notifications on suspicious login.

---

## Cycle 8 — 2026-12-05 06:20 IST

1. **Existing condition:** Cycle 7 backend with TOTP MFA (replay-protected, encrypted secrets), login history, suspicious-login flagging; 32 unit tests. No MFA recovery path.
2. **Problems identified:** **security/availability** — a customer who loses their authenticator device is permanently locked out (no recovery codes and no admin reset).
3. **Features implemented:** MFA recovery codes: 10 single-use codes (format `XXXXX-XXXXX`, ambiguity-free alphabet, ~50 bits each) generated by `crypto.randomInt` on `/mfa/enable` and returned exactly once; only SHA-256 hashes stored (`mfaRecoveryHashes`, `select: false`); login accepts `recoveryCode` instead of `otp`, burned atomically via conditional `$pull` (concurrent reuse fails); response reports `recoveryCodesLeft`; use is audited (`MFA_RECOVERY_CODE_USED`); `POST /api/auth/mfa/recovery-codes` regenerates (requires a current TOTP code; audited); disabling MFA clears codes. Wrong recovery codes count toward lockout like wrong OTPs.
4. **Files created:** `backend/src/services/recoveryCodes.js`, `backend/test/cycle8.test.js`
5. **Files modified:** `backend/src/routes/auth.js`, `backend/src/models/index.js`, `README.md`, `DEVELOPMENT_LOG.md`
6. **Meaningful new lines:** about 65 source + 40 test
7. **Tests performed:** `npm test` (node:test); 3 new tests (generation/uniqueness/format/hash, normalization + malformed/injection-shaped input rejection, route wiring); `node --check` on all source files
8. **Test results:** 35/35 passed. **Not run:** HTTP/MongoDB integration tests for recovery-code login and regeneration — npm packages still cannot be installed (no network; `node_modules` absent). Route behaviour is syntax/wiring-checked only and **not verified** against a database.
9. **Security:** device-loss recovery without weakening MFA; codes never stored in plaintext; single-use enforced atomically; input normalized to a strict alphabet before any DB query (no operator injection); all uses audited.
10. **Performance:** negligible (one conditional update per recovery login).
11. **Remaining issues:** no audited admin MFA reset (maker-checker); suspicious logins not forced into step-up for non-MFA users; no notifications; no integration tests; no first-admin seed; no KYC; no frontend.
12. **Next priorities:** integration test suite once installs work; admin MFA reset under maker-checker; first-admin seed script; customer KYC profile; notifications on suspicious login / recovery-code use.

---

## Cycle 9 — 2026-12-05 11:15 IST

1. **Existing condition:** Cycle 8 backend (auth with TOTP MFA + recovery codes, login history, double-entry ledger, reversals under maker-checker, daily limits); 35 unit tests. No way to create the first ADMIN — `/api/admin/staff` itself requires an admin, so a fresh deployment could only be bootstrapped by hand-editing the database.
2. **Problems identified:** **security/operations** — bootstrapping required manual DB writes (unaudited, unhashed-password risk, invites hardcoded credentials).
3. **Features implemented:** `npm run seed:admin` — creates the first ADMIN from `BMS_ADMIN_EMAIL` / `BMS_ADMIN_PASSWORD` / optional `BMS_ADMIN_NAME` env vars; validates email and password strength server-side (same policy as the API) without echoing the password in errors; bcrypt cost 12; atomic `findOneAndUpdate({role:'ADMIN'}, {$setOnInsert}, {upsert})` so it never overwrites or duplicates an existing admin; audited as `ADMIN_SEEDED`.
4. **Files created:** `backend/src/services/seedAdmin.js`, `backend/src/scripts/seedAdmin.js`, `backend/test/cycle9.test.js`
5. **Files modified:** `backend/package.json` (script only, no new deps), `README.md`, `DEVELOPMENT_LOG.md`
6. **Meaningful new lines:** about 55 source + 45 test
7. **Tests performed:** `npm test` (node:test); 4 new tests (env parsing/normalization, invalid-input rejection without password leakage, password policy incl. injection-shaped values, script wiring); `node --check` on all source files
8. **Test results:** 39/39 passed. **Not run:** executing the seed script against MongoDB — npm packages still cannot be installed (no network; `node_modules` absent), so DB behaviour is **not verified**.
9. **Security:** removes the need for manual DB edits; no hardcoded credentials; idempotent and non-overwriting; audited.
10. **Performance:** n/a (one-off script).
11. **Remaining issues:** two concurrent seed runs could in theory each upsert (no unique index on role) — acceptable for a manual one-off but noted; no audited admin MFA reset; no notifications; no integration tests; no KYC; no frontend.
12. **Next priorities:** integration test suite once installs work; admin MFA reset under maker-checker; customer KYC profile; notifications on suspicious login / recovery-code use; force step-up for suspicious non-MFA logins.

---

## Cycle 10 — 2026-12-05 16:15 IST

1. **Existing condition:** Cycle 9 backend (TOTP MFA + recovery codes, login history, double-entry ledger, reversals under maker-checker, first-admin seed); 39 unit tests. A user who lost both authenticator and recovery codes had no supported recovery path.
2. **Problems identified:** **security/operations** — MFA recovery required direct DB edits (unaudited, single-person, no control against an admin silently stripping someone's MFA).
3. **Features implemented:** maker-checker MFA reset: `MfaResetRequest` model (one PENDING per user via partial unique index); admin maker requests with a reason (cannot target self; target must have MFA); a different admin who is also not the target approves/rejects; claim + MFA clear + refresh-token revocation run in one MongoDB transaction with an atomic conditional claim (`status:PENDING, maker≠checker, target≠checker`); all steps audited (`MFA_RESET_REQUESTED/APPROVED/REJECTED`); paginated listing; ObjectId params validated.
4. **Files created:** `backend/src/services/mfaReset.js`, `backend/test/cycle10.test.js`
5. **Files modified:** `backend/src/models/index.js`, `backend/src/services/makerChecker.js`, `backend/src/routes/admin.js`, `README.md`, `DEVELOPMENT_LOG.md`
6. **Meaningful new lines:** about 115 source + 35 test
7. **Tests performed:** `npm test` (node:test); 3 new tests (decision rule allow/deny incl. SELF_TARGET, route/service wiring and guards); `node --check` on all source files
8. **Test results:** 42/42 passed. **Not run:** HTTP/MongoDB integration tests for the reset routes and transaction — npm packages still cannot be installed (no network; `node_modules` absent). DB behaviour is **not verified**.
9. **Security:** two-person control over MFA removal; no self-reset; sessions revoked on reset; full audit trail; no DB hand edits needed.
10. **Performance:** indexed status + partial unique index; negligible.
11. **Remaining issues:** after reset the user logs in with password only until re-enrolling (no forced re-enrollment flag yet); no notification to the user on reset; seed race on concurrent runs; no integration tests; no KYC; no frontend.
12. **Next priorities:** integration test suite once installs work; notify user on MFA reset / suspicious login / recovery-code use; force MFA re-enrollment after reset; customer KYC profile; step-up for suspicious non-MFA logins.

---

## Cycle 11 — 2026-12-05 21:15 IST

1. **Existing condition:** Cycle 10 backend (TOTP MFA + recovery codes, maker-checker MFA reset, login history + suspicious-login detection, double-entry ledger, reversals, first-admin seed); 42 unit tests. Security events were audited but the affected user was never told.
2. **Problems identified:** **security** — users had no way to learn of a suspicious sign-in, recovery-code use, or an admin-performed MFA reset on their account (account-takeover goes unnoticed); no notifications module at all.
3. **Features implemented:** in-app notifications: `Notification` model (typed enum, indexed by user/createdAt and user/readAt); `notify()` service with fixed server-side templates (unknown types rejected, message capped at 300 chars); triggers on `SUSPICIOUS_LOGIN`, `MFA_RECOVERY_CODE_USED`, `MFA_ENABLED`, `MFA_DISABLED`, `MFA_RESET_APPROVED` (the last written inside the reset transaction; others best-effort so they never block login); routes `GET /api/notifications` (paginated, `unread` filter, unread count), `POST /:id/read` (owner-scoped filter, ObjectId validated), `POST /read-all`.
4. **Files created:** `backend/src/services/notifications.js`, `backend/src/routes/notifications.js`, `backend/test/cycle11.test.js`
5. **Files modified:** `backend/src/models/index.js`, `backend/src/app.js`, `backend/src/routes/auth.js`, `backend/src/services/mfaReset.js`, `README.md`, `DEVELOPMENT_LOG.md`
6. **Meaningful new lines:** about 90 source + 40 test
7. **Tests performed:** `npm test` (node:test); 3 new tests (template building/unknown-type rejection/length cap, model-enum ↔ template consistency and owner-scoped route wiring, trigger wiring incl. transactional MFA-reset notification); `node --check` on all source files
8. **Test results:** 45/45 passed. **Not run:** HTTP/MongoDB integration tests for the notification routes and triggers — npm packages still cannot be installed (no network; `node_modules` absent). DB behaviour is **not verified**.
9. **Security:** users are alerted to possible account takeover; no user-controlled notification text (no stored-XSS vector); IDOR prevented by including `user` in every query filter; invalid ids rejected before querying.
10. **Performance:** compound indexes for listing and unread count; count and page fetched in parallel.
11. **Remaining issues:** no email/SMS/Socket.IO delivery; no notification retention/TTL; no forced MFA re-enrollment after reset; seed race on concurrent runs; no integration tests; no KYC; no frontend.
12. **Next priorities:** integration test suite once installs work; force MFA re-enrollment after reset; customer KYC profile; transaction notifications (debit/credit alerts) reusing this module; step-up for suspicious non-MFA logins.

---

## Cycle 12 — 2026-12-06 02:10 IST

1. **Existing condition:** Cycle 11 backend (TOTP MFA + recovery codes, maker-checker MFA reset, login history + suspicious-login detection, in-app notifications, double-entry ledger, reversals, first-admin seed); 45 unit tests.
2. **Problems identified:** **security** — after an approved admin MFA reset the account fell back to password-only access indefinitely; anyone holding the password (the likely reason MFA was protecting it) got full access, including money movement.
3. **Features implemented:** forced MFA re-enrollment: `User.mfaReenrollRequired` set inside the reset transaction; access tokens for such users carry `scope: 'mfa_enroll'`; `authenticate` rejects that scope with `403 MFA_REENROLL_REQUIRED`; new `authenticateForEnrollment` accepts it and is used only on `/mfa/setup` and `/mfa/enable`; enabling MFA clears the flag and tells the client to refresh for a full token. Login response exposes `mfaReenrollRequired`.
4. **Files created:** `backend/test/cycle12.test.js`
5. **Files modified:** `backend/src/middleware/auth.js`, `backend/src/models/index.js`, `backend/src/services/mfaReset.js`, `backend/src/routes/auth.js`, `README.md`, `DEVELOPMENT_LOG.md`
6. **Meaningful new lines:** about 20 source + 60 test
7. **Tests performed:** `npm test` (node:test); 3 new tests — two execute the real auth middleware (with `jsonwebtoken`/`dotenv` stubbed) for restricted, full-scope and invalid tokens; one checks reset/route/model wiring; `node --check` on all source files
8. **Test results:** 48/48 passed. **Not run:** HTTP/MongoDB integration tests (login → restricted token → enroll → refresh) — npm packages still cannot be installed (no network; `node_modules` absent). DB behaviour is **not verified**.
9. **Security:** reset accounts cannot transact or read data until a new second factor is enrolled; restriction is enforced centrally in the default middleware, so new routes are restricted by default (fail-closed).
10. **Performance:** none (one extra boolean claim check).
11. **Remaining issues:** restricted token stays restricted until expiry/refresh (by design); no email/SMS/Socket.IO delivery; no notification retention; seed race on concurrent runs; no integration tests; no KYC; no frontend.
12. **Next priorities:** integration test suite once installs work; customer KYC profile; debit/credit transaction notifications; step-up for suspicious non-MFA logins; notification retention/TTL.

---

## Cycle 13 — 2026-12-06 06:20 IST

1. **Existing condition:** Cycle 12 backend (TOTP MFA + recovery codes, maker-checker MFA reset, forced re-enrollment, login history + suspicious-login detection, in-app security notifications, double-entry ledger, reversals); 48 unit tests.
2. **Problems identified:** **financial integrity / fraud visibility** — customers were never told when money left or entered their accounts (including staff cash postings and reversals), so unauthorised debits could go unnoticed.
3. **Features implemented:** debit/credit alerts: `postingAlerts()` builds one `ACCOUNT_DEBITED`/`ACCOUNT_CREDITED` notification per customer-account posting (cash account skipped, account number masked, amount kept as a minor-unit string, formatted only for display); `applyPostings` returns account→owner map; alerts are inserted inside the same ledger transaction as the postings and audit log.
4. **Files created:** `backend/test/cycle13.test.js`
5. **Files modified:** `backend/src/services/notifications.js`, `backend/src/services/transactions.js`, `backend/src/models/index.js`, `README.md`, `DEVELOPMENT_LOG.md`
6. **Meaningful new lines:** about 20 source + 35 test
7. **Tests performed:** `npm test` (node:test); 2 new tests (alert building with an 18-digit BigInt amount, masking, cash skip, string meta; transactional wiring + model enum); `node --check` on all source files
8. **Test results:** 50/50 passed. **Not run:** HTTP/MongoDB integration tests (transfer → alerts for both owners; rollback → no alerts) — npm packages still cannot be installed (no network; `node_modules` absent). DB behaviour is **not verified**.
9. **Security:** customers are alerted to every movement on their accounts; no full account numbers in notification text; alerts cannot exist for transactions that did not commit.
10. **Performance:** one extra bulk insert per transaction inside the existing session.
11. **Remaining issues:** joint accounts would alert only the primary owner (joint holders not modelled); no email/SMS/Socket.IO delivery; no notification retention/TTL; seed race on concurrent runs; no integration tests; no KYC; no frontend.
12. **Next priorities:** integration test suite once installs work; customer KYC profile; step-up for suspicious non-MFA logins; notification retention/TTL; account statements.

## Cycle 14 — 2026-12-06 11:15 IST

1. **Existing condition:** Cycle 13 backend (MFA, maker-checker, login risk, in-app security + debit/credit alerts, double-entry ledger, reversals); 50 unit tests.
2. **Problems identified:** **missing essential banking feature** — no account statement: customers could only page through raw history with no opening/closing balance, running balance, totals, date range or export.
3. **Features implemented:** `GET /api/accounts/:number/statement?from&to[&format=csv]` (owner or staff; customers get 404 for others' accounts). Asia/Kolkata calendar-day ranges with strict date validation (≤366 days); balances derived backwards from the authoritative current balance using only postings since `from` (BigInt, minor units, no floats); per-entry running balance, debit/credit totals; 1000-entry cap (422 → narrow range); CSV export with spreadsheet formula-injection neutralisation and proper quoting.
4. **Files created:** `backend/src/services/statements.js`, `backend/test/cycle14.test.js`
5. **Files modified:** `backend/src/routes/accounts.js`, `README.md`, `DEVELOPMENT_LOG.md`
6. **Meaningful new lines:** about 85 source + 45 test
7. **Tests performed:** `npm test` (node:test); 3 new tests (IST boundaries + invalid/oversized/reversed ranges; opening/closing/running balances with an 18-digit amount and post-range transactions; size cap and CSV injection/quoting); `node --check` on all source files
8. **Test results:** 53/53 passed. **Not run:** HTTP/MongoDB integration tests for the route (ownership 404, query against real data) — npm packages cannot be installed (no network; `node_modules` absent). Route/DB behaviour is **not verified**.
9. **Security:** ownership check reused; strict query validation (string-cast, regex) prevents NoSQL operator injection; CSV formula injection blocked; bounded result size.
10. **Performance:** uses existing `{postings.account, createdAt}` index; reads only history since `from`; `.lean()` documents. Very old `from` on busy accounts reads all later postings (bounded by the 366-day window plus time since `to`).
11. **Remaining issues:** statement is not snapshotted/signed (it is computed on read); no PDF; no KYC; no joint accounts; no email/SMS/Socket.IO; no notification TTL; no integration tests; no frontend.
12. **Next priorities:** integration test suite once installs work; customer KYC profile; step-up for suspicious non-MFA logins; notification retention/TTL; statement period closing snapshots.
