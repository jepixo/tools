/* The workbench of the sound library: noise, filters, things that ring, crowds of tiny sounds, rooms and distance. Plain numbers in and out, so it runs in a worker and in tests. */

export const SR = 44100, TAU = Math.PI * 2;
export type Buf = Float32Array; export type Pair = [Buf, Buf];
export type Way = number | ((t: number) => number);
const at = (w: Way, t: number) => (typeof w === 'number' ? w : w(t));
export const buf = (s: number): Buf => new Float32Array(Math.max(1, Math.round(s * SR)));

/** Chance that comes out the same every time for the same take. */
export class Dice {
  private s: number; constructor(name: string, turn = 0) { let h = 2166136261 ^ (turn * 7919); for (let i = 0; i < name.length; i++) h = Math.imul(h ^ name.charCodeAt(i), 16777619); this.s = h >>> 0 || 1; for (let i = 0; i < 5; i++) this.r(); }
  r = () => { let t = (this.s += 0x6d2b79f5); t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  /** Between two numbers. */ in = (a: number, b: number) => a + (b - a) * this.r();
  /** About this much, off by a share of it. */ near = (v: number, by = 0.1) => v * (1 + (this.r() * 2 - 1) * by);
  /** Even in pitch between two frequencies. */ hz = (a: number, b: number) => a * (b / a) ** this.r();
  one = <T>(l: T[]): T => l[Math.floor(this.r() * l.length)];
  sign = () => (this.r() < 0.5 ? -1 : 1);
}

/* ---------- Shapes over time ---------- */
/** Up in `a`, down to a thousandth in `d`. */
export const hit = (a: number, d: number, hold = 0) => (t: number) => (t < 0 ? 0 : t < a ? t / a : t < a + hold ? 1 : Math.exp((-6.9 * (t - a - hold)) / d));
/** Through points of time and value, straight or smooth. */
export const line = (...p: [number, number][]) => (t: number) => { if (t <= p[0][0]) return p[0][1]; for (let i = 1; i < p.length; i++) if (t < p[i][0]) { const k = (t - p[i - 1][0]) / (p[i][0] - p[i - 1][0]); return p[i - 1][1] + (p[i][1] - p[i - 1][1]) * k; } return p[p.length - 1][1]; };
export const bend = (...p: [number, number][]) => { const l = line(...p.map(([t, v]) => [t, Math.log(Math.max(v, 1e-5))] as [number, number])); return (t: number) => Math.exp(l(t)); };
export const swell = (len: number, peak = 0.5, k = 2) => (t: number) => { const x = t / len; return x <= 0 || x >= 1 ? 0 : x < peak ? Math.sin((Math.PI / 2) * (x / peak)) ** k : Math.cos((Math.PI / 2) * ((x - peak) / (1 - peak))) ** k; };
/** Wanders smoothly between two values, about so many times a second. */
export function drift(d: Dice, rate: number, lo: number, hi: number, len = 60): (t: number) => number { const l = Array.from({ length: Math.ceil(len * rate) + 4 }, () => d.r()); return (t) => { const x = t * rate, i = Math.floor(x), f = x - i, s = f * f * (3 - 2 * f), a = l[i % l.length], b = l[(i + 1) % l.length]; return lo + (hi - lo) * (a + (b - a) * s); }; }

/* ---------- Sources ---------- */
export function noise(d: Dice, s: number, kind: 'white' | 'pink' | 'brown' = 'white'): Buf { const o = buf(s); let a = 0, b = 0, c = 0; for (let i = 0; i < o.length; i++) { const w = d.r() * 2 - 1; if (kind === 'white') o[i] = w; else if (kind === 'pink') { a = 0.99765 * a + w * 0.099046; b = 0.963 * b + w * 0.2965164; c = 0.57 * c + w * 1.0526913; o[i] = (a + b + c + w * 0.1848) * 0.24; } else { a = (a + 0.02 * w) / 1.02; o[i] = a * 3.4; } } return o; }
export type Shape = 'sine' | 'saw' | 'square' | 'tri';
export function tone(s: number, f: Way, v: Way = 1, shape: Shape = 'sine', phase = 0): Buf { const o = buf(s); let p = phase; for (let i = 0; i < o.length; i++) { const t = i / SR, h = at(f, t), q = p % 1, dt = Math.min(0.5, Math.abs(h) / SR); let y: number; if (shape === 'sine') y = Math.sin(TAU * q); else if (shape === 'tri') y = q < 0.5 ? 4 * q - 1 : 3 - 4 * q; else { const blep = (x: number) => (x < dt ? ((x /= dt), x + x - x * x - 1) : x > 1 - dt ? ((x = (x - 1) / dt), x * x + x + x + 1) : 0); y = shape === 'saw' ? 2 * q - 1 - blep(q) : (q < 0.5 ? 1 : -1) + blep(q) - blep((q + 0.5) % 1); } o[i] = y * at(v, t); p += h / SR; } return o; }
/** Something that rings: each part has its pitch, its level and how long it takes to die away. */
export function modes(s: number, l: [number, number, number][], start = 0): Buf { const o = buf(s), a = Math.round(start * SR); for (const [f, g, d] of l) { if (f > SR * 0.46 || f <= 0) continue; const w = (TAU * f) / SR, k = Math.exp(-6.9 / (d * SR)), c = 2 * Math.cos(w) * k, k2 = k * k; let y1 = 0, y2 = -Math.sin(w) * g / k; const end = Math.min(o.length, a + Math.round(d * SR * 1.3)); for (let i = a; i < end; i++) { const y = c * y1 - k2 * y2; o[i] += y; y2 = y1; y1 = y; } } return o; }
/** The same body, but moved by any sound that goes in. */
export function body(x: Buf, l: [number, number, number][], dry = 0): Buf { const o = new Float32Array(x.length); if (dry) for (let i = 0; i < x.length; i++) o[i] = x[i] * dry; for (const [f, g, d] of l) { if (f > SR * 0.46) continue; const k = Math.exp(-6.9 / (d * SR)), w = (TAU * f) / SR, c = 2 * k * Math.cos(w), k2 = k * k, n = (1 - k) * 2 * g; let y1 = 0, y2 = 0; for (let i = 0; i < x.length; i++) { const y = x[i] * n + c * y1 - k2 * y2; y2 = y1; y1 = y; o[i] += y; } } return o; }
/** Frequencies of common bodies, as shares of the lowest one. */
export const BODY = { bar: [1, 2.756, 5.404, 8.933, 13.34], plate: [1, 1.59, 2.14, 2.65, 2.92, 3.5, 3.6, 4.06, 4.6, 5.13, 5.98, 7.3], glass: [1, 2.32, 4.25, 6.63, 9.38, 12.2], bell: [0.5, 1, 1.19, 1.5, 2, 2.51, 2.66, 3.01, 4.1, 5.4], box: [1, 1.42, 1.9, 2.33, 2.86, 3.41, 4.2], can: [1, 1.51, 1.99, 2.44, 3.16, 3.98, 5.2, 6.7], skin: [1, 1.59, 2.14, 2.3, 2.65, 2.92, 3.16] } as const;
export const rung = (d: Dice, f: number, kind: keyof typeof BODY, decay: number, bright = 0.7, loose = 0.04): [number, number, number][] => BODY[kind].map((r, i): [number, number, number] => [f * r * d.near(1, loose), bright ** i * d.in(0.6, 1), decay / (1 + i * 0.55) * d.near(1, 0.25)]);

/* ---------- Filters ---------- */
type Pass = 'lp' | 'hp' | 'bp' | 'peak' | 'low' | 'high' | 'notch';
export function eq(x: Buf, type: Pass, f: number, q = 0.707, gain = 0): Buf {
  const w = (TAU * Math.min(f, SR * 0.47)) / SR, c = Math.cos(w), al = Math.sin(w) / (2 * q), A = 10 ** (gain / 40), s = 2 * Math.sqrt(A) * al; let b0 = 1, b1 = 0, b2 = 0, a0 = 1, a1 = 0, a2 = 0;
  switch (type) { case 'lp': b0 = b2 = (1 - c) / 2; b1 = 1 - c; a0 = 1 + al; a1 = -2 * c; a2 = 1 - al; break; case 'hp': b0 = b2 = (1 + c) / 2; b1 = -1 - c; a0 = 1 + al; a1 = -2 * c; a2 = 1 - al; break; case 'bp': b0 = al; b2 = -al; a0 = 1 + al; a1 = -2 * c; a2 = 1 - al; break; case 'notch': b0 = b2 = 1; b1 = -2 * c; a0 = 1 + al; a1 = -2 * c; a2 = 1 - al; break; case 'peak': b0 = 1 + al * A; b1 = -2 * c; b2 = 1 - al * A; a0 = 1 + al / A; a1 = -2 * c; a2 = 1 - al / A; break;
    case 'low': b0 = A * (A + 1 - (A - 1) * c + s); b1 = 2 * A * (A - 1 - (A + 1) * c); b2 = A * (A + 1 - (A - 1) * c - s); a0 = A + 1 + (A - 1) * c + s; a1 = -2 * (A - 1 + (A + 1) * c); a2 = A + 1 + (A - 1) * c - s; break; case 'high': b0 = A * (A + 1 + (A - 1) * c + s); b1 = -2 * A * (A - 1 + (A + 1) * c); b2 = A * (A + 1 + (A - 1) * c - s); a0 = A + 1 - (A - 1) * c + s; a1 = 2 * (A - 1 - (A + 1) * c); a2 = A + 1 - (A - 1) * c - s; }
  const o = new Float32Array(x.length); let z1 = 0, z2 = 0; b0 /= a0; b1 /= a0; b2 /= a0; a1 /= a0; a2 /= a0; for (let i = 0; i < x.length; i++) { const v = x[i], y = b0 * v + z1; z1 = b1 * v - a1 * y + z2; z2 = b2 * v - a2 * y; o[i] = y; } return o;
}
export const lp = (x: Buf, f: number, q?: number) => eq(x, 'lp', f, q), hp = (x: Buf, f: number, q?: number) => eq(x, 'hp', f, q), bp = (x: Buf, f: number, q = 1) => eq(x, 'bp', f, q);
export const band = (x: Buf, lo: number, hi: number) => lp(hp(x, lo), hi);
/** A filter that moves. */
export function sweep(x: Buf, type: 'lp' | 'hp' | 'bp', f: Way, q: Way = 0.8): Buf { const o = new Float32Array(x.length); let a = 0, b = 0, g = 0, k = 1, a1 = 0, a2 = 0, a3 = 0; for (let i = 0; i < x.length; i++) { if (!(i & 15)) { const t = i / SR; g = Math.tan((Math.PI * Math.min(SR * 0.46, Math.max(10, at(f, t)))) / SR); k = 1 / Math.max(0.1, at(q, t)); a1 = 1 / (1 + g * (g + k)); a2 = g * a1; a3 = g * a2; } const v3 = x[i] - b, v1 = a1 * a + a2 * v3, v2 = b + a2 * a + a3 * v3; a = 2 * v1 - a; b = 2 * v2 - b; o[i] = type === 'lp' ? v2 : type === 'bp' ? v1 * k : x[i] - k * v1 - v2; } return o; }

/* ---------- Putting together ---------- */
export const shaped = (x: Buf, v: Way): Buf => { const o = new Float32Array(x.length); if (typeof v === 'number') for (let i = 0; i < x.length; i++) o[i] = x[i] * v; else for (let i = 0; i < x.length; i++) o[i] = x[i] * v(i / SR); return o; };
/** Lays sounds over each other: `[sound, level, when]`. The first gives the length, unless one is given. */
export function mix(len: number | null, ...l: (Buf | [Buf, number?, number?])[]): Buf { const all = l.map((x) => (x instanceof Float32Array ? ([x, 1, 0] as const) : ([x[0], x[1] ?? 1, x[2] ?? 0] as const))), n = len === null ? Math.max(...all.map(([x, , t]) => x.length + Math.round(t * SR))) : Math.round(len * SR), o = new Float32Array(n); for (const [x, g, t] of all) { const s = Math.round(t * SR); for (let i = Math.max(0, -s); i < x.length && s + i < n; i++) o[s + i] += x[i] * g; } return o; }
export const drive = (x: Buf, by: number, lean = 0): Buf => { const o = new Float32Array(x.length), g = 1 / Math.tanh(by), off = Math.tanh(lean); for (let i = 0; i < x.length; i++) o[i] = (Math.tanh(x[i] * by + lean) - off) * g; return o; };
export const top = (x: Buf) => { let m = 0; for (let i = 0; i < x.length; i++) m = Math.max(m, Math.abs(x[i])); return m; };
export const even = (x: Buf, to = 1): Buf => { const m = top(x); return m ? shaped(x, to / m) : x; };
/** Played faster or slower, and so higher or lower. */
export function speed(x: Buf, by: Way): Buf { const o: number[] = []; let p = 0; for (let i = 0; p < x.length - 1; i++) { const k = Math.floor(p), f = p - k; o.push(x[k] * (1 - f) + x[k + 1] * f); p += Math.max(0.02, at(by, i / SR)); if (i > SR * 60) break; } return Float32Array.from(o); }
export const back = (x: Buf): Buf => Float32Array.from(x).reverse();
/** Tiny sounds strewn about by chance: `rate` a second, each made or picked anew. */
export function strewn(d: Dice, s: number, rate: Way, grain: (t: number, k: number) => Buf, level: (t: number) => number = () => 1): Buf { const o = buf(s); let t = 0, n = 0; for (;;) { const r = Math.max(0.01, at(rate, t)); t += -Math.log(1 - d.r() * 0.9999) / r; if (t >= s || n > 60000) break; const g = grain(t, n++), a = Math.floor(t * SR), v = level(t); for (let i = 0; i < g.length && a + i < o.length; i++) o[a + i] += g[i] * v; } return o; }
/** Many different grains made once, to be picked from. That is much faster than making each. */
export const pool = (d: Dice, n: number, make: (i: number) => Buf) => { const l = Array.from({ length: n }, (_, i) => make(i)); return () => l[Math.floor(d.r() * n)]; };
/** A drop of air under water: the pitch climbs as it rises. */
export const bubble = (d: Dice, f: number, long: number, rise = 0.6): Buf => tone(long * 1.1, (t) => f * (1 + rise * (t / long) ** 1.4), hit(0.0012, long * d.near(1, 0.2)));
/** One short knock of noise. */
export const tick = (d: Dice, long: number, f: number, q = 1.2): Buf => shaped(bp(noise(d, long * 1.2), f, q), hit(0.0004, long));

/* ---------- Rooms and distance ---------- */
export const wide = (x: Buf | Pair): Pair => (x instanceof Float32Array ? [x, x] : x);
export const pan = (x: Buf, p: Way): Pair => { const L = new Float32Array(x.length), R = new Float32Array(x.length); for (let i = 0; i < x.length; i++) { const a = ((typeof p === 'number' ? p : i & 63 ? 0 : 0) + 1) * Math.PI / 4; if (typeof p !== 'number') { const b = (Math.max(-1, Math.min(1, p(i / SR))) + 1) * Math.PI / 4; L[i] = x[i] * Math.cos(b) * Math.SQRT2; R[i] = x[i] * Math.sin(b) * Math.SQRT2; } else { L[i] = x[i] * Math.cos(a) * Math.SQRT2; R[i] = x[i] * Math.sin(a) * Math.SQRT2; } } return [L, R]; };
export const both = (...l: (Pair | [Pair, number?, number?])[]): Pair => { const all = l.map((x) => (x[0] instanceof Float32Array ? ([x as Pair, 1, 0] as const) : ([x[0] as Pair, (x[1] as number) ?? 1, (x[2] as number) ?? 0] as const))), len = Math.max(...all.map(([p, , t]) => p[0].length / SR + t)); return [mix(len, ...all.map(([p, g, t]) => [p[0], g, t] as [Buf, number, number])), mix(len, ...all.map(([p, g, t]) => [p[1], g, t] as [Buf, number, number]))]; };
export const each = (p: Pair, fn: (x: Buf) => Buf): Pair => [fn(p[0]), fn(p[1])];
/** A room around a sound. `size` 0 to 1 is from a cupboard to a cathedral. */
export function room(x: Buf | Pair, decay: number, wet = 0.3, size = 0.4, damp = 0.4, tail = decay * 0.9): Pair {
  const [l, r] = wide(x), n = l.length + Math.round(tail * SR), base = 0.25 + size * 1.9, D = [1557, 1617, 1491, 1422, 1277, 1356, 1188, 1116].map((v) => Math.round(v * base)), lines = D.map((v) => new Float32Array(v)), p = new Int32Array(8), g = D.map((v) => 10 ** ((-3 * v) / SR / decay)), st = new Float64Array(8), L = new Float32Array(n), R = new Float32Array(n), a = Math.exp(-TAU * (14000 * (1 - damp) ** 2 + 700) / SR);
  const ap = [225, 556, 441, 341].map((v) => ({ b: new Float32Array(Math.round(v * (0.6 + size))), i: 0 })), v = new Float64Array(8);
  for (let i = 0; i < n; i++) { const il = i < l.length ? l[i] : 0, ir = i < r.length ? r[i] : 0; let y = (il + ir) * 0.5; for (const q of ap) { const o = q.b[q.i], w = y + o * 0.55; q.b[q.i] = w; y = o - w * 0.55; if (++q.i >= q.b.length) q.i = 0; } let sum = 0; for (let k = 0; k < 8; k++) { const o = lines[k][p[k]]; st[k] = o + (st[k] - o) * a; v[k] = st[k] * g[k]; sum += v[k]; } sum *= 0.25; let wl = 0, wr = 0; for (let k = 0; k < 8; k++) { lines[k][p[k]] = y + v[k] - sum; if (++p[k] >= lines[k].length) p[k] = 0; if (k & 1) wr += v[k] * (k & 2 ? -1 : 1); else wl += v[k] * (k & 2 ? -1 : 1); } L[i] = il + wl * wet; R[i] = ir + wr * wet; } return [L, R];
}
/** Out in the open: a few late, dull answers from far away. */
export const open = (d: Dice, x: Buf, far = 0.5, wet = 0.35): Pair => { const l = Array.from({ length: 7 }, (_, i) => ({ t: 0.05 + far * (0.09 + i * 0.11) * d.near(1, 0.35), g: wet * 0.62 ** i, p: d.in(-0.9, 0.9), f: 2600 * 0.72 ** i })); return both(wide(x), ...l.map((e) => [pan(lp(x, e.f), e.p), e.g, e.t] as [Pair, number, number])); };
/** Something that comes by: it gets louder, moves across, and drops in pitch, as moving things do. Metres and metres a second. */
export function pass(x: Buf, v: number, close: number, when: number, dull = 1): Pair { const o: Pair = [new Float32Array(x.length), new Float32Array(x.length)], C = 340; let z = 0; for (let i = 0; i < x.length; i++) { const t = i / SR; // Sound that is heard now left earlier.
    const now = (t - when) * v, dist0 = Math.hypot(now, close), te = t - dist0 / C, pos = (te - when) * v, r = Math.hypot(pos, close), s = (te + Math.hypot(when * v, close) / C) * SR, k = Math.floor(s), f = s - k; if (k < 0 || k + 1 >= x.length) continue; const y0 = (x[k] * (1 - f) + x[k + 1] * f) * (close / r), c = Math.exp((-TAU * Math.min(18000, (16000 * dull * close) / r + 350)) / SR); z = y0 + (z - y0) * c; const b = (Math.max(-1, Math.min(1, pos / Math.max(close * 2.5, 1))) * 0.85 + 1) * Math.PI / 4; o[0][i] = z * Math.cos(b) * Math.SQRT2; o[1][i] = z * Math.sin(b) * Math.SQRT2; } return o; }
/** Ends meet, so that it can go round for ever. */
export function round(x: Buf | Pair, over = 0.6): Pair { return each(wide(x), (b) => { const f = Math.min(Math.round(over * SR), b.length >> 1), n = b.length - f, o = b.slice(0, n); for (let i = 0; i < f; i++) { const k = i / f; o[i] = b[i] * Math.sin((k * Math.PI) / 2) + b[n + i] * Math.cos((k * Math.PI) / 2); } return o; }); }

/* ---------- Voices ---------- */
/** A throat: pulses that go through the hollows of a mouth. Good enough for beasts and crowds, and not for words. */
export function throat(d: Dice, s: number, f: Way, mouth: [Way, number, number][], breath = 0.15, rough = 0.02): Buf {
  const n = buf(s), air = noise(d, s, 'pink'); let p = 0, jit = 1; for (let i = 0; i < n.length; i++) { const h = at(f, i / SR) * jit; p += h / SR; if (p >= 1) { p -= 1; jit = 1 + (d.r() * 2 - 1) * rough; } const q = p; n[i] = (q < 0.6 ? 0.5 * (1 - Math.cos((TAU * q) / 1.2)) : q < 0.72 ? Math.cos(((q - 0.6) / 0.24) * Math.PI) : 0) + air[i] * breath * (0.4 + (q < 0.7 ? 0.8 : 0.2)); } for (let i = n.length - 1; i > 0; i--) n[i] -= n[i - 1] * 0.96;
  return mix(s, ...mouth.map(([fr, g, q]) => [sweep(n, 'bp', fr, q), g] as [Buf, number]));
}

/** The last touch: no hum below hearing, no clicks at the ends, and a sensible level. */
export function done(x: Buf | Pair, loop = false, level = 0.89): Buf[] {
  // What goes round is filtered as if it had gone round before, or else its start would not fit its end.
  let p = wide(x).map((b) => { if (!loop) return hp(b, 22); const t = new Float32Array(b.length * 2); t.set(b); t.set(b, b.length); return hp(t, 22).slice(b.length); }); const same = !Array.isArray(x), trim = () => { if (loop) return; let e = p[0].length - 1; const m = Math.max(top(p[0]), top(p[1])) * 0.0011; while (e > SR * 0.05 && Math.abs(p[0][e]) < m && Math.abs(p[1][e]) < m) e--; e = Math.min(p[0].length, e + Math.round(SR * 0.02)); p = p.map((b) => b.slice(0, e)); }; trim();
  if (!loop) for (const b of p) { const f = Math.min(b.length >> 2, Math.round(0.012 * SR)), a = Math.min(40, b.length >> 3); for (let i = 0; i < f; i++) b[b.length - 1 - i] *= i / f; for (let i = 0; i < a; i++) b[i] *= i / a; }
  // As loud as the others where it is loudest. Peaks that then stick out are bent and not cut.
  const m = Math.max(top(p[0]), top(p[1])) || 1, n = p[0].length, h = Math.min(n, Math.round(0.06 * SR)); let best = 0; for (let i = 0; i + h <= n; i += h >> 1) { let s = 0; for (const b of p) for (let k = i; k < i + h; k++) s += b[k] * b[k]; best = Math.max(best, s / (2 * h)); }
  const g = Math.min((level / m) * 3.2, (loop ? 0.2 : 0.27) / Math.sqrt(best || 1)), knee = 0.6 * level, rest = level - knee; p.forEach((b) => { for (let i = 0; i < b.length; i++) { const v = b[i] * g, a = Math.abs(v); b[i] = a <= knee ? v : Math.sign(v) * (knee + rest * Math.tanh((a - knee) / rest)); } }); return same ? [p[0]] : p;
}
