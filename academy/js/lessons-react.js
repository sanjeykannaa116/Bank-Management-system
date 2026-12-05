// Session 12: React (Frontend Phase 2). lib: "react" makes the DOM runner inline vendored React 19 (js/vendor/react-src.js).
// There is no JSX compiler offline, so lessons use React.createElement (aliased h) — exactly what JSX compiles to.
const RX_WAIT = "await new Promise(r=>setTimeout(r,30))";
const RX_TYPE = "const __t=(s,v)=>{const i=document.querySelector(s);Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(i,v);i.dispatchEvent(new Event('input',{bubbles:true}));};";
LESSONS["frontend:react"] = {
  lib: "react",
  intro: "React builds user interfaces from components: functions that take data (props) and return a description of the UI. When state changes, React re-renders the component and updates only the parts of the page that changed. Here we write React.createElement(type, props, ...children) as h(...) — JSX like <h2>Hi</h2> is just shorthand that a build tool compiles to h(\"h2\", null, \"Hi\").",
  chapters: [
    {
      id: "rx-components",
      title: "Components and createElement (what JSX compiles to)",
      explain: "A component is a function whose name starts with a capital letter and that returns elements. h(\"p\", { className: \"x\" }, \"text\") creates a <p class=\"x\">; children can be strings, numbers or other elements. Use your component with h(Greeting). ReactDOM.createRoot(container).render(element) mounts the app. In JSX the same code is: <div><h2>Welcome</h2></div>.",
      syntax: `const h = React.createElement;
function Header() {
  // JSX: <header><h1>MyBank</h1><p>Secure banking</p></header>
  return h("header", null, h("h1", null, "MyBank"), h("p", null, "Secure banking"));
}
ReactDOM.createRoot(document.getElementById("root")).render(h(Header));`,
      realWorld: "A bank's web app splits its home screen into components — Header, BalanceCard, QuickActions — so each can be built, tested and reused on its own.",
      exercise: {
        task: "Write a Greeting component returning a <section> containing an <h2> \"Welcome, Asha\" and a <p className=\"tag\"> \"Your accounts are safe\". Render h(Greeting) into #root.",
        dom: '<div id="root"></div>',
        js: "const h = React.createElement;\nfunction Greeting() {\n  return h(\"section\", null /* children here */);\n}\n// render it into #root\n",
        test: "typeof Greeting==='function'&&document.querySelector('#root section h2')?.textContent==='Welcome, Asha'&&document.querySelector('#root p.tag')?.textContent==='Your accounts are safe'"
      }
    },
    {
      id: "rx-props",
      title: "Props: passing data to components",
      explain: "Props are the second argument of h(Component, props) and arrive as the component's parameter object — destructure them: function Card({ owner, balance }). Props are read-only; a component never changes its own props. Passing different props reuses one component for many items.",
      syntax: `function Badge({ label, tone }) {
  return h("span", { className: "badge " + tone }, label);
}
// JSX: <Badge label="Premium" tone="gold" />
h(Badge, { label: "Premium", tone: "gold" });`,
      realWorld: "One AccountCard component renders savings, current and fixed-deposit accounts — only the props (type, number, balance) differ.",
      exercise: {
        task: "Write AccountCard({ owner, balance }) returning <div className=\"card\"> with an <h3> owner and a <p> \"₹\" + balance. Render a <div> with two cards: Asha / 5200 and Ravi / 830.",
        dom: '<div id="root"></div>',
        js: "const h = React.createElement;\nfunction AccountCard({ owner, balance }) {\n  // return the card\n}\nfunction App() {\n  return h(\"div\", null /* two AccountCards */);\n}\nReactDOM.createRoot(document.getElementById(\"root\")).render(h(App));\n",
        test: "document.querySelectorAll('#root .card').length===2&&document.querySelectorAll('#root .card h3')[1]?.textContent==='Ravi'&&document.querySelectorAll('#root .card p')[0]?.textContent==='₹5200'"
      }
    },
    {
      id: "rx-state",
      title: "State with useState and click events",
      explain: "const [value, setValue] = React.useState(initial) gives a component memory. Calling setValue(next) re-renders it with the new value. Event handlers are props named onClick, onChange…, given a function (not a call). When the new value depends on the old one, pass a function: setBalance(b => b + 100).",
      syntax: `function Toggle() {
  const [show, setShow] = React.useState(false);
  return h("div", null,
    h("button", { onClick: () => setShow(s => !s) }, show ? "Hide" : "Show"),
    show && h("p", null, "Balance: ₹5,200"));
}`,
      realWorld: "The 'show balance' eye icon in mobile banking apps is a boolean state; tapping it flips the state and React re-renders the masked or visible amount.",
      exercise: {
        task: "Build Wallet: state balance starting at 1000, a <p id=\"bal\"> showing \"Balance: 1000\", a button #dep \"Deposit 100\" adding 100 and a button #wd \"Withdraw 500\" subtracting 500 — but never below 0 (ignore the click if it would go negative).",
        dom: '<div id="root"></div>',
        js: "const h = React.createElement;\nfunction Wallet() {\n  // const [balance, setBalance] = React.useState(1000);\n  return h(\"div\", null, h(\"p\", { id: \"bal\" }, \"Balance: 1000\"));\n}\nReactDOM.createRoot(document.getElementById(\"root\")).render(h(Wallet));\n",
        test: `(async()=>{const q=s=>document.querySelector(s);q('#dep').click();${RX_WAIT};q('#dep').click();${RX_WAIT};const a=q('#bal').textContent==='Balance: 1200';q('#wd').click();${RX_WAIT};q('#wd').click();${RX_WAIT};q('#wd').click();${RX_WAIT};return a&&q('#bal').textContent==='Balance: 200';})()`
      }
    },
    {
      id: "rx-lists",
      title: "Lists, keys and conditional rendering",
      explain: "Render arrays with .map() returning elements; each needs a stable, unique key prop (an id, not the index) so React can track items when the list changes. .filter() before .map() shows a subset. Conditional rendering: cond && h(...) or cond ? a : b.",
      syntax: `function Payees({ list }) {
  if (list.length === 0) return h("p", null, "No payees yet");
  return h("ul", null, list.map(p => h("li", { key: p.id }, p.name)));
}`,
      realWorld: "A statement screen maps hundreds of transactions to rows keyed by transaction id, so new rows slide in without re-creating the whole list.",
      exercise: {
        task: "Write Debits({ txns }) rendering a <ul id=\"debits\"> with one <li> per txn whose amount is negative, text \"Rent: -12000\" (key = id). If there are no debits render <p id=\"none\">No debits</p> instead. Render h(\"div\", null, h(Debits, { txns }), h(Debits, { txns: [] })).",
        dom: '<div id="root"></div>',
        js: "const h = React.createElement;\nconst txns = [\n  { id: \"t1\", label: \"Salary\", amount: 50000 },\n  { id: \"t2\", label: \"Rent\", amount: -12000 },\n  { id: \"t3\", label: \"Groceries\", amount: -2300 }\n];\nfunction Debits({ txns }) {\n  // your code\n  return null;\n}\nReactDOM.createRoot(document.getElementById(\"root\")).render(h(\"div\", null, h(Debits, { txns }), h(Debits, { txns: [] })));\n",
        test: "document.querySelectorAll('#debits li').length===2&&document.querySelector('#debits li').textContent==='Rent: -12000'&&document.querySelectorAll('#none').length===1"
      }
    },
    {
      id: "rx-forms",
      title: "Controlled forms",
      explain: "A controlled input takes its value from state and updates it in onChange: h(\"input\", { value: name, onChange: e => setName(e.target.value) }). On submit call e.preventDefault(), validate, then update state immutably — setList([...list, item]) — never list.push().",
      syntax: `function AmountInput() {
  const [amt, setAmt] = React.useState("");
  return h("input", { value: amt, onChange: e => setAmt(e.target.value), placeholder: "Amount" });
}`,
      realWorld: "Transfer forms keep amount and payee in state so the 'Send' button can be disabled until the amount is valid and the confirmation summary updates as you type.",
      exercise: {
        task: "Build PayeeForm: a <form> with a controlled <input id=\"name\"> and a submit button; on submit (preventDefault) add the trimmed name to a list and clear the input; ignore empty names. Show the names as <li> items in <ul id=\"list\">.",
        dom: '<div id="root"></div>',
        js: "const h = React.createElement;\nfunction PayeeForm() {\n  // const [name, setName] = React.useState(\"\");\n  // const [list, setList] = React.useState([]);\n  return h(\"form\", null, h(\"input\", { id: \"name\" }), h(\"button\", null, \"Add\"), h(\"ul\", { id: \"list\" }));\n}\nReactDOM.createRoot(document.getElementById(\"root\")).render(h(PayeeForm));\n",
        test: `(async()=>{${RX_TYPE}const q=s=>document.querySelector(s);let dp=true;addEventListener('submit',e=>{dp=dp&&e.defaultPrevented;e.preventDefault();});const sub=()=>q('form').requestSubmit();__t('#name','  Ravi ');${RX_WAIT};sub();${RX_WAIT};__t('#name','   ');${RX_WAIT};sub();${RX_WAIT};__t('#name','Meena');${RX_WAIT};sub();${RX_WAIT};const li=[...document.querySelectorAll('#list li')].map(l=>l.textContent);return dp&&li.join()==='Ravi,Meena'&&q('#name').value==='';})()`
      }
    },
    {
      id: "rx-effects",
      title: "useEffect: loading data",
      explain: "React.useEffect(fn, deps) runs fn after render. With an empty deps array [] it runs once when the component mounts — the place to fetch data. Keep a loading state, then store the result in state. In this sandbox fetch(\"/api/accounts\") returns [{id, owner, balance}] and other URLs return status 404.",
      syntax: `function Rates() {
  const [rates, setRates] = React.useState(null);
  React.useEffect(() => {
    fetch("/api/rates").then(r => r.json()).then(setRates);
  }, []);
  return rates ? h("p", null, "Loaded") : h("p", null, "Loading…");
}`,
      realWorld: "The dashboard shows a skeleton loader, fetches accounts in useEffect after the first render, then fills the cards.",
      exercise: {
        task: "Build Accounts: show <p id=\"loading\">Loading…</p> until fetch(\"/api/accounts\") resolves, then render <ul id=\"accts\"> with <li> \"Asha: 5200\" per account (key = id) and a <p id=\"total\"> \"Total: 18780\".",
        dom: '<div id="root"></div>',
        js: "const h = React.createElement;\nfunction Accounts() {\n  // useState + useEffect with []\n  return h(\"p\", { id: \"loading\" }, \"Loading…\");\n}\nReactDOM.createRoot(document.getElementById(\"root\")).render(h(Accounts));\n",
        test: "document.querySelectorAll('#accts li').length===3&&document.querySelector('#accts li').textContent==='Asha: 5200'&&document.querySelector('#total')?.textContent==='Total: 18780'&&!document.querySelector('#loading')"
      }
    }
  ],
  mcqs: [
    { q: "What does JSX <h2>Hi</h2> compile to?", options: ["document.createElement(\"h2\")", "React.createElement(\"h2\", null, \"Hi\")", "new H2(\"Hi\")", "h2(\"Hi\").render()"], answer: 1 },
    { q: "Why must component names start with a capital letter?", options: ["Style guide only", "Lowercase names are treated as HTML tags", "Faster rendering", "Required by ES6"], answer: 1 },
    { q: "Can a component change its own props?", options: ["Yes, assign to them", "No, props are read-only — use state", "Only in useEffect", "Only strings"], answer: 1 },
    { q: "Best way to add 100 when the new balance depends on the old one?", options: ["balance += 100", "setBalance(balance++)", "setBalance(b => b + 100)", "this.balance = 100"], answer: 2 },
    { q: "What should a list item's key usually be?", options: ["Its array index", "Math.random()", "A stable unique id", "Nothing; keys are optional"], answer: 2 },
    { q: "useEffect(fn, []) runs…", options: ["On every render", "Once after the first render", "Before the first render", "Never"], answer: 1 },
    { q: "How do you add an item to a state array?", options: ["list.push(x)", "setList([...list, x])", "list[list.length] = x", "setList(list.push(x))"], answer: 1 }
  ],
  assignment: {
    title: "Assignment: React mini banking dashboard",
    brief: "Build a small dashboard with function components, props and hooks. Press Run to try it.",
    requirements: [
      "Fetch \"/api/accounts\" in useEffect and show a loading message until it arrives",
      "Render each account with a reusable AccountCard component (props: owner, balance), keyed by id",
      "A controlled search input filters cards by owner name as you type",
      "A 'Hide balances' toggle button masks every balance as ••••"
    ],
    dom: '<div id="root"></div>',
    js: "const h = React.createElement;\nfunction App() {\n  return h(\"h2\", null, \"My accounts\");\n}\nReactDOM.createRoot(document.getElementById(\"root\")).render(h(App));\n",
    css: ".card { border: 1px solid #ccc; border-radius: 8px; padding: 8px; margin: 6px 0; }"
  }
};

// Session 13: lifting state up and useContext.
LESSONS["frontend:react"].chapters.push(
  {
    id: "rx-lift",
    title: "Lifting state up (sharing state between components)",
    explain: "When two components need the same data, move the state to their closest common parent. The parent keeps the state and passes the value down as a prop, plus a callback (onAdd, onChange) that children call to change it. Data flows down, events flow up — so both children always show the same value.",
    syntax: `function Parent() {
  const [total, setTotal] = React.useState(0);
  return h("div", null,
    h(AddButton, { onAdd: amt => setTotal(t => t + amt) }),
    h(Summary, { total }));
}
function AddButton({ onAdd }) { return h("button", { onClick: () => onAdd(100) }, "+100"); }
function Summary({ total }) { return h("p", null, "Total: " + total); }`,
    realWorld: "On a transfer screen, the amount entered in the form and the 'You will send ₹X' summary card are siblings; the amount lives in the page component so both stay in sync.",
    exercise: {
      task: "Build Bank (parent, state balance = 500) rendering Controls and Display. Controls gets onChange and shows buttons #plus \"+100\" and #minus \"-100\" that call onChange(100) / onChange(-100). Display gets balance and shows <p id=\"show\">Balance: 500</p>. Keep the state only in Bank.",
      dom: '<div id="root"></div>',
      js: "const h = React.createElement;\nfunction Controls({ onChange }) {\n  return h(\"div\", null);\n}\nfunction Display({ balance }) {\n  return h(\"p\", { id: \"show\" }, \"Balance: \" + balance);\n}\nfunction Bank() {\n  return h(\"div\", null, h(Display, { balance: 500 }));\n}\nReactDOM.createRoot(document.getElementById(\"root\")).render(h(Bank));\n",
      test: `(async()=>{const q=s=>document.querySelector(s);if(!q('#plus'))return false;q('#plus').click();${RX_WAIT};q('#plus').click();${RX_WAIT};q('#minus').click();${RX_WAIT};return q('#show').textContent==='Balance: 600'&&Controls.length<=1&&Display.length<=1;})()`
    }
  },
  {
    id: "rx-context",
    title: "useContext: app-wide data without prop drilling",
    explain: "Passing the same prop through many layers ('prop drilling') gets messy. React.createContext(defaultValue) creates a context; wrap part of the tree in h(Ctx.Provider, { value }, children); any component inside reads it with React.useContext(Ctx). When the Provider's value changes, every consumer re-renders. Use it for the logged-in user, theme or language.",
    syntax: `const UserCtx = React.createContext(null);
function App() {
  return h(UserCtx.Provider, { value: { name: "Asha" } }, h(Layout));
}
function Layout() { return h("main", null, h(Avatar)); } // no props passed
function Avatar() {
  const user = React.useContext(UserCtx);
  return h("span", null, user.name);
}`,
    realWorld: "Net-banking apps keep the signed-in customer and the light/dark theme in context, so the header, menu and every page read them directly.",
    exercise: {
      task: "Create ThemeCtx with React.createContext(\"light\"). App holds state theme (\"light\") and renders ThemeCtx.Provider with value theme, containing a button #flip that toggles light/dark and a Badge component. Badge reads the theme with React.useContext and renders <p id=\"badge\">Theme: light</p>. Do not pass theme to Badge as a prop.",
      dom: '<div id="root"></div>',
      js: "const h = React.createElement;\n// const ThemeCtx = React.createContext(\"light\");\nfunction Badge() {\n  return h(\"p\", { id: \"badge\" }, \"Theme: ?\");\n}\nfunction App() {\n  return h(\"div\", null, h(Badge));\n}\nReactDOM.createRoot(document.getElementById(\"root\")).render(h(App));\n",
      test: `(async()=>{const q=s=>document.querySelector(s);if(typeof ThemeCtx==='undefined'||!q('#flip'))return false;const a=q('#badge').textContent==='Theme: light';q('#flip').click();${RX_WAIT};const b=q('#badge').textContent==='Theme: dark';q('#flip').click();${RX_WAIT};return a&&b&&q('#badge').textContent==='Theme: light'&&/useContext/.test(Badge.toString());})()`
    }
  }
);
LESSONS["frontend:react"].mcqs.push(
  { q: "Two sibling components need the same state. Where should it live?", options: ["In both, kept in sync with useEffect", "In their closest common parent", "In a global variable", "In localStorage"], answer: 1 }
);
// Session 16: useReducer
LESSONS["frontend:react"].chapters.push({
  id: "rx-reducer",
  title: "useReducer: state changes as actions",
  explain: "When state has several fields or many ways to change, useReducer keeps the rules in one pure function. reducer(state, action) returns the NEW state (never mutate). const [state, dispatch] = React.useReducer(reducer, initialState) gives the current state and a dispatch function; dispatch({ type: \"deposit\", amount: 100 }) runs the reducer and re-renders. Because the reducer is a plain function, you can unit-test it without any UI.",
  syntax: `function reducer(state, action) {
  switch (action.type) {
    case "deposit":  return { ...state, balance: state.balance + action.amount };
    case "withdraw": return action.amount > state.balance
      ? { ...state, error: "Insufficient funds" }
      : { ...state, balance: state.balance - action.amount, error: "" };
    default: return state;
  }
}
const [state, dispatch] = React.useReducer(reducer, { balance: 0, error: "" });
h("button", { onClick: () => dispatch({ type: "deposit", amount: 100 }) }, "+100");`,
  realWorld: "A transfer wizard's state (amount, payee, step, error) is updated by actions like SET_AMOUNT, NEXT_STEP and FAIL; every rule lives in one tested reducer instead of scattered setState calls.",
  exercise: {
    task: "Write reducer(state, action) for { balance, error } handling \"deposit\" and \"withdraw\" (withdrawing more than the balance sets error \"Insufficient funds\" and keeps the balance; success clears error). In App use React.useReducer(reducer, { balance: 500, error: \"\" }) and render <p id=\"bal\">Balance: 500</p>, <p id=\"err\"></p>, a #dep button (+100) and a #wd button (-1000).",
    dom: '<div id="root"></div>',
    js: "const h = React.createElement;\nfunction reducer(state, action) {\n  return state;\n}\nfunction App() {\n  return h(\"p\", { id: \"bal\" }, \"Balance: 500\");\n}\nReactDOM.createRoot(document.getElementById(\"root\")).render(h(App));\n",
    test: `(async()=>{const q=s=>document.querySelector(s);if(!q('#dep')||!q('#wd'))return false;const s0={balance:50,error:''};const r=reducer(s0,{type:'withdraw',amount:80});if(r.error!=='Insufficient funds'||r.balance!==50||s0.error!=='')return false;q('#dep').click();${RX_WAIT};const a=q('#bal').textContent==='Balance: 600';q('#wd').click();${RX_WAIT};return a&&q('#bal').textContent==='Balance: 600'&&q('#err').textContent==='Insufficient funds'&&/useReducer/.test(App.toString());})()`
  }
});
LESSONS["frontend:react"].mcqs.push(
  { q: "What must a reducer do?", options: ["Mutate state and return nothing", "Return a new state from (state, action)", "Call setState", "Fetch data"], answer: 1 }
);
