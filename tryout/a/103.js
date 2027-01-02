/* The second set of the studio's plugins. Runs on the audio thread, live and when exporting. Plain JS: it is loaded as a file of its own. */
/* global sampleRate, currentTime, registerProcessor, AudioWorkletProcessor */
const sr = sampleRate, TAU = 2 * Math.PI, db = (v) => 20 * Math.log10(v > 1e-9 ? v : 1e-9), amp = (d) => 10 ** (d / 20), ease = (ms) => 1 - Math.exp(-1000 / (Math.max(0.05, ms) * sr)), mid = (v, a, b) => Math.max(a, Math.min(b, v));
const list = (names) => names.map(([name, defaultValue, minValue, maxValue]) => ({ name, defaultValue, minValue, maxValue, automationRate: 'k-rate' }));

class Unit extends AudioWorkletProcessor {
  constructor(o) { super(o); this.live = true; this.n = 0; this.low = 0; this.zero = o.processorOptions?.zero ?? 0; this.next = null; this.seed = 7; this.port.onmessage = (e) => { if (e.data === 'die') this.live = false; else if (e.data.zero !== undefined) this.next = e.data; }; }
  /** Tells the page how much is being turned down, about 30 times a second. */
  tell(gr) { this.low = Math.min(this.low, gr); this.n += 128; if (this.n > sr / 30) { this.port.postMessage(this.low); this.n = 0; this.low = 0; } }
  /** Seconds along the timeline, so rhythms sit on the beat and an export matches what was heard. */
  when() { if (this.next && currentTime >= this.next.at - 0.003) { this.zero = this.next.zero; this.next = null; } return currentTime - this.zero; }
  rand() { this.seed = (this.seed * 16807) % 2147483647; return this.seed / 2147483647; }
}
/** One filter, two sides. */
class Bq {
  constructor() { this.z = new Float64Array(4); this.k = ''; }
  to(type, f, q = Math.SQRT1_2, g = 0) {
    const k = type + f + '|' + q + '|' + g; if (k === this.k) return this; this.k = k; const w = (TAU * Math.min(f, sr * 0.47)) / sr, c = Math.cos(w), al = Math.sin(w) / (2 * q), A = 10 ** (g / 40); let b0, b1, b2, a0 = 1 + al, a1 = -2 * c, a2 = 1 - al;
    if (type === 'lp') { b1 = 1 - c; b0 = b2 = b1 / 2; } else if (type === 'hp') { b1 = -(1 + c); b0 = b2 = -b1 / 2; } else if (type === 'bp') { b0 = al; b1 = 0; b2 = -al; } else if (type === 'ap') { b0 = a2; b1 = a1; b2 = a0; } else { b0 = 1 + al * A; b1 = a1; b2 = 1 - al * A; a0 = 1 + al / A; a2 = 1 - al / A; }
    this.b0 = b0 / a0; this.b1 = b1 / a0; this.b2 = b2 / a0; this.a1 = a1 / a0; this.a2 = a2 / a0; return this;
  }
  run(x, ch = 0) { const z = this.z, i = ch * 2, y = this.b0 * x + z[i]; z[i] = this.b1 * x - this.a1 * y + z[i + 1] + 1e-20; z[i + 1] = this.b2 * x - this.a2 * y; return y; }
}
/** The last few seconds, both sides. */
class Mem {
  constructor(bits) { this.n = 2 ** bits; this.m = this.n - 1; this.c = [new Float32Array(this.n), new Float32Array(this.n)]; this.w = 0; }
  put(l, r) { this.w = (this.w + 1) & this.m; this.c[0][this.w] = l; this.c[1][this.w] = r; }
  at(ch, d) { const x = this.w - d + this.n * 2, k = Math.floor(x), f = x - k, b = this.c[ch]; return b[k & this.m] * (1 - f) + b[(k + 1) & this.m] * f; }
}
/** Two heads that slide through a memory and fade into each other. */
class Shift { constructor(ph = 0) { this.ph = ph; } step(ratio, win) { this.ph += (1 - ratio) / win; this.ph -= Math.floor(this.ph); this.win = win; this.g = Math.sin(Math.PI * this.ph) ** 2; } read(mem, ch) { return mem.at(ch, this.ph * this.win + 2) * this.g + mem.at(ch, ((this.ph + 0.5) % 1) * this.win + 2) * (1 - this.g); } }
const CHORDS = [[0], [0, 7], [0, 4, 7], [0, 3, 7], [0, 4, 7, 11], [0, 3, 7, 10], [0, 5, 7], [0, 12]], pitchOf = (midi) => 440 * 2 ** ((midi - 69) / 12);
const get = (a, ch, i) => (a[ch] ?? a[0])?.[i] ?? 0;

/** Splits into three bands that add up to the original again, and squeezes each alone. */
class Multi extends Unit {
  static get parameterDescriptors() { return list([['x1', 160, 20, 20000], ['x2', 2800, 20, 20000], ['t1', -24, -80, 0], ['t2', -24, -80, 0], ['t3', -28, -80, 0], ['g1', 0, -36, 36], ['g2', 0, -36, 36], ['g3', 0, -36, 36], ['ratio', 3, 1, 40], ['attack', 12, 0.05, 500], ['release', 140, 1, 3000]]); }
  constructor(o) { super(o); this.f = Array.from({ length: 9 }, () => new Bq()); this.e = [0, 0, 0]; this.o = null; }
  process([a], [out], p) {
    const f = this.f, x1 = Math.min(p.x1[0], p.x2[0] * 0.8), x2 = p.x2[0], s = 1 / p.ratio[0] - 1, at = ease(p.attack[0]), re = ease(p.release[0]), T = [p.t1[0], p.t2[0], p.t3[0]], G = [p.g1[0], p.g2[0], p.g3[0]], was = this.o ?? G, y = [[0, 0], [0, 0], [0, 0]]; let low = 0; this.o = G;
    f[0].to('lp', x1); f[1].to('lp', x1); f[2].to('ap', x2); f[3].to('hp', x1); f[4].to('hp', x1); f[5].to('lp', x2); f[6].to('lp', x2); f[7].to('hp', x2); f[8].to('hp', x2);
    for (let i = 0; i < 128; i++) {
      for (let c = 0; c < 2; c++) { const x = get(a, c, i), h = f[4].run(f[3].run(x, c), c); y[0][c] = f[2].run(f[1].run(f[0].run(x, c), c), c); y[1][c] = f[6].run(f[5].run(h, c), c); y[2][c] = f[8].run(f[7].run(h, c), c); }
      let l = 0, r = 0; for (let b = 0; b < 3; b++) { const over = db(Math.max(Math.abs(y[b][0]), Math.abs(y[b][1]))) - T[b], want = over > 0 ? over * s : 0; this.e[b] += (want - this.e[b]) * (want < this.e[b] ? at : re); if (this.e[b] < low) low = this.e[b]; const g = amp(this.e[b] + was[b] + ((G[b] - was[b]) * i) / 128); l += y[b][0] * g; r += y[b][1] * g; }
      out[0][i] = l; out[1][i] = r;
    }
    this.tell(low); return this.live;
  }
}
/** Compares a quick and a slow look at the level: where they differ is a hit, or what rings after it. */
class Trans extends Unit {
  static get parameterDescriptors() { return list([['attack', 0, -1, 1], ['sustain', 0, -1, 1], ['out', 0, -24, 24]]); }
  constructor(o) { super(o); this.e = [0, 0, 0]; this.g = 0; }
  process([a], [out], p) {
    const q = ease(0.6), slow = ease(25), fall = ease(45), long = ease(420), sm = ease(1.2), e = this.e;
    for (let i = 0; i < 128; i++) {
      const l = get(a, 0, i), r = get(a, 1, i), v = Math.max(Math.abs(l), Math.abs(r)); e[0] += (v - e[0]) * (v > e[0] ? q : fall); e[1] += (v - e[1]) * (v > e[1] ? slow : fall); e[2] += (v - e[2]) * (v > e[2] ? q : long);
      const quiet = mid((db(e[2]) + 66) / 12, 0, 1), hit = mid(db(e[0]) - db(e[1]), 0, 15), tail = mid(db(e[2]) - db(e[0]), 0, 18), want = (hit * p.attack[0] + tail * p.sustain[0]) * quiet + p.out[0]; this.g += (want - this.g) * sm; const g = amp(this.g); out[0][i] = l * g; out[1][i] = r * g;
    }
    return this.live;
  }
}
/** Width in three bands. A mono sound gets sides of its own that vanish again when played in mono. */
class Wide extends Unit {
  static get parameterDescriptors() { return list([['low', 0.5, 0, 3], ['mid', 1.2, 0, 3], ['high', 1.5, 0, 3], ['fill', 0, 0, 1], ['x1', 200, 20, 20000], ['x2', 3000, 20, 20000]]); }
  constructor(o) { super(o); this.a = new Bq(); this.b = new Bq(); this.h = new Bq(); this.m = new Mem(12); this.v = [0.5, 1.2, 1.5, 0]; }
  process([a], [out], p) {
    this.a.to('lp', p.x1[0], 0.5); this.b.to('lp', p.x2[0], 0.5); this.h.to('hp', 250); const to = [p.low[0], p.mid[0], p.high[0], p.fill[0]], v = this.v, k = ease(15), d1 = sr * 0.0113, d2 = sr * 0.0197;
    for (let i = 0; i < 128; i++) { for (let j = 0; j < 4; j++) v[j] += (to[j] - v[j]) * k; const l = get(a, 0, i), r = get(a, 1, i), m = (l + r) / 2; let s = (l - r) / 2; this.m.put(m, m); s += this.h.run(this.m.at(0, d1) - this.m.at(0, d2)) * 0.6 * v[3]; const lo = this.a.run(s), mh = s - lo, md = this.b.run(mh), w = lo * v[0] + md * v[1] + (mh - md) * v[2]; out[0][i] = m + w; out[1][i] = m - w; }
    return this.live;
  }
}
/** Hears which note is being sung (after YIN, de Cheveigné and Kawahara 2002). `per` is one swing of it in samples. */
class Ear {
  constructor() { this.d = new Float32Array(2048); this.w = 0; this.k = 0; this.lp = new Bq().to('lp', 1100); this.per = sr / 150; this.on = false; this.diff = new Float32Array(400); this.hop = 0; }
  put(x) { x = this.lp.run(x); if (++this.k === 4) { this.k = 0; this.w = (this.w + 1) & 2047; this.d[this.w] = x; } }
  /** True when it has listened again. */
  listen() {
    this.hop += 128; if (this.hop < 512) return false; this.hop = 0; const N = 640, R = sr / 4, lo = Math.floor(R / 900), hi = Math.min(398, Math.ceil(R / 70)), d = this.d, w = this.w, df = this.diff; let e = 0; for (let j = 0; j < N; j++) e += d[(w - j) & 2047] ** 2; this.on = false; if (e / N < 1e-6) return true;
    let sum = 0, best = -1; df[0] = 1; for (let t = 1; t <= hi; t++) { let s = 0; for (let j = 0; j < N; j++) { const v = d[(w - j) & 2047] - d[(w - j - t) & 2047]; s += v * v; } sum += s; df[t] = sum > 0 ? (s * t) / sum : 1; }
    for (let t = lo; t < hi; t++) if (df[t] < 0.16) { while (t + 1 < hi && df[t + 1] < df[t]) t++; best = t; break; }
    if (best < 2) return true; const x = df[best - 1], y = df[best], z = df[best + 1], den = x - 2 * y + z; this.per = (best + (den > 1e-9 ? (x - z) / (2 * den) : 0)) * 4; this.on = true; return true;
  }
  /** A length near `ms` that holds whole swings, so two heads never cancel each other. */
  win(ms) { return 2 * this.per * Math.max(1, Math.round((sr * ms) / 2000 / this.per)); }
}
/** Finds the note being sung and moves it to the nearest one in the key. */
class Tune extends Unit {
  static get parameterDescriptors() { return list([['key', 0, 0, 11], ['scale', 0, 0, 5], ['speed', 20, 0, 1000], ['amount', 1, 0, 1], ['shift', 0, -24, 24]]); }
  constructor(o) { super(o); this.m = new Mem(14); this.h = new Shift(0.5); this.ear = new Ear(); this.win = sr * 0.04; this.goal = 0; this.now = 0; }
  aim(p) {
    this.goal = p.shift[0]; if (!this.ear.on) return; const note = 69 + 12 * Math.log2(sr / this.ear.per / 440), scale = [[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], [0, 2, 4, 5, 7, 9, 11], [0, 2, 3, 5, 7, 8, 10], [0, 2, 4, 7, 9], [0, 3, 5, 7, 10], [0, 3, 5, 6, 7, 10]][Math.round(p.scale[0])], key = Math.round(p.key[0]); let to = note, gap = 99;
    for (let o = -1; o < 11; o++) for (const s of scale) { const n = o * 12 + key + s, g = Math.abs(n - note); if (g < gap) { gap = g; to = n; } } this.goal += (to - note) * p.amount[0];
  }
  process([a], [out], p) {
    const fast = p.speed[0] < 1 ? 1 : ease(p.speed[0]), size = this.ear.win(40), slow = ease(15);
    for (let i = 0; i < 128; i++) {
      const l = get(a, 0, i), r = get(a, 1, i); this.m.put(l, r); this.ear.put((l + r) / 2);
      this.now += (this.goal - this.now) * fast; this.win += (size - this.win) * slow; const h = this.h; if (Math.abs(this.now) < 0.01) h.ph += (0.5 - h.ph) * 0.0003; h.step(2 ** (this.now / 12), this.win); out[0][i] = h.read(this.m, 0); out[1][i] = h.read(this.m, 1);
    }
    if (this.ear.listen()) this.aim(p); return this.live;
  }
}
/** Sings along at two other pitches. The voices wait until there is enough sound to read from, then come in softly. */
class Harmony extends Unit {
  static get parameterDescriptors() { return list([['a', 4, -24, 24], ['la', 0.7, 0, 1], ['b', 7, -24, 24], ['lb', 0.6, 0, 1], ['wide', 0.7, 0, 1], ['dry', 1, 0, 1]]); }
  constructor(o) { super(o); this.m = new Mem(13); this.h = [new Shift(), new Shift(0.27)]; this.v = null; this.ear = new Ear(); this.win = sr * 0.05; this.age = 0; }
  process([a], [out], p) {
    const goal = this.ear.win(50), slow = ease(15), ra = 2 ** ((p.a[0] + 0.06) / 12), rb = 2 ** ((p.b[0] - 0.05) / 12), to = [p.la[0], p.lb[0], p.dry[0], p.wide[0]], v = this.v ??= to.slice(), k = ease(10), [x, y] = this.h;
    for (let i = 0; i < 128; i++) { for (let j = 0; j < 4; j++) v[j] += (to[j] - v[j]) * k; const l = get(a, 0, i), r = get(a, 1, i); this.m.put(l, r); this.ear.put((l + r) / 2); this.win += (goal - this.win) * slow; const win = this.win; x.step(ra, win); y.step(rb, win); const A = (x.read(this.m, 0) + x.read(this.m, 1)) * 0.5 * v[0], B = (y.read(this.m, 0) + y.read(this.m, 1)) * 0.5 * v[1], w = v[3], n = Math.min(1, Math.max(0, this.age++ / sr - 0.06) / 0.05), up = n * n * (3 - 2 * n); out[0][i] = l * v[2] + (A * (1 + w) + B * (1 - w)) * 0.7 * up; out[1][i] = r * v[2] + (A * (1 - w) + B * (1 + w)) * 0.7 * up; }
    this.ear.listen(); return this.live;
  }
}
/** Adds new sparkle above, and new weight an octave below. */
class Excite extends Unit {
  static get parameterDescriptors() { return list([['freq', 3500, 500, 16000], ['air', 0.3, 0, 1], ['sub', 0, 0, 1], ['under', 110, 30, 400]]); }
  constructor(o) { super(o); this.f = Array.from({ length: 5 }, () => new Bq()); this.flip = 1; this.was = 0; this.v = [0.3, 0]; }
  process([a], [out], p) {
    const [h, h2, l1, l2, l3] = this.f, v = this.v, k = ease(10); h.to('hp', p.freq[0]); h2.to('hp', p.freq[0]); l1.to('lp', p.under[0]); l2.to('lp', p.under[0]); l3.to('lp', p.under[0] * 0.8);
    for (let i = 0; i < 128; i++) {
      v[0] += (p.air[0] - v[0]) * k; v[1] += (p.sub[0] - v[1]) * k; const m = l2.run(l1.run((get(a, 0, i) + get(a, 1, i)) / 2)); if (m > 0 && this.was <= 0) this.flip = -this.flip; this.was = m; const s = l3.run(m * this.flip) * v[1] * 1.4;
      for (let c = 0; c < 2; c++) { const x = get(a, c, i), y = h.run(x, c) * 5, t = h2.run(Math.tanh(y + 0.25) - 0.2449, c); out[c][i] = x + t * v[0] * 0.5 + s; }
    }
    return this.live;
  }
}
/** A filter opened by how loud the sound is. */
class Wah extends Unit {
  static get parameterDescriptors() { return list([['freq', 350, 40, 8000], ['sense', 3, -5, 5], ['q', 4, 0.4, 20], ['attack', 8, 0.1, 500], ['release', 120, 1, 2000], ['type', 0, 0, 1]]); }
  constructor(o) { super(o); this.e = 0; this.s = [0, 0, 0, 0]; this.b = 0; }
  process([a], [out], p) {
    const at = ease(p.attack[0]), re = ease(p.release[0]), s = this.s, k = 1 / p.q[0], kb = ease(10);
    for (let i = 0; i < 128; i++) {
      const l = get(a, 0, i), r = get(a, 1, i), v = Math.max(Math.abs(l), Math.abs(r)); this.e += (v - this.e) * (v > this.e ? at : re); this.b += ((p.type[0] > 0.5 ? 1 : 0) - this.b) * kb;
      const g = Math.tan((Math.PI * mid(p.freq[0] * 2 ** (p.sense[0] * Math.min(1, Math.sqrt(this.e) * 1.4)), 30, sr * 0.4)) / sr), d = 1 / (1 + g * (g + k));
      for (let c = 0; c < 2; c++) { const x = c ? r : l, j = c * 2, bp = (g * (x - s[j + 1]) + s[j]) * d, lp = s[j + 1] + g * bp; s[j] = 2 * bp - s[j] + 1e-20; s[j + 1] = 2 * lp - s[j + 1]; out[c][i] = bp * (0.6 + k * 1.5) * (1 - this.b) + lp * this.b; }
    }
    return this.live;
  }
}
/** A tape machine: soft, warm, never quite steady. Hiss stays silent while nothing plays. */
class Tape extends Unit {
  static get parameterDescriptors() { return list([['drive', 6, 0, 36], ['wow', 0.25, 0, 1], ['flutter', 0.2, 0, 1], ['tone', 11000, 500, 20000], ['hiss', 0, 0, 1], ['crackle', 0, 0, 1]]); }
  constructor(o) { super(o); this.m = new Mem(12); this.lp = new Bq(); this.bump = new Bq().to('pk', 90, 0.8, 2.5); this.hp = new Bq().to('hp', 1800, 0.6); this.t = 0; this.v = null; this.up = 0; this.quiet = 0; this.pop = 0; this.pp = 0; }
  process([a], [out], p) {
    const to = [p.wow[0], p.flutter[0], amp(p.drive[0])], v = this.v ??= to.slice(), k = ease(60), n = ease(80), base = Math.round(sr * 0.006); this.lp.to('lp', p.tone[0], 0.6);
    for (let i = 0; i < 128; i++) {
      for (let j = 0; j < 3; j++) v[j] += (to[j] - v[j]) * k; const L = get(a, 0, i), R = get(a, 1, i); this.quiet = Math.abs(L) + Math.abs(R) > 1e-5 ? 0 : this.quiet + 1; this.up += ((this.quiet < sr ? 1 : 0) - this.up) * n; this.t += 1 / sr; this.m.put(Math.tanh(L * v[2]) / v[2] ** 0.75, Math.tanh(R * v[2]) / v[2] ** 0.75);
      const T = this.t * TAU, d = base + sr * (0.0032 * v[0] * (Math.sin(T * 0.55) * 0.7 + Math.sin(T * 0.93 + 1) * 0.3) + 0.00022 * v[1] * (Math.sin(T * 6.3) + Math.sin(T * 9.7 + 2) * 0.6)); if (this.rand() < (p.crackle[0] * 9) / sr) this.pop = (this.rand() - 0.5) * this.rand() ** 3 * 1.4; this.pop *= 0.82; this.pp += (this.pop - this.pp) * 0.5;
      for (let c = 0; c < 2; c++) out[c][i] = this.bump.run(this.lp.run(this.m.at(c, d), c), c) + (this.hp.run(this.rand() - 0.5, c) * p.hiss[0] * 0.05 + this.pp * p.crackle[0] + (this.rand() - 0.5) * p.crackle[0] * 0.004) * this.up;
    }
    return this.live;
  }
}
/** The voice shapes a chord played on a synthesiser. */
class Vocoder extends Unit {
  static get parameterDescriptors() { return list([['note', 0, 0, 11], ['oct', 1, 0, 3], ['chord', 2, 0, 7], ['wave', 0, 0, 2], ['breath', 0.25, 0, 1], ['release', 30, 1, 1000]]); }
  constructor(o) { super(o); const n = this.b = 22; this.f = Array.from({ length: n }, (_, i) => { const f = 110 * (8500 / 110) ** (i / (n - 1)), q = 5.2; return [new Bq().to('bp', f, q), new Bq().to('bp', f, q), new Bq().to('bp', f, q), new Bq().to('bp', f, q)]; }); this.e = new Float64Array(n); this.ph = new Float64Array(16); this.hp = new Bq().to('hp', 5000); this.s = 0; }
  process([a], [out], p) {
    const ch = CHORDS[Math.round(p.chord[0])], root = 36 + Math.round(p.note[0]) + 12 * Math.round(p.oct[0]), at = ease(2.5), re = ease(p.release[0]), wave = Math.round(p.wave[0]), lift = wave === 2 ? 60 : 13, inc = ch.flatMap((c) => [pitchOf(root + c + 0.05) / sr, pitchOf(root + c - 0.05) / sr]), n = this.b;
    for (let i = 0; i < 128; i++) {
      const x = (get(a, 0, i) + get(a, 1, i)) / 2, loud = Math.abs(this.hp.run(x)); this.s += (loud - this.s) * (loud > this.s ? at : re); let car = 0, L = 0, R = 0;
      for (let j = 0; j < inc.length; j++) { const d = inc[j]; let q = this.ph[j] + d; if (q >= 1) q -= 1; this.ph[j] = q; const blep = (u) => (u < d ? -((1 - u / d) ** 2) : u > 1 - d ? (1 - (1 - u) / d) ** 2 : 0); car += wave === 1 ? (q < 0.25 ? 1.5 : -0.5) - blep(q) + blep((q + 0.75) % 1) : wave === 2 ? (this.rand() - 0.5) * 2 : 2 * q - 1 - blep(q); }
      car = car / Math.sqrt(inc.length) + (this.rand() - 0.5) * p.breath[0] * 0.8;
      for (let b = 0; b < n; b++) { const f = this.f[b], v = Math.abs(f[1].run(f[0].run(x))); this.e[b] += (v - this.e[b]) * (v > this.e[b] ? at : re); const y = f[3].run(f[2].run(car)) * this.e[b]; L += y * (b & 1 ? 1 : 0.75); R += y * (b & 1 ? 0.75 : 1); }
      const s = (this.rand() - 0.5) * this.s * p.breath[0] * 3; out[0][i] = Math.tanh(L * lift + s); out[1][i] = Math.tanh(R * lift + s);
    }
    return this.live;
  }
}
/** Moves every frequency by the same number of hertz, so chords turn into bells. */
class Freq extends Unit {
  static get parameterDescriptors() { return list([['shift', 60, -5000, 5000], ['back', 0, 0, 0.95], ['wide', 0, 0, 1]]); }
  constructor(o) { super(o); this.q = [[0.6923878, 0.9360654322959, 0.988229522686, 0.9987488452737], [0.4021921162426, 0.856171088242, 0.9722909545651, 0.9952884791278]].map((l) => l.map((v) => v * v)); this.z = [0, 1].map(() => [0, 1].map(() => new Float64Array(16))); this.d = [0, 0]; this.ph = 0; this.f = [0, 0]; this.s = null; }
  half(z, q, x) { for (let k = 0; k < 4; k++) { const o = k * 4, y = q[k] * (x + z[o + 3]) - z[o + 1]; z[o + 1] = z[o]; z[o] = x; z[o + 3] = z[o + 2]; z[o + 2] = y + 1e-20; x = y; } return x; }
  process([a], [out], p) {
    const k = ease(15); this.s ??= p.shift[0];
    for (let i = 0; i < 128; i++) { this.s += (p.shift[0] - this.s) * k; this.ph += this.s / sr; this.ph -= Math.floor(this.ph); const co = Math.cos(TAU * this.ph), si = Math.sin(TAU * this.ph); for (let c = 0; c < 2; c++) { const x = get(a, c, i) + this.f[c] * p.back[0], A = this.half(this.z[c][0], this.q[0], x), I = this.d[c], Q = this.half(this.z[c][1], this.q[1], x); this.d[c] = A; const up = I * co + Q * si, dn = I * co - Q * si, y = c ? dn * p.wide[0] + up * (1 - p.wide[0]) : up; this.f[c] = Math.tanh(y); out[c][i] = y; } }
    return this.live;
  }
}
/** Strings that ring in tune with whatever touches them. */
class Reson extends Unit {
  static get parameterDescriptors() { return list([['note', 0, 0, 11], ['oct', 1, 0, 3], ['chord', 2, 0, 7], ['decay', 1.6, 0.05, 12], ['bright', 0.6, 0, 1]]); }
  constructor(o) { super(o); this.m = Array.from({ length: 4 }, () => new Mem(11)); this.z = new Float64Array(8); this.T = null; }
  process([a], [out], p) {
    const ch = CHORDS[Math.round(p.chord[0])], root = 36 + Math.round(p.note[0]) + 12 * Math.round(p.oct[0]), lp = 0.12 + 0.86 * p.bright[0], k = ease(20), goal = this.m.map((_, j) => sr / pitchOf(root + (ch[j] ?? ch[j % ch.length] + 12)) - (1 - lp) / lp - 1), T = this.T ??= goal.slice(), fb = goal.map((t) => 10 ** ((-3 * t) / sr / p.decay[0])), g = fb.map((f) => (1 - f) ** 0.5 * 0.5);
    for (let i = 0; i < 128; i++) { let L = 0, R = 0; for (let j = 0; j < 4; j++) { T[j] += (goal[j] - T[j]) * k; const m = this.m[j], y = [0, 0]; for (let c = 0; c < 2; c++) { const o = j * 2 + c; this.z[o] += (m.at(c, T[j]) - this.z[o]) * lp; y[c] = this.z[o] + 1e-20; } m.put(get(a, 0, i) * g[j] + y[0] * fb[j], get(a, 1, i) * g[j] + y[1] * fb[j]); L += y[0] * (j & 1 ? 1 : 0.6); R += y[1] * (j & 1 ? 0.6 : 1); } out[0][i] = L; out[1][i] = R; }
    return this.live;
  }
}
/** A reverb that climbs an octave each time round. */
class Shimmer extends Unit {
  static get parameterDescriptors() { return list([['decay', 5, 0.2, 30], ['shine', 0.5, 0, 1], ['up', 0, 0, 3], ['damp', 0.35, 0, 1], ['low', 200, 20, 2000]]); }
  constructor(o) { super(o); this.T = [1433, 1601, 1867, 2053, 2251, 2399, 2617, 2797].map((v) => Math.round((v * sr) / 48000)); this.m = this.T.map(() => new Float32Array(4096 * Math.ceil(sr / 48000))); this.w = 0; this.z = new Float64Array(8); this.pre = [142, 379, 107, 277].map((v) => ({ b: new Float32Array(Math.round((v * sr) / 48000)), i: 0 })); this.mem = new Mem(13); this.h = new Shift(); this.hp = new Bq(); }
  process([a], [out], p) {
    const n = this.m[0].length, g = this.T.map((t) => 10 ** ((-3 * t) / sr / p.decay[0])), lp = 1 - p.damp[0] * 0.8, ratio = 2 ** ([12, 7, 19, -12][Math.round(p.up[0])] / 12), y = new Float64Array(8), sh = p.shine[0]; this.hp.to('hp', p.low[0]);
    for (let i = 0; i < 128; i++) {
      let sum = 0, L = 0, R = 0; for (let j = 0; j < 8; j++) { this.z[j] += (this.m[j][(this.w - this.T[j] + n) % n] - this.z[j]) * lp; y[j] = this.z[j] * g[j]; sum += y[j]; if (j & 1) R += y[j]; else L += y[j]; }
      this.mem.put((L + R) * 0.3, 0); this.h.step(ratio, sr * 0.07); let x = this.hp.run((get(a, 0, i) + get(a, 1, i)) / 2 + Math.tanh(this.h.read(this.mem, 0)) * sh * 0.8); for (const d of this.pre) { const o = d.b[d.i], v = x - o * 0.6; d.b[d.i] = v; d.i = (d.i + 1) % d.b.length; x = o + v * 0.6; }
      const back = 1 - sh * 0.12; for (let j = 0; j < 8; j++) this.m[j][this.w] = (y[j] - sum / 4) * back + x * (j & 2 ? -0.35 : 0.35) + 1e-20; this.w = (this.w + 1) % n; out[0][i] = L * 0.7; out[1][i] = R * 0.7;
    }
    return this.live;
  }
}
/** Clouds of short pieces from the last two seconds. */
class Grains extends Unit {
  static get parameterDescriptors() { return list([['size', 120, 5, 1000], ['rate', 18, 0.5, 200], ['spray', 0.35, 0, 1], ['pitch', 0, -24, 24], ['loose', 0, 0, 1], ['wide', 0.8, 0, 1], ['back', 0, 0, 1]]); }
  constructor(o) { super(o); this.m = new Mem(18); this.g = Array.from({ length: 48 }, () => ({ on: false, i: 0, n: 1, d: 0, r: 1, l: 1, q: 1 })); this.t = 0; }
  process([a], [out], p) {
    const size = (p.size[0] / 1000) * sr, much = 1 / Math.sqrt(Math.max(1, (p.rate[0] * p.size[0]) / 1000 / 2));
    for (let i = 0; i < 128; i++) {
      this.m.put(get(a, 0, i), get(a, 1, i)); this.t -= p.rate[0] / sr;
      if (this.t <= 0) { this.t += 0.6 + this.rand() * 0.8; const f = this.g.find((x) => !x.on); if (f) { const semi = p.pitch[0] + (this.rand() - 0.5) * 24 * p.loose[0], pan = (this.rand() - 0.5) * p.wide[0] + 0.5; f.r = 2 ** (semi / 12) * (this.rand() < p.back[0] ? -1 : 1); f.on = true; f.i = 0; f.n = size; f.d = 4 + this.rand() * p.spray[0] * sr * 2 + Math.max(0, f.r - 1) * size; f.l = Math.cos((pan * Math.PI) / 2) * 1.41; f.q = Math.sin((pan * Math.PI) / 2) * 1.41; f.v = much; } }
      let L = 0, R = 0; for (const f of this.g) if (f.on) { const e = Math.sin((Math.PI * f.i) / f.n) ** 2 * f.v; L += this.m.at(0, f.d) * e * f.l; R += this.m.at(1, f.d) * e * f.q; f.d += 1 - f.r; if (++f.i >= f.n) f.on = false; } out[0][i] = L; out[1][i] = R;
    }
    return this.live;
  }
}
const SLICE = [1, 0.5, 1 / 3, 0.25, 1 / 6, 0.125, 1 / 16], EVERY = [1, 2, 4, 8, 16];
/** Catches a slice on the beat and repeats it. */
/** Turning a knob that moves the rhythm jumps to another place in the sound. The step this makes is taken out and fades within a few milliseconds. */
class Heal {
  constructor() { this.sig = undefined; this.last = [0, 0]; this.d = [0, 0]; }
  run(out, sig) {
    const k = ease(4); for (let c = 0; c < 2; c++) { if (this.sig !== undefined && sig !== this.sig) this.d[c] = this.last[c] - out[c][0]; for (let i = 0; i < 128; i++) { out[c][i] += this.d[c]; this.d[c] -= this.d[c] * k; } if (Math.abs(this.d[c]) < 1e-6) this.d[c] = 0; this.last[c] = out[c][127]; }
    this.sig = sig;
  }
}
class Stutter extends Unit {
  static get parameterDescriptors() { return list([['bpm', 120, 20, 400], ['slice', 3, 0, 6], ['every', 2, 0, 4], ['long', 0.25, 0.05, 1], ['gate', 1, 0.1, 1], ['fall', 0, 0, 1]]); }
  constructor(o) { super(o); this.b = [new Float32Array(sr * 3), new Float32Array(sr * 3)]; this.id = null; this.from = 0; this.got = 0; this.x = 0; this.heal = new Heal(); }
  process([a], [out], p) {
    const beat = 60 / p.bpm[0], len = Math.max(64, Math.floor(SLICE[Math.round(p.slice[0])] * beat * sr)), per = EVERY[Math.round(p.every[0])] * beat, start = per * (1 - p.long[0]), t0 = this.when(), edge = Math.min(96, len / 4), k = ease(1);
    for (let i = 0; i < 128; i++) {
      const t = t0 + i / sr, c = Math.floor(t / per + 1e-7), q = Math.round((t - c * per - start) * sr), l = get(a, 0, i), r = get(a, 1, i), on = q >= 0; let L = l, R = r, g = 1; if (on && c !== this.id) { this.id = c; this.got = 0; this.from = q; } if (!on) this.id = null;
      if (on) { const at = Math.max(0, q - this.from), first = at < len || this.got < 64, n = first ? len : Math.min(len, this.got), j = at % n, turn = first ? 0 : Math.max(1, Math.floor(at / n)); if (first) { if (this.got === at && at < len) { this.b[0][this.got] = l; this.b[1][this.got] = r; this.got++; } } else { L = this.b[0][j]; R = this.b[1][j]; } const end = n * p.gate[0]; g = Math.min(1, turn ? j / edge : 1, Math.max(0, (end - j) / edge), Math.max(0, ((c + 1) * per - t) * sr / edge)) * (1 - p.fall[0]) ** (turn * 0.35); }
      this.x += (g - this.x) * (on ? 1 : k); out[0][i] = L * this.x; out[1][i] = R * this.x;
    }
    this.heal.run(out, `${len} ${per} ${start} ${p.gate[0]} ${p.fall[0]}`);
    return this.live;
  }
}
/** Someone puts a hand on the reel, right on the beat. */
class Stop extends Unit {
  static get parameterDescriptors() { return list([['bpm', 120, 20, 400], ['every', 2, 0, 4], ['long', 0.25, 0.05, 1], ['curve', 1, 0.3, 4]]); }
  constructor(o) { super(o); this.m = new Mem(19); this.d = 0; this.g = 1; }
  process([a], [out], p) {
    const per = (EVERY[Math.round(p.every[0])] * 60) / p.bpm[0], start = per * (1 - p.long[0]), t0 = this.when(), k = ease(3);
    for (let i = 0; i < 128; i++) { this.m.put(get(a, 0, i), get(a, 1, i)); const t = t0 + i / sr, q = t - Math.floor(t / per + 1e-7) * per, on = q >= start, u = on ? (q - start) / (per - start) : 0; if (on) this.d = Math.min(this.m.n - 8, this.d + 1 - (1 - u) ** p.curve[0]); else if (this.d) { this.g += (0 - this.g) * k * 4; if (this.g < 0.01) this.d = 0; } const want = on ? Math.min(1, (1 - u) * 9) : 1; if (on || !this.d) this.g += (want - this.g) * k; out[0][i] = this.m.at(0, this.d) * this.g; out[1][i] = this.m.at(1, this.d) * this.g; }
    return this.live;
  }
}
/** Plays the last stretch backwards. */
class Reverse extends Unit {
  static get parameterDescriptors() { return list([['bpm', 120, 20, 400], ['len', 1, 0, 3], ['smooth', 0.1, 0, 1]]); }
  constructor(o) { super(o); this.m = new Mem(18); this.heal = new Heal(); }
  process([a], [out], p) {
    const len = Math.min(this.m.n / 2 - 200, ([0.5, 1, 2, 4][Math.round(p.len[0])] * 60 * sr) / p.bpm[0]), t0 = this.when() * sr, edge = 100 + p.smooth[0] * len * 0.45;
    for (let i = 0; i < 128; i++) { this.m.put(get(a, 0, i), get(a, 1, i)); const t = t0 + i, j = t - Math.floor(t / len) * len, e = Math.sin((Math.PI / 2) * Math.min(1, j / edge, (len - j) / edge)); out[0][i] = this.m.at(0, 2 * j + 1) * e; out[1][i] = this.m.at(1, 2 * j + 1) * e; }
    this.heal.run(out, `${len} ${edge}`);
    return this.live;
  }
}
const BEATS = ['x.x.x.x.x.x.x.x.', 'x..x..x.x..x..x.', 'x.xxx.xxx.xxx.xx', '..x...x...x...x.', 'xx.x.xx.xx.x.xx.', 'x...x..xx...x.xx', 'xxxxxxxxxxxxxxxx'];
/** Opens and closes in a rhythm of sixteen steps. */
class Rhythm extends Unit {
  static get parameterDescriptors() { return list([['bpm', 120, 20, 400], ['beat', 0, 0, 6], ['depth', 1, 0, 1], ['hold', 0.6, 0.05, 1], ['swing', 0, 0, 1], ['smooth', 6, 1, 200]]); }
  constructor(o) { super(o); this.g = 1; }
  process([a], [out], p) {
    const s = 15 / p.bpm[0], t0 = this.when(), pat = BEATS[Math.round(p.beat[0])], k = ease(p.smooth[0]);
    for (let i = 0; i < 128; i++) { const t = t0 + i / sr, pair = Math.floor(t / (2 * s) + 1e-7), q = (t - pair * 2 * s) / s, cut = 1 + p.swing[0] * 0.4, odd = q >= cut, j = (((pair * 2 + (odd ? 1 : 0)) % 16) + 16) % 16, on = pat[j] === 'x' && (odd ? q - cut : q) < p.hold[0] * (odd ? 2 - cut : 1); this.g += ((on ? 1 : 1 - p.depth[0]) - this.g) * k; out[0][i] = get(a, 0, i) * this.g; out[1][i] = get(a, 1, i) * this.g; }
    return this.live;
  }
}

for (const [name, unit] of Object.entries({ multi: Multi, trans: Trans, wide: Wide, tune: Tune, harmony: Harmony, excite: Excite, wah: Wah, tape: Tape, vocoder: Vocoder, freq: Freq, reson: Reson, shimmer: Shimmer, grains: Grains, stutter: Stutter, stop: Stop, reverse: Reverse, rhythm: Rhythm })) registerProcessor(`jx-${name}`, unit);
