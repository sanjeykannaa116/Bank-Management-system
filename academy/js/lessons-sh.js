// Session 27: Linux, Shell Scripting, Git (lang: "sh"). A mini bash runs inside the Worker on an in-memory filesystem:
// ls/cd/pwd/cat/echo/mkdir/touch/rm/cp/mv/chmod/grep/wc/head/tail/sort/uniq/cut, pipes, > >> redirection, variables,
// $(cmd), $((math)), globs, && ||, for/while/if with [ tests ], plus a mini git (init/add/status/commit/log/branch/checkout/merge ff).
function __shEngine() {
  var files = {}, dirs = { "/": 1 }, modes = {}, env = { HOME: "/home/dev", USER: "dev" }, st = { cwd: "/home/dev", rc: 0 }, G = null, out = "", log = "";
  function norm(p) { p = String(p); if (p === "~" || p.indexOf("~/") === 0) p = "/home/dev" + p.slice(1); if (p[0] !== "/") p = st.cwd + "/" + p;
    var r = []; p.split("/").forEach(function (s) { if (s === "..") r.pop(); else if (s && s !== ".") r.push(s); }); return "/" + r.join("/"); }
  function parent(p) { return p.slice(0, p.lastIndexOf("/")) || "/"; }
  function mkdirp(p) { var c = ""; p.split("/").filter(Boolean).forEach(function (s) { c += "/" + s; dirs[c] = 1; }); }
  function write(p, s, app) { var q = norm(p); if (dirs[q]) throw Error(p + ": Is a directory"); if (!dirs[parent(q)]) throw Error(p + ": No such file or directory"); files[q] = (app && files[q] || "") + s; }
  function read(p) { var q = norm(p); if (dirs[q]) throw Error(p + ": Is a directory"); if (!(q in files)) throw Error(p + ": No such file or directory"); return files[q]; }
  function list(d) { var q = norm(d), pre = q === "/" ? "/" : q + "/", n = {}; Object.keys(files).concat(Object.keys(dirs)).forEach(function (k) { if (k.indexOf(pre) === 0 && k !== q) n[k.slice(pre.length).split("/")[0]] = 1; }); return Object.keys(n).sort(); }
  function lines(s) { return s === "" ? [] : s.replace(/\n$/, "").split("\n"); }
  function join(a) { return a.length ? a.join("\n") + "\n" : ""; }
  function glob(w) { var i = w.lastIndexOf("/"), d = i < 0 ? "" : w.slice(0, i + 1), re = new RegExp("^" + w.slice(i + 1).replace(/[.+^$(){}|[\]\\]/g, "\\$&").replace(/\*/g, ".*").replace(/\?/g, ".") + "$");
    var m = list(d || ".").filter(function (n) { return n[0] !== "." && re.test(n); }).map(function (n) { return d + n; }); return m.length ? m : [w]; }
  // split s on top-level separators (outside quotes and $( ))
  function split(s, re) { var parts = [], cur = "", q = "", depth = 0;
    for (var i = 0; i < s.length; i++) { var c = s[i];
      if (q) { cur += c; if (c === q) q = ""; else if (c === "\\" && q === '"') cur += s[++i] || ""; continue; }
      if (c === "'" || c === '"') { q = c; cur += c; continue; } if (c === "\\") { cur += c + (s[++i] || ""); continue; }
      if (c === "(") depth++; if (c === ")") depth--; var m = depth ? null : s.slice(i).match(re);
      if (m && m.index === 0) { parts.push(cur); if (m[1] != null) parts.push({ op: m[0] }); cur = ""; i += m[0].length - 1; continue; } cur += c; }
    parts.push(cur); return parts; }
  function close(s, i) { for (var d = 1; i < s.length; i++) { if (s[i] === "(") d++; if (s[i] === ")" && !--d) return i; } throw Error("syntax error: missing )"); }
  function arith(e) { e = e.replace(/\$?([A-Za-z_]\w*)/g, function (_, v) { return Number(env[v]) || 0; });
    if (!/^[\d\s+\-*/%()<>=!&|]*$/.test(e)) throw Error("bad arithmetic: " + e); return String(Math.trunc(Number(Function("return (" + (e || 0) + ")")()))); }
  // tokenize one simple command: expands $VAR ${VAR} $? $(cmd) $((math)), quotes, globs; returns [{w}|{op}]
  function tokens(s, nosplit) { var t = [], cur = null, q = "", gl = false;
    function push() { if (cur != null) t.push({ w: cur, g: gl }); cur = null; gl = false; }
    function add(v, unq) { if (!unq || nosplit) { cur = (cur || "") + v; return; } v.split(/\s+/).forEach(function (p, k) { if (k) push(); if (p) cur = (cur || "") + p; }); }
    for (var i = 0; i < s.length; i++) { var c = s[i];
      if (c === "'" && !q) { var j = s.indexOf("'", i + 1); if (j < 0) throw Error("unexpected EOF: missing '"); add(s.slice(i + 1, j)); i = j; continue; }
      if (c === '"') { q = q ? "" : '"'; cur = cur || ""; continue; }
      if (c === "\\") { add(s[++i] || ""); continue; }
      if (c === "$") { var v;
        if (s.slice(i, i + 3) === "$((") { var k = close(s, i + 2); v = arith(s.slice(i + 3, k - 1)); i = k; }
        else if (s[i + 1] === "(") { var k2 = close(s, i + 2); v = sub(s.slice(i + 2, k2)).replace(/\n+$/, ""); i = k2; }
        else { var m = s.slice(i + 1).match(/^(\{(\w+)\}|\?|\w+)/); if (!m) { add("$"); continue; } v = m[0] === "?" ? String(st.rc) : env[m[2] || m[0]] || ""; i += m[0].length; }
        add(v, !q); continue; }
      if (q) { add(c); continue; }
      if (/\s/.test(c)) { push(); continue; }
      if (c === ">" || c === "<") { push(); var op = s[i + 1] === ">" ? (i++, ">>") : c; if (cur == null && t.length && t[t.length - 1].w === "2") { t.pop(); op = "2" + op; } t.push({ op: op }); continue; }
      if (c === "*" || c === "?") gl = true; add(c); }
    if (q) throw Error("unexpected EOF: missing \""); push(); return t; }
  function sub(cmd) { var o = out; out = ""; execBlock(cmd, true); var r = out; out = o; return r; }
  function pipeline(seg) { var segs = split(seg, /^\|(?!\|)/), input = "", res = "";
    for (var n = 0; n < segs.length; n++) { var s = segs[n].trim(), asg = /^[A-Za-z_]\w*=/.test(s), t = tokens(s, asg), args = [], redir = null, err = null;
      for (var i = 0; i < t.length; i++) { if (t[i].op) { var f = t[++i]; if (!f || f.op) throw Error("syntax error near " + t[i - 1].op); if (t[i - 1].op === "<") input = read(f.w); else if (t[i - 1].op[0] === "2") err = f.w; else redir = [f.w, t[i - 1].op === ">>"]; }
        else if (t[i].g) args = args.concat(glob(t[i].w)); else args.push(t[i].w); }
      if (asg && args.every(function (a) { return /^[A-Za-z_]\w*=/.test(a); })) { args.forEach(function (a) { var e = a.indexOf("="); env[a.slice(0, e)] = a.slice(e + 1); }); st.rc = 0; res = ""; continue; }
      if (!args.length) continue; st.rc = 0;
      try { res = run(args, input); } catch (x) { st.rc = st.rc || 1; res = ""; var msg = "bash: " + args[0] + ": " + x.message + "\n"; if (err && err !== "/dev/null") write(err, msg); else if (!err) log += msg; }
      if (redir) { if (redir[0] !== "/dev/null") write(redir[0], res, redir[1]); res = ""; } input = res; }
    return res; }
  function statement(s) { var parts = split(s, /^(&&|\|\|)/);
    for (var i = 0; i < parts.length; i += 2) { if (i && (parts[i - 1].op === "&&") !== (st.rc === 0)) continue; var r = pipeline(parts[i]); out += r; log += r; } }
  function parse(list, pos, stop) { var nodes = [];
    while (pos.i < list.length) { var s = list[pos.i], m; if (stop.indexOf(s.split(" ")[0]) >= 0) return nodes; pos.i++;
      if ((m = s.match(/^for\s+(\w+)\s+in\s*(.*)$/))) { expect(list, pos, "do"); nodes.push({ f: m[1], l: m[2], b: parse(list, pos, ["done"]) }); expect(list, pos, "done"); }
      else if ((m = s.match(/^while\s+(.+)$/))) { expect(list, pos, "do"); nodes.push({ w: m[1], b: parse(list, pos, ["done"]) }); expect(list, pos, "done"); }
      else if ((m = s.match(/^if\s+(.+)$/))) { var n = { c: [] }; expect(list, pos, "then"); n.c.push([m[1], parse(list, pos, ["elif", "else", "fi"])]);
        while (list[pos.i] && list[pos.i].indexOf("elif ") === 0) { var c = list[pos.i++].slice(5); expect(list, pos, "then"); n.c.push([c, parse(list, pos, ["elif", "else", "fi"])]); }
        if (list[pos.i] === "else") { pos.i++; n.e = parse(list, pos, ["fi"]); } expect(list, pos, "fi"); nodes.push(n); }
      else if (/^(do|done|then|fi|else|elif)$/.test(s)) throw Error("syntax error near unexpected token `" + s + "'"); else nodes.push(s); }
    if (stop.length) throw Error("syntax error: unexpected end of file (missing " + stop[stop.length - 1] + ")"); return nodes; }
  function expect(list, pos, kw) { if (list[pos.i] !== kw) throw Error("syntax error: expected '" + kw + "'"); pos.i++; }
  function exec(nodes) { nodes.forEach(function (n) { var g = 0;
    if (typeof n === "string") statement(n);
    else if (n.f) tokens(n.l).forEach(function (t) { (t.g ? glob(t.w) : [t.w]).forEach(function (v) { env[n.f] = v; exec(n.b); }); });
    else if (n.w) while ((statement(n.w), st.rc === 0)) { if (++g > 1000) throw Error("loop limit (1000) reached"); exec(n.b); }
    else { for (var i = 0; i < n.c.length; i++) { statement(n.c[i][0]); if (st.rc === 0) return exec(n.c[i][1]); } if (n.e) exec(n.e); } }); }
  function execBlock(src, inner) { var list = [];
    split(src.replace(/^#!.*$/m, ""), /^[;\n]/).forEach(function (s) { s = String(s).replace(/(^|\s)#[^'"]*$/, "").trim();
      var m; while ((m = s.match(/^(do|then|else)\s+([\s\S]+)$/))) { list.push(m[1]); s = m[2].trim(); } if (s) list.push(s); });
    try { exec(parse(list, { i: 0 }, [])); } catch (x) { if (inner) throw x; log += "bash: " + x.message + "\n"; st.rc = 2; } }
  function test(a) { if (a[a.length - 1] === "]") a = a.slice(0, -1); if (a[0] === "!") { test(a.slice(1)); st.rc = 1 - st.rc; return; }
    var ok, x = a[0], o = a[1], y = a[2], N = { "-eq": "===", "-ne": "!==", "-lt": "<", "-le": "<=", "-gt": ">", "-ge": ">=" };
    if (a.length === 2) ok = x === "-f" ? norm(o) in files : x === "-d" ? !!dirs[norm(o)] : x === "-e" ? norm(o) in files || !!dirs[norm(o)] : x === "-z" ? !o : x === "-n" ? !!o : false;
    else if (a.length === 1) ok = !!x; else if (o === "=" || o === "==") ok = x === y; else if (o === "!=") ok = x !== y;
    else if (N[o]) ok = Function("a", "b", "return a " + N[o] + " b")(Number(x), Number(y)); else throw Error("unknown test: " + a.join(" "));
    st.rc = ok ? 0 : 1; }
  function flags(a, known, val) { var f = {}, r = []; for (var i = 0; i < a.length; i++) { var m = a[i].match(/^-(\w+)$/);
    if (m && !r.length) { if (/^\d+$/.test(m[1])) f.n = m[1]; else m[1].split("").forEach(function (c) { if (known.indexOf(c) < 0) throw Error("invalid option -- '" + c + "'"); f[c] = val && val.indexOf(c) >= 0 ? a[++i] : true; }); }
    else r.push(a[i]); } f._ = r; return f; }
  function from(f, input) { return f._.length ? f._.map(read).join("") : input; }
  function run(a, input) { var c = a[0], r = a.slice(1), f;
    switch (c) {
      case "pwd": return st.cwd + "\n";
      case "cd": var d = norm(r[0] || "~"); if (!dirs[d]) throw Error((r[0] || "~") + ": No such file or directory"); st.cwd = d; return "";
      case "echo": var nl = r[0] === "-n" ? (r.shift(), "") : "\n"; return r.join(" ") + nl;
      case "ls": f = flags(r, "al"); return join([].concat.apply([], (f._.length ? f._ : ["."]).map(function (p) { var q = norm(p); if (q in files) return [p]; if (!dirs[q]) throw Error("cannot access '" + p + "': No such file or directory");
        return list(p).filter(function (n) { return f.a || n[0] !== "."; }).map(function (n) { var k = (q === "/" ? "" : q) + "/" + n; return f.l ? (dirs[k] ? "drwxr-xr-x " : (modes[k] || "-rw-r--r--") + " ") + n : n; }); })));
      case "cat": return from({ _: r }, input);
      case "mkdir": f = flags(r, "p"); f._.forEach(function (p) { var q = norm(p); if (dirs[q] && !f.p) throw Error("cannot create directory '" + p + "': File exists"); if (!f.p && !dirs[parent(q)]) throw Error("cannot create directory '" + p + "': No such file or directory"); mkdirp(q); }); return "";
      case "touch": r.forEach(function (p) { if (!(norm(p) in files)) write(p, ""); }); return "";
      case "rm": f = flags(r, "rf"); f._.forEach(function (p) { var q = norm(p);
        if (dirs[q]) { if (!f.r) throw Error("cannot remove '" + p + "': Is a directory"); Object.keys(files).concat(Object.keys(dirs)).forEach(function (k) { if (k === q || k.indexOf(q + "/") === 0) { delete files[k]; delete dirs[k]; } }); }
        else if (q in files) delete files[q]; else if (!f.f) throw Error("cannot remove '" + p + "': No such file or directory"); }); return "";
      case "cp": case "mv": var src = read(r[0]), dst = dirs[norm(r[1])] ? r[1] + "/" + r[0].split("/").pop() : r[1]; write(dst, src); if (c === "mv") delete files[norm(r[0])]; return "";
      case "chmod": var q = norm(r[1]); if (!(q in files)) throw Error("cannot access '" + r[1] + "'"); modes[q] = /x/.test(r[0]) || /^7/.test(r[0]) ? "-rwxr-xr-x" : "-rw-r--r--"; return "";
      case "grep": f = flags(r, "ivcn"); var re = new RegExp(f._.shift(), f.i ? "i" : ""), multi = f._.length > 1, res = [], cnt = [];
        (f._.length ? f._ : [null]).forEach(function (p) { var k = 0; lines(p == null ? input : read(p)).forEach(function (l, i) { if (re.test(l) !== !!f.v) { k++; res.push((multi ? p + ":" : "") + (f.n ? i + 1 + ":" : "") + l); } }); cnt.push((multi ? p + ":" : "") + k); });
        st.rc = res.length ? 0 : 1; return join(f.c ? cnt : res);
      case "wc": f = flags(r, "lwc"); var tx = from(f, input), v = [lines(tx).length, tx.split(/\s+/).filter(Boolean).length, tx.length];
        v = f.l ? [v[0]] : f.w ? [v[1]] : f.c ? [v[2]] : v; return v.join(" ") + (f._.length === 1 ? " " + f._[0] : "") + "\n";
      case "head": case "tail": f = flags(r, "n", "n"); var L = lines(from(f, input)), n = Number(f.n || 10); return join(c === "head" ? L.slice(0, n) : L.slice(Math.max(0, L.length - n)));
      case "sort": f = flags(r, "nru"); var S = lines(from(f, input)).sort(f.n ? function (x, y) { return parseFloat(x) - parseFloat(y); } : undefined); if (f.r) S.reverse(); if (f.u) S = S.filter(function (x, i) { return S.indexOf(x) === i; }); return join(S);
      case "uniq": f = flags(r, "c"); var U = []; lines(from(f, input)).forEach(function (l) { var p = U[U.length - 1]; if (p && p[0] === l) p[1]++; else U.push([l, 1]); });
        return join(U.map(function (p) { return f.c ? String(p[1]).padStart(7) + " " + p[0] : p[0]; }));
      case "cut": var dl = "\t", fl = []; for (var i = 0; i < r.length; i++) { if (r[i].indexOf("-d") === 0) dl = r[i].slice(2) || r[++i]; else if (r[i].indexOf("-f") === 0) { fl = (r[i].slice(2) || r[++i]).split(",").map(Number); r.splice(i - (r[i] === "-f" ? 1 : 0), r[i] === "-f" ? 2 : 1); i--; } }
        return join(lines(from({ _: r.filter(function (x) { return x.indexOf("-d") !== 0 && x !== dl; }) }, input)).map(function (l) { var p = l.split(dl); return fl.map(function (k) { return p[k - 1] || ""; }).join(dl); }));
      case "export": r.forEach(function (x) { var e = x.indexOf("="); if (e > 0) env[x.slice(0, e)] = x.slice(e + 1); }); return "";
      case "test": case "[": test(r); return "";
      case "true": return ""; case "false": st.rc = 1; return "";
      case "git": return git(r);
      default: st.rc = 127; throw Error("command not found"); } }
  function tree(id) { return id ? G.commits[id].tree : {}; }
  function work() { var w = {}, pre = G.root + "/"; Object.keys(files).forEach(function (k) { if (k.indexOf(pre) === 0) w[k.slice(pre.length)] = files[k]; }); return w; }
  function checkout(id) { var cur = tree(G.branches[G.head]), t = tree(id); Object.keys(cur).forEach(function (k) { delete files[G.root + "/" + k]; });
    Object.keys(t).forEach(function (k) { mkdirp(parent(G.root + "/" + k)); files[G.root + "/" + k] = t[k]; }); G.index = Object.assign({}, t); }
  function ancestors(id) { var a = []; while (id) { a.push(id); id = G.commits[id].parent; } return a; }
  function git(r) { var c = r[0], tip = G && G.branches[G.head];
    if (c === "init") { G = { root: st.cwd, index: {}, commits: {}, branches: { main: null }, head: "main", n: 0 }; dirs[st.cwd + "/.git"] = 1; return "Initialized empty Git repository in " + st.cwd + "/.git/\n"; }
    if (!G || (st.cwd + "/").indexOf(G.root + "/") !== 0) { st.rc = 128; throw Error("fatal: not a git repository"); }
    var w = work(), rel = function (p) { return norm(p).slice(G.root.length + 1); };
    switch (c) {
      case "add": r.slice(1).forEach(function (p) { if (p === "." || p === "-A") { G.index = Object.assign({}, w); return; } var k = rel(p); if (k in w) G.index[k] = w[k]; else if (k in G.index) delete G.index[k]; else throw Error("fatal: pathspec '" + p + "' did not match any files"); }); return "";
      case "status": var t = tree(tip), I = G.index, s = [], u = [], n = [];
        Object.keys(Object.assign({}, t, I)).sort().forEach(function (k) { if (!(k in t)) s.push("  new file:   " + k); else if (!(k in I)) s.push("  deleted:    " + k); else if (t[k] !== I[k]) s.push("  modified:   " + k); });
        Object.keys(Object.assign({}, I, w)).sort().forEach(function (k) { if (!(k in I)) n.push("  " + k); else if (!(k in w)) u.push("  deleted:    " + k); else if (w[k] !== I[k]) u.push("  modified:   " + k); });
        return join(["On branch " + G.head].concat(s.length ? ["Changes to be committed:"].concat(s) : [], u.length ? ["Changes not staged for commit:"].concat(u) : [], n.length ? ["Untracked files:"].concat(n) : [], s.length + u.length + n.length ? [] : ["nothing to commit, working tree clean"]));
      case "commit": var mi = r.indexOf("-m"); if (mi < 0 || !r[mi + 1]) throw Error("error: use git commit -m \"message\"");
        if (JSON.stringify(G.index) === JSON.stringify(tree(tip))) { st.rc = 1; return "nothing to commit, working tree clean\n"; }
        var h = 7 + G.n++; (r[mi + 1] + JSON.stringify(G.index) + G.n).split("").forEach(function (ch) { h = (h * 31 + ch.charCodeAt(0)) >>> 0; });
        var id = ("0000000" + h.toString(16)).slice(-7); G.commits[id] = { id: id, msg: r[mi + 1], parent: tip, tree: Object.assign({}, G.index) }; G.branches[G.head] = id; return "[" + G.head + " " + id + "] " + r[mi + 1] + "\n";
      case "log": if (!tip) throw Error("fatal: your current branch '" + G.head + "' does not have any commits yet");
        return join(ancestors(tip).map(function (id) { return r.indexOf("--oneline") > 0 ? id + " " + G.commits[id].msg : "commit " + id + "\n    " + G.commits[id].msg; }));
      case "branch": if (!r[1]) return join(Object.keys(G.branches).sort().map(function (b) { return (b === G.head ? "* " : "  ") + b; }));
        if (r[1] === "-d") { delete G.branches[r[2]]; return "Deleted branch " + r[2] + "\n"; } if (!tip) throw Error("fatal: not a valid object name: '" + G.head + "'"); G.branches[r[1]] = tip; return "";
      case "checkout": case "switch": var nb = r[1] === "-b" || r[1] === "-c", b = r[nb ? 2 : 1];
        if (nb) { if (b in G.branches) throw Error("fatal: a branch named '" + b + "' already exists"); G.branches[b] = tip; G.head = b; return "Switched to a new branch '" + b + "'\n"; }
        if (!(b in G.branches)) throw Error("error: pathspec '" + b + "' did not match any branch"); checkout(G.branches[b]); G.head = b; return "Switched to branch '" + b + "'\n";
      case "merge": var o = G.branches[r[1]]; if (o === undefined) throw Error("merge: " + r[1] + " - not something we can merge");
        if (!o || ancestors(tip).indexOf(o) >= 0) return "Already up to date.\n";
        if (tip && ancestors(o).indexOf(tip) < 0) throw Error("mini git only does fast-forward merges (real git would create a merge commit)");
        checkout(o); G.branches[G.head] = o; return "Updating " + (tip || "0000000") + ".." + o + "\nFast-forward\n";
      default: throw Error("'" + c + "' is not a git command in this mini git"); } }
  mkdirp("/home/dev/logs"); mkdirp("/home/dev/bank"); mkdirp("/tmp");
  files["/home/dev/logs/app.log"] = ["2026-11-01 09:00:01 INFO login user=asha", "2026-11-01 09:02:13 INFO transfer txn=T1001 amount=2500", "2026-11-01 09:05:40 ERROR payment failed txn=T1002 code=502",
    "2026-11-01 09:07:02 WARN slow query ms=1800", "2026-11-01 09:10:55 ERROR payment failed txn=T1003 code=504", "2026-11-01 09:12:30 INFO login user=ravi", "2026-11-01 09:15:12 ERROR db timeout txn=T1004 code=504", "2026-11-01 09:20:00 INFO logout user=asha"].join("\n") + "\n";
  files["/home/dev/logs/auth.log"] = "2026-11-01 09:00:01 login ok asha\n2026-11-01 09:01:10 login failed ravi\n2026-11-01 09:01:30 login failed ravi\n2026-11-01 09:02:00 login ok ravi\n";
  files["/home/dev/bank/accounts.csv"] = "id,owner,city,balance\nA101,Asha,Pune,5200\nA102,Ravi,Delhi,830\nA103,Meena,Chennai,12750\nA104,John,Pune,450\n";
  return { run: function (src) { execBlock(src); return out; }, log: function () { return log; }, env: env, st: st, files: files, git: function () { return G; },
    file: function (p) { var q = norm(p); return q in files ? files[q] : null; }, isDir: function (p) { return !!dirs[norm(p)]; }, mode: function (p) { return modes[norm(p)] || "-rw-r--r--"; } };
}
function shProgram(code) { return "var __S=(" + __shEngine + ")();var src=" + JSON.stringify(code) + ";var out=__S.run(src),env=__S.env,cwd=__S.st.cwd,git=__S.git(),file=__S.file,isDir=__S.isDir,mode=__S.mode;"
  + "var same=function(a,b){return JSON.stringify(a)===JSON.stringify(b)};if(__S.log())console.log(__S.log().replace(/\\n$/,''));"; }
const SH_HINT = "# ~ is /home/dev: logs/app.log, logs/auth.log, bank/accounts.csv (resets every run)\n";
const shLesson = (intro, chapters, mcqs, assignment) => ({ lang: "sh", intro, chapters, mcqs, assignment });
LESSONS["devops:linux"] = shLesson(
  "Linux runs almost every server, container and CI runner, so DevOps starts at the terminal. You'll navigate the filesystem, manage files and dig through bank application logs with small commands joined by pipes. The exercises run in a built-in mini bash (a subset of real commands and flags) on an in-memory filesystem.",
  [
    { id: "lx-fs", title: "Filesystem: navigating and managing files",
      explain: "Everything is a file under one tree starting at /. Your home is ~ (/home/dev). pwd prints where you are, cd moves (cd .. goes up, cd alone goes home), ls lists (-a shows hidden dotfiles, -l shows permissions). mkdir -p creates nested folders, touch creates an empty file, echo text > file writes (overwrites!) and >> appends, cp/mv copy and move/rename, rm deletes (rm -r for folders; there is no recycle bin). Paths are absolute (/home/dev/logs) or relative to the current directory (logs, ../bank).",
      syntax: `pwd\nmkdir -p reports/2026/nov\ncd reports\necho "daily report" > readme.txt\necho "line 2" >> readme.txt\ncat readme.txt\ncp readme.txt 2026/\nls -l 2026\ncd ..\nrm -r reports/2026/nov`,
      realWorld: "On a new server you create /srv/bank-api/{releases,shared/logs}, copy the release in and point a symlink at it.",
      exercise: { task: "Create the folder backup/nov (nested), copy bank/accounts.csv into it, write the text 'done' into backup/status.txt, then rename it to backup/status.log. End with cd backup.",
        js: SH_HINT + "pwd\n",
        test: "file('~/backup/nov/accounts.csv')===file('~/bank/accounts.csv')&&file('~/backup/status.log')==='done\\n'&&file('~/backup/status.txt')===null&&cwd==='/home/dev/backup'" } },
    { id: "lx-view", title: "Reading files and grep",
      explain: "cat prints a file, head -n 3 / tail -n 3 show the start or end (tail is how you check the newest log lines). grep PATTERN file prints matching lines: -i ignores case, -v inverts, -c counts, -n shows line numbers; the pattern is a regular expression (ERROR|WARN). wc -l counts lines. Exit status ($?) is 0 when grep matched and 1 when it didn't, which scripts use for decisions.",
      syntax: `tail -n 2 logs/app.log\ngrep -n ERROR logs/app.log\ngrep -c "login failed" logs/auth.log\ngrep -iv info logs/app.log\nwc -l bank/accounts.csv`,
      realWorld: "Support reports a failed payment for T1003: grep T1003 logs/app.log finds the error line and its code in seconds.",
      exercise: { task: "Write the number of ERROR lines in logs/app.log into errors.txt, and append the lines containing 'code=504' to errors.txt after it.",
        js: SH_HINT + "grep ERROR logs/app.log\n",
        test: "file('~/errors.txt')==='3\\n2026-11-01 09:10:55 ERROR payment failed txn=T1003 code=504\\n2026-11-01 09:15:12 ERROR db timeout txn=T1004 code=504\\n'" } },
    { id: "lx-pipes", title: "Pipes: sort, uniq, cut, head",
      explain: "A pipe | sends one command's output into the next command's input, so small tools combine into reports. cut -d',' -f2 takes field 2 of each line split on commas; sort orders lines (-n numeric, -r reverse); uniq -c counts adjacent duplicates (so sort first); head -n 1 keeps the top line. Read a pipeline left to right: filter → extract → sort → count → pick.",
      syntax: `cut -d' ' -f3 logs/app.log | sort | uniq -c\ncut -d, -f3 bank/accounts.csv | tail -n 4 | sort -u\ngrep failed logs/auth.log | cut -d' ' -f5 | sort | uniq -c | sort -nr | head -n 1`,
      realWorld: "Finding the IP or user with the most failed logins in an auth log is one pipeline, the first step of any brute-force investigation.",
      exercise: { task: "Count accounts per city in bank/accounts.csv (skip the header with tail -n 4), most accounts first, using one pipeline. Expected output: 2 Pune, 1 Delhi, 1 Chennai (uniq -c style).",
        js: SH_HINT + "cat bank/accounts.csv\n",
        test: "same(out.trim().split('\\n').map(function(l){return l.trim().split(/\\s+/).join(' ')}),['2 Pune','1 Delhi','1 Chennai'])&&/uniq -c/.test(src)&&!/echo/.test(src)" } }
  ],
  [mq("Which command shows hidden files too?", ["ls -l", "ls -a", "ls -h", "cat -a"], 1),
   mq("echo hi > notes.txt when notes.txt exists:", ["Appends", "Overwrites it", "Fails", "Creates notes.txt.1"], 1),
   mq("Why sort before uniq -c?", ["uniq only merges adjacent duplicate lines", "sort makes it faster", "uniq needs numbers", "It's optional"], 0),
   mq("grep -c ERROR app.log prints:", ["Matching lines", "The number of matching lines", "Line numbers", "Nothing"], 1),
   mq("cd .. moves to:", ["Home", "Root", "The parent directory", "The previous directory"], 2)],
  { title: "Assignment: log triage kit", brief: "Build a set of one-liners for investigating a bank API incident.",
    requirements: ["Count log lines per level (INFO/WARN/ERROR) with one pipeline", "List failed transaction ids sorted and unique", "Find the user with the most failed logins", "Save every result into an incident/ folder with > and >>"],
    js: SH_HINT + "cut -d' ' -f3 logs/app.log | sort | uniq -c\n" });
LESSONS["devops:shell-scripting"] = shLesson(
  "A shell script is a file of commands with variables, conditions and loops, run by bash (#!/bin/bash, then chmod +x deploy.sh and ./deploy.sh). Scripts automate deploys, backups, health checks and cron jobs. The mini bash supports variables, $(cmd), $((math)), [ tests ], if/elif/else, for and while.",
  [
    { id: "sh-vars", title: "Variables, quoting and substitution",
      explain: "NAME=value sets a variable (no spaces around =); $NAME or ${NAME} reads it. Double quotes expand variables (\"Hi $USER\"), single quotes don't ('$USER' stays literal). $(command) inserts a command's output, $((expression)) does integer math. export makes a variable visible to child processes (like environment variables for your Node app). $? is the last command's exit status.",
      syntax: `#!/bin/bash\napp="bank-api"\nerrors=$(grep -c ERROR logs/app.log)\ntotal=$(wc -l < logs/app.log)\necho "$app: $errors of $total lines are errors"\necho "ok lines: $((total - errors))"\necho 'literal: $app'`,
      realWorld: "A deploy script builds a release folder name like release-$(date +%s) and exports NODE_ENV=production before starting the app.",
      exercise: { task: "Set fails to the number of 'login failed' lines in logs/auth.log and oks to the number of 'login ok' lines, then print exactly: Failed: 2, OK: 2, Rate: 50%  (rate = fails * 100 / (fails + oks), computed with $(( ))).",
        js: SH_HINT + "#!/bin/bash\n",
        test: "out==='Failed: 2, OK: 2, Rate: 50%\\n'&&env.fails==='2'&&/\\$\\(\\(/.test(src)" } },
    { id: "sh-flow", title: "Conditions and loops",
      explain: "if COMMAND; then ...; elif ...; else ...; fi runs a branch when the command's exit status is 0. [ ] is the test command: -f file exists, -d directory, -z empty string, = and != compare strings, -eq -ne -lt -le -gt -ge compare numbers (always put spaces inside the brackets and quote variables). for f in logs/*.log; do ...; done loops over words or glob matches; while [ $i -lt 3 ]; do ...; done loops while a test passes. && runs the next command only on success, || only on failure.",
      syntax: `for f in logs/*.log; do\n  n=$(wc -l < $f)\n  if [ $n -gt 5 ]; then echo "$f is big ($n)"; else echo "$f ok"; fi\ndone\n[ -d backup ] || mkdir backup\ni=1\nwhile [ $i -le 3 ]; do echo "retry $i"; i=$((i + 1)); done`,
      realWorld: "A health-check script curls /health up to 5 times in a while loop and exits 1 (failing the CI job) if it never returns 200.",
      exercise: { task: "Loop over logs/*.log. For each file count lines containing 'fail' (grep -c). If the count is greater than 1 print 'ALERT <file> <count>', otherwise print 'OK <file>'. Expected: ALERT logs/app.log 2, ALERT logs/auth.log 2. Then, only if the folder alerts doesn't exist, create it (use [ -d ] with ||).",
        js: SH_HINT + "for f in logs/*.log; do\n  echo $f\ndone\n",
        test: "out==='ALERT logs/app.log 2\\nALERT logs/auth.log 2\\n'&&isDir('~/alerts')&&/if /.test(src)&&/\\|\\|/.test(src)" } }
  ],
  [mq("Which line sets a variable correctly?", ["name = asha", "name=asha", "$name=asha", "set name asha"], 1),
   mq("echo '$HOME' prints:", ["/home/dev", "$HOME", "Nothing", "An error"], 1),
   mq("[ $n -gt 5 ] compares:", ["Strings", "Numbers", "Files", "Exit codes only"], 1),
   mq("cmd1 && cmd2 runs cmd2 when:", ["cmd1 fails", "cmd1 succeeds", "Always", "Never"], 1),
   mq("What makes deploy.sh runnable as ./deploy.sh?", ["chmod +x deploy.sh", "mv deploy.sh /bin", "export deploy.sh", "cat deploy.sh"], 0)],
  { title: "Assignment: backup and health-check scripts", brief: "Automate two daily ops tasks for the bank API server.",
    requirements: ["backup.sh: copies bank data into backup/YYYY-MM-DD/, skips if it already exists, prints a summary", "health.sh: retries a check up to 3 times with a while loop, exits 0/1", "Use variables, $(...), if/else and a for loop over files", "chmod +x both and document how cron runs them"],
    js: SH_HINT + "i=1\nwhile [ $i -le 3 ]; do echo \"check $i\"; i=$((i + 1)); done\n" });
LESSONS["devops:git-and-github"] = shLesson(
  "Git records snapshots (commits) of your project so you can see history, undo mistakes and work in parallel on branches; GitHub hosts the repository for pull requests, reviews and CI. The exercises use a mini git inside the mini bash: init, add, status, commit -m, log --oneline, branch, checkout/switch (-b), and fast-forward merge.",
  [
    { id: "git-basics", title: "init, add, commit, status and log",
      explain: "git init creates a repository (.git folder). Files move through three places: the working tree (your files), the staging area (git add file, or git add . for everything) and history (git commit -m \"message\" saves the staged snapshot with an id). git status shows what's staged, modified or untracked; git log --oneline lists commits newest first. Commit small, focused changes with messages in the imperative ('Add transfer endpoint'). On GitHub: git remote add origin URL, then git push -u origin main.",
      syntax: `mkdir bank-api && cd bank-api\ngit init\necho "# Bank API" > README.md\ngit status\ngit add README.md\ngit commit -m "Add README"\necho "PORT=3000" > .env.example\ngit add .\ngit commit -m "Add env example"\ngit log --oneline`,
      realWorld: "Each commit on the bank API is a restore point: when a release breaks transfers, git log shows exactly which change to inspect or revert.",
      exercise: { task: "In a new folder ~/bank-api: init a repo, create README.md ('# Bank API') and commit it as 'Add README'. Then create app.js ('console.log(1)') and commit it as 'Add app'. Finally create notes.txt but do NOT commit it. git log --oneline should show 2 commits.",
        js: SH_HINT + "mkdir bank-api\ncd bank-api\n",
        test: "git&&git.root==='/home/dev/bank-api'&&(function(){var t=git.commits[git.branches.main];return t&&t.msg==='Add app'&&git.commits[t.parent].msg==='Add README'&&!('notes.txt' in t.tree)&&t.tree['README.md']==='# Bank API\\n'})()&&file('~/bank-api/notes.txt')!==null" } },
    { id: "git-branch", title: "Branches, checkout and merging",
      explain: "A branch is a movable pointer to a commit. git checkout -b feature (or git switch -c feature) creates and moves to it; commits there don't touch main. git checkout main switches back and restores main's files. When the feature is done, git merge feature on main: if main hasn't moved, Git just moves the pointer forward (fast-forward); otherwise it creates a merge commit (and you may resolve conflicts). On GitHub you push the branch and open a pull request so CI and a reviewer check it before merging.",
      syntax: `git init\necho v1 > app.js && git add . && git commit -m "v1"\ngit checkout -b feature/transfer\necho "transfer()" >> app.js\ngit add app.js && git commit -m "Add transfer"\ngit checkout main\ncat app.js\ngit merge feature/transfer\ngit log --oneline\ngit branch`,
      realWorld: "Every bank API change goes through a feature branch and pull request; main stays deployable, and CI runs tests on each PR.",
      exercise: { task: "Init a repo in ~ (current folder), commit bank/accounts.csv as 'Initial data'. Create branch feature/limits, add limits.txt containing 'daily=50000' and commit 'Add limits'. Switch back to main (limits.txt should disappear), then merge feature/limits so main has both commits.",
        js: SH_HINT + "git init\n",
        test: "git&&git.head==='main'&&git.branches.main===git.branches['feature/limits']&&git.commits[git.branches.main].msg==='Add limits'&&file('~/limits.txt')==='daily=50000\\n'&&/checkout main|switch main/.test(src)&&/merge/.test(src)" } }
  ],
  [mq("Which command stages all changes?", ["git commit .", "git add .", "git push", "git stage --all-files"], 1),
   mq("A fast-forward merge happens when:", ["Both branches changed the same file", "main has no new commits since the branch was created", "You use --force", "The branch is deleted"], 1),
   mq("Untracked files are:", ["Files Git has never been told about", "Deleted files", "Committed files", "Ignored by .gitignore only"], 0),
   mq("git checkout -b feature does what?", ["Deletes feature", "Creates feature and switches to it", "Merges feature", "Pushes feature"], 1)],
  { title: "Assignment: ship a feature with a pull request", brief: "Practise the team Git workflow on your bank project.",
    requirements: ["Push the project to a new GitHub repository with a README and .gitignore (node_modules, .env)", "Create feature/statement-export, make at least 3 focused commits", "Open a pull request with a description and screenshot; merge it after review", "Show git log --oneline before and after the merge in the README"],
    js: SH_HINT + "git init\ngit add .\ngit commit -m \"Initial commit\"\ngit status\ngit log --oneline\n" });
