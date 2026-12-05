// Session 16: Angular (Frontend Phase 3). No @angular packages are available offline, so this is a concepts-first
// lesson: real Angular syntax is shown in the syntax blocks, and each exercise rebuilds the idea in plain TypeScript,
// type-checked by the real compiler (lang: "ts" → runTS) and tested in the Worker.
LESSONS["frontend:angular"] = {
  lang: "ts",
  intro: "Angular is Google's full framework for large single-page apps, written in TypeScript. Where React is a library you assemble, Angular ships everything: components, templates with data binding, dependency injection, a router, forms, HTTP and RxJS. Banks and enterprises like it because every team structures code the same way. Angular itself can't run offline here, so each chapter shows real Angular code, then has you build the core idea in plain TypeScript — that is exactly what Angular does under the hood.",
  chapters: [
    {
      id: "ng-components",
      title: "Components: class + template + selector",
      explain: "A component is a TypeScript class decorated with @Component. The decorator gives it a selector (the custom HTML tag, e.g. <app-balance>), a template (HTML) and styles. Class fields hold state; the template displays them. @Input() fields receive data from the parent, @Output() EventEmitters send events up. Standalone components (Angular 17+) list what they import directly, no NgModule needed. Lifecycle hooks such as ngOnInit run at set moments.",
      syntax: `import { Component, Input, Output, EventEmitter, OnInit } from "@angular/core";

@Component({
  selector: "app-balance",
  standalone: true,
  template: \`<p>{{ owner }}: ₹{{ balance }}</p>
             <button (click)="withdraw()">Withdraw 100</button>\`
})
export class BalanceComponent implements OnInit {
  @Input() owner = "";
  @Input() balance = 0;
  @Output() changed = new EventEmitter<number>();
  ngOnInit() { console.log("ready"); }
  withdraw() { this.balance -= 100; this.changed.emit(this.balance); }
}
// Parent template: <app-balance [owner]="'Asha'" [balance]="5200" (changed)="log($event)" />`,
      realWorld: "A net-banking app has <app-account-card>, <app-transaction-list> and <app-transfer-form> components; the dashboard page composes them, passing account data down with @Input and listening for (transferDone) events.",
      exercise: {
        task: "Build the component idea without Angular: class BalanceComponent with selector = \"app-balance\" (readonly string), owner: string and balance: number fields, a listeners: ((b: number) => void)[] array as a mini EventEmitter, withdraw(amount: number): void that subtracts and calls every listener with the new balance, and template(): string returning exactly \"<p>Asha: ₹5200</p>\" for owner Asha, balance 5200.",
        js: "class BalanceComponent {\n  selector = \"app-balance\";\n  owner = \"\";\n  balance = 0;\n\n  template() {\n    return \"\";\n  }\n}\n\nconst c = new BalanceComponent();\nc.owner = \"Asha\";\nc.balance = 5200;\nconsole.log(c.template());\n",
        needs: [["readonly\\s+selector", "make selector readonly"], ["withdraw\\s*\\(\\s*amount\\s*:\\s*number\\s*\\)\\s*:\\s*void", "type withdraw(amount: number): void"], ["template\\s*\\(\\s*\\)\\s*:\\s*string", "type template(): string"]],
        test: "(()=>{const c=new BalanceComponent();c.owner='Asha';c.balance=5200;let got=0;c.listeners.push(b=>{got=b});c.withdraw(200);return c.selector==='app-balance'&&got===5000&&c.template()==='<p>Asha: ₹5000</p>'})()"
      }
    },
    {
      id: "ng-binding",
      title: "Templates and data binding",
      explain: "Angular has four bindings. Interpolation {{ expr }} prints a value. Property binding [prop]=\"expr\" sets a DOM property ([disabled]=\"balance < 100\"). Event binding (event)=\"handler($event)\" calls a method. Two-way binding [(ngModel)]=\"amount\" combines both for form inputs. Control flow: @if (cond) { } @else { } and @for (t of txns; track t.id) { }. When state changes, change detection re-renders the bindings.",
      syntax: `<h2>{{ account.owner | uppercase }}</h2>
<p [class.low]="account.balance < 1000">₹{{ account.balance }}</p>
<input [(ngModel)]="amount" type="number" />
<button [disabled]="amount <= 0" (click)="transfer()">Send</button>
@for (t of txns; track t.id) {
  <li>{{ t.label }}: {{ t.amount }}</li>
} @empty {
  <li>No transactions</li>
}`,
      realWorld: "The transfer form disables Send while the amount is empty, highlights low balances in red with [class.low], and updates the 'You will send ₹...' preview live through two-way binding.",
      exercise: {
        task: "Write interpolate(template: string, ctx: Record<string, string | number>): string that replaces every {{ key }} (spaces optional) with ctx[key], and an empty string when the key is missing. Example: interpolate(\"Hi {{ name }}, ₹{{bal}}\", { name: \"Asha\", bal: 50 }) → \"Hi Asha, ₹50\".",
        js: "function interpolate(template, ctx) {\n  return template;\n}\n\nconsole.log(interpolate(\"Hi {{ name }}, ₹{{bal}}\", { name: \"Asha\", bal: 50 }));\n",
        needs: [["Record<\\s*string\\s*,", "type ctx as Record<string, string | number>"], ["\\)\\s*:\\s*string", "annotate the return type : string"]],
        test: "interpolate('Hi {{ name }}, ₹{{bal}}',{name:'Asha',bal:50})==='Hi Asha, ₹50'&&interpolate('{{a}}{{a}}-{{ missing }}',{a:1})==='11-'"
      }
    },
    {
      id: "ng-services",
      title: "Services and dependency injection",
      explain: "Logic that several components share (API calls, the logged-in user, a cart) lives in a service: a class marked @Injectable({ providedIn: \"root\" }). Components don't create services with new; they ask for them with inject(AccountService) or a constructor parameter, and Angular's injector hands back one shared instance (a singleton). Because the dependency is injected, tests can swap in a fake service.",
      syntax: `@Injectable({ providedIn: "root" })
export class AccountService {
  private http = inject(HttpClient);
  getAccounts() { return this.http.get<Account[]>("/api/accounts"); }
}

@Component({ selector: "app-dashboard", template: "..." })
export class DashboardComponent {
  private accounts = inject(AccountService);   // same instance everywhere
}
// In a test: providers: [{ provide: AccountService, useValue: fakeService }]`,
      realWorld: "AuthService stores the session token once; the header, the transfer page and an HTTP interceptor all inject it, so logging out in one place logs out everywhere.",
      exercise: {
        task: "Build a tiny injector: class Injector with get<T>(token: new () => T): T that creates the class on first request and returns the same instance afterwards (store instances in a Map), and provide<T>(token: new () => T, value: T): void that registers a replacement (for tests). Also write class AccountService with a private accounts array and total(): number.",
        js: "class AccountService {\n  accounts = [{ id: 1, balance: 500 }, { id: 2, balance: 300 }];\n}\n\nclass Injector {\n  \n}\n\nconst injector = new Injector();\n",
        needs: [["get\\s*<\\s*T\\s*>", "make get generic: get<T>(token: new () => T): T"], ["new\\s*\\(\\s*\\)\\s*=>\\s*T", "type the token as new () => T"], ["Map<", "store instances in a typed Map"], ["private\\s+accounts", "make accounts private"]],
        test: "(()=>{const i=new Injector();const a=i.get(AccountService),b=i.get(AccountService);const j=new Injector();const fake={total:()=>42};j.provide(AccountService,fake);return a===b&&a.total()===800&&j.get(AccountService)===fake})()"
      }
    },
    {
      id: "ng-routing",
      title: "Routing and route parameters",
      explain: "The router maps URLs to components. Routes are an array of { path, component }; :id marks a parameter, \"**\" is the fallback (404). <router-outlet> is where the matched component renders, routerLink navigates without reloading, and the component reads parameters with inject(ActivatedRoute). Guards (canActivate) block routes, e.g. when the user isn't logged in; loadComponent lazy-loads a page.",
      syntax: `export const routes: Routes = [
  { path: "", component: DashboardComponent },
  { path: "accounts/:id", component: AccountDetailComponent, canActivate: [authGuard] },
  { path: "transfer", loadComponent: () => import("./transfer.component") },
  { path: "**", component: NotFoundComponent }
];
// Template: <a routerLink="/accounts/42">View</a> <router-outlet />
// AccountDetailComponent: id = inject(ActivatedRoute).snapshot.paramMap.get("id");`,
      realWorld: "/accounts/42 opens the details of account 42; bookmarking or refreshing that URL reopens the same page, and the authGuard redirects to /login when the session has expired.",
      exercise: {
        task: "Write matchRoute(routes: Route[], url: string): Match where interface Route { path: string; name: string } and Match = { name: string; params: Record<string, string> }. Segments match literally, \":x\" captures a param, and \"**\" matches anything (fallback, use it only if nothing else matched). Return the first match.",
        js: "const routes = [\n  { path: \"\", name: \"dashboard\" },\n  { path: \"accounts/:id\", name: \"detail\" },\n  { path: \"**\", name: \"notFound\" }\n];\n\nfunction matchRoute(routes, url) {\n  \n}\n\nconsole.log(matchRoute(routes, \"accounts/42\"));\n",
        needs: [["interface\\s+Route", "declare interface Route"], ["Record<\\s*string\\s*,\\s*string\\s*>", "type params as Record<string, string>"]],
        test: "(()=>{const r=[{path:'',name:'dashboard'},{path:'**',name:'notFound'},{path:'accounts/:id',name:'detail'},{path:'accounts/:id/txns/:t',name:'txn'}];const a=matchRoute(r,'accounts/42'),b=matchRoute(r,''),c=matchRoute(r,'loans/x'),d=matchRoute(r,'accounts/7/txns/9');return a.name==='detail'&&a.params.id==='42'&&b.name==='dashboard'&&c.name==='notFound'&&d.params.t==='9'&&d.params.id==='7'})()"
      }
    },
    {
      id: "ng-pipes-signals",
      title: "Pipes and signals",
      explain: "Pipes format values in templates: {{ amount | currency:'INR' }}, {{ date | date:'dd MMM' }}, or your own @Pipe class with a transform() method. Signals (Angular 16+) are reactive state: count = signal(0) creates one, count() reads it, count.set(5) / count.update(n => n + 1) change it, and computed(() => ...) derives a value that recalculates only when its signals change. Templates that read signals update automatically.",
      syntax: `@Pipe({ name: "mask", standalone: true })
export class MaskPipe implements PipeTransform {
  transform(acc: string) { return "XXXX" + acc.slice(-4); }
}
// {{ "123456789012" | mask }}  →  XXXX9012

balance = signal(5000);
fee = signal(25);
net = computed(() => this.balance() - this.fee());
pay() { this.balance.update(b => b - 1000); }   // net() is now 3975`,
      realWorld: "Account numbers always show masked via a mask pipe, and the dashboard's 'available after pending payments' figure is a computed signal that updates the moment a payment is queued.",
      exercise: {
        task: "Write class MaskPipe with transform(acc: string): string returning \"XXXX\" + the last 4 digits. Then write signal<T>(initial: T) returning { get: () => T; set: (v: T) => void; update: (fn: (v: T) => T) => void }, and computed<T>(fn: () => T): () => T that re-runs fn each call.",
        js: "class MaskPipe {\n  transform(acc) {\n    return acc;\n  }\n}\n\nfunction signal(initial) {\n  \n}\n\nconst balance = signal(5000);\n",
        needs: [["transform\\s*\\(\\s*acc\\s*:\\s*string\\s*\\)\\s*:\\s*string", "type transform(acc: string): string"], ["signal\\s*<\\s*T\\s*>", "make signal generic: signal<T>(initial: T)"], ["computed\\s*<\\s*T\\s*>", "make computed generic"]],
        test: "(()=>{const b=signal(5000),f=signal(25),n=computed(()=>b.get()-f.get());b.update(x=>x-1000);const ok1=n()===3975;f.set(0);return ok1&&n()===4000&&new MaskPipe().transform('123456789012')==='XXXX9012'})()"
      }
    }
  ],
  mcqs: [
    { q: "Which decorator turns a class into an Angular component?", options: ["@Injectable", "@Component", "@NgModule", "@Pipe"], answer: 1 },
    { q: "Which syntax is property binding?", options: ["{{ value }}", "(click)=\"go()\"", "[disabled]=\"busy\"", "[(ngModel)]=\"amt\""], answer: 2 },
    { q: "What does providedIn: \"root\" give you?", options: ["A new instance per component", "One shared app-wide instance", "A lazy route", "A template"], answer: 1 },
    { q: "In the path \"accounts/:id\", what is :id?", options: ["A query string", "A route parameter", "A guard", "A child route"], answer: 1 },
    { q: "How do you read a signal named balance?", options: ["balance.value", "balance.get", "balance()", "this.balance$"], answer: 2 },
    { q: "Which sends data from a child component to its parent?", options: ["@Input()", "@Output() with EventEmitter", "routerLink", "a pipe"], answer: 1 }
  ],
  assignment: {
    title: "Assignment: mini Angular account module",
    brief: "Combine the chapters into one typed module. Press Run to type-check and run it.",
    requirements: [
      "An AccountService (accounts list, getById(id: number), transfer(from, to, amount) that rejects bad amounts)",
      "An Injector that returns the AccountService singleton",
      "A route table with \"\", \"accounts/:id\" and \"**\", resolved by your matchRoute",
      "An AccountDetailComponent whose template() uses interpolate and a MaskPipe for the account number",
      "A balance signal and a computed 'available' value; no any, zero type errors"
    ],
    js: "interface Account {\n  id: number;\n  number: string;\n  owner: string;\n  balance: number;\n}\n\nconst accounts: Account[] = [\n  { id: 1, number: \"123456789012\", owner: \"Asha\", balance: 5200 }\n];\nconsole.log(accounts[0].owner);\n"
  }
};
