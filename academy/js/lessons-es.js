// Session 26: Elasticsearch (lang: "es"). A mini Elasticsearch runs inside the Worker: mappings (text vs keyword),
// a standard-ish analyzer, an inverted index, match/term/terms/range/bool/match_all queries with TF-IDF scoring,
// sort, from/size and terms/avg/sum/min/max aggregations. API mirrors the official JS client (v8), but synchronous.
function __esEngine() {
  const analyze = t => String(t == null ? "" : t).toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
  const idx = {};
  const get = name => { if (!idx[name]) throw new Error("index_not_found_exception: no such index [" + name + "]"); return idx[name]; };
  const typeOf = (I, f) => (I.mappings[f] || {}).type || (typeof I.docs.values().next().value?.[f] === "number" ? "double" : "text");
  function create({ index, mappings }) {
    if (idx[index]) throw new Error("resource_already_exists_exception: index [" + index + "] already exists");
    idx[index] = { mappings: (mappings && mappings.properties) || {}, docs: new Map(), inv: {}, auto: 0 };
    return { acknowledged: true, index };
  }
  function indexDoc({ index, id, document }) {
    if (!idx[index]) create({ index });
    const I = idx[index], _id = String(id != null ? id : "auto" + ++I.auto), result = I.docs.has(_id) ? "updated" : "created";
    if (I.docs.has(_id)) for (const f in I.inv) for (const t in I.inv[f]) delete I.inv[f][t][_id];
    for (const f in document) {
      if (!I.mappings[f]) I.mappings[f] = { type: typeof document[f] === "number" ? "double" : "text" }; // dynamic mapping
      if (I.mappings[f].type !== "text") continue;
      const inv = I.inv[f] || (I.inv[f] = {});
      for (const t of analyze(document[f])) (inv[t] || (inv[t] = {}))[_id] = ((inv[t] || {})[_id] || 0) + 1;
    }
    I.docs.set(_id, { ...document });
    return { _index: index, _id, result };
  }
  // Returns Map(id -> score) of matching docs
  function run(I, q) {
    const all = [...I.docs.keys()], out = new Map(), [kind] = Object.keys(q || { match_all: {} }), body = (q || { match_all: {} })[kind];
    if (kind === "match_all") { all.forEach(id => out.set(id, 1)); return out; }
    if (kind === "match") {
      const [f] = Object.keys(body), v = typeof body[f] === "object" ? body[f].query : body[f], op = (body[f] || {}).operator || "or";
      if (typeOf(I, f) !== "text") return run(I, { term: { [f]: v } });
      const terms = analyze(v), N = I.docs.size;
      for (const id of all) {
        let s = 0, hit = 0;
        for (const t of terms) { const p = (I.inv[f] || {})[t] || {}, df = Object.keys(p).length;
          if (p[id]) { hit++; s += Math.sqrt(p[id]) * (1 + Math.log(N / (df + 1))); } }
        if (op === "and" ? hit === terms.length && hit : hit) out.set(id, +s.toFixed(4));
      }
      return out;
    }
    if (kind === "term" || kind === "terms") {
      const [f] = Object.keys(body), vals = kind === "terms" ? body[f] : [typeof body[f] === "object" ? body[f].value : body[f]];
      for (const id of all) { const v = I.docs.get(id)[f];
        if (typeOf(I, f) === "text" ? vals.some(x => analyze(v).includes(String(x))) : vals.some(x => x === v)) out.set(id, 1); }
      return out;
    }
    if (kind === "range") {
      const [f] = Object.keys(body), r = body[f];
      for (const id of all) { const v = I.docs.get(id)[f];
        if (v != null && (r.gt == null || v > r.gt) && (r.gte == null || v >= r.gte) && (r.lt == null || v < r.lt) && (r.lte == null || v <= r.lte)) out.set(id, 1); }
      return out;
    }
    if (kind === "bool") {
      const arr = x => x == null ? [] : Array.isArray(x) ? x : [x];
      const must = arr(body.must).map(c => run(I, c)), filter = arr(body.filter).map(c => run(I, c)),
        should = arr(body.should).map(c => run(I, c)), not = arr(body.must_not).map(c => run(I, c));
      const msm = body.minimum_should_match != null ? body.minimum_should_match : must.length || filter.length ? 0 : should.length ? 1 : 0;
      for (const id of all) {
        if (!must.every(m => m.has(id)) || !filter.every(m => m.has(id)) || not.some(m => m.has(id))) continue;
        const sh = should.filter(m => m.has(id));
        if (sh.length < msm) continue;
        const s = [...must, ...sh].reduce((a, m) => a + m.get(id), 0);
        out.set(id, +(s || (filter.length ? 0 : 1)).toFixed(4));
      }
      return out;
    }
    throw new Error("parsing_exception: unknown query [" + kind + "]");
  }
  function aggs(I, ids, spec) {
    const res = {};
    for (const name in spec) {
      const [k] = Object.keys(spec[name]), { field, size = 10 } = spec[name][k], vals = ids.map(id => I.docs.get(id)[field]).filter(v => v != null);
      if (k === "terms") {
        const c = {}; vals.forEach(v => c[v] = (c[v] || 0) + 1);
        res[name] = { buckets: Object.entries(c).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).slice(0, size).map(([key, doc_count]) => ({ key, doc_count })) };
      } else if (k === "avg") res[name] = { value: vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : null };
      else if (k === "sum") res[name] = { value: vals.reduce((a, b) => a + b, 0) };
      else if (k === "min" || k === "max") res[name] = { value: vals.length ? Math[k](...vals) : null };
      else throw new Error("unknown aggregation [" + k + "]");
    }
    return res;
  }
  function search({ index, query, sort, from = 0, size = 10, aggs: ag } = {}) {
    const I = get(index), m = run(I, query);
    let ids = [...m.keys()];
    const keys = (sort ? (Array.isArray(sort) ? sort : [sort]) : ["_score"]).map(s => typeof s === "string" ? [s, s === "_score" ? "desc" : "asc"] : [Object.keys(s)[0], Object.values(s)[0].order || Object.values(s)[0]]);
    ids.sort((a, b) => { for (const [f, o] of keys) { const x = f === "_score" ? m.get(a) : I.docs.get(a)[f], y = f === "_score" ? m.get(b) : I.docs.get(b)[f];
      if (x !== y) return (x < y ? -1 : 1) * (o === "desc" ? -1 : 1); } return 0; });
    const r = { hits: { total: { value: ids.length, relation: "eq" }, hits: ids.slice(from, from + size).map(id => ({ _index: index, _id: id, _score: m.get(id), _source: { ...I.docs.get(id) } })) } };
    if (ag) r.aggregations = aggs(I, ids, ag);
    return r;
  }
  return { index: indexDoc, search, get: ({ index, id }) => ({ _id: String(id), found: get(index).docs.has(String(id)), _source: get(index).docs.get(String(id)) }),
    count: ({ index, query }) => ({ count: run(get(index), query).size }),
    indices: { create, exists: ({ index }) => !!idx[index], delete: ({ index }) => (delete idx[index], { acknowledged: true }),
      getMapping: ({ index }) => ({ [index]: { mappings: { properties: get(index).mappings } } }) },
    analyze: ({ text }) => ({ tokens: analyze(text).map((token, position) => ({ token, position })) }),
    __inv: index => get(index).inv };
}
var ES_PRELUDE = "var es=(" + __esEngine.toString() + ")();\n" +
`es.indices.create({index:"transactions",mappings:{properties:{description:{type:"text"},merchant:{type:"keyword"},type:{type:"keyword"},amount:{type:"double"},date:{type:"date"},accountId:{type:"keyword"}}}});
[["1","Salary credit ACME Corp","ACME","credit",52000,"2026-11-01","A101"],["2","Grocery store purchase - FreshMart","FreshMart","debit",1850,"2026-11-03","A101"],
["3","ATM cash withdrawal MG Road","ATM","debit",5000,"2026-11-04","A102"],["4","Online purchase Amazon electronics","Amazon","debit",23999,"2026-11-06","A101"],
["5","Refund Amazon purchase","Amazon","credit",1200,"2026-11-08","A102"],["6","Electricity bill payment BESCOM","BESCOM","debit",2340,"2026-11-10","A103"],
["7","Grocery purchase FreshMart weekly grocery","FreshMart","debit",960,"2026-11-12","A103"],["8","ATM cash withdrawal airport ATM","ATM","debit",2000,"2026-11-15","A102"]]
.forEach(([id,description,merchant,type,amount,date,accountId])=>es.index({index:"transactions",id,document:{description,merchant,type,amount,date,accountId}}));
var ids=r=>r.hits.hits.map(h=>h._id);var same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
`;
const ES_SCHEMA = "// index transactions: description(text) merchant/type/accountId(keyword) amount(double) date(date). 8 docs, ids \"1\"..\"8\"; resets every run.\n// ids(result) -> array of hit _ids\n";
const esLesson = (intro, chapters, mcqs, assignment) => ({ lang: "es", intro, chapters, mcqs, assignment });
LESSONS["database:elasticsearch"] = esLesson(
  "Elasticsearch is a distributed search and analytics engine built on Apache Lucene. You send JSON documents into an index; it analyzes text fields into tokens and builds an inverted index, so full-text search over millions of documents takes milliseconds. Banks use it for transaction search, fraud dashboards and log analytics. The exercises use a built-in mini Elasticsearch with the official JavaScript client's API (es.indices.create, es.index, es.search), synchronous for simplicity.",
  [
    { id: "es-docs", title: "Indices, documents and mappings",
      explain: "An index is like a table; a document is a JSON object with an _id. The mapping defines field types: text fields are analyzed for full-text search, keyword fields are stored as exact values (for filters, sorting, aggregations), plus numeric (double, long) and date. Fields you don't map are added by dynamic mapping, which guesses (and is often wrong in production, so define mappings up front). With the REST API: PUT /transactions { mappings }, then POST /transactions/_doc/1 { ...doc }. Re-indexing the same _id overwrites (result: 'updated').",
      syntax: `// REST: PUT /cards  { "mappings": { "properties": { "holder": { "type": "text" }, "status": { "type": "keyword" } } } }
es.indices.create({ index: "cards", mappings: { properties: { holder: { type: "text" }, status: { type: "keyword" }, limit: { type: "double" } } } });
es.index({ index: "cards", id: "c1", document: { holder: "Asha Rao", status: "active", limit: 50000 } });
console.log(es.get({ index: "cards", id: "c1" })._source);`,
      realWorld: "Mapping merchant as keyword lets the fraud team filter and bucket by exact merchant name, while description stays text for free-form search.",
      exercise: { task: "Create index 'customers' with name (text), city (keyword) and score (double). Index two documents: id 'u1' {name:'Asha Rao', city:'Pune', score:780} and id 'u2' {name:'Ravi Kumar', city:'Delhi', score:640}. Store es.get for u2 in doc.",
        js: ES_SCHEMA + "let doc;\n// create the index with mappings, index two docs\n\nconsole.log(doc);\n",
        test: "same(es.indices.getMapping({index:'customers'}).customers.mappings.properties,{name:{type:'text'},city:{type:'keyword'},score:{type:'double'}})&&doc&&doc._source.city==='Delhi'&&es.count({index:'customers'}).count===2" } },
    { id: "es-analyzer", title: "Analyzers and the inverted index",
      explain: "When a text field is indexed, the analyzer turns it into tokens: the standard analyzer splits on whitespace and punctuation and lowercases ('ATM cash withdrawal - MG Road' → atm, cash, withdrawal, mg, road). The inverted index maps every token to the documents (and counts) containing it, like the index at the back of a book. Queries are analyzed the same way, which is why searching 'atm' finds 'ATM'. Keyword fields are not analyzed: 'FreshMart' only matches 'FreshMart'. Try GET /_analyze { text } to see tokens.",
      syntax: `console.log(es.analyze({ text: "Refund: Amazon purchase" }).tokens.map(t => t.token)); // ["refund","amazon","purchase"]
console.log(Object.keys(es.__inv("transactions").description.grocery)); // doc ids containing "grocery"`,
      realWorld: "Customer support types 'freshmart grocery' and still finds 'Grocery store purchase - FreshMart' because both sides went through the same analyzer.",
      exercise: { task: "Write buildIndex(docs) that takes an object {id: text} and returns an inverted index {token: [ids...]} using the same rules (lowercase, split on anything that isn't a-z or 0-9, ids in input order, no duplicates).",
        js: "function buildIndex(docs) {\n  \n}\nconsole.log(buildIndex({ a: 'ATM cash', b: 'cash-back ATM ATM' }));\n",
        test: "same(buildIndex({a:'ATM cash',b:'cash-back ATM ATM'}),{atm:['a','b'],cash:['a','b'],back:['b']})&&same(buildIndex({x:'Hi, HI!'}),{hi:['x']})" } },
    { id: "es-query", title: "match, term and bool queries with relevance",
      explain: "match analyzes the query text and finds docs containing any token (operator: 'and' requires all); results are ranked by _score, which grows with term frequency in the doc and with rarer terms (TF-IDF; real Elasticsearch uses BM25). term looks for an exact value and is meant for keyword/numeric fields. bool combines clauses: must (must match, adds score), filter (must match, no score, cacheable: use it for yes/no conditions), should (optional, adds score; required if there's no must/filter) and must_not.",
      syntax: `const r = es.search({ index: "transactions", query: { bool: {
  must: [{ match: { description: "amazon purchase" } }],
  filter: [{ term: { type: "debit" } }] } } });
console.log(r.hits.total.value, r.hits.hits.map(h => [h._id, h._score, h._source.description]));`,
      realWorld: "Statement search: the customer's words go in must/match for ranking; the account and date range go in filter so they never affect the score.",
      exercise: { task: "Store in r a search on transactions for debits (filter term type) whose description matches 'grocery' (must). Then store in top the _id of the best-scoring hit. Doc 7 mentions grocery twice, so it should win.",
        js: ES_SCHEMA + "const r = es.search({ index: \"transactions\", query: {} });\nconst top = null;\nconsole.log(ids(r), top);\n",
        test: "same(ids(r),['7','2'])&&top==='7'&&/filter/.test(src)&&/must/.test(src)" } }
  ],
  [mq("Which field type should a merchant name use for exact filters and aggregations?", ["text", "keyword", "double", "nested"], 1),
   mq("What does the inverted index map?", ["Doc ids to fields", "Tokens to the documents containing them", "Shards to nodes", "Users to roles"], 1),
   mq("A bool clause that must match but does not affect _score:", ["must", "should", "filter", "must_not"], 2),
   mq("Why does searching 'atm' find 'ATM cash'?", ["Fuzzy matching", "Both are lowercased by the analyzer", "keyword fields ignore case", "Synonyms"], 1),
   mq("term { description: 'ATM Cash' } on a text field finds nothing because:", ["term is slow", "term isn't analyzed but the stored tokens are lowercase single words", "description is keyword", "ids are strings"], 1)],
  { title: "Assignment: transaction search API", brief: "Add full-text transaction search to your banking API.",
    requirements: ["Define an explicit mapping for transactions (text description, keyword merchant/type/accountId, double amount, date)", "Bulk-index your SQL/Mongo transactions into Elasticsearch", "GET /accounts/:id/transactions/search?q= uses bool: must match + filter accountId", "Show _score ordering for three sample queries in your README"],
    js: ES_SCHEMA + "console.log(ids(es.search({ index: 'transactions', query: { bool: { must: { match: { description: 'atm' } }, filter: { term: { accountId: 'A102' } } } } })));\n" });
LESSONS["database:indexing"] = LESSONS["database:elasticsearch"];
LESSONS["database:searching"] = esLesson(
  "Search is rarely just 'find words': users want filters (amount ranges, dates), sorting, pages of results and summaries like 'spend per merchant'. Elasticsearch does all of it in one request: query + sort + from/size + aggs.",
  [
    { id: "es-range", title: "Range filters, sort and pagination",
      explain: "range takes gt/gte/lt/lte and works on numbers and ISO dates ('2026-11-01'). sort takes fields with asc/desc (sort on keyword/numeric/date fields, not text). from/size paginate: page p (1-based) of size n is from: (p - 1) * n. hits.total.value is the full count for the page bar. Deep pagination (from > 10,000) is blocked by default; real apps use search_after.",
      syntax: `const page2 = es.search({ index: "transactions", query: { range: { amount: { gte: 1000 } } },
  sort: [{ amount: "desc" }], from: 2, size: 2 });
console.log(page2.hits.total.value, ids(page2));`,
      realWorld: "The statement screen shows 20 rows per page, newest first, filtered to the selected month with a date range.",
      exercise: { task: "Write page(p, n) that returns es.search results for debits (term type) dated in November 2026 between '2026-11-03' and '2026-11-12' inclusive, sorted by amount descending, page p of size n. Use bool filter.",
        js: ES_SCHEMA + "function page(p, n) {\n  return es.search({ index: \"transactions\" });\n}\nconsole.log(ids(page(1, 2)), ids(page(2, 2)));\n",
        test: "same(ids(page(1,2)),['4','3'])&&same(ids(page(2,2)),['6','2'])&&same(ids(page(3,2)),['7'])&&page(1,2).hits.total.value===5" } },
    { id: "es-aggs", title: "Aggregations: terms and metrics",
      explain: "aggs run over every document the query matched (not just the current page). A terms aggregation returns buckets { key, doc_count } sorted by count; metric aggregations (avg, sum, min, max) return { value }. Set size: 0 when you only want the numbers. Aggregations need keyword/numeric fields, which is one more reason to map merchant as keyword.",
      syntax: `const r = es.search({ index: "transactions", size: 0, query: { term: { type: "debit" } },
  aggs: { by_merchant: { terms: { field: "merchant" } }, avg_amount: { avg: { field: "amount" } } } });
console.log(r.aggregations.by_merchant.buckets, r.aggregations.avg_amount.value);`,
      realWorld: "A spend-analytics widget shows the top merchants and the average ticket size for the last 30 days, all from one aggregation query.",
      exercise: { task: "Store in r one search over debits with size 0 and two aggs: top (terms on merchant, size 2) and total (sum of amount). Then store in topMerchants the bucket keys and in spent the total value.",
        js: ES_SCHEMA + "const r = es.search({ index: \"transactions\" });\nconst topMerchants = [], spent = 0;\nconsole.log(topMerchants, spent);\n",
        test: "same(topMerchants,['ATM','FreshMart'])&&spent===36149&&r.hits.hits.length===0&&/aggs/.test(src)" } }
  ],
  [mq("Page 3 with 20 results per page uses from:", ["3", "40", "60", "20"], 1),
   mq("Aggregations are computed over:", ["Only the returned page", "All documents matching the query", "The whole cluster", "Only keyword fields' first 10 docs"], 1),
   mq("Which query finds amounts of 500 up to (not including) 1000?", ["range gte 500 lt 1000", "range gt 500 lte 1000", "term 500", "match 500..1000"], 0),
   mq("Why sort on keyword instead of text?", ["text is tokenized, so it has no single sortable value", "keyword is faster to type", "text can't be stored", "No reason"], 0)],
  { title: "Assignment: statement explorer", brief: "Build a filterable, paginated statement view backed by Elasticsearch.",
    requirements: ["Filters: date range, min/max amount, type; free-text box uses match", "Server returns 20 hits per page with total and page count", "Sidebar shows terms(merchant) buckets and avg/sum metrics for the current filters", "Explain in the README why aggregations ignore from/size"],
    js: ES_SCHEMA + "console.log(es.search({ index: 'transactions', size: 0, aggs: { t: { terms: { field: 'type' } } } }).aggregations.t.buckets);\n" });
LESSONS["database:kibana"] = esLesson(
  "Kibana is the UI for the Elastic Stack: Discover to explore documents, KQL (Kibana Query Language) in the search bar, Lens and Dashboards for charts, and Alerts. Under the hood every KQL bar or chart becomes an Elasticsearch query, so knowing how they map makes you faster at both.",
  [
    { id: "kql", title: "Discover and KQL → Elasticsearch queries",
      explain: "In Discover you pick a data view (an index pattern like transactions*), a time range, and type KQL: field:value matches (type:debit), and/or/not combine, ranges use >, >=, <, <= (amount >= 1000), field:(a or b) is a terms list, and a bare word searches all fields. KQL type:debit and amount >= 1000 and not merchant:ATM becomes bool { filter: [term type, range amount gte 1000], must_not: [term merchant ATM] }. Dashboards save visualizations (Lens bar charts from a terms aggregation, metric tiles from sum/avg) and share one time picker.",
      syntax: `// KQL: merchant:(Amazon or FreshMart) and amount < 2000
es.search({ index: "transactions", query: { bool: { filter: [
  { terms: { merchant: ["Amazon", "FreshMart"] } }, { range: { amount: { lt: 2000 } } } ] } } });`,
      realWorld: "An on-call engineer filters payment logs with service:upi and status >= 500 and not env:staging, then saves it as a dashboard panel with an alert.",
      exercise: { task: "Translate the KQL  type:debit and amount >= 2000 and not merchant:ATM  into an Elasticsearch bool query, store the search result in r (sort by amount ascending).",
        js: ES_SCHEMA + "// KQL: type:debit and amount >= 2000 and not merchant:ATM\nconst r = es.search({ index: \"transactions\", query: {} });\nconsole.log(ids(r));\n",
        test: "same(ids(r),['6','4'])&&/must_not/.test(src)&&/range/.test(src)" } }
  ],
  [mq("KQL amount >= 1000 becomes which Elasticsearch query?", ["term", "range gte", "match", "exists"], 1),
   mq("What does a Kibana data view point at?", ["One document", "An index pattern such as transactions*", "A user role", "A shard"], 1),
   mq("A Lens bar chart of top merchants is built on:", ["a terms aggregation", "a match query", "an analyzer", "a mapping"], 0)],
  { title: "Assignment: fraud dashboard", brief: "Build a Kibana dashboard for transaction monitoring.",
    requirements: ["Data view on transactions*, time field date", "Panels: debits per day, top 5 merchants, total and average amount", "Saved search: amount >= 20000 and type:debit", "Document the KQL of each panel and its equivalent ES query"],
    js: ES_SCHEMA + "console.log(ids(es.search({ index: 'transactions', query: { range: { amount: { gte: 20000 } } } })));\n" });
if (typeof CHALLENGES !== "undefined") CHALLENGES.push({ id: "es-search", title: "Search box with filters (Elasticsearch)", level: "Medium", minutes: 10, lang: "es",
  task: "Store in r a search for description matching 'atm withdrawal' (operator and), only for accountId A102, with amount over 1000, sorted by amount descending.",
  starter: ES_SCHEMA + "const r = es.search({ index: \"transactions\", query: {} });\nconsole.log(ids(r));\n",
  test: "same(ids(r),['3','8'])&&/operator/.test(src)" });
