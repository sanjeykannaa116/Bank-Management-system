/* FC 27 – Player Career: create a player, earn selection, control only him in matches, ratings, growth, transfer offers */
(function () {
  'use strict';
  const G = window.FC27, D = FCData, DB = G.DB, S = G.S, CR = window.FCCareer, $ = s => document.querySelector(s), esc = G.esc;
  const $$ = s => [...document.querySelectorAll(s)], save = () => window.Save.save(), T = i => DB.teams[i];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const POS = ['ST', 'LW', 'RW', 'CAM', 'CM', 'CDM', 'LM', 'RM', 'LB', 'RB', 'CB'];
  const ATTR = [['pac', 'Pace'], ['sho', 'Shooting'], ['pas', 'Passing'], ['dri', 'Dribbling'], ['def', 'Defending'], ['phy', 'Physical']];
  const GOAL_P = { A: 0.34, M: 0.16, D: 0.05 }, AST_P = { A: 0.2, M: 0.24, D: 0.08 };

  function makeMe(name, pos, nation) {
    const ovr = 62, w = D.ROLE_W[pos], attr = {};
    for (const k in w) attr[k] = clamp(Math.round(ovr * w[k]), 25, 99);
    return { id: 'ME-01', me: true, name, age: 18, nationality: nation, pos, ovr, attr, potential: 90, foot: 'Right', weakFoot: 3, skillMoves: 3,
      height: 180, weight: 74, contract: { years: 3, wage: 2500 }, num: 27, xp: 0, apps: 0, goals: 0, rest: false };
  }
  function create(name, pos, nation, club, diff, dur) {
    const c = CR.create(club, diff, dur), me = makeMe(name, pos, nation);
    c.squad.push(me);
    c.log.length = 0; c.log.push({ s: 1, md: 0, msg: `${name} signs a first professional contract with ${T(club).name}.` });
    return { c, st: blank(), seasons: [], form: [], drill: 'sho', tp: 0, offer: null };
  }
  const blank = () => ({ apps: 0, goals: 0, assists: 0, rsum: 0, bench: 0, subs: 0 });
  const SUB_P = 0.45, mdKey = c => c.season * 100 + c.md;
  const meOf = p => p.c.squad.find(q => q.me);

  /* ---------- selection: the manager picks the best XI; you get in if within 4 OVR of the weakest player in your position group ---------- */
  function selection(p) {
    const c = p.c, me = meOf(p), xi = D.lineup(CR.avail(c), D.FORMATIONS[c.formation]);
    let k = xi.indexOf(me);
    if (k < 0) {
      const g = D.GROUP[me.pos], slots = xi.map((q, i) => i).filter(i => D.GROUP[D.FORMATIONS[c.formation][i][0]] === g && xi[i].pos !== 'GK');
      const weakest = slots.sort((a, b) => xi[a].ovr - xi[b].ovr)[0];
      if (weakest != null && me.ovr >= xi[weakest].ovr - 4) { xi[weakest] = me; k = weakest; }
    }
    return { xi, k };
  }
  function rate(goals, assists, res, extra) {
    return Math.round(clamp(6 + goals * 1.1 + assists * 0.7 + (res === 'W' ? 0.5 : res === 'L' ? -0.4 : 0) + extra, 3, 10) * 10) / 10;
  }
  function growMe(p, me, xp) {
    me.xp += Math.max(0, xp);
    while (me.xp >= 100 && me.ovr < me.potential) { me.xp -= 100; CR.grow(me, 1); news(p, `${me.name} improved to ${me.ovr} OVR!`); }
  }
  const news = (p, msg) => { p.c.log.unshift({ s: p.c.season, md: p.c.md, msg }); if (p.c.log.length > 40) p.c.log.length = 40; };

  /* ---------- matchday resolution (shared by played and simulated matches) ---------- */
  function afterMatch(p, played, goals, assists, rating, cup) {
    const me = meOf(p), st = p.st;
    if (cup) st.cup = (st.cup || 0) + (played ? 1 : 0);
    if (played) { st.apps++; st.goals += goals; st.assists += assists; st.rsum += rating; p.form.unshift(rating); p.form.length = Math.min(p.form.length, 5); growMe(p, me, (rating - 5.5) * 14); }
    else { st.bench++; growMe(p, me, 4); }
    p.tp += 0.5; // weekly drill: +1 to the chosen attribute every two matchdays
    if (p.tp >= 1) { p.tp -= 1; me.attr[p.drill] = clamp(me.attr[p.drill] + 1, 25, 99); }
  }
  function endSeasonCheck(p, season) {
    if (p.c.season === season) return;
    const st = p.st, me = meOf(p), avg = st.apps ? st.rsum / st.apps : 0;
    p.seasons.unshift({ season, club: T(p.c.user).name, apps: st.apps, goals: st.goals, assists: st.assists, avg: Math.round(avg * 10) / 10, ovr: me.ovr });
    p.st = blank(); p.form = [];
    const ct = me.contract; if (ct.years > 10) ct.years = 3; // saves from before contracts
    ct.years--;
    if (ct.years <= 0) { ct.years = (p.talks && p.talks.years) || 2; if (p.talks) ct.wage = p.talks.wage; p.talks = null; news(p, `Contract expired – ${me.name} re-signed for ${ct.years} years at ${CR.money(ct.wage)}/w.`); }
    else if (ct.years <= 1 && !p.talks) { p.talks = { wage: Math.max(ct.wage, Math.round(me.ovr * me.ovr * 3.5 / 100) * 100), years: 3, asked: false }; news(p, `${T(p.c.user).name} open contract talks.`); }
    const cur = T(p.c.user).ovr, better = DB.teams.map((t, i) => i).filter(i => i !== p.c.user && T(i).ovr > cur && T(i).ovr <= me.ovr + 14);
    if (st.apps >= 3 && avg >= 6.8 && better.length) {
      const club = better[Math.floor(Math.random() * better.length)];
      p.offer = { club, wage: Math.round(me.ovr * me.ovr * 4.5 / 100) * 100 };
      news(p, `Transfer offer from ${T(club).name}!`);
    }
  }
  function sim(p) {
    const c = p.c, season = c.season, { k } = selection(p), cup = CR.cupTie(c), f = cup || CR.userFx(c), me = meOf(p);
    if (cup) CR.cupRound(c, null); else CR.playMatchday(c, null);
    const sub = k < 0 && f && Math.random() < SUB_P, share = sub ? 0.35 : 1; // substitutes play roughly the last half hour
    if ((k >= 0 || sub) && f) {
      const us = f.h === c.user ? f.hs : f.as, them = f.h === c.user ? f.as : f.hs, g = D.GROUP[me.pos];
      let goals = 0, assists = 0;
      for (let i = 0; i < us; i++) { const r = Math.random() / share; if (r < GOAL_P[g] * (me.attr.sho / 70)) goals++; else if (r < (GOAL_P[g] + AST_P[g]) * (me.attr.pas / 70)) assists++; }
      const r = rate(goals, assists, us > them ? 'W' : us < them ? 'L' : 'D', (Math.random() - 0.5) * 1.2 - (sub ? 0.3 : 0));
      if (sub) { p.st.subs++; news(p, `Came off the bench${goals ? ` and scored ${goals}` : ''} · rating ${r.toFixed(1)}`); }
      afterMatch(p, true, goals, assists, r, cup);
    } else afterMatch(p, false, 0, 0, 0, cup);
    endSeasonCheck(p, season);
  }
  function play() {
    const p = S.pcareer, c = p.c, cup = CR.cupTie(c), f = cup || CR.userFx(c); if (!f) return;
    const { xi, k } = selection(p); if (k < 0) return G.toast('You are not in the starting XI this week.');
    const opp = f.h === c.user ? f.a : f.h, home = Object.assign({}, T(c.user), { squad: CR.avail(c) }), me = meOf(p), season = c.season;
    G.startMatch({
      home, away: CR.cpuTeam(c, opp), homeStarters: xi, formH: c.formation, lockIdx: k, stadium: c.stadium, difficulty: c.difficulty, duration: c.duration, watch: false, mode: 'pcareer',
      onFinish(result, g0, g1) {
        const m = G.match, sc = m ? m.scorers.filter(g => g.team === 0) : [];
        const goals = sc.filter(g => g.name === me.name).length, assists = sc.filter(g => g.assist === me.name).length;
        const r = rate(goals, assists, result, 0);
        if (cup) CR.cupRound(c, [g0, g1]); else CR.playMatchday(c, [g0, g1], new Set(xi.map(q => q.id)), sc.map(g => g.name));
        afterMatch(p, true, goals, assists, r, cup); news(p, `Match rating ${r.toFixed(1)}${goals ? ` · ${goals} goal${goals > 1 ? 's' : ''}` : ''}${assists ? ` · ${assists} assist${assists > 1 ? 's' : ''}` : ''}`);
        endSeasonCheck(p, season); save(); return Math.round(r * 40);
      },
      next: { label: 'Career hub', fn: () => G.go('career') }
    });
  }
  function accept(p) {
    const o = p.offer, c = p.c, me = meOf(p); if (!o) return;
    c.user = o.club; c.bought = []; c.focus = []; c.formation = T(o.club).formation; c.stadium = o.club % D.STADIUMS.length;
    c.squad = JSON.parse(JSON.stringify(T(o.club).squad)).map(q => Object.assign(q, { xp: 0, apps: 0, goals: 0, rest: false })).concat([me]);
    me.contract.wage = o.wage; me.contract.years = 3; p.talks = null; c.div = c.leagues.P.includes(c.user) ? 'P' : 'C';
    CR.newSeason(c); p.offer = null; news(p, `${me.name} joins ${T(o.club).name}!`);
  }

  function talk(p, demand) {
    const t = p.talks, me = meOf(p); if (!t) return;
    if (demand) {
      if (t.asked) return; t.asked = true;
      const st = p.st, avg = st.apps ? st.rsum / st.apps : 6.3, form = p.seasons[0] ? p.seasons[0].avg : avg;
      if (Math.random() < clamp(0.25 + (Math.max(avg, form) - 6.3) * 0.5, 0.1, 0.9)) { t.wage = Math.round(t.wage * 1.2 / 100) * 100; news(p, `The club improved its offer to ${CR.money(t.wage)}/w.`); }
      else news(p, 'The club refused to improve its offer.');
      return;
    }
    me.contract.wage = t.wage; me.contract.years = t.years; p.talks = null; news(p, `${me.name} signs a new ${t.years}-year contract (${CR.money(me.contract.wage)}/w).`);
  }
  // Training Ground drills give Player Career XP once per matchday (stars × 10)
  function drillXp(stars) {
    const p = S.pcareer; if (!p || !stars) return 0;
    if (p.dmd === mdKey(p.c)) return 0;
    p.dmd = mdKey(p.c); const xp = stars * 10; growMe(p, meOf(p), xp); news(p, `Training drill: +${xp} XP.`); return xp;
  }

  /* ---------- rendering ---------- */
  let tab = 'hub', setup = { name: 'A. Newcomer', pos: 'ST', nation: D.NATIONS[0], club: 11 };
  function renderSetup() {
    $('#cr-body').innerHTML = `<p class="hint">Player Career: create a young player, impress in training and matches to win a place in the XI, and earn a move to a bigger club. In matches you control only your player.</p>
      <div class="opts"><label>Name<input id="pc-name" maxlength="18" value="${esc(setup.name)}"></label><label>Position<select id="pc-pos"></select></label><label>Nation<select id="pc-nat"></select></label>
      <label>Club<select id="pc-club"></select></label><label>Difficulty<select id="pc-diff"></select></label><label>Match length<select id="pc-dur"></select></label></div>
      <div class="row"><button class="btn primary" id="pc-start">Start Player Career</button><button class="btn" id="pc-modes">‹ Modes</button></div>`;
    G.opt($('#pc-pos'), POS.map(x => [x, x]), setup.pos); G.opt($('#pc-nat'), D.NATIONS.map(x => [x, x]), setup.nation);
    G.opt($('#pc-club'), DB.teams.map((t, i) => [i, `${t.name} (OVR ${t.ovr})`]), setup.club);
    G.opt($('#pc-diff'), G.DIFFS, S.settings.difficulty); G.opt($('#pc-dur'), G.DURS.map(d => [d, d + ' minutes']), S.settings.duration);
    $('#pc-modes').onclick = () => { CR.setMode(null); G.renderers.career(); };
    $('#pc-start').onclick = () => {
      setup = { name: $('#pc-name').value.trim() || 'A. Newcomer', pos: $('#pc-pos').value, nation: $('#pc-nat').value, club: +$('#pc-club').value };
      S.pcareer = create(setup.name, setup.pos, setup.nation, setup.club, $('#pc-diff').value, +$('#pc-dur').value); tab = 'hub'; save(); render();
    };
  }
  function render() {
    const p = S.pcareer; if (!p) return renderSetup();
    const c = p.c, me = meOf(p), tabs = [['hub', 'Overview'], ['attr', 'Attributes'], ['table', 'Table'], ['history', 'History'], ['modes', '‹ Modes']];
    $('#cr-body').innerHTML = `<div class="tr-head"><h3>${CR.crest(c.user)}${esc(me.name)} <small>${me.pos} · ${me.ovr} OVR</small></h3><small>${esc(T(c.user).name)} · Season ${c.season} (${c.year}) · ${CR.DIV[c.div]} · Matchday ${Math.min(c.md + 1, c.mdCount)}/${c.mdCount} · Age ${me.age}</small></div>
      <div class="tabs cr-tabs">${tabs.map(([k, l]) => `<button class="tab sm${tab === k ? ' on' : ''}" data-pct="${k}">${l}</button>`).join('')}</div><div class="cr-pane">${{ hub, attr, table: tbl, history }[tab](p, c, me)}</div>`;
    bind(p);
  }
  function hub(p, c, me) {
    const cup = CR.cupTie(c), f = cup || CR.userFx(c), { k } = selection(p), st = p.st, avg = st.apps ? (st.rsum / st.apps).toFixed(1) : '–', nm = i => `<span class="${i === c.user ? 'me' : ''}">${CR.crest(i)}${esc(T(i).name)}</span>`;
    const offer = p.offer ? `<div class="tr-next pc-offer"><b>Transfer offer: ${esc(T(p.offer.club).name)}</b><span class="hint">${CR.DIV[c.leagues.P.includes(p.offer.club) ? 'P' : 'C']} · OVR ${T(p.offer.club).ovr} · wage ${CR.money(p.offer.wage)}/w</span>
      <div class="row"><button class="btn primary" id="pc-accept">Accept</button><button class="btn" id="pc-decline">Decline</button></div></div>` : '';
    const tk = p.talks, talks = tk ? `<div class="tr-next pc-offer"><b>Contract talks</b><span class="hint">${tk.years} years · ${CR.money(tk.wage)}/w (current ${CR.money(me.contract.wage)}/w, ${me.contract.years} yr left)</span>
      <div class="row"><button class="btn primary" id="pc-sign">Sign</button>${tk.asked ? '' : '<button class="btn" id="pc-demand">Ask for more</button>'}</div></div>` : '';
    return offer + talks + `<div class="tr-next"><span class="hint">${cup ? CR.CUP + ' tie' : 'Matchday ' + (c.md + 1)} · ${f && f.h === c.user ? 'Home' : 'Away'} · ${k >= 0 ? '<b class="ok">Starting XI</b>' : '<b class="bad">On the bench</b>'}</span>${f ? `<div class="tr-fx">${nm(f.h)}<b class="vs">vs</b>${nm(f.a)}</div>` : ''}
      <div class="row">${k >= 0 ? '<button class="btn primary" id="pc-play">Play match</button>' : ''}<button class="btn" id="pc-sim">${k >= 0 ? 'Simulate' : 'On the bench (simulate, may come on)'}</button></div></div>
      <div class="cr-cards"><div><small>Overall / potential</small><b>${me.ovr} / ${me.potential}</b><i class="bar"><i style="width:${Math.round(me.xp)}%"></i></i></div>
      <div><small>Season</small><b>${st.apps} apps</b><em>${st.goals} G · ${st.assists} A · ${st.subs || 0} sub · ${st.bench} unused</em></div>
      <div><small>Avg rating</small><b>${avg}</b><em>Form ${p.form.map(r => r.toFixed(1)).join(' ') || '–'}</em></div>
      <div><small>League</small><b>${CR.ord(CR.position(c))}</b><em>${c.cup && c.cup.winner == null ? CR.CUP + ' in progress' : c.cup ? CR.CUP + ': ' + esc(T(c.cup.winner).name) : ''}</em></div></div>
      <h3 class="sub">News</h3><div class="history">${c.log.slice(0, 10).map(n => `<div class="h"><span>${esc(n.msg)}</span><small>S${n.s}</small></div>`).join('')}</div>
      <div class="row"><button class="btn" id="pc-quit">Retire player</button></div>`;
  }
  function attr(p, c, me) {
    return `<p class="hint">Pick a weekly drill: every two matchdays it adds +1 to that attribute. Match ratings above 5.5 earn XP towards your next OVR point. Training Ground drills give stars × 10 XP once per matchday${p.dmd === mdKey(c) ? ' (used this matchday)' : ''}.</p>
      <div class="row"><button class="btn sm" id="pc-train">Go to Training Ground</button></div>
      <div class="pc-attr">${ATTR.map(([k, l]) => `<div><span>${l}</span><i class="bar"><i style="width:${me.attr[k]}%"></i></i><b>${me.attr[k]}</b><button class="btn sm${p.drill === k ? ' primary' : ''}" data-drill="${k}">${p.drill === k ? 'Training' : 'Train'}</button></div>`).join('')}</div>
      <p class="hint">Career: ${p.seasons.reduce((a, s) => a + s.apps, p.st.apps)} apps · ${p.seasons.reduce((a, s) => a + s.goals, p.st.goals)} goals · ${p.seasons.reduce((a, s) => a + s.assists, p.st.assists)} assists</p>`;
  }
  function tbl(p, c) {
    return `<table class="stats tr-tbl cr-league"><tr><th>#</th><th class="l">${CR.DIV[c.div]}</th><th>P</th><th>W</th><th>D</th><th>L</th><th>GD</th><th>Pts</th></tr>${CR.table(c).map((r, k) =>
      `<tr><td>${k + 1}</td><td class="l"><span class="${r.i === c.user ? 'me' : ''}">${CR.crest(r.i)}${esc(T(r.i).name)}</span></td><td>${r.p}</td><td>${r.w}</td><td>${r.d}</td><td>${r.l}</td><td>${r.gf - r.ga}</td><th>${r.pts}</th></tr>`).join('')}</table>`;
  }
  function history(p) {
    return `<div class="history">${p.seasons.map(s => `<div class="h"><em>S${s.season}</em><span>${esc(s.club)} · ${s.apps} apps · ${s.goals} G · ${s.assists} A<br><small>Avg rating ${s.avg || '–'} · ${s.ovr} OVR</small></span></div>`).join('') || '<p class="hint">No completed seasons yet.</p>'}</div>`;
  }
  function bind(p) {
    const on = (id, fn) => { const b = $(id); if (b) b.onclick = fn; }, redo = () => { save(); render(); };
    $$('[data-pct]').forEach(b => { b.onclick = () => { if (b.dataset.pct === 'modes') { CR.setMode(null); tab = 'hub'; G.renderers.career(); } else { tab = b.dataset.pct; render(); } }; });
    on('#pc-play', play); on('#pc-sim', () => { sim(p); redo(); });
    on('#pc-sign', () => { talk(p, false); redo(); }); on('#pc-demand', () => { talk(p, true); redo(); }); on('#pc-train', () => G.go('training'));
    on('#pc-accept', () => { accept(p); redo(); }); on('#pc-decline', () => { p.offer = null; redo(); });
    on('#pc-quit', () => { if (confirm('Retire this player? Progress will be lost.')) { S.pcareer = null; redo(); } });
    $$('[data-drill]').forEach(b => { b.onclick = () => { p.drill = b.dataset.drill; redo(); }; });
  }

  window.FCPlayer = { render, create, selection, sim, accept, rate, meOf, talk, drillXp };
})();
