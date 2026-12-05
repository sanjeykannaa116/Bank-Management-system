// Session 18: Node.js (Backend Phase 1). Browsers can't run Node, so lang: "node" makes runCode prepend NODE_PRELUDE:
// a small CommonJS-style require() with in-memory fs, path, events and an http.createServer stub. Tests drive the
// server handler with fake req/res objects (inject). Real Node code is shown in each syntax block.
var NODE_PRELUDE = `var __files={"/data/accounts.json":'[{"id":1,"owner":"Asha","balance":5200},{"id":2,"owner":"Ravi","balance":830}]'};
var __servers=[];class __EE{constructor(){this._h={}}on(n,f){(this._h[n]=this._h[n]||[]).push(f);return this}
once(n,f){const w=(...a)=>{this.off(n,w);f(...a)};return this.on(n,w)}off(n,f){this._h[n]=(this._h[n]||[]).filter(x=>x!==f);return this}
emit(n,...a){const l=(this._h[n]||[]).slice();l.forEach(f=>f(...a));return l.length>0}listenerCount(n){return (this._h[n]||[]).length}}
var __path={join:(...p)=>__path.normalize(p.join("/")),basename:(p,e)=>{let b=p.split("/").pop();return e&&b.endsWith(e)?b.slice(0,-e.length):b},
extname:p=>{const b=p.split("/").pop(),i=b.lastIndexOf(".");return i>0?b.slice(i):""},dirname:p=>p.split("/").slice(0,-1).join("/")||"/",
normalize:p=>{const o=[];p.split("/").forEach(s=>{if(s===".."){o.pop()}else if(s&&s!==".")o.push(s)});return (p[0]==="/"?"/":"")+o.join("/")}};
var __enoent=f=>Object.assign(new Error("ENOENT: no such file or directory, open '"+f+"'"),{code:"ENOENT"});
var __fs={existsSync:f=>f in __files,readFileSync:(f,enc)=>{if(!(f in __files))throw __enoent(f);return __files[f]},
writeFileSync:(f,d)=>{__files[f]=String(d)},appendFileSync:(f,d)=>{__files[f]=(__files[f]||"")+d},
readFile:(f,enc,cb)=>setTimeout(()=>f in __files?cb(null,__files[f]):cb(__enoent(f)),10),
promises:{readFile:f=>new Promise((r,j)=>setTimeout(()=>f in __files?r(__files[f]):j(__enoent(f)),10)),writeFile:async(f,d)=>{__files[f]=String(d)}}};
var __http={createServer(h){const s={handler:h,port:null,listen(p,cb){s.port=p;cb&&cb();return s}};__servers.push(s);return s}};
var __mods={fs:__fs,path:__path,events:__EE,http:__http};__EE.EventEmitter=__EE;
var module={exports:{}},exports=module.exports,process={env:{PORT:"3000",NODE_ENV:"development"},argv:["node","app.js"]};
function require(n){n=String(n).replace(/^node:/,"");if(!(n in __mods))throw new Error("Cannot find module '"+n+"'");return __mods[n]}
function inject(method,url,body,headers){const s=__servers[__servers.length-1];if(!s)throw new Error("No server created");
const res={statusCode:200,headers:{},body:"",ended:false,setHeader(k,v){this.headers[k.toLowerCase()]=v},
writeHead(c,h){this.statusCode=c;Object.entries(h||{}).forEach(([k,v])=>this.setHeader(k,v));return this},write(c){this.body+=c},end(c){if(c)this.body+=c;this.ended=true}};
const req=new __EE();req.method=method;req.url=url;req.headers=headers||{};s.handler(req,res);
if(body!==undefined){req.emit("data",typeof body==="string"?body:JSON.stringify(body));}req.emit("end");return res}
`;
LESSONS["backend:node-js"] = {
  lang: "node",
  intro: "Node.js runs JavaScript outside the browser, on servers. It has no DOM; instead it gives you modules (require/import), the file system (fs), networking (http) and an event loop that handles thousands of connections on one thread by never blocking. Most bank APIs, notification services and build tools you will meet use it. A browser can't run real Node, so these exercises run on a small built-in stand-in for require('fs'), require('path'), require('events') and require('http') — the code you write is the same code you would run with `node app.js`.",
  chapters: [
    {
      id: "node-modules",
      title: "Modules: require and module.exports",
      explain: "Every Node file is a module with its own scope. Whatever you assign to module.exports is what require() returns in another file. Built-in modules (fs, path, http, events) are required by name, npm packages by package name, your own files by relative path ('./interest'). Modern Node also supports ES modules (import/export) in .mjs files or with \"type\": \"module\" in package.json. path.join builds file paths safely across operating systems.",
      syntax: `// interest.js
function simpleInterest(p, rate, years) { return p * rate * years / 100; }
module.exports = { simpleInterest };

// app.js
const { simpleInterest } = require("./interest");
const path = require("path");
console.log(simpleInterest(10000, 7, 2));            // 1400
console.log(path.join("/data", "reports", "..", "accounts.json")); // /data/accounts.json`,
      realWorld: "A loan service keeps calculations in emi.js, validation in validators.js and routes in server.js; each file exports only what others need, so the EMI maths can be unit-tested without starting a server.",
      exercise: {
        task: "Write simpleInterest(p, rate, years) and set module.exports = { simpleInterest }. Then use require(\"path\") to build reportPath = path.join(\"/data\", \"reports\", \"2026\", \"interest.csv\") and log it.",
        js: "function simpleInterest(p, rate, years) {\n  return 0;\n}\n\n// export it and build reportPath here\n",
        test: "module.exports.simpleInterest===simpleInterest&&simpleInterest(10000,7,2)===1400&&reportPath==='/data/reports/2026/interest.csv'"
      }
    },
    {
      id: "node-fs",
      title: "The fs module: reading and writing files",
      explain: "fs.readFileSync(file, 'utf8') returns the contents and blocks until done; fine for start-up config, bad inside a request handler. fs.promises.readFile returns a Promise you can await, so other requests keep running. Missing files throw an error whose code is 'ENOENT' — catch it and fall back. JSON files are read as text and parsed with JSON.parse; write with JSON.stringify(data, null, 2).",
      syntax: `const fs = require("fs");
const accounts = JSON.parse(fs.readFileSync("/data/accounts.json", "utf8"));
accounts.push({ id: 3, owner: "Meena", balance: 12750 });
fs.writeFileSync("/data/accounts.json", JSON.stringify(accounts, null, 2));

async function load(file) {
  try { return JSON.parse(await fs.promises.readFile(file, "utf8")); }
  catch (e) { if (e.code === "ENOENT") return []; throw e; }
}`,
      realWorld: "A nightly job reads the day's transactions file, totals debits and credits, and writes a summary report; if the file is missing (bank holiday) it writes an empty report instead of crashing.",
      exercise: {
        task: "Write async function totalBalance(file) that reads the file with fs.promises.readFile, parses the JSON array and returns the sum of balance — or 0 if the error code is ENOENT. /data/accounts.json already exists (Asha 5200, Ravi 830). Also write addAccount(acc) that appends acc to that file synchronously (readFileSync + writeFileSync).",
        js: "const fs = require(\"fs\");\n\nasync function totalBalance(file) {\n  \n}\n\nfunction addAccount(acc) {\n  \n}\n\ntotalBalance(\"/data/accounts.json\").then(t => console.log(t));\n",
        test: "(async()=>{try{const a=await totalBalance('/data/accounts.json');addAccount({id:3,owner:'Meena',balance:12750});const b=await totalBalance('/data/accounts.json');const c=await totalBalance('/nope.json');return a===6030&&b===18780&&c===0}catch(e){return false}})()"
      }
    },
    {
      id: "node-events",
      title: "EventEmitter and the event loop",
      explain: "Node is single-threaded: one call stack runs your code, while slow work (disk, network, timers) happens in the background and its callbacks are queued. The event loop takes the next callback when the stack is empty — so never block it with long loops. Order: synchronous code first, then microtasks (resolved Promises, process.nextTick), then timers and I/O callbacks. EventEmitter is Node's publish/subscribe building block: emitter.on(name, fn) listens, emitter.emit(name, data) notifies; http servers, streams and sockets are all emitters.",
      syntax: `const EventEmitter = require("events");
class Account extends EventEmitter {
  constructor(balance) { super(); this.balance = balance; }
  withdraw(amt) {
    if (amt > this.balance) return this.emit("declined", amt);
    this.balance -= amt;
    this.emit("withdrawn", amt, this.balance);
    if (this.balance < 1000) this.emit("lowBalance", this.balance);
  }
}
const acc = new Account(1500);
acc.on("lowBalance", b => console.log("SMS: balance is now", b));
acc.withdraw(800);
console.log("sync"); setTimeout(() => console.log("timer"), 0); Promise.resolve().then(() => console.log("promise"));
// sync, promise, timer`,
      realWorld: "When a card is used, the payments service emits 'transaction'; separate listeners send the SMS alert, update fraud scores and write the audit log, without the payment code knowing about any of them.",
      exercise: {
        task: "Create class Account extends EventEmitter (from require(\"events\")) with a balance and withdraw(amt): if amt > balance emit \"declined\" with amt; otherwise subtract, emit \"withdrawn\" with (amt, newBalance), and emit \"lowBalance\" with the balance when it drops below 1000. Also fill order = [] by pushing \"sync\", \"promise\", \"timer\" from code that shows the event-loop order (use console-free pushes inside setTimeout and Promise.resolve().then).",
        js: "const EventEmitter = require(\"events\");\n\nclass Account {\n  constructor(balance) {\n    this.balance = balance;\n  }\n}\n\nconst order = [];\n",
        test: "(async()=>{try{const a=new Account(1500),seen=[];a.on('withdrawn',(x,b)=>seen.push('w'+b));a.on('lowBalance',b=>seen.push('low'+b));a.on('declined',x=>seen.push('d'+x));a.withdraw(800);a.withdraw(5000);await wait(20);return a instanceof EventEmitter&&seen.join()==='w700,low700,d5000'&&order.join()==='sync,promise,timer'}catch(e){return false}})()"
      }
    },
    {
      id: "node-http",
      title: "An HTTP server with the http module",
      explain: "http.createServer(handler) calls handler(req, res) for every request. req.method and req.url say what was asked; a request body arrives in chunks through req.on('data') and req.on('end'). Reply with res.writeHead(status, headers) and res.end(body). Frameworks like Express (next chapter in the roadmap) wrap exactly this. server.listen(process.env.PORT || 3000) starts it. Here, Run creates the server and the tests call your handler with fake requests through inject(method, url, body).",
      syntax: `const http = require("http");
const accounts = [{ id: 1, owner: "Asha", balance: 5200 }];
const server = http.createServer((req, res) => {
  if (req.method === "GET" && req.url === "/api/accounts") {
    res.writeHead(200, { "Content-Type": "application/json" });
    return res.end(JSON.stringify(accounts));
  }
  res.writeHead(404, { "Content-Type": "application/json" });
  res.end(JSON.stringify({ error: "Not found" }));
});
server.listen(process.env.PORT || 3000, () => console.log("API on :3000"));
// try it here: const r = inject("GET", "/api/accounts"); console.log(r.statusCode, r.body);`,
      realWorld: "A tiny internal balance API answers GET /api/accounts/:id for the branch dashboard and accepts POST /api/accounts to open an account, validating the JSON body and replying 400 for bad input.",
      exercise: {
        task: "Create a server with http.createServer that handles: GET /api/accounts → 200 JSON array; GET /api/accounts/<id> → 200 that account or 404 {error}; POST /api/accounts → read the JSON body, reply 400 if owner is missing, otherwise add it with the next id and reply 201 with the new account. Always set Content-Type: application/json, then call server.listen(3000).",
        js: "const http = require(\"http\");\nconst accounts = [{ id: 1, owner: \"Asha\", balance: 5200 }];\n\nconst server = http.createServer((req, res) => {\n  res.end(\"todo\");\n});\nserver.listen(3000);\n\nconst r = inject(\"GET\", \"/api/accounts\");\nconsole.log(r.statusCode, r.body);\n",
        test: "(()=>{const a=inject('GET','/api/accounts'),b=inject('GET','/api/accounts/1'),c=inject('GET','/api/accounts/9'),d=inject('POST','/api/accounts',{owner:'Ravi',balance:830}),e=inject('POST','/api/accounts',{balance:1});const j=r=>JSON.parse(r.body);return a.statusCode===200&&j(a).length===1&&j(b).owner==='Asha'&&c.statusCode===404&&d.statusCode===201&&j(d).id===2&&e.statusCode===400&&a.headers['content-type']==='application/json'&&server.port===3000})()"
      }
    }
  ],
  mcqs: [
    { q: "What does require() return?", options: ["The file's text", "The module's module.exports", "A Promise", "The global object"], answer: 1 },
    { q: "Why avoid fs.readFileSync inside a request handler?", options: ["It can't read JSON", "It blocks the event loop for every other request", "It is deprecated", "It only works on Windows"], answer: 1 },
    { q: "What error code means the file does not exist?", options: ["EACCES", "ENOENT", "EEXIST", "E404"], answer: 1 },
    { q: "In which order do these log: sync code, setTimeout(0), Promise.then?", options: ["timer, promise, sync", "sync, timer, promise", "sync, promise, timer", "promise, sync, timer"], answer: 2 },
    { q: "How does a Node http handler receive a POST body?", options: ["req.body is always set", "Through req.on('data') chunks and req.on('end')", "From res.end()", "From process.argv"], answer: 1 },
    { q: "Which status code fits a successful account creation?", options: ["200", "201", "204", "302"], answer: 1 }
  ],
  assignment: {
    title: "Assignment: file-backed accounts API",
    brief: "Combine the chapters: a Node server whose data lives in a JSON file. Press Run; use inject() to try requests.",
    requirements: [
      "Load accounts from /data/accounts.json with fs at start-up (empty array if ENOENT)",
      "GET /api/accounts and GET /api/accounts/:id with 404 handling",
      "POST /api/accounts/:id/withdraw with {amount}: 400 for bad amounts, 422 for insufficient funds, saves the file on success",
      "An EventEmitter 'lowBalance' event that logs an alert under ₹1000",
      "Move helpers into a module object exported with module.exports"
    ],
    js: "const fs = require(\"fs\");\nconst http = require(\"http\");\nconst accounts = JSON.parse(fs.readFileSync(\"/data/accounts.json\", \"utf8\"));\n\nconst server = http.createServer((req, res) => {\n  res.writeHead(200, { \"Content-Type\": \"application/json\" });\n  res.end(JSON.stringify(accounts));\n});\nserver.listen(3000);\nconsole.log(inject(\"GET\", \"/api/accounts\").body);\n"
  }
};
