/* The rows of waves the synth glides through. All of them are worked out here from formulas, so none has to be downloaded. */
export const FRAMES = 32, SIZE = 2048, HARMS = 512;
export interface Table { frames: number; /** The same waves with fewer and fewer overtones, for higher and higher notes. */ mips: Float32Array[] }

const TAU = Math.PI * 2, cache = new Map<number, [Float64Array, Float64Array]>();
const turn = (n: number) => { let t = cache.get(n); if (!t) cache.set(n, (t = [Float64Array.from({ length: n / 2 }, (_, i) => Math.cos((TAU * i) / n)), Float64Array.from({ length: n / 2 }, (_, i) => Math.sin((TAU * i) / n))])); return t; };
export function fft(re: Float64Array, im: Float64Array, back = false) {
  const n = re.length, [C, S] = turn(n); for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
  for (let s = 2; s <= n; s *= 2) { const h = s / 2, k = n / s; for (let i = 0; i < n; i += s) for (let j = 0; j < h; j++) { const c = C[j * k], d = back ? S[j * k] : -S[j * k], q = i + j + h, x = re[q] * c - im[q] * d, y = re[q] * d + im[q] * c; re[q] = re[i + j] - x; im[q] = im[i + j] - y; re[i + j] += x; im[i + j] += y; } }
}
/** Overtones of a row: for each wave, the cosine and sine share of each overtone. */
type Row = { a: Float64Array; b: Float64Array }[];
function pack(row: Row): Table {
  const F = row.length, mips: Float32Array[] = [];
  // Every wave is as loud as the others, so that a glide only changes the colour.
  const loud = row.map(({ a, b }) => { let s = 0; for (let h = 1; h <= HARMS; h++) s += a[h] * a[h] + b[h] * b[h]; return Math.sqrt(s / 2) || 1; });
  for (let j = 0, H = HARMS; H >= 1; j++, H >>= 1) { const n = Math.max(64, SIZE >> j), out = new Float32Array(F * n); row.forEach(({ a, b }, f) => { const re = new Float64Array(n), im = new Float64Array(n), g = 0.36 / loud[f]; for (let h = 1; h <= H; h++) { const x = (a[h] * g) / 2, y = (b[h] * g) / 2; re[h] += x; im[h] -= y; re[n - h] += x; im[n - h] += y; } fft(re, im, true); for (let i = 0; i < n; i++) out[f * n + i] = re[i]; }); mips.push(out); }
  return { frames: F, mips };
}
/** From a formula for the wave itself. */
const drawn = (fn: (x: number, t: number) => number, F = FRAMES): Row => Array.from({ length: F }, (_, f) => { const re = new Float64Array(SIZE), im = new Float64Array(SIZE), t = F > 1 ? f / (F - 1) : 0; for (let i = 0; i < SIZE; i++) re[i] = fn(i / SIZE, t); fft(re, im); const a = new Float64Array(HARMS + 1), b = new Float64Array(HARMS + 1); for (let h = 1; h <= HARMS; h++) { a[h] = (2 * re[h]) / SIZE; b[h] = (-2 * im[h]) / SIZE; } return { a, b }; });
/** From a formula for how loud every overtone is, and where it starts (in turns). */
const toned = (fn: (h: number, t: number) => number | [number, number], F = FRAMES): Row => Array.from({ length: F }, (_, f) => { const a = new Float64Array(HARMS + 1), b = new Float64Array(HARMS + 1), t = F > 1 ? f / (F - 1) : 0; for (let h = 1; h <= HARMS; h++) { const v = fn(h, t), [g, p] = typeof v === 'number' ? [v, 0] : v; a[h] = g * Math.sin(TAU * p); b[h] = g * Math.cos(TAU * p); } return { a, b }; });

const sin = (x: number) => Math.sin(TAU * x), saw = (x: number) => 1 - 2 * (x - Math.floor(x)), sq = (x: number, w = 0.5) => (x - Math.floor(x) < w ? 1 : -1), mix = (a: number, b: number, t: number) => a + (b - a) * t, hump = (x: number, w: number) => Math.exp(-(x * x) / (2 * w * w)), tri = (x: number) => 4 * Math.abs(((x + 0.75) % 1) - 0.5) - 1;
const dice = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
/** A place on a path through a few things. */
const along = <T,>(l: T[], t: number, f: (a: T, b: T, k: number) => number) => { const p = t * (l.length - 1), i = Math.min(l.length - 2, Math.floor(p)); return f(l[i], l[i + 1], p - i); };
/** Mouth shapes: where they ring, how loud, how wide. */
const MOUTH = { a: [[800, 1], [1150, 0.6], [2900, 0.25], [3900, 0.12]], e: [[430, 1], [2000, 0.5], [2700, 0.3], [3500, 0.12]], i: [[300, 1], [2300, 0.35], [3000, 0.3], [3700, 0.1]], o: [[450, 1], [800, 0.55], [2830, 0.12], [3500, 0.05]], u: [[325, 1], [700, 0.35], [2530, 0.06], [3500, 0.03]] };
const mouth = (path: (keyof typeof MOUTH)[], base = 110, wide = 90) => (h: number, t: number) => { const f = h * base; let s = 0.012 / h; for (let q = 0; q < 4; q++) s += along(path, t, (a, b, k) => { const [f0, g0] = MOUTH[a][q], [f1, g1] = MOUTH[b][q], F = f0 * (f1 / f0) ** k; return mix(g0, g1, k) * hump(f - F, wide + F * 0.045); }); return s; };

/** All tables by group. The place in the list is what a project keeps, so new ones go to the end. */
export const TABLES: { name: string; group: string; make: () => Row }[] = [
  { name: 'Four shapes', group: 'Plain', make: () => drawn((x, t) => along([sin, tri, (y: number) => saw(y), (y: number) => sq(y)], t, (a, b, k) => mix(a(x), b(x), k))) },
  { name: 'Pulse', group: 'Plain', make: () => drawn((x, t) => sq(x, 0.5 - t * 0.47)) },
  { name: 'Sine to ramp', group: 'Plain', make: () => toned((h, t) => (h === 1 ? 1 : t > 0 ? (1 / h) * Math.min(1, Math.max(0, t * 40 - (h - 1) * (1.05 - t))) : 0)) },
  { name: 'Hollow to full', group: 'Plain', make: () => toned((h, t) => (h % 2 ? 1 / h : t / h)) },
  { name: 'Warm ramp', group: 'Plain', make: () => toned((h, t) => (1 / h) / (1 + (h / (3 + t * t * 160)) ** 3)) },
  { name: 'Round pulse', group: 'Plain', make: () => toned((h, t) => (Math.sin(Math.PI * h * (0.5 - t * 0.42)) / h) / (1 + (h / 40) ** 2)) },
  { name: 'Two ramps', group: 'Plain', make: () => drawn((x, t) => (saw(x) + saw(x + t * 0.5)) / 2 + 0.02 * sin(x)) },
  { name: 'Resonant sweep', group: 'Filtered', make: () => toned((h, t) => { const c = 1.5 * 90 ** t; return (1 / h) * (1 / (1 + (h / c) ** 4)) + (2.2 / Math.sqrt(c)) * hump((h - c) / c, 0.09) * 0.5; }) },
  { name: 'Acid', group: 'Filtered', make: () => toned((h, t) => { const c = 2 * 40 ** t; return ((h % 2 ? 1 : 0.25) / h) * (1 / (1 + (h / c) ** 6)) + 0.7 * hump((h - c) / c, 0.05) / Math.sqrt(c); }) },
  { name: 'High pass', group: 'Filtered', make: () => toned((h, t) => { const c = 60 ** t; return (1 / h) * ((h / c) ** 2 / (1 + (h / c) ** 2)); }) },
  { name: 'Moving notch', group: 'Filtered', make: () => toned((h, t) => { const c = 2 * 40 ** t; return (1 / h) * (1 - hump(Math.log2(h / c), 0.5)); }) },
  { name: 'Comb', group: 'Filtered', make: () => toned((h, t) => (1 / h) * Math.abs(Math.cos(Math.PI * h * (0.02 + t * 0.48)))) },
  { name: 'Vowels', group: 'Voices', make: () => toned(mouth(['a', 'e', 'i', 'o', 'u'])) },
  { name: 'Ah to oh', group: 'Voices', make: () => toned(mouth(['a', 'o', 'u'], 130, 120)) },
  { name: 'Ee and oo', group: 'Voices', make: () => toned(mouth(['i', 'u', 'i'], 90, 70)) },
  { name: 'Choir', group: 'Voices', make: () => toned((h, t) => [mouth(['u', 'a', 'o'], 200, 180)(h, t), dice(h * 3.1)]) },
  { name: 'Throat', group: 'Voices', make: () => toned((h, t) => { const f = 6 + t * 10; return 0.5 / h + 0.6 * hump(h - Math.round(f), 0.6) + 0.12 * hump(h - 24, 4); }) },
  { name: 'Growl', group: 'Voices', make: () => drawn((x, t) => { const f = 2 + t * 9; return Math.tanh(3 * (Math.exp(-x * 5) * sin(x * f) + 0.5 * Math.exp(-x * 3) * sin(x * f * 2.3 + t))); }) },
  { name: 'Robot mouth', group: 'Voices', make: () => drawn((x, t) => { const f = 1 + t * 14; return Math.exp(-x * 4) * sin(x * f) + 0.5 * Math.exp(-((x + 0.5) % 1) * 6) * sin(x * f * 1.5); }) },
  { name: 'Glass mallet', group: 'Struck', make: () => toned((h, t) => [1, 4, 9, 16, 23].reduce((s, q, i) => s + (h === q ? 1 / (1 + i) ** (1.8 - t * 1.6) : 0), 0)) },
  { name: 'Bells', group: 'Struck', make: () => toned((h, t) => [2, 5, 7, 11, 13, 17, 23, 29].reduce((s, q, i) => s + hump(h - q, 0.3) * (0.3 + 0.7 * Math.abs(Math.sin(i * 1.3 + t * 4))) / Math.sqrt(1 + i), h === 1 ? 0.5 : 0)) },
  { name: 'Metal', group: 'Struck', make: () => toned((h, t) => [(dice(h) > 0.72 - t * 0.25 ? 1 : 0.03) / h ** (0.95 - t * 0.5), dice(h + 9)]) },
  { name: 'Plucked', group: 'Struck', make: () => toned((h, t) => Math.abs(Math.sin(Math.PI * h * (0.07 + t * 0.4))) / h ** 1.15) },
  { name: 'Tines', group: 'Struck', make: () => toned((h, t) => (h === 1 ? 1 : 0) + (h === 2 ? 0.25 : 0) + t * (h === 14 ? 0.5 : h === 13 || h === 15 ? 0.22 : h === 7 ? 0.2 : 0)) },
  { name: 'Drawbars', group: 'Blown', make: () => toned((h, t) => [1, 2, 3, 4, 6, 8, 10, 12, 16].reduce((s, q, i) => s + (h === q ? Math.max(0, 1 - Math.abs(i - t * 8) * 0.24) + (i < 2 ? 0.4 : 0) : 0), 0)) },
  { name: 'Brass', group: 'Blown', make: () => toned((h, t) => { const c = 2 + t * 26; return (1 / h ** 0.6) / (1 + (h / c) ** 3.2); }) },
  { name: 'Reed', group: 'Blown', make: () => toned((h, t) => ((h % 2 ? 1 : 0.12 + t * 0.6) / h ** 0.8) / (1 + (h / (9 + t * 20)) ** 3)) },
  { name: 'Pipe', group: 'Blown', make: () => toned((h, t) => (h === 1 ? 1 : 0) + (t * 0.8 * (h % 2 ? 1 : 0.35)) / h ** 1.6) },
  { name: 'Bowed', group: 'Blown', make: () => toned((h, t) => [(1 / h) * (0.45 + 0.55 * Math.abs(Math.sin(h * (0.7 + t * 0.6)))) * (1 + 2 * hump(h - 9, 3) + 1.6 * hump(h - 21, 5)) / (1 + (h / 60) ** 2), 0]) },
  { name: 'Bent sine', group: 'Digital', make: () => drawn((x, t) => sin(x + t * 1.2 * sin(x))) },
  { name: 'Bent twice', group: 'Digital', make: () => drawn((x, t) => sin(x + t * 1.0 * sin(x * 2))) },
  { name: 'Bent by three', group: 'Digital', make: () => drawn((x, t) => sin(x + t * 0.9 * sin(x * 3 + t * 0.25))) },
  { name: 'Bent high', group: 'Digital', make: () => drawn((x, t) => sin(x + t * 0.55 * sin(x * 7))) },
  { name: 'Bent and bent', group: 'Digital', make: () => drawn((x, t) => sin(x + t * 0.7 * sin(x * 2 + t * 0.6 * sin(x * 5)))) },
  { name: 'Folded', group: 'Digital', make: () => drawn((x, t) => Math.sin((1 + t * 9) * Math.sin(TAU * x) * 1.4)) },
  { name: 'Folded ramp', group: 'Digital', make: () => drawn((x, t) => Math.sin((0.5 + t * 6) * Math.PI * saw(x))) },
  { name: 'Hard sync', group: 'Digital', make: () => drawn((x, t) => saw(x * (1 + t * 7)) * (1 - x ** 8)) },
  { name: 'Sine sync', group: 'Digital', make: () => drawn((x, t) => sin(x * (1 + t * 11)) * (1 - x) ** 0.6) },
  { name: 'Driven', group: 'Digital', make: () => drawn((x, t) => Math.tanh((1 + t * t * 24) * (sin(x) + 0.35 * sin(x * 2 + 0.1)))) },
  { name: 'Stairs', group: 'Digital', make: () => drawn((x, t) => { const n = 2 + Math.round((1 - t) ** 2 * 30); return Math.round(sin(x) * n) / n; }) },
  { name: 'Chip', group: 'Digital', make: () => drawn((x, t) => { const k = Math.floor(x * 32), f = t * 7, a = Math.floor(f); const v = (s: number) => Math.round(((dice(k * 3 + s * 41) * 0.5 + (sin((k + 0.5) / 32 * (1 + (s % 3))) * 0.5 + 0.5) * 0.7)) * 15) / 7.5 - 1; return mix(v(a), v(a + 1), f - a); }) },
  { name: 'One by one', group: 'Overtones', make: () => toned((h, t) => { const c = 1 + t * 31; return (h === 1 ? 0.5 : 0) + Math.max(0, 1 - Math.abs(h - c)) + 0.01 / h; }) },
  { name: 'Octaves', group: 'Overtones', make: () => toned((h, t) => { const l = Math.log2(h); return l === Math.round(l) && l < 8 ? hump(l - t * 6, 1.3) + (h === 1 ? 0.3 : 0) : 0; }) },
  { name: 'Fifths', group: 'Overtones', make: () => toned((h, t) => { let q = h; while (q % 2 === 0) q /= 2; while (q % 3 === 0) q /= 3; return q === 1 ? h ** -(1.6 - t * 1.4) : 0; }) },
  { name: 'Prime', group: 'Overtones', make: () => toned((h, t) => { for (let q = 2; q * q <= h; q++) if (h % q === 0) return 0; return h ** -(1.4 - t); }) },
  { name: 'Breathing comb', group: 'Overtones', make: () => toned((h, t) => (1 / h ** 0.8) * (0.5 + 0.5 * Math.cos(h * (0.4 + t * 2.4))) ** 3) },
  { name: 'Bright cloud', group: 'Clouds', make: () => toned((h, t) => [hump(Math.log2(h) - 1 - t * 5, 1.2) * (0.3 + dice(h * 1.7)), dice(h * 2.3 + 4)]) },
  { name: 'Drift', group: 'Clouds', make: () => toned((h, t) => { const f = t * 6, a = Math.floor(f), g = (s: number) => dice(h * 1.9 + s * 57) ** 3; return [(h === 1 ? 1 : mix(g(a), g(a + 1), f - a) * 1.6) / h ** 0.75, dice(h)]; }) },
  { name: 'Dirt', group: 'Clouds', make: () => toned((h, t) => [(1 / h ** (1.3 - t * 0.9)) * (0.4 + dice(h * 7.7)), dice(h * 5.5) * t]) },
  { name: 'Aurora', group: 'Clouds', make: () => toned((h, t) => [(1 / h ** 0.9) * (0.15 + Math.max(0, Math.sin(h * 0.33 - t * 8)) ** 2 + 0.6 * Math.max(0, Math.sin(h * 0.11 + t * 5)) ** 4), h * h * 0.013 * t]) },
];
const made = new Map<number, Table>();
/** A table, worked out the first time it is wanted. That takes a few milliseconds. */
export const tableOf = (i: number): Table => { const n = TABLES[Math.round(i)] ? Math.round(i) : 0; let t = made.get(n); if (!t) made.set(n, (t = pack(TABLES[n].make()))); return t; };
/** One wave of a table for a picture. */
export function waveAt(i: number, pos: number, out: Float32Array) { const t = tableOf(i), m = t.mips[2], n = m.length / t.frames, at = Math.min(1, Math.max(0, pos)) * (t.frames - 1), a = Math.floor(at), b = Math.min(t.frames - 1, a + 1), f = at - a; for (let k = 0; k < out.length; k++) { const j = Math.floor((k / out.length) * n); out[k] = m[a * n + j] * (1 - f) + m[b * n + j] * f; } return out; }
