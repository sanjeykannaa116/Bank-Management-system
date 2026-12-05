// Session 10: Interview Preparation (reveal answers) and Quiz System (random 10 MCQs from all lessons).
const INTERVIEW = {
  HTML: [
    ["What is semantic HTML and why does a bank site need it?", "Tags that describe meaning (<header>, <nav>, <main>, <table>, <button>). Screen readers, search engines and tests understand the page; banks must meet accessibility rules, so a real <button> beats a clickable <div>."],
    ["How do you make a login form accessible?", "Every input has a <label for> (or aria-label), correct type (email, password), autocomplete hints, required where needed, and errors announced with aria-live or aria-describedby."],
    ["GET vs POST in a form?", "GET puts data in the URL (bookmarkable, cached, logged) – fine for search. POST sends it in the body – use it for logins, transfers and anything that changes data."],
    ["What does the viewport meta tag do?", "width=device-width, initial-scale=1 makes mobile browsers use the real screen width instead of a zoomed-out 980px layout, so media queries work."]
  ],
  CSS: [
    ["Explain the box model and box-sizing: border-box.", "Element size = content + padding + border (+ margin outside). border-box makes width include padding and border, so a 300px card stays 300px."],
    ["Flexbox or Grid for an account dashboard?", "Grid for the 2-D page layout (rows and columns of cards); Flexbox for 1-D pieces inside them (a card header with name left, balance right)."],
    ["How does specificity work?", "Inline style > id > class/attribute/pseudo-class > element. Equal specificity: the later rule wins. !important overrides all and should be rare."],
    ["How do you support dark mode?", "Define colors as custom properties on :root, override them under a [data-theme=dark] selector or prefers-color-scheme media query, and use var(--x) everywhere."]
  ],
  JavaScript: [
    ["let vs const vs var?", "const can't be reassigned, let can; both are block-scoped. var is function-scoped and hoisted, which causes bugs – avoid it."],
    ["Why is 0.1 + 0.2 !== 0.3 a problem for money?", "Numbers are binary floating point. Store money in the smallest unit (paise/cents) as integers, or use a decimal library, and format only for display."],
    ["What is event delegation?", "One listener on a parent handles events from children via event.target.closest(). It works for rows added later and uses less memory."],
    ["Promise.all vs Promise.allSettled?", "all rejects as soon as one promise fails; allSettled waits for all and reports each result – use it when a dashboard should show what loaded even if one widget fails."],
    ["How do you prevent XSS when showing a payee name?", "Never insert user text with innerHTML; use textContent (or escape it). Validate on the server too and use a Content-Security-Policy."]
  ],
  "React / jQuery": [
    ["Why does React need a key on list items?", "Keys let React match items between renders. A stable id keeps input focus and state on the right row when the list is sorted or an item is deleted; an array index breaks that."],
    ["Props vs state?", "Props come from the parent and are read-only; state is owned by the component and changed with its setter, which re-renders it. Shared state is lifted to a common parent."],
    ["When would you still use jQuery today?", "Maintaining older bank portals or adding small behaviour to server-rendered pages. New apps use modern DOM APIs or a framework like React."]
  ],
  "TypeScript / Tailwind": [
    ["Partial vs Omit — when do you use each?", "Partial<T> makes every field optional, for PATCH/update payloads. Omit<T, K> removes fields, e.g. Omit<Customer, \"id\"> for a create request where the server assigns the id."],
    ["private in TypeScript vs #private in JavaScript?", "TS private is checked only at compile time and erased in the output; #field is enforced by the JS runtime. Both stop callers from setting a balance directly."],
    ["Why use Tailwind utility classes instead of custom CSS?", "Styles live next to the markup, the generated CSS contains only classes you use, and responsive (md:) and state (hover:, dark:) variants are built in, so a team ships consistent UI without growing a stylesheet."]
  ],
  "Node.js": [
    ["What is the event loop and why must you not block it?", "Node runs your JS on one thread; slow I/O happens in the background and its callbacks are queued. The event loop runs the next callback when the stack is empty, so a long synchronous loop or readFileSync in a handler stalls every other customer's request."],
    ["module.exports vs exports?", "require() returns module.exports. exports is just a shortcut reference to it, so exports.fn = ... works but exports = {...} breaks the link; assign module.exports = {...} to export a whole object."]
  ],
  "Express, REST and Auth": [
    ["What is middleware in Express?", "A function (req, res, next) that runs before the route handler. It can read or change req, end the response (e.g. 401), or call next(). Order matters: express.json() and auth must be registered before the routes that need them."],
    ["PUT vs PATCH?", "PUT replaces the whole resource with the body sent; PATCH updates only the fields sent. Both should be idempotent in practice for a bank API, and neither should let the client change the id."],
    ["401 vs 403?", "401: not authenticated (missing, invalid or expired token). 403: authenticated but not allowed, e.g. a customer calling an admin endpoint or reading another customer's account."],
    ["Session cookie vs JWT?", "A session keeps state on the server and can be revoked instantly; a JWT is self-contained and scales without a session store but can't be revoked before it expires, so keep it short-lived and pair it with a refresh token."]
  ],
  SQL: [
    ["WHERE vs HAVING?", "WHERE filters individual rows before grouping and can't use aggregates; HAVING filters groups after GROUP BY, e.g. HAVING SUM(amount) > 10000."],
    ["Why DECIMAL instead of FLOAT for money?", "FLOAT is binary floating point and can't represent 0.1 exactly, so sums drift (0.1 + 0.2 = 0.30000000000000004). DECIMAL(12,2) stores exact base-10 digits."],
    ["INNER JOIN vs LEFT JOIN?", "INNER JOIN returns only rows with a match in both tables; LEFT JOIN returns every left row and fills the right side with NULLs when there is no match, which is how you find customers with no accounts (WHERE right.id IS NULL)."],
    ["When would you not add an index?", "On small tables, low-selectivity columns or write-heavy tables: every index costs disk and slows INSERT/UPDATE/DELETE. Index columns used in WHERE, JOIN and ORDER BY of frequent queries and confirm with EXPLAIN."]
  ],
  MongoDB: [
    ["MongoDB or SQL for a core banking ledger?", "SQL: balances and transfers need strict schemas, foreign keys, joins and multi-row ACID transactions. MongoDB fits flexible, read-heavy data (customer profiles, activity feeds, logs); it has multi-document transactions too, but if every write needs one, the model is fighting the database."],
    ["Embed or reference?", "Embed what is read together and bounded (branch info, addresses); reference by _id what is shared, unbounded or updated on its own (transactions, EMIs over years). Documents max out at 16 MB."],
    ["Why wrap a transfer in a transaction?", "Debit and credit must both happen or neither: START TRANSACTION, two UPDATEs (debit filtered on balance >= amount), COMMIT, or ROLLBACK on any error so money is never created or lost."],
    ["What does 3NF buy you?", "Each fact is stored once (no repeating groups, every column depends on the whole key and only the key), so updating a branch address touches one row instead of thousands and can't leave rows disagreeing."]
  ],
  DSA: [
    ["How do you find two transactions that sum to a target in O(n)?", "Walk the list once with a Map of value → index; for each amount check whether target − amount is already in the map."],
    ["Which data structure checks balanced brackets in an expression?", "A stack: push opening brackets, pop and compare on closing ones; it is balanced if the stack is empty at the end."]
  ]
};

function interviewPage() {
  return `<h2>Interview Preparation</h2><p class="muted">Answer out loud first, then reveal the model answer.</p>
    ${Object.entries(INTERVIEW).map(([topic, qs]) => `<section class="card chapter"><h3>${esc(topic)}</h3>
      ${qs.map(([q, a]) => `<details class="qa"><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join("")}</section>`).join("")}`;
}

// Pool every lesson MCQ with its topic name; pick 10 at random for each new quiz.
let quizSet = [];
function quizPage() {
  const pool = Object.entries(LESSONS).flatMap(([id, L]) =>
    L.mcqs.map(m => ({ ...m, topic: (TOPICS.find(t => t.id === id) || { name: id }).name })));
  for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
  quizSet = pool.slice(0, 10);
  return `<h2>Quiz System</h2><p class="muted">10 random questions from all lessons (${pool.length} in the pool).</p>
    <section class="card chapter">${quizSet.map((m, i) => `<fieldset class="mcq" id="mq${i}"><legend>${i + 1}. ${esc(m.q)} <span class="muted">· ${esc(m.topic)}</span></legend>
      ${m.options.map((o, j) => `<label><input type="radio" name="mq${i}" value="${j}"> ${esc(o)}</label>`).join("")}</fieldset>`).join("")}
      <p><button class="btn" id="mixQuizBtn">Submit</button> <button class="btn ghost" id="newQuizBtn">New quiz</button>
      <span class="result" id="mixQuizRes"></span></p></section>`;
}

content.addEventListener("click", e => {
  if (e.target.id === "newQuizBtn") content.innerHTML = quizPage();
  if (e.target.id !== "mixQuizBtn") return;
  let score = 0;
  quizSet.forEach((m, i) => {
    const pick = content.querySelector(`input[name="mq${i}"]:checked`), ok = pick && +pick.value === m.answer;
    if (ok) score++;
    const fs = content.querySelector(`#mq${i}`);
    fs.classList.toggle("right", !!ok); fs.classList.toggle("wrong", !ok);
  });
  const res = $("#mixQuizRes");
  res.textContent = `Score: ${score}/${quizSet.length}` + (score >= 8 ? " – great!" : " – review the red questions.");
  res.className = "result " + (score >= 8 ? "ok" : "bad");
});
