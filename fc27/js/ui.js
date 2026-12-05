/* FC 27 – menus, navigation, input, rendering and match flow */
(function () {
  'use strict';
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const { W, H, GW } = FCEngine, CY = H / 2;
  const D = FCData, DB = D.build(), S = Save.load();
  const DIFFS = [['amateur', 'Amateur'], ['pro', 'Professional'], ['world', 'World Class'], ['legend', 'Legendary']];
  const DURS = [4, 6, 8, 10, 12];
  const DIFF_MULT = { amateur: 0.6, pro: 1, world: 1.4, legend: 1.8 };
  let current = 'loading', match = null, raf = 0, last = 0, paused = false, ko = null, halfShown = false, stadium = D.STADIUMS[0];

  /* ---------- navigation ---------- */
  function go(id) {
    const next = $('#scr-' + id); if (!next) return;
    $$('.screen.active').forEach(e => e.classList.remove('active'));
    next.classList.add('active'); current = id;
    if (renderers[id]) renderers[id]();
    const f = next.querySelector('.btn.primary, .tile, .btn, .back');
    if (f && id !== 'match') f.focus({ preventScroll: true });
  }
  function toast(msg) {
    const t = $('#toast'); t.textContent = msg; t.classList.add('show');
    clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('show'), 2400);
  }
  document.addEventListener('click', e => { const g = e.target.closest('[data-go]'); if (g) go(g.dataset.go); });
  const opt = (sel, list, val) => { sel.innerHTML = list.map(([v, l]) => `<option value="${v}"${String(v) === String(val) ? ' selected' : ''}>${l}</option>`).join(''); };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  /* ---------- main menu ---------- */
  const TILES = [
    { id: 'kickoff', title: 'Kick Off', desc: 'Full 11v11 match vs CPU', big: true },
    { id: 'database', title: 'Player Database', desc: DB.players.length + ' original players' },
    { id: 'profile', title: 'Profile', desc: 'Record & match history' },
    { id: 'settings', title: 'Settings', desc: 'Difficulty, camera, save' },
    { id: 'ut', title: 'Ultimate Team', desc: 'Cards, squads & packs' },
    { id: 'career', title: 'Career Mode', desc: 'Manager or Player career, league & cup' },
    { id: 'tournament', title: 'Tournaments', desc: 'Groups & knockouts' },
    { id: 'shootout', title: 'Penalty Shootout', desc: 'Five kicks, then sudden death' },
    { id: 'training', title: 'Training', desc: 'Shooting, passing, dribbling, crossing, defending & set-piece drills' },
    { id: 'objectives', title: 'Objectives', desc: 'Daily & weekly goals, login reward, achievements' },
    { id: 'market', title: 'Transfer Market', desc: 'Buy & sell players' }
  ];
  $('#tiles').innerHTML = TILES.map(t => `<button class="tile${t.big ? ' big' : ''}${t.locked ? ' locked' : ''}" data-tile="${t.id}">
    <b>${t.title}</b><small>${t.desc}</small>${t.locked ? '<em>Planned</em>' : ''}</button>`).join('');
  $('#tiles').addEventListener('click', e => {
    const t = e.target.closest('[data-tile]'); if (!t) return;
    const tile = TILES.find(x => x.id === t.dataset.tile);
    if (tile.locked) toast(tile.title + ' is planned for a later development session.');
    else if (!$('#scr-' + tile.id) && renderers[tile.id]) renderers[tile.id]();
    else go(tile.id);
  });
  function renderMenu() { $('#coins').textContent = S.coins.toLocaleString(); $('#profile-chip').textContent = S.profile.name; }

  /* ---------- kick off setup ---------- */
  function renderKickoff() {
    if (!ko) ko = { home: 0, away: 1, stadium: 0, difficulty: S.settings.difficulty, duration: S.settings.duration, formation: DB.teams[0].formation, watch: false };
    const card = (sel, t) => {
      const el = $(sel); el.querySelector('.crest').style.background = `linear-gradient(135deg,${t.color} 50%,${t.alt} 50%)`;
      el.querySelector('b').textContent = t.name; el.querySelector('small').textContent = `OVR ${t.ovr} · ${t.formation}`;
    };
    card('#ko-home', DB.teams[ko.home]); card('#ko-away', DB.teams[ko.away]);
    opt($('#ko-stadium'), D.STADIUMS.map((s, i) => [i, s.name]), ko.stadium);
    opt($('#ko-diff'), DIFFS, ko.difficulty);
    opt($('#ko-dur'), DURS.map(d => [d, d + ' minutes']), ko.duration);
    opt($('#ko-form'), Object.keys(D.FORMATIONS).map(f => [f, f]), ko.formation);
    $('#ko-watch').checked = ko.watch;
  }
  $('#scr-kickoff').addEventListener('click', e => {
    const a = e.target.closest('[data-pick]'); if (!a) return;
    const side = a.dataset.pick, other = side === 'home' ? 'away' : 'home', n = DB.teams.length;
    do { ko[side] = (ko[side] + Number(a.dataset.d) + n) % n; } while (ko[side] === ko[other]);
    if (side === 'home') ko.formation = DB.teams[ko.home].formation;
    renderKickoff();
  });
  $('#ko-stadium').onchange = e => { ko.stadium = +e.target.value; };
  $('#ko-diff').onchange = e => { ko.difficulty = e.target.value; };
  $('#ko-dur').onchange = e => { ko.duration = +e.target.value; };
  $('#ko-form').onchange = e => { ko.formation = e.target.value; };
  $('#ko-watch').onchange = e => { ko.watch = e.target.checked; };
  $('#ko-start').onclick = () => {
    const home = DB.teams[ko.home], away = DB.teams[ko.away];
    startMatch({ home, away, homeStarters: D.lineup(home.squad, D.FORMATIONS[ko.formation]), formH: ko.formation, stadium: ko.stadium,
      difficulty: ko.difficulty, duration: ko.duration, watch: ko.watch });
  };

  /* ---------- match flow ---------- */
  // cfg: { home, away, homeStarters, formH, stadium, difficulty, duration, watch, mode, onFinish }
  let lastCfg = null;
  function startMatch(cfg) {
    cfg = cfg || lastCfg; lastCfg = cfg;
    const { home, away } = cfg, fH = D.FORMATIONS[cfg.formH], fA = D.FORMATIONS[away.formation];
    stadium = D.STADIUMS[cfg.stadium] || D.STADIUMS[0];
    match = cfg.build ? cfg.build() : new FCEngine.Match({
      home: Object.assign({}, home, { starters: cfg.homeStarters }),
      away: Object.assign({}, away, { starters: D.lineup(away.squad, fA) }),
      formations: [fH, fA], humanTeam: cfg.watch ? null : 0, lockIdx: cfg.lockIdx, difficulty: cfg.difficulty, halfLength: cfg.duration * 30
    });
    match.meta = Object.assign({}, cfg);
    if (cfg.drill) cfg.drill.setup(match);
    const ko = cfg;
    $('#hud-h').textContent = home.id; $('#hud-a').textContent = away.id;
    $('#hud-hc').style.background = home.color; $('#hud-ac').style.background = away.color;
    $('#touch').style.display = ko.watch ? 'none' : '';
    halfShown = false; paused = false; $$('.overlay').forEach(o => o.classList.remove('show'));
    go('match'); resize();
    if (S.settings.showHelp && !ko.watch) { paused = true; $('#ov-help').classList.add('show'); }
    last = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(loop);
  }

  function loop(ts) {
    if (!match) return;
    const dt = Math.min(0.05, (ts - last) / 1000 || 0); last = ts;
    if (!paused) { readInput(); match.update(dt); if (match.meta.drill) match.meta.drill.step(dt); }
    draw(); hud();
    if (match.state === 'halftime' && !halfShown) { halfShown = true; paused = true; $('#half-stats').innerHTML = miniStats(); $('#ov-half').classList.add('show'); }
    if (match.state === 'fulltime') return finishMatch();
    raf = requestAnimationFrame(loop);
  }
  $('#half-go').onclick = () => { $('#ov-half').classList.remove('show'); match.startSecondHalf(); paused = false; };

  function togglePause(force) {
    if (!match || match.state === 'halftime') return;
    paused = force != null ? force : !paused;
    $('#ov-help').classList.remove('show');
    $('#ov-pause').classList.toggle('show', paused);
    if (paused) $('#pause-stats').innerHTML = miniStats();
  }
  $('#btn-pause').onclick = () => togglePause(true);
  $('#pz-resume').onclick = () => togglePause(false);
  $('#pz-help').onclick = () => { $('#ov-pause').classList.remove('show'); $('#ov-help').classList.add('show'); };
  $('#help-close').onclick = () => { $('#ov-help').classList.remove('show'); paused = false; last = performance.now(); };
  $('#pz-quit').onclick = () => { if (confirm('Quit this match? No rewards will be given.')) { match = null; cancelAnimationFrame(raf); go('menu'); } };

  function poss() { const s = match.stats, t = s[0].poss + s[1].poss || 1; return [Math.round(s[0].poss / t * 100), 100 - Math.round(s[0].poss / t * 100)]; }
  function miniStats() {
    const s = match.stats, p = poss();
    return `<div><span>${p[0]}%</span>Possession<span>${p[1]}%</span></div><div><span>${s[0].shots}</span>Shots<span>${s[1].shots}</span></div><div><span>${s[0].onTarget}</span>On target<span>${s[1].onTarget}</span></div>`;
  }

  function finishMatch() {
    cancelAnimationFrame(raf);
    if (match.meta.drill) { const dm = match.meta; match = null; return dm.onDrill(dm.drill); }
    const m = match, meta = m.meta, s = m.stats, p = poss(), [g0, g1] = m.score;
    let result = null, coins = 0;
    if (!meta.watch) {
      result = g0 > g1 ? 'W' : g0 === g1 ? 'D' : 'L';
      coins = Math.round(((result === 'W' ? 900 : result === 'D' ? 450 : 200) + g0 * 50) * DIFF_MULT[meta.difficulty]);
    }
    if (meta.onFinish) coins += meta.onFinish(result, g0, g1) || 0;
    Save.recordMatch({ date: Date.now(), home: meta.home.name, away: meta.away.name, gf: g0, ga: g1, result, coins, difficulty: meta.difficulty, watch: meta.watch, mode: meta.mode || 'kickoff' });
    $('#post-title').textContent = meta.watch ? 'Full-time' : result === 'W' ? 'Victory!' : result === 'D' ? 'Draw' : 'Defeat';
    $('#post-score').innerHTML = `<span style="--c:${meta.home.color}">${esc(meta.home.name)}</span><b>${g0} - ${g1}</b><span style="--c:${meta.away.color}">${esc(meta.away.name)}</span>`;
    $('#post-scorers').innerHTML = m.scorers.map(g => `<div class="${g.team ? 'r' : 'l'}">⚽ ${esc(g.name)} ${g.min}'${g.assist ? ` <small>(${esc(g.assist)})</small>` : ''}</div>`).join('') || '<div class="none">No goals</div>';
    const pa = i => s[i].passes ? Math.round(s[i].passesOk / s[i].passes * 100) + '%' : '–';
    const rows = [['Possession', p[0] + '%', p[1] + '%'], ['Shots', s[0].shots, s[1].shots], ['On target', s[0].onTarget, s[1].onTarget], ['Pass accuracy', pa(0), pa(1)],
      ['Tackles', s[0].tackles, s[1].tackles], ['Interceptions', s[0].interceptions, s[1].interceptions], ['Fouls', s[0].fouls, s[1].fouls], ['Corners', s[0].corners, s[1].corners], ['Crosses', s[0].crosses || 0, s[1].crosses || 0], ['Headers', s[0].headers || 0, s[1].headers || 0],
      ['Saves', s[0].saves, s[1].saves], ['Offsides', s[0].offsides, s[1].offsides], ['Assists', s[0].assists, s[1].assists], ['Yellow cards', s[0].yellow, s[1].yellow], ['Red cards', s[0].red, s[1].red]];
    $('#post-stats').innerHTML = rows.map(r => `<tr><td>${r[1]}</td><th>${r[0]}</th><td>${r[2]}</td></tr>`).join('');
    $('#post-reward').innerHTML = meta.watch ? 'Exhibition – no rewards' : `<span class="coin"></span> +${coins.toLocaleString()} coins · Balance ${S.coins.toLocaleString()}`;
    $('#post-again').textContent = meta.next ? meta.next.label : 'Rematch';
    match = null; go('post');
  }
  $('#post-again').onclick = () => (lastCfg && lastCfg.next ? lastCfg.next.fn() : startMatch());

  /* ---------- input ---------- */
  const keys = {}, KEYMAP = { KeyS: 'pass', KeyW: 'through', KeyA: 'lob', KeyQ: 'switch', KeyE: 'skill' };
  const touch = { mx: 0, my: 0, sprint: false };
  let shootStart = 0;
  const pressed = k => match && match.input.pressed.add(k);
  function beginShoot() {
    if (!match) return;
    if (match.humanHasBall()) { shootStart = performance.now(); $('#power').classList.add('show'); }
    else pressed('shoot');
  }
  function endShoot(aim) {
    if (!shootStart || !match) return;
    match.input.power = Math.max(0.15, Math.min(1, (performance.now() - shootStart) / 900));
    if (aim) match.input.aim = aim;
    pressed('shoot'); shootStart = 0; $('#power').classList.remove('show');
  }
  document.addEventListener('keydown', e => {
    if (current !== 'match') return menuKeys(e);
    if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault();
    if (e.code === 'Escape' || e.code === 'KeyP') return togglePause();
    keys[e.code] = true;
    if (!match || paused || e.repeat) return;
    if (KEYMAP[e.code]) pressed(KEYMAP[e.code]);
    if (e.code === 'KeyD') beginShoot();
  });
  document.addEventListener('keyup', e => { keys[e.code] = false; if (e.code === 'KeyD') endShoot(); });
  window.addEventListener('blur', () => { for (const k in keys) keys[k] = false; if (current === 'match' && match) togglePause(true); });

  function readInput() {
    if (!match || match.human == null) return;
    const i = match.input;
    i.mx = (keys.ArrowRight ? 1 : 0) - (keys.ArrowLeft ? 1 : 0) + touch.mx;
    i.my = (keys.ArrowDown ? 1 : 0) - (keys.ArrowUp ? 1 : 0) + touch.my;
    i.sprint = !!(keys.ShiftLeft || keys.ShiftRight || touch.sprint);
    i.shield = !!keys.KeyC;
    if (shootStart) $('#power i').style.width = Math.min(100, (performance.now() - shootStart) / 9) + '%';
  }

  function menuKeys(e) {
    if (current === 'title' && (e.code === 'Enter' || e.code === 'Space')) { e.preventDefault(); return go('menu'); }
    if (e.code === 'Escape') { const b = $('.screen.active .back'); if (b) b.click(); return; }
    if (!e.code.startsWith('Arrow') || /INPUT|SELECT/.test(document.activeElement.tagName)) return;
    const items = $$('.screen.active button, .screen.active select, .screen.active input').filter(el => el.offsetParent);
    const i = items.indexOf(document.activeElement), d = e.code === 'ArrowRight' || e.code === 'ArrowDown' ? 1 : -1;
    const n = items[(i + d + items.length) % items.length]; if (n) { e.preventDefault(); n.focus(); }
  }

  // mouse on pitch
  const canvas = $('#pitch'), ctx = canvas.getContext('2d');
  const toWorld = (cx, cy) => { const r = canvas.getBoundingClientRect(); return { x: (cx - r.left - view.ox) / view.s, y: (cy - r.top - view.oy) / view.s }; };
  canvas.addEventListener('mousedown', e => {
    if (!match || paused || match.human == null) return;
    const w = toWorld(e.clientX, e.clientY);
    if (e.button === 0) { if (match.humanHasBall()) match.input.aim = w; pressed('pass'); }
    else if (e.button === 2) beginShoot();
  });
  canvas.addEventListener('mouseup', e => { if (e.button === 2) endShoot(toWorld(e.clientX, e.clientY)); });
  canvas.addEventListener('contextmenu', e => e.preventDefault());

  // touch: joystick + buttons
  const stick = $('#stick'), knob = stick.querySelector('i'); let stickId = null, sc = null;
  stick.addEventListener('pointerdown', e => { stickId = e.pointerId; sc = { x: e.clientX, y: e.clientY }; stick.setPointerCapture(e.pointerId); knob.style.left = (e.offsetX) + 'px'; knob.style.top = (e.offsetY) + 'px'; stick.classList.add('on'); });
  stick.addEventListener('pointermove', e => {
    if (e.pointerId !== stickId) return;
    let dx = e.clientX - sc.x, dy = e.clientY - sc.y; const l = Math.hypot(dx, dy), R = 45;
    if (l > R) { dx *= R / l; dy *= R / l; }
    touch.mx = dx / R; touch.my = dy / R;
    knob.style.transform = `translate(${dx}px,${dy}px)`;
  });
  const stickEnd = e => { if (e.pointerId !== stickId) return; stickId = null; touch.mx = touch.my = 0; knob.style.transform = ''; stick.classList.remove('on'); };
  stick.addEventListener('pointerup', stickEnd); stick.addEventListener('pointercancel', stickEnd);
  $$('.tbtns button').forEach(b => {
    const k = b.dataset.k;
    b.addEventListener('pointerdown', e => { e.preventDefault(); if (k === 'sprint') touch.sprint = true; else if (k === 'shoot') beginShoot(); else pressed(k); });
    const up = () => { if (k === 'sprint') touch.sprint = false; if (k === 'shoot') endShoot(); };
    b.addEventListener('pointerup', up); b.addEventListener('pointerleave', up); b.addEventListener('pointercancel', up);
  });

  /* ---------- rendering ---------- */
  const view = { s: 1, ox: 0, oy: 0 };
  function resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1), w = canvas.clientWidth, h = canvas.clientHeight;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  window.addEventListener('resize', () => { if (current === 'match') resize(); });

  function camera() {
    const w = canvas.clientWidth, h = canvas.clientHeight, m = 5, full = Math.min(w / (W + m * 2), h / (H + m * 2));
    if (S.settings.camera === 'full' || !match) { view.s = full; view.ox = (w - W * full) / 2; view.oy = (h - H * full) / 2; return; }
    const s = Math.max(full, Math.min(w / 62, h / 42)), b = match.ball;
    const fx = (w / 2 - b.x * s), fy = (h / 2 - b.y * s);
    const clampO = (o, size, len) => size >= (len + m * 2) * s ? (size - len * s) / 2 : Math.min(m * s, Math.max(size - (len + m) * s, o));
    const tx = clampO(fx, w, W), ty = clampO(fy, h, H);
    view.s = s; view.ox += (tx - view.ox) * 0.12; view.oy += (ty - view.oy) * 0.12;
    if (!isFinite(view.ox) || Math.abs(view.ox - tx) > w) { view.ox = tx; view.oy = ty; }
  }

  function draw() {
    const w = canvas.clientWidth, h = canvas.clientHeight, m = match; if (!m) return;
    camera();
    ctx.fillStyle = '#10261a'; ctx.fillRect(0, 0, w, h);
    ctx.save(); ctx.translate(view.ox, view.oy); ctx.scale(view.s, view.s);
    const g = stadium.grass;
    ctx.fillStyle = g[1]; ctx.fillRect(-5, -5, W + 10, H + 10);
    for (let i = 0; i < 14; i++) { ctx.fillStyle = i % 2 ? g[0] : g[1]; ctx.fillRect(i * W / 14, 0, W / 14 + 0.02, H); }
    ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 0.14;
    ctx.strokeRect(0, 0, W, H);
    line(W / 2, 0, W / 2, H); circle(W / 2, CY, 9.15); dot(W / 2, CY);
    for (const side of [0, 1]) {
      const x0 = side ? W : 0, d = side ? -1 : 1;
      ctx.strokeRect(Math.min(x0, x0 + d * 16.5), CY - 20.16, 16.5, 40.32);
      ctx.strokeRect(Math.min(x0, x0 + d * 5.5), CY - 9.16, 5.5, 18.32);
      dot(x0 + d * 11, CY);
      ctx.beginPath(); ctx.arc(x0 + d * 11, CY, 9.15, side ? Math.PI - 0.93 : -0.93, side ? Math.PI + 0.93 : 0.93); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,.18)'; ctx.fillRect(side ? W : -2, CY - GW / 2, 2, GW);
      ctx.save(); ctx.lineWidth = 0.25; ctx.strokeStyle = '#fff'; ctx.strokeRect(side ? W : -2, CY - GW / 2, 2, GW); ctx.restore();
    }
    const ps = m.players.filter(p => !p.off).sort((a, b) => a.y - b.y);
    for (const p of ps) { ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(p.x + 0.25, p.y + 0.35, 0.85, 0.55, 0, 0, 7); ctx.fill(); }
    if (m.sel && !m.sel.off) {
      const p = m.sel; ctx.strokeStyle = '#ffe14d'; ctx.lineWidth = 0.22; circle(p.x, p.y, 1.35);
      ctx.fillStyle = '#ffe14d'; ctx.beginPath(); ctx.moveTo(p.x - 0.6, p.y - 2.6); ctx.lineTo(p.x + 0.6, p.y - 2.6); ctx.lineTo(p.x, p.y - 1.8); ctx.fill();
    }
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = 'bold 0.9px system-ui,sans-serif';
    for (const p of ps) {
      const t = m.teams[p.team], gk = p.role === 'GK';
      ctx.save(); ctx.translate(p.x, p.y);
      if (p.slide > 0) { ctx.rotate(Math.atan2(p.fy, p.fx)); ctx.scale(1.4, 0.75); }
      ctx.fillStyle = gk ? t.gk : t.color; ctx.strokeStyle = t.alt; ctx.lineWidth = 0.18;
      ctx.beginPath(); ctx.arc(0, 0, 0.85, 0, 7); ctx.fill(); ctx.stroke();
      ctx.restore();
      ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.beginPath(); ctx.arc(p.x + p.fx * 0.75, p.y + p.fy * 0.75, 0.18, 0, 7); ctx.fill();
      ctx.fillStyle = gk ? '#fff' : t.alt; ctx.fillText(p.num, p.x, p.y + 0.05);
      if (p.yc) { ctx.fillStyle = '#ffd400'; ctx.fillRect(p.x + 0.7, p.y - 1.3, 0.4, 0.55); }
    }
    const b = m.ball;
    ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.arc(b.x + b.z * 0.35, b.y + b.z * 0.35, 0.32, 0, 7); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.strokeStyle = '#222'; ctx.lineWidth = 0.08;
    ctx.beginPath(); ctx.arc(b.x, b.y - b.z * 0.4, 0.34 + b.z * 0.05, 0, 7); ctx.fill(); ctx.stroke();
    ctx.restore();
  }
  function line(a, b, c, d) { ctx.beginPath(); ctx.moveTo(a, b); ctx.lineTo(c, d); ctx.stroke(); }
  function circle(x, y, r) { ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.stroke(); }
  function dot(x, y) { ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.beginPath(); ctx.arc(x, y, 0.25, 0, 7); ctx.fill(); }

  let bannerT = 0, lastDef = null;
  function hud() {
    const m = match; if (!m) return;
    $('#hud-score').textContent = m.score[0] + ' - ' + m.score[1];
    $('#hud-clock').textContent = m.meta.drill ? m.meta.drill.label() : Math.floor(m.clock) + "'" + (m.half === 2 ? ' 2H' : ' 1H');
    if (m.flashQ.length) {
      let txt = m.flashQ.shift();
      if (txt === 'GOAL!' && m.lastGoal) txt = 'GOAL! ' + m.lastGoal.name;
      const bn = $('#banner'); bn.textContent = txt; bn.className = 'banner show' + (txt.startsWith('GOAL') ? ' goal' : '');
      bannerT = performance.now();
    } else if (bannerT && performance.now() - bannerT > 1600) { $('#banner').className = 'banner'; bannerT = 0; }
    if (m.human != null) {
      const def = !m.humanHasBall();
      if (def !== lastDef) {
        lastDef = def;
        $('#tb-pass').textContent = def ? 'TACKLE' : 'PASS'; $('#tb-shoot').textContent = def ? 'SLIDE' : 'SHOOT'; $('#tb-skill').textContent = def ? 'SWITCH' : 'SKILL';
        $('#tb-lob').disabled = def; $('#tb-through').disabled = def;
      }
      $('#sel-name').textContent = m.sel ? m.sel.num + ' · ' + m.sel.name + ' (' + m.sel.role + ')  Stamina ' + Math.round(m.sel.stam * 100) + '%' : '';
    } else $('#sel-name').textContent = 'CPU vs CPU';
  }

  /* ---------- database ---------- */
  let dbTeam = 0;
  function renderDatabase() {
    $('#db-tabs').innerHTML = DB.teams.map((t, i) => `<button class="tab${i === dbTeam ? ' on' : ''}" data-dbt="${i}" style="--c:${t.color}">${t.id}</button>`).join('');
    const t = DB.teams[dbTeam];
    $('#db-table').innerHTML = '<tr><th>#</th><th>Name</th><th>Pos</th><th>OVR</th><th>PAC</th><th>SHO</th><th>PAS</th><th>DRI</th><th>DEF</th><th>PHY</th></tr>' +
      t.squad.map((p, i) => `<tr data-pid="${i}"${i === 11 ? ' class="subline"' : ''}><td>${p.num}</td><td>${esc(p.name)}</td><td>${p.pos}</td><td class="ovr">${p.ovr}</td>` +
        ['pac', 'sho', 'pas', 'dri', 'def', 'phy'].map(k => `<td>${p.attr[k]}</td>`).join('') + '</tr>').join('');
    showPlayer(t.squad[0]);
  }
  function showPlayer(p) {
    const tier = p.ovr >= 75 ? 'gold' : p.ovr >= 65 ? 'silver' : 'bronze';
    $('#db-detail').innerHTML = `<div class="pcard ${tier}"><div class="po">${p.ovr}<small>${p.pos}</small></div><b>${esc(p.name)}</b>
      <div class="pst">${['pac', 'sho', 'pas', 'dri', 'def', 'phy'].map(k => `<span>${p.attr[k]} ${k.toUpperCase()}</span>`).join('')}</div></div>
      <div class="kv"><span>Club</span><b>${esc(p.club)}</b><span>League</span><b>${p.league}</b><span>Nation</span><b>${p.nationality}</b><span>Age</span><b>${p.age}</b>
      <span>Potential</span><b>${p.potential}</b><span>Foot</span><b>${p.foot}</b><span>Weak foot</span><b>${'★'.repeat(p.weakFoot)}</b><span>Skills</span><b>${'★'.repeat(p.skillMoves)}</b>
      <span>Height</span><b>${p.height} cm</b><span>Weight</span><b>${p.weight} kg</b><span>Contract</span><b>${p.contract.years} yrs · ${p.contract.wage.toLocaleString()}/wk</b><span>ID</span><b>${p.id}</b></div>`;
  }
  $('#scr-database').addEventListener('click', e => {
    const t = e.target.closest('[data-dbt]'); if (t) { dbTeam = +t.dataset.dbt; return renderDatabase(); }
    const r = e.target.closest('[data-pid]'); if (r) showPlayer(DB.teams[dbTeam].squad[+r.dataset.pid]);
  });

  /* ---------- profile & settings ---------- */
  function renderProfile() {
    $('#pf-name').value = S.profile.name; const r = S.record;
    $('#pf-kv').innerHTML = `<span>Coins</span><b>${S.coins.toLocaleString()}</b><span>Played</span><b>${r.w + r.d + r.l}</b><span>W / D / L</span><b>${r.w} / ${r.d} / ${r.l}</b><span>Goals</span><b>${r.gf} for · ${r.ga} against</b>`;
    $('#pf-history').innerHTML = S.history.slice(0, 20).map(h => `<div class="h ${h.result || 'x'}"><em>${h.result || 'EXH'}</em><span>${esc(h.home)} <b>${h.gf} - ${h.ga}</b> ${esc(h.away)}</span><small>${new Date(h.date).toLocaleDateString()}${h.coins ? ' · +' + h.coins : ''}</small></div>`).join('') || '<p class="hint">No matches played yet.</p>';
  }
  $('#pf-name').addEventListener('change', e => { S.profile.name = e.target.value.trim().slice(0, 20) || 'Manager'; Save.save(); renderProfile(); });

  function renderSettings() {
    opt($('#st-diff'), DIFFS, S.settings.difficulty);
    opt($('#st-dur'), DURS.map(d => [d, d + ' minutes']), S.settings.duration);
    $('#st-cam').value = S.settings.camera; $('#st-help').checked = S.settings.showHelp;
    $('#st-note').textContent = Save.available ? 'Progress is saved in this browser automatically.' : 'Storage is unavailable – progress will not persist.';
  }
  const setS = (k, v) => { S.settings[k] = v; Save.save(); ko = null; };
  $('#st-diff').onchange = e => setS('difficulty', e.target.value);
  $('#st-dur').onchange = e => setS('duration', +e.target.value);
  $('#st-cam').onchange = e => setS('camera', e.target.value);
  $('#st-help').onchange = e => setS('showHelp', e.target.checked);
  $('#st-reset').onclick = () => { if (confirm('Delete all coins, records and history?')) { Save.reset(); Object.assign(S, Save.data); location.reload(); } };

  const renderers = { menu: renderMenu, kickoff: renderKickoff, database: renderDatabase, profile: renderProfile, settings: renderSettings };

  /* ---------- boot ---------- */
  $('#scr-title').addEventListener('click', e => { if (!e.target.closest('button')) go('menu'); });
  let pct = 0;
  const boot = setInterval(() => {
    pct += 20; $('#loadfill').style.width = pct + '%';
    if (pct >= 100) { clearInterval(boot); if (Save.recovered) toast('Save restored from backup.'); go('title'); }
  }, 120);
  window.FC27 = { go, toast, esc, startMatch, renderers, opt, DIFFS, DURS, DIFF_MULT, get ko() { return ko; }, get match() { return match; }, DB, S };
})();
