// Session 28: Jenkins, CI/CD, GitHub Actions (lang: "ci"). A mini pipeline runner inside the Worker:
// - jenkins(branch): parses a declarative Jenkinsfile subset (pipeline/agent/environment/stages/stage/when/steps/post)
//   and runs every `sh` step through the mini bash from lessons-sh.js; a non-zero exit fails the stage and the build.
// - gha(event, branch): parses a GitHub Actions YAML subset, validates it, then runs jobs (needs order, matrix,
//   secrets, if:, env) on fresh mini-bash "runners". Fake npm/docker commands make build/test/deploy steps realistic.
function __ciEngine(shFactory) {
  function workspace(S, testsFail) { // what a checkout puts on the agent
    S.run("mkdir -p ~/app/src && cd ~/app");
    S.files["/home/dev/app/package.json"] = '{ "name": "bank-api", "scripts": { "test": "jest", "build": "tsc" } }\n';
    S.files["/home/dev/app/src/transfer.js"] = "module.exports = (a, b, amt) => amt > 0;\n";
    S.files["/home/dev/app/tests.txt"] = "transfer: pass\nbalance: " + (testsFail ? "fail" : "pass") + "\n"; }
  function step(S, script, env, logs) { // run a shell script line by line, like `sh -e`
    Object.keys(env).forEach(function (k) { S.env[k] = env[k]; });
    var ls = String(script).split("\n").map(function (l) { return l.trim(); }).filter(Boolean);
    for (var i = 0; i < ls.length; i++) { var l = ls[i], m, before = S.log().length;
      if ((m = l.match(/^exit\s*(\d*)/))) { S.st.rc = Number(m[1] || 0); break; }
      if ((m = l.match(/^npm (ci|install|test|run build)\b/))) { var o = m[1] === "test" ? S.file("~/app/tests.txt") : "";
        if (o === null) { logs.push("npm ERR! enoent package.json (did you check out the code?)"); S.st.rc = 254; break; }
        if (m[1] === "test") { logs.push(o.replace(/\n$/, "")); S.st.rc = /fail/.test(o) ? 1 : 0; if (S.st.rc) logs.push("npm ERR! Test failed."); }
        else if (m[1] === "run build") { S.run("mkdir -p ~/app/dist && echo built > ~/app/dist/app.js"); logs.push("build ok -> dist/app.js"); S.st.rc = 0; }
        else { logs.push("added 42 packages"); S.st.rc = 0; } if (S.st.rc) break; continue; }
      if ((m = l.match(/^docker (build|push)\s+(?:-t\s+)?(\S+)/))) { var img = m[2].replace(/\$\{?(\w+)\}?/g, function (_, v) { return S.env[v] || ""; }); logs.push(m[1] === "build" ? "Successfully tagged " + img : "pushed " + img); S.st.rc = 0; continue; }
      S.run(l); var lg = S.log().slice(before).replace(/\n$/, ""); if (lg) logs.push(lg); if (S.st.rc) break; }
    return S.st.rc; }
  // ---------- Jenkinsfile (declarative subset) ----------
  function jtokens(s) { var t = [], re = /'''([\s\S]*?)'''|"""([\s\S]*?)"""|'((?:[^'\\]|\\.)*)'|"((?:[^"\\]|\\.)*)"|\/\/[^\n]*|\/\*[\s\S]*?\*\/|([{}()\n,:=])|([^\s{}()'",:=]+)|[ \t\r]+/g, m;
    while ((m = re.exec(s))) { if (m[5]) t.push({ p: m[5] }); else if (m[6]) t.push({ w: m[6] }); else for (var g = 1; g <= 4; g++) if (m[g] != null) { t.push({ s: m[g].replace(/\\n/g, "\n"), dq: g === 2 || g === 4 }); break; } }
    return t; }
  function jparse(t, pos, top) { var nodes = [];
    while (pos.i < t.length) { var k = t[pos.i];
      if (k.p === "}") { if (top) throw Error("unexpected }"); pos.i++; return nodes; }
      if (k.p === "\n" || k.p === "," ) { pos.i++; continue; }
      if (!k.w) throw Error("unexpected " + (k.s != null ? "'" + k.s + "'" : k.p)); pos.i++;
      var n = { name: k.w, args: [], body: null };
      while (pos.i < t.length) { var a = t[pos.i]; if (a.p === "\n" || a.p === "}") break;
        if (a.p === "{") { pos.i++; n.body = jparse(t, pos, false); break; } pos.i++;
        if (a.s != null || a.w) n.args.push(a.s != null ? { v: a.s, dq: a.dq } : { v: a.w }); }
      nodes.push(n); }
    if (!top) throw Error("missing } (unbalanced braces)"); return nodes; }
  function find(nodes, name) { for (var i = 0; nodes && i < nodes.length; i++) if (nodes[i].name === name) return nodes[i]; return null; }
  function jenkins(src, branch, opts) { opts = opts || {}; var S = shFactory(), env = { BRANCH_NAME: branch || "main", BUILD_NUMBER: "7" }, logs = [], res = { result: "SUCCESS", stages: [], posted: [], artifacts: [], env: env, logs: logs };
    var p = find(jparse(jtokens(src), { i: 0 }, true), "pipeline"); if (!p || !p.body) throw Error("WorkflowScript: no pipeline { } block");
    if (!find(p.body, "agent")) throw Error("WorkflowScript: Missing required section 'agent'");
    var stages = find(p.body, "stages"); if (!stages || !stages.body || !find(stages.body, "stage")) throw Error("WorkflowScript: Missing required section 'stages' (with at least one stage)");
    (find(p.body, "environment") || { body: [] }).body.forEach(function (n) { if (n.args.length) env[n.name] = n.args[n.args.length - 1].v; });
    workspace(S, opts.failTests);
    function val(a) { return a.dq ? a.v.replace(/\$\{(?:env\.)?(\w+)\}|\$(\w+)/g, function (_, x, y) { return env[x || y] || ""; }) : a.v; }
    function steps(list) { for (var i = 0; i < list.length; i++) { var s = list[i], a = s.args.map(val);
      if (s.name === "sh") { logs.push("+ " + a[0].trim()); if (step(S, a[0], env, logs)) { logs.push("ERROR: script returned exit code " + S.st.rc); return false; } }
      else if (s.name === "echo") logs.push(a[0]);
      else if (s.name === "error") { logs.push("ERROR: " + a[0]); return false; }
      else if (s.name === "archiveArtifacts") { var f = a[a.length - 1]; if (S.file("~/app/" + f) === null) { logs.push("ERROR: No artifacts found that match '" + f + "'"); return false; } res.artifacts.push(f); logs.push("Archiving " + f); }
      else if (s.name === "script" || s.name === "dir") { if (!steps(s.body || [])) return false; }
      else throw Error("No such DSL method '" + s.name + "' in this mini Jenkins"); }
      return true; }
    var failed = false;
    stages.body.forEach(function (st) { if (st.name !== "stage") return; var name = st.args[0] ? st.args[0].v : "?", w = find(st.body, "when"), b = w && find(w.body, "branch");
      if (failed) return res.stages.push({ name: name, status: "NOT_RUN" });
      if (b && b.args[0].v !== env.BRANCH_NAME) { logs.push("Stage '" + name + "' skipped due to when conditional"); return res.stages.push({ name: name, status: "SKIPPED" }); }
      logs.push("[Pipeline] stage: " + name); var ok = steps((find(st.body, "steps") || { body: [] }).body || []);
      res.stages.push({ name: name, status: ok ? "SUCCESS" : "FAILED" }); if (!ok) { failed = true; res.result = "FAILURE"; } });
    var post = find(p.body, "post"); if (post) ["always", res.result === "SUCCESS" ? "success" : "failure"].forEach(function (c) { var n = find(post.body, c); if (n) { res.posted.push(c); steps(n.body || []); } });
    logs.push("Finished: " + res.result); res.file = S.file; return res; }
  // ---------- GitHub Actions YAML (subset) ----------
  function scalar(v) { v = v.trim(); if (/^\[.*\]$/.test(v)) return v.slice(1, -1).split(",").map(function (x) { return scalar(x); }).filter(function (x) { return x !== ""; });
    if (/^(['"]).*\1$/.test(v)) return v.slice(1, -1); if (/^-?\d+(\.\d+)?$/.test(v)) return Number(v); if (v === "true" || v === "false") return v === "true"; return v; }
  function yaml(src) { var L = [];
    src.split("\n").forEach(function (raw, n) { if (/\t/.test(raw.match(/^\s*/)[0])) throw Error("line " + (n + 1) + ": tabs are not allowed for YAML indentation");
      var l = raw.replace(/\s+#.*$/, "").replace(/^\s*#.*$/, ""); if (l.trim()) L.push({ ind: l.match(/^ */)[0].length, t: l.trim(), raw: raw, n: n + 1 }); });
    var i = 0;
    function block(ind) { var first = L[i]; if (!first || first.ind < ind) return null; ind = first.ind;
      if (first.t.indexOf("- ") === 0 || first.t === "-") { var arr = [];
        while (L[i] && L[i].ind === ind && (L[i].t.indexOf("- ") === 0 || L[i].t === "-")) { var rest = L[i].t.slice(1).trim();
          if (!rest) { i++; arr.push(block(ind + 1)); continue; }
          if (/^[\w.-]+:(\s|$)/.test(rest)) { L[i] = { ind: ind + 2, t: rest, raw: L[i].raw, n: L[i].n }; arr.push(block(ind + 2)); } else { arr.push(scalar(rest)); i++; } }
        return arr; }
      var obj = {};
      while (L[i] && L[i].ind === ind) { var m = L[i].t.match(/^([\w.\-/]+|'[^']*'|"[^"]*"):(?:\s+(.*))?$/); if (!m) throw Error("line " + L[i].n + ": expected 'key: value'");
        var key = m[1].replace(/^['"]|['"]$/g, ""), v = m[2]; i++;
        if (v === "|" || v === ">") { var lines = []; while (L[i] && L[i].ind > ind) lines.push(L[i++].raw.slice(ind + 2)); obj[key] = lines.join(v === "|" ? "\n" : " ") + "\n"; }
        else obj[key] = v == null || v === "" ? block(ind + 1) : scalar(v); }
      if (L[i] && L[i].ind > ind) throw Error("line " + L[i].n + ": bad indentation"); return obj; }
    var r = block(0); if (i < L.length) throw Error("line " + L[i].n + ": bad indentation"); return r || {}; }
  function validate(wf) { var e = []; if (!wf.on) e.push("missing 'on' (which events trigger the workflow)");
    if (!wf.jobs || typeof wf.jobs !== "object") { e.push("missing 'jobs'"); return e; }
    Object.keys(wf.jobs).forEach(function (id) { var j = wf.jobs[id] || {}; if (!j["runs-on"]) e.push("jobs." + id + ": missing 'runs-on'");
      if (!Array.isArray(j.steps) || !j.steps.length) e.push("jobs." + id + ": 'steps' must be a non-empty list");
      else j.steps.forEach(function (s, k) { if (!s || (!s.run && !s.uses)) e.push("jobs." + id + ".steps[" + k + "]: needs 'run' or 'uses'"); });
      [].concat(j.needs || []).forEach(function (n) { if (!wf.jobs[n]) e.push("jobs." + id + ": needs unknown job '" + n + "'"); }); });
    return e; }
  function triggered(on, ev, branch) { if (typeof on === "string") return on === ev; if (Array.isArray(on)) return on.indexOf(ev) >= 0;
    if (!(ev in on)) return false; var c = on[ev]; return !c || !c.branches || [].concat(c.branches).indexOf(branch) >= 0; }
  function gha(src, ev, branch, secrets) { var wf = yaml(src), errors = validate(wf), res = { wf: wf, errors: errors, jobs: {}, triggered: false, ok: false, logs: [] }, logs = res.logs;
    if (errors.length) { logs.push("Invalid workflow file:\n  " + errors.join("\n  ")); return res; }
    ev = ev || "push"; branch = branch || "main"; res.triggered = triggered(wf.on, ev, branch);
    if (!res.triggered) { logs.push("Workflow not triggered by '" + ev + "' on " + branch); return res; }
    var gh = { ref: "refs/heads/" + branch, ref_name: branch, event_name: ev }, order = [], seen = {};
    function visit(id, path) { if (seen[id] === 1) throw Error("needs cycle: " + path.concat(id).join(" -> ")); if (seen[id]) return; seen[id] = 1; [].concat(wf.jobs[id].needs || []).forEach(function (n) { visit(n, path.concat(id)); }); seen[id] = 2; order.push(id); }
    Object.keys(wf.jobs).forEach(function (id) { visit(id, []); });
    order.forEach(function (id) { var j = wf.jobs[id], R = res.jobs[id] = { status: "success", runs: [] };
      if ([].concat(j.needs || []).some(function (n) { return res.jobs[n].status !== "success"; })) { R.status = "skipped"; logs.push("[" + id + "] skipped (a needed job did not succeed)"); return; }
      var mx = (j.strategy || {}).matrix || {}, combos = [{}];
      Object.keys(mx).forEach(function (k) { var nx = []; combos.forEach(function (c) { [].concat(mx[k]).forEach(function (v) { var o = JSON.parse(JSON.stringify(c)); o[k] = v; nx.push(o); }); }); combos = nx; });
      combos.forEach(function (matrix) { var S = shFactory(), run = { matrix: matrix, steps: [] }, base = Object.assign({}, wf.env || {}, j.env || {}); R.runs.push(run);
        function ex(s) { return String(s).replace(/\$\{\{\s*([\w.\-]+)\s*\}\}/g, function (_, p) { var a = p.split("."), o = { secrets: secrets || {}, matrix: matrix, github: gh, env: base }[a[0]];
          return o && a[1] in o ? String(o[a[1]]) : ""; }); }
        function cond(c) { if (c == null) return true; c = ex(String(c).replace(/^\$\{\{|\}\}$/g, "")).trim(); var m = c.match(/^(.*?)\s*(==|!=)\s*(.*)$/);
          var v = function (x) { x = x.trim().replace(/^'|'$/g, ""); return x === "github.ref" ? gh.ref : x === "github.event_name" ? ev : x === "github.ref_name" ? branch : x; };
          return m ? (v(m[1]) === v(m[3])) === (m[2] === "==") : c !== "" && c !== "false"; }
        var label = Object.keys(matrix).length ? id + " (" + Object.keys(matrix).map(function (k) { return matrix[k]; }).join(", ") + ")" : id, dead = false;
        if (!cond(j.if)) { R.status = "skipped"; logs.push("[" + label + "] skipped by if"); return; }
        j.steps.forEach(function (s, k) { var name = s.name || (s.uses ? "Run " + s.uses : "Run " + String(s.run).split("\n")[0]);
          if (dead || !cond(s.if)) { run.steps.push({ name: name, status: "skipped" }); return; } logs.push("[" + label + "] " + name);
          var env = {}; Object.keys(Object.assign({}, base, s.env || {})).forEach(function (key) { env[key] = ex(Object.assign({}, base, s.env || {})[key]); });
          var ok = true; if (s.uses) { var u = String(s.uses);
            if (/^actions\/checkout@/.test(u)) workspace(S); else if (/^actions\/setup-node@/.test(u)) { S.env.NODE_VERSION = String(ex((s.with || {})["node-version"] || "20")); logs.push("Using Node " + S.env.NODE_VERSION); }
            else if (!/^[\w.-]+\/[\w.-]+@[\w.-]+$/.test(u)) { logs.push("Error: 'uses' must look like owner/repo@ref"); ok = false; } }
          else ok = step(S, ex(s.run), env, logs) === 0;
          run.steps.push({ name: name, status: ok ? "success" : "failure", env: env }); if (!ok) { dead = true; R.status = "failure"; logs.push("Error: Process completed with exit code " + (S.st.rc || 1)); } });
        run.file = S.file; }); });
    res.ok = order.every(function (id) { return res.jobs[id].status !== "failure"; }); logs.push(res.ok ? "Workflow succeeded" : "Workflow failed"); return res; }
  return { jenkins: jenkins, gha: gha, yaml: yaml };
}
function ciProgram(code) { return "var __CI=(" + __ciEngine + ")(" + __shEngine + ");var src=" + JSON.stringify(code) + ";"
  + "var jenkins=function(b,o){return __CI.jenkins(src,b,o)},gha=function(e,b,s){return __CI.gha(src,e,b,s)},yaml=__CI.yaml,same=function(a,b){return JSON.stringify(a)===JSON.stringify(b)};"
  + "var r=/^\\s*(\\/\\/.*\\n\\s*)*pipeline\\s*\\{/.test(src)?jenkins('main'):gha('push','main',{DEPLOY_TOKEN:'s3cr3t'});console.log(r.logs.join('\\n'));"; }
const ciLesson = (intro, chapters, mcqs, assignment) => ({ lang: "ci", intro, chapters, mcqs, assignment });
const J_HINT = "// Runs on a mini Jenkins: `sh` steps use the mini bash in ~/app (package.json, src/, tests.txt).\n// Fake tools: npm ci | npm test | npm run build (-> dist/app.js) | docker build -t name . | docker push name\n";
const Y_HINT = "# Runs on a mini GitHub Actions runner (push to main; secrets.DEPLOY_TOKEN is set).\n# actions/checkout puts the repo in ~/app; fake tools: npm ci | npm test | npm run build | docker build/push\n";
LESSONS["devops:jenkins"] = ciLesson(
  "Jenkins is an automation server: it watches your repository and runs a pipeline (build → test → deploy) on agents every time code changes. Modern Jenkins pipelines are code, in a Jenkinsfile committed next to the app. The exercises run on a mini Jenkins that understands the declarative syntax and executes each `sh` step in the mini bash.",
  [
    { id: "jenkins-basics", title: "Declarative pipeline: agent, stages, steps",
      explain: "A declarative Jenkinsfile starts with pipeline { }. agent says where it runs (agent any = any free agent; agent { docker { image 'node:20' } } in real Jenkins). stages holds one or more stage('Name') blocks shown as columns in the Jenkins UI; each has steps such as sh 'command' (runs a shell command — a non-zero exit code fails the build), echo 'text' and archiveArtifacts. Stages run top to bottom; once one fails, the later ones don't run.",
      syntax: `pipeline {\n  agent any\n  stages {\n    stage('Install') {\n      steps { sh 'npm ci' }\n    }\n    stage('Test') {\n      steps {\n        sh 'npm test'\n        echo 'All tests passed'\n      }\n    }\n  }\n}`,
      realWorld: "The bank API repo has a Jenkinsfile; every push builds it on a Jenkins agent so a broken transfer test is caught minutes after the commit, not in production.",
      exercise: { task: "Write a pipeline with agent any and three stages named exactly 'Install' (npm ci), 'Test' (npm test) and 'Build' (npm run build, then archiveArtifacts 'dist/app.js'). The build must succeed and archive the artifact; with failing tests the Build stage must not run.",
        js: J_HINT + "pipeline {\n  agent any\n  stages {\n    stage('Install') {\n      steps { sh 'npm ci' }\n    }\n  }\n}\n",
        test: "(function(){var a=jenkins('main'),b=jenkins('main',{failTests:true});return a.result==='SUCCESS'&&same(a.stages.map(function(s){return s.name}),['Install','Test','Build'])&&same(a.artifacts,['dist/app.js'])&&b.result==='FAILURE'&&b.stages[1].status==='FAILED'&&b.stages[2].status==='NOT_RUN'})()" } },
    { id: "jenkins-env-when-post", title: "environment, when and post",
      explain: "environment { KEY = 'value' } sets variables for every sh step ($KEY in the shell, \"${KEY}\" in Groovy double quotes — single quotes are not interpolated by Groovy). when { branch 'main' } runs a stage only on that branch, so feature branches build and test but never deploy. post { always { } success { } failure { } } runs after the stages: notify the team on failure, clean up always. Jenkins sets BRANCH_NAME and BUILD_NUMBER for you.",
      syntax: `pipeline {\n  agent any\n  environment { APP = 'bank-api' }\n  stages {\n    stage('Test') { steps { sh 'npm test' } }\n    stage('Deploy') {\n      when { branch 'main' }\n      steps { sh 'echo "deploying $APP build $BUILD_NUMBER"' }\n    }\n  }\n  post {\n    failure { echo "Build \${BUILD_NUMBER} failed - paging #bank-dev" }\n    always  { echo 'cleaning workspace' }\n  }\n}`,
      realWorld: "Only main deploys to the bank's staging server; a failed nightly build posts to the team chat via the post { failure } block.",
      exercise: { task: "Set environment IMAGE = 'bank-api'. Stage 'Test' runs npm test. Stage 'Docker' runs only on branch main and runs docker build -t $IMAGE . (use the variable). Add post { failure { echo 'notify team' } }. On a feature branch the Docker stage must be SKIPPED; with failing tests the failure post block must run.",
        js: J_HINT + "pipeline {\n  agent any\n  stages {\n    stage('Test') { steps { sh 'npm test' } }\n  }\n}\n",
        test: "(function(){var m=jenkins('main'),f=jenkins('feature/x'),b=jenkins('main',{failTests:true});var d=function(r){return r.stages.filter(function(s){return s.name==='Docker'})[0]||{}};return m.env.IMAGE==='bank-api'&&d(m).status==='SUCCESS'&&m.logs.join('\\n').indexOf('Successfully tagged bank-api')>=0&&/\\$IMAGE|\\$\\{IMAGE\\}/.test(src)&&d(f).status==='SKIPPED'&&f.result==='SUCCESS'&&b.posted.indexOf('failure')>=0&&b.logs.indexOf('notify team')>=0})()" } }
  ],
  [mq("What makes a Jenkins sh step fail the build?", ["Any output on stdout", "A non-zero exit code", "Taking more than 1 second", "Using single quotes"], 1),
   mq("Where does a declarative pipeline live?", ["In the Jenkins database only", "In a Jenkinsfile in the repository", "In package.json", "In .bashrc"], 1),
   mq("when { branch 'main' } on a Deploy stage means:", ["Deploy is skipped on other branches", "Deploy runs first", "Only main can be checked out", "The build fails on other branches"], 0),
   mq("Which post condition runs whatever the result?", ["success", "failure", "always", "changed"], 2),
   mq("If the Test stage fails, the later stages:", ["Still run", "Do not run", "Run in parallel", "Are retried forever"], 1)],
  { title: "Assignment: Jenkins pipeline for the bank API", brief: "Automate build, test and staging deploy for your bank project.",
    requirements: ["Run Jenkins locally (docker run jenkins/jenkins:lts) and create a Pipeline job from SCM", "Commit a Jenkinsfile with Install, Test, Build and Deploy stages", "Deploy only on main; archive dist/ and publish test results", "Notify (echo or Slack plugin) on failure; screenshot the stage view"],
    js: J_HINT + "pipeline {\n  agent any\n  environment { APP = 'bank-api' }\n  stages {\n    stage('Install') { steps { sh 'npm ci' } }\n    stage('Test') { steps { sh 'npm test' } }\n  }\n  post { always { echo 'done' } }\n}\n" });
LESSONS["devops:ci-cd"] = ciLesson(
  "Continuous Integration means every change is merged often and verified automatically (build + tests) so problems surface within minutes. Continuous Delivery keeps main always releasable and deploys to staging automatically; Continuous Deployment also pushes to production without a manual step. These chapters use the mini Jenkins to build real build-test-deploy flows.",
  [
    { id: "cicd-fail-fast", title: "Build once, test, package (fail fast)",
      explain: "A good CI pipeline orders stages cheapest-first (lint, unit tests) so feedback is fast, stops at the first failure, and builds the artifact once — the same tested artifact (a dist folder or a Docker image tagged with the build number) is what gets deployed everywhere. Guard steps check preconditions and exit 1 to stop the pipeline when something is wrong (for example a missing file).",
      syntax: `pipeline {\n  agent any\n  stages {\n    stage('Check') { steps { sh 'test -f package.json || exit 1' } }\n    stage('Test')  { steps { sh 'npm ci\\nnpm test' } }\n    stage('Package') {\n      steps {\n        sh "docker build -t bank-api:\${BUILD_NUMBER} ."\n        sh "docker push bank-api:\${BUILD_NUMBER}"\n      }\n    }\n  }\n}`,
      realWorld: "The bank tags each image bank-api:<build number>; staging and production run the exact same image, so 'works on staging' really means it.",
      exercise: { task: "Write stages 'Lint' (fail with exit 1 if src/transfer.js does not exist: use test -f src/transfer.js || exit 1), 'Test' (npm test) and 'Package' (docker build -t bank-api:${BUILD_NUMBER} . in Groovy double quotes, so the tag becomes bank-api:7). With failing tests Package must not run.",
        js: J_HINT + "pipeline {\n  agent any\n  stages {\n  }\n}\n",
        test: "(function(){var a=jenkins('main'),b=jenkins('main',{failTests:true});return a.result==='SUCCESS'&&same(a.stages.map(function(s){return s.name}),['Lint','Test','Package'])&&a.logs.indexOf('Successfully tagged bank-api:7')>=0&&/test -f src\\/transfer\\.js/.test(src)&&b.stages[2].status==='NOT_RUN'})()" } },
    { id: "cicd-promote", title: "Environments: staging, then production",
      explain: "Continuous delivery promotes one artifact through environments: deploy to staging automatically, run smoke tests against it, then deploy to production (in real Jenkins often after an input approval step). Feature branches stop after tests. If a production deploy fails, roll back by redeploying the previous good tag — never rebuild under pressure.",
      syntax: `pipeline {\n agent any\n stages {\nstage('Deploy staging') {\n  when { branch 'main' }\n  steps { sh 'echo "deploy bank-api:$BUILD_NUMBER to staging"' }\n}\nstage('Smoke test') {\n  when { branch 'main' }\n  steps { sh 'grep -q pass tests.txt' }\n}\nstage('Deploy production') {\n  when { branch 'main' }\n  steps { echo 'deploy to production' }\n}\n }\n}`,
      realWorld: "A bank release goes dev → staging (automated smoke tests on transfers) → production with an approval, and the previous image tag is kept for one-command rollback.",
      exercise: { task: "Build a pipeline with stages 'Test' (npm test), 'Staging' (sh 'mkdir -p deploy && echo $BUILD_NUMBER > deploy/staging.txt') and 'Production' (sh 'echo $BUILD_NUMBER > deploy/prod.txt'). Staging and Production run only on main; Production comes after Staging. On feature/x both deploy stages are skipped.",
        js: J_HINT + "pipeline {\n  agent any\n  stages {\n    stage('Test') { steps { sh 'npm test' } }\n  }\n}\n",
        test: "(function(){var m=jenkins('main'),f=jenkins('feature/x');return m.result==='SUCCESS'&&m.file('~/app/deploy/staging.txt')==='7\\n'&&m.file('~/app/deploy/prod.txt')==='7\\n'&&same(m.stages.map(function(s){return s.name}),['Test','Staging','Production'])&&f.stages[1].status==='SKIPPED'&&f.stages[2].status==='SKIPPED'&&f.file('~/app/deploy/prod.txt')===null})()" } }
  ],
  [mq("Continuous Integration mainly means:", ["Deploying on Fridays", "Merging often with automatic build + tests", "Writing docs", "Manual QA only"], 1),
   mq("Continuous Delivery vs Deployment: Deployment also…", ["Skips tests", "Releases to production automatically", "Needs Jenkins", "Uses no artifacts"], 1),
   mq("Why build the artifact once?", ["It's faster to type", "The tested artifact is exactly what is deployed", "Docker requires it", "To save disk only"], 1),
   mq("Best quick rollback:", ["Rebuild from an old commit", "Redeploy the previous good image tag", "Edit files on the server", "Delete the database"], 1),
   mq("Why put cheap checks first?", ["Faster feedback on failure", "They are optional", "Jenkins requires it", "To use more agents"], 0)],
  { title: "Assignment: release pipeline design", brief: "Design and document a CI/CD flow for the bank project.",
    requirements: ["Draw the flow: commit → CI (lint, test, build) → staging → smoke test → production", "Tag images with the build number and keep the last 3 for rollback", "Write the rollback runbook (commands) in the README", "Implement it as a Jenkinsfile or GitHub Actions workflow"],
    js: J_HINT + "pipeline {\n  agent any\n  stages {\n    stage('Test') { steps { sh 'npm ci\\nnpm test' } }\n    stage('Staging') { when { branch 'main' } steps { echo 'deploy staging' } }\n  }\n}\n" });
LESSONS["devops:github-actions"] = ciLesson(
  "GitHub Actions runs workflows defined in YAML files under .github/workflows/ whenever events happen in the repository (push, pull_request, schedule). Each job runs on a fresh virtual machine (runner); steps either run shell commands or use reusable actions. The exercises parse your YAML, validate it like GitHub does, and run it on mini runners.",
  [
    { id: "gha-basics", title: "Workflow file: on, jobs, steps",
      explain: "name is the display name. on lists the triggering events — push with branches: [main], pull_request, workflow_dispatch (manual). jobs maps a job id to its runs-on (ubuntu-latest) and steps. A step has uses: owner/repo@version (a reusable action like actions/checkout@v4, which clones your code onto the runner — without it the runner is empty) or run: (shell commands; use run: | for several lines). Indentation is 2 spaces, never tabs.",
      syntax: `name: CI\non:\n  push:\n    branches: [main]\n  pull_request:\njobs:\n  test:\n    runs-on: ubuntu-latest\n    steps:\n      - uses: actions/checkout@v4\n      - uses: actions/setup-node@v4\n        with:\n          node-version: 20\n      - name: Install and test\n        run: |\n          npm ci\n          npm test`,
      realWorld: "Every pull request on the bank API shows a green check or red cross from this workflow, and branch protection blocks merging until it's green.",
      exercise: { task: "Create a workflow triggered on push to main and on pull_request, with one job 'test' on ubuntu-latest: checkout (actions/checkout@v4), setup-node with node-version 20, then a step named 'Test' that runs npm ci and npm test. It must be valid, run on push to main, and NOT run on push to feature/x.",
        js: Y_HINT + "name: CI\non: push\njobs:\n  test:\n    steps:\n      - run: npm test\n",
        test: "(function(){var a=gha('push','main'),b=gha('push','feature/x'),c=gha('pull_request','feature/x');var s=a.jobs.test&&a.jobs.test.runs[0].steps;return a.ok&&a.triggered&&!b.triggered&&c.triggered&&c.ok&&a.wf.jobs.test['runs-on']==='ubuntu-latest'&&s.some(function(x){return x.name==='Test'})&&a.logs.indexOf('Using Node 20')>=0&&a.logs.join('\\n').indexOf('balance: pass')>=0})()" } },
    { id: "gha-matrix-deploy", title: "Matrix, needs, secrets and if",
      explain: "strategy.matrix runs a job once per combination (node: [18, 20] → two runs; refer to the value with ${{ matrix.node }}). needs: test makes a job wait for another and skip if it failed. Secrets (repository settings → Secrets) are injected with ${{ secrets.NAME }}, usually through env:, and GitHub masks them in logs — never echo or commit them. if: github.ref == 'refs/heads/main' limits a job or step to main, so pull requests test but never deploy.",
      syntax: `jobs:\n  test:\n    runs-on: ubuntu-latest\n    strategy:\n      matrix:\n        node: [18, 20]\n    steps:\n      - uses: actions/checkout@v4\n      - uses: actions/setup-node@v4\n        with:\n          node-version: \${{ matrix.node }}\n      - run: npm ci\n      - run: npm test\n  deploy:\n    needs: test\n    if: github.ref == 'refs/heads/main'\n    runs-on: ubuntu-latest\n    steps:\n      - run: echo "deploying"\n        env:\n          TOKEN: \${{ secrets.DEPLOY_TOKEN }}`,
      realWorld: "The bank API is tested on Node 18 and 20; only after both pass does the deploy job push the image using a DEPLOY_TOKEN secret, and only from main.",
      exercise: { task: "Job 'test': matrix node [18, 20], checkout, setup-node with ${{ matrix.node }}, npm test. Job 'deploy': needs test, if github.ref == 'refs/heads/main', runs-on ubuntu-latest, one step that runs: test -n \"$TOKEN\" && echo deployed, with env TOKEN: ${{ secrets.DEPLOY_TOKEN }}. On main both jobs succeed (2 test runs); on a pull_request from feature/x deploy is skipped.",
        js: Y_HINT + "name: CI-CD\non: [push, pull_request]\njobs:\n  test:\n    runs-on: ubuntu-latest\n    steps:\n      - uses: actions/checkout@v4\n      - run: npm test\n",
        test: "(function(){var a=gha('push','main',{DEPLOY_TOKEN:'s3cr3t'}),b=gha('pull_request','feature/x',{DEPLOY_TOKEN:'s3cr3t'}),c=gha('push','main',{});var d=a.jobs.deploy;return a.ok&&a.jobs.test.runs.length===2&&a.logs.indexOf('Using Node 18')>=0&&a.logs.indexOf('Using Node 20')>=0&&d&&d.status==='success'&&a.logs.indexOf('deployed')>=0&&same([].concat(a.wf.jobs.deploy.needs),['test'])&&b.jobs.deploy.status==='skipped'&&c.jobs.deploy.status==='failure'&&/secrets\\.DEPLOY_TOKEN/.test(src)&&src.indexOf('s3cr3t')<0})()" } }
  ],
  [mq("Where do workflow files live?", [".github/workflows/", "workflows/ at the root", ".git/hooks/", "package.json"], 0),
   mq("Why add actions/checkout as the first step?", ["It installs Node", "Runners start empty; it clones the repo", "It is required by YAML", "It caches secrets"], 1),
   mq("matrix: node: [18, 20] produces:", ["One run with both versions", "Two runs of the job", "An error", "Two workflows"], 1),
   mq("needs: test means the job:", ["Runs before test", "Runs after test succeeds", "Replaces test", "Runs in the same VM as test"], 1),
   mq("How should a deploy token be provided?", ["Hard-coded in the YAML", "As ${{ secrets.NAME }}", "In the README", "Echoed in a step"], 1)],
  { title: "Assignment: CI/CD with GitHub Actions", brief: "Add a real workflow to your bank project repository.",
    requirements: ["Add .github/workflows/ci.yml: test on Node 18 and 20 for push and pull_request", "Add a deploy job (needs: test, main only) that builds and pushes a Docker image using secrets", "Enable branch protection requiring the CI check", "Add the status badge to the README"],
    js: Y_HINT + "name: CI\non:\n  push:\n    branches: [main]\njobs:\n  test:\n    runs-on: ubuntu-latest\n    steps:\n      - uses: actions/checkout@v4\n      - run: |\n          npm ci\n          npm test\n" });
