// Session 8: asynchronous JavaScript (Promises, async/await, fetch) appended to the JavaScript lesson.
// Exercises run in the Worker, where fetch() is a mock API: /api/accounts and /api/transactions (50ms delay).
LESSONS["frontend:javascript"].chapters.push(
  {
    id: "promises",
    title: "Promises",
    explain: "Some work finishes later (network calls, timers). A Promise represents that future value. It is pending, then either fulfilled (resolve(value)) or rejected (reject(error)). .then(fn) receives the value, .catch(fn) handles errors, and .finally(fn) always runs. Each .then returns a new promise, so you can chain steps. Promise.all([...]) waits for several promises at once.",
    syntax: `function getBalance(id) {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      if (id === 1) resolve(5200);
      else reject(new Error("Account not found"));
    }, 100);
  });
}
getBalance(1)
  .then(bal => bal * 1.05)
  .then(withInterest => console.log(withInterest)) // 5460
  .catch(err => console.log(err.message));`,
    realWorld: "When you open a banking app, the balance, recent transactions and offers load as separate promises; Promise.all shows the dashboard once all three arrive.",
    exercise: {
      task: "Write function checkPin(pin) that returns a Promise. After 100ms (setTimeout) it resolves with \"Access granted\" if pin === \"1234\", otherwise it rejects with new Error(\"Wrong PIN\"). Then call checkPin(\"1234\").then(msg => console.log(msg)).",
      js: "function checkPin(pin) {\n  // return new Promise(...)\n}\n",
      test: "(async()=>{const p=checkPin('0000');if(!(p instanceof Promise))return false;let m='';try{await p}catch(e){m=e.message}return m==='Wrong PIN'&&(await checkPin('1234'))==='Access granted'&&logs.includes('Access granted')})()"
    }
  },
  {
    id: "async-await",
    title: "async / await",
    explain: "async/await is a cleaner way to write promise code. Mark a function async and it always returns a promise. Inside it, await pauses until a promise settles and gives you its value, so the code reads top to bottom. Use try/catch around await to handle rejections. await only works inside async functions (or at the top of a module).",
    syntax: `const delay = ms => new Promise(r => setTimeout(r, ms));

async function processPayment(amount) {
  try {
    console.log("Verifying...");
    await delay(100);
    if (amount > 10000) throw new Error("Limit exceeded");
    return "Paid " + amount;
  } catch (err) {
    return "Failed: " + err.message;
  }
}
processPayment(500).then(console.log);   // Paid 500`,
    realWorld: "A UPI payment screen awaits OTP verification, then awaits the bank's debit response, then shows the receipt — each step waits for the previous one.",
    exercise: {
      task: "Write async function safeWithdraw(balance, amt). It awaits delay(50) (already given), then returns balance - amt if amt <= balance, otherwise returns the string \"Insufficient funds\". It must be declared async.",
      js: "const delay = ms => new Promise(r => setTimeout(r, ms));\n\nfunction safeWithdraw(balance, amt) {\n  // make this async and use await delay(50)\n}\n",
      test: "(async()=>{const p=safeWithdraw(100,40);return p instanceof Promise&&safeWithdraw.constructor.name==='AsyncFunction'&&(await p)===60&&(await safeWithdraw(100,500))==='Insufficient funds'})()"
    }
  },
  {
    id: "fetch",
    title: "Fetch API and JSON",
    explain: "fetch(url) requests data from a server and returns a promise of a Response. Check res.ok (true for status 200-299), then await res.json() to parse the JSON body into objects and arrays. Network calls can fail, so wrap them in try/catch. In this sandbox fetch is a mock API: \"/api/accounts\" returns [{id, owner, balance}] and \"/api/transactions\" returns [{id, type, amount}]; any other URL returns status 404.",
    syntax: `async function loadAccounts() {
  const res = await fetch("/api/accounts");
  if (!res.ok) throw new Error("HTTP " + res.status);
  const accounts = await res.json();
  accounts.forEach(a => console.log(a.owner, a.balance));
  return accounts;
}
loadAccounts().catch(err => console.log(err.message));`,
    realWorld: "A banking dashboard calls GET /api/accounts on load, turns the JSON into account cards, and shows \"Could not load accounts\" if the server is down.",
    exercise: {
      task: "Write async function totalBalance() that fetches \"/api/accounts\", parses the JSON and returns the sum of every balance. Also write async function getTransactions(url) that returns the parsed JSON if res.ok, otherwise returns [] (try getTransactions(\"/api/missing\")).",
      js: "async function totalBalance() {\n  // fetch, res.json(), sum balances\n}\n\nasync function getTransactions(url) {\n  // return [] when !res.ok\n}\n",
      test: "(async()=>{const t=await totalBalance();const a=await getTransactions('/api/transactions'),b=await getTransactions('/api/missing');return t===18780&&Array.isArray(a)&&a.length===3&&Array.isArray(b)&&b.length===0})()"
    }
  }
);
LESSONS["frontend:javascript"].mcqs.push(
  { q: "What are the three states of a Promise?", options: ["start, run, stop", "pending, fulfilled, rejected", "open, closed, error", "sync, async, await"], answer: 1 },
  { q: "What does an async function always return?", options: ["undefined", "A Promise", "A string", "The awaited value directly"], answer: 1 },
  { q: "After const res = await fetch(url), how do you read a JSON body?", options: ["res.body", "JSON.parse(res)", "await res.json()", "res.data"], answer: 2 },
  { q: "What is res.ok for a 404 response?", options: ["true", "false", "404", "undefined"], answer: 1 }
);
