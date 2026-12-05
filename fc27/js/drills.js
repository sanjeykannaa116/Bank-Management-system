/* FC 27 – training drills on the real match engine (DOM-free, runs in Node for tests).
   A drill is a Match with most players removed; it resets the situation after every rep and keeps score. */
(function (root) {
  'use strict';
  const E = root.FCEngine || (typeof require !== 'undefined' ? require('./engine.js') : null);
  const { W, H } = E, CY = H / 2, rnd = Math.random;
  // 4-3-3 indices: 0 GK, 1 LB, 2 CB, 3 CB, 4 RB, 5 CM, 6 CDM, 7 CM, 8 LW, 9 ST, 10 RW
  const DRILLS = {
    shooting: { name: 'Shooting', desc: 'Strike from the edge of the box past the keeper. 60 s.', time: 60, home: [9], away: [0], tiers: [4, 8, 12], limit: 7,
      place: () => [[0, 9, W - 16 - rnd() * 12, CY + (rnd() - 0.5) * 24], [1, 0, W - 1.5, CY]], unit: 'goals' },
    dribbling: { name: 'Dribbling', desc: 'Beat two centre-backs and score. 75 s.', time: 75, home: [9], away: [0, 2, 3], tiers: [1, 3, 5], limit: 12,
      place: () => [[0, 9, W - 42, CY + (rnd() - 0.5) * 16], [1, 0, W - 1.5, CY], [1, 2, W - 24, CY - 6], [1, 3, W - 24, CY + 6]], unit: 'goals' },
    passing: { name: 'Passing', desc: 'Keep the ball from two pressing forwards – every completed pass counts. 60 s.', time: 60, home: [5, 6, 7, 9], away: [9, 10], tiers: [10, 18, 26], limit: 20, passes: true,
      place: () => [[0, 6, W / 2 - 6, CY], [0, 5, W / 2 + 4, CY - 14], [0, 7, W / 2 + 4, CY + 14], [0, 9, W / 2 + 16, CY], [1, 9, W / 2 + 2, CY - 8], [1, 10, W / 2 + 8, CY + 7]], unit: 'passes' },
    defending: { name: 'Defending', desc: 'Win the ball back from four attackers; conceding costs a point. 75 s.', time: 75, home: [0, 2, 3, 6], away: [5, 8, 9, 10], tiers: [4, 7, 10], limit: 15, defend: true,
      place: () => [[0, 0, 1.5, CY], [0, 2, 16, CY - 7], [0, 3, 16, CY + 7], [0, 6, 28, CY], [1, 5, 50, CY], [1, 8, 38, 10], [1, 9, 36, CY], [1, 10, 38, H - 10]], unit: 'ball wins' },
    crossing: { name: 'Crossing', desc: 'Run to the byline and cross (lob) for your runners. Headed goals count double. 75 s.', time: 75, home: [8, 9, 7], away: [0, 2, 3], tiers: [6, 12, 18], limit: 9, cross: true,
      place: () => [[0, 8, W - 34 - rnd() * 6, 7 + rnd() * 4], [0, 9, W - 24, CY - 3], [0, 7, W - 30, CY + 6], [1, 0, W - 1.5, CY], [1, 2, W - 12, CY - 5], [1, 3, W - 12, CY + 5]], unit: 'points' },
    freekick: { name: 'Free Kicks', desc: 'Ten direct free kicks over or around the wall.', reps: 10, home: [9], away: [0, 1, 2, 3, 4], tiers: [2, 4, 6], limit: 6, setPiece: 'freekick',
      spot: () => [W - 20 - rnd() * 9, CY + (rnd() - 0.5) * 26], unit: 'goals' },
    penalty: { name: 'Penalties', desc: 'Ten penalties against the keeper. Aim with the arrows, hold shoot for power.', reps: 10, home: [9], away: [0], tiers: [5, 7, 9], limit: 5, setPiece: 'penalty',
      spot: () => [W - 11, CY], unit: 'goals' }
  };

  class Drill {
    constructor(type) { this.type = type; this.d = DRILLS[type]; this.score = 0; this.reps = 0; this.misses = 0; this.T = this.d.time || 0; this.done = false; this.log = []; }
    setup(m) {
      this.m = m; m.noOffside = true; // drills use a reduced cast, so offside is off
      for (const p of m.players) {
        const keep = (p.team === 0 ? this.d.home : this.d.away).includes(p.i);
        p.off = !keep; if (!keep) { p.x = -30; p.y = -30; }
      }
      this.next();
    }
    pl(t, i) { return this.m.players.find(p => p.team === t && p.i === i); }
    next() {
      const m = this.m, d = this.d, b = m.ball;
      this.repT = 0; this.armed = false; this.lastShot = null; this.sc = m.score.slice(); this.po = m.stats[0].passesOk;
      m.wall = null; m.setPiece = null;
      for (const p of m.players) { if (!p.off) Object.assign(p, { vx: 0, vy: 0, slide: 0, stun: 0, cd: 0, inWall: false, diving: false, yc: 0 }); }
      if (d.setPiece) {
        const gk = this.pl(1, 0); gk.x = W - 1.5; gk.y = CY;
        d.away.filter(i => i).forEach((i, k) => { const p = this.pl(1, i); p.x = W - 8; p.y = CY - 6 + k * 4; });
        const [x, y] = d.spot(), st = this.pl(0, 9); st.x = x - 3; st.y = y;
        m.restart(d.setPiece, 0, x, y);
      } else {
        for (const [t, i, x, y] of d.place()) { const p = this.pl(t, i); p.x = x; p.y = y; p.fx = t ? -1 : 1; p.fy = 0; }
        const owner = d.defend ? this.pl(1, 5) : this.pl(0, d.passes ? 6 : d.cross ? 8 : 9);
        Object.assign(b, { x: owner.x + (owner.team ? -0.6 : 0.6), y: owner.y, z: 0, vx: 0, vy: 0, vz: 0, owner, last: owner, lastTeam: owner.team, shot: null, passer: null, offside: null, lastPass: null });
        m.state = 'play'; m.taker = null; m.restartTeam = null;
        if (m.human === 0) m.sel = d.defend ? this.pl(0, 6) : owner;
      }
    }
    end(points, why) {
      this.score = Math.max(0, this.score + points); this.reps++; if (points <= 0) this.misses++;
      this.log.push(why); if (this.log.length > 40) this.log.shift();
      if (this.d.reps && this.reps >= this.d.reps) return this.finish();
      this.next();
    }
    finish() { this.done = true; this.m.state = 'fulltime'; }
    // call after every m.update(dt)
    step(dt) {
      if (this.done) return;
      const m = this.m, d = this.d, b = m.ball;
      if (d.time) { this.T -= dt; if (this.T <= 0) { this.T = 0; if (d.passes) this.score += m.stats[0].passesOk - this.po; return this.finish(); } }
      if (m.state === 'halftime' || m.state === 'fulltime') m.state = 'play';
      const holding = m.setPiece && b.owner === m.taker && m.taker;
      if (!holding) this.repT += dt;
      if (b.shot && b.shot.team === 0) this.lastShot = b.shot;
      if (m.score[0] > this.sc[0]) { const hd = d.cross && this.lastShot && this.lastShot.header; this.lastShot = null; return this.end(d.defend ? 0 : hd ? 2 : 1, hd ? 'header goal' : 'goal'); }
      if (m.score[1] > this.sc[1]) return this.end(-1, 'conceded');
      if (d.passes && m.stats[0].passesOk > this.po) { this.score += m.stats[0].passesOk - this.po; this.po = m.stats[0].passesOk; }
      if (m.state === 'play') this.armed = true;
      else if (this.armed || !d.setPiece) return this.end(0, 'dead ball');
      if (b.owner) {
        if (d.defend && b.owner.team === 0) return this.end(1, 'won');
        if (!d.defend && b.owner.team === 1) return this.end(d.passes ? 0 : 0, 'lost');
      }
      if (this.repT > d.limit) return this.end(0, 'timeout');
    }
    stars() { return this.d.tiers.filter(t => this.score >= t).length; }
    label() { return this.d.name + ' · ' + this.score + ' ' + this.d.unit + (this.d.time ? ' · ' + Math.ceil(this.T) + 's' : ' · ' + this.reps + '/' + this.d.reps); }
  }
  // Starters for a team in a 4-3-3 shape (drills always use 4-3-3 indices).
  function setupMatch(D, team, opp, difficulty, humanOn) {
    const f = D.FORMATIONS['4-3-3'];
    return new E.Match({ home: Object.assign({}, team, { starters: D.lineup(team.squad, f) }), away: Object.assign({}, opp, { starters: D.lineup(opp.squad, f) }),
      formations: [f, f], humanTeam: humanOn === false ? null : 0, difficulty, halfLength: 1e6 });
  }
  const API = { DRILLS, Drill, setupMatch };
  root.FCDrills = API;
  if (typeof module !== 'undefined') module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
