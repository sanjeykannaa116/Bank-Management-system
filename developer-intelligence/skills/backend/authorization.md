---
name: Authorization (RBAC / ownership)
category: backend
description: Role- and ownership-based access control enforced server-side on every request.
tags: [authorization, rbac, roles, permissions, access-control, multi-tenancy, bank]
related: [secure-authentication, api-security]
confidence: high
last_verified: 2026-12-03
---

# Authorization
**Versions / compatibility:** Framework-agnostic. Examples use Express 4/5.

## Purpose
Ensure each user can only act on resources they are allowed to.

## When to use
Whenever there is more than one user, role or tenant.

## Technical concepts
RBAC (roles → permissions), object-level checks (BOLA/IDOR), and deny-by-default.

## Recommended architecture
A central `can(user, action, resource)` policy. Route middleware checks the permission, and the data layer always scopes queries by owner or tenant.

## Implementation patterns
```js
const PERMS = { customer: ["account:read:own", "transfer:create:own"], teller: ["account:read:any"], admin: ["*"] };
export const requirePerm = (p) => (req, res, next) =>
  (PERMS[req.user.role] || []).some((x) => x === "*" || x === p) ? next() : res.sendStatus(403);
// object-level: scope the query, don't fetch-then-check
const acct = await Account.findOne({ _id: req.params.id, owner: req.user.id });
if (!acct) return res.sendStatus(404);
```

## Best practices
Deny by default. Check on the server, never only in the UI. Log every authz denial. Keep the role list small.

## Security considerations
OWASP API1 (BOLA) is the top API risk. Test with two users against each other's IDs.

## Performance considerations
Cache role→permission maps. Index `owner`/`tenantId` fields.

## Common mistakes
Trusting a `role` sent by the client; checking the role but not ownership; admin routes left unprotected.

## Testing methods
Run a permission matrix test per route: for each role, call each route and assert the expected status (200/403/404).

## Related skills
secure-authentication, api-security

## Official documentation
- https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html
- https://owasp.org/API-Security/editions/2023/en/0xa1-broken-object-level-authorization/

## GitHub references
- **[hasura/graphql-engine](https://github.com/hasura/graphql-engine)** — Blazing fast, instant realtime GraphQL APIs on all your data with fine grained access control, also trigger webhooks on database events. <!-- repo:hasura/graphql-engine -->
  - Meta: TypeScript, license Apache-2.0, ★32,125; seen 2026-12-03; topics: access-control, api, automatic-api, bigquery, graphql, graphql-api
  - Status: unverified lead — review before relying on it.
