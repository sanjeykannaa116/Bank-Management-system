// Lesson content, keyed by topic id. Each chapter has an explanation,
// a syntax example, a real-world example and a checked practical exercise.
// Exercise checks receive the learner's HTML parsed as a Document (no scripts run).
const LESSONS = {
  "frontend:html5": {
    intro: "HTML (HyperText Markup Language) describes the structure and meaning of a web page. The browser reads tags and builds the page from them.",
    chapters: [
      {
        id: "structure",
        title: "Document structure",
        explain: "Every page starts with <!DOCTYPE html>, then an <html> element holding <head> (metadata: title, charset, viewport) and <body> (what the user sees). The lang attribute helps screen readers and search engines.",
        syntax: `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>My Page</title>
</head>
<body>
  <h1>Hello, world</h1>
</body>
</html>`,
        realWorld: "Every bank login page you visit has this skeleton. The viewport meta tag is why it fits your phone screen instead of showing a tiny desktop page.",
        exercise: {
          task: "Write a page whose <title> is \"Bank Portal\" and whose body has an <h1> with the text \"Welcome\".",
          starter: "<!DOCTYPE html>\n<html lang=\"en\">\n<head>\n  <title></title>\n</head>\n<body>\n\n</body>\n</html>",
          check: d => d.title.trim() === "Bank Portal" && /welcome/i.test(d.querySelector("h1")?.textContent || "")
        }
      },
      {
        id: "text",
        title: "Headings, paragraphs and text",
        explain: "Use <h1> to <h6> for headings in order of importance (one <h1> per page). <p> holds paragraphs. <strong> marks important text, <em> adds emphasis, <br> breaks a line, and <ul>/<ol> with <li> make lists.",
        syntax: `<h1>Account Summary</h1>
<p>Your balance is <strong>$2,500</strong>.</p>
<h2>Recent activity</h2>
<ul>
  <li>Deposit: $500</li>
  <li>Withdrawal: $120</li>
</ul>`,
        realWorld: "A news article uses <h1> for the headline, <h2> for section titles and <p> for body text. Google uses these headings to understand the page.",
        exercise: {
          task: "Create an <h2> \"Services\" followed by an unordered list (<ul>) with at least 3 <li> items.",
          starter: "<h2></h2>\n<ul>\n  <li></li>\n</ul>",
          check: d => /services/i.test(d.querySelector("h2")?.textContent || "") && d.querySelectorAll("ul > li").length >= 3
        }
      },
      {
        id: "links",
        title: "Links",
        explain: "The <a> element links to another page with href. Use target=\"_blank\" with rel=\"noopener\" to open a new tab safely. href=\"#id\" jumps to an element on the same page, and mailto: opens an email client.",
        syntax: `<a href="https://example.com">Visit Example</a>
<a href="https://example.com" target="_blank" rel="noopener">New tab</a>
<a href="#contact">Jump to contact</a>
<a href="mailto:help@bank.com">Email support</a>`,
        realWorld: "Navigation menus, \"Forgot password?\" links and footer contact links are all <a> elements.",
        exercise: {
          task: "Add a link with the text \"Support\" that opens mailto:help@bank.com, and a link to https://example.com that opens in a new tab.",
          starter: "<a href=\"\">Support</a>\n",
          check: d => [...d.querySelectorAll("a")].some(a => a.getAttribute("href") === "mailto:help@bank.com" && /support/i.test(a.textContent)) &&
            [...d.querySelectorAll("a")].some(a => a.getAttribute("href")?.startsWith("https://example.com") && a.target === "_blank")
        }
      },
      {
        id: "images",
        title: "Images",
        explain: "<img> embeds an image. src is the file path or URL; alt describes the image for screen readers and shows if the image fails to load. Always set width/height to avoid layout jumps.",
        syntax: `<img src="logo.png" alt="Bank logo" width="120" height="40">
<figure>
  <img src="chart.png" alt="Monthly spending chart">
  <figcaption>Spending in November</figcaption>
</figure>`,
        realWorld: "Online shops show product photos with alt text like \"Red running shoe, side view\" so blind users and search engines know what is shown.",
        exercise: {
          task: "Add a <figure> containing an <img> with a non-empty alt attribute and a <figcaption>.",
          starter: "<figure>\n  <img width=\"120\" height=\"80\">\n</figure>",
          check: d => { const i = d.querySelector("figure img"); return !!i && !!i.getAttribute("alt")?.trim() && !!d.querySelector("figure figcaption"); }
        }
      },
      {
        id: "forms",
        title: "Forms",
        explain: "<form> collects user input. Each <input> needs a name, and a <label for> tied to its id. Types like email, password and number give built-in validation; required blocks empty submissions.",
        syntax: `<form action="/login" method="post">
  <label for="email">Email</label>
  <input id="email" name="email" type="email" required>
  <label for="pw">Password</label>
  <input id="pw" name="password" type="password" minlength="8" required>
  <button type="submit">Log in</button>
</form>`,
        realWorld: "A bank transfer form uses type=\"number\" for the amount, a <select> for the account and required fields so empty transfers are never sent.",
        exercise: {
          task: "Build a login <form> with a required email input (type=\"email\"), a password input, labels linked with for/id, and a submit button.",
          starter: "<form>\n\n</form>",
          check: d => {
            const email = d.querySelector('form input[type="email"][required]');
            const pw = d.querySelector('form input[type="password"]');
            const labelled = el => !!el?.id && !!d.querySelector(`label[for="${el.id}"]`);
            return labelled(email) && labelled(pw) && !!d.querySelector('form button, form input[type="submit"]');
          }
        }
      },
      {
        id: "semantic",
        title: "Semantic tags",
        explain: "Semantic elements say what content is: <header>, <nav>, <main>, <section>, <article>, <aside> and <footer>. They replace anonymous <div>s, improve accessibility and help SEO.",
        syntax: `<header><h1>SafeBank</h1>
  <nav><a href="/">Home</a> <a href="/accounts">Accounts</a></nav>
</header>
<main>
  <section><h2>Your accounts</h2></section>
</main>
<footer>© 2026 SafeBank</footer>`,
        realWorld: "Screen readers let users jump straight to <nav> or <main>. That only works when the site uses semantic tags instead of plain <div>s.",
        exercise: {
          task: "Lay out a page with <header> (containing a <nav>), <main> and <footer>.",
          starter: "<div>Header</div>\n<div>Content</div>\n<div>Footer</div>",
          check: d => !!d.querySelector("header nav") && !!d.querySelector("main") && !!d.querySelector("footer")
        }
      },
      {
        id: "tables",
        title: "Tables",
        explain: "Use <table> for tabular data (never for page layout). <thead> holds header rows with <th> cells (scope=\"col\" helps screen readers), <tbody> holds data rows of <td> cells, and <caption> describes the table. colspan/rowspan merge cells.",
        syntax: `<table>
  <caption>December statement</caption>
  <thead><tr><th scope="col">Date</th><th scope="col">Description</th><th scope="col">Amount</th></tr></thead>
  <tbody>
    <tr><td>Dec 1</td><td>Salary</td><td>+3000</td></tr>
    <tr><td>Dec 2</td><td>Rent</td><td>-1200</td></tr>
  </tbody>
</table>`,
        realWorld: "Every bank statement is a table: date, description, debit, credit and balance columns, one row per transaction.",
        exercise: {
          task: "Build a statement table with a <caption>, a <thead> row of at least 3 <th> cells (Date, Description, Amount) and a <tbody> with at least 2 transaction rows.",
          starter: "<!-- statement table -->\n",
          check: d => !!d.querySelector("table caption") && d.querySelectorAll("table thead th").length >= 3 &&
            d.querySelectorAll("table tbody tr").length >= 2 && !!d.querySelector("tbody td")
        }
      }
    ],
    mcqs: [
      { q: "Which element holds the page title shown in the browser tab?", options: ["<h1>", "<title>", "<header>", "<meta>"], answer: 1 },
      { q: "What is the alt attribute on <img> used for?", options: ["Image size", "Tooltip styling", "Text alternative for accessibility", "Lazy loading"], answer: 2 },
      { q: "Which input type gives built-in email validation?", options: ["type=\"text\"", "type=\"mail\"", "type=\"email\"", "type=\"url\""], answer: 2 },
      { q: "Which tag is semantic?", options: ["<div>", "<span>", "<nav>", "<b>"], answer: 2 },
      { q: "How do you safely open a link in a new tab?", options: ["target=\"_blank\" rel=\"noopener\"", "new=\"tab\"", "open=\"true\"", "href=\"_blank\""], answer: 0 }
    ],
    assignment: {
      title: "Assignment: Bank landing page",
      brief: "Build a single-page landing site for a fictional bank using only HTML.",
      requirements: [
        "Correct document structure with lang, charset, viewport and title",
        "<header> with a logo image (with alt) and a <nav> of 3 links",
        "<main> with a hero <section> (h1 + paragraph) and a services <ul>",
        "A contact <form> with name, email (required) and message (<textarea>) fields, all labelled",
        "<footer> with a mailto: link"
      ]
    }
  },
  // CSS3: exercises have an HTML starter plus a css starter; checks get (doc, win) of the rendered page.
  "frontend:css3": {
    intro: "CSS (Cascading Style Sheets) controls how HTML looks: colors, spacing, layout and how the page adapts to screen size. Each rule is a selector plus declarations: selector { property: value; }.",
    chapters: [
      {
        id: "selectors",
        title: "Selectors",
        explain: "Selectors pick which elements a rule styles. Type (p), class (.card), id (#total), descendant (nav a), child (ul > li), attribute (input[type=email]) and pseudo-classes (a:hover, li:first-child). When rules conflict, the more specific selector wins: id > class > type; equal specificity means the later rule wins.",
        syntax: `p { line-height: 1.5; }
.card { border: 1px solid #ccc; }
#total { font-weight: bold; }
nav a:hover { text-decoration: underline; }
ul > li:first-child { color: green; }
input[type="email"] { border-color: blue; }`,
        realWorld: "A banking app marks overdue payments with a .overdue class; one CSS rule turns every overdue row red without touching each row.",
        exercise: {
          task: "In the CSS tab: make elements with class \"debit\" red (color: red) and the element with id \"balance\" bold (font-weight: bold).",
          starter: "<p id=\"balance\">Balance: $2,500</p>\n<ul>\n  <li class=\"debit\">Coffee -$4</li>\n  <li>Salary +$3,000</li>\n</ul>",
          css: "/* write your rules here */\n",
          check: (d, w) => w.getComputedStyle(d.querySelector(".debit")).color === "rgb(255, 0, 0)" &&
            +w.getComputedStyle(d.getElementById("balance")).fontWeight >= 700
        }
      },
      {
        id: "boxmodel",
        title: "Box model",
        explain: "Every element is a box: content, then padding (inside the border), border, then margin (outside). By default width sets only the content, so padding and border add to it. box-sizing: border-box makes width include padding and border, which is far easier to reason about.",
        syntax: `* { box-sizing: border-box; }
.card {
  width: 300px;      /* total width, thanks to border-box */
  padding: 16px;     /* space inside the border */
  border: 2px solid #ddd;
  margin: 12px auto; /* space outside; auto centers horizontally */
}`,
        realWorld: "Card layouts on a dashboard keep equal widths because the team sets border-box globally; otherwise adding padding would break the grid.",
        exercise: {
          task: "Style .card so it is exactly 300px wide in total, with 20px padding and a 2px solid border (hint: box-sizing).",
          starter: "<div class=\"card\">Savings account</div>",
          css: ".card {\n\n}",
          check: (d, w) => { const c = d.querySelector(".card"), s = w.getComputedStyle(c);
            return c.offsetWidth === 300 && s.paddingLeft === "20px" && s.borderLeftWidth === "2px" && s.borderLeftStyle === "solid"; }
        }
      },
      {
        id: "units",
        title: "Colors and units",
        explain: "Colors: named (red), hex (#1e40af), rgb()/rgba() and hsl(). Units: px is fixed; rem is relative to the root font size (good for accessible text); em is relative to the parent font; % is relative to the parent size; vw/vh are percent of the viewport.",
        syntax: `:root { font-size: 16px; }
h1 { font-size: 2rem;  color: #1e40af; }   /* 32px */
.banner { width: 100%; height: 40vh; background: rgba(0,0,0,.6); }
.note { font-size: 0.875rem; color: hsl(210, 10%, 40%); }`,
        realWorld: "Using rem for text means a user who increases their browser font size gets larger text everywhere, an accessibility requirement for many banks.",
        exercise: {
          task: "Make the h1 font-size 2rem (32px here) and give .banner a background color of #1e40af.",
          starter: "<h1>Open an account</h1>\n<div class=\"banner\">Low fees</div>",
          css: "",
          check: (d, w) => w.getComputedStyle(d.querySelector("h1")).fontSize === "32px" &&
            w.getComputedStyle(d.querySelector(".banner")).backgroundColor === "rgb(30, 64, 175)"
        }
      },
      {
        id: "flexbox",
        title: "Flexbox",
        explain: "display: flex lays children out in a row (or column with flex-direction). justify-content aligns along the main axis (space-between, center), align-items along the cross axis, gap adds space between items, and flex: 1 lets an item grow to fill space.",
        syntax: `.navbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 16px;
}
.search { flex: 1; }`,
        realWorld: "Nearly every site header (logo left, menu right) is a flex container with justify-content: space-between.",
        exercise: {
          task: "Make nav a flex container with justify-content: space-between and align-items: center, so the logo and links sit at opposite ends.",
          starter: "<nav>\n  <strong>MyBank</strong>\n  <div><a href=\"#\">Login</a></div>\n</nav>",
          css: "nav {\n\n}",
          check: (d, w) => { const s = w.getComputedStyle(d.querySelector("nav"));
            return s.display === "flex" && s.justifyContent === "space-between" && s.alignItems === "center"; }
        }
      },
      {
        id: "grid",
        title: "Grid",
        explain: "display: grid creates rows and columns. grid-template-columns defines column sizes; the fr unit shares free space. repeat(3, 1fr) makes three equal columns, and repeat(auto-fit, minmax(200px, 1fr)) makes as many columns as fit. gap sets gutters.",
        syntax: `.cards {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 16px;
}
.wide { grid-column: span 2; }`,
        realWorld: "Account dashboards show balance, spending and savings cards in a grid that reflows from 3 columns on desktop to 1 on phones.",
        exercise: {
          task: "Make .cards a grid with 3 equal columns (1fr each) and a 16px gap.",
          starter: "<div class=\"cards\">\n  <div>Checking</div><div>Savings</div><div>Credit</div>\n</div>",
          css: ".cards {\n\n}",
          check: (d, w) => { const s = w.getComputedStyle(d.querySelector(".cards"));
            const cols = s.gridTemplateColumns.split(" ").map(parseFloat);
            return s.display === "grid" && cols.length === 3 && Math.max(...cols) - Math.min(...cols) < 1 && s.columnGap === "16px"; }
        }
      },
      {
        id: "media",
        title: "Media queries",
        explain: "Media queries apply rules only when a condition holds, usually the viewport width. Mobile-first means writing base styles for phones, then adding @media (min-width: ...) blocks for larger screens. The page is checked here at a 500px-wide viewport.",
        syntax: `.cards { display: grid; grid-template-columns: repeat(3, 1fr); }
@media (max-width: 600px) {
  .cards { grid-template-columns: 1fr; }
  nav { flex-direction: column; }
}`,
        realWorld: "When you open your bank site on a phone, a media query collapses the 3-column card grid into a single column and swaps the menu for a hamburger.",
        exercise: {
          task: "Add a media query so that at widths up to 600px, .menu gets display: none. (The check renders your page 500px wide.)",
          starter: "<nav><strong>MyBank</strong> <span class=\"menu\">Home · Loans · Cards</span></nav>",
          css: ".menu { display: inline; }\n",
          width: 500,
          check: (d, w) => w.getComputedStyle(d.querySelector(".menu")).display === "none" && /@media/.test(d.querySelector("style").textContent)
        }
      }
    ],
    mcqs: [
      { q: "Which selector has the highest specificity?", options: ["p", ".note", "#total", "div p"], answer: 2 },
      { q: "With box-sizing: border-box, width includes…", options: ["Content only", "Content, padding and border", "Content and margin", "Margin only"], answer: 1 },
      { q: "rem units are relative to…", options: ["The parent font size", "The viewport width", "The root (html) font size", "The screen DPI"], answer: 2 },
      { q: "Which property aligns flex items along the main axis?", options: ["align-items", "justify-content", "flex-wrap", "place-self"], answer: 1 },
      { q: "What does grid-template-columns: repeat(3, 1fr) create?", options: ["3 rows", "3 equal columns", "1 column 3fr wide", "A 3px gap"], answer: 1 }
    ],
    assignment: {
      title: "Assignment: Style the bank landing page",
      brief: "Take your HTML5 bank landing page and make it look professional and responsive with CSS. A starter structure is loaded; switch to the CSS tab.",
      requirements: [
        "Global box-sizing: border-box and a readable font in rem units",
        "Header as a flexbox: logo left, nav links right",
        "Services as a 3-column grid that becomes 1 column under 600px",
        "Hover styles for nav links and buttons",
        "Contact form inputs full-width with padding and a focus outline"
      ],
      starter: "<header><strong>MyBank</strong><nav><a href=\"#\">Home</a> <a href=\"#\">Loans</a> <a href=\"#\">Contact</a></nav></header>\n<main>\n  <section><h1>Banking made simple</h1><p>Open an account in minutes.</p></section>\n  <ul class=\"services\"><li>Savings</li><li>Loans</li><li>Cards</li></ul>\n  <form><label>Email <input type=\"email\"></label> <button>Send</button></form>\n</main>",
      css: "/* your styles */\n"
    }
  }
};
