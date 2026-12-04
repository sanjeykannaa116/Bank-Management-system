// Session 15: TypeScript extras — classes with access modifiers, and utility types. Checked by the real compiler (runTS).
LESSONS["frontend:typescript"].chapters.push(
  {
    id: "ts-classes",
    title: "Classes and access modifiers",
    explain: "TypeScript classes add access modifiers. public (the default) is usable everywhere; private is only usable inside the class; protected is usable inside the class and its subclasses; readonly can only be set in the constructor. A parameter property (constructor(private balance: number)) declares and assigns a field in one go. The compiler rejects acct.balance = 1e6 from outside, so the only way to change money is through methods that validate it. A class can also implement an interface, which forces it to have the interface's members.",
    syntax: `interface Statementable { statement(): string }
class Account implements Statementable {
  readonly id: number;
  protected history: number[] = [];
  constructor(id: number, private balance: number = 0) {
    this.id = id;
  }
  deposit(amount: number): void {
    if (amount <= 0) throw new Error("Invalid amount");
    this.balance += amount;
    this.history.push(amount);
  }
  getBalance(): number { return this.balance; }
  statement(): string { return \`#\${this.id}: \${this.balance}\`; }
}
class Savings extends Account {
  addInterest(rate: number): void { this.deposit(this.getBalance() * rate); }
}
const a = new Account(1, 500);
// a.balance = 1e6;   // ✘ Property 'balance' is private
// a.id = 2;          // ✘ Cannot assign to 'id' because it is read-only`,
    realWorld: "A core-banking SDK exposes Account objects to many teams. Making balance private and readonly id means no caller can set a balance directly or swap an account number; every change goes through deposit()/withdraw(), which validate and log it.",
    exercise: {
      task: "Write class Wallet with a private balance (number, starts at 0 or from the constructor), readonly owner: string, deposit(amount: number): void, withdraw(amount: number): boolean (returns false and changes nothing if amount > balance) and getBalance(): number. Use private and readonly.",
      js: "class Wallet {\n  balance = 0;\n  owner;\n  constructor(owner, balance) {\n    this.owner = owner;\n  }\n}\n\nconst w = new Wallet(\"Asha\", 100);\nconsole.log(w.owner);\n",
      needs: [["private\\s+(readonly\\s+)?balance", "make balance private"], ["readonly\\s+owner", "make owner readonly"], ["withdraw\\s*\\([^)]*:\\s*number\\s*\\)\\s*:\\s*boolean", "type withdraw(amount: number): boolean"]],
      test: "(()=>{const w=new Wallet('Asha',100);w.deposit(50);const a=w.withdraw(500)===false&&w.getBalance()===150;const b=w.withdraw(100)===true&&w.getBalance()===50;return a&&b&&w.owner==='Asha'&&new Wallet('Ravi').getBalance()===0})()"
    }
  },
  {
    id: "ts-utility",
    title: "Utility types: Partial, Pick, Omit, Readonly, Record",
    explain: "Utility types build new types from existing ones, so you never copy-paste interfaces. Partial<T> makes every property optional (good for update/patch payloads). Required<T> does the opposite. Pick<T, \"a\" | \"b\"> keeps only those keys; Omit<T, \"a\"> removes keys (e.g. a create payload without the server-generated id). Readonly<T> makes every property read-only. Record<K, V> is an object type whose keys are K and values V. keyof T is the union of T's keys.",
    syntax: `interface Customer { id: number; name: string; email: string; kyc: boolean }
type CustomerPatch = Partial<Customer>;          // all optional
type NewCustomer   = Omit<Customer, "id">;       // no id yet
type CustomerCard  = Pick<Customer, "id" | "name">;
type Frozen        = Readonly<Customer>;
const limits: Record<"atm" | "online", number> = { atm: 20000, online: 100000 };
function update(c: Customer, patch: Partial<Customer>): Customer {
  return { ...c, ...patch };
}`,
    realWorld: "A REST API for customers uses one Customer interface: POST /customers takes Omit<Customer, \"id\">, PATCH takes Partial<Customer>, and the list endpoint returns Pick<Customer, \"id\" | \"name\">[]. Adding a field to Customer updates all three automatically.",
    exercise: {
      task: "Using the Account interface: (1) type NewAccount = Omit<Account, \"id\">; (2) write updateAccount(acc: Account, patch: Partial<Account>): Account that returns a new merged object (do not mutate acc); (3) write summary(acc: Account): Pick<Account, \"id\" | \"owner\"> returning only those two fields; (4) const limits: Record<\"atm\" | \"online\", number> with atm 20000 and online 100000.",
      js: "interface Account {\n  id: number;\n  owner: string;\n  balance: number;\n}\n\n// type NewAccount = ...\nconst draft = { owner: \"Asha\", balance: 0 };\n\nfunction updateAccount(acc, patch) {\n  \n}\nfunction summary(acc) {\n  \n}\n",
      needs: [["Omit<\\s*Account\\s*,\\s*[\"']id[\"']\\s*>", "define NewAccount with Omit<Account, \"id\">"], ["Partial<\\s*Account\\s*>", "type patch as Partial<Account>"], ["Pick<\\s*Account", "return Pick<Account, \"id\" | \"owner\">"], ["Record<", "type limits with Record<...>"]],
      test: "(()=>{const a={id:1,owner:'Asha',balance:100};const u=updateAccount(a,{balance:250});const s=summary(a);return u.balance===250&&u.owner==='Asha'&&a.balance===100&&u!==a&&JSON.stringify(s)==='{\"id\":1,\"owner\":\"Asha\"}'&&limits.atm===20000&&limits.online===100000})()"
    }
  }
);
LESSONS["frontend:typescript"].mcqs.push(
  { q: "Which modifier lets a subclass use a field but blocks outside code?", options: ["private", "protected", "public", "readonly"], answer: 1 },
  { q: "Which type fits a PATCH body where any field may be sent?", options: ["Pick<Customer>", "Required<Customer>", "Partial<Customer>", "Record<Customer>"], answer: 2 }
);
