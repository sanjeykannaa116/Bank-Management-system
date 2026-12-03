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
