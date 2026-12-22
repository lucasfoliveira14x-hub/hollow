'use strict';
// ---------- Base ----------
const W = 384, H = 216, DT = 1 / 60;
const TAU = Math.PI * 2;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const pick = a => a[Math.random() * a.length | 0];
const approach = (v, t, d) => v < t ? Math.min(v + d, t) : Math.max(v - d, t);
function seeded(s) { return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

function mkCanvas(w, h) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d'); x.imageSmoothingEnabled = false; c.g = x; return c;
}

// ---------- Rasterizador de pixels duros (sem suavização) ----------
let g = null; // contexto atual
const T = { x: 0, y: 0, f: 1, c: 1, s: 0, sx: 1, sy: 1 };
function setT(x = 0, y = 0, f = 1, rot = 0, sx = 1, sy = 1) {
  T.x = x; T.y = y; T.f = f; T.c = Math.cos(rot); T.s = Math.sin(rot); T.sx = sx; T.sy = sy;
}
const tx = (x, y) => T.x + T.f * (T.c * x * T.sx - T.s * y * T.sy);
const ty = (x, y) => T.y + T.s * x * T.sx + T.c * y * T.sy;

function rawPoly(p, col) {
  let y0 = 1e9, y1 = -1e9; const n = p.length;
  for (let i = 1; i < n; i += 2) { if (p[i] < y0) y0 = p[i]; if (p[i] > y1) y1 = p[i]; }
  g.fillStyle = col;
  const a = Math.ceil(y0 - .5), b = Math.floor(y1 - .5);
  const xs = [];
  for (let y = a; y <= b; y++) {
    xs.length = 0; const yy = y + .5;
    for (let i = 0, j = n - 2; i < n; j = i, i += 2) {
      const ya = p[i + 1], yb = p[j + 1];
      if ((ya <= yy) !== (yb <= yy)) xs.push(p[i] + (yy - ya) / (yb - ya) * (p[j] - p[i]));
    }
    xs.sort((m, k) => m - k);
    for (let i = 0; i + 1 < xs.length; i += 2) {
      const l = Math.round(xs[i]), r = Math.round(xs[i + 1]);
      g.fillRect(l, y, Math.max(1, r - l), 1);
    }
  }
}
function poly(pts, col) {
  const o = new Array(pts.length);
  for (let i = 0; i < pts.length; i += 2) { o[i] = tx(pts[i], pts[i + 1]); o[i + 1] = ty(pts[i], pts[i + 1]); }
  rawPoly(o, col);
}
function rawDisc(x, y, r, col) {
  g.fillStyle = col;
  if (r < .8) { g.fillRect(Math.floor(x), Math.floor(y), 1, 1); return; }
  for (let yy = Math.ceil(y - r - .5); yy <= y + r - .5; yy++) {
    const d = yy + .5 - y, h = Math.sqrt(Math.max(0, r * r - d * d));
    const l = Math.round(x - h), e = Math.round(x + h);
    if (e > l) g.fillRect(l, yy, e - l, 1);
  }
}
const disc = (x, y, r, col) => rawDisc(tx(x, y), ty(x, y), r, col);
function rawLine(x0, y0, x1, y1, col) {
  x0 = Math.floor(x0); y0 = Math.floor(y0); x1 = Math.floor(x1); y1 = Math.floor(y1);
  g.fillStyle = col;
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) || 1;
  if (n > 2000) return;
  for (let i = 0; i <= n; i++) g.fillRect(Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n), 1, 1);
}
const line = (a, b, c, d, col) => rawLine(tx(a, b), ty(a, b), tx(c, d), ty(c, d), col);
function cap(x0, y0, r0, x1, y1, r1, col) {
  const a = tx(x0, y0), b = ty(x0, y0), c = tx(x1, y1), d = ty(x1, y1);
  const dx = c - a, dy = d - b, l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l;
  rawPoly([a + nx * r0, b + ny * r0, c + nx * r1, d + ny * r1, c - nx * r1, d - ny * r1, a - nx * r0, b - ny * r0], col);
  if (r0 >= .8) rawDisc(a, b, r0, col);
  if (r1 >= .8) rawDisc(c, d, r1, col);
}
function rect(x, y, w, h, col) { g.fillStyle = col; g.fillRect(Math.round(x), Math.round(y), w, h); }
function ring(x, y, r, col, th = 1) {
  g.fillStyle = col; const n = Math.max(12, r * 5 | 0);
  for (let i = 0; i < n; i++) { const a = i / n * TAU; g.fillRect(Math.round(x + Math.cos(a) * r), Math.round(y + Math.sin(a) * r), th, th); }
}

// ---------- Sprite com contorno, luz de borda e clarão ----------
class Sprite {
  constructor(w, h) { this.w = w; this.h = h; this.c = mkCanvas(w, h); this.t = mkCanvas(w, h); }
  begin() { this.c.g.clearRect(0, 0, this.w, this.h); this._g = g; g = this.c.g; }
  tint(col) {
    const t = this.t.g; t.globalCompositeOperation = 'source-over'; t.clearRect(0, 0, this.w, this.h);
    t.drawImage(this.c, 0, 0); t.globalCompositeOperation = 'source-in'; t.fillStyle = col; t.fillRect(0, 0, this.w, this.h);
    t.globalCompositeOperation = 'source-over'; return this.t;
  }
  end(x, y, { outline = '#0b0a16', rim = null, rimA = .5, flash = 0, flashCol = '#fff4dc', alpha = 1 } = {}) {
    g = this._g; x = Math.round(x); y = Math.round(y);
    g.globalAlpha = alpha;
    if (outline) { const s = this.tint(outline); g.drawImage(s, x - 1, y); g.drawImage(s, x + 1, y); g.drawImage(s, x, y - 1); g.drawImage(s, x, y + 1); }
    g.drawImage(this.c, x, y);
    if (rim && flash <= 0) {
      const s = this.tint(rim), t = s.g; t.globalCompositeOperation = 'destination-out'; t.drawImage(this.c, -1, 1); t.globalCompositeOperation = 'source-over';
      g.globalAlpha = alpha * rimA; g.drawImage(s, x, y);
    }
    if (flash > 0) { g.globalAlpha = alpha * Math.min(1, flash); g.drawImage(this.tint(flashCol), x, y); }
    g.globalAlpha = 1;
  }
}

// ---------- Fonte 5x7 ----------
const FONT = ('0000000000 00005F0000 0007000700 147F147F14 242A7F2A12 2313086462 3649562050 0008070300 001C224100 0041221C00 2A1C7F1C2A 08083E0808 0080703000 0808080808 0000606000 2010080402 ' +
  '3E5149453E 00427F4000 7249494946 2141494D33 1814127F10 2745454539 3C4A494931 4121110907 3649494936 464949291E 0000140000 0040340000 0008142241 1414141414 0041221408 0201590906 3E415D594E ' +
  '7C1211127C 7F49494936 3E41414122 7F4141413E 7F49494941 7F09090901 3E41415173 7F0808087F 00417F4100 2040413F01 7F08142241 7F40404040 7F021C027F 7F0408107F 3E4141413E 7F09090906 3E4151215E 7F09192946 2649494932 03017F0103 3F4040403F 1F2040201F 3F4038403F 6314081463 0304780403 6159494D43 ' +
  '007F414141 0204081020 004141417F 0402010204 4040404040 0003070800 2054547840 7F28444438 3844444428 384444287F 3854545418 00087E0902 18A4A49C78 7F08040478 00447D4000 2040403D00 7F10284400 00417F4000 7C04780478 7C08040478 3844444438 FC18242418 18242418FC 7C08040408 4854545424 04043F4424 3C4040207C 1C2040201C 3C4030403C 4428102844 4C9090907C 4464544C44').split(' ');
const ACC = { '\u0301': [[3, -1], [2, 0]], '\u0300': [[1, -1], [2, 0]], '\u0302': [[2, -1], [1, 0], [3, 0]], '\u0303': [[0, 0], [1, -1], [2, 0], [3, -1]], '\u0327': [[2, 8], [1, 9]] };
const textCache = new Map();
function textImg(str, col) {
  const k = col + '|' + str; let c = textCache.get(k); if (c) return c;
  const px = []; let x = 0, cx = 0, last = '';
  for (const ch of str.normalize('NFD')) {
    if (ACC[ch]) { const up = last !== last.toLowerCase(); for (const [a, b] of ACC[ch]) px.push([cx + a, b < 5 ? b - (up ? 2 : 0) : b - 1]); continue; }
    last = ch;
    if (ch === ' ') { x += 4; continue; }
    const h = FONT[ch.charCodeAt(0) - 32]; if (!h) continue;
    let lo = 5, hi = 0; const cols = [];
    for (let i = 0; i < 5; i++) { cols[i] = parseInt(h.substr(i * 2, 2), 16); if (cols[i]) { lo = Math.min(lo, i); hi = i; } }
    cx = x - lo;
    for (let i = lo; i <= hi; i++) for (let b = 0; b < 8; b++) if (cols[i] >> b & 1) px.push([cx + i, b]);
    x += hi - lo + 2;
  }
  c = mkCanvas(Math.max(1, x + 2), 14); c.tw = x - 1; c.g.fillStyle = col;
  for (const [a, b] of px) c.g.fillRect(a, b + 4, 1, 1);
  if (textCache.size > 400) textCache.clear();
  textCache.set(k, c); return c;
}
function text(str, x, y, col = '#f3e3c3', align = 0, scale = 1, shadow = '#0b0a16') {
  const c = textImg(str, col); x = Math.round(x - c.tw * scale * align); y = Math.round(y);
  if (shadow) { const s = textImg(str, shadow); g.drawImage(s, x + scale, y - 4 * scale + scale, s.width * scale, 14 * scale); }
  g.drawImage(c, x, y - 4 * scale, c.width * scale, 14 * scale);
}

// ---------- Controles ----------
const KEYS = {
  ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down',
  KeyZ: 'jump', Space: 'jump', KeyK: 'jump', KeyX: 'attack', KeyJ: 'attack', KeyC: 'dash', KeyL: 'dash', ShiftLeft: 'dash',
  KeyV: 'cast', KeyI: 'cast', KeyF: 'heal', KeyU: 'heal', KeyE: 'use', Enter: 'start', Escape: 'pause', KeyP: 'pause', KeyM: 'mute', KeyR: 'retry'
};
const In = {
  kb: {}, down: {}, hit: {}, queue: new Set(), prevPad: {},
  poll() {
    const pad = {};
    const gp = navigator.getGamepads ? [...navigator.getGamepads()].find(p => p && p.connected) : null;
    if (gp) {
      const b = i => gp.buttons[i] && gp.buttons[i].pressed, ax = gp.axes;
      pad.left = b(14) || ax[0] < -.4; pad.right = b(15) || ax[0] > .4; pad.up = b(12) || ax[1] < -.5; pad.down = b(13) || ax[1] > .5;
      pad.jump = b(0); pad.attack = b(2); pad.cast = b(1); pad.heal = b(3) || b(4); pad.dash = b(7) || b(5); pad.use = b(12); pad.start = b(9) || b(0); pad.pause = b(9); pad.retry = b(0);
    }
    this.hit = {};
    for (const a of this.queue) this.hit[a] = true;
    this.queue.clear();
    for (const a in pad) if (pad[a] && !this.prevPad[a]) this.hit[a] = true;
    this.down = {};
    for (const c in this.kb) if (this.kb[c]) this.down[KEYS[c]] = true;
    for (const a in pad) if (pad[a]) this.down[a] = true;
    this.prevPad = pad;
  }
};
addEventListener('keydown', e => {
  const a = KEYS[e.code]; if (!a || e.ctrlKey || e.metaKey || e.altKey) return;
  e.preventDefault(); if (!e.repeat) { In.kb[e.code] = true; In.queue.add(a); Snd.init(); }
});
addEventListener('keyup', e => { In.kb[e.code] = false; });
addEventListener('blur', () => { In.kb = {}; });
addEventListener('pointerdown', () => Snd.init());

// ---------- Partículas ----------
const parts = [];
function part(o) { if (parts.length < 700) parts.push(Object.assign({ x: 0, y: 0, vx: 0, vy: 0, g: 0, dr: 0, l: .5, m: 0, c: '#fff', s: 1, k: 'px', a: 0, va: 0 }, o)); }
function burst(x, y, n, o, sp = 80, a0 = 0, a1 = TAU) {
  for (let i = 0; i < n; i++) {
    const a = rnd(a0, a1), v = rnd(.25, 1) * sp;
    part(Object.assign({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, a: rnd(TAU), va: rnd(-8, 8) }, o, { l: (o.l || .5) * rnd(.5, 1), c: Array.isArray(o.c) ? pick(o.c) : o.c }));
  }
}
const splash = (x, y, n = 8, sp = 90) => burst(x, y, n, { c: ['#9fd0cf', '#5f98a2', '#d5efe6'], g: 420, l: .55 }, sp, -2.6, -.5);
function updParts(dt) {
  for (let i = parts.length - 1; i >= 0; i--) {
    const p = parts[i]; p.m += dt; if (p.m >= p.l) { parts[i] = parts[parts.length - 1]; parts.pop(); continue; }
    p.vy += p.g * dt; const d = Math.exp(-p.dr * dt); p.vx *= d; p.vy *= d; p.x += p.vx * dt; p.y += p.vy * dt; p.a += p.va * dt;
    if (p.k === 'plume') p.x += Math.sin(p.m * 5 + p.a) * 20 * dt;
  }
}
function drawParts(cx, cy, front) {
  for (const p of parts) {
    if (!!p.front !== front) continue;
    const u = p.m / p.l, x = p.x - cx, y = p.y - cy;
    if (x < -60 || x > W + 60 || y < -60 || y > H + 60) continue;
    if (p.k === 'px') rect(x, y, p.s, p.s, p.c);
    else if (p.k === 'puff') rawDisc(x, y, p.s * (1 - u * u), p.c);
    else if (p.k === 'ring') { g.globalAlpha = 1 - u; ring(x, y, p.s * Math.sqrt(u) + 2, p.c, u < .4 ? 2 : 1); g.globalAlpha = 1; }
    else if (p.k === 'spark') rawLine(x, y, x - p.vx * .04 * (1 - u), y - p.vy * .04 * (1 - u), p.c);
    else if (p.k === 'plume') { const c = Math.cos(p.a), s = Math.sin(p.a) * .7; rawLine(x - c * p.s, y - s * p.s, x + c * p.s, y + s * p.s, p.c); rect(x, y, 2, 1, p.c); }
    else if (p.k === 'star') { const r = p.s * (1 - u), c = Math.cos(p.a), s = Math.sin(p.a); rawLine(x - c * r, y - s * r, x + c * r, y + s * r, p.c); rawLine(x + s * r * .5, y - c * r * .5, x - s * r * .5, y + c * r * .5, p.c); }
  }
}

// ---------- Cordas (cachecol, crista) ----------
class Rope {
  constructor(n, seg) { this.n = n; this.seg = seg; this.p = null; }
  update(x, y, gx, gy, dt) {
    if (!this.p) { this.p = []; for (let i = 0; i < this.n; i++) this.p.push({ x: x + Math.sign(gx || 1) * i * this.seg, y, ox: x, oy: y }); for (const q of this.p) { q.ox = q.x; q.oy = q.y; } }
    const p = this.p;
    if (Math.hypot(p[0].x - x, p[0].y - y) > 90) { const dx = x - p[0].x, dy = y - p[0].y; for (const q of p) { q.x += dx; q.y += dy; q.ox += dx; q.oy += dy; } }
    p[0].x = x; p[0].y = y;
    for (let i = 1; i < p.length; i++) { const q = p[i], vx = (q.x - q.ox) * .88, vy = (q.y - q.oy) * .88; q.ox = q.x; q.oy = q.y; q.x += vx + gx * dt * dt; q.y += vy + gy * dt * dt; }
    for (let k = 0; k < 3; k++) for (let i = 1; i < p.length; i++) {
      const a = p[i - 1], b = p[i], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || .01, e = (d - this.seg) / d;
      if (i === 1) { b.x -= dx * e; b.y -= dy * e; } else { a.x += dx * e * .5; a.y += dy * e * .5; b.x -= dx * e * .5; b.y -= dy * e * .5; }
    }
    for (let i = 1; i < p.length; i++) { const a = p[i - 1], b = p[i], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy); if (d > this.seg * 1.15) { b.x = a.x + dx / d * this.seg * 1.15; b.y = a.y + dy / d * this.seg * 1.15; } }
  }
}

// ---------- Luz ----------
const lightC = mkCanvas(W, H), lightSpr = new Map();
let lights = [];
function light(x, y, r, col, a = 1) { lights.push([x, y, r, col, a]); }
function lightSprite(col) {
  let c = lightSpr.get(col); if (c) return c;
  c = mkCanvas(128, 128); const L = 9;
  c.g.fillStyle = col;
  for (let i = 0; i < L; i++) { c.g.globalAlpha = .14 + i * .012; c.g.beginPath(); c.g.arc(64, 64, 63 * Math.pow(1 - i / L, 1.15), 0, TAU); c.g.fill(); }
  lightSpr.set(col, c); return c;
}
function applyLight(view, ambient) {
  const l = lightC.g; l.globalCompositeOperation = 'source-over'; l.globalAlpha = 1; l.fillStyle = ambient; l.fillRect(0, 0, W, H);
  l.globalCompositeOperation = 'lighter';
  for (const [x, y, r, c, a] of lights) { if (x + r < 0 || x - r > W || y + r < 0 || y - r > H) continue; l.globalAlpha = clamp(a, 0, 1); l.drawImage(lightSprite(c), Math.round(x - r), Math.round(y - r), Math.round(r * 2), Math.round(r * 2)); }
  view.globalCompositeOperation = 'multiply'; view.drawImage(lightC, 0, 0);
  view.globalCompositeOperation = 'lighter';
  for (const [x, y, r, c, a] of lights) { view.globalAlpha = clamp(a * .16, 0, 1); view.drawImage(lightSprite(c), Math.round(x - r * .7), Math.round(y - r * .7), Math.round(r * 1.4), Math.round(r * 1.4)); }
  view.globalAlpha = 1; view.globalCompositeOperation = 'source-over';
  lights = [];
}
const overlap = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
const circRect = (c, r) => { const dx = c.x - clamp(c.x, r.x, r.x + r.w), dy = c.y - clamp(c.y, r.y, r.y + r.h); return dx * dx + dy * dy < c.r * c.r; };
