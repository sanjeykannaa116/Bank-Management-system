// Responsive Design lessons. Exercises reuse the CSS runner (starter HTML + css); checks get
// (doc, win) of the page rendered in a hidden iframe `width` pixels wide, so media queries apply.
const svgImg = 'data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%22800%22 height=%22400%22%3E%3Crect width=%22800%22 height=%22400%22 fill=%22teal%22/%3E%3C/svg%3E';
const styleText = d => [...d.querySelectorAll("style")].map(s => s.textContent).join("\n");
LESSONS["frontend:responsive-design"] = {
  intro: "Responsive design makes one page work on phones, tablets and desktops. You combine the viewport meta tag, fluid sizes, flexible images and media queries. Each check renders your page at a fixed viewport width (given in the task).",
  chapters: [
    {
      id: "viewport",
      title: "The viewport meta tag",
      explain: "Without a viewport meta tag, mobile browsers pretend the screen is ~980px wide and zoom out, so text becomes tiny and your media queries never fire. width=device-width makes the layout viewport match the device; initial-scale=1 sets the starting zoom.",
      syntax: `<head>
  <meta name="viewport" content="width=device-width, initial-scale=1">
</head>`,
      realWorld: "Open an old bank site on a phone and you have to pinch-zoom to tap Login: that site is missing this one line.",
      exercise: {
        task: "Add a viewport meta tag with content \"width=device-width, initial-scale=1\" inside <head>.",
        starter: "<!DOCTYPE html>\n<html lang=\"en\">\n<head>\n  <title>MyBank</title>\n</head>\n<body><h1>MyBank</h1></body>\n</html>",
        css: "", width: 375,
        check: d => /width\s*=\s*device-width/.test(d.querySelector('meta[name="viewport"]')?.getAttribute("content") || "")
      }
    },
    {
      id: "mobile-first",
      title: "Mobile-first",
      explain: "Write the base CSS for the smallest screen (usually a single column), then add @media (min-width: …) blocks that enhance the layout as space grows. Phones download less override CSS, and the simple layout is the default if anything fails.",
      syntax: `.cards { display: grid; gap: 16px; }          /* phone: 1 column */
@media (min-width: 768px) {
  .cards { grid-template-columns: 1fr 1fr; }    /* tablet+: 2 columns */
}`,
      realWorld: "A banking app shows account cards stacked on a phone and side by side on a tablet, using the same HTML.",
      exercise: {
        task: "Keep .cards a single column by default, but add @media (min-width: 768px) that gives it 2 equal columns. (Checked at 900px wide.)",
        starter: "<div class=\"cards\"><div>Savings</div><div>Checking</div></div>",
        css: ".cards { display: grid; gap: 16px; }\n", width: 900,
        check: (d, w) => w.getComputedStyle(d.querySelector(".cards")).gridTemplateColumns.split(" ").length === 2 && /min-width/.test(styleText(d))
      }
    },
    {
      id: "fluid",
      title: "Fluid units",
      explain: "Fixed pixel widths overflow small screens. Use percentages, vw/vh, rem and max-width so boxes shrink with the screen but stop growing on large ones. clamp(min, preferred, max) gives fluid font sizes with limits.",
      syntax: `.container { width: 90%; max-width: 960px; margin: 0 auto; }
h1 { font-size: clamp(1.5rem, 4vw, 3rem); }`,
      realWorld: "A statement page's content column stays 90% of a phone screen but never wider than 960px on a big monitor, keeping lines readable.",
      exercise: {
        task: "Make .container 90% wide with max-width 960px (instead of a fixed 1200px). (Checked at 500px wide: the body is 484px, so it should be about 436px.)",
        starter: "<div class=\"container\">Account summary</div>",
        css: ".container { width: 1200px; background: #eef; }\n", width: 500,
        check: (d, w) => { const c = d.querySelector(".container"); return w.getComputedStyle(c).maxWidth === "960px" && Math.abs(c.getBoundingClientRect().width - 435.6) < 2; }
      }
    },
    {
      id: "images",
      title: "Responsive images",
      explain: "An 800px image overflows a 375px phone. max-width: 100% lets it shrink to its container and height: auto keeps the aspect ratio. For bandwidth, srcset/sizes or <picture> let the browser download a smaller file on small screens.",
      syntax: `img { max-width: 100%; height: auto; }
<img src="card-800.jpg" srcset="card-400.jpg 400w, card-800.jpg 800w"
     sizes="(max-width: 600px) 100vw, 50vw" alt="Credit card">`,
      realWorld: "Credit-card promo banners must fit any phone without a horizontal scrollbar and without looking squashed.",
      exercise: {
        task: "The 800×400 banner overflows. Make img shrink to fit (max-width: 100%) and keep its ratio (height: auto). (Checked at 300px wide.)",
        starter: `<img src="${svgImg}" width="800" height="400" alt="Card promo">`,
        css: "/* img rules */\n", width: 300,
        check: (d, w) => { const r = d.querySelector("img").getBoundingClientRect(); return r.width <= 300 && Math.abs(r.width / r.height - 2) < 0.05; }
      }
    },
    {
      id: "breakpoints",
      title: "Breakpoints",
      explain: "A breakpoint is the width where the layout changes. Choose them where your content breaks, not for specific devices; common ones are 600px (large phones), 768px (tablets) and 1024px (desktops). Use min-width for mobile-first and keep the number small.",
      syntax: `.layout { display: block; }
@media (min-width: 768px) { .layout { display: flex; } .side { width: 250px; } }
@media (min-width: 1024px) { .side { width: 300px; } }`,
      realWorld: "Internet banking shows the account menu as a sidebar on desktop and moves it above the content on phones.",
      exercise: {
        task: "With @media (min-width: 768px), make .layout display: flex and .side 250px wide. (Checked at 1000px wide.)",
        starter: "<div class=\"layout\"><aside class=\"side\">Accounts</aside><main>Transactions</main></div>",
        css: ".side { background: #eee; }\n", width: 1000,
        check: (d, w) => w.getComputedStyle(d.querySelector(".layout")).display === "flex" &&
          w.getComputedStyle(d.querySelector(".side")).width === "250px" && /min-width\s*:\s*768px/.test(styleText(d))
      }
    },
    {
      id: "nav",
      title: "Responsive navigation",
      explain: "A row of links that fits a desktop wraps badly on a phone. Common fixes: stack the links in a column, or hide them behind a menu button that toggles a class with JavaScript. Make tap targets at least 44px tall.",
      syntax: `.links { display: flex; gap: 16px; }
@media (max-width: 600px) {
  .links { flex-direction: column; }
  .links a { padding: 12px; }
}`,
      realWorld: "The bank header shows Home · Accounts · Loans · Cards in a row on desktop, and a stacked list on phones.",
      exercise: {
        task: "Under 600px (max-width: 600px), make .links stack vertically with flex-direction: column. (Checked at 400px wide.)",
        starter: "<nav class=\"links\"><a href=\"#\">Home</a><a href=\"#\">Accounts</a><a href=\"#\">Loans</a></nav>",
        css: ".links { display: flex; gap: 16px; }\n", width: 400,
        check: (d, w) => w.getComputedStyle(d.querySelector(".links")).flexDirection === "column" && /@media/.test(styleText(d))
      }
    }
  ],
  mcqs: [
    { q: "What does width=device-width in the viewport meta tag do?", options: ["Sets the image width", "Matches the layout width to the device screen", "Disables zooming", "Sets the font size"], answer: 1 },
    { q: "Mobile-first CSS mainly uses which media feature?", options: ["max-width", "min-width", "orientation", "resolution"], answer: 1 },
    { q: "Which rule makes images shrink with their container?", options: ["width: 800px", "max-width: 100%", "object-fit: none", "display: inline"], answer: 1 },
    { q: "Where should breakpoints be chosen?", options: ["At exact iPhone widths", "Where the content layout breaks", "Every 100px", "Only at 1920px"], answer: 1 },
    { q: "clamp(1rem, 4vw, 2rem) gives a font size that…", options: ["Is always 4vw", "Grows with the viewport but stays between 1rem and 2rem", "Is fixed at 2rem", "Only works in grid"], answer: 1 }
  ],
  assignment: {
    title: "Assignment: Responsive account dashboard",
    brief: "Make this account dashboard work from 320px phones to wide desktops. Edit the CSS tab and resize your browser to test.",
    requirements: [
      "Mobile-first: everything in one column by default",
      "At 768px: sidebar beside the content (flex), account cards in 2 columns",
      "At 1024px: account cards in 3 columns",
      "Transactions table scrolls horizontally inside its wrapper on small screens (overflow-x: auto)",
      "No horizontal page scroll at 320px; images and inputs never overflow"
    ],
    starter: "<header><strong>MyBank</strong> <nav class=\"links\"><a href=\"#\">Home</a> <a href=\"#\">Transfers</a> <a href=\"#\">Profile</a></nav></header>\n<div class=\"layout\">\n  <aside class=\"side\">Accounts menu</aside>\n  <main>\n    <div class=\"cards\"><div>Savings $5,200</div><div>Checking $1,340</div><div>Credit -$420</div></div>\n    <div class=\"table-wrap\"><table><tr><th>Date</th><th>Description</th><th>Category</th><th>Amount</th></tr><tr><td>2026-12-01</td><td>Salary</td><td>Income</td><td>+3000</td></tr></table></div>\n  </main>\n</div>",
    css: "/* mobile-first styles */\n"
  }
};
