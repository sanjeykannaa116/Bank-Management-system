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
          <label for="${id}">${esc(name)}</label></div>`;
      }).join("")}
    </div>`).join("");
  return `<h2>${esc(t.title)}</h2>
    <p class="muted">${esc(t.why)}</p>
    <div class="card" style="margin-bottom:16px">${st.done}/${st.total} completed${bar(st.pct)}</div>
    ${phases}
    <p class="muted">Chapters, exercises and quizzes for each topic arrive in upcoming sessions.</p>`;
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

// ---------- Router ----------
function render() {
  const route = location.hash.slice(1) || "dashboard";
  const mod = MODULES.find(m => m.id === route) || MODULES[0];
  renderSidebar(mod.id);
  $("#sidebar").classList.remove("open");
  if (mod.id === "dashboard") content.innerHTML = dashboardPage();
  else if (mod.track) content.innerHTML = trackPage(mod.track);
  else if (mod.id === "progress") content.innerHTML = progressPage();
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
