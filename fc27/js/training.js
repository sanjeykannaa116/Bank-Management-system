/* FC 27 – Training ground (drills on the match engine) and Objectives / Achievements screens */
(function () {
  'use strict';
  const G = window.FC27, D = FCData, DB = G.DB, S = G.S, Dr = window.FCDrills, P = window.FCProg, $ = s => document.querySelector(s), esc = G.esc;
  const save = () => window.Save.save();
  const STAR_COINS = 150;
  P.notify = msg => G.toast(msg);
  const TS = () => { if (!S.training || typeof S.training !== 'object') S.training = {}; const t = S.training; t.best = t.best || {}; t.stars = t.stars || {}; t.runs = t.runs || 0; t.team = t.team || 0; t.diff = t.diff || S.settings.difficulty; return t; };
  const starStr = n => '★'.repeat(n) + '☆'.repeat(3 - n);
  let lastResult = null;

  function renderTraining() {
    const t = TS(), teams = DB.teams.map((x, i) => `<option value="${i}"${i === t.team ? ' selected' : ''}>${esc(x.name)} (${x.ovr})</option>`).join('');
    const res = lastResult ? `<div class="tr-next"><b>${esc(lastResult.name)} – ${lastResult.score} ${esc(lastResult.unit)}</b><span class="tn-stars">${starStr(lastResult.stars)}</span>
      <small>${lastResult.best ? 'New personal best! ' : ''}${lastResult.coins ? '+' + lastResult.coins + ' coins for new stars' : 'Best: ' + lastResult.prev}${lastResult.pxp ? ' · Player Career +' + lastResult.pxp + ' XP' : ''}</small>
      <div class="row"><button class="btn primary sm" data-drill="${lastResult.type}">Try again</button></div></div>` : '';
    $('#tn-body').innerHTML = `<div class="tr-head"><h3>Training Ground</h3><small>Drills run on the real match engine. Earn up to 3 stars per drill (${STAR_COINS} coins per new star).</small></div>${res}
      <div class="opts"><label>Your team<select id="tn-team">${teams}</select></label><label>Opposition level<select id="tn-diff"></select></label></div>
      <div class="tn-grid">${Object.keys(Dr.DRILLS).map(k => { const d = Dr.DRILLS[k];
        return `<div class="crow tn-card"><div><b>${esc(d.name)}</b><small>${esc(d.desc)}</small><small>Stars at ${d.tiers.join(' / ')} ${esc(d.unit)} · Best ${t.best[k] != null ? t.best[k] : '–'}</small>
          <span class="tn-stars">${starStr(t.stars[k] || 0)}</span><button class="btn primary sm" data-drill="${k}">Start drill</button></div></div>`; }).join('')}</div>
      <p class="hint">Sessions completed: ${t.runs}. Goalkeeper practice: watch your keeper in the Defending drill (keepers are AI-controlled in FC 27).</p>`;
    G.opt($('#tn-diff'), G.DIFFS, t.diff);
    $('#tn-team').onchange = e => { t.team = +e.target.value; save(); };
    $('#tn-diff').onchange = e => { t.diff = e.target.value; save(); };
  }
  $('#scr-training').addEventListener('click', e => { const b = e.target.closest('[data-drill]'); if (b) start(b.dataset.drill); });

  function start(type) {
    const t = TS(), team = DB.teams[t.team], opp = DB.teams[(t.team + 1) % DB.teams.length], drill = new Dr.Drill(type);
    G.startMatch({ home: team, away: opp, homeStarters: [], formH: '4-3-3', stadium: 0, difficulty: t.diff, duration: 6, watch: false, mode: 'training',
      build: () => Dr.setupMatch(D, team, opp, t.diff, true), drill, onDrill: finish });
  }
  function finish(drill) {
    const t = TS(), k = drill.type, d = drill.d, stars = drill.stars(), prevStars = t.stars[k] || 0, prev = t.best[k];
    const coins = Math.max(0, stars - prevStars) * STAR_COINS;
    t.runs++; if (prev == null || drill.score > prev) t.best[k] = drill.score; if (stars > prevStars) t.stars[k] = stars;
    S.coins += coins; save();
    P.event('drill', { type: k, stars, score: drill.score });
    const pxp = window.FCPlayer ? FCPlayer.drillXp(stars) : 0; if (pxp) save();
    lastResult = { type: k, name: d.name, unit: d.unit, score: drill.score, stars, coins, best: prev != null && drill.score > prev, prev: prev == null ? drill.score : prev, pxp };
    G.go('training');
  }

  /* ---------- objectives & achievements ---------- */
  function objRow(o) {
    const d = P.def(o.id), done = o.p >= d.n;
    return `<div class="crow ob-row${o.claimed ? ' claimed' : ''}"><div><b>${esc(d.text)}</b><div class="ob-bar"><i style="width:${Math.round(o.p / d.n * 100)}%"></i></div>
      <small>${o.p} / ${d.n} · <span class="coin"></span> ${d.coins.toLocaleString()}</small></div>
      ${o.claimed ? '<em>Claimed</em>' : `<button class="btn sm${done ? ' primary' : ''}" data-claim="${o.id}"${done ? '' : ' disabled'}>Claim</button>`}</div>`;
  }
  function renderObjectives() {
    const g = P.refresh(), s = S, L = g.login, ready = P.loginReady();
    const nextStreak = ready ? (L.last === yesterday() ? L.streak + 1 : 1) : L.streak;
    const unlocked = P.ACH.filter(a => g.ach[a.id]).length;
    $('#ob-body').innerHTML = `<div class="tr-head"><h3>Objectives</h3><small>Balance <span class="coin"></span> ${s.coins.toLocaleString()}</small></div>
      <div class="tr-next"><b>Daily login reward</b><small>Streak: ${L.streak} day${L.streak === 1 ? '' : 's'} – rewards grow up to day 7</small>
        <button class="btn${ready ? ' primary' : ''}" id="ob-login"${ready ? '' : ' disabled'}>${ready ? 'Claim ' + P.loginReward(nextStreak).toLocaleString() + ' coins' : 'Come back tomorrow'}</button></div>
      <h3>Daily</h3><div class="tr-list">${g.daily.map(objRow).join('')}</div>
      <h3>Weekly</h3><div class="tr-list">${g.weekly.map(objRow).join('')}</div>
      <h3>Achievements · ${unlocked} / ${P.ACH.length}</h3><div class="ob-ach">${P.ACH.map(a => `<div class="ob-a${g.ach[a.id] ? ' on' : ''}"><b>${esc(a.name)}</b><small>${esc(a.desc)}</small><em>${g.ach[a.id] ? 'Unlocked ' + new Date(g.ach[a.id]).toLocaleDateString() : '+' + a.coins.toLocaleString()}</em></div>`).join('')}</div>`;
    save();
  }
  function yesterday() { const y = P.now(); y.setDate(y.getDate() - 1); return y.getFullYear() + '-' + String(y.getMonth() + 1).padStart(2, '0') + '-' + String(y.getDate()).padStart(2, '0'); }
  $('#scr-objectives').addEventListener('click', e => {
    const c = e.target.closest('[data-claim]');
    if (c) { const n = P.claim(c.dataset.claim); if (n) G.toast('+' + n.toLocaleString() + ' coins'); renderObjectives(); }
    if (e.target.closest('#ob-login')) { const n = P.claimLogin(); if (n) G.toast('Daily reward: +' + n.toLocaleString() + ' coins'); renderObjectives(); }
  });

  G.renderers.training = renderTraining;
  G.renderers.objectives = renderObjectives;
  P.refresh(); P.checkAch(); save();
  window.FCTraining = { start, finish, TS };
})();
