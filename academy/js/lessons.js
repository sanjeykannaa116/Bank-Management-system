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
  }
};
