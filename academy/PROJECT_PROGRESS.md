# Full-Stack Developer Academy — Project Progress

**Branch:** `study` · **Current session:** 31 (completed) · **Next session:** 32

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
| Frontend / Backend / Database / DevOps / Cloud | ✅ Roadmap with topic checklists; Node.js, Express.js, REST APIs and Authentication (Backend Phase 1 complete) have full lessons; SQL, MySQL, Joins and Indexes (Database Phase 1) have full lessons; HTML5, CSS3, JavaScript, DOM Manipulation, Responsive Design, jQuery, Bootstrap, React, TypeScript, Tailwind CSS and Angular (concepts-first) have full lessons |
| Lesson system | ✅ Chapters (explanation, syntax, real-world example, checked exercise), MCQ quiz, assignment (`js/lessons.js`, `js/lessons-js.js`, `js/lessons-dom.js`, `js/lessons-responsive.js`, `js/lessons-extras.js`, `js/lessons-async.js`, `js/lessons-extras2.js`, `js/lessons-s17.js` append extra chapters) |
| JS runner | ✅ Run button + console panel; code runs in a Web Worker (no DOM access, 3s timeout kills infinite loops); exercises checked by a test expression. DOM runner: HTML/CSS/JS tabs, runs in a sandboxed iframe (`allow-scripts allow-forms`, opaque origin), results via postMessage, loop guard, in-memory localStorage stand-in, mock `fetch("/api/accounts")`, async tests (test runs 300ms after the code, awaited) |
| Coding Playground | ✅ HTML + CSS + JS editor (tabs), Run button, console panel, sandboxed preview |
| Progress Tracker | ✅ Per-track %, reset |
| Daily Challenges | ✅ 4 timed JS + 2 DOM + 1 TypeScript (`lang: "ts"` → `runTS`, Run button type-checks via a `data-ts` wrapper) + 1 React (`lib: "react"`) + 1 Angular-style TS service (`js/lessons-s17.js`) + 1 Express rate-limit (`lang: "node"`, `js/lessons-express.js`) + 1 SQL (`lang: "sql"`, `js/lessons-joins.js`) + 1 MongoDB (`lang: "mongo"`, `js/lessons-atlas.js`) challenges (`js/challenges.js`, DOM ones run in `runDOM`), daily featured pick, Worker-checked, solved count + time vs target |
| Notes | ✅ One note per topic + General (`js/notes.js`), saves as you type (localStorage, memory fallback), filterable list, download all as .txt |
| Interview Preparation | ✅ 29 banking-flavoured questions in 9 sections (incl. Node.js; Express, REST and Auth; SQL with joins/indexes; MongoDB incl. transactions/normalisation) (HTML/CSS/JS, React/jQuery, TypeScript/Tailwind, DSA) with reveal answers (`js/modules.js`) |
| Quiz System | ✅ 10 random MCQs from every lesson's pool, per-question right/wrong marking, New quiz (`js/modules.js`) |
| jQuery lesson | ✅ `js/lessons-jquery.js`; `lib: "jquery"` makes the DOM runner inline vendored jQuery 3.6.1 (`js/vendor/jquery-src.js`, works offline and from file://) with a mocked `$.ajax` |
| React lesson | ✅ `js/lessons-react.js`; `lib: "react"` makes the DOM runner inline vendored React 19.2.8 + ReactDOM client (`js/vendor/react-src.js`, esbuild IIFE bundle from local node_modules). No JSX compiler offline, so lessons use `React.createElement` (aliased `h`) with JSX shown in comments |
| TypeScript lesson | ✅ `js/lessons-ts.js`; `lang: "ts"` routes Run/Check through `runCode` → `runTS`: lazily loads `js/vendor/typescript-src.js` (TypeScript 6.0.3 minified with esbuild + ES5–ES2017 lib .d.ts as `TS_LIBS`, ~3.9MB, only on first TS run), type-checks in strict mode with an in-memory compiler host, shows type errors with line numbers, then runs the emitted JS in the Worker. `needs` regexes require annotations in the source |
| Angular lesson | ✅ `js/lessons-angular.js` (`lang: "ts"`): no @angular packages offline, so each chapter shows real Angular syntax and the exercise rebuilds the idea in compiler-checked TypeScript (component class + EventEmitter, {{ }} interpolation, DI injector, router matching, pipe + signals) |
| Tailwind CSS lesson | ✅ `js/lessons-tailwind.js`; `lib: "tailwind"` makes `runDOM` await `twHead()`: lazily loads `js/vendor/tailwind-src.js` (Tailwind 4.3.3 compiler + index.css bundled with esbuild, ~310KB, only on first run), compiles every class-like token in the HTML + JS tabs and inlines the CSS. Class-based `dark:` via `@custom-variant dark (&:where(.dark, .dark *))` |
| Bootstrap lesson | ✅ `js/lessons-bootstrap.js`; `lib: "bootstrap"` makes the DOM runner inline vendored Bootstrap 5.3.2 CSS (`js/vendor/bootstrap-src.js`, Bootswatch Cerulean build) |
| Node.js lesson | ✅ `js/lessons-node.js`; `lang: "node"` makes `runCode` prepend `NODE_PRELUDE` (Worker-side `require` with in-memory `fs` incl. `fs.promises` + ENOENT errors, `path`, `events` EventEmitter, `http.createServer` stub; `inject(method, url, body)` calls the handler with fake req/res; `module.exports`, `process.env`) |
| Express.js + REST APIs lessons | ✅ `js/lessons-express.js` (`lang: "node"`): appends a mini `express()` to `NODE_PRELUDE` (now `var`): app.get/post/put/patch/delete/all/use, `:params`, `req.query`, `req.get()`, middleware + `next()`, `next(err)`/thrown errors → 4-arg error middleware, `express.json()`, `express.Router()` mounting, `res.status/json/send/sendStatus/set`, default 404. `inject(method, url, body, headers)` now takes headers. Challenges with `lang: "node"` get the prelude (Run via `data-node`) |
| Authentication lesson | ✅ `js/lessons-auth.js` (`lang: "node"`): adds to NODE_PRELUDE `crypto` (real SHA-256 verified against Node, createHmac, randomBytes, timingSafeEqual), a `bcryptjs`/`bcrypt` stand-in (salted, 2^cost SHA-256 rounds, `$2b$cost$salt$hash`) and a real HS256 `jsonwebtoken` (sign with expiresIn, verify throws JsonWebTokenError/TokenExpiredError, decode) |
| SQL + MySQL lessons | ✅ `js/lessons-sql.js`; `lang: "sql"` makes `runCode` call `runJS(sqlProgram(code))`: an in-Worker SQL subset (`__sqlEngine`: CREATE TABLE (types/constraints parsed, not enforced), INSERT multi-row with auto id, UPDATE, DELETE, SELECT with DISTINCT, aliases, WHERE (AND/OR/NOT, BETWEEN, IN, LIKE, IS NULL), GROUP BY, HAVING, ORDER BY multi-key, LIMIT/OFFSET, COUNT/SUM/AVG/MIN/MAX, UPPER/LOWER/LENGTH/ROUND/ABS/COALESCE/CONCAT) on a seeded banking schema; result printed as a text table. Tests see `rows`, `db`, `sql(q)`, `same(a,b)`, `src` (learner query). Session 22: `[INNER|LEFT [OUTER]] JOIN ... ON` with aliases (rows keep bare keys, first table wins, plus hidden `alias.col` keys), `IN (SELECT ...)` (uncorrelated), `CREATE [UNIQUE] INDEX` (stored in `table.idx`, unique enforced on create/INSERT), simplified `EXPLAIN` (ref when an index's leftmost column is compared with =, else ALL) |
| Joins + Indexes lessons | ✅ `js/lessons-joins.js` (`lang: "sql"`): Joins 4 chapters, Indexes 2 chapters; SQL Daily Challenge (`lang: "sql"` → `data-sql`, Run/Submit via `sqlProgram`) |
| Stored Procedures + Database Design lessons | ✅ `js/lessons-procs.js` (`lang: "sql"`): engine gains `CREATE PROCEDURE name(IN p TYPE, ...) BEGIN ... END` (body stored in `db.__procs`), `CALL name(args)` (IN params substituted as literals, body run recursively), `START TRANSACTION` / `COMMIT` / `ROLLBACK` (row snapshot per table, tables created inside are dropped on rollback); INSERT without a column list into a CREATEd table uses its declared columns |
| MongoDB + Aggregation lessons | ✅ `js/lessons-mongo.js`; `lang: "mongo"` makes `runCode` prepend `MONGO_PRELUDE` (in-Worker mini MongoDB `__mongoEngine` on seeded customers/accounts/transactions: `db.<name>`/`db.collection()`, insertOne/insertMany (unique _id), find/findOne with $eq/$ne/$gt/$gte/$lt/$lte/$in/$nin/$exists/$regex/$and/$or/$nor, dot paths, array contains, projection, cursor sort/skip/limit/toArray/count, countDocuments, updateOne/updateMany ($set/$inc/$unset/$push), deleteOne/deleteMany, aggregate ($match/$group with $sum/$avg/$min/$max/$count/$push/$first/$last, $sort, $project, $limit, $skip, $unwind, $lookup, $count)). Tests see `db`, `same`, `src`. `database:collections` shares the Documents lesson |
| MongoDB Atlas lesson | ✅ `js/lessons-atlas.js` (`lang: "mongo"`): appends `ATLAS_PRELUDE` to `MONGO_PRELUDE`: `process.env` (DB_USER/DB_PASS/DB_HOST), `require("mongodb")` → `__MongoClient` stand-in (validates SRV/standard URIs, unescaped @/# → MongoParseError, connect() required → MongoNotConnectedError, async methods, cursor wrapper with async toArray, close). Engine gains per-collection indexes: `createIndex` (name `field_1`, `{unique}` enforced on build + insert with E11000), `getIndexes`, `dropIndex`, `find(q).explain()` (COLLSCAN vs FETCH/IXSCAN on leftmost key, executionStats). Async exercise tests use `wait(ms).then(...)`. Mongo Daily Challenge (`data-mongo`, `runCode` 7th arg) |
| Elasticsearch lessons | ✅ `js/lessons-es.js`; `lang: "es"` makes `runCode` (8th arg / `data-es`) prepend `ES_PRELUDE`: in-Worker mini Elasticsearch (`__esEngine`, JS-client-style sync API `es.indices.create/exists/delete/getMapping`, `es.index/get/count/search/analyze`): text vs keyword/double/date mappings + dynamic mapping, lowercase alnum analyzer, inverted index, match (or/and, TF-IDF score), term/terms, range, bool must/filter/should/must_not, match_all, sort, from/size, aggs terms/avg/sum/min/max. Seeded `transactions` index (8 docs), helpers `ids(r)`, `same`, `src`. Elasticsearch + Indexing share one lesson; Searching; Kibana (KQL → bool query). ES Daily Challenge |
| Linux, Shell Scripting, Git lessons | ✅ `js/lessons-sh.js`; `lang: "sh"` makes `runCode` (9th arg / `data-sh`) call `runJS(shProgram(code))`: in-Worker mini bash (`__shEngine`) on an in-memory FS seeded with ~/logs/app.log, ~/logs/auth.log, ~/bank/accounts.csv: pwd/cd/ls (-a -l)/cat/echo/mkdir -p/touch/rm -r/cp/mv/chmod/grep (-i -v -c -n)/wc/head/tail/sort (-n -r -u)/uniq -c/cut -d -f/export/test [ ], pipes, < > >> 2>, variables, quoting, $(cmd), $((math)), globs, && ||, $?, for/while (1000-iteration guard)/if-elif-else. Mini git: init/add/status/commit -m/log [--oneline]/branch [-d]/checkout or switch [-b/-c]/merge (fast-forward only). Tests see `out`, `file(p)`, `isDir`, `mode`, `env`, `cwd`, `git`, `src`, `same` |
| Jenkins, CI/CD, GitHub Actions lessons | ✅ `js/lessons-cicd.js`; `lang: "ci"` makes `runCode` call `runJS(ciProgram(code))`: in-Worker mini Jenkins (declarative subset: pipeline/agent/environment/stages/stage/when branch/steps sh·echo·error·archiveArtifacts·script/post always·success·failure; `sh` steps run line by line in the mini bash, non-zero exit fails the stage, later stages NOT_RUN) and mini GitHub Actions (YAML subset parser: maps, lists, `- key:` items, inline [a, b], `|`/`>` blocks, tab/indent errors; validator for on/jobs/runs-on/steps/needs; triggers with branch filters, needs topo order + skip, matrix cartesian product, `${{ secrets/matrix/github/env }}`, job/step `if:` ==/!=, env, fresh runner per job, actions/checkout + setup-node). Fake npm ci/test/run build and docker build/push. Tests call `jenkins(branch, {failTests})` / `gha(event, branch, secrets)` |
| Docker + Kubernetes lessons | ✅ `js/lessons-docker.js`; `lang: "dk"` makes `runCode` call `runJS(dkProgram(code))`: in-Worker mini Docker (`__dkEngine`, reuses the YAML parser from `__ciEngine`): `build()` parses/lints a Dockerfile (unpinned tags, root user, shell-form CMD, ADD, apt lists, npm ci after COPY of src), layer cache keyed on instruction + copied file contents (`rebuild(changedFiles)`), size estimate per base image, multi-stage with `COPY --from`; `cli()` docker build/run (-d --name -p -e -v)/ps/logs/stop/rm/images/volume with port-conflict and MYSQL_ROOT_PASSWORD checks; `compose()` validator + depends_on start order; `kube(opts)` multi-doc Pod/Deployment/Service validation, selector/template label match, scheduler by cpu/memory requests on 2×1000m nodes (Pending when nothing fits), Service endpoints + targetPort warnings. Run auto-detects Dockerfile / docker CLI / compose / k8s |
| Nginx lesson | ✅ `js/lessons-nginx.js`; `lang: "ngx"` makes `runCode` call `runJS(ngxProgram(code))`: in-Worker mini nginx (`__ngxEngine`): tokenizer + block parser, `nginx -t` errors (missing `;`, unbalanced braces, unknown directives, bad listen params, bad location modifier, unknown upstream host, ssl listen without certificate); request router `req(url, {scheme, host, port})`: server selection by port + server_name + default_server, location priority (= → longest prefix/^~ → regex ~/~* in order → prefix), root/index/try_files incl. `=404`, return (redirect Location / body) with $host/$request_uri/$uri/$scheme, add_header, proxy_pass with URI stripping, upstream round robin + weight, proxy_set_header. Run prints test result for 5 sample requests |
| Monitoring + Prometheus lessons | ✅ `js/lessons-prom.js`; `lang: "prom"` makes `runCode` call `runJS(promProgram(code))`: in-Worker mini Prometheus (`__promEngine`, YAML from `__ciEngine`) with 10 min of seeded series (`http_requests_total{job,instance,route,status}` for api1–3, `up` incl. down api4, `bank_db_connections`). `expo()` parses /metrics text (TYPE lines, quoted labels, `_total` counters, histogram +Inf/_sum/_count/cumulative); `scrape()` validates prometheus.yml (durations, job_name unique, host:port targets, health); `query()` PromQL subset: selectors = != =~ !~, `[5m]`, rate/increase, sum/avg/min/max/count by/without, + - * / and comparisons (scalar or label-matched vectors); `rules()` evaluates alert groups (for → pending/firing, labels, {{ $labels.x }}/{{ $value }} templates). Run auto-detects exposition / scrape config / rules / query. Session 31 also extended `kube()`: ConfigMap/Secret (base64 data + stringData) → `pod.env` via env valueFrom / envFrom (missing ref errors), `pod.probes` (readiness/liveness must have httpGet/tcpSocket/exec), `deployments[x].rollout` RollingUpdate simulation (maxSurge/maxUnavailable ints or %, steps, maxPods, minAvailable; Recreate; warning without readinessProbe) |
| DSA Practice | ✅ 8 banking array/string/hash-map problems with hints, Worker-checked, solved count (`js/dsa.js`) |
| Projects, Calendar, Certifications | ⏳ Placeholder |

Also done: dark/light mode, search across topics and modules, responsive layout (mobile menu).

## Completed technologies
HTML5, CSS3, JavaScript, DOM Manipulation and Responsive Design content are built and tested (HTML5 9 chapters, CSS3 9, JavaScript 12, DOM 8, Responsive 6; every chapter has a checked exercise; 5–8 MCQs each; 1 assignment each). CSS exercises are checked with computed styles in a hidden same-origin iframe (scripts disabled). In the app a topic auto-completes only when all its exercises pass and the quiz score is ≥80%.

## Current learning phase
Frontend Phase 1 complete (HTML5, CSS3, JavaScript, DOM, Responsive Design). Phase 2 complete: jQuery (5 chapters), Bootstrap (4), React (8). Phase 3: TypeScript (10 chapters), Tailwind CSS (5), Angular concepts (5). Backend Phase 1: Node.js (4 chapters), Express.js (4), REST APIs (3), Authentication (3) — Backend Phase 1 complete. Database Phase 1: SQL (3 chapters), MySQL (2), Joins (4), Indexes (2), Stored Procedures + transactions (3), Database Design (2) — Database Phase 1 complete. Database Phase 2: MongoDB (2 chapters), Documents + Collections (2, shared lesson), Aggregation (2), MongoDB Atlas (3) — Database Phase 2 complete. Database Phase 3: Elasticsearch + Indexing (3 chapters, shared lesson), Searching (2), Kibana (1) — Database Phase 3 complete. DevOps Foundations: Linux (3 chapters), Shell Scripting (2), Git and GitHub (2) — DevOps Foundations complete. DevOps Automation: Jenkins (2 chapters), CI/CD (2), GitHub Actions (2) — DevOps Automation complete. DevOps Containers: Docker (5 chapters), Kubernetes (3), Nginx (4) — DevOps Containers complete. DevOps Observability: Monitoring (2 chapters), Prometheus (3); Grafana pending.

## Completed chapters
HTML5: Document structure, Headings/paragraphs/text, Links, Images, Forms, Semantic tags, Tables, Audio and video, Accessibility.
CSS3: Selectors, Box model, Colors and units, Flexbox, Grid, Media queries, Positioning, Transitions and animations, Custom properties.
JavaScript: Variables and data types, Operators, Conditionals, Loops, Functions, Arrays and objects, Strings, ES6 classes, Error handling, Promises, async/await, Fetch API and JSON.
DOM Manipulation: Selecting elements, Changing text/attributes/classes, Creating and removing elements, Events, Forms, localStorage, Event bubbling and delegation, Fetch and render data.
Responsive Design: Viewport meta, Mobile-first, Fluid units, Responsive images, Breakpoints, Responsive navigation.
jQuery: Selectors and ready, Changing content/classes/elements, Events and delegation, AJAX with $.getJSON, Effects (hide/show/fade/slide).
React: Components and createElement, Props, State with useState and events, Lists/keys/conditional rendering, Controlled forms, useEffect data loading, Lifting state up, useContext.
TypeScript: Basic types and inference, Typed functions, Interfaces and type aliases, Unions/literals/narrowing, Generics, Classes and access modifiers, Utility types (Partial/Pick/Omit/Readonly/Record).
Tailwind CSS: Spacing/sizing/typography, Colors and states, Flex/grid, Responsive prefixes, Dark mode.
Bootstrap: Grid (container/row/col), Components (buttons, cards, alerts, badges), Utility classes, Forms and validation styles.
Node.js: Modules (require/module.exports, path), fs (sync, promises, ENOENT), EventEmitter + event loop order, HTTP server (routing, JSON body, status codes).
Express.js: Routes and res.json, Route params and query strings, Middleware/next()/express.json(), express.Router + error middleware.
REST APIs: Resources/methods/status codes (CRUD), Validation and error responses (400 details / 422), Pagination/filtering/sorting.
Authentication: Password hashing with bcrypt (register/login, identical 401s), JWT login + Bearer auth middleware, Roles and ownership (requireRole, 403 vs 401, IDOR).
SQL: SELECT/WHERE/ORDER BY/LIMIT, INSERT/UPDATE/DELETE (transfer), Aggregates/GROUP BY/HAVING.
MySQL: CREATE TABLE + data types + constraints, Functions (strings, numbers, COALESCE).
Joins: INNER JOIN + aliases, LEFT JOIN + IS NULL anti-join, Joins with GROUP BY, Subqueries IN (SELECT ...).
Indexes: CREATE INDEX + EXPLAIN, Composite (leftmost prefix) and UNIQUE indexes.
Stored Procedures: CREATE PROCEDURE + CALL, Transactions in a transfer procedure (START TRANSACTION/COMMIT), ROLLBACK of a bad batch.
Database Design: Entities/relationships/keys (junction table), Normalisation 1NF–3NF (splitting a denormalised table).
MongoDB: insertOne/find/sort/limit, Query operators + projection.
Documents/Collections: updateOne/updateMany ($inc/$push/$set)/deleteOne, Embed vs reference modelling (loans with EMIs).
Aggregation: $match/$group/$sort (balance per branch city), $lookup/$unwind/$project (credits with owner names).
MongoDB Atlas: Clusters + connection strings with the Node driver (env vars, encodeURIComponent, async/await, finally close), Network access/users/roles (CIDR access-list checker), Indexes + explain() + unique keys (E11000).
Elasticsearch/Indexing: Indices/documents/mappings, Analyzers + inverted index (buildIndex), match/term/bool with relevance.
Searching: Range filters + sort + from/size pagination, terms + sum/avg aggregations.
Kibana: Discover + KQL translated to a bool query (filter/range/must_not).
DevOps: Linux — Filesystem navigation/files, Reading files + grep, Pipes (sort/uniq/cut). Shell Scripting — Variables/quoting/substitution, Conditions and loops. Git and GitHub — init/add/commit/status/log, Branches/checkout/merging.
Jenkins: Declarative pipeline (agent/stages/steps/archiveArtifacts), environment + when + post. CI/CD: Build once/test/package fail-fast (guard exit 1, image tag = build number), Staging → production promotion on main. GitHub Actions: Workflow file (on with branch filters, jobs, checkout/setup-node, run |), Matrix + needs + secrets + if.

Docker: Dockerfile instructions, Layers/cache/image size, Multi-stage builds, docker run/ps/logs/volumes, docker compose.
Kubernetes: Pods + Deployments (selector, requests), Services + scheduling, ConfigMaps/Secrets + probes + rolling updates.
Monitoring: Metric types + /metrics exposition format, prometheus.yml scrape config.
Prometheus: Selectors + rate(), Aggregation + error ratios, Alerting rules.
Nginx: Server blocks/root/index/try_files, Location matching priority, Reverse proxy + load balancing, HTTPS + redirect.

## Pending chapters
React extras (custom hooks, useReducer, JSX compiler), TypeScript extras (TS with React, enums/type guards), React useMemo/useCallback, TS `satisfies`/exhaustiveness; Auth extras (refresh tokens, cookie sessions); SQL extras (correlated subqueries/EXISTS, NOT NULL/UNIQUE column enforcement, procedure OUT params/IF); Mongo extras ($elemMatch, $addFields, ObjectId, compound-index explain); ES extras (match_phrase, fuzzy, highlight, date_histogram, BM25); Shell extras (functions, case, sed/awk/find, script args), Git extras (merge commits/conflicts, remotes, reset/revert); CI extras (Jenkins parallel/input/parameters, GHA caching/artifacts/reusable workflows/schedule); Docker extras (.dockerignore, HEALTHCHECK, networks), Kubernetes extras (ConfigMap/Secret env, probes, rolling updates, Ingress, HPA); then Nginx, Observability, Observability, Cloud tracks.

## Development history
### Session 31 (2026-12-06)
- New `js/lessons-prom.js` (164 lines): mini Prometheus engine (exposition parser, scrape config validator, PromQL subset, alert rules) + Monitoring lesson (2 chapters, 4 MCQs, assignment) + Prometheus lesson (3 chapters, 4 MCQs, assignment) + Kubernetes chapter "ConfigMaps, Secrets, probes and rolling updates" (+2 MCQs).
- `js/lessons-docker.js` +24/−2: `kube()` ConfigMap/Secret collection, env/envFrom resolution, probe validation, RollingUpdate simulation + rollout log line; Secret no longer "unsupported kind". `js/app.js` +1 (prom branch in `runCode`), `index.html` +1 (script tag).
- Code lines: 190 added, 2 modified (`git diff --numstat`).
- Tests: `node --check` on all JS; Node harness: all 6 new exercises reject their starter and pass with a reference solution; base64 Secret variant passes; missing Secret gives one "not found" error; existing K8s chapters still reject starters and their syntax samples produce no errors; PromQL error paths (rate without range) give messages. Headless Chromium from file:// at 1200px and 375px: Prometheus/Monitoring/Kubernetes Check buttons reject starters, prom-agg passes after filling a solution, Run prints query results, no horizontal scroll (scrollWidth = viewport), 0 console errors.
- Bugs fixed: error-ratio expected value in the draft test was wrong (8.33 → 8.26, total includes the 500s); duplicate "secret not found" errors (one per replica) deduplicated.

### Session 30 (2026-12-06)
- Added `js/lessons-nginx.js` (134 lines): mini nginx engine + Nginx lesson (4 chapters with checked exercises, 6 MCQs, assignment). `js/app.js` +1 (ngx branch in `runCode`), `index.html` +1 (script tag).
- Lines: 136 added, 0 modified (code). Total code lines now ~7,360 (excl. notes).
- Tests: `node --check` on all JS files OK; Node harness: every exercise fails on its starter code and passes with a reference solution, every syntax example passes `nginx -t`; Playwright/Chromium at 1280px and 375px: lesson renders, Run shows `nginx -t` output, a correct answer shows "Correct! Exercise passed.", no horizontal scroll, 0 console errors.
- Bugs fixed: starter config with a missing `;` after `listen 80` passed the config test (args swallowed) → listen parameters are now validated like real nginx.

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

### Session 6 (2026-12-04)
- New `js/lessons-responsive.js`: Responsive Design lessons (6 chapters, each checked at a set viewport width via `renderHidden`; 5 MCQs; responsive account dashboard assignment).
- New `js/challenges.js`: Daily Challenges module (4 banking JS challenges, rotating daily pick, Submit runs in the Worker with a test, time vs target, progress saved as `chal:<id>`).
- `js/lessons.js`: HTML5 Tables chapter (statement table, checked). `js/app.js`: challenges route; guard for debounced preview. `js/data.js`: Challenges marked ready. `index.html`: 2 script tags.
- Code lines: 193 added, 2 modified (`git diff --numstat`).
- Tests: `node --check` on all JS; headless Chromium: every Responsive exercise rejects the starter and passes with a correct solution, quiz 5/5 completes the topic, Tables check rejects then passes, challenges reject the starter / pass correct code and solved count persists after reload, playground still runs, theme toggle, 375px view of lesson and challenges has no horizontal scroll. 0 console errors.
- Bugs fixed: debounced live preview fired after navigating away (null `.value` error) — now checks the iframe still exists.

### Session 7 (2026-12-04)
- New `js/lessons-extras.js`: 3 CSS3 chapters (Positioning, Transitions and animations, Custom properties) and 3 JavaScript chapters (Strings, ES6 classes, Error handling), each with explanation, syntax, banking example and a checked exercise; 3 extra MCQs for each topic.
- New `js/notes.js`: Notes module (per-topic notes, autosave, filter, .txt export).
- `js/app.js`: notes route. `js/data.js`: Notes marked ready. `index.html`: 2 script tags. `css/styles.css`: notes layout (2 columns, 1 under 800px).
- Code lines: 206 added, 1 modified (`git diff --numstat`).
- Tests: `node --check` on all JS; headless Chromium: all 6 new exercises reject the starter and pass with a correct solution, JavaScript quiz 8/8 passes, notes save per topic and survive reload, filter and click-to-open work, export downloads `academy-notes.txt`, theme toggle, playground and challenges still render, 375px view of CSS3 lesson and Notes has no horizontal scroll. 0 console errors.
- Bugs fixed: opening the app directly at `#notes` threw "notesPage is not defined" (app.js renders before notes.js loads) — guarded and re-rendered once notes.js loads.
- Note: learners who completed CSS3/JavaScript earlier keep the completed checkbox; the new chapters show as unchecked exercises.

### Session 8 (2026-12-04)
- New `js/lessons-async.js`: 3 JavaScript chapters (Promises, async/await, Fetch API and JSON), each with explanation, syntax, banking example and a checked exercise; 4 extra MCQs (JavaScript quiz now 12).
- `js/app.js`: `runJS` Worker now awaits promise test results, waits 300ms so async console.log output is captured, reports unhandled rejections, and provides a mock `fetch` (`/api/accounts`, `/api/transactions`, 404 otherwise, 50ms delay). Lesson pages get a "📝 My notes for this topic" button that opens Notes on that topic. `index.html`: script tag.
- Code lines: 85 added, 1 modified (`git diff --numstat` incl. new file 76).
- Tests: `node --check` on all JS; headless Chromium: each async exercise rejects the starter and passes with a correct solution, async log appears via Run, older Error-handling exercise still passes, `while(true){}` still times out after 3s, quiz 12/12 passes, notes button preselects the topic, 375px lesson view has no horizontal scroll. 0 console errors.
- Bugs fixed: none found.

### Session 9 (2026-12-04)
- New `js/lessons-extras2.js`: DOM chapters Event bubbling and delegation, Fetch and render data; HTML5 chapters Audio and video, Accessibility (alt, labels, ARIA); each with explanation, syntax, banking example and a checked exercise; 2 extra MCQs each for DOM and HTML5.
- `js/app.js`: `runDOM` iframe gets a mock `fetch` (`/api/accounts`), its test runs inside an async wrapper 300ms after the learner code and is awaited. `js/challenges.js`: challenges may set `dom` to use the DOM runner; 2 new DOM challenges (Show/hide balance, Live character counter). `index.html`: script tag.
- Code lines: 118 added, 5 modified (`git diff --numstat` incl. new file 100).
- Tests: `node --check` on all JS; headless Chromium: all 4 new exercises reject the starter and pass with a correct solution, older DOM exercise (Selecting) still passes, both DOM challenges reject the starter and pass, JS challenge still passes, 375px view of DOM lesson and Challenges has no horizontal scroll. 0 console errors.
- Bugs fixed: fetch exercise failed even with correct code because the test ran before the async render finished (test now runs after a 300ms wait inside the same eval scope).

### Session 10 (2026-12-04)
- New `js/lessons-jquery.js`: jQuery topic (4 chapters with explanation, syntax, banking example and checked exercise; 6 MCQs; payee manager assignment). New `js/modules.js`: Interview Preparation and Quiz System modules. New `js/vendor/jquery-src.js` (jQuery 3.6.1 as a string, vendored library).
- `js/app.js`: `domRunner(..., lib)` marks the iframe; `runDOM` prepends `jqBoot()` (inlined jQuery + mocked `$.ajax`) for jQuery lessons; interview/quiz routes. `js/data.js`: both modules ready. `index.html`: 3 script tags. `css/styles.css`: Q&A and right/wrong quiz styles.
- Code lines: 179 added, 7 modified (`git diff --numstat`; vendored jQuery counted as its 2 lines).
- Tests: `node --check` on all JS; headless Chromium from file:// at 1200px and 375px: all 4 jQuery exercises pass with correct solutions and the starters are rejected, interview shows 13 questions, quiz shows 10 and grades/new quiz work, playground still runs, jQuery Lessons button on Frontend page, no horizontal scroll at 375px. 0 console errors.
- Bugs fixed: loading jQuery via `<script src>` in the sandboxed iframe fails from file:// ("Not allowed to load local resource") — now inlined from a string.

### Session 11 (2026-12-04)
- New `js/lessons-bootstrap.js`: Bootstrap topic (4 chapters with explanation, syntax, banking example and checked exercise using computed styles; 6 MCQs; account dashboard assignment). New `js/vendor/bootstrap-src.js` (Bootstrap 5.3.2 CSS as a string; the only offline copy available was the Bootswatch Cerulean build, so colors are slightly themed). New `js/dsa.js`: DSA Practice module (6 problems: highest balance, palindrome code, first duplicate, two-sum, sliding window, top merchant, balanced brackets (stack), sort by date; hints; saved as `dsa:<id>`).
- `js/app.js`: `runDOM` inlines Bootstrap CSS when the iframe has `data-lib="bootstrap"`; dsa route. `js/data.js`: DSA ready. `index.html`: 3 script tags.
- Code lines: 164 added, 2 modified (`git diff --numstat`; vendored CSS counted as its 2 lines).
- Tests: `node --check` on all JS; headless Chromium from file:// at 1200px and 375px: all 4 Bootstrap exercises reject the starter and pass with a correct solution, all 6 DSA problems reject the starter and pass with a correct solution, jQuery exercise still passes (regression), Bootstrap Lessons button on Frontend page, playground renders, no horizontal scroll at 375px. 0 console errors.
- Bugs fixed: none found.

### Session 12 (2026-12-04)
- New `js/lessons-react.js`: React topic (6 chapters: components/createElement, props, useState + events, lists/keys, controlled forms, useEffect + fetch; each with explanation, syntax, banking example and a checked exercise; 7 MCQs; mini banking dashboard assignment). New `js/vendor/react-src.js` (React 19.2.8 + ReactDOM client bundled with esbuild from local node_modules, as a string).
- `js/app.js`: `runDOM` inlines React when the iframe has `data-lib="react"`. `js/lessons-jquery.js`: Effects chapter (hide/show/fade/slideToggle, test uses `$.fx.off`) + 1 MCQ. `js/dsa.js`: 2 problems (balanced brackets with a stack, stable sort by date without mutating input). `css/styles.css`: long code-like words in chapter text wrap. `index.html`: 2 script tags.
- Code lines: 172 added, 2 modified (`git diff --numstat`; vendored React counted as its 2 lines).
- Tests: `node --check` on all JS; headless Chromium from file:// at 1200px and 375px: all 6 React exercises and the jQuery Effects exercise reject the starter and pass with a correct solution (state/form tests click buttons and type into controlled inputs, form test also requires preventDefault), jQuery Selectors still passes (regression), both new DSA problems reject the starter and pass (maxBalance regression passes), React Lessons button on Frontend page, theme toggle, quiz/playground/Bootstrap/dashboard have no horizontal scroll at 375px. 0 console errors.
- Bugs fixed: 375px React lesson scrolled horizontally because of a long unbreakable `ReactDOM.createRoot(...)` word in the text (`overflow-wrap: anywhere`); form exercise starter navigated the sandbox on submit and timed out (test now intercepts submit).

### Session 13 (2026-12-04)
- New `js/lessons-ts.js`: TypeScript topic (5 chapters: basic types, typed functions, interfaces/type aliases, unions + narrowing, generics; each with explanation, syntax, banking example and a checked exercise compiled by the real TS compiler; 6 MCQs; typed account service assignment). New `js/vendor/typescript-src.js` (TypeScript 6.0.3 compiler minified + lib .d.ts files, lazy-loaded).
- `js/app.js`: `runCode()` picks `runTS` for `lang: "ts"` lessons (Run and Check). `js/lessons-react.js`: chapters Lifting state up and useContext (theme toggle) + 1 MCQ. `js/modules.js`: Interview sections "React / jQuery" (3 Q&A) and "DSA" (2 Q&A). `index.html`: script tag.
- Code lines: 237 added, 2 modified (`git diff --numstat`; vendored compiler not counted, it is a generated library file).
- Tests: `node --check` on all JS; headless Chromium from file:// at 1200px and 375px: all 5 TS exercises reject the starter (type errors listed with line numbers, or missing annotation/narrowing hint) and pass with a correct solution, TS quiz 6/6 passes, assignment Run type-checks and logs, both new React exercises reject the starter and pass, React Components and JS Promises exercises still behave (regression), Interview shows 5 sections, TypeScript Lessons button on Frontend page, no horizontal scroll at 375px. 0 console errors.
- Bugs fixed: compiled TS starts with "use strict", which made indirect-eval declarations invisible to tests — stripped before running.

### Session 14 (2026-12-04)
- New `js/lessons-tailwind.js`: Tailwind CSS topic (5 chapters: spacing/sizing/typography utilities, colors + hover/focus states, flex/grid, responsive prefixes, dark: variant with a class toggle; each with explanation, syntax, banking example and a checked exercise using computed styles and the generated CSS; 6 MCQs; responsive themeable dashboard assignment). New `js/vendor/tailwind-src.js` (Tailwind 4.3.3 compiler from local node_modules, esbuild IIFE, lazy-loaded).
- `js/app.js`: `runDOM` is async and prepends compiled Tailwind CSS for `data-lib="tailwind"`. `index.html`: script tag.
- Code lines: 133 added, 2 modified (`git diff --numstat`; vendored compiler not counted, generated library file).
- Tests: `node --check` on all JS; headless Chromium from file:// at 1200px and 375px: all 5 Tailwind exercises reject the starter and pass with a correct solution, assignment Run works, Tailwind CSS Lessons button on the Frontend page, Bootstrap grid exercise still behaves (regression), no horizontal scroll at 375px. 0 console errors.
- Bugs fixed: none found.

### Session 15 (2026-12-04)
- New `js/lessons-ts2.js`: TypeScript chapters Classes and access modifiers (private/protected/readonly, parameter properties, implements) and Utility types (Partial, Pick, Omit, Readonly, Record), each with explanation, syntax, banking example and a compiler-checked exercise; 2 MCQs (TS quiz now 8).
- `js/challenges.js`: TypeScript challenge (typed fee calculator, `lang: "ts"` + `needs`) and React challenge (savings jar with useState, `lib: "react"`). `js/app.js`: `runCode(..., ts)` so a Run button inside `[data-ts]` type-checks. `js/modules.js`: Interview section "TypeScript / Tailwind" (3 Q&A). `index.html`: script tag.
- Code lines: 85 added, 6 modified (`git diff --numstat` incl. new file 61).
- Tests: `node --check` on all JS; headless Chromium from file:// at 1200px and 375px: both new TS exercises reject the starter and pass with a correct solution, TS basics starter still rejected (regression), TS and React challenges reject the starter and pass, TS challenge Run compiles, JS challenge still passes, Interview shows the new section, no horizontal scroll at 375px on Challenges/TypeScript/Interview. 0 console errors.
- Bugs fixed: none found (loosened the TS challenge union regex so any literal order passes).

### Session 16 (2026-12-05)
- New `js/lessons-angular.js`: Angular topic, concepts-first (5 chapters: components/@Input/@Output, templates and data binding, services + dependency injection, routing with params/guards, pipes + signals; each with real Angular syntax, banking example and a TS exercise checked by the compiler + tests; 6 MCQs; mini Angular account module assignment).
- `js/lessons-react.js`: useReducer chapter (transaction reducer, reducer unit-tested + UI clicks) + 1 MCQ. `index.html`: script tag.
- Code lines: 171 added, 0 modified (`git diff --numstat` incl. new file 143).
- Tests: `node --check` on all JS; headless Chromium from file:// at 1200px and 375px: all 5 Angular exercises and the useReducer exercise reject the starter and pass with a correct solution, useContext starter still rejected (regression), Angular quiz 6/6, assignment Run type-checks and logs, Angular Lessons button on Frontend page, theme toggle switches to dark, no horizontal scroll at 375px. 0 console errors.
- Bugs fixed: none found.

### Session 19 (2026-12-05)
- New `js/lessons-express.js`: mini Express stand-in appended to NODE_PRELUDE; Express.js lesson (4 chapters, 6 MCQs, assignment) and REST APIs lesson (3 chapters, 6 MCQs, assignment); Express rate-limit Node Daily Challenge.
- `js/lessons-node.js`: NODE_PRELUDE `const`→`var` (so it can be extended), `inject()` accepts a headers argument. `js/app.js`: `runCode(..., node)` flag + Run passes `[data-node]`. `js/challenges.js`: node challenges wrapped in `data-node`, Submit prepends NODE_PRELUDE. `index.html`: script tag.
- Code lines: 240 added, 8 modified (`git diff --numstat`, new file 231).
- Tests: `node --check` on all JS; headless Chromium from file:// at 1200px and 375px: all 7 new exercises reject the starter and pass with a correct solution, Node challenge rejects starter / passes solution / Run executes, Node modules starter still rejected (regression), no horizontal scroll at 375px on both lessons and Challenges. 0 console errors.
- Bugs fixed: none found.

### Session 20 (2026-12-05)
- New `js/lessons-auth.js`: crypto / bcryptjs / jsonwebtoken stand-ins appended to NODE_PRELUDE; Authentication lesson (3 chapters: bcrypt register/login, JWT + Bearer middleware, roles + ownership 403; 6 MCQs; secure banking API assignment).
- `js/modules.js`: Interview section "Express, REST and Auth" (4 Q&A: middleware, PUT vs PATCH, 401 vs 403, session vs JWT). `index.html`: script tag.
- Code lines: 157 added, 0 modified (`git diff --numstat`, new file 150).
- Tests: `node --check` on all JS; Node script: SHA-256 and HMAC match Node's crypto on 4 inputs (incl. UTF-8 and a >64-byte key), JWT verify rejects a wrong secret, bcrypt compare true/false; headless Chromium from file:// at 1200px and 375px: all 3 exercises reject the starter and pass with a correct solution, Run prints hashed users, Express starter still rejected (regression), interview section shown, no horizontal scroll at 375px. 0 console errors.
- Bugs fixed: none found.

### Session 21 (2026-12-05)
- New `js/lessons-sql.js`: in-Worker SQL engine subset + seeded banking schema; SQL lesson (3 chapters, 6 MCQs, assignment) and MySQL lesson (2 chapters, 5 MCQs, assignment). No offline sql.js/sqlite found, so the engine is hand-written.
- `js/app.js`: `runCode` routes `lang: "sql"` lessons. `js/modules.js`: Interview section "SQL" (2 Q&A). `index.html`: script tag.
- Code lines: 243 added, 0 modified (`git diff --numstat`, new file 237).
- Tests: `node --check` on all JS; Node script exercising every statement type, NULL handling, LIKE/IN/BETWEEN, GROUP BY/HAVING, CREATE TABLE with constraints, error messages; headless Chromium from file:// at 1200px and 375px: all 5 exercises reject the starter and pass with a correct solution, Run prints the result table, Auth starter still rejected (regression), no horizontal scroll at 375px. 0 console errors.
- Bugs fixed (during development): select-list aliases picked up trailing whitespace (token end offset was overwritten by whitespace matches); INSERT into seeded tables didn't auto-fill id.

### Session 22 (2026-12-05)
- New `js/lessons-joins.js`: Joins lesson (4 chapters: INNER JOIN + aliases, LEFT JOIN anti-join, joins + GROUP BY, IN (SELECT) subqueries; 6 MCQs; statement-queries assignment), Indexes lesson (2 chapters: CREATE INDEX + EXPLAIN, composite + UNIQUE; 5 MCQs; index-plan assignment), SQL Daily Challenge (richest customer per city).
- `js/lessons-sql.js`: engine gains JOIN/LEFT JOIN with aliases, qualified-column output names (`c.name` → `name`), uncorrelated `IN (SELECT ...)`, `CREATE [UNIQUE] INDEX`, unique checks on INSERT, simplified `EXPLAIN`; `src` exposed to tests. `js/app.js`: `runCode(..., sql)` + Run passes `[data-sql]`. `js/challenges.js`: `data-sql` wrapper, Submit via `sqlProgram`. `js/modules.js`: 2 SQL interview Q&A (joins, when not to index). `index.html`: script tag.
- Code lines: 189 added, 13 modified (`git diff --numstat`, new file 156).
- Tests: `node --check` on all JS; Node script: inner/left/3-table joins, anti-join, join + GROUP BY, subquery, SELECT * over a join, qualified single-table columns, CREATE INDEX + EXPLAIN ref/ALL, UNIQUE index rejecting existing and inserted duplicates; headless Chromium from file:// at 1200px and 375px: all 6 new exercises reject the starter and pass with a correct solution, Run prints the result table, SQL challenge rejects starter / passes solution / Run works, SQL Group-by starter still rejected and JS challenge still checks (regression), Database track shows Joins and Indexes Lessons buttons, no horizontal scroll at 375px. 0 console errors.
- Bugs fixed (during development): ORDER BY over joined rows threw "Cannot assign to read only property 'c.name'" (hidden alias keys now writable).

### Session 23 (2026-12-05)
- New `js/lessons-procs.js`: Stored Procedures lesson (3 chapters: CREATE PROCEDURE/CALL, transactions in a transfer procedure, ROLLBACK of a fee batch; 5 MCQs; safe-transfer assignment) and Database Design lesson (2 chapters: ER/keys/junction table, 1NF–3NF split of a denormalised loan table; 5 MCQs; schema-design assignment).
- `js/lessons-sql.js`: engine gains CREATE PROCEDURE / CALL with IN parameters, START TRANSACTION / COMMIT / ROLLBACK. `index.html`: script tag.
- Code lines: 149 added, 1 modified (`git diff --numstat`, new file 133).
- Tests: `node --check` on all JS; Node script: all 5 new exercises reject the starter and pass with a correct solution, existing SQL lessons still load; headless Chromium from file:// at 1280px and 375px: both lessons render, transfer exercise passes via the Check button at 375px, no horizontal scroll. 0 console errors.
- Bugs fixed (during development): `INSERT INTO t VALUES (...)` without a column list failed on a freshly CREATEd (empty) table ("column count doesn't match").

### Session 24 (2026-12-05)
- New `js/lessons-mongo.js`: in-Worker mini MongoDB engine + MongoDB lesson (2 chapters, 4 MCQs, search-API assignment), Documents lesson (also used for Collections; 2 chapters, 4 MCQs, modelling assignment), Aggregation lesson (2 chapters, 4 MCQs, reports assignment).
- `js/app.js`: `runCode` routes `lang: "mongo"` (1 line). `index.html`: script tag.
- Code lines: 258 added, 0 modified (`git diff --numstat`; new file 256).
- Tests: `node --check` on all JS; Node script: all 6 exercises reject the starter and pass with a correct solution; headless Chromium from file:// at 1280px and 375px: aggregation exercise passes via Check, Run shows output/errors in the console panel, no horizontal scroll (scrollWidth = viewport), 0 console errors.
- Bugs fixed (during development): cursor helper methods were enumerable and cluttered console output (now non-enumerable); `insertOne()` with no argument gave a cryptic JSON error (now a clear message).

### Session 25 (2026-12-05)
- New `js/lessons-atlas.js`: MongoDB Atlas lesson (3 chapters with explanation, runnable syntax, real-world example and checked exercise; 5 MCQs; "move the bank API to Atlas" assignment), `ATLAS_PRELUDE` (`require("mongodb")` MongoClient stand-in, `process.env`), Mongo Daily Challenge (low-balance alert list via $lookup).
- `js/lessons-mongo.js`: indexes in the mini engine (createIndex/getIndexes/dropIndex, unique enforcement, find().explain()). `js/app.js`: `runCode` mongo flag for `data-mongo` runners. `js/challenges.js`: mongo Run/Submit. `js/modules.js`: MongoDB interview section (4 Q&A). `index.html`: script tag.
- Code lines: 114 added, 9 modified (`git diff --numstat` 26/9 + new file 88).
- Tests: `node --check` on all JS; headless Chromium at 1280px and 375px: each Atlas exercise rejects its starter (unencoded password → MongoParseError) and passes with a correct solution, Mongo challenge solves, interview MongoDB section renders, existing MongoDB chapter still passes, no horizontal scroll at 375px. 0 console errors.
- Bugs fixed: learner's `const { MongoClient } = require(...)` clashed with the prelude class (renamed to `__MongoClient`); async exercise test was evaluated before the async code finished (test now `wait(100).then(...)`).

### Session 26 (2026-12-05)
- New `js/lessons-es.js`: mini Elasticsearch engine + `ES_PRELUDE`; lessons Elasticsearch/Indexing (3 chapters), Searching (2), Kibana (1), each chapter with explanation, runnable syntax, real-world example, checked exercise; 5+4+3 MCQs; 3 assignments; ES Daily Challenge.
- `js/app.js`: `runCode` `es` flag + `data-es`; `js/challenges.js`: es Run/Submit; `index.html`: script tag.
- Code lines: 211 added, 4 modified (`git diff --numstat` 6/4 + new file 205).
- Tests: `node --check` on all JS; Node harness: all 6 exercises + challenge pass with reference solutions, starters fail; headless Chromium at 1280px and 375px: ES chapter Check passes, Run shows output, Searching/Kibana render, challenge listed, no horizontal scroll. 0 console errors.
- Bugs fixed: none found.

### Session 27 (2026-12-05)
- New `js/lessons-sh.js`: in-Worker mini bash + mini git engine; lessons Linux (3 chapters), Shell Scripting (2), Git and GitHub (2), each chapter with explanation, runnable syntax, real-world example, checked exercise; 5+5+4 MCQs; 3 assignments.
- `js/app.js`: `runCode` `sh` flag + `data-sh` (3 added, 2 modified). `index.html`: script tag.
- Code lines: 248 added, 2 modified (`git diff --numstat`; new file 244).
- Tests: `node --check` on all JS; Node vm harness: all 7 exercises reject their starter and pass with a reference solution, every syntax example and assignment snippet runs without shell errors, error paths (unknown command, missing file + $?, unterminated if) give bash-style messages; headless Chromium from file:// at 1280px and 375px: Shell vars exercise passes via Check, loops starter fails, Linux pipeline Run prints uniq -c output and Check passes, DevOps page lists the 3 lessons, existing ES chapter still checks, no horizontal scroll (scrollWidth = viewport), 0 console errors.
- Bugs fixed (during development): head/tail -n flag rejected by the option parser; unterminated if reported "missing elif" instead of "fi".

### Session 28 (2026-12-06)
- New `js/lessons-cicd.js`: mini Jenkins + mini GitHub Actions runner on top of the mini bash; lessons Jenkins (2 chapters), CI/CD (2), GitHub Actions (2), each with explanation, runnable syntax, real-world example, checked exercise; 5 MCQs each; 3 assignments.
- `js/app.js`: `runCode` `ci` branch (1 added). `index.html`: script tag (1 added).
- Code lines: 209 added, 0 modified (`git diff --numstat`; new file 207).
- Tests: `node --check` on all JS; Node vm harness: all 6 exercises reject their starter and pass with a reference solution, every syntax example and assignment runs without engine errors; headless Chromium from file:// at 1280px and 375px: Check rejects starter / passes solution for jenkins-basics, gha-matrix-deploy, cicd-promote; Run prints the pipeline log; Linux lesson still checks; DevOps page lists 6 lessons; no horizontal scroll; 0 console errors.
- Bugs fixed (during development): unescaped `${BUILD_NUMBER}` inside a template literal crashed the file; `environment { K = 'v' }` lost its value ('=' token dropped); docker tag didn't expand $VARS; CI/CD fragment syntax example detected as YAML (wrapped in pipeline { }).

### Session 29 (2026-12-06)
- New `js/lessons-docker.js`: mini Dockerfile builder/linter with layer cache + size estimate, mini docker CLI, compose validator, mini Kubernetes validator/scheduler; lessons Docker (5 chapters) and Kubernetes (2), each with explanation, runnable syntax, real-world example, checked exercise; 5 MCQs each; 2 assignments.
- `js/app.js`: `runCode` `dk` branch (1 added). `index.html`: script tag (1 added).
- Code lines: 186 added, 0 modified (`git diff --numstat`; new file 184).
- Tests: `node --check` on all JS; Node vm harness: all 7 exercises reject their starter and pass with a reference solution; every syntax example and both assignments run without engine errors. Headless Chromium from file:// at 1280px and 375px: docker-cache Check rejects starter / passes solution, docker-cli Run prints containers, k8s Run prints validation errors, Jenkins lesson still runs, no horizontal scroll, 0 console errors.
- Bugs fixed (during development): node:20-slim size estimate made a correct cache solution exceed the size limit (adjusted to 200MB); Service task text said 3 endpoints while the test required 4.

## Next session objectives (Session 32)
1. Grafana lesson (`devops:grafana`, `lang: "prom"`): dashboard JSON model (panels, targets with PromQL, units, thresholds), template variables ($instance) substituted into queries, a mini panel renderer validating each query through `query()`; 2 chapters with checked exercises + MCQs. Completes DevOps Observability.
2. PromQL extras (1 chapter): `histogram_quantile` over seeded `http_request_duration_seconds_bucket`, recording rules (`record:`), `offset`.
3. Optional: CI/Docker/Nginx/Prometheus Daily Challenge (needs `data-ci`/`data-dk`/`data-ngx`/`data-prom` branch in Run/Submit); 2 DevOps interview Q&A (K8s probes/rollouts, Prometheus pull model).
4. Known limitations: mini PromQL has no functions beyond rate/increase, no `on()/ignoring()/group_left`, `offset`, `bool`, subqueries, topk, histogram_quantile, counter resets or extrapolation; rules have no recording rules and assume conditions held for the whole 10 min window. kube has no namespaces, limits, volumes from ConfigMaps or real probe failures; mini nginx limitations unchanged (no rewrite/map/@named/nested locations, regex captures, ip_hash).
Budget: 500 lines.

## Previous objectives (Session 31)
1. Kubernetes extras chapter (ConfigMap/Secret → env/envFrom, probes, rolling update simulation). ✅
2. Monitoring + Prometheus lessons with mini PromQL evaluator and alert rules. ✅ (Monitoring 2 chapters, Prometheus 3, 8 MCQs + 2 K8s MCQs, 2 assignments)
3. Optional challenge / interview Q&A — not done.

## Previous-previous objectives (Session 31, original)
1. Kubernetes extras (1 chapter): ConfigMap/Secret → env/envFrom, readiness/liveness probes, rolling update simulation (maxSurge/maxUnavailable) in `__dkEngine.kube`.
2. DevOps Observability kickoff: Monitoring + Prometheus lesson (`devops:monitoring`, `devops:prometheus`): metrics types, scrape config, a mini PromQL evaluator (rate, sum by, thresholds) on seeded bank API series; alert rule exercise.
3. Optional: CI/Docker/Nginx Daily Challenge (needs `data-ci`/`data-dk`/`data-ngx` branch in Run/Submit); 2 Docker/K8s/Nginx interview Q&A.
4. Known limitations: mini nginx has no rewrite, map, named locations (@), nested locations, alias, gzip/limit_req behaviour (parsed only), regex captures, health checks/max_fails or ip_hash/least_conn; `server_name` wildcards/regex not matched.
Budget: 500 lines.

## Previous objectives (Session 30)
1. Nginx lesson with mini parser + router. ✅ (4 chapters, 6 MCQs, assignment)
2. Kubernetes extras — not done (moved to Session 31).
3. Optional challenge / interview Q&A — not done.

## Previous-previous objectives (Session 30, original)
1. Nginx lesson (`devops:nginx`): server blocks, location matching (prefix/exact/regex priority), proxy_pass to upstreams with load balancing, static files + try_files, TLS redirect — with an in-Worker mini nginx.conf parser + request router and checked exercises (`lang: "dk"` or a new `ngx`).
2. Kubernetes extras: ConfigMap/Secret → env, readiness/liveness probes, rolling update simulation (maxUnavailable), 1 extra chapter.
3. Optional: CI/Docker Daily Challenge (needs `data-ci`/`data-dk` branch in Run/Submit); 2 Docker/K8s interview Q&A.
4. Known limitations: mini Docker has no .dockerignore, HEALTHCHECK, networks, ARG substitution; compose has no networks/healthcheck conditions; kube has no namespaces, limits, ConfigMap usage, probes or rollouts; YAML parser has no anchors/flow maps (compose `depends_on: [a]` inline list works).
Budget: 500 lines.

## Previous objectives (Session 29)
1. Docker lesson with mini builder/linter. ✅ (5 chapters incl. CLI + compose)
2. Kubernetes lesson with validator + scheduler. ✅ (2 chapters)
3. Optional CI challenge / interview Q&A — not done.

## Previous-previous objectives (Session 29, original)
1. DevOps Containers: Docker lesson (`devops:docker`): Dockerfile (FROM/WORKDIR/COPY/RUN/ENV/EXPOSE/CMD), layers + cache, build/run/ps/logs, volumes, docker compose — with an in-Worker mini Dockerfile builder/linter (layer list, cache hits, image size estimate) and checked exercises.
2. Kubernetes lesson (`devops:kubernetes`): Pod/Deployment/Service YAML (reuse the YAML parser from lessons-cicd.js), replicas, labels/selectors, a validator + mini scheduler exercise.
3. Optional: Shell or CI Daily Challenge (`lang: "ci"` needs a `data-ci` branch in Run/Submit); 2 CI/CD interview Q&A.
4. Known limitations: loop guard covers simple for/while/do loops only; challenge timer starts at page render; vendor strings load on every page; mini Jenkins has no parallel/input/parameters/agent labels/credentials; mini GHA YAML has no anchors, flow maps or multi-doc, `if:` only supports ==/!= on simple values, no cache/artifacts/services.
Budget: 500 lines.

## Previous objectives (Session 28)
1. Jenkins + CI/CD lessons with mini pipeline runner. ✅ (2 + 2 chapters)
2. GitHub Actions lesson with YAML parser + validator. ✅ (2 chapters, also runs the workflow)
3. Optional Shell challenge / interview Q&A / sed-awk — not done.

## Previous-previous objectives (Session 28, original)
1. DevOps Automation: Jenkins + CI/CD lessons (`devops:jenkins`, `devops:ci-cd`): stages, agents, declarative Jenkinsfile syntax, with an in-Worker mini pipeline runner that runs stage steps through the mini bash and fails on non-zero exit; checked exercises.
2. GitHub Actions lesson (`devops:github-actions`): workflow YAML (on, jobs, steps, uses/run, matrix, secrets) with a small YAML-subset parser + validator exercise.
3. Optional: Shell Daily Challenge (`lang: "sh"` in challenges.js; needs a `data-sh` branch in Run/Submit); 2 Linux/Git interview Q&A; sed/awk/find in the mini bash.
4. Known limitations: loop guard covers simple for/while/do loops only; challenge timer starts at page render; vendor strings load on every page; mini bash has no functions, case, arrays, sed/awk/find, here-docs or script args ($1, $#), no word splitting inside double-quoted assignments edge cases; git merge is fast-forward only, no remotes/diff/reset.
Budget: 500 lines.

## Previous objectives (Session 27)
1. Linux + Shell lessons with mini shell. ✅ (3 + 2 chapters)
2. Git/GitHub lesson with mini git. ✅ (2 chapters, git built into the mini bash)
3. Optional ES interview Q&A / match_phrase — not done.

## Previous-previous objectives (Session 27, original)
1. DevOps kickoff: Linux + Shell lessons (`devops:linux`, `devops:shell`) with an in-Worker mini shell (`lang: "sh"`): in-memory filesystem, ls/cd/pwd/cat/echo/mkdir/touch/rm/grep/wc/head, pipes and > redirection, variables; checked exercises on bank log files.
2. Git/GitHub lesson (`devops:git-github`) with a mini git model (init/add/commit/branch/checkout/log) exercise.
3. Optional: 2 Elasticsearch interview Q&A; ES extras (match_phrase, highlight).
4. Known limitations: loop guard covers simple for/while/do loops only; challenge timer starts at page render; vendor strings load on every page; mini ES is synchronous, single shard, TF-IDF instead of BM25, no match_phrase/fuzzy/nested/date math; empty `query: {}` throws parsing_exception (as real ES).
Budget: 500 lines.

## Previous objectives (Session 26)
1. Elasticsearch lesson with mini engine. ✅ (3 chapters)
2. Searching + Kibana lessons. ✅ (2 + 1 chapters)
3. Optional: ES Daily Challenge ✅; interview Q&A / SQL EXISTS — not done.

## Previous-previous objectives (Session 26, original)
1. Database Phase 3 kickoff: Elasticsearch lesson (`database:elasticsearch`, `database:indexing`): an in-Worker mini Elasticsearch (`lang: "es"`): PUT index with mappings (text vs keyword), POST _doc, analyzer (lowercase + whitespace/punctuation tokenizer), inverted index, GET _search with match / term / bool (must/filter/should) and simple relevance scoring (TF-IDF-like); checked exercises on banking transaction descriptions.
2. Searching lesson (`database:searching`): range filters, sort, from/size pagination, terms + avg aggregations; Kibana lesson as concepts (Discover, KQL syntax, dashboards) with a KQL-to-query exercise.
3. Optional: Elasticsearch Daily Challenge + 2 interview Q&A; SQL correlated subqueries / EXISTS.
4. Known limitations: loop guard covers simple for/while/do loops only; challenge timer starts at page render; vendor strings load on every page; mini Mongo: numeric _id, explain only checks the leftmost key of top-level query fields, no $elemMatch/$addFields, $lookup without pipelines; MongoClient stand-in has no real network/auth.
Budget: 500 lines.

## Previous objectives (Session 25)
1. MongoDB Atlas lesson with createIndex + explain and Node driver syntax. ✅ (3 chapters)
2. Mongo Daily Challenge + interview Q&A. ✅ (1 challenge, 4 Q&A in a new MongoDB section)
3. Optional SQL extras / DevOps start — not done.

## Previous-previous objectives (Session 25, original)
1. MongoDB Atlas lesson (`database:mongodb-atlas`): concepts (clusters, connection strings, network access, users/roles, indexes with createIndex + explain in the mini engine), Node driver syntax with async/await; checked exercises on the mini engine.
2. Mongo Daily Challenge (`lang: "mongo"` in challenges.js) + 2 interview Q&A (MongoDB vs SQL, embedding vs referencing) + 2 on transactions/normalisation.
3. Optional: SQL correlated subqueries / EXISTS; NOT NULL / UNIQUE enforcement; start DevOps track (Linux/Shell basics) if budget remains.
4. Known limitations: loop guard covers simple for/while/do loops only; challenge timer starts at page render; vendor strings load on every page; SQL engine limits as before; mini Mongo: numeric _id instead of ObjectId, no indexes, no $elemMatch/$addFields, $lookup without pipelines, sync API (real driver is async).
Budget: 500 lines.

## Previous objectives (Session 24)
1. MongoDB lesson with mini db.collection API. ✅ (MongoDB + Documents/Collections, 4 chapters)
2. Aggregation lesson. ✅ (2 chapters incl. $lookup/$unwind)
3. Optional SQL extras / interview Q&A — not done.

## Previous-previous objectives (Session 24, original)
1. Database Phase 2 kickoff: MongoDB lesson (`database:mongodb`, `database:collections`, `database:documents`): an in-Worker mini `db.collection` API (insertOne/insertMany, find with query operators $eq/$gt/$lt/$in/$and/$or, projection, sort/limit, updateOne with $set/$inc, deleteOne) on seeded banking documents; new `lang: "mongo"`.
2. Aggregation lesson (`database:aggregation`): $match, $group ($sum/$avg/$count), $sort, $project, $lookup (simple).
3. Optional: SQL correlated subqueries / EXISTS; enforce NOT NULL / UNIQUE column constraints; 2 interview Q&A on transactions/normalisation.
4. Known limitations: loop guard covers simple for/while/do loops only; challenge timer starts at page render; vendor strings still load on every page; SQL engine: no RIGHT/FULL JOIN, no correlated subqueries, procedures support IN params only (no OUT/DECLARE/IF), transactions are single-session snapshots, types/column constraints not enforced.
Budget: 500 lines.

## Previous objectives (Session 23)
1. Stored Procedures lesson with CREATE PROCEDURE/CALL + transactions. ✅ (3 chapters)
2. Database Design lesson. ✅ (2 chapters)
3. Optional correlated subqueries / constraint enforcement — not done.

## Previous-previous objectives (Session 23, original)
1. Stored Procedures lesson (`database:stored-procedures`): engine support for a minimal `CREATE PROCEDURE name(IN p INT) BEGIN ... END` + `CALL name(args)` (parameter substitution into the body statements), plus transactions `START TRANSACTION` / `COMMIT` / `ROLLBACK` (snapshot of db) with a transfer exercise.
2. Database Design lesson (`database:database-design`): ER modelling, keys, 1NF–3NF normalisation; exercise: CREATE TABLEs splitting a denormalised table, checked via `db.<table>.cols`.
3. Optional: correlated subqueries / EXISTS; enforce NOT NULL / UNIQUE column constraints from CREATE TABLE.
4. Known limitations: loop guard covers simple for/while/do loops only; challenge timer starts at page render; vendor strings still load on every page; SQL engine: no RIGHT/FULL JOIN, no correlated subqueries, ambiguous bare columns resolve to the first table instead of erroring, EXPLAIN is heuristic, types/column constraints not enforced, string comparison case-sensitive except LIKE.
Budget: 500 lines.

## Previous objectives (Session 22)
1. Joins lesson with engine JOIN support. ✅ (4 chapters incl. subqueries)
2. Indexes lesson. ✅ (2 chapters, CREATE INDEX + EXPLAIN); Database Design — not done.
3. SQL Daily Challenge + subqueries. ✅

## Previous objectives (Session 21)
1. Database Phase 1 kickoff: SQL/MySQL lessons with an offline SQL engine. ✅ (hand-written in-Worker subset)
2. SQL interview questions. ✅ (2); SQL Daily Challenge — not done.
3. Optional React/TS/auth extras — not done.

## Previous-previous objectives (Session 21, original)
1. Database Phase 1 kickoff: MySQL/SQL lesson (`database:mysql`/`database:sql`). Check for an offline SQL engine (e.g. sql.js/sqlite wasm in local node_modules) to vendor lazily like TypeScript; otherwise a tiny in-Worker SQL subset. Chapters: SELECT/WHERE/ORDER BY, INSERT/UPDATE/DELETE, aggregates + GROUP BY, with checked queries on a banking schema.
2. 2 SQL interview questions; optional SQL Daily Challenge.
3. Optional: React useMemo/useCallback; TS `satisfies` + exhaustiveness (`never`); auth refresh tokens.
4. Known limitations: loop guard covers simple for/while/do loops only; challenge timer starts at page render; vendor strings still load on every page; Node stand-in has no streams/Buffer (randomBytes returns an array with toString); Express stand-in: no res.redirect/cookies/static, async handlers resolving after inject returns aren't awaited.
Budget: 500 lines.

## Previous objectives (Session 20)
1. Authentication lesson (hashing, JWT, Bearer middleware, role 403). ✅
2. Express/REST interview questions. ✅ (4 incl. auth)
3. Optional React/TS extras — not done.

## Previous objectives (Session 19)
1. Express.js lesson with mini express() in NODE_PRELUDE. ✅
2. REST APIs chapters (design/status codes, validation, pagination) + Node Daily Challenge. ✅
3. Optional React/TS extras — not done.

## Previous objectives (Session 18)
1. Node.js concepts lesson with mock require (fs, path, events, http). ✅
2. Backend track lesson button + Node interview questions. ✅ (button appears automatically; 2 Q&A)
3. Optional React/TS extras — not done.

## Previous objectives (Session 18, original)
1. Backend Phase 1 kickoff: Node.js concepts lesson (`js/lessons-node.js`: modules/require, event loop, fs and http simulated). Plan: a Worker-side mock `require` exposing an in-memory `fs` (readFileSync/writeFileSync), `path`, `events` (EventEmitter) and an `http.createServer` stub whose handler the test calls with fake req/res objects.
2. Add Backend track lesson button + 1–2 Node interview questions.
3. Optional: React useMemo/useCallback chapter; TS `satisfies` + discriminated union exhaustiveness (`never`).
4. Known limitations: loop guard covers simple for/while/do loops only; challenge timer starts at page render; jquery/bootstrap/react vendor strings still load on every page (reuse lazy `loadTS`/`loadTW` pattern).
Budget: 500 lines.

## Previous objectives (Session 17)
1. React extras: custom hook useFetch (loading/error/data with mock fetch) with a checked exercise; optional Angular challenge in Daily Challenges (TS, e.g. an injectable service). ✅
2. TypeScript extras: enums, custom type guards (`x is T`), typing React props via interfaces (runtime-checked). ✅
3. Backend Phase 1 kickoff: Node.js concepts lesson — planned (see Session 18), not built.
4. Known limitations: loop guard covers simple for/while/do loops only; challenge timer starts at page render; jquery/bootstrap/react vendor strings still load on every page (reuse lazy `loadTS`/`loadTW` pattern).
Budget: 500 lines.

## Previous objectives (Session 16)
1. Angular topic (Frontend Phase 3): check local node_modules for @angular packages; otherwise a concepts-first lesson (components, templates/bindings, services + DI, routing) with runnable plain-TS exercises via `runTS` (e.g. a decorator-free component class, an injectable service).
2. TypeScript extras: TS with React (typed props via interfaces in comments + runtime checks), enums and custom type guards.
3. React extras: useReducer (transaction reducer) and a custom hook (useFetch) with checked exercises.
4. Known limitations: loop guard covers simple for/while/do loops only; challenge timer starts at page render; jquery/bootstrap/react vendor strings still load on every page (reuse lazy `loadTS`/`loadTW` pattern).
Budget: 500 lines.

## Previous objectives (Session 15)
1. TypeScript extras: classes with access modifiers, utility types (Partial, Pick, Omit, Readonly) with checked exercises; a TS challenge in Daily Challenges (challenges.js needs `lang: "ts"` → runTS).
2. Optional React challenge in Daily Challenges (DOM runner with `lib: "react"`); 1–2 Tailwind/TypeScript interview questions.
3. Angular topic research (Frontend Phase 3): check local node_modules for @angular packages; otherwise plan a concepts-first lesson (components, templates, services) with runnable plain-TS exercises.
4. Known limitations: loop guard covers simple for/while/do loops only; challenge timer starts at page render; jquery/bootstrap/react vendor strings still load on every page (reuse the lazy `loadTS`/`loadTW` pattern); Tailwind responsive exercise runs in a narrow iframe, so md: is verified through the generated CSS.
Budget: 500 lines.

## Previous objectives (Session 14)
1. Tailwind CSS topic (`js/lessons-tailwind.js`, Frontend Phase 3): utility classes, spacing/colors, flex/grid, responsive prefixes, dark: variant. Check for a local tailwindcss package / prebuilt CSS to vendor (offline); exercises checked with computed styles like Bootstrap.
2. TypeScript extras: classes with access modifiers, utility types (Partial, Pick, Omit, Readonly); a TS challenge in Daily Challenges (challenges.js would need `lang: "ts"` → runTS).
3. Optional React challenge in Daily Challenges (DOM runner with `lib: "react"`).
4. Known limitations: loop guard covers simple for/while/do loops only; challenge timer starts at page render; jquery/bootstrap/react vendor strings still load on every page (could reuse the lazy `loadTS` pattern); first TS check takes ~1s while the compiler loads.
Budget: 500 lines.

## Previous objectives (Session 13)
1. TypeScript topic (`js/lessons-ts.js`, Frontend Phase 3): types, interfaces, unions, generics, functions. Needs a TS→JS transform offline: `/opt/npm-tools/node_modules/typescript` exists but is ~9MB; prefer esbuild-wasm if present, else teach with a small type-stripping step plus JSDoc/`// @ts` explanations and checked runtime exercises.
2. React extras: useContext (theme/user), lifting state up between components; optional React challenge in Daily Challenges.
3. Add React/jQuery/DSA MCQs to the Interview Preparation module (3–4 questions).
4. Known limitations: loop guard covers simple for/while/do loops only; challenge timer starts at page render; jquery-src.js (~90KB), bootstrap-src.js (~235KB) and react-src.js (~195KB) load on every page (consider lazy loading via a script tag injected on first use).
Budget: 500 lines.

## Previous objectives (Session 12)
1. React topic (`js/lessons-react.js`): components/JSX, props, state (useState), lists/keys, events — needs React + a JSX transform offline; check what is available locally (no network), otherwise teach with `React.createElement` first and vendor later.
2. Optional jQuery chapter: effects (.hide/.show/.fadeIn/.slideToggle) with a checked exercise (use `$.fx.off = true` in tests).
3. Add DSA questions to the mixed Quiz pool or add 2–3 more DSA problems (stack: balanced brackets; sorting: sort transactions by date).
4. Known limitations: loop guard covers simple for/while/do loops only; challenge timer starts at page render; jquery-src.js (~90KB) and bootstrap-src.js (~235KB) load on every page (consider lazy loading).
Budget: 500 lines.

## Previous objectives (Session 11)
1. Bootstrap topic (`js/lessons-bootstrap.js`): grid, components, utilities, forms — vendor Bootstrap CSS the same offline way (string inlined into the runner iframe via a `lib` flag).
2. DSA Practice module: 4–6 banking-flavoured array/string/hash-map problems using the Worker runner with tests.
3. Optional jQuery chapter: effects (.hide/.fadeIn/.slideToggle) with a checked exercise.
4. Known limitation: loop guard covers simple for/while/do loops only; challenge timer starts at page render; jquery-src.js (~90KB) loads on every page.
Budget: 500 lines.

## Previous objectives (Session 10)
1. Begin Frontend Phase 2: new `js/lessons-jquery.js` (jQuery topic: selectors, events, DOM changes, AJAX) — load jQuery into the DOM runner iframe only for that lesson (check offline fallback; CDN may be blocked in tests).
2. Interview module (replace placeholder): banking-flavoured Q&A for HTML/CSS/JS with reveal answers.
3. Quiz module: random 10-question mixed quiz from all lesson MCQs.
4. Known limitation: loop guard covers simple for/while/do loops only; challenge timer starts at page render.
Budget: 500 lines.

### Session 17 (2026-12-05)
- New `js/lessons-s17.js`: React chapter Custom hooks: useFetch (data/loading/error, res.ok → "HTTP 404") + 1 MCQ; TypeScript chapters Enums and literal unions, Custom type guards (`v is T` + filter), Typing React props with interfaces (destructured defaults, optional callback) + 2 MCQs (TS quiz now 10, 10 chapters); Angular-style injectable service Daily Challenge (constructor injection, `lang: "ts"`).
- `index.html`: script tag (after challenges.js so it can push to CHALLENGES).
- Code lines: 117 added, 0 modified (`git diff --numstat` incl. new file 116).
- Tests: `node --check` on all JS; headless Chromium from file:// at 1200px and 375px: all 4 new exercises and the Angular challenge reject the starter and pass with a correct solution, useReducer starter still rejected (regression), no horizontal scroll at 375px on React, TypeScript and Challenges pages. 0 console errors.
- Bugs fixed: none found.

### Session 18 (2026-12-05)
- New `js/lessons-node.js`: Node.js topic (Backend Phase 1) — 4 chapters (modules/require + path, fs sync/promises with ENOENT fallback, EventEmitter + event-loop order, http.createServer API with GET/404/POST JSON body), each with explanation, real Node syntax, banking example and a checked exercise; 6 MCQs; file-backed accounts API assignment. `NODE_PRELUDE` stand-in for require/fs/path/events/http + `inject()`.
- `js/app.js`: `runCode` prepends `NODE_PRELUDE` for `lang: "node"` lessons. `js/modules.js`: Interview section "Node.js" (2 Q&A). `index.html`: script tag.
- Code lines: 146 added, 1 modified (`git diff --numstat` incl. new file 140).
- Tests: `node --check` on all JS; headless Chromium from file:// at 1200px and 375px: all 4 Node exercises reject the starter and pass with a correct solution, assignment Run prints accounts, JS lesson starter still rejected (regression), Lessons button on Backend page, Node.js interview section shown, no horizontal scroll at 375px. 0 console errors.
- Bugs fixed: prelude `class EventEmitter` clashed with the learner's `const EventEmitter = require("events")` (renamed internal `__EE`); async tests rejecting before the runner awaited them logged console errors (tests now catch and return false).
