# Full-Stack Developer Academy — Project Progress

**Branch:** `study` · **Current session:** 5 (completed) · **Next session:** 6

## How to run
Open `academy/index.html` in a browser. No build step, no dependencies.

## Overall roadmap
| Track | Phases |
|---|---|
| Frontend | P1 HTML5, CSS3, JavaScript, DOM, Responsive · P2 jQuery, Bootstrap, React · P3 TypeScript, Tailwind, Angular |
| Backend | P1 Node.js, Express, REST APIs, Auth · P2 Java, Core Java, Spring Boot, Spring Security · P3 PHP, Laravel, PHP APIs |
| Database | P1 MySQL, SQL, Joins, Indexes, Stored Procedures, DB Design · P2 MongoDB, Collections, Documents, Aggregation, Atlas · P3 Elasticsearch, Indexing, Searching, Kibana |
| DevOps | Linux, Shell, Git/GitHub, Jenkins, CI/CD, GitHub Actions, Docker, Kubernetes, Nginx, Monitoring, Grafana, Prometheus |
| Cloud | AWS (EC2, S3, RDS, Lambda) · GCP (Cloud Functions, Cloud Scheduler) |

## Modules status
| Module | Status |
|---|---|
| Dashboard | ✅ Foundation (overall %, up next, track cards) |
| Frontend / Backend / Database / DevOps / Cloud | ✅ Roadmap with topic checklists; HTML5, CSS3, JavaScript and DOM Manipulation have full lessons |
| Lesson system | ✅ Chapters (explanation, syntax, real-world example, checked exercise), MCQ quiz, assignment (`js/lessons.js`, `js/lessons-js.js`, `js/lessons-dom.js`) |
| JS runner | ✅ Run button + console panel; code runs in a Web Worker (no DOM access, 3s timeout kills infinite loops); exercises checked by a test expression. DOM runner: HTML/CSS/JS tabs, runs in a sandboxed iframe (`allow-scripts allow-forms`, opaque origin), results via postMessage, loop guard, in-memory localStorage stand-in |
| Coding Playground | ✅ HTML + CSS + JS editor (tabs), Run button, console panel, sandboxed preview |
| Progress Tracker | ✅ Per-track %, reset |
| Challenges, Interview, DSA, Projects, Notes, Calendar, Quiz, Certifications | ⏳ Placeholder |

Also done: dark/light mode, search across topics and modules, responsive layout (mobile menu).

## Completed technologies
HTML5, CSS3, JavaScript and DOM Manipulation content are built and tested (6 chapters each, 6 checked exercises each, 5 MCQs each, 1 assignment each). CSS exercises are checked with computed styles in a hidden same-origin iframe (scripts disabled). In the app a topic auto-completes only when all its exercises pass and the quiz score is ≥80%.

## Current learning phase
Frontend Phase 1: HTML5, CSS3, JavaScript and DOM Manipulation done; Responsive Design next.

## Completed chapters
HTML5: Document structure, Headings/paragraphs/text, Links, Images, Forms, Semantic tags.
CSS3: Selectors, Box model, Colors and units, Flexbox, Grid, Media queries.
JavaScript: Variables and data types, Operators, Conditionals, Loops, Functions, Arrays and objects.
DOM Manipulation: Selecting elements, Changing text/attributes/classes, Creating and removing elements, Events, Forms, localStorage.

## Pending chapters
HTML5 extras (tables, media, accessibility). CSS3 extras (positioning, transitions/animations, variables). JavaScript extras (strings, ES6 classes, async/promises/fetch, error handling). DOM extras (event bubbling, fetch + rendering data). Responsive Design, then all other tracks.

## Development history
### Session 1 (2026-12-03)
- Built app shell: `index.html`, `css/styles.css`, `js/data.js`, `js/progress.js`, `js/app.js`.
- Features: hash routing, sidebar for 16 modules, dashboard, 5 track roadmaps (57 topics), progress saved in localStorage, search, theme toggle, responsive layout.
- Code lines added: 373 (0 modified). Plus this progress file.
- Tests: JS syntax check; Node test of topic ids (57 unique) and progress stats; headless Chromium test of dashboard, checking a topic and reloading, search, theme toggle, mobile menu. 0 console errors.

### Session 2 (2026-12-03)
- New `js/lessons.js` (lesson data: HTML5). Changed `js/app.js` (lesson page, reusable `runner()` code runner, exercise checks via DOMParser, quiz grading, auto-complete topic, Playground page, Lessons buttons on track pages), `js/data.js` (Playground ready), `index.html` (script tag), `css/styles.css` (lesson/runner/quiz styles, mobile).
- Code lines: ~264 added, 4 modified (`git diff --numstat` + new file).
- Tests: `node --check` on all JS; headless Chromium: wrong answer rejected, all 6 exercises pass with correct code, live preview updates, quiz 5/5 passes and completes topic, dashboard % updates, playground renders, theme toggle, 375px view has no horizontal scroll. 0 console errors.
- Bugs fixed: mobile horizontal overflow from wide code blocks (`.content` min-width:0); console error from a missing image in the Images exercise starter.

### Session 3 (2026-12-03)
- `js/lessons.js`: CSS3 lessons (6 chapters with syntax, real-world example and checked exercise; 5 MCQs; responsive bank landing page assignment with starter HTML).
- `js/app.js`: runner gets an optional CSS tab (`runner(key, html, css)`, `combine`, `runnerCode`), `renderHidden()` hidden same-origin iframe for computed-style checks (supports a custom viewport width for media queries), async exercise checking, playground now has HTML/CSS tabs, assignment accepts starter code.
- `css/styles.css`: tab styles.
- Code lines: 186 added, 13 modified (`git diff --numstat`).
- Tests: `node --check` on all JS; headless Chromium: each CSS exercise rejects the untouched starter and passes with a correct solution (incl. media query at 500px), quiz 5/5 completes the CSS3 topic, HTML5 checks still work, playground CSS reaches the preview, 375px view has no horizontal scroll. 0 console errors.
- Bugs fixed: grid check failed on fractional column widths (now compares within 1px).

### Session 4 (2026-12-04)
- New `js/lessons-js.js`: JavaScript lessons (6 chapters, each with syntax, real-world banking example and a checked exercise; 5 MCQs; Loan EMI and balance calculator assignment).
- `js/app.js`: `jsRunner()` (editor + Run button + console panel), `runJS()` runs learner code in a Blob Web Worker with captured console.log, error reporting and a 3s timeout, `showConsole()`; exercise checking and assignment support JS.
- `index.html`: script tag. `css/styles.css`: console panel styles.
- Code lines: 176 added, 5 modified (`git diff --numstat`).
- Tests: `node --check` on all JS; headless Chromium: untouched starter rejected, all 6 JS exercises pass with correct solutions, `while(true){}` times out without freezing the page, syntax errors shown in the console, assignment Run shows output, quiz 5/5 completes the JavaScript topic (checkbox ticked on track page), CSS and HTML checks still work, 375px view has no horizontal scroll. 0 console errors.
- Bugs fixed: first runner used a sandboxed iframe, which froze the whole page on an infinite loop (switched to a Worker that can be terminated); Operators exercise asked about 2300 (a multiple of 100) while expecting false (changed to 2350).

### Session 5 (2026-12-04)
- New `js/lessons-dom.js`: DOM Manipulation lessons (6 chapters with syntax, banking example and a checked exercise; tests click buttons / dispatch submit in the sandbox; 5 MCQs; interactive transaction list assignment with HTML/CSS/JS starters).
- `js/app.js`: reusable `domRunner()` (HTML/CSS/JS tabs + Run + console), `runDOM()` (sandboxed iframe, captured console, test expression, postMessage result, 3s timeout), `guardLoops()` iteration guard, generic tab switching via `data-pane`; exercise checking and assignment support DOM; Playground now runs JavaScript.
- `index.html`: script tag. `css/styles.css`: Run button in tab bar, DOM console spacing.
- Code lines: 188 added, 7 modified (`git diff --numstat` + new file 138).
- Tests: `node --check` on all JS; headless Chromium: each DOM exercise rejects the untouched starter and passes with a correct solution, `while(true){}` stops with "Loop limit exceeded" (page stays responsive), quiz 5/5 completes the DOM topic (checkbox ticked), assignment runs, playground JS click handler works and logs, real form submit inside preview works, CSS tab on CSS3 lesson still works, 375px view has no horizontal scroll. 0 console errors.
- Bugs fixed: an infinite loop in a sandboxed iframe froze the whole app (added loop guard); form submit events were blocked by the sandbox (added `allow-forms`; tests dispatch a submit event); localStorage throws in an opaque origin (in-memory stand-in).

## Next session objectives (Session 6)
1. Responsive Design lessons (viewport meta, mobile-first, fluid units, responsive images, breakpoints, responsive nav) with checked exercises (use `renderHidden` widths for checks), 5 MCQs, assignment (responsive account dashboard).
2. HTML tables chapter (statement table) added to HTML5.
3. Start the Challenges module (small timed coding challenges reusing jsRunner/domRunner).
4. Known limitation: loop guard covers for/while/do loops with simple headers; recursion without a base case can still hang the preview until the 3s timeout.
Budget: 500 lines.
