---
name: Accessibility (WCAG 2.2 AA)
category: ui-ux
description: Practical accessibility rules for web UIs — semantics, focus, contrast, forms.
tags: [accessibility, a11y, wcag, ui, forms, responsive-design, premium-ui-design]
related: [react]
confidence: high
last_verified: 2026-12-03
---

# Accessibility
**Versions / compatibility:** WCAG 2.2 Level AA.

## Purpose
Make interfaces usable by everyone, including keyboard and screen-reader users.

## When to use
Every visual interface.

## Technical concepts
Semantic HTML, accessible names, focus management, contrast (4.5:1 for text), target size (24×24 px minimum), reduced motion.

## Recommended architecture
Build accessible primitives once (Button, Dialog, Field) and compose them. Prefer headless libraries with tested ARIA behaviour.

## Implementation patterns
```html
<label for="amt">Amount (₹)</label>
<input id="amt" inputmode="decimal" aria-describedby="amt-err" aria-invalid="true">
<p id="amt-err" role="alert">Amount exceeds available balance</p>
```
```css
@media (prefers-reduced-motion: reduce) { * { animation: none !important; transition: none !important; } }
```

## Best practices
Use visible focus rings, one `h1` per page, and a logical heading order. Errors should be announced and tied to fields. Never rely on colour alone (e.g. red/green balances also need a sign or icon).

## Security considerations
Session-timeout warnings must be announced and extendable (WCAG 2.2.1).

## Performance considerations
Semantic HTML is lighter than ARIA-heavy div soup.

## Common mistakes
Clickable `div`s; placeholder used as label; focus lost after closing a modal.

## Testing methods
axe-core in unit and e2e tests (`@axe-core/playwright`), keyboard-only walkthrough, VoiceOver/NVDA spot checks.

## Related skills
react

## Official documentation
- https://www.w3.org/TR/WCAG22/
- https://www.w3.org/WAI/ARIA/apg/

## GitHub references
- **[mui/material-ui](https://github.com/mui/material-ui)** — Material UI: Comprehensive React component library that implements Google's Material Design. Free forever. <!-- repo:mui/material-ui -->
  - Meta: JavaScript, license MIT, ★99,438; seen 2026-12-03; topics: design-system, material-design, material-ui, react, react-components
  - Status: unverified lead — review before relying on it.
- **[markmead/hyperui](https://github.com/markmead/hyperui)** — Free Tailwind CSS v4 components for your next project, designed to enhance your web development with the latest features and styles 🚀 <!-- repo:markmead/hyperui -->
  - Meta: TypeScript, license MIT, ★12,290; seen 2026-12-03; topics: accessibility, components, css, design-system, frontend, html
  - Status: unverified lead — review before relying on it.
- **[chakra-ui/chakra-ui](https://github.com/chakra-ui/chakra-ui)** — Chakra UI is a component system for building SaaS products with speed ⚡️ <!-- repo:chakra-ui/chakra-ui -->
  - Meta: TypeScript, license MIT, ★40,773; seen 2026-12-03; topics: a11y, accessible, ark-ui, chakra-ui, component, css-in-js
  - Status: unverified lead — review before relying on it.
- **[themesberg/flowbite](https://github.com/themesberg/flowbite)** — Open-source UI component library and front-end development framework based on Tailwind CSS <!-- repo:themesberg/flowbite -->
  - Meta: HTML, license MIT, ★9,408; seen 2026-12-03; topics: components, css, design-system, eslint, figma, flowbite
  - Status: unverified lead — review before relying on it.
- **[onlook-dev/onlook](https://github.com/onlook-dev/onlook)** — The Developer Tool for Designers • An Open-Source AI-First Design tool • Visually build, style, and edit your code with AI • World's best, top-most agent recommended #1 Developer tool for Designers an <!-- repo:onlook-dev/onlook -->
  - Meta: TypeScript, license Apache-2.0, ★28,151; seen 2026-12-03; topics: ai, astryx, claude-code, codex, cursor, design
  - Status: unverified lead — review before relying on it.
- **[mui/base-ui](https://github.com/mui/base-ui)** — Unstyled UI components for building accessible web apps and design systems. From the creators of Radix, Floating UI, and Material UI. <!-- repo:mui/base-ui -->
  - Meta: TypeScript, license MIT, ★11,566; seen 2026-12-03; topics: accessibility, base-ui, components, design-system, react, react-components
  - Status: unverified lead — review before relying on it.
- **[grommet/grommet](https://github.com/grommet/grommet)** — a react-based framework that provides accessibility, modularity, responsiveness, and theming in a tidy package <!-- repo:grommet/grommet -->
  - Meta: JavaScript, license Apache-2.0, ★8,352; seen 2026-12-03; topics: a11y, babel, design-system, grommet, javascript, react
  - Status: unverified lead — review before relying on it.
- **[DouyinFE/semi-design](https://github.com/DouyinFE/semi-design)** — 🚀A modern, comprehensive, flexible design system and React UI library, AI-friendly built-in.🎨Provide 3000+ Design Tokens, easy to build your design system. Make Semi Design to Any Design.🧑🏻‍💻 Design t <!-- repo:DouyinFE/semi-design -->
  - Meta: TypeScript, license NOASSERTION, ★10,512; seen 2026-12-03; topics: ai-friendly, code2design, dark-mode, design-system, design2code, designops
  - Status: unverified lead — review before relying on it.
- **[mocasus/unprompted](https://github.com/mocasus/unprompted)** — Art-directed web design engine & anti-slop filter for AI coding agents: 6 WCAG archetypes, Tailwind v4 & shadcn exporters, 25-rule CLI gate + auto-fixer, and 5-tool MCP server. <!-- repo:mocasus/unprompted -->
  - Meta: JavaScript, license MIT, ★569; seen 2026-12-04; topics: accessibility, agent-skills, ai-agents, anti-slop, antigravity, claude-code
  - Status: unverified lead — review before relying on it.
- **[DEEIX-AI/cpui](https://github.com/DEEIX-AI/cpui)** — Native desktop apps in Rust, rendered on the CPU. <!-- repo:DEEIX-AI/cpui -->
  - Meta: Rust, license Apache-2.0, ★547; seen 2026-12-04; topics: cpui, framework, gui, icons, immediate-mode, rust
  - Status: unverified lead — review before relying on it.
