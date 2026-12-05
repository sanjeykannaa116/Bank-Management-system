// Session 24: MongoDB, Collections, Documents and Aggregation on an in-Worker mini MongoDB (lang: "mongo").
// Supports db.<name> / db.collection(name): insertOne/insertMany, find/findOne (query operators + projection)
// with cursor sort/skip/limit/toArray/count, countDocuments, updateOne/updateMany ($set/$inc/$unset/$push),
// deleteOne/deleteMany, aggregate ($match/$group/$sort/$project/$limit/$skip/$unwind/$lookup/$count).
function __mongoEngine(seed) {
  const clone = x => JSON.parse(JSON.stringify(x));
  const get = (d, p) => p.split(".").reduce((o, k) => o == null ? undefined : o[k], d);
  const set = (d, p, v) => { const ks = p.split("."), last = ks.pop(); ks.reduce((o, k) => o[k] = o[k] || {}, d)[last] = v; };
  const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const cmp = (a, b) => a < b ? -1 : a > b ? 1 : 0;
  const has = (v, x) => Array.isArray(v) ? v.some(e => eq(e, x)) || eq(v, x) : eq(v, x);
  const OPS = {
    $eq: (v, x) => has(v, x), $ne: (v, x) => !has(v, x), $gt: (v, x) => v != null && v > x, $gte: (v, x) => v != null && v >= x,
    $lt: (v, x) => v != null && v < x, $lte: (v, x) => v != null && v <= x, $in: (v, x) => x.some(e => has(v, e)),
    $nin: (v, x) => !x.some(e => has(v, e)), $exists: (v, x) => (v !== undefined) === !!x,
    $regex: (v, x) => typeof v === "string" && new RegExp(x).test(v)
  };
  function match(d, q) {
    return Object.keys(q || {}).every(k => {
      if (k === "$and") return q[k].every(s => match(d, s));
      if (k === "$or") return q[k].some(s => match(d, s));
      if (k === "$nor") return !q[k].some(s => match(d, s));
      const v = get(d, k), c = q[k];
      if (c && typeof c === "object" && !Array.isArray(c) && Object.keys(c).some(o => o[0] === "$"))
        return Object.keys(c).every(o => { if (!OPS[o]) throw new Error("Unsupported operator " + o); return OPS[o](v, c[o]); });
      return has(v, c);
    });
  }
  const sorter = spec => (a, b) => { for (const k in spec) { const r = cmp(get(a, k), get(b, k)) * spec[k]; if (r) return r; } return 0; };
  function project(d, p) {
    if (!p || !Object.keys(p).length) return d;
    const keys = Object.keys(p).filter(k => k !== "_id"), incl = keys.some(k => p[k] && p[k] !== 0);
    let out;
    if (incl) { out = {}; if (p._id !== 0) out._id = d._id; keys.forEach(k => { const v = typeof p[k] === "string" && p[k][0] === "$" ? get(d, p[k].slice(1)) : get(d, k); if (v !== undefined) set(out, k, v); }); }
    else { out = clone(d); keys.forEach(k => delete out[k]); if (p._id === 0) delete out._id; }
    return out;
  }
  function cursor(arr) {
    const c = arr.slice(), m = { sort: spec => cursor(arr.slice().sort(sorter(spec))), limit: n => cursor(arr.slice(0, n || undefined)),
      skip: n => cursor(arr.slice(n)), toArray: () => arr.slice(), count: () => arr.length };
    for (const k in m) Object.defineProperty(c, k, { value: m[k] });
    return c;
  }
  const val = (d, e) => typeof e === "string" && e[0] === "$" ? get(d, e.slice(1)) : e && typeof e === "object" ? Object.fromEntries(Object.keys(e).map(k => [k, val(d, e[k])])) : e;
  function group(docs, spec) {
    const m = new Map();
    docs.forEach(d => { const id = val(d, spec._id === undefined ? null : spec._id), k = JSON.stringify(id); if (!m.has(k)) m.set(k, { id, ds: [] }); m.get(k).ds.push(d); });
    return [...m.values()].map(({ id, ds }) => {
      const out = { _id: id };
      Object.keys(spec).filter(k => k !== "_id").forEach(k => {
        const op = Object.keys(spec[k])[0], e = spec[k][op], vs = ds.map(d => val(d, e));
        const nums = vs.filter(v => typeof v === "number");
        out[k] = op === "$sum" ? nums.reduce((a, b) => a + b, 0) : op === "$avg" ? (nums.length ? nums.reduce((a, b) => a + b, 0) / nums.length : null)
          : op === "$min" ? Math.min(...nums) : op === "$max" ? Math.max(...nums) : op === "$count" ? ds.length : op === "$push" ? vs
          : op === "$first" ? vs[0] : op === "$last" ? vs[vs.length - 1] : (() => { throw new Error("Unsupported accumulator " + op); })();
      });
      return out;
    });
  }
  const store = {}, idx = {};
  function coll(name) {
    if (!store[name]) store[name] = [];
    const docs = store[name], ix = idx[name] = idx[name] || [{ v: 2, key: { _id: 1 }, name: "_id_" }];
    const ixKey = (i, d) => JSON.stringify(Object.keys(i.key).map(k => get(d, k)));
    const dupCheck = (i, d) => { if (i.unique && docs.some(x => ixKey(i, x) === ixKey(i, d))) throw new Error("E11000 duplicate key error collection: bank." + name + " index: " + i.name + " dup key: " + ixKey(i, d)); };
    let nextId = docs.reduce((m, d) => typeof d._id === "number" ? Math.max(m, d._id) : m, 0) + 1;
    const add = d => { if (!d || typeof d !== "object") throw new Error("insertOne/insertMany need a document object"); d = clone(d); if (d._id === undefined) d._id = nextId++; ix.forEach(i => dupCheck(i, d)); if (docs.some(x => eq(x._id, d._id))) throw new Error("E11000 duplicate key error: _id " + JSON.stringify(d._id)); docs.push(d); return d._id; };
    function upd(d, u) {
      if (!Object.keys(u).every(k => k[0] === "$")) throw new Error("Update document requires atomic operators like $set");
      for (const op in u) for (const k in u[op]) {
        if (op === "$set") set(d, k, clone(u[op][k]));
        else if (op === "$inc") set(d, k, (get(d, k) || 0) + u[op][k]);
        else if (op === "$unset") { const ks = k.split("."), l = ks.pop(), o = ks.length ? get(d, ks.join(".")) : d; if (o) delete o[l]; }
        else if (op === "$push") { const a = get(d, k) || []; a.push(clone(u[op][k])); set(d, k, a); }
        else throw new Error("Unsupported update operator " + op);
      }
    }
    const c = {
      insertOne: d => ({ acknowledged: true, insertedId: add(d) }),
      insertMany: ds => ({ acknowledged: true, insertedIds: ds.map(add) }),
      find: (q, p) => { const r = cursor(docs.filter(d => match(d, q)).map(d => project(clone(d), p)));
        const used = ix.find(i => Object.keys(q || {}).includes(Object.keys(i.key)[0]));
        return Object.defineProperty(r, "explain", { value: () => ({ queryPlanner: { winningPlan: used ? { stage: "FETCH", inputStage: { stage: "IXSCAN", indexName: used.name } } : { stage: "COLLSCAN" } },
          executionStats: { nReturned: r.length, totalDocsExamined: used ? r.length : docs.length } }) }); },
      createIndex: (key, o = {}) => { const n = o.name || Object.keys(key).map(k => k + "_" + key[k]).join("_"); if (ix.some(i => i.name === n)) return n;
        const i = { v: 2, key: clone(key), name: n }; if (o.unique) { i.unique = true; const seen = new Set(); docs.forEach(d => { const k = ixKey(i, d); if (seen.has(k)) throw new Error("E11000 duplicate key error: cannot build unique index " + n); seen.add(k); }); }
        ix.push(i); return n; },
      getIndexes: () => clone(ix),
      dropIndex: n => { const j = ix.findIndex(i => i.name === n && n !== "_id_"); if (j < 0) throw new Error("index not found with name [" + n + "]"); ix.splice(j, 1); return { ok: 1 }; },
      findOne: (q, p) => { const d = docs.find(x => match(x, q)); return d ? project(clone(d), p) : null; },
      countDocuments: q => docs.filter(d => match(d, q)).length,
      updateOne: (q, u) => { const d = docs.find(x => match(x, q)); if (d) upd(d, u); return { matchedCount: d ? 1 : 0, modifiedCount: d ? 1 : 0 }; },
      updateMany: (q, u) => { const ds = docs.filter(x => match(x, q)); ds.forEach(d => upd(d, u)); return { matchedCount: ds.length, modifiedCount: ds.length }; },
      deleteOne: q => { const i = docs.findIndex(x => match(x, q)); if (i >= 0) docs.splice(i, 1); return { deletedCount: i >= 0 ? 1 : 0 }; },
      deleteMany: q => { const before = docs.length; for (let i = docs.length - 1; i >= 0; i--) if (match(docs[i], q)) docs.splice(i, 1); return { deletedCount: before - docs.length }; },
      aggregate: pipe => cursor(pipe.reduce((ds, st) => {
        const op = Object.keys(st)[0], a = st[op];
        if (op === "$match") return ds.filter(d => match(d, a));
        if (op === "$group") return group(ds, a);
        if (op === "$sort") return ds.slice().sort(sorter(a));
        if (op === "$project") return ds.map(d => project(d, a));
        if (op === "$limit") return ds.slice(0, a);
        if (op === "$skip") return ds.slice(a);
        if (op === "$count") return [{ [a]: ds.length }];
        if (op === "$unwind") { const p = (a.path || a).slice(1); return ds.flatMap(d => (get(d, p) || []).map(v => { const o = clone(d); set(o, p, v); return o; })); }
        if (op === "$lookup") return ds.map(d => Object.assign(clone(d), { [a.as]: clone((store[a.from] || []).filter(f => has(get(d, a.localField), get(f, a.foreignField)))) }));
        throw new Error("Unsupported stage " + op);
      }, clone(docs)))
    };
    return c;
  }
  Object.keys(seed).forEach(n => store[n] = clone(seed[n]));
  const db = new Proxy({ collection: coll, getCollectionNames: () => Object.keys(store).sort(), createCollection: n => (coll(n), { ok: 1 }), raw: store },
    { get: (t, k) => k in t || typeof k !== "string" ? t[k] : coll(k) });
  return db;
}
var MONGO_SEED = {
  customers: [{ _id: 1, name: "Asha", city: "Chennai", kyc: true }, { _id: 2, name: "Ravi", city: "Mumbai", kyc: false }, { _id: 3, name: "Meena", city: "Chennai", kyc: true }, { _id: 4, name: "Kiran", city: "Delhi", kyc: true }],
  accounts: [
    { _id: 101, customerId: 1, type: "savings", balance: 5200, tags: ["salary"], branch: { city: "Chennai", ifsc: "BANK0000101" } },
    { _id: 102, customerId: 1, type: "current", balance: 15000, tags: ["business", "gst"], branch: { city: "Chennai", ifsc: "BANK0000101" } },
    { _id: 103, customerId: 2, type: "savings", balance: 830, tags: [], branch: { city: "Mumbai", ifsc: "BANK0000202" } },
    { _id: 104, customerId: 3, type: "savings", balance: 12750, tags: ["salary"], branch: { city: "Chennai", ifsc: "BANK0000101" } },
    { _id: 105, customerId: 4, type: "current", balance: 0, tags: ["dormant"], branch: { city: "Delhi", ifsc: "BANK0000303" } }],
  transactions: [{ _id: 1, accountId: 101, type: "credit", amount: 2000 }, { _id: 2, accountId: 101, type: "debit", amount: 450 }, { _id: 3, accountId: 102, type: "credit", amount: 9000 },
    { _id: 4, accountId: 103, type: "debit", amount: 1200 }, { _id: 5, accountId: 104, type: "credit", amount: 3000 }, { _id: 6, accountId: 102, type: "debit", amount: 2500 }]
};
var MONGO_PRELUDE = "var db=(" + __mongoEngine + ")(" + JSON.stringify(MONGO_SEED) + "),printjson=x=>console.log(JSON.stringify(x,null,1)),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);\n";
const MONGO_SCHEMA = "// customers {_id, name, city, kyc}  accounts {_id, customerId, type, balance, tags[], branch{city, ifsc}}\n// transactions {_id, accountId, type, amount}. Data resets on every run.\n";
const mq = (q, options, answer) => ({ q, options, answer });
LESSONS["database:mongodb"] = {
  lang: "mongo",
  intro: "MongoDB is a document database: instead of rows in tables it stores JSON-like documents (BSON) in collections, and each document can hold nested objects and arrays. It's popular for flexible, fast-changing data such as customer profiles, activity feeds and logs. These exercises run mongosh-style code on a built-in mini MongoDB loaded with banking data. In Node.js you'd use the official driver, where the same calls return Promises (await db.collection('accounts').find(q).toArray()).",
  chapters: [
    {
      id: "mongo-crud", title: "Inserting and finding documents",
      explain: "db.accounts.insertOne(doc) adds a document; MongoDB creates an _id (an ObjectId in real MongoDB, a number here) if you don't give one, and _id must be unique. insertMany([...]) adds several. find(query) returns a cursor of matching documents; an empty query {} matches everything. A query like { city: 'Chennai' } matches by equality; for nested fields use dot notation in quotes ('branch.city'); for arrays, { tags: 'salary' } matches documents whose tags array contains 'salary'. findOne returns the first match or null. Chain .sort({ balance: -1 }) (1 = ascending, -1 = descending), .skip(n) and .limit(n).",
      syntax: `db.customers.insertOne({ name: "Divya", city: "Pune", kyc: false });
db.customers.find({ city: "Chennai" });
db.accounts.find({ "branch.city": "Chennai" }).sort({ balance: -1 }).limit(2);
db.accounts.findOne({ tags: "salary" });`,
      realWorld: "A bank's customer-360 service keeps each customer's profile, preferences and linked devices in one document, so the mobile app loads it with a single findOne({ _id }).",
      exercise: {
        task: "Insert a customer { _id: 5, name: 'Divya', city: 'Chennai', kyc: false }, then store in result the Chennai customers sorted by name (A–Z) and console.log it.",
        js: MONGO_SCHEMA + "db.customers.insertOne(/* ... */);\nconst result = db.customers.find(/* ... */);\nconsole.log(result);\n",
        test: "same(result.map(c=>c.name),['Asha','Divya','Meena'])&&db.customers.countDocuments({})===5"
      }
    },
    {
      id: "mongo-ops", title: "Query operators and projection",
      explain: "Comparison operators go inside the field: { balance: { $gt: 1000 } }. Available: $eq, $ne, $gt, $gte, $lt, $lte, $in: [list], $nin, $exists: true, $regex. Several fields in one query are an implicit AND; use $or: [ {...}, {...} ] for either-or and $and when you need the same field twice. The second argument of find is a projection: { name: 1, city: 1 } returns only those fields (plus _id unless you add _id: 0); { tags: 0 } returns everything except tags. Don't mix 1s and 0s except for _id.",
      syntax: `db.accounts.find({ balance: { $gte: 1000, $lt: 13000 } });
db.accounts.find({ type: { $in: ["current"] }, "branch.city": { $ne: "Delhi" } });
db.customers.find({ $or: [{ city: "Delhi" }, { kyc: false }] }, { name: 1, _id: 0 });`,
      realWorld: "A risk dashboard finds { balance: { $lt: 1000 }, tags: { $nin: ['dormant'] } } to warn customers before a minimum-balance fee.",
      exercise: {
        task: "Store in low the accounts that are savings OR have balance below 1000, projecting only _id and balance, sorted by balance ascending.",
        js: MONGO_SCHEMA + "const low = db.accounts.find(/* query */, /* projection */).sort(/* ... */);\nconsole.log(low);\n",
        test: "same(low.toArray?low.toArray():low,[{_id:105,balance:0},{_id:103,balance:830},{_id:101,balance:5200},{_id:104,balance:12750}])&&/\\$or/.test(src)"
      }
    }
  ],
  mcqs: [
    mq("MongoDB stores data as…", ["Rows in tables", "Documents in collections", "Key-value pairs only", "CSV files"], 1),
    mq("Which query finds balances greater than 1000?", ["{ balance > 1000 }", "{ balance: { $gt: 1000 } }", "{ $gt: { balance: 1000 } }", "{ balance: '>1000' }"], 1),
    mq("{ name: 1, _id: 0 } as a projection returns…", ["Only name", "Everything but name", "name and _id", "An error"], 0),
    mq("How do you query a nested field?", ["branch->city", "{ 'branch.city': 'Chennai' }", "{ branch: city }", "Nested fields can't be queried"], 1)
  ],
  assignment: {
    title: "Assignment: customer search API queries", brief: "Write the MongoDB queries behind a bank's customer search screen.",
    requirements: ["Find by city, sorted by name, paginated (skip/limit, 10 per page)", "Find accounts with balance in a range using $gte/$lte", "Search names by prefix with $regex: '^As'", "Project only the fields the UI shows"],
    js: MONGO_SCHEMA + "const page = 1;\nconsole.log(db.customers.find({ city: 'Chennai' }, { name: 1 }).sort({ name: 1 }).skip((page - 1) * 10).limit(10));\n"
  }
};
LESSONS["database:documents"] = {
  lang: "mongo",
  intro: "Documents change over time: deposits change balances, new tags get added, accounts get closed. Updates in MongoDB use operators like $set and $inc so you change only the fields you mean to, atomically for one document.",
  chapters: [
    {
      id: "mongo-update", title: "updateOne/updateMany, deleteOne/deleteMany",
      explain: "updateOne(filter, update) changes the first match; updateMany changes all matches. The update must use operators: $set: { field: value } sets fields (creating them if missing), $inc: { balance: 500 } adds atomically (negative to subtract), $unset: { field: '' } removes a field, $push: { tags: 'vip' } appends to an array. Passing a plain object without operators is an error in updateOne. The result tells you matchedCount and modifiedCount. deleteOne / deleteMany remove documents and return deletedCount. Always include a precise filter: deleteMany({}) deletes everything.",
      syntax: `db.accounts.updateOne({ _id: 103 }, { $inc: { balance: 500 }, $push: { tags: "topup" } });
db.customers.updateMany({ kyc: false }, { $set: { status: "kyc-pending" } });
db.accounts.deleteOne({ _id: 105 });`,
      realWorld: "A deposit API runs updateOne({ _id: accountId }, { $inc: { balance: amount } }); $inc is atomic, so two simultaneous deposits never overwrite each other.",
      exercise: {
        task: "Deposit 2000 into account 103 with $inc, add the tag 'vip' to every account with balance above 10000 using $push, and delete the dormant account (tags contains 'dormant').",
        js: MONGO_SCHEMA + "\n",
        test: "db.accounts.findOne({_id:103}).balance===2830&&same(db.accounts.find({tags:'vip'}).map(a=>a._id),[102,104])&&db.accounts.countDocuments({})===4&&/\\$inc/.test(src)"
      }
    },
    {
      id: "mongo-model", title: "Collections and data modelling: embed or reference?",
      explain: "A collection is a group of documents, like a table without a fixed schema (you can still enforce one with JSON Schema validation). The key design question is embedding vs referencing. Embed data that is read together and bounded in size (an account's branch info, a customer's addresses). Reference by _id when data is shared, unbounded or updated independently (transactions grow forever, so they live in their own collection with accountId). A document is limited to 16 MB, which is another reason not to embed ever-growing arrays.",
      syntax: `// embedded: one read gets everything
{ _id: 101, type: "savings", branch: { city: "Chennai", ifsc: "BANK0000101" } }
// referenced: transactions point at the account
{ _id: 7, accountId: 101, type: "credit", amount: 500 }`,
      realWorld: "Statements page: load the account (with embedded branch) by _id, then db.transactions.find({ accountId }).sort({ _id: -1 }).limit(20).",
      exercise: {
        task: "Create a loans collection by inserting { _id: 1, customerId: 3, amount: 50000, emis: [] } (referencing Meena). Record two EMI payments by $push-ing { month: 1, paid: 2500 } and { month: 2, paid: 2500 } into emis. Then store in mine Meena's loans: db.loans.find({ customerId: 3 }).",
        js: MONGO_SCHEMA + "\n",
        test: "mine.length===1&&mine[0].emis.length===2&&mine[0].emis[1].month===2&&db.getCollectionNames().includes('loans')"
      }
    }
  ],
  mcqs: [
    mq("Which update adds 500 to balance atomically?", ["{ balance: balance + 500 }", "{ $inc: { balance: 500 } }", "{ $set: { balance: '+500' } }", "{ $add: 500 }"], 1),
    mq("Transactions for an account should usually be…", ["Embedded as an array forever", "Their own collection referencing accountId", "Stored in the customer name", "Kept in a single document"], 1),
    mq("deleteMany({}) does what?", ["Nothing", "Deletes every document in the collection", "Deletes one document", "Drops the database"], 1),
    mq("Maximum size of one MongoDB document?", ["1 MB", "16 MB", "1 GB", "Unlimited"], 1)
  ],
  assignment: {
    title: "Assignment: model the bank in MongoDB", brief: "Design collections for customers, accounts, transactions and loans.",
    requirements: ["Decide embed vs reference for addresses, branch, transactions, EMIs and justify each", "Write insert, deposit ($inc), withdraw (with balance check in the filter: { balance: { $gte: amt } }) and close-account updates", "List the indexes you'd create (e.g. transactions { accountId: 1 })"],
    js: MONGO_SCHEMA + "const r = db.accounts.updateOne({ _id: 103, balance: { $gte: 1000 } }, { $inc: { balance: -1000 } });\nconsole.log(r.modifiedCount ? 'withdrawn' : 'insufficient funds');\n"
  }
};
LESSONS["database:collections"] = LESSONS["database:documents"];
LESSONS["database:aggregation"] = {
  lang: "mongo",
  intro: "The aggregation pipeline is MongoDB's answer to GROUP BY and JOIN: documents flow through stages, each transforming the stream. It powers reports like total deposits per branch or a customer's spending summary.",
  chapters: [
    {
      id: "agg-group", title: "$match, $group, $sort",
      explain: "db.coll.aggregate([ stage, stage, ... ]). $match filters (same syntax as find; put it first so it can use indexes). $group: { _id: '$field', total: { $sum: '$amount' } } buckets documents by _id ('$field' means the field's value; _id: null groups everything) and computes accumulators: $sum (use $sum: 1 to count), $avg, $min, $max, $push, $first, $last, $count: {}. $sort orders the output, $limit/$skip page it, $count: 'n' returns the number of documents.",
      syntax: `db.transactions.aggregate([
  { $match: { type: "debit" } },
  { $group: { _id: "$accountId", spent: { $sum: "$amount" }, n: { $sum: 1 } } },
  { $sort: { spent: -1 } }
]);`,
      realWorld: "Month-end MIS: total balance and account count per branch city, sorted by deposits, feeds the regional managers' dashboard.",
      exercise: {
        task: "Store in byCity the total balance and number of accounts per branch city as { _id: city, total, count }, sorted by total descending.",
        js: MONGO_SCHEMA + "const byCity = db.accounts.aggregate([\n  \n]);\nconsole.log(byCity);\n",
        test: "same(byCity.toArray?byCity.toArray():byCity,[{_id:'Chennai',total:32950,count:3},{_id:'Mumbai',total:830,count:1},{_id:'Delhi',total:0,count:1}])"
      }
    },
    {
      id: "agg-lookup", title: "$lookup, $unwind and $project",
      explain: "$lookup: { from, localField, foreignField, as } is a left outer join: it adds an array field (as) holding the matching documents from another collection. $unwind: '$field' turns one document with an array into one document per element (documents with an empty array are dropped by default), which is how you flatten a lookup result. $project reshapes: { name: 1, city: '$branch.city', _id: 0 } keeps or renames fields.",
      syntax: `db.accounts.aggregate([
  { $lookup: { from: "customers", localField: "customerId", foreignField: "_id", as: "owner" } },
  { $unwind: "$owner" },
  { $project: { _id: 1, balance: 1, ownerName: "$owner.name" } }
]);`,
      realWorld: "A statement export joins transactions with their account and customer in one pipeline instead of N+1 queries from the app.",
      exercise: {
        task: "Store in credits one document per credit transaction as { amount, owner } where owner is the customer's name (transactions → accounts → customers via two $lookup/$unwind pairs), without _id, sorted by amount descending.",
        js: MONGO_SCHEMA + "const credits = db.transactions.aggregate([\n  { $match: { type: 'credit' } },\n  \n]);\nconsole.log(credits);\n",
        test: "same(credits.toArray?credits.toArray():credits,[{amount:9000,owner:'Asha'},{amount:3000,owner:'Meena'},{amount:2000,owner:'Asha'}])&&/\\$lookup/.test(src)"
      }
    }
  ],
  mcqs: [
    mq("Which stage is like SQL GROUP BY?", ["$match", "$group", "$project", "$unwind"], 1),
    mq("How do you count documents per group?", ["{ $sum: 1 }", "{ $count: '$x' }", "{ $len: 1 }", "{ $avg: 1 }"], 0),
    mq("$lookup is closest to which SQL join?", ["INNER JOIN", "LEFT OUTER JOIN", "CROSS JOIN", "FULL JOIN"], 1),
    mq("Why put $match first?", ["Required syntax", "Fewer documents flow on and it can use indexes", "It sorts the data", "It's faster to type"], 1)
  ],
  assignment: {
    title: "Assignment: banking reports with aggregation", brief: "Build the pipelines behind three dashboard widgets.",
    requirements: ["Deposits vs withdrawals totals ($group by type)", "Top 3 customers by total balance ($lookup + $group + $sort + $limit)", "Average balance per account type, rounded in the app", "Explain which indexes help each pipeline"],
    js: MONGO_SCHEMA + "console.log(db.transactions.aggregate([{ $group: { _id: '$type', total: { $sum: '$amount' } } }]));\n"
  }
};
