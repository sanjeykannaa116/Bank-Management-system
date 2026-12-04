// Session 9: DOM extras (event delegation, fetch + render) and HTML5 extras (media, accessibility).
LESSONS["frontend:dom-manipulation"].chapters.push(
  {
    id: "delegation",
    title: "Event bubbling and delegation",
    explain: "An event fires on the clicked element (the target) and then bubbles up through every ancestor to document. So one listener on a parent can handle clicks for all its children: check e.target (or e.target.closest(selector)) to see which child was clicked. This is event delegation. It uses less memory and also works for items added later. e.stopPropagation() stops bubbling; e.currentTarget is the element the listener is on.",
    syntax: `const list = document.querySelector("#txns");
list.addEventListener("click", e => {
  const btn = e.target.closest("button.del");
  if (!btn) return;                    // clicked something else
  btn.closest("li").remove();          // works for new rows too
});`,
    realWorld: "A statement with 500 rows uses one listener on the <ul> instead of 500 listeners, and rows loaded later by \"Show more\" still get a working Delete button.",
    exercise: {
      task: "Add ONE click listener on #txns. When a button with class del is clicked, remove its <li>. Use delegation (don't add listeners to each button). Rows added later must also work.",
      dom: '<ul id="txns">\n  <li>Rent -1200 <button class="del">✕</button></li>\n  <li>Coffee -5 <button class="del">✕</button></li>\n</ul>',
      js: "const list = document.querySelector('#txns');\n// your code here\n",
      test: "(()=>{const l=document.querySelector('#txns');l.insertAdjacentHTML('beforeend','<li>New -9 <button class=\"del\">✕</button></li>');document.querySelector('#txns li:last-child .del').click();document.querySelector('.del').click();return l.children.length===1&&l.textContent.includes('Coffee')})()"
    }
  },
  {
    id: "fetchrender",
    title: "Fetch and render data",
    explain: "Real pages load data from an API and then build the DOM from it: await fetch(url), check res.ok, await res.json(), then map each item to an element. Show a loading message first and an error message if the request fails. Use textContent (not innerHTML) for data from the server. In this sandbox, fetch(\"/api/accounts\") returns mock accounts [{id, owner, balance}]; other URLs return 404.",
    syntax: `async function loadAccounts() {
  const out = document.querySelector("#list");
  out.textContent = "Loading...";
  try {
    const res = await fetch("/api/accounts");
    if (!res.ok) throw new Error("HTTP " + res.status);
    const data = await res.json();
    out.textContent = "";
    data.forEach(a => {
      const li = document.createElement("li");
      li.textContent = a.owner + ": " + a.balance;
      out.append(li);
    });
  } catch (err) { out.textContent = "Could not load: " + err.message; }
}
loadAccounts();`,
    realWorld: "The accounts page of a banking app shows a spinner, calls the accounts API, then renders one card per account — or a friendly retry message if the network is down.",
    exercise: {
      task: "Write async function loadAccounts() that fetches /api/accounts and appends one <li> per account to #accounts with text \"owner: balance\" (e.g. \"Asha: 5200\"). Call it.",
      dom: '<h3>My accounts</h3>\n<ul id="accounts"></ul>',
      js: "async function loadAccounts() {\n  // your code\n}\nloadAccounts();\n",
      test: "[...document.querySelectorAll('#accounts li')].map(li=>li.textContent.trim()).join('|')==='Asha: 5200|Ravi: 830|Meena: 12750'"
    }
  }
);
LESSONS["frontend:dom-manipulation"].mcqs.push(
  { q: "Event delegation works because events…", options: ["Are copied to every element", "Bubble up from the target to its ancestors", "Only fire on the document", "Run before the page loads"], answer: 1 },
  { q: "Before calling res.json(), what should you check?", options: ["res.ok", "res.body.length", "document.ready", "Nothing"], answer: 0 }
);

LESSONS["frontend:html5"].chapters.push(
  {
    id: "media",
    title: "Audio and video",
    explain: "<video> and <audio> play media natively. Add controls to show play/pause/volume. Offer several formats with <source src type> children — the browser picks the first it supports — and put fallback text inside. Useful attributes: poster (preview image for video), muted, loop, autoplay (browsers only allow it when muted) and preload. Add captions with <track kind=\"captions\" src=\"file.vtt\" srclang=\"en\">.",
    syntax: `<video controls width="480" poster="intro.jpg">
  <source src="intro.webm" type="video/webm">
  <source src="intro.mp4" type="video/mp4">
  <track kind="captions" src="intro-en.vtt" srclang="en" label="English">
  Your browser does not support video.
</video>

<audio controls src="welcome.mp3">Audio not supported.</audio>`,
    realWorld: "A bank's \"How to set up UPI\" tutorial is a captioned <video> on the help page, so it works on every phone without a plugin and deaf customers can read along.",
    exercise: {
      task: "Add a <video> with controls containing two <source> elements (tutorial.webm type video/webm and tutorial.mp4 type video/mp4) and a <track kind=\"captions\">. Also add an <audio> element with controls.",
      starter: "<h2>Getting started with mobile banking</h2>\n",
      check: d => { const v = d.querySelector("video[controls]"); if (!v) return false;
        const t = [...v.querySelectorAll("source")].map(s => s.getAttribute("type")).join();
        return t.includes("video/webm") && t.includes("video/mp4") && !!v.querySelector('track[kind="captions"]') && !!d.querySelector("audio[controls]"); }
    }
  },
  {
    id: "a11y",
    title: "Accessibility (alt, labels, ARIA)",
    explain: "Accessible pages work with screen readers and keyboards. Give every meaningful image an alt describing it (alt=\"\" for decoration). Connect each input to a <label for=\"id\">. Use real <button>s and semantic tags first; ARIA only fills gaps: aria-label names an icon-only button, aria-live=\"polite\" announces changing text, aria-describedby links help/error text to an input, aria-expanded tells if a menu is open.",
    syntax: `<img src="logo.png" alt="Union Bank logo">
<label for="amt">Amount</label>
<input id="amt" type="number" aria-describedby="amt-help">
<small id="amt-help">Max 50,000 per day</small>
<button aria-label="Close dialog">✕</button>
<p aria-live="polite" id="status"></p>`,
    realWorld: "Accessibility laws require banking sites to be usable by blind customers: a screen reader reads \"Amount, edit text, Max 50,000 per day\" because of the label and aria-describedby.",
    exercise: {
      task: "Fix this form: give the image an alt, connect a <label> to the #acct input (for=\"acct\"), give the ✕ button an aria-label, and add aria-live=\"polite\" to #status.",
      starter: "<img width=\"40\" height=\"40\">\n<input id=\"acct\" type=\"text\">\n<button>✕</button>\n<p id=\"status\"></p>",
      check: d => { const img = d.querySelector("img");
        return !!img && img.hasAttribute("alt") && img.alt.trim() !== "" && !!d.querySelector('label[for="acct"]') &&
          (d.querySelector("button")?.getAttribute("aria-label") || "").trim() !== "" && d.querySelector("#status")?.getAttribute("aria-live") === "polite"; }
    }
  }
);
LESSONS["frontend:html5"].mcqs.push(
  { q: "Why put several <source> elements inside <video>?", options: ["To play them all at once", "The browser picks the first format it supports", "For SEO only", "It is required by HTML5"], answer: 1 },
  { q: "Which attribute names an icon-only button for screen readers?", options: ["title-text", "aria-label", "alt", "role=\"name\""], answer: 1 }
);
