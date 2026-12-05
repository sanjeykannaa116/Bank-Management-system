// Session 19: Express.js + REST APIs (Backend Phase 1). Extends NODE_PRELUDE with a mini express(): routing with
// :params, req.query, middleware/next(), express.json(), express.Router(), error middleware, res.status().json().
// Requests are driven through inject(method, url, body, headers) exactly like the Node lesson.
NODE_PRELUDE += `function __express(){const st=[];const app=(req,res,out)=>app.handle(req,res,out);app.__router=true;
const add=m=>(p,...fs)=>{if(typeof p!=="string"){fs.unshift(p);p="/"}const use=m==="USE",keys=[];
const src=(use&&p==="/"?"":p.replace(/\\/$/,"").replace(/:(\\w+)/g,(_,k)=>{keys.push(k);return "([^/]+)"}));
fs.flat().forEach(f=>st.push({m,f,use,keys,re:new RegExp("^"+src+(use?"(?=/|$)":"/?$"))}));return app};
app.use=add("USE");["get","post","put","patch","delete"].forEach(m=>app[m]=add(m.toUpperCase()));app.all=add("ALL");
app.listen=(p,cb)=>{app.port=p;__servers.push({handler:app,port:p});cb&&cb();return app};
app.handle=(req,res,out)=>{if(!req.path){const [pa,q]=req.url.split("?");req.path=pa;req.query=Object.fromEntries(new URLSearchParams(q||""));
req.params={};req.get=h=>req.headers[h.toLowerCase()];Object.assign(res,{status(c){this.statusCode=c;return this},
json(o){this.setHeader("Content-Type","application/json");this.end(JSON.stringify(o));return this},
send(b){if(b!==null&&typeof b==="object")return this.json(b);if(!this.headers["content-type"])this.setHeader("Content-Type","text/html");this.end(b==null?"":String(b));return this},
sendStatus(c){return this.status(c).send(String(c))},set(k,v){this.setHeader(k,v);return this}})}
let i=0;const next=err=>{const l=st[i++];if(!l){if(out)return out(err);if(err)return res.status(err.status||500).json({error:err.message});
return res.status(404).send("Cannot "+req.method+" "+req.path)}if(err==="route")err=undefined;
if(!l.use&&l.m!=="ALL"&&l.m!==req.method)return next(err);const mm=l.re.exec(req.path);if(!mm)return next(err);
if(!l.use)req.params=Object.fromEntries(l.keys.map((k,j)=>[k,decodeURIComponent(mm[j+1])]));
if(l.f.__router){const saved=req.path;req.path=req.path.slice(mm[0].length)||"/";return l.f.handle(req,res,e=>{req.path=saved;next(e)})}
const isErr=l.f.length===4;if(err?!isErr:isErr)return next(err);
try{const r=err?l.f(err,req,res,next):l.f(req,res,next);if(r&&r.catch)r.catch(next)}catch(e){next(e)}};next()};return app}
__express.Router=()=>__express();__express.json=()=>(req,res,next)=>{let d="";req.on("data",c=>d+=c);req.on("end",()=>{
try{req.body=d?JSON.parse(d):{}}catch(e){return next(Object.assign(new Error("Invalid JSON body"),{status:400}))}next()})};
__mods.express=__express;
`;
const EX_ACCOUNTS = "const accounts = [\n  { id: 1, owner: \"Asha\", balance: 5200 },\n  { id: 2, owner: \"Ravi\", balance: 830 },\n  { id: 3, owner: \"Meena\", balance: 12750 }\n];\n";
LESSONS["backend:express-js"] = {
  lang: "node",
  intro: "Express is the most used Node.js web framework. It wraps http.createServer with routing (app.get('/path')), middleware (functions that run before your route, like logging, auth and JSON parsing) and response helpers (res.status(201).json(data)). Almost every Node REST API you will meet at a bank or fintech is Express or a framework built the same way. These exercises run on a built-in stand-in for require('express'); the code is identical to what you would run with `node server.js`, and inject(method, url, body, headers) sends test requests to your app.",
  chapters: [
    {
      id: "ex-routes",
      title: "Your first Express app: routes and res.json",
      explain: "const app = express() creates the application. app.get(path, handler) registers a route for GET requests to that path; app.post, app.put, app.patch and app.delete do the same for other methods. The handler receives req (the request) and res (the response). res.json(obj) sends JSON with the right Content-Type, res.send(text) sends text, res.status(code) sets the status and returns res so calls chain. Routes are checked top to bottom; the first match wins. If nothing matches, Express replies 404 'Cannot GET /path'. app.listen(port) starts the server.",
      syntax: `const express = require("express");
const app = express();

app.get("/health", (req, res) => res.send("OK"));
app.get("/api/accounts", (req, res) => res.json(accounts));
app.post("/api/accounts", (req, res) => res.status(201).json({ created: true }));

app.listen(process.env.PORT || 3000, () => console.log("API on 3000"));
// try it here: console.log(inject("GET", "/health").body);`,
      realWorld: "A bank's mobile app calls GET /api/accounts on the home screen; load balancers ping GET /health every few seconds and take the server out of rotation if it stops answering 200.",
      exercise: {
        task: "Create an Express app. GET /health sends the text \"OK\". GET /api/accounts returns the accounts array as JSON. GET /api/summary returns { count, total } (number of accounts and sum of balances). Call app.listen(3000).",
        js: "const express = require(\"express\");\nconst app = express();\n" + EX_ACCOUNTS + "\n// routes here\n\napp.listen(3000);\nconsole.log(inject(\"GET\", \"/api/summary\").body);\n",
        test: "(()=>{const h=inject('GET','/health'),a=inject('GET','/api/accounts'),s=inject('GET','/api/summary'),n=inject('GET','/nope');const j=JSON.parse(s.body);return h.body==='OK'&&JSON.parse(a.body).length===3&&a.headers['content-type']==='application/json'&&j.count===3&&j.total===18780&&n.statusCode===404&&app.port===3000})()"
      }
    },
    {
      id: "ex-params",
      title: "Route parameters and query strings",
      explain: "A colon in a path declares a parameter: app.get('/api/accounts/:id') matches /api/accounts/7 and puts \"7\" in req.params.id. Parameters are always strings, so convert with Number() before comparing to numeric ids. Anything after ? is the query string and arrives parsed in req.query (also strings): /api/accounts?minBalance=1000&owner=asha gives req.query.minBalance === \"1000\". Use params to identify ONE resource and query strings to filter, sort or page a list. Return 404 with a JSON error when the resource doesn't exist.",
      syntax: `app.get("/api/accounts/:id", (req, res) => {
  const acc = accounts.find(a => a.id === Number(req.params.id));
  if (!acc) return res.status(404).json({ error: "Account not found" });
  res.json(acc);
});

app.get("/api/accounts", (req, res) => {
  const min = Number(req.query.minBalance || 0);
  res.json(accounts.filter(a => a.balance >= min));
});`,
      realWorld: "Statement pages call GET /api/accounts/42/transactions?from=2026-11-01&to=2026-11-30: the account comes from the path, the date range from the query string.",
      exercise: {
        task: "GET /api/accounts/:id returns that account or 404 { error: \"Account not found\" }. GET /api/accounts supports optional ?minBalance= (number) and ?owner= (case-insensitive exact match), and returns the filtered array.",
        js: "const express = require(\"express\");\nconst app = express();\n" + EX_ACCOUNTS + "\n// routes here\n\napp.listen(3000);\nconsole.log(inject(\"GET\", \"/api/accounts?minBalance=1000\").body);\n",
        test: "(()=>{const j=r=>JSON.parse(r.body);const a=inject('GET','/api/accounts/2'),b=inject('GET','/api/accounts/9'),c=inject('GET','/api/accounts?minBalance=1000'),d=inject('GET','/api/accounts?owner=ASHA'),e=inject('GET','/api/accounts');return j(a).owner==='Ravi'&&b.statusCode===404&&j(b).error==='Account not found'&&j(c).length===2&&j(d).length===1&&j(d)[0].id===1&&j(e).length===3})()"
      }
    },
    {
      id: "ex-middleware",
      title: "Middleware, next() and express.json()",
      explain: "Middleware is a function (req, res, next) registered with app.use(). It runs for every request (or every request under a path prefix) before the routes registered after it. It can read or change req, end the request early (res.status(401).json(...)), or call next() to pass control on. Forgetting both next() and a response leaves the request hanging. express.json() is built-in middleware that reads the request body and puts the parsed object in req.body; without it req.body is undefined. Order matters: app.use(express.json()) must come before routes that read req.body.",
      syntax: `app.use(express.json());
app.use((req, res, next) => {             // logger
  console.log(req.method, req.path);
  next();
});
function requireApiKey(req, res, next) {  // route-level middleware
  if (req.get("x-api-key") !== "secret") return res.status(401).json({ error: "Unauthorized" });
  next();
}
app.post("/api/transfers", requireApiKey, (req, res) => res.status(201).json(req.body));
// inject("POST", "/api/transfers", { amount: 500 }, { "x-api-key": "secret" })`,
      realWorld: "Every request to a payments API passes a request-id middleware, a logger, rate limiting and token verification before a transfer route ever runs; a failure in any of them stops the chain.",
      exercise: {
        task: "Use express.json(). Add a logger middleware that pushes \"METHOD path\" strings into the log array. Write requireApiKey middleware: 401 { error: \"Unauthorized\" } unless header x-api-key is \"bank-123\". POST /api/deposits (protected) takes { accountId, amount }, adds amount to that account's balance and replies 201 with the updated account.",
        js: "const express = require(\"express\");\nconst app = express();\nconst log = [];\n" + EX_ACCOUNTS + "\n// middleware and route here\n\napp.listen(3000);\nconsole.log(inject(\"POST\", \"/api/deposits\", { accountId: 2, amount: 170 }, { \"x-api-key\": \"bank-123\" }).body);\n",
        test: "(()=>{const k={'x-api-key':'bank-123'};const a=inject('POST','/api/deposits',{accountId:1,amount:100}),b=inject('POST','/api/deposits',{accountId:2,amount:170},k);return a.statusCode===401&&JSON.parse(a.body).error==='Unauthorized'&&b.statusCode===201&&JSON.parse(b.body).balance===1000&&accounts[0].balance===5200&&log.includes('POST /api/deposits')})()"
      }
    },
    {
      id: "ex-router",
      title: "express.Router and error-handling middleware",
      explain: "express.Router() is a mini app with its own routes; mount it with app.use('/api/accounts', router) and its paths become relative ('/', '/:id'). Big APIs keep one router per resource in its own file and module.exports it. Error-handling middleware has FOUR parameters (err, req, res, next) and is registered last. Call next(err) — or throw inside a handler — and Express skips normal routes and jumps to it, so every error is turned into one consistent JSON shape. Give errors a status property for 4xx; anything else becomes 500 and should not leak internal details.",
      syntax: `const router = express.Router();
router.get("/", (req, res) => res.json(accounts));
router.get("/:id", (req, res, next) => {
  const acc = accounts.find(a => a.id === Number(req.params.id));
  if (!acc) return next(Object.assign(new Error("Account not found"), { status: 404 }));
  res.json(acc);
});
app.use("/api/accounts", router);

app.use((err, req, res, next) => {
  res.status(err.status || 500).json({ error: err.status ? err.message : "Internal error" });
});`,
      realWorld: "A core-banking API mounts /api/accounts, /api/cards and /api/loans routers from separate files owned by different teams, and a single error handler guarantees every failure looks like { error } to the mobile app.",
      exercise: {
        task: "Create accountsRouter = express.Router() with GET / (all accounts) and GET /:id (404 via next(err) with status 404). Mount it at /api/accounts. Add GET /api/crash that throws new Error(\"db down\"). Finish with an error middleware replying { error } — the message for errors with a status, \"Internal error\" with 500 otherwise.",
        js: "const express = require(\"express\");\nconst app = express();\n" + EX_ACCOUNTS + "\n// router, crash route and error handler here\n\napp.listen(3000);\nconsole.log(inject(\"GET\", \"/api/accounts/9\").body);\n",
        test: "(()=>{const j=r=>JSON.parse(r.body);const a=inject('GET','/api/accounts'),b=inject('GET','/api/accounts/3'),c=inject('GET','/api/accounts/9'),d=inject('GET','/api/crash');return typeof accountsRouter==='function'&&j(a).length===3&&j(b).owner==='Meena'&&c.statusCode===404&&j(c).error==='Account not found'&&d.statusCode===500&&j(d).error==='Internal error'})()"
      }
    }
  ],
  mcqs: [
    { q: "What does res.status(201).json(acc) do?", options: ["Sends 200 then 201", "Sets status 201 and sends acc as JSON", "Only logs acc", "Redirects to /201"], answer: 1 },
    { q: "For GET /api/accounts/7 on route '/api/accounts/:id', what is req.params.id?", options: ["7 (number)", "\"7\" (string)", "undefined", "[\"7\"]"], answer: 1 },
    { q: "req.body is undefined in a POST route. Most likely cause?", options: ["The route is GET", "express.json() isn't used before the route", "res.json wasn't called", "The port is wrong"], answer: 1 },
    { q: "A middleware neither responds nor calls next(). What happens?", options: ["Express calls next for you", "The request hangs until it times out", "A 404 is sent", "The next route runs anyway"], answer: 1 },
    { q: "How does Express recognise error-handling middleware?", options: ["Its name starts with error", "It has four parameters (err, req, res, next)", "It is registered first", "It returns false"], answer: 1 },
    { q: "Where should a filter like ?minBalance=1000 be read from?", options: ["req.params", "req.body", "req.query", "req.headers"], answer: 2 }
  ],
  assignment: {
    title: "Assignment: Express accounts API",
    brief: "Build a small but complete Express API. Press Run; use inject() to try requests.",
    requirements: [
      "express.json() and a request logger middleware",
      "An accounts router mounted at /api/accounts: list (with ?minBalance), get by id, create (201), delete (204)",
      "POST /api/accounts/:id/withdraw: 400 bad amount, 422 insufficient funds",
      "An x-api-key middleware protecting every write route",
      "One error middleware producing { error } for every failure"
    ],
    js: "const express = require(\"express\");\nconst app = express();\napp.use(express.json());\n" + EX_ACCOUNTS + "\nconst router = express.Router();\nrouter.get(\"/\", (req, res) => res.json(accounts));\napp.use(\"/api/accounts\", router);\n\napp.listen(3000);\nconsole.log(inject(\"GET\", \"/api/accounts\").body);\n"
  }
};
LESSONS["backend:rest-apis"] = {
  lang: "node",
  intro: "REST is a convention for designing HTTP APIs around resources (accounts, transactions, cards) instead of actions. URLs name things, HTTP methods say what to do, status codes say what happened, and JSON carries the data. A well-designed REST API is predictable: a developer who has seen GET /api/accounts can guess GET /api/accounts/7 and DELETE /api/accounts/7. These chapters use Express (previous lesson) to build the habits that API reviewers check: correct methods and status codes, validation with useful errors, and pagination.",
  chapters: [
    {
      id: "rest-design",
      title: "Resources, methods and status codes",
      explain: "Use plural nouns for collections (/api/accounts) and an id for one item (/api/accounts/7); nest only for ownership (/api/accounts/7/transactions). Methods: GET reads (safe, never changes data), POST creates (201 Created + the new resource), PUT replaces, PATCH updates some fields (200 + updated resource), DELETE removes (204 No Content, empty body). Common codes: 200 OK, 201 Created, 204 No Content, 400 Bad Request (malformed input), 401 Unauthorized (not logged in), 403 Forbidden (logged in, not allowed), 404 Not Found, 409 Conflict (duplicate), 422 Unprocessable (valid JSON, breaks a business rule), 500 server error. Avoid verbs in URLs like /getAccounts or /deleteAccount?id=7.",
      syntax: `GET    /api/accounts          → 200 [ ... ]
GET    /api/accounts/7        → 200 { ... } | 404
POST   /api/accounts          → 201 { id: 8, ... }
PATCH  /api/accounts/7        → 200 { ...updated }
DELETE /api/accounts/7        → 204 (empty)

app.delete("/api/accounts/:id", (req, res) => {
  const i = accounts.findIndex(a => a.id === Number(req.params.id));
  if (i === -1) return res.status(404).json({ error: "Account not found" });
  accounts.splice(i, 1);
  res.sendStatus(204);   // or res.status(204).end()
});`,
      realWorld: "Open-banking standards (UK Open Banking, India's Account Aggregator) publish exactly this shape: GET /accounts, GET /accounts/{id}/balances, GET /accounts/{id}/transactions, so every bank's API feels the same to fintech apps.",
      exercise: {
        task: "Build full CRUD on /api/accounts: GET list, GET /:id (404), POST (201, id = max id + 1, body { owner, balance }), PATCH /:id (merge only owner/balance from the body, 200), DELETE /:id (204 or 404). Use express.json().",
        js: "const express = require(\"express\");\nconst app = express();\napp.use(express.json());\n" + EX_ACCOUNTS + "\n// CRUD routes here\n\napp.listen(3000);\n",
        test: "(()=>{const j=r=>JSON.parse(r.body);const p=inject('POST','/api/accounts',{owner:'Kiran',balance:400}),u=inject('PATCH','/api/accounts/2',{balance:900,id:99}),d=inject('DELETE','/api/accounts/1'),d2=inject('DELETE','/api/accounts/1'),g=inject('GET','/api/accounts/1'),l=inject('GET','/api/accounts');return p.statusCode===201&&j(p).id===4&&u.statusCode===200&&j(u).balance===900&&j(u).id===2&&d.statusCode===204&&d2.statusCode===404&&g.statusCode===404&&j(l).length===3})()"
      }
    },
    {
      id: "rest-validation",
      title: "Validation and error responses",
      explain: "Never trust the request body. Validate types, required fields and ranges before touching data, and reply with a consistent error shape so clients can show messages next to form fields, e.g. 400 { error: \"Validation failed\", details: [{ field, message }] }. Collect ALL problems in one response rather than failing on the first. Use 400 for malformed or missing input and 422 when the input is well-formed but breaks a business rule (insufficient funds, transfer to the same account). Libraries such as zod or joi do this declaratively, but they produce the same result as a hand-written validator.",
      syntax: `function validateTransfer(b) {
  const details = [];
  if (!Number.isInteger(b.from)) details.push({ field: "from", message: "must be an account id" });
  if (typeof b.amount !== "number" || b.amount <= 0) details.push({ field: "amount", message: "must be a positive number" });
  return details;
}
app.post("/api/transfers", (req, res) => {
  const details = validateTransfer(req.body);
  if (details.length) return res.status(400).json({ error: "Validation failed", details });
  // ...business rules → 422
});`,
      realWorld: "When a transfer form posts amount: \"abc\" and no to-account, the app shows both messages under the right inputs at once because the API returned both in details[].",
      exercise: {
        task: "POST /api/transfers with { from, to, amount }. Validate: from and to must be integer ids of existing accounts, amount a positive number → otherwise 400 { error: \"Validation failed\", details: [{ field, message }] } listing every bad field. Business rules → 422 { error }: from === to, or amount > from's balance. On success move the money and reply 201 { from, to, amount }.",
        js: "const express = require(\"express\");\nconst app = express();\napp.use(express.json());\n" + EX_ACCOUNTS + "\n// POST /api/transfers here\n\napp.listen(3000);\n",
        test: "(()=>{const j=r=>JSON.parse(r.body);const a=inject('POST','/api/transfers',{from:1,amount:'x'}),b=inject('POST','/api/transfers',{from:1,to:1,amount:5}),c=inject('POST','/api/transfers',{from:2,to:1,amount:5000}),d=inject('POST','/api/transfers',{from:1,to:2,amount:200});const f=j(a).details||[];return a.statusCode===400&&j(a).error==='Validation failed'&&f.some(x=>x.field==='to')&&f.some(x=>x.field==='amount')&&!f.some(x=>x.field==='from')&&b.statusCode===422&&c.statusCode===422&&d.statusCode===201&&accounts[0].balance===5000&&accounts[1].balance===1030})()"
      }
    },
    {
      id: "rest-pagination",
      title: "Pagination, filtering and sorting",
      explain: "Lists grow without bound, so never return all transactions at once. Offset pagination takes ?page=2&limit=20 (skip (page-1)*limit) and returns the items plus metadata: { data, page, limit, total, totalPages }. Clamp limit to a maximum (e.g. 100) and default missing or invalid values. Combine with filters (?type=debit) and sorting (?sort=-amount, a leading minus for descending); apply filters first, then sort, then slice. Very large or fast-changing feeds use cursor pagination (?after=<lastId>) instead, so new rows don't shift pages.",
      syntax: `app.get("/api/transactions", (req, res) => {
  const page = Math.max(1, parseInt(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(req.query.limit) || 10));
  let rows = txns.filter(t => !req.query.type || t.type === req.query.type);
  const total = rows.length;
  res.json({ data: rows.slice((page - 1) * limit, page * limit),
             page, limit, total, totalPages: Math.ceil(total / limit) });
});`,
      realWorld: "A passbook screen loads 20 transactions, then fetches ?page=2 as you scroll; the totalPages field tells it when to stop asking.",
      exercise: {
        task: "GET /api/transactions over the txns array: optional ?type= filter, ?sort=amount or ?sort=-amount, then pagination with ?page (default 1) and ?limit (default 10, max 50). Reply { data, page, limit, total, totalPages }.",
        js: "const express = require(\"express\");\nconst app = express();\nconst txns = Array.from({ length: 23 }, (_, i) => ({ id: i + 1, type: i % 3 ? \"debit\" : \"credit\", amount: (i * 37) % 100 + 1 }));\n\n// GET /api/transactions here\n\napp.listen(3000);\nconsole.log(inject(\"GET\", \"/api/transactions?page=3&limit=10\").body);\n",
        test: "(()=>{const j=u=>JSON.parse(inject('GET',u).body);const a=j('/api/transactions'),b=j('/api/transactions?page=3&limit=10'),c=j('/api/transactions?type=credit&limit=100'),d=j('/api/transactions?sort=-amount&limit=3'),e=j('/api/transactions?sort=amount&limit=1');return a.data.length===10&&a.total===23&&a.totalPages===3&&a.page===1&&b.data.length===3&&b.data[0].id===21&&c.limit===50&&c.total===8&&c.data.every(t=>t.type==='credit')&&d.data[0].amount>=d.data[1].amount&&d.data[0].amount===Math.max(...txns.map(t=>t.amount))&&e.data[0].amount===Math.min(...txns.map(t=>t.amount))})()"
      }
    }
  ],
  mcqs: [
    { q: "Which URL is most RESTful for deleting account 7?", options: ["POST /api/deleteAccount?id=7", "DELETE /api/accounts/7", "GET /api/accounts/7/delete", "DELETE /api/account?id=7"], answer: 1 },
    { q: "A successful DELETE usually returns…", options: ["200 with the deleted item, always", "204 No Content", "201 Created", "404"], answer: 1 },
    { q: "Valid JSON, but the transfer exceeds the balance. Best status?", options: ["400", "401", "422", "500"], answer: 2 },
    { q: "Logged in, but trying to read another customer's account:", options: ["401", "403", "404 or 403", "Both B and C are used in practice"], answer: 3 },
    { q: "Why clamp ?limit to a maximum?", options: ["JSON can't hold big arrays", "So one request can't make the server load millions of rows", "Browsers require it", "It improves SEO"], answer: 1 },
    { q: "Which method is safe (must not change data)?", options: ["POST", "PATCH", "GET", "DELETE"], answer: 2 }
  ],
  assignment: {
    title: "Assignment: REST transactions API",
    brief: "Design and build /api/accounts/:id/transactions following the REST rules from this lesson.",
    requirements: [
      "GET list with ?type, ?sort and page/limit metadata; 404 for unknown accounts",
      "POST creates a transaction (201) and updates the balance; validation errors as 400 details[]",
      "422 for overdrafts; DELETE /api/transactions/:id returns 204",
      "Write a short table of every endpoint, method and status code in a comment"
    ],
    js: "const express = require(\"express\");\nconst app = express();\napp.use(express.json());\n" + EX_ACCOUNTS + "const txns = [];\n\napp.listen(3000);\n"
  }
};
CHALLENGES.push({ id: "node-rate-limit", title: "Express rate-limit middleware (Node)", level: "Medium", minutes: 12, lang: "node",
  task: "Write rateLimit(max) returning Express middleware that allows at most max requests per x-api-key header value, then replies 429 { error: \"Too many requests\" }. Requests without a key get 401. Use it on GET /api/balance (replies { balance: 5200 }) with max = 3 and app.listen(3000).",
  starter: "const express = require(\"express\");\nconst app = express();\n\nfunction rateLimit(max) {\n  return (req, res, next) => next();\n}\n\napp.get(\"/api/balance\", rateLimit(3), (req, res) => res.json({ balance: 5200 }));\napp.listen(3000);\n",
  test: "(()=>{const k={'x-api-key':'a'},r=[1,2,3,4].map(()=>inject('GET','/api/balance',undefined,k).statusCode),o=inject('GET','/api/balance',undefined,{'x-api-key':'b'}),n=inject('GET','/api/balance');return r.join()==='200,200,200,429'&&o.statusCode===200&&n.statusCode===401})()" });
