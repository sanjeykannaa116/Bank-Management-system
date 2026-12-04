// Session 7: extra chapters appended to existing lessons (CSS3 and JavaScript).
LESSONS["frontend:css3"].chapters.push(
  {
    id: "positioning",
    title: "Positioning",
    explain: "position decides how an element is placed. static is the default flow. relative nudges an element from its normal spot and becomes the anchor for absolute children. absolute removes the element from the flow and places it with top/right/bottom/left inside the nearest positioned ancestor. fixed sticks to the viewport; sticky scrolls normally until it hits an offset, then sticks. z-index orders overlapping positioned elements.",
    syntax: `.card { position: relative; }
.badge {
  position: absolute;
  top: 8px; right: 8px;   /* corner of .card */
}
header { position: sticky; top: 0; z-index: 10; }
.chat-btn { position: fixed; bottom: 16px; right: 16px; }`,
    realWorld: "A \"NEW\" badge pinned to the corner of a credit-card offer, a sticky header while you scroll a statement, and a fixed help-chat button are all positioning.",
    exercise: {
      task: "Make .card position: relative and pin .badge to its top-right corner: position: absolute; top: 0; right: 0.",
      starter: "<div class=\"card\">Platinum card offer\n  <span class=\"badge\">NEW</span>\n</div>",
      css: ".card { width: 240px; height: 100px; border: 1px solid #ccc; }\n",
      check: (d, w) => { const c = d.querySelector(".card"), b = d.querySelector(".badge"), s = w.getComputedStyle(b);
        const cr = c.getBoundingClientRect(), br = b.getBoundingClientRect();
        return w.getComputedStyle(c).position === "relative" && s.position === "absolute" &&
          Math.abs(cr.top + c.clientTop - br.top) < 1 && Math.abs(cr.right - c.clientLeft - br.right) < 1; }
    }
  },
  {
    id: "transitions",
    title: "Transitions and animations",
    explain: "transition animates a property change smoothly: transition: property duration timing-function. Use it for hover and focus states. @keyframes defines named steps (from/to or percentages) and animation runs them: animation: name duration iteration-count. Animate transform and opacity: they are cheap for the browser. Respect users who prefer less motion with @media (prefers-reduced-motion: reduce).",
    syntax: `.btn { background: #1e40af; transition: background 0.3s ease; }
.btn:hover { background: #1e3a8a; }

@keyframes pulse {
  from { transform: scale(1); }
  to   { transform: scale(1.05); }
}
.alert { animation: pulse 1s infinite alternate; }`,
    realWorld: "The Pay button darkens smoothly on hover and a \"Payment due\" alert gently pulses to catch your eye.",
    exercise: {
      task: "Give .btn a transition on background-color lasting 0.3s, and give .alert an animation named pulse (define @keyframes pulse) lasting 1s.",
      starter: "<button class=\"btn\">Pay now</button>\n<p class=\"alert\">Payment due tomorrow</p>",
      css: ".btn { background-color: #1e40af; color: white; }\n",
      check: (d, w) => { const b = w.getComputedStyle(d.querySelector(".btn")), a = w.getComputedStyle(d.querySelector(".alert"));
        return /background-color|all/.test(b.transitionProperty) && b.transitionDuration === "0.3s" &&
          a.animationName === "pulse" && a.animationDuration === "1s" && /@keyframes\s+pulse/.test(d.querySelector("style").textContent); }
    }
  },
  {
    id: "variables",
    title: "Custom properties (CSS variables)",
    explain: "Custom properties start with -- and are read with var(--name, fallback). Define them on :root for global design tokens (brand colors, spacing). They cascade and can be redefined in a smaller scope, which makes themes (like dark mode) a matter of changing a few variables.",
    syntax: `:root {
  --brand: #1e40af;
  --radius: 8px;
}
.btn { background: var(--brand); border-radius: var(--radius); }
.dark { --brand: #60a5fa; }   /* same rules, new color */`,
    realWorld: "This academy's own dark mode works this way: the theme switch redefines --bg and --text and every component updates.",
    exercise: {
      task: "Define --brand: #1e40af on :root, use it as .btn background-color, and inside .dark redefine --brand as #60a5fa so the second button turns light blue.",
      starter: "<button class=\"btn\">Light</button>\n<div class=\"dark\"><button class=\"btn\">Dark</button></div>",
      css: "",
      check: (d, w) => { const [b1, b2] = d.querySelectorAll(".btn"), css = d.querySelector("style").textContent;
        return /var\(--brand/.test(css) && w.getComputedStyle(b1).backgroundColor === "rgb(30, 64, 175)" &&
          w.getComputedStyle(b2).backgroundColor === "rgb(96, 165, 250)"; }
    }
  }
);
LESSONS["frontend:css3"].mcqs.push(
  { q: "An absolutely positioned element is placed relative to…", options: ["The viewport always", "Its nearest positioned ancestor", "Its previous sibling", "The body margin"], answer: 1 },
  { q: "Which properties are cheapest to animate?", options: ["width and height", "top and left", "transform and opacity", "margin and padding"], answer: 2 },
  { q: "How do you read a custom property with a fallback?", options: ["$brand || red", "var(--brand, red)", "--brand(red)", "env(brand, red)"], answer: 1 }
);

LESSONS["frontend:javascript"].chapters.push(
  {
    id: "strings",
    title: "Strings",
    explain: "Strings are immutable: methods return new strings. Useful methods: trim(), toUpperCase()/toLowerCase(), includes(), startsWith(), slice(start, end), split(sep), replaceAll(a, b), padStart(len, ch) and .length. Combine them in chains. Number(str) and toFixed(2) convert between text and money values.",
    syntax: `const raw = "  Asha Rao ";
const name = raw.trim();               // "Asha Rao"
name.toUpperCase();                    // "ASHA RAO"
name.split(" ");                       // ["Asha", "Rao"]
"4111222233334444".slice(-4);          // "4444"
"42".padStart(5, "0");                 // "00042"
(1234.5).toFixed(2);                   // "1234.50"`,
    realWorld: "Banks never show your full card number: they slice the last 4 digits and pad the rest with *, e.g. ************4444.",
    exercise: {
      task: "Write function maskCard(num) that removes spaces and returns the last 4 digits padded on the left with * to the full length. maskCard(\"4111 2222 3333 4444\") → \"************4444\". Log that result.",
      js: "function maskCard(num) {\n  // your code\n}\n",
      test: "maskCard('4111 2222 3333 4444') === '************4444' && maskCard('12345678') === '****5678' && logs.includes('************4444')"
    }
  },
  {
    id: "classes",
    title: "ES6 classes",
    explain: "A class is a blueprint for objects. constructor() sets initial fields; methods are shared by all instances; new creates an instance. extends makes a subclass, and super() calls the parent constructor (super.method() calls a parent method). Fields starting with # are private and cannot be read outside the class.",
    syntax: `class Account {
  #balance = 0;                       // private field
  constructor(owner) { this.owner = owner; }
  deposit(amt) { this.#balance += amt; return this; }
  get balance() { return this.#balance; }
}
class Savings extends Account {
  constructor(owner, rate) { super(owner); this.rate = rate; }
  addInterest() { return this.deposit(this.balance * this.rate / 100); }
}
const s = new Savings("Asha", 5).deposit(1000).addInterest();
console.log(s.balance);               // 1050`,
    realWorld: "Core banking code models Account, SavingsAccount and LoanAccount as classes so every account type shares deposit/withdraw logic.",
    exercise: {
      task: "Create class Account with a constructor(owner) that sets owner and balance = 0, deposit(amt) that adds to balance, and withdraw(amt) that subtracts only if amt <= balance (return true) or else returns false.",
      js: "class Account {\n  // your code\n}\n",
      test: "(()=>{const a=new Account('Ravi');a.deposit(500);const ok=a.withdraw(200),no=a.withdraw(1000);return a.owner==='Ravi'&&ok===true&&no===false&&a.balance===300})()"
    }
  },
  {
    id: "errors",
    title: "Error handling",
    explain: "throw new Error(message) stops a function and signals a problem. try { } catch (err) { } handles it instead of crashing; err.message holds the text; finally { } always runs (cleanup). Create your own error types by extending Error. Validate inputs early and throw clear messages.",
    syntax: `function withdraw(balance, amt) {
  if (amt <= 0) throw new Error("Amount must be positive");
  if (amt > balance) throw new Error("Insufficient funds");
  return balance - amt;
}
try {
  withdraw(100, 500);
} catch (err) {
  console.log("Failed:", err.message);  // Failed: Insufficient funds
} finally {
  console.log("Audit log written");
}`,
    realWorld: "A transfer API throws \"Insufficient funds\"; the app catches it and shows a friendly message instead of a blank screen.",
    exercise: {
      task: "Write function transfer(balance, amt) that throws Error(\"Invalid amount\") if amt <= 0, throws Error(\"Insufficient funds\") if amt > balance, else returns the new balance. Then call transfer(100, 500) in a try/catch and log err.message.",
      js: "function transfer(balance, amt) {\n  // your code\n}\n",
      test: "(()=>{const m=f=>{try{f();return''}catch(e){return e.message}};return transfer(100,40)===60&&m(()=>transfer(100,0))==='Invalid amount'&&m(()=>transfer(100,500))==='Insufficient funds'&&logs.includes('Insufficient funds')})()"
    }
  }
);
LESSONS["frontend:javascript"].mcqs.push(
  { q: "What does \"abc\".toUpperCase() do to the original string?", options: ["Changes it to ABC", "Nothing; it returns a new string", "Throws an error", "Deletes it"], answer: 1 },
  { q: "In a subclass constructor, what must be called before using this?", options: ["this()", "super()", "parent()", "init()"], answer: 1 },
  { q: "Which block always runs, error or not?", options: ["try", "catch", "finally", "throw"], answer: 2 }
);
