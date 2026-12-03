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
