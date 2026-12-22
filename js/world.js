'use strict';
// ---------- Pluviária: fundos, mapa e colisão ----------
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
function ditherSky(cols) {
  const c = mkCanvas(W, H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const v = y / H * (cols.length - 1), i = Math.min(cols.length - 2, v | 0);
    c.g.fillStyle = (v - i) * 16 > BAYER[(y & 3) * 4 + (x & 3)] + .5 ? cols[i + 1] : cols[i]; c.g.fillRect(x, y, 1, 1);
  }
  return c;
}
// Torres de relojoeiros: telhados de cobre, passarelas e mostradores acesos
function skyline(seed, w, h, o) {
  const c = mkCanvas(w, h), r = seeded(seed), old = g; g = c.g; setT();
  let x = 0;
  while (x < w) {
    const bw = Math.round(lerp(o.bw[0], o.bw[1], r())), bh = Math.round(lerp(o.bh[0], o.bh[1], r())), y = h - bh, k = r();
    if (x + bw > w) break;
    rect(x, y, bw, bh, o.c); rect(x + bw - 2, y, 2, bh, o.hi); rect(x - 1, y, bw + 2, 2, o.hi);
    if (k < .4) { rawPoly([x - 3, y, x + bw / 2, y - bw * .95, x + bw + 3, y], o.roof); rawLine(x + bw / 2, y - bw * .95, x + bw + 2, y - 1, o.hi); rect(x + bw / 2, y - bw * .95 - 9, 1, 10, o.roof); rect(x + bw / 2 - 2, y - bw * .95 - 6, 5, 1, o.roof); }
    else if (k < .65) { rawDisc(x + bw / 2, y, bw / 2, o.roof); rect(x + bw / 2, y - bw / 2 - 8, 1, 9, o.roof); }
    else { rect(x + 3, y - 10, 4, 10, o.c); rect(x + 2, y - 11, 6, 2, o.hi); rect(x + bw - 9, y - 6, 5, 6, o.c); }
    if (o.clock && r() < .5 && bw > 24) { const cy = y + 16, cx = x + bw / 2; rawDisc(cx, cy, 8, o.hi); rawDisc(cx, cy, 6.5, o.win); rawLine(cx, cy, cx, cy - 5, o.c); rawLine(cx, cy, cx + 3, cy + 1, o.c); }
    for (let yy = y + (o.clock ? 30 : 10); yy < h - 6; yy += 11) for (let xx = x + 4; xx < x + bw - 5; xx += 7)
      if (r() < o.lit) { rect(xx, yy, 2, 5, o.win); rect(xx, yy + 2, 2, 1, o.c); } else if (r() < .3) rect(xx, yy, 2, 5, o.dark);
    if (r() < .45) { const ay = y + bh * .35 | 0, l = 18 + r() * 24 | 0; rect(x + bw, ay, l, 3, o.c); rect(x + bw, ay - 1, l, 1, o.hi); for (let q = 0; q < l; q += 8) rect(x + bw + q, ay + 3, 1, 4, o.c); }
    x += bw + Math.round(r() * o.gap);
  }
  g = old; return c;
}
const BG = {};
function buildBG() {
  BG.sky = ditherSky(['#130f22', '#1b1a35', '#223049', '#2c4c5b', '#3d6a6c']);
  BG.far = skyline(11, 512, 200, { bw: [16, 34], bh: [70, 165], c: '#263b4c', hi: '#2f4a5a', roof: '#2a3f50', win: '#8f8060', dark: '#22333f', lit: .1, gap: 6 });
  BG.mid = skyline(29, 640, 210, { bw: [26, 52], bh: [60, 150], c: '#1d2a3c', hi: '#2b4050', roof: '#33303f', win: '#d79a52', dark: '#172231', lit: .16, gap: 26, clock: true });
  BG.near = skyline(47, 768, 180, { bw: [34, 70], bh: [30, 95], c: '#151b2b', hi: '#223144', roof: '#2a2434', win: '#e8a657', dark: '#101625', lit: .09, gap: 80 });
  BG.arena = ditherSky(['#15102a', '#1e2140', '#28405a', '#3a6470', '#5b8a86']);
}
function parallax(img, cx, f, y) { let x = -Math.floor(cx * f) % img.width; if (x > 0) x -= img.width; for (; x < W; x += img.width) g.drawImage(img, x, Math.round(y)); }

// ---------- Salas ----------
const S = (x, y, w, h, k = 'b') => ({ x, y, w, h, k });
function makeStreet() {
  return {
    id: 'rua', name: 'Rua das Calhas', w: 1500, h: 432, music: 'rua', ambient: '#8088b4',
    solids: [
      S(-20, -200, 36, 640), S(16, 376, 684, 56), S(812, 376, 688, 56), S(1484, -200, 36, 640),
      S(330, 340, 64, 36), S(430, 302, 62, 12, 'p'),
      S(540, 146, 16, 184), S(604, 190, 16, 140), S(620, 190, 84, 14, 'p'),
      S(1010, 336, 60, 12, 'p'), S(1100, 300, 60, 12, 'p')
    ],
    water: [{ x: 700, y: 394, w: 112, h: 38 }],
    lamps: [[90, 376], [280, 376], [660, 190], [770 + 70, 376], [1040, 336], [1130, 300], [1290, 376], [1430, 376]],
    bench: { x: 960, y: 376 }, door: { x: 1360, y: 376 }, relic: { x: 660, y: 178, got: false },
    signs: [
      { x: 60, r: 70, y: 376, t: ['Setas ou WASD: mover', 'Z ou Espaço: pular'] },
      { x: 192, r: 58, y: 376, t: ['X ou J: golpear o sino', '(no ar: baixo + X quica)'] },
      { x: 470, r: 62, y: 376, t: ['Na parede, pule de novo', 'para escalar a torre'] },
      { x: 655, r: 42, y: 376, t: ['Largo demais para pular.', 'Algo brilha no alto da torre.'] },
      { x: 862, r: 40, y: 376, t: ['V: Centelha   Baixo+V: Bigorna', 'Cima+V: Gêiser   F: Reacender'] }
    ],
    foes: () => [new Chime(192, 376), new Pail(420, 376, 400, 520), new Pail(1060, 376, 1000, 1180), new Pail(1210, 376, 1140, 1280)]
  };
}
function makeArena() {
  return {
    id: 'arena', name: 'Campanário Alagado', w: 448, h: 216, music: null, ambient: '#8a8db8', floor: 182,
    solids: [S(-30, -400, 38, 640, 'n'), S(440, -400, 38, 640, 'n'), S(-30, 182, 510, 60, 'n')],
    water: [], lamps: [], signs: [], foes: () => []
  };
}

function bakeStreet(R) {
  const c = R.back = mkCanvas(R.w, R.h), old = g; g = c.g; setT(); const r = seeded(5);
  // fundo da torre e construções logo atrás do caminho
  rect(556, 146, 48, 230, '#151a2a'); for (let y = 150; y < 370; y += 12) for (let x = 558 + (y / 12 & 1) * 6; x < 600; x += 12) rect(x, y, 10, 10, r() < .3 ? '#1a2133' : '#181e2f');
  for (const y of [180, 236, 292]) { rect(574, y, 12, 20, '#0f1220'); rawDisc(580, y, 6, '#0f1220'); rect(579, y - 4, 1, 24, '#262c40'); }
  const house = (x, w, h, roof) => {
    const y = 376 - h; rect(x, y, w, h, '#1b2032'); rect(x + w - 2, y, 2, h, '#2b3850');
    for (let yy = y + 6; yy < 376; yy += 9) for (let xx = x + 3 + (yy & 1) * 5; xx < x + w - 10; xx += 17) if (r() < .5) rect(xx, yy, 7, 3, '#21283c');
    rawPoly([x - 8, y, x + 12, y - 26, x + w - 12, y - 26, x + w + 8, y], roof); for (let i = 0; i < w + 8; i += 6) rawLine(x - 2 + i, y - 1, x + 6 + i * .86, y - 25, '#573b3f'); rect(x - 8, y - 1, w + 16, 2, '#7d5648');
    for (let xx = x + 12; xx < x + w - 16; xx += 30) { const lit = r() < .55; rect(xx - 1, y + 17, 14, 22, '#0f1220'); rect(xx, y + 18, 12, 20, lit ? '#c98544' : '#1f3346'); if (lit) rect(xx, y + 18, 12, 8, '#eab565'); rect(xx + 5, y + 18, 1, 20, '#0f1220'); rect(xx, y + 27, 12, 1, '#0f1220'); rect(xx - 3, y + 39, 18, 2, '#36445a'); }
  };
  house(110, 130, 96, '#432f3b'); house(262, 60, 130, '#3a3040'); house(840, 100, 118, '#432f3b'); house(1170, 100, 92, '#3a3040');
  // calhas
  for (const [x, y] of [[104, 270], [244, 270], [326, 240], [834, 250], [944, 250]]) { rect(x, y, 3, 376 - y, '#5b4148'); rect(x, y, 1, 376 - y, '#8d6451'); for (let q = y; q < 370; q += 24) rect(x - 1, q, 5, 2, '#36303f'); }
  // portão do Panteão
  const dx = 1360, dy = 376;
  rect(dx - 74, 176, 148, 200, '#20253a'); for (let y = 180; y < 374; y += 12) for (let x = dx - 72 + (y / 12 & 1) * 8; x < dx + 62; x += 18) if (r() < .55) rect(x, y, 15, 9, '#262d44');
  rawPoly([dx - 86, 178, dx, 120, dx + 86, 178], '#3b2f3e'); rawLine(dx - 86, 177, dx, 120, '#8d6451'); rawLine(dx, 120, dx + 86, 177, '#c08a5a'); rect(dx - 86, 176, 172, 4, '#8d6451');
  for (const s of [-1, 1]) for (const o of [66, 44]) { const x = dx + s * o - 6; rect(x, 184, 12, 192, '#303a54'); rect(x + 9, 184, 3, 192, '#4a5c76'); rect(x + 2, 184, 1, 192, '#252c42'); rect(x - 2, 182, 16, 5, '#4a5c76'); rect(x - 2, 370, 16, 6, '#4a5c76'); }
  rawDisc(dx, 312, 30, '#8d6451'); rect(dx - 30, 312, 60, 64, '#8d6451'); rawDisc(dx, 312, 27, '#0c0d18'); rect(dx - 27, 312, 54, 64, '#0c0d18');
  // blocos sólidos
  for (const s of R.solids) {
    rect(s.x, s.y, s.w, s.h, s.k === 'p' ? '#3a3445' : '#1f2538');
    if (s.k !== 'p') for (let y = s.y + 4; y < s.y + s.h; y += 10) for (let x = s.x + ((y / 10 | 0) & 1 ? 0 : 8); x < s.x + s.w; x += 18) { const ww = Math.min(16, s.x + s.w - x); rect(x, y, ww, 8, r() < .25 ? '#2a3349' : '#252d42'); rect(x, y, ww, 1, '#323e56'); }
    else for (let x = s.x + 4; x < s.x + s.w - 4; x += 12) { rect(x, s.y + 4, 9, 5, '#4a4152'); rect(x + 8, s.y + 4, 1, 5, '#2a2636'); }
    rect(s.x - 1, s.y, s.w + 2, 3, '#7a5a55'); rect(s.x - 1, s.y, s.w + 2, 1, '#c59a72'); rect(s.x, s.y + 3, s.w, 1, '#131626');
    for (let x = s.x; x < s.x + s.w; x += 1) if (r() < .16) rect(x, s.y + 3, 1, 1 + r() * 4 | 0, '#3f6f63');
    if (s.w < 20) { rect(s.x, s.y, 1, s.h, '#465872'); rect(s.x + s.w - 1, s.y, 1, s.h, '#465872'); }
  }
  // torre: remate
  rawPoly([536, 146, 548, 116, 560, 146], '#5b4148'); rect(547, 106, 1, 12, '#8d6451');
  for (const [x, y] of R.lamps) { rect(x, y - 34, 2, 34, '#151827'); rect(x + 1, y - 34, 1, 34, '#4a5068'); rect(x - 2, y - 2, 6, 2, '#2a2e42'); rect(x - 3, y - 44, 8, 10, '#151827'); rect(x - 2, y - 42, 6, 7, '#f3b763'); rect(x - 1, y - 40, 4, 4, '#ffe9ad'); rect(x - 4, y - 45, 10, 2, '#8d6451'); }
  const b = R.bench; rect(b.x - 16, b.y - 9, 32, 3, '#8d6451'); rect(b.x - 16, b.y - 9, 32, 1, '#c59a72'); rect(b.x - 15, b.y - 20, 30, 2, '#6a4b4c'); rect(b.x - 15, b.y - 15, 30, 2, '#6a4b4c'); for (const o of [-14, 12]) rect(b.x + o, b.y - 20, 2, 20, '#3b3446');
  g = old;
}

const CLOCK = { x: 224, y: 88, r: 62 };
function bakeArena(R) {
  const old = g; setT();
  const c = R.dial = mkCanvas(140, 140); g = c.g; const m = 70;
  rawDisc(m, m, 68, '#2a2237'); rawDisc(m, m, 66, '#8d6451'); rawDisc(m, m, 64, '#4d3744'); rawDisc(m, m, 61, '#c98c50'); rawDisc(m, m, 56, '#dca860'); rawDisc(m, m, 44, '#e9c07a'); rawDisc(m, m, 26, '#f3d596');
  for (let y = 0; y < 140; y++) for (let x = 0; x < 140; x++) { const d = Math.hypot(x - m, y - m); if ((d > 53 && d < 58 || d > 41 && d < 46 || d > 24 && d < 28) && (x + y & 1)) rect(x, y, 1, 1, d > 50 ? '#d49a58' : d > 35 ? '#e2b36c' : '#eeca88'); }
  for (let i = 0; i < 60; i++) { const a = i / 60 * TAU, k = i % 5 === 0; const r0 = k ? 47 : 56; if (k) { const s = Math.sin(a), q = Math.cos(a); rawPoly([m + q * r0 - s * 1.6, m + s * r0 + q * 1.6, m + q * 59 - s * 2.4, m + s * 59 + q * 2.4, m + q * 59 + s * 2.4, m + s * 59 - q * 2.4, m + q * r0 + s * 1.6, m + s * r0 - q * 1.6], '#4d3744'); } else rect(m + Math.cos(a) * r0, m + Math.sin(a) * r0, 1, 1, '#4d3744'); }
  for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + .3; rawLine(m + Math.cos(a) * 8, m + Math.sin(a) * 8, m + Math.cos(a) * 40, m + Math.sin(a) * 40, '#d9a964'); }
  // colunas e arcos da frente
  const f = R.front = mkCanvas(R.w, R.h); g = f.g; const r = seeded(9);
  const col = (x, w) => { rect(x, 0, w, 184, '#1d2136'); rect(x + w - 4, 0, 3, 184, '#37506a'); rect(x + 2, 0, 2, 184, '#14172a'); for (let y = 6; y < 180; y += 14) { rect(x, y, w, 1, '#14172a'); if (r() < .6) rect(x + 5, y + 4, w - 12, 5, '#242a42'); } rect(x - 4, 172, w + 8, 12, '#2a3048'); rect(x - 4, 172, w + 8, 2, '#8d6451'); rect(x - 3, 44, w + 6, 7, '#2a3048'); rect(x - 3, 44, w + 6, 1, '#8d6451'); };
  // viga com arco recortado
  rect(0, 0, R.w, 26, '#191c30'); for (let x = 0; x < R.w; x += 22) { rect(x, 3, 20, 9, '#20253b'); rect(x + 9, 14, 20, 8, '#1e2238'); } rect(0, 25, R.w, 2, '#8d6451'); rect(0, 27, R.w, 2, '#2c2536');
  for (const [a, b] of [[34, 100], [348, 414]]) for (let x = a; x < b; x++) { const u = (x - a) / (b - a) * 2 - 1, h = 40 - Math.sqrt(1 - u * u) * 34; rect(x, 26, 1, h, '#191c30'); rect(x, 26 + h, 1, 2, '#6a4b4c'); }
  col(-6, 40); col(100, 22); col(326, 22); col(414, 40);
  // piso
  rect(0, 181, R.w, 1, '#d5efe6'); rect(0, 182, R.w, 34, '#1f3b4a');
  for (let y = 186, k = 0; y < 216; y += 5 + k * 2, k++) for (let x = (k & 1) * 20 - 10; x < R.w; x += 44) rect(x, y, 34, 1, '#294a58');
  g = old;
}

function drawArenaBack(R, cx, t, prog) {
  g.drawImage(BG.arena, 0, 0); parallax(BG.far, cx + 60, .15, 40); parallax(BG.mid, cx + 200, .3, 66);
  const x = Math.round(CLOCK.x - cx * .6 - 13), y = CLOCK.y;
  g.drawImage(R.dial, x - 70, y - 70);
  const hand = (a, l, w, c) => { const q = Math.cos(a), s = Math.sin(a); rawPoly([x - q * 9, y - s * 9, x - s * w + q * l * .3, y + q * w + s * l * .3, x + q * l, y + s * l, x + s * w + q * l * .3, y - q * w + s * l * .3], c); };
  const a = -Math.PI / 2 - TAU * (1 - prog); // o ponteiro volta ao 12 conforme o boss perde vida
  hand(a / 1 + .01, 50, 2.6, '#3a2a3a'); hand(-Math.PI / 2 - .7 + prog * 1.4, 32, 3.4, '#3a2a3a'); rawDisc(x, y, 5, '#3a2a3a'); rawDisc(x, y, 2.4, '#c98c50');
  light(x, y, 150, '#f0b66a', .75);
  // sinos pendurados
  for (const [bx, l, s, p] of [[66, 44, 6, 0], [150, 20, 5, 1.3], [298, 26, 5, 2.4], [382, 38, 6, 3.1]]) {
    const A = Math.sin(t * 1.1 + p) * (.06 + (R.shake || 0) * .5), X = bx - cx * .95, ex = X + Math.sin(A) * l, ey = 26 + Math.cos(A) * l;
    rawLine(X, 26, ex, ey, '#4d3744'); drawBell(ex, ey, s, A);
  }
}
function drawBell(x, y, s, a, dark) {
  const q = Math.cos(a), n = Math.sin(a), P = p => { const o = []; for (let i = 0; i < p.length; i += 2) o.push(x + p[i] * s * q + p[i + 1] * s * n, y - p[i] * s * n + p[i + 1] * s * q); return o; };
  rawPoly(P([-.35, 0, .35, 0, .75, .7, .8, 1.3, 1.15, 1.75, -1.15, 1.75, -.8, 1.3, -.75, .7]), dark || '#a8663f');
  if (!dark) { rawPoly(P([.1, .1, .3, .1, .6, .8, .65, 1.3, .3, 1.3]), '#e0a05c'); rawPoly(P([-1.15, 1.5, 1.15, 1.5, 1.15, 1.8, -1.15, 1.8]), '#6f4238'); }
  const c = P([0, 2]); rawDisc(c[0], c[1], s * .25, '#3a2a3a');
}
function drawWater(R, cx, cy, t) {
  for (const w of R.water) {
    const x0 = w.x - cx, y0 = w.y - cy; if (x0 > W || x0 + w.w < 0) continue;
    g.globalAlpha = .82; rect(x0, y0, w.w, w.h, '#1d4554'); g.globalAlpha = 1;
    for (let i = 0; i < w.w; i++) { const h = Math.round(Math.sin(i * .16 + t * 2.4) * 1.1 + Math.sin(i * .07 - t * 1.7)); rect(x0 + i, y0 + h, 1, 1, '#b9e2d8'); rect(x0 + i, y0 + h + 1, 1, 2, '#3f7f88'); }
    for (let i = 0; i < 9; i++) { const yy = y0 + 7 + i * 4; rect(x0 + (i * 37 + t * 9 * (i & 1 ? 1 : -1) % 40 + 80) % (w.w - 14), yy, 12, 1, '#2f6673'); }
    if (Math.random() < .5) part({ x: w.x + rnd(w.w), y: w.y - 1, k: 'ring', s: 4, l: .3, c: '#7fb8b8' });
  }
}

// ---------- Chuva ----------
const drops = Array.from({ length: 150 }, (_, i) => ({ x: rnd(W + 80), y: rnd(H), z: i % 3 }));
function drawRain(dt, cx, cy, layer, wind) {
  for (const d of drops) {
    if ((d.z === 0) !== layer) continue;
    const v = [250, 380, 520][d.z]; d.y += v * dt; d.x += (-.18 + wind) * v * dt;
    if (d.y > H) { d.y = -10; d.x = rnd(W + 80); }
    const f = [.3, .8, 1.1][d.z], x = ((d.x - cx * f) % (W + 80) + W + 80) % (W + 80) - 40;
    const l = [4, 7, 11][d.z]; rawLine(x, d.y, x + (.18 - wind) * l, d.y - l, ['#3c6472', '#5d8e99', '#8fbcc0'][d.z]);
  }
}

// ---------- Colisão ----------
const hits = (R, x, y, w, h) => { for (const s of R.solids) if (x < s.x + s.w && x + w > s.x && y < s.y + s.h && y + h > s.y) return s; return null; };
function moveBody(R, e, dt) { // e.x = centro, e.y = pés
  const hw = e.w / 2; e.wall = 0; let s;
  let n = Math.ceil(Math.abs(e.vx * dt) / 4) || 1;
  for (let i = 0; i < n; i++) { e.x += e.vx * dt / n; if ((s = hits(R, e.x - hw, e.y - e.h, e.w, e.h - .01))) { if (e.vx > 0) { e.x = s.x - hw - .001; e.wall = 1; } else { e.x = s.x + s.w + hw + .001; e.wall = -1; } e.vx = 0; break; } }
  e.ground = false; n = Math.ceil(Math.abs(e.vy * dt) / 4) || 1;
  for (let i = 0; i < n; i++) { e.y += e.vy * dt / n; if ((s = hits(R, e.x - hw, e.y - e.h, e.w, e.h))) { if (e.vy > 0) { e.y = s.y; e.ground = true; } else e.y = s.y + s.h + e.h + .001; e.vy = 0; break; } }
}

// ---------- Habitantes ----------
class Chime { // sino de treino
  constructor(x, y) { this.x = x; this.y = y; this.a = 0; this.va = 0; this.fl = 0; }
  get rects() { return [{ x: this.x - 9, y: this.y - 34, w: 18, h: 30 }]; }
  hit(d, dir) { this.va += (dir || 1) * 5; this.fl = .1; Snd.bell(392, .22, 1.4); return true; }
  update(dt) { this.va += (-this.a * 60 - this.va * 2.2) * dt; this.a += this.va * dt; this.fl -= dt; }
  draw(cx, cy) {
    const x = this.x - cx, y = this.y - cy; rect(x - 14, y - 46, 2, 46, '#4d3744'); rect(x + 12, y - 46, 2, 46, '#6a4b4c'); rect(x - 17, y - 48, 34, 3, '#8d6451'); rect(x - 17, y - 48, 34, 1, '#c59a72');
    rawLine(x, y - 45, x + Math.sin(this.a) * 10, y - 45 + Math.cos(this.a) * 10, '#4d3744'); drawBell(x + Math.sin(this.a) * 10, y - 45 + Math.cos(this.a) * 10, 12, this.a, this.fl > 0 ? '#fff4dc' : null);
  }
}
class Pail { // Baldinho: um balde d'água com pernas
  constructor(x, y, a, b) { Object.assign(this, { x, y, a, b, f: 1, hp: 30, t: rnd(9), vx: 0, fl: 0, w: 14, h: 14, vy: 0 }); this.spr = new Sprite(40, 36); this.slosh = 0; }
  get rects() { return [{ x: this.x - 8, y: this.y - 16, w: 16, h: 16 }]; }
  hit(d, dir) { this.hp -= d; this.fl = .12; this.kb = dir * 150; splash(this.x, this.y - 14, 8); if (this.hp <= 0) { this.dead = true; burst(this.x, this.y - 8, 14, { c: ['#8d6451', '#c59a72', '#9fd0cf'], g: 350, s: 2, l: .8 }, 130); Snd.clink(); } return true; }
  update(dt, P) {
    this.t += dt; this.fl -= dt; this.kb = approach(this.kb || 0, 0, 600 * dt); const v = this.f * 26 + this.kb; this.x = clamp(this.x + v * dt, this.a - 20, this.b + 20);
    if (this.x > this.b) this.f = -1; if (this.x < this.a) this.f = 1;
    if (Math.random() < .03) splash(this.x, this.y - 15, 2, 40);
    if (overlap(this.rects[0], P.box)) P.hurt(1, this.x);
  }
  draw(cx, cy) {
    const s = this.spr, q = this.t * 9; s.begin(); setT(20, 33, this.f, Math.sin(q) * .09);
    for (const p of [0, Math.PI]) { const a = Math.cos(q + p) * 4, l = Math.max(0, Math.sin(q + p)) * 3; cap(p ? 3 : -3, -5, 1, a + (p ? 2 : -2), -1 - l, 1, '#4d3744'); }
    poly([-8, -16, 8, -16, 6, -4, -6, -4], '#6f7f92'); poly([2, -16, 8, -16, 6, -4, 2, -4], '#94a8b4'); poly([-8, -13, 8, -13, 7.6, -11, -7.6, -11], '#8d6451'); poly([-8, -17, 8, -17 + Math.sin(q) * 1.5, 7, -15, -7, -15], '#9fd0cf');
    disc(2, -8, 1.6, '#12101d'); disc(6, -8, 1.6, '#12101d'); line(2, -9, 2, -9, '#ffd98a'); line(6, -9, 6, -9, '#ffd98a');
    s.end(this.x - cx - 20, this.y - cy - 33, { rim: '#9fd0cf', flash: this.fl * 9 });
  }
}
