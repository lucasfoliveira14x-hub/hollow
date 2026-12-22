'use strict';
// ---------- Pavio, o acendedor ----------
const FIRE = ['#fff0b8', '#ffc45e', '#ff8a3c', '#e0523a'];
const MAXHP = 5, MAXOIL = 99, COST = 33;
class Player {
  constructor() {
    this.w = 8; this.h = 18; this.spr = new Sprite(96, 84); this.scarf = new Rope(7, 3.2); this.hasDash = false; this.reset(60, 376); this.hp = MAXHP; this.oil = 0;
  }
  reset(x, y) {
    Object.assign(this, { x, y, vx: 0, vy: 0, f: 1, ground: true, wall: 0, coy: 0, jb: 0, ab: 0, db: 0, inv: 0, dash: 0, dashCd: 0, airDash: true, atk: null, atkCd: 0, combo: 0, spell: null, heal: 0, hurtT: 0, kx: 0, sq: 1, run: 0, t: 0, dead: 0, wj: 0, lookT: 0, sit: false, blink: 0, lean: 0, idleT: 0, pogo: 0, wind: 0 });
    this.scarf.p = null; this.ghosts = []; this.safe = { x, y };
  }
  get box() { return { x: this.x - 4, y: this.y - 18, w: 8, h: 17 }; }
  hurt(d, fx, force) {
    if (this.dead || (!force && (this.inv > 0 || this.dash > 0 || (this.spell && this.spell.k === 'bigorna')))) return false;
    this.hp -= d; this.inv = 1.3; this.hurtT = .28; this.heal = 0; this.atk = null; this.spell = null; this.sit = false;
    const s = Math.sign(this.x - fx) || -this.f; this.kx = s * 170; this.vy = -170; this.f = -s;
    G.stop = .14; G.shake(5); G.taken += d; G.red = 1; Snd.hurt(); burst(this.x, this.y - 12, 22, { c: FIRE, k: 'spark', dr: 3, l: .5 }, 230); part({ x: this.x, y: this.y - 12, k: 'ring', s: 34, l: .35, c: '#ffd9a0' });
    if (this.hp <= 0) { this.dead = .001; G.stop = .35; Snd.toll(.3); }
    return true;
  }
  gain(n) { this.oil = Math.min(MAXOIL, this.oil + n); }
  update(dt) {
    const R = G.room; this.t += dt; this.sq = lerp(this.sq, 1, 1 - Math.exp(-14 * dt)); this.blink -= dt; if (this.blink < -3) this.blink = .12;
    this.animate(dt);
    if (this.dead) { this.dead += dt; this.vy += 500 * dt; this.vx = 0; this.vy = Math.min(this.vy, 60); moveBody(R, this, dt); if (Math.random() < .5) part({ x: this.x + rnd(-4, 4), y: this.y - 12, vy: -40, l: .8, c: pick(FIRE) }); return; }
    const lock = G.cut > 0, D = lock ? {} : In.down, P = lock ? {} : In.hit;
    let ax = (D.right ? 1 : 0) - (D.left ? 1 : 0);
    for (const k of ['inv', 'dashCd', 'atkCd', 'hurtT', 'coy', 'jb', 'ab', 'db', 'wj', 'pogo']) this[k] = Math.max(0, this[k] - dt);
    if (P.jump) this.jb = .12; if (P.attack) this.ab = .14; if (P.dash) this.db = .12;
    if (this.sit) { this.vx = 0; if (ax || P.jump || P.attack || P.up) this.sit = false; else { this.idleT = 0; return; } }

    // dash
    if (this.db && this.hasDash && !this.dash && !this.dashCd && this.airDash && !this.hurtT && !(this.spell && this.spell.t < .3)) {
      this.dash = .18; this.dashCd = .5; this.db = 0; this.atk = null; this.heal = 0; if (ax) this.f = ax; if (this.wall && !this.ground && this.sliding) this.f = -this.wall; if (!this.ground) this.airDash = false;
      Snd.dash(); this.sq = .7; burst(this.x, this.y - 9, 10, { c: ['#d5efe6', '#9fd0cf'], k: 'puff', s: 4, l: .4, dr: 4 }, 70);
    }
    if (this.dash > 0) {
      this.dash -= dt; this.vx = this.f * 290; this.vy = 0; this.ghosts.push({ x: this.x, y: this.y, l: .22 }); part({ x: this.x - this.f * 4, y: this.y - rnd(2, 18), vx: -this.f * 30, vy: -14, k: 'puff', s: rnd(1.5, 4), l: .35, c: pick(['#d5efe6', '#9fd0cf', '#7fb0b8']) });
      moveBody(R, this, dt); if (this.dash <= 0) { this.dash = 0; this.vx = this.f * 100; } return this.after(dt);
    }

    // cura
    if (D.heal && this.ground && this.oil >= COST && this.hp < MAXHP && !this.atk && !this.spell && !this.hurtT) {
      if (!this.heal) Snd.charge(); this.heal += dt; ax = 0; this.vx = 0;
      if (Math.random() < .7) { const a = rnd(TAU); part({ x: this.x + Math.cos(a) * 24, y: this.y - 12 + Math.sin(a) * 24, vx: -Math.cos(a) * 70, vy: -Math.sin(a) * 70, l: .33, c: pick(FIRE) }); }
      if (this.heal > .85) { this.heal = 0; this.hp++; this.oil -= COST; Snd.heal(); burst(this.x, this.y - 14, 20, { c: FIRE, dr: 3 }, 110); part({ x: this.x, y: this.y - 12, k: 'ring', s: 30, l: .4, c: '#ffc45e' }); }
    } else this.heal = 0;

    // magias
    if (P.cast && !this.spell && !this.hurtT) { if (this.oil >= COST) this.cast(D.up ? 'geiser' : D.down ? 'bigorna' : 'centelha'); else { G.oilFlash = .4; Snd.tone(160, 120, .12, 'square', .05); } }
    if (this.spell && this.updSpell(dt)) return this.after(dt);

    // andar
    const acc = this.ground ? 1100 : 800, tv = ax * 104;
    if (!this.hurtT && !this.wj) this.vx = approach(this.vx, tv, acc * dt);
    if (ax && !this.atk && !this.hurtT && !this.wj) this.f = ax;
    if (this.kx) { this.kx = approach(this.kx, 0, 750 * dt); }

    // parede
    this.sliding = !this.ground && this.wall && ax === this.wall && this.vy > -40 && !this.hurtT;
    // pulo
    if (this.jb && !this.hurtT) {
      if (this.ground || this.coy) { this.vy = -300; this.jb = 0; this.coy = 0; this.ground = false; this.sq = 1.28; this.held = true; Snd.jump(); burst(this.x, this.y, 5, { c: '#7f98a8', k: 'puff', s: 2, l: .3 }, 40, -3, -.1); }
      else {
        const w = hits(R, this.x - 7, this.y - 15, 14, 10) ? (hits(R, this.x - 7, this.y - 15, 3, 10) ? -1 : 1) : 0;
        if (w) { this.vy = -282; this.vx = -w * 125; this.wj = .15; this.f = -w; this.jb = 0; this.sq = 1.25; this.held = true; this.airDash = true; Snd.jump(); burst(this.x + w * 5, this.y - 4, 6, { c: '#9fb0bc', k: 'puff', s: 2, l: .3 }, 50); }
      }
    }
    if (!D.jump && this.vy < -90 && this.held && !this.pogo) { this.vy *= .5; this.held = false; }
    this.vy += (Math.abs(this.vy) < 45 && D.jump ? 520 : 800) * dt;
    this.vy = Math.min(this.vy, this.sliding ? 62 : 330);
    if (this.sliding && Math.random() < .3) part({ x: this.x + this.wall * 5, y: this.y - 3, vy: -20, k: 'puff', s: 2, l: .3, c: '#7f98a8' });

    // golpe
    if (this.ab && !this.atkCd && !this.hurtT && !this.heal) {
      const d = D.up ? 'up' : D.down && !this.ground ? 'down' : 'side'; if (this.sliding && d === 'side') this.f = -this.wall;
      this.atk = { d, t: 0, hit: new Set(), c: this.combo ^= 1 }; this.atkCd = .34; this.ab = 0; Snd.slash();
    }
    const was = this.ground, vy0 = this.vy, vx0 = this.vx; this.vx += this.kx + this.wind; moveBody(R, this, dt); this.vx = this.wall ? 0 : vx0;
    if (this.ground) { this.coy = .09; this.airDash = true; this.held = false; if (!was && vy0 > 120) { this.sq = .72; Snd.land(); if (R.id === 'arena') splash(this.x, this.y, 7, 70); else burst(this.x, this.y, 6, { c: '#7f98a8', k: 'puff', s: 2, l: .3 }, 50, -3, -.1); } if (!hits(R, this.x - 20, this.y + 1, 2, 2) === false && !hits(R, this.x + 18, this.y + 1, 2, 2) === false) this.safe = { x: this.x, y: this.y }; }
    if (this.atk) this.updAtk(dt);
    this.after(dt);
  }
  after() {
    for (const w of G.room.water) if (this.x > w.x && this.x < w.x + w.w && this.y > w.y + 8 && !this.dead) {
      splash(this.x, w.y, 26, 170); this.inv = 0; this.dash = 0; this.hurt(1, this.x, true); if (!this.dead) { this.x = this.safe.x; this.y = this.safe.y; this.vx = this.vy = this.kx = 0; this.scarf.p = null; G.fade = 1; }
    }
  }
  updAtk(dt) {
    const a = this.atk; a.t += dt; if (a.t > .26) { this.atk = null; return; }
    if (a.t > .11) return;
    const f = this.f, b = a.d === 'side' ? { x: f > 0 ? this.x - 2 : this.x - 39, y: this.y - 25, w: 41, h: 25 } : a.d === 'up' ? { x: this.x - 17, y: this.y - 52, w: 34, h: 38 } : { x: this.x - 16, y: this.y - 8, w: 32, h: 34 };
    const strike = (o, r) => {
      a.hit.add(o); const ok = o.hit(10, f, a.d); if (!ok) return;
      const X = clamp(this.x + (a.d === 'side' ? f * 26 : 0), r.x, r.x + r.w), Y = clamp(this.y - 12 + (a.d === 'up' ? -26 : a.d === 'down' ? 22 : 0), r.y, r.y + r.h);
      this.gain(11); Snd.hit(); G.stop = Math.max(G.stop, .045); G.shake(1.6);
      part({ x: X, y: Y, k: 'star', s: 15, l: .16, a: rnd(TAU), c: '#fff4dc', front: true }); burst(X, Y, 8, { c: ['#fff4dc', '#ffc45e', '#ff8a3c'], k: 'spark', dr: 5, l: .3, front: true }, 260);
      if (a.d === 'down') { this.vy = -255; this.pogo = .3; this.airDash = true; } else if (a.d === 'side') this.kx = -f * 75;
    };
    for (const o of G.foes) if (!a.hit.has(o)) for (const r of o.rects) if (overlap(b, r)) { strike(o, r); break; }
    for (const s of G.shots) if (s.cut && !s.dead && overlap(b, { x: s.x - 6, y: s.y - 6, w: 12, h: 12 })) { s.dead = true; Snd.clink(); this.gain(3); burst(s.x, s.y, 7, { c: ['#cfdcd8', '#8fa9b5'], k: 'spark', l: .3 }, 160); if (a.d === 'down') { this.vy = -240; this.pogo = .3; } }
  }
  cast(k) {
    this.oil -= COST; this.spell = { k, t: 0, hit: 0 }; this.atk = null; this.heal = 0;
    if (k === 'centelha') { Snd.cast(); G.shots.push(new Comet(this.x + this.f * 12, this.y - 11, this.f)); this.kx = -this.f * 90; G.shake(2.5); part({ x: this.x + this.f * 12, y: this.y - 11, k: 'ring', s: 26, l: .25, c: '#ffc45e' }); }
    if (k === 'geiser') { Snd.steam(); G.shake(3); }
    if (k === 'bigorna') { this.vy = -130; Snd.cast(); }
  }
  updSpell(dt) {
    const s = this.spell; s.t += dt;
    if (s.k === 'centelha') { this.vx *= .8; this.vy = Math.min(this.vy, 10) * .8; const x = this.vx; this.vx += this.kx; this.kx = approach(this.kx, 0, 600 * dt); moveBody(G.room, this, dt); this.vx = x; if (s.t > .24) this.spell = null; return true; }
    if (s.k === 'geiser') {
      this.vx = 0; this.vy = 0; moveBody(G.room, this, dt);
      for (let i = 0; i < 4; i++) part({ x: this.x + rnd(-11, 11), y: this.y - 20 - rnd(12), vx: rnd(-30, 30), vy: -rnd(160, 340), k: 'puff', s: rnd(3, 7), l: rnd(.2, .4), c: pick(['#fff0b8', '#ffc45e', '#ffe9d0', '#d5efe6']), dr: 2 });
      if (s.t > .06 + s.hit * .11 && s.hit < 3) { s.hit++; this.area({ x: this.x - 20, y: this.y - 92, w: 40, h: 78 }, 15); }
      if (s.t > .42) this.spell = null; return true;
    }
    if (s.k === 'bigorna') {
      this.vx = 0; if (s.t < .2) { this.vy += 700 * dt; } else { this.vy = 560; for (let i = 0; i < 2; i++) part({ x: this.x + rnd(-6, 6), y: this.y - rnd(4, 22), vy: -60, k: 'puff', s: rnd(2, 5), l: .3, c: pick(FIRE) }); if (!s.hit && this.area({ x: this.x - 9, y: this.y - 16, w: 18, h: 24 }, 15)) s.hit = 1; }
      moveBody(G.room, this, dt);
      if (this.ground && s.t > .2) { this.spell = null; this.inv = Math.max(this.inv, .35); this.sq = .55; Snd.boom(); G.shake(6); G.stop = .06; this.area({ x: this.x - 50, y: this.y - 30, w: 100, h: 32 }, 30); burst(this.x, this.y - 2, 34, { c: FIRE, k: 'puff', s: 4, l: .5, dr: 4 }, 260, -3.14, 0); part({ x: this.x, y: this.y - 2, k: 'ring', s: 56, l: .35, c: '#ffc45e' }); if (G.room.id === 'arena') splash(this.x, this.y, 22, 190); }
      return true;
    }
  }
  area(b, d) { let any = false; for (const o of G.foes) for (const r of o.rects) if (overlap(b, r)) { if (o.hit(d, Math.sign(o.x - this.x) || 1, 'spell')) { any = true; Snd.hit(); burst(clamp(this.x, r.x, r.x + r.w), r.y + r.h / 2, 8, { c: FIRE, k: 'spark', l: .35, front: true }, 220); } break; } return any; }

  // ---------- animação ----------
  animate(dt) {
    const mv = Math.abs(this.vx); if (this.ground && mv > 12) { const o = this.run; this.run += mv * dt * .15; if ((o / Math.PI | 0) !== (this.run / Math.PI | 0)) { Snd.step(); if (G.room.id === 'arena') splash(this.x, this.y, 3, 45); } }
    this.lean = lerp(this.lean, this.dash > 0 ? .5 : clamp(this.vx * this.f / 104, -1, 1) * (this.ground ? .16 : .1), 1 - Math.exp(-16 * dt));
    this.idleT += dt; for (const h of this.ghosts) h.l -= dt; this.ghosts = this.ghosts.filter(h => h.l > 0);
    this.scarf.update(this.x - this.f * 2, this.y - 11 * this.sq, -this.f * 130 - this.vx * 1.5 + Math.sin(this.t * 7) * 90, 190 + Math.sin(this.t * 9) * 80, dt);
  }
  draw(cx, cy) {
    if (this.dead > .7) return;
    const s = this.spr, OX = 48, OY = 62, f = this.f, q = this.run, air = !this.ground, mv = Math.abs(this.vx) > 12 && this.ground, a = this.atk;
    for (const h of this.ghosts) { g.globalAlpha = h.l * 2; const t = s.tint('#9fd0cf'); g.drawImage(t, Math.round(h.x - cx - OX), Math.round(h.y - cy - OY)); } g.globalAlpha = 1;
    s.begin();
    const breathe = mv || air ? 0 : Math.sin(this.t * 3) * .5, sit = this.sit ? 1 : 0, kneel = this.heal > 0 ? 3 : 0;
    // cachecol
    setT(); const sp = this.scarf.p;
    if (sp) for (let i = 1; i < sp.length; i++) { const A = sp[i - 1], B = sp[i]; cap(A.x - this.x + OX, A.y - this.y + OY, 1.9 - i * .12, B.x - this.x + OX, B.y - this.y + OY, 1.8 - i * .14, i & 1 ? '#c2414a' : '#a53040'); }
    const sy = this.sq, sx = 1 / Math.sqrt(sy);
    setT(OX, OY + (sit ? -8 : 0), f, this.lean + (this.hurtT > 0 ? -.45 : 0), sx, sy);
    // pernas
    const leg = (p, c) => {
      const hx = p ? 1.5 : -1.5; let fx, fy, kx;
      if (sit) { fx = 5 + hx; fy = 3 + Math.sin(this.t * 2.4 + p * 3) * 1.5; kx = 5; cap(hx, -5, 1.3, kx, -4, 1.2, c); cap(kx, -4, 1.2, fx, fy, 1, c); poly([fx - 1, fy, fx + 3, fy, fx + 3, fy + 2, fx - 1, fy + 2], '#5b3d42'); return; }
      if (kneel) { fx = p ? 4 : -4; fy = -1; } else if (this.dash > 0) { fx = p ? -4 : -7; fy = p ? -2 : -4; } else if (this.sliding) { fx = p ? 3 : 1; fy = p ? -3 : 0; }
      else if (air) { const u = clamp(this.vy / 240, -1, 1); fx = p ? 3 - u : -3 + u; fy = p ? -3 + u * 2.5 : u < 0 ? 0 : -2; }
      else if (mv) { const A = q + p * Math.PI; fx = Math.cos(A) * 5.5; fy = -1 - Math.max(0, Math.sin(-A)) * 4; } else { fx = p ? 2.5 : -2.5; fy = -1; }
      kx = (hx + fx) / 2 + 1.2; const ky = (-7 + kneel + fy) / 2 - .3; cap(hx, -7 + kneel, 1.4, kx, ky, 1.2, c); cap(kx, ky, 1.2, fx, fy, 1, c); poly([fx - 1.5, fy - 1, fx + 2.6, fy - 1, fx + 2.6, fy + 1, fx - 1.5, fy + 1], '#5b3d42');
    };
    leg(0, '#1c2134');
    // arma guardada
    const bob = (mv ? Math.abs(Math.sin(q)) * 1.4 : breathe) - kneel, by = -bob;
    if (!a && !(this.spell && this.spell.k === 'bigorna')) this.needle(-4, -8 + by, -2.25 + (air ? .15 : 0), 17);
    // casaco
    const sway = mv ? Math.sin(q * 2) : 0, flare = air ? clamp(this.vy / 160, -1, 1.4) : 0;
    poly([-3, -13 + by, 3, -13 + by, 4.2 + flare, -5 + by * .5, 5 + sway + flare * 1.6, -3.4 - flare, 0, -4 + by * .4, -5.4 + sway - flare * 1.6, -3.4 - flare * 1.4, -4.4 - flare, -6 + by * .5], '#2f5566');
    poly([.5, -13 + by, 3, -13 + by, 4.2 + flare, -5 + by * .5, 5 + sway, -3.6 - flare, 1.4, -4 + by * .4], '#457a85'); line(1, -11 + by, 1, -5 + by, '#1e3848'); line(2, -10 + by, 2, -10 + by, '#ffc45e'); line(2, -7 + by, 2, -7 + by, '#ffc45e');
    leg(1, '#272d44');
    // braço
    let hx = 4, hy = -8 + by, sw = null;
    if (a) {
      const u = clamp(a.t / .1, 0, 1), e = 1 - Math.pow(1 - u, 3), dn = a.c ? 1 : -1;
      sw = a.d === 'side' ? lerp(-1.9 * dn, 1.25 * dn, e) : a.d === 'up' ? -Math.PI / 2 + lerp(-1.7 * dn, 1.5 * dn, e) : Math.PI / 2 + lerp(1.7 * dn, -1.5 * dn, e);
      hx = 2 + Math.cos(sw) * 6; hy = -9 + Math.sin(sw) * 6;
    } else if (this.spell) { if (this.spell.k === 'centelha') { hx = 8; hy = -10; } else if (this.spell.k === 'geiser') { hx = 2; hy = -20; } else { hx = 3; hy = -4; this.needle(3, -6, Math.PI / 2, 22); } }
    else if (mv) { hx = 3 - Math.cos(q) * 4; hy = -7 + by; } else if (air) { hx = 5; hy = -11 - clamp(this.vy / 130, -2, 2); } else if (this.sliding) { hx = 5; hy = -13; } else if (kneel) { hx = 4; hy = -9; }
    cap(1.5, -11 + by, 1.5, hx, hy, 1.2, '#3a6a78'); disc(hx, hy, 1.4, '#c59a72');
    if (a) this.needle(hx, hy, sw, 23);
    poly([-3.4, -13.6 + by, 3.6, -13.6 + by, 4, -11.4 + by, -3.8, -11.4 + by], '#c2414a'); line(-1, -13 + by, 3, -13 + by, '#e36a62');
    // cabeça-lanterna
    const ht = this.hurtT > 0 ? .3 : a ? (a.d === 'up' ? -.25 : .08) : air ? clamp(this.vy / 900, -.2, .3) : mv ? Math.sin(q * 2) * .05 : Math.sin(this.t * 1.5) * .04, hb = by - .3 + (mv ? Math.sin(q * 2 - .8) * .5 : 0);
    const C = Math.cos(ht), Z = Math.sin(ht), L = p => { const o = []; for (let i = 0; i < p.length; i += 2) o.push(p[i] * C - p[i + 1] * Z, -13 + hb + p[i] * Z + p[i + 1] * C); return o; };
    poly(L([-4.6, 0, 4.6, 0, 3.6, -2, -3.6, -2]), '#8d5a3f'); poly(L([-4.6, -2, 4.6, -2, 4.9, -8.4, -4.9, -8.4]), this.hp <= 1 ? '#5b2a35' : '#a8482f');
    const fl = Math.sin(this.t * 17) * .6 + Math.sin(this.t * 29) * .4, fh = 2.6 + this.hp * .55 + fl * .4;
    poly(L([-3.4, -2, 3.4, -2, 3.2, -4.4, .6 + fl, -2.4 - fh, -2.8, -4.6]), '#ff8a3c'); poly(L([-2.6, -2, 2.8, -2, 2.2, -4, .4 + fl * .6, -1.6 - fh * .75, -1.8, -4]), '#ffc45e'); poly(L([-1.4, -2, 1.8, -2, .4, -4.4]), '#fff0b8');
    poly(L([-5.4, -8, 5.4, -8, 3, -11, -3, -11]), '#a8663f'); poly(L([1, -8, 5.4, -8, 3, -11, 1, -11]), '#e0a05c'); poly(L([-1.4, -10.6, 1.6, -10.6, 1.2, -13, -1, -13]), '#8d5a3f');
    const eH = this.blink > 0 || kneel || sit ? .9 : 2.6; for (const ex of [.2, 3]) poly(L([ex, -3.8, ex + 1.3, -3.8, ex + 1.3, -3.8 - eH, ex, -3.8 - eH]), '#1a0f1c');
    s.end(this.x - cx - OX, this.y - cy - OY, { rim: '#bfe3da', rimA: .35, flash: this.hurtT > .16 ? 1 : 0, alpha: this.inv > 0 && this.hurtT <= 0 && (this.t * 14 | 0) & 1 ? .35 : 1 });
    if (a) this.arc(cx, cy, a);
    light(this.x - cx + f, this.y - cy - 16, 62 + fl * 2 + this.hp * 4, '#ffb060', .85);
  }
  needle(x, y, a, l) { // o Ponteiro
    const c = Math.cos(a), s = Math.sin(a), P = (u, v) => [x + c * u - s * v, y + s * u + c * v];
    poly([...P(-3, -.7), ...P(l * .5, -.9), ...P(l * .5, .9), ...P(-3, .7)], '#b78a55'); poly([...P(l * .45, 0), ...P(l * .62, -2.8), ...P(l, 0), ...P(l * .62, 2.8)], '#f3e3c3'); poly([...P(l * .45, 0), ...P(l * .62, 2.8), ...P(l, 0)], '#c9b18a'); disc(...P(l * .3, 0), 1.9, '#8d5a3f');
  }
  arc(cx, cy, a) {
    const u = a.t / .17; if (u >= 1) return; const dn = a.c ? 1 : -1, base = a.d === 'side' ? 0 : a.d === 'up' ? -Math.PI / 2 : Math.PI / 2, d2 = a.d === 'down' ? -dn : dn;
    const head = lerp(-1.7, 1.45, 1 - Math.pow(1 - clamp(a.t / .09, 0, 1), 2)), tail = lerp(-1.75, 1.45, clamp((a.t - .045) / .125, 0, 1));
    setT(this.x - cx, this.y - cy - (a.d === 'down' ? 6 : 12), this.f);
    const mk = (R, th, col) => { const o = [], b = [], n = 14; for (let i = 0; i <= n; i++) { const v = i / n, A = base + lerp(tail, head, v) * d2, k = Math.sin(Math.min(1, v * 1.15) * Math.PI * .92), w = a.d === 'side' ? .72 : .85; const px = r => { const X = Math.cos(A - base) * r, Y = Math.sin(A - base) * r * w; return [Math.cos(base) * X - Math.sin(base) * Y, Math.sin(base) * X + Math.cos(base) * Y]; }; o.push(...px(R)); b.unshift(px(R - th * k * (1 - u * .6))); } poly([...o, ...b.flat()], col); };
    mk(39, 15, '#d9763c'); mk(39, 10, '#ffc878'); mk(39, 5, '#fff6e0'); light(this.x - cx + (a.d === 'side' ? this.f * 22 : 0), this.y - cy - 12, 40, '#ffca80', .5 * (1 - u));
  }
}

// ---------- Centelha ----------
class Comet {
  constructor(x, y, f) { Object.assign(this, { x, y, f, t: 0, hitd: false }); }
  update(dt) {
    this.t += dt; this.x += this.f * 330 * dt; for (let i = 0; i < 2; i++) part({ x: this.x - this.f * 6, y: this.y + rnd(-6, 6), vx: -this.f * rnd(20, 80), vy: rnd(-20, 20), k: 'puff', s: rnd(2, 4), l: .3, c: pick(FIRE) });
    const b = { x: this.x - 10, y: this.y - 9, w: 20, h: 18 };
    for (const o of G.foes) if (!this.hitd) for (const r of o.rects) if (overlap(b, r)) { if (o.hit(32, this.f, 'spell')) { this.hitd = true; this.pop(); Snd.boom(); G.stop = .06; G.shake(3); } break; }
    if (hits(G.room, this.x - 3, this.y - 3, 6, 6) || this.t > 1.6) this.pop();
  }
  pop() { if (this.dead) return; this.dead = true; burst(this.x, this.y, 22, { c: FIRE, k: 'spark', l: .4, dr: 4 }, 260); part({ x: this.x, y: this.y, k: 'ring', s: 30, l: .3, c: '#ffc45e' }); }
  draw(cx, cy) {
    const w = Math.sin(this.t * 40) * 2, k = Math.min(1, this.t * 12); setT(this.x - cx, this.y - cy, this.f, 0, k, k);
    poly([10, 0, 5, -8, -8, -7 + w, -26, -2 - w, -16, 1, -24, 6 + w, -6, 8, 5, 8], '#e0523a'); poly([9, 0, 4, -6, -7, -5, -18, w, -6, 6, 4, 6], '#ff8a3c'); poly([8, 0, 3, -4, -6, -3, -12, -w * .5, -5, 4, 3, 4], '#ffc45e'); disc(3, 0, 3, '#fff0b8'); light(this.x - cx, this.y - cy, 70, '#ff9a4a', .9);
  }
}
