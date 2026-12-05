// Daily Challenges: short timed JS problems. Each runs in the Web Worker runner (runJS)
// and is checked by a test expression; solved state is saved as "chal:<id>".
const CHALLENGES = [
  { id: "interest", title: "Simple interest", level: "Easy", minutes: 5,
    task: "Write simpleInterest(p, rate, years) returning p * rate * years / 100.",
    starter: "function simpleInterest(p, rate, years) {\n  \n}\nconsole.log(simpleInterest(1000, 5, 2)); // 100",
    test: "simpleInterest(1000,5,2)===100 && simpleInterest(2500,4,3)===300" },
  { id: "mask", title: "Mask card number", level: "Easy", minutes: 5,
    task: "Write mask(card) that replaces all but the last 4 characters with *. mask(\"1234567812345678\") → \"************5678\".",
    starter: "function mask(card) {\n  \n}\nconsole.log(mask(\"1234567812345678\"));",
    test: "mask('1234567812345678')==='************5678' && mask('9876')==='9876' && mask('123456')==='**3456'" },
  { id: "balance", title: "Running balance", level: "Medium", minutes: 10,
    task: "Write balances(start, txns) returning an array of the balance after each transaction. balances(100, [50, -30]) → [150, 120].",
    starter: "function balances(start, txns) {\n  \n}\nconsole.log(balances(100, [50, -30]));",
    test: "JSON.stringify(balances(100,[50,-30]))==='[150,120]' && JSON.stringify(balances(0,[]))==='[]'" },
  { id: "group", title: "Spending by category", level: "Medium", minutes: 10,
    task: "Write byCategory(txns) where txns is [{cat, amount}], returning an object of totals per category. byCategory([{cat:\"food\",amount:5},{cat:\"food\",amount:7}]) → {food: 12}.",
    starter: "function byCategory(txns) {\n  \n}\nconsole.log(byCategory([{cat:'food',amount:5},{cat:'rent',amount:900},{cat:'food',amount:7}]));",
    test: "(r=>r.food===12&&r.rent===900&&Object.keys(r).length===2)(byCategory([{cat:'food',amount:5},{cat:'rent',amount:900},{cat:'food',amount:7}]))" },
  // DOM challenges: `dom` is the starter HTML; they run in the sandboxed iframe (runDOM).
  { id: "toggle", title: "Show/hide balance", level: "Easy", minutes: 5,
    task: "When #eye is clicked, toggle the class hidden on #bal (click twice = visible again).",
    dom: '<p id="bal">$5,200</p>\n<button id="eye">👁 Show/Hide</button>\n<style>.hidden { filter: blur(6px); }</style>',
    starter: "// your code here\n",
    test: "(b=>{const e=document.querySelector('#eye');e.click();const a=b.classList.contains('hidden');e.click();return a&&!b.classList.contains('hidden')})(document.querySelector('#bal'))" },
  { id: "counter", title: "Live character counter", level: "Medium", minutes: 10,
    task: "As the user types in #memo (input event), show the characters left (max 20) in #left, e.g. typing \"Rent\" shows 16.",
    dom: '<input id="memo" maxlength="20" placeholder="Payment memo">\n<p><span id="left">20</span> characters left</p>',
    starter: "// your code here\n",
    test: "(m=>{m.value='Rent';m.dispatchEvent(new Event('input'));const a=document.querySelector('#left').textContent.trim()==='16';m.value='';m.dispatchEvent(new Event('input'));return a&&document.querySelector('#left').textContent.trim()==='20'})(document.querySelector('#memo'))" },
  // TypeScript challenge: lang "ts" type-checks with the real compiler (runTS) before running.
  { id: "ts-fee", title: "Typed fee calculator (TypeScript)", level: "Medium", minutes: 10, lang: "ts",
    task: "Write fee(kind: \"neft\" | \"imps\" | \"upi\", amount: number): number. upi is free, neft is 2.5 flat, imps is 1% of amount (min 5). Must compile in strict mode with typed parameters and return type.",
    starter: "function fee(kind, amount) {\n  \n}\nconsole.log(fee(\"imps\", 1000)); // 10",
    needs: [["\"(neft|imps|upi)\"\\s*\\|", "type kind as a union of string literals"], ["\\)\\s*:\\s*number", "add the return type : number"]],
    test: "fee('upi',5000)===0&&fee('neft',100)===2.5&&fee('imps',1000)===10&&fee('imps',100)===5" },
  // React challenge: lib "react" inlines React into the DOM runner.
  { id: "rx-counter", title: "Tap-to-add savings jar (React)", level: "Medium", minutes: 10, lib: "react",
    task: "Render an App component into #root with useState. It shows <p id=\"jar\">Saved: 0</p> and a button #add100 that adds 100 each click (two clicks → Saved: 200).",
    dom: '<div id="root"></div>',
    starter: "const h = React.createElement;\nfunction App() {\n  return h(\"p\", { id: \"jar\" }, \"Saved: 0\");\n}\nReactDOM.createRoot(document.getElementById(\"root\")).render(h(App));\n",
    test: "(async()=>{const q=s=>document.querySelector(s);if(!q('#add100'))return false;q('#add100').click();await new Promise(r=>setTimeout(r,30));q('#add100').click();await new Promise(r=>setTimeout(r,30));return q('#jar').textContent==='Saved: 200'})()" }
];
// Today's featured challenge rotates by date.
const dailyChallenge = () => CHALLENGES[Math.floor(Date.now() / 864e5) % CHALLENGES.length];
const chalStart = {};
function challengesPage() {
  const solved = CHALLENGES.filter(c => Progress.isDone("chal:" + c.id)).length, today = dailyChallenge();
  const now = Date.now();
  return `<h2>Daily Challenges</h2><p class="muted">Small timed coding problems. Beat the target time; your code runs in a sandboxed worker.</p>
    <div class="card" style="margin-bottom:16px">Solved: ${solved}/${CHALLENGES.length} ${bar(Math.round(solved / CHALLENGES.length * 100))}
      <p>⭐ Today's challenge: <a href="#challenges" data-jump="chal-${today.id}">${esc(today.title)}</a></p></div>
    ${CHALLENGES.map(c => { chalStart[c.id] = now; const ok = Progress.isDone("chal:" + c.id);
      return `<section class="card chapter" id="chal-${c.id}">
      <h3>${esc(c.title)} <span class="muted">· ${c.level} · target ${c.minutes} min</span> ${ok ? '<span class="pass">✔ solved</span>' : ""}</h3>
      <p>${esc(c.task)}</p><div${c.lang === "ts" ? " data-ts" : c.lang === "node" ? " data-node" : c.lang === "sql" ? " data-sql" : c.lang === "mongo" ? " data-mongo" : c.lang === "es" ? " data-es" : ""}>${c.dom != null ? domRunner("c-" + c.id, c.dom, c.starter, undefined, c.lib) : jsRunner("c-" + c.id, c.starter)}</div>
      <p><button class="btn" data-chal="${c.id}">Submit</button> <span class="result" id="res-c-${c.id}"></span></p></section>`; }).join("")}`;
}
document.getElementById("content").addEventListener("click", async e => {
  const id = e.target.dataset.chal;
  if (!id) return;
  const c = CHALLENGES.find(x => x.id === id), r = c.dom != null ? await runDOM("c-" + id, c.test) : c.lang === "ts" ? await runTS(pane2(c.id), c.test, c.needs) : c.lang === "sql" ? await runJS(sqlProgram(pane2(c.id)), c.test) : c.lang === "mongo" ? await runJS(MONGO_PRELUDE + "var src=" + JSON.stringify(pane2(c.id)) + ";\n" + pane2(c.id), c.test) : c.lang === "es" ? await runJS(ES_PRELUDE + "var src=" + JSON.stringify(pane2(c.id)) + ";\n" + pane2(c.id), c.test) : await runJS((c.lang === "node" ? NODE_PRELUDE : "") + pane2(c.id), c.test);
  showConsole("c-" + id, r);
  const secs = Math.round((Date.now() - chalStart[id]) / 1000), res = $("#res-c-" + id);
  if (r.ok) Progress.toggle("chal:" + id, true);
  res.textContent = r.ok ? `✔ Solved in ${Math.floor(secs / 60)}m ${secs % 60}s${secs <= c.minutes * 60 ? " — under target! 🏆" : ""}` : "✘ Not yet — check the console and try again.";
  res.className = "result " + (r.ok ? "ok" : "bad");
});
const pane2 = id => content.querySelector(`[data-js="c-${id}"]`).value;
