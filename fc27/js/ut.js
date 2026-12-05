/* FC 27 – Ultimate Team: cards, club, squad builder, chemistry, packs, UT matches */
(function () {
  'use strict';
  const G = window.FC27, D = FCData, DB = G.DB, S = G.S, $ = s => document.querySelector(s), esc = G.esc;
  const byId = new Map(DB.players.map(p => [p.id, p]));
  const KEYS = ['pac', 'sho', 'pas', 'dri', 'def', 'phy'];
  const SUBS = 7;

  /* ---------- cards ---------- */
  const hash = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
  const tier = p => p.ovr >= 75 ? 'gold' : p.ovr >= 65 ? 'silver' : 'bronze';
  const rare = p => hash(p.id) % 3 === 0;
  const SPM = { totw: 2.2, legend: 4 };
  const value = p => Math.round((p.ovr >= 80 ? 120 : p.ovr >= 75 ? 60 : p.ovr >= 65 ? 25 : 10) * (rare(p) ? 1.6 : 1) * (SPM[p.special] || 1) * Math.max(1, p.ovr - 55) / 30) * 10;

  /* ---------- special cards: Team of the Week + Legends ---------- */
  const DAY = 864e5, EPOCH = Date.UTC(2026, 11, 7);
  const weekNo = (t = Date.now()) => Math.max(1, Math.floor((t - EPOCH) / (7 * DAY)) + 2);
  const clampA = v => Math.max(25, Math.min(99, v));
  function totwCard(base, wk) {
    const attr = {}; KEYS.forEach(k => { attr[k] = clampA(base.attr[k] + 4); });
    return Object.assign({}, base, { id: 'TW' + wk + '-' + base.id, baseId: base.id, ovr: Math.min(99, base.ovr + 4), attr, special: 'totw', week: wk });
  }
  function ensure(id) {
    if (byId.has(id)) return true;
    const m = /^TW(\d+)-(.+)$/.exec(id || ''), base = m && byId.get(m[2]);
    if (!base || base.special) return false;
    byId.set(id, totwCard(base, +m[1])); return true;
  }
  function totwIds(wk) {
    const pool = DB.players.filter(p => p.ovr >= 66).sort((a, b) => hash(a.id + 'w' + wk) - hash(b.id + 'w' + wk)), need = { G: 1, D: 4, M: 3, A: 3 }, out = [];
    for (const p of pool) { const g = D.GROUP[p.pos]; if (need[g] > 0) { need[g]--; out.push('TW' + wk + '-' + p.id); } }
    out.forEach(ensure); return out;
  }
  const LEGENDS = [['Aldo Ferreira', 'ST', 91, 'Castria'], ['Benedikt Strand', 'CB', 89, 'Estmark'], ['Cyrus Okonkwo', 'CM', 90, 'Galdor'], ['Davi Lemos', 'LW', 92, 'Hesperia'],
    ['Emil Varga', 'GK', 89, 'Iskar'], ['Felix Morandi', 'CAM', 91, 'Ferrona'], ['Gustav Ilves', 'RB', 87, 'Jorvia'], ['Hector Quiroga', 'CDM', 88, 'Avalon'],
    ['Ivo Brennan', 'RW', 89, 'Borelia'], ['Jules Achterberg', 'ST', 90, 'Duvania']];
  const legends = LEGENDS.map(([name, pos, ovr, nat], i) => {
    const w = D.ROLE_W[pos], attr = {}, h = hash(name);
    KEYS.forEach((k, j) => { attr[k] = clampA(Math.round(ovr * w[k] + ((h >> (j * 3)) % 7) - 3)); });
    return { id: 'LEG-' + String(i + 1).padStart(2, '0'), name, age: 36 + (h % 8), nationality: nat, club: 'Icons XI', clubId: 'ICN', league: 'Legends', pos, ovr, attr,
      potential: ovr, foot: h % 4 ? 'Right' : 'Left', weakFoot: 3 + (h % 3), skillMoves: 3 + ((h >> 4) % 3), height: 172 + (h % 20), weight: 70 + (h % 14), contract: { years: 1, wage: 0 }, special: 'legend' };
  });
  legends.forEach(p => byId.set(p.id, p));
  const allCards = () => DB.players.concat(totwIds(weekNo()).map(id => byId.get(id)), legends);

  function cardHTML(p, extra) {
    if (!p) return `<div class="ucard empty ${extra || ''}"><span>+</span></div>`;
    return `<div class="ucard ${tier(p)}${rare(p) ? ' rare' : ''}${p.special ? ' sp-' + p.special : ''} ${extra || ''}"><i>${p.ovr}</i><em>${p.pos}</em>${p.special ? `<q>${p.special === 'totw' ? 'TOTW' : 'ICON'}</q>` : ''}<b>${esc(p.name)}</b>` +
      `<small>${p.clubId} · ${esc(p.nationality)}</small><div class="us">${KEYS.map(k => `<span>${p.attr[k]}<u>${k}</u></span>`).join('')}</div></div>`;
  }

  /* ---------- club state ---------- */
  const U = () => S.ut;
  function sanitize() {
    const u = U(), mk = u.market;
    u.club = [...new Set(u.club.filter(ensure))];
    mk.listings = mk.listings.filter(l => u.club.includes(l.id));
    const listed = new Set(mk.listings.map(l => l.id));
    const own = new Set(u.club), used = new Set();
    const fix = id => (id && own.has(id) && !listed.has(id) && !used.has(id) ? (used.add(id), id) : null);
    if (!D.FORMATIONS[u.formation]) u.formation = '4-3-3';
    u.xi = Array.from({ length: 11 }, (_, i) => fix(u.xi[i]));
    u.subs = Array.from({ length: SUBS }, (_, i) => fix(u.subs[i]));
  }
  function grantStarter() {
    const u = U(), seed = hash(S.profile.name + S.profile.created);
    const pool = DB.players.filter(p => p.ovr < 76).sort((a, b) => (hash(a.id + seed) % 997) - (hash(b.id + seed) % 997));
    const need = { G: 2, D: 7, M: 7, A: 5 }, out = [];
    for (const p of pool) { const g = D.GROUP[p.pos]; if (need[g] > 0) { need[g]--; out.push(p.id); } }
    u.club = out; u.started = true; autoBuild(); G.toast('Welcome to Ultimate Team! 21 starter cards added to your club.');
  }
  function autoBuild() {
    const u = U(), listed = new Set(u.market.listings.map(l => l.id)), cards = u.club.filter(id => !listed.has(id) && ensure(id)).map(id => byId.get(id));
    const xi = D.lineup(cards, D.FORMATIONS[u.formation]);
    u.xi = xi.map(p => p ? p.id : null);
    const rest = cards.filter(p => !xi.includes(p)).sort((a, b) => b.ovr - a.ovr);
    u.subs = Array.from({ length: SUBS }, (_, i) => rest[i] ? rest[i].id : null);
    window.Save.save();
  }

  /* ---------- chemistry & rating ---------- */
  function posFit(p, role) {
    if (p.pos === role) return 2;
    if (p.pos === 'GK' || role === 'GK') return -1;
    return D.GROUP[p.pos] === D.GROUP[role] ? 1 : 0;
  }
  function chemistry(formation, ids) {
    const form = D.FORMATIONS[formation], ps = ids.map(id => (id ? byId.get(id) : null));
    const cnt = (k, v) => ps.filter(p => p && p[k] === v).length;
    const per = ps.map((p, i) => {
      if (!p) return 0;
      const fit = posFit(p, form[i][0]);
      if (fit <= 0) return 0;
      const c = cnt('clubId', p.clubId), n = cnt('nationality', p.nationality);
      let pts = (p.special === 'legend' ? 2 : 0) + (c >= 2 ? 1 : 0) + (c >= 4 ? 1 : 0) + (n >= 2 ? 1 : 0) + (n >= 5 ? 1 : 0) + (cnt('league', p.league) >= 8 ? 1 : 0);
      if (fit === 1) pts -= 1;
      return Math.max(0, Math.min(3, pts));
    });
    return { per, total: per.reduce((a, b) => a + b, 0) };
  }
  function rating(ids) {
    const ps = ids.filter(Boolean).map(id => byId.get(id));
    return ps.length ? Math.round(ps.reduce((a, p) => a + p.ovr, 0) / 11) : 0;
  }

  /* ---------- squad screen ---------- */
  let tab = 'squad', pick = null, clubSort = 'ovr', clubFilter = 'all';
  const slotId = sl => (sl.k === 'xi' ? U().xi[sl.i] : sl.k === 'subs' ? U().subs[sl.i] : sl.id);
  function render() {
    if (!U().started) grantStarter();
    sanitize();
    $('#ut-coins').textContent = S.coins.toLocaleString();
    document.querySelectorAll('#ut-tabs [data-ut]').forEach(b => b.classList.toggle('on', b.dataset.ut === tab));
    document.querySelectorAll('.ut-pane').forEach(p => p.classList.toggle('active', p.id === 'ut-' + tab));
    if (tab === 'squad') renderSquad(); else if (tab === 'club') renderClub(); else if (tab === 'market') renderMarket(); else renderPacks();
  }
  function renderSquad() {
    const u = U(), form = D.FORMATIONS[u.formation], ch = chemistry(u.formation, u.xi);
    $('#ut-form').innerHTML = Object.keys(D.FORMATIONS).map(f => `<option${f === u.formation ? ' selected' : ''}>${f}</option>`).join('');
    $('#ut-rating').textContent = rating(u.xi);
    $('#ut-chem').textContent = ch.total + ' / 33';
    $('#ut-chembar').style.width = (ch.total / 33 * 100) + '%';
    const isPick = (k, i) => pick && pick.k === k && pick.i === i ? ' picked' : '';
    $('#ut-pitch').innerHTML = form.map(([role, d, l], i) => {
      const p = u.xi[i] ? byId.get(u.xi[i]) : null, fit = p ? posFit(p, role) : 2;
      return `<button class="uslot${isPick('xi', i)}${fit <= 0 ? ' bad' : ''}" data-slot="xi" data-i="${i}" style="left:${l * 100}%;bottom:${d / 0.7 * 84 + 2}%">` +
        `${cardHTML(p, 'mini')}<span class="role">${role}</span><span class="chem c${ch.per[i]}">${'◆'.repeat(ch.per[i]) || '◇'}</span></button>`;
    }).join('');
    $('#ut-subs').innerHTML = u.subs.map((id, i) => `<button class="uslot sub${isPick('subs', i)}" data-slot="subs" data-i="${i}">${cardHTML(id ? byId.get(id) : null, 'mini')}<span class="role">SUB</span></button>`).join('');
    $('#ut-hint').textContent = pick ? 'Now choose a slot, substitute or club card to swap with.' : 'Tap a player, then tap another slot or a club card to swap them.';
    renderReserves();
  }
  function reserves() {
    const u = U(), inUse = new Set([...u.xi, ...u.subs, ...u.market.listings.map(l => l.id)].filter(Boolean));
    let list = u.club.filter(id => !inUse.has(id)).map(id => byId.get(id));
    if (clubFilter !== 'all') list = list.filter(p => D.GROUP[p.pos] === clubFilter);
    return list.sort(clubSort === 'ovr' ? (a, b) => b.ovr - a.ovr : (a, b) => a.name.localeCompare(b.name));
  }
  function renderReserves() {
    const list = reserves();
    $('#ut-reserves').innerHTML = list.map(p => `<button class="uslot res${pick && pick.id === p.id ? ' picked' : ''}" data-slot="club" data-id="${p.id}">${cardHTML(p, 'mini')}</button>`).join('') ||
      '<p class="hint">No reserve cards. Open packs to grow your club.</p>';
  }
  function setSlot(sl, id) { const u = U(); if (sl.k === 'xi') u.xi[sl.i] = id; else if (sl.k === 'subs') u.subs[sl.i] = id; }
  function tapSlot(sl) {
    if (!pick) { if (sl.k === 'club' || slotId(sl)) pick = sl; return renderSquad(); }
    if (pick.k === sl.k && pick.i === sl.i && pick.id === sl.id) { pick = null; return renderSquad(); }
    if (pick.k === 'club' && sl.k === 'club') { pick = sl; return renderSquad(); }
    const a = slotId(pick), b = slotId(sl);
    if (pick.k !== 'club') setSlot(pick, b || null);
    if (sl.k !== 'club') setSlot(sl, a || null);
    pick = null; window.Save.save(); renderSquad();
  }

  /* ---------- club screen ---------- */
  function renderClub() {
    const u = U(), inUse = new Set([...u.xi, ...u.subs].filter(Boolean)), listed = new Set(u.market.listings.map(l => l.id));
    const list = u.club.map(id => byId.get(id)).sort((a, b) => b.ovr - a.ovr);
    const c = { gold: 0, silver: 0, bronze: 0 }; list.forEach(p => c[tier(p)]++);
    $('#ut-clubinfo').textContent = `${list.length} cards · ${c.gold} gold · ${c.silver} silver · ${c.bronze} bronze · UT record ${u.wins} wins from ${u.played}`;
    $('#ut-clublist').innerHTML = list.map(p => `<div class="crow">${cardHTML(p, 'mini')}<div><b>${esc(p.name)}</b><small>${p.pos} · ${esc(p.club)} · Age ${p.age}</small>` +
      (inUse.has(p.id) ? '<em>In squad</em>' : listed.has(p.id) ? '<em>On transfer list</em>' : `<span class="row"><button class="btn sm" data-sell="${p.id}">Quick sell ${value(p).toLocaleString()}</button>` +
        `<button class="btn sm" data-list="${p.id}">Transfer list</button></span>`) + '</div></div>').join('');
  }
  function quickSell(id) {
    const u = U(), p = byId.get(id);
    if (u.market.listings.some(l => l.id === id)) return G.toast('Remove the player from the transfer list first.');
    if (!p || [...u.xi, ...u.subs].includes(id) || u.club.length <= 18) return G.toast(u.club.length <= 18 ? 'Keep at least 18 cards in your club.' : 'Remove the player from your squad first.');
    u.club = u.club.filter(x => x !== id); S.coins += value(p); window.Save.save();
    G.toast(`${p.name} sold for ${value(p).toLocaleString()} coins.`); render();
  }

  /* ---------- packs ---------- */
  const PACKS = [
    { id: 'bronze', name: 'Bronze Pack', cost: 400, n: 4, w: p => (p.ovr < 68 ? 6 : p.ovr < 72 ? 2 : 0.2), guar: null },
    { id: 'silver', name: 'Silver Pack', cost: 1500, n: 5, w: p => (p.ovr >= 65 && p.ovr < 75 ? 4 : p.ovr >= 75 ? 0.6 : 1), guar: p => p.ovr >= 70 },
    { id: 'gold', name: 'Gold Pack', cost: 4000, n: 5, w: p => (p.ovr >= 75 ? 3 : 1), guar: p => p.ovr >= 78 },
    { id: 'premium', name: 'Premium Gold Pack', cost: 9000, n: 7, w: p => (p.ovr >= 78 ? 3 : p.ovr >= 75 ? 2 : 0.5), guar: p => p.ovr >= 82 },
    { id: 'event', name: 'Rare Event Pack', cost: 6000, n: 3, w: p => (rare(p) ? (p.ovr >= 75 ? 4 : 1) : 0), guar: p => rare(p) && p.ovr >= 78 },
    { id: 'totw', name: 'Team of the Week Pack', cost: 12000, n: 4, sp: true, w: p => (p.special === 'totw' ? 2 : p.special ? 0 : p.ovr >= 75 ? 1 : 0.2), guar: p => p.special === 'totw', g: '1 guaranteed TOTW' },
    { id: 'icon', name: 'Icon Pack', cost: 40000, n: 3, sp: true, w: p => (p.special ? 0 : p.ovr >= 80 ? 2 : p.ovr >= 75 ? 1 : 0), guar: p => p.special === 'legend', g: '1 guaranteed Icon' }
  ];
  function draw(pk) {
    const out = [], pool = pk.sp ? allCards() : DB.players.slice();
    const take = (filter) => {
      const cand = pool.filter(p => !out.includes(p) && (!filter || filter(p)));
      let tot = cand.reduce((a, p) => a + pk.w(p) + (filter ? 1 : 0), 0), r = Math.random() * tot;
      for (const p of cand) { r -= pk.w(p) + (filter ? 1 : 0); if (r <= 0) return p; }
      return cand[cand.length - 1];
    };
    if (pk.guar) out.push(take(pk.guar));
    while (out.length < pk.n) out.push(take(null));
    return out.filter(Boolean).sort((a, b) => a.ovr - b.ovr);
  }
  function renderPacks() {
    $('#ut-packgrid').innerHTML = PACKS.map(pk => `<button class="pack ${pk.id}" data-pack="${pk.id}"${S.coins < pk.cost ? ' disabled' : ''}><b>${pk.name}</b>` +
      `<small>${pk.n} players${pk.g ? ' · ' + pk.g : pk.guar ? ' · 1 guaranteed ' + (pk.id === 'event' ? 'rare 78+' : pk.id === 'premium' ? '82+' : pk.id === 'gold' ? '78+' : '70+') : ''}</small><em><span class="coin"></span>${pk.cost.toLocaleString()}</em></button>`).join('');
    $('#ut-packlog').innerHTML = U().packLog.slice(0, 10).map(l => `<div><b>${esc(l.pack)}</b> · best ${esc(l.best)} (${l.bestOvr}) · ${l.dupes} duplicate${l.dupes === 1 ? '' : 's'} sold +${l.dupeCoins}<small>${new Date(l.date).toLocaleString()}</small></div>`).join('') || '<p class="hint">No packs opened yet.</p>';
  }
  function openPack(id) {
    const pk = PACKS.find(p => p.id === id), u = U();
    if (!pk || S.coins < pk.cost) return G.toast('Not enough coins.');
    S.coins -= pk.cost;
    const got = draw(pk), owned = new Set(u.club);
    let dupes = 0, dupeCoins = 0;
    const res = got.map(p => {
      const dup = owned.has(p.id);
      if (dup) { dupes++; dupeCoins += value(p); } else { u.club.push(p.id); owned.add(p.id); }
      return { p, dup };
    });
    S.coins += dupeCoins;
    const best = got[got.length - 1];
    u.packLog.unshift({ date: Date.now(), pack: pk.name, best: best.name, bestOvr: best.ovr, dupes, dupeCoins, ids: got.map(p => p.id) });
    if (u.packLog.length > 30) u.packLog.length = 30;
    if (window.FCProg) FCProg.event('pack');
    window.Save.save();
    reveal(pk, res, dupeCoins);
  }
  function reveal(pk, res, dupeCoins) {
    const ov = $('#ut-reveal');
    $('#ut-rv-title').textContent = pk.name;
    $('#ut-rv-cards').innerHTML = res.map(({ p, dup }, i) => `<div class="flip" style="animation-delay:${0.5 + i * 0.45}s"><div class="back ${pk.id}"></div>${cardHTML(p)}${dup ? '<em class="dup">DUPLICATE</em>' : '<em class="new">NEW</em>'}</div>`).join('');
    $('#ut-rv-sum').textContent = dupeCoins ? `Duplicates quick-sold for ${dupeCoins.toLocaleString()} coins.` : 'All cards added to your club.';
    ov.classList.add('show'); $('#ut-rv-ok').focus();
  }

  /* ---------- transfer market ---------- */
  const MF = { q: '', pos: 'all', min: 45, max: 99, club: 'all', nation: 'all', price: 0 };
  const TAX = 0.05, EXPIRE = 5;
  const day = () => Math.floor(Date.now() / DAY);
  // Original price model: base card value x6, a daily +-12% swing per card, rounded to a market step.
  function price(p) {
    const raw = value(p) * 6 * (0.88 + (hash(p.id + 'd' + day()) % 241) / 1000);
    const step = raw >= 20000 ? 500 : raw >= 5000 ? 100 : 50;
    return Math.max(150, Math.round(raw / step) * step);
  }
  function marketPool() {
    const mk = U().market, seed = mk.seed, bought = new Set(mk.bought);
    return allCards().filter(p => !bought.has(p.id + '@' + seed) && (p.special || hash(p.id + 's' + seed) % 100 < 55));
  }
  function searchMarket() {
    const own = new Set(U().club), q = MF.q.trim().toLowerCase();
    return marketPool().filter(p => !own.has(p.id) && (!q || p.name.toLowerCase().includes(q)) &&
      (MF.pos === 'all' || p.pos === MF.pos || D.GROUP[p.pos] === MF.pos) && p.ovr >= MF.min && p.ovr <= MF.max &&
      (MF.club === 'all' || p.clubId === MF.club) && (MF.nation === 'all' || p.nationality === MF.nation) && (!MF.price || price(p) <= MF.price))
      .sort((a, b) => b.ovr - a.ovr || price(a) - price(b));
  }
  // A listing gets one sale attempt for every match finished after it was listed.
  function matchesSince(t) { return S.history.filter(h => h.date > t).length; }
  function saleChance(l) { const r = l.price / price(byId.get(l.id)); return Math.max(0.04, Math.min(0.92, 1.45 - r * 0.95)); }
  function resolveListings() {
    const u = U(), mk = u.market, keep = [];
    let sold = 0;
    for (const l of mk.listings) {
      const p = byId.get(l.id), n = matchesSince(l.date) - (l.tries || 0);
      let done = false;
      for (let i = 0; i < n && !done; i++) {
        l.tries = (l.tries || 0) + 1;
        if (Math.random() < saleChance(l)) done = true;
      }
      if (done) {
        const net = Math.round(l.price * (1 - TAX));
        u.club = u.club.filter(x => x !== l.id); S.coins += net; sold += net;
        mk.log.unshift({ date: Date.now(), type: 'sold', name: p.name, ovr: p.ovr, coins: net });
      } else if ((l.tries || 0) >= EXPIRE) mk.log.unshift({ date: Date.now(), type: 'expired', name: p.name, ovr: p.ovr, coins: 0 });
      else keep.push(l);
    }
    mk.listings = keep;
    if (mk.log.length > 30) mk.log.length = 30;
    if (sold) G.toast(`Transfer list: players sold for ${sold.toLocaleString()} coins (after 5% tax).`);
    window.Save.save();
  }
  function renderMarket() {
    resolveListings();
    const u = U(), mk = u.market, opts = (arr, cur) => arr.map(([v, t]) => `<option value="${v}"${String(cur) === String(v) ? ' selected' : ''}>${esc(t)}</option>`).join('');
    const clubs = [['all', 'Any club']].concat(DB.teams.map(t => [t.id, t.name]), [['ICN', 'Icons XI']]);
    $('#mk-pos').innerHTML = opts([['all', 'Any position'], ['G', 'Goalkeepers'], ['D', 'Defenders'], ['M', 'Midfielders'], ['A', 'Attackers']].concat(Object.keys(D.GROUP).map(k => [k, k])), MF.pos);
    $('#mk-club').innerHTML = opts(clubs, MF.club);
    $('#mk-nation').innerHTML = opts([['all', 'Any nation']].concat(D.NATIONS.map(n => [n, n])), MF.nation);
    const res = searchMarket(), shown = res.slice(0, 40);
    $('#mk-count').textContent = `${res.length} player${res.length === 1 ? '' : 's'} found${res.length > 40 ? ' · showing best 40' : ''} · Team of the Week ${weekNo()}`;
    $('#mk-results').innerHTML = shown.map(p => `<div class="crow">${cardHTML(p, 'mini')}<div><b>${esc(p.name)}</b><small>${p.pos} · ${esc(p.club)} · ${esc(p.nationality)}</small>` +
      `<button class="btn sm primary" data-buy="${p.id}"${S.coins < price(p) ? ' disabled' : ''}>Buy <span class="coin"></span>${price(p).toLocaleString()}</button></div></div>`).join('') ||
      '<p class="hint">No players match these filters.</p>';
    $('#mk-listings').innerHTML = mk.listings.map(l => { const p = byId.get(l.id);
      return `<div class="crow">${cardHTML(p, 'mini')}<div><b>${esc(p.name)}</b><small>Asking ${l.price.toLocaleString()} · value ${price(p).toLocaleString()} · ${Math.round(saleChance(l) * 100)}% per match · ${EXPIRE - (l.tries || 0)} matches left</small>` +
        `<button class="btn sm" data-unlist="${l.id}">Remove</button></div></div>`; }).join('') ||
      '<p class="hint">Nothing on your transfer list. Use "Transfer list" in the Club tab. Listings get a buyer chance after each match you finish.</p>';
    $('#mk-log').innerHTML = mk.log.slice(0, 10).map(l => `<div><b>${l.type === 'bought' ? 'Bought' : l.type === 'sold' ? 'Sold' : 'Expired'}</b> ${esc(l.name)} (${l.ovr})${l.coins ? ' · ' + (l.type === 'bought' ? '-' : '+') + l.coins.toLocaleString() : ''}<small>${new Date(l.date).toLocaleString()}</small></div>`).join('') || '<p class="hint">No transfers yet.</p>';
  }
  function buy(id) {
    const u = U(), p = byId.get(id), cost = p && price(p);
    if (!p || u.club.includes(id)) return G.toast('You already own this player.');
    if (S.coins < cost) return G.toast('Not enough coins.');
    S.coins -= cost; u.club.push(id); u.market.bought.push(id + '@' + u.market.seed);
    if (u.market.bought.length > 200) u.market.bought.splice(0, 50);
    u.market.log.unshift({ date: Date.now(), type: 'bought', name: p.name, ovr: p.ovr, coins: cost });
    window.Save.save(); G.toast(`${p.name} joined your club for ${cost.toLocaleString()} coins.`); render();
  }
  function listCard(id) {
    const u = U(), p = byId.get(id);
    if (!p || [...u.xi, ...u.subs].includes(id)) return G.toast('Remove the player from your squad first.');
    if (u.club.length - u.market.listings.length <= 18) return G.toast('Keep at least 18 cards in your club.');
    const v = price(p), ask = prompt(`List ${p.name} for how many coins? Market value ${v.toLocaleString()} (allowed ${Math.round(v / 2).toLocaleString()}–${(v * 2).toLocaleString()}). 5% tax on sale.`, v);
    if (ask === null) return;
    const n = Math.round(+String(ask).replace(/[^0-9]/g, ''));
    if (!n || n < v / 2 || n > v * 2) return G.toast('Price must be between half and double the market value.');
    u.market.listings.push({ id, price: n, date: Date.now(), tries: 0 });
    window.Save.save(); G.toast(`${p.name} listed for ${n.toLocaleString()} coins.`); render();
  }

  /* ---------- UT match ---------- */
  function playMatch() {
    const u = U();
    sanitize();
    if (u.xi.some(id => !id)) return G.toast('Fill all 11 starting positions first.');
    const form = D.FORMATIONS[u.formation], ch = chemistry(u.formation, u.xi);
    const starters = u.xi.map((id, i) => {
      const p = byId.get(id), fit = posFit(p, form[i][0]), boost = ch.per[i] - (fit <= 0 ? 6 : fit === 1 ? 2 : 0), attr = {};
      KEYS.forEach(k => { attr[k] = Math.max(25, Math.min(99, p.attr[k] + boost)); });
      return Object.assign({}, p, { attr, num: i + 1 });
    });
    const opp = DB.teams[Math.floor(Math.random() * DB.teams.length)];
    const home = { id: 'FUT', name: (S.profile.name + ' FC').slice(0, 24), color: '#00c27a', alt: '#0b0f1a', gk: '#ffe14d', formation: u.formation, squad: starters, ovr: rating(u.xi) };
    G.startMatch({
      home, away: opp, homeStarters: starters, formH: u.formation, stadium: Math.floor(Math.random() * D.STADIUMS.length),
      difficulty: S.settings.difficulty, duration: S.settings.duration, watch: false, mode: 'ut',
      onFinish(result) { u.played++; if (result === 'W') u.wins++; return result === 'W' ? 300 : 0; }
    });
  }

  /* ---------- events ---------- */
  $('#scr-ut').addEventListener('click', e => {
    const t = e.target.closest('[data-ut]'); if (t) { tab = t.dataset.ut; pick = null; return render(); }
    const s = e.target.closest('[data-slot]');
    if (s) return tapSlot({ k: s.dataset.slot, i: s.dataset.i != null ? +s.dataset.i : null, id: s.dataset.id || null });
    const sell = e.target.closest('[data-sell]'); if (sell) return quickSell(sell.dataset.sell);
    const pk = e.target.closest('[data-pack]'); if (pk) return openPack(pk.dataset.pack);
    const b = e.target.closest('[data-buy]'); if (b) return buy(b.dataset.buy);
    const li = e.target.closest('[data-list]'); if (li) return listCard(li.dataset.list);
    const ul = e.target.closest('[data-unlist]'); if (ul) { U().market.listings = U().market.listings.filter(l => l.id !== ul.dataset.unlist); window.Save.save(); return render(); }
    const f = e.target.closest('[data-rf]'); if (f) { clubFilter = f.dataset.rf; document.querySelectorAll('[data-rf]').forEach(b => b.classList.toggle('on', b === f)); return renderReserves(); }
  });
  $('#ut-form').onchange = e => { U().formation = e.target.value; pick = null; window.Save.save(); renderSquad(); };
  $('#ut-auto').onclick = () => { autoBuild(); pick = null; G.toast('Best available squad selected.'); renderSquad(); };
  $('#ut-sort').onchange = e => { clubSort = e.target.value; renderReserves(); };
  $('#ut-play').onclick = playMatch;
  $('#ut-rv-ok').onclick = () => { $('#ut-reveal').classList.remove('show'); render(); };

  const mkInput = () => { MF.q = $('#mk-q').value; MF.pos = $('#mk-pos').value; MF.club = $('#mk-club').value; MF.nation = $('#mk-nation').value;
    MF.min = +$('#mk-min').value || 45; MF.max = +$('#mk-max').value || 99; MF.price = +$('#mk-price').value || 0; renderMarket(); };
  ['#mk-pos', '#mk-club', '#mk-nation'].forEach(s => { $(s).onchange = mkInput; });
  ['#mk-q', '#mk-min', '#mk-max', '#mk-price'].forEach(s => { $(s).oninput = mkInput; });
  $('#mk-reset').onclick = () => { Object.assign(MF, { q: '', pos: 'all', min: 45, max: 99, club: 'all', nation: 'all', price: 0 });
    $('#mk-q').value = ''; $('#mk-min').value = 45; $('#mk-max').value = 99; $('#mk-price').value = ''; renderMarket(); };
  $('#mk-refresh').onclick = () => { U().market.seed++; window.Save.save(); G.toast('New players have been listed.'); renderMarket(); };

  G.renderers.ut = render;
  G.renderers.market = () => { tab = 'market'; G.go('ut'); };
  window.FCUT = { card: id => (ensure(id) ? byId.get(id) : null), chemistry, rating, posFit, draw: id => draw(PACKS.find(p => p.id === id)), PACKS, value, price, ensure, totwIds, weekNo, legends, saleChance, searchMarket, MF, open: t => { tab = t; G.go('ut'); } };
})();
