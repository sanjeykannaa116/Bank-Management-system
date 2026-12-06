// Session 30: Nginx (lang: "ngx"). A mini nginx inside the Worker: parses nginx.conf (directives; blocks {}),
// reports `nginx -t` style errors, then routes fake requests: server selection by port + Host, location priority
// (= exact, ^~ prefix, ~ / ~* regex in order, longest prefix), static files with root/index/try_files,
// proxy_pass to upstreams (round robin + weight), return with $host/$request_uri/$uri, add_header.
function __ngxEngine(src) {
  var FS = { "/var/www/bank/index.html": "<h1>Bank</h1>", "/var/www/bank/app.js": "app()", "/var/www/bank/css/site.css": "body{}",
    "/var/www/bank/assets/logo.png": "PNG", "/var/www/bank/docs/index.html": "<h1>Docs</h1>", "/usr/share/nginx/html/index.html": "Welcome to nginx!" };
  var BACKENDS = { "127.0.0.1:3000": 1, "127.0.0.1:3001": 1, "127.0.0.1:3002": 1, "api1:3000": 1, "api2:3000": 1, "api3:3000": 1 };
  var errors = [];
  function tokens(s) { var out = [], line = 1, re = /\s+|#[^\n]*|"([^"]*)"|'([^']*)'|([{};])|([^\s{};"'#]+)/g, m;
    while ((m = re.exec(s))) { if (/^\s/.test(m[0]) || m[0][0] === "#") { line += (m[0].match(/\n/g) || []).length; continue; }
      out.push({ t: m[1] != null ? m[1] : m[2] != null ? m[2] : m[3] || m[4], p: !!m[3], line: line }); }
    return out; }
  function parse(tk) { var i = 0;
    function block(depth) { var list = [];
      while (i < tk.length) { if (tk[i].p && tk[i].t === "}") { if (!depth) errors.push("line " + tk[i].line + ": unexpected \"}\""); i++; if (depth) return list; continue; }
        var d = { name: tk[i].t, args: [], line: tk[i].line }; i++;
        while (i < tk.length && !tk[i].p) d.args.push(tk[i++].t);
        if (i >= tk.length) { errors.push("line " + d.line + ": directive \"" + d.name + "\" is not terminated by \";\""); break; }
        if (tk[i].t === "{") { i++; d.block = block(depth + 1); } else if (tk[i].t === ";") i++;
        else { errors.push("line " + d.line + ": directive \"" + d.name + "\" is not terminated by \";\""); i++; }
        list.push(d); }
      if (depth) errors.push("unexpected end of file, expecting \"}\"");
      return list; }
    return block(0); }
  var tree = parse(tokens(src)), http = tree.filter(function (d) { return d.name === "http"; })[0], top = http ? http.block || [] : tree;
  var KNOWN = /^(http|events|server|upstream|location|listen|server_name|root|index|try_files|proxy_pass|proxy_set_header|return|add_header|ssl_certificate|ssl_certificate_key|ssl_protocols|worker_processes|worker_connections|include|default_type|sendfile|keepalive_timeout|gzip|gzip_types|access_log|error_log|expires|alias|client_max_body_size|limit_req|limit_req_zone)$/;
  (function walk(list) { list.forEach(function (d) { if (!KNOWN.test(d.name)) errors.push("line " + d.line + ": unknown directive \"" + d.name + "\""); if (d.block) walk(d.block); }); })(tree);
  function get(list, n) { return (list || []).filter(function (d) { return d.name === n; }); }
  function one(list, n) { var d = get(list, n)[0]; return d ? d.args : null; }
  var upstreams = {}, rr = {};
  get(top, "upstream").forEach(function (u) { var pool = [];
    get(u.block, "server").forEach(function (s) { var w = 1; s.args.slice(1).forEach(function (a) { var m = a.match(/^weight=(\d+)$/); if (m) w = +m[1]; });
      if (!BACKENDS[s.args[0]]) errors.push("line " + s.line + ": host not found in upstream \"" + s.args[0] + "\"");
      for (var k = 0; k < w; k++) pool.push(s.args[0]); });
    if (!pool.length) errors.push("line " + u.line + ": no servers are inside upstream \"" + u.args[0] + "\"");
    upstreams[u.args[0]] = pool; rr[u.args[0]] = 0; });
  var servers = get(top, "server").map(function (s) { var b = s.block || [], ls = get(b, "listen");
    ls.forEach(function (l) { l.args.slice(1).forEach(function (a) { if (!/^(ssl|default_server|http2)$/.test(a)) errors.push("line " + l.line + ": invalid parameter \"" + a + "\" in listen (missing \";\"?)"); }); });
    var listens = (ls.length ? ls : [{ args: ["80"] }]).map(function (l) { return { port: +String(l.args[0]).replace(/.*:/, ""), ssl: l.args.indexOf("ssl") >= 0, def: l.args.indexOf("default_server") >= 0 }; });
    var locs = get(b, "location").map(function (l) { var mod = l.args.length > 1 ? l.args[0] : "", path = l.args[l.args.length - 1];
      if (["", "=", "^~", "~", "~*"].indexOf(mod) < 0) errors.push("line " + l.line + ": invalid location modifier \"" + mod + "\"");
      get(l.block, "proxy_pass").forEach(function (p) { var m = String(p.args[0]).match(/^https?:\/\/([^\/]+)/); if (!m) errors.push("line " + p.line + ": invalid URL prefix in proxy_pass");
        else if (!upstreams[m[1]] && !BACKENDS[m[1]]) errors.push("line " + p.line + ": host not found in upstream \"" + m[1] + "\""); });
      return { mod: mod, path: path, block: l.block || [], id: (mod ? mod + " " : "") + path }; });
    if (listens.some(function (l) { return l.ssl; }) && !one(b, "ssl_certificate")) errors.push("line " + s.line + ": no \"ssl_certificate\" is defined for the listen ... ssl directive");
    return { names: one(b, "server_name") || [""], listens: listens, block: b, locs: locs }; });
  if (!servers.length) errors.push("no server blocks defined");
  function pickLoc(srv, uri) { var exact = null, best = null;
    srv.locs.forEach(function (l) { if (l.mod === "=" && l.path === uri) exact = exact || l;
      if ((l.mod === "" || l.mod === "^~") && uri.indexOf(l.path) === 0 && (!best || l.path.length > best.path.length)) best = l; });
    if (exact) return exact; if (best && best.mod === "^~") return best;
    var rx = srv.locs.filter(function (l) { return (l.mod === "~" || l.mod === "~*") && new RegExp(l.path, l.mod === "~*" ? "i" : "").test(uri); })[0];
    return rx || best; }
  function request(url, o) { o = o || {}; var scheme = o.scheme || "http", port = o.port || (scheme === "https" ? 443 : 80), host = o.host || "bank.local";
    var uri = url.replace(/\?.*/, ""), r = { status: 0, headers: {}, url: url };
    if (errors.length) { r.status = 0; r.error = errors[0]; return r; }
    var cands = servers.filter(function (s) { return s.listens.some(function (l) { return l.port === port; }); });
    if (!cands.length) { r.error = "connection refused on port " + port; return r; }
    var srv = cands.filter(function (s) { return s.names.indexOf(host) >= 0; })[0] || cands.filter(function (s) { return s.listens.some(function (l) { return l.port === port && l.def; }); })[0] || cands[0];
    if (scheme === "https" && !srv.listens.some(function (l) { return l.port === port && l.ssl; })) { r.error = "SSL handshake failed: server on " + port + " has no ssl listener"; return r; }
    r.server = srv.names[0]; var loc = pickLoc(srv, uri), b = loc ? loc.block : [];
    r.location = loc ? loc.id : null;
    var vars = function (s) { return String(s).replace(/\$host/g, host).replace(/\$request_uri/g, url).replace(/\$uri/g, uri).replace(/\$scheme/g, scheme); };
    srv.block.concat(b).forEach(function (d) { if (d.name === "add_header") r.headers[d.args[0]] = vars(d.args[1]); });
    var ret = one(b, "return") || one(srv.block, "return");
    if (ret) { r.status = +ret[0]; if (ret[1] != null) { if (r.status >= 300 && r.status < 400) r.headers.Location = vars(ret[1]); else r.body = vars(ret[1]); } return r; }
    var pp = one(b, "proxy_pass");
    if (pp) { var hp = pp[0].match(/^https?:\/\/([^\/]+)(\/.*)?$/), name = hp[1], pool = upstreams[name];
      r.backend = pool ? pool[rr[name]++ % pool.length] : name;
      r.upstreamUri = hp[2] ? hp[2] + uri.slice(loc.path.length).replace(/^\//, "") : uri;
      r.proxyHeaders = {}; srv.block.concat(b).forEach(function (d) { if (d.name === "proxy_set_header") r.proxyHeaders[d.args[0]] = vars(d.args[1]); });
      r.status = 200; return r; }
    var root = (one(b, "root") || one(srv.block, "root") || ["/usr/share/nginx/html"])[0].replace(/\/$/, ""), index = one(b, "index") || one(srv.block, "index") || ["index.html"];
    var tf = one(b, "try_files") || one(srv.block, "try_files") || ["$uri", "$uri/"];
    function file(p) { if (/\/$/.test(p)) { for (var k = 0; k < index.length; k++) if (FS[root + p + index[k]] != null) return root + p + index[k]; return null; } return FS[root + p] != null ? root + p : null; }
    for (var k = 0; k < tf.length; k++) { var t = tf[k], last = k === tf.length - 1;
      if (last && /^=\d+$/.test(t)) { r.status = +t.slice(1); return r; }
      var p = vars(t), f = file(p);
      if (f) { r.status = 200; r.file = f; r.body = FS[f]; return r; }
      if (last) { f = file(p); if (f) { r.status = 200; r.file = f; r.body = FS[f]; } else r.status = 404; return r; } }
    r.status = 404; return r; }
  function report(reqs) { var L = errors.length ? errors.map(function (e) { return "nginx: [emerg] " + e; }).concat(["nginx: configuration file test failed"]) : ["nginx: configuration file /etc/nginx/nginx.conf test is successful"];
    (reqs || []).forEach(function (q) { var r = request(q[0], q[1]); L.push((q[1] && q[1].scheme === "https" ? "https" : "http") + " " + q[0] + " → " + (r.error ? "ERROR " + r.error : r.status + (r.location ? "  [location " + r.location + "]" : "") + (r.file ? "  " + r.file : "") + (r.backend ? "  → " + r.backend + r.upstreamUri : "") + (r.headers.Location ? "  Location: " + r.headers.Location : ""))); });
    return L; }
  return { ok: !errors.length, errors: errors, upstreams: upstreams, servers: servers, request: request, report: report };
}
function ngxProgram(code) { return "var __N=(" + __ngxEngine + ")(" + JSON.stringify(code) + ");var src=" + JSON.stringify(code) + ";"
  + "var conf=__N,req=function(u,o){return __N.request(u,o)},same=function(a,b){return JSON.stringify(a)===JSON.stringify(b)};"
  + "console.log(__N.report([['/'],['/app.js'],['/api/accounts'],['/missing'],['/',{scheme:'https'}]]).join('\\n'));"; }
const ngxLesson = (intro, chapters, mcqs, assignment) => ({ lang: "ngx", intro, chapters, mcqs, assignment });
const NGX_HINT = "# Mini nginx: files in /var/www/bank: index.html, app.js, css/site.css, assets/logo.png, docs/index.html\n# Backends: api1:3000 api2:3000 api3:3000 127.0.0.1:3000-3002. Run tests /, /app.js, /api/accounts, /missing, https /\n";
LESSONS["devops:nginx"] = ngxLesson(
  "Nginx is a fast web server and reverse proxy. In front of the bank app it serves the static frontend, forwards /api requests to Node.js instances, balances load between them and terminates HTTPS. Its config is a tree of directives ending in ';' and blocks in { }. The exercises run on a mini nginx that checks your config like `nginx -t` and then routes test requests through it.",
  [
    { id: "ngx-server", title: "Server blocks, root, index and try_files",
      explain: "A server block handles requests for a port (listen 80) and host names (server_name bank.local). root maps the URL path to a folder: with root /var/www/bank, a request for /app.js serves /var/www/bank/app.js. index names the file served for a folder URL like /. try_files checks paths in order and falls back to the last one — for a single-page app, try_files $uri $uri/ /index.html sends unknown routes like /transfers to index.html so the frontend router can handle them; ending with =404 returns 404 instead.",
      syntax: NGX_HINT + "server {\n    listen 80;\n    server_name bank.local;\n    root /var/www/bank;\n    index index.html;\n\n    location / {\n        try_files $uri $uri/ /index.html;\n    }\n}",
      realWorld: "The bank's React build is copied to /var/www/bank; nginx serves it directly, so Node never spends time on CSS and images.",
      exercise: { task: "Fix the config so it passes `nginx -t` (look for a missing semicolon) and serves the bank frontend: listen 80, server_name bank.local, root /var/www/bank, index index.html. In location /, use try_files so /app.js serves the file, /docs/ serves docs/index.html, and any unknown path like /transfers falls back to /index.html (SPA).",
        js: NGX_HINT + "server {\n    listen 80\n    server_name bank.local;\n    location / {\n        try_files $uri =404;\n    }\n}\n",
        test: "(function(){var a=req('/app.js'),d=req('/docs/'),t=req('/transfers'),h=req('/');return conf.ok&&a.file==='/var/www/bank/app.js'&&d.file==='/var/www/bank/docs/index.html'&&t.status===200&&t.file==='/var/www/bank/index.html'&&h.file==='/var/www/bank/index.html'})()" } },
    { id: "ngx-location", title: "Location matching priority",
      explain: "Nginx picks one location per request: 1) an exact match location = /path wins immediately; 2) otherwise it finds the longest matching prefix; if that prefix is marked ^~ it is used and regexes are skipped; 3) otherwise regex locations (~ case-sensitive, ~* case-insensitive) are tried in file order and the first match wins; 4) if none matches, the longest prefix is used. Order in the file only matters for regexes.",
      syntax: NGX_HINT + "server {\n    listen 80;\n    root /var/www/bank;\n    location = /health { return 200 \"ok\"; }\n    location ^~ /assets/ { add_header Cache-Control \"max-age=31536000\"; }\n    location ~* \\.(css|js)$ { add_header Cache-Control \"max-age=3600\"; }\n    location / { try_files $uri /index.html; }\n}",
      realWorld: "Load balancers poll /health every few seconds; an exact-match location answers it instantly without touching the app or the disk.",
      exercise: { task: "Make GET /health return 200 with body ok (exact match), give everything under /assets/ the header Cache-Control: max-age=31536000 even for .png/.css files (so the regex must NOT win there), give .css/.js files elsewhere max-age=3600 using a case-insensitive regex, and let / serve files with the SPA fallback.",
        js: NGX_HINT + "server {\n    listen 80;\n    root /var/www/bank;\n    location /health { return 404; }\n    location /assets/ { add_header Cache-Control \"max-age=31536000\"; }\n    location ~ \\.(css|js)$ { add_header Cache-Control \"max-age=3600\"; }\n    location / { try_files $uri /index.html; }\n}\n",
        test: "(function(){var h=req('/health'),l=req('/assets/logo.png'),c=req('/css/site.css'),j=req('/APP.JS'),x=req('/healthz');return conf.ok&&h.status===200&&h.body==='ok'&&h.location==='= /health'&&l.headers['Cache-Control']==='max-age=31536000'&&l.status===200&&c.headers['Cache-Control']==='max-age=3600'&&j.headers['Cache-Control']==='max-age=3600'&&x.status===200&&x.file==='/var/www/bank/index.html'})()" } },
    { id: "ngx-proxy", title: "Reverse proxy and load balancing",
      explain: "proxy_pass forwards a request to a backend and relays the response. Name a group of backends in an upstream block and nginx balances requests round robin; weight=2 sends a server twice as many requests (useful when one machine is bigger). Trailing slash matters: location /api/ { proxy_pass http://bank_api/; } strips /api/ (backend sees /accounts), while proxy_pass http://bank_api; passes the full /api/accounts. proxy_set_header Host $host and X-Real-IP pass the original request details to Node.",
      syntax: NGX_HINT + "upstream bank_api {\n    server api1:3000;\n    server api2:3000 weight=2;\n}\nserver {\n    listen 80;\n    location /api/ {\n        proxy_pass http://bank_api/;\n        proxy_set_header Host $host;\n    }\n}",
      realWorld: "On salary day the bank adds a third API container to the upstream and nginx spreads transfers across all three with no client changes.",
      exercise: { task: "Create upstream bank_api with api1:3000, api2:3000 and api3:3000 where api3 has weight=2. Proxy location /api/ to it so the backend sees /accounts for /api/accounts (strip the prefix) and set proxy_set_header Host $host. Over 8 requests api3 must get 4 and the others 2 each. Keep serving the frontend from /var/www/bank at /.",
        js: NGX_HINT + "server {\n    listen 80;\n    root /var/www/bank;\n    location /api/ {\n        proxy_pass http://127.0.0.1:3000;\n    }\n    location / { try_files $uri /index.html; }\n}\n",
        test: "(function(){var n={};for(var i=0;i<8;i++){var r=req('/api/accounts',{host:'bank.local'});n[r.backend]=(n[r.backend]||0)+1;if(r.upstreamUri!=='/accounts'||r.proxyHeaders.Host!=='bank.local')return false}return conf.ok&&n['api3:3000']===4&&n['api1:3000']===2&&n['api2:3000']===2&&req('/').file==='/var/www/bank/index.html'})()" } },
    { id: "ngx-tls", title: "HTTPS: TLS server and redirect",
      explain: "A TLS server block uses listen 443 ssl with ssl_certificate (the certificate chain) and ssl_certificate_key (the private key) — nginx refuses to start without them. Keep a small port-80 server whose only job is return 301 https://$host$request_uri; so every plain-HTTP link, bookmark and form post lands on HTTPS with the same path and query string. Add Strict-Transport-Security so browsers go straight to HTTPS next time.",
      syntax: NGX_HINT + "server {\n    listen 80;\n    server_name bank.local;\n    return 301 https://$host$request_uri;\n}\nserver {\n    listen 443 ssl;\n    server_name bank.local;\n    ssl_certificate /etc/ssl/bank.crt;\n    ssl_certificate_key /etc/ssl/bank.key;\n    add_header Strict-Transport-Security \"max-age=31536000\";\n    root /var/www/bank;\n}",
      realWorld: "Banking regulators require all customer traffic to be encrypted; the redirect plus HSTS guarantees no login form is ever submitted over plain HTTP.",
      exercise: { task: "Split this into two servers for bank.local: port 80 redirects with 301 to https://$host$request_uri (path and query kept), and a 443 ssl server with ssl_certificate /etc/ssl/bank.crt, ssl_certificate_key /etc/ssl/bank.key, the Strict-Transport-Security header max-age=31536000, serving /var/www/bank with the SPA fallback.",
        js: NGX_HINT + "server {\n    listen 80;\n    listen 443 ssl;\n    server_name bank.local;\n    root /var/www/bank;\n    location / { try_files $uri /index.html; }\n}\n",
        test: "(function(){var a=req('/transfers?id=7'),b=req('/app.js',{scheme:'https'}),c=req('/x',{scheme:'https'});return conf.ok&&a.status===301&&a.headers.Location==='https://bank.local/transfers?id=7'&&b.status===200&&b.file==='/var/www/bank/app.js'&&b.headers['Strict-Transport-Security']==='max-age=31536000'&&c.file==='/var/www/bank/index.html'})()" } }
  ],
  [mq("Which location wins for /health when both `location = /health` and `location ~ health` exist?", ["The regex", "The exact match =", "Whichever is first in the file", "Neither"], 1),
   mq("What does ^~ on a prefix location do?", ["Makes it case-insensitive", "If it is the longest prefix match, regex locations are skipped", "Makes it a regex", "Disables caching"], 1),
   mq("try_files $uri $uri/ /index.html is used for:", ["Load balancing", "SPA fallback: unknown routes serve index.html", "Gzip", "TLS"], 1),
   mq("upstream with server a weight=2 and server b sends:", ["Equal traffic", "About 2 of every 3 requests to a", "All traffic to a", "Only failover to b"], 1),
   mq("location /api/ { proxy_pass http://bank_api/; } — backend path for /api/accounts:", ["/api/accounts", "/accounts", "/bank_api/accounts", "/"], 1),
   mq("Best way to force HTTPS:", ["Remove port 80", "A port-80 server with return 301 https://$host$request_uri", "Rewrite in JavaScript", "proxy_pass to 443"], 1)],
  { title: "Assignment: nginx front door for the bank stack", brief: "Put nginx in front of your containerised bank app.",
    requirements: ["Serve the built frontend with long cache headers for /assets/ and SPA fallback", "upstream with 2+ API containers, /api/ proxied with Host and X-Real-IP headers", "HTTPS with a self-signed or Let's Encrypt cert, 301 redirect and HSTS", "Add it as the web service in docker-compose and run `nginx -t` in CI"],
    js: NGX_HINT + "server {\n    listen 80;\n    root /var/www/bank;\n    location / { try_files $uri $uri/ /index.html; }\n}\n" });
