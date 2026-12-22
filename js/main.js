'use strict';
// ---------- Jogo: estados, câmera, telas ----------
const screenC = document.getElementById('tela'), SG = screenC.getContext('2d'), view = mkCanvas(W, H), copy = mkCanvas(W, H);
const G = {
  state: 'title', t: 0, pl: null, room: null, foes: [], shots: [], stop: 0, slow: 0, sh: 0, cam: { x: 0, y: 216 }, fade: 1, fadeTo: null, white: 0, red: 0, cut: 0, title: 0, area: 0, wind: 0, push: 0, taken: 0, tries: 0, fightT: 0, oilFlash: 0, boss: null, msg: 0, deadT: 0, won: false, flash: 0, nextFlash: 6,
  shake(n) { this.sh = Math.max(this.sh, n); },
  enter(id, x) {
    this.room = this.rooms[id]; this.foes = this.room.foes(); this.shots = []; parts.length = 0; this.boss = null; const P = this.pl;
    this.wind = this.push = this.slow = this.white = this.title = 0; this.cut = 0;
    if (id === 'arena') { P.reset(70, this.room.floor); P.hp = MAXHP; this.room.prog = 1; this.boss = new Boss(this.room); this.foes = [this.boss]; this.cut = 1; this.taken = 0; this.fightT = 0; Snd.level = 1; Snd.music(null); }
    else { P.reset(x, 376); Snd.music('rua'); this.area = 4; }
    this.cam.x = clamp(P.x - W / 2, 0, this.room.w - W); this.cam.y = clamp(P.y - 130, 0, this.room.h - H); this.fade = 1;
  },
  go(fn) { if (!this.fadeTo) { this.fadeTo = fn; this.fadeV = 0; } }
};
function newGame() { G.pl = new Player(); G.rooms.rua.relic.got = false; G.taken = G.tries = 0; G.won = false; G.enter('rua', 60); G.state = 'play'; }

function update() {
  In.poll(); G.t += DT; Snd.tick(); if (In.hit.mute) Snd.mute();
  if (G.fadeTo) { G.fadeV += DT * 3.2; if (G.fadeV >= 1) { const f = G.fadeTo; G.fadeTo = null; f(); G.fade = 1; } return; }
  G.fade = Math.max(0, G.fade - DT * 2.2);
  if (G.state === 'title') { if (In.hit.start || In.hit.jump || In.hit.attack) { Snd.toll(.4); G.go(newGame); } return; }
  if (G.state === 'pause') { if (In.hit.pause || In.hit.start) G.state = 'play'; if (In.hit.retry) G.go(() => { G.state = 'title'; Snd.music(null); }); return; }
  if (G.state === 'win') { G.deadT += DT; updParts(DT); if (G.deadT > 1.5 && (In.hit.start || In.hit.jump)) G.go(() => { G.state = 'play'; G.enter('rua', 1330); G.pl.hp = MAXHP; }); return; }
  if (In.hit.pause && G.state === 'play') { G.state = 'pause'; return; }
  for (const k of ['white', 'red', 'oilFlash']) G[k] = Math.max(0, G[k] - DT * 2); for (const k of ['title', 'area', 'slow', 'msg']) G[k] = Math.max(0, G[k] - DT);
  G.sh *= .88;
  if (G.stop > 0) { G.stop -= DT; return; }
  if (G.slow > 0 && (G.t * 60 | 0) % 3) return;
  const P = G.pl, R = G.room;
  G.wind = Math.abs(G.wind) < .05 ? 0 : G.wind * .94; G.push = Math.max(0, G.push - DT * 1.4);
  P.wind = G.wind * 70 + (G.push && G.boss ? Math.sign(P.x - G.boss.x) * 110 * G.push : 0);
  P.update(DT);
  for (const f of G.foes) f.update(DT, P); G.foes = G.foes.filter(f => f === G.boss || !f.dead);
  for (const s of G.shots) if (!s.dead) s.update(DT, P); G.shots = G.shots.filter(s => !s.dead);
  updParts(DT);
  if (G.boss && !G.cut && !G.boss.dead) G.fightT += DT;
  if (R.id === 'rua') street(P, R);
  if (G.boss && G.boss.over && !P.dead) { G.won = true; P.atk = null; P.vx = 0; G.state = 'win'; G.deadT = 0; Snd.music('fim'); }
  if (P.dead > 1.5 && G.state === 'play') { G.state = 'dead'; G.deadT = 0; Snd.music(null); }
  if (G.state === 'dead') { G.deadT += DT; if (G.deadT > .6 && (In.hit.start || In.hit.jump || In.hit.retry)) { G.tries++; G.go(() => { G.state = 'play'; if (R.id === 'arena') G.enter('arena'); else { G.enter('rua', P.rest ? R.bench.x : 60); P.hp = MAXHP; } }); } else if (G.deadT > .6 && In.hit.pause && R.id === 'arena') G.go(() => { G.state = 'play'; G.enter('rua', R.x || 1330); P.hp = MAXHP; }); }
  // câmera
  const c = G.cam, txx = clamp(P.x + P.f * 22 - W / 2, 0, R.w - W), tyy = clamp(P.y - 128 + (P.vy > 200 ? 25 : 0), 0, R.h - H);
  let bx = txx; if (G.boss && !G.boss.hidden) bx = clamp((P.x * .65 + G.boss.x * .35) - W / 2, 0, R.w - W);
  c.x = lerp(c.x, bx, .075); c.y = lerp(c.y, tyy, .09);
}
function street(P, R) {
  const r = R.relic, b = R.bench, d = R.door; G.hint = null;
  if (!r.got && Math.abs(P.x - r.x) < 13 && Math.abs(P.y - r.y - 4) < 34) { r.got = true; P.hasDash = true; G.msg = 5; Snd.item(); G.stop = .25; burst(r.x, r.y, 40, { c: ['#d5efe6', '#9fd0cf', '#fff4dc'], k: 'spark', dr: 3, l: .9 }, 260); part({ x: r.x, y: r.y, k: 'ring', s: 80, l: .7, c: '#d5efe6' }); }
  if (P.ground && Math.abs(P.x - b.x) < 18 && !P.sit) { G.hint = 'E: descansar'; if (In.hit.use || In.hit.up) { P.sit = true; P.rest = true; P.x = b.x; P.hp = MAXHP; P.oil = Math.max(P.oil, 66); Snd.heal(); G.foes = R.foes(); burst(P.x, P.y - 14, 20, { c: FIRE, dr: 2 }, 80); } }
  if (P.ground && Math.abs(P.x - d.x) < 24) { G.hint = 'E: entrar no Panteão'; if (In.hit.use || In.hit.up) { Snd.toll(.4); G.go(() => G.enter('arena')); } }
}

// ---------- desenho ----------
function drawRelic(r, cx, cy) {
  if (r.got) return; const x = r.x - cx, y = r.y - cy + Math.sin(G.t * 2.4) * 2.5; for (let i = 0; i < 6; i++) { const a = G.t * 1.4 + i * TAU / 6; rect(x + Math.cos(a) * 11, y + Math.sin(a) * 11, 1, 1, '#d5efe6'); }
  setT(x, y); poly([-5, -3, 5, -3, 4, 6, -4, 6], '#a8663f'); poly([1, -3, 5, -3, 4, 6, 1, 6], '#e0a05c'); poly([-3, -7, 3, -7, 5, -3, -5, -3], '#6f4238'); disc(0, 1, 2, '#eafff4'); if (Math.random() < .4) part({ x: r.x + rnd(-2, 2), y: r.y - 8, vy: -22, k: 'puff', s: 2.4, l: .8, c: '#9fd0cf' }); light(x, y, 70, '#a8f0e4', .9);
}
function drawDoor(d, cx, cy) {
  const x = d.x - cx, y = d.y - cy; if (x < -90 || x > W + 90) return; const p = 1 + Math.sin(G.t * 2) * .08;
  g.globalAlpha = .5; for (let i = 0; i < 4; i++) rect(x - 20 + i * 5, y - 58 + i * 9, 40 - i * 10, 58 - i * 9, ['#3a2a3a', '#6f4238', '#a8663f', '#ffc45e'][i]); g.globalAlpha = 1; light(x, y - 28, 78 * p, '#ffb060', .8);
  for (const i of [-1, 0, 1]) { const X = x + i * 25, Y = y - 126 - (i ? 0 : 7), on = !i; rawDisc(X, Y, 10, '#6f4238'); rawDisc(X, Y, 8.4, on ? (G.won ? '#ffe9ad' : '#ffc45e') : '#1c2134'); if (on) { rawLine(X - 3, Y + 5, X - 1, Y - 3, '#3a2a3a'); rawLine(X - 1, Y - 3, X + 5, Y - 1, '#3a2a3a'); rect(X - 2, Y - 4, 3, 3, '#3a2a3a'); light(X, Y, 30, '#ffc45e', .8); } else { rawLine(X, Y, X, Y - 5, '#37425e'); rawLine(X, Y, X + 4, Y, '#37425e'); } }
}
function render() {
  g = view.g; g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; setT();
  if (G.state === 'title') { drawTitle(); return present(); }
  const R = G.room, P = G.pl, still = G.state === 'pause' || G.stop > 0, dt = still ? 0 : DT;
  const cx = Math.round(G.cam.x + (G.sh > .3 ? rnd(-G.sh, G.sh) : 0)), cy = Math.round(clamp(G.cam.y + (G.sh > .3 ? rnd(-G.sh, G.sh) * .7 : 0), R.id === 'arena' ? -6 : 0, R.h - H + 6));
  if (R.id === 'rua') {
    const u = (cy - 216) * .25; g.drawImage(BG.sky, 0, 0); parallax(BG.far, cx, .12, 22 - u * .4); parallax(BG.mid, cx, .28, 38 - u); drawRain(dt, cx, cy, true, 0); parallax(BG.near, cx, .5, 78 - u * 1.8);
    g.drawImage(R.back, cx, Math.max(0, cy), W, H, 0, 0, W, H);
    for (const [x, y] of R.lamps) light(x - cx + 1, y - cy - 38, 84 + Math.sin(G.t * 9 + x) * 2, '#ffb45c', .85);
    const b = R.bench; light(b.x - cx, b.y - cy - 14, 60, '#ffd9a0', .55); drawDoor(R.door, cx, cy); drawRelic(R.relic, cx, cy);
    if (Math.random() < .8) { const X = cx + rnd(W); for (const s of R.solids) if (X > s.x && X < s.x + s.w && s.y > 0) { splash(X, s.y, 2, 45); break; } }
  } else {
    drawArenaBack(R, cx, G.t, R.prog ?? 1); drawRain(dt, cx, cy, true, 0); g.drawImage(R.front, -cx, -cy); for (let i = 0; i < 2; i++) splash(cx + rnd(W), R.floor + rnd(28), 1, 45);
    light(-cx + 111, 150 - cy, 70, '#7fb0c0', .4); light(-cx + 337, 150 - cy, 70, '#7fb0c0', .4);
  }
  drawParts(cx, cy, false);
  for (const f of G.foes) f.draw(cx, cy); setT();
  for (const s of G.shots) { s.draw(cx, cy); setT(); }
  P.draw(cx, cy); setT();
  drawParts(cx, cy, true); drawWater(R, cx, cy, G.t);
  if (R.id === 'arena') { // reflexo no piso alagado
    const y0 = R.floor - cy + 1; copy.g.clearRect(0, 0, W, H); copy.g.drawImage(view, 0, 0); g.globalAlpha = .42;
    for (let i = 0; y0 + i < H; i++) { const sy = Math.round(y0 - 2 - i * 1.7), dx = Math.round(Math.sin(i * .7 + G.t * 3.2) * (1 + i * .06)); if (sy >= 0) g.drawImage(copy, 0, sy, W, 1, dx, y0 + i, W, 1); } g.globalAlpha = 1;
    for (let i = 0; i < 12; i++) { const x = (i * 71 + G.t * (i & 1 ? 7 : -7)) % (R.w) - cx; rect(x, y0 + 4 + i * 11 % 28, 10 + i % 4 * 4, 1, '#6fa8ac'); }
  }
  drawRain(dt, cx, cy, false, (G.wind || 0) * .5);
  let amb = R.ambient; if (G.boss) amb = ['#8a8db8', '#7f78a6', '#986a80'][G.boss.phase - 1]; if (G.boss && G.boss.dead && G.boss.sleep) amb = '#c8b8a8';
  G.nextFlash -= dt; if (G.nextFlash < 0) { G.nextFlash = rnd(7, 16); G.flash = .7; if (Snd.c) setTimeout(() => Snd.noise(1.6, 260, 45, .16, 'lowpass', .8), 700); } G.flash = Math.max(0, G.flash - dt * 2.4); if (G.flash > .05) light(W / 2, 20, 330, '#b8d0e8', G.flash * .6);
  applyLight(g, amb); setT();
  if (G.white > 0) { g.globalAlpha = Math.min(1, G.white) * .8; rect(0, 0, W, H, '#fff4dc'); } if (G.red > 0) { g.globalAlpha = G.red * .4; for (let i = 0; i < 12; i++) { g.strokeStyle = '#e0523a'; g.globalAlpha = G.red * (.4 - i * .032); g.strokeRect(i + .5, i + .5, W - 1 - i * 2, H - 1 - i * 2); } } g.globalAlpha = 1;
  hud(cx, cy); present();
}
function hud(cx, cy) {
  const P = G.pl, R = G.room, t = G.t;
  if (G.state !== 'win') {
    // frasco de óleo
    const ox = 18, oy = 19, lv = P.oil / MAXOIL; rawDisc(ox, oy, 12, '#0b0a16'); rawDisc(ox, oy, 11, G.oilFlash > 0 ? '#e0523a' : '#a8663f'); rawDisc(ox, oy, 9, '#171a2c');
    for (let y = -9; y < 9; y++) if (y > 9 - lv * 18) { const h = Math.sqrt(81 - y * y) | 0; rect(ox - h, oy + y, h * 2, 1, y < 10.5 - lv * 18 ? '#fff0b8' : P.oil >= COST ? '#ff9a3c' : '#9a5a3c'); } rect(ox - 4, oy - 6, 2, 4, '#ffe9c8'); rect(ox - 3, oy - 14, 6, 3, '#e0a05c');
    for (let i = 1; i < 3; i++) rect(ox + 7, oy + 9 - i * 6, 3, 1, '#0b0a16');
    for (let i = 0; i < MAXHP; i++) { const x = 38 + i * 13, y = 17, on = i < P.hp, f = Math.sin(t * 9 + i * 2) * .8; rect(x - 4, y + 4, 8, 3, '#0b0a16'); rect(x - 3, y + 4, 6, 2, on ? '#c59a72' : '#4d3744'); if (on) { setT(x, y + 4); poly([-4, -2, 0, 0, 4, -2, 3, -6, f, -12, -3, -6], '#0b0a16'); poly([-3, -2, 0, 0, 3, -2, 2.4, -5, f, -10.5, -2.4, -5], '#ff8a3c'); poly([-2, -1.6, 0, 0, 2, -1.6, f * .5, -7], '#ffd98a'); setT(); } else rect(x, y + 1, 1, 3, '#4d3744'); }
    if (G.boss && !G.cut && !G.boss.dead) { const w = 200, x = W / 2 - w / 2, y = H - 11, u = G.boss.hp / G.boss.hpMax; G.bar = lerp(G.bar ?? 1, u, .06); rect(x - 2, y - 2, w + 4, 7, '#0b0a16'); rect(x, y, w, 3, '#2c2536'); rect(x, y, w * G.bar, 3, '#fff0b8'); rect(x, y, w * u, 3, '#c2414a'); rect(x, y, w * u, 1, '#e8746a'); for (const k of [.34, .68]) rect(x + w * k, y - 1, 1, 5, '#e0a05c'); text('Dona Garoa', W / 2, y - 11, '#f3e3c3', .5); } else G.bar = 1;
  }
  if (R.id === 'rua' && G.state === 'play') {
    for (const s of R.signs) { const d = Math.abs(P.x - s.x); if (d < s.r && Math.abs(P.y - s.y) < 60) { g.globalAlpha = clamp((s.r - d) / 14, 0, 1); s.t.forEach((l, i) => text(l, clamp(s.x - cx, 96, W - 96), s.y - cy - 88 + i * 12, '#f3e3c3', .5)); g.globalAlpha = 1; } }
    if (G.hint && !P.sit) text(G.hint, P.x - cx, P.y - cy - 40, '#ffd98a', .5);
    if (G.area > 0) { g.globalAlpha = clamp(Math.min(G.area, 4 - G.area) * 1.4, 0, 1); text('Pluviária', W / 2, 30, '#9fd0cf', .5); text(R.name, W / 2, 42, '#f3e3c3', .5, 2); g.globalAlpha = 1; }
    if (G.msg > 0) { g.globalAlpha = clamp(G.msg, 0, 1); rect(0, 74, W, 48, '#0b0a16'); rect(0, 74, W, 1, '#a8663f'); rect(0, 121, W, 1, '#a8663f'); text('Passo de Vapor', W / 2, 82, '#d5efe6', .5, 2); text('C, L ou Shift: dash invulnerável', W / 2, 105, '#f3e3c3', .5); g.globalAlpha = 1; }
  }
  if (G.title > 0) { const a = clamp(Math.min(G.title, 3.2 - G.title) * 2.5, 0, 1); g.globalAlpha = a; text('A Primeira Hora', 26, 128, '#ffc45e'); text('DONA GAROA', 26, 142, '#f3e3c3', 0, 3); text('a Sineira', 28, 170, '#9fd0cf'); g.globalAlpha = 1; }
  if (G.state === 'pause') { shade(.7); text('PAUSA', W / 2, 40, '#ffc45e', .5, 2); ['Setas ou WASD: mover     Z: pular     X: golpear', 'C: dash     F (segurar): reacender', 'V: Centelha     Baixo+V: Bigorna     Cima+V: Gêiser', 'M: som     R: voltar ao título     Esc: continuar'].forEach((l, i) => text(l, W / 2, 80 + i * 18, '#f3e3c3', .5)); }
  if (G.state === 'dead') {
    shade(clamp(G.deadT * 2, 0, .78)); if (G.deadT > .3) {
      text('A chama se apagou', W / 2, 26, '#e8746a', .5, 2); if (G.boss) { const u = 1 - G.boss.hp / G.boss.hpMax, m = clamp((G.deadT - .4) / .9, 0, 1) * u, x = W / 2, y = 104; rawDisc(x, y, 39, '#8d6451'); rawDisc(x, y, 36, '#1c2134'); for (let r = 1; r < 34; r++) { const n = r * 6; for (let i = 0; i < n * m; i++) { const a = -Math.PI / 2 + i / n * TAU; rect(x + Math.cos(a) * r, y + Math.sin(a) * r, 2, 2, '#c98c50'); } } for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; rawLine(x + Math.cos(a) * 30, y + Math.sin(a) * 30, x + Math.cos(a) * 34, y + Math.sin(a) * 34, '#f3e3c3'); } for (const k of [.32, .66]) { const a = -Math.PI / 2 + k * TAU; rawDisc(x + Math.cos(a) * 38, y + Math.sin(a) * 38, 3, '#ffc45e'); } const a = -Math.PI / 2 + m * TAU; rawLine(x, y, x + Math.cos(a) * 28, y + Math.sin(a) * 28, '#fff0b8'); rawDisc(x, y, 3, '#fff0b8'); text(Math.round(u * 100) + '% da Hora vencida', x, 152, '#f3e3c3', .5); }
      if ((G.t * 2 | 0) & 1) text('Z ou Enter: tentar de novo', W / 2, 174, '#ffc45e', .5); if (G.boss) text('Esc: voltar à cidade', W / 2, 190, '#7f98a8', .5);
    }
  }
  if (G.state === 'win') {
    shade(clamp(G.deadT, 0, .62)); const m = G.fightT / 60 | 0, s = G.fightT % 60 | 0, sc = G.taken * 14 + Math.max(0, G.fightT - 90) * .25, gr = sc < 8 ? 'S' : sc < 32 ? 'A' : sc < 58 ? 'B' : 'C';
    text('A PRIMEIRA HORA FOI LIBERTA', W / 2, 30, '#ffc45e', .5, 2); if (G.deadT > .5) { text('Tempo', 120, 72, '#9fd0cf'); text(m + ':' + String(s).padStart(2, '0'), 264, 72, '#f3e3c3', 1); } if (G.deadT > .8) { text('Dano sofrido', 120, 90, '#9fd0cf'); text('' + G.taken, 264, 90, '#f3e3c3', 1); } if (G.deadT > 1.1) { text('Tentativas', 120, 108, '#9fd0cf'); text('' + (G.tries + 1), 264, 108, '#f3e3c3', 1); } if (G.deadT > 1.5) { text('Nota', 120, 136, '#9fd0cf'); text(gr, 264, 126, '#ffe9ad', 1, 4); text('Fim da demo. Onze Horas ainda dormem.', W / 2, 172, '#f3e3c3', .5); text('Enter: voltar à cidade', W / 2, 190, '#ffc45e', .5); }
  }
  const f = G.fadeTo ? G.fadeV : G.fade; if (f > 0) fadeOut(f);
}
function shade(a) { g.globalAlpha = a; rect(0, 0, W, H, '#0b0a16'); g.globalAlpha = 1; }
function fadeOut(f) { g.fillStyle = '#07060d'; const n = clamp(f, 0, 1) * 17; for (let y = 0; y < H; y += 8) for (let x = 0; x < W; x += 8) { const k = clamp(n - 8 * (y / H), 0, 9) | 0; if (k) g.fillRect(x + (8 - Math.min(8, k) >> 1), y + (8 - Math.min(8, k) >> 1), Math.min(8, k), Math.min(8, k)); } if (f >= .98) { g.fillRect(0, 0, W, H); } }
function drawTitle() {
  const t = G.t, cx = t * 9; g.drawImage(BG.sky, 0, 0); parallax(BG.far, cx, .3, 24); parallax(BG.mid, cx, .7, 40); drawRain(DT, cx, 0, true, 0); parallax(BG.near, cx, 1.3, 96);
  rect(0, 188, W, 28, '#12101d'); rect(0, 188, W, 1, '#c59a72'); const p = G.demo || (G.demo = new Player()); p.x = 192; p.y = 188; p.ground = true; p.vx = 0; p.t += DT; p.blink = (t % 4) < .12 ? 1 : 0; p.scarf.update(p.x - 2, p.y - 11, -170 + Math.sin(t * 7) * 90, 150 + Math.sin(t * 9) * 80, DT); p.draw(0, 0); setT(); drawRain(DT, cx, 0, false, 0); light(192, 60, 170, '#ffc070', .75); applyLight(g, '#6a6c98'); setT();
  text('PAVIO', W / 2, 34, '#ffc45e', .5, 6, '#3a2a3a'); text('O Panteão das Horas', W / 2, 88, '#f3e3c3', .5, 2); if ((t * 1.6 | 0) & 1) text('Aperte Z ou Enter', W / 2, 128, '#ffe9ad', .5); text('Demo   teclado ou controle', W / 2, 202, '#7f98a8', .5);
  const f = G.fadeTo ? G.fadeV : G.fade; if (f > 0) fadeOut(f);
}
let last = '';
function present() {
  const dpr = devicePixelRatio || 1, w = innerWidth * dpr, h = innerHeight * dpr, r = Math.min(w / W, h / H), k = r >= 2 ? Math.floor(r) : r, key = k + '|' + dpr;
  if (key !== last) { last = key; screenC.style.width = W * k / dpr + 'px'; screenC.style.height = H * k / dpr + 'px'; }
  SG.imageSmoothingEnabled = false; SG.drawImage(view, 0, 0);
}
buildBG(); G.rooms = { rua: makeStreet(), arena: makeArena() }; bakeStreet(G.rooms.rua); bakeArena(G.rooms.arena); G.room = G.rooms.rua;
let acc = 0, prev = performance.now();
function frame(now) { if (!G.manual) { acc += Math.min(.1, (now - prev) / 1000); let n = 0; while (acc >= DT - .0005) { update(); acc -= DT; n++; } if (n) render(); } prev = now; requestAnimationFrame(frame); }
requestAnimationFrame(frame); screenC.focus();
addEventListener('blur', () => { if (G.state === 'play' && !G.manual) G.state = 'pause'; });
