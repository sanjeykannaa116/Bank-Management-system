# Project Status

**Phase:** Core gameplay (roadmap steps 1–10 done in first version; 13 partially).
**Run:** open `fc27/index.html` in a browser. No server or build needed.

## Architecture
| File | Responsibility |
|---|---|
| `js/data.js` | Formations, fictional teams, stadiums, seeded player database, lineup picker |
| `js/engine.js` | Match engine: physics, movement, AI, goalkeepers, rules, stats (DOM-free, runs in Node for tests) |
| `js/storage.js` | Save/load with validation, backup and recovery |
| `js/ui.js` | Screens, navigation, input (keyboard/mouse/touch), canvas rendering, HUD, match flow |
| `css/style.css` | UI styling, animations, responsive/touch layout |

## Implemented
Main menu, Kick Off mode, full match engine, AI, goalkeeper AI, match rules, statistics, player database browser, profile, settings, saves, match rewards.

## Partially implemented
- Club management / player profile: read-only database browser only.
- Economy: coins from matches only (nothing to spend them on yet).

## Not started (shown as "Planned" in the menu, not clickable features)
Ultimate Team, Career Mode, Tournaments, Training, Transfer Market, packs, objectives, achievements, backend/MySQL.

## Known issues / limitations
- Teams do not swap ends at half-time.
- Corners and penalties occur rarely in AI play.
- A human-controlled set piece waits until the player passes/shoots (by design).
- Free kicks have no wall; offside only on passes.
- Not yet verified on real mobile devices or non-Chromium browsers.
