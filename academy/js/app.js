// App shell: hash routing, sidebar, theme, search, page renderers.
const $ = sel => document.querySelector(sel);
const content = $("#content");
const TOPICS = allTopics();

const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const bar = pct => `<div class="bar"><span style="width:${pct}%"></span></div>`;

// ---------- Theme ----------
function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  $("#themeBtn").textContent = theme === "dark" ? "☀️" : "🌙";
  try { localStorage.setItem("fsa-theme", theme); } catch (e) { /* ignore */ }
}
let savedTheme = null;
try { savedTheme = localStorage.getItem("fsa-theme"); } catch (e) { /* ignore */ }
applyTheme(savedTheme || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"));
$("#themeBtn").onclick = () => applyTheme(document.documentElement.dataset.theme === "dark" ? "light" : "dark");

// ---------- Sidebar ----------
function renderSidebar(active) {
  $("#sidebar").innerHTML = MODULES.map(m =>
    `<a href="#${m.id}" class="${m.id === active ? "active" : ""}">
      <span>${esc(m.name)}</span>${m.ready ? "" : '<span class="soon">soon</span>'}
    </a>`).join("");
}
$("#menuBtn").onclick = () => $("#sidebar").classList.toggle("open");

// ---------- Pages ----------
function trackStats(track) {
  return Progress.stats(TOPICS.filter(t => t.track === track));
}

function dashboardPage() {
  const s = Progress.stats(TOPICS);
  const next = TOPICS.find(t => !Progress.isDone(t.id));
  const cards = Object.entries(TRACKS).map(([id, t]) => {
    const st = trackStats(id);
    return `<a class="card" href="#${id}" style="color:inherit;text-decoration:none">
      <h3>${esc(t.title)}</h3>
      <div class="muted">${st.done}/${st.total} topics</div>${bar(st.pct)}
    </a>`;
  }).join("");
  return `<h2>Dashboard</h2>
    <div class="grid" style="margin-bottom:16px">
      <div class="card"><div class="muted">Overall progress</div><div class="stat">${s.pct}%</div>${bar(s.pct)}
        <div class="muted">${s.done} of ${s.total} topics completed</div></div>
      <div class="card"><div class="muted">Up next</div>
        <h3>${next ? esc(next.name) : "All done 🎉"}</h3>
        ${next ? `<div class="muted">${esc(TRACKS[next.track].title)} · ${esc(next.phase)}</div>
        <p><a class="btn" href="#${next.track}">Continue</a></p>` : ""}</div>
    </div>
    <h3>Learning roadmap</h3><div class="grid">${cards}</div>`;
}

function trackPage(trackId) {
  const t = TRACKS[trackId];
  const st = trackStats(trackId);
  const phases = t.phases.map(([phase, topics]) => `
    <div class="phase card"><h4>${esc(phase)}</h4>
      ${topics.map(name => {
        const id = topicId(trackId, name);
        const done = Progress.isDone(id);
        return `<div class="topic ${done ? "done" : ""}">
          <input type="checkbox" id="${id}" data-topic="${id}" ${done ? "checked" : ""}>
          <label for="${id}">${esc(name)}</label>
          ${LESSONS[id] ? `<a class="btn small" href="#lesson/${id}">Lessons</a>` : ""}</div>`;
      }).join("")}
    </div>`).join("");
  return `<h2>${esc(t.title)}</h2>
    <p class="muted">${esc(t.why)}</p>
    <div class="card" style="margin-bottom:16px">${st.done}/${st.total} completed${bar(st.pct)}</div>
    ${phases}
    <p class="muted">Topics with a Lessons button have chapters, exercises and a quiz. More arrive in upcoming sessions.</p>`;
}

function progressPage() {
  const rows = Object.entries(TRACKS).map(([id, t]) => {
    const st = trackStats(id);
    return `<div class="card"><h3>${esc(t.title)}</h3>${bar(st.pct)}
      <div class="muted">${st.pct}% · ${st.done}/${st.total}</div></div>`;
  }).join("");
  return `<h2>Progress Tracker</h2><div class="grid">${rows}</div>
    <p><button class="btn ghost" id="resetBtn">Reset progress</button></p>`;
}

function soonPage(m) {
  return `<div class="card empty"><h2>${esc(m.name)}</h2>
    <p class="muted">This module is planned for an upcoming session.</p></div>`;
}

function searchPage(q) {
  const hits = TOPICS.filter(t => t.name.toLowerCase().includes(q) || TRACKS[t.track].title.toLowerCase().includes(q));
  const mods = MODULES.filter(m => m.name.toLowerCase().includes(q));
  const hl = s => esc(s).replace(new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi"), x => `<mark>${x}</mark>`);
  if (!hits.length && !mods.length) return `<div class="card empty">No results for “${esc(q)}”.</div>`;
  return `<h2>Search results</h2>
    ${mods.map(m => `<div class="topic"><a href="#${m.id}">${hl(m.name)}</a><span class="muted">module</span></div>`).join("")}
    ${hits.map(t => `<div class="topic"><a href="#${t.track}">${hl(t.name)}</a>
      <span class="muted">${esc(TRACKS[t.track].title)} · ${esc(t.phase)}</span></div>`).join("")}`;
}

// ---------- Lessons ----------
// Reusable live code runner: editor + sandboxed preview (scripts disabled).
// Pass css (a string) to add a CSS tab; the preview combines HTML + <style>.
const combine = (html, css) => css == null ? html : `${html}\n<style>${css}</style>`;
function runner(key, code, css) {
  const tabs = css == null ? "" : `<div class="tabs"><button class="tab active" data-tab="html" data-key="${key}">HTML</button><button class="tab" data-tab="css" data-key="${key}">CSS</button></div>`;
  return `${tabs}<div class="runner">
    <div class="editors"><textarea data-runner="${key}" spellcheck="false" aria-label="HTML editor">${esc(code)}</textarea>
    ${css == null ? "" : `<textarea data-css="${key}" spellcheck="false" aria-label="CSS editor" hidden>${esc(css)}</textarea>`}</div>
    <iframe sandbox="" title="Preview" data-preview="${key}" srcdoc="${esc(combine(code, css))}"></iframe>
  </div>`;
}
const runnerCode = key => {
  const h = content.querySelector(`[data-runner="${key}"]`).value, c = content.querySelector(`[data-css="${key}"]`);
  return combine(h, c ? c.value : null);
};
// CSS checks need computed styles: render in a hidden same-origin iframe (scripts still disabled).
function renderHidden(code, width = 1000) {
  return new Promise(resolve => {
    const f = document.createElement("iframe");
    f.setAttribute("sandbox", "allow-same-origin");
    f.style.cssText = `position:absolute;left:-9999px;top:0;width:${width}px;height:600px;border:0`;
    f.onload = () => { resolve({ doc: f.contentDocument, win: f.contentWindow }); setTimeout(() => f.remove(), 0); };
    f.srcdoc = code;
    document.body.appendChild(f);
  });
}
// JS runner: code runs in a Web Worker (own thread, no DOM/page access, killed after 3s)
// and reports console output, errors and an optional test result via postMessage.
function jsRunner(key, code) {
  return `<div class="runner js"><textarea data-js="${key}" spellcheck="false" aria-label="JavaScript editor">${esc(code)}</textarea>
    <div><button class="btn small" data-run="${key}">▶ Run</button>
    <pre class="console" data-console="${key}" aria-live="polite">Console output appears here.</pre></div></div>`;
}
function runJS(code, test) {
  return new Promise(resolve => {
    const src = `const logs=[];const fmt=v=>typeof v==="object"&&v!==null?JSON.stringify(v):String(v);
console.log=console.info=console.warn=(...a)=>logs.push(a.map(fmt).join(" "));
const DB={"/api/accounts":[{id:1,owner:"Asha",balance:5200},{id:2,owner:"Ravi",balance:830},{id:3,owner:"Meena",balance:12750}],
"/api/transactions":[{id:101,type:"credit",amount:2000},{id:102,type:"debit",amount:450},{id:103,type:"debit",amount:1200}]};
self.fetch=url=>new Promise(r=>setTimeout(()=>{const d=DB[url];r({ok:!!d,status:d?200:404,json:async()=>d?JSON.parse(JSON.stringify(d)):{error:"Not found"}});},50));
const wait=ms=>new Promise(r=>setTimeout(r,ms));
onmessage=async e=>{let ok=false,error=null;self.onunhandledrejection=x=>{error=error||"Unhandled rejection: "+(x.reason&&x.reason.message||x.reason);};
try{const v=(0,eval)(e.data.code+"\\n;("+e.data.test+")");await wait(300);ok=!!(await v);}catch(x){error=x.name+": "+x.message;}
postMessage({logs,ok,error});};`;
    const url = URL.createObjectURL(new Blob([src], { type: "text/javascript" })), w = new Worker(url);
    const done = data => { clearTimeout(timer); w.terminate(); URL.revokeObjectURL(url); resolve(data); };
    const timer = setTimeout(() => done({ logs: [], error: "Timed out after 3s (infinite loop?)", ok: false }), 3000);
    w.onmessage = e => done(e.data);
    w.postMessage({ code, test: test || "true" });
  });
}
// TypeScript lessons (lang: "ts") type-check and compile first (runTS in lessons-ts.js).
function runCode(code, test, needs, ts, node, sql, mongo, es, sh) {
  const L = LESSONS[currentLesson()];
  if (L && L.lang === "prom" && !ts && !node && !sql && !mongo && !es && !sh) return runJS(promProgram(code), test);
  if (L && L.lang === "ngx" && !ts && !node && !sql && !mongo && !es && !sh) return runJS(ngxProgram(code), test);
  if (L && L.lang === "dk" && !ts && !node && !sql && !mongo && !es && !sh) return runJS(dkProgram(code), test);
  if (L && L.lang === "ci" && !ts && !node && !sql && !mongo && !es && !sh) return runJS(ciProgram(code), test);
  if ((sh || L && L.lang === "sh") && !ts && !node && !sql && !mongo && !es) return runJS(shProgram(code), test);
  if ((sql || L && L.lang === "sql") && !ts && !node) return runJS(sqlProgram(code), test);
  if ((es || L && L.lang === "es") && !ts && !node && !sql && !mongo) return runJS(ES_PRELUDE + "var src=" + JSON.stringify(code) + ";\n" + code, test);
  if ((mongo || L && L.lang === "mongo") && !ts && !node && !sql) return runJS(MONGO_PRELUDE + "var src=" + JSON.stringify(code) + ";\n" + code, test);
  return (ts || L && L.lang === "ts") && typeof runTS === "function" ? runTS(code, test, needs) : runJS((node || L && L.lang === "node") && typeof NODE_PRELUDE === "string" ? NODE_PRELUDE + code : code, test);
}
function showConsole(key, r) {
  const out = content.querySelector(`[data-console="${key}"]`);
  out.textContent = [...r.logs, r.error ? "⚠ " + r.error : ""].filter(Boolean).join("\n") || "(no output)";
  out.classList.toggle("err", !!r.error);
}
// DOM runner: HTML + JS (+ optional CSS) run together in a sandboxed iframe ("allow-scripts allow-forms":
// opaque origin, no access to the app or its storage). Results come back via postMessage.
function domRunner(key, html, js, css, lib) {
  const tab = (p, l, on) => `<button class="tab${on ? " active" : ""}" data-tab="${p}" data-key="${key}">${l}</button>`;
  const ta = (p, v, hide) => `<textarea data-pane="${p}" data-key="${key}" spellcheck="false" aria-label="${p.toUpperCase()} editor"${hide ? " hidden" : ""}>${esc(v)}</textarea>`;
  return `<div class="tabs">${tab("html", "HTML", 1)}${css == null ? "" : tab("css", "CSS")}${tab("js", "JS")}
    <button class="btn small" data-rundom="${key}">▶ Run</button></div>
    <div class="runner"><div class="editors">${ta("html", html)}${css == null ? "" : ta("css", css, 1)}${ta("js", js, 1)}</div>
    <iframe sandbox="allow-scripts allow-forms" title="Preview" data-preview="${key}"${lib ? ` data-lib="${lib}"` : ""}></iframe></div>
    <pre class="console dom" data-console="${key}" aria-live="polite">Press Run to execute your code. Console output appears here.</pre>`;
}
const pane = (key, p) => content.querySelector(`[data-key="${key}"][data-pane="${p}"]`);
const domPending = {};
window.addEventListener("message", e => {
  const d = e.data, p = d && domPending[d.domRun];
  if (p && e.source === p.win) p.done(d);
});
// A page-thread infinite loop would freeze the whole app, so loops get an iteration guard.
const guardLoops = code => code.replace(/\b(for\s*\(.*?\)|while\s*\(.*?\)|do)\s*\{/g,
  '$& if (++__loops > 1e7) throw new Error("Loop limit exceeded (infinite loop?)");');
function runDOM(key, test) {
  return new Promise(async resolve => {
    const f = content.querySelector(`[data-preview="${key}"]`), css = pane(key, "css");
    const lit = v => JSON.stringify(v).replace(/</g, "\\u003c");
    // localStorage throws in an opaque origin, so learners get an in-memory stand-in (reset on each Run).
    const boot = `<script>const logs=[];const fmt=v=>typeof v==="object"&&v!==null?JSON.stringify(v):String(v);
console.log=console.info=console.warn=(...a)=>logs.push(a.map(fmt).join(" "));
let __loops=0;const _m={};Object.defineProperty(window,"localStorage",{value:{getItem:k=>k in _m?_m[k]:null,setItem:(k,v)=>{_m[k]=String(v)},removeItem:k=>{delete _m[k]},clear:()=>{for(const k in _m)delete _m[k]}}});
const DB={"/api/accounts":[{id:1,owner:"Asha",balance:5200},{id:2,owner:"Ravi",balance:830},{id:3,owner:"Meena",balance:12750}]};
window.fetch=url=>new Promise(r=>setTimeout(()=>{const d=DB[url];r({ok:!!d,status:d?200:404,json:async()=>d?JSON.parse(JSON.stringify(d)):{error:"Not found"}});},50));
addEventListener("load",async()=>{let ok=false,error=null;try{const v=(0,eval)(${lit(guardLoops(pane(key, "js").value))}+"\\n;(async()=>{await new Promise(r=>setTimeout(r,300));return ("+${lit(test || "true")}+")})()");ok=!!(await v);}catch(x){error=x.name+": "+x.message;}
parent.postMessage({domRun:${lit(key)},logs,ok,error},"*");});<\/script>`;
    // Tailwind lessons: compile the classes used in the HTML + JS first (twHead in lessons-tailwind.js).
    const tw = f.dataset.lib === "tailwind" && typeof twHead === "function" ? await twHead(pane(key, "html").value + "\n" + pane(key, "js").value) : "";
    const done = data => { clearTimeout(timer); delete domPending[key]; resolve(data); };
    const timer = setTimeout(() => done({ logs: [], error: "No result after 3s (infinite loop or page error?)", ok: false }), 3000);
    domPending[key] = { win: f.contentWindow, done };
    f.srcdoc = tw + (f.dataset.lib === "jquery" ? jqBoot() : f.dataset.lib === "bootstrap" ? `<style>${window.BOOTSTRAP_CSS || ""}</style>` : f.dataset.lib === "react" ? `<script>${(window.REACT_SRC || "").replace(/<\/script/gi, "<\\/script")}<\/script>` : "") + boot + pane(key, "html").value + (css ? `<style>${css.value}</style>` : "");
  });
}
// jQuery lessons only: load the vendored copy (works offline) and mock $.ajax with the same fake API.
const jqBoot = () => `<script>${(window.JQUERY_SRC || "").replace(/<\/script/gi, "<\\/script")}<\/script>
<script>if(window.jQuery){const DB={"/api/accounts":[{id:1,owner:"Asha",balance:5200},{id:2,owner:"Ravi",balance:830},{id:3,owner:"Meena",balance:12750}]};
jQuery.ajax=(u,o)=>{o=typeof u==="object"?u:Object.assign({url:u},o);const d=jQuery.Deferred();setTimeout(()=>{const v=DB[o.url];
if(v){const c=JSON.parse(JSON.stringify(v));o.success&&o.success(c);d.resolve(c);}else{o.error&&o.error({status:404});d.reject({status:404});}},50);return d.promise();};}
else console.error("jQuery failed to load");<\/script>`;
const exId = (topic, ch) => `ex:${topic}:${ch}`;
const parseHTML = code => new DOMParser().parseFromString(code, "text/html");

function lessonPage(topic) {
  const L = LESSONS[topic], t = TOPICS.find(x => x.id === topic);
  const passed = L.chapters.filter(c => Progress.isDone(exId(topic, c.id))).length;
  const chapters = L.chapters.map((c, i) => {
    const ok = Progress.isDone(exId(topic, c.id));
    return `<section class="card chapter" id="ch-${c.id}">
      <h3>${i + 1}. ${esc(c.title)} ${ok ? '<span class="pass">✔ passed</span>' : ""}</h3>
      <p>${esc(c.explain)}</p>
      <h4>Syntax</h4><pre><code>${esc(c.syntax)}</code></pre>
      <h4>Real-world example</h4><p>${esc(c.realWorld)}</p>
      <h4>Exercise</h4><p>${esc(c.exercise.task)}</p>
      ${c.exercise.dom != null ? domRunner(c.id, c.exercise.dom, c.exercise.js, null, L.lib) : c.exercise.js != null ? jsRunner(c.id, c.exercise.js) : runner(c.id, c.exercise.starter, c.exercise.css)}
      <p><button class="btn" data-check="${c.id}">Check answer</button> <span class="result" id="res-${c.id}"></span></p>
    </section>`;
  }).join("");
  const quiz = L.mcqs.map((m, i) => `<fieldset class="mcq"><legend>${i + 1}. ${esc(m.q)}</legend>
    ${m.options.map((o, j) => `<label><input type="radio" name="q${i}" value="${j}"> ${esc(o)}</label>`).join("")}</fieldset>`).join("");
  const a = L.assignment;
  return `<p><a href="#${t.track}">← ${esc(TRACKS[t.track].title)}</a></p>
    <h2>${esc(t.name)}</h2><p class="muted">${esc(L.intro)}</p>
    <p><a class="btn small ghost" href="#notes" data-note="${topic}">📝 My notes for this topic</a></p>
    <div class="card" style="margin-bottom:16px">Exercises passed: ${passed}/${L.chapters.length}
      ${bar(Math.round(passed / L.chapters.length * 100))}
      <nav class="toc">${L.chapters.map(c => `<a href="#lesson/${topic}" data-jump="ch-${c.id}">${esc(c.title)}</a>`).join("")}</nav></div>
    ${chapters}
    <section class="card chapter"><h3>Quiz</h3>${quiz}
      <p><button class="btn" id="quizBtn">Submit quiz</button> <span class="result" id="quizRes"></span></p></section>
    <section class="card chapter"><h3>${esc(a.title)}</h3><p>${esc(a.brief)}</p>
      <ul>${a.requirements.map(r => `<li>${esc(r)}</li>`).join("")}</ul>
      ${a.dom != null ? domRunner("assignment", a.dom, a.js, a.css, L.lib) : a.js != null ? jsRunner("assignment", a.js) : `<p class="muted">Build it in the editor below; the preview updates as you type.</p>${runner("assignment", a.starter || "", a.css)}`}</section>`;
}

function playgroundPage() {
  return `<h2>Coding Playground</h2><p class="muted">Write HTML, CSS and JavaScript, then press Run. Code runs in a sandbox with no access to this site.</p>
    ${domRunner("play", '<h1>Hello</h1>\n<button id="btn">Click me</button>\n<p id="out"></p>', 'let n = 0;\ndocument.querySelector("#btn").addEventListener("click", () => {\n  document.querySelector("#out").textContent = `Clicked ${++n} times`;\n});\nconsole.log("Ready");', "h1 { color: teal; }")}`;
}

// Topic is completed only when every exercise passes and the quiz score is at least 80%.
function maybeComplete(topic) {
  const L = LESSONS[topic];
  if (L.chapters.every(c => Progress.isDone(exId(topic, c.id))) && Progress.isDone(`quiz:${topic}`)) {
    Progress.toggle(topic, true);
    return true;
  }
  return false;
}
const currentLesson = () => location.hash.startsWith("#lesson/") ? location.hash.slice(8) : null;

let previewTimer;
content.addEventListener("input", e => {
  const key = e.target.dataset.runner || e.target.dataset.css;
  if (!key) return;
  clearTimeout(previewTimer);
  previewTimer = setTimeout(() => { const f = content.querySelector(`[data-preview="${key}"]`); if (f) f.srcdoc = runnerCode(key); }, 250);
});
content.addEventListener("click", async e => {
  if (e.target.dataset.tab) {
    const k = e.target.dataset.key, isCss = e.target.dataset.tab === "css";
    if (pane(k, "html")) content.querySelectorAll(`[data-key="${k}"][data-pane]`).forEach(t => { t.hidden = t.dataset.pane !== e.target.dataset.tab; });
    else { content.querySelector(`[data-runner="${k}"]`).hidden = isCss;
      content.querySelector(`[data-css="${k}"]`).hidden = !isCss; }
    e.target.parentElement.querySelectorAll(".tab").forEach(b => b.classList.toggle("active", b === e.target));
  }
  if (e.target.dataset.run) {
    const k = e.target.dataset.run;
    showConsole(k, await runCode(content.querySelector(`[data-js="${k}"]`).value, null, null, e.target.closest("[data-ts]"), e.target.closest("[data-node]"), e.target.closest("[data-sql]"), e.target.closest("[data-mongo]"), e.target.closest("[data-es]"), e.target.closest("[data-sh]")));
  }
  if (e.target.dataset.rundom) { const k = e.target.dataset.rundom; showConsole(k, await runDOM(k)); }
  if (e.target.dataset.note && typeof notesPage === "function") notesPage.current = e.target.dataset.note;
  const topic = currentLesson();
  if (e.target.dataset.jump) { e.preventDefault(); document.getElementById(e.target.dataset.jump).scrollIntoView({ behavior: "smooth" }); }
  if (!topic) return;
  const L = LESSONS[topic];
  const chId = e.target.dataset.check;
  if (chId) {
    const ch = L.chapters.find(c => c.id === chId);
    let ok = false;
    try {
      if (ch.exercise.dom != null) {
        const r = await runDOM(chId, ch.exercise.test); showConsole(chId, r); ok = r.ok;
      } else if (ch.exercise.js != null) {
        const r = await runCode(content.querySelector(`[data-js="${chId}"]`).value, ch.exercise.test, ch.exercise.needs);
        showConsole(chId, r); ok = r.ok;
      } else if (ch.exercise.css == null) {
        const code = runnerCode(chId); ok = !!ch.exercise.check(parseHTML(code));
      } else {
        const r = await renderHidden(runnerCode(chId), ch.exercise.width); ok = !!ch.exercise.check(r.doc, r.win); }
    } catch (err) { ok = false; }
    if (ok) Progress.toggle(exId(topic, chId), true);
    const res = $("#res-" + chId);
    res.textContent = ok ? "✔ Correct! Exercise passed." : "✘ Not yet — re-read the task and try again.";
    res.className = "result " + (ok ? "ok" : "bad");
    if (ok && maybeComplete(topic)) res.textContent += " Topic completed 🎉";
  }
  if (e.target.id === "quizBtn") {
    const score = L.mcqs.filter((m, i) => +(content.querySelector(`input[name="q${i}"]:checked`)?.value ?? -1) === m.answer).length;
    const ok = score / L.mcqs.length >= 0.8;
    if (ok) Progress.toggle(`quiz:${topic}`, true);
    L.mcqs.forEach((m, i) => content.querySelectorAll(`input[name="q${i}"]`)[m.answer].parentElement.classList.add("correct"));
    $("#quizRes").textContent = `Score: ${score}/${L.mcqs.length}. ${ok ? "Passed!" : "Need 80% to pass."}` + (ok && maybeComplete(topic) ? " Topic completed 🎉" : "");
    $("#quizRes").className = "result " + (ok ? "ok" : "bad");
  }
});

// ---------- Router ----------
function render() {
  const route = location.hash.slice(1) || "dashboard";
  const lesson = currentLesson();
  if (lesson && LESSONS[lesson]) {
    renderSidebar(TOPICS.find(t => t.id === lesson).track);
    $("#sidebar").classList.remove("open");
    content.innerHTML = lessonPage(lesson);
    return;
  }
  const mod = MODULES.find(m => m.id === route) || MODULES[0];
  renderSidebar(mod.id);
  $("#sidebar").classList.remove("open");
  if (mod.id === "dashboard") content.innerHTML = dashboardPage();
  else if (mod.track) content.innerHTML = trackPage(mod.track);
  else if (mod.id === "progress") content.innerHTML = progressPage();
  else if (mod.id === "playground") content.innerHTML = playgroundPage();
  else if (mod.id === "challenges") content.innerHTML = challengesPage();
  else if (mod.id === "notes") content.innerHTML = typeof notesPage === "function" ? notesPage() : "";
  else if (mod.id === "interview" && typeof interviewPage === "function") content.innerHTML = interviewPage();
  else if (mod.id === "dsa" && typeof dsaPage === "function") content.innerHTML = dsaPage();
  else if (mod.id === "quiz" && typeof quizPage === "function") content.innerHTML = quizPage();
  else content.innerHTML = soonPage(mod);
}

// Checkbox changes update progress in place (no full re-render, keeps scroll).
content.addEventListener("change", e => {
  const id = e.target.dataset.topic;
  if (!id) return;
  Progress.toggle(id, e.target.checked);
  e.target.closest(".topic").classList.toggle("done", e.target.checked);
});
content.addEventListener("click", e => {
  if (e.target.id === "resetBtn" && confirm("Reset all progress?")) { Progress.reset(); render(); }
});

$("#search").addEventListener("input", e => {
  const q = e.target.value.trim().toLowerCase();
  if (q) content.innerHTML = searchPage(q); else render();
});

window.addEventListener("hashchange", () => { $("#search").value = ""; render(); });
render();
