---
name: React Application Architecture
category: frontend
description: Structuring React apps — routing, server state, forms, error boundaries.
tags: [react, frontend, vite, typescript, state-management, forms, mern, dashboard]
related: [accessibility, api-security]
confidence: medium
last_verified: 2026-12-03
---

# React
**Versions / compatibility:** React 18/19, Vite, React Router 6+, TanStack Query 5.

## Purpose
Build maintainable, fast single-page interfaces.

## When to use
Interactive web UIs, dashboards and the "R" in MERN.

## Technical concepts
Feature folders, server state vs UI state, controlled forms with schema validation, suspense/error boundaries.

## Recommended architecture
`src/features/<feature>/{api,components,hooks}`. Server state lives in TanStack Query; local UI state lives in component state or a small store. Share one API client that handles auth refresh.

## Implementation patterns
```tsx
const { data, isPending, error } = useQuery({ queryKey: ["accounts"], queryFn: api.accounts });
if (isPending) return <Skeleton rows={3} />;
if (error) return <ErrorState onRetry={() => refetch()} />;
if (!data.length) return <EmptyState action="Open an account" />;
```

## Best practices
Show loading, empty and error states for every async view. Use `react-hook-form` + `zod` and share schemas with the backend where possible.

## Security considerations
Never use `dangerouslySetInnerHTML` with user data. Hiding UI isn't authorization, so the server must still check.

## Performance considerations
Route-level code splitting. Memoise only after profiling. Virtualise long transaction lists.

## Common mistakes
Fetching in `useEffect` without cancellation; storing server data in global state; no error boundary.

## Testing methods
Vitest + Testing Library for components, MSW for API mocks, Playwright for e2e.

## Related skills
accessibility, api-security

## Official documentation
- https://react.dev
- https://tanstack.com/query/latest

## GitHub references
- **[storybookjs/storybook](https://github.com/storybookjs/storybook)** — Storybook is the industry standard workshop for building, documenting, and testing UI components in isolation <!-- repo:storybookjs/storybook -->
  - Meta: TypeScript, license MIT, ★91,870; seen 2026-12-03; topics: angular, components, design-systems, documentation, html, javascript
  - Status: unverified lead — review before relying on it.
- **[shadcn-ui/ui](https://github.com/shadcn-ui/ui)** — Composable, accessible components with thoughtful defaults. Build your own component library with code you can customize, extend, and make your own. <!-- repo:shadcn-ui/ui -->
  - Meta: TypeScript, license MIT, ★129,887; seen 2026-12-03; topics: ai, base-ui, components, gen-ui, generative-ai, generative-ui
  - Status: unverified lead — review before relying on it.
- **[react/react](https://github.com/react/react)** — The library for web and native user interfaces. <!-- repo:react/react -->
  - Meta: JavaScript, license MIT, ★252,707; seen 2026-12-03; topics: declarative, frontend, javascript, library, react, ui
  - Status: unverified lead — review before relying on it.
- **[vercel/next.js](https://github.com/vercel/next.js)** — The React Framework <!-- repo:vercel/next.js -->
  - Meta: JavaScript, license MIT, ★143,943; seen 2026-12-03; topics: blog, browser, compiler, components, hybrid, nextjs
  - Status: unverified lead — review before relying on it.
- **[morluto/rea](https://github.com/morluto/rea)** — Reverse engineer anything with agents, from app behavior down to native binaries. <!-- repo:morluto/rea -->
  - Meta: TypeScript, license MIT, ★488,305; seen 2026-12-03; topics: agent-skills, ai, android, claude-code, cli, cpp
  - Status: unverified lead — review before relying on it.
- **[freeCodeCamp/freeCodeCamp](https://github.com/freeCodeCamp/freeCodeCamp)** — freeCodeCamp.org's open-source codebase and curriculum. Learn math, programming, and computer science for free. <!-- repo:freeCodeCamp/freeCodeCamp -->
  - Meta: TypeScript, license BSD-3-Clause, ★459,904; seen 2026-12-03; topics: careers, certification, community, curriculum, d3, education
  - Status: unverified lead — review before relying on it.
- **[NativeScript/NativeScript](https://github.com/NativeScript/NativeScript)** — ⚡ Write Native with TypeScript ✨ Best of all worlds (TypeScript, Swift, Objective C, Kotlin, Java, Dart). Use what you love ❤️ Angular, React, Solid, Svelte, Vue with: iOS (UIKit, SwiftUI), Android (V <!-- repo:NativeScript/NativeScript -->
  - Meta: TypeScript, license MIT, ★25,709; seen 2026-12-03; topics: android, angular, cross-platform, flutter, ios, java
  - Status: unverified lead — review before relying on it.
- **[oven-sh/bun](https://github.com/oven-sh/bun)** — Incredibly fast JavaScript runtime, bundler, test runner, and package manager – all in one <!-- repo:oven-sh/bun -->
  - Meta: Rust, license NOASSERTION, ★97,200; seen 2026-12-03; topics: bun, bundler, javascript, javascriptcore, jsx, nodejs
  - Status: unverified lead — review before relying on it.
- **[remotion-dev/remotion](https://github.com/remotion-dev/remotion)** — 🎥      Make videos programmatically with React <!-- repo:remotion-dev/remotion -->
  - Meta: TypeScript, license NOASSERTION, ★77,441; seen 2026-12-03; topics: javascript, react, video
  - Status: unverified lead — review before relying on it.
- **[meta/docusaurus](https://github.com/meta/docusaurus)** — Easy to maintain open source documentation websites. <!-- repo:meta/docusaurus -->
  - Meta: TypeScript, license MIT, ★66,842; seen 2026-12-03; topics: documentation, hacktoberfest, javascript, open-source, react, website
  - Status: unverified lead — review before relying on it.
- **[ruvnet/RuView](https://github.com/ruvnet/RuView)** — π RuView turns commodity WiFi signals into real-time spatial intelligence, vital sign monitoring, and presence detection — all without a single pixel of video. <!-- repo:ruvnet/RuView -->
  - Meta: Rust, license MIT, ★105,965; seen 2026-12-03; topics: claude, claude-code, esp32, firmware, home-assistant, home-automation
  - Status: unverified lead — review before relying on it.
- **[ant-design/ant-design](https://github.com/ant-design/ant-design)** — An enterprise-class UI design language and React UI library <!-- repo:ant-design/ant-design -->
  - Meta: TypeScript, license MIT, ★100,473; seen 2026-12-03; topics: ant-design, antd, design-systems, react, typescript, ui-kit
  - Status: unverified lead — review before relying on it.
- **[nextlevelbuilder/ui-ux-pro-max-skill](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill)** — An AI skill that provides design intelligence for building professional UI/UX across multiple platforms. <!-- repo:nextlevelbuilder/ui-ux-pro-max-skill -->
  - Meta: Python, license MIT, ★158,108; seen 2026-12-03; topics: ai-skills, antigravity, claude, claude-code, codex, command-line
  - Status: unverified lead — review before relying on it.
- **[immich-app/immich](https://github.com/immich-app/immich)** — High performance self-hosted photo and video management solution. <!-- repo:immich-app/immich -->
  - Meta: TypeScript, license AGPL-3.0, ★120,796; seen 2026-12-03; topics: backup-tool, flutter, google-photos, google-photos-alternative, javascript, mobile-app
  - Status: unverified lead — review before relying on it.
- **[openclaw/openclaw](https://github.com/openclaw/openclaw)** — The AI that really does things. Any OS. Any Platform. The lobster way. 🦞  <!-- repo:openclaw/openclaw -->
  - Meta: TypeScript, license MIT, ★395,616; seen 2026-12-03; topics: ai, assistant, crustacean, molty, openclaw, own-your-data
  - Status: unverified lead — review before relying on it.
- **[The-Vibe-Company/quivr](https://github.com/The-Vibe-Company/quivr)** — An open-source engine that turns continuous content streams into search and monitoring. Durable ingestion, hybrid search, alerts, and plugins for formats, models and business rules. <!-- repo:The-Vibe-Company/quivr -->
  - Meta: Go, license MIT, ★39,665; seen 2026-12-03; topics: ai, api, chatbot, chatgpt, database, docker
  - Status: unverified lead — review before relying on it.
- **[apache/superset](https://github.com/apache/superset)** — Apache Superset is a Data Visualization and Data Exploration Platform <!-- repo:apache/superset -->
  - Meta: Python, license Apache-2.0, ★75,782; seen 2026-12-03; topics: analytics, apache, apache-superset, asf, bi, business-analytics
  - Status: unverified lead — review before relying on it.
- **[deepseek-ai/deepseek-harness](https://github.com/deepseek-ai/deepseek-harness)** — DeepSeek Harness: Everything is a Plugin. <!-- repo:deepseek-ai/deepseek-harness -->
  - Meta: TypeScript, license MIT, ★290,562; seen 2026-12-03; topics: ai-agents, cordis, dsh, dsh-plugin
  - Status: unverified lead — review before relying on it.
- **[trpc/trpc](https://github.com/trpc/trpc)** — 🧙‍♀️  Move Fast and Break Nothing. End-to-end typesafe APIs made easy.  <!-- repo:trpc/trpc -->
  - Meta: TypeScript, license MIT, ★40,996; seen 2026-12-03; topics: api, next, nextjs, prisma, react, typescript
  - Status: unverified lead — review before relying on it.
- **[Wangdev0/ebti](https://github.com/Wangdev0/ebti)** — Open-source market event engine. Solana, Robinhood Chain, and file imports become one record: who, action, asset, time, and a proof you can recompute. <!-- repo:Wangdev0/ebti -->
  - Meta: TypeScript, license MIT, ★1,159; seen 2026-12-03; topics: blockchain, cli, cryptocurrency, defi, ethereum, market-data
  - Status: unverified lead — review before relying on it.
- **[antfu/img-auto-parallax](https://github.com/antfu/img-auto-parallax)** — An <img> drop-in WebComponent that brings any photo to life with depth and parallax effects, right on the device. <!-- repo:antfu/img-auto-parallax -->
  - Meta: TypeScript, license MIT, ★823; seen 2026-12-03; topics: depth-estimation, photo-gallery, vgpu, webcomponents, webgl, webgpu
  - Status: unverified lead — review before relying on it.
