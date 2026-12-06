# Project Status

**Phase:** Core gameplay, Ultimate Team, careers, tournaments, training drills, objectives and achievements done. AI crosses and headers, human pass assist/header steering, crossing drill and custom tournaments added; Player Career has playable cup ties, sub appearances, contract talks and drill XP. Last session: 11 (2026-12-06).
**Run:** open `fc27/index.html` in a browser. No server or build needed.

## Architecture
| File | Responsibility |
|---|---|
| `js/data.js` | Formations, 12 fictional teams in 2 leagues, stadiums, seeded 192-player database, lineup picker |
| `js/engine.js` | Match engine: physics, movement, AI, goalkeepers, rules, stats (DOM-free, runs in Node for tests) |
| `js/ut.js` | Ultimate Team: cards, special cards (TOTW, Icons), club, squad builder, chemistry, packs, transfer market, UT matches |
| `js/tour.js` | Tournament mode (groups/knockouts, tables, CPU result model, trophies) and penalty shootout |
| `js/career.js` | Career mode chooser, Manager Career: seasons, objectives, board, table, Federation Cup, transfers, contracts, training, development, promotion/relegation |
| `js/pcareer.js` | Player Career: player creation, selection, locked-control matches, ratings, drills, growth, transfer offers |
| `js/drills.js` | Training drills on the real engine (reduced-cast Match, rep reset, scoring, stars); DOM-free, Node-testable |
| `js/progress.js` | Daily/weekly objectives, daily login streak reward, 14 achievements; hooks every recorded match; DOM-free |
| `js/training.js` | Training Ground and Objectives screens |
| `js/storage.js` | Save/load with validation, backup and recovery |
| `js/ui.js` | Screens, navigation, input (keyboard/mouse/touch), canvas rendering, HUD, match flow |
| `css/style.css` | UI styling, animations, responsive/touch layout |

## Implemented
Main menu, Kick Off mode, full match engine, AI (incl. crosses, box runs, headers), goalkeeper AI, match rules (ends swap at half-time, free-kick walls), statistics, player database browser, profile, settings, saves, match rewards.
Ultimate Team: cards (bronze/silver/gold/rare), starter club, squad builder with 7 formations, subs, reserves, chemistry, team rating, packs with reveal and duplicates (incl. TOTW and Icon packs), quick sell, UT matches.
Transfer market: search, position/rating/club/nation/price filters, buy, transfer-list with sale chances after matches, 5% tax, history. Special cards: weekly Team of the Week, 10 Icons.
Tournaments: Champions Cup (groups + semis + final) and Knockout Cup, custom tournaments (pick the 7 opponents, optional name), tables, results, rewards, trophy cabinet, saved progress. Penalty shootout (in tournaments and standalone).

Career Mode (manager): any club, league seasons with fixtures/table, board objectives and confidence, transfers, contracts, focused training and player development/ageing, team selection, promotion/relegation, history and titles. Federation Cup (8-club knockout between league matchdays).
Training: 7 drills (shooting, dribbling, passing, crossing, defending, free kicks, penalties) played on the match engine, best scores, 1–3 stars, coins for new stars.
Objectives: 3 daily + 3 weekly objectives (rotating by date), claimable coin rewards, daily login reward with 7-day streak, 14 achievements with coin rewards.
Player Career: create a player, win selection, control only him in matches (engine `lockIdx`), playable Federation Cup ties, substitute appearances (simulated), contract talks, match ratings, form, weekly drills plus Training Ground drill XP, growth, season history, transfer offers.

## Partially implemented
- Career: transfers always open, no CPU-to-CPU transfers. Player Career: substitute appearances are simulated only (cannot play a match from the bench).
- Club management / player profile: read-only database browser only.
- Economy: coins from matches, packs, quick sell, transfer market, drills, objectives, login and achievements.
- Goalkeeper practice: no human-controlled keeper (keepers are AI in all modes).

## Not started (shown as "Planned" in the menu, not clickable features)
Backend/MySQL cloud saves.

## Known issues / limitations
- CPU-vs-CPU tournament fixtures use a rating-based result model, not the full engine (for speed).
- Shootout is a separate 2D goal view, not played on the match pitch; in-match penalties still use the engine.
- Corners (~1.5 per match) and penalties are still rarer than in real football; human headers can be steered with the stick (automatic without input).
- A human-controlled set piece waits until the player passes/shoots (by design).
- Offside only on passes. Wall players don't jump.
- The player database has 192 players + specials, so packs still repeat over time (duplicates quick-sold).
- Transfer-list asking price is entered with a browser prompt (works on desktop and mobile, but plain).
- Not yet verified on real mobile devices or non-Chromium browsers.
- Career CPU-vs-CPU fixtures use the rating-based result model.
- Drills: idle players in free-kick/penalty drills wait for the shot (by design, like set pieces in matches). Offside is disabled inside drills.
