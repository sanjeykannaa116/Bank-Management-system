// Session 11: Bootstrap 5 (Frontend Phase 2). lib: "bootstrap" makes the DOM runner inline the vendored
// Bootstrap CSS (js/vendor/bootstrap-src.js) into the sandbox, so classes work offline. Tests read computed styles.
LESSONS["frontend:bootstrap"] = {
  lib: "bootstrap",
  intro: "Bootstrap is a CSS framework: you add ready-made class names (row, col-md-6, btn btn-primary, card, form-control) instead of writing CSS yourself. It gives a 12-column responsive grid, styled components and utility classes, which is why many bank admin panels and internal tools are built with it.",
  chapters: [
    {
      id: "bs-grid",
      title: "Grid: container, row, col",
      explain: "Put content in .container, rows in .row, and columns in .col-*. A row has 12 columns: .col-6 takes half, .col-4 a third. Breakpoint infixes make it responsive: .col-12 .col-md-6 is full width on phones and half from 768px (md) up. .g-3 adds gutters between columns.",
      syntax: `<div class="container">
  <div class="row g-3">
    <div class="col-12 col-md-4">Savings</div>
    <div class="col-12 col-md-4">Current</div>
    <div class="col-12 col-md-4">Loans</div>
  </div>
</div>`,
      realWorld: "An account summary page shows three balance cards side by side on a laptop and stacked on a phone, with no custom media queries.",
      exercise: {
        task: "Make #a and #b sit side by side, each taking half the row (use Bootstrap classes only: wrap them in a .row and give each a .col-6 class).",
        dom: '<div class="container">\n  <div id="wrap">\n    <div id="a">Savings ₹5,200</div>\n    <div id="b">Current ₹830</div>\n  </div>\n</div>',
        js: "// No JS needed — edit the HTML tab\n",
        test: "(()=>{const a=document.querySelector('#a').getBoundingClientRect(),b=document.querySelector('#b').getBoundingClientRect();return getComputedStyle(document.querySelector('#a').parentElement).display==='flex'&&Math.abs(a.top-b.top)<2&&Math.abs(a.width-b.width)<2&&a.width>0&&document.querySelector('#a').className.includes('col-')})()"
      }
    },
    {
      id: "bs-components",
      title: "Components: buttons, cards, alerts, badges",
      explain: "Components are groups of classes: .btn plus a color (.btn-primary, .btn-outline-danger) and size (.btn-sm); .card with .card-body, .card-title; .alert .alert-success for messages; .badge .text-bg-warning for small labels. Colors use the theme names primary, secondary, success, danger, warning, info.",
      syntax: `<div class="card">
  <div class="card-body">
    <h5 class="card-title">Savings <span class="badge text-bg-success">Active</span></h5>
    <p class="card-text">₹5,200</p>
    <button class="btn btn-primary btn-sm">Transfer</button>
  </div>
</div>
<div class="alert alert-success">Transfer complete</div>`,
      realWorld: "After a payment, the page shows a green .alert-success banner, and each account card has a coloured status badge.",
      exercise: {
        task: "Turn #pay into a primary Bootstrap button, put the account inside a .card with a .card-body, and make #msg a success alert.",
        dom: '<div id="acct">\n  <h5>Savings</h5>\n  <p>₹5,200</p>\n  <button id="pay">Pay bill</button>\n</div>\n<div id="msg">Bill paid</div>',
        js: "// Edit the HTML tab\n",
        test: "(()=>{const p=document.querySelector('#pay'),m=document.querySelector('#msg');return p.matches('.btn.btn-primary')&&!!p.closest('.card .card-body')&&m.matches('.alert.alert-success')&&getComputedStyle(p).borderTopLeftRadius!=='0px'})()"
      }
    },
    {
      id: "bs-utilities",
      title: "Utility classes: spacing, flex, text",
      explain: "Utilities do one thing each. Spacing: m/p + side (t, b, s, e, x, y) + size 0–5, e.g. .mt-3, .px-2. Flex: .d-flex .justify-content-between .align-items-center. Text: .text-end, .fw-bold, .text-danger. Display: .d-none .d-md-block hides on phones. They replace most one-off CSS.",
      syntax: `<div class="d-flex justify-content-between align-items-center p-3">
  <span class="fw-bold">Rent</span>
  <span class="text-danger">-₹12,000</span>
</div>
<p class="d-none d-md-block">Only on tablets and up</p>`,
      realWorld: "Every transaction row puts the description on the left and the red amount on the right with one line of classes.",
      exercise: {
        task: "Make #row a flex row with its two spans pushed to opposite ends (justify-content-between), give it padding p-3, and make #amt bold and red (fw-bold, text-danger).",
        dom: '<div id="row">\n  <span>Electricity bill</span>\n  <span id="amt">-₹1,450</span>\n</div>',
        js: "// Edit the HTML tab\n",
        test: "(()=>{const r=getComputedStyle(document.querySelector('#row')),a=getComputedStyle(document.querySelector('#amt'));return r.display==='flex'&&r.justifyContent==='space-between'&&r.paddingTop==='16px'&&+a.fontWeight>=700&&a.color!=='rgb(73, 80, 87)'&&document.querySelector('#amt').classList.contains('text-danger')})()"
      }
    },
    {
      id: "bs-forms",
      title: "Forms and validation styles",
      explain: "Wrap each field in .mb-3 with a .form-label and a .form-control (or .form-select). Add .is-invalid to a field and show a sibling .invalid-feedback message — Bootstrap shows it only when the field is invalid. .is-valid gives the green style. Your JS decides which class to add.",
      syntax: `<div class="mb-3">
  <label class="form-label" for="amt">Amount</label>
  <input class="form-control is-invalid" id="amt">
  <div class="invalid-feedback">Enter an amount above 0</div>
</div>`,
      realWorld: "A transfer form marks the amount field red with a message when it exceeds the balance, before anything is sent to the server.",
      exercise: {
        task: "Give #amt the form-control class. In JS, on submit of #f (preventDefault), add is-invalid to #amt when its value is not a number above 0, otherwise remove is-invalid and add is-valid. The .invalid-feedback div is already there.",
        dom: '<form id="f">\n  <label for="amt">Amount</label>\n  <input id="amt">\n  <div class="invalid-feedback">Enter an amount above 0</div>\n  <button class="btn btn-primary mt-2">Send</button>\n</form>',
        js: "const f = document.querySelector(\"#f\"), amt = document.querySelector(\"#amt\");\n// your submit handler\n",
        test: "(()=>{const f=document.querySelector('#f'),a=document.querySelector('#amt'),fb=document.querySelector('.invalid-feedback'),s=()=>f.dispatchEvent(new Event('submit',{cancelable:true}));a.value='-5';s();const bad=a.classList.contains('is-invalid')&&getComputedStyle(fb).display==='block';a.value='250';s();return a.classList.contains('form-control')&&bad&&!a.classList.contains('is-invalid')&&a.classList.contains('is-valid')&&getComputedStyle(fb).display==='none'})()"
      }
    }
  ],
  mcqs: [
    { q: "How many columns does a Bootstrap row have?", options: ["10", "12", "16", "Unlimited"], answer: 1 },
    { q: "What does class=\"col-12 col-md-6\" do?", options: ["Always half width", "Full width on small screens, half from md (768px) up", "Hides on mobile", "12px wide"], answer: 1 },
    { q: "Which makes a blue main-action button?", options: ["button-blue", "btn btn-primary", "btn-main", "primary"], answer: 1 },
    { q: "What does .mt-3 mean?", options: ["Margin-top size 3", "Max-tablet 3 columns", "Mobile text size 3", "Three columns"], answer: 0 },
    { q: "When is a .invalid-feedback message shown?", options: ["Always", "When a sibling field has .is-invalid", "Only on submit automatically", "Never without JS plugins"], answer: 1 },
    { q: "Which pushes two flex children to opposite ends?", options: [".justify-content-between", ".text-end", ".align-items-center", ".float-start"], answer: 0 }
  ],
  assignment: {
    title: "Assignment: Bootstrap account dashboard",
    brief: "Build a responsive account dashboard with Bootstrap classes and a little JS. Press Run to try it, and resize to check the grid.",
    requirements: [
      "A .container with a .row of three account .card elements: col-12 on phones, col-md-4 from tablets",
      "Each card shows the owner, balance and a status .badge (Active / Low balance below 1000)",
      "Load \"/api/accounts\" with fetch and render the cards from the data",
      "A transfer form with .form-control fields that marks the amount .is-invalid when it is empty or ≤ 0, and shows an .alert-success on success"
    ],
    dom: '<div class="container py-3">\n  <div class="row g-3" id="cards"></div>\n  <form id="f" class="mt-3"></form>\n</div>',
    js: "// fetch(\"/api/accounts\").then(r => r.json()).then(...)\n"
  }
};
