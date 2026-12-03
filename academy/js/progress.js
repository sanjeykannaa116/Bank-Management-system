// Progress store: completed topic ids, saved in localStorage.
// Storage can be unavailable (private mode); fall back to memory.
const Progress = (() => {
  const KEY = "fsa-progress-v1";
  let done = new Set();
  try {
    done = new Set(JSON.parse(localStorage.getItem(KEY) || "[]"));
  } catch (e) { /* keep empty set */ }

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify([...done])); } catch (e) { /* ignore */ }
  }

  return {
    isDone: id => done.has(id),
    toggle(id, value) {
      value ? done.add(id) : done.delete(id);
      save();
    },
    reset() { done.clear(); save(); },
    // { done, total, pct } for a list of topics
    stats(topics) {
      const d = topics.filter(t => done.has(t.id)).length;
      return { done: d, total: topics.length, pct: topics.length ? Math.round(d / topics.length * 100) : 0 };
    }
  };
})();
