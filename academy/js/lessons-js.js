// JavaScript lessons. Exercises use `js` (starter code) and `test`: an expression
// evaluated in the sandbox right after the learner's code (it can see their variables
// and functions, plus `logs`, the array of console.log lines). Truthy = passed.
LESSONS["frontend:javascript"] = {
  intro: "JavaScript makes pages interactive and also runs on servers (Node.js). Here you write real JS, press Run, and see console.log output in the console panel below the editor.",
  chapters: [
    {
      id: "variables",
      title: "Variables and data types",
      explain: "Use const for values that never get reassigned and let for values that change; avoid the old var. Primitive types: string, number, boolean, null, undefined, bigint, symbol. Everything else (arrays, functions, dates) is an object. typeof tells you the type. Template literals (`Hi ${name}`) build strings.",
      syntax: `const bank = "MyBank";      // string
let balance = 2500;          // number
const isActive = true;       // boolean
let nickname = null;         // intentionally empty
console.log(typeof balance); // "number"
console.log(\`\${bank}: $\${balance}\`);`,
      realWorld: "An account object starts with an owner name (string), a balance (number) and a frozen flag (boolean); the balance is a let because deposits change it.",
      exercise: {
        task: "Declare a const owner set to \"Asha\" and a let balance set to 1000. Then add 250 to balance and log the line: Asha has 1250",
        js: "// your code here\n",
        test: "owner === 'Asha' && balance === 1250 && logs.includes('Asha has 1250')"
      }
    },
    {
      id: "operators",
      title: "Operators",
      explain: "Arithmetic: + - * / % **. Comparison: always prefer === and !== (strict, no type conversion) over == and !=. Logical: && (and), || (or), ! (not), ?? (default only for null/undefined). Assignment shortcuts: +=, -=, ++.",
      syntax: `const price = 40, qty = 3;
const total = price * qty;          // 120
console.log(10 % 3);                // 1 (remainder)
console.log(2 ** 3);                // 8
console.log("5" == 5, "5" === 5);   // true false
const fee = userFee ?? 2;           // 2 when userFee is null/undefined`,
      realWorld: "Interest = principal * rate / 100; an ATM uses amount % 100 === 0 to accept only multiples of 100.",
      exercise: {
        task: "Given principal = 5000 and rate = 8, create const interest (principal * rate / 100) and const canWithdraw that is true when 2350 is a multiple of 100 (use %).",
        js: "const principal = 5000;\nconst rate = 8;\n// your code here\n",
        test: "interest === 400 && canWithdraw === false"
      }
    },
    {
      id: "conditionals",
      title: "Conditionals",
      explain: "if / else if / else run code depending on a condition. The ternary cond ? a : b picks between two values. switch compares one value against many cases (remember break). Falsy values: false, 0, \"\", null, undefined, NaN — everything else is truthy.",
      syntax: `if (balance < 0) {
  status = "overdrawn";
} else if (balance < 100) {
  status = "low";
} else {
  status = "ok";
}
const label = isPremium ? "Gold" : "Standard";`,
      realWorld: "A card payment is approved only if the card is active and the amount does not exceed the available balance; otherwise it is declined with a reason.",
      exercise: {
        task: "Write function approve(amount, balance) that returns \"declined\" when amount > balance, \"review\" when amount is over 10000, and \"approved\" otherwise.",
        js: "function approve(amount, balance) {\n  // your code here\n}\n",
        test: "approve(500, 100) === 'declined' && approve(20000, 50000) === 'review' && approve(50, 100) === 'approved'"
      }
    },
    {
      id: "loops",
      title: "Loops",
      explain: "for (init; condition; step) repeats a known number of times. while repeats while a condition holds. for...of walks the values of an array; for...in walks object keys. break exits a loop; continue skips to the next round.",
      syntax: `for (let i = 1; i <= 3; i++) console.log("Month", i);
let savings = 0;
while (savings < 1000) savings += 300;
for (const amt of [120, 45, 300]) {
  if (amt > 200) continue;
  console.log(amt);
}`,
      realWorld: "A statement generator loops over every transaction of the month to compute the running balance line by line.",
      exercise: {
        task: "Using a loop, add up the transactions array into let total, then log each month number 1 to 3 as \"Month 1\", \"Month 2\", \"Month 3\".",
        js: "const transactions = [200, -50, 125, -75];\nlet total = 0;\n// your code here\n",
        test: "total === 200 && ['Month 1','Month 2','Month 3'].every(m => logs.includes(m))"
      }
    },
    {
      id: "functions",
      title: "Functions",
      explain: "Functions package reusable logic. Declarations (function f() {}) are hoisted; arrow functions (const f = (a, b) => a + b) are short and great as callbacks. Parameters can have defaults. return sends a value back; without it the function returns undefined.",
      syntax: `function deposit(balance, amount) {
  return balance + amount;
}
const withdraw = (balance, amount) => balance - amount;
const fee = (amount, rate = 1) => amount * rate / 100;
console.log(deposit(100, 50), withdraw(100, 30), fee(500));`,
      realWorld: "A bank's simple interest calculator is one function reused by the website, the mobile app and the monthly statement job.",
      exercise: {
        task: "Write an arrow function simpleInterest(p, r, t = 1) that returns p * r * t / 100.",
        js: "// const simpleInterest = ...\n",
        test: "simpleInterest(1000, 5, 2) === 100 && simpleInterest(2000, 10) === 200"
      }
    },
    {
      id: "arrays",
      title: "Arrays and objects",
      explain: "Arrays are ordered lists: push, length, indexes from 0. Their power methods return new values: map (transform each), filter (keep some), reduce (combine into one), find. Objects group named properties: account.owner, account[\"balance\"]; destructuring pulls them out: const { owner } = account.",
      syntax: `const txns = [
  { type: "credit", amount: 500 },
  { type: "debit", amount: 120 }
];
const debits = txns.filter(t => t.type === "debit");
const amounts = txns.map(t => t.amount);          // [500, 120]
const sum = amounts.reduce((acc, n) => acc + n, 0); // 620
const { type } = txns[0];                          // "credit"`,
      realWorld: "A spending dashboard filters debit transactions, maps them to amounts and reduces them to the month's total spend.",
      exercise: {
        task: "Use filter, map and reduce to set const totalDebits to the sum of amounts of the \"debit\" transactions.",
        js: "const txns = [\n  { type: 'credit', amount: 1000 },\n  { type: 'debit', amount: 200 },\n  { type: 'debit', amount: 50 }\n];\n// const totalDebits = ...\n",
        test: "totalDebits === 250"
      }
    }
  ],
  mcqs: [
    { q: "Which keyword declares a variable that cannot be reassigned?", options: ["var", "let", "const", "static"], answer: 2 },
    { q: "What does \"5\" === 5 evaluate to?", options: ["true", "false", "TypeError", "undefined"], answer: 1 },
    { q: "Which array method returns a new array with only matching items?", options: ["map", "filter", "reduce", "forEach"], answer: 1 },
    { q: "What does a function without a return statement return?", options: ["null", "0", "undefined", "An empty string"], answer: 2 },
    { q: "Which value is truthy?", options: ["0", "\"\"", "\"0\"", "null"], answer: 2 }
  ],
  assignment: {
    title: "Assignment: Loan EMI and balance calculator",
    brief: "Write the logic a bank uses to quote a monthly loan payment (EMI) and track an account balance. Press Run and check the console.",
    requirements: [
      "emi(principal, annualRate, months): monthly rate r = annualRate / 12 / 100; EMI = P * r * (1 + r)^n / ((1 + r)^n - 1), rounded to 2 decimals",
      "Log the EMI for a 500000 loan at 9% for 60 months (≈ 10379.18)",
      "An account object with owner, balance and a transactions array",
      "deposit and withdraw functions; withdraw refuses amounts above the balance",
      "Log a statement: each transaction plus the final balance"
    ],
    js: "function emi(principal, annualRate, months) {\n  // your code here\n}\nconsole.log(emi(500000, 9, 60));\n"
  }
};
