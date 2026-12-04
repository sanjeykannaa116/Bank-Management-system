# Project Status

**Phase:** Core gameplay and Ultimate Team done plus Manager Career. Last session: 5 (2026-12-04).
**Run:** open `fc27/index.html` in a browser. No server or build needed.

## Architecture
| File | Responsibility |
|---|---|
| `js/data.js` | Formations, 12 fictional teams in 2 leagues, stadiums, seeded 192-player database, lineup picker |
| `js/engine.js` | Match engine: physics, movement, AI, goalkeepers, rules, stats (DOM-free, runs in Node for tests) |
| `js/ut.js` | Ultimate Team: cards, special cards (TOTW, Icons), club, squad builder, chemistry, packs, transfer market, UT matches |
| `js/tour.js` | Tournament mode (groups/knockouts, tables, CPU result model, trophies) and penalty shootout |
| `js/career.js` | Manager Career: seasons, objectives, board, table, transfers, contracts, training, development, promotion/relegation |
| `js/storage.js` | Save/load with validation, backup and recovery |
| `js/ui.js` | Screens, navigation, input (keyboard/mouse/touch), canvas rendering, HUD, match flow |
| `css/style.css` | UI styling, animations, responsive/touch layout |

## Implemented
Main menu, Kick Off mode, full match engine, AI, goalkeeper AI, match rules (ends swap at half-time, free-kick walls), statistics, player database browser, profile, settings, saves, match rewards.
Ultimate Team: cards (bronze/silver/gold/rare), starter club, squad builder with 7 formations, subs, reserves, chemistry, team rating, packs with reveal and duplicates (incl. TOTW and Icon packs), quick sell, UT matches.
Transfer market: search, position/rating/club/nation/price filters, buy, transfer-list with sale chances after matches, 5% tax, history. Special cards: weekly Team of the Week, 10 Icons.
Tournaments: Champions Cup (groups + semis + final) and Knockout Cup, tables, results, rewards, trophy cabinet, saved progress. Penalty shootout (in tournaments and standalone).

Career Mode (manager): any club, league seasons with fixtures/table, board objectives and confidence, transfers, contracts, focused training and player development/ageing, team selection, promotion/relegation, history and titles.

## Partially implemented
- Career: manager career only (no player career, no domestic cup, transfers always open, no CPU-to-CPU transfers).
- Club management / player profile: read-only database browser only.
- Economy: coins from matches, packs, quick sell and transfer market. No daily rewards, objectives or achievements yet.

## Not started (shown as "Planned" in the menu, not clickable features)
Player Career, Training drills, objectives, achievements, backend/MySQL.

## Known issues / limitations
- CPU-vs-CPU tournament fixtures use a rating-based result model, not the full engine (for speed).
- Shootout is a separate 2D goal view, not played on the match pitch; in-match penalties still use the engine.
- Corners (~1 per match) and penalties are still rarer than in real football; AI does not cross.
- A human-controlled set piece waits until the player passes/shoots (by design).
- Offside only on passes. Wall players don't jump.
- The player database has 192 players + specials, so packs still repeat over time (duplicates quick-sold).
- Transfer-list asking price is entered with a browser prompt (works on desktop and mobile, but plain).
- Not yet verified on real mobile devices or non-Chromium browsers.
- Career CPU-vs-CPU fixtures use the rating-based result model.
