/* The studio's sound maker. It runs a graph of small parts (oscillators, filters, envelopes, effects) for every note, and what they share once for all notes.
   Every instrument and every node effect is such a graph. The page works out the order of the parts; here they only run. Plain JS: it is loaded as a file of its own.
   Sound is made 32 samples at a time. A cable holds two sides (`L` and `R`, the very same list for a mono sound) or, for movements, one value `v` for each of these stretches. */
/* global sampleRate, currentTime, registerProcessor, AudioWorkletProcessor */
const B = 32, SR = sampleRate, IB = 1 / B, TAU = Math.PI * 2, BT = B / SR;
const amp = (d) => 10 ** (d / 20), db = (v) => 20 * Math.log10(v > 1e-9 ? v : 1e-9), clamp = (v, a, b) => (v < a ? a : v > b ? b : v), hzOf = (note) => 440 * 2 ** ((note - 69) / 12);
const SINE = Float32Array.from({ length: 2049 }, (_, i) => Math.sin((TAU * i) / 2048));
/** The sine of a phase counted in turns. */
const sin1 = (p) => { const x = (p - Math.floor(p)) * 2048, k = x | 0; return SINE[k] + (SINE[k + 1] - SINE[k]) * (x - k); };
/** Close to tanh, and never past 1. */
const soft = (x) => (x > 3 ? 1 : x < -3 ? -1 : (x * (27 + x * x)) / (27 + 9 * x * x));
let seed = 0x2f6e2b1; const rand = () => { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return (seed >>> 0) / 4294967296; }, noise = () => rand() * 2 - 1;
/** The same number every time for the same question. */
const dice = (n) => { let x = Math.imul(Math.floor(n) ^ 0x5bd1e995, 0x27d4eb2d); x = Math.imul(x ^ (x >>> 15), 0x85ebca6b); x ^= x >>> 13; x = Math.imul(x, 0xc2b2ae35); return ((x ^ (x >>> 16)) >>> 0) / 4294967296; };
/** Lengths in beats that things can keep time by. The first entry of a list of choices is "free". */
const BEATS = [0, 16, 8, 4, 2, 3, 4 / 3, 1, 1.5, 2 / 3, 0.5, 0.75, 1 / 3, 0.25, 0.375, 1 / 6, 0.125, 0.0625];

/** What a part gives to others. */
class Out { constructor() { this.L = new Float32Array(B); this.R = this.L; this.own = null; this.v = 0; this.was = 0; this.move = false; } two() { this.own ??= new Float32Array(B); this.R = this.own; } one() { this.R = this.L; } }

/* ---------- Parts ---------- */
/** A part at work. `P` holds its knobs as they are now, `ins` what is plugged in. */
class Part { constructor(n, nIn, nOut) { this.n = n; this.P = Float32Array.from(n.raw); this.ins = Array.from({ length: nIn }, () => null); this.outs = Array.from({ length: nOut }, () => new Out()); this.o = this.outs[0]; } start() {} stop() {} run() {} }
/** Everything that is plugged into one input, added up. */
class Socket {
  constructor(wires, amounts) { this.w = wires; this.a = amounts; this.sum = new Out(); this.last = wires.map(() => 0); }
  get() {
    const w = this.w; if (w.length === 1 && !w[0].o.move && this.a[w[0].i] === 1) return w[0].o;
    const s = this.sum; let two = false; for (const x of w) if (!x.o.move && x.o.R !== x.o.L) two = true; if (two) s.two(); else s.one(); s.L.fill(0); if (two) s.R.fill(0);
    for (let k = 0; k < w.length; k++) {
      const { o, i } = w[k], g = this.a[i], L = o.L, R = o.R;
      if (o.move) { const a = o.was * g, d = (o.v * g - a) * IB; for (let j = 0; j < B; j++) { const v = a + d * (j + 1); s.L[j] += v; if (two) s.R[j] += v; } continue; }
      const a = this.last[k], d = (g - a) * IB; this.last[k] = g; for (let j = 0; j < B; j++) { const q = a + d * (j + 1); s.L[j] += L[j] * q; if (two) s.R[j] += R[j] * q; }
    }
    return s;
  }
}
const ZERO = new Out();
const from = (p, i) => (p.ins[i] ? p.ins[i].get() : ZERO);

const HARMS = 512;
/** Reads one or many copies of a wave out of a table of waves. */
class Wave extends Part {
  // table pos semi fine warp amt uni det wide phase rand level pan fm key
  constructor(n) { super(n, 1, 1); this.ph = new Float64Array(16); this.ra = new Float64Array(16); this.gl = new Float64Array(16); this.gr = new Float64Array(16); this.sig = ''; this.lev = 0; this.pl = 1; this.pr = 1; this.back = new Float64Array(16); this.fresh = true; }
  start(v) { const P = this.P; for (let i = 0; i < 16; i++) { this.ph[i] = (P[9] + (i ? v.dice(i + this.n.i * 17) * Math.max(P[10], 0.35) : v.dice(this.n.i * 17) * P[10])) % 1; this.back[i] = 0; } this.fresh = true; }
  run(v) {
    const P = this.P, o = this.o, tab = this.n.data[0], n = clamp(Math.round(P[6]), 1, 16), L = o.L; o.two(); const R = o.R; L.fill(0); R.fill(0); if (!tab) return;
    const wide = P[8], det = P[7], sig = n * 1e6 + det * 1e5 + wide; if (sig !== this.sig) { this.sig = sig; const g = 1 / Math.sqrt(n); for (let i = 0; i < n; i++) { const u = n > 1 ? (2 * i) / (n - 1) - 1 : 0, far = u * (0.86 + 0.14 * dice(i + 3)); this.ra[i] = 2 ** ((far * det * det * 100) / 1200); const p = (i % 2 ? 1 : -1) * Math.abs(u) * wide; this.gl[i] = g * Math.cos((p + 1) * Math.PI / 4) * 1.4142; this.gr[i] = g * Math.sin((p + 1) * Math.PI / 4) * 1.4142; } }
    const f = hzOf((P[14] > 0.5 ? v.note : 60) + P[2] + P[3] / 100) / SR, warp = Math.round(P[4]), a = P[5], F = tab.frames, at = clamp(P[1], 0, 1) * (F - 1), f0 = Math.floor(at), ff = at - f0, f1 = Math.min(F - 1, f0 + 1), mod = this.ins[0] ? from(this, 0) : null, deep = P[13] * P[13] * 4;
    const m = 0.5 + a * 0.46, slope = warp === 1 || warp === 2 ? 1 + a * 7 : warp === 3 ? 0.5 / (1 - m) : warp === 4 ? 1 / (1 - a * 0.94) : warp === 5 ? 1 + a : warp === 6 ? 1 + a * 1.6 : 1;
    const l0 = this.fresh ? P[11] : this.lev, l1 = P[11], pan = P[12]; this.lev = l1;
    for (let u = 0; u < n; u++) {
      const inc = f * this.ra[u]; let j = 0; while (j < tab.mips.length - 1 && inc * slope * (HARMS >> j) > 0.62) j++; const T = tab.mips[j], N = T.length / F, M = N - 1, A = f0 * N, C = f1 * N, gl = this.gl[u], gr = this.gr[u]; let ph = this.ph[u];
      if (inc * slope > 0.5) { this.ph[u] = (ph + inc * B) % 1; continue; }
      if (!warp && !mod) { for (let i = 0; i < B; i++) { ph += inc; if (ph >= 1) ph -= 1; const x = ph * N, k = x | 0, t = x - k, k1 = (k + 1) & M; let s = T[A + k] + (T[A + k1] - T[A + k]) * t; if (ff) s += (T[C + k] + (T[C + k1] - T[C + k]) * t - s) * ff; L[i] += s * gl; R[i] += s * gr; } } else {
        let back = this.back[u];
        for (let i = 0; i < B; i++) {
          ph += inc; if (ph >= 1) ph -= 1; let p = ph, g = 1; if (mod) { p += mod.L[i] * deep; p -= Math.floor(p); }
          switch (warp) {
            case 1: p *= 1 + a * 7; p -= Math.floor(p); break;
            case 2: g = 1 - p ** 6; p *= 1 + a * 7; p -= Math.floor(p); break;
            case 3: p = p < m ? (0.5 * p) / m : 0.5 + (0.5 * (p - m)) / (1 - m); break;
            case 4: p = clamp((p - 0.5) / (1 - a * 0.94) + 0.5, 0, 0.99999); break;
            case 5: { const q = p < 0.5 ? p * 2 : 2 - p * 2; p += (q * 0.99999 - p) * a; break; }
            case 6: p += a * 0.25 * sin1(p); p -= Math.floor(p); break;
            case 7: { const q = 2 + (1 - a) ** 3 * 126; p = Math.floor(p * q) / q; break; }
            case 8: if (p > 1 - a) g = -1; break;
            case 9: p += back * a * 0.6; p -= Math.floor(p); break;
          }
          const x = p * N, k = x | 0, t = x - k, k0 = k & M, k1 = (k + 1) & M; let s = T[A + k0] + (T[A + k1] - T[A + k0]) * t; if (ff) s += (T[C + k0] + (T[C + k1] - T[C + k0]) * t - s) * ff; if (warp === 9) back = (back + s) * 0.5; s *= g; L[i] += s * gl; R[i] += s * gr;
        } this.back[u] = back;
      } this.ph[u] = ph;
    }
    const pl = Math.min(1, 1 - pan), pr = Math.min(1, 1 + pan), a0 = l0 * (this.fresh ? pl : this.pl), a1 = l0 * (this.fresh ? pr : this.pr), d0 = (l1 * pl - a0) * IB, d1 = (l1 * pr - a1) * IB; this.pl = pl; this.pr = pr; this.fresh = false; for (let i = 0; i < B; i++) { L[i] *= a0 + d0 * (i + 1); R[i] *= a1 + d1 * (i + 1); }
  }
}
/** One sine that others can bend, the brick FM sounds are made of. */
class Op extends Part {
  // ratio fine fixed hz level back shape depth
  constructor(n) { super(n, 1, 1); this.ph = 0; this.a = 0; this.b = 0; this.g = 0; }
  start() { this.ph = 0; this.a = this.b = 0; this.g = 0; }
  run(v) {
    const P = this.P, inc = (P[2] > 0.5 ? P[3] : hzOf(v.note + P[1] / 100) * P[0]) / SR, L = this.o.L, mod = this.ins[0] ? from(this, 0).L : null, back = P[5] * 0.24, how = Math.round(P[6]), deep = P[7] * 1.6, g0 = this.g, d = (P[4] - g0) * IB; this.g = P[4]; if (inc > 0.5) { L.fill(0); return; }
    for (let i = 0; i < B; i++) {
      this.ph += inc; if (this.ph >= 1) this.ph -= Math.floor(this.ph); const p = this.ph + (mod ? mod[i] * deep : 0) + (this.a + this.b) * back; let s = sin1(p);
      if (how === 1) s = s > 0 ? s : 0; else if (how === 2) s = Math.abs(s) * 2 - 1; else if (how === 3) { const q = p - Math.floor(p); s = q < 0.5 ? sin1(q * 2) : 0; } else if (how === 4) s = soft(s * 4); else if (how === 5) { const q = p - Math.floor(p); s = 4 * Math.abs(q - 0.5) - 1; }
      this.b = this.a; this.a = s; L[i] = s * (g0 + d * (i + 1));
    }
  }
}
/** Drawbars: nine sines in a fixed row. */
const BARS = [0.5, 1.5, 1, 2, 3, 4, 5, 6, 8];
class Bars extends Part {
  // b0..b8 click
  constructor(n) { super(n, 0, 1); this.ph = new Float64Array(9); this.g = new Float64Array(9); this.t = 0; }
  start(v) { for (let i = 0; i < 9; i++) this.ph[i] = v.dice(i); this.g.fill(0); this.t = 0; }
  run(v) {
    const P = this.P, L = this.o.L, f = hzOf(v.note) / SR; L.fill(0);
    for (let k = 0; k < 9; k++) { let inc = f * BARS[k]; while (inc > 0.12) inc /= 2; const g0 = this.g[k], d = (P[k] - g0) * IB; this.g[k] = P[k]; if (!P[k] && !g0) continue; let p = this.ph[k]; for (let i = 0; i < B; i++) { p += inc; if (p >= 1) p -= 1; L[i] += sin1(p) * (g0 + d * (i + 1)); } this.ph[k] = p; }
    if (P[9] && this.t < 0.012) for (let i = 0; i < B; i++) { this.t += 1 / SR; L[i] += noise() * P[9] * Math.exp(-this.t * 420); }
    for (let i = 0; i < B; i++) L[i] *= 0.28;
  }
}
class Noise extends Part {
  // type level rate tone wide
  constructor(n) { super(n, 0, 1); this.z = [new Float64Array(8), new Float64Array(8)]; this.g = 0; }
  start() { this.g = this.P[1]; this.z.forEach((z) => z.fill(0)); }
  side(D, z, how, rate, low) {
    for (let i = 0; i < B; i++) {
      const w = noise(); let s = w;
      if (how === 1) { z[0] = 0.99765 * z[0] + w * 0.099046; z[1] = 0.963 * z[1] + w * 0.2965164; z[2] = 0.57 * z[2] + w * 1.0526913; s = (z[0] + z[1] + z[2] + w * 0.1848) * 0.26; }
      else if (how === 2) { z[0] = z[0] * 0.995 + w * 0.09; s = z[0]; } else if (how === 3) { s = (w - z[0]) * 0.7; z[0] = w; }
      else if (how === 4) { s = rand() < rate / SR ? w * 1.6 : 0; } else if (how === 5) { z[1] += rate / SR; if (z[1] >= 1) { z[1] -= Math.floor(z[1]); z[0] = w; } s = z[0]; }
      else if (how === 6) { if (rand() < rate / SR) z[1] = 1; z[1] *= 0.994; s = w * z[1]; }
      z[3] += (s - z[3]) * low; D[i] = z[3];
    }
  }
  run() {
    const P = this.P, o = this.o, how = Math.round(P[0]), low = 1 - Math.exp((-TAU * Math.min(P[3], SR * 0.45)) / SR), g0 = this.g, d = (P[1] - g0) * IB, w = P[4]; this.g = P[1];
    this.side(o.L, this.z[0], how, P[2], low); if (w > 0.01) { o.two(); this.side(o.R, this.z[1], how, P[2], low); for (let i = 0; i < B; i++) { const a = o.L[i], b = o.R[i]; o.R[i] = a + (b - a) * w; } } else o.one();
    for (let i = 0; i < B; i++) { const g = g0 + d * (i + 1); o.L[i] *= g; if (o.R !== o.L) o.R[i] *= g; }
  }
}
/** Four points around a place in a recording, joined smoothly. */
const cubic = (D, x) => { const k = Math.floor(x), t = x - k, n = D.length, a = k > 0 && k <= n ? D[k - 1] : 0, b = k >= 0 && k < n ? D[k] : 0, c = k + 1 >= 0 && k + 1 < n ? D[k + 1] : 0, d = k + 2 >= 0 && k + 2 < n ? D[k + 2] : 0; return b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a))); };
const zoneFor = (set, v) => { if (!set) return null; const hit = set.zones.filter((z) => v.key >= z.lo && v.key <= z.hi && v.vel * 127 >= z.vl && v.vel * 127 <= z.vh); if (!hit.length) return set.zones.reduce((a, z) => (!a || Math.abs(z.root - v.key) < Math.abs(a.root - v.key) ? z : a), null); set.turn = ((set.turn ?? -1) + 1) % 997; return hit[set.turn % hit.length]; };
/** Plays recordings across the keys. */
class Sample extends Part {
  // semi fine level start loop back key vel
  constructor(n) { super(n, 0, 1); this.z = null; this.x = 0; this.g = 0; }
  start(v) { this.z = zoneFor(this.n.data[0], v); const z = this.z, P = this.P; this.g = P[2]; if (!z) return; const n = z.L.length; this.x = P[5] > 0.5 ? n - 2 - P[3] * n : P[3] * n; }
  run(v) {
    const P = this.P, o = this.o, z = this.z, L = o.L; if (!z) { L.fill(0); o.one(); return; } const two = z.R && z.R !== z.L; if (two) o.two(); else o.one(); const R = o.R, n = z.L.length, back = P[5] > 0.5, how = Math.round(P[4]), loop = !back && (how === 2 || (how === 0 && z.le > z.ls)), ls = z.le > z.ls ? z.ls : 0, le = z.le > z.ls ? z.le : n - 1;
    const by = 2 ** ((((P[6] > 0.5 ? v.note - z.root : 0) + P[0] + (P[1] + (z.tune ?? 0)) / 100)) / 12) * (z.rate / SR) * (back ? -1 : 1), g0 = this.g, g1 = P[2], d = (g1 - g0) * IB, own = (z.gain ?? 1) * (1 - P[7] + P[7] * v.vel); this.g = g1; let x = this.x;
    for (let i = 0; i < B; i++) { if (x < 0 || x >= n) { L[i] = 0; if (two) R[i] = 0; } else { const g = (g0 + d * (i + 1)) * own; L[i] = cubic(z.L, x) * g; if (two) R[i] = cubic(z.R, x) * g; } x += by; if (loop && x >= le) x -= le - ls; } this.x = x;
  }
}
/** Tiny pieces of a recording, thrown together again. */
class Grain extends Part {
  // pos spray size rate semi loose wide back level drift key
  constructor(n) { super(n, 0, 1); this.g = Array.from({ length: 24 }, () => ({ on: false, x: 0, by: 1, i: 0, n: 1, l: 1, r: 1 })); this.next = 0; this.go = 0; this.lev = 0; }
  start(v) { this.z = zoneFor(this.n.data[0], v); this.g.forEach((q) => { q.on = false; }); this.next = 0; this.go = 0; this.lev = this.P[8]; }
  run(v) {
    const P = this.P, o = this.o, z = this.z, L = o.L; o.two(); const R = o.R; L.fill(0); R.fill(0); if (!z) return; const n = z.L.length, long = Math.max(64, (P[2] / 1000) * SR); this.next -= B; this.go += P[9] * B * (z.rate / SR);
    while (this.next <= 0) { this.next += (SR / P[3]) * (0.6 + rand() * 0.8); const q = this.g.find((x) => !x.on); if (!q) break; const at = (((P[0] * n + this.go + (rand() - 0.5) * P[1] * n) % n) + n) % n, back = rand() < P[7], p = (rand() * 2 - 1) * P[6]; q.on = true; q.i = 0; q.n = long; q.by = 2 ** (((P[10] > 0.5 ? v.note - z.root : 0) + P[4] + Math.round((rand() * 2 - 1) * P[5] * 12)) / 12) * (z.rate / SR) * (back ? -1 : 1); q.x = clamp(at, 0, Math.max(0, n - 1)); q.l = Math.cos(((p + 1) * Math.PI) / 4) * 1.4142; q.r = Math.sin(((p + 1) * Math.PI) / 4) * 1.4142; }
    const g0 = this.lev, d = (P[8] - g0) * IB, own = (z.gain ?? 1) / Math.sqrt(Math.max(1, (P[3] * P[2]) / 1000)); this.lev = P[8];
    for (const q of this.g) { if (!q.on) continue; for (let i = 0; i < B; i++) { if (q.i >= q.n) { q.on = false; break; } const w = 0.5 - 0.5 * sin1(q.i / q.n + 0.25); let x = q.x % n; if (x < 0) x += n; const s = cubic(z.L, x) * w * own; L[i] += s * q.l; R[i] += (z.R && z.R !== z.L ? cubic(z.R, x) * w * own : s) * q.r; q.x += q.by; q.i++; } }
    for (let i = 0; i < B; i++) { const g = g0 + d * (i + 1); L[i] *= g; R[i] *= g; }
  }
}
/** A string: a short burst goes round and round and loses a little every time. */
class Str extends Part {
  // decay bright pick hard stiff hold body level semi fine
  constructor(n) { super(n, 1, 1); this.m = new Float32Array(8192); this.i = 0; this.z = new Float64Array(12); this.t = 0; }
  start(v) { this.m.fill(0); this.z.fill(0); this.t = 0; this.v = v.vel; this.per = SR / hzOf(v.note); this.g = this.P[7]; }
  run(v) {
    const P = this.P, L = this.o.L, z = this.z, m = this.m, per = clamp(SR / hzOf(v.note + P[8] + P[9] / 100), 8, 8000), br = clamp(P[1] * (0.55 + 0.45 * this.v) + (v.gate ? 0 : -0.25), 0.02, 1), d = (1 - br) ** 1.6 * 0.92, st = P[4] * 0.62, keep = 10 ** ((-3 * per) / SR / (v.gate ? P[0] : Math.min(P[0], 0.12 + P[0] * 0.05))), extra = this.ins[0] ? from(this, 0).L : null, w0 = TAU / per, len = clamp(per - Math.atan2(d * Math.sin(w0), 1 - d * Math.cos(w0)) / w0 - (st ? 2 * (1 - (2 * Math.atan2(-st * Math.sin(w0), 1 - st * Math.cos(w0))) / w0) : 0), 4, 8100), burst = per, pick = Math.max(1, Math.round(per * clamp(P[2], 0.02, 0.5))), hard = 1 - Math.exp(-TAU * (600 + (P[3] * (0.4 + 0.6 * this.v)) ** 2 * 15000) / SR), g0 = this.g, dg = (P[7] - g0) * IB; this.g = P[7]; let i0 = this.i;
    for (let i = 0; i < B; i++) {
      let e = 0; if (this.t < burst) { z[4] += (noise() - z[4]) * hard; e = z[4] * (0.5 + 0.7 * hard); } this.t++;
      if (P[5]) { z[5] += (noise() - z[5]) * hard * 0.5; e += z[5] * P[5] * (v.gate ? 0.12 : 0); } if (extra) e += extra[i];
      const x = i0 - len, k = Math.floor(x), f = x - k, y0 = m[k & 8191], y1 = m[(k + 1) & 8191]; let y = y0 + (y1 - y0) * f;
      if (st) { const a = -st, o1 = a * y + z[0] - a * z[1]; z[0] = y; z[1] = o1; const o2 = a * o1 + z[2] - a * z[3]; z[2] = o1; z[3] = o2; y = o2; }
      z[6] = y * (1 - d) + z[6] * d; y = z[6] * keep; z[7] += (y - z[7]) * 0.0006; y -= z[7]; m[i0 & 8191] = clamp(y + e, -4, 4);
      let s = m[i0 & 8191] - 0.86 * m[(i0 - pick) & 8191] * (this.t > pick ? 1 : 0); if (P[6]) { z[8] += 0.0165 * (s - z[8] * 0.12 - z[9]); z[9] += 0.0165 * z[8]; z[10] += 0.034 * (s - z[10] * 0.16 - z[11]); z[11] += 0.034 * z[10]; s += (z[8] * 1.1 + z[10] * 0.8) * P[6]; }
      L[i] = s * 0.8 * (g0 + dg * (i + 1)); i0++;
    } this.i = i0 & 0x3fffffff;
  }
}
/** What things ring like when they are struck: how far apart their tones are, how loud each is and how fast it dies. */
const BODIES = [
  [[1, 1, 1], [3.98, 0.32, 0.4], [9.6, 0.14, 0.18], [17, 0.05, 0.1]], // marimba
  [[1, 1, 1], [4, 0.28, 0.55], [10.1, 0.12, 0.3], [18.3, 0.05, 0.2]], // vibraphone
  [[1, 1, 1], [3, 0.5, 0.6], [6.1, 0.3, 0.4], [10.2, 0.16, 0.25]], // xylophone
  [[1, 1, 1], [2.756, 0.5, 0.7], [5.404, 0.34, 0.45], [8.933, 0.2, 0.3], [13.34, 0.1, 0.2]], // bar, glockenspiel
  [[0.5, 0.5, 1.6], [1, 1, 1], [1.19, 0.7, 0.8], [1.5, 0.45, 0.6], [2, 0.8, 0.7], [2.51, 0.3, 0.45], [2.66, 0.3, 0.42], [3.01, 0.35, 0.4], [4.17, 0.25, 0.3], [5.43, 0.16, 0.22], [6.8, 0.1, 0.16]], // church bell
  [[1, 0.6, 1.2], [2.76, 0.8, 1], [3.75, 1, 0.9], [4.9, 0.9, 0.8], [6.2, 0.7, 0.6], [7.6, 0.45, 0.45], [9.2, 0.3, 0.35]], // tubes
  [[1, 1, 1], [1.004, 0.8, 0.95], [2.71, 0.6, 0.7], [2.722, 0.5, 0.65], [5.15, 0.35, 0.45], [5.17, 0.3, 0.4], [8.43, 0.16, 0.3]], // bowl
  [[1, 1, 1], [2.32, 0.55, 0.7], [4.25, 0.42, 0.5], [6.63, 0.3, 0.36], [9.38, 0.2, 0.26], [12.1, 0.12, 0.2]], // glass
  [[1, 1, 1], [1.594, 0.6, 0.62], [2.136, 0.42, 0.5], [2.296, 0.34, 0.46], [2.653, 0.28, 0.4], [2.918, 0.24, 0.36], [3.156, 0.2, 0.32], [3.5, 0.17, 0.3], [4.06, 0.12, 0.25]], // skin
  [[1, 1, 1], [1.41, 0.8, 0.95], [1.78, 0.75, 0.9], [2.26, 0.7, 0.85], [2.87, 0.66, 0.8], [3.33, 0.6, 0.75], [4.12, 0.55, 0.7], [5.01, 0.5, 0.62], [6.4, 0.42, 0.55], [7.9, 0.34, 0.48], [9.7, 0.26, 0.4], [12.2, 0.2, 0.33]], // plate
  [[1, 1, 1], [2.92, 0.2, 0.35], [5.4, 0.28, 0.22], [6.27, 0.16, 0.18], [11.2, 0.08, 0.1]], // thumb piano
  [[1, 1, 1], [2.57, 0.55, 0.6], [4.97, 0.3, 0.4], [7.4, 0.16, 0.3]], // wood
];
/** Something that is struck and rings. */
class Bell extends Part {
  // body decay bright hard spread wide level semi ring
  constructor(n) { super(n, 1, 1); this.re = new Float64Array(24); this.im = new Float64Array(24); this.t = 0; }
  start(v) { this.re.fill(0); this.im.fill(0); this.t = 0; this.v = v.vel; this.g = this.P[6]; }
  run(v) {
    const P = this.P, o = this.o, L = o.L, X = (this.x ??= new Float32Array(B)), body = BODIES[clamp(Math.round(P[0]), 0, BODIES.length - 1)], f = hzOf(v.note + P[7]) / SR, hard = P[3] * (0.35 + 0.65 * this.v), w = Math.max(2, Math.round(SR * (0.00006 + (1 - hard) ** 2.2 * 0.0042))), extra = this.ins[0] ? from(this, 0).L : null; o.two(); const R = o.R; L.fill(0); R.fill(0);
    let any = !!extra; for (let i = 0; i < B; i++) { let e = 0; if (this.t < w) { e = (0.5 - 0.5 * sin1(this.t / w + 0.25)) * (2 / w) * (1 + noise() * 0.25 * hard); any = true; } this.t++; X[i] = e + (extra ? extra[i] : 0); }
    let all = 0; const tone = (m) => (m ? (0.12 + P[2] * 1.5) ** (Math.log2(Math.max(1, body[m][0])) * 0.7) : 1); for (let m = 0; m < body.length; m++) all += body[m][1] * tone(m); const g0 = this.g, dg = (P[6] - g0) * IB, even = 1.5 / (0.4 + 0.6 * all); this.g = P[6];
    for (let m = 0; m < body.length; m++) {
      const [q, g, long] = body[m], ratio = q * (1 + (q - 1) * (P[4] - 0.5) * 0.12), w0 = f * ratio; if (w0 > 0.45) continue; const T = P[1] * long * (v.gate ? 1 : 0.02 + 0.98 * P[8]) , r = 10 ** (-3 / (Math.max(0.01, T) * SR)), c = r * sin1(w0 + 0.25), s = r * sin1(w0), a = g * tone(m) * even, p = (m % 2 ? 1 : -1) * P[5] * Math.min(1, m * 0.4), gl = a * (1 - Math.max(0, p)), gr = a * (1 + Math.min(0, p)); let re = this.re[m], im = this.im[m]; if (!any && re * re + im * im < 1e-12) continue;
      for (let i = 0; i < B; i++) { const n = c * re - s * im + X[i]; im = s * re + c * im; re = n; L[i] += im * gl; R[i] += im * gr; } this.re[m] = re; this.im[m] = im;
    }
    for (let i = 0; i < B; i++) { const g = (g0 + dg * (i + 1)) * 0.5; L[i] *= g; R[i] *= g; }
  }
}

const VOWELS = [[800, 1150, 2900], [500, 1750, 2450], [320, 2250, 3000], [450, 800, 2830], [325, 700, 2530]];
/** Every filter in one: which, where, how sharp. */
class Filter extends Part {
  // type freq res drive key mix shape
  constructor(n) { super(n, 1, 1); this.s = [new Float64Array(12), new Float64Array(12)]; this.m = null; this.g = 0; this.k = 0; this.fresh = true; this.i = 0; }
  start() { this.s.forEach((s) => s.fill(0)); this.fresh = true; this.m?.forEach((m) => m.fill(0)); }
  run(v) {
    const P = this.P, x = from(this, 0), o = this.o, type = Math.round(P[0]), two = x.R !== x.L, fc = clamp(P[1] * (P[4] ? 2 ** (((v.note - 60) / 12) * P[4]) : 1), 12, SR * 0.47), res = clamp(P[2], 0, 1), mix = P[5], hot = 1 + P[3] * P[3] * 11, cool = 1 / Math.sqrt(hot); if (two) o.two(); else o.one();
    const g1 = Math.tan((Math.PI * fc) / SR), k1 = type === 8 ? res * 4.15 : 2 * (1 - res) ** 1.6 + 0.03, g0 = this.fresh ? g1 : this.g, k0 = this.fresh ? k1 : this.k; this.g = g1; this.k = k1; this.fresh = false;
    for (let c = 0; c < (two ? 2 : 1); c++) {
      const I = c ? x.R : x.L, O = c ? o.R : o.L, s = this.s[c], dg = (g1 - g0) * IB, dk = (k1 - k0) * IB; let g = g0, k = k0;
      if (type <= 7) {
        const twice = type === 1 || type === 3 || type === 5;
        for (let i = 0; i < B; i++) {
          g += dg; k += dk; const a1 = 1 / (1 + g * (g + k)), dry = I[i]; let u = hot > 1 ? soft(dry * hot) * cool : dry, y = 0;
          for (let q = 0; q < (twice ? 2 : 1); q++) { const h = q * 2, kk = q ? Math.max(k, 0.9) : k, aa = q ? 1 / (1 + g * (g + kk)) : a1, v3 = u - s[h + 1], b = aa * (s[h] + g * v3), l = s[h + 1] + g * b; s[h] = 2 * b - s[h]; s[h + 1] = 2 * l - s[h + 1]; if (s[h] > 6) s[h] = 6; else if (s[h] < -6) s[h] = -6; y = type < 2 ? l : type < 4 ? u - kk * b - l : type < 6 ? b * kk : type === 6 ? u - kk * b : u - kk * b - 2 * l; u = y; }
          O[i] = dry + (y - dry) * mix;
        }
      } else if (type === 8) {
        for (let i = 0; i < B; i++) { g += dg; k += dk; const G = g / (1 + g), dry = I[i], S = (G * G * G * s[0] + G * G * s[1] + G * s[2] + s[3]) / (1 + g); let u = (dry * hot * (1 + k * 0.32) - k * S) / (1 + k * G * G * G * G); u = soft(u * 0.8) * 1.25; for (let q = 0; q < 4; q++) { const w = (u - s[q]) * G, y = w + s[q]; s[q] = y + w; u = y; } O[i] = dry + (u * cool - dry) * mix; }
      } else if (type === 9 || type === 10) {
        const M = (this.m ??= [new Float32Array(4096), new Float32Array(4096)])[c], len = clamp(SR / fc, 2, 4000), back = 0.4 + res * 0.592, sign = type === 9 ? 1 : -1, damp = 1 - P[6] * 0.9; let n = this.i;
        for (let i = 0; i < B; i++) { const dry = I[i], at = n - len, q = Math.floor(at), f = at - q, y = M[q & 4095] + (M[(q + 1) & 4095] - M[q & 4095]) * f; s[0] += (y - s[0]) * damp; const w = soft((dry * hot * cool + s[0] * back * sign) * 0.7) / 0.7; M[n & 4095] = w; n++; O[i] = dry + (w * (1 - back * 0.55) - dry) * mix; } if (c === (two ? 1 : 0)) this.i = n & 0x3fffffff;
      } else if (type === 11) {
        const p = clamp(P[6], 0, 1) * 4, a = Math.min(3, Math.floor(p)), t = p - a, by = 2 ** (Math.log2(fc / 1000) * 0.5), Q = 6 + res * 26; const co = this.co ??= new Float64Array(6); for (let q = 0; q < 3; q++) { const f = Math.min((VOWELS[a][q] + (VOWELS[a + 1][q] - VOWELS[a][q]) * t) * by, SR * 0.4); co[q] = Math.tan((Math.PI * f) / SR); }
        for (let i = 0; i < B; i++) { const dry = I[i], u = hot > 1 ? soft(dry * hot) * cool : dry; let y = 0; for (let q = 0; q < 3; q++) { const h = q * 2, gg = co[q], kk = 1 / Q, v3 = u - s[h + 1], b = (s[h] + gg * v3) / (1 + gg * (gg + kk)), l = s[h + 1] + gg * b; s[h] = 2 * b - s[h]; s[h + 1] = 2 * l - s[h + 1]; y += b * [1.1, 0.75, 0.42][q] * kk * 5; } O[i] = dry + (y - dry) * mix; }
      } else { for (let i = 0; i < B; i++) { g += dg; const dry = I[i]; let u = dry + soft(s[8]) * res * 0.94; const a = (g - 1) / (g + 1); for (let q = 0; q < 6; q++) { const y = a * u + s[q]; s[q] = u - a * y; u = y; } s[8] = u; O[i] = dry + ((dry + u) * 0.6 - dry) * mix; } }
    }
  }
}
const fold = (x) => { const q = x * 0.25 + 0.25; return 4 * Math.abs(q - Math.floor(q) - 0.5) - 1; };
/** Bends a sound out of shape. Works at twice the speed, so that less of it falls back as whistles. */
class Shape extends Part {
  // type drive bias out mix
  constructor(n) { super(n, 1, 1); this.z = new Float64Array(6); this.d = 1; this.fresh = true; }
  start() { this.z.fill(0); this.fresh = true; }
  one(how, x) { switch (how) { case 0: return soft(x); case 1: return x > 0 ? 1 - Math.exp(-x) : -soft(-x * 0.8) * 0.9; case 2: return clamp(x, -1, 1); case 3: return -fold(x); case 4: return sin1(x * 0.25); case 5: return Math.abs(soft(x)) * 2 - 1 + (x === 0 ? 1 : 0); case 6: { const q = 1 / (1 + Math.abs(x)); return x * q * 1.3; } default: return Math.round(soft(x) * 7) / 7; } }
  run() {
    const P = this.P, x = from(this, 0), o = this.o, two = x.R !== x.L, how = Math.round(P[0]), d1 = amp(P[1]), d0 = this.fresh ? d1 : this.d, bias = P[2], out = amp(P[3]), mix = P[4], dc = this.one(how, bias); this.d = d1; this.fresh = false; if (two) o.two(); else o.one();
    for (let c = 0; c < (two ? 2 : 1); c++) { const I = c ? x.R : x.L, O = c ? o.R : o.L, z = this.z, h = c * 3; for (let i = 0; i < B; i++) { const g = d0 + (d1 - d0) * (i + 1) * IB, w = I[i] * g + bias, mid = (z[h] + w) * 0.5, a = this.one(how, mid), b = this.one(how, w), y = (z[h + 1] * 0.25 + a * 0.5 + b * 0.25 - dc) * out; z[h] = w; z[h + 1] = b; O[i] = I[i] + (y - I[i]) * mix; } }
  }
}
class Crush extends Part {
  // bits rate mix
  constructor(n) { super(n, 1, 1); this.z = new Float64Array(3); }
  run() { const P = this.P, x = from(this, 0), o = this.o, two = x.R !== x.L, q = 2 ** (P[0] - 1), by = Math.min(1, P[1] / SR), m = P[2], z = this.z; if (two) o.two(); else o.one(); for (let i = 0; i < B; i++) { z[2] += by; if (z[2] >= 1) { z[2] -= 1; z[0] = Math.round(x.L[i] * q) / q; z[1] = two ? Math.round(x.R[i] * q) / q : 0; } o.L[i] = x.L[i] + (z[0] - x.L[i]) * m; if (two) o.R[i] = x.R[i] + (z[1] - x.R[i]) * m; } }
}
/** Level and side. The level is what envelopes usually move. */
class Amp extends Part {
  // gain pan wide
  constructor(n) { super(n, 1, 1); this.l = 0; this.r = 0; this.w = 1; this.first = true; }
  start() { this.first = true; }
  run() {
    const P = this.P, x = from(this, 0), o = this.o, g = P[0], p = P[1], l = g * Math.min(1, 1 - p), r = g * Math.min(1, 1 + p), w = P[2]; if (this.first) { this.first = false; this.w = w; if (this.n.moved[0]) { this.l = this.r = 0; } else { this.l = l; this.r = r; } }
    const two = x.R !== x.L || Math.abs(p) > 1e-4 || this.l !== this.r; if (two) o.two(); else o.one(); const dl = (l - this.l) * IB, dr = (r - this.r) * IB, dw = (w - this.w) * IB;
    for (let i = 0; i < B; i++) { let a = x.L[i], b = x.R[i]; if (two) { const q = this.w + dw * (i + 1); if (q !== 1) { const m = (a + b) * 0.5, s = (a - b) * 0.5 * q; a = m + s; b = m - s; } o.R[i] = b * (this.r + dr * (i + 1)); } o.L[i] = a * (this.l + dl * (i + 1)); }
    this.l = l; this.r = r; this.w = w;
  }
}
class Mix extends Part {
  // a b c d
  constructor(n) { super(n, 4, 1); this.g = Float64Array.from([n.raw[0], n.raw[1], n.raw[2], n.raw[3]]); }
  run() { const o = this.o; let two = false; const l = []; for (let k = 0; k < 4; k++) { const x = this.ins[k] ? from(this, k) : null; l.push(x); if (x && x.R !== x.L) two = true; } if (two) o.two(); else o.one(); o.L.fill(0); if (two) o.R.fill(0); l.forEach((x, k) => { const g0 = this.g[k], d = (this.P[k] - g0) * IB; this.g[k] = this.P[k]; if (x) for (let i = 0; i < B; i++) { const g = g0 + d * (i + 1); o.L[i] += x.L[i] * g; if (two) o.R[i] += x.R[i] * g; } }); }
}
/** Two sounds, each turned up and down by the other. */
class Ring extends Part {
  // mix
  constructor(n) { super(n, 2, 1); }
  run() { const x = from(this, 0), y = from(this, 1), o = this.o, two = x.R !== x.L || y.R !== y.L, m = this.P[0]; if (two) o.two(); else o.one(); for (let i = 0; i < B; i++) { o.L[i] = x.L[i] * (1 - m + y.L[i] * m); if (two) o.R[i] = x.R[i] * (1 - m + y.R[i] * m); } }
}

/* ---------- Movements ---------- */
/** What is plugged into a socket for movements. */
const level = (s) => { let v = 0; for (const w of s.w) v += (w.o.move ? w.o.v : w.o.L[B - 1]) * s.a[w.i]; return v; };
const bow = (x, c) => (Math.abs(c) < 0.05 ? x : (1 - Math.exp(-c * x)) / (1 - Math.exp(-c)));
class Env extends Part {
  // delay a hold d s r curve amount
  constructor(n) { super(n, 1, 1); this.o.move = true; this.t = 0; this.on = true; this.v = 0; this.rel = 0; this.done = false; }
  start(v, soft) { this.t = 0; this.on = true; this.low = soft ? this.v : 0; this.v = this.low; this.done = false; this.o.v = this.o.was = this.v * this.P[7]; }
  stop() { if (this.on) { this.on = false; this.t = 0; this.rel = this.v; } }
  /** Something else can press and let go of it. */
  run() {
    if (this.ins[0]) { const on = level(this.ins[0]) > 0.5; if (on !== this.on || this.idle === undefined) { if (on) this.start(null, true); else if (this.idle === undefined) { this.on = false; this.rel = 0; this.t = 1e3; } else this.stop(); this.idle = false; } }
    const P = this.P, o = this.o, c = 0.4 + P[6] * 6, t = (this.t += BT); o.was = o.v;
    if (this.on) { let x = t - P[0]; if (x <= 0) this.v = this.low; else if (x < P[1]) this.v = this.low + (1 - this.low) * bow(x / P[1], c * 0.35); else if ((x -= P[1]) < P[2]) this.v = 1; else if ((x -= P[2]) < P[3]) this.v = 1 + (P[4] - 1) * bow(x / P[3], c); else { this.v = P[4]; this.done = P[4] < 1e-4; } }
    else if (t < P[5]) this.v = this.rel * (1 - bow(t / P[5], c)); else { this.v = 0; this.done = true; }
    o.v = this.v * P[7];
  }
}
class Lfo extends Part {
  // shape rate sync phase fade mode way amount
  constructor(n) { super(n, 1, 1); this.o.move = true; this.x = 0; this.age = 0; this.n0 = 0; }
  start(v) { this.age = 0; if (Math.round(this.P[5]) > 0) this.x = 0; else this.x = v.free * this.P[1]; this.s = v.dice(99) * 9999; this.first = true; }
  run(v, e) {
    const P = this.P, o = this.o, beat = BEATS[Math.round(P[2])], mode = Math.round(P[5]), how = Math.round(P[0]); o.was = o.v; this.age += BT; if (this.ins[0]) { const on = level(this.ins[0]) > 0.5; if (on && !this.hot) { this.x = 0; this.age = 0; } this.hot = on; }
    if (beat && !mode && !this.ins[0]) this.x = e.beatAt() / beat; else this.x += beat ? (BT * e.bpm) / 60 / beat : BT * P[1]; if (mode === 2 && this.x > 1) this.x = 0.999999;
    const y = this.x + P[3], n = Math.floor(y), p = y - n; let s = 0;
    switch (how) { case 0: s = sin1(p); break; case 1: s = p < 0.25 ? p * 4 : p < 0.75 ? 2 - p * 4 : p * 4 - 4; break; case 2: s = p * 2 - 1; break; case 3: s = 1 - p * 2; break; case 4: s = p < 0.5 ? 1 : -1; break; case 5: s = dice(n + (this.s ?? 0)) * 2 - 1; break; case 6: { const a = dice(n + (this.s ?? 0)), b = dice(n + 1 + (this.s ?? 0)), q = p * p * (3 - 2 * p); s = (a + (b - a) * q) * 2 - 1; break; } default: { const D = this.n.data[0]; if (D) { const x = p * (D.length - 1), k = Math.floor(x); s = D[k] + ((D[k + 1] ?? D[k]) - D[k]) * (x - k); } } }
    if (P[6] > 0.5) s = s * 0.5 + 0.5; if (P[4] > 0 && this.age < P[4]) s *= this.age / P[4]; o.v = s * P[7]; if (this.first) { o.was = o.v; this.first = false; }
  }
}
/** A row of levels, one after another. */
class Steps extends Part {
  // rate(sync) count glide amount way
  constructor(n) { super(n, 0, 1); this.o.move = true; this.v = 0; this.x = 0; }
  start(v) { this.x = 0; this.first = true; }
  run(v, e) { const P = this.P, o = this.o, D = this.n.data[0], len = BEATS[Math.round(P[0]) + 1] || 0.25, n = clamp(Math.round(P[1]), 1, 32); o.was = o.v; let at; if (P[4] > 0.5) { at = this.x / len; this.x += (BT * e.bpm) / 60; } else at = e.beatAt() / len; const k = ((Math.floor(at) % n) + n) % n, want = D ? D[k] ?? 0 : 0; if (this.first) { this.v = want; this.first = false; } this.v += (want - this.v) * (P[2] > 0 ? 1 - Math.exp((-BT * 5) / (P[2] * (len * 60) / e.bpm + 1e-4)) : 1); o.v = this.v * P[3]; }
}
/** What is known about the note itself. */
class Note extends Part { constructor(n) { super(n, 0, 6); this.outs.forEach((o) => { o.move = true; }); } run(v, e) { const s = this.outs, put = (i, x) => { s[i].was = s[i].v; s[i].v = x; }; if (v.none) { put(3, 0); put(4, e.wheel); put(5, e.press); return; } put(0, (v.note - 60) / 60); put(1, v.vel); put(2, v.gate ? 1 : 0); put(3, v.dice(7) * 2 - 1); put(4, e.wheel); put(5, e.press); if (v.born) for (const o of s) o.was = o.v; } }
/** A knob on the front. */
class Macro extends Part { constructor(n) { super(n, 0, 1); this.o.move = true; } run() { const o = this.o; o.was = o.v; o.v = this.P[0]; } }
/** Reckons with movements. */
class Sum extends Part {
  // how a b slow
  constructor(n) { super(n, 2, 1); this.o.move = true; this.y = 0; this.first = true; }
  start() { this.first = true; }
  val(i) { return (this.ins[i] ? level(this.ins[i]) : 0) + (i ? this.P[2] : 0); }
  run() { const P = this.P, o = this.o, a = this.val(0), b = this.val(1); let y; switch (Math.round(P[0])) { case 0: y = a + b; break; case 1: y = a * b; break; case 2: y = a * P[1] + b; break; case 3: y = Math.min(a, b); break; case 4: y = Math.max(a, b); break; case 5: y = Math.abs(a); break; case 6: y = 1 - a; break; case 7: y = Math.sign(a) * Math.abs(a) ** Math.max(0.05, 2 ** (b * 3)); break; case 8: { const q = Math.max(1, Math.round(Math.abs(b) * 24)); y = Math.round(a * q) / q; break; } default: y = a > b ? 1 : 0; } if (!Number.isFinite(y)) y = 0; if (this.first) { this.y = y; this.first = false; } this.y += (y - this.y) * (P[3] > 0 ? 1 - Math.exp(-BT / P[3]) : 1); o.was = o.v; o.v = clamp(this.y, -8, 8); }
}
/** Follows how loud something is. */
class Follow extends Part {
  // attack release gain
  constructor(n) { super(n, 1, 1); this.o.move = true; this.e = 0; }
  run() { const P = this.P, x = from(this, 0), at = 1 - Math.exp(-1000 / (P[0] * SR)), re = 1 - Math.exp(-1000 / (P[1] * SR)); let e = this.e; for (let i = 0; i < B; i++) { const a = Math.max(Math.abs(x.L[i]), Math.abs(x.R[i])); e += (a - e) * (a > e ? at : re); } this.e = e; this.o.was = this.o.v; this.o.v = Math.min(1, e * amp(P[2])); }
}

/* ---------- Effects that are there once for all notes ---------- */
class Mem { constructor(bits) { this.d = new Float32Array(1 << bits); this.m = (1 << bits) - 1; this.i = 0; } put(v) { this.d[this.i = (this.i + 1) & this.m] = v; } at(n) { const x = this.i - n + this.m + 1, k = Math.floor(x), t = x - k, a = this.d[k & this.m]; return a + (this.d[(k + 1) & this.m] - a) * t; } }
class Delay extends Part {
  // time sync back ping low high wow mix
  constructor(n) { super(n, 1, 1); this.l = new Mem(18); this.r = new Mem(18); this.z = new Float64Array(8); this.t = 0; this.w = 0; }
  run(v, e) {
    const P = this.P, x = from(this, 0), o = this.o, beat = BEATS[Math.round(P[1])], want = clamp((beat ? (beat * 60) / e.bpm : P[0] / 1000) * SR, 16, 262000), z = this.z, hp = 1 - Math.exp((-TAU * P[4]) / SR), lp = 1 - Math.exp((-TAU * Math.min(P[5], SR * 0.45)) / SR), back = P[2], ping = P[3], m = P[7]; o.two(); if (!this.t) this.t = want;
    for (let i = 0; i < B; i++) { this.t += (want - this.t) * 0.0004; this.w += 0.7 / SR; const t = this.t * (1 + P[6] * 0.004 * sin1(this.w)), a = this.l.at(t), b = this.r.at(t), xl = x.L[i], xr = x.R[i], mid = (xl + xr) * 0.5; let il = xl + (mid - xl) * ping + (a + (b - a) * ping) * back, ir = xr * (1 - ping) + (b + (a - b) * ping) * back; z[0] += (il - z[0]) * lp; z[1] += (ir - z[1]) * lp; z[2] += (z[0] - z[2]) * hp; z[3] += (z[1] - z[3]) * hp; il = z[0] - z[2]; ir = z[1] - z[3]; this.l.put(soft(il * 0.7) / 0.7); this.r.put(soft(ir * 0.7) / 0.7); o.L[i] = xl * (1 - m * 0.5) + a * m; o.R[i] = xr * (1 - m * 0.5) + b * m; }
  }
}
class Chorus extends Part {
  // rate depth time back wide mix
  constructor(n) { super(n, 1, 1); this.l = new Mem(13); this.r = new Mem(13); this.p = 0; this.fl = 0; this.fr = 0; }
  run() { const P = this.P, x = from(this, 0), o = this.o, T = (P[2] / 1000) * SR, D = T * P[1] * 0.85, m = P[5], w = P[4], back = P[3]; o.two(); for (let i = 0; i < B; i++) { this.p += P[0] / SR; if (this.p > 1) this.p -= 1; this.l.put(x.L[i] + this.fl * back); this.r.put(x.R[i] + this.fr * back); const q = this.p, a = this.l.at(T + D * sin1(q) + 2), b = this.r.at(T + D * sin1(q + 0.5) + 2), c = this.l.at(T * 1.4 + D * sin1(q * 1 + 0.31) + 2), d = this.r.at(T * 1.4 + D * sin1(q + 0.79) + 2); this.fl = soft(a); this.fr = soft(b); const yl = (a + c * 0.7) * 0.72, yr = (b + d * 0.7) * 0.72, mid = (yl + yr) / 2; o.L[i] = x.L[i] * (1 - m * 0.5) + (mid + (yl - mid) * w) * m; o.R[i] = x.R[i] * (1 - m * 0.5) + (mid + (yr - mid) * w) * m; } }
}
class Phaser extends Part {
  // rate depth freq back wide mix
  constructor(n) { super(n, 1, 1); this.s = [new Float64Array(9), new Float64Array(9)]; this.p = 0; }
  run() { const P = this.P, x = from(this, 0), o = this.o, m = P[5]; o.two(); this.p += P[0] * BT; if (this.p > 1) this.p -= 1; for (let c = 0; c < 2; c++) { const I = c ? x.R : x.L, O = c ? o.R : o.L, s = this.s[c], f = clamp(P[2] * 2 ** (P[1] * sin1(this.p + c * P[4] * 0.25)), 30, SR * 0.4), g = Math.tan((Math.PI * f) / SR), a = (g - 1) / (g + 1); for (let i = 0; i < B; i++) { let u = I[i] + s[8] * P[3]; for (let q = 0; q < 6; q++) { const y = a * u + s[q]; s[q] = u - a * y; u = y; } s[8] = soft(u); O[i] = I[i] * (1 - m) + (I[i] + u) * 0.6 * m; } } }
}
const LINES = [1423, 1777, 1949, 2281, 2609, 2903, 3259, 3593], THROUGH = [[142, 379], [107, 277]];
/** A room: eight long ways round that feed each other, behind a few short ones that smear the start. */
class Reverb extends Part {
  // decay size damp low pre wide mix
  constructor(n) { super(n, 1, 1); this.m = LINES.map(() => new Mem(14)); this.a = [0, 1, 2, 3].map(() => new Mem(12)); this.pre = [new Mem(15), new Mem(15)]; this.z = new Float64Array(8); this.y = new Float64Array(8); this.h = new Float64Array(4); this.p = 0; }
  run() {
    const P = this.P, x = from(this, 0), o = this.o, by = (0.35 + P[1] * 1.9) * (SR / 48000), damp = 1 - Math.exp((-TAU * (900 + (1 - P[2]) ** 2 * 15000)) / SR), hp = 1 - Math.exp((-TAU * P[3]) / SR), pre = Math.min(32000, (P[4] / 1000) * SR + 1), m = P[6], w = P[5], y = this.y, z = this.z, h = this.h; o.two(); const g = (this.g ??= new Float64Array(8)), t = (this.t ??= new Float64Array(8)); this.p += BT * 0.31; for (let k = 0; k < 8; k++) { t[k] = LINES[k] * by; g[k] = 10 ** ((-3 * t[k]) / SR / P[0]); t[k] += sin1(this.p + k / 8) * 5; }
    for (let i = 0; i < B; i++) {
      this.pre[0].put(x.L[i]); this.pre[1].put(x.R[i]); let a = this.pre[0].at(pre), b = this.pre[1].at(pre); h[0] += (a - h[0]) * hp; h[1] += (b - h[1]) * hp; a -= h[0]; b -= h[1];
      for (let k = 0; k < 2; k++) { const A = this.a[k * 2], C = this.a[k * 2 + 1], ua = A.at(THROUGH[0][k] * by + 1), ub = C.at(THROUGH[1][k] * by + 1), va = a - ua * 0.62, vb = b - ub * 0.62; A.put(va); C.put(vb); a = ua + va * 0.62; b = ub + vb * 0.62; }
      let s = 0; for (let k = 0; k < 8; k++) { const u = this.m[k].at(t[k]); z[k] += (u - z[k]) * damp; y[k] = z[k] * g[k]; s += y[k]; } s *= 0.25; for (let k = 0; k < 8; k++) this.m[k].put((k % 2 ? b : a) * 0.5 + y[k] - s);
      const l = (y[0] - y[2] + y[4] - y[6]) * 0.62, r = (y[1] - y[3] + y[5] - y[7]) * 0.62, mid = (l + r) / 2; o.L[i] = x.L[i] * (1 - m * 0.6) + (mid + (l - mid) * w) * m * 1.3; o.R[i] = x.R[i] * (1 - m * 0.6) + (mid + (r - mid) * w) * m * 1.3;
    }
  }
}
/** Three bands to colour a sound with. */
class Eq extends Part {
  // low lowf mid midf q high highf
  constructor(n) { super(n, 1, 1); this.z = [new Float64Array(6), new Float64Array(6)]; this.c = new Float64Array(15); this.sig = ''; }
  run() {
    const P = this.P, x = from(this, 0), o = this.o, two = x.R !== x.L, c = this.c; if (two) o.two(); else o.one(); const sig = P.join(); if (sig !== this.sig) { this.sig = sig;
      const put = (i, b0, b1, b2, a0, a1, a2) => { c[i] = b0 / a0; c[i + 1] = b1 / a0; c[i + 2] = b2 / a0; c[i + 3] = a1 / a0; c[i + 4] = a2 / a0; }, shelf = (i, g, f, up) => { const A = 10 ** (g / 40), w = (TAU * Math.min(f, SR * 0.45)) / SR, C = Math.cos(w), S = (Math.sin(w) / 2) * Math.SQRT2, q = 2 * Math.sqrt(A) * S, u = up ? -1 : 1; put(i, A * (A + 1 - u * (A - 1) * C + q), 2 * u * A * (A - 1 - u * (A + 1) * C), A * (A + 1 - u * (A - 1) * C - q), A + 1 + u * (A - 1) * C + q, -2 * u * (A - 1 + u * (A + 1) * C), A + 1 + u * (A - 1) * C - q); };
      shelf(0, P[0], P[1], false); { const A = 10 ** (P[2] / 40), w = (TAU * Math.min(P[3], SR * 0.45)) / SR, C = Math.cos(w), al = Math.sin(w) / (2 * P[4]); put(5, 1 + al * A, -2 * C, 1 - al * A, 1 + al / A, -2 * C, 1 - al / A); } shelf(10, P[5], P[6], true); }
    for (let s = 0; s < (two ? 2 : 1); s++) { const I = s ? x.R : x.L, O = s ? o.R : o.L, z = this.z[s]; for (let i = 0; i < B; i++) { let u = I[i]; for (let k = 0; k < 3; k++) { const j = k * 5, h = k * 2, y = c[j] * u + z[h]; z[h] = c[j + 1] * u - c[j + 3] * y + z[h + 1]; z[h + 1] = c[j + 2] * u - c[j + 4] * y; u = y; } O[i] = u; } }
  }
}
/** Evens out loud and quiet. What is plugged into the second socket can do the pushing. */
class Comp extends Part {
  // threshold ratio attack release makeup mix
  constructor(n) { super(n, 2, 1); this.g = 0; }
  run() { const P = this.P, x = from(this, 0), k = this.ins[1] ? from(this, 1) : x, o = this.o, two = x.R !== x.L, s = 1 / P[1] - 1, at = Math.exp(-1000 / (P[2] * SR)), re = Math.exp(-1000 / (P[3] * SR)), up = P[4], m = P[5]; if (two) o.two(); else o.one(); let pk = 0; for (let i = 0; i < B; i++) pk = Math.max(pk, Math.abs(k.L[i]), Math.abs(k.R[i])); const over = db(pk) - P[0], want = over > 3 ? over * s : over > -3 ? (s * (over + 3) ** 2) / 12 : 0; let g = this.g; const c = want < g ? at ** B : re ** B, a = amp(g + up); g = want + (g - want) * c; this.g = g; const d = (amp(g + up) - a) * IB; for (let i = 0; i < B; i++) { const q = 1 - m + (a + d * (i + 1)) * m; o.L[i] = x.L[i] * q; if (two) o.R[i] = x.R[i] * q; } }
}
const LEAN = 1 - Math.exp((-2 * Math.PI * 4) / sampleRate);
class In extends Part { constructor(n) { super(n, 0, 1); } run(v, e) { const o = this.o, [L, R] = e.input; o.two(); if (!L) { o.L.fill(0); o.R.fill(0); return; } for (let i = 0; i < B; i++) { o.L[i] = L[e.at + i]; o.R[i] = (R ?? L)[e.at + i]; } } }
/** The way out. What leans to one side is brought back to the middle there. */
class End extends Part { constructor(n) { super(n, 1, 1); this.g = n.raw[0]; this.dl = 0; this.dr = 0; } run() { const x = from(this, 0), o = this.o, g0 = this.g, d = (this.P[0] - g0) * IB; this.g = this.P[0]; o.two(); let a = this.dl, b = this.dr; for (let i = 0; i < B; i++) { const g = g0 + d * (i + 1), l = x.L[i], r = x.R[i]; a += (l - a) * LEAN; b += (r - b) * LEAN; o.L[i] = (l - a) * g; o.R[i] = (r - b) * g; } this.dl = Math.abs(a) < 1e-12 ? 0 : a; this.dr = Math.abs(b) < 1e-12 ? 0 : b; } }

const PARTS = { wave: Wave, op: Op, bars: Bars, noise: Noise, sample: Sample, grain: Grain, string: Str, bell: Bell, filter: Filter, shape: Shape, crush: Crush, amp: Amp, mix: Mix, ring: Ring, env: Env, lfo: Lfo, steps: Steps, note: Note, macro: Macro, sum: Sum, follow: Follow, delay: Delay, chorus: Chorus, phaser: Phaser, reverb: Reverb, eq: Eq, comp: Comp, in: In, out: End };

/** Stands in for a note where there is none. */
const NOBODY = { note: 60, key: 60, vel: 1, gate: true, free: 0, none: true, dice: (i) => dice(i + 5) };

/* ---------- Graphs ---------- */
/** One set of running parts, joined the way the page worked out. `reach` finds what lies outside of it. */
function build(sound, order, amounts, reach) {
  const made = new Map(); for (const i of order) { const n = sound.nodes[i]; made.set(i, new PARTS[n.k](n)); }
  for (const i of order) {
    const p = made.get(i), n = sound.nodes[i], ports = p.ins.map(() => []); p.mods = [];
    for (const w of n.wires) { const o = made.get(w.a)?.outs[w.o] ?? reach?.(w.a, w.o); if (!o) continue; if (w.p < 0) ports[-1 - w.p].push({ o, i: w.i }); else { let m = p.mods.find((x) => x.p === w.p); if (!m) p.mods.push((m = { p: w.p, l: [] })); m.l.push({ o, i: w.i }); } }
    ports.forEach((l, k) => { p.ins[k] = l.length ? new Socket(l, amounts) : null; }); n.moved ??= []; for (const m of p.mods) n.moved[m.p] = true;
  }
  const list = order.map((i) => made.get(i)); return { list, made };
}
/** Brings the knobs of a part to where they are now: turned by hand, then moved by whatever is plugged into them. */
function turn(p, amounts) {
  const n = p.n, P = p.P; if (p.seen !== n.seen) { P.set(n.raw); p.seen = n.seen; }
  for (const m of p.mods) { const k = m.p, s = k * 4; let x = n.norm[k]; for (const w of m.l) x += (w.o.move ? w.o.v : w.o.L[B - 1]) * amounts[w.i]; x = x < 0 ? 0 : x > 1 ? 1 : x; const lo = n.spec[s], hi = n.spec[s + 1]; let v = n.spec[s + 2] ? lo * (hi / lo) ** x : lo + (hi - lo) * x; if (n.spec[s + 3]) v = Math.round(v); P[k] = v; }
}
const down = (spec, k, x) => { const s = k * 4, lo = spec[s], hi = spec[s + 1], v = spec[s + 2] ? lo * (hi / lo) ** x : lo + (hi - lo) * x; return spec[s + 3] ? Math.round(v) : v; }, up = (spec, k, v) => { const s = k * 4, lo = spec[s], hi = spec[s + 1]; return hi === lo ? 0 : clamp(spec[s + 2] ? Math.log(Math.max(v, lo) / lo) / Math.log(hi / lo) : (v - lo) / (hi - lo), 0, 1); };

/** One note at work. */
class Voice {
  constructor(prog, part, eng) { this.part = part; this.eng = eng; const { list, made } = build(prog.sound, prog.sound.parts[part].order, prog.amounts, (a, o) => prog.pre.made.get(a)?.outs[o]); this.list = list; this.made = made; this.sends = prog.buses.filter((b) => made.has(b.a)).map((b) => ({ o: made.get(b.a).outs[b.o], to: b.to })); this.on = false; this.seed = 1; this.envs = list.filter((p) => p instanceof Env); }
  dice(i) { return dice(this.seed * 31 + i); }
  start(ev, soft) {
    if (!soft) { this.seed = Math.round(ev.p * 131 + ev.n * 7) + 1; this.free = this.eng.now; } this.on = true; this.gate = true; this.ev = ev; this.key = Math.round(ev.p); this.goal = ev.p; if (!soft) this.vel = ev.v; this.gain = ev.g; this.end = ev.t + ev.d; this.quiet = 0; this.age = 0; this.fade = 1; this.dying = false; this.slide = null; if (!soft) this.born = true;
    if (this.at === undefined || !this.eng.ctl.glide) this.at = ev.p; if (!soft && this.eng.ctl.glide && this.eng.lastNote !== undefined && !this.eng.ctl.mono) this.at = this.eng.lastNote; this.note = this.at + this.eng.shift(); this.eng.lastNote = ev.p;
    if (!soft) for (const p of this.list) { turn(p, this.eng.prog.amounts); p.start(this, false); }
  }
  stop() { if (!this.gate) return; this.gate = false; for (const p of this.list) p.stop(this); }
  /** Gone within a few milliseconds. */
  kill() { this.dying = true; this.gate = false; }
  run() {
    const e = this.eng, gl = e.ctl.glide, sl = this.slide; if (sl) { const x = Math.min(1, (e.now - sl.t) / sl.d); this.at = sl.from + (sl.to - sl.from) * x; if (x >= 1) this.slide = null; } else if (gl && this.at !== this.goal) { const d = this.goal - this.at; this.at = Math.abs(d) < 0.01 ? this.goal : this.at + d * (1 - Math.exp((-BT * 5) / gl)); } else this.at = this.goal; this.note = this.at + e.shift(); this.age += BT;
    const A = e.prog.amounts; for (const p of this.list) { turn(p, A); p.run(this, e); } this.born = false;
    const f0 = this.fade, f1 = this.dying ? Math.max(0, f0 - 0.2) : 1, g0 = f0 * this.gain, dg = (f1 * this.gain - g0) * IB; this.fade = f1; let top = 0;
    for (const { o, to } of this.sends) { if (o.move) { to.v = o.v; continue; } const L = o.L, R = o.R, two = R !== L || to.R !== to.L; if (two && to.R === to.L) { to.two(); to.R.set(to.L); } if (g0 === 1 && dg === 0) { for (let i = 0; i < B; i++) { to.L[i] += L[i]; if (two) to.R[i] += R[i]; } } else for (let i = 0; i < B; i++) { const g = g0 + dg * (i + 1); to.L[i] += L[i] * g; if (two) to.R[i] += R[i] * g; } for (let i = 0; i < B; i += 5) { const a = Math.abs(L[i]) + Math.abs(R[i]); if (a > top) top = a; } if (!(top < 1e6)) { this.on = false; return; } }
    this.quiet = top < 4e-5 ? this.quiet + BT : 0; if (f1 <= 0 || (!this.gate && this.quiet > 0.04 && (this.quiet > 1 || !this.envs.length || this.envs.every((x) => x.done || x.v < 1e-3))) || (this.gate && this.quiet > 0.3 && this.envs.length && this.envs.every((x) => x.done)) || this.quiet > 12) this.on = false;
  }
}
/** A sound made ready to run: its shared parts and its voices. */
class Prog {
  constructor(sound, eng) {
    this.sound = sound; this.amounts = Float32Array.from(sound.amounts); this.aim = Float32Array.from(sound.amounts); this.busy = false;
    sound.nodes.forEach((n, i) => { n.i = i; n.spec = sound.specs[n.k]; n.raw = Float32Array.from(n.p); n.norm = Float32Array.from(n.p, (v, k) => up(n.spec, k, v)); n.aim = Float32Array.from(n.norm); n.seen = 1; n.data ??= []; n.busy = false; });
    this.pre = build(sound, sound.pre, this.amounts); this.buses = [];
    const bus = (a, o) => { let b = this.buses.find((x) => x.a === a && x.o === o); if (!b) { b = { a, o, to: new Out() }; b.to.move = !!sound.moves[a]; this.buses.push(b); } return b.to; };
    this.post = build(sound, sound.post, this.amounts, (a, o) => this.pre.made.get(a)?.outs[o] ?? bus(a, o)); this.out = this.post.made.get(sound.out)?.o ?? new Out();
    this.pool = sound.parts.map(() => []); for (const p of [...this.pre.list, ...this.post.list]) { turn(p, this.amounts); p.start(NOBODY); } this.eng = eng;
  }
  voice(part) { const l = this.pool[part]; let v = l.find((x) => !x.on); if (!v) { v = new Voice(this, part, this.eng); l.push(v); } return v; }
  /** Moves knobs towards where they were turned, a little for every stretch. */
  ease() { if (this.busy) { this.busy = false; for (const n of this.sound.nodes) { if (!n.busy) continue; n.busy = false; n.seen++; for (let k = 0; k < n.aim.length; k++) { const d = n.aim[k] - n.norm[k]; if (!d) continue; if (n.spec[k * 4 + 3] || Math.abs(d) < 1e-5) n.norm[k] = n.aim[k]; else { n.norm[k] += d * 0.12; n.busy = this.busy = true; } n.raw[k] = down(n.spec, k, n.norm[k]); } } } if (this.busyA) { this.busyA = false; for (let i = 0; i < this.aim.length; i++) { const d = this.aim[i] - this.amounts[i]; if (!d) continue; if (Math.abs(d) < 1e-5) this.amounts[i] = this.aim[i]; else { this.amounts[i] += d * 0.12; this.busyA = true; } } } }
  /** Triples: which part, which knob, its value. A part of -1 is a cable. */
  set(l, hard) { for (let i = 0; i < l.length; i += 3) { const [a, k, v] = [l[i], l[i + 1], l[i + 2]]; if (a < 0) { if (!(k in this.aim)) continue; this.aim[k] = v; this.busyA = true; if (hard) this.amounts[k] = v; } else { const n = this.sound.nodes[a]; if (!n || !(k in n.aim)) continue; n.aim[k] = up(n.spec, k, v); if (hard) { n.norm[k] = n.aim[k]; n.raw[k] = v; n.seen++; } else n.busy = this.busy = true; } } }
}

const ARPS = { up: 0, down: 1, both: 2, order: 3, random: 4, chord: 5 };
class Synth extends AudioWorkletProcessor {
  constructor(o) {
    super(o); const p = o.processorOptions ?? {}; this.live = true; this.queue = []; this.q = 0; this.voices = []; this.held = []; this.bpm = p.bpm ?? 120; this.zero = p.zero ?? 0; this.rolling = p.rolling ?? false; this.wheel = 0; this.bend = 0; this.press = 0; this.count = 0; this.now = 0; this.at = 0; this.input = []; this.sleep = 0; this.auto = p.auto ?? null; this.ai = 0; this.arpK = 0; this.look = 0; this.meter = 0; this.done = true;
    this.load(p.sound); if (p.list) this.queue = this.take(p.list);
    this.port.onmessage = ({ data: m }) => { try { this.hear(m); } catch (e) { this.port.postMessage({ bad: String(e?.stack ?? e) }); } };
  }
  /** The same sound with nothing in it, its knobs where they are. */
  emptied() { const pr = this.prog, s = pr.sound; for (const n of s.nodes) n.p = Array.from(n.aim, (x, k) => down(n.spec, k, x)); s.amounts = Array.from(pr.aim); this.prog = new Prog(s, this); this.voices = []; this.old = null; }
  load(sound) { const was = this.voices.filter((v) => v.on && v.gate && !v.dying); this.old = this.prog ? { prog: this.prog, voices: this.voices.filter((v) => v.on), left: 1 } : null; this.voices = []; this.ctl = sound.ctl; this.prog = new Prog(sound, this); this.stack = []; if (sound.fx) return; for (const v of was) this.on({ ...v.ev, t: this.now, d: v.end - this.now }); }
  /** Notes to come, as five numbers each: when, pitch, how hard, how long and at what level. Chance goes by the place in the song, so that it falls the same way every time. */
  take(l, zero = this.zero) { const out = []; for (let i = 0; i < l.length; i += 5) out.push({ t: l[i], p: l[i + 1], v: l[i + 2], d: l[i + 3], g: l[i + 4], n: Math.round((l[i] - zero) * 500) }); return out; }
  /** Where the song is on the clock. It can be set to change at a moment to come. */
  time(m) { this.bpm = m.bpm; this.zero = m.zero; this.rolling = m.rolling; }
  hear(m) {
    if (m === 'die') { this.live = false; return; }
    switch (m.k) {
      case 'sound': this.load(m.sound); break;
      case 'set': this.prog.set(m.l, m.hard); break;
      case 'ctl': this.ctl = m.ctl; if (!m.ctl.arp) this.held = []; break;
      // With `from`, only what comes after that moment is new. With `cut`, nothing that sounds now goes on past it.
      case 'play': { const add = this.take(m.list, m.zero); if (m.from === undefined) { this.queue = add; this.q = 0; break; } const l = this.queue.slice(this.q).filter((e) => e.t < m.from - 1e-4 || e.live !== undefined); if (m.cut) { for (const e of l) if (e.live === undefined) e.d = Math.min(e.d, m.from - e.t); for (const v of this.voices) if (v.on && v.gate && v.ev.live === undefined) v.end = Math.min(v.end, m.from); for (const h of this.held) if (h.live === undefined) h.end = Math.min(h.end, m.from); for (const e of this.stack) if (e.live === undefined) e.d = Math.min(e.d, m.from - e.t); } this.queue = [...l, ...add]; this.q = 0; break; }
      case 'time': if (m.at > this.now + BT) this.soon = m; else { this.soon = null; this.time(m); } break;
      case 'stop': this.queue = []; this.q = 0; this.soon = null; this.held = this.held.filter((h) => h.live !== undefined); for (const v of this.voices) if (v.on && v.ev.live === undefined) { if (m.hard) v.kill(); else v.stop(); } this.stack = this.stack.filter((e) => e.live !== undefined); break;
      case 'on': this.on({ t: this.now, p: m.p, v: m.v, d: Infinity, g: 1, n: this.count++, live: m.id ?? m.p }); break;
      case 'off': this.off((e) => e.live === (m.id ?? m.p)); break;
      // All of it gone at once, echoes and halls inside the instrument too. Nothing of it may come back later.
      case 'flush': this.queue = []; this.q = 0; this.soon = null; this.held = []; this.stack = []; this.next = undefined; if (this.sleep > 3) break; this.leaving = 1; break;
      case 'panic': this.held = []; this.stack = []; this.queue = []; for (const v of this.voices) if (v.on) v.kill(); break;
      case 'wheel': if (m.mod !== undefined) this.wheel = m.mod; if (m.bend !== undefined) this.bend = m.bend * (this.ctl.bend ?? 2); if (m.press !== undefined) this.press = m.press; break;
      case 'look': this.look = m.on ? 1 : 0; break;
    }
  }
  shift() { return this.bend + (this.ctl.tune ?? 0); }
  /** Beats since the start of the song. While it stands still they run on from wherever they are. */
  beatAt() { return ((this.now - this.zero) * this.bpm) / 60; }
  on(ev) {
    this.sleep = 0; const c = this.ctl.chord; const l = c && c.length > 1 && !ev.part ? c.map((x, i) => ({ ...ev, p: ev.p + x, t: ev.t + (i * (this.ctl.strum ?? 0)) / 1000, part: true, n: ev.n + i * 0.13 })) : [ev];
    for (const e of l) { if (e.t > this.now + BT) { this.later(e); continue; } if (this.ctl.arp) { if (!this.held.length) { const len = this.arpLen(); this.next = this.rolling ? this.zero + Math.ceil((this.now - this.zero) / len - 0.02) * len : this.now; this.arpK = 0; } this.held.push({ ...e, end: e.t + e.d }); } else this.sound(e); }
  }
  later(e) { let i = this.q; while (i < this.queue.length && this.queue[i].t <= e.t) i++; this.queue.splice(i, 0, { ...e, part: true }); }
  /** Lets go of live notes. */
  off(which) { this.held = this.held.filter((h) => !which(h)); this.queue = this.queue.slice(this.q).filter((e) => !(e.live !== undefined && which(e))); this.q = 0; for (const v of this.voices) if (v.on && v.gate && which(v.ev)) { v.end = this.now; } if (this.ctl.mono) this.stack = this.stack.filter((e) => !which(e)); }
  /** Really starts a note. A level below nothing marks a slide: it moves what sounds to its key, for as long as it lasts. */
  sound(ev) {
    if (ev.g < 0) { let far = null; const mine = this.voices.filter((v) => v.on && v.gate && !v.dying && v.ev.live === undefined); for (const v of mine) if (far === null || Math.abs(v.goal - ev.p) < Math.abs(far)) far = ev.p - v.goal; for (const v of mine) { v.slide = { from: v.at, to: v.goal + far, t: this.now, d: Math.max(0.005, ev.d) }; v.goal = v.slide.to; } return true; }
    const parts = this.prog.sound.parts; let hit = false;
    for (let k = 0; k < parts.length; k++) {
      const p = parts[k], key = Math.round(ev.p); if (key < p.lo || key > p.hi) continue; hit = true; if (p.choke) for (const v of this.voices) if (v.on && !v.dying && parts[v.part].choke === p.choke) v.kill(); const e = p.root !== undefined ? { ...ev, p: p.root } : ev;
      if (this.ctl.mono) { this.stack = this.stack.filter((x) => x.t + x.d > this.now); this.stack.push(e); const now = this.voices.find((v) => v.on && !v.dying && v.part === k); if (now) { if (this.ctl.mono === 2 && now.gate) { now.goal = e.p; now.end = e.t + e.d; now.ev = e; now.key = Math.round(e.p); this.lastNote = e.p; continue; } now.kill(); const v = this.fresh(k); if (this.ctl.glide && now.gate !== undefined) { v.at = now.at; v.start(e); v.at = now.at; } else v.start(e); continue; } }
      if (this.prog.sound.parts.length > 1 || this.ctl.same) for (const v of this.voices) if (v.on && !v.dying && v.part === k && v.ev.p === e.p) v.kill();
      const busy = this.voices.filter((v) => v.on && !v.dying); if (busy.length >= this.ctl.poly) { const out = busy.reduce((a, v) => (!a || (a.gate && !v.gate) || (a.gate === v.gate && v.age > a.age) ? v : a), null); out.kill(); }
      const v = this.fresh(k); if (!this.ctl.glide) v.at = undefined; v.start(e);
    } return hit;
  }
  fresh(k) { const v = this.prog.voice(k); if (!this.voices.includes(v)) this.voices.push(v); return v; }
  arpLen() { return (BEATS[this.ctl.arp.rate] || 0.25) * 60 / this.bpm; }
  arp() {
    const a = this.ctl.arp, len = this.arpLen(); if (this.next === undefined) this.next = this.zero + Math.ceil((this.now - this.zero) / len - 0.02) * len; this.held = this.held.filter((h) => h.end > this.now + 1e-4); if (!this.held.length) return;
    while (this.next < this.now + BT) {
      const k = this.arpK++, t = this.next; this.next += len; const step = a.steps?.length ? a.steps[k % a.steps.length] : 1; if (!step) continue; const keys = a.how === ARPS.order ? this.held : [...this.held].sort((x, y) => x.p - y.p), all = []; for (let o = 0; o < a.octaves; o++) for (const h of keys) all.push({ ...h, p: h.p + o * 12 }); const n = all.length, late = k % 2 ? a.swing * len * 0.5 : 0, put = (h) => { const e = { ...h, t: t + late, d: len * a.gate * (1 - (late ? a.swing * 0.3 : 0)), v: h.v * (step === 2 ? 1.25 : 1), n: k + h.p * 0.01, part: true }; e.v = Math.min(1, e.v); if (late) this.later(e); else this.sound(e); };
      if (a.how === ARPS.chord) all.forEach(put); else if (a.how === ARPS.down) put(all[n - 1 - (k % n)]); else if (a.how === ARPS.both) { const m = Math.max(1, 2 * n - 2), q = k % m; put(all[q < n ? q : m - q]); } else if (a.how === ARPS.random) put(all[Math.floor(dice(k * 7 + Math.round(this.zero)) * n)]); else put(all[k % n]);
    }
  }
  block(L, R, at) {
    const now = this.now, end = now + BT, pr = this.prog; this.at = at; if (this.soon && this.soon.at < end) { this.time(this.soon); this.soon = null; this.next = undefined; } if (this.auto) while (this.ai < this.auto.length && this.auto[this.ai] < end) { pr.set([this.auto[this.ai + 1], this.auto[this.ai + 2], this.auto[this.ai + 3]]); this.ai += 4; }
    while (this.q < this.queue.length && this.queue[this.q].t < end) { const e = this.queue[this.q++]; if (e.t + e.d <= now) continue; if (e.part) { if (this.ctl.arp && e.live !== undefined) this.on(e); else this.sound(e); } else this.on(e); } if (this.q > 256) { this.queue = this.queue.slice(this.q); this.q = 0; }
    if (this.ctl.arp) this.arp(); pr.ease(); for (const p of pr.pre.list) { turn(p, pr.amounts); p.run(NOBODY, this); } for (const b of pr.buses) { b.to.was = b.to.v; if (!b.to.move) { b.to.L.fill(0); b.to.one(); } }
    let busy = false; for (const v of this.voices) if (v.on) { busy = true; if (v.gate && v.end < end) { if (this.ctl.mono && this.stack.length) { this.stack = this.stack.filter((x) => x !== v.ev && x.t + x.d > now + 1e-4); const back = this.stack.at(-1); if (back) { v.goal = back.p; v.ev = back; v.end = back.t + back.d; if (this.ctl.mono === 1) { v.list.forEach((p) => p instanceof Env && p.start(v, true)); } } else v.stop(); } else v.stop(); } v.run(); }
    for (const p of pr.post.list) { turn(p, pr.amounts); p.run(NOBODY, this); } const o = pr.out; let top = 0; for (let i = 0; i < B; i++) { const a = o.L[i], b = o.R[i]; L[at + i] = a; R[at + i] = b; const m = Math.abs(a) + Math.abs(b); if (m > top) top = m; }
    if (!(top < 1e4)) { L.fill(0); R.fill(0); this.emptied(); }
    const old = this.old; if (old) { const g0 = old.left, g1 = Math.max(0, g0 - 0.12); old.left = g1; const keep = this.prog; this.prog = old.prog; for (const p of old.prog.pre.list) { turn(p, old.prog.amounts); p.run(NOBODY, this); } for (const b of old.prog.buses) if (!b.to.move) { b.to.L.fill(0); b.to.one(); } for (const v of old.voices) if (v.on) v.run(); for (const p of old.prog.post.list) { turn(p, old.prog.amounts); p.run(NOBODY, this); } this.prog = keep; const q = old.prog.out; for (let i = 0; i < B; i++) { const g = g0 + (g1 - g0) * (i + 1) * IB; L[at + i] += q.L[i] * g; R[at + i] += q.R[i] * g; } if (!g1) this.old = null; }
    if (this.leaving) { const g0 = this.leaving, g1 = Math.max(0, g0 - 0.06); for (let i = 0; i < B; i++) { const g = g0 + (g1 - g0) * (i + 1) * IB; L[at + i] *= g; R[at + i] *= g; } this.leaving = g1; if (!g1) this.emptied(); }
    if (busy || top > 1e-5 || this.held.length) this.sleep = 0; else this.sleep += BT; this.now = end; return busy;
  }
  process([input], [out]) {
    if (!this.live) return false; const L = out[0], R = out[1] ?? out[0]; this.now = currentTime; const fx = this.prog.sound.fx; this.input = input ?? []; if (fx && input?.length) { let any = false; for (let i = 0; i < 128; i += 7) if (Math.abs(input[0][i]) > 1e-6) { any = true; break; } if (any) this.sleep = 0; }
    if (this.sleep > (fx ? 8 : 3) && !(this.q < this.queue.length && this.queue[this.q].t < currentTime + 0.01) && !this.old) { this.prog.ease(); if (this.look && this.meter++ % 20 === 0) this.tell(0); return true; }
    for (let at = 0; at < 128; at += B) this.block(L, R, at); if (this.look && (this.meter += 1) % 12 === 0) this.tell(this.voices.filter((v) => v.on).length); return true;
  }
  /** What the pictures on the page show: how many notes sound, and where the moving parts of the newest one are. */
  tell(n) { const v = this.voices.filter((x) => x.on).sort((a, b) => a.age - b.age)[0], l = []; for (const p of [...this.prog.pre.list, ...(v?.list ?? [])]) { if (p.o.move) l.push(p.n.i, p.o.v); else if (p.n.k === 'wave') l.push(p.n.i, p.P[1]); else if (p.n.k === 'filter') l.push(p.n.i, p.P[1]); } this.port.postMessage({ n, l, keys: this.voices.filter((x) => x.on && x.gate).map((x) => x.key) }); }
}
registerProcessor('jx-synth', Synth);
