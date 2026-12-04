# Project Status

**Phase:** Core gameplay done; Ultimate Team in progress (roadmap steps 1–12 done, 16 done, 13/17 partial). Last session: 2 (2026-12-04).
**Run:** open `fc27/index.html` in a browser. No server or build needed.

## Architecture
| File | Responsibility |
|---|---|
| `js/data.js` | Formations, fictional teams, stadiums, seeded player database, lineup picker |
| `js/engine.js` | Match engine: physics, movement, AI, goalkeepers, rules, stats (DOM-free, runs in Node for tests) |
| `js/ut.js` | Ultimate Team: cards, club, squad builder, chemistry, packs, UT matches |
| `js/storage.js` | Save/load with validation, backup and recovery |
| `js/ui.js` | Screens, navigation, input (keyboard/mouse/touch), canvas rendering, HUD, match flow |
| `css/style.css` | UI styling, animations, responsive/touch layout |

## Implemented
Main menu, Kick Off mode, full match engine, AI, goalkeeper AI, match rules (ends swap at half-time, free-kick walls), statistics, player database browser, profile, settings, saves, match rewards.
Ultimate Team: cards (bronze/silver/gold/rare), starter club, squad builder with 7 formations, subs, reserves, chemistry, team rating, packs with reveal and duplicates, quick sell, UT matches.

## Partially implemented
- Club management / player profile: read-only database browser only.
- Economy: coins from matches, spent on packs; duplicates and quick sells give coins. No transfer market yet.
- Card types: no Team of the Week, legend or special-event cards beyond the rare variant.

## Not started (shown as "Planned" in the menu, not clickable features)
Career Mode, Tournaments, Training, Transfer Market, penalty shootout, objectives, achievements, backend/MySQL.

## Known issues / limitations
- Corners and penalties occur rarely in AI play.
- A human-controlled set piece waits until the player passes/shoots (by design).
- Offside only on passes. Wall players don't jump.
- The player database has 128 players, so packs soon repeat (duplicates quick-sold).
- Not yet verified on real mobile devices or non-Chromium browsers.
