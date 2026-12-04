// DOM Manipulation lessons. Exercises use `dom` (starter HTML), `js` (starter JS) and `test`:
// an expression evaluated in the sandboxed page right after the learner's code (it sees their
// variables, the live `document` and `logs`). Tests may click buttons or submit forms. Truthy = passed.
LESSONS["frontend:dom-manipulation"] = {
  intro: "The DOM (Document Object Model) is the live tree of objects the browser builds from your HTML. JavaScript reads and changes that tree to update the page without reloading. Edit the HTML and JS tabs, press Run, and watch the preview.",
  chapters: [
    {
      id: "selecting",
      title: "Selecting elements",
      explain: "document.querySelector(css) returns the first element that matches a CSS selector (or null); querySelectorAll returns a static NodeList of all matches, which you can loop with forEach. getElementById is the fast classic for ids. Always select after the element exists: scripts at the end of <body> are safe.",
      syntax: `const title = document.querySelector("h1");
const balance = document.getElementById("balance");
const rows = document.querySelectorAll(".txn");   // NodeList
rows.forEach(row => console.log(row.textContent));
console.log(rows.length);`,
      realWorld: "A banking dashboard grabs the balance element once by id, then all transaction rows by class to count them for the \"12 transactions this month\" label.",
      exercise: {
        task: "Select the element with id balance into const balanceEl, and set const txnCount to the number of elements with class txn. Log txnCount.",
        dom: '<h2 id="balance">$2,500</h2>\n<ul>\n  <li class="txn">Salary +3000</li>\n  <li class="txn">Rent -1200</li>\n  <li class="txn">Coffee -5</li>\n</ul>',
        js: "// const balanceEl = ...\n// const txnCount = ...\n",
        test: "balanceEl === document.getElementById('balance') && txnCount === 3 && logs.includes('3')"
      }
    },
    {
      id: "changing",
      title: "Changing text, attributes and classes",
      explain: "textContent sets plain text (safe: HTML in it is not interpreted). innerHTML parses HTML, so never put user input into it (XSS risk). setAttribute/getAttribute and properties like el.src or el.disabled change attributes. classList.add/remove/toggle/contains manage CSS classes; el.style.prop sets inline styles, but toggling classes keeps styling in CSS.",
      syntax: `const msg = document.querySelector("#msg");
msg.textContent = "Payment sent";
msg.classList.add("success");
msg.classList.toggle("hidden", false);
document.querySelector("#pay").disabled = true;
document.querySelector("a").setAttribute("href", "/statements");`,
      realWorld: "After a transfer, the app writes \"Transfer complete\" into the status line, adds a green success class and disables the Send button so it can't be double-clicked.",
      exercise: {
        task: "Set the #status text to Transfer complete, add the class success to it, and disable the #send button.",
        dom: '<p id="status">Pending...</p>\n<button id="send">Send</button>\n<style>.success { color: green; }</style>',
        js: "// your code here\n",
        test: "(s => s.textContent === 'Transfer complete' && s.classList.contains('success'))(document.querySelector('#status')) && document.querySelector('#send').disabled"
      }
    },
    {
      id: "creating",
      title: "Creating and removing elements",
      explain: "document.createElement(tag) makes a new element; set its text and classes, then insert it with parent.append(el) (end) or prepend(el) (start). el.remove() deletes it. Building elements this way is safer than gluing HTML strings together. For many items, build them in a loop.",
      syntax: `const list = document.querySelector("#list");
const li = document.createElement("li");
li.textContent = "Deposit +500";
li.className = "txn credit";
list.append(li);
list.firstElementChild.remove();   // delete the first item`,
      realWorld: "When a new transaction arrives, the statement page creates a row and prepends it so the newest transaction is always on top.",
      exercise: {
        task: "For each item in the payees array, create an <li> with the payee's name as text and append it to #payees.",
        dom: '<h3>Saved payees</h3>\n<ul id="payees"></ul>',
        js: "const payees = ['Electric Co', 'Water Board', 'Landlord'];\n// your code here\n",
        test: "[...document.querySelectorAll('#payees li')].map(li => li.textContent).join() === 'Electric Co,Water Board,Landlord'"
      }
    },
    {
      id: "events",
      title: "Events",
      explain: "el.addEventListener(\"click\", handler) runs handler on each click; the handler receives an event object (event.target is the clicked element). Common events: click, input, change, submit, keydown. Event delegation: put one listener on a parent and check event.target, which also works for elements added later.",
      syntax: `const btn = document.querySelector("#show");
btn.addEventListener("click", event => {
  console.log("clicked", event.target.id);
});
document.querySelector("ul").addEventListener("click", e => {
  if (e.target.matches("li")) e.target.classList.toggle("done");
});`,
      realWorld: "A \"Show balance\" eye button toggles between showing $2,500 and hiding it as ****, so the balance isn't visible to people nearby.",
      exercise: {
        task: "When #toggle is clicked, switch the #balance text between ****  and $2,500 (it starts as ****). Each click flips it.",
        dom: '<p>Balance: <strong id="balance">****</strong></p>\n<button id="toggle">Show / hide</button>',
        js: "// your code here\n",
        test: "(() => { const b = document.querySelector('#balance'), t = document.querySelector('#toggle'); t.click(); const a = b.textContent; t.click(); return a === '$2,500' && b.textContent === '****'; })()"
      }
    },
    {
      id: "forms",
      title: "Forms",
      explain: "Listen for the form's submit event and call event.preventDefault() to stop the page reloading. Read values with input.value (always a string: convert with Number()). Validate before acting, show errors next to the field, and reset with form.reset().",
      syntax: `const form = document.querySelector("#deposit");
form.addEventListener("submit", e => {
  e.preventDefault();
  const amount = Number(form.amount.value);
  if (!(amount > 0)) return showError("Enter a positive amount");
  console.log("Depositing", amount);
  form.reset();
});`,
      realWorld: "A deposit form refuses empty or negative amounts with an inline error, otherwise updates the balance and clears the input.",
      exercise: {
        task: "On submit of #depositForm (prevent the reload): if the amount is a positive number, add it to balance and show it in #bal; otherwise set #error text to Invalid amount.",
        dom: '<p>Balance: $<span id="bal">100</span></p>\n<form id="depositForm">\n  <input name="amount" type="number" placeholder="Amount">\n  <button>Deposit</button>\n</form>\n<p id="error" style="color:red"></p>',
        js: "let balance = 100;\n// your code here\n",
        test: "(() => { const f = document.querySelector('#depositForm'); f.amount.value = '-5'; f.dispatchEvent(new Event('submit', { cancelable: true })); const bad = document.querySelector('#error').textContent === 'Invalid amount' && balance === 100; f.amount.value = '50'; f.dispatchEvent(new Event('submit', { cancelable: true })); return bad && balance === 150 && document.querySelector('#bal').textContent === '150'; })()"
      }
    },
    {
      id: "storage",
      title: "localStorage",
      explain: "localStorage keeps string key/value pairs in the browser across reloads: setItem(key, value), getItem(key) (null when missing), removeItem(key). Store objects with JSON.stringify and read them back with JSON.parse. Never store passwords or tokens there. (In this sandbox localStorage is simulated and resets on each Run.)",
      syntax: `const prefs = { theme: "dark", currency: "USD" };
localStorage.setItem("prefs", JSON.stringify(prefs));
const saved = JSON.parse(localStorage.getItem("prefs")) || {};
console.log(saved.theme);   // "dark"
localStorage.removeItem("prefs");`,
      realWorld: "A banking app remembers your preferred currency and hidden-balance setting so they stay the same next time you open it.",
      exercise: {
        task: "Write saveFavs(list) that stores the array under the key favs as JSON, and loadFavs() that returns the stored array (or [] when nothing is saved). Then call saveFavs(['Rent', 'Gym']).",
        dom: "<p>Favourites are saved in localStorage.</p>",
        js: "function saveFavs(list) {\n  // your code\n}\nfunction loadFavs() {\n  // your code\n}\n",
        test: "(() => { saveFavs(['Rent', 'Gym']); const a = JSON.parse(localStorage.getItem('favs')); localStorage.removeItem('favs'); return a.join() === 'Rent,Gym' && Array.isArray(loadFavs()) && loadFavs().length === 0; })()"
      }
    }
  ],
  mcqs: [
    { q: "What does document.querySelector(\".txn\") return?", options: ["All .txn elements", "The first .txn element or null", "An array of strings", "Always an error if missing"], answer: 1 },
    { q: "Why prefer textContent over innerHTML for user input?", options: ["It is faster to type", "It does not interpret HTML, avoiding XSS", "innerHTML is deprecated", "textContent supports styles"], answer: 1 },
    { q: "What stops a form submit from reloading the page?", options: ["return true", "event.stopPropagation()", "event.preventDefault()", "form.reset()"], answer: 2 },
    { q: "What type does input.value always return?", options: ["number", "string", "It depends on the input type", "object"], answer: 1 },
    { q: "How do you store an object in localStorage?", options: ["setItem(key, obj)", "setItem(key, JSON.stringify(obj))", "localStorage.obj = obj", "saveObject(key, obj)"], answer: 1 }
  ],
  assignment: {
    title: "Assignment: Interactive transaction list",
    brief: "Build the core of a banking statement page. Use the HTML, CSS and JS tabs, then press Run and try it in the preview.",
    requirements: [
      "A form to add a transaction: description, amount, type (credit/debit); reject empty or non-positive amounts",
      "Render each transaction as a list row with a Delete button (use event delegation)",
      "A filter select: All / Credits / Debits",
      "A running balance that updates after every add or delete (credits add, debits subtract)",
      "Save transactions to localStorage and load them on start"
    ],
    dom: '<form id="add">\n  <input name="desc" placeholder="Description">\n  <input name="amount" type="number" placeholder="Amount">\n  <select name="type"><option>credit</option><option>debit</option></select>\n  <button>Add</button>\n</form>\n<select id="filter"><option>all</option><option>credit</option><option>debit</option></select>\n<h3>Balance: $<span id="balance">0</span></h3>\n<ul id="list"></ul>',
    css: "body { font-family: sans-serif; }\n.credit { color: green; }\n.debit { color: crimson; }",
    js: "let txns = JSON.parse(localStorage.getItem('txns')) || [];\nfunction render() {\n  // draw the list (respecting the filter) and the balance\n}\nrender();\n"
  }
};
