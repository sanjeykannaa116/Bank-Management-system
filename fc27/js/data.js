/* FC 27 – original fictional player database, teams, formations */
(function (root) {
  'use strict';

  function rng(seed) {
    return function () {
      seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // [role, depth (0 = own goal line, 1 = opponent goal line), lateral (0 = left touchline)]
  const FORMATIONS = {
    '4-3-3': [['GK', .03, .5], ['LB', .2, .14], ['CB', .16, .38], ['CB', .16, .62], ['RB', .2, .86], ['CM', .36, .3], ['CDM', .3, .5], ['CM', .36, .7], ['LW', .58, .16], ['ST', .64, .5], ['RW', .58, .84]],
    '4-4-2': [['GK', .03, .5], ['LB', .2, .14], ['CB', .16, .38], ['CB', .16, .62], ['RB', .2, .86], ['LM', .42, .14], ['CM', .36, .4], ['CM', .36, .6], ['RM', .42, .86], ['ST', .62, .4], ['ST', .62, .6]],
    '4-2-3-1': [['GK', .03, .5], ['LB', .2, .14], ['CB', .16, .38], ['CB', .16, .62], ['RB', .2, .86], ['CDM', .3, .4], ['CDM', .3, .6], ['LM', .48, .18], ['CAM', .48, .5], ['RM', .48, .82], ['ST', .64, .5]],
    '4-1-2-1-2': [['GK', .03, .5], ['LB', .2, .14], ['CB', .16, .38], ['CB', .16, .62], ['RB', .2, .86], ['CDM', .28, .5], ['CM', .38, .3], ['CM', .38, .7], ['CAM', .5, .5], ['ST', .63, .4], ['ST', .63, .6]],
    '3-5-2': [['GK', .03, .5], ['CB', .16, .28], ['CB', .15, .5], ['CB', .16, .72], ['LM', .4, .1], ['CDM', .3, .4], ['CDM', .3, .6], ['RM', .4, .9], ['CAM', .47, .5], ['ST', .63, .4], ['ST', .63, .6]],
    '5-3-2': [['GK', .03, .5], ['LB', .24, .1], ['CB', .15, .3], ['CB', .14, .5], ['CB', .15, .7], ['RB', .24, .9], ['CM', .36, .3], ['CDM', .32, .5], ['CM', .36, .7], ['ST', .6, .4], ['ST', .6, .6]],
    '4-3-2-1': [['GK', .03, .5], ['LB', .2, .14], ['CB', .16, .38], ['CB', .16, .62], ['RB', .2, .86], ['CM', .34, .3], ['CDM', .3, .5], ['CM', .34, .7], ['CAM', .5, .36], ['CAM', .5, .64], ['ST', .64, .5]]
  };

  const LEAGUE = 'Premier Circuit';
  const TEAMS = [
    { id: 'ARD', name: 'Ardent City', color: '#d7263d', alt: '#ffffff', gk: '#1d1d1d', rating: 82, formation: '4-3-3' },
    { id: 'NRV', name: 'North River FC', color: '#1b4de4', alt: '#ffd400', gk: '#2ecc71', rating: 80, formation: '4-2-3-1' },
    { id: 'KST', name: 'Kestrel Athletic', color: '#1f9d55', alt: '#ffffff', gk: '#f39c12', rating: 78, formation: '4-4-2' },
    { id: 'VLR', name: 'Valoria United', color: '#6b2fb3', alt: '#f2f2f2', gk: '#00bcd4', rating: 77, formation: '3-5-2' },
    { id: 'PRT', name: 'Port Halden', color: '#ff8c1a', alt: '#111111', gk: '#8e44ad', rating: 75, formation: '4-1-2-1-2' },
    { id: 'SLV', name: 'Silverbay Rovers', color: '#9aa7b8', alt: '#0b2545', gk: '#e74c3c', rating: 74, formation: '5-3-2' },
    { id: 'EMB', name: 'Emberton Town', color: '#8b1e3f', alt: '#f5d547', gk: '#27ae60', rating: 72, formation: '4-3-2-1' },
    { id: 'GLN', name: 'Glenmoor Wanderers', color: '#0f8b8d', alt: '#ffffff', gk: '#d35400', rating: 70, formation: '4-4-2' },
    { id: 'CRL', name: 'Coral Bay SC', color: '#ff5d8f', alt: '#14213d', gk: '#06d6a0', rating: 76, formation: '4-2-3-1', league: 'Coastal League' },
    { id: 'TDW', name: 'Tidewater Albion', color: '#118ab2', alt: '#ffffff', gk: '#ef476f', rating: 74, formation: '4-3-3', league: 'Coastal League' },
    { id: 'DUN', name: 'Dunmore Harbour', color: '#073b4c', alt: '#ffd166', gk: '#f78c6b', rating: 71, formation: '4-4-2', league: 'Coastal League' },
    { id: 'SAL', name: 'Saltmarsh FC', color: '#e9c46a', alt: '#264653', gk: '#9b5de5', rating: 68, formation: '5-3-2', league: 'Coastal League' }
  ];

  const STADIUMS = [
    { id: 'arena', name: 'Northgate Arena', grass: ['#2e8b3d', '#287a35'] },
    { id: 'park', name: 'Riverside Park', grass: ['#3a9a4a', '#338a41'] },
    { id: 'dome', name: 'Halden Dome', grass: ['#2a7d4f', '#246e45'] },
    { id: 'night', name: 'Ember Night Bowl', grass: ['#24683a', '#1f5c33'] }
  ];

  const FIRST = ['Aren', 'Bastian', 'Caio', 'Dario', 'Elian', 'Faris', 'Gael', 'Hugo', 'Ilan', 'Jonas', 'Kai', 'Luca', 'Mateo', 'Niko', 'Oren', 'Pavel', 'Quentin', 'Rafa', 'Soren', 'Tariq', 'Umar', 'Viktor', 'Wes', 'Yanis', 'Zeno', 'Arjun', 'Kofi', 'Ren', 'Tomas', 'Emre'];
  const SYL = ['bar', 'del', 'ko', 'van', 'mir', 'sel', 'tor', 'ani', 'ros', 'quel', 'den', 'ul', 'ma', 'rik', 'sto', 'ven', 'lor', 'gan', 'esh', 'ford'];
  const NATIONS = ['Avalon', 'Borelia', 'Castria', 'Duvania', 'Estmark', 'Ferrona', 'Galdor', 'Hesperia', 'Iskar', 'Jorvia'];

  const ROLE_W = {
    GK: { pac: .5, sho: .25, pas: .62, dri: .45, def: 1.08, phy: .92 },
    CB: { pac: .82, sho: .4, pas: .74, dri: .6, def: 1.1, phy: 1.1 },
    LB: { pac: 1, sho: .5, pas: .86, dri: .85, def: .98, phy: .84 },
    CDM: { pac: .8, sho: .64, pas: .95, dri: .85, def: 1, phy: 1 },
    CM: { pac: .86, sho: .8, pas: 1.05, dri: 1, def: .8, phy: .86 },
    CAM: { pac: .9, sho: .95, pas: 1.08, dri: 1.08, def: .5, phy: .7 },
    LM: { pac: 1.05, sho: .8, pas: .96, dri: 1.02, def: .6, phy: .76 },
    LW: { pac: 1.1, sho: .95, pas: .9, dri: 1.08, def: .4, phy: .7 },
    ST: { pac: 1.02, sho: 1.1, pas: .8, dri: 1, def: .4, phy: .96 }
  };
  ROLE_W.RB = ROLE_W.LB; ROLE_W.RM = ROLE_W.LM; ROLE_W.RW = ROLE_W.LW;
  const GROUP = { GK: 'G', CB: 'D', LB: 'D', RB: 'D', CDM: 'M', CM: 'M', CAM: 'M', LM: 'M', RM: 'M', LW: 'A', RW: 'A', ST: 'A' };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  function makePlayer(team, role, idx, r, usedNames, sub) {
    let name;
    do {
      const s = SYL[Math.floor(r() * SYL.length)] + SYL[Math.floor(r() * SYL.length)];
      name = FIRST[Math.floor(r() * FIRST.length)][0] + '. ' + s[0].toUpperCase() + s.slice(1);
    } while (usedNames.has(name));
    usedNames.add(name);
    const ovr = clamp(Math.round(team.rating + (r() - 0.55) * 9 - (sub ? 6 : 0)), 48, 94);
    const w = ROLE_W[role], attr = {};
    for (const k in w) attr[k] = clamp(Math.round(ovr * w[k] + (r() - 0.5) * 8), 25, 99);
    const age = 18 + Math.floor(r() * 16);
    return {
      id: team.id + '-' + String(idx + 1).padStart(2, '0'), name, age, nationality: NATIONS[Math.floor(r() * NATIONS.length)],
      club: team.name, clubId: team.id, league: team.league || LEAGUE, pos: role, ovr, attr,
      potential: clamp(ovr + Math.max(0, Math.round((28 - age) * (0.8 + r()))), ovr, 96),
      foot: r() < 0.76 ? 'Right' : 'Left', weakFoot: 1 + Math.floor(r() * 5), skillMoves: 1 + Math.floor(r() * 5),
      height: Math.round(168 + r() * 26 + (role === 'GK' || role === 'CB' ? 8 : 0)), weight: Math.round(64 + r() * 22),
      contract: { years: 1 + Math.floor(r() * 5), wage: Math.round(ovr * ovr * 3.2 / 100) * 100 },
      num: idx + 1
    };
  }

  function build() {
    const r = rng(27272027), used = new Set(), players = [];
    const teams = TEAMS.map(t => {
      const roles = FORMATIONS[t.formation].map(f => f[0]).concat(['GK', 'CB', 'CM', 'LW', 'ST']);
      const squad = roles.map((role, i) => makePlayer(t, role, i, r, used, i >= 11));
      players.push(...squad);
      const ovr = Math.round(squad.slice(0, 11).reduce((a, p) => a + p.ovr, 0) / 11);
      return Object.assign({ league: LEAGUE }, t, { squad, ovr });
    });
    const ids = new Set(players.map(p => p.id));
    if (ids.size !== players.length) throw new Error('Duplicate player ids');
    return { teams, players, league: LEAGUE };
  }

  // Pick 11 players from a squad to fit a formation by position compatibility.
  function lineup(squad, form) {
    const left = squad.slice(), out = [];
    for (const [role] of form) {
      const score = p => (p.pos === role ? 100 : GROUP[p.pos] === GROUP[role] ? 50 : role === 'GK' || p.pos === 'GK' ? -100 : 0) + p.ovr * 0.3;
      left.sort((a, b) => score(b) - score(a));
      out.push(left.shift());
    }
    return out;
  }

  root.FCData = { FORMATIONS, TEAMS, STADIUMS, LEAGUE, GROUP, ROLE_W, NATIONS, build, lineup };
})(typeof window !== 'undefined' ? window : globalThis);
