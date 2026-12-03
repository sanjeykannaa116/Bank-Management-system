---
name: Secure Authentication
category: security
description: Password hashing, session/JWT handling, refresh rotation and MFA for web and API apps.
tags: [authentication, auth, jwt, session, password, mfa, login, bank, fintech]
related: [authorization, api-security]
confidence: high
last_verified: 2026-12-03
---

# Secure Authentication
**Versions / compatibility:** Node 20+, `argon2` or `bcrypt`, `jose` for JWT. Same ideas apply in any stack.

## Purpose
Verify identity without leaking credentials or tokens.

## When to use
Any app that has user accounts. It is mandatory for financial apps.

## Technical concepts
Memory-hard password hashing (Argon2id), short-lived access tokens, rotating refresh tokens, httpOnly cookies, and MFA (TOTP/WebAuthn).

## Recommended architecture
Use an auth service/module that issues a 10–15 minute access token plus a refresh token stored server-side (hashed) and sent as a `Secure; HttpOnly; SameSite=Strict` cookie. Rotate the refresh token on every use. If an old token is reused, revoke the whole token family.

## Implementation patterns
```js
import argon2 from "argon2";
export const hash = (pw) => argon2.hash(pw, { type: argon2.argon2id });
export const verify = (h, pw) => argon2.verify(h, pw);
```
```js
// constant response for unknown user vs bad password (prevents user enumeration)
if (!user || !(await verify(user.hash, pw))) return res.status(401).json({ error: "Invalid credentials" });
```

## Best practices
- Rate-limit login and lock out progressively. Log failed attempts.
- Require re-authentication for sensitive actions (transfers, changing email or password).
- Keep secrets in env or a secrets manager, never in git.

## Security considerations
Don't store tokens in localStorage if XSS is possible. Use CSRF protection with cookie auth. Pin the JWT `alg` and validate `iss`, `aud` and `exp`.

## Performance considerations
Argon2 is slow by design. Tune memory and time costs to about 100–250 ms per hash on production hardware.

## Common mistakes
`alg: none` accepted; long-lived JWTs with no revocation; distinct error messages for "no such user".

## Testing methods
Unit-test hashing and verification. Integration-test lockout, refresh rotation and reuse detection. Run e2e login and logout.

## Related skills
authorization, api-security

## Official documentation
- https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html
- https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html
- https://datatracker.ietf.org/doc/html/rfc8725 (JWT BCP)

## GitHub references
