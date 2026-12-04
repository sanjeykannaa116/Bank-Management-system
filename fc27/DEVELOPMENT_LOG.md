# Development Log

## Session 1 — 2026-12-03 (branch `fc27-december-2026`)
- **Start / end:** 2026-12-03, single working session (well under six hours; no six-hour runtime claimed).
- **New source-code lines:** 1,489 / 3,000 (index.html 150, css 134, data.js 111, engine.js 668, storage.js 54, ui.js 372).

### Implemented
- Browser app (no build step, open `index.html`): loading → title → main menu with animated tiles, keyboard arrow/Enter/Esc navigation and touch.
- Match engine (`js/engine.js`): 11v11 top-down; acceleration/deceleration, sprint, stamina, turning, separation; ball velocity, friction, gravity, bounce, posts and crossbar.
- Controls: move, sprint, short pass, through ball, lob, power shot (hold), skill move, shield, standing and sliding tackle, player switching. Keyboard, mouse (click-to-pass, right-hold to shoot) and touch joystick + context buttons.
- AI: formation shape that shifts with the ball, pressing (nearest player), cover (second nearest), marking, attacking runs that stay onside, pass/through/lob selection by progress, openness and passing lanes, shooting decisions, dribbling with avoidance, clearances. Difficulty scales reaction, accuracy, tackling and speed.
- Goalkeepers: positioning on the ball–goal line, shot detection, diving, catch vs parry, rushing loose balls in the box, distribution.
- Rules: goals, assists, fouls, yellow/red (2nd yellow), free kicks, penalties, corners, throw-ins, goal kicks, offside on passes, kick-offs, half-time, full-time.
- Stats: possession, shots, on target, pass accuracy, tackles, interceptions, fouls, corners, saves, offsides, assists, cards.
- Kick Off: home/away team, stadium, difficulty, length, formation (7 formations), watch CPU vs CPU; post-match stats and coin rewards.
- Player database: 8 fictional clubs, 128 original players with unique IDs, full attributes, potential, foot, height/weight, contract; browser screen with player card.
- Save system: localStorage with validation, defaults merge, last-good backup and recovery; profile, coins, W/D/L record, match history, settings.

### Testing performed
- Headless Node simulations of 10 full AI-vs-AI matches: no exceptions/NaN; typical 0–5 goals, 5–15 shots per side, 65–80% pass accuracy.
- Headless Chrome (Playwright): every menu screen, locked-tile message, kick-off setup, full keyboard-played match through half-time and full-time, post-match screen, reward saved after reload, corrupted save recovered from backup, mobile landscape touch layout. Zero console errors.
- Not yet tested on a physical phone or in Safari/Firefox.

### Remaining / next session priorities
1. Gameplay feel: human-controlled tuning (pass assist strength, shot aim), corners are rare, sides don't swap at half-time.
2. Ultimate Team: cards from the database, squad screen with chemistry, formations, swapping, saving.
3. Pack opening + transfer market economy.
4. Penalty shootout / training drills.

## Session 2 — 2026-12-04 (branch `fc27-december-2026`)
- **Start / end:** 2026-12-04, single scheduled working session (no six-hour runtime claimed).
- **New / replaced source-code lines:** 384 / 3,000 (git diff --numstat added lines: css 72, index.html 32, engine.js 34, storage.js 2, ui.js 19, ut.js 225).

### Implemented
- **Teams change ends at half-time** (engine `side()`/`teamAt()`; goals, boxes, corners, goal kicks, penalties, AI shape all follow the swap).
- **Free-kick walls:** 2–5 defenders form a wall 9.15 m away on the ball–goal line for free kicks 12–32 m from goal; the wall holds until the kick is taken.
- **Bug fix:** a half could never end while the human player held a set piece (clock kept running past 45'/90'). The half now ends on time.
- **Ultimate Team** (new `js/ut.js`, menu tile unlocked):
  - Cards built from the player database: bronze/silver/gold tiers, rare variants, every card shows all six stats, position, club and nation.
  - Starter club of 21 cards on first visit; club screen with quick sell (with a minimum of 18 cards kept, squad players protected).
  - Squad builder: all 7 formations, 11 starters + 7 subs + reserves, tap-to-swap between pitch, bench and reserves, position filters and sorting, auto build.
  - Chemistry (club and nation links, position fit, 0–3 per player, 33 max) and team rating; out-of-position players flagged. Chemistry and position fit change player attributes in UT matches.
  - Store: Bronze, Silver, Gold, Premium Gold and Rare Event packs with guaranteed pulls, flip-reveal animation, duplicate detection (auto quick-sold), pack history.
  - UT matches with your squad vs a random CPU club; extra 300 coins for a win; UT record saved.
- Match flow refactored to take a match config (`startMatch(cfg)`), so other modes can reuse it; history entries record their mode.

### Testing performed
- Headless Node: 24 full AI-vs-AI matches (90 s and 180 s halves) with half-time swap, walls counted, no NaN/exceptions; goals scored in both halves for both teams (swap works); goals and shots in line with session 1.
- Playwright in /usr/bin/google-chrome: all menu screens, UT starter grant, pitch↔bench swap, pitch↔reserve swap, formation change, auto build, Silver pack purchase + reveal + coins/duplicates, quick sell, a full UT match to post-match (half-time overlay, ends swapped, reward + UT record), a full Kick Off match (regression), save persisted across reload, mobile 390×844 layout without horizontal overflow. Zero console errors.
- Found and fixed during testing: card backs blocked the Continue button after a pack reveal.

### Next session priorities
1. Transfer market (search, filters, buy/sell listings with an original price model).
2. Tournament mode (groups + knockouts) and penalty shootouts.
3. Gameplay: corners are still rare in AI play; human pass assist/shot aim tuning.

### fc27-main
Updated by fast-forward from `fc27-december-2026` after all tests passed.
