'use strict';
// Todo o som é sintetizado aqui: nenhum arquivo externo.
const Snd = {
  c: null, muted: false, mode: null, pos: 0, next: 0, level: 1,
  init() {
    if (this.c) { if (this.c.state === 'suspended') this.c.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    const c = this.c = new AC();
    this.out = c.createGain(); this.out.gain.value = this.muted ? 0 : .55;
    const comp = c.createDynamicsCompressor(); this.out.connect(comp); comp.connect(c.destination);
    this.sfx = c.createGain(); this.sfx.gain.value = .8; this.sfx.connect(this.out);
    this.mus = c.createGain(); this.mus.gain.value = .5; this.mus.connect(this.out);
    // eco
    const d = c.createDelay(1), fb = c.createGain(), w = c.createGain(); d.delayTime.value = .31; fb.gain.value = .38; w.gain.value = .3;
    this.mus.connect(d); d.connect(fb); fb.connect(d); d.connect(w); w.connect(this.out);
    const n = this.nb = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), a = n.getChannelData(0);
    for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1;
    // chuva
    const s = c.createBufferSource(); s.buffer = n; s.loop = true; const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1500; f.Q.value = .35;
    this.rain = c.createGain(); this.rain.gain.value = .05; s.connect(f); f.connect(this.rain); this.rain.connect(this.out); s.start();
    this.next = c.currentTime + .1;
  },
  mute() { this.muted = !this.muted; if (this.c) this.out.gain.setTargetAtTime(this.muted ? 0 : .55, this.c.currentTime, .03); },
  tone(f, f2, dur, type = 'sine', v = .2, t = 0, bus = this.sfx, atk = .004) {
    if (!this.c) return; const c = this.c, s = c.currentTime + t, o = c.createOscillator(), e = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f, s); if (f2 !== f) o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), s + dur);
    e.gain.setValueAtTime(0.0001, s); e.gain.linearRampToValueAtTime(v, s + atk); e.gain.exponentialRampToValueAtTime(.0001, s + dur);
    o.connect(e); e.connect(bus); o.start(s); o.stop(s + dur + .02);
  },
  noise(dur, f, f2, v = .2, type = 'bandpass', q = 1, t = 0, bus = this.sfx) {
    if (!this.c) return; const c = this.c, s = c.currentTime + t, b = c.createBufferSource(), l = c.createBiquadFilter(), e = c.createGain();
    b.buffer = this.nb; l.type = type; l.Q.value = q; l.frequency.setValueAtTime(f, s); l.frequency.exponentialRampToValueAtTime(Math.max(30, f2), s + dur);
    e.gain.setValueAtTime(v, s); e.gain.exponentialRampToValueAtTime(.0001, s + dur);
    b.connect(l); l.connect(e); e.connect(bus); b.start(s, Math.random()); b.stop(s + dur + .02);
  },
  bell(f, v = .2, dur = 2, t = 0, bus = this.sfx) { [[.5, .5], [1, 1], [1.19, .5], [1.5, .3], [2, .45], [2.74, .22]].forEach(([m, a]) => this.tone(f * m, f * m * .998, dur / Math.sqrt(m + .5), 'sine', v * a * .5, t, bus)); },
  slash() { this.noise(.13, 5200, 1300, .22, 'bandpass', 1.4); },
  hit() { this.noise(.09, 2600, 500, .4, 'bandpass', .8); this.tone(420, 130, .1, 'triangle', .3); this.tone(1900, 1500, .06, 'square', .05); },
  clink() { this.bell(1250, .22, .5); },
  hurt() { this.tone(300, 60, .32, 'sawtooth', .22); this.noise(.3, 900, 120, .45, 'lowpass', 1); this.tone(1400, 700, .15, 'square', .06); },
  jump() { this.tone(230, 420, .1, 'triangle', .1); },
  land() { this.noise(.08, 500, 120, .22, 'lowpass', 1); },
  step() { this.noise(.04, 1500, 700, .05, 'bandpass', 1); },
  dash() { this.noise(.25, 900, 5000, .22, 'bandpass', .7); },
  cast() { this.tone(180, 720, .22, 'sawtooth', .12); this.noise(.3, 700, 3000, .28, 'bandpass', .7); },
  boom() { this.tone(130, 32, .5, 'sine', .6); this.noise(.45, 900, 70, .5, 'lowpass', 1); },
  steam() { this.noise(.5, 1200, 6000, .32, 'bandpass', .5); this.tone(120, 380, .35, 'sawtooth', .1); },
  heal() { [523, 659, 784, 1046].forEach((f, i) => this.tone(f, f, .3, 'triangle', .11, i * .05)); },
  charge() { this.tone(180, 380, .7, 'triangle', .05); },
  toll(v = .5) { this.bell(147, v, 3.2); this.tone(73, 60, .9, 'sine', v * .6); },
  small() { this.bell(620, .14, .8); },
  glint() { this.tone(1800, 2600, .12, 'sine', .1); },
  flap() { this.noise(.2, 320, 90, .55, 'lowpass', 1); },
  peck() { this.noise(.12, 3200, 700, .32, 'bandpass', 1.2); this.tone(700, 200, .08, 'square', .07); },
  screech() { this.tone(760, 1240, .16, 'sawtooth', .13); this.tone(1240, 420, .65, 'sawtooth', .15, .15); this.tone(1175, 390, .65, 'square', .06, .15); this.noise(.7, 2400, 900, .22, 'bandpass', 2, .1); },
  item() { [392, 523, 659, 784, 1046, 1318].forEach((f, i) => this.bell(f, .16, 1.2, i * .1)); },
  thunder() { this.noise(1.8, 420, 45, .55, 'lowpass', .8); },
  // ---------- música original (compasso 6/8, ré menor) ----------
  music(m) { if (this.mode === m) return; this.mode = m; this.pos = 0; if (this.c) this.next = this.c.currentTime + .15; },
  tick() {
    if (!this.c || !this.mode || this.c.state !== 'running') return;
    const spd = this.mode === 'boss' ? [.142, .13, .119][this.level - 1] : .27;
    if (this.next < this.c.currentTime - .3) this.next = this.c.currentTime + .05;
    while (this.next < this.c.currentTime + .12) { this.note(this.pos++, this.next - this.c.currentTime, spd); this.next += spd; }
  },
  note(s, t, spd) {
    const N = n => 440 * Math.pow(2, (n - 69) / 12), bar = s / 12 | 0, i = s % 12, M = this.mus;
    if (this.mode === 'rua') {
      const ch = [[50, 57, 60, 65], [46, 53, 57, 62], [43, 50, 58, 62], [45, 52, 55, 61]][bar % 4];
      if (i === 0) { ch.forEach(n => this.tone(N(n), N(n), 3.4, 'triangle', .07, t, M, .7)); this.tone(N(ch[0] - 12), N(ch[0] - 12), 3, 'sine', .16, t, M, .2); }
      const mel = [[0, 3], [4, 2], [7, 1]][(bar * 5 + 1) % 3];
      if (i % 3 === 0 && (s * 7 + bar) % 5 < 3) this.bell(N(ch[(i / 3 + bar) % 4] + 24), .055, 1.6, t, M);
      if (i === mel[0] && bar % 2) this.tone(N(ch[mel[1]] + 12), N(ch[mel[1]] + 12), 1.4, 'sine', .07, t, M, .08);
    } else if (this.mode === 'boss') {
      const root = [38, 38, 34, 36, 38, 41, 31, 33][bar % 8], ch = [[62, 65, 69], [62, 65, 70], [58, 62, 65], [60, 64, 67], [62, 65, 69], [65, 69, 72], [55, 58, 62], [57, 61, 64]][bar % 8];
      const bass = [1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 1, 1][i];
      if (bass) this.tone(N(root + (i === 5 || i === 11 ? 12 : 0)), N(root), spd * 1.6, 'sawtooth', .085, t, M);
      if (i % 6 === 0) { this.tone(130, 38, .2, 'sine', .5, t, M); }
      if (i % 6 === 3) this.noise(.13, 1900, 700, .2, 'bandpass', .7, t, M);
      if (this.level > 1 || i % 2 === 0) this.noise(.03, 8000, 7000, .055, 'highpass', 1, t, M);
      const arp = [0, 1, 2, 1, 2, 0, 1, 2, 0, 2, 1, 2][i];
      this.tone(N(ch[arp] + (this.level > 2 && i % 3 === 2 ? 12 : 0)), N(ch[arp]), spd * 1.4, 'square', .026, t, M);
      const lead = [[74, 0, 0, 72, 0, 69, 70, 0, 0, 69, 0, 0], [65, 0, 0, 67, 0, 69, 70, 0, 74, 0, 0, 0], [77, 0, 0, 74, 0, 70, 72, 0, 0, 70, 0, 0], [67, 0, 72, 0, 0, 76, 74, 0, 0, 0, 0, 0]][bar % 4][i];
      if (lead && bar % 16 >= 4) this.tone(N(lead), N(lead), spd * 3, 'triangle', .11, t, M, .02);
      if (i === 0 && bar % 4 === 0) this.bell(N(root + 24), .2, 2.4, t, M);
    } else if (this.mode === 'fim') {
      const ch = [[50, 57, 62, 66], [55, 59, 62, 67], [57, 61, 64, 69], [50, 57, 62, 66]][bar % 4];
      if (i === 0) ch.forEach(n => this.tone(N(n), N(n), 3.2, 'triangle', .07, t, M, .5));
      if (i % 2 === 0) this.bell(N(ch[i / 2 % 4] + 12), .07, 1.5, t, M);
    }
  }
};
