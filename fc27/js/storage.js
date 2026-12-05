/* FC 27 – save system with validation, backup and recovery (localStorage) */
(function (root) {
  'use strict';
  const KEY = 'fc27_save_v1', BAK = 'fc27_save_backup';
  const defaults = () => ({
    version: 1,
    profile: { name: 'Manager', created: Date.now() },
    coins: 5000,
    settings: { difficulty: 'pro', duration: 6, camera: 'follow', showHelp: true },
    record: { w: 0, d: 0, l: 0, gf: 0, ga: 0 },
    history: [],
    tour: null, trophies: [], career: null, pcareer: null, prog: null, training: null,
    ut: { club: [], formation: '4-3-3', xi: [], subs: [], packLog: [], played: 0, wins: 0, started: false,
      market: { seed: 1, bought: [], listings: [], log: [] } }
  });
  const valid = s => !!s && typeof s === 'object' && s.version === 1 && typeof s.coins === 'number' && isFinite(s.coins) &&
    Array.isArray(s.history) && s.settings && typeof s.settings === 'object' && s.record && typeof s.record === 'object';
  function merge(d, s) {
    for (const k in d) {
      if (s[k] === undefined || typeof s[k] !== typeof d[k] || Array.isArray(d[k]) !== Array.isArray(s[k])) s[k] = d[k];
      else if (d[k] && typeof d[k] === 'object' && !Array.isArray(d[k])) merge(d[k], s[k]);
    }
    return s;
  }
  function read(key) { try { return JSON.parse(root.localStorage.getItem(key)); } catch (e) { return null; } }

  const Save = {
    data: null, recovered: false, available: true,
    load() {
      let s = read(KEY);
      if (!valid(s)) { const b = read(BAK); if (valid(b)) { s = b; this.recovered = true; } }
      this.data = valid(s) ? merge(defaults(), s) : defaults();
      return this.data;
    },
    save() {
      try {
        const json = JSON.stringify(this.data);
        root.localStorage.setItem(KEY, json);
        if (valid(read(KEY))) root.localStorage.setItem(BAK, json);
        return true;
      } catch (e) { this.available = false; return false; }
    },
    reset() { this.data = defaults(); try { root.localStorage.removeItem(BAK); } catch (e) { /* ignore */ } this.save(); },
    recordMatch(entry) {
      const d = this.data;
      d.history.unshift(entry);
      if (d.history.length > 50) d.history.length = 50;
      if (entry.result) {
        d.record[entry.result === 'W' ? 'w' : entry.result === 'D' ? 'd' : 'l']++;
        d.record.gf += entry.gf; d.record.ga += entry.ga;
        d.coins += entry.coins;
      }
      this.save();
    }
  };
  root.Save = Save;
})(typeof window !== 'undefined' ? window : globalThis);
