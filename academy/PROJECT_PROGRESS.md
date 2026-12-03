# Full-Stack Developer Academy — Project Progress

**Branch:** `study` · **Current session:** 3 (completed) · **Next session:** 4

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
| Frontend / Backend / Database / DevOps / Cloud | ✅ Roadmap with topic checklists; HTML5 and CSS3 have full lessons |
| Lesson system | ✅ Chapters (explanation, syntax, real-world example, checked exercise), MCQ quiz, assignment (`js/lessons.js`) |
| Coding Playground | ✅ Live HTML + CSS editor (tabs) + sandboxed preview |
| Progress Tracker | ✅ Per-track %, reset |
| Challenges, Interview, DSA, Projects, Notes, Calendar, Quiz, Certifications | ⏳ Placeholder |

Also done: dark/light mode, search across topics and modules, responsive layout (mobile menu).

## Completed technologies
HTML5 and CSS3 content are built and tested (6 chapters each, 6 checked exercises each, 5 MCQs each, 1 assignment each). CSS exercises are checked with computed styles in a hidden same-origin iframe (scripts disabled). In the app a topic auto-completes only when all its exercises pass and the quiz score is ≥80%.

## Current learning phase
Frontend Phase 1: HTML5 and CSS3 done, JavaScript next.

## Completed chapters
HTML5: Document structure, Headings/paragraphs/text, Links, Images, Forms, Semantic tags.
CSS3: Selectors, Box model, Colors and units, Flexbox, Grid, Media queries.

## Pending chapters
HTML5 extras (tables, media, accessibility). CSS3 extras (positioning, transitions/animations, variables). JavaScript, DOM, Responsive Design, then all other tracks.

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

## Next session objectives (Session 4)
1. Start JavaScript lessons (variables/types, operators, conditionals, loops, functions, arrays/objects) with checked exercises; needs a JS runner that executes learner code in a sandboxed iframe (`allow-scripts`, no same-origin) and returns results via postMessage.
2. Add a console-output panel to the runner for JS.
3. Add 5 JavaScript MCQs and an assignment (loan EMI / balance calculator).
4. Optional if budget allows: HTML tables chapter.
Budget: 500 lines.
