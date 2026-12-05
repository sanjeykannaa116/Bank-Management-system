/* FC 27 – daily/weekly objectives, daily login reward and achievements (DOM-free core, runs in Node for tests) */
(function (root) {
  'use strict';
  const DAILY = [
    { id: 'play2', text: 'Play 2 matches', ev: 'match', n: 2, coins: 400, f: e => 1 },
    { id: 'win1', text: 'Win a match', ev: 'match', n: 1, coins: 500, f: e => e.result === 'W' ? 1 : 0 },
    { id: 'goals3', text: 'Score 3 goals', ev: 'match', n: 3, coins: 400, f: e => e.gf },
    { id: 'clean1', text: 'Keep a clean sheet', ev: 'match', n: 1, coins: 500, f: e => e.ga === 0 ? 1 : 0 },
    { id: 'drill1', text: 'Complete a training drill', ev: 'drill', n: 1, coins: 300, f: e => 1 },
    { id: 'star2', text: 'Earn 2+ stars in a drill', ev: 'drill', n: 1, coins: 500, f: e => e.stars >= 2 ? 1 : 0 },
    { id: 'pack1', text: 'Open a pack', ev: 'pack', n: 1, coins: 300, f: e => 1 }
  ];
  const WEEKLY = [
    { id: 'wwin5', text: 'Win 5 matches', ev: 'match', n: 5, coins: 2500, f: e => e.result === 'W' ? 1 : 0 },
    { id: 'wgoals15', text: 'Score 15 goals', ev: 'match', n: 15, coins: 2000, f: e => e.gf },
    { id: 'wplay8', text: 'Play 8 matches', ev: 'match', n: 8, coins: 2000, f: e => 1 },
    { id: 'wdrill5', text: 'Complete 5 training drills', ev: 'drill', n: 5, coins: 1500, f: e => 1 },
    { id: 'wpack5', text: 'Open 5 packs', ev: 'pack', n: 5, coins: 1500, f: e => 1 },
    { id: 'wclean3', text: 'Keep 3 clean sheets', ev: 'match', n: 3, coins: 2500, f: e => e.ga === 0 ? 1 : 0 },
    { id: 'wbig1', text: 'Win a match by 3+ goals', ev: 'match', n: 1, coins: 2000, f: e => e.result === 'W' && e.gf - e.ga >= 3 ? 1 : 0 }
  ];
  const c = (k, n) => s => (s.prog.cnt[k] || 0) >= n;
  const ACH = [
    { id: 'win1', name: 'First Victory', desc: 'Win your first match', coins: 500, ok: c('wins', 1) },
    { id: 'win10', name: 'Winning Habit', desc: 'Win 10 matches', coins: 2000, ok: c('wins', 10) },
    { id: 'win50', name: 'Serial Winner', desc: 'Win 50 matches', coins: 10000, ok: c('wins', 50) },
    { id: 'goal25', name: 'Goal Machine', desc: 'Score 25 goals', coins: 1500, ok: c('goals', 25) },
    { id: 'goal100', name: 'Century', desc: 'Score 100 goals', coins: 6000, ok: c('goals', 100) },
    { id: 'clean5', name: 'The Wall', desc: 'Keep 5 clean sheets', coins: 2000, ok: c('clean', 5) },
    { id: 'big', name: 'Rout', desc: 'Win a match by 4+ goals', coins: 1500, ok: c('rout', 1) },
    { id: 'drill1', name: 'Training Ground', desc: 'Complete a training drill', coins: 300, ok: c('drills', 1) },
    { id: 'star3', name: 'Perfect Session', desc: 'Earn 3 stars in any drill', coins: 1000, ok: c('star3', 1) },
    { id: 'allstar', name: 'Drill Master', desc: 'Earn 3 stars in every drill', coins: 8000, ok: s => { const b = (s.training && s.training.stars) || {}; return Object.keys(b).length >= 6 && Object.values(b).every(v => v >= 3); } },
    { id: 'pack10', name: 'Collector', desc: 'Open 10 packs', coins: 1500, ok: c('packs', 10) },
    { id: 'trophy', name: 'Silverware', desc: 'Win any trophy', coins: 3000, ok: s => (s.trophies || []).length > 0 },
    { id: 'streak7', name: 'Dedicated', desc: 'Reach a 7-day login streak', coins: 3000, ok: s => s.prog.login.streak >= 7 },
    { id: 'obj10', name: 'Task Master', desc: 'Claim 10 objectives', coins: 2500, ok: c('claimed', 10) }
  ];
  const pad = n => String(n).padStart(2, '0');
  const dayKey = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  const weekKey = d => { const m = new Date(d); m.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return 'W' + dayKey(m); };
  function hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; }
  function pick(pool, key, n) {
    const out = [], ids = pool.map(o => o.id); let h = hash(key);
    while (out.length < n) { h = Math.imul(h ^ (h >>> 13), 1597334677) >>> 0; const id = ids.splice(h % ids.length, 1)[0]; out.push({ id, p: 0, claimed: false }); }
    return out;
  }
  const blank = () => ({ day: '', week: '', daily: [], weekly: [], ach: {}, cnt: {}, login: { last: '', streak: 0 } });
  const P = {
    DAILY, WEEKLY, ACH, notify: null, now: () => new Date(),
    S() { const s = root.Save.data; if (!s.prog || typeof s.prog !== 'object') s.prog = blank(); const d = blank(); for (const k in d) if (s.prog[k] == null) s.prog[k] = d[k]; return s; },
    def: id => DAILY.concat(WEEKLY).find(o => o.id === id),
    refresh() {
      const s = this.S(), g = s.prog, now = this.now(), dk = dayKey(now), wk = weekKey(now);
      if (g.day !== dk) { g.day = dk; g.daily = pick(DAILY, dk, 3); }
      if (g.week !== wk) { g.week = wk; g.weekly = pick(WEEKLY, wk, 3); }
      return g;
    },
    event(type, e) {
      e = e || {}; const s = this.S(), g = this.refresh(), cn = g.cnt, inc = (k, v) => { cn[k] = (cn[k] || 0) + v; };
      if (type === 'match') {
        if (!e.result) return; // exhibitions and shootouts don't count
        inc('matches', 1); inc('goals', e.gf); if (e.result === 'W') inc('wins', 1); if (e.ga === 0) inc('clean', 1); if (e.result === 'W' && e.gf - e.ga >= 4) inc('rout', 1);
      } else if (type === 'drill') { inc('drills', 1); if (e.stars >= 3) inc('star3', 1); }
      else if (type === 'pack') inc('packs', 1);
      for (const o of g.daily.concat(g.weekly)) {
        const d = this.def(o.id); if (!d || d.ev !== type || o.p >= d.n) continue;
        o.p = Math.min(d.n, o.p + d.f(e)); if (o.p >= d.n && this.notify) this.notify('Objective complete: ' + d.text);
      }
      this.checkAch(); root.Save.save();
    },
    claim(id) {
      const s = this.S(), g = this.refresh(), o = g.daily.concat(g.weekly).find(x => x.id === id), d = o && this.def(id);
      if (!d || o.claimed || o.p < d.n) return 0;
      o.claimed = true; s.coins += d.coins; g.cnt.claimed = (g.cnt.claimed || 0) + 1;
      this.checkAch(); root.Save.save(); return d.coins;
    },
    loginReady() { return this.S().prog.login.last !== dayKey(this.now()); },
    loginReward(streak) { return 250 * Math.min(7, streak); },
    claimLogin() {
      const s = this.S(), L = s.prog.login, now = this.now(), dk = dayKey(now);
      if (L.last === dk) return 0;
      const y = new Date(now); y.setDate(now.getDate() - 1);
      L.streak = L.last === dayKey(y) ? L.streak + 1 : 1; L.last = dk;
      const r = this.loginReward(L.streak); s.coins += r; this.checkAch(); root.Save.save(); return r;
    },
    checkAch() {
      const s = this.S(), got = [];
      for (const a of ACH) if (!s.prog.ach[a.id] && a.ok(s)) { s.prog.ach[a.id] = Date.now(); s.coins += a.coins; got.push(a); if (this.notify) this.notify('Achievement unlocked: ' + a.name + ' (+' + a.coins + ')'); }
      return got;
    }
  };
  // Every recorded match feeds the objectives (wraps the save system).
  if (root.Save && !root.Save._prog) {
    const rec = root.Save.recordMatch; root.Save._prog = true;
    root.Save.recordMatch = function (entry) { rec.call(this, entry); if (!entry.watch) P.event('match', entry); };
  }
  root.FCProg = P;
  if (typeof module !== 'undefined') module.exports = P;
})(typeof window !== 'undefined' ? window : globalThis);
