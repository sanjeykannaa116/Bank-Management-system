// Session 13: TypeScript (Frontend Phase 3). lang: "ts" makes Run/Check type-check the code with the real TypeScript
// compiler (js/vendor/typescript-src.js, ~3.9MB, loaded only on first use), then run the compiled JS in the Worker.
let tsLoading;
function loadTS() {
  return tsLoading = tsLoading || new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = "js/vendor/typescript-src.js";
    s.onload = resolve; s.onerror = () => { tsLoading = null; reject(new Error("Could not load the TypeScript compiler")); };
    document.head.appendChild(s);
  });
}
function tsCompile(code) {
  const ts = window.ts, opts = { target: ts.ScriptTarget.ES2017, strict: true, lib: ["lib.app.d.ts"], types: [] };
  const files = Object.assign({ "main.ts": code }, window.TS_LIBS);
  let js = "";
  const host = { getSourceFile: (n, v) => files[n] != null ? ts.createSourceFile(n, files[n], v) : undefined,
    writeFile: (n, t) => { js = t; }, getDefaultLibFileName: () => "lib.app.d.ts", getDefaultLibLocation: () => "",
    useCaseSensitiveFileNames: () => true, getCanonicalFileName: n => n, getCurrentDirectory: () => "", getNewLine: () => "\n",
    fileExists: n => files[n] != null, readFile: n => files[n], directoryExists: () => true, getDirectories: () => [] };
  const p = ts.createProgram(["main.ts"], opts, host);
  const errors = ts.getPreEmitDiagnostics(p).map(d => {
    const pos = d.file && d.file.getLineAndCharacterOfPosition(d.start);
    return (pos ? `Line ${pos.line + 1}: ` : "") + ts.flattenDiagnosticMessageText(d.messageText, "\n");
  });
  p.emit();
  return { js: js.replace(/^"use strict";\n/, "").replace(/^export \{\};\n?/m, ""), errors };
}
// needs: [[regexSource, hint]] the TS source must contain (e.g. a type annotation), since types vanish after compiling.
async function runTS(code, test, needs) {
  try { await loadTS(); } catch (e) { return { logs: [], ok: false, error: e.message }; }
  const { js, errors } = tsCompile(code);
  if (errors.length) return { logs: [], ok: false, error: "Type errors (fix them before the code runs):\n" + errors.join("\n") };
  const miss = (needs || []).find(([re]) => !new RegExp(re).test(code));
  const r = await runJS(js, test);
  if (miss && test) return { ...r, ok: false, error: "Type check passed, but: " + miss[1] };
  return r;
}

LESSONS["frontend:typescript"] = {
  lang: "ts",
  intro: "TypeScript is JavaScript plus types. You describe the shape of your data once, and the compiler catches mistakes (wrong types, typos, missing fields, possible undefined) before the code ever runs. Types are erased when compiling, so the output is plain JavaScript. Every editor here runs the real TypeScript compiler in strict mode: type errors are listed with line numbers, and the code only runs when there are none.",
  chapters: [
    {
      id: "ts-basics",
      title: "Basic types and type inference",
      explain: "Annotate a variable with name: type. The basic types are string, number, boolean, arrays (number[] or Array<number>), tuples ([string, number]) and any/unknown. TypeScript also infers types: const rate = 0.05 is already a number, so you only annotate where it is not obvious (function parameters, empty arrays, public APIs). Avoid any — it switches checking off.",
      syntax: `let owner: string = "Asha";
let balance: number = 5200;
let active: boolean = true;
const history: number[] = [2000, -450];
const entry: [string, number] = ["ATM", -500]; // tuple
const rate = 0.05;          // inferred as number
// balance = "lots";        // ✘ Type 'string' is not assignable to type 'number'`,
      realWorld: "In a payments codebase, a balance accidentally stored as the string \"5200\" turns 5200 + 100 into \"5200100\". With balance: number the compiler rejects it before it reaches production.",
      exercise: {
        task: "The starter has type errors. Fix the values (not the types) so it compiles, then log the total of deposits. Keep the annotations: accountNo: string, deposits: number[], total: number.",
        js: "const accountNo: string = 40021;\nconst deposits: number[] = [1000, \"250\", 750];\nlet total: number = 0;\nfor (const d of deposits) total += d;\nconsole.log(accountNo, total);\n",
        needs: [[":\\s*string", "keep accountNo: string"], [":\\s*number\\[\\]", "keep deposits: number[]"]],
        test: "accountNo==='40021'&&total===2000&&logs.some(l=>l.includes('2000'))"
      }
    },
    {
      id: "ts-functions",
      title: "Typed functions: parameters, return types, optional and default",
      explain: "Type every parameter and, ideally, the return type: function f(a: number, b: number): number. A parameter with ? is optional (its type includes undefined), and a default value (fee = 0) makes it optional too. void means the function returns nothing. Arrow functions are typed the same way, and a function type is written (amount: number) => number.",
      syntax: `function applyFee(amount: number, fee: number = 25): number {
  return amount - fee;
}
function greet(name: string, title?: string): string {
  return title ? \`\${title} \${name}\` : name;
}
const double: (n: number) => number = n => n * 2;
applyFee(1000);        // 975
// applyFee("1000");   // ✘ string is not assignable to number`,
      realWorld: "A transfer service exposes transfer(from: string, to: string, amount: number): Promise<Receipt>. Every caller across the codebase is checked, so swapping arguments or forgetting the amount fails at compile time.",
      exercise: {
        task: "Write function calcInterest(principal: number, years: number, rate: number = 0.05): number returning simple interest principal * rate * years rounded with Math.round. Annotate all parameters and the return type.",
        js: "function calcInterest(principal, years, rate) {\n  \n}\nconsole.log(calcInterest(10000, 2));\n",
        needs: [["principal\\s*:\\s*number", "annotate principal: number"], ["\\)\\s*:\\s*number", "add the return type : number"]],
        test: "calcInterest(10000,2)===1000&&calcInterest(5000,3,0.1)===1500&&calcInterest(333,1)===17"
      }
    },
    {
      id: "ts-interfaces",
      title: "Interfaces and type aliases",
      explain: "An interface names the shape of an object: which properties exist and their types. Mark optional properties with ? and fixed ones with readonly. type Alias = ... does the same for any type, including unions. Interfaces can extend others. Passing an object with a missing or misspelled property is a compile error.",
      syntax: `interface Account {
  readonly id: number;
  owner: string;
  balance: number;
  nickname?: string;
}
interface SavingsAccount extends Account { rate: number; }
type Money = number;
function deposit(acc: Account, amount: Money): Account {
  return { ...acc, balance: acc.balance + amount };
}
// acc.id = 9;  // ✘ Cannot assign to 'id' because it is a read-only property`,
      realWorld: "The API returns accounts as JSON; one Account interface shared by the frontend means renaming balance to availableBalance shows every place that must change.",
      exercise: {
        task: "Declare interface Transaction { id: number; type: \"credit\" | \"debit\"; amount: number; note?: string }. Write function net(list: Transaction[]): number that adds credits and subtracts debits.",
        js: "// interface Transaction { ... }\n\nfunction net(list) {\n  \n}\nconsole.log(net([{ id: 1, type: \"credit\", amount: 500 }, { id: 2, type: \"debit\", amount: 200 }]));\n",
        needs: [["interface\\s+Transaction", "declare interface Transaction"], ["list\\s*:\\s*Transaction\\[\\]", "type the parameter list: Transaction[]"]],
        test: "net([{id:1,type:'credit',amount:500},{id:2,type:'debit',amount:200},{id:3,type:'credit',amount:50}])===350&&net([])===0"
      }
    },
    {
      id: "ts-unions",
      title: "Union types, literal types and narrowing",
      explain: "A union A | B means the value is one of several types. Literal types restrict a value to exact strings or numbers: type Status = \"active\" | \"frozen\". Before using a union, narrow it with typeof, ===, in or a discriminant property (kind) — inside each branch TypeScript knows the exact type. Strict mode also treats null/undefined as separate types, so you must handle them.",
      syntax: `type Status = "active" | "frozen" | "closed";
type Payment =
  | { kind: "card"; last4: string }
  | { kind: "upi"; vpa: string };
function label(p: Payment): string {
  if (p.kind === "card") return "Card •••• " + p.last4; // p is the card type here
  return "UPI " + p.vpa;
}
function parse(v: string | number): number {
  return typeof v === "string" ? Number(v) : v;
}`,
      realWorld: "A checkout supports card, UPI and net banking. With a discriminated union, adding a new payment method makes the compiler point at every switch that does not handle it yet.",
      exercise: {
        task: "Write function describe(p: Payment): string for the given type: card → \"Card ending 4242\" (\"Card ending \" + last4), upi → \"UPI to asha@bank\" (\"UPI to \" + vpa), wallet → \"Wallet balance 300\" (\"Wallet balance \" + balance). Use p.kind to narrow.",
        js: "type Payment =\n  | { kind: \"card\"; last4: string }\n  | { kind: \"upi\"; vpa: string }\n  | { kind: \"wallet\"; balance: number };\n\nfunction describe(p: Payment): string {\n  return \"\";\n}\n",
        needs: [["p\\.kind", "narrow with p.kind"]],
        test: "describe({kind:'card',last4:'4242'})==='Card ending 4242'&&describe({kind:'upi',vpa:'asha@bank'})==='UPI to asha@bank'&&describe({kind:'wallet',balance:300})==='Wallet balance 300'"
      }
    },
    {
      id: "ts-generics",
      title: "Generics",
      explain: "Generics let one function or type work with many types while keeping them linked. In function first<T>(list: T[]): T | undefined, T is a type parameter: pass Account[] and the result is Account | undefined. Constrain T with extends (T extends { id: number }) to require certain properties. Built-in generics include Array<T>, Promise<T> and Record<K, V>.",
      syntax: `function first<T>(list: T[]): T | undefined {
  return list[0];
}
function byId<T extends { id: number }>(list: T[], id: number): T | undefined {
  return list.find(x => x.id === id);
}
interface ApiResult<T> { ok: boolean; data: T; }
const res: ApiResult<number[]> = { ok: true, data: [1, 2] };
const totals: Record<string, number> = { food: 450, rent: 12000 };`,
      realWorld: "A bank's API client has one get<T>(url): Promise<T> function. Calling get<Account[]>(\"/api/accounts\") gives fully typed accounts without writing a separate fetch helper per endpoint.",
      exercise: {
        task: "Write function groupBy<T>(list: T[], key: (item: T) => string): Record<string, T[]> that groups items by the key function's result. Example: grouping transactions by t => t.type.",
        js: "function groupBy(list, key) {\n  \n}\nconst g = groupBy([{ type: \"debit\", amount: 5 }, { type: \"credit\", amount: 9 }, { type: \"debit\", amount: 2 }], t => t.type);\nconsole.log(g);\n",
        needs: [["groupBy\\s*<\\s*T", "declare the type parameter: groupBy<T>"], ["Record\\s*<\\s*string\\s*,\\s*T\\[\\]\\s*>", "return type Record<string, T[]>"]],
        test: "(()=>{const g=groupBy([{t:'a',v:1},{t:'b',v:2},{t:'a',v:3}],x=>x.t);return g.a.length===2&&g.a[1].v===3&&g.b.length===1&&Object.keys(groupBy([],x=>'z')).length===0})()"
      }
    }
  ],
  mcqs: [
    { q: "What happens to type annotations when TypeScript compiles?", options: ["They become runtime checks", "They are erased; output is plain JavaScript", "They are kept as comments", "They slow the code down"], answer: 1 },
    { q: "Which type is safest for a value you know nothing about yet?", options: ["any", "unknown", "object", "never"], answer: 1 },
    { q: "In function f(title?: string), what is the type of title?", options: ["string", "string | null", "string | undefined", "any"], answer: 2 },
    { q: "How do you tell members of a discriminated union apart?", options: ["instanceof", "Check a shared literal property like kind", "Use any", "You can't"], answer: 1 },
    { q: "What does T extends { id: number } mean in a generic?", options: ["T must have a numeric id", "T is a class", "T copies id", "T is number"], answer: 0 },
    { q: "Which marks a property that can't be reassigned?", options: ["const", "final", "readonly", "static"], answer: 2 }
  ],
  assignment: {
    title: "Assignment: typed account service",
    brief: "Model a small banking service with full types. Press Run to type-check and run it.",
    requirements: [
      "interface Account { readonly id: number; owner: string; balance: number; status: \"active\" | \"frozen\" }",
      "function transfer(from: Account, to: Account, amount: number): Result where type Result = { ok: true; balance: number } | { ok: false; reason: string }",
      "Reject frozen accounts, non-positive amounts and insufficient funds with a reason",
      "A generic function findBy<T, K extends keyof T>(list: T[], key: K, value: T[K]): T | undefined",
      "No any anywhere, and zero type errors"
    ],
    js: "interface Account {\n  readonly id: number;\n  owner: string;\n  balance: number;\n}\n\nconst accounts: Account[] = [\n  { id: 1, owner: \"Asha\", balance: 5200 },\n  { id: 2, owner: \"Ravi\", balance: 830 }\n];\nconsole.log(accounts.length);\n"
  }
};
