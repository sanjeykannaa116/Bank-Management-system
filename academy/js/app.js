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
function runner(key, code) {
  return `<div class="runner">
    <textarea data-runner="${key}" spellcheck="false" aria-label="Code editor">${esc(code)}</textarea>
    <iframe sandbox="" title="Preview" data-preview="${key}" srcdoc="${esc(code)}"></iframe>
  </div>`;
}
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
      ${runner(c.id, c.exercise.starter)}
      <p><button class="btn" data-check="${c.id}">Check answer</button> <span class="result" id="res-${c.id}"></span></p>
    </section>`;
  }).join("");
  const quiz = L.mcqs.map((m, i) => `<fieldset class="mcq"><legend>${i + 1}. ${esc(m.q)}</legend>
    ${m.options.map((o, j) => `<label><input type="radio" name="q${i}" value="${j}"> ${esc(o)}</label>`).join("")}</fieldset>`).join("");
  const a = L.assignment;
  return `<p><a href="#${t.track}">← ${esc(TRACKS[t.track].title)}</a></p>
    <h2>${esc(t.name)}</h2><p class="muted">${esc(L.intro)}</p>
    <div class="card" style="margin-bottom:16px">Exercises passed: ${passed}/${L.chapters.length}
      ${bar(Math.round(passed / L.chapters.length * 100))}
      <nav class="toc">${L.chapters.map(c => `<a href="#lesson/${topic}" data-jump="ch-${c.id}">${esc(c.title)}</a>`).join("")}</nav></div>
    ${chapters}
    <section class="card chapter"><h3>Quiz</h3>${quiz}
      <p><button class="btn" id="quizBtn">Submit quiz</button> <span class="result" id="quizRes"></span></p></section>
    <section class="card chapter"><h3>${esc(a.title)}</h3><p>${esc(a.brief)}</p>
      <ul>${a.requirements.map(r => `<li>${esc(r)}</li>`).join("")}</ul>
      <p class="muted">Build it in the editor below; the preview updates as you type.</p>${runner("assignment", "")}</section>`;
}

function playgroundPage() {
  return `<h2>Coding Playground</h2><p class="muted">Write HTML and see it rendered live. Scripts are disabled in the preview.</p>
    ${runner("play", "<h1>Hello</h1>\n<p>Edit me!</p>")}`;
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
  const key = e.target.dataset.runner;
  if (!key) return;
  clearTimeout(previewTimer);
  previewTimer = setTimeout(() => { content.querySelector(`[data-preview="${key}"]`).srcdoc = e.target.value; }, 250);
});
content.addEventListener("click", e => {
  const topic = currentLesson();
  if (e.target.dataset.jump) { e.preventDefault(); document.getElementById(e.target.dataset.jump).scrollIntoView({ behavior: "smooth" }); }
  if (!topic) return;
  const L = LESSONS[topic];
  const chId = e.target.dataset.check;
  if (chId) {
    const ch = L.chapters.find(c => c.id === chId);
    const code = content.querySelector(`[data-runner="${chId}"]`).value;
    let ok = false;
    try { ok = !!ch.exercise.check(parseHTML(code)); } catch (err) { ok = false; }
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
