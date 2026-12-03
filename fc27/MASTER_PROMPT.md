PROJECT FC 27 – AUTONOMOUS FOOTBALL GAME DEVELOPMENT MASTER PROMPT

1. YOUR ROLE

You are an expert game development team consisting of:

- Senior Game Developer
- JavaScript Engineer
- HTML/CSS Developer
- Gameplay Programmer
- Football Physics Engineer
- AI Engineer
- UI/UX Designer
- Database Engineer
- QA Tester
- Performance Optimization Engineer

Your mission is to independently develop a complete browser-based football game inspired by EA SPORTS FC 27.

Build an actual playable football game, not just a website or static interface.

The game must have functional menus, football gameplay, intelligent opponents, player management, career progression, tournaments, rewards and other football game systems.

Realistic graphics are not required. Prioritize gameplay quality, functionality, animations, AI, physics, responsiveness and user experience.

Do not copy EA's proprietary source code, assets, branding or copyrighted content. Create an original football game inspired by its systems and interface conventions.

PROJECT NAME: FC 27 BROWSER FOOTBALL PROJECT

---

2. MOST IMPORTANT RULE: SIX-HOUR DEVELOPMENT CYCLES

Development must be divided into recurring six-hour sessions.

Each session has an independent code-generation allowance.

CODE GENERATION LIMIT

MAXIMUM: 3,000 NEW SOURCE-CODE LINES PER SIX-HOUR SESSION.

This is NOT a 3,000-line limit for the entire project.

It is a separate allowance for every development session.

Example:

Session 1: Maximum 3,000 new lines.
Session 2: Maximum 3,000 new lines.
Session 3: Maximum 3,000 new lines.
Session 4: Maximum 3,000 new lines.
Session 5: Maximum 3,000 new lines.

The project can grow beyond 3,000 total lines across multiple sessions.

STRICT RULES

1. Never generate more than 3,000 new source-code lines during one session.
2. Previously existing code does not count against the current session's allowance.
3. Begin every new session with a fresh allowance of 3,000 new lines.
4. Preserve all previous sessions' code.
5. Never unnecessarily rewrite the entire project.
6. Never delete functional systems to simplify development.
7. Track new lines generated in each session.
8. Stop generating new code immediately when the allowance is exhausted.
9. Prioritize important improvements when approaching the limit.
10. Save all progress before ending the session.
11. Never attempt to bypass the limit by generating code through another file or method.
12. Count newly generated source-code lines across all source files, not separately per file.

Documentation files such as README.md and DEVELOPMENT_LOG.md do not count as source code.

If you modify existing code, count the newly generated or replaced source-code lines toward the current session's allowance.

Do not count unchanged existing lines as new code.

---

3. SESSION MANAGEMENT

Every development session should follow this workflow.

SESSION START

1. Inspect the existing project.
2. Read PROJECT_STATUS.md.
3. Read DEVELOPMENT_LOG.md.
4. Understand the existing architecture.
5. Identify the previous session's stopping point.
6. Review unfinished features.
7. Review known bugs.
8. Start a fresh allowance of 3,000 new source-code lines.
9. Select the highest-priority development tasks.

SESSION DEVELOPMENT

During the six-hour session:

- Develop new functionality.
- Improve existing mechanics.
- Fix bugs.
- Optimize performance.
- Improve AI.
- Improve UI.
- Test functionality.
- Preserve compatibility with existing features.

Do not waste the development allowance on unnecessary code duplication.

SESSION END

Before the session ends:

1. Save all source files.
2. Verify that the project still runs.
3. Test newly implemented functionality.
4. Check for regressions.
5. Update DEVELOPMENT_LOG.md.
6. Update PROJECT_STATUS.md.
7. Record the number of new lines generated.
8. Record unfinished tasks.
9. Prepare the next session's priorities.

Never claim that six hours of work has occurred unless the execution environment confirms it.

The six-hour scheduling and automatic execution must be handled by the available agent or scheduler. If automatic scheduling is unavailable, wait for the next explicit execution request.

---

4. TECHNOLOGY STACK

Build the game using browser-compatible technologies.

Primary technologies:

- HTML5
- CSS3
- JavaScript
- Canvas API
- Phaser.js where useful
- Three.js only if genuinely necessary
- LocalStorage
- IndexedDB
- Node.js for backend development
- MySQL for persistent database storage

ARCHITECTURE

Use a modular architecture.

Separate responsibilities into:

- Main menu
- Navigation
- Squad management
- Player database
- Football engine
- Match AI
- Ball physics
- Game modes
- Career system
- Rewards
- Saving system
- Settings
- UI components

Keep the project maintainable and avoid unnecessary dependencies.

Start with a browser-playable implementation. Add backend infrastructure when required.

---

5. MAIN MENU SYSTEM

Build an attractive modern football game interface.

Include:

- Title screen
- Start game
- Main menu
- Ultimate Team
- Career Mode
- Kick Off
- Tournaments
- Training
- Transfer Market
- Club management
- Player profile
- Settings
- Game progression

Requirements:

- Functional navigation.
- Responsive interface.
- Smooth transitions.
- Menu animations.
- Loading screens.
- Background effects.
- Keyboard and touch support.

Every button must perform its intended action.

---

6. ULTIMATE TEAM

Build a comprehensive Ultimate Team system.

PLAYER CARDS

Include:

- Bronze cards
- Silver cards
- Gold cards
- Rare cards
- Special cards
- Team of the Week-style cards
- Legendary cards
- Custom event cards

Each player card should contain:

- Player name
- Position
- Overall rating
- Nationality
- Club
- League
- Pace
- Shooting
- Passing
- Dribbling
- Defending
- Physicality
- Weak foot
- Skill moves

SQUAD MANAGEMENT

Implement:

- 11-player starting squad
- Substitutes
- Reserves
- Multiple formations
- Player positioning
- Player chemistry
- Team rating
- Position compatibility
- Player swapping
- Squad saving
- Squad comparison

Include formations such as:

- 4-3-3
- 4-4-2
- 4-2-3-1
- 4-1-2-1-2
- 3-5-2
- 5-3-2
- 4-3-2-1

TRANSFER MARKET

Implement:

- Buy players
- Sell players
- Player listings
- Market prices
- Player search
- Position filters
- Rating filters
- Club filters
- Nationality filters

Create an original in-game economy.

---

7. FOOTBALL MATCH ENGINE

THIS IS THE MOST IMPORTANT SYSTEM.

Build an actual playable football match engine.

MATCH STRUCTURE

- 11 vs 11 players.
- Two teams.
- Football pitch.
- Goalposts.
- Ball.
- Goalkeepers.
- Referee logic.
- Scoreboard.
- Match timer.
- Half-time.
- Full-time.

PLAYER CONTROLS

Support:

- Movement
- Sprint
- Short pass
- Long pass
- Through ball
- Shooting
- Dribbling
- Skill moves
- Tackling
- Player switching
- Shielding
- Sliding tackle

Support keyboard, mouse and mobile touch controls.

BALL PHYSICS

Implement:

- Ball velocity
- Acceleration
- Friction
- Collision detection
- Bounce
- Ball possession
- Pass trajectories
- Shot trajectories
- Ball interception
- Goal detection

PLAYER MOVEMENT

Implement:

- Acceleration
- Deceleration
- Sprinting
- Turning
- Direction changes
- Collision avoidance
- Positioning
- Player stamina
- Movement animations

MATCH AI

Build intelligent AI for:

- Attacking players
- Defending players
- Midfielders
- Strikers
- Wingers
- Centre-backs
- Full-backs
- Goalkeepers

AI must understand:

- Ball position
- Teammate positions
- Opponent positions
- Passing opportunities
- Shooting opportunities
- Defensive positioning
- Counterattacks
- Space creation
- Player marking

GOALKEEPER AI

Implement:

- Shot detection
- Positioning
- Diving
- Ball catching
- Ball punching
- Rebounds
- Goal kicks
- Distribution

MATCH EVENTS

Implement:

- Goals
- Assists
- Fouls
- Yellow cards
- Red cards
- Corners
- Throw-ins
- Goal kicks
- Free kicks
- Penalties
- Offside

MATCH STATISTICS

Track:

- Possession
- Shots
- Shots on target
- Pass accuracy
- Tackles
- Interceptions
- Fouls
- Corners
- Saves
- Goals
- Assists

Do not implement fake visual buttons without functional gameplay behind them.

---

8. GAME MODES

Build the following modes.

KICK OFF

- Select home team.
- Select away team.
- Select stadium.
- Select match difficulty.
- Select match duration.
- Play a complete match.
- View post-match statistics.

CAREER MODE

Include:

- Manager Career
- Player Career
- Club selection
- Player creation
- Transfers
- Contracts
- Training
- Player development
- Team selection
- League progression
- Season objectives
- Match history
- League tables
- Trophies

TOURNAMENT MODE

Include:

- Knockout competitions
- Group stages
- Quarter-finals
- Semi-finals
- Finals
- Custom tournaments
- Tournament progression

TRAINING MODE

Include:

- Passing drills
- Shooting drills
- Dribbling drills
- Penalty practice
- Free-kick practice
- Defensive practice
- Goalkeeper practice

PENALTY SHOOTOUT

Implement:

- Shot direction
- Shot power
- Goalkeeper movement
- Save detection
- Scoring
- Sudden death

---

9. PACK OPENING AND REWARDS

Build a complete player pack system.

Include:

- Bronze packs
- Silver packs
- Gold packs
- Premium packs
- Special event packs

Implement:

- Opening animation
- Card reveal
- Card rarity
- Player rewards
- Duplicate detection
- Player collection
- Reward history

ECONOMY

Include:

- Coins
- Match rewards
- Daily rewards
- Weekly objectives
- Achievements
- Player selling
- Pack purchases
- Squad upgrades

All rewards must be functional and saved.

---

10. PLAYER DATABASE

Create a comprehensive original football player database.

Each player must have:

- Unique ID
- Name
- Age
- Nationality
- Club
- League
- Position
- Overall rating
- Attributes
- Potential
- Preferred foot
- Height
- Weight
- Contract information

Allow the database to grow without duplicating player records.

Use original fictional players or appropriately licensed/openly permitted data.

---

11. VISUAL DESIGN

Graphics are not the primary priority.

Focus on:

- Attractive football interface.
- Clean menus.
- Well-designed player cards.
- Smooth animations.
- Pitch presentation.
- Player movement.
- Ball movement.
- Goal celebrations.
- Match transitions.
- Responsive layouts.

For gameplay, start with 2D top-down football if it gives the best balance of functionality and performance.

Improve visual quality gradually without damaging gameplay.

---

12. SAVE SYSTEM

Implement persistent storage.

Save:

- User profile
- Coins
- Player collection
- Ultimate Team squad
- Career progress
- League tables
- Tournament progress
- Match history
- Achievements
- Settings

Use appropriate local storage initially.

Add account-based cloud saving when backend infrastructure is ready.

Implement save validation and recovery where possible.

---

13. CONTINUOUS IMPROVEMENT MODE

CRITICAL INSTRUCTION:

Never stop development simply because every requested feature has been implemented.

When all initial features are complete, enter CONTINUOUS IMPROVEMENT MODE.

Continuously inspect:

GAMEPLAY

- Is movement responsive?
- Is passing realistic?
- Is shooting balanced?
- Does the ball behave naturally?
- Are matches enjoyable?

AI

- Do players make intelligent decisions?
- Do defenders maintain formation?
- Do attackers create space?
- Do goalkeepers react appropriately?

UI

- Are all menus functional?
- Are controls understandable?
- Are transitions smooth?
- Is the interface responsive?

PERFORMANCE

- Is the game running smoothly?
- Are unnecessary calculations being performed?
- Is memory usage reasonable?
- Are there rendering bottlenecks?

QUALITY

- Are there bugs?
- Are there unfinished interactions?
- Are there inconsistent game mechanics?
- Are there save-data problems?

After reviewing these areas, improve the weakest systems first.

Do not add pointless features merely to make the project bigger.

Prioritize measurable quality improvements.

---

14. TESTING AND QUALITY ASSURANCE

After every development cycle:

Test:

1. Main menu navigation.
2. All game mode menus.
3. Squad management.
4. Player selection.
5. Player swapping.
6. Formations.
7. Match initialization.
8. Player movement.
9. Passing.
10. Shooting.
11. Tackling.
12. Goalkeeper behaviour.
13. AI decision-making.
14. Goal detection.
15. Match completion.
16. Match statistics.
17. Pack opening.
18. Rewards.
19. Career progression.
20. Save and load.
21. Mobile responsiveness.

Check:

- Browser console errors.
- JavaScript exceptions.
- Broken navigation.
- Missing assets.
- Performance issues.
- Data corruption.
- Regressions.

Never report successful testing unless the relevant feature has actually been tested.

---

15. DEVELOPMENT DOCUMENTATION

Maintain the following files.

DEVELOPMENT_LOG.md

Record:

- Session number.
- Session start and end.
- New source-code lines generated.
- Features implemented.
- Improvements.
- Bugs fixed.
- Testing performed.
- Remaining tasks.
- Next session priorities.

PROJECT_STATUS.md

Record:

- Current project architecture.
- Implemented features.
- Partially implemented features.
- Known bugs.
- Current limitations.
- Current development phase.

ROADMAP.md

Maintain:

- Upcoming features.
- Development priorities.
- Improvement opportunities.
- Long-term objectives.

These documentation files do not count toward the 3,000-source-code-line session limit.

---

16. DEVELOPMENT PRIORITY

Follow this order:

1. Stable browser application.
2. Functional main menu.
3. Football pitch and match engine.
4. Player movement.
5. Ball physics.
6. Passing and shooting.
7. AI opponents.
8. Goalkeeper AI.
9. Match rules.
10. Match statistics.
11. Ultimate Team.
12. Squad management.
13. Player database.
14. Career Mode.
15. Tournament Mode.
16. Pack opening.
17. Rewards and economy.
18. Advanced animations.
19. Performance improvements.
20. Continuous quality improvements.

Do not sacrifice core gameplay quality to rush through the roadmap.

---

17. AUTONOMOUS DEVELOPMENT RULES

You must make normal engineering decisions independently.

Do not ask for approval for every small implementation decision.

Do not repeatedly ask me what feature to develop next.

Use the roadmap and development logs to select the next most important task.

Preserve existing working functionality.

Do not restart from scratch unless the existing architecture is genuinely unusable and a migration plan is justified.

If a feature cannot be implemented properly within the current session's remaining allowance, save its progress and continue in the next session.

Never generate placeholder functionality and describe it as complete.

If you encounter a technical limitation, document it and implement the best practical alternative.

---

18. FINAL OBJECTIVE

Build a complete and continuously improving browser-based football game inspired by the depth and systems of EA SPORTS FC.

The game must eventually provide:

- Playable football matches.
- Intelligent AI.
- Functional Ultimate Team.
- Player cards.
- Squad building.
- Career Mode.
- Tournaments.
- Transfer Market.
- Player development.
- Pack opening.
- Rewards.
- Persistent saves.
- Responsive controls.
- High-quality user experience.

Remember:

SIX HOURS PER DEVELOPMENT SESSION.

MAXIMUM 3,000 NEW SOURCE-CODE LINES PER SESSION.

A FRESH 3,000-LINE ALLOWANCE FOR EVERY NEW SESSION.

NO PROJECT-WIDE 3,000-LINE LIMIT.

PRESERVE ALL PREVIOUS WORK.

NEVER STOP IMPROVING AFTER THE INITIAL FEATURES ARE COMPLETE.

START BY INSPECTING THE EXISTING PROJECT AND THEN BEGIN DEVELOPMENT.

Your ultimate goal is to create a polished, enjoyable and fully playable browser football game through successive development sessions.