/* FC 27 – football match engine: 11v11, ball physics, AI, goalkeepers, rules, stats.
   World units are metres. Team 0 attacks +x, team 1 attacks -x. */
(function (root) {
  'use strict';
  const W = 105, H = 68, GW = 7.32, GH = 2.44, G = 9.81, CY = H / 2;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), rnd = Math.random;
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  function unit(x, y) { const l = Math.hypot(x, y); return l < 1e-6 ? { x: 0, y: 0 } : { x: x / l, y: y / l }; }
  function segDist(px, py, ax, ay, bx, by) {
    const dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy || 1;
    const t = clamp(((px - ax) * dx + (py - ay) * dy) / l, 0, 1);
    return Math.hypot(px - ax - dx * t, py - ay - dy * t);
  }
  const DIFF = {
    amateur: { react: 0.8, acc: 0.6, tackle: 0.55, speed: 0.9 },
    pro: { react: 0.5, acc: 0.8, tackle: 0.8, speed: 0.96 },
    world: { react: 0.32, acc: 0.92, tackle: 1, speed: 1 },
    legend: { react: 0.2, acc: 1, tackle: 1.15, speed: 1.04 }
  };
  const ATT = new Set(['ST', 'LW', 'RW', 'CAM']), WIDE = new Set(['LB', 'RB', 'LM', 'RM', 'LW', 'RW']);
  const NO_OFFSIDE = new Set(['throwin', 'corner', 'goalkick']);
  const newStats = () => ({ poss: 0, shots: 0, onTarget: 0, passes: 0, passesOk: 0, tackles: 0, interceptions: 0, fouls: 0, corners: 0, crosses: 0, headers: 0, saves: 0, offsides: 0, yellow: 0, red: 0, assists: 0 });

  class Match {
    constructor(o) {
      this.teams = [o.home, o.away];
      this.human = o.humanTeam == null ? null : o.humanTeam;
      this.lock = o.lockIdx == null ? null : o.lockIdx; // Player Career: human controls only this starter
      this.diff = DIFF[o.difficulty] || DIFF.pro;
      this.halfReal = o.halfLength || 150;
      this.clock = 0; this.half = 1; this.score = [0, 0];
      this.events = []; this.flashQ = []; this.scorers = [];
      this.stats = [newStats(), newStats()];
      this.players = [];
      for (let t = 0; t < 2; t++) {
        this.teams[t].starters.forEach((pl, i) => {
          const [role, depth, lat] = o.formations[t][i];
          this.players.push({ team: t, i, role, depth, lat, num: pl.num || i + 1, name: pl.name, a: pl.attr, x: 0, y: 0, vx: 0, vy: 0, fx: 1, fy: 0,
            tx: 0, ty: 0, run: 0, stam: 1, cd: 0, tcd: 0, stun: 0, slide: 0, skill: 0, skillCD: 0, yc: 0, off: false, rank: 99, ai: { t: 0 } });
        });
      }
      this.ball = { x: W / 2, y: CY, z: 0, vx: 0, vy: 0, vz: 0, owner: null, last: null, lastTeam: null, passer: null, offside: null, shot: null, lastPass: null };
      this.input = { mx: 0, my: 0, sprint: false, shield: false, power: 0.6, aim: null, pressed: new Set() };
      this.swapped = false; this.sel = null; this.offLine = [W / 2, W / 2];
      this.firstKick = rnd() < 0.5 ? 0 : 1;
      this.act = this.players;
      this.setupKickoff(this.firstKick);
    }

    side(t) { return this.swapped ? 1 - t : t; } // 0 = defends left goal
    teamAt(s) { return this.swapped ? 1 - s : s; } // team defending goal side s
    dir(t) { return this.side(t) === 0 ? 1 : -1; }
    goalX(t) { return this.side(t) === 0 ? 0 : W; }
    oppGoalX(t) { return this.side(t) === 0 ? W : 0; }
    toWorld(t, depth, lat) { const l = this.side(t) === 0; return { x: l ? depth * W : W - depth * W, y: l ? lat * H : H - lat * H }; }
    inBox(t, x, y) { return (this.side(t) === 0 ? x < 16.5 : x > W - 16.5) && Math.abs(y - CY) < 20.16; }
    gk(t) { return this.players.find(p => p.team === t && p.role === 'GK' && !p.off); }
    minute() { return Math.max(1, Math.min(this.half === 1 ? 45 : 90, Math.ceil(this.clock))); }
    log(type, team, text) { this.events.push({ min: this.minute(), type, team, text }); }
    flash(text) { this.flashQ.push(text); }
    humanHasBall() { return this.human != null && this.ball.owner && this.ball.owner.team === this.human; }
    pressure(p) { let m = 99; for (const o of this.act) if (o.team !== p.team) m = Math.min(m, dist(o, p)); return m; }

    setupKickoff(t) {
      for (const p of this.players) {
        if (p.off) continue;
        const d = p.role === 'GK' ? 0.02 : Math.min(p.depth * 0.75, 0.46);
        const w = this.toWorld(p.team, d, p.lat);
        Object.assign(p, { x: w.x, y: w.y, vx: 0, vy: 0, fx: this.dir(p.team), fy: 0, slide: 0, cd: 0, stun: 0, manual: false });
      }
      const b = this.ball;
      Object.assign(b, { x: W / 2, y: CY, z: 0, vx: 0, vy: 0, vz: 0, shot: null, offside: null, passer: null, lastPass: null });
      const dir = this.dir(t);
      const taker = this.players.filter(p => p.team === t && !p.off && p.role !== 'GK').sort((a, c) => c.x * dir - a.x * dir)[0];
      taker.x = W / 2 - dir * 0.8; taker.y = CY;
      b.owner = taker; b.last = taker; b.lastTeam = t;
      this.state = 'kickoff'; this.stateT = 1.2; this.setPiece = 'kickoff'; this.taker = taker; this.restartTeam = t;
      if (this.human === t) this.sel = taker; else if (this.human != null) this.autoSwitch();
    }

    restart(type, t, x, y) {
      const b = this.ball, dir = this.dir(t);
      Object.assign(b, { x, y, z: 0, vx: 0, vy: 0, vz: 0, shot: null, offside: null, passer: null });
      let taker = type === 'goalkick' ? this.gk(t) : null;
      if (!taker) {
        const cands = this.players.filter(p => p.team === t && !p.off && p.role !== 'GK');
        if (type === 'penalty') cands.sort((a, c) => c.a.sho - a.a.sho);
        else cands.sort((a, c) => Math.hypot(a.x - x, a.y - y) - Math.hypot(c.x - x, c.y - y));
        taker = cands[0];
      }
      if (type === 'throwin') { taker.fx = 0; taker.fy = y < CY ? 1 : -1; taker.x = x; taker.y = y - taker.fy * 0.7; }
      else { taker.fx = dir; taker.fy = 0; taker.x = x - dir * 0.7; taker.y = y; }
      taker.vx = taker.vy = 0;
      for (const p of this.players) {
        if (p.off || p === taker) continue;
        p.slide = 0; p.stun = 0;
        if (type === 'penalty') {
          if (p.role === 'GK' && p.team !== t) { p.x = this.goalX(p.team) + this.dir(p.team) * 0.3; p.y = CY; continue; }
          const bx = this.goalX(1 - t);
          if (Math.abs(p.x - bx) < 18) p.x = bx + dir * -19;
        } else if (p.team !== t && type !== 'throwin') {
          const d = Math.hypot(p.x - x, p.y - y);
          if (d < 9.15) { const u = unit(p.x - x || 0.1, p.y - y); p.x = x + u.x * 9.2; p.y = y + u.y * 9.2; }
        }
      }
      if (type === 'freekick') this.buildWall(t, x, y);
      b.owner = taker; b.last = taker; b.lastTeam = t;
      this.state = 'restart'; this.stateT = type === 'penalty' ? 1.6 : 1.0; this.setPiece = type; this.taker = taker; this.restartTeam = t;
      if (this.human === t && taker.role !== 'GK') this.sel = taker; else if (this.human != null && this.human !== t) this.autoSwitch();
    }

    // Defensive wall for direct free kicks within shooting range.
    buildWall(t, x, y) {
      this.wall = null;
      const d = 1 - t, gx = this.goalX(d), gd = Math.hypot(gx - x, CY - y);
      if (gd > 32 || gd < 12) return;
      const u = unit(gx - x, CY - y), n = Math.max(2, Math.min(5, Math.round(6 - gd / 8)));
      const men = this.players.filter(p => p.team === d && !p.off && p.role !== 'GK')
        .sort((a, c) => Math.hypot(a.x - x, a.y - y) - Math.hypot(c.x - x, c.y - y)).slice(0, n);
      men.forEach((p, i) => {
        const off = (i - (n - 1) / 2) * 0.75;
        Object.assign(p, { x: x + u.x * 9.2 - u.y * off, y: y + u.y * 9.2 + u.x * off, vx: 0, vy: 0, fx: -u.x, fy: -u.y, inWall: true });
      });
      this.wall = { team: d, men };
    }

    startSecondHalf() { this.half = 2; this.swapped = true; this.log('whistle', null, 'Teams change ends'); this.clock = 45; this.state = 'play'; this.setupKickoff(1 - this.firstKick); }

    update(dt) {
      if (this.state === 'halftime' || this.state === 'fulltime') return;
      this.act = this.players.filter(p => !p.off);
      this.frameCalc();
      const s = this.state, pr = this.input.pressed;
      if (s === 'goal' || s === 'kickoff' || s === 'restart') {
        for (const p of this.act) p.manual = false;
        this.stateT -= dt;
        if (s === 'goal') {
          for (const p of this.act) { p.tx = p.x; p.ty = p.y; p.run = 0; }
          this.moveAll(dt); this.physics(dt);
          if (this.stateT <= 0) this.setupKickoff(this.kickoffTeam);
        } else {
          this.think(dt, true); this.moveAll(dt); this.physics(dt);
          if (this.stateT <= 0) this.state = 'play';
        }
        pr.clear(); return;
      }
      this.clock += dt * 45 / this.halfReal;
      const end = this.half === 1 ? 45 : 90;
      const humanHold = this.setPiece && this.human === this.restartTeam && this.ball.owner === this.taker;
      if (this.clock >= end && !this.ball.shot && (!this.setPiece || humanHold)) {
        this.clock = end; this.state = this.half === 1 ? 'halftime' : 'fulltime';
        this.log('whistle', null, this.half === 1 ? 'Half-time' : 'Full-time');
        pr.clear(); return;
      }
      const pt = this.ball.owner ? this.ball.owner.team : this.ball.lastTeam;
      if (pt != null) this.stats[pt].poss += dt;
      if (this.human != null) this.humanControl(dt);
      this.think(dt, false);
      this.moveAll(dt);
      this.physics(dt);
      if (this.state === 'play') this.contacts();
      if (this.state === 'play') this.bounds();
      pr.clear();
    }

    lockedP() { return this.lock != null && this.human != null ? this.players.find(q => q.team === this.human && q.i === this.lock && !q.off) : null; }
    frameCalc() {
      const b = this.ball, lp = this.lockedP(); if (lp) this.sel = lp;
      this.ballPred = b.owner ? { x: b.owner.x, y: b.owner.y } : { x: b.x + b.vx * 0.35, y: b.y + b.vy * 0.35 };
      for (let t = 0; t < 2; t++) {
        const dir = this.dir(t);
        const opp = this.act.filter(p => p.team !== t).map(p => p.x * dir).sort((a, c) => c - a);
        this.offLine[t] = Math.max(opp[1] != null ? opp[1] : -1e9, (W / 2) * dir) * dir;
        const mates = this.act.filter(p => p.team === t && p.role !== 'GK' && !(this.human === t && p === this.sel));
        mates.sort((a, c) => dist(a, this.ballPred) - dist(c, this.ballPred));
        this.act.forEach(p => { if (p.team === t) p.rank = 99; });
        mates.forEach((p, i) => { p.rank = i; });
      }
    }

    isOffside(q, t) {
      if (this.noOffside || (this.setPiece && NO_OFFSIDE.has(this.setPiece))) return false;
      const dir = this.dir(t);
      return (q.x - W / 2) * dir > 0 && (q.x - this.ball.x) * dir > 0.2 && (q.x - this.offLine[t]) * dir > 0.3;
    }

    /* ---------- human control ---------- */
    humanControl() {
      for (const q of this.act) { q.manual = false; q.shield = false; }
      const b = this.ball, inp = this.input, pr = inp.pressed;
      const lp = this.lockedP();
      if (lp) this.sel = lp;
      else if (!this.sel || this.sel.off || this.sel.role === 'GK' || this.sel.team !== this.human) this.autoSwitch();
      const p = this.sel; if (!p) return;
      if (!lp && !b.owner && b.lastTeam !== this.human) {
        const near = this.act.filter(q => q.team === this.human && q.role !== 'GK').sort((a, c) => dist(a, b) - dist(c, b))[0];
        if (near && near !== p && dist(p, b) > dist(near, b) + 6) this.sel = near;
      }
      p.manual = true;
      const locked = this.setPiece && b.owner === p;
      let mx = inp.mx, my = inp.my; const ml = Math.hypot(mx, my); if (ml > 1) { mx /= ml; my /= ml; }
      if (!b.owner && b.cross && b.lastTeam === this.human && ml < 0.2 && !lp) { const u = unit(b.cross.x - p.x, b.cross.y - p.y), dd = dist(p, b.cross); if (dd > 0.6) { mx = u.x * Math.min(1, dd / 3); my = u.y * Math.min(1, dd / 3); } } // auto-attack own cross
      p.mvx = locked ? 0 : mx; p.mvy = locked ? 0 : my; p.sprinting = inp.sprint;
      p.shield = inp.shield && b.owner === p;
      if (locked && ml > 0.2) { p.fx = mx / Math.max(ml, 1e-6); p.fy = my / Math.max(ml, 1e-6); }
      const aim = inp.aim ? unit(inp.aim.x - p.x, inp.aim.y - p.y) : ml > 0.2 ? unit(mx, my) : { x: p.fx, y: p.fy };
      if (b.owner === p) {
        if (pr.has('pass')) this.humanPass(p, aim, 'pass');
        else if (pr.has('through')) this.humanPass(p, aim, 'through');
        else if (pr.has('lob')) this.humanPass(p, aim, 'lob');
        else if (pr.has('shoot')) this.humanShoot(p, inp.power, inp.aim, my);
        else if ((pr.has('skill') || pr.has('switch')) && !locked) this.skillMove(p, aim);
      } else {
        if (pr.has('pass') || pr.has('tackle')) this.tackle(p);
        if (pr.has('shoot')) { if (ml > 0.2) { p.fx = mx / ml; p.fy = my / ml; } this.slideTackle(p); }
        if (pr.has('switch')) this.switchPlayer();
      }
      inp.aim = null;
    }

    humanPass(p, aim, type) {
      let best = null, bs = -1e9;
      for (const q of this.act) {
        if (q.team !== p.team || q === p) continue;
        const dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy); if (d < 2) continue;
        const cos = (dx * aim.x + dy * aim.y) / d; if (cos < 0.5) continue;
        let lane = 9; for (const o of this.act) if (o.team !== p.team) lane = Math.min(lane, segDist(o.x, o.y, p.x, p.y, q.x, q.y));
        const s = cos * 2.4 - d / (type === 'pass' ? 30 : 45) - (q.role === 'GK' ? 1 : 0) + (type === 'lob' ? 0 : Math.min(lane, 4) * 0.12); // pass assist: prefer open lanes
        if (s > bs) { bs = s; best = q; }
      }
      if (!best) { const L = type === 'lob' ? 25 : 12; return this.kick(p, p.x + aim.x * L, p.y + aim.y * L, type); }
      const lead = 0.25 + Math.min(Math.hypot(best.x - p.x, best.y - p.y), 30) / 60; // lead moving receivers by travel time
      let tx = best.x + best.vx * lead, ty = best.y + best.vy * lead;
      if (type === 'through') {
        const f = Math.hypot(best.vx, best.vy) > 2 ? unit(best.vx, best.vy) : { x: this.dir(p.team), y: 0 };
        tx = best.x + f.x * 8; ty = best.y + f.y * 8;
      }
      this.kick(p, clamp(tx, 1, W - 1), clamp(ty, 1, H - 1), type);
      const gx = this.oppGoalX(p.team), dir = this.dir(p.team);
      if (type === 'lob' && (gx - p.x) * dir < 32 && Math.abs(p.y - CY) > 10 && (gx - tx) * dir < 20 && Math.abs(ty - CY) < 16) { this.loft(tx, ty); this.stats[p.team].crosses = (this.stats[p.team].crosses || 0) + 1; } // human cross
      if (best.role !== 'GK') this.sel = best;
    }

    humanShoot(p, power, aimPt, my) {
      let ty;
      if (aimPt) ty = clamp(aimPt.y, CY - GW / 2 - 1, CY + GW / 2 + 1);
      else if (Math.abs(my) > 0.2) ty = CY + clamp(my, -1, 1) * (GW / 2 - 0.5);
      else { const g = this.gk(1 - p.team), gy = g ? g.y : CY, side = Math.abs(gy - CY) > 0.8 ? (gy < CY ? 1 : -1) : p.y < CY ? 1 : -1; ty = CY + side * (GW / 2 - 1.6); } // open side: away from the keeper, else far post
      this.kick(p, this.oppGoalX(p.team), ty, 'shoot', power);
    }

    switchPlayer() {
      const c = this.act.filter(q => q.team === this.human && q.role !== 'GK' && q !== this.sel)
        .sort((a, b) => dist(a, this.ballPred) - dist(b, this.ballPred));
      if (c[0]) this.sel = c[0];
    }
    autoSwitch() {
      const c = this.act.filter(q => q.team === this.human && q.role !== 'GK' && !q.off)
        .sort((a, b) => dist(a, this.ballPred || this.ball) - dist(b, this.ballPred || this.ball));
      this.sel = c[0] || null;
    }

    /* ---------- actions ---------- */
    kick(p, tx, ty, type, power) {
      const b = this.ball, t = p.team, dir = this.dir(t);
      power = power == null ? 0.7 : power;
      const d = Math.hypot(tx - p.x, ty - p.y) || 1;
      const skill = (type === 'shoot' ? p.a.sho : p.a.pas) / 100;
      const acc = this.human === t ? 1 : this.diff.acc;
      const press = this.pressure(p);
      let err = (1 - skill) * 0.22 + (press < 2 ? 0.05 : 0) + (type === 'shoot' ? power * 0.06 : 0) + (p.stam < 0.4 ? 0.03 : 0);
      err *= 2 - acc;
      const ang = Math.atan2(ty - p.y, tx - p.x) + (rnd() * 2 - 1) * err;
      let spd, vz = 0;
      if (type === 'pass') spd = clamp(d * 0.95 + 9, 10, 31);
      else if (type === 'through') spd = clamp(d * 0.95 + 7, 10, 30);
      else if (type === 'shoot') { spd = 17 + power * 13 + p.a.sho * 0.04; vz = 0.6 + power * power * 4.2 + rnd() * 1.2 + Math.max(0, power - 0.85) * 20; }
      else { const T = clamp(d / 17, 0.7, 2.3); vz = G * T / 2; spd = d / T; }
      if (type === 'shoot' && this.setPiece === 'freekick' && d > 14) { // direct free kick: dipping shot over the wall
        spd = 16 + d * 0.25 + power * 3; const tw = 9.2 / spd, hw = 1.55 + power * 0.6 + rnd() * 0.35;
        vz = (hw + 0.5 * G * tw * tw) / tw;
      }
      b.owner = null; b.vx = Math.cos(ang) * spd; b.vy = Math.sin(ang) * spd; b.vz = vz; b.z = 0.05;
      b.x = p.x + Math.cos(ang) * 0.8; b.y = p.y + Math.sin(ang) * 0.8;
      b.last = p; b.lastTeam = t; p.cd = 0.3; b.cross = false;
      if (type === 'shoot') {
        b.passer = null; b.offside = null; this.stats[t].shots++;
        const lx = this.oppGoalX(t), tl = Math.abs((lx - b.x) / (b.vx || 1e-6));
        const yAt = b.y + b.vy * tl, zAt = vz * tl - 0.5 * G * tl * tl;
        const onT = Math.abs(yAt - CY) < GW / 2 && zAt < GH && b.vx * dir > 0;
        b.shot = { team: t, shooter: p, onTarget: onT };
        if (onT) this.stats[t].onTarget++;
      } else {
        b.shot = null; b.passer = p; this.stats[t].passes++;
        b.target = this.passTarget(p, b);
        b.offside = new Set(this.act.filter(q => q.team === t && q !== p && this.isOffside(q, t)));
      }
      if (type === 'shoot') b.target = null;
      this.setPiece = null;
    }

    passTarget(p, b) {
      const u = unit(b.vx, b.vy); let best = null, bs = 1e9;
      for (const q of this.act) {
        if (q.team !== p.team || q === p) continue;
        const along = (q.x - b.x) * u.x + (q.y - b.y) * u.y; if (along < 0) continue;
        const off = Math.abs((q.x - b.x) * u.y - (q.y - b.y) * u.x), s = off * 2 + along * 0.1;
        if (s < bs) { bs = s; best = q; }
      }
      return best;
    }

    tackle(p) {
      const o = this.ball.owner;
      if (!o || o.team === p.team || p.tcd > 0 || this.setPiece) return false;
      p.tcd = 0.9;
      if (dist(p, o) > 1.9) return false;
      const imm = o.skill > 0 ? 0.35 : 0, shield = o.shield ? (o.a.phy - 50) * 0.006 : 0;
      let ch = 0.42 + (p.a.def - o.a.dri) * 0.012 - imm - shield;
      if (this.human != null && this.human !== p.team) ch *= this.diff.tackle;
      ch = clamp(ch, 0.08, 0.85);
      if (rnd() < ch) {
        const b = this.ball, u = unit(p.fx, p.fy);
        b.owner = null; b.vx = u.x * 5 + o.vx * 0.3; b.vy = u.y * 5 + o.vy * 0.3;
        b.last = p; b.lastTeam = p.team; b.passer = null; b.shot = null; b.offside = null;
        o.cd = 0.5; this.stats[p.team].tackles++;
        return true;
      }
      if (rnd() < 0.12 && !imm) { this.foul(p, o, false); return true; }
      p.stun = 0.25; return false;
    }

    slideTackle(p) {
      if (p.slide > 0 || p.stun > 0 || this.setPiece) return;
      const sp = Math.max(Math.hypot(p.vx, p.vy), 5) + 3;
      p.vx = p.fx * sp; p.vy = p.fy * sp; p.slide = 0.55; p.slideDone = false;
    }

    skillMove(p, aim) {
      if (p.skillCD > 0) return;
      const side = rnd() < 0.5 ? 1 : -1, perp = { x: -p.fy * side, y: p.fx * side };
      const dx = Math.abs(aim.x * p.fx + aim.y * p.fy) > 0.9 ? perp : aim;
      p.vx += dx.x * 4.5; p.vy += dx.y * 4.5;
      p.skill = 0.25 + p.a.dri * 0.004; p.skillCD = 1.4;
    }

    foul(by, vic, slide) {
      this.stats[by.team].fouls++;
      let card = null; const r = rnd();
      if (slide) card = r < 0.04 ? 'red' : r < 0.34 ? 'yellow' : null;
      else if (r < 0.06) card = 'yellow';
      if (card === 'yellow') { by.yc++; this.stats[by.team].yellow++; this.log('yellow', by.team, by.name + ' booked'); if (by.yc >= 2) card = 'red'; }
      if (card === 'red') {
        this.stats[by.team].red++; by.off = true; by.x = -10; by.y = -10;
        this.log('red', by.team, by.name + ' sent off'); if (this.sel === by) this.sel = null;
      }
      this.flash(card === 'red' ? 'RED CARD' : card === 'yellow' ? 'YELLOW CARD' : 'FOUL');
      if (this.ball.owner === by) this.ball.owner = null;
      const t = vic.team;
      if (this.inBox(by.team, vic.x, vic.y)) {
        this.flash('PENALTY!'); this.log('penalty', t, 'Penalty to ' + this.teams[t].name);
        this.restart('penalty', t, this.side(by.team) === 0 ? 11 : W - 11, CY);
      } else this.restart('freekick', t, clamp(vic.x, 1, W - 1), clamp(vic.y, 1, H - 1));
    }

    /* ---------- AI ---------- */
    think(dt, frozen) {
      const b = this.ball, poss = b.owner ? b.owner.team : null;
      for (const p of this.act) {
        if (p.manual) continue;
        if (frozen && p === this.taker) { p.tx = p.x; p.ty = p.y; p.run = 0; continue; }
        if (p.inWall) { if (frozen || b.owner === this.taker) { p.tx = p.x; p.ty = p.y; p.run = 0; continue; } p.inWall = false; }
        if (p.role === 'GK') { this.aiGK(p, dt, frozen); continue; }
        if (b.owner === p) { if (frozen) { p.tx = p.x; p.ty = p.y; p.run = 0; } else this.aiCarrier(p, dt); continue; }
        this.aiOff(p, dt, poss, frozen);
      }
    }

    aiCarrier(p, dt) {
      const t = p.team, dir = this.dir(t), gx = this.oppGoalX(t), sp = this.setPiece;
      p.ai.t -= dt;
      if (p.ai.t > 0 && !sp) { this.dribbleMove(p); return; }
      if (sp && p.ai.t > 0) { p.tx = p.x; p.ty = p.y; p.run = 0; return; }
      const react = this.human === t ? 0.3 : this.diff.react;
      p.ai.t = react * (0.6 + rnd() * 0.8);
      if (sp === 'penalty') return this.aiShoot(p, 0.75);
      if (sp === 'corner') { const cx = gx - dir * (6 + rnd() * 6), cy = CY + (rnd() - 0.5) * 12; this.kick(p, cx, cy, 'lob'); this.loft(cx, cy); return; }
      const dG = Math.hypot(gx - p.x, CY - p.y), press = this.pressure(p);
      if (!sp || sp === 'freekick') {
        if (dG < (sp ? 28 : 30)) {
          const angle = Math.abs(CY - p.y) / Math.max(1, Math.abs(gx - p.x));
          let ch = (1 - dG / 31) * 1.1 - this.blockers(p, gx) * 0.22 - (angle > 1.3 ? 0.4 : 0) + (press < 2.2 ? 0.15 : 0);
          if (dG < 12) ch += 0.3;
          if (rnd() < ch) return this.aiShoot(p, dG > 18 ? 0.85 : 0.65);
        }
      }
      if (!sp && this.tryCross(p, gx, dir, press)) return;
      const opt = this.bestPass(p);
      const space = this.spaceAhead(p);
      if (!sp && space > 7 && press > 4 && (!opt || opt.score < 0.9)) return this.dribbleMove(p);
      if (opt && (sp || opt.score > 0.62 || (press < 3.2 && opt.score > 0.05) || press < 1.8)) return this.kick(p, opt.tx, opt.ty, opt.type);
      if (sp) {
        const q = this.act.filter(m => m.team === t && m !== p).sort((a, c) => dist(a, p) - dist(c, p))[0];
        if (q) return this.kick(p, q.x, q.y, dist(p, q) > 25 ? 'lob' : 'pass');
      }
      if (press < 1.6 && (p.x - this.goalX(t)) * dir < 20) {
        if (press < 1.1 && rnd() < 0.3) return this.kick(p, this.goalX(t) - dir * 4, p.y < CY ? -6 : H + 6, 'clear'); // sliced clearance behind
        return this.kick(p, p.x + dir * 35, CY + (rnd() - 0.5) * 40, 'clear');
      }
      if (press < 2 && p.a.dri > 72 && rnd() < 0.3) this.skillMove(p, { x: dir, y: 0 });
      this.dribbleMove(p);
    }

    tryCross(p, gx, dir, press) { // wide final-third delivery into the box
      const toLine = (gx - p.x) * dir, wide = Math.abs(p.y - CY);
      if (toLine > 30 || toLine < 1 || wide < 12) return false;
      const box = this.act.filter(q => q.team === p.team && q !== p && q.role !== 'GK' && (gx - q.x) * dir < 22 && (gx - q.x) * dir > 2 && Math.abs(q.y - CY) < 16);
      if (!box.length || rnd() > (toLine < 12 ? 0.75 : 0.4) + (press < 2.5 ? 0.15 : 0)) return false;
      const q = box[(rnd() * box.length) | 0];
      const cx = gx - dir * (5 + rnd() * 6), cy = q.y + (CY - q.y) * 0.3 + (rnd() - 0.5) * 4;
      const blk = this.act.find(o => o.team !== p.team && o.role !== 'GK' && dist(o, p) < 2.2);
      if (blk && rnd() < 0.3) { // blocked cross, deflected out for a corner
        this.kick(p, cx, cy, 'pass'); const b = this.ball;
        b.vx = dir * (4 + rnd() * 3); b.vy = (p.y < CY ? -1 : 1) * (5 + rnd() * 4); b.vz = 1 + rnd() * 2; b.passer = null; b.target = null; b.last = blk; b.lastTeam = blk.team;
        return true;
      }
      this.kick(p, cx, cy, 'lob'); this.loft(cx, cy); this.stats[p.team].crosses = (this.stats[p.team].crosses || 0) + 1;
      return true;
    }

    loft(cx, cy) { // re-shape a lofted delivery so it drops through head height at (cx, cy)
      const b = this.ball, d = Math.hypot(cx - b.x, cy - b.y), u = unit(b.vx, b.vy), T = 1.23 * (1 + (rnd() - 0.5) * 0.15), spd = d / T * 1.07;
      b.vx = u.x * spd; b.vy = u.y * spd; b.vz = 7.5; b.cross = { x: b.x + u.x * d, y: b.y + u.y * d };
    }

    header(p) { // airborne ball at head height: header on goal, clearance or knock-down
      const b = this.ball, t = p.team, dir = this.dir(t), gx = this.oppGoalX(t), z = b.z;
      const dG = Math.hypot(gx - p.x, CY - p.y), attack = b.lastTeam === t && (gx - p.x) * dir < 16 && dG < 16;
      const passer = b.passer && b.passer.team === t ? b.passer : null;
      if (b.offside && b.offside.has(p) && passer) {
        this.stats[t].offsides++; this.log('offside', t, p.name + ' offside'); this.flash('OFFSIDE');
        return this.restart('freekick', 1 - t, clamp(p.x, 1, W - 1), clamp(p.y, 1, H - 1));
      }
      if (passer) { this.stats[t].passesOk++; b.lastPass = { from: passer, to: p }; }
      else if (b.passer) this.stats[t].interceptions++;
      if (attack) {
        const g = this.gk(1 - t), side = g ? (g.y < CY ? 1 : -1) : rnd() < 0.5 ? 1 : -1;
        const skill = (p.a.sho * 0.6 + (p.a.phy || 60) * 0.4) / 100, err = (1 - skill) * 0.5 + 0.08;
        const hy = this.humanHead(p), ty = hy != null ? CY + hy * (GW / 2 - 0.8) : CY + side * (GW / 2 - 0.5 - rnd() * 1.5), ang = Math.atan2(ty - p.y, gx - p.x) + (rnd() * 2 - 1) * err;
        const spd = 13 + skill * 7, tl = dG / spd, vz = (0.6 + rnd() * 1.2 - z + 0.5 * G * tl * tl) / tl;
        b.vx = Math.cos(ang) * spd; b.vy = Math.sin(ang) * spd; b.vz = vz;
        this.stats[t].shots++;
        const yAt = b.y + b.vy * tl, zAt = z + vz * tl - 0.5 * G * tl * tl, onT = Math.abs(yAt - CY) < GW / 2 && zAt < GH && zAt > -0.5;
        b.shot = { team: t, shooter: p, onTarget: onT, header: true };
        if (onT) this.stats[t].onTarget++;
        this.stats[t].headers = (this.stats[t].headers || 0) + 1;
        b.passer = null; b.offside = null; b.target = null;
      } else {
        const own = (p.x - this.goalX(t)) * dir < 30, glance = own && (p.x - this.goalX(t)) * dir < 14 && rnd() < 0.35;
        if (glance) { // flicked behind under pressure: corner
          b.vx = -dir * (6 + rnd() * 4); b.vy = (p.y < CY ? -1 : 1) * (3 + rnd() * 4); b.vz = 2 + rnd() * 2;
          b.shot = null; b.passer = null; b.offside = null; b.target = null; b.last = p; b.lastTeam = t; b.cross = false; p.cd = 0.4; return;
        }
        const hd = this.humanHead(p, true);
        const u = hd ? hd : own ? unit(dir, (p.y - CY) * 0.04) : unit(dir * 0.8 + (b.vx < 0 ? 0.2 : -0.2) * dir, (CY - p.y) * 0.03);
        const spd = own ? 13 + rnd() * 5 : 7 + rnd() * 3;
        b.vx = u.x * spd; b.vy = u.y * spd + (rnd() - 0.5) * 4; b.vz = own ? 3 + rnd() * 2 : 1 + rnd();
        b.shot = null; b.passer = own ? null : p; b.offside = own ? null : new Set(this.act.filter(q => q.team === t && q !== p && this.isOffside(q, t))); b.target = null;
      }
      b.last = p; b.lastTeam = t; b.cross = false; p.cd = 0.4; if (attack) this.flash('HEADER!');
    }

    humanHead(p, vec) { // human header direction from the stick: -1..1 across goal, or a direction vector
      if (this.human !== p.team || p !== this.sel) return null;
      const { mx, my } = this.input, ml = Math.hypot(mx, my);
      if (vec) return ml > 0.2 ? unit(mx, my) : null;
      return ml > 0.2 ? clamp(my / Math.max(ml, 1e-6), -1, 1) : null;
    }

    dribbleMove(p) {
      const dir = this.dir(p.team);
      const fin = (p.x - this.goalX(p.team)) * dir > W * 0.65;
      const flank = WIDE.has(p.role) && Math.abs(p.y - CY) > 11 && !this.setPiece; // wide men go down the line to cross
      let tx = p.x + dir * 10, ty = p.y + (CY - p.y) * (flank ? 0.05 : fin ? 0.6 : 0.25), rx = 0, ry = 0;
      for (const o of this.act) {
        if (o.team === p.team) continue;
        const dx = p.x - o.x, dy = p.y - o.y, d = Math.hypot(dx, dy) || 0.1;
        if (d < 7) { const w = (7 - d) / 7; ry += (dy / d) * w * 8; rx += (dx / d) * w * 3; }
      }
      p.tx = clamp(tx + rx, 1, W - 1); p.ty = clamp(ty + ry, 3, H - 3); p.run = 0.9;
    }

    spaceAhead(p) {
      const dir = this.dir(p.team); let m = 99;
      for (const o of this.act) if (o.team !== p.team && (o.x - p.x) * dir > -1) m = Math.min(m, dist(o, p));
      return m;
    }

    blockers(p, gx) {
      let n = 0;
      for (const o of this.act) if (o.team !== p.team && o.role !== 'GK' && segDist(o.x, o.y, p.x, p.y, gx, CY) < 1.5) n++;
      return n;
    }

    bestPass(p) {
      const t = p.team, dir = this.dir(t); let best = null;
      const consider = (o) => { if (!best || o.score > best.score) best = o; };
      for (const q of this.act) {
        if (q.team !== t || q === p) continue;
        const d = dist(p, q); if (d < 5 || d > 48 || this.isOffside(q, t)) continue;
        const open = this.pressure(q), prog = (q.x - p.x) * dir;
        let lane = 99;
        for (const o of this.act) if (o.team !== t) lane = Math.min(lane, segDist(o.x, o.y, p.x, p.y, q.x, q.y));
        let type = 'pass', score = prog / 18 + Math.min(open, 8) / 14 - d / 70 - (q.role === 'GK' ? 0.6 : 0) + (ATT.has(q.role) ? 0.05 : 0);
        if (lane < 1.3 + d * 0.03) { if (d > 14 && open > 3.5) { type = 'lob'; score -= 0.18; } else continue; }
        consider({ q, type, score, tx: q.x + q.vx * 0.4, ty: q.y + q.vy * 0.4 });
        if ((ATT.has(q.role) || WIDE.has(q.role)) && prog > 3) {
          const lx = q.x + dir * 8, ly = q.y + (CY - q.y) * 0.15;
          if (lx < 2 || lx > W - 2) continue;
          let room = 99, lane2 = 99;
          for (const o of this.act) if (o.team !== t) { room = Math.min(room, Math.hypot(o.x - lx, o.y - ly)); lane2 = Math.min(lane2, segDist(o.x, o.y, p.x, p.y, lx, ly)); }
          if (room > 4 && lane2 > 1.6) consider({ q, type: 'through', score: ((lx - p.x) * dir) / 18 + Math.min(room, 8) / 16 - 0.05, tx: lx, ty: ly });
        }
      }
      return best;
    }

    aiShoot(p, power) {
      const g = this.gk(1 - p.team), side = g ? (g.y < CY ? 1 : -1) : rnd() < 0.5 ? 1 : -1;
      this.kick(p, this.oppGoalX(p.team), CY + side * (GW / 2 - 0.6 - rnd() * 1.2), 'shoot', power);
    }

    aiOff(p, dt, poss, frozen) {
      const t = p.team, dir = this.dir(t), b = this.ball;
      const l = this.side(t) === 0, bp = l ? b.x / W : 1 - b.x / W, by = l ? b.y / H : 1 - b.y / H, att = poss === t;
      if (frozen && (this.setPiece === 'kickoff' || this.setPiece === 'penalty')) { p.tx = p.x; p.ty = p.y; p.run = 0; return; }
      const depth = clamp(0.06 + p.depth * 0.6 + (bp - 0.5) * 0.55 + (att ? 0.08 + p.depth * 0.12 : -0.04), 0.05, 0.93);
      const lat = clamp(p.lat * 0.78 + by * 0.22 + (att && WIDE.has(p.role) ? (p.lat < 0.5 ? -0.06 : 0.06) : 0), 0.04, 0.96);
      const w = this.toWorld(t, depth, lat);
      let tx = w.x, ty = w.y, run = 0.7;
      if (this.setPiece === 'corner' && t === this.restartTeam && (ATT.has(p.role) || p.role === 'CB' || p.role === 'CM')) {
        tx = this.oppGoalX(t) - dir * (5 + p.depth * 10); ty = CY + (p.lat - 0.5) * 18; run = 0.8;
      } else if (b.cross && !b.owner && !frozen && (b.lastTeam === t ? ATT.has(p.role) || p.role === 'CB' : p.role === 'CB' || p.rank < 2)) {
        const j = p.role === 'ST' || (b.lastTeam !== t && p.rank === 0) ? 0 : 3.5; // attack the delivery / defend it
        tx = b.cross.x + (p.lat - 0.5) * j; ty = b.cross.y + (p.depth - 0.5) * j; run = 1;
      } else if (att) {
        if (!frozen && (ATT.has(p.role) || p.role === 'LM' || p.role === 'RM')) {
          p.ai.run = (p.ai.run || 0) - dt;
          if (p.ai.run <= 0) { p.ai.run = 2 + rnd() * 3; p.ai.runOn = rnd() < 0.45; }
          if (p.ai.runOn) { tx = p.x + dir * 12; run = 1; }
        }
        const car = b.owner, gxa = this.oppGoalX(t);
        if (!frozen && car && car !== p && (gxa - car.x) * dir < 36 && Math.abs(car.y - CY) > 11 && (ATT.has(p.role) || (p.role === 'CM' && p.depth > 0.5))) {
          tx = gxa - dir * (6 + p.depth * 4 + (p.lat - 0.5) * 4); ty = CY + (p.lat - 0.5) * 14 + (car.y < CY ? 2 : -2); run = 1;
        }
        const lim = Math.max(this.offLine[t] * dir, b.x * dir) - 0.4;
        if (tx * dir > lim) tx = lim * dir;
      } else if (poss === 1 - t && !frozen && b.owner) {
        const car = b.owner, gxo = this.goalX(t);
        if (p.rank === 0) {
          const u = unit(gxo - car.x, CY - car.y);
          tx = car.x + u.x; ty = car.y + u.y; run = 1;
          const d = dist(p, car), k = this.human === t || this.human == null ? 1 : this.diff.tackle;
          if (d < 1.7 && p.tcd <= 0 && rnd() < dt * 2.2 * k) this.tackle(p);
          else if (d > 1.6 && d < 3.2 && p.tcd <= 0 && rnd() < dt * 0.2) { const f = unit(b.x - p.x, b.y - p.y); p.fx = f.x; p.fy = f.y; this.slideTackle(p); p.tcd = 2; }
        } else if (p.rank === 1) { tx = car.x + (gxo - car.x) * 0.25; ty = car.y + (CY - car.y) * 0.3; run = 0.85; }
        else {
          let m = null, md = 13;
          for (const o of this.act) if (o.team !== t) { const d = Math.hypot(o.x - tx, o.y - ty); if (d < md) { md = d; m = o; } }
          if (m) { const u = unit(gxo - m.x, CY - m.y); tx = tx * 0.35 + (m.x + u.x * 1.5) * 0.65; ty = ty * 0.35 + (m.y + u.y * 1.5) * 0.65; run = 0.85; }
        }
      } else if (poss == null && !frozen && (p.rank === 0 || b.target === p)) {
        const la = b.target === p ? Math.min(1.2, dist(p, b) / 12) : 0.35;
        tx = b.x + b.vx * la; ty = b.y + b.vy * la; run = 1;
      }
      p.tx = clamp(tx, 0.5, W - 0.5); p.ty = clamp(ty, 0.5, H - 0.5); p.run = run;
    }

    aiGK(p, dt, frozen) {
      const t = p.team, dir = this.dir(t), lx = this.goalX(t), b = this.ball;
      if (b.owner === p) {
        p.tx = p.x; p.ty = p.y; p.run = 0;
        if (frozen) return;
        p.ai.hold = (p.ai.hold || 0) - dt;
        if (p.ai.hold <= 0) {
          const opt = this.bestPass(p);
          if (opt && opt.score > -0.2 && opt.type !== 'through') this.kick(p, opt.tx, opt.ty, opt.type === 'pass' && dist(p, opt.q) > 30 ? 'lob' : opt.type);
          else this.kick(p, lx + dir * 55, CY + (rnd() - 0.5) * 30, 'clear');
        }
        return;
      }
      p.diving = false;
      let tx, ty, run = 0.8;
      if (b.shot && b.shot.team !== t && b.vx * dir < 0) {
        const tl = (lx + dir * 0.6 - b.x) / b.vx;
        if (tl > 0 && tl < 2) {
          tx = lx + dir * 0.7; ty = clamp(b.y + b.vy * tl, CY - GW / 2 - 0.5, CY + GW / 2 + 0.5); run = 1;
          if (Math.abs(ty - p.y) > 1.2 && tl < 0.7) p.diving = true;
        }
      }
      if (tx === undefined) {
        if (!b.owner && !b.shot && this.inBox(t, b.x, b.y) && dist(p, b) < 12) { tx = b.x; ty = b.y; run = 1; }
        else {
          const dx = b.x - lx, dy = b.y - CY, d = Math.hypot(dx, dy) || 1, r = clamp(d / 7, 0.8, 5);
          tx = lx + (dx / d) * r; ty = clamp(CY + (dy / d) * r * 0.7, CY - GW / 2, CY + GW / 2);
        }
      }
      if (frozen && this.setPiece === 'penalty') { tx = lx + dir * 0.3; ty = CY; }
      p.tx = tx; p.ty = ty; p.run = run;
    }

    /* ---------- movement & physics ---------- */
    moveAll(dt) {
      for (const p of this.act) {
        p.cd = Math.max(0, p.cd - dt); p.tcd = Math.max(0, p.tcd - dt); p.skill = Math.max(0, p.skill - dt); p.skillCD = Math.max(0, p.skillCD - dt);
        const k = this.human != null && this.human !== p.team ? this.diff.speed : 1;
        let top = (6.0 + p.a.pac * 0.04) * k * (0.78 + 0.22 * p.stam);
        if (this.ball.owner === p) top *= 0.84 + p.a.dri * 0.0012;
        if (p.shield) top *= 0.55;
        if (p.diving) top *= 1.5;
        let dvx = 0, dvy = 0, sprint = false;
        if (p.slide > 0) {
          p.slide -= dt; const f = Math.exp(-2.2 * dt); p.vx *= f; p.vy *= f;
          if (p.slide <= 0) p.stun = 0.5;
          dvx = p.vx; dvy = p.vy;
        } else if (p.stun > 0) { p.stun -= dt; }
        else if (p.manual) { sprint = p.sprinting; const s = top * (sprint ? 1 : 0.72); dvx = p.mvx * s; dvy = p.mvy * s; }
        else {
          const dx = p.tx - p.x, dy = p.ty - p.y, d = Math.hypot(dx, dy);
          if (d > 0.3) { const s = top * p.run * Math.min(1, d / 1.5); dvx = (dx / d) * s; dvy = (dy / d) * s; sprint = p.run > 0.9; }
        }
        p.stam = clamp(p.stam + (sprint && Math.hypot(dvx, dvy) > 1 ? -0.012 : 0.005) * dt, 0.2, 1);
        if (p.slide <= 0) {
          const ax = dvx - p.vx, ay = dvy - p.vy, al = Math.hypot(ax, ay), maxA = (9 + p.a.pac * 0.05) * (p.diving ? 2 : 1) * dt;
          if (al > maxA) { p.vx += (ax / al) * maxA; p.vy += (ay / al) * maxA; } else { p.vx = dvx; p.vy = dvy; }
        }
        p.x = clamp(p.x + p.vx * dt, -2, W + 2); p.y = clamp(p.y + p.vy * dt, -2, H + 2);
        if (p.role === 'GK') p.x = this.side(p.team) === 0 ? Math.max(p.x, 0.4) : Math.min(p.x, W - 0.4);
        const sp = Math.hypot(p.vx, p.vy);
        if (sp > 0.4 && p.slide <= 0 && !(this.setPiece && this.ball.owner === p)) {
          const r = Math.min(1, dt * 10), f = unit(p.fx + (p.vx / sp - p.fx) * r, p.fy + (p.vy / sp - p.fy) * r);
          if (f.x || f.y) { p.fx = f.x; p.fy = f.y; }
        }
      }
      const a = this.act;
      for (let i = 0; i < a.length; i++) for (let j = i + 1; j < a.length; j++) {
        const p = a[i], q = a[j], dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy);
        if (d < 0.9 && d > 1e-4) { const push = (0.9 - d) / 2; p.x -= (dx / d) * push; p.y -= (dy / d) * push; q.x += (dx / d) * push; q.y += (dy / d) * push; }
      }
    }

    physics(dt) {
      const b = this.ball;
      if (b.owner) {
        const p = b.owner, reach = p.role === 'GK' ? 0.5 : 0.7;
        if (p.role === 'GK') { b.x = p.x + this.dir(p.team) * reach; b.y = p.y; }
        else { b.x = p.x + p.fx * reach; b.y = p.y + p.fy * reach; }
        b.z = 0; b.vx = p.vx; b.vy = p.vy; b.vz = 0; return;
      }
      const px = b.x;
      b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
      if (b.z > 0) b.vz -= G * dt;
      if (b.z <= 0) { b.z = 0; if (b.vz < -1.2) { b.vz = -b.vz * 0.45; b.vx *= 0.8; b.vy *= 0.8; } else b.vz = 0; }
      const f = Math.exp(-(b.z > 0.02 ? 0.12 : 0.95) * dt); b.vx *= f; b.vy *= f;
      if (b.z === 0 && Math.hypot(b.vx, b.vy) < 0.15) { b.vx = b.vy = 0; }
      if (this.state === 'goal') { b.x = clamp(b.x, -1.8, W + 1.8); b.y = clamp(b.y, CY - GW / 2 + 0.2, CY + GW / 2 - 0.2); return; }
      for (const lx of [0, W]) {
        if ((px - lx) * (b.x - lx) > 0 || px === b.x) continue;
        for (const py of [CY - GW / 2, CY + GW / 2]) {
          if (Math.abs(b.y - py) < 0.3 && b.z < GH) { b.x = px; b.vx = -b.vx * 0.6; b.vy += (b.y < py ? -1 : 1) * 2; this.flash('OFF THE POST!'); return; }
        }
        if (Math.abs(b.y - CY) < GW / 2 && Math.abs(b.z - GH) < 0.2) { b.x = px; b.vx *= -0.5; b.vz = -Math.abs(b.vz) * 0.5; this.flash('OFF THE BAR!'); return; }
      }
    }

    contacts() {
      const b = this.ball;
      for (const p of this.act) {
        if (!(p.slide > 0) || p.slideDone) continue;
        const own = b.owner;
        if (dist(p, b) < 1.3 && b.z < 0.8 && (!own || own.team !== p.team)) {
          if (own) { own.cd = 0.8; own.stun = 0.4; }
          const u = unit(p.vx, p.vy);
          b.owner = null; b.vx = u.x * 9 + (rnd() - 0.5) * 4; b.vy = u.y * 9 + (rnd() - 0.5) * 4; b.vz = 0.5;
          b.last = p; b.lastTeam = p.team; b.shot = null; b.offside = null; b.passer = null;
          this.stats[p.team].tackles++; p.slideDone = true; p.cd = 0.3;
        } else if (own && own.team !== p.team && dist(p, own) < 1.0) { p.slideDone = true; this.foul(p, own, true); return; }
      }
      if (b.owner) return;
      let best = null, bd = 1e9;
      for (const p of this.act) {
        if (p.cd > 0 || p.slide > 0 || p.stun > 0) continue;
        const gk = p.role === 'GK', reach = gk ? (p.diving ? 2.0 : 1.4) : 1.05;
        if (b.z > (gk ? 2.7 : 1.3)) continue;
        const d = dist(p, b);
        if (d < reach && d < bd) { best = p; bd = d; }
      }
      if (best) return this.touch(best);
      if (b.z > 1.3 && b.z < 2.6 && b.vz < 2) { // headers
        for (const p of this.act) {
          if (p.role === 'GK' || p.cd > 0 || p.slide > 0 || p.stun > 0) continue;
          const d = dist(p, b), reach = 1.15 + (p.a.phy || 60) / 300;
          if (d < reach && d < bd) { best = p; bd = d; }
        }
        if (best) this.header(best);
      }
    }

    touch(p) {
      const b = this.ball, sp = Math.hypot(b.vx, b.vy);
      if (p.role === 'GK' && b.shot && b.shot.team !== p.team) return this.saveAttempt(p, sp);
      if (sp > 17 && p.role !== 'GK' && rnd() > 0.35 + p.a.dri * 0.005) {
        if (b.shot && b.shot.team !== p.team && rnd() < 0.45) { b.vx = -this.dir(p.team) * (5 + rnd() * 5); b.vy = (rnd() - 0.5) * 12; b.vz = 0.4 + rnd() * 1.5; } // blocked shot, often behind for a corner
        else { b.vx *= -0.25 + (rnd() - 0.5) * 0.5; b.vy = b.vy * 0.3 + (rnd() - 0.5) * 6; }
        if (b.passer && b.passer.team !== p.team) this.stats[p.team].interceptions++;
        b.last = p; b.lastTeam = p.team; b.shot = null; b.passer = null; b.offside = null; p.cd = 0.35;
        return;
      }
      if (b.offside && b.offside.has(p) && b.passer && b.passer.team === p.team) {
        this.stats[p.team].offsides++; this.log('offside', p.team, p.name + ' offside'); this.flash('OFFSIDE');
        return this.restart('freekick', 1 - p.team, clamp(p.x, 1, W - 1), clamp(p.y, 1, H - 1));
      }
      const prevTeam = b.lastTeam;
      if (b.passer && b.passer.team === p.team && b.passer !== p) { this.stats[p.team].passesOk++; b.lastPass = { from: b.passer, to: p }; }
      else if (b.passer && b.passer.team !== p.team) this.stats[p.team].interceptions++;
      if (prevTeam !== p.team) b.lastPass = null;
      b.owner = p; b.cross = false; b.last = p; b.lastTeam = p.team; b.passer = null; b.offside = null; b.shot = null; b.z = 0; b.target = null;
      p.ai.t = 0.15 + rnd() * 0.2;
      if (p.role === 'GK') p.ai.hold = 1.0;
      if (this.human === p.team && p.role !== 'GK') this.sel = p;
      else if (this.human != null && this.human !== p.team && prevTeam === this.human) this.autoSwitch();
    }

    saveAttempt(gk, sp) {
      const b = this.ball, sh = b.shot;
      const ch = clamp(0.18 + gk.a.def * 0.006 - (sp - 16) * 0.02 + (gk.diving ? 0 : 0.06), 0.12, 0.9);
      if (rnd() < ch) {
        if (sh.onTarget) this.stats[gk.team].saves++;
        if (sp < 21 && b.z < 1.8 && rnd() < 0.7) {
          Object.assign(b, { owner: gk, last: gk, lastTeam: gk.team, shot: null, passer: null, offside: null, lastPass: null });
          gk.ai.hold = 1.2; this.flash('SAVE!');
        } else {
          const d = this.dir(gk.team);
          if (rnd() < 0.5) { b.vx = -d * (2 + rnd() * 3); b.vy = (b.y < CY ? -1 : 1) * (8 + rnd() * 5); b.vz = 1.5 + rnd() * 2; } // tipped round the post
          else { b.vx = d * (3 + Math.abs(b.vx) * 0.3); b.vy = (rnd() < 0.5 ? -1 : 1) * (6 + rnd() * 8); b.vz = 2 + rnd() * 2; }
          Object.assign(b, { last: gk, lastTeam: gk.team, shot: null, passer: null, offside: null, lastPass: null });
          gk.cd = 0.6; this.flash('PARRIED!');
        }
        this.log('save', gk.team, gk.name + ' save');
        if (this.human != null && this.human !== gk.team) this.autoSwitch();
      } else { gk.cd = 0.7; gk.stun = 0.3; }
      gk.diving = false;
    }

    bounds() {
      const b = this.ball;
      if (b.x < 0 || b.x > W) {
        const gs = b.x < 0 ? 0 : 1, side = this.teamAt(gs);
        if (Math.abs(b.y - CY) < GW / 2 && b.z < GH) return this.goal(1 - side);
        b.owner = null;
        if (b.lastTeam === side) {
          this.stats[1 - side].corners++; this.flash('CORNER');
          return this.restart('corner', 1 - side, gs === 0 ? 0.5 : W - 0.5, b.y < CY ? 0.5 : H - 0.5);
        }
        return this.restart('goalkick', side, gs === 0 ? 5.5 : W - 5.5, CY);
      }
      if (b.y < 0 || b.y > H) { b.owner = null; this.restart('throwin', b.lastTeam == null ? 0 : 1 - b.lastTeam, clamp(b.x, 1, W - 1), b.y < 0 ? 0.3 : H - 0.3); }
    }

    goal(t) {
      const b = this.ball, sh = b.shot;
      this.score[t]++;
      const scorer = sh && sh.team === t ? sh.shooter : b.last && b.last.team === t ? b.last : null;
      let assist = null;
      if (scorer && b.lastPass && b.lastPass.to === scorer && b.lastPass.from !== scorer && b.lastPass.from.team === t) { assist = b.lastPass.from; this.stats[t].assists++; }
      if (sh && sh.team === t && !sh.onTarget) { this.stats[t].onTarget++; sh.onTarget = true; }
      const name = scorer ? scorer.name : 'Own goal';
      this.scorers.push({ team: t, name, assist: assist ? assist.name : null, min: this.minute() });
      this.log('goal', t, 'GOAL! ' + name + (assist ? ' (assist ' + assist.name + ')' : ''));
      this.lastGoal = { team: t, name, assist: assist ? assist.name : null };
      this.flash('GOAL!');
      b.owner = null; b.shot = null; b.vx *= 0.2; b.vy *= 0.2;
      this.state = 'goal'; this.stateT = 2.6; this.kickoffTeam = 1 - t; this.setPiece = null;
    }
  }

  root.FCEngine = { Match, W, H, GW, GH, DIFF };
  if (typeof module !== 'undefined') module.exports = root.FCEngine;
})(typeof window !== 'undefined' ? window : globalThis);
