// Session 25: MongoDB Atlas lesson (lang: "mongo"), a MongoClient stand-in for Node driver syntax, and a Mongo Daily Challenge.
// The stand-in validates connection strings like the real driver (unescaped @ or # in the password -> MongoParseError),
// requires connect() before use, and returns Promises (cursors expose async toArray), backed by the mini engine's db.
var ATLAS_PRELUDE = `var process={env:{DB_USER:"bankapp",DB_PASS:"p@ss#1",DB_HOST:"cluster0.ab12c.mongodb.net"}};
class __MongoClient{constructor(uri){const m=/^mongodb(\\+srv)?:\\/\\/([^/?]*)/.exec(uri||"");const auth=m?m[2]:"";
if(!m||(auth.match(/@/g)||[]).length!==1||/[#\\s]/.test(auth)||!/^[^:]+:[^:]+@[\\w.-]+$/.test(auth))throw new Error("MongoParseError: Invalid connection string (URL-encode the password with encodeURIComponent)");
this.uri=uri;this.user=auth.split(":")[0];this.connected=false;__MongoClient.last=this;}
async connect(){await null;this.connected=true;return this;}
async close(){this.connected=false;__MongoClient.closed=true;}
db(name){const c=this;const wrap=cur=>({sort:s=>wrap(cur.sort(s)),limit:n=>wrap(cur.limit(n)),skip:n=>wrap(cur.skip(n)),toArray:async()=>cur.toArray()});
return{databaseName:name,collection:n=>{const col=db.collection(n);return new Proxy(col,{get:(t,k)=>typeof t[k]!=="function"?t[k]:(...a)=>{
if(!c.connected)throw new Error("MongoNotConnectedError: Client must be connected before running operations");
const r=t[k](...a);return k==="find"||k==="aggregate"?wrap(r):Promise.resolve(r);}});}};}}
var require=m=>{if(m==="mongodb")return{MongoClient:__MongoClient};throw new Error("Cannot find module '"+m+"'");};
`;
MONGO_PRELUDE += ATLAS_PRELUDE;
LESSONS["database:mongodb-atlas"] = {
  lang: "mongo",
  intro: "MongoDB Atlas is MongoDB's managed cloud service: it runs replica-set clusters on AWS, GCP or Azure for you, with backups, monitoring, scaling and security built in. Your Node.js API connects to it with the official mongodb driver and a connection string. The exercises use a built-in MongoClient stand-in (same API, async) backed by the mini MongoDB, plus createIndex/explain on the shell API.",
  chapters: [
    {
      id: "atlas-connect", title: "Clusters and connection strings (Node driver)",
      explain: "An Atlas project holds clusters (M0 is the free tier; each cluster is a 3-node replica set). Atlas gives you an SRV connection string: mongodb+srv://USER:PASSWORD@cluster0.xxxxx.mongodb.net/DBNAME?retryWrites=true&w=majority. Never hard-code it: read the parts from environment variables (process.env) and URL-encode the password with encodeURIComponent, because characters like @, # or / break the URL. With the driver: const client = new MongoClient(uri); await client.connect(); const db = client.db('bank'); every operation returns a Promise, and find() returns a cursor you finish with await cursor.toArray(). Create one client per app (it holds a connection pool) and close it on shutdown, typically in finally.",
      syntax: `const { MongoClient } = require("mongodb");
const uri = \`mongodb+srv://\${process.env.DB_USER}:\${encodeURIComponent(process.env.DB_PASS)}@\${process.env.DB_HOST}/bank\`;
const client = new MongoClient(uri);
async function main() {
  try {
    await client.connect();
    const accounts = client.db("bank").collection("accounts");
    console.log(await accounts.find({ balance: { $gt: 1000 } }).sort({ balance: -1 }).toArray());
  } finally { await client.close(); }
}
main();`,
      realWorld: "The bank's Express API builds the URI from secrets injected by the deployment (GitHub Actions secrets, AWS Secrets Manager), so the password never lands in Git.",
      exercise: {
        task: "process.env has DB_USER, DB_PASS (it contains @ and #) and DB_HOST. Build the SRV uri for database 'bank' (encode the password), connect with MongoClient, store in total the number of accounts (countDocuments), store in rich the _ids of accounts with balance > 10000 sorted by balance descending, and close the client in a finally block.",
        js: "const { MongoClient } = require(\"mongodb\");\nlet total, rich;\nconst uri = `mongodb+srv://${process.env.DB_USER}:${process.env.DB_PASS}@${process.env.DB_HOST}/bank`; // fix me\nconst client = new MongoClient(uri);\nasync function main() {\n  // connect, query, close in finally\n}\nmain().then(() => console.log(total, rich)).catch(e => console.log(e.message));\n",
        test: "wait(100).then(()=>total===5&&same(rich,[102,104])&&__MongoClient.closed===true&&/encodeURIComponent/.test(src)&&/finally/.test(src))"
      }
    },
    {
      id: "atlas-security", title: "Network access, database users and roles",
      explain: "Atlas blocks every connection by default. Under Network Access you add IP access-list entries in CIDR notation: 203.0.113.7/32 is one address, 203.0.113.0/24 is 256 addresses, 0.0.0.0/0 allows the whole internet (only for quick tests). Under Database Access you create users with least-privilege built-in roles: read, readWrite, dbAdmin, on a specific database. The API gets readWrite on bank; a reporting job gets read only. Production adds VPC peering or Private Endpoints so traffic never touches the public internet.",
      syntax: `// CIDR check: compare the first <bits> bits of the two addresses
const toInt = ip => ip.split(".").reduce((n, o) => n * 256 + Number(o), 0);
const inCidr = (ip, cidr) => { const [base, bits] = cidr.split("/");
  const size = 2 ** (32 - Number(bits));
  return Math.floor(toInt(ip) / size) === Math.floor(toInt(base) / size); };`,
      realWorld: "An outage post-mortem: the new app server's IP wasn't on the access list, so the driver timed out with a server selection error rather than an auth error.",
      exercise: {
        task: "Write allowed(ip, accessList) that returns true when ip falls inside any CIDR entry of accessList (entries always have /bits, 0–32). Use only arithmetic, no regex libraries.",
        js: "function allowed(ip, accessList) {\n  \n}\nconsole.log(allowed('203.0.113.7', ['203.0.113.0/24']));\n",
        test: "allowed('203.0.113.7',['203.0.113.0/24'])&&!allowed('203.0.114.7',['203.0.113.0/24'])&&allowed('10.1.2.3',['192.168.0.1/32','10.0.0.0/8'])&&!allowed('192.168.0.2',['192.168.0.1/32'])&&allowed('8.8.8.8',['0.0.0.0/0'])&&allowed('172.16.5.4',['172.16.0.0/16'])&&!allowed('172.17.0.1',['172.16.0.0/16'])"
      }
    },
    {
      id: "atlas-indexes", title: "Indexes, explain() and unique keys",
      explain: "Without an index MongoDB scans every document (COLLSCAN in explain()). db.coll.createIndex({ accountId: 1 }) builds a B-tree so equality and range queries on accountId use IXSCAN; compound indexes follow the leftmost-prefix rule like SQL. { unique: true } also rejects duplicates with an E11000 error. getIndexes() lists them (every collection has _id_). In Atlas, the Performance Advisor suggests indexes from slow-query logs, and executionStats.totalDocsExamined vs nReturned tells you how wasteful a query is.",
      syntax: `db.transactions.find({ accountId: 101 }).explain().queryPlanner.winningPlan.stage; // COLLSCAN
db.transactions.createIndex({ accountId: 1 });                              // "accountId_1"
db.transactions.find({ accountId: 101 }).explain().queryPlanner.winningPlan.inputStage.stage; // IXSCAN
db.customers.createIndex({ email: 1 }, { unique: true });`,
      realWorld: "A statement endpoint examining 2 million documents per request dropped to 20 after adding { accountId: 1, date: -1 }, and Atlas CPU fell from 90% to 15%.",
      exercise: {
        task: "Store in before the totalDocsExamined of find({ accountId: 102 }) on transactions, create an index on accountId, store in after the same number again. Then create a unique index on customers.name, try to insert another customer named 'Asha' in try/catch, and store the error message in dupError.",
        js: MONGO_SCHEMA + "let before, after, dupError;\n\nconsole.log(before, after, dupError);\n",
        test: "before===6&&after===2&&db.transactions.getIndexes().length===2&&/E11000/.test(dupError)&&db.customers.countDocuments({name:'Asha'})===1"
      }
    }
  ],
  mcqs: [
    mq("Why use encodeURIComponent on the Atlas password?", ["It encrypts it", "Characters like @ and # would break the connection string", "Atlas requires base64", "It hashes it with bcrypt"], 1),
    mq("Which access-list entry allows exactly one IP?", ["203.0.113.7/0", "203.0.113.7/32", "203.0.113.0/24", "0.0.0.0/0"], 1),
    mq("Least-privilege role for a read-only reporting job?", ["atlasAdmin", "readWrite", "read on the bank database", "dbOwner"], 2),
    mq("explain() shows COLLSCAN. What does it mean?", ["An index was used", "Every document was scanned", "The query failed", "Results were cached"], 1),
    mq("How many MongoClient instances should an API create?", ["One per request", "One per app, reused (it pools connections)", "One per collection", "None, use HTTP"], 1)
  ],
  assignment: {
    title: "Assignment: move the bank API to Atlas", brief: "Deploy the MongoDB data layer of your banking API on a free M0 cluster.",
    requirements: ["Create an M0 cluster, a readWrite user for bank and an access-list entry for your IP only", "Connect from Node with process.env + encodeURIComponent, one shared client, close on SIGINT", "Create indexes for statements ({ accountId: 1 }) and login (unique email) and show explain() before/after", "Write a README section on why 0.0.0.0/0 is not acceptable in production"],
    js: "const { MongoClient } = require(\"mongodb\");\nconst client = new MongoClient(`mongodb+srv://${process.env.DB_USER}:${encodeURIComponent(process.env.DB_PASS)}@${process.env.DB_HOST}/bank`);\nclient.connect().then(async () => { console.log(await client.db('bank').collection('accounts').countDocuments({})); await client.close(); });\n"
  }
};
if (typeof CHALLENGES !== "undefined") CHALLENGES.push({ id: "mongo-low", title: "Low-balance alert list (MongoDB)", level: "Medium", minutes: 10, lang: "mongo",
  task: "Store in alerts one document per account with balance below 1000 as { name, balance } (name = the owner's name from customers), without _id, sorted by balance ascending.",
  starter: MONGO_SCHEMA + "const alerts = db.accounts.aggregate([\n  \n]);\nconsole.log(alerts);\n",
  test: "same(alerts.toArray?alerts.toArray():alerts,[{name:'Kiran',balance:0},{name:'Ravi',balance:830}])" });
