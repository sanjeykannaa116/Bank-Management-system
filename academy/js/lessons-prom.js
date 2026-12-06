// Session 31: Kubernetes config + probes + rollouts chapter, and Observability (lang: "prom"):
// a mini Prometheus in the Worker — /metrics exposition parser, prometheus.yml scrape validator,
// a PromQL subset (selectors with = != =~ !~, [5m] ranges, rate/increase, sum/avg/min/max/count by|without,
// + - * / and comparisons with scalars or label-matched vectors) over seeded bank API series, and alert rules.
function __promEngine(yaml) {
  var T = 600, INST = ["api1:3000", "api2:3000", "api3:3000"], S = [];
  function add(labels, f) { S.push({ l: labels, f: f }); }
  [["/accounts", "200", [4, 4, 4]], ["/transfers", "200", [2, 2, 2]], ["/login", "200", [1, 1, 1]], ["/transfers", "500", [0.02, 0.5, 0.02]], ["/login", "500", [0.01, 0.01, 0.01]]].forEach(function (r) {
    INST.forEach(function (i, k) { add({ __name__: "http_requests_total", job: "bank-api", instance: i, route: r[0], status: r[1] }, function (t) { return r[2][k] * t; }); }); });
  INST.concat(["api4:3000"]).forEach(function (i, k) { add({ __name__: "up", job: "bank-api", instance: i }, function () { return k < 3 ? 1 : 0; });
    if (k < 3) add({ __name__: "bank_db_connections", job: "bank-api", instance: i }, function () { return [12, 48, 15][k]; }); });
  function dur(s) { var m = String(s).match(/^(\d+)([smh])$/); return m ? +m[1] * { s: 1, m: 60, h: 3600 }[m[2]] : NaN; }
  function query(q) { var tk = [], re = /\s*(\d+(?:\.\d+)?(?![\w])|[a-zA-Z_:][\w:]*|=~|!~|!=|>=|<=|==|"[^"]*"|\[\w+\]|[(){},=<>+\-*\/])/gy, m, i = 0;
    q = String(q).trim(); while (re.lastIndex < q.length) { m = re.exec(q); if (!m) throw new Error("parse error at char " + re.lastIndex + ": \"" + q.slice(re.lastIndex, re.lastIndex + 10) + "\""); tk.push(m[1]); }
    function peek() { return tk[i]; } function eat(t) { if (t && tk[i] !== t) throw new Error("expected \"" + t + "\" but got \"" + (tk[i] || "end") + "\""); return tk[i++]; }
    function strip(l) { var o = {}; for (var k in l) if (k !== "__name__") o[k] = l[k]; return o; }
    function key(l) { return JSON.stringify(Object.keys(l).sort().map(function (k) { return [k, l[k]]; })); }
    function sel() { var name = /^[a-zA-Z_:]/.test(peek()) ? eat() : null, ms = []; if (name) ms.push(["__name__", "=", name]);
      if (peek() === "{") { eat("{"); while (peek() !== "}") { var l = eat(), op = eat(), v = eat(); if (!/^"/.test(v)) throw new Error("label value must be quoted: " + v); ms.push([l, op, v.slice(1, -1)]); if (peek() === ",") eat(","); } eat("}"); }
      var out = S.filter(function (s) { return ms.every(function (x) { var a = s.l[x[0]] || "", rx = new RegExp("^(?:" + x[2] + ")$");
        return x[1] === "=" ? a === x[2] : x[1] === "!=" ? a !== x[2] : x[1] === "=~" ? rx.test(a) : !rx.test(a); }); });
      if (/^\[/.test(peek() || "")) { var w = dur(eat().slice(1, -1)); if (!(w > 0)) throw new Error("bad range duration"); return { range: w, s: out }; }
      return out.map(function (s) { return { l: s.l, v: s.f(T) }; }); }
    function prim() { var t = peek();
      if (t === "(") { eat("("); var e = cmp(); eat(")"); return e; }
      if (/^\d/.test(t)) return +eat();
      if (t === "-") { eat(); return -prim(); }
      if (/^(rate|increase)$/.test(t) && tk[i + 1] === "(") { var fn = eat(); eat("("); var r = sel(); eat(")"); if (!r.range) throw new Error(fn + "() needs a range vector like metric[5m]");
        return r.s.map(function (s) { var d = s.f(T) - s.f(T - r.range); return { l: strip(s.l), v: fn === "rate" ? d / r.range : d }; }); }
      if (/^(sum|avg|min|max|count)$/.test(t) && /^(\(|by|without)$/.test(tk[i + 1])) { var ag = eat(), mode = null, ls = [];
        function grp() { if (peek() === "by" || peek() === "without") { mode = eat(); eat("("); while (peek() !== ")") { ls.push(eat()); if (peek() === ",") eat(","); } eat(")"); } }
        grp(); eat("("); var v = cmp(); eat(")"); grp(); if (!Array.isArray(v) || v.range) throw new Error(ag + "() needs an instant vector");
        var g = {}; v.forEach(function (x) { var l = {}; for (var k in x.l) if (k !== "__name__" && (mode === "by" ? ls.indexOf(k) >= 0 : mode === "without" ? ls.indexOf(k) < 0 : false)) l[k] = x.l[k];
          var kk = key(l); (g[kk] = g[kk] || { l: l, vs: [] }).vs.push(x.v); });
        return Object.keys(g).map(function (kk) { var vs = g[kk].vs, s = vs.reduce(function (a, b) { return a + b; }, 0);
          return { l: g[kk].l, v: ag === "sum" ? s : ag === "avg" ? s / vs.length : ag === "count" ? vs.length : Math[ag].apply(null, vs) }; }); }
      var r2 = sel(); if (r2.range) throw new Error("range vector must be wrapped in rate() or increase()"); return r2; }
    function bin(a, op, b) { var f = { "+": function (x, y) { return x + y; }, "-": function (x, y) { return x - y; }, "*": function (x, y) { return x * y; }, "/": function (x, y) { return x / y; },
        ">": function (x, y) { return x > y; }, "<": function (x, y) { return x < y; }, ">=": function (x, y) { return x >= y; }, "<=": function (x, y) { return x <= y; }, "==": function (x, y) { return x === y; }, "!=": function (x, y) { return x !== y; } }[op], c = /[<>=!]/.test(op);
      if (!Array.isArray(a) && !Array.isArray(b)) return c ? +f(a, b) : f(a, b);
      if (!Array.isArray(b) || !Array.isArray(a)) { var vec = Array.isArray(a) ? a : b, sc = Array.isArray(a) ? b : a;
        return vec.filter(function (x) { return !c || (Array.isArray(a) ? f(x.v, sc) : f(sc, x.v)); }).map(function (x) { return { l: c ? x.l : strip(x.l), v: c ? x.v : Array.isArray(a) ? f(x.v, sc) : f(sc, x.v) }; }); }
      var idx = {}; b.forEach(function (y) { idx[key(strip(y.l))] = y; });
      return a.filter(function (x) { var y = idx[key(strip(x.l))]; return y && (!c || f(x.v, y.v)); }).map(function (x) { var y = idx[key(strip(x.l))]; return { l: strip(x.l), v: c ? x.v : f(x.v, y.v) }; }); }
    function mul() { var a = prim(); while (peek() === "*" || peek() === "/") { var op = eat(); a = bin(a, op, prim()); } return a; }
    function addx() { var a = mul(); while (peek() === "+" || peek() === "-") { var op = eat(); a = bin(a, op, mul()); } return a; }
    function cmp() { var a = addx(); if (/^(>|<|>=|<=|==|!=)$/.test(peek() || "")) { var op = eat(); a = bin(a, op, addx()); } return a; }
    var res = cmp(); if (i < tk.length) throw new Error("unexpected \"" + tk[i] + "\"");
    if (Array.isArray(res)) res.forEach(function (x) { x.v = Math.round(x.v * 1e6) / 1e6; }); return res; }
  function expo(src) { var r = { errors: [], metrics: {} }, types = {};
    String(src).split("\n").forEach(function (ln, n) { ln = ln.trim(); if (!ln) return; var m;
      if ((m = ln.match(/^#\s*TYPE\s+(\w+)\s+(\w+)$/))) { if (!/^(counter|gauge|histogram|summary|untyped)$/.test(m[2])) r.errors.push("line " + (n + 1) + ": unknown type " + m[2]); types[m[1]] = m[2]; r.metrics[m[1]] = { type: m[2], samples: [] }; return; }
      if (ln[0] === "#") return;
      if (!(m = ln.match(/^([a-zA-Z_:][\w:]*)(\{([^}]*)\})?\s+(-?[\d.eE+]+|\+Inf|NaN)$/))) { r.errors.push("line " + (n + 1) + ": invalid sample \"" + ln + "\""); return; }
      var l = {}; (m[3] || "").split(",").forEach(function (p) { if (!p.trim()) return; var q = p.match(/^\s*(\w+)="([^"]*)"\s*$/); if (q) l[q[1]] = q[2]; else r.errors.push("line " + (n + 1) + ": label values must be quoted: " + p.trim()); });
      var base = m[1].replace(/_(bucket|sum|count)$/, ""), owner = types[m[1]] ? m[1] : types[base] === "histogram" || types[base] === "summary" ? base : null;
      if (!owner) { r.errors.push("line " + (n + 1) + ": " + m[1] + " has no # TYPE line before it"); return; }
      r.metrics[owner].samples.push({ name: m[1], labels: l, value: +m[4] }); });
    Object.keys(r.metrics).forEach(function (k) { var mt = r.metrics[k];
      if (mt.type === "counter" && !/_total$/.test(k)) r.errors.push(k + ": counter names should end in _total");
      if (mt.type === "counter" && mt.samples.some(function (s) { return s.value < 0; })) r.errors.push(k + ": counters cannot be negative");
      if (mt.type === "histogram") { var bs = mt.samples.filter(function (s) { return s.name === k + "_bucket"; });
        if (!bs.some(function (s) { return s.labels.le === "+Inf"; })) r.errors.push(k + ": histogram needs a le=\"+Inf\" bucket");
        if (!mt.samples.some(function (s) { return s.name === k + "_sum"; }) || !mt.samples.some(function (s) { return s.name === k + "_count"; })) r.errors.push(k + ": histogram needs _sum and _count");
        for (var j = 1; j < bs.length; j++) if (bs[j].value < bs[j - 1].value) r.errors.push(k + ": buckets must be cumulative (le=" + bs[j].labels.le + " is smaller than the bucket before)"); } });
    r.ok = !r.errors.length; return r; }
  var KNOWN = { "api1:3000": 1, "api2:3000": 1, "api3:3000": 1, "api4:3000": 0, "node-exporter:9100": 1, "localhost:9090": 1 };
  function scrape(src) { var c = yaml(src) || {}, r = { errors: [], targets: [] }, g = c.global || {};
    if (g.scrape_interval && !(dur(g.scrape_interval) > 0)) r.errors.push("global.scrape_interval: invalid duration \"" + g.scrape_interval + "\"");
    r.interval = dur(g.scrape_interval || "1m");
    if (!Array.isArray(c.scrape_configs) || !c.scrape_configs.length) r.errors.push("scrape_configs must be a non-empty list");
    var seen = {}; (c.scrape_configs || []).forEach(function (j, n) { if (!j.job_name) r.errors.push("scrape_configs[" + n + "]: job_name is required"); if (seen[j.job_name]) r.errors.push("duplicate job_name " + j.job_name); seen[j.job_name] = 1;
      if (j.scrape_interval && !(dur(j.scrape_interval) > 0)) r.errors.push(j.job_name + ": invalid scrape_interval");
      (j.static_configs || []).forEach(function (sc) { (sc.targets || []).forEach(function (t) { if (!/^[\w.-]+:\d+$/.test(t)) r.errors.push(j.job_name + ": target \"" + t + "\" must be host:port");
        r.targets.push({ job: j.job_name, instance: t, path: j.metrics_path || "/metrics", interval: dur(j.scrape_interval || g.scrape_interval || "1m"), labels: sc.labels || {}, health: KNOWN[t] ? "up" : "down" }); }); }); });
    r.ok = !r.errors.length; return r; }
  function rules(src) { var c = yaml(src) || {}, r = { errors: [], alerts: [] };
    if (!Array.isArray(c.groups)) r.errors.push("rules file needs groups: [...]");
    (c.groups || []).forEach(function (g) { (g.rules || []).forEach(function (ru, n) { var who = (g.name || "group") + " rule " + (ru.alert || n + 1);
      if (!ru.alert) return r.errors.push(who + ": alert name is required"); if (!ru.expr) return r.errors.push(who + ": expr is required");
      if (ru.for && !(dur(ru.for) >= 0)) r.errors.push(who + ": invalid for duration");
      var v; try { v = query(String(ru.expr)); } catch (e) { return r.errors.push(who + ": " + e.message); }
      if (!Array.isArray(v)) return r.errors.push(who + ": expr must return a vector, not a number");
      v.forEach(function (x) { var l = {}, a = ru.annotations || {}, k; for (k in x.l) if (k !== "__name__") l[k] = x.l[k]; for (k in ru.labels || {}) l[k] = String(ru.labels[k]); l.alertname = ru.alert;
        var tpl = function (s) { return String(s || "").replace(/\{\{\s*\$labels\.(\w+)\s*\}\}/g, function (_, k2) { return x.l[k2] || ""; }).replace(/\{\{\s*\$value\s*\}\}/g, x.v); };
        r.alerts.push({ name: ru.alert, state: ru.for && dur(ru.for) > T ? "pending" : "firing", labels: l, value: x.v, summary: tpl(a.summary) }); }); }); });
    r.ok = !r.errors.length; return r; }
  function fmt(v) { return Array.isArray(v) ? (v.length ? v.map(function (x) { return JSON.stringify(x.l).replace(/"(\w+)":/g, "$1=") + "  " + x.v; }).join("\n") : "(empty result)") : "scalar " + v; }
  return { query: query, expo: expo, scrape: scrape, rules: rules, fmt: fmt };
}
function promProgram(code) { return "var __P=(" + __promEngine + ")((" + __ciEngine + ")(" + __shEngine + ").yaml);var src=" + JSON.stringify(code) + ";"
  + "var query=__P.query,expo=__P.expo,scrape=__P.scrape,rules=__P.rules,q=function(){return query(src.replace(/^\\s*#.*$/gm,''))};"
  + "var __m=/^#\\s*(TYPE|HELP)\\s/m.test(src)?'e':/^scrape_configs\\s*:/m.test(src)?'s':/^groups\\s*:/m.test(src)?'r':'q';"
  + "try{var __r=__m==='e'?expo(src):__m==='s'?scrape(src):__m==='r'?rules(src):null;"
  + "console.log(__r?(__r.errors.length?'ERROR '+__r.errors.join('\\nERROR '):'OK')+'\\n'+JSON.stringify(__r.alerts||__r.targets||__r.metrics,null,1):__P.fmt(q()));}catch(e){console.log('ERROR '+e.message)}"; }
const promLesson = (intro, chapters, mcqs, assignment) => ({ lang: "prom", intro, chapters, mcqs, assignment });
const PROM_HINT = "# Mini Prometheus (now = 10 minutes of data). Series: http_requests_total{job,instance,route,status}, up{job,instance}, bank_db_connections{instance}\n# Instances api1:3000 api2:3000 api3:3000 (api4:3000 is down). Comment lines (#) are ignored in queries.\n";
LESSONS["devops:monitoring"] = promLesson(
  "Monitoring answers 'is the bank healthy right now, and if not, where?'. Apps expose numbers (metrics) at /metrics; Prometheus scrapes them on an interval and stores time series; Grafana draws them and Alertmanager pages someone. These exercises use a mini Prometheus that parses the exposition format and validates prometheus.yml.",
  [
    { id: "mon-types", title: "Metric types and the /metrics format",
      explain: "A counter only goes up (requests served, transfers failed) and is reset on restart — name it with _total and query its rate. A gauge goes up and down (DB connections, queue depth). A histogram counts observations into cumulative buckets le=\"0.1\", le=\"0.5\" ... le=\"+Inf\" plus _sum and _count, so you can compute averages and percentiles of latency. Each metric gets # HELP and # TYPE lines, then samples name{label=\"value\"} number. Keep label values low-cardinality: route=\"/transfers\", never user IDs.",
      syntax: "# HELP http_requests_total Requests served\n# TYPE http_requests_total counter\nhttp_requests_total{route=\"/accounts\",status=\"200\"} 1027\n# TYPE bank_db_connections gauge\nbank_db_connections 12\n# TYPE http_request_duration_seconds histogram\nhttp_request_duration_seconds_bucket{le=\"0.1\"} 240\nhttp_request_duration_seconds_bucket{le=\"0.5\"} 290\nhttp_request_duration_seconds_bucket{le=\"+Inf\"} 300\nhttp_request_duration_seconds_sum 41.7\nhttp_request_duration_seconds_count 300",
      realWorld: "prom-client in the Node bank API exposes these at GET /metrics; a failed-transfer counter with a reason label tells ops whether failures are 'insufficient funds' (normal) or 'db timeout' (incident).",
      exercise: { task: "Fix this /metrics output so it parses with no errors: the counter must be named transfers_failed_total (with a matching TYPE line), quote the label values, and make the latency histogram valid (cumulative buckets with a le=\"+Inf\" bucket of 50, plus _sum and _count). Keep the bank_queue_depth gauge.",
        js: "# TYPE transfers_failed counter\ntransfers_failed{reason=db_timeout} 3\ntransfers_failed{reason=\"insufficient_funds\"} 17\n# TYPE bank_queue_depth gauge\nbank_queue_depth 4\n# TYPE transfer_seconds histogram\ntransfer_seconds_bucket{le=\"0.5\"} 40\ntransfer_seconds_bucket{le=\"1\"} 30\n",
        test: "(function(){var r=expo(src),f=r.metrics.transfers_failed_total,h=r.metrics.transfer_seconds;return r.ok&&!!f&&f.type==='counter'&&f.samples.length===2&&f.samples.some(function(s){return s.labels.reason==='db_timeout'})&&r.metrics.bank_queue_depth.type==='gauge'&&!!h&&h.samples.some(function(s){return s.labels.le==='+Inf'&&s.value===50})&&!expo('# TYPE x_total counter\\nx_total -1').ok})()" } },
    { id: "mon-scrape", title: "prometheus.yml: scraping targets",
      explain: "Prometheus pulls metrics. global.scrape_interval sets how often (15s is common); each entry in scrape_configs is a job with a job_name and static_configs targets as host:port. metrics_path defaults to /metrics. Every scraped series gets job and instance labels, and Prometheus also records up{job,instance} = 1 or 0 — the first thing to alert on. In Kubernetes you would use kubernetes_sd_configs instead of static lists.",
      syntax: "global:\n  scrape_interval: 15s\nscrape_configs:\n  - job_name: bank-api\n    static_configs:\n      - targets: [\"api1:3000\", \"api2:3000\"]\n  - job_name: node\n    scrape_interval: 30s\n    static_configs:\n      - targets: [\"node-exporter:9100\"]",
      realWorld: "When a pod dies, up drops to 0 within one scrape interval, long before customers start calling support.",
      exercise: { task: "Fix the config: global scrape_interval 15s, a job bank-api scraping api1:3000, api2:3000 and api3:3000 (all must be up), and a job node scraping node-exporter:9100 every 30s. No duplicate job names.",
        js: "global:\n  scrape_interval: 15\nscrape_configs:\n  - job_name: bank-api\n    static_configs:\n      - targets: [\"api1:3000\", \"api2\"]\n  - job_name: bank-api\n    static_configs:\n      - targets: [\"node-exporter:9100\"]\n",
        test: "(function(){var r=scrape(src),api=r.targets.filter(function(t){return t.job==='bank-api'}),n=r.targets.filter(function(t){return t.job==='node'});return r.ok&&r.interval===15&&api.length===3&&api.every(function(t){return t.health==='up'&&t.interval===15})&&n.length===1&&n[0].instance==='node-exporter:9100'&&n[0].interval===30})()" } }
  ],
  [mq("Which metric type fits 'number of failed transfers since start'?", ["Gauge", "Counter", "Histogram", "Summary"], 1),
   mq("Which metric type fits 'current open DB connections'?", ["Counter", "Gauge", "Histogram", "Info"], 1),
   mq("Why not put user_id as a label?", ["Labels must be numbers", "Every value creates a new time series (cardinality explosion)", "It is not allowed in YAML", "Prometheus hides it"], 1),
   mq("Prometheus collects metrics by:", ["Apps pushing to it", "Scraping (pulling) /metrics on an interval", "Reading log files", "SNMP traps only"], 1)],
  { title: "Assignment: instrument the bank API", brief: "Add metrics to your Express bank API and scrape them.",
    requirements: ["Use prom-client: default metrics plus http_requests_total{route,status} and a request duration histogram", "Expose GET /metrics", "Run Prometheus in docker compose scraping the API every 15s", "Screenshot the Targets page showing the job UP"],
    js: "# TYPE http_requests_total counter\nhttp_requests_total{route=\"/accounts\",status=\"200\"} 1\n" });
LESSONS["devops:prometheus"] = promLesson(
  "PromQL is Prometheus's query language. A selector picks series by name and labels, rate() turns ever-growing counters into per-second speeds, aggregations like sum by (route) collapse instances, and comparisons turn a query into an alert condition. The mini Prometheus holds 10 minutes of bank API traffic from three instances.",
  [
    { id: "prom-select", title: "Selectors and rate()",
      explain: "http_requests_total{status=\"500\"} selects every series with that label; != excludes, =~ matches a regex (route=~\"/transfers|/login\"). A counter's raw value is meaningless (it depends on uptime), so wrap a range of it: rate(http_requests_total[5m]) is the per-second average increase over the last 5 minutes; increase(...[5m]) is the total increase. Always rate() first, then aggregate.",
      syntax: PROM_HINT + "rate(http_requests_total{route=\"/transfers\", status=~\"5..\"}[5m])",
      realWorld: "Ops look at rate of 5xx on /transfers per instance to see that only api2 is failing — a bad deploy on one pod, not a database outage.",
      exercise: { task: "Write a query returning the per-second rate over 5m of failed (status 500) requests on the /transfers route, one series per instance (3 results). api2 should stand out at 0.5/s.",
        js: PROM_HINT + "http_requests_total{route=\"/transfers\"}\n",
        test: "(function(){var r=q();return Array.isArray(r)&&r.length===3&&r.every(function(x){return x.l.status==='500'&&x.l.route==='/transfers'&&!x.l.__name__})&&r.filter(function(x){return x.l.instance==='api2:3000'})[0].v===0.5&&/\\[5m\\]/.test(src)})()" } },
    { id: "prom-agg", title: "Aggregation and error ratios",
      explain: "sum by (route) (rate(x[5m])) adds series that share route and drops all other labels; without (instance) keeps everything except instance. avg, min, max and count work the same way. Dividing two vectors matches series with identical labels, so the error ratio per route is sum by (route)(rate(errors)) / sum by (route)(rate(all)). Multiply by 100 for a percentage.",
      syntax: PROM_HINT + "sum by (route) (rate(http_requests_total{status=\"500\"}[5m]))\n  /\nsum by (route) (rate(http_requests_total[5m]))",
      realWorld: "The SLO dashboard shows the /transfers error percentage; above 1% the on-call engineer is paged.",
      exercise: { task: "Return the error percentage (status 500 rate ÷ all requests rate × 100) per route over 5m, with only the route label. /transfers should be about 8.26 and /accounts must not appear (it has no errors).",
        js: PROM_HINT + "sum(rate(http_requests_total{status=\"500\"}[5m]))\n",
        test: "(function(){var r=q();if(!Array.isArray(r)||r.length!==2)return false;var t=r.filter(function(x){return x.l.route==='/transfers'})[0],l=r.filter(function(x){return x.l.route==='/login'})[0];return !!t&&!!l&&Object.keys(t.l).length===1&&Math.abs(t.v-8.256881)<0.001&&Math.abs(l.v-0.990099)<0.001})()" } },
    { id: "prom-alert", title: "Alerting rules",
      explain: "A rules file has groups of rules; each alert has expr (a PromQL condition — any series it returns is a problem), for (how long it must stay true before firing; until then it is pending), labels (severity: page or ticket) and annotations with templates {{ $labels.instance }} and {{ $value }}. Prometheus evaluates rules and sends firing alerts to Alertmanager, which routes them to Slack or PagerDuty.",
      syntax: "groups:\n  - name: bank\n    rules:\n      - alert: InstanceDown\n        expr: up == 0\n        for: 1m\n        labels:\n          severity: page\n        annotations:\n          summary: \"{{ $labels.instance }} is down\"",
      realWorld: "A HighTransferErrors alert with for: 5m avoids paging on a single blip but still wakes someone during a real incident.",
      exercise: { task: "Write two alerts in group bank: InstanceDown (up == 0, for 1m, severity page, summary \"{{ $labels.instance }} is down\") and HighTransferErrors firing only for instances whose /transfers 500 rate over 5m is above 0.1 (for 5m, severity page, summary with {{ $labels.instance }}). Expected: api4 down, api2 erroring — both firing.",
        js: "groups:\n  - name: bank\n    rules:\n      - alert: InstanceDown\n        expr: up == 1\n",
        test: "(function(){var r=rules(src),d=r.alerts.filter(function(a){return a.name==='InstanceDown'}),e=r.alerts.filter(function(a){return a.name==='HighTransferErrors'});return r.ok&&d.length===1&&d[0].labels.instance==='api4:3000'&&d[0].summary==='api4:3000 is down'&&d[0].labels.severity==='page'&&d[0].state==='firing'&&e.length===1&&e[0].labels.instance==='api2:3000'&&e[0].state==='firing'&&e[0].summary.indexOf('api2:3000')>=0&&/for:\\s*5m/.test(src)})()" } }
  ],
  [mq("Why use rate() on a counter?", ["Counters are gauges", "The raw value only grows; rate gives per-second speed and handles restarts", "It is required syntax for every metric", "To convert to bytes"], 1),
   mq("sum by (route) (...) keeps which labels?", ["All labels", "Only route", "All except route", "None"], 1),
   mq("An alert whose expr is true but for: 5m has not elapsed is:", ["firing", "pending", "resolved", "silenced"], 1),
   mq("{status=~\"5..\"} matches:", ["Only status 5", "Any 3-character status starting with 5", "Status 500 exactly", "Nothing"], 1)],
  { title: "Assignment: bank SLO alerts", brief: "Write a rules file for your instrumented API.",
    requirements: ["Recording rule for per-route request rate", "InstanceDown and error-ratio alerts with for and severity", "p95 latency alert using histogram_quantile(0.95, sum by (le) (rate(..._bucket[5m])))", "Wire Alertmanager to a Slack webhook (or a test receiver) and trigger it"],
    js: "groups:\n  - name: bank\n    rules:\n      - alert: InstanceDown\n        expr: up == 0\n        for: 1m\n" });
// Kubernetes extra chapter (uses the dk runner + kube() from lessons-docker.js)
LESSONS["devops:kubernetes"].chapters.push({ id: "k8s-config", title: "ConfigMaps, Secrets, probes and rolling updates",
  explain: "Keep settings out of images: a ConfigMap holds plain key/values, a Secret holds sensitive ones (data is base64, or write plain text under stringData). Inject one key with env[].valueFrom.configMapKeyRef / secretKeyRef, or all keys with envFrom. A readinessProbe (httpGet /health) keeps a pod out of the Service until it answers; a livenessProbe restarts it if it hangs. On a new image, a RollingUpdate replaces pods gradually: maxSurge = extra pods allowed above replicas, maxUnavailable = how many may be missing. maxUnavailable: 0 + maxSurge: 1 means capacity never drops.",
  syntax: K_HINT + "apiVersion: v1\nkind: ConfigMap\nmetadata:\n  name: bank-config\ndata:\n  LOG_LEVEL: info\n---\napiVersion: v1\nkind: Secret\nmetadata:\n  name: bank-secret\nstringData:\n  DB_PASS: s3cret\n---\n# in the Deployment container:\n#   envFrom:\n#     - configMapRef:\n#         name: bank-config\n#   env:\n#     - name: DB_PASS\n#       valueFrom:\n#         secretKeyRef:\n#           name: bank-secret\n#           key: DB_PASS\n#   readinessProbe:\n#     httpGet:\n#       path: /health\n#       port: 3000\n# spec.strategy:\n#   rollingUpdate:\n#     maxSurge: 1\n#     maxUnavailable: 0",
  realWorld: "Rotating the DB password means updating one Secret and restarting pods; zero-downtime rollouts on payday need maxUnavailable: 0 and a working readiness probe.",
  exercise: { task: "Add a ConfigMap bank-config (LOG_LEVEL: info) and a Secret bank-secret with DB_PASS: s3cret (stringData). In the Deployment, load bank-config with envFrom and DB_PASS from the secret with secretKeyRef; add a readinessProbe (httpGet /health, port 3000) and a livenessProbe; set strategy.rollingUpdate maxSurge 1, maxUnavailable 0. No errors or warnings.",
    js: K_HINT + "apiVersion: apps/v1\nkind: Deployment\nmetadata:\n  name: bank-api\nspec:\n  replicas: 3\n  selector:\n    matchLabels:\n      app: bank-api\n  template:\n    metadata:\n      labels:\n        app: bank-api\n    spec:\n      containers:\n        - name: api\n          image: bank-api:2.0\n          env:\n            - name: DB_PASS\n              value: s3cret\n",
    test: "(function(){var k=kube(),ro=k.deployments['bank-api'].rollout;return k.ok&&k.warnings.length===0&&k.pods.length===3&&k.pods.every(function(p){return p.env.LOG_LEVEL==='info'&&p.env.DB_PASS==='s3cret'&&p.probes.readiness&&p.probes.readiness.httpGet.path==='/health'&&!!p.probes.liveness})&&/secretKeyRef/.test(src)&&/envFrom/.test(src)&&!!ro&&ro.minAvailable===3&&ro.maxPods===4})()" } });
LESSONS["devops:kubernetes"].mcqs.push(mq("Which rollout settings keep full capacity during an update?", ["maxSurge 0, maxUnavailable 1", "maxSurge 1, maxUnavailable 0", "Recreate strategy", "replicas: 0"], 1),
  mq("A pod failing its readinessProbe is:", ["Restarted immediately", "Removed from Service endpoints until it passes", "Deleted with its Deployment", "Moved to another node"], 1));
