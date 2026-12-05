// Session 20: Authentication (Backend Phase 1). Adds crypto (real SHA-256, HMAC, randomBytes, timingSafeEqual),
// a bcrypt-like "bcryptjs" stand-in and a real HS256 "jsonwebtoken" stand-in to NODE_PRELUDE.
function __authMods() {
  const K = [], H0 = [];
  (function () { let n = 2, c = 0; const fr = x => (x - Math.floor(x)) * 4294967296 | 0;
    while (c < 64) { let p = true; for (let d = 2; d * d <= n; d++) if (n % d === 0) { p = false; break; }
      if (p) { if (c < 8) H0.push(fr(Math.sqrt(n))); K.push(fr(Math.cbrt(n))); c++; } n++; } })();
  const utf8 = s => typeof s === "string" ? Array.from(new TextEncoder().encode(s)) : Array.from(s);
  function sha256(bytes) {
    const m = bytes.slice(), l = m.length * 8; m.push(0x80); while (m.length % 64 !== 56) m.push(0);
    for (let i = 7; i >= 0; i--) m.push(i > 3 ? 0 : (l >>> (i * 8)) & 255);
    const h = H0.slice(), w = new Array(64), r = (x, n) => (x >>> n) | (x << (32 - n));
    for (let o = 0; o < m.length; o += 64) {
      for (let i = 0; i < 64; i++) w[i] = i < 16 ? (m[o + i * 4] << 24 | m[o + i * 4 + 1] << 16 | m[o + i * 4 + 2] << 8 | m[o + i * 4 + 3])
        : (w[i - 16] + (r(w[i - 15], 7) ^ r(w[i - 15], 18) ^ (w[i - 15] >>> 3)) + w[i - 7] + (r(w[i - 2], 17) ^ r(w[i - 2], 19) ^ (w[i - 2] >>> 10))) | 0;
      let [a, b, c, d, e, f, g, k] = h;
      for (let i = 0; i < 64; i++) {
        const t1 = (k + (r(e, 6) ^ r(e, 11) ^ r(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + w[i]) | 0;
        const t2 = ((r(a, 2) ^ r(a, 13) ^ r(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) | 0;
        k = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
      }
      [a, b, c, d, e, f, g, k].forEach((v, i) => h[i] = (h[i] + v) | 0);
    }
    return h.flatMap(v => [v >>> 24, (v >>> 16) & 255, (v >>> 8) & 255, v & 255]);
  }
  function hmac(key, msg) { let k = utf8(key); if (k.length > 64) k = sha256(k); while (k.length < 64) k.push(0);
    return sha256(k.map(b => b ^ 0x5c).concat(sha256(k.map(b => b ^ 0x36).concat(utf8(msg))))); }
  const hex = b => b.map(x => x.toString(16).padStart(2, "0")).join("");
  const b64u = b => btoa(String.fromCharCode(...b)).replace(/=+$/, "").replace(/\+/g, "-").replace(/\//g, "_");
  const enc = { hex, base64: b => btoa(String.fromCharCode(...b)), base64url: b64u };
  const digester = f => { let d = []; const o = { update(s) { d = d.concat(utf8(s)); return o; }, digest(e) { const r = f(d); return e ? enc[e](r) : r; } }; return o; };
  const crypto = {
    createHash: alg => { if (alg !== "sha256") throw new Error("Only sha256 in this sandbox"); return digester(sha256); },
    createHmac: (alg, key) => digester(d => hmac(key, d)),
    randomBytes: n => { const b = Array.from(self.crypto.getRandomValues(new Uint8Array(n))); b.toString = e => enc[e || "hex"](b); return b; },
    timingSafeEqual: (a, b) => { if (a.length !== b.length) throw new RangeError("Input buffers must have the same byte length");
      let x = 0; for (let i = 0; i < a.length; i++) x |= a[i] ^ b[i]; return x === 0; }
  };
  const slow = (pw, salt, rounds) => { let h = salt + pw; for (let i = 0; i < 2 ** rounds; i++) h = hex(sha256(utf8(h))); return h; };
  const bcrypt = {
    genSaltSync: (r = 10) => "$2b$" + String(r).padStart(2, "0") + "$" + crypto.randomBytes(11).toString("hex"),
    hashSync(pw, s = 10) { if (typeof s === "number") s = bcrypt.genSaltSync(s); return s + "$" + slow(pw, s, +s.split("$")[2]); },
    compareSync: (pw, h) => typeof h === "string" && h.split("$").length === 5 && bcrypt.hashSync(pw, h.split("$").slice(0, 4).join("$")) === h
  };
  bcrypt.hash = async (p, s) => bcrypt.hashSync(p, s); bcrypt.compare = async (p, h) => bcrypt.compareSync(p, h);
  const json64 = o => b64u(utf8(JSON.stringify(o)));
  const unb64 = s => JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0))));
  const jwtErr = (name, msg) => Object.assign(new Error(msg), { name });
  const jwt = {
    sign(payload, secret, opt = {}) { const now = Math.floor(Date.now() / 1000), p = Object.assign({ iat: now }, payload);
      if (opt.expiresIn != null) { const m = /^(\d+)([smhd]?)$/.exec(String(opt.expiresIn));
        p.exp = now + (+m[1]) * ({ "": 1, s: 1, m: 60, h: 3600, d: 86400 })[m[2]]; }
      const data = json64({ alg: "HS256", typ: "JWT" }) + "." + json64(p); return data + "." + b64u(hmac(secret, data)); },
    verify(token, secret) { const t = String(token || "").split("."); if (t.length !== 3) throw jwtErr("JsonWebTokenError", "jwt malformed");
      if (b64u(hmac(secret, t[0] + "." + t[1])) !== t[2]) throw jwtErr("JsonWebTokenError", "invalid signature");
      const p = unb64(t[1]); if (p.exp && p.exp <= Date.now() / 1000) throw jwtErr("TokenExpiredError", "jwt expired"); return p; },
    decode: t => { try { return unb64(String(t).split(".")[1]); } catch (e) { return null; } }
  };
  Object.assign(__mods, { crypto, bcrypt, bcryptjs: bcrypt, jsonwebtoken: jwt });
}
NODE_PRELUDE += __authMods.toString() + "\n__authMods();\n";

const AU_HEAD = "const express = require(\"express\");\nconst app = express();\napp.use(express.json());\n";
const AU_JWT = AU_HEAD + "const jwt = require(\"jsonwebtoken\");\nconst SECRET = process.env.JWT_SECRET || \"dev-secret\";\n";
LESSONS["backend:authentication"] = {
  lang: "node",
  intro: "Authentication answers \"who are you?\"; authorization answers \"what may you do?\". Every banking API needs both: passwords stored so a database leak doesn't expose them, a login that hands out a token, middleware that checks the token on every request, and role checks so a customer can't call admin endpoints. These exercises run on built-in stand-ins for require('crypto'), require('bcryptjs') and require('jsonwebtoken') that use the same API names (the JWTs are real HS256 tokens you could paste into jwt.io).",
  chapters: [
    {
      id: "au-hash",
      title: "Hashing passwords (never store plaintext)",
      explain: "Store a hash, not the password. A hash is one-way: you can compute it from the password but not reverse it. On login you hash what the user typed and compare. Plain SHA-256 is too fast (attackers try billions of guesses per second) and identical passwords give identical hashes, so real systems use a slow, salted algorithm: bcrypt, scrypt or argon2. bcrypt.hashSync(password, 10) generates a random salt, runs 2^10 rounds and returns one string containing the algorithm, cost, salt and hash. bcrypt.compareSync(typed, stored) re-hashes with the stored salt and compares. Reply with the same 401 \"Invalid credentials\" for an unknown email and a wrong password, so attackers can't discover which emails have accounts.",
      syntax: `const bcrypt = require("bcryptjs");
const hash = bcrypt.hashSync("s3cret!", 10);   // "$2b$10$<salt>$<hash>"
bcrypt.compareSync("s3cret!", hash);          // true
bcrypt.compareSync("wrong", hash);            // false

const crypto = require("crypto");
crypto.createHash("sha256").update("abc").digest("hex"); // fast: fine for checksums, NOT passwords
crypto.randomBytes(16).toString("hex");                  // random salt / token`,
      realWorld: "When a retailer's user table leaks, bcrypt hashes with cost 10+ take years to crack per strong password, while unsalted MD5/SHA hashes are looked up in precomputed tables within minutes.",
      exercise: {
        task: "POST /api/register { email, password }: 400 { error } if either is missing or the password is shorter than 8 chars, 409 if the email exists, otherwise store { email, hash } in users (bcrypt cost 4 to keep tests fast) and reply 201 { email }. POST /api/login: 200 { ok: true } on a correct password, otherwise 401 { error: \"Invalid credentials\" }. Never store the plain password.",
        js: AU_HEAD + "const bcrypt = require(\"bcryptjs\");\nconst users = [];\n\n// routes here\n\napp.listen(3000);\ninject(\"POST\", \"/api/register\", { email: \"asha@bank.in\", password: \"longpass1\" });\nconsole.log(users);\n",
        test: "(()=>{const s=r=>r.statusCode;const a=inject('POST','/api/register',{email:'t@b.in',password:'abcd1234'}),b=inject('POST','/api/register',{email:'t@b.in',password:'abcd1234'}),c=inject('POST','/api/register',{email:'x@b.in',password:'short'}),d=inject('POST','/api/login',{email:'t@b.in',password:'abcd1234'}),e=inject('POST','/api/login',{email:'t@b.in',password:'nope1234'}),f=inject('POST','/api/login',{email:'no@b.in',password:'abcd1234'});const u=users.find(x=>x.email==='t@b.in');return s(a)===201&&s(b)===409&&s(c)===400&&s(d)===200&&s(e)===401&&s(f)===401&&JSON.parse(e.body).error==='Invalid credentials'&&JSON.parse(f.body).error==='Invalid credentials'&&!!u&&!JSON.stringify(users).includes('abcd1234')&&bcrypt.compareSync('abcd1234',u.hash)})()"
      }
    },
    {
      id: "au-jwt",
      title: "JWT login and a Bearer-token middleware",
      explain: "A session stores login state on the server (a session id in a cookie points to it). A JWT (JSON Web Token) stores it in the token itself: header.payload.signature, base64url-encoded and signed with a server secret (HMAC-SHA256 for HS256). Anyone can read the payload, so never put secrets in it, but nobody can change it without breaking the signature. Login: verify the password, then jwt.sign({ sub: userId, role }, SECRET, { expiresIn: \"15m\" }). The client sends it back as Authorization: Bearer <token>. An auth middleware reads the header, calls jwt.verify (which throws on a bad signature or expired token), attaches the payload to req.user and calls next(); otherwise it replies 401.",
      syntax: `const jwt = require("jsonwebtoken");
const token = jwt.sign({ sub: 7, role: "customer" }, SECRET, { expiresIn: "15m" });

function auth(req, res, next) {
  const [type, token] = (req.get("authorization") || "").split(" ");
  if (type !== "Bearer" || !token) return res.status(401).json({ error: "Missing token" });
  try { req.user = jwt.verify(token, SECRET); next(); }
  catch (e) { res.status(401).json({ error: "Invalid token" }); }
}
app.get("/api/me", auth, (req, res) => res.json(req.user));`,
      realWorld: "Mobile banking apps keep a short-lived access token (5–15 minutes) in memory and a refresh token in secure storage, so a stolen access token stops working quickly.",
      exercise: {
        task: "POST /api/login { username, password }: if they match a user, reply { token } signed with { sub: id, role } and expiresIn \"15m\", else 401. Write auth middleware: missing/non-Bearer header → 401 { error: \"Missing token\" }, failed verify → 401 { error: \"Invalid token\" }. GET /api/me (protected) returns { id: req.user.sub, role: req.user.role }.",
        js: AU_JWT + "const users = [{ id: 1, username: \"asha\", password: \"pw-asha\", role: \"customer\" }, { id: 2, username: \"admin\", password: \"pw-admin\", role: \"admin\" }];\n// (passwords are plain here only to keep this chapter short; hash them as in the previous chapter)\n\nfunction auth(req, res, next) {\n  next();\n}\n\n// routes here\n\napp.listen(3000);\n",
        test: "(()=>{const j=r=>JSON.parse(r.body);const l=inject('POST','/api/login',{username:'asha',password:'pw-asha'}),bad=inject('POST','/api/login',{username:'asha',password:'x'});const t=j(l).token||'';const me=inject('GET','/api/me',undefined,{authorization:'Bearer '+t}),none=inject('GET','/api/me'),basic=inject('GET','/api/me',undefined,{authorization:'Basic '+t}),forged=inject('GET','/api/me',undefined,{authorization:'Bearer '+jwt.sign({sub:2,role:'admin'},'other')});const p=jwt.decode(t)||{};return l.statusCode===200&&bad.statusCode===401&&p.exp-p.iat===900&&me.statusCode===200&&j(me).id===1&&j(me).role==='customer'&&none.statusCode===401&&j(none).error==='Missing token'&&basic.statusCode===401&&forged.statusCode===401&&j(forged).error==='Invalid token'})()"
      }
    },
    {
      id: "au-roles",
      title: "Authorization: roles and resource ownership (403)",
      explain: "401 Unauthorized means \"I don't know who you are\" (no or bad credentials). 403 Forbidden means \"I know who you are, and you may not do this\". Two common checks: role-based access control, where a middleware factory requireRole(\"admin\") returns a middleware that replies 403 unless req.user.role matches; and ownership, where a customer may read /api/accounts/:id only if that account's ownerId equals req.user.sub (admins may read any). Put auth first, then the role check, then the handler: app.get(path, auth, requireRole(\"admin\"), handler). Missing ownership checks (IDOR) are among the most common real API vulnerabilities.",
      syntax: `const requireRole = (...roles) => (req, res, next) =>
  roles.includes(req.user.role) ? next() : res.status(403).json({ error: "Forbidden" });

app.get("/api/admin/accounts", auth, requireRole("admin"), (req, res) => res.json(accounts));
app.get("/api/accounts/:id", auth, (req, res) => {
  const acc = accounts.find(a => a.id === Number(req.params.id));
  if (!acc) return res.status(404).json({ error: "Not found" });
  if (req.user.role !== "admin" && acc.ownerId !== req.user.sub) return res.status(403).json({ error: "Forbidden" });
  res.json(acc);
});`,
      realWorld: "Changing /accounts/1001 to /accounts/1002 in the URL and seeing someone else's statement is a classic IDOR bug that bug-bounty programs pay for; the ownership check above prevents it.",
      exercise: {
        task: "auth is done for you. Write requireRole(...roles). GET /api/admin/accounts (admin only) returns all accounts. GET /api/accounts/:id returns the account if the caller owns it or is an admin, 403 { error: \"Forbidden\" } otherwise, 404 if it doesn't exist.",
        js: AU_JWT + "const accounts = [{ id: 10, ownerId: 1, balance: 5200 }, { id: 11, ownerId: 3, balance: 830 }];\nfunction auth(req, res, next) {\n  const [type, token] = (req.get(\"authorization\") || \"\").split(\" \");\n  try { if (type !== \"Bearer\") throw 0; req.user = jwt.verify(token, SECRET); next(); }\n  catch (e) { res.status(401).json({ error: \"Unauthorized\" }); }\n}\nconst requireRole = (...roles) => (req, res, next) => next();\n\n// routes here\n\napp.listen(3000);\n",
        test: "(()=>{const h=(sub,role)=>({authorization:'Bearer '+jwt.sign({sub,role},SECRET)});const c=h(1,'customer'),a=h(2,'admin');const r=(u,x)=>inject('GET',u,undefined,x).statusCode;return r('/api/admin/accounts',c)===403&&r('/api/admin/accounts',a)===200&&JSON.parse(inject('GET','/api/admin/accounts',undefined,a).body).length===2&&r('/api/admin/accounts')===401&&r('/api/accounts/10',c)===200&&r('/api/accounts/11',c)===403&&r('/api/accounts/11',a)===200&&r('/api/accounts/99',a)===404&&r('/api/accounts/10')===401})()"
      }
    }
  ],
  mcqs: [
    { q: "Why use bcrypt instead of plain SHA-256 for passwords?", options: ["SHA-256 can be reversed", "bcrypt is salted and deliberately slow, so guessing is expensive", "bcrypt output is shorter", "SHA-256 is not supported in Node"], answer: 1 },
    { q: "No Authorization header on a protected route. Status?", options: ["400", "401", "403", "404"], answer: 1 },
    { q: "A logged-in customer calls an admin-only endpoint. Status?", options: ["401", "403", "404", "500"], answer: 1 },
    { q: "Which is true about a JWT payload?", options: ["It is encrypted", "Anyone can read it, but changing it breaks the signature", "Only the server can read it", "It holds the password hash"], answer: 1 },
    { q: "Login fails for an unknown email. Best response?", options: ["404 \"Email not found\"", "401 with the same message as a wrong password", "200 { ok: false }", "500"], answer: 1 },
    { q: "Why keep access tokens short-lived (e.g. 15m)?", options: ["Smaller tokens", "A stolen token stops working soon", "JWTs can't hold long dates", "Browsers delete them"], answer: 1 }
  ],
  assignment: {
    title: "Assignment: secure banking API",
    brief: "Combine all three chapters into one API that a mobile app could log in to.",
    requirements: [
      "POST /api/register and /api/login with bcrypt hashes and identical 401 messages",
      "Login returns a 15-minute JWT { sub, role }; auth middleware for Bearer tokens",
      "GET /api/accounts returns only the caller's accounts; admins see all via /api/admin/accounts (403 for others)",
      "POST /api/transfers only from an account the caller owns (403 otherwise, 422 on overdraft)"
    ],
    js: AU_JWT + "const bcrypt = require(\"bcryptjs\");\nconst users = [];\nconst accounts = [];\n\napp.listen(3000);\n"
  }
};
