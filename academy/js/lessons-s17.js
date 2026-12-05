// Session 17: React custom hook useFetch, TypeScript enums / type guards / typed props, Angular challenge.
LESSONS["frontend:react"].chapters.push({
  id: "rx-usefetch",
  title: "Custom hooks: useFetch",
  explain: "A custom hook is a function whose name starts with use and that calls other hooks. It lets components share stateful logic without sharing UI. useFetch(url) keeps three pieces of state — data, loading and error — starts the request in useEffect, and returns them as one object. Any component can then write const { data, loading, error } = useFetch(\"/api/accounts\") and only worry about rendering. Re-run the effect when url changes by listing it in the dependency array, and check res.ok because fetch only rejects on network failure, not on 404.",
  syntax: `function useFetch(url) {
  const [data, setData] = React.useState(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState(null);
  React.useEffect(() => {
    setLoading(true);
    fetch(url)
      .then(res => { if (!res.ok) throw new Error("HTTP " + res.status); return res.json(); })
      .then(setData)
      .catch(e => setError(e.message))
      .finally(() => setLoading(false));
  }, [url]);
  return { data, loading, error };
}
function Accounts() {
  const { data, loading, error } = useFetch("/api/accounts");
  if (loading) return h("p", null, "Loading…");
  if (error) return h("p", null, error);
  return h("ul", null, data.map(a => h("li", { key: a.id }, a.owner)));
}`,
  realWorld: "A banking dashboard has accounts, cards, loans and statements widgets that all fetch JSON. One useFetch hook gives each widget the same loading spinner and error message logic, so a fix to retry handling lands everywhere at once.",
  exercise: {
    task: "Write useFetch(url) returning { data, loading, error } (error is \"HTTP 404\" when res.ok is false). App uses useFetch(\"/api/accounts\") and renders <p id=\"status\">Loading</p> while loading, then <p id=\"status\">3 accounts</p>. Bad uses useFetch(\"/api/nope\") and renders <p id=\"bad\">HTTP 404</p> once it fails. Render both inside App.",
    dom: '<div id="root"></div>',
    js: "const h = React.createElement;\nfunction useFetch(url) {\n  return { data: null, loading: true, error: null };\n}\nfunction Bad() {\n  return h(\"p\", { id: \"bad\" }, \"\");\n}\nfunction App() {\n  return h(\"div\", null, h(\"p\", { id: \"status\" }, \"Loading\"), h(Bad));\n}\nReactDOM.createRoot(document.getElementById(\"root\")).render(h(App));\n",
    test: `(async()=>{const q=s=>document.querySelector(s);await new Promise(r=>setTimeout(r,200));return q('#status')&&q('#status').textContent==='3 accounts'&&q('#bad')&&q('#bad').textContent==='HTTP 404'&&/useFetch/.test(App.toString())&&/useEffect/.test(useFetch.toString());})()`
  }
});
LESSONS["frontend:react"].mcqs.push(
  { q: "What makes a function a custom hook?", options: ["It returns JSX", "Its name starts with use and it calls other hooks", "It is a class", "It is passed to React.memo"], answer: 1 }
);

LESSONS["frontend:typescript"].chapters.push(
  {
    id: "ts-enums",
    title: "Enums and literal unions",
    explain: "An enum gives names to a fixed set of values. Numeric enums count up from 0 (or from the first value you set); string enums map each name to a string, which is easier to read in logs and JSON. Unlike most TypeScript features, an enum exists at runtime as an object. A union of string literals (type Status = \"active\" | \"frozen\") is the lighter alternative with no runtime code; pick an enum when you want a named object to iterate or reuse. A switch over every member lets the compiler check you handled them all.",
    syntax: `enum TxnType { Deposit = "DEPOSIT", Withdrawal = "WITHDRAWAL", Fee = "FEE" }
enum Priority { Low, Normal, High }   // 0, 1, 2
function sign(t: TxnType): number {
  switch (t) {
    case TxnType.Deposit: return 1;
    case TxnType.Withdrawal:
    case TxnType.Fee: return -1;
  }
}
console.log(sign(TxnType.Fee), Priority.High);   // -1 2
type Status = "active" | "frozen";             // no runtime code`,
    realWorld: "Payment gateways send transaction states like PENDING, SETTLED and REVERSED. A string enum mirrors those exact codes, so a typo like \"SETLED\" is a compile error instead of a silent bug in the reconciliation job.",
    exercise: {
      task: "Declare string enum TxnType { Deposit = \"DEPOSIT\", Withdrawal = \"WITHDRAWAL\", Fee = \"FEE\" } and interface Txn { type: TxnType; amount: number }. Write net(list: Txn[]): number that adds deposits and subtracts withdrawals and fees.",
      js: "// enum TxnType { ... }\n\nfunction net(list) {\n  return 0;\n}\n",
      needs: [["enum\\s+TxnType", "declare enum TxnType"], ["net\\s*\\(\\s*list\\s*:\\s*Txn\\[\\]\\s*\\)\\s*:\\s*number", "type net(list: Txn[]): number"]],
      test: "(()=>TxnType.Fee==='FEE'&&net([{type:TxnType.Deposit,amount:500},{type:TxnType.Withdrawal,amount:120},{type:TxnType.Fee,amount:30}])===350&&net([])===0)()"
    }
  },
  {
    id: "ts-guards",
    title: "Custom type guards (x is T)",
    explain: "typeof and instanceof narrow simple types, but data from an API is just unknown JSON. A user-defined type guard is a function returning a boolean with the special return type value is T. When it returns true, TypeScript narrows value to T inside that if block. The guard must really check the shape at runtime — the compiler trusts it. Combine it with filter to get a typed array: list.filter(isAccount) has type Account[].",
    syntax: `interface Account { id: number; owner: string; balance: number }
function isAccount(v: unknown): v is Account {
  if (typeof v !== "object" || v === null) return false;
  const o = v as Record<string, unknown>;
  return typeof o.id === "number" && typeof o.owner === "string" && typeof o.balance === "number";
}
const raw: unknown = JSON.parse('{"id":1,"owner":"Asha","balance":5200}');
if (isAccount(raw)) console.log(raw.owner.toUpperCase());   // raw: Account here
const good: Account[] = [raw, 42, null].filter(isAccount);`,
    realWorld: "A statement importer reads rows from a partner bank's JSON file. Rows that fail isTransaction() are sent to a review queue instead of crashing the job, and the rest are fully typed for the ledger code.",
    exercise: {
      task: "Write isTxn(v: unknown): v is Txn for interface Txn { id: string; amount: number } (object, not null, string id, finite number amount). Then write validTotal(rows: unknown[]): number that keeps only valid rows with filter(isTxn) and sums their amounts.",
      js: "interface Txn {\n  id: string;\n  amount: number;\n}\nfunction isTxn(v) {\n  return true;\n}\nfunction validTotal(rows) {\n  return 0;\n}\n",
      needs: [["isTxn\\s*\\(\\s*v\\s*:\\s*unknown\\s*\\)\\s*:\\s*v\\s+is\\s+Txn", "declare isTxn(v: unknown): v is Txn"], ["rows\\s*:\\s*unknown\\[\\]", "type rows as unknown[]"]],
      test: "(()=>isTxn({id:'t1',amount:5})&&!isTxn(null)&&!isTxn({id:1,amount:5})&&!isTxn({id:'x',amount:'5'})&&!isTxn(7)&&validTotal([{id:'a',amount:100},null,{id:'b',amount:'9'},{id:'c',amount:25},'x'])===125)()"
    }
  },
  {
    id: "ts-props",
    title: "Typing React props with interfaces",
    explain: "In a .tsx file a component is just a typed function: interface BalanceCardProps lists the props, optional ones get ?, callbacks get function types, and function BalanceCard({ owner, balance, onFreeze }: BalanceCardProps) destructures them. Passing a string where a number is expected, or forgetting a required prop, is a compile error at the call site. Default values go in the destructuring pattern. Here we skip JSX and call the component function directly to check its output.",
    syntax: `interface BalanceCardProps {
  owner: string;
  balance: number;
  currency?: string;            // optional
  onFreeze: (owner: string) => void;
}
function BalanceCard({ owner, balance, currency = "INR", onFreeze }: BalanceCardProps) {
  return <div>{owner}: {balance} {currency}
    <button onClick={() => onFreeze(owner)}>Freeze</button></div>;
}
// <BalanceCard owner="Asha" balance="5200" />   ✘ string not number, onFreeze missing`,
    realWorld: "A design-system team publishes typed components such as <AmountInput> and <AccountPicker>. Product teams get autocomplete for every prop, and renaming a prop shows every broken call site before release.",
    exercise: {
      task: "Write interface CardProps { owner: string; balance: number; currency?: string; onLow?: (owner: string) => void } and function cardText({ owner, balance, currency = \"INR\", onLow }: CardProps): string returning \"Asha: 5200 INR\". If balance < 1000 call onLow(owner) when it is given.",
      js: "function cardText(props) {\n  return \"\";\n}\nconsole.log(cardText({ owner: \"Asha\", balance: 5200 }));\n",
      needs: [["interface\\s+CardProps", "declare interface CardProps"], ["currency\\s*\\?\\s*:\\s*string", "make currency optional"], ["\\}\\s*:\\s*CardProps\\s*\\)\\s*:\\s*string", "type the parameter as CardProps and return string"]],
      test: "(()=>{let hit='';const a=cardText({owner:'Asha',balance:5200})==='Asha: 5200 INR';const b=cardText({owner:'Ravi',balance:830,currency:'USD',onLow:o=>hit=o})==='Ravi: 830 USD';return a&&b&&hit==='Ravi'&&cardText({owner:'Z',balance:5})==='Z: 5 INR'})()"
    }
  }
);
LESSONS["frontend:typescript"].mcqs.push(
  { q: "What does the return type v is Account do?", options: ["Casts v at runtime", "Narrows v to Account where the guard returned true", "Throws if v is not an Account", "Nothing"], answer: 1 },
  { q: "Which TypeScript feature produces runtime JavaScript?", options: ["interface", "type alias", "enum", "Partial<T>"], answer: 2 }
);

CHALLENGES.push({ id: "ng-service", title: "Angular-style injectable service", level: "Medium", minutes: 10, lang: "ts",
  task: "Like an Angular @Injectable service: write class RatesService with a private rates: Record<string, number> = { USD: 83, EUR: 90 } and convert(amount: number, cur: string): number (amount × rate, throw Error(\"Unknown currency\") otherwise). Then class FxComponent whose constructor(private rates: RatesService) receives it (dependency injection) and method label(amount: number): string returning \"$10 = ₹830\" for USD.",
  starter: "class RatesService {\n  \n}\nclass FxComponent {\n  \n}\nconst fx = new FxComponent(new RatesService());\n",
  needs: [["constructor\\s*\\(\\s*private\\s+\\w+\\s*:\\s*RatesService", "inject it: constructor(private rates: RatesService)"], ["convert\\s*\\([^)]*:\\s*number[^)]*\\)\\s*:\\s*number", "type convert(...): number"]],
  test: "(()=>{const s=new RatesService();let t=false;try{s.convert(1,'XYZ')}catch(e){t=e.message==='Unknown currency'}return s.convert(2,'EUR')===180&&t&&new FxComponent(s).label(10)==='$10 = ₹830'})()" });
