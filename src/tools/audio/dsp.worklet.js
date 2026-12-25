/* The studio's own plugins that need every sample. Runs on the audio thread, live and when exporting. Plain JS: it is loaded as a file of its own. */
/* global sampleRate, registerProcessor, AudioWorkletProcessor */
const db = (v) => 20 * Math.log10(v > 1e-9 ? v : 1e-9), amp = (d) => 10 ** (d / 20);
const range = (list) => list.map(([name, defaultValue, minValue, maxValue]) => ({ name, defaultValue, minValue, maxValue, automationRate: 'k-rate' }));

class Unit extends AudioWorkletProcessor {
  constructor(o) { super(o); this.live = true; this.n = 0; this.low = 0; this.port.onmessage = (e) => { if (e.data === 'die') this.live = false; else this.got?.(e.data); }; }
  /** Tells the page how much is being turned down, about 30 times a second. */
  tell(gr) { this.low = Math.min(this.low, gr); this.n += 128; if (this.n > sampleRate / 30) { this.port.postMessage(this.low); this.n = 0; this.low = 0; } }
}

class Comp extends Unit {
  static get parameterDescriptors() { return range([['threshold', -20, -80, 0], ['ratio', 4, 1, 40], ['knee', 6, 0, 40], ['attack', 10, 0.05, 500], ['release', 120, 1, 3000], ['makeup', 0, -24, 36]]); }
  constructor(o) { super(o); this.g = 0; }
  process([a], [out], p) {
    const L = a[0], R = a[1] ?? L, n = out[0].length, was = this.up ?? p.makeup[0], t = p.threshold[0], k = p.knee[0], s = 1 / p.ratio[0] - 1, at = Math.exp(-1000 / (p.attack[0] * sampleRate)), re = Math.exp(-1000 / (p.release[0] * sampleRate)), end = this.up = p.makeup[0]; let g = this.g, low = 0;
    for (let i = 0; i < out[0].length; i++) {
      const l = L ? L[i] : 0, r = R ? R[i] : 0, over = db(Math.max(Math.abs(l), Math.abs(r))) - t, want = 2 * over <= -k ? 0 : 2 * over < k ? (s * (over + k / 2) ** 2) / (2 * k) : s * over, c = want < g ? at : re;
      g = want + (g - want) * c; if (g < low) low = g; const m = amp(g + was + ((end - was) * (i + 1)) / n); out[0][i] = l * m; if (out[1]) out[1][i] = r * m;
    }
    this.g = g; this.tell(low); return this.live;
  }
}

class Gate extends Unit {
  static get parameterDescriptors() { return range([['threshold', -45, -90, 0], ['range', -60, -90, 0], ['attack', 2, 0.05, 200], ['hold', 60, 0, 1000], ['release', 150, 1, 3000]]); }
  constructor(o) { super(o); this.g = 0; this.h = 0; this.e = 0; }
  process([a], [out], p) {
    const L = a[0], R = a[1] ?? L, open = amp(p.threshold[0]), shut = open * 0.7, floor = p.range[0], at = Math.exp(-1000 / (p.attack[0] * sampleRate)), re = Math.exp(-1000 / (p.release[0] * sampleRate)), fall = Math.exp(-1 / (0.01 * sampleRate)), hold = (p.hold[0] / 1000) * sampleRate; let low = 0;
    for (let i = 0; i < out[0].length; i++) {
      const l = L ? L[i] : 0, r = R ? R[i] : 0; this.e = Math.max(Math.abs(l), Math.abs(r), this.e * fall); if (this.e > open) this.h = hold + 1; else if (this.h > 0 && this.e < shut) this.h--;
      const want = this.h > 0 ? 0 : floor; this.g = want + (this.g - want) * (want > this.g ? at : re); if (this.g < low) low = this.g; const m = amp(this.g); out[0][i] = l * m; if (out[1]) out[1][i] = r * m;
    }
    this.tell(low); return this.live;
  }
}

/** Looks 5 ms ahead, so nothing gets past the ceiling. */
class Limit extends Unit {
  static get parameterDescriptors() { return range([['drive', 0, -12, 24], ['ceiling', -1, -24, 0], ['release', 80, 1, 1000]]); }
  constructor(o) { super(o); const n = this.size = Math.round(sampleRate * 0.005); this.l = new Float32Array(n); this.r = new Float32Array(n); this.want = new Float32Array(n).fill(1); this.mins = new Float32Array(n).fill(1); this.sum = n; this.i = 0; this.min = 1; this.age = 0; this.env = 1; }
  process([a], [out], p) {
    const L = a[0], R = a[1] ?? L, d1 = amp(p.drive[0]), d0 = this.d ?? d1, len = out[0].length, top = amp(p.ceiling[0]), re = 1 - Math.exp(-1000 / (p.release[0] * sampleRate)), n = this.size; let low = 0; this.d = d1;
    for (let i = 0; i < out[0].length; i++) {
      const d = d0 + ((d1 - d0) * (i + 1)) / len, l = (L ? L[i] : 0) * d, r = (R ? R[i] : 0) * d, pk = Math.max(Math.abs(l), Math.abs(r)); this.env = Math.min(pk > top ? top / pk : 1, this.env + (1 - this.env) * re);
      const j = this.i, was = this.mins[j]; this.want[j] = this.env; if (this.env <= this.min) { this.min = this.env; this.age = 0; } else if (++this.age >= n) { let m = 2, at = 0; for (let k = 0; k < n; k++) { const v = this.want[(j - k + n) % n]; if (v < m) { m = v; at = k; } } this.min = m; this.age = at; }
      this.mins[j] = this.min; this.sum += this.mins[j] - was; this.l[j] = l; this.r[j] = r; const next = (j + 1) % n, g = Math.min(1, this.sum / n); this.i = next;
      out[0][i] = Math.max(-top, Math.min(top, this.l[next] * g)); if (out[1]) out[1][i] = Math.max(-top, Math.min(top, this.r[next] * g)); if (g < low + 1) low = g - 1;
    }
    this.tell(db(1 + low)); return this.live;
  }
}

/** Turns down only the sharp band, only while it is too loud. */
class Deess extends Unit {
  static get parameterDescriptors() { return range([['freq', 6000, 2000, 14000], ['threshold', -32, -70, 0], ['range', -12, -30, 0]]); }
  constructor(o) { super(o); this.z = [new Float64Array(4), new Float64Array(4)]; this.g = 0; }
  process([a], [out], p) {
    const w = (2 * Math.PI * Math.min(p.freq[0], sampleRate * 0.45)) / sampleRate, al = Math.sin(w) / 1.414, c = Math.cos(w), a0 = 1 + al, b0 = (1 + c) / 2 / a0, b1 = -(1 + c) / a0, a1 = (-2 * c) / a0, a2 = (1 - al) / a0, at = Math.exp(-1 / (0.001 * sampleRate)), re = Math.exp(-1 / (0.05 * sampleRate)); let low = 0; const hp = [0, 0];
    for (let i = 0; i < out[0].length; i++) {
      for (let ch = 0; ch < 2; ch++) { const x = (a[ch] ?? a[0])?.[i] ?? 0, z = this.z[ch], y = b0 * x + b1 * z[0] + b0 * z[1] - a1 * z[2] - a2 * z[3]; z[1] = z[0]; z[0] = x; z[3] = z[2]; z[2] = y; hp[ch] = y; }
      const want = Math.max(p.range[0], Math.min(0, -(db(Math.max(Math.abs(hp[0]), Math.abs(hp[1]))) - p.threshold[0]) * 0.8)); this.g = want + (this.g - want) * (want < this.g ? at : re); if (this.g < low) low = this.g;
      const m = 1 - amp(this.g); for (let ch = 0; ch < out.length; ch++) out[ch][i] = ((a[ch] ?? a[0])?.[i] ?? 0) - hp[ch] * m;
    }
    this.tell(low); return this.live;
  }
}

class Crush extends Unit {
  static get parameterDescriptors() { return range([['bits', 8, 1, 16], ['rate', 8000, 200, 48000]]); }
  constructor(o) { super(o); this.t = 1; this.h = [0, 0]; }
  process([a], [out], p) {
    const q = 2 ** (p.bits[0] - 1), step = Math.min(1, p.rate[0] / sampleRate);
    for (let i = 0; i < out[0].length; i++) { this.t += step; const take = this.t >= 1; if (take) this.t -= 1; for (let ch = 0; ch < out.length; ch++) { if (take) this.h[ch] = Math.round(((a[ch] ?? a[0])?.[i] ?? 0) * q) / q; out[ch][i] = this.h[ch]; } }
    return this.live;
  }
}

/** Two reading heads slide through a short memory and fade into each other. */
class Pitch extends Unit {
  static get parameterDescriptors() { return range([['semi', 0, -24, 24], ['fine', 0, -100, 100], ['grain', 60, 15, 150]]); }
  constructor(o) { super(o); this.n = 32768; this.m = [new Float32Array(this.n), new Float32Array(this.n)]; this.w = 0; this.ph = 0; this.s = -1; }
  process([a], [out], p) {
    const goal = Math.round((p.grain[0] / 1000) * sampleRate / 2) * 2, slow = 1 / (0.05 * sampleRate), rate = 2 ** ((p.semi[0] + p.fine[0] / 100) / 12), mask = this.n - 1, still = Math.abs(rate - 1) < 1e-5 ? 1 : 0, ease = 1 / (0.01 * sampleRate); if (this.s < 0) { this.s = still; this.win = goal; }
    for (let i = 0; i < out[0].length; i++) {
      for (let ch = 0; ch < 2; ch++) this.m[ch][this.w] = (a[ch] ?? a[0])?.[i] ?? 0;
      this.win = Math.abs(goal - this.win) < 0.01 ? goal : this.win + (goal - this.win) * slow; const win = this.win; this.s += Math.max(-ease, Math.min(ease, still - this.s)); const s = this.s; this.ph += (1 - rate) / win; this.ph -= Math.floor(this.ph); const p2 = (this.ph + 0.5) % 1, g1 = Math.sin(Math.PI * this.ph) ** 2;
      for (let ch = 0; ch < out.length; ch++) {
        const m = this.m[ch], at = (d) => { const x = this.w - d + this.n, k = Math.floor(x), f = x - k; return m[k & mask] * (1 - f) + m[(k + 1) & mask] * f; };
        out[ch][i] = (s > 0 ? at(win / 2) * s : 0) + (s < 1 ? (at(this.ph * win + 2) * g1 + at(p2 * win + 2) * (1 - g1)) * (1 - s) : 0);
      }
      this.w = (this.w + 1) & mask;
    }
    return this.live;
  }
}

const N = 2048, HOP = 512, BINS = N / 2 + 1, WIN = Float64Array.from({ length: N }, (_, i) => Math.sqrt(0.5 - 0.5 * Math.cos((2 * Math.PI * i) / N))), COS = Float64Array.from({ length: N / 2 }, (_, i) => Math.cos((2 * Math.PI * i) / N)), SIN = Float64Array.from({ length: N / 2 }, (_, i) => Math.sin((2 * Math.PI * i) / N)), REV = Uint16Array.from({ length: N }, (_, i) => { let r = 0; for (let b = 0; b < 11; b++) r |= ((i >> b) & 1) << (10 - b); return r; });
function fft(re, im, back) {
  for (let i = 0; i < N; i++) { const j = REV[i]; if (j > i) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
  for (let s = 2; s <= N; s *= 2) { const h = s / 2, k = N / s; for (let i = 0; i < N; i += s) for (let j = 0; j < h; j++) { const c = COS[j * k], d = back ? SIN[j * k] : -SIN[j * k], x = re[i + j + h] * c - im[i + j + h] * d, y = re[i + j + h] * d + im[i + j + h] * c; re[i + j + h] = re[i + j] - x; im[i + j + h] = im[i + j] - y; re[i + j] += x; im[i + j] += y; } }
}
/** Noise reduction. It works from a print of the noise, or, without one, from the quietest it has heard in every band. */
class Denoise extends Unit {
  static get parameterDescriptors() { return range([['reduce', 18, 0, 48], ['sense', 1.6, 0.5, 5], ['smooth', 0.6, 0, 0.95]]); }
  constructor(o) { super(o); this.print = o.processorOptions?.data ?? null; this.pos = 0; this.ch = [0, 1].map(() => ({ in: new Float64Array(N), out: new Float64Array(N), est: new Float64Array(BINS).fill(-1), g: new Float64Array(BINS).fill(1), re: new Float64Array(N), im: new Float64Array(N), t: new Float64Array(BINS) })); }
  got(d) { this.print = d.data ?? null; }
  frame(c, p) {
    const { re, im, g, est, t } = c, floor = amp(-p.reduce[0]), sense = p.sense[0], sm = p.smooth[0];
    for (let i = 0; i < N; i++) { re[i] = c.in[(this.pos + i) % N] * WIN[i]; im[i] = 0; } fft(re, im, false);
    for (let k = 0; k < BINS; k++) {
      const m = Math.hypot(re[k], im[k]); let noise; if (this.print) noise = this.print[k]; else { est[k] = est[k] < 0 ? m : m < est[k] ? est[k] * 0.8 + m * 0.2 : est[k] * 1.0025; noise = est[k] * 1.5; }
      const x = m > 1e-12 ? (sense * noise) / m : 1e6; t[k] = Math.max(floor, x >= 1 ? 0 : 1 - x * x);
    }
    for (let k = 0; k < BINS; k++) { const want = (t[Math.max(0, k - 1)] + 2 * t[k] + t[Math.min(BINS - 1, k + 1)]) / 4; g[k] = want > g[k] ? want * 0.7 + g[k] * 0.3 : want * (1 - sm) + g[k] * sm; re[k] *= g[k]; im[k] *= g[k]; if (k && k < N / 2) { re[N - k] = re[k]; im[N - k] = -im[k]; } }
    fft(re, im, true); for (let i = 0; i < N; i++) c.out[(this.pos + i) % N] += (re[i] / N) * WIN[i] * 0.5;
  }
  process([a], [out], p) {
    for (let i = 0; i < out[0].length; i++) {
      for (let ch = 0; ch < out.length; ch++) { const c = this.ch[ch]; out[ch][i] = c.out[this.pos]; c.out[this.pos] = 0; c.in[this.pos] = (a[ch] ?? a[0])?.[i] ?? 0; }
      this.pos = (this.pos + 1) % N; if (this.pos % HOP === 0) for (let ch = 0; ch < out.length; ch++) this.frame(this.ch[ch], p);
    }
    return this.live;
  }
}

/** Loudness the way broadcasters measure it (ITU-R BS.1770), plus peaks and how alike left and right are. */
class Loud extends Unit {
  constructor(o) {
    super(o); const bq = (f, q, hi, g = 0) => { const k = Math.tan((Math.PI * f) / sampleRate); if (hi) { const a0 = 1 + k / q + k * k; return [1, -2, 1, (2 * (k * k - 1)) / a0, (1 - k / q + k * k) / a0]; } const vh = 10 ** (g / 20), vb = vh ** 0.4996667741545416, a0 = 1 + k / q + k * k; return [(vh + (vb * k) / q + k * k) / a0, (2 * (k * k - vh)) / a0, (vh - (vb * k) / q + k * k) / a0, (2 * (k * k - 1)) / a0, (1 - k / q + k * k) / a0]; };
    this.f = [bq(1681.974450955533, 0.7071752369554196, false, 3.999843853973347), bq(38.13547087602444, 0.5003270373238773, true)]; this.z = [0, 1].map(() => new Float64Array(8)); this.got();
  }
  got() { this.step = []; this.all = []; this.acc = 0; this.count = 0; this.top = 0; this.pl = 0; this.pr = 0; this.ll = 0; this.rr = 0; this.lr = 0; }
  process([a], [out]) {
    const len = 128;
    for (let i = 0; i < len; i++) {
      const s = [a[0]?.[i] ?? 0, (a[1] ?? a[0])?.[i] ?? 0]; this.pl = Math.max(this.pl, Math.abs(s[0])); this.pr = Math.max(this.pr, Math.abs(s[1])); this.ll += s[0] * s[0]; this.rr += s[1] * s[1]; this.lr += s[0] * s[1];
      for (let ch = 0; ch < 2; ch++) { let x = s[ch]; const z = this.z[ch]; for (let k = 0; k < 2; k++) { const [b0, b1, b2, a1, a2] = this.f[k], o = k * 4, y = b0 * x + b1 * z[o] + b2 * z[o + 1] - a1 * z[o + 2] - a2 * z[o + 3]; z[o + 1] = z[o]; z[o] = x; z[o + 3] = z[o + 2]; z[o + 2] = y; x = y; } this.acc += x * x; }
      if (++this.count >= sampleRate / 10) {
        this.step.push(this.acc / this.count); if (this.step.length > 30) this.step.shift(); this.top = Math.max(this.top, this.pl, this.pr); const mean = (n) => { const l = this.step.slice(-n); return l.reduce((x, y) => x + y, 0) / n; }, lufs = (v) => -0.691 + 10 * Math.log10(v + 1e-12), m = mean(4);
        if (this.step.length >= 4 && lufs(m) > -70) this.all.push(m); let whole = -120; if (this.all.length) { const gate = lufs(this.all.reduce((x, y) => x + y, 0) / this.all.length) - 10, l = this.all.filter((v) => lufs(v) > gate); if (l.length) whole = lufs(l.reduce((x, y) => x + y, 0) / l.length); }
        this.port.postMessage({ m: lufs(m), s: lufs(mean(30)), i: whole, top: db(this.top), l: db(this.pl), r: db(this.pr), alike: this.ll + this.rr > 1e-9 ? this.lr / Math.sqrt(this.ll * this.rr + 1e-18) : 0 });
        this.acc = 0; this.count = 0; this.pl = 0; this.pr = 0; this.ll = 0; this.rr = 0; this.lr = 0;
      }
    }
    if (out[0]) out[0].fill(0); return this.live;
  }
}

for (const [name, unit] of Object.entries({ comp: Comp, gate: Gate, limit: Limit, deess: Deess, crush: Crush, pitch: Pitch, denoise: Denoise, loud: Loud })) registerProcessor(`jx-${name}`, unit);
