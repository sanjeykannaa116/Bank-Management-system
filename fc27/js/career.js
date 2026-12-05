/* FC 27 – Manager Career: league seasons, objectives, transfers, contracts, training, development, promotion/relegation */
(function () {
  'use strict';
  const G = window.FC27, D = FCData, DB = G.DB, S = G.S, $ = s => document.querySelector(s), esc = G.esc;
  const save = () => window.Save.save();
  const T = i => DB.teams[i];
  const money = v => '€' + (Math.abs(v) >= 1e6 ? (v / 1e6).toFixed(1) + 'M' : Math.round(v / 1e3) + 'K');
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const MIN_SQUAD = 16, MAX_SQUAD = 26, MIN_CPU = 13;
  const DIV = { P: 'Premier Circuit', C: 'Coastal League' };

  /* ---------- values ---------- */
  function value(p) {
    const base = Math.pow(1.17, p.ovr - 60) * 400000, ageF = p.age <= 23 ? 1.35 : p.age <= 28 ? 1.1 : p.age <= 31 ? 0.8 : 0.5;
    return Math.round(base * ageF * (1 + Math.max(0, p.potential - p.ovr) * 0.03) / 10000) * 10000;
  }
  const xiOvr = (squad, form) => { const xi = D.lineup(squad, D.FORMATIONS[form]); return Math.round(xi.reduce((a, p) => a + p.ovr, 0) / xi.length); };
  const avail = c => c.squad.filter(p => !p.rest);
  const takenIds = c => new Set(c.bought.concat(c.squad.map(p => p.id)));
  function cpuTeam(c, i) { const ids = takenIds(c); return Object.assign({}, T(i), { squad: T(i).squad.filter(p => !ids.has(p.id)) }); }
  function teamOvr(c, i) { return i === c.user ? xiOvr(avail(c).length >= 11 ? avail(c) : c.squad, c.formation) : xiOvr(cpuTeam(c, i).squad, T(i).formation); }

  /* ---------- fixtures & table ---------- */
  function roundRobin(teams) {
    const n = teams.length, arr = teams.slice(), rounds = [];
    for (let r = 0; r < n - 1; r++) {
      const m = [];
      for (let k = 0; k < n / 2; k++) { const a = arr[k], b = arr[n - 1 - k]; m.push(r % 2 ? [b, a] : [a, b]); }
      rounds.push(m); arr.splice(1, 0, arr.pop());
    }
    return rounds.concat(rounds.map(m => m.map(([a, b]) => [b, a])));
  }
  function poisson(l) { let k = 0, p = 1; const L = Math.exp(-l); do { k++; p *= Math.random(); } while (p > L && k < 12); return k - 1; }
  function simScore(oh, oa) {
    const d = oh - oa;
    return [poisson(clamp(1.35 * Math.pow(1.08, d), 0.3, 3.2)), poisson(clamp(1.15 * Math.pow(1.08, -d), 0.3, 3.2))];
  }
  function table(c) {
    const rows = c.leagues[c.div].map(i => ({ i, p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0 })), by = new Map(rows.map(r => [r.i, r]));
    c.fixtures.filter(f => f.hs != null).forEach(f => {
      const h = by.get(f.h), a = by.get(f.a); if (!h || !a) return;
      h.p++; a.p++; h.gf += f.hs; h.ga += f.as; a.gf += f.as; a.ga += f.hs;
      if (f.hs > f.as) { h.w++; a.l++; h.pts += 3; } else if (f.hs < f.as) { a.w++; h.l++; a.pts += 3; } else { h.d++; a.d++; h.pts++; a.pts++; }
    });
    return rows.sort((x, y) => y.pts - x.pts || (y.gf - y.ga) - (x.gf - x.ga) || y.gf - x.gf || T(y.i).ovr - T(x.i).ovr);
  }
  const position = c => table(c).findIndex(r => r.i === c.user) + 1;

  /* ---------- objectives ---------- */
  function makeObjective(c) {
    const lg = c.leagues[c.div], n = lg.length, rank = lg.slice().sort((a, b) => teamOvr(c, b) - teamOvr(c, a)).indexOf(c.user) + 1;
    let target, text;
    if (c.div === 'C') { target = rank <= 2 ? 1 : 2; text = target === 1 ? 'Win the league and earn promotion' : 'Finish in the top 2'; }
    else if (rank === 1) { target = 1; text = 'Win the Premier Circuit'; }
    else if (rank <= 3) { target = 3; text = 'Finish in the top 3'; }
    else if (rank <= n / 2 + 1) { target = Math.ceil(n / 2); text = 'Finish in the top half'; }
    else { target = n - 1; text = 'Avoid relegation'; }
    return { target, text };
  }

  /* ---------- season lifecycle ---------- */
  function newSeason(c) {
    c.fixtures = []; c.md = 0;
    roundRobin(c.leagues[c.div]).forEach((m, r) => m.forEach(([h, a]) => c.fixtures.push({ md: r, h, a, hs: null, as: null })));
    c.mdCount = (c.leagues[c.div].length - 1) * 2;
    c.objective = makeObjective(c);
    c.cup = makeCup(c);
  }

  /* ---------- domestic cup: 8 clubs, QF / SF / final between league matchdays ---------- */
  const CUP = 'Federation Cup', CUP_RND = ['Quarter-final', 'Semi-final', 'Final'];
  function makeCup(c) {
    const others = DB.teams.map((t, i) => i).filter(i => i !== c.user).sort((a, b) => teamOvr(c, b) - teamOvr(c, a)).slice(0, 7);
    const t = [c.user].concat(others).sort(() => Math.random() - 0.5), ties = [];
    for (let k = 0; k < 8; k += 2) ties.push({ h: t[k], a: t[k + 1], hs: null, as: null, pen: null, w: null });
    return { rounds: [ties], round: 0, at: [1, 2, 3].map(k => Math.floor(k * c.mdCount / 4)), winner: null };
  }
  const cupTie = c => { const u = c.cup; return u && u.winner == null && c.md === u.at[u.round] ? u.rounds[u.round].find(x => x.w == null && (x.h === c.user || x.a === c.user)) || null : null; };
  const cupDue = c => { const u = c.cup; return !!u && u.winner == null && c.md === u.at[u.round]; };
  function cupRound(c, userScore) {
    const u = c.cup, ties = u.rounds[u.round];
    ties.forEach(x => {
      if (x.w != null) return;
      const mine = x.h === c.user || x.a === c.user;
      let s = mine && userScore ? (x.h === c.user ? userScore : [userScore[1], userScore[0]]) : simScore(teamOvr(c, x.h), teamOvr(c, x.a));
      x.hs = s[0]; x.as = s[1];
      if (x.hs === x.as) { const ph = 3 + Math.floor(Math.random() * 3); x.pen = Math.random() < 0.5 + (teamOvr(c, x.h) - teamOvr(c, x.a)) * 0.02 ? [ph, ph - 1] : [ph - 1, ph]; }
      x.w = x.hs > x.as || (x.pen && x.pen[0] > x.pen[1]) ? x.h : x.a;
      if (mine) news(c, `${CUP} ${CUP_RND[u.round]}: ${T(x.h).name} ${x.hs}-${x.as} ${T(x.a).name}${x.pen ? ` (${x.pen[0]}-${x.pen[1]} pens)` : ''}${x.w === c.user ? ' – through!' : ' – knocked out.'}`);
    });
    const win = ties.map(x => x.w);
    if (win.length === 1) {
      u.winner = win[0];
      if (u.winner === c.user) { c.titles.push({ season: c.season, name: CUP }); c.budget += 8e6; c.board = clamp(c.board + 10, 0, 100); S.trophies.unshift({ name: CUP + ' (Career S' + c.season + ')', team: T(c.user).name, date: Date.now(), bonus: 5000 }); S.coins += 5000; news(c, `${CUP} winners! +${money(8e6)} budget.`); G.toast(CUP + ' winners!'); }
      else news(c, `${T(u.winner).name} won the ${CUP}.`);
    } else { const n = []; for (let k = 0; k < win.length; k += 2) n.push({ h: win[k], a: win[k + 1], hs: null, as: null, pen: null, w: null }); u.rounds.push(n); u.round++; }
  }
  function create(user, difficulty, duration) {
    const P = [], C = [];
    DB.teams.forEach((t, i) => (t.league === DIV.C ? C : P).push(i));
    const c = {
      user, season: 1, year: 2027, leagues: { P, C }, div: T(user).league === DIV.C ? 'C' : 'P', difficulty, duration, formation: T(user).formation,
      squad: JSON.parse(JSON.stringify(T(user).squad)).map(p => Object.assign(p, { xp: 0, apps: 0, goals: 0, rest: false })),
      bought: [], budget: Math.round(Math.pow(1.17, T(user).rating - 60) * 1.2e6 / 1e5) * 1e5, focus: [], log: [], seasons: [], titles: [], board: 60, stadium: DB.teams.indexOf(T(user)) % D.STADIUMS.length
    };
    newSeason(c); news(c, `Welcome to ${T(user).name}! Board objective: ${c.objective.text}.`);
    return c;
  }
  const news = (c, msg) => { c.log.unshift({ s: c.season, md: c.md, msg }); if (c.log.length > 40) c.log.length = 40; };
  const userFx = c => c.fixtures.find(f => f.md === c.md && f.hs == null && (f.h === c.user || f.a === c.user));

  function develop(c, played, scorers) {
    c.squad.forEach(p => {
      let gain = played.has(p.id) ? 6 : 1;
      if (c.focus.includes(p.id)) gain += 14;
      if (p.age <= 23) gain *= 1.5; else if (p.age >= 31) gain *= 0.4;
      if (played.has(p.id)) p.apps++;
      p.goals += scorers.filter(n => n === p.name).length;
      if (p.ovr >= p.potential) return;
      p.xp += gain;
      while (p.xp >= 100 && p.ovr < p.potential) { p.xp -= 100; grow(p, 1); news(c, `${p.name} improved to ${p.ovr} OVR.`); }
    });
  }
  function grow(p, d) {
    p.ovr = clamp(p.ovr + d, 40, 99);
    const w = D.ROLE_W[p.pos]; for (const k in p.attr) p.attr[k] = clamp(Math.round(p.ovr * w[k] + (p.attr[k] - (p.ovr - d) * w[k])), 25, 99);
  }
  function playMatchday(c, userScore, played, scorers) {
    if (cupDue(c)) cupRound(c, null);
    const f = userFx(c);
    if (f) {
      const home = f.h === c.user;
      if (!userScore) { const s = simScore(teamOvr(c, f.h) + (home ? 1 : 0), teamOvr(c, f.a) + (home ? 0 : 1)); f.hs = s[0]; f.as = s[1]; }
      else { f.hs = home ? userScore[0] : userScore[1]; f.as = home ? userScore[1] : userScore[0]; }
      const us = home ? f.hs : f.as, them = home ? f.as : f.hs, res = us > them ? 'W' : us === them ? 'D' : 'L';
      c.budget += res === 'W' ? 250000 : res === 'D' ? 100000 : 0;
      c.board = clamp(c.board + (res === 'W' ? 3 : res === 'L' ? -3 : 0), 0, 100);
      if (!played) { const xi = D.lineup(avail(c), D.FORMATIONS[c.formation]); played = new Set(xi.map(p => p.id)); scorers = []; for (let g = 0; g < us; g++) scorers.push(xi[10 - Math.floor(Math.random() * Math.random() * 6)].name); }
      develop(c, played, scorers || []);
      news(c, `MD${c.md + 1}: ${T(f.h).name} ${f.hs}-${f.as} ${T(f.a).name}`);
    }
    c.fixtures.filter(x => x.md === c.md && x.hs == null).forEach(x => { const s = simScore(teamOvr(c, x.h) + 1, teamOvr(c, x.a)); x.hs = s[0]; x.as = s[1]; });
    c.md++;
    if (c.md >= c.mdCount) endSeason(c);
  }
  function endSeason(c) {
    const tb = table(c), pos = position(c), n = tb.length, met = pos <= c.objective.target;
    const prize = Math.round((n - pos + 1) * (c.div === 'P' ? 3e6 : 1.2e6) + (met ? 5e6 : 0));
    c.budget += prize; c.board = clamp(c.board + (met ? 15 : -20), 0, 100);
    const rec = { season: c.season, year: c.year, div: c.div, pos, n, objective: c.objective.text, met, champion: tb[0].i, prize };
    c.seasons.unshift(rec);
    if (pos === 1) { c.titles.push({ season: c.season, name: DIV[c.div] }); S.trophies.unshift({ name: DIV[c.div] + ' (Career S' + c.season + ')', team: T(c.user).name, date: Date.now(), bonus: 10000 }); S.coins += 10000; }
    // promotion / relegation: last of Premier swaps with first of Coastal (CPU league simulated)
    const P = c.leagues.P, C = c.leagues.C;
    const otherDiv = c.div === 'P' ? 'C' : 'P', other = c.leagues[otherDiv].slice().sort((a, b) => (teamOvr(c, b) + Math.random() * 8) - (teamOvr(c, a) + Math.random() * 8));
    const down = c.div === 'P' ? tb[n - 1].i : other[other.length - 1], up = c.div === 'C' ? tb[0].i : other[0];
    P.splice(P.indexOf(down), 1, up); C.splice(C.indexOf(up), 1, down);
    const was = c.div; c.div = P.includes(c.user) ? 'P' : 'C';
    rec.moved = was !== c.div ? (c.div === 'P' ? 'Promoted' : 'Relegated') : '';
    // ageing, development, contracts
    const left = [];
    c.squad.forEach(p => {
      p.age++; p.contract.years--;
      if (p.age <= 23 && p.ovr < p.potential) grow(p, Math.min(p.potential - p.ovr, 1 + Math.floor(Math.random() * 3)));
      else if (p.age >= 31) grow(p, -(1 + Math.floor(Math.random() * (p.age >= 33 ? 3 : 2))));
    });
    c.squad = c.squad.filter(p => { if (p.contract.years <= 0 && c.squad.length - left.length > MIN_SQUAD) { left.push(p.name); return false; } if (p.contract.years <= 0) p.contract.years = 1; return true; });
    c.squad.forEach(p => { p.apps = 0; p.goals = 0; });
    c.focus = []; c.season++; c.year++;
    newSeason(c);
    news(c, `Season ${c.season - 1} ended: ${ord(pos)} of ${n}${met ? ' – objective met' : ' – objective missed'}. Prize ${money(prize)}.${rec.moved ? ' ' + rec.moved + '!' : ''}${left.length ? ' Contracts expired: ' + left.join(', ') + '.' : ''}`);
    G.toast(`Season over: ${ord(pos)} place${rec.moved ? ' · ' + rec.moved : ''}`);
  }
  const ord = n => n + (n % 10 === 1 && n !== 11 ? 'st' : n % 10 === 2 && n !== 12 ? 'nd' : n % 10 === 3 && n !== 13 ? 'rd' : 'th');

  /* ---------- transfers & contracts ---------- */
  function market(c, f) {
    const ids = takenIds(c), out = [];
    DB.teams.forEach((t, i) => { if (i === c.user) return; const left = cpuTeam(c, i).squad.length; t.squad.forEach(p => { if (!ids.has(p.id) && left > MIN_CPU) out.push({ p, i }); }); });
    return out.filter(x => (!f.pos || D.GROUP[x.p.pos] === f.pos) && x.p.ovr >= (f.min || 0)).sort((a, b) => b.p.ovr - a.p.ovr);
  }
  function buy(c, id) {
    const x = market(c, {}).find(m => m.p.id === id); if (!x) return 'Player not available.';
    const price = value(x.p); if (price > c.budget) return 'Not enough transfer budget.'; if (c.squad.length >= MAX_SQUAD) return 'Squad is full (' + MAX_SQUAD + ').';
    c.budget -= price; c.bought.push(id);
    c.squad.push(Object.assign(JSON.parse(JSON.stringify(x.p)), { xp: 0, apps: 0, goals: 0, rest: false, contract: { years: 3, wage: x.p.contract.wage } }));
    news(c, `Signed ${x.p.name} from ${T(x.i).name} for ${money(price)}.`); return null;
  }
  function sell(c, id) {
    const k = c.squad.findIndex(p => p.id === id); if (k < 0) return 'Not in squad.'; if (c.squad.length <= MIN_SQUAD) return 'Squad needs at least ' + MIN_SQUAD + ' players.';
    const p = c.squad[k]; if (p.pos === 'GK' && c.squad.filter(q => q.pos === 'GK').length <= 1) return 'You need a goalkeeper.';
    const fee = Math.round(value(p) * 0.85 / 1e4) * 1e4; c.squad.splice(k, 1); c.budget += fee; c.focus = c.focus.filter(x => x !== id);
    if (!c.bought.includes(id)) c.bought.push(id);
    news(c, `Sold ${p.name} for ${money(fee)}.`); return null;
  }
  const renewCost = p => Math.round(p.contract.wage * 20 / 1e4) * 1e4;
  function renew(c, id) {
    const p = c.squad.find(q => q.id === id); if (!p) return 'Not in squad.'; const cost = renewCost(p);
    if (cost > c.budget) return 'Not enough budget for the signing bonus.'; if (p.contract.years >= 5) return 'Contract already at maximum length.';
    c.budget -= cost; p.contract.years = Math.min(5, p.contract.years + 2); p.contract.wage = Math.round(p.contract.wage * 1.1 / 100) * 100;
    news(c, `${p.name} signed a new contract (${p.contract.years} yrs).`); return null;
  }
  function toggleFocus(c, id) { const k = c.focus.indexOf(id); if (k >= 0) c.focus.splice(k, 1); else if (c.focus.length < 3) c.focus.push(id); else return 'Up to 3 players can have focused training.'; return null; }

  /* ---------- user match ---------- */
  function play(simOnly) {
    const c = S.career, cup = cupTie(c), f = cup || userFx(c); if (!f) return;
    if (simOnly) { if (cup) cupRound(c, null); else playMatchday(c, null); save(); return render(); }
    if (avail(c).length < 11) return G.toast('Select at least 11 available players.');
    const opp = f.h === c.user ? f.a : f.h, home = Object.assign({}, T(c.user), { squad: avail(c) }), away = cpuTeam(c, opp), xi = D.lineup(home.squad, D.FORMATIONS[c.formation]);
    G.startMatch({
      home, away, homeStarters: xi, formH: c.formation, stadium: c.stadium, difficulty: c.difficulty, duration: c.duration, watch: false, mode: 'career',
      onFinish(result, g0, g1) {
        const m = G.match, sc = m ? m.scorers.filter(g => g.team === 0).map(g => g.name) : [];
        if (cup) cupRound(c, [g0, g1]); else playMatchday(c, [g0, g1], new Set(xi.map(p => p.id)), sc);
        save(); return 0;
      },
      next: { label: 'Career hub', fn: () => G.go('career') }
    });
  }

  /* ---------- rendering ---------- */
  let tab = 'hub', mf = { pos: '', min: 0 }, setup = { user: 0 }, mode = null;
  function renderModes() {
    const card = (k, title, desc, on) => `<button class="cr-mode" data-mode="${k}"><b>${title}</b><small>${desc}</small><em>${on ? 'Continue' : 'New career'}</em></button>`;
    $('#cr-body').innerHTML = `<div class="cr-modes">${card('manager', 'Manager Career', 'Run a club: transfers, contracts, training, board objectives.', S.career)}${card('player', 'Player Career', 'Create a player, earn your place, control only him on the pitch.', S.pcareer)}</div>`;
    $$('[data-mode]').forEach(b => { b.onclick = () => { mode = b.dataset.mode; render(); }; });
  }
  const crest = i => `<i class="crest-sm" style="background:linear-gradient(135deg,${T(i).color} 50%,${T(i).alt} 50%)"></i>`;
  const nm = (c, i) => `<span class="${i === c.user ? 'me' : ''}">${crest(i)}${esc(T(i).name)}</span>`;
  function renderSetup() {
    $('#cr-body').innerHTML = `<p class="hint">Manager Career: take charge of a club, chase the board's objective, sign and sell players, train and develop your squad and win promotion or titles.</p>
      <div class="opts"><label>Club<select id="cr-team"></select></label><label>Difficulty<select id="cr-diff"></select></label><label>Match length<select id="cr-dur"></select></label></div>
      <button class="btn primary wide" id="cr-start">Start Career</button>`;
    G.opt($('#cr-team'), DB.teams.map((t, i) => [i, `${t.name} – ${t.league} (OVR ${t.ovr})`]), setup.user);
    G.opt($('#cr-diff'), G.DIFFS, S.settings.difficulty); G.opt($('#cr-dur'), G.DURS.map(d => [d, d + ' minutes']), S.settings.duration);
    $('#cr-team').onchange = e => { setup.user = +e.target.value; };
    $('#cr-start').onclick = () => { S.career = create(setup.user, $('#cr-diff').value, +$('#cr-dur').value); tab = 'hub'; save(); render(); };
  }
  function render() {
    if (!mode) return renderModes();
    if (mode === 'player') return window.FCPlayer.render();
    const c = S.career; if (!c) return renderSetup();
    const tabs = [['hub', 'Overview'], ['squad', 'Squad'], ['transfers', 'Transfers'], ['fixtures', 'Fixtures'], ['table', 'Table'], ['cup', 'Cup'], ['history', 'History'], ['modes', '‹ Modes']];
    const head = `<div class="tr-head"><h3>${crest(c.user)}${esc(T(c.user).name)}</h3><small>Season ${c.season} (${c.year}) · ${DIV[c.div]} · Matchday ${Math.min(c.md + 1, c.mdCount)}/${c.mdCount} · Budget ${money(c.budget)}</small></div>
      <div class="tabs cr-tabs">${tabs.map(([k, l]) => `<button class="tab sm${tab === k ? ' on' : ''}" data-crt="${k}">${l}</button>`).join('')}</div>`;
    $('#cr-body').innerHTML = head + '<div class="cr-pane">' + ({ hub, squad, transfers, fixtures, table: tableHtml, cup: cupHtml, history }[tab])(c) + '</div>';
    bind(c);
  }
  function hub(c) {
    const cup = cupTie(c), f = cup || userFx(c), pos = position(c);
    return `<div class="tr-next"><span class="hint">${cup ? CUP + ' ' + CUP_RND[c.cup.round] : 'Matchday ' + (c.md + 1)} · ${f && f.h === c.user ? 'Home' : 'Away'}</span>${f ? `<div class="tr-fx">${nm(c, f.h)}<b class="vs">vs</b>${nm(c, f.a)}</div>` : ''}
      <div class="row"><button class="btn primary" id="cr-play">Play match</button><button class="btn" id="cr-sim">Simulate</button></div></div>
      <div class="cr-cards"><div><small>Objective</small><b>${esc(c.objective.text)}</b><em class="${pos <= c.objective.target ? 'ok' : 'bad'}">Currently ${ord(pos)}</em></div>
      <div><small>Board confidence</small><b>${c.board}%</b><i class="bar"><i style="width:${c.board}%"></i></i></div>
      <div><small>Team rating</small><b>${teamOvr(c, c.user)}</b><em>${c.formation} · ${c.squad.length} players</em></div>
      <div><small>Titles</small><b>${c.titles.length}</b><em>${c.titles.map(t => esc(t.name) + ' S' + t.season).join(', ') || '–'}</em></div></div>
      <h3 class="sub">News</h3><div class="history">${c.log.slice(0, 10).map(n => `<div class="h"><span>${esc(n.msg)}</span><small>S${n.s}</small></div>`).join('')}</div>
      <div class="row"><button class="btn" id="cr-quit">Retire from career</button></div>`;
  }
  function squad(c) {
    const xi = new Set(D.lineup(avail(c), D.FORMATIONS[c.formation]).map(p => p.id));
    return `<div class="opts"><label>Formation<select id="cr-form"></select></label></div>
      <p class="hint">Starting XI is picked automatically from available players. Toggle <b>Rest</b> to leave a player out. <b>Train</b> gives up to 3 players focused training (faster growth towards potential).</p>
      <div class="cr-scroll"><table class="stats cr-tbl"><tr><th class="l">Player</th><th>Pos</th><th>Age</th><th>OVR</th><th>POT</th><th>Apps</th><th>G</th><th>Contract</th><th></th></tr>
      ${c.squad.slice().sort((a, b) => b.ovr - a.ovr).map(p => `<tr class="${xi.has(p.id) ? 'q' : ''}${p.rest ? ' rest' : ''}"><td class="l">${esc(p.name)}${xi.has(p.id) ? ' <small>XI</small>' : ''}</td><td>${p.pos}</td><td>${p.age}</td><th>${p.ovr}</th><td>${p.potential}</td><td>${p.apps}</td><td>${p.goals}</td>
        <td>${p.contract.years}y · ${money(p.contract.wage)}/w</td><td class="cr-act"><button class="btn sm${p.rest ? ' on' : ''}" data-rest="${p.id}">${p.rest ? 'Rested' : 'Rest'}</button><button class="btn sm${c.focus.includes(p.id) ? ' primary' : ''}" data-train="${p.id}">Train</button>
        <button class="btn sm" data-renew="${p.id}" title="Signing bonus ${money(renewCost(p))}">Renew</button><button class="btn sm" data-sell="${p.id}">Sell ${money(Math.round(value(p) * 0.85 / 1e4) * 1e4)}</button></td></tr>`).join('')}</table></div>`;
  }
  function transfers(c) {
    const list = market(c, mf).slice(0, 40);
    return `<div class="opts"><label>Position<select id="cr-mpos"></select></label><label>Min OVR<select id="cr-mmin"></select></label></div>
      <p class="hint">Budget ${money(c.budget)} · squad ${c.squad.length}/${MAX_SQUAD}. Clubs keep at least ${MIN_CPU} players.</p>
      <div class="cr-scroll"><table class="stats cr-tbl"><tr><th class="l">Player</th><th>Club</th><th>Pos</th><th>Age</th><th>OVR</th><th>POT</th><th></th></tr>
      ${list.map(({ p, i }) => `<tr><td class="l">${esc(p.name)}</td><td>${crest(i)}${T(i).id}</td><td>${p.pos}</td><td>${p.age}</td><th>${p.ovr}</th><td>${p.potential}</td><td><button class="btn sm${value(p) <= c.budget ? ' primary' : ''}" data-buy="${p.id}">Buy ${money(value(p))}</button></td></tr>`).join('') || '<tr><td colspan="7">No players match.</td></tr>'}</table></div>`;
  }
  function fixtures(c) {
    let h = '';
    for (let r = 0; r < c.mdCount; r++) {
      const l = c.fixtures.filter(f => f.md === r);
      h += `<h3 class="sub">Matchday ${r + 1}</h3><div class="tr-list">${l.map(f => `<div class="tr-fx${f.hs != null ? ' done' : ''}">${nm(c, f.h)}${f.hs == null ? '<b class="vs">vs</b>' : `<b>${f.hs} - ${f.as}</b>`}${nm(c, f.a)}</div>`).join('')}</div>`;
    }
    return h;
  }
  function tableHtml(c) {
    const n = c.leagues[c.div].length;
    return `<table class="stats tr-tbl cr-league"><tr><th>#</th><th class="l">${DIV[c.div]}</th><th>P</th><th>W</th><th>D</th><th>L</th><th>GD</th><th>Pts</th></tr>${table(c).map((r, k) =>
      `<tr class="${(c.div === 'C' && k === 0) || (c.div === 'P' && k === 0) ? 'q' : ''}${c.div === 'P' && k === n - 1 ? ' rel' : ''}"><td>${k + 1}</td><td class="l">${nm(c, r.i)}</td><td>${r.p}</td><td>${r.w}</td><td>${r.d}</td><td>${r.l}</td><td>${r.gf - r.ga}</td><th>${r.pts}</th></tr>`).join('')}</table>
      <p class="hint">${c.div === 'P' ? 'Bottom club is relegated to the Coastal League.' : 'Champions are promoted to the Premier Circuit.'} Your objective: ${esc(c.objective.text)}.</p>`;
  }
  function cupHtml(c) {
    const u = c.cup; if (!u) return '<p class="hint">No cup this season.</p>';
    return `<p class="hint">${CUP}: 8 clubs, single-leg ties before league matchdays ${u.at.map(x => x + 1).join(', ')}. Draws go to penalties.${u.winner != null ? ' Winners: <b>' + esc(T(u.winner).name) + '</b>' : ''}</p>` +
      u.rounds.map((r, k) => `<h3 class="sub">${CUP_RND[k]}</h3><div class="tr-list">${r.map(x => `<div class="tr-fx${x.w != null ? ' done' : ''}">${nm(c, x.h)}${x.w == null ? '<b class="vs">vs</b>' : `<b>${x.hs} - ${x.as}${x.pen ? ` <small>(${x.pen[0]}-${x.pen[1]}p)</small>` : ''}</b>`}${nm(c, x.a)}</div>`).join('')}</div>`).join('');
  }
  function history(c) {
    return `<div class="history">${c.seasons.map(s => `<div class="h ${s.met ? 'W' : 'L'}"><em>${ord(s.pos)}</em><span>Season ${s.season} (${s.year}) · ${DIV[s.div]}${s.moved ? ' · ' + s.moved : ''}<br><small>${esc(s.objective)} – ${s.met ? 'met' : 'missed'} · Champions ${esc(T(s.champion).name)}</small></span><small>+${money(s.prize)}</small></div>`).join('') || '<p class="hint">No completed seasons yet.</p>'}</div>`;
  }
  function bind(c) {
    const on = (id, fn) => { const b = $(id); if (b) b.onclick = fn; };
    const act = r => { if (r) G.toast(r); save(); render(); };
    $$('[data-crt]').forEach(b => { b.onclick = () => { if (b.dataset.crt === 'modes') { mode = null; tab = 'hub'; } else tab = b.dataset.crt; render(); }; });
    on('#cr-play', () => play(false)); on('#cr-sim', () => play(true));
    on('#cr-quit', () => { if (confirm('Retire from this career? Progress will be lost.')) { S.career = null; save(); render(); } });
    const form = $('#cr-form'); if (form) { G.opt(form, Object.keys(D.FORMATIONS).map(k => [k, k]), c.formation); form.onchange = e => { c.formation = e.target.value; act(); }; }
    const mp = $('#cr-mpos'); if (mp) {
      G.opt(mp, [['', 'Any'], ['G', 'Goalkeeper'], ['D', 'Defender'], ['M', 'Midfielder'], ['A', 'Attacker']], mf.pos);
      G.opt($('#cr-mmin'), [0, 65, 70, 75, 80].map(v => [v, v ? v + '+' : 'Any']), mf.min);
      mp.onchange = e => { mf.pos = e.target.value; render(); }; $('#cr-mmin').onchange = e => { mf.min = +e.target.value; render(); };
    }
    $$('[data-rest]').forEach(b => { b.onclick = () => { const p = c.squad.find(q => q.id === b.dataset.rest); p.rest = !p.rest; act(); }; });
    $$('[data-train]').forEach(b => { b.onclick = () => act(toggleFocus(c, b.dataset.train)); });
    $$('[data-renew]').forEach(b => { b.onclick = () => act(renew(c, b.dataset.renew)); });
    $$('[data-sell]').forEach(b => { b.onclick = () => { if (confirm('Sell this player?')) act(sell(c, b.dataset.sell)); }; });
    $$('[data-buy]').forEach(b => { b.onclick = () => act(buy(c, b.dataset.buy)); });
  }
  const $$ = s => [...document.querySelectorAll(s)];

  G.renderers.career = render;
  window.FCCareer = { setMode: m => { mode = m; }, cpuTeam, avail, grow, cupTie, cupRound, simScore, money, ord, crest, DIV, CUP, create, newSeason, table, position, playMatchday, endSeason, market, buy, sell, renew, toggleFocus, value, teamOvr, roundRobin, userFx };
})();
