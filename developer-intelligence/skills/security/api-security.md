---
name: API Security
category: security
description: Input validation, rate limiting, headers, CORS and secrets handling for HTTP APIs.
tags: [api-security, security, validation, rate-limit, cors, helmet, express, api]
related: [authorization, secure-authentication]
confidence: high
last_verified: 2026-12-03
---

# API Security
**Versions / compatibility:** Express + `helmet`, `express-rate-limit`, `zod`.

## Purpose
Reduce the attack surface of a public or internal HTTP API.

## When to use
Every API.

## Technical concepts
OWASP API Top 10, schema validation, least privilege, and defence in depth.

## Recommended architecture
Edge (TLS, WAF) → app middleware (helmet, CORS allow-list, rate limit, body size limit) → schema validation per route → authz → handler.

## Implementation patterns
```js
app.use(helmet());
app.use(cors({ origin: process.env.WEB_ORIGIN, credentials: true }));
app.use(express.json({ limit: "100kb" }));
app.use("/api/auth", rateLimit({ windowMs: 15 * 60e3, limit: 20 }));
const Transfer = z.object({ to: z.string().length(24), amount: z.number().int().positive().max(1_000_000_00) });
app.post("/api/transfers", auth, (req, res, next) => {
  const r = Transfer.safeParse(req.body);
  if (!r.success) return res.status(400).json({ error: r.error.flatten() });
  next();
}, createTransfer);
```

## Best practices
Allow-list fields (prevents mass assignment). Use generic error messages for clients and detailed logs for operators. Run `npm audit` in CI.

## Security considerations
Use NoSQL injection guards. Reject `$`-prefixed keys or validate types strictly. Never log tokens or full card/account numbers.

## Performance considerations
Validate early to reject bad requests cheaply. A shared store (Redis) is needed for rate limiting across instances.

## Common mistakes
`cors({ origin: "*" , credentials: true })`; returning stack traces; trusting `req.body.userId`.

## Testing methods
Send fuzzed and malformed payloads, test rate-limit thresholds, and run an OWASP ZAP baseline scan in CI.

## Related skills
authorization, secure-authentication

## Official documentation
- https://owasp.org/API-Security/
- https://expressjs.com/en/advanced/best-practice-security.html

## GitHub references
- **[caddyserver/caddy](https://github.com/caddyserver/caddy)** — Fast and extensible multi-platform HTTP/1-2-3 web server with automatic HTTPS <!-- repo:caddyserver/caddy -->
  - Meta: Go, license Apache-2.0, ★79,909; seen 2026-12-03; topics: acme, automatic-https, caddy, caddyfile, go, golang
  - Status: unverified lead — review before relying on it.
- **[usestrix/strix](https://github.com/usestrix/strix)** — Open-source AI penetration testing tool to find and fix your app’s vulnerabilities. <!-- repo:usestrix/strix -->
  - Meta: Python, license Apache-2.0, ★78,901; seen 2026-12-03; topics: agents, ai-hacking, ai-penetration-testing, ai-pentesting, ai-security, artificial-intelligence
  - Status: unverified lead — review before relying on it.
- **[projectdiscovery/nuclei](https://github.com/projectdiscovery/nuclei)** — Nuclei is a fast, customizable vulnerability scanner powered by the global security community and built on a simple YAML-based DSL, enabling collaboration to tackle trending vulnerabilities on the int <!-- repo:projectdiscovery/nuclei -->
  - Meta: Go, license MIT, ★33,541; seen 2026-12-03; topics: attack-surface, cve-scanner, dast, hacktoberfest, nuclei-engine, security
  - Status: unverified lead — review before relying on it.
- **[KeygraphHQ/shannon](https://github.com/KeygraphHQ/shannon)** — Shannon is an AI pentester for web applications and APIs. It analyzes your source code, identifies attack vectors, and executes real exploits to prove vulnerabilities before they reach production. <!-- repo:KeygraphHQ/shannon -->
  - Meta: TypeScript, license AGPL-3.0, ★52,629; seen 2026-12-03; topics: ai-penetration-testing, ai-security, api-security, appsec, ci-cd, cybersecurity
  - Status: unverified lead — review before relying on it.
- **[x64dbg/x64dbg](https://github.com/x64dbg/x64dbg)** — An open-source user mode debugger for Windows. Optimized for reverse engineering and malware analysis. <!-- repo:x64dbg/x64dbg -->
  - Meta: C++, license NOASSERTION, ★50,483; seen 2026-12-03; topics: binary-analysis, ctf, cybersecurity, debugger, debugging, disassembler
  - Status: unverified lead — review before relying on it.
- **[mitmproxy/mitmproxy](https://github.com/mitmproxy/mitmproxy)** — An interactive TLS-capable intercepting HTTP proxy for penetration testers and software developers. <!-- repo:mitmproxy/mitmproxy -->
  - Meta: Python, license MIT, ★47,310; seen 2026-12-03; topics: debugging, http, http2, man-in-the-middle, mitmproxy, proxy
  - Status: unverified lead — review before relying on it.
- **[GyulyVGC/sniffnet](https://github.com/GyulyVGC/sniffnet)** — Comfortably monitor your network traffic 🕵️‍♂️ <!-- repo:GyulyVGC/sniffnet -->
  - Meta: Rust, license Apache-2.0, ★43,483; seen 2026-12-03; topics: app, application, cybersecurity, gui, iced, ip-geolocation
  - Status: unverified lead — review before relying on it.
- **[lissy93/web-check](https://github.com/lissy93/web-check)** — 🕵️‍♂️ All-in-one OSINT tool for analysing any website <!-- repo:lissy93/web-check -->
  - Meta: TypeScript, license MIT, ★35,722; seen 2026-12-03; topics: osint, privacy, security, security-tools, sysadmin
  - Status: unverified lead — review before relying on it.
- **[nginx/nginx](https://github.com/nginx/nginx)** — The official NGINX Open Source repository. <!-- repo:nginx/nginx -->
  - Meta: C, license BSD-2-Clause, ★34,335; seen 2026-12-03; topics: content-cache, http, http2, http3, https, load-balancer
  - Status: unverified lead — review before relying on it.
- **[OWASP/CheatSheetSeries](https://github.com/OWASP/CheatSheetSeries)** — The OWASP Cheat Sheet Series was created to provide a concise collection of high value information on specific application security topics. <!-- repo:OWASP/CheatSheetSeries -->
  - Meta: JavaScript, license CC-BY-SA-4.0, ★34,310; seen 2026-12-03; topics: application-security, appsec, best-practices, cheatsheets, code, owasp
  - Status: unverified lead — review before relying on it.
- **[Developer-Y/cs-video-courses](https://github.com/Developer-Y/cs-video-courses)** — List of Computer Science courses with video lectures. <!-- repo:Developer-Y/cs-video-courses -->
  - Meta: ★85,116; seen 2026-12-03; topics: algorithms, bioinformatics, computational-biology, computational-physics, computer-architecture, computer-science
  - Status: unverified lead — review before relying on it.
- **[BaaRai/ARTEX](https://github.com/BaaRai/ARTEX)** — ARTEX: AI autonomous penetration testing system. Self-hosted, model-agnostic, evidence-backed findings. Community continuation of Autumn-27/ARTEX, AGPL-3.0. <!-- repo:BaaRai/ARTEX -->
  - Meta: Go, license AGPL-3.0, ★32,089; seen 2026-12-05; topics: ai, ai-agents, artex, autonomous-agents, bug-bounty, docker
  - Status: unverified lead — review before relying on it.
- **[swisskyrepo/PayloadsAllTheThings](https://github.com/swisskyrepo/PayloadsAllTheThings)** — A list of useful payloads and bypass for Web Application Security and Pentest/CTF <!-- repo:swisskyrepo/PayloadsAllTheThings -->
  - Meta: Python, license MIT, ★83,233; seen 2026-12-06; topics: bounty, bugbounty, bypass, cheatsheet, enumeration, hacking
  - Status: unverified lead — review before relying on it.
