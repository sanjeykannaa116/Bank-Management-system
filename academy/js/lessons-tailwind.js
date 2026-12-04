// Session 14: Tailwind CSS (Frontend Phase 3). lib: "tailwind" makes runDOM compile the classes found in the
// HTML + JS with the real Tailwind 4 compiler (js/vendor/tailwind-src.js, lazy-loaded) and inline the CSS.
let twLoading = null;
function loadTW() {
  return twLoading = twLoading || new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = "js/vendor/tailwind-src.js";
    s.onload = resolve; s.onerror = () => { twLoading = null; reject(new Error("Could not load Tailwind")); };
    document.head.appendChild(s);
  });
}
async function twHead(src) {
  try { await loadTW(); return `<style>${(await window.twCompile(src)).replace(/<\/style/gi, "<\\/style")}</style>`; }
  catch (e) { return `<script>console.error(${JSON.stringify("Tailwind: " + e.message)})<\/script>`; }
}
const twCls = (sel, ...c) => `document.querySelector('${sel}').classList.contains('${c.join("')&&document.querySelector('" + sel + "').classList.contains('")}')`;

LESSONS["frontend:tailwind-css"] = {
  lib: "tailwind",
  intro: "Tailwind CSS is a utility-first framework: instead of writing a .card rule in a stylesheet, you compose small single-purpose classes right in the HTML (p-4 rounded-lg bg-white shadow). Only the classes you actually use are generated, so the CSS stays tiny. Every editor here runs the real Tailwind 4 compiler on your HTML and JS, so any utility you type works offline.",
  chapters: [
    {
      id: "tw-utilities",
      title: "Utility classes: spacing, sizing, typography",
      explain: "Spacing is p-* (padding) and m-* (margin), with sides px/py/pt/pr/pb/pl and mx/my/mt...; the number is a scale where 1 = 0.25rem (4px), so p-4 = 16px and mt-2 = 8px. Sizing: w-full, w-64, max-w-md, h-10. Text: text-sm/base/lg/2xl for size, font-medium/semibold/bold for weight, text-center/right, tracking-wide, uppercase. Borders and corners: border, border-2, rounded, rounded-lg, rounded-full.",
      syntax: `<div class="p-4 max-w-sm rounded-lg border">
  <p class="text-sm uppercase tracking-wide">Savings</p>
  <p class="mt-2 text-2xl font-bold">₹5,200</p>
</div>`,
      realWorld: "A balance tile is styled entirely in the markup, so a developer can tweak spacing on one screen without worrying that a shared .card rule breaks another page.",
      exercise: {
        task: "Style the balance tile with Tailwind only: give #tile padding p-4, a border and rounded-lg corners; make #bal text-2xl and font-bold with a top margin of mt-2.",
        dom: '<div id="tile">\n  <p>Savings balance</p>\n  <p id="bal">₹5,200</p>\n</div>',
        js: "// No JS needed — edit the HTML tab\n",
        test: "(()=>{const t=getComputedStyle(document.querySelector('#tile')),b=getComputedStyle(document.querySelector('#bal'));return t.paddingTop==='16px'&&t.borderTopWidth==='1px'&&t.borderTopLeftRadius==='8px'&&b.fontSize==='24px'&&+b.fontWeight>=700&&b.marginTop==='8px'})()"
      }
    },
    {
      id: "tw-colors",
      title: "Colors and states (hover, focus)",
      explain: "Colors are color-shade pairs: bg-blue-600, text-white, text-red-600, border-slate-300. Shades go from 50 (lightest) to 950 (darkest). Add /opacity like bg-black/50. State variants prefix any utility: hover:bg-blue-700, focus:ring-2, disabled:opacity-50. The variant only applies in that state, so one class list describes all states.",
      syntax: `<button class="bg-blue-600 text-white px-4 py-2 rounded
               hover:bg-blue-700 focus:ring-2 focus:ring-blue-300
               disabled:opacity-50">Transfer</button>
<span class="text-red-600">-₹1,450</span>`,
      realWorld: "Debits show in red and credits in green across every statement; the Pay button darkens on hover and greys out while a payment is processing.",
      exercise: {
        task: "Make #pay a blue button: bg-blue-600, text-white, px-4, py-2, rounded, plus hover:bg-blue-700. Make #debit text-red-600 and #credit text-green-600.",
        dom: '<button id="pay">Pay bill</button>\n<p>Rent: <span id="debit">-₹12,000</span></p>\n<p>Salary: <span id="credit">+₹48,000</span></p>',
        js: "// Edit the HTML tab\n",
        test: `(()=>{const p=getComputedStyle(document.querySelector('#pay')),c=s=>getComputedStyle(document.querySelector(s)).color;const css=[...document.styleSheets].map(s=>[...s.cssRules].map(r=>r.cssText).join('')).join('');return p.paddingLeft==='16px'&&p.paddingTop==='8px'&&p.backgroundColor!=='rgba(0, 0, 0, 0)'&&c('#debit')!==c('#credit')&&${twCls("#pay", "bg-blue-600", "text-white", "rounded", "hover:bg-blue-700")}&&${twCls("#debit", "text-red-600")}&&${twCls("#credit", "text-green-600")}&&css.includes('hover\\\\:bg-blue-700')})()`
      }
    },
    {
      id: "tw-layout",
      title: "Flexbox and grid",
      explain: "flex turns on flexbox; justify-between / justify-center and items-center align children; gap-4 spaces them; flex-col stacks vertically. grid with grid-cols-3 makes a 3-column grid, col-span-2 widens a cell. These are the same CSS properties you learned in CSS3, just as classes.",
      syntax: `<div class="flex items-center justify-between gap-4">
  <span>Electricity</span><span class="font-bold">-₹1,450</span>
</div>
<div class="grid grid-cols-3 gap-4">
  <div>Savings</div><div>Current</div><div>Loans</div>
</div>`,
      realWorld: "A transactions list uses flex justify-between for each row, and the dashboard summary uses a three-column grid of account tiles.",
      exercise: {
        task: "Make #row a flex row with items-center and justify-between. Make #cards a grid with grid-cols-3 and gap-4 so the three tiles sit side by side.",
        dom: '<div id="row">\n  <span>Electricity bill</span>\n  <span>-₹1,450</span>\n</div>\n<div id="cards">\n  <div>Savings</div>\n  <div>Current</div>\n  <div>Loans</div>\n</div>',
        js: "// Edit the HTML tab\n",
        test: "(()=>{const r=getComputedStyle(document.querySelector('#row')),g=getComputedStyle(document.querySelector('#cards')),k=[...document.querySelectorAll('#cards > div')].map(d=>d.getBoundingClientRect());return r.display==='flex'&&r.justifyContent==='space-between'&&r.alignItems==='center'&&g.display==='grid'&&g.columnGap==='16px'&&Math.abs(k[0].top-k[2].top)<2&&k[1].left>k[0].right})()"
      }
    },
    {
      id: "tw-responsive",
      title: "Responsive prefixes (mobile first)",
      explain: "Unprefixed classes apply at every width; prefixes apply from a breakpoint up: sm 640px, md 768px, lg 1024px, xl 1280px. So grid-cols-1 md:grid-cols-3 is one column on phones and three from tablets. hidden md:block hides something on phones only. Design the phone layout first, then add md:/lg: overrides.",
      syntax: `<div class="grid grid-cols-1 md:grid-cols-3 gap-4">...</div>
<p class="text-base lg:text-lg">Bigger text on laptops</p>
<nav class="hidden md:flex">Desktop menu</nav>`,
      realWorld: "Account tiles stack on a phone and line up three-across on a laptop, and the long sidebar menu is hidden on phones behind a menu button.",
      exercise: {
        task: "Make #cards one column on phones and three columns from md (768px) up: grid grid-cols-1 md:grid-cols-3. Hide #side on phones and show it as block from md up (hidden md:block). The preview is narrow, so the test also checks the generated CSS.",
        dom: '<aside id="side">Menu</aside>\n<div id="cards">\n  <div>Savings</div>\n  <div>Current</div>\n  <div>Loans</div>\n</div>',
        js: "// Edit the HTML tab\n",
        test: `(()=>{const css=[...document.styleSheets].map(s=>[...s.cssRules].map(r=>r.cssText).join('')).join('');const wide=innerWidth>=768,g=getComputedStyle(document.querySelector('#cards')),s=getComputedStyle(document.querySelector('#side'));return g.display==='grid'&&s.display===(wide?'block':'none')&&g.gridTemplateColumns.split(' ').length===(wide?3:1)&&css.includes('md\\\\:grid-cols-3')&&css.includes('md\\\\:block')&&${twCls("#cards", "grid-cols-1", "md:grid-cols-3")}})()`
      }
    },
    {
      id: "tw-dark",
      title: "Dark mode with the dark: variant",
      explain: "dark:bg-slate-900 applies only in dark mode. By default Tailwind 4 follows the OS setting (prefers-color-scheme). For a toggle button, configure a class-based variant in your CSS: @custom-variant dark (&:where(.dark, .dark *)); — this sandbox is already set up that way. Then adding class dark to <html> switches every dark: utility on the page at once.",
      syntax: `/* app.css */
@import "tailwindcss";
@custom-variant dark (&:where(.dark, .dark *));

<div class="bg-white text-slate-900 dark:bg-slate-900 dark:text-white">...</div>
<script>
  btn.onclick = () => document.documentElement.classList.toggle("dark");
</script>`,
      realWorld: "Net-banking apps offer a dark theme for night use; one class on <html> flips every card, table and button without separate stylesheets.",
      exercise: {
        task: "Give #card bg-white and dark:bg-slate-900 (plus p-4). In JS, make #toggle add/remove the class dark on document.documentElement each click.",
        dom: '<button id="toggle">Toggle theme</button>\n<div id="card">\n  <p>Savings ₹5,200</p>\n</div>',
        js: "const toggle = document.querySelector(\"#toggle\");\n// toggle the dark class on <html>\n",
        test: "(()=>{const c=document.querySelector('#card'),bg=()=>getComputedStyle(c).backgroundColor,t=document.querySelector('#toggle'),root=document.documentElement;root.classList.remove('dark');const light=bg();t.click();const on=root.classList.contains('dark'),dark=bg();t.click();return on&&!root.classList.contains('dark')&&light!==dark&&light!=='rgba(0, 0, 0, 0)'&&c.classList.contains('dark:bg-slate-900')&&bg()===light})()"
      }
    }
  ],
  mcqs: [
    { q: "With Tailwind's default scale, how much padding does p-4 give?", options: ["4px", "16px", "4rem", "40px"], answer: 1 },
    { q: "What does md:grid-cols-3 mean?", options: ["Only on medium screens exactly", "Three columns from 768px up", "Three columns below 768px", "Medium gap between 3 columns"], answer: 1 },
    { q: "Which class applies a darker blue only while hovering?", options: ["bg-blue-700:hover", "hover:bg-blue-700", "bg-hover-blue-700", "on-hover:blue-700"], answer: 1 },
    { q: "Why is Tailwind's production CSS usually small?", options: ["It only ships colors", "It generates only the classes found in your files", "It uses images", "It needs no CSS at all"], answer: 1 },
    { q: "How do you make dark: utilities follow a .dark class instead of the OS setting (Tailwind 4)?", options: ["darkMode: true in HTML", "@custom-variant dark (&:where(.dark, .dark *));", "Add class dark-mode to body", "It is not possible"], answer: 1 },
    { q: "Which pair centers items vertically and pushes them to both ends in a flex row?", options: ["items-center justify-between", "text-center justify-end", "align-middle float-right", "grid place-items-center"], answer: 0 }
  ],
  assignment: {
    title: "Assignment: Tailwind banking dashboard",
    brief: "Build a responsive, themeable dashboard with Tailwind utilities and a little JS. Press Run, and use the theme button.",
    requirements: [
      "Load \"/api/accounts\" with fetch and render one tile per account in a grid-cols-1 md:grid-cols-3 gap-4 grid",
      "Each tile: p-4 rounded-lg shadow, owner in text-sm, balance in text-2xl font-bold; balances below 1000 in text-red-600",
      "A header with flex justify-between: the title on the left, a theme button on the right that toggles dark on <html>",
      "Every surface has a dark: variant (dark:bg-slate-800, dark:text-white) and buttons have hover: states"
    ],
    dom: '<div class="p-4 min-h-screen bg-slate-100 dark:bg-slate-900">\n  <header id="top"></header>\n  <div id="cards"></div>\n</div>',
    js: "// fetch(\"/api/accounts\").then(r => r.json()).then(...)\n// Tip: classes written in JS strings are compiled too.\n"
  }
};
