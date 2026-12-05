// Session 21: SQL (Database Phase 1). No SQL engine is available offline, so lang: "sql" runs a small
// in-Worker SQL subset (__sqlEngine below): CREATE TABLE, INSERT, UPDATE, DELETE, SELECT with WHERE,
// GROUP BY, HAVING, ORDER BY, LIMIT/OFFSET, DISTINCT, aggregates and common functions on a seeded banking schema.
// Tests see `rows` (last SELECT), `db` (tables), `sql(q)` (run another query) and `same(a, b)`.
function __sqlEngine(seed) {
  const db = JSON.parse(JSON.stringify(seed)), err = m => { throw new Error("SQL error: " + m); };
  const lex = s => { const re = /\s+|--[^\n]*|(\d+(?:\.\d+)?)|'((?:[^']|'')*)'|([A-Za-z_]\w*(?:\.\w+)?)|(<=|>=|<>|!=|[=<>*,()+\-\/;%])/y, t = [];
    while (re.lastIndex < s.length) { const p = re.lastIndex, m = re.exec(s), n = t.length; if (!m) err("unexpected '" + s[p] + "'");
      if (m[1]) t.push({ k: "n", v: +m[1], p }); else if (m[2] != null) t.push({ k: "s", v: m[2].replace(/''/g, "'"), p });
      else if (m[3]) t.push({ k: "w", v: m[3], u: m[3].toUpperCase(), p }); else if (m[4]) t.push({ k: "o", v: m[4], p });
      if (t.length > n) t[n].e = re.lastIndex; } return t; };
  const AGG = ["COUNT", "SUM", "AVG", "MIN", "MAX"];
  const FN = { UPPER: s => s == null ? null : String(s).toUpperCase(), LOWER: s => s == null ? null : String(s).toLowerCase(),
    LENGTH: s => s == null ? null : String(s).length, ABS: Math.abs, COALESCE: (...a) => a.find(x => x != null) ?? null,
    ROUND: (x, d = 0) => x == null ? null : Math.round(x * 10 ** d) / 10 ** d, CONCAT: (...a) => a.join("") };
  function run(src) {
    const T = lex(src); let i = 0; const out = { rows: null, affected: 0 };
    const pk = () => T[i] || {}, is = u => pk().u === u || pk().v === u, eat = u => is(u) ? T[i++] : null;
    const need = u => eat(u) || err("expected " + u + " near '" + (pk().v ?? "end") + "'");
    const name = () => { const t = T[i++]; if (!t || t.k !== "w") err("expected a name"); return t.v.toLowerCase(); };
    const table = () => { const n = name(); return db[n] || err("no such table: " + n); };
    const col = (r, n) => { if (n in r) return r[n]; const s = n.split(".").pop(); if (s in r) return r[s]; err("no such column: " + n); };
    const bin = (a, b, f) => (r, g) => { const x = a(r, g), y = b(r, g); return x == null || y == null ? null : f(x, y); };
    const expr = () => { let a = and(); while (eat("OR")) { const l = a, b = and(); a = (r, g) => !!(l(r, g) || b(r, g)); } return a; };
    function and() { let a = not(); while (eat("AND")) { const l = a, b = not(); a = (r, g) => !!(l(r, g) && b(r, g)); } return a; }
    function not() { if (eat("NOT")) { const a = not(); return (r, g) => !a(r, g); } return cmp(); }
    function cmp() {
      const a = add(), ops = { "=": (x, y) => x === y, "<>": (x, y) => x !== y, "!=": (x, y) => x !== y, "<": (x, y) => x < y, ">": (x, y) => x > y, "<=": (x, y) => x <= y, ">=": (x, y) => x >= y };
      if (ops[pk().v] && pk().k === "o") { const f = ops[T[i++].v]; return bin(a, add(), f); }
      if (eat("IS")) { const n = !!eat("NOT"); need("NULL"); return (r, g) => (a(r, g) == null) !== n; }
      const neg = !!eat("NOT"); let f;
      if (eat("BETWEEN")) { const lo = add(); need("AND"); const hi = add(); f = (r, g) => { const v = a(r, g); return v >= lo(r, g) && v <= hi(r, g); }; }
      else if (eat("IN")) { need("("); if (eat("SELECT")) { const ag = out.agg, sub = select().map(o => Object.values(o)[0]); out.agg = ag; need(")"); f = (r, g) => sub.includes(a(r, g)); } else { const l = [expr()]; while (eat(",")) l.push(expr()); need(")"); f = (r, g) => l.some(e => e(r, g) === a(r, g)); } }
      else if (eat("LIKE")) { const p = add(); f = (r, g) => { const v = a(r, g); if (v == null) return null;
        return new RegExp("^" + String(p(r, g)).replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/%/g, ".*").replace(/_/g, ".") + "$", "i").test(v); }; }
      else { if (neg) err("expected BETWEEN, IN or LIKE after NOT"); return a; }
      return neg ? (r, g) => !f(r, g) : f;
    }
    function add() { let a = mul(); while (pk().k === "o" && "+-".includes(pk().v)) { const o = T[i++].v; a = bin(a, mul(), o === "+" ? (x, y) => x + y : (x, y) => x - y); } return a; }
    function mul() { let a = una(); while (pk().k === "o" && "*/%".includes(pk().v)) {
      const o = T[i++].v; a = bin(a, una(), o === "*" ? (x, y) => x * y : o === "/" ? (x, y) => x / y : (x, y) => x % y); } return a; }
    function una() { if (eat("-")) { const a = una(); return (r, g) => -a(r, g); } return prim(); }
    function prim() {
      const t = T[i++]; if (!t) err("unexpected end of query");
      if (t.k === "n" || t.k === "s") return () => t.v;
      if (t.v === "(") { const e = expr(); need(")"); return e; }
      if (t.k !== "w") err("unexpected '" + t.v + "'");
      if (t.u === "NULL") return () => null; if (t.u === "TRUE" || t.u === "FALSE") return () => t.u === "TRUE";
      if (is("(")) { i++;
        if (AGG.includes(t.u)) { const dis = !!eat("DISTINCT"), star = !!eat("*"), e = star ? () => 1 : expr(); need(")"); out.agg = true;
          return (r, g) => { let v = (g || []).map(x => e(x)).filter(x => x != null); if (dis) v = [...new Set(v)];
            if (t.u === "COUNT") return v.length; if (!v.length) return null;
            return t.u === "SUM" ? v.reduce((s, x) => s + x, 0) : t.u === "AVG" ? v.reduce((s, x) => s + x, 0) / v.length : t.u === "MIN" ? v.reduce((s, x) => x < s ? x : s) : v.reduce((s, x) => x > s ? x : s); }; }
        const f = FN[t.u] || err("unknown function " + t.v), args = []; if (!is(")")) { args.push(expr()); while (eat(",")) args.push(expr()); } need(")");
        return (r, g) => f(...args.map(e => e(r, g))); }
      const n = t.v.toLowerCase(); return r => col(r, n);
    }
    // Joins: each row keeps bare column names (first table wins on a clash) plus hidden "alias.col" keys for qualified lookups.
    const KW = ["JOIN", "LEFT", "INNER", "OUTER", "ON", "WHERE", "GROUP", "ORDER", "LIMIT", "HAVING"];
    const tref = () => { const n = name(), t = db[n] || err("no such table: " + n); return [t, eat("AS") ? name() : pk().k === "w" && !KW.includes(pk().u) ? name() : n]; };
    const cl = o => Object.defineProperties({}, Object.getOwnPropertyDescriptors(o));
    const tag = (o, r, a) => { for (const k in r) { if (!(k in o)) o[k] = r[k]; Object.defineProperty(o, a + "." + k, { value: r[k], configurable: true, writable: true }); } return o; };
    const where = () => eat("WHERE") ? expr() : () => true;
    function select() {
      const dis = !!eat("DISTINCT"), items = []; out.agg = false;
      do { if (eat("*")) { items.push("*"); continue; } const s = i, e = expr();
        const alias = eat("AS") ? name() : pk().k === "w" && !["FROM", "WHERE", "GROUP", "ORDER", "LIMIT", "HAVING"].includes(pk().u) ? name() : src.slice(T[s].p, T[i - 1].e).toLowerCase().replace(/\s+/g, " ").replace(/^\w+\.(\w+)$/, "$1");
        items.push({ e, alias }); } while (eat(","));
      let rs = [{}]; if (eat("FROM")) { let [t, a] = tref(); rs = t.map(r => tag({}, r, a));
        for (;;) { const left = !!eat("LEFT"); eat("OUTER"); const inner = !!eat("INNER"); if (!left && !inner && !is("JOIN")) break; need("JOIN");
          [t, a] = tref(); need("ON"); const on = expr(), nul = Object.fromEntries((t.cols || Object.keys(t[0] || {})).map(c => [c, null])), nr = [];
          rs.forEach(l => { let hit = false; t.forEach(r => { const o = tag(cl(l), r, a); if (on(o)) { nr.push(o); hit = true; } });
            if (left && !hit) nr.push(tag(cl(l), nul, a)); }); rs = nr; } }
      const w = where(); rs = rs.filter(r => w(r, null));
      let groups; if (eat("GROUP")) { need("BY"); const ks = [expr()]; while (eat(",")) ks.push(expr()); const m = new Map();
        rs.forEach(r => { const k = JSON.stringify(ks.map(f => f(r))); m.has(k) ? m.get(k).push(r) : m.set(k, [r]); }); groups = [...m.values()]; }
      const hv = eat("HAVING") ? expr() : null; if (!groups && (out.agg || hv)) groups = [rs];
      let res = (groups || rs.map(r => [r])).map(g => ({ r: g[0] || {}, g: groups ? g : null }));
      if (hv) res = res.filter(x => hv(x.r, x.g));
      res.forEach(x => { x.o = {}; items.forEach(it => it === "*" ? Object.assign(x.o, x.r) : x.o[it.alias] = it.e(x.r, x.g)); });
      if (dis) { const seen = new Set(); res = res.filter(x => { const k = JSON.stringify(x.o); return !seen.has(k) && seen.add(k); }); }
      if (eat("ORDER")) { need("BY"); const ks = []; do { const e = expr(); ks.push({ e, d: eat("DESC") ? -1 : (eat("ASC"), 1) }); } while (eat(","));
        res.forEach(x => x.k = ks.map(k => k.e(Object.assign(cl(x.r), x.o), x.g)));
        res.sort((a, b) => { for (let j = 0; j < ks.length; j++) { const p = a.k[j], q = b.k[j]; if (p !== q) return (p == null ? -1 : q == null ? 1 : p < q ? -1 : 1) * ks[j].d; } return 0; }); }
      if (eat("LIMIT")) { const n = T[i++].v, off = eat("OFFSET") ? T[i++].v : 0; res = res.slice(off, off + n); }
      return res.map(x => x.o);
    }
    // Simplified EXPLAIN: an index is used ("ref") when its leftmost column is compared with = in WHERE.
    function explain(s, e, n) { const at = u => { for (let j = s; j < e; j++) if (T[j].u === u) return j; return -1; }, f = at("FROM"), w = at("WHERE");
      const tn = f < 0 ? null : T[f + 1].v.toLowerCase(), t = db[tn] || [], eq = [];
      if (w >= 0) for (let j = w; j < e - 1; j++) if (T[j].k === "w" && T[j + 1].v === "=") eq.push(T[j].v.toLowerCase().split(".").pop());
      const k = (t.idx || []).find(x => eq.includes(x.cols[0])); return { id: 1, table: tn, type: k ? "ref" : "ALL", key: k ? k.name : null, rows: k ? n : t.length }; }
    while (i < T.length) {
      if (eat(";")) continue;
      // Session 23: stored procedures (parameters substituted into the body) and transactions (snapshot/restore).
      if (is("CREATE") && T[i + 1] && T[i + 1].u === "PROCEDURE") { i += 2; const n = name(), ps = []; need("(");
        while (!eat(")")) { eat("IN"); ps.push(name()); while (i < T.length && !is(",") && !is(")")) i++; eat(","); }
        need("BEGIN"); const b = i; let d = 1; while (i < T.length && d) { if (is("BEGIN")) d++; else if (is("END")) d--; i++; }
        if (d) err("missing END for procedure " + n); (db.__procs = db.__procs || {})[n] = { ps, body: src.slice(T[b] ? T[b].p : 0, T[i - 1].p) }; continue; }
      if (eat("CALL")) { const n = name(), p = (db.__procs || {})[n] || err("PROCEDURE " + n + " does not exist"), a = []; need("(");
        if (!eat(")")) { do a.push(expr()(null)); while (eat(",")); need(")"); } if (a.length !== p.ps.length) err("incorrect number of arguments for " + n);
        let s = p.body; lex(s).reverse().forEach(t => { const j = t.k === "w" ? p.ps.indexOf(t.v.toLowerCase()) : -1;
          if (j >= 0) { const v = a[j]; s = s.slice(0, t.p) + (v == null ? "NULL" : typeof v === "number" ? v : "'" + String(v).replace(/'/g, "''") + "'") + s.slice(t.e); } });
        const r = run(s); if (r.rows) out.rows = r.rows; out.affected += r.affected; continue; }
      if (eat("START")) { need("TRANSACTION"); db.__snap = Object.keys(db).filter(k => k.slice(0, 2) !== "__").map(k => [k, db[k], db[k].map(r => ({ ...r }))]); continue; }
      if (eat("COMMIT")) { delete db.__snap; continue; }
      if (eat("ROLLBACK")) { const s = db.__snap || err("no active transaction"); Object.keys(db).forEach(k => { if (k.slice(0, 2) !== "__" && !s.some(x => x[0] === k)) delete db[k]; });
        s.forEach(([k, t, rs]) => { t.length = 0; t.push(...rs); db[k] = t; }); delete db.__snap; continue; }
      if (eat("SELECT")) out.rows = select();
      else if (eat("INSERT")) { need("INTO"); const n = name(), t = db[n] || err("no such table: " + n); let cols = null;
        if (eat("(")) { cols = [name()]; while (eat(",")) cols.push(name()); need(")"); }
        need("VALUES"); do { need("("); const v = [expr()(null)]; while (eat(",")) v.push(expr()(null)); need(")");
          const c = cols || t.cols || Object.keys(t[0] || {}); if (c.length !== v.length) err("column count doesn't match value count");
          const r = {}; (t.cols || Object.keys(t[0] || {}).concat(c)).forEach(k => r[k] = null); c.forEach((k, j) => r[k] = v[j]);
          if ("id" in r && r.id == null) r.id = t.reduce((m, x) => Math.max(m, x.id || 0), 0) + 1; (t.idx || []).forEach(x => x.unique && t.some(o => x.cols.every(c => o[c] === r[c])) && err("Duplicate entry for key " + x.name)); t.push(r); out.affected++; } while (eat(",")); }
      else if (eat("UPDATE")) { const t = table(); need("SET"); const sets = []; do { const c = name(); need("="); sets.push([c, expr()]); } while (eat(","));
        const w = where(); t.forEach(r => { if (w(r)) { const v = sets.map(s => s[1](r)); sets.forEach((s, j) => r[s[0]] = v[j]); out.affected++; } }); }
      else if (eat("DELETE")) { need("FROM"); const t = table(), w = where(), keep = t.filter(r => !w(r)); out.affected += t.length - keep.length; t.length = 0; t.push(...keep); }
      else if (eat("EXPLAIN")) { need("SELECT"); const s = i, n = select().length; out.rows = [explain(s, i, n)]; }
      else if (eat("CREATE")) { const uq = !!eat("UNIQUE"); if (eat("INDEX")) { const n = name(); need("ON"); const t = table(); need("("); const cs = [name()]; while (eat(",")) cs.push(name()); need(")");
        if (uq && new Set(t.map(r => JSON.stringify(cs.map(c => r[c])))).size < t.length) err("Duplicate entry for unique index " + n);
        (t.idx = t.idx || []).push({ name: n, cols: cs, unique: uq }); continue; } need("TABLE"); const n = name(), cols = []; need("("); let d = 1; cols.push(name());
        while (d && i < T.length) { const t = T[i++]; if (t.v === "(") d++; else if (t.v === ")") d--; else if (t.v === "," && d === 1 && pk().k === "w" && !["PRIMARY", "UNIQUE", "FOREIGN", "CHECK", "CONSTRAINT"].includes(pk().u)) cols.push(name()); }
        db[n] = []; db[n].cols = cols; }
      else err("unsupported statement '" + (pk().v || "") + "'");
      if (i < T.length && !eat(";")) err("unexpected '" + pk().v + "'");
    }
    return out;
  }
  const show = rs => { if (!rs.length) return "(0 rows)"; const ks = Object.keys(rs[0]), w = ks.map(k => Math.max(k.length, ...rs.map(r => String(r[k]).length)));
    const line = a => a.map((v, j) => String(v).padEnd(w[j])).join(" | "); return [line(ks), w.map(n => "-".repeat(n)).join("-+-"), ...rs.map(r => line(ks.map(k => r[k])))].join("\n"); };
  return { db, run, show };
}
var SQL_SEED = { customers: [{ id: 1, name: "Asha", city: "Chennai" }, { id: 2, name: "Ravi", city: "Mumbai" }, { id: 3, name: "Meena", city: "Chennai" }, { id: 4, name: "Kiran", city: "Delhi" }],
  accounts: [{ id: 101, customer_id: 1, type: "savings", balance: 5200 }, { id: 102, customer_id: 1, type: "current", balance: 15000 }, { id: 103, customer_id: 2, type: "savings", balance: 830 },
    { id: 104, customer_id: 3, type: "savings", balance: 12750 }, { id: 105, customer_id: 4, type: "current", balance: 0 }],
  transactions: [{ id: 1, account_id: 101, type: "credit", amount: 2000 }, { id: 2, account_id: 101, type: "debit", amount: 450 }, { id: 3, account_id: 103, type: "debit", amount: 1200 },
    { id: 4, account_id: 104, type: "credit", amount: 5000 }, { id: 5, account_id: 102, type: "debit", amount: 300 }, { id: 6, account_id: 104, type: "debit", amount: 250 }] };
function sqlProgram(code) {
  return "var __E=(" + __sqlEngine + ")(" + JSON.stringify(SQL_SEED) + "),db=__E.db,sql=q=>__E.run(q).rows,same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);\n" +
    "var src=" + JSON.stringify(code) + ",__o=__E.run(src),rows=__o.rows||[];console.log(__o.rows?__E.show(rows)+'\\n('+rows.length+' rows)':'OK, '+__o.affected+' row(s) affected');\n";
}
const SQL_SCHEMA = "-- customers(id, name, city)  accounts(id, customer_id, type, balance)  transactions(id, account_id, type, amount)\n";
LESSONS["database:sql"] = {
  lang: "sql",
  intro: "SQL (Structured Query Language) is how applications read and change data in relational databases such as MySQL, PostgreSQL and SQL Server. You describe what you want and the database works out how to get it. These exercises run on a built-in SQL engine (a subset of standard SQL) loaded with a small banking schema: customers, accounts and transactions. Press Run to see the result table. The data resets on every run.",
  chapters: [
    {
      id: "sql-select", title: "SELECT, WHERE, ORDER BY and LIMIT",
      explain: "SELECT picks columns, FROM names the table, WHERE keeps only rows matching a condition, ORDER BY sorts (ASC default, DESC for descending) and LIMIT caps the number of rows. Conditions use =, <> (not equal), <, >, <=, >=, combined with AND / OR / NOT. Handy shortcuts: BETWEEN a AND b (inclusive), IN (list), LIKE 'A%' (% = any characters, _ = one character) and IS NULL (never = NULL, which is never true). Strings use single quotes. Select only the columns you need rather than * in real code.",
      syntax: `SELECT name, city FROM customers WHERE city = 'Chennai';
SELECT * FROM accounts WHERE balance BETWEEN 1000 AND 10000 ORDER BY balance DESC;
SELECT id, amount FROM transactions WHERE type IN ('debit') AND amount > 400 LIMIT 2;
SELECT name FROM customers WHERE name LIKE 'A%' OR city IS NULL;`,
      realWorld: "A bank's \"top savers\" report is a SELECT ... WHERE type = 'savings' ORDER BY balance DESC LIMIT 10 run every night.",
      exercise: {
        task: "List the id and balance of every savings account with a balance of at least 1000, highest balance first.",
        js: SQL_SCHEMA + "SELECT * FROM accounts;\n",
        test: "same(rows,[{id:104,balance:12750},{id:101,balance:5200}])"
      }
    },
    {
      id: "sql-dml", title: "INSERT, UPDATE and DELETE",
      explain: "INSERT INTO table (cols) VALUES (...) adds rows (several value lists separated by commas insert several rows). UPDATE table SET col = expr WHERE ... changes matching rows; the expression can use the old value (balance = balance + 500). DELETE FROM table WHERE ... removes rows. Always write the WHERE first: UPDATE or DELETE without WHERE changes every row. In MySQL an AUTO_INCREMENT id is filled in when you leave it out; this engine does the same for an id column. Real systems wrap related changes (debit one account, credit another) in a transaction: START TRANSACTION; ... COMMIT;",
      syntax: `INSERT INTO customers (name, city) VALUES ('Zoya', 'Pune'), ('Om', 'Delhi');
UPDATE accounts SET balance = balance - 500 WHERE id = 101;
UPDATE accounts SET balance = balance + 500 WHERE id = 103;
DELETE FROM accounts WHERE balance = 0 AND type = 'current';
SELECT * FROM accounts;   -- check the result`,
      realWorld: "A transfer of ₹500 is two UPDATEs plus an INSERT into transactions, all inside one database transaction so a crash can't leave money debited but not credited.",
      exercise: {
        task: "Transfer 500 from account 101 to account 103: update both balances and record it as two rows in transactions (account 101 'debit' 500, account 103 'credit' 500). Then delete account 105 (empty current account).",
        js: SQL_SCHEMA + "-- write your statements here, separated by semicolons\n\nSELECT * FROM accounts;\n",
        test: "(()=>{const a=id=>db.accounts.find(x=>x.id===id);const t=db.transactions.slice(6);return a(101).balance===4700&&a(103).balance===1330&&!a(105)&&db.accounts.length===4&&t.length===2&&t.some(x=>x.account_id===101&&x.type==='debit'&&x.amount===500)&&t.some(x=>x.account_id===103&&x.type==='credit'&&x.amount===500)})()"
      }
    },
    {
      id: "sql-group", title: "Aggregates, GROUP BY and HAVING",
      explain: "Aggregate functions collapse many rows into one value: COUNT(*) counts rows, COUNT(col) counts non-NULL values, SUM, AVG, MIN and MAX. GROUP BY col makes one result row per distinct value, so SELECT type, SUM(balance) ... GROUP BY type gives a total per account type. WHERE filters rows before grouping; HAVING filters groups after (HAVING COUNT(*) > 1). Every selected column must either be in GROUP BY or inside an aggregate. Use AS to name computed columns, and ORDER BY can use that name.",
      syntax: `SELECT COUNT(*) AS customers FROM customers;
SELECT type, COUNT(*) AS n, SUM(balance) AS total, AVG(balance) AS avg_balance
FROM accounts GROUP BY type ORDER BY total DESC;
SELECT account_id, SUM(amount) AS debits FROM transactions
WHERE type = 'debit' GROUP BY account_id HAVING SUM(amount) > 300;`,
      realWorld: "Month-end statements and fraud alerts (\"more than 5 debits in an hour\") are GROUP BY queries over the transactions table.",
      exercise: {
        task: "For each account_id, show the number of transactions (as n) and the total amount (as total), keeping only accounts with 2 or more transactions, ordered by total descending.",
        js: SQL_SCHEMA + "SELECT * FROM transactions;\n",
        test: "same(rows,[{account_id:104,n:2,total:5250},{account_id:101,n:2,total:2450}])"
      }
    }
  ],
  mcqs: [
    { q: "Which clause filters groups after GROUP BY?", options: ["WHERE", "HAVING", "ORDER BY", "LIMIT"], answer: 1 },
    { q: "How do you find rows where city has no value?", options: ["city = NULL", "city IS NULL", "city = ''", "city == NULL"], answer: 1 },
    { q: "What does UPDATE accounts SET balance = 0; do?", options: ["Errors without WHERE", "Sets every account's balance to 0", "Updates the first row", "Nothing"], answer: 1 },
    { q: "COUNT(col) vs COUNT(*)?", options: ["Same always", "COUNT(col) skips NULLs in col", "COUNT(*) skips NULLs", "COUNT(col) counts distinct"], answer: 1 },
    { q: "name LIKE 'R_vi' matches…", options: ["Only 'R_vi'", "'Ravi' (one character in place of _)", "'Raavi'", "Any name starting with R"], answer: 1 },
    { q: "Default ORDER BY direction?", options: ["DESC", "ASC", "Random", "Insertion order"], answer: 1 }
  ],
  assignment: {
    title: "Assignment: branch report queries",
    brief: "Write the queries behind a branch manager's dashboard.",
    requirements: [
      "Customers per city, busiest city first",
      "Total and average balance per account type, rounded to 2 decimals",
      "Accounts with a balance under 1000 (low-balance alert), lowest first",
      "Open an account for a new customer (two INSERTs) and close one (DELETE) safely with WHERE"
    ],
    js: SQL_SCHEMA + "SELECT city, COUNT(*) AS customers FROM customers GROUP BY city;\n"
  }
};
LESSONS["database:mysql"] = {
  lang: "sql",
  intro: "MySQL is the most widely used open-source relational database (it runs WordPress, many banking back offices and Laravel/Spring apps). It speaks standard SQL plus its own data types and functions. Here you design tables and use MySQL functions; the in-browser engine accepts the CREATE TABLE syntax but does not enforce types or constraints, so the explanations say what real MySQL would do.",
  chapters: [
    {
      id: "my-create", title: "CREATE TABLE, data types and constraints",
      explain: "A table has named columns, each with a data type: INT / BIGINT for whole numbers, DECIMAL(12,2) for money (never FLOAT, which rounds), VARCHAR(100) for short text, TEXT for long text, DATE / DATETIME / TIMESTAMP for time, BOOLEAN (TINYINT(1)). Constraints protect data: PRIMARY KEY (unique row id, often INT AUTO_INCREMENT), NOT NULL, UNIQUE (e.g. email), DEFAULT, CHECK (amount > 0) and FOREIGN KEY ... REFERENCES other_table(id) so a loan can't point at a customer that doesn't exist. Choose the smallest type that fits.",
      syntax: `CREATE TABLE loans (
  id INT AUTO_INCREMENT PRIMARY KEY,
  customer_id INT NOT NULL,
  amount DECIMAL(12,2) NOT NULL CHECK (amount > 0),
  rate DECIMAL(4,2) DEFAULT 8.50,
  status VARCHAR(20) DEFAULT 'open',
  FOREIGN KEY (customer_id) REFERENCES customers(id)
);
INSERT INTO loans (customer_id, amount, rate, status) VALUES (1, 250000, 8.5, 'open');`,
      realWorld: "Storing money in DECIMAL(12,2) instead of FLOAT is a standard banking rule: 0.1 + 0.2 in floating point is 0.30000000000000004.",
      exercise: {
        task: "Create a table loans with columns id, customer_id, amount, rate, status (use proper MySQL types and constraints). Insert two loans: customer 1, 250000, 8.5, 'open' and customer 3, 90000, 9.25, 'closed'. End with SELECT * FROM loans.",
        js: "-- CREATE TABLE loans ( ... );\n\n",
        test: "(()=>{const l=db.loans;return !!l&&same(l.cols,['id','customer_id','amount','rate','status'])&&l.length===2&&l.some(x=>x.customer_id===1&&x.amount===250000&&x.rate===8.5&&x.status==='open')&&l.some(x=>x.customer_id===3&&x.amount===90000&&x.status==='closed')&&rows.length===2})()"
      }
    },
    {
      id: "my-func", title: "MySQL functions: strings, numbers and NULLs",
      explain: "Functions transform values inside a query. Strings: UPPER, LOWER, LENGTH, CONCAT(a, ' ', b). Numbers: ROUND(x, 2), ABS(x). NULL handling: COALESCE(a, b) returns the first non-NULL value (MySQL also has IFNULL(a, b)). Arithmetic works in SELECT: balance * 0.035 AS interest. Functions can appear in WHERE and ORDER BY too, but a function on an indexed column in WHERE (WHERE UPPER(name) = ...) stops MySQL using the index.",
      syntax: `SELECT UPPER(name) AS name, CONCAT(name, ' (', city, ')') AS label FROM customers;
SELECT id, ROUND(balance * 0.035, 2) AS yearly_interest FROM accounts WHERE type = 'savings';
SELECT name, COALESCE(city, 'Unknown') AS city FROM customers;`,
      realWorld: "Statement generators format names with CONCAT/UPPER and compute interest with ROUND(balance * rate / 100, 2) directly in SQL.",
      exercise: {
        task: "For savings accounts show id and interest = balance × 3.5% rounded to 2 decimals (column name interest), smallest interest first.",
        js: "SELECT id, balance FROM accounts WHERE type = 'savings';\n",
        test: "same(rows,[{id:103,interest:29.05},{id:101,interest:182},{id:104,interest:446.25}])"
      }
    }
  ],
  mcqs: [
    { q: "Best MySQL type for account balances?", options: ["FLOAT", "DECIMAL(12,2)", "VARCHAR(20)", "INT"], answer: 1 },
    { q: "What does a FOREIGN KEY guarantee?", options: ["Unique values", "The referenced row exists", "Faster inserts", "Encryption"], answer: 1 },
    { q: "COALESCE(NULL, NULL, 'x') returns…", options: ["NULL", "'x'", "An error", "''"], answer: 1 },
    { q: "Which constraint stops two customers sharing an email?", options: ["NOT NULL", "UNIQUE", "DEFAULT", "CHECK"], answer: 1 },
    { q: "AUTO_INCREMENT is usually used on…", options: ["The primary key id", "Every column", "VARCHAR columns", "Foreign keys only"], answer: 0 }
  ],
  assignment: {
    title: "Assignment: loan module schema",
    brief: "Design the tables for a loan feature in MySQL.",
    requirements: [
      "loans and loan_payments tables with primary keys, NOT NULL, DECIMAL money columns and a CHECK on amount",
      "Foreign keys loans.customer_id → customers.id and loan_payments.loan_id → loans.id",
      "Insert sample loans and payments, then query each loan's outstanding amount with ROUND",
      "Write down which columns you would index and why"
    ],
    js: "CREATE TABLE loans (id INT AUTO_INCREMENT PRIMARY KEY, customer_id INT NOT NULL, amount DECIMAL(12,2));\n"
  }
};
