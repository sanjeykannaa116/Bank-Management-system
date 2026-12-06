/* FC 27 – Tournament mode (groups + knockouts) and penalty shootouts */
(function () {
  'use strict';
  const G = window.FC27, D = FCData, DB = G.DB, S = G.S, $ = s => document.querySelector(s), esc = G.esc;
  const save = () => window.Save.save();
  const T = i => DB.teams[i];
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const FORMATS = {
    groups: { name: 'Champions Cup', desc: '8 teams · 2 groups of 4 · semi-finals · final', rounds: ['Group matchday 1', 'Group matchday 2', 'Group matchday 3', 'Semi-final', 'Final'], firstKO: 3 },
    knockout: { name: 'Knockout Cup', desc: '8 teams · quarter-finals · semi-finals · final', rounds: ['Quarter-final', 'Semi-final', 'Final'], firstKO: 0 }
  };
  const REWARD = { win: 250, draw: 100, koWin: 600, title: 5000 };

  /* ---------- simulation (CPU fixtures) ---------- */
  function poisson(l) { let k = 0, p = 1; const L = Math.exp(-l); do { k++; p *= Math.random(); } while (p > L && k < 12); return k - 1; }
  function quickScore(h, a) {
    const d = T(h).ovr - T(a).ovr, lh = Math.max(0.3, Math.min(3.2, 1.35 * Math.pow(1.08, d))), la = Math.max(0.3, Math.min(3.2, 1.15 * Math.pow(1.08, -d)));
    return [poisson(lh), poisson(la)];
  }
  function quickPens(h, a) {
    const pr = i => 0.72 + (T(i).ovr - 70) * 0.004; let ph = 0, pa = 0, n = 0;
    while (n < 5 || ph === pa) { if (Math.random() < pr(h)) ph++; if (Math.random() < pr(a)) pa++; n++; if (n > 30) { ph++; break; } }
    return [ph, pa];
  }

  /* ---------- tournament structure ---------- */
  function create(user, fmt, difficulty, duration, picked, name) {
    const pool = picked && picked.length === 7 ? picked.filter(i => i !== user && T(i)) : null;
    const others = pool && pool.length === 7 ? pool.slice() : shuffle(DB.teams.map((t, i) => i).filter(i => i !== user)).slice(0, 7);
    const teams = shuffle([user].concat(others));
    const t = { fmt, user, teams, groups: null, fixtures: [], round: 0, difficulty, duration, champion: null, name: (name || '').trim().slice(0, 30) || null, custom: !!(pool && pool.length === 7), created: Date.now(), stadium: Math.floor(Math.random() * D.STADIUMS.length) };
    if (fmt === 'groups') {
      t.groups = [teams.slice(0, 4), teams.slice(4, 8)];
      const md = [[0, 1, 2, 3], [0, 2, 1, 3], [0, 3, 1, 2]];
      t.groups.forEach((g, gi) => md.forEach((m, r) => { t.fixtures.push(fx(r, g[m[0]], g[m[1]], gi)); t.fixtures.push(fx(r, g[m[2]], g[m[3]], gi)); }));
    } else for (let i = 0; i < 8; i += 2) t.fixtures.push(fx(0, teams[i], teams[i + 1]));
    return t;
  }
  const fx = (r, h, a, g) => ({ r, h, a, g: g == null ? null : g, hs: null, as: null, ph: null, pa: null, w: null });
  const isKO = (t, r) => r >= FORMATS[t.fmt].firstKO;
  const roundFx = (t, r) => t.fixtures.filter(f => f.r === r);
  const userFx = t => roundFx(t, t.round).find(f => f.hs == null && (f.h === t.user || f.a === t.user));
  const alive = t => !t.champion && (t.round < FORMATS[t.fmt].firstKO || roundFx(t, t.round).some(f => f.h === t.user || f.a === t.user));

  function table(t, gi) {
    const rows = t.groups[gi].map(i => ({ i, p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0 })), by = new Map(rows.map(r => [r.i, r]));
    t.fixtures.filter(f => f.g === gi && f.hs != null).forEach(f => {
      const h = by.get(f.h), a = by.get(f.a);
      h.p++; a.p++; h.gf += f.hs; h.ga += f.as; a.gf += f.as; a.ga += f.hs;
      if (f.hs > f.as) { h.w++; a.l++; h.pts += 3; } else if (f.hs < f.as) { a.w++; h.l++; a.pts += 3; } else { h.d++; a.d++; h.pts++; a.pts++; }
    });
    return rows.sort((x, y) => y.pts - x.pts || (y.gf - y.ga) - (x.gf - x.ga) || y.gf - x.gf || T(y.i).ovr - T(x.i).ovr);
  }

  function setResult(t, f, hs, as, pens) {
    f.hs = hs; f.as = as;
    if (isKO(t, f.r)) {
      if (hs === as) { const p = pens || quickPens(f.h, f.a); f.ph = p[0]; f.pa = p[1]; }
      f.w = hs > as || (hs === as && f.ph > f.pa) ? f.h : f.a;
    }
  }
  function simulateRest(t) { roundFx(t, t.round).forEach(f => { if (f.hs == null && f.h !== t.user && f.a !== t.user) { const s = quickScore(f.h, f.a); setResult(t, f, s[0], s[1]); } }); }

  function advance(t) {
    const cur = roundFx(t, t.round); if (cur.some(f => f.hs == null)) return;
    const F = FORMATS[t.fmt], next = t.round + 1;
    if (next >= F.rounds.length) {
      t.champion = cur[0].w; const tn = t.name || F.name;
      if (t.champion === t.user) {
        const bonus = Math.round(REWARD.title * G.DIFF_MULT[t.difficulty]);
        S.coins += bonus; S.trophies.unshift({ name: tn, team: T(t.user).name, date: Date.now(), bonus });
        G.toast(tn + ' won! +' + bonus.toLocaleString() + ' coins');
      }
      return;
    }
    let pairs;
    if (next === F.firstKO && t.fmt === 'groups') { const a = table(t, 0), b = table(t, 1); pairs = [[a[0].i, b[1].i], [b[0].i, a[1].i]]; }
    else if (next < F.firstKO) return void (t.round = next);
    else { const w = cur.map(f => f.w); pairs = []; for (let i = 0; i < w.length; i += 2) pairs.push([w[i], w[i + 1]]); }
    pairs.forEach(p => t.fixtures.push(fx(next, p[0], p[1])));
    t.round = next;
  }

  /* ---------- user actions ---------- */
  function finishUser(t, f, us, them, pens) {
    const home = f.h === t.user;
    setResult(t, f, home ? us : them, home ? them : us, pens && (home ? pens : [pens[1], pens[0]]));
    simulateRest(t); advance(t); save();
  }
  function playUser(simOnly) {
    const t = S.tour, f = userFx(t); if (!f) return;
    const opp = f.h === t.user ? f.a : f.h, ko = isKO(t, f.r);
    if (simOnly) {
      const s = quickScore(t.user, opp); finishUser(t, f, s[0], s[1]);
      G.toast('Result: ' + T(t.user).id + ' ' + s[0] + ' - ' + s[1] + ' ' + T(opp).id + (f.ph != null ? ' (pens)' : '')); return render();
    }
    const home = T(t.user), away = T(opp);
    let pending = null;
    G.startMatch({
      home, away, homeStarters: D.lineup(home.squad, D.FORMATIONS[home.formation]), formH: home.formation, stadium: t.stadium,
      difficulty: t.difficulty, duration: t.duration, watch: false, mode: 'tournament',
      onFinish(result, g0, g1) {
        if (ko && g0 === g1) { pending = [g0, g1]; return 0; }
        finishUser(t, f, g0, g1);
        return result === 'W' ? (ko ? REWARD.koWin : REWARD.win) : result === 'D' ? REWARD.draw : 0;
      },
      next: { get label() { return pending ? 'Penalty shootout' : 'Tournament hub'; },
        fn() {
          if (!pending) return G.go('tour');
          Shoot.start(home, away, (w, p) => {
            finishUser(t, f, pending[0], pending[1], p);
            if (w === 0) { S.coins += REWARD.koWin; save(); }
            pending = null; G.go('tour');
          });
        } }
    });
  }

  /* ---------- rendering ---------- */
  let setup = { user: 0, fmt: 'groups', pick: false, picked: [], name: '' };
  const crest = i => `<i class="crest-sm" style="background:linear-gradient(135deg,${T(i).color} 50%,${T(i).alt} 50%)"></i>`;
  const nm = (t, i) => `<span class="${i === t.user ? 'me' : ''}">${crest(i)}${esc(T(i).name)}</span>`;
  const score = f => f.hs == null ? '<b class="vs">vs</b>' : `<b>${f.hs} - ${f.as}</b>${f.ph != null ? `<small>(${f.ph}-${f.pa} p)</small>` : ''}`;
  const fxRow = (t, f) => `<div class="tr-fx${f.w != null ? ' done' : ''}">${nm(t, f.h)}${score(f)}${nm(t, f.a)}</div>`;

  function renderSetup() {
    const fmts = Object.keys(FORMATS).map(k => [k, FORMATS[k].name + ' – ' + FORMATS[k].desc]);
    $('#tr-body').innerHTML = `<div class="opts">
      <label>Your team<select id="tr-team"></select></label><label>Format<select id="tr-fmt"></select></label>
      <label>Difficulty<select id="tr-diff"></select></label><label>Match length<select id="tr-dur"></select></label>
      <label>Name (optional)<input id="tr-name" maxlength="30" placeholder="Custom tournament name"></label><label>Opponents<select id="tr-pick"></select></label></div>
      <div id="tr-picker"></div>
      <button class="btn primary wide" id="tr-start">Start Tournament</button>
      <h3 class="sub">Trophy cabinet</h3><div class="history">${S.trophies.map(x => `<div class="h W"><em>🏆</em><span>${esc(x.name)} · ${esc(x.team)}</span><small>${new Date(x.date).toLocaleDateString()} · +${x.bonus.toLocaleString()}</small></div>`).join('') || '<p class="hint">No trophies yet.</p>'}</div>`;
    G.opt($('#tr-team'), DB.teams.map((t, i) => [i, `${t.name} (OVR ${t.ovr})`]), setup.user);
    G.opt($('#tr-fmt'), fmts, setup.fmt);
    G.opt($('#tr-diff'), G.DIFFS, S.settings.difficulty); G.opt($('#tr-dur'), G.DURS.map(d => [d, d + ' minutes']), S.settings.duration);
    G.opt($('#tr-pick'), [['0', 'Random 7 opponents'], ['1', 'Pick 7 opponents']], setup.pick ? '1' : '0');
    $('#tr-name').value = setup.name; $('#tr-name').oninput = e => { setup.name = e.target.value; };
    const picker = () => {
      setup.picked = setup.picked.filter(i => i !== setup.user);
      const el = $('#tr-picker'), n = setup.picked.length; $('#tr-start').disabled = setup.pick && n !== 7;
      if (!setup.pick) return void (el.innerHTML = '');
      el.innerHTML = `<p class="hint">Selected ${n} / 7 opponents</p><div class="tr-pick">${DB.teams.map((t, i) => i === setup.user ? '' :
        `<label class="${setup.picked.includes(i) ? 'on' : ''}"><input type="checkbox" data-t="${i}"${setup.picked.includes(i) ? ' checked' : ''}${!setup.picked.includes(i) && n >= 7 ? ' disabled' : ''}>${crest(i)}${esc(t.name)} <small>${t.ovr}</small></label>`).join('')}</div>`;
      el.querySelectorAll('input').forEach(c => c.onchange = () => { const i = +c.dataset.t; setup.picked = c.checked ? setup.picked.concat(i) : setup.picked.filter(x => x !== i); picker(); });
    };
    $('#tr-pick').onchange = e => { setup.pick = e.target.value === '1'; picker(); };
    $('#tr-team').onchange = e => { setup.user = +e.target.value; picker(); };
    $('#tr-fmt').onchange = e => { setup.fmt = e.target.value; };
    $('#tr-start').onclick = () => { if (setup.pick && setup.picked.length !== 7) return G.toast('Pick exactly 7 opponents');
      S.tour = create(setup.user, setup.fmt, $('#tr-diff').value, +$('#tr-dur').value, setup.pick ? setup.picked : null, setup.name); save(); render(); };
    picker();
  }

  function render() {
    const t = S.tour; if (!t) return renderSetup();
    const F = FORMATS[t.fmt], f = userFx(t);
    let head = `<div class="tr-head"><h3>${esc(t.name || F.name)}${t.custom ? ' <small>(custom)</small>' : ''}</h3><small>${crest(t.user)}${esc(T(t.user).name)} · ${t.champion != null ? 'Finished' : F.rounds[t.round]}</small></div>`;
    if (t.champion != null) head += `<div class="tr-next champ"><b>🏆 Champions: ${esc(T(t.champion).name)}</b><p class="hint">${t.champion === t.user ? 'Your team won the trophy!' : 'Better luck next time.'}</p>
      <div class="row"><button class="btn primary" id="tr-new">New tournament</button></div></div>`;
    else if (f) head += `<div class="tr-next"><span class="hint">Next match · ${F.rounds[t.round]}${isKO(t, f.r) ? ' (draws go to penalties)' : ''}</span>${fxRow(t, f)}
      <div class="row"><button class="btn primary" id="tr-play">Play match</button><button class="btn" id="tr-sim">Simulate</button></div></div>`;
    else head += `<div class="tr-next"><span class="hint">You have been eliminated.</span><div class="row"><button class="btn primary" id="tr-simr">Simulate ${F.rounds[t.round]}</button></div></div>`;
    let body = '';
    if (t.groups) body += `<div class="tr-groups">${t.groups.map((g, gi) => `<table class="stats tr-tbl"><tr><th class="l">Group ${'AB'[gi]}</th><th>P</th><th>W</th><th>D</th><th>L</th><th>GD</th><th>Pts</th></tr>${table(t, gi).map((r, k) =>
      `<tr class="${k < 2 ? 'q' : ''}"><td class="l">${nm(t, r.i)}</td><td>${r.p}</td><td>${r.w}</td><td>${r.d}</td><td>${r.l}</td><td>${r.gf - r.ga}</td><th>${r.pts}</th></tr>`).join('')}</table>`).join('')}</div>`;
    for (let r = Math.min(t.round, F.rounds.length - 1); r >= 0; r--) { const l = roundFx(t, r); if (l.length) body += `<h3 class="sub">${F.rounds[r]}</h3><div class="tr-list">${l.map(x => fxRow(t, x)).join('')}</div>`; }
    $('#tr-body').innerHTML = head + body + '<div class="row"><button class="btn" id="tr-quit">Abandon tournament</button></div>';
    const on = (id, fn) => { const b = $(id); if (b) b.onclick = fn; };
    on('#tr-play', () => playUser(false)); on('#tr-sim', () => playUser(true));
    on('#tr-simr', () => { simulateRest(t); advance(t); save(); render(); });
    on('#tr-new', () => { S.tour = null; save(); render(); });
    on('#tr-quit', () => { if (confirm('Abandon this tournament? Progress will be lost.')) { S.tour = null; save(); render(); } });
  }

  /* ---------- penalty shootout ---------- */
  const Shoot = (function () {
    let st = null, raf = 0;
    const takers = team => team.squad.filter(p => p.pos !== 'GK').sort((a, b) => (b.attr.sho + b.attr.pas / 2) - (a.attr.sho + a.attr.pas / 2)).slice(0, 11);
    const keeper = team => team.squad.find(p => p.pos === 'GK') || team.squad[0];
    // outcome of a kick: zone 0-5 (top row 0-2), power 0-1, keeper dive column 0-2
    function outcome(zone, power, dive, shooter, gk) {
      const col = zone % 3, top = zone < 3, sk = (shooter.attr.sho - 60) / 100, gs = ((gk.attr.def + gk.ovr) / 2 - 60) / 100;
      if (top && power > 0.9) return 'over';
      if (col !== 1 && power > 0.88 && Math.random() < 0.35 - sk) return 'wide';
      if (dive !== col) return Math.random() < 0.04 + gs * 0.05 ? 'saved' : 'goal';
      let save = 0.78 - power * 0.45 - sk * 0.4 + gs * 0.5; if (top && col !== 1) save *= 0.55; if (col === 1 && top) save *= 0.8;
      return Math.random() < Math.max(0.08, Math.min(0.9, save)) ? 'saved' : 'goal';
    }
    function start(home, away, onDone, solo) {
      cancelAnimationFrame(raf);
      st = { teams: [home, away], tk: [takers(home), takers(away)], gk: [keeper(home), keeper(away)], kicks: [[], []], turn: 0, phase: 'aim', zone: null, power: 0, pT: 0, onDone, over: false, solo: !!solo };
      G.go('shoot'); draw(); prompt();
    }
    const scoreOf = i => st.kicks[i].filter(Boolean).length;
    function decided() {
      const [a, b] = st.kicks, sa = scoreOf(0), sb = scoreOf(1);
      if (a.length <= 5 && b.length <= 5) { const ra = 5 - a.length, rb = 5 - b.length; if (sa > sb + rb || sb > sa + ra) return true; }
      return a.length >= 5 && a.length === b.length && sa !== sb;
    }
    function draw() {
      const dots = i => Array.from({ length: Math.max(5, st.kicks[i].length) }, (_, k) => `<i class="${st.kicks[i][k] == null ? '' : st.kicks[i][k] ? 'g' : 'm'}"></i>`).join('');
      $('#so-score').innerHTML = [0, 1].map(i => `<div><b style="--c:${st.teams[i].color}">${esc(st.teams[i].name)}</b><span class="so-dots">${dots(i)}</span><em>${scoreOf(i)}</em></div>`).join('');
    }
    function prompt() {
      const me = st.turn === 0, k = st.kicks[st.turn].length, p = st.tk[st.turn][k % st.tk[st.turn].length];
      st.phase = 'aim'; st.zone = null; reset();
      $('#so-msg').textContent = me ? `${p.name} to shoot – pick a spot in the goal` : `${p.name} steps up – pick where to dive`;
      $('#so-goal').classList.toggle('keep', !me);
      $('#so-actions').innerHTML = '';
    }
    function reset() {
      const kp = $('#so-keeper'), b = $('#so-ball'); kp.className = 'so-keeper'; b.className = 'so-ball'; b.style.left = '50%'; b.style.top = '125%';
      $('#so-power').classList.remove('show'); $$('#so-goal [data-z]').forEach(x => x.classList.remove('on'));
    }
    const $$ = s => [...document.querySelectorAll(s)];
    function pick(z) {
      if (!st || st.over || st.phase !== 'aim') return;
      $$('#so-goal [data-z]').forEach(x => x.classList.toggle('on', +x.dataset.z === z));
      if (st.turn === 1) return kick(Math.floor(Math.random() * 6), 0.45 + Math.random() * 0.5, z % 3);
      st.zone = z; st.phase = 'power'; st.pT = performance.now();
      $('#so-msg').textContent = 'Stop the power bar – too much power on a high shot goes over!';
      $('#so-power').classList.add('show');
      $('#so-actions').innerHTML = '<button class="btn primary" id="so-kick">Shoot</button>';
      $('#so-kick').onclick = lock;
      const tick = ts => { if (!st || st.phase !== 'power') return; st.power = 0.5 - 0.5 * Math.cos((ts - st.pT) / 420); $('#so-power i').style.width = (st.power * 100) + '%'; raf = requestAnimationFrame(tick); };
      raf = requestAnimationFrame(tick);
    }
    function lock() {
      if (!st || st.phase !== 'power') return;
      cancelAnimationFrame(raf);
      const r = Math.random(), dive = r < 0.2 ? 1 : r < 0.6 ? 0 : 2;
      kick(st.zone, st.power, dive);
    }
    function kick(zone, power, dive) {
      st.phase = 'flight';
      const i = st.turn, k = st.kicks[i].length, shooter = st.tk[i][k % st.tk[i].length], res = outcome(zone, power, dive, shooter, st.gk[1 - i]);
      const col = zone % 3, top = zone < 3, b = $('#so-ball');
      b.style.left = (res === 'wide' ? (col === 0 ? -8 : 108) : 17 + col * 33) + '%'; b.style.top = (res === 'over' ? -18 : top ? 25 : 72) + '%';
      $('#so-keeper').className = 'so-keeper d' + dive;
      st.kicks[i].push(res === 'goal');
      const msg = { goal: 'GOAL!', saved: 'Saved by ' + st.gk[1 - i].name + '!', over: 'Over the bar!', wide: 'Wide of the post!' }[res];
      $('#so-msg').textContent = shooter.name + ': ' + msg;
      setTimeout(() => {
        draw();
        if (decided()) return end();
        st.turn = st.kicks[0].length > st.kicks[1].length ? 1 : 0; prompt();
      }, 1100);
    }
    function end() {
      st.over = true; const s = [scoreOf(0), scoreOf(1)], w = s[0] > s[1] ? 0 : 1;
      $('#so-msg').textContent = `${st.teams[w].name} win the shootout ${s[0]}-${s[1]}!`;
      $('#so-actions').innerHTML = '<button class="btn primary" id="so-done">Continue</button>';
      $('#so-done').onclick = () => { const cb = st.onDone; st = null; cb(w, s); };
    }
    $('#so-goal').addEventListener('click', e => { const z = e.target.closest('[data-z]'); if (z) pick(+z.dataset.z); });
    document.addEventListener('keydown', e => { if (st && st.phase === 'power' && (e.code === 'Space' || e.code === 'Enter')) { e.preventDefault(); lock(); } });
    $('#so-back').onclick = () => {
      if (st && !st.over && !st.solo && !confirm('Leave now? The shootout will be decided automatically.')) return;
      if (st && !st.over && !st.solo) { const cb = st.onDone, p = quickPens(DB.teams.indexOf(st.teams[0]), DB.teams.indexOf(st.teams[1])); st = null; return cb(p[0] > p[1] ? 0 : 1, p); }
      cancelAnimationFrame(raf); st = null; G.go('menu');
    };
    function standaloneDone(w, s) {
      window.Save.recordMatch({ date: Date.now(), home: this.h + ' (pens)', away: this.a, gf: s[0], ga: s[1], result: null, coins: 0, mode: 'shootout' });
      G.toast((w === 0 ? 'You won' : 'You lost') + ' the shootout ' + s[0] + '-' + s[1]); G.go('menu');
    }
    return { start, outcome, standaloneDone };
  })();

  G.renderers.tournament = () => G.go('tour');
  G.renderers.tour = render;
  G.renderers.shootout = () => {
    const k = G.ko || { home: 0, away: 1 }, h = T(k.home), a = T(k.away);
    const done = function (w, s) { Shoot.standaloneDone.call({ h: h.name, a: a.name }, w, s); };
    Shoot.start(h, a, done, true);
  };
  window.FCTour = { create, table, setResult, simulateRest, advance, quickScore, quickPens, userFx, alive, FORMATS, Shoot };
})();
