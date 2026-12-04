// Notes module: one note per topic (or "general"), saved in localStorage with a memory fallback.
const Notes = (() => {
  const KEY = "fsa-notes-v1";
  let data = {};
  try { data = JSON.parse(localStorage.getItem(KEY) || "{}"); } catch (e) { /* keep empty */ }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) { /* ignore */ } };
  return {
    get: id => data[id]?.text || "",
    set(id, text) { if (text.trim()) data[id] = { text, at: Date.now() }; else delete data[id]; save(); },
    all: () => Object.entries(data).sort((a, b) => b[1].at - a[1].at)
  };
})();
const noteLabel = id => id === "general" ? "General" : (TOPICS.find(t => t.id === id)?.name || id);

function notesPage() {
  const sel = notesPage.current || "general", list = Notes.all();
  return `<h2>Notes</h2><p class="muted">Write notes per topic. They save as you type in this browser.</p>
    <div class="notes-grid">
      <div class="card"><label>Topic <select id="noteTopic">
        <option value="general">General</option>
        ${TOPICS.map(t => `<option value="${t.id}"${t.id === sel ? " selected" : ""}>${esc(TRACKS[t.track].title)} · ${esc(t.name)}</option>`).join("")}
      </select></label>
      <textarea id="noteText" rows="10" placeholder="Key points, syntax you want to remember, questions…">${esc(Notes.get(sel))}</textarea>
      <p class="muted" id="noteStatus">${Notes.get(sel) ? "Saved" : "Empty"}</p>
      <button class="btn ghost" id="noteExport">Download all notes (.txt)</button></div>
      <div class="card"><h3>All notes (${list.length})</h3><input id="noteFilter" placeholder="Filter notes…">
        <ul id="noteList">${notesList(list, "")}</ul></div>
    </div>`;
}
function notesList(list, q) {
  const rows = list.filter(([id, n]) => (noteLabel(id) + " " + n.text).toLowerCase().includes(q));
  return rows.map(([id, n]) => `<li><a href="#notes" data-note="${id}">${esc(noteLabel(id))}</a>
    <span class="muted">${esc(n.text.slice(0, 60))}${n.text.length > 60 ? "…" : ""}</span></li>`).join("") || "<li class=\"muted\">No notes yet.</li>";
}
content.addEventListener("input", e => {
  if (e.target.id === "noteText") {
    Notes.set($("#noteTopic").value, e.target.value); $("#noteStatus").textContent = "Saved";
    $("#noteList").innerHTML = notesList(Notes.all(), $("#noteFilter").value.trim().toLowerCase());
  }
  if (e.target.id === "noteFilter") $("#noteList").innerHTML = notesList(Notes.all(), e.target.value.trim().toLowerCase());
});
content.addEventListener("change", e => {
  if (e.target.id === "noteTopic") { notesPage.current = e.target.value; content.innerHTML = notesPage(); }
});
content.addEventListener("click", e => {
  if (e.target.dataset.note) { e.preventDefault(); notesPage.current = e.target.dataset.note; content.innerHTML = notesPage(); }
  if (e.target.id === "noteExport") {
    const txt = Notes.all().map(([id, n]) => `## ${noteLabel(id)}\n${n.text}\n`).join("\n") || "No notes.";
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([txt], { type: "text/plain" })); a.download = "academy-notes.txt"; a.click();
  }
});
// app.js renders before this file loads; re-render if the page opened on #notes.
if (location.hash === "#notes") render();
