# Full-Stack Developer Academy — Project Progress

**Branch:** `study` · **Current session:** 2 (completed) · **Next session:** 3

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
| Frontend / Backend / Database / DevOps / Cloud | ✅ Roadmap with topic checklists; HTML5 has full lessons |
| Lesson system | ✅ Chapters (explanation, syntax, real-world example, checked exercise), MCQ quiz, assignment (`js/lessons.js`) |
| Coding Playground | ✅ Live HTML editor + sandboxed preview |
| Progress Tracker | ✅ Per-track %, reset |
| Challenges, Interview, DSA, Projects, Notes, Calendar, Quiz, Certifications | ⏳ Placeholder |

Also done: dark/light mode, search across topics and modules, responsive layout (mobile menu).

## Completed technologies
HTML5 content is built and tested (6 chapters, 6 checked exercises, 5 MCQs, 1 assignment). In the app a topic auto-completes only when all its exercises pass and the quiz score is ≥80%.

## Current learning phase
Frontend Phase 1: HTML5 done, CSS3 next.

## Completed chapters
HTML5: Document structure, Headings/paragraphs/text, Links, Images, Forms, Semantic tags.

## Pending chapters
HTML5 extras (tables, media, accessibility). CSS3 (selectors, box model, colors/units, flexbox, grid, media queries). Then JavaScript and all other tracks.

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

## Next session objectives (Session 3)
1. Write CSS3 lessons (selectors, box model, colors/units, flexbox, grid, media queries) with checked exercises (checks can use a hidden same-origin iframe + getComputedStyle).
2. Extend the runner with a CSS tab (HTML + CSS combined into the preview).
3. Add 5 CSS MCQs and one assignment (style the HTML5 bank landing page responsively).
4. Optional if budget allows: HTML tables chapter.
Budget: 500 lines.
