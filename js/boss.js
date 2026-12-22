'use strict';
// ---------- Dona Garoa, a Sineira ----------
// Pose: quadril (bx,by), inclinação do corpo (rot), cabeça (hx,hy,hr), bico (bk),
// asas (w abertura, wa batida), pés (fax,fay / fbx,fby), mão (sx,sy) e cajado (sa).
const BASE = { bx: 0, by: -43, rot: -.55, hx: 25, hy: -88, hr: .2, bk: 0, w: 0, wa: 0, fax: -7, fay: 0, fbx: 10, fby: 0, sx: 32, sy: -35, sa: -1.5 };
const EASE = { io: t => t * t * (3 - 2 * t), out: t => 1 - Math.pow(1 - t, 3), in: t => t * t * t, lin: t => t, back: t => 1 + 2.7 * Math.pow(t - 1, 3) + 1.7 * Math.pow(t - 1, 2) };
const FE = { l: '#a9c0c6', m: '#7f9aa8', d: '#58708a', k: '#2c3a56', b: '#dfe9e2' };

class Boss {
  constructor(R) {
    Object.assign(this, { R, x: 310, y: -140, f: -1, vx: 0, vy: 0, hpMax: 780, hp: 780, phase: 1, t: 0, p: { ...BASE }, keys: null, kt: 0, from: { ...BASE }, atk: { beak: false, bell: false, body: true }, fl: 0, poise: 0, walk: 0, walkW: 0, ph: 0, ba: 0, bv: 0, lag: 0, air: false, last: '', dead: false, over: false, jx: 0, jy: 0, jvx: 0, jvy: 0, hidden: false, mark: null, invul: true, pend: 0, lx: 310, blink: 0, drawT: 0, sleep: 0 });
    this.spr = new Sprite(280, 230); this.crest = [new Rope(6, 5), new Rope(5, 4.6)]; this.run(this.intro());
  }
  get rate() { return [1, 1.12, 1.24][this.phase - 1]; }
  get floor() { return this.R.floor; }
  // ---------- utilidades ----------
  run(gen) { this.co = gen; this.atk.beak = this.atk.bell = false; this.walk = 0; this.vx = 0; }
  play(...keys) { this.from = { ...this.p }; let prev = this.from; this.keys = keys.map(([t, o, e]) => { const base = o.reset ? { ...BASE, ...o } : { ...prev, ...o }; delete base.reset; prev = base; return { t, p: base, e: EASE[e || 'io'] }; }); this.kt = 0; }
  *wait(s, raw) { let t = 0; while (t < s) { yield; t += DT * (raw ? 1 : this.rate); } }
  *until(fn, max = 4) { let t = 0; while (!fn() && t < max) { yield; t += DT; } }
  face() { this.f = G.pl.x > this.x ? 1 : -1; }
  wx(x) { return this.x + this.f * x; }
  wy(y) { return this.y + y; }
  get bellPos() { const p = this.p, l = 42; return { x: this.wx(p.sx + Math.cos(p.sa) * l), y: this.wy(p.sy + Math.sin(p.sa) * l) }; }
  get rects() {
    if (this.dead || this.hidden) return []; const p = this.p;
    return [{ x: this.wx(p.bx) - 17, y: this.wy(p.by) - 17, w: 34, h: 32 }, { x: this.wx(p.hx) - 9, y: this.wy(p.hy) - 9, w: 18, h: 18 }, { x: Math.min(this.wx(p.bx + 8), this.wx(p.hx)) - 4, y: this.wy((p.by + p.hy) / 2) - 12, w: Math.abs(p.hx - p.bx - 8) + 8, h: 24 }];
  }
  hit(d, dir, kind) {
    if (this.dead || this.invul) { if (!this.dead) Snd.clink(); return false; }
    this.hp -= d; this.fl = .1; this.poise += d; this.jvx += dir * this.f * (kind === 'spell' ? 190 : 90); this.jvy -= kind === 'spell' ? 90 : 40; this.bv += dir * 4; this.blink = .15;
    for (let i = 0; i < (kind === 'spell' ? 8 : 3); i++) part({ x: this.wx(this.p.bx) + rnd(-14, 14), y: this.wy(this.p.by) + rnd(-16, 10), vx: dir * rnd(20, 90), vy: rnd(-70, -10), g: 70, dr: 1.5, k: 'plume', s: rnd(2, 5), l: 1.3, a: rnd(TAU), va: rnd(-4, 4), c: pick([FE.l, FE.m, FE.b]) });
    if (this.hp <= 0) { this.hp = 0; this.dead = true; this.atk.body = false; G.shots.length = 0; G.stop = .3; G.slow = 1.3; G.shake(9); G.white = 1; Snd.toll(.7); Snd.music(null); this.run(this.death()); return true; }
    const np = this.hp < this.hpMax * .34 ? 3 : this.hp < this.hpMax * .68 ? 2 : 1; if (np > this.phase) this.pend = np;
    return true;
  }
  // ---------- roteiro ----------
  *intro() {
    this.hidden = true; this.play([.01, { w: 1, wa: -1, by: -46, rot: -.7, fax: -4, fay: 4, fbx: 6, fby: 8, sx: 8, sy: -26, sa: 1.4 }]);
    yield* this.wait(.7, 1); for (let i = 0; i < 3; i++) { Snd.toll(.4); G.shake(2); this.R.shake = 1; yield* this.wait(.75, 1); }
    this.hidden = false; this.x = 380; this.y = -70; this.f = -1; this.air = true; let k = 0;
    while (this.y < this.floor) { // desce batendo as asas
      k += DT; this.x = lerp(this.x, 304, .025); this.y += (62 + Math.cos(k * 9) * 42) * DT; this.p.wa = Math.sin(k * 9) * .95; this.keys = null; if (Math.sin(k * 9) > .98) Snd.flap(); if (Math.random() < .2) this.plume(1); yield;
    }
    this.land(5); this.play([.16, { by: -30, wa: .8, fay: 0, fby: 0, fax: -9, fbx: 12, hy: -66, sx: 32, sy: -35, sa: -1.5 }, 'out'], [.8, { reset: 1 }]);
    yield* this.wait(1.05, 1); G.title = 3.2; yield* this.roar(1.1);
    this.invul = false; G.cut = 0; G.fightT = 0; Snd.music('boss'); this.run(this.think());
  }
  *roar(d) {
    this.play([.32, { by: -36, rot: -.3, hx: 8, hy: -70, hr: .5, w: .3, wa: -.4 }], [.5, { by: -48, rot: -.95, hx: 22, hy: -100, hr: -.75, bk: 1, w: 1, wa: -.9 }, 'back']);
    yield* this.wait(.42, 1); Snd.screech(); this.R.shake = 1; let t = 0;
    while (t < d) { t += DT; this.p.hx += rnd(-1, 1); G.shake(2.4); if ((t * 60 | 0) % 9 === 0) part({ x: this.wx(28), y: this.wy(-104), k: 'ring', s: 130, l: .6, c: '#d5efe6' }); this.p.wa = -.9 + Math.sin(t * 26) * .14; if (Math.random() < .3) this.plume(1); yield; }
    this.play([.4, { reset: 1 }]); yield* this.wait(.4, 1);
  }
  *think() {
    for (;;) {
      if (this.pend) { const n = this.pend; this.pend = 0; yield* this.shift(n); }
      if (this.poise > 150 && this.phaseLeft) { this.poise = 0; yield* this.stagger(); continue; }
      this.face(); const d = Math.abs(G.pl.x - this.x);
      const o = []; const add = (n, w) => { if (n !== this.last) for (let i = 0; i < w; i++) o.push(n); };
      add('peck', d < 95 ? 5 : 1); add('slam', d < 120 ? 4 : 2); add('dive', d > 90 ? 4 : 2); add('gust', d > 80 ? 4 : 1); if (d < 34) add('hop', 5);
      if (this.phase > 1) add('carillon', 3); if (this.phase > 2) add('sweep', 4);
      const n = this.last = this.force || pick(o);
      if ((n === 'peck' && d > 68) || (n === 'slam' && d > 84)) yield* this.approach(n === 'peck' ? 62 : 74); else yield* this.wait([.3, .2, .12][this.phase - 1]);
      yield* this[n](); this.atk.beak = this.atk.bell = false;
    }
  }
  get phaseLeft() { return !this.dead; }
  *approach(r) { let t = 0; this.play([.25, { reset: 1, hx: 30, hy: -84, rot: -.45 }]); while (Math.abs(G.pl.x - this.x) > r && t < 1.5 && !this.pend) { t += DT; this.face(); this.walk = 78; yield; } this.walk = 0; }
  *hop() {
    this.face(); this.play([.13, { by: -28, hy: -66, hx: 20, rot: -.35 }], [.24, { by: -46, hy: -84, hx: 30, rot: -.35, w: .7, wa: .6, fax: -3, fay: 3, fbx: 13, fby: -5 }, 'out']);
    yield* this.wait(.14); this.air = true; this.vy = -215; this.vx = -this.f * 190; Snd.flap(); this.plume(4); yield* this.until(() => !this.air);
    this.vx = 0; this.land(2); this.play([.08, { by: -31, fay: 0, fby: 0, w: .2 }, 'out'], [.34, { reset: 1 }]); yield* this.wait(.26);
  }
  *peck() {
    const n = this.phase > 1 ? 2 : 1;
    for (let i = 0; i < n; i++) {
      this.face(); this.play([i ? .26 : .42, { reset: 1, bx: -7, by: -34, rot: -.8, hx: 5, hy: -74, hr: .12, fbx: 14, fax: -10, sx: 16, sa: -1.9 }]);
      yield* this.wait(i ? .2 : .32); part({ x: this.wx(9), y: this.wy(-76), k: 'star', s: 14, l: .22, c: '#ffe9ad', front: true }); Snd.glint(); yield* this.wait(.14);
      this.play([.06, { bx: 13, by: -30, rot: -.05, hx: 58, hy: -19, hr: .12, fbx: 24, fax: -14 }, 'out']); this.vx = this.f * 150; this.atk.beak = true; Snd.peck();
      yield* this.wait(.09); this.vx = 0; G.shake(1.5); splash(this.wx(74), this.floor, 8); yield* this.wait(.08); this.atk.beak = false; yield* this.wait(i < n - 1 ? .12 : .3);
    }
    this.play([.38, { reset: 1 }]); yield* this.wait(.42);
  }
  *slam() {
    const n = this.phase > 2 ? 2 : 1;
    for (let i = 0; i < n; i++) {
      this.face(); this.play([i ? .36 : .52, { reset: 1, bx: -6, by: -46, rot: -.95, hx: 12, hy: -93, hr: -.15, bk: .35, sx: -4, sy: -72, sa: -2.55, w: .35, wa: -.7, fbx: 13 }], [i ? .42 : .6, { bx: -8, sa: -2.7 }]);
      yield* this.wait(i ? .3 : .46); Snd.glint(); const b = this.bellPos; part({ x: b.x, y: b.y, k: 'star', s: 16, l: .22, c: '#ffe9ad', front: true }); yield* this.wait(.16);
      this.atk.bell = true; this.play([.1, { bx: 11, by: -29, rot: -.1, hx: 34, hy: -58, hr: .45, bk: 0, sx: 34, sy: -26, sa: .42, fbx: 22, fax: -12, w: 0 }, 'in']); Snd.flap(); yield* this.wait(.1);
      const q = this.bellPos; Snd.toll(.5); Snd.boom(); G.shake(6); G.stop = .05; this.R.shake = 1; splash(q.x, this.floor, 26, 210); part({ x: q.x, y: this.floor - 4, k: 'ring', s: 70, l: .45, c: '#ffd98a' });
      const sp = 125 + this.phase * 12; G.shots.push(new Wave(q.x + 8, this.floor, 1, sp), new Wave(q.x - 8, this.floor, -1, sp)); yield* this.wait(.1); this.atk.bell = false; yield* this.wait(i < n - 1 ? .22 : .5);
    }
    this.play([.42, { reset: 1 }]); yield* this.wait(.45);
  }
  *leap(vx) { // sai da tela
    this.play([.3, { reset: 1, by: -25, hx: 24, hy: -62, rot: -.3, w: .35, wa: -.5 }], [.38, { by: -48, rot: -1, hx: 14, hy: -96, hr: -.5, w: 1, wa: .8, fax: -6, fay: 6, fbx: 2, fby: 9, sx: 6, sy: -28, sa: 1.45 }, 'out']);
    yield* this.wait(.32); this.air = true; this.grav = 0; this.vy = -430; this.vx = vx; Snd.flap(); splash(this.x, this.floor, 18, 170); this.plume(6); let k = 0;
    while (this.y > -70) { k += DT; this.keys = null; this.p.wa = Math.cos(k * 20) * .9; yield; }
    this.hidden = true; this.vx = this.vy = 0;
  }
  *dive() {
    const n = this.phase > 2 ? 2 : 1;
    yield* this.leap(0);
    for (let i = 0; i < n; i++) {
      let t = 0; this.mark = { x: G.pl.x, k: 0 }; const T1 = i ? .5 : .75;
      while (t < T1) { t += DT * this.rate; this.mark.x = lerp(this.mark.x, clamp(G.pl.x, 44, this.R.w - 44), .16); this.mark.k = t / T1 * .7; yield; }
      Snd.glint(); t = 0; while (t < .26) { t += DT; this.mark.k = .7 + t; yield; }
      this.x = this.mark.x; this.face(); this.y = -60; this.hidden = false; this.vy = 640; this.atk.bell = true; this.play([.02, { ...BASE, by: -50, rot: -.2, hx: 20, hy: -74, hr: .7, w: .9, wa: -1.25, fax: -9, fay: -12, fbx: 9, fby: -16, sx: 4, sy: -38, sa: 1.57 }]);
      yield* this.until(() => !this.air); this.mark = null; this.land(8); Snd.boom(); Snd.toll(.35); G.stop = .06; this.R.shake = 1;
      const v = 115 + this.phase * 10; G.shots.push(new Wave(this.x + 12, this.floor, 1, v), new Wave(this.x - 12, this.floor, -1, v));
      this.play([.06, { by: -25, rot: .05, hx: 31, hy: -52, hr: .5, w: .6, wa: .7, fax: -15, fay: 0, fbx: 18, fby: 0, sx: 4, sy: -40, sa: 1.45 }, 'out'], [.3, { w: .2, wa: .2 }]);
      yield* this.wait(.1); this.atk.bell = false; yield* this.wait(i < n - 1 ? .25 : .6); if (i < n - 1) yield* this.leap(0);
    }
    this.play([.5, { reset: 1 }]); yield* this.wait(.45);
  }
  *gust() {
    if (Math.abs(G.pl.x - this.x) < 60) yield* this.hop();
    this.face(); this.play([.4, { reset: 1, by: -46, rot: -.95, hx: 16, hy: -94, hr: -.3, bk: .8, w: 1, wa: -1.15, fbx: 14, fax: -11, sx: 32 }]); yield* this.wait(.3); Snd.screech(); yield* this.wait(.25);
    const n = 2 + this.phase;
    for (let i = 0; i < n; i++) {
      this.play([.12, { by: -40, rot: -.4, hx: 32, hy: -82, wa: .75 }, 'out'], [.44, { by: -46, rot: -.9, hx: 18, hy: -93, wa: -1.1 }]); yield* this.wait(.06); Snd.flap(); G.shake(2);
      const X = this.wx(24), Y = this.wy(-52), a = Math.atan2(G.pl.y - 10 - Y, G.pl.x - X), k = i & 1 ? 2 : 3;
      for (let j = 0; j < k; j++) G.shots.push(new Feather(X, Y, a + (j - (k - 1) / 2) * .42, 158 + this.phase * 10));
      G.wind = this.f; for (let q = 0; q < 14; q++) part({ x: X + this.f * rnd(60), y: this.wy(rnd(-90, -4)), vx: this.f * rnd(200, 420), k: 'spark', l: .5, c: '#9fd0cf' });
      yield* this.wait(.43);
    }
    this.play([.4, { reset: 1 }]); yield* this.wait(.6);
  }
  *carillon() {
    const off = rnd(56) | 0;
    for (let i = 0; i < 3; i++) {
      this.play([.24, { reset: 1, by: -47, rot: -.75, hx: 20, hy: -94, hr: -.4, bk: .5, sx: 31, sy: -60, sa: -1.62 }], [.32, { by: -36, hx: 26, hy: -76, hr: .2, bk: 0, sy: -35, sa: -1.5 }, 'in']); yield* this.wait(.32);
      Snd.toll(.35); G.shake(3); this.R.shake = 1; splash(this.wx(26), this.floor, 10, 130); const b = this.bellPos; part({ x: b.x, y: b.y, k: 'ring', s: 60, l: .5, c: '#ffd98a' });
      for (let x = 24 + (off + i * 29) % 58; x < this.R.w - 12; x += 58) G.shots.push(new Drop(x, this.floor)); yield* this.wait(.62);
    }
    this.play([.35, { reset: 1 }]); yield* this.wait(.75);
  }
  *sweep() {
    const s = G.pl.x > this.R.w / 2 ? -1 : 1; yield* this.leap(-s * 160);
    const n = 2;
    for (let i = 0; i < n; i++) {
      const dir = i & 1 ? -s : s; this.streak = { d: dir, t: 0 }; Snd.screech(); let t = 0;
      while (t < .72) { t += DT; this.streak.t = t; if (Math.random() < .8) part({ x: dir > 0 ? 6 : this.R.w - 6, y: this.floor - rnd(6, 44), vx: dir * rnd(250, 480), k: 'spark', l: .4, c: '#d5efe6' }); yield; }
      this.streak = null; this.f = dir; this.x = dir > 0 ? -70 : this.R.w + 70; this.y = this.floor; this.grav = 0; this.vy = 0; this.vx = dir * 350; this.free = true; this.hidden = false; this.atk.beak = true; Snd.flap();
      this.keys = null; this.p = { ...BASE, by: -25, rot: .02, hx: 48, hy: -27, hr: .02, w: 1, wa: -1.1, fax: -40, fay: -22, fbx: -36, fby: -19, sx: -6, sy: -16, sa: 3.05 }; let k = 0;
      while (dir > 0 ? this.x < this.R.w + 80 : this.x > -80) { k += DT; this.keys = null; this.p.wa = -1.05 + Math.sin(k * 22) * .22; splash(this.x - dir * 20, this.floor, 2, 120); yield; }
      this.hidden = true; this.atk.beak = false; this.vx = 0; this.free = false; yield* this.wait(.2);
    }
    this.x = clamp(this.R.w / 2 + (G.pl.x > this.R.w / 2 ? -110 : 110), 60, this.R.w - 60); this.y = -60; this.hidden = false; this.face(); this.keys = null; this.p = { ...BASE, w: 1, wa: -.9, fay: 5, fby: 8, sx: 8, sy: -28, sa: 1.45 }; this.vy = 200; let k = 0;
    while (this.air) { k += DT; this.keys = null; this.p.wa = Math.sin(k * 16) * .8 - .1; this.grav = 0; yield; }
    this.land(4); this.play([.1, { by: -28, w: .5, fay: 0, fby: 0, hy: -66 }, 'out'], [.6, { reset: 1 }]); yield* this.wait(.85);
  }
  *stagger() {
    Snd.boom(); Snd.bell(220, .3, 1.6); G.stop = .12; G.shake(6); this.plume(18); part({ x: this.wx(10), y: this.wy(-60), k: 'ring', s: 70, l: .4, c: '#fff4dc' });
    this.play([.14, { reset: 1, bx: -10, by: -46, rot: -1.2, hx: -10, hy: -86, hr: -1, bk: 1, w: .8, wa: -.8, fbx: 16 }, 'out'], [.5, { bx: 0, by: -21, rot: .12, hx: 36, hy: -25, hr: .75, bk: .5, w: .45, wa: .75, fax: -18, fbx: 17, sx: 30, sy: -14, sa: -.12 }, 'in']);
    this.vx = -this.f * 70; yield* this.wait(.5, 1); this.vx = 0; splash(this.wx(30), this.floor, 12); G.shake(3); let t = 0;
    while (t < 1.7 && !this.pend) { t += DT; this.p.hy = -25 + Math.sin(t * 5) * 2.5; this.p.hr = .75 + Math.sin(t * 5 + 1) * .1; this.p.by = -21 + Math.sin(t * 5 + 2); if ((t * 60 | 0) % 14 === 0) part({ x: this.wx(36) + Math.cos(t * 6) * 13, y: this.wy(-42) + Math.sin(t * 6) * 4, k: 'star', s: 4, l: .5, c: '#ffe9ad', front: true }); yield; }
    this.poise = 0; this.play([.2, { by: -30, hx: 26, hy: -70, hr: -.3 }], [.32, { hr: .4 }], [.55, { reset: 1 }]); yield* this.wait(.5, 1);
  }
  *shift(n) {
    this.invul = true; this.poise = 0; G.shots.length = 0; Snd.thunder(); G.white = .8; this.face();
    this.play([.3, { reset: 1, by: -24, rot: 0, hx: 26, hy: -48, hr: .8, w: .6, wa: .5 }]); yield* this.wait(.45, 1); this.phase = n; Snd.level = n; G.push = 1; yield* this.roar(.95); this.invul = false; this.last = '';
    this.force = n === 2 ? 'carillon' : 'sweep'; const f = this.force; this.force = null; yield* this[f](); this.last = f;
  }
  *death() {
    this.hidden = false; this.mark = this.streak = null; this.invul = true; this.free = false; this.x = clamp(this.x, 60, this.R.w - 60); if (this.y < this.floor) { this.air = true; this.grav = undefined; }
    this.play([.12, { ...BASE, bx: -8, by: -48, rot: -1.2, hx: -6, hy: -96, hr: -1.1, bk: 1, w: 1, wa: -1 }, 'out']); yield* this.until(() => !this.air, 2); this.y = this.floor;
    for (let i = 0; i < 7; i++) { const s = i & 1 ? 1 : -1; this.play([.13, { bx: s * 5, by: -40 + rnd(-5, 5), rot: -.6 + s * .4, hx: 14 + s * 20, hy: -82 + rnd(-10, 10), hr: s * .7, bk: 1, w: 1, wa: s * .8, fax: -10 - s * 3, fay: 0, fbx: 12 - s * 3, fby: 0, sa: -1.5 + s * .5 }]); this.fl = .1; this.plume(12); Snd.hit(); G.shake(4); part({ x: this.x, y: this.wy(-55), k: 'ring', s: 60 + i * 9, l: .4, c: '#ffd98a' }); yield* this.wait(.19, 1); }
    Snd.screech(); this.play([.5, { reset: 1, by: -44, rot: -.9, hx: 18, hy: -98, hr: -1, bk: .7, w: .7, wa: -.4 }], [1.1, { by: -32, rot: -.3, hx: 30, hy: -68, hr: .3, bk: .1, w: .3, wa: .4, sa: -1.1 }], [1.75, { by: -12, rot: .12, hx: 42, hy: -9, hr: .3, bk: .2, w: .35, wa: .9, fax: -18, fbx: 20, sx: 34, sy: -5, sa: .02 }, 'in']);
    yield* this.wait(1.75, 1); Snd.boom(); Snd.toll(.6); G.shake(7); splash(this.x, this.floor, 34, 200); splash(this.wx(60), this.floor, 20, 150); this.plume(26); this.p.wa = .9; yield* this.wait(1.1, 1);
    this.sleep = .001; // vira revoada de penas e luz
    while (this.sleep < 1) { this.sleep += DT * .55; for (let i = 0; i < 2; i++) part({ x: this.wx(rnd(-30, 62)), y: this.floor - rnd(2, 26), vx: rnd(-14, 14), vy: -rnd(24, 80), k: Math.random() < .5 ? 'plume' : 'px', s: rnd(1, 4) | 0 || 1, l: 2, a: rnd(TAU), va: rnd(-3, 3), c: pick([FE.l, FE.b, '#ffe9ad', '#ffc45e']) }); yield; }
    yield* this.wait(1, 1); this.over = true; for (;;) yield;
  }
  land(sh) { this.y = this.floor; this.air = false; this.grav = undefined; this.vy = this.vx = 0; G.shake(sh); splash(this.x - 8, this.floor, 6 + sh * 2, 110 + sh * 12); splash(this.x + 8, this.floor, 6 + sh * 2, 110 + sh * 12); this.plume(sh); }
  plume(n) { for (let i = 0; i < n; i++) part({ x: this.x + rnd(-26, 26), y: this.wy(-50) + rnd(-26, 26), vx: rnd(-80, 80), vy: rnd(-90, 10), g: 60, dr: 1.6, k: 'plume', s: rnd(2, 6), l: 1.8, a: rnd(TAU), va: rnd(-4, 4), c: pick([FE.l, FE.m, FE.b]) }); }

  // ---------- atualização ----------
  update(dt, P) {
    this.t += dt; this.fl -= dt; this.blink -= dt; this.R.shake = approach(this.R.shake || 0, 0, dt * .6); const p0 = this.p.wa;
    this.co.next();
    if (this.keys) {
      this.kt += dt * (this.dead || this.invul ? 1 : this.rate); let a = this.from, t0 = 0, done = true;
      for (const k of this.keys) { if (this.kt < k.t) { const u = k.e((this.kt - t0) / (k.t - t0)); for (const n in BASE) this.p[n] = lerp(a[n], k.p[n], u); done = false; break; } a = k.p; t0 = k.t; }
      if (done) { this.p = { ...a }; this.keys = null; }
    }
    if (this.air) { if (this.grav === undefined) this.vy += 720 * dt; this.y += this.vy * dt; if (this.y >= this.floor && this.vy > 0) { this.y = this.floor; this.air = false; this.grav = undefined; } }
    this.x += (this.vx + this.walk * this.f * this.rate) * dt; if (!this.free) this.x = clamp(this.x, 34, this.R.w - 34);
    // passos
    this.walkW = approach(this.walkW, this.walk ? 1 : 0, dt * 6); const o = this.ph; if (this.walk) { this.ph += this.walk * this.rate * dt / 9.5; if ((o / Math.PI | 0) !== (this.ph / Math.PI | 0)) { splash(this.wx(14), this.floor, 4, 60); Snd.step(); Snd.small(); } }
    // molas: reação ao golpe, sino, atraso das penas
    this.jvx += (-this.jx * 420 - this.jvx * 17) * dt; this.jvy += (-this.jy * 420 - this.jvy * 17) * dt; this.jx += this.jvx * dt; this.jy += this.jvy * dt;
    const b = this.bellPos, ax = (b.x - (this.pbx ?? b.x)) / dt; this.pbx = b.x; this.bv += (-Math.sin(this.ba) * 70 - this.bv * 3) * dt - clamp((ax - (this.pax || 0)) * .011, -3, 3); this.pax = ax; this.ba = clamp(this.ba + this.bv * dt, -1.3, 1.3);
    this.lag = lerp(this.lag, clamp((this.p.wa - p0) / dt * .055, -.8, .8), .25);
    this.R.prog = this.hp / this.hpMax;
    // dano no jogador
    if (!this.hidden && !this.dead && !G.cut) {
      const B = P.box, p = this.p, c = []; if (this.atk.body && !this.invul) c.push({ x: this.wx(p.bx + 2), y: this.wy(p.by), r: 12 });
      if (this.atk.beak) for (let i = 0; i < 4; i++) c.push({ x: this.wx(p.hx + Math.cos(p.hr) * (i * 8)), y: this.wy(p.hy + Math.sin(p.hr) * (i * 8)), r: 6 - i });
      if (this.atk.bell) { const e = Math.sin(p.sa) * 7; for (let i = 0; i < 3; i++) c.push({ x: lerp(b.x, this.wx(p.sx), i * .3), y: lerp(b.y, this.wy(p.sy), i * .3) + (i ? 0 : e * .3), r: i ? 5 : 11 }); }
      for (const k of c) if (circRect(k, B)) { P.hurt(1, this.x); break; }
    }
    G.dbg = null;
  }

  // ---------- desenho ----------
  draw(cx, cy) {
    if (this.mark) { const m = this.mark, x = m.x - cx, y = this.floor - cy, r = 34 - m.k * 18; g.globalAlpha = .55; for (let i = -r; i < r; i++) rect(x + i, y + Math.sqrt(1 - (i / r) ** 2) * 4, 1, 1, '#ffd98a'), rect(x + i, y - Math.sqrt(1 - (i / r) ** 2) * 4, 1, 1, '#ffd98a'); g.globalAlpha = .1 + m.k * .22; rect(x - 9, 0, 18, y, '#ffd98a'); g.globalAlpha = 1; if (Math.random() < .5) part({ x: m.x + rnd(-14, 14), y: 20, vy: 260, k: 'spark', l: .5, c: FE.b }); }
    if (this.streak) { const y = this.floor - cy; g.globalAlpha = .18 + .14 * Math.sin(this.streak.t * 30); rect(0, y - 42, W, 38, '#ffd98a'); g.globalAlpha = .7; for (let i = 0; i < W; i += 24) { const x = (i + this.streak.t * 200 * this.streak.d % 24 + 24) % W, d = this.streak.d; rawLine(x, y - 30, x + 6 * d, y - 23, '#fff0b8'); rawLine(x, y - 16, x + 6 * d, y - 23, '#fff0b8'); } g.globalAlpha = 1; }
    if (this.hidden) return;
    const p = { ...this.p }, t = this.t, W1 = this.walkW, s = this.spr, OX = 140, OY = 190;
    // camadas vivas: respiração, passo, reação
    const calm = this.air || this.dead ? 0 : 1; p.by += Math.sin(t * 2.6) * 1.1 * calm; p.hy += Math.sin(t * 2.6 - .7) * 1.6 * calm; p.hx += Math.sin(t * 1.3) * 1.2 * calm; p.sy += Math.sin(t * 2.6) * .7 * calm;
    if (W1 > 0) {
      const foot = a => { const u = (a / TAU % 1 + 1) % 1; return u < .58 ? [lerp(17, -15, u / .58), 0] : [lerp(-15, 17, EASE.io((u - .58) / .42)), -Math.sin((u - .58) / .42 * Math.PI) * 13]; };
      const A = foot(this.ph), B = foot(this.ph + Math.PI); p.fax = lerp(p.fax, A[0], W1); p.fay = lerp(p.fay, A[1], W1); p.fbx = lerp(p.fbx, B[0], W1); p.fby = lerp(p.fby, B[1], W1);
      p.by += Math.sin(this.ph * 2) * 2 * W1; p.hx += Math.sin(this.ph * 2 + .6) * 5 * W1; p.hy += Math.cos(this.ph * 2) * 2 * W1; p.rot += Math.sin(this.ph * 2) * .04 * W1;
    }
    p.bx += this.jx * .4; p.by += this.jy * .3; p.hx += this.jx * 1.3; p.hy += this.jy * 1.4; p.hr -= this.jx * .035; p.rot += this.jx * .012;
    s.begin(); setT(OX, OY, this.f);
    const cR = Math.cos(p.rot), sR = Math.sin(p.rot), Q = (x, y) => [p.bx + x * cR - y * sR, p.by + x * sR + y * cR];
    const chest = Q(15, -2), sho = Q(7, -6), hip = Q(-3, 6);
    const wing = (far) => {
      const w = far ? p.w * .95 : p.w; if (far && w < .12) return;
      const open = far ? -1.05 + (p.wa + 1) * .85 : -2.05 - (p.wa + 1) * .9, fold = far ? 2.4 : -Math.PI - .42 + p.rot * .25, th = lerp(fold, open, EASE.io(clamp(w * 1.3, 0, 1))), sd = far ? 1 : -1;
      const l1 = 9 + 15 * w, l2 = 11 + 21 * w, bend = sd * -.4 * w, lag = this.lag * sd * (far ? 1 : 1);
      const ex = sho[0] + (far ? 3 : -2) + Math.cos(th - bend) * l1, ey = sho[1] + Math.sin(th - bend) * l1, wx = ex + Math.cos(th + bend * .6) * l2, wy = ey + Math.sin(th + bend * .6) * l2;
      const N = 10, c0 = far ? FE.d : FE.m, c1 = far ? '#4b617b' : FE.l;
      for (let k = 0; k < 2; k++) for (let i = 0; i < N; i++) { // rêmiges longas e coberteiras
        const u = i / (N - 1), v = u * 2, X = v < 1 ? lerp(sho[0], ex, v) : lerp(ex, wx, v - 1), Y = v < 1 ? lerp(sho[1], ey, v) : lerp(ey, wy, v - 1);
        const a = th + sd * (1 - u) * lerp(.35, 1.5, w) - lag * (.4 + u) + Math.sin(t * 6 + i) * .015, L = (k ? .55 : 1) * lerp(17 + 6 * (1 - u), 19 + 20 * u, w), C = Math.cos(a), Z = Math.sin(a), wd = k ? 2.4 : 2.9;
        poly([X - Z * wd * .7, Y + C * wd * .7, X + C * L * .7 - Z * wd, Y + Z * L * .7 + C * wd, X + C * L, Y + Z * L, X + C * L * .7 + Z * wd, Y + Z * L * .7 - C * wd, X + Z * wd * .7, Y - C * wd * .7], k ? (i & 1 ? c1 : c0) : (i & 1 ? c0 : FE.d));
        if (!k) poly([X + C * L * .66 - Z * wd, Y + Z * L * .66 + C * wd, X + C * L, Y + Z * L, X + C * L * .66 + Z * wd, Y + Z * L * .66 - C * wd], FE.k);
      }
      cap(sho[0], sho[1], 4.5, ex, ey, 3.4, c1); cap(ex, ey, 3.4, wx, wy, 2, c1);
    };
    const leg = (fx, fy, c, c2, o) => {
      const hx = hip[0] + o, hy = hip[1], dx = fx - hx, dy = fy - hy, L = 22, d = Math.min(Math.hypot(dx, dy), L * 2 - .2), a = Math.atan2(dy, dx), k = Math.acos(clamp(d / (2 * L), -1, 1)), kx = hx + Math.cos(a + k) * L, ky = hy + Math.sin(a + k) * L, ex = hx + Math.cos(a) * d, ey = hy + Math.sin(a) * d;
      cap(hx, hy, 5, lerp(hx, kx, .55), lerp(hy, ky, .55), 2.4, c2); cap(lerp(hx, kx, .5), lerp(hy, ky, .5), 1.4, kx, ky, 1.2, c); disc(kx, ky, 2, c); cap(kx, ky, 1.2, ex, ey, 1, c);
      const g2 = fy > -2 ? 0 : 3; line(ex, ey - 1, ex + 8, ey - 1 + g2, c); line(ex, ey - 1, ex + 6, ey - 3 + g2 * 1.6, c); line(ex, ey - 1, ex - 5, ey - 1 + g2, c);
    };
    wing(true); leg(p.fax, p.fay, '#8a5a3c', FE.d, 3);
    // cauda
    for (let i = 0; i < 5; i++) { const a = p.rot + Math.PI - .35 + i * .17 + Math.sin(t * 2.2 + i * .4) * .03 - this.lag * .2, b = Q(-13, -1), C = Math.cos(a), Z = Math.sin(a), L = 21 - Math.abs(i - 2) * 2; poly([b[0] - Z * 2, b[1] + C * 2, b[0] + C * L - Z * 2.4, b[1] + Z * L + C * 2.4, b[0] + C * (L + 5), b[1] + Z * (L + 5), b[0] + C * L + Z * 2.4, b[1] + Z * L - C * 2.4, b[0] + Z * 2, b[1] - C * 2], i & 1 ? FE.k : FE.d); }
    // corpo
    const el = (cx0, cy0, rx, ry, col) => { const o = []; for (let i = 0; i < 18; i++) { const a = i / 18 * TAU; o.push(...Q(cx0 + Math.cos(a) * rx, cy0 + Math.sin(a) * ry)); } poly(o, col); };
    el(0, 0, 19, 12, FE.m); el(3, 4, 15, 8, FE.b); el(-1, -3, 17, 9, FE.m); for (let i = 0; i < 4; i++) { const q = Q(4 + i * 4, 5 + (i & 1)); line(q[0], q[1], q[0] - 2, q[1] + 4, FE.l); }
    // pescoço em S
    const hc = Math.cos(p.hr), hs = Math.sin(p.hr), gap = Math.hypot(p.hx - chest[0], p.hy - chest[1]), sl = clamp(1.35 - gap / 60, .15, 1.1);
    const c1 = [chest[0] + 20 * sl + 4, chest[1] - 6 - 10 * sl], c2 = [p.hx - (13 + 14 * sl) * hc, p.hy + 6 + 9 * sl - 6 * hs], nk = [];
    for (let i = 0; i <= 14; i++) { const u = i / 14, v = 1 - u; nk.push([v * v * v * chest[0] + 3 * v * v * u * c1[0] + 3 * v * u * u * c2[0] + u * u * u * p.hx, v * v * v * chest[1] + 3 * v * v * u * c1[1] + 3 * v * u * u * c2[1] + u * u * u * p.hy]); }
    for (let i = 0; i < 14; i++) cap(...nk[i], lerp(8, 3.4, Math.pow(i / 14, .6)), ...nk[i + 1], lerp(8, 3.4, Math.pow((i + 1) / 14, .6)), FE.l);
    for (let i = 1; i < 14; i++) { const r = lerp(5, 1.6, i / 14); disc(nk[i][0] + r * .7, nk[i][1] + 1, r * .75, FE.b); if (i % 2) disc(nk[i][0] + r, nk[i][1] + 1, .5, FE.k); }
    // colarinho de cobre com contas
    for (let i = 0; i < 6; i++) { const u = i / 5, a = -1.2 + u * 2.7; disc(chest[0] - 2 + Math.cos(a + p.rot) * 8, chest[1] - 3 + Math.sin(a + p.rot) * 7, 1.7, i & 1 ? '#e0a05c' : '#a8663f'); }
    // crista
    const Hd = (x, y) => [p.hx + x * hc - y * hs, p.hy + x * hs + y * hc], cr = Hd(-4, -2);
    this.crest.forEach((r, i) => { r.update(this.x + this.f * cr[0], this.y + cr[1] + i * 2, -this.f * 150 - this.vx * 1.4 + Math.sin(t * 4 + i) * 60, 150 + i * 90, DT); const q = r.p; const o = T.f; setT(); for (let k = 1; k < q.length; k++) cap(q[k - 1].x - this.x + OX, q[k - 1].y - this.y + OY, 1.6 - k * .14, q[k].x - this.x + OX, q[k].y - this.y + OY, 1.4 - k * .14, i ? '#8c3557' : '#c24a6c'); setT(OX, OY, o); });
    // cabeça, bico, chapéu
    const bo = p.bk * .42, bp = (a, L, th, col, y0) => { const C = Math.cos(a), Z = Math.sin(a); poly([...Hd(3, y0 - th), ...Hd(3 + C * L, y0 + Z * L), ...Hd(3, y0 + th)], col); };
    bp(bo * .8 + .03, 21, 1.6, '#b86a2c', 1.6); if (p.bk > .2) { const q = Hd(6, 1.4); disc(q[0], q[1], 1.5, '#7d2b3c'); } bp(-bo * .55, 25, 2.2, '#f0a63c', 0); line(...Hd(5, -1), ...Hd(16, -.8), '#ffd98a');
    disc(p.hx, p.hy, 5.4, FE.l); disc(p.hx + hc * 1.5, p.hy + 2, 3.6, FE.b); poly([...Hd(-5, -3), ...Hd(4, -1.6), ...Hd(5, 0), ...Hd(-3, .4)], FE.k);
    const e = Hd(2.6, -1); if (this.blink > 0 || this.sleep) line(e[0] - 1, e[1], e[0] + 1, e[1], '#1a1426'); else { disc(e[0], e[1], 1.7, this.phase > 2 ? '#ff5a4a' : this.phase > 1 ? '#ff9a3c' : '#ffd24a'); disc(e[0] + .4, e[1], .6, '#1a1426'); }
    poly([...Hd(-8, -3.6), ...Hd(7, -4.6), ...Hd(6, -6.4), ...Hd(-7, -5.6)], '#6f4238'); poly([...Hd(-5.5, -5.4), ...Hd(5, -6), ...Hd(3.4, -11), ...Hd(.6, -13.4), ...Hd(-2.6, -11)], '#a8663f'); poly([...Hd(1, -6), ...Hd(5, -6), ...Hd(3.4, -11), ...Hd(.8, -13)], '#e0a05c'); { const q = Hd(.4, -14.4); disc(q[0], q[1], 1.6, '#ffd98a'); }
    leg(p.fbx, p.fby, '#c98248', FE.m, -1);
    // cajado e sino
    const ca = Math.cos(p.sa), sa = Math.sin(p.sa); cap(p.sx - ca * 33, p.sy - sa * 33, 1.2, p.sx + ca * 38, p.sy + sa * 38, 1.4, '#6a4b4c'); line(p.sx - ca * 33, p.sy - sa * 33 - 1, p.sx + ca * 38, p.sy + sa * 38 - 1, '#b07a58');
    for (const k of [-30, 8, 30]) disc(p.sx + ca * k, p.sy + sa * k, 2, '#e0a05c'); const bx = p.sx + ca * 39, by = p.sy + sa * 39; { const o = []; for (let i = 0; i <= 8; i++) { const a = p.sa - 2.2 + i * .55; o.push([bx + Math.cos(a) * 4, by + Math.sin(a) * 4]); } for (let i = 0; i < 8; i++) line(...o[i], ...o[i + 1], '#e0a05c'); }
    const stiff = this.atk.bell || Math.abs(sa) < .75 || sa > .8; drawBell(tx(bx, by), ty(bx, by), 8, stiff ? (Math.PI / 2 - Math.atan2(sa, ca * this.f)) : this.ba);
    // mão: ponta da asa dobrada segurando o cajado
    if (p.w < .5 && !this.air) { const m = [(sho[0] + p.sx) / 2 - 2, Math.max(sho[1], p.sy) + 5]; cap(...sho, 4, ...m, 3, FE.m); cap(...m, 3, p.sx, p.sy, 1.8, FE.l); for (let i = 0; i < 4; i++) { const u = .25 + i * .2, X = lerp(m[0], p.sx, u), Y = lerp(m[1], p.sy, u); poly([X - 2, Y, X + 2, Y, X - 1 - i, Y + 9 - i], i & 1 ? FE.d : FE.m); } for (const k of [-1, 1.5]) line(p.sx - 1, p.sy + k, p.sx + 2, p.sy + k, FE.k); }
    wing(false);
    s.end(this.x - cx - OX, this.y - cy - OY, { rim: '#ffd9a0', rimA: .55, flash: this.fl > .03 ? .85 : 0, alpha: this.sleep ? clamp(1 - this.sleep, 0, 1) : 1 });
    light(this.x - cx + this.f * p.hx, this.y - cy + p.hy, 60, '#c8d8d8', .5); light(this.x - cx, this.y - cy - 45, 80, '#a8b8c8', .45); const B = this.bellPos; light(B.x - cx, B.y - cy, this.atk.bell ? 60 : 34, '#ffb860', .6);
  }
}

// ---------- Projéteis ----------
class Wave { // onda da badalada
  constructor(x, y, d, v) { Object.assign(this, { x, y, d, v, t: 0 }); }
  update(dt, P) { this.t += dt; this.x += this.d * this.v * dt; if (Math.random() < .6) splash(this.x, this.y, 1, 90); const h = Math.min(1, this.t * 8) * 17; if (this.t > .1 && overlap({ x: this.x - 5, y: this.y - h, w: 10, h }, P.box)) P.hurt(1, this.x); if (this.x < 4 || this.x > G.room.w - 4) { this.dead = true; splash(this.x, this.y, 12, 150); } }
  draw(cx, cy) { const k = Math.min(1, this.t * 8), w = Math.sin(this.t * 22) * 1.5; setT(this.x - cx, this.y - cy, this.d, 0, 1, k); poly([-20, 1, -10, -7, -2, -17 + w, 6, -20 + w, 11, -14, 6, -13, 5, -6, 9, 1], '#3f8b94'); poly([-14, 1, -6, -7, 1, -15 + w, 7, -18 + w, 3, -10, 3, 1], '#8fd0cc'); poly([-4, 1, 0, -10, 5, -16 + w, 1, -8, 0, 1], '#eafff4'); disc(9, -14 + w, 1.4, '#eafff4'); light(this.x - cx, this.y - cy - 8, 34, '#9fe0d8', .6); }
}
class Feather {
  constructor(x, y, a, v) { Object.assign(this, { x, y, a, v, t: 0, cut: true }); }
  update(dt, P) { this.t += dt; const v = this.v * Math.min(1, .35 + this.t * 2.4); this.x += Math.cos(this.a) * v * dt; this.y += Math.sin(this.a) * v * dt; if (Math.random() < .3) part({ x: this.x, y: this.y, l: .3, c: '#9fd0cf' }); if (circRect({ x: this.x, y: this.y, r: 3.5 }, P.box) && P.hurt(1, this.x)) this.dead = true; if (hits(G.room, this.x - 1, this.y - 1, 2, 2) || this.t > 4) { this.dead = true; burst(this.x, this.y, 5, { c: [FE.l, FE.b], k: 'spark', l: .25 }, 110); } }
  draw(cx, cy) { setT(this.x - cx, this.y - cy, 1, this.a, 1, Math.cos(this.t * 13) * .4 + .8); poly([13, 0, 4, -4.5, -10, -3, -13, 0, -10, 3, 4, 4.5], '#1c2740'); poly([12, 0, 4, -3, -9, -2, -9, 2, 4, 3], '#ffe0a8'); poly([12, 0, 4, 3, -9, 2, -9, 0], '#d98a4a'); line(-14, 0, 9, 0, '#fff6e0'); light(this.x - cx, this.y - cy, 26, '#ffc880', .6); }
}
class Drop { // sino que cai, com aviso
  constructor(x, y) { Object.assign(this, { x, f: y, y: -14, t: 0, v: 0 }); }
  update(dt, P) { this.t += dt; if (this.t < .7) return; this.v += 900 * dt; this.y += Math.min(this.v, 330) * dt; if (overlap({ x: this.x - 7, y: this.y, w: 14, h: 15 }, P.box)) P.hurt(1, this.x); if (this.y > this.f - 14) { this.dead = true; splash(this.x, this.f, 9, 130); burst(this.x, this.f - 6, 7, { c: ['#e0a05c', '#a8663f', '#6f4238'], g: 420, s: 2, l: .7 }, 150, -3, -.1); G.shake(1.2); if (Math.random() < .4) Snd.small(); } }
  draw(cx, cy) { const x = this.x - cx; if (this.t < .75) { g.globalAlpha = .12 + .25 * this.t; rect(x - 6, 26, 12, this.f - 26 - cy, '#ffd98a'); g.globalAlpha = .8; const w = 9 - this.t * 4; rect(x - w, this.f - cy, w * 2, 1, '#ffe9ad'); g.globalAlpha = 1; } if (this.t > .3) drawBell(x + (this.t < .7 ? rnd(-1, 1) : 0), Math.max(this.y, 22) - cy, 7.5, 0); light(x, Math.max(this.y, 22) - cy, 26, '#ffb860', .5); }
}
