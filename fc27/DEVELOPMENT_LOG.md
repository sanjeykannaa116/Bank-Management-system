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

## Session 3 — 2026-12-04 (branch `fc27-december-2026`)
- **Start / end:** 2026-12-04, single scheduled working session (no six-hour runtime claimed).
- **New / replaced source-code lines:** 197 / 3,000 (git diff --numstat added lines: ut.js 151, index.html 14, css 12, data.js 8, engine.js 8, storage.js 2, ui.js 2).

### Implemented
- **Transfer Market** (Ultimate Team "Transfers" tab; the main-menu Transfer Market tile is now unlocked and opens it):
  - Search by name; filters for position (group or exact), rating range, club, nation and max price; reset; "New listings" reshuffles the market.
  - Original price model: card value x6 with a daily ±12% swing per card, rounded to market steps; special cards are priced higher.
  - Buy: coins deducted, card added to club, bought listing removed.
  - Sell: "Transfer list" in the Club tab with an asking price (half to double the market value). Each match finished afterwards gives one buyer chance (higher price = lower chance); 5% tax on sale; listings expire after 5 matches. Listed cards are locked out of the squad, reserves and quick sell. Transfer history saved.
- **Special cards:** weekly Team of the Week (11 cards, +4 rating/stats, black-gold design, new set each week) and 10 original fictional Icons (88–92, cream design, +2 chemistry bonus). Both appear in the market and in two new packs: Team of the Week Pack (12,000) and Icon Pack (40,000).
- **Player database grown** from 128 to 192 players: a second league (Coastal League) with 4 new clubs, all playable in Kick Off. Existing player ids and stats are unchanged.
- **Corners now happen:** some goalkeeper parries are tipped round the post, some blocked shots deflect behind and some pressured clearances are sliced out.
- **Bug fix:** Auto build could put a transfer-listed card in the XI, which then blocked "Play UT match".
- Save migration: session-2 saves get the new market fields automatically.

### Testing performed
- Headless Node: 16 full AI-vs-AI matches (150 s halves, all three difficulties, all 12 clubs incl. the new league): no NaN/exceptions, all finished, no own goals; avg 1.9 goals, 8.6 shots, 0.9 corners per match (was 0 corners in the same simulation before the change). 192 unique player ids.
- Playwright in /usr/bin/google-chrome: all menu screens, market tile, filters (position+rating, club=Icons), buying an Icon, TOTW pack reveal, transfer listing, listed card hidden from reserves, auto build, full UT match through half-time to post-match, listing resolved after the match (sold, coins credited), full Kick Off match (regression), save persisted across reload, session-2 save migration, 390 px mobile market without horizontal overflow. Zero console errors.

### Next session priorities
1. Tournament mode (groups + knockouts) and penalty shootouts.
2. Corners are still below real-football levels (~1/match): add AI crosses from wide areas and headers.
3. Human pass assist / shot aim tuning.

### fc27-main
Updated by fast-forward from `fc27-december-2026` after all tests passed.

## Session 4 — 2026-12-04 (branch `fc27-december-2026`)
- **Start / end:** 2026-12-04, single scheduled working session (no six-hour runtime claimed).
- **New / replaced source-code lines:** 324 / 3,000 (git diff --numstat added lines: tour.js 263, css 35, index.html 19, ui.js 5 (3 replaced), storage.js 1 — counted before the final docs commit).

### Implemented
- **Tournament mode** (new `js/tour.js`, main-menu tile unlocked):
  - Two formats: *Champions Cup* (8 teams, 2 groups of 4, top two to semi-finals, final) and *Knockout Cup* (quarter-finals, semi-finals, final). Pick your team, difficulty and match length.
  - Hub shows the next fixture, live group tables (points, GD, goals, rating tiebreak; qualifiers marked) and all results per round.
  - Your fixtures are played as full engine matches (or simulated); other fixtures use a rating-based Poisson result model. If you are knocked out you can simulate the remaining rounds.
  - Knockout draws go to a penalty shootout (playable after your match; auto-resolved for CPU fixtures).
  - Rewards: 250 per group win, 100 per draw, 600 per knockout win, title bonus 5,000 × difficulty multiplier. Trophy cabinet saved. Progress saved after every result and survives reloads; abandon/new tournament supported.
- **Penalty shootout:** interactive goal with 6 target zones and an oscillating power bar (too much power on a high shot goes over, very hard side shots can go wide); when the CPU shoots you choose the dive. Taker order by shooting ability, keeper rating matters, 5 kicks with early finish, then sudden death. Available standalone from the main menu (uses the Kick Off teams) and inside tournaments.
- Post-match screen button is now context-aware ("Tournament hub" / "Penalty shootout" / "Rematch").
- Save: new `tour` and `trophies` fields; older saves migrate automatically.

### Testing performed
- Headless Node: 8 full AI-vs-AI engine matches (120 s halves, three difficulties): all finished, no NaN; avg 1.5 goals / 7.0 shots (engine unchanged this session — regression check).
- In-page logic check: 300 simulated tournaments (both formats, all 12 clubs): every one produced a champion with the correct fixture count (15 / 7) and no unplayed fixtures.
- Playwright in /usr/bin/google-chrome: menu screens, tournament setup, a full Knockout Cup quarter-final played through half-time to post-match (ended 0-0 → penalty shootout played to completion via zone clicks and the power bar → result recorded, next round generated), remaining rounds simulated to a champion, Champions Cup group stage with tables, tournament state persisted across reload, standalone shootout, Kick Off full match (regression, button reads "Rematch"), UT full match (regression), 390 px mobile tournament and shootout screens without horizontal overflow. Zero console errors.
- Found and fixed during testing: the shootout pitch strip overflowed horizontally on 390 px screens.

### Next session priorities
1. Career mode (league table, fixtures, season objectives, transfers, contracts, development).
2. Gameplay: AI crosses from wide areas + headers (corners still ~1/match), human pass assist / shot aim tuning.
3. Training drills (penalty practice can reuse the shootout module), objectives, achievements.

### fc27-main
Updated by fast-forward from `fc27-december-2026` after all tests passed.

## Session 5 — 2026-12-04 (branch `fc27-december-2026`)
- **Start / end:** 2026-12-04, single scheduled working session (no six-hour runtime claimed).
- **New / replaced source-code lines:** 295 / 3,000 (git diff --numstat added lines: career.js 277, css 10, index.html 6, ui.js 1 replaced, storage.js 1 replaced).

### Implemented
- **Manager Career** (new `js/career.js`, main-menu tile unlocked):
  - Pick any of the 12 clubs; play your club's league as a double round-robin (Premier Circuit 14 matchdays, Coastal League 6).
  - Board objective set from your squad's rating rank (win league / top 3 / top half / avoid relegation / promotion), live "currently Nth" tracking, board confidence that moves with results and the season outcome.
  - League table, full fixture list, news feed, season history, titles (also added to the global trophy cabinet with a 10,000-coin bonus).
  - Promotion/relegation: bottom Premier club swaps with Coastal champion every season (other league simulated).
  - Transfers: buy from any CPU club (they keep ≥13 players), sell your players (85 % of value), budget from prize money and results; bought players leave the CPU squads.
  - Contracts: years and weekly wage, renew (+2 yrs, signing bonus, +10 % wage); expired contracts leave at season end while the squad stays ≥16.
  - Training & development: up to 3 players on focused training; XP from appearances and training, faster for ≤23; end-of-season growth for youngsters and decline for 31+. Appearances and goals tracked.
  - Team selection: formation picker, auto best XI from available players, Rest toggle.
  - Matches play through the full engine (or simulate); the post-match button returns to the Career hub.
- Save: new `career` field; older saves migrate automatically.

### Testing performed
- Headless Node: 9 full AI-vs-AI engine matches (120 s halves, three difficulties): all finished, no NaN; avg 2.7 goals, 8.2 shots (engine unchanged — regression check).
- Playwright in /usr/bin/google-chrome: all main menu tiles, career setup, every career tab, buy (squad 16→17, budget charged), train/rest/renew, sell, a full career match through the engine to the post-match screen and back to the hub (matchday advanced), rest of season simulated → season 2 with history record and new fixtures, career persisted across reload, 390 px mobile without horizontal overflow, in-page logic check: 12 careers × 60 matchdays (≥4 seasons) with valid league membership, squad ≥16 and finite ratings. Zero console errors.
- Found and fixed during testing: CPU squads have exactly 16 players, so the market was empty; CPU clubs now sell down to 13.

### Next session priorities
1. Player Career (create a player, play as one player, growth) and a domestic cup in career.
2. Training drills (penalty practice via the shootout module), daily/weekly objectives, achievements.
3. Gameplay: AI crosses + headers (corners still rare), pass assist/shot aim tuning, custom tournaments.

### fc27-main
Updated by fast-forward from `fc27-december-2026` after all tests passed.

## Session 6 — 2026-12-05 (branch `fc27-december-2026`)
- **Start / end:** 2026-12-05, single scheduled working session (no six-hour runtime claimed).
- **New / replaced source-code lines:** 234 / 3,000 (git diff --numstat added lines: pcareer.js 160, career.js 54 (10 replaced), css 9, engine.js 7 (3 replaced), ui.js 2 replaced, storage.js 1 replaced, index.html 1).

### Implemented
- **Player Career** (new `js/pcareer.js`): create a player (name, position, nation, starting club, difficulty, length). Starts at 18 years, 62 OVR, 90 potential.
  - Selection: the manager picks the best XI; you start if you're within 4 OVR of the weakest player in your position group, otherwise you're on the bench (matchday simulated, small XP).
  - Matches through the full engine with **control locked to your player** (new engine option `lockIdx`; switching and auto-switch disabled for that match, teammates are AI). Or simulate with a probabilistic goal/assist model.
  - Match ratings (goals, assists, result), form (last 5), season stats, XP from ratings → OVR growth, weekly attribute drill (+1 every two matchdays), ageing via the shared career season logic.
  - Season history; end-of-season **transfer offers** from stronger clubs when you averaged ≥ 6.8 over ≥ 3 apps; accepting moves you and rebuilds the season at the new club.
  - Built on the manager-career league engine (fixtures, table, promotion/relegation, cup).
- **Federation Cup** (domestic cup) in Manager Career: 8 clubs (you + the 7 strongest), quarter-final / semi-final / final played before league matchdays at ¼, ½ and ¾ of the season; draws go to penalties. Your ties are playable or simulated; CPU ties auto-resolved. Winning gives a trophy, +€8M budget, board +10, 5,000 coins. New Cup tab. Player Career cup ties are simulated.
- Career screen now opens with a **mode chooser** (Manager / Player, each shows Continue or New); "‹ Modes" tab to switch.
- Save: new `pcareer` field; older saves migrate automatically (old careers get a cup from their next season).

### Testing performed
- Headless Node: 9 AI-vs-AI engine matches + 3 matches with human team 0 locked to the striker and random inputs (120 s halves, three difficulties): all finished, no NaN; avg 1.4 goals / 6.3 shots; selected player stayed the locked player in 99 % of play steps (the remainder is the frame between a pass and the re-lock).
- In-page logic: 12 manager careers × 50 matchdays (50 seasons): every cup finished with 3 rounds and a winner; 12 player careers × 60 matchdays: 5 transfer offers accepted, always exactly one created player in the squad, squad ≥ 16, finite OVR.
- Playwright in /usr/bin/google-chrome: all menu tiles, Kick Off full match (regression), Manager Career start, Cup tab, cup quarter-final played through the engine (half-time → post-match → back to hub), season simulated to season 2, Player Career creation, a full player-career match with control locked to the created ST (2-0 win, rating recorded), attribute drill change, season simulated to season 2 with history, table/history tabs, save/load across reload (state identical, both careers show "Continue"), 390 px mobile without horizontal overflow. Zero console errors.

### Next session priorities
1. Training drills (penalty practice via the shootout module, shooting/passing drills), daily/weekly objectives, achievements.
2. Gameplay: AI crosses + headers (corners still rare), pass assist/shot aim tuning.
3. Player Career polish: playable cup ties, substitute appearances, contract talks; custom tournaments.

### fc27-main
Updated by fast-forward from `fc27-december-2026` after all tests passed.

## Session 7 — 2026-12-05 (branch `fc27-december-2026`)
- **Start / end:** 2026-12-05, single scheduled working session (no six-hour runtime claimed).
- **New / replaced source-code lines:** 299 / 3,000 (git diff --numstat added lines: progress.js 100, drills.js 90, training.js 74, index.html 13, css 8, ui.js 7 (4 replaced), engine.js 5 (1 replaced), storage.js 1 replaced, ut.js 1).

### Implemented
- **Training Ground** (new `js/drills.js` + `js/training.js`, menu tile unlocked): six drills that run on the real match engine with a reduced cast and automatic rep resets — Shooting (60 s), Dribbling vs two CBs (75 s), Passing rondo vs two pressers (60 s, completed passes), Defending vs four attackers (75 s, ball wins minus goals conceded), Free Kicks (10 with a wall), Penalties (10). HUD shows drill score and time/reps. Best score, 1–3 stars per drill, 150 coins per new star, team and opposition-level pickers. Drills are DOM-free and testable in Node.
- **Objectives** (new `js/progress.js`, new menu tile): 3 daily + 3 weekly objectives picked deterministically from the date, progress from matches (all modes, via a `Save.recordMatch` hook), drills and pack openings; claimable coin rewards. Daily login reward with streak (250 × day, capped at day 7). 14 achievements (wins, goals, clean sheets, routs, drills, 3-star/all-drills, packs, trophies, login streak, objectives claimed) with automatic coin rewards and toasts.
- **Engine:** direct free kicks from 14 m+ are now dipping shots that can clear the wall (previously the wall blocked virtually every direct free kick); new `noOffside` match flag (used by drills).
- `ui.js`: `startMatch` accepts a custom `build` and a `drill` hook; drill results return to the Training screen without recording a match. Save: new `prog` and `training` fields, older saves migrate automatically.

### Testing performed
- Headless Node: 9 AI-vs-AI engine matches (120 s halves, three difficulties): all finished, no NaN, avg 1.3 goals / 4.9 shots (in line with session 6). Each of the 6 drills × 4 difficulties with a scripted bot and with idle input: no exceptions/NaN, timed drills always finish, bot scores within star ranges (e.g. shooting 11–20, passing 26–34, penalties 5–6/10). Found and fixed: passing drill scored 0 because the forward was always offside and the pressers sat in the passing lane → offside off in drills, pressers repositioned; free kicks 0/10 because the wall blocked every shot → dipping free kick.
- Objectives in Node with a stubbed clock: 13 matches + drill + pack, 6 objectives claimed (no double claim), 8-day login streak (250→1750, capped, second claim same day 0), 8 achievements unlocked, new day rotates objectives, state survives reload.
- Playwright in /usr/bin/google-chrome: all menu tiles open their screens, full Kick Off match through half-time to the post-match screen, all 6 drills started from the Training screen and played to completion (result card, stars, coins), daily login claimed, save/load across reload identical (coins, objectives, achievements, training bests) and login button disabled after reload, 390 px mobile without horizontal overflow on Training/Objectives/menu. Zero console errors.

### Next session priorities
1. Gameplay: AI crosses + headers (corners still rare), pass assist / shot aim tuning.
2. Custom tournaments; Player Career polish (playable cup ties, sub appearances, contract talks).
3. Goalkeeper practice with a controllable keeper; drill XP for Player Career.

### fc27-main
Updated by fast-forward from `fc27-december-2026` after all tests passed.

## Session 8 — 2026-12-05 (branch `fc27-december-2026`)
- **Start / end:** 2026-12-05, single scheduled working session (no six-hour runtime claimed).
- **New / replaced source-code lines:** 84 / 3,000 (git diff --numstat added lines: engine.js 83 (6 replaced), ui.js 1 replaced).

### Implemented
- **AI crosses:** wide carriers in the final 30 m (more than 12 m from the centre line) deliver crosses when a teammate is in the box; wide players now dribble down the line instead of always cutting inside. Crosses are lofted (`loft()`) so they drop through head height at the target point.
- **Box runs:** forwards (and advanced CMs) attack the box when a teammate has the ball wide in the final third; during a cross the attackers and CBs go for the drop zone, defending CBs and the nearest defenders contest it.
- **Headers:** an airborne ball at 1.3–2.6 m can be headed by outfield players (reach grows with physical). Attacking headers within 16 m become shots (aimed away from the keeper, accuracy from shooting + physical); defensive headers clear upfield, and near goal are sometimes flicked behind for a corner; midfield headers are knock-downs to teammates. Offside is checked on headed receptions.
- **Corners:** corner deliveries use the same lofted cross; blocked crosses (defender within 2.2 m) deflect out for corners.
- **Human crosses:** a lob from a wide final-third position into the box uses the same lofted delivery.
- New match stats Crosses and Headers (post-match / pause stats table).

### Testing performed
- Headless Node: 30 AI-vs-AI matches (120 s halves, three difficulties): all finished, no NaN. Per match: 1.67 goals, 6.97 shots, **1.47 corners (was ~0.6)**, 2.3 crosses, 0.63 headers, 0.17 headed goals. Found and fixed during testing: cross runners never moved because the in-flight ball counts as no possession (moved the cross-run branch ahead of the possession branches); crosses reached head height too briefly (re-shaped trajectory).
- 3 human-team matches with random inputs (one with Player Career `lockIdx`): finished, no NaN. All 6 drills × 3 difficulties ran without exceptions; free-kick/penalty drills with scripted shots complete (results match the pre-session baseline).
- Playwright in /usr/bin/google-chrome: all 11 menu tiles open their screens, a full CPU-vs-CPU Kick Off match through half-time to the post-match screen (Crosses/Headers rows present), save persisted identically across reload, 390 px mobile without horizontal overflow. Zero console errors.

### Next session priorities
1. Pass assist / shot aim tuning for human play; human-controlled header direction.
2. Custom tournaments; Player Career polish (playable cup ties, sub appearances, contract talks).
3. Goalkeeper practice with a controllable keeper; drill XP for Player Career; a crossing drill.

### fc27-main
Updated by fast-forward from `fc27-december-2026` after all tests passed.

## Session 9 — 2026-12-05 (branch `fc27-december-2026`)
- **Start / end:** 2026-12-05, single scheduled working session (no six-hour runtime claimed).
- **New / replaced source-code lines:** 24 / 3,000 (git diff --numstat added lines: engine.js 16 (5 replaced), drills.js 6 (3 replaced), ui.js 1 replaced, index.html 1 replaced).

### Implemented
- **Pass assist:** human passes now weigh how open the passing lane is (nearest opponent to the lane) and lead moving receivers by the ball's travel time (longer passes lead more) instead of a fixed 0.35 s.
- **Shot aim:** a shot with no direction input goes to the open side (away from an off-centre keeper, otherwise the far post) rather than a fixed 2 m off centre.
- **Human headers:** the selected player's stick steers headers – across goal for attacking headers, any direction for clearances/knock-downs. No input keeps the automatic header.
- **Auto run to own cross:** after a human cross, the receiver selected by the game attacks the drop zone unless the player steers him (previously he stood still and the cross sailed past).
- **Crossing drill** (7th drill): winger + two runners vs two centre-backs and a keeper, 75 s, headed goals score double, tiers 6/12/18. Controls help mentions header steering; Training tile text mentions crossing.

### Testing performed
- Headless Node: 12 AI-vs-AI matches before/after (AI paths unchanged, stats equal within noise, no NaN). 16 human-team matches with scripted random inputs (incl. Player Career `lockIdx`): finished, no NaN, pass completion unchanged within noise. 40-run shooting drill with no aim input: 7.9–8.0 goals vs 8.0 baseline (first far-post version scored 6.8 and was replaced). Crossing drill bot: crossing from 20 m out scored ~0–2 (receiver stood still → added the auto run), from the byline 8–18 points over 18 runs on all difficulties. All 7 drills × 3 difficulties complete without exceptions.
- Playwright in /usr/bin/google-chrome: all 11 menu tiles open their screens, crossing drill started from Training and played to its result card, a full human-controlled 4-minute Kick Off match through half-time to the post-match screen (Crosses/Headers rows), save identical across reload (incl. new crossing best), 390 px mobile Training without horizontal overflow. Zero console errors.

### Next session priorities
1. Custom tournaments (pick the 8 teams).
2. Player Career polish: playable cup ties, sub appearances, contract talks; drill XP feeding growth.
3. Goalkeeper practice with a controllable keeper; smarter off-ball support runs / overlapping full-backs.

### fc27-main
Updated by fast-forward from `fc27-december-2026` after all tests passed.

## Session 10 — 2026-12-06 (branch `fc27-december-2026`)
- **Start / end:** 2026-12-06, single scheduled working session (no six-hour runtime claimed).
- **New / replaced source-code lines:** 30 / 3,000 (git diff --numstat added lines: tour.js 27 (11 replaced), style.css 3).

### Implemented
- **Custom tournaments:** the Tournament setup has an *Opponents* option (Random 7 / Pick 7). Picking shows a checkbox grid of all clubs (your team excluded, counter "Selected n / 7", further boxes disabled at 7, Start disabled until exactly 7). Works with both formats (Champions Cup groups, Knockout Cup).
- **Custom name:** optional tournament name (max 30 chars) shown in the hub header (with "(custom)" tag for picked fields), on the win toast and in the trophy cabinet. Saved with the tournament; older saves without the fields still load (name falls back to the format name).

### Testing performed
- Headless Node: 6 AI-vs-AI engine matches (120 s halves, three difficulties): all finished, no NaN, avg 1.7–1.8 goals. Tournament logic in Node with DOM stubs: custom groups and knockout with 7 picked teams contain exactly user + picks, trimmed name, played to a champion; user-winning runs put "My Cup" in the trophy cabinet; random setup unchanged (no name, not custom, 8 distinct teams incl. user); an invalid pick list (3 teams) falls back to random.
- Playwright in /usr/bin/google-chrome: all 11 menu tiles open their screens (the first click in the script initially landed on the loading screen — a harness timing issue, verified by waiting for the title screen), custom tournament: Start disabled before 7 picks, remaining boxes disabled after 7, named knockout created and a round simulated; full 4-minute CPU-vs-CPU Kick Off match through half-time to the post-match screen (378 s); save (coins, history, custom tournament) identical across reload; 390 px mobile tournament screen without horizontal overflow. Zero console errors.

### Next session priorities
1. Player Career polish: playable cup ties, sub appearances, contract talks; drill XP feeding growth.
2. Goalkeeper practice with a controllable keeper.
3. Smarter off-ball support runs / overlapping full-backs; in-page price picker for transfer listing.

### fc27-main
Updated by fast-forward from `fc27-december-2026` after all tests passed.

## Session 11 — 2026-12-06 (branch `fc27-december-2026`)
- **Start / end:** 2026-12-06, single scheduled working session (no six-hour runtime claimed).
- **New / replaced source-code lines:** 53 / 3,000 (git diff --numstat added lines: pcareer.js 50 (19 replaced), training.js 3 (2 replaced)).

### Implemented
- **Playable cup ties in Player Career:** when a Federation Cup tie is due, the hub shows "Federation Cup tie" and *Play match* starts the cup match on the engine (locked control); the result goes through `cupRound` (penalties if drawn). Simulating also resolves the cup tie. Cup appearances are tracked.
- **Substitute appearances:** when not in the XI, simulating gives a 45% chance to come off the bench (reduced goal/assist chances, small rating penalty, news line). Hub shows sub and unused counts.
- **Contract talks:** new players sign 3-year contracts (old saves with the 99-year placeholder are converted to 3). With one year left the club opens talks: *Sign* or *Ask for more* once (success chance from average rating, +20% wage). An expired contract auto-renews. Accepting a transfer gives a fresh 3-year deal.
- **Drill XP:** Training Ground drills give the Player Career player stars × 10 XP once per matchday (shown on the drill result and Attributes tab, with a "Go to Training Ground" button).

### Testing performed
- Headless Node: 6 engine matches (120 s halves, three difficulties, incl. `lockIdx`): all reached full time, no NaN, avg 1.5 goals.
- Playwright in /usr/bin/google-chrome: all 11 menu tiles open their screens; Player Career created through the UI; 120 simulated matchdays (16 seasons) with cup ties, contract talks (ask-more + sign → 3 years), transfer offers, no exceptions; bench player (40 OVR) got 4 sub appearances in 6 bench matchdays; drill XP granted once per matchday (20 then 0); a full 4-minute Player Career **cup tie** played on the engine through half-time to the post-match screen (251 s), result recorded via the cup (knocked out 0-1, cup apps 1); save identical across reload; Attributes → Training Ground button works; 390 px mobile career screen without horizontal overflow. Zero console errors. Hub stat bug found in testing (unused count subtracted subs twice) and fixed.

### Next session priorities
1. Goalkeeper practice with a controllable keeper.
2. Smarter off-ball support runs / overlapping full-backs.
3. In-page price picker for transfer listing; Player Career: playing a match as a substitute (from the bench at ~60').

### fc27-main
Updated by fast-forward from `fc27-december-2026` after all tests passed.
