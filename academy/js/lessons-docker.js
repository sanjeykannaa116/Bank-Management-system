// Session 29: Docker + Kubernetes (lang: "dk"). A mini container toolchain inside the Worker:
// - build(): parses a Dockerfile, lints it, builds layers with a cache (rebuild after a file change shows hits/misses)
//   and estimates the image size (multi-stage: only the last stage ships).
// - cli(): docker build/run/ps/logs/stop/rm/images/volume on fake containers. compose(): docker-compose.yml validator
//   + start order. kube(): Kubernetes YAML (Pod/Deployment/Service, multi-doc ---) validator + a mini scheduler.
function __dkEngine(yaml) {
  var BASE = { "node:20": 1100, "node:20-slim": 200, "node:20-alpine": 180, "alpine:3.20": 8, "nginx:alpine": 50, "nginx:1.27": 190, "mysql:8": 600, "postgres:16": 430, "ubuntu:24.04": 78, "python:3.12-slim": 150 };
  var REPO = { "package.json": "deps v1", "package-lock.json": "lock v1", "src/app.js": "app v1", "src/transfer.js": "transfer v1", "README.md": "readme", "node_modules/.bin/jest": "dev deps" };
  function parse(src) { var out = [], errors = [], lines = String(src).replace(/\\\r?\n/g, " ").split("\n");
    lines.forEach(function (l, n) { l = l.trim(); if (!l || l[0] === "#") return; var m = l.match(/^(\w+)\s*(.*)$/), op = m[1].toUpperCase();
      if (["FROM", "WORKDIR", "COPY", "ADD", "RUN", "ENV", "EXPOSE", "CMD", "ENTRYPOINT", "USER", "ARG", "LABEL", "VOLUME"].indexOf(op) < 0) errors.push("line " + (n + 1) + ": unknown instruction " + m[1]);
      out.push({ op: op, args: m[2], raw: op + " " + m[2], line: n + 1 }); });
    return { ins: out, errors: errors }; }
  function files(pat, changed) { var re = pat === "." || pat === "./" ? /^/ : new RegExp("^" + pat.replace(/\/$/, "/").replace(/\./g, "\\.").replace(/\*/g, "[^/]*") + (/\/$/.test(pat) ? "" : "$"));
    return Object.keys(REPO).filter(function (f) { return re.test(f); }).map(function (f) { return f + "=" + REPO[f] + ((changed || []).indexOf(f) >= 0 ? "*" : ""); }); }
  function build(src, opts) { opts = opts || {}; var P = parse(src), r = { ok: false, errors: P.errors, warnings: [], stages: [], layers: [], keys: [], env: {}, expose: [], logs: [] }, ins = P.ins, cache = opts.cache || [], st = null, key = "";
    var first = ins.filter(function (i) { return i.op !== "ARG"; })[0]; if (!first || first.op !== "FROM") r.errors.push("a Dockerfile must start with FROM");
    if (r.errors.length) return r;
    ins.forEach(function (i, k) { var a = i.args, m;
      if (i.op === "FROM") { m = a.match(/^(\S+)(?:\s+AS\s+(\S+))?/i); var img = m[1]; if (!/:/.test(img) || /:latest$/.test(img)) r.warnings.push("line " + i.line + ": pin a version tag instead of '" + img + "'");
        var from = r.stages.filter(function (s) { return s.name === img; })[0]; if (!BASE[img] && !from) r.warnings.push("line " + i.line + ": unknown base image " + img + " (assuming 100MB)");
        st = { name: m[2] || String(r.stages.length), base: img, size: from ? from.size : BASE[img] || 100, workdir: "/", user: "root", cmd: null, env: {}, expose: [], copies: 0 }; r.stages.push(st); key = img; r.logs.push("Step " + (k + 1) + ": " + i.raw); return; }
      var size = 0, extra = "";
      if (i.op === "WORKDIR") st.workdir = a.charAt(0) === "/" ? a : st.workdir.replace(/\/$/, "") + "/" + a;
      if (i.op === "ENV") a.replace(/(\w+)=("[^"]*"|\S+)/g, function (_, k2, v) { st.env[k2] = v.replace(/^"|"$/g, ""); });
      if (i.op === "EXPOSE") a.split(/\s+/).forEach(function (p) { st.expose.push(Number(p.split("/")[0])); });
      if (i.op === "USER") st.user = a.trim();
      if (i.op === "CMD" || i.op === "ENTRYPOINT") { if (st.cmd) r.warnings.push("line " + i.line + ": only the last CMD takes effect"); try { st.cmd = JSON.parse(a); } catch (e) { st.cmd = a; r.warnings.push("line " + i.line + ": use the exec form " + i.op + " [\"node\", \"app.js\"] so signals reach the app"); } }
      if (i.op === "ADD" && !/^https?:/.test(a)) r.warnings.push("line " + i.line + ": prefer COPY for local files");
      if (i.op === "COPY" || i.op === "ADD") { var parts = a.split(/\s+/), fromS = (parts[0].match(/^--from=(\S+)/) || [])[1]; if (fromS) parts.shift();
        if (fromS) { var s2 = r.stages.filter(function (s) { return s.name === fromS; })[0]; if (!s2) r.errors.push("line " + i.line + ": COPY --from unknown stage '" + fromS + "'"); size = 2; extra = s2 ? s2.key : ""; }
        else { var fl = []; parts.slice(0, -1).forEach(function (p) { fl = fl.concat(files(p, opts.changed)); }); extra = fl.join(","); size = fl.length * 0.1 + (fl.some(function (f) { return /^node_modules/.test(f); }) && !(opts.ignore || []).length ? 80 : 0);
          if (/(^|,)src\//.test(extra) && !st.ran) st.appFirst = true; st.copies++; } }
      if (i.op === "RUN") { if (/npm (ci|install)/.test(a)) { size = /--omit=dev|--production/.test(a) ? 40 : 90; if (st.appFirst) r.warnings.push("line " + i.line + ": copy package*.json and run npm ci before COPY . . so code changes keep the dependency layer cached"); st.ran = true; }
        else if (/apt-get install/.test(a)) { size = /rm -rf \/var\/lib\/apt\/lists/.test(a) ? 80 : 120; if (size === 120) r.warnings.push("line " + i.line + ": clean apt lists in the same RUN (&& rm -rf /var/lib/apt/lists/*)"); }
        else size = /npm run build/.test(a) ? 3 : 1; }
      key = key + "|" + i.raw + "|" + extra; st.key = key; var hit = cache.indexOf(key) >= 0; r.keys.push(key); st.size += size;
      r.layers.push({ stage: st.name, ins: i.raw, cached: hit, size: size }); r.logs.push("Step " + (k + 1) + ": " + i.raw + (hit ? "\n ---> Using cache" : "")); });
    var fin = st; if (fin.user === "root") r.warnings.push("final image runs as root: add USER node (or another non-root user)");
    if (!fin.cmd) r.warnings.push("no CMD or ENTRYPOINT in the final stage");
    r.size = Math.round(fin.size); r.base = fin.base; r.workdir = fin.workdir; r.user = fin.user; r.cmd = fin.cmd; r.env = fin.env; r.expose = fin.expose;
    r.cachedCount = r.layers.filter(function (l) { return l.cached; }).length; r.ok = !r.errors.length;
    r.logs.push(r.ok ? "Successfully built image (" + r.size + "MB, " + r.layers.length + " layers)" : "Build failed: " + r.errors.join("; ")); r.warnings.forEach(function (w) { r.logs.push("WARN " + w); }); return r; }
  function rebuild(src, changed) { return build(src, { cache: build(src).keys, changed: changed }); }
  function cli(src) { var D = { images: {}, containers: {}, volumes: {}, out: [] }, say = function (s) { D.out.push(s); };
    String(src).split("\n").map(function (l) { return l.trim(); }).filter(function (l) { return l && l[0] !== "#"; }).forEach(function (l) {
      var t = l.split(/\s+/); if (t[0] !== "docker") return say("not a docker command: " + l); var c = t[1], rest = t.slice(2), o = { e: {}, p: [], v: [] }, pos = [];
      for (var i = 0; i < rest.length; i++) { var f = rest[i]; if (f === "-d") o.d = true; else if (f === "--rm") o.rm = true; else if (/^(--name|-t|-e|-p|-v)$/.test(f)) { var v = rest[++i];
        if (f === "-e") o.e[v.split("=")[0]] = v.split("=").slice(1).join("="); else if (f === "-p") o.p.push(v); else if (f === "-v") o.v.push(v); else o[f.replace(/-/g, "")] = v; } else pos.push(f); }
      if (c === "build") { if (!o.t) return say("error: tag the image with -t name:tag"); D.images[o.t] = { size: 180 }; say("Successfully tagged " + o.t); }
      else if (c === "volume") { if (pos[0] === "create") { D.volumes[pos[1]] = { name: pos[1] }; say(pos[1]); } else say(Object.keys(D.volumes).join("\n")); }
      else if (c === "images") say(Object.keys(D.images).join("\n"));
      else if (c === "run") { var img = pos[0]; if (!img) return say("error: image name required"); if (!D.images[img] && !BASE[img]) return say("Unable to find image '" + img + "' locally: pull access denied");
        var name = o.name || "c" + Object.keys(D.containers).length; if (D.containers[name]) return say("error: container name \"" + name + "\" is already in use");
        var bad = o.p.filter(function (p) { return !/^\d+:\d+$/.test(p); }); if (bad.length) return say("error: invalid port mapping " + bad[0] + " (use host:container)");
        var used = o.p.filter(function (p) { return Object.keys(D.containers).some(function (n) { return D.containers[n].state === "running" && D.containers[n].ports.some(function (q) { return q.split(":")[0] === p.split(":")[0]; }); }); });
        if (used.length) return say("error: port " + used[0].split(":")[0] + " is already allocated");
        o.v.forEach(function (v) { var n = v.split(":")[0]; if (!/^[.\/]/.test(n) && !D.volumes[n]) D.volumes[n] = { name: n }; });
        if (/^mysql/.test(img) && !o.e.MYSQL_ROOT_PASSWORD) { D.containers[name] = { name: name, image: img, state: "exited", ports: o.p, env: o.e, volumes: o.v, logs: ["error: MYSQL_ROOT_PASSWORD is not set"] }; return say(name + " exited (1)"); }
        D.containers[name] = { name: name, image: img, state: "running", ports: o.p, env: o.e, volumes: o.v, logs: [/^mysql/.test(img) ? "ready for connections" : "listening on " + (o.p[0] ? o.p[0].split(":")[1] : "3000")] }; say(o.d ? name : D.containers[name].logs[0]); }
      else if (c === "ps") Object.keys(D.containers).forEach(function (n) { var x = D.containers[n]; if (x.state === "running" || pos.indexOf("-a") >= 0 || rest.indexOf("-a") >= 0) say(n + "  " + x.image + "  " + x.state + "  " + x.ports.join(",")); });
      else if (c === "logs" || c === "stop" || c === "rm") { var x = D.containers[pos[0]]; if (!x) return say("Error: No such container: " + pos[0]);
        if (c === "logs") say(x.logs.join("\n")); else if (c === "stop") { x.state = "exited"; say(pos[0]); } else { if (x.state === "running") return say("Error: stop the container before removing it"); delete D.containers[pos[0]]; say(pos[0]); } }
      else say("unknown docker command: " + c); });
    return D; }
  function compose(src) { var y = yaml(src), r = { errors: [], order: [], services: {}, logs: [] }; if (!y.services) { r.errors.push("missing top-level 'services'"); return r; }
    var host = {}; Object.keys(y.services).forEach(function (n) { var s = y.services[n] || {}; r.services[n] = s; if (!s.image && !s.build) r.errors.push("services." + n + ": needs 'image' or 'build'");
      [].concat(s.ports || []).forEach(function (p) { p = String(p); if (!/^\d+:\d+$/.test(p)) r.errors.push("services." + n + ": port '" + p + "' must be \"host:container\""); else if (host[p.split(":")[0]]) r.errors.push("host port " + p.split(":")[0] + " used twice"); host[p.split(":")[0]] = 1; });
      [].concat(s.depends_on || []).forEach(function (d) { if (!y.services[d]) r.errors.push("services." + n + ": depends_on unknown service '" + d + "'"); });
      [].concat(s.volumes || []).forEach(function (v) { var vn = String(v).split(":")[0]; if (!/^[.\/~]/.test(vn) && !(y.volumes && vn in y.volumes)) r.errors.push("services." + n + ": named volume '" + vn + "' is not declared under top-level volumes"); }); });
    if (r.errors.length) return r; var seen = {};
    function visit(n, path) { if (seen[n] === 1) throw Error("depends_on cycle: " + path.concat(n).join(" -> ")); if (seen[n]) return; seen[n] = 1; [].concat(y.services[n].depends_on || []).forEach(function (d) { visit(d, path.concat(n)); }); seen[n] = 2; r.order.push(n); }
    Object.keys(y.services).forEach(function (n) { visit(n, []); }); r.order.forEach(function (n) { r.logs.push("Container " + n + "  Started"); }); r.ok = true; return r; }
  function cpu(v) { v = String(v || 0); return /m$/.test(v) ? parseFloat(v) : parseFloat(v) * 1000; }
  function mem(v) { v = String(v || 0); return parseFloat(v) * (/Gi$/.test(v) ? 1024 : 1); }
  function kube(src, opts) { opts = opts || {}; var r = { errors: [], warnings: [], pods: [], services: {}, deployments: {}, logs: [] };
    var nodes = (opts.nodes || [{ name: "node-1", cpu: 1000, mem: 2048 }, { name: "node-2", cpu: 1000, mem: 2048 }]).map(function (n) { return { name: n.name, cpu: n.cpu, mem: n.mem, fc: n.cpu, fm: n.mem }; });
    var docs = String(src).split(/^---\s*$/m).map(function (d) { return yaml(d); }).filter(function (d) { return d && Object.keys(d).length; });
    var cfg = { ConfigMap: {}, Secret: {} }; r.configMaps = cfg.ConfigMap; r.secrets = cfg.Secret;
    docs.forEach(function (d) { if (!cfg[d.kind]) return; var o = {}, dt = d.data || {};
      Object.keys(dt).forEach(function (k) { try { o[k] = d.kind === "Secret" ? atob(String(dt[k])) : String(dt[k]); } catch (e) { r.errors.push("Secret/" + (d.metadata || {}).name + ": data." + k + " is not valid base64"); } });
      Object.keys(d.stringData || {}).forEach(function (k) { o[k] = String(d.stringData[k]); }); cfg[d.kind][(d.metadata || {}).name] = o; });
    function ref(kind, name, key, who) { var m = cfg[kind][name]; if (!m) { var em = who + ": " + kind.toLowerCase() + " \"" + name + "\" not found"; if (r.errors.indexOf(em) < 0) r.errors.push(em); return; }
      if (key != null && !(key in m)) r.errors.push(who + ": key \"" + key + "\" not found in " + kind + " " + name); return key == null ? m : m[key]; }
    function probe(c, k, who) { var pr = c[k]; if (!pr) return null; if (!pr.httpGet && !pr.tcpSocket && !pr.exec) r.errors.push(who + ": " + k + " needs httpGet, tcpSocket or exec"); return pr; }
    function addPod(name, labels, spec, owner) { var cs = (spec && spec.containers) || [], rc = 0, rm = 0;
      if (!cs.length) r.errors.push(owner + ": spec.containers is empty"); cs.forEach(function (c, i) { if (!c.name || !c.image) r.errors.push(owner + ": containers[" + i + "] needs name and image"); var q = (c.resources || {}).requests || {}; rc += cpu(q.cpu); rm += mem(q.memory); });
      var best = nodes.filter(function (n) { return n.fc >= rc && n.fm >= rm; }).sort(function (a, b) { return b.fc - a.fc; })[0], p = { name: name, labels: labels || {}, cpu: rc, mem: rm, ports: [], status: best ? "Running" : "Pending", node: best ? best.name : null };
      cs.forEach(function (c) { (c.ports || []).forEach(function (pt) { p.ports.push(pt.containerPort); }); });
      p.env = {}; p.probes = {}; cs.forEach(function (c) { (c.envFrom || []).forEach(function (e) { var m = e.configMapRef ? ref("ConfigMap", e.configMapRef.name, null, owner) : e.secretRef ? ref("Secret", e.secretRef.name, null, owner) : null;
          Object.keys(m || {}).forEach(function (k) { p.env[(e.prefix || "") + k] = m[k]; }); });
        (c.env || []).forEach(function (e) { var v = e.valueFrom || {}; p.env[e.name] = v.configMapKeyRef ? ref("ConfigMap", v.configMapKeyRef.name, v.configMapKeyRef.key, owner) : v.secretKeyRef ? ref("Secret", v.secretKeyRef.name, v.secretKeyRef.key, owner) : e.value == null ? "" : String(e.value); });
        p.probes.readiness = p.probes.readiness || probe(c, "readinessProbe", owner); p.probes.liveness = p.probes.liveness || probe(c, "livenessProbe", owner); });
      if (best) { best.fc -= rc; best.fm -= rm; } else p.reason = "0/" + nodes.length + " nodes are available: insufficient cpu or memory"; r.pods.push(p); }
    docs.forEach(function (d, i) { var md = d.metadata || {}, id = (d.kind || "?") + "/" + (md.name || "?");
      if (!d.apiVersion) r.errors.push("document " + (i + 1) + ": missing apiVersion"); if (!md.name) r.errors.push("document " + (i + 1) + ": missing metadata.name");
      if (d.kind === "Pod") addPod(md.name, md.labels, d.spec, id);
      else if (d.kind === "Deployment") { var sp = d.spec || {}, sel = (sp.selector || {}).matchLabels || {}, tl = ((sp.template || {}).metadata || {}).labels || {}, n = sp.replicas == null ? 1 : Number(sp.replicas);
        if (d.apiVersion && d.apiVersion !== "apps/v1") r.errors.push(id + ": Deployments use apiVersion apps/v1");
        if (!Object.keys(sel).length) r.errors.push(id + ": spec.selector.matchLabels is required");
        Object.keys(sel).forEach(function (k) { if (tl[k] !== sel[k]) r.errors.push(id + ": selector " + k + "=" + sel[k] + " does not match template labels"); });
        r.deployments[md.name] = { replicas: n, ready: 0 }; for (var k = 0; k < n; k++) addPod(md.name + "-7d9f-" + "abcdefghij"[k % 10] + k, tl, (sp.template || {}).spec, id);
        r.deployments[md.name].ready = r.pods.filter(function (p) { return p.name.indexOf(md.name + "-") === 0 && p.status === "Running"; }).length;
        r.deployments[md.name].rollout = rollout(md.name, n, sp.strategy || {}, ((sp.template || {}).spec || {}).containers || []); }
      else if (d.kind === "Service") r.services[md.name] = d.spec || {};
      else if (!cfg[d.kind]) r.errors.push(id + ": unsupported kind " + d.kind); });
    function rollout(name, n, st, cs) { var ru = st.rollingUpdate || {}, id = "Deployment/" + name;
      function amt(v, def, up) { v = v == null ? def : v; var m = String(v).match(/^(\d+)%$/); return m ? Math[up ? "ceil" : "floor"](n * m[1] / 100) : Number(v); }
      if (st.type === "Recreate") return { type: "Recreate", steps: [{ old: 0, new: 0 }, { old: 0, new: n }], maxPods: n, minAvailable: 0 };
      var s = amt(ru.maxSurge, "25%", 1), u = amt(ru.maxUnavailable, "25%", 0), o = n, w = 0, steps = [], maxP = n, minA = n;
      if (!s && !u) { r.errors.push(id + ": maxSurge and maxUnavailable cannot both be 0"); return null; }
      if (!cs.some(function (c) { return c.readinessProbe; })) r.warnings.push(id + ": no readinessProbe, new pods get traffic before the app is ready");
      for (var g = 0; g < 100 && (w < n || o > 0); g++) { var add = Math.max(0, Math.min(n + s - o - w, n - w)); w += add; maxP = Math.max(maxP, o + w);
        var kill = Math.max(0, Math.min(o, o + w - (n - u))); o -= kill; minA = Math.min(minA, o + w); steps.push({ old: o, new: w }); }
      return { type: "RollingUpdate", maxSurge: s, maxUnavailable: u, steps: steps, maxPods: maxP, minAvailable: minA }; }
    Object.keys(r.deployments).forEach(function (n) { var ro = r.deployments[n].rollout; if (ro) r.logs.push("rollout deployment/" + n + ": " + ro.steps.map(function (x) { return x.old + "old+" + x.new + "new"; }).join(" → ") + " (max pods " + ro.maxPods + ", min available " + ro.minAvailable + ")"); });
    Object.keys(r.services).forEach(function (n) { var s = r.services[n], sel = s.selector || {}; s.type = s.type || "ClusterIP";
      s.endpoints = r.pods.filter(function (p) { return p.status === "Running" && Object.keys(sel).length && Object.keys(sel).every(function (k) { return p.labels[k] === sel[k]; }); }).map(function (p) { return p.name; });
      if (!s.endpoints.length) r.warnings.push("Service/" + n + ": selector matches no running pods (no endpoints)");
      (s.ports || []).forEach(function (pt) { var tp = pt.targetPort || pt.port, any = r.pods.filter(function (p) { return s.endpoints.indexOf(p.name) >= 0; });
        if (any.length && any.every(function (p) { return p.ports.indexOf(tp) < 0; })) r.warnings.push("Service/" + n + ": targetPort " + tp + " is not a containerPort of the selected pods"); }); });
    r.logs.push("NAME  STATUS  NODE"); r.pods.forEach(function (p) { r.logs.push(p.name + "  " + p.status + "  " + (p.node || "<none>") + (p.reason ? "  (" + p.reason + ")" : "")); });
    Object.keys(r.services).forEach(function (n) { r.logs.push("service/" + n + " " + r.services[n].type + " endpoints: " + r.services[n].endpoints.length); });
    r.errors.concat(r.warnings).forEach(function (e) { r.logs.push((r.errors.indexOf(e) >= 0 ? "ERROR " : "WARN ") + e); }); r.ok = !r.errors.length; r.nodes = nodes; return r; }
  return { build: build, rebuild: rebuild, cli: cli, compose: compose, kube: kube };
}
function dkProgram(code) { return "var __D=(" + __dkEngine + ")((" + __ciEngine + ")(" + __shEngine + ").yaml);var src=" + JSON.stringify(code) + ";"
  + "var build=function(o){return __D.build(src,o)},rebuild=function(c){return __D.rebuild(src,c)},cli=function(){return __D.cli(src)},compose=function(){return __D.compose(src)},kube=function(o){return __D.kube(src,o)},same=function(a,b){return JSON.stringify(a)===JSON.stringify(b)};"
  + "var __t=src.replace(/^\\s*(#.*\\n\\s*)*/,''),__r=/^(FROM|ARG)\\b/i.test(__t)?build():/^docker\\s/.test(__t)?{logs:cli().out}:/^services\\s*:/m.test(src)?compose():kube();console.log(__r.logs.join('\\n'));"; }
const dkLesson = (intro, chapters, mcqs, assignment) => ({ lang: "dk", intro, chapters, mcqs, assignment });
const DF_HINT = "# Mini Docker: repo files = package.json, package-lock.json, src/app.js, src/transfer.js, README.md, node_modules/\n# Base images: node:20 (1100MB), node:20-slim (200MB), node:20-alpine (180MB), nginx:alpine, mysql:8\n";
const DF_GOOD = "FROM node:20-alpine\nWORKDIR /app\nCOPY package*.json ./\nRUN npm ci --omit=dev\nCOPY src/ ./src/\nENV NODE_ENV=production\nEXPOSE 3000\nUSER node\nCMD [\"node\", \"src/app.js\"]\n";
const K_HINT = "# Mini Kubernetes cluster: node-1 and node-2, each 1000m CPU and 2048Mi memory. Separate documents with ---\n";
LESSONS["devops:docker"] = dkLesson(
  "Docker packages an app with everything it needs (runtime, libraries, config) into an image; a container is a running instance of that image, isolated but sharing the host kernel. The same image runs identically on your laptop, in CI and in production. The exercises build on a mini Docker that parses your Dockerfile, lints it, caches layers and estimates the image size.",
  [
    { id: "docker-dockerfile", title: "Dockerfile: FROM, WORKDIR, COPY, RUN, ENV, EXPOSE, CMD",
      explain: "A Dockerfile is a recipe read top to bottom. FROM picks the base image (always pin a tag: node:20-alpine, not node or node:latest). WORKDIR sets and creates the working folder. COPY src dest copies files from the build context. RUN executes a command at build time and saves the result as a layer. ENV sets environment variables, EXPOSE documents the port the app listens on, and CMD is the command run when a container starts — use the exec form CMD [\"node\", \"src/app.js\"] so Ctrl+C / docker stop signals reach Node. USER node switches away from root for safety.",
      syntax: DF_HINT + "FROM node:20-alpine\nWORKDIR /app\nCOPY package*.json ./\nRUN npm ci --omit=dev\nCOPY src/ ./src/\nENV NODE_ENV=production\nEXPOSE 3000\nCMD [\"node\", \"src/app.js\"]\n# docker build -t bank-api:1.0 .   then   docker run -p 8080:3000 bank-api:1.0",
      realWorld: "The bank API ships as bank-api:<version>; ops run that exact image in staging and production, so 'works on my machine' bugs disappear.",
      exercise: { task: "Write a Dockerfile for the bank API: base node:20-alpine, WORKDIR /app, install production deps with npm ci --omit=dev, copy the src/ folder, ENV NODE_ENV=production, EXPOSE 3000, run as USER node, and CMD in exec form [\"node\", \"src/app.js\"]. The build must have no warnings.",
        js: DF_HINT + "FROM node\nCOPY . .\nRUN npm install\nCMD node src/app.js\n",
        test: "(function(){var b=build();return b.ok&&b.base==='node:20-alpine'&&b.workdir==='/app'&&b.env.NODE_ENV==='production'&&b.expose.indexOf(3000)>=0&&b.user==='node'&&same(b.cmd,['node','src/app.js'])&&b.warnings.length===0&&/npm ci --omit=dev/.test(src)})()" } },
    { id: "docker-cache", title: "Layers, build cache and image size",
      explain: "Every instruction creates a layer. On a rebuild Docker reuses a cached layer only if the instruction and the files it copies are unchanged AND every layer before it was cached — the first miss rebuilds everything after it. So copy package*.json and run npm ci BEFORE copying your source: editing src/app.js then only rebuilds the last few layers instead of reinstalling every dependency. Small bases (alpine/slim) and --omit=dev keep images small, which means faster pulls and fewer vulnerabilities.",
      syntax: DF_HINT + "# Slow: any code change invalidates npm ci\n# COPY . .\n# RUN npm ci\n\n# Fast: dependency layer stays cached\nFROM node:20-slim\nWORKDIR /app\nCOPY package*.json ./\nRUN npm ci --omit=dev\nCOPY src/ ./src/\nUSER node\nCMD [\"node\", \"src/app.js\"]",
      realWorld: "Re-ordering the bank API Dockerfile cut CI image builds from 4 minutes (npm ci every time) to 15 seconds for typical code-only commits.",
      exercise: { task: "Fix the slow Dockerfile: after a change to src/app.js the npm ci layer must come from cache, after a change to package.json it must NOT, the image must be under 250MB, and there must be no warnings.",
        js: DF_HINT + "FROM node:20\nWORKDIR /app\nCOPY . .\nRUN npm ci\nUSER node\nCMD [\"node\", \"src/app.js\"]\n",
        test: "(function(){var npm=function(r){return r.layers.filter(function(l){return /npm ci/.test(l.ins)})[0]||{}};var a=rebuild(['src/app.js']),b=rebuild(['package.json']);return a.ok&&npm(a).cached===true&&npm(b).cached===false&&a.size<250&&a.warnings.length===0})()" } },
    { id: "docker-multistage", title: "Multi-stage builds",
      explain: "Building often needs heavy tools (TypeScript, dev dependencies, compilers) that the running app doesn't. A multi-stage Dockerfile builds in one stage (FROM node:20 AS build ... RUN npm run build) and starts a fresh, small final stage that copies only the output: COPY --from=build /app/dist ./dist. Only the last stage becomes the image, so the build tools never ship.",
      syntax: DF_HINT + "FROM node:20 AS build\nWORKDIR /app\nCOPY package*.json ./\nRUN npm ci\nCOPY src/ ./src/\nRUN npm run build\n\nFROM nginx:alpine\nCOPY --from=build /app/dist /usr/share/nginx/html\nEXPOSE 80\nUSER nginx\nCMD [\"nginx\", \"-g\", \"daemon off;\"]",
      realWorld: "The bank's TypeScript API compiles in a node:20 build stage; the shipped image is node:20-alpine with only dist/ and production deps — 220MB instead of 1.2GB.",
      exercise: { task: "Write a two-stage Dockerfile: stage 'build' FROM node:20 runs npm ci and npm run build; the final stage FROM node:20-alpine installs production deps (npm ci --omit=dev), copies /app/dist from the build stage, runs as USER node with an exec-form CMD. Final image under 250MB, no warnings.",
        js: DF_HINT + "FROM node:20\nWORKDIR /app\nCOPY . .\nRUN npm ci\nRUN npm run build\nCMD [\"node\", \"dist/app.js\"]\n",
        test: "(function(){var b=build();return b.ok&&b.stages.length===2&&b.stages[0].name==='build'&&b.stages[0].base==='node:20'&&b.base==='node:20-alpine'&&/COPY --from=build/.test(src)&&b.size<250&&b.user==='node'&&b.warnings.length===0})()" } },
    { id: "docker-cli", title: "Running containers: run, ps, logs, volumes",
      explain: "docker build -t name:tag . builds an image. docker run -d --name api -p 8080:3000 -e KEY=value image starts a container detached, maps host port 8080 to container port 3000 and sets env vars. docker ps lists running containers (-a includes stopped), docker logs name shows output, docker stop / docker rm stop and delete. A container's filesystem disappears with it, so databases store data in a named volume: -v bankdata:/var/lib/mysql survives docker rm.",
      syntax: "docker build -t bank-api:1.0 .\ndocker volume create bankdata\ndocker run -d --name bank-db -e MYSQL_ROOT_PASSWORD=secret -v bankdata:/var/lib/mysql mysql:8\ndocker run -d --name api -p 8080:3000 -e DB_HOST=bank-db bank-api:1.0\ndocker ps\ndocker logs api",
      realWorld: "A developer starts the bank database and API locally in two commands; the transaction data stays in the bankdata volume across container upgrades.",
      exercise: { task: "Build bank-api:1.0, create volume bankdata, run a detached mysql:8 container named bank-db with MYSQL_ROOT_PASSWORD set and bankdata mounted at /var/lib/mysql, run bank-api:1.0 detached as 'api' publishing 8080:3000 with DB_HOST=bank-db, then docker ps.",
        js: "# One docker command per line\ndocker run -d --name bank-db mysql:8\n",
        test: "(function(){var D=cli(),db=D.containers['bank-db'],api=D.containers.api;return !!(db&&api&&D.images['bank-api:1.0']&&D.volumes.bankdata)&&db.state==='running'&&db.volumes.indexOf('bankdata:/var/lib/mysql')>=0&&api.state==='running'&&same(api.ports,['8080:3000'])&&api.env.DB_HOST==='bank-db'&&D.out.some(function(l){return /^api\\s+bank-api/.test(l)})})()" } },
    { id: "docker-compose", title: "docker compose: multi-container apps",
      explain: "docker-compose.yml describes the whole stack: services (each with image or build, ports \"host:container\", environment, volumes, depends_on) plus named volumes declared at the top level. docker compose up starts services in dependency order on a shared network where each service is reachable by its name (the API connects to host 'db').",
      syntax: "services:\n  db:\n    image: mysql:8\n    environment:\n      MYSQL_ROOT_PASSWORD: secret\n    volumes:\n      - dbdata:/var/lib/mysql\n  api:\n    build: .\n    ports:\n      - \"8080:3000\"\n    depends_on:\n      - db\nvolumes:\n  dbdata:",
      realWorld: "New developers run `docker compose up` and get the bank API, MySQL and an nginx front door in one command.",
      exercise: { task: "Write a compose file: service db (mysql:8, MYSQL_ROOT_PASSWORD set, named volume dbdata at /var/lib/mysql), service api (build: ., ports \"8080:3000\", environment DB_HOST: db, depends_on db), and service web (nginx:alpine, ports \"80:80\", depends_on api). Declare dbdata. Start order must be db, api, web.",
        js: "services:\n  api:\n    build: .\n    ports:\n      - \"8080:3000\"\n",
        test: "(function(){var c=compose();var s=c.services;return c.ok&&same(c.order,['db','api','web'])&&s.db.image==='mysql:8'&&!!(s.db.environment||{}).MYSQL_ROOT_PASSWORD&&s.api.environment.DB_HOST==='db'&&String(s.web.image)==='nginx:alpine'})()" } }
  ],
  [mq("An image vs a container:", ["Same thing", "A container is a running instance of an image", "An image runs inside a container", "Images only exist on Docker Hub"], 1),
   mq("Why copy package*.json and run npm ci before COPY src/?", ["Smaller files", "So code changes keep the dependency layer cached", "npm requires it", "It runs as root"], 1),
   mq("-p 8080:3000 means:", ["Container 8080 → host 3000", "Host 8080 → container 3000", "Two apps on both ports", "Limit to 8080 MB"], 1),
   mq("What survives docker rm of a database container?", ["Files in the container layer", "Data in a named volume", "Nothing", "The running process"], 1),
   mq("In a multi-stage build, what ends up in the image?", ["All stages", "Only the last stage", "Only the first stage", "Only RUN layers"], 1)],
  { title: "Assignment: containerise the bank app", brief: "Ship your bank project as images and a compose stack.",
    requirements: ["Multi-stage Dockerfile for the API (non-root, pinned tags, .dockerignore with node_modules and .env)", "docker-compose.yml with api, mysql (named volume) and nginx reverse proxy", "Health check endpoint and HEALTHCHECK instruction", "Push the image to Docker Hub or GHCR from your CI pipeline"],
    js: DF_HINT + DF_GOOD });
LESSONS["devops:kubernetes"] = dkLesson(
  "Kubernetes runs containers across a cluster of machines (nodes). You declare the desired state in YAML — 'run 3 copies of bank-api:1.0, reachable on port 80' — and controllers keep reality matching it: rescheduling crashed pods, rolling out new versions. The exercises run on a mini cluster with 2 nodes that validates your manifests, schedules pods by their resource requests and wires Services to pods by labels.",
  [
    { id: "k8s-deployment", title: "Pods and Deployments",
      explain: "A Pod is the smallest unit: one or more containers sharing a network address. You rarely create Pods directly; a Deployment (apiVersion apps/v1) manages a ReplicaSet that keeps spec.replicas identical pods running from spec.template. spec.selector.matchLabels must match the template's labels — that's how the Deployment finds its pods. resources.requests (cpu 250m = a quarter core, memory 256Mi) tell the scheduler how much room each pod needs on a node.",
      syntax: K_HINT + "apiVersion: apps/v1\nkind: Deployment\nmetadata:\n  name: bank-api\nspec:\n  replicas: 2\n  selector:\n    matchLabels:\n      app: bank-api\n  template:\n    metadata:\n      labels:\n        app: bank-api\n    spec:\n      containers:\n        - name: api\n          image: bank-api:1.0\n          ports:\n            - containerPort: 3000\n          resources:\n            requests:\n              cpu: 250m\n              memory: 256Mi",
      realWorld: "The bank API runs 3 replicas spread over different nodes, so one node failing during payday doesn't take transfers offline.",
      exercise: { task: "Fix the Deployment bank-api: apiVersion apps/v1, 3 replicas, selector app: bank-api matching the template labels, container api with image bank-api:1.0, containerPort 3000, requests cpu 300m and memory 256Mi. All 3 pods must be Running on both nodes.",
        js: K_HINT + "apiVersion: v1\nkind: Deployment\nmetadata:\n  name: bank-api\nspec:\n  replicas: 3\n  selector:\n    matchLabels:\n      app: api\n  template:\n    metadata:\n      labels:\n        app: bank-api\n    spec:\n      containers:\n        - name: api\n          image: bank-api:1.0\n",
        test: "(function(){var k=kube();var nodes={};k.pods.forEach(function(p){nodes[p.node]=1});return k.ok&&k.deployments['bank-api'].ready===3&&k.pods.every(function(p){return p.cpu===300&&p.mem===256&&p.ports[0]===3000})&&Object.keys(nodes).length===2})()" } },
    { id: "k8s-service", title: "Services, labels and scheduling",
      explain: "Pods come and go with new IPs, so a Service gives them one stable name and load-balances across every Running pod whose labels match its selector. port is what clients call, targetPort is the containerPort inside the pod. type ClusterIP (default) is internal; NodePort or LoadBalancer expose it outside. If requests don't fit on any node, a pod stays Pending — the fix is smaller requests, fewer replicas or more nodes.",
      syntax: K_HINT + "apiVersion: v1\nkind: Service\nmetadata:\n  name: bank-api-svc\nspec:\n  type: NodePort\n  selector:\n    app: bank-api\n  ports:\n    - port: 80\n      targetPort: 3000",
      realWorld: "The web frontend calls http://bank-api-svc; during a rolling update Kubernetes swaps pods behind the Service with zero downtime.",
      exercise: { task: "Below the Deployment add --- and a Service bank-api-svc (type NodePort, selector app: bank-api, port 80 → targetPort 3000) with an endpoint for every replica and no warnings. Then lower the CPU request so all 4 replicas fit on the 2 nodes (they are 1000m each).",
        js: K_HINT + "apiVersion: apps/v1\nkind: Deployment\nmetadata:\n  name: bank-api\nspec:\n  replicas: 4\n  selector:\n    matchLabels:\n      app: bank-api\n  template:\n    metadata:\n      labels:\n        app: bank-api\n    spec:\n      containers:\n        - name: api\n          image: bank-api:1.0\n          ports:\n            - containerPort: 3000\n          resources:\n            requests:\n              cpu: 600m\n",
        test: "(function(){var k=kube(),s=k.services['bank-api-svc'];return k.ok&&!!s&&s.type==='NodePort'&&s.endpoints.length===4&&k.warnings.length===0&&s.ports[0].port===80&&s.ports[0].targetPort===3000&&k.pods.every(function(p){return p.status==='Running'})&&kube({nodes:[{name:'small',cpu:100,mem:64}]}).pods.some(function(p){return p.status==='Pending'})})()" } }
  ],
  [mq("What keeps 3 identical pods running?", ["A Service", "A Deployment (via its ReplicaSet)", "A ConfigMap", "kubectl logs"], 1),
   mq("selector.matchLabels must match:", ["The node name", "The template's pod labels", "The image tag", "The Service port"], 1),
   mq("A Service routes traffic to:", ["Every pod in the cluster", "Running pods whose labels match its selector", "Only the first pod", "Nodes, not pods"], 1),
   mq("A pod stays Pending most often because:", ["Its image is small", "No node has enough free CPU/memory for its requests", "It has a Service", "replicas is 1"], 1),
   mq("targetPort in a Service is:", ["The port clients call", "The containerPort inside the pod", "The node's SSH port", "Always 80"], 1)],
  { title: "Assignment: deploy the bank API to Kubernetes", brief: "Run your containerised bank app on a local cluster.",
    requirements: ["Start kind or minikube; load your bank-api image", "Deployment (3 replicas, requests/limits, readiness + liveness probes) and ClusterIP Service", "ConfigMap for settings and a Secret for DB_PASS (envFrom)", "kubectl rollout a new image tag, then rollout undo; screenshot kubectl get pods -w"],
    js: K_HINT + "apiVersion: apps/v1\nkind: Deployment\nmetadata:\n  name: bank-api\nspec:\n  replicas: 2\n  selector:\n    matchLabels:\n      app: bank-api\n  template:\n    metadata:\n      labels:\n        app: bank-api\n    spec:\n      containers:\n        - name: api\n          image: bank-api:1.0\n" });
