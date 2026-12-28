import { drive, formula, noise } from './formula';

/** Values that change over time, for sliders in the video studio and knobs in the audio studio. */
export type How = 'line' | 'smooth' | 'hold' | 'free' | 'bounce' | 'spring';
/** A handle beside a point: seconds along, and up or down as a share of the slider's travel. */
export type Handle = [number, number];
/** A point on a curve. `how` and `bend` shape the way to the next one. When that way is `free` it follows this point's `out` and the next one's `into`. */
export interface Key { t: number; v: number; how?: How; /** It follows something in a film: the value goes on when the next picture of the film comes, which is after this many seconds, and stands still until then as the picture does. */ beat?: number; bend?: number; out?: Handle; into?: Handle; /** Its two handles turn on their own. */ loose?: boolean; /** The first point of a clip: wherever the layer is when it starts. */ live?: boolean; /** A step from the start, not a place. */ by?: boolean; /** A drawn curve or outline, for a row that holds those instead of numbers. */ p?: [number, number][] }
export type Keys = Record<string, Key[]>;
/** Something that keeps changing a value by itself, on top of its points. `at` is where its time starts. */
export type Fn = { id: string; off?: boolean; at: number } & (
  | { kind: 'wiggle'; rate: number; amount: number; rough: number; seed: number }
  | { kind: 'wave'; rate: number; amount: number; shape: 'sine' | 'triangle' | 'square' | 'saw' }
  | { kind: 'loop'; way: 'repeat' | 'back' | 'on' }
  | { kind: 'steps'; rate: number }
  | { kind: 'drift'; amount: number }
  | { kind: 'formula'; text: string; seed: number }
);
export type Fns = Record<string, Fn[]>;
/** Two points closer than this are the same one. */
export const SAME = 1 / 45;

/** How far a slider goes. `log` is for pitches and such, where every doubling is the same step; `scale` turns a value into the number shown. */
export interface Span { min: number; max: number; log?: boolean; /** Whole steps only. */ whole?: boolean; scale?: number }
/** Where a value is on the slider, 0 being the bottom and 1 the top, and back. */
export const upTo = (r: Span, v: number) => (r.log ? Math.log(Math.max(v, r.min * 1e-3) / r.min) / Math.log(r.max / r.min) : (v - r.min) / (r.max - r.min));
export const downTo = (r: Span, p: number) => { const v = r.log ? r.min * (r.max / r.min) ** p : r.min + (r.max - r.min) * p; return r.whole ? Math.round(v) : v; };
export const upOf = (r: Span, v: number) => Math.min(1, Math.max(0, upTo(r, v)));
export const downOf = (r: Span, p: number) => downTo(r, Math.min(1, Math.max(0, p)));

const bounce = (x: number): number => { const n = 7.5625, d = 2.75; if (x < 1 / d) return n * x * x; if (x < 2 / d) return n * (x - 1.5 / d) ** 2 + 0.75; if (x < 2.5 / d) return n * (x - 2.25 / d) ** 2 + 0.9375; return n * (x - 2.625 / d) ** 2 + 0.984375; };
const shape = (p: number, k: Key) => {
  switch (k.how) {
    case 'hold': return 0; case 'smooth': return p * p * (3 - 2 * p); case 'bounce': return bounce(p); case 'spring': return p <= 0 ? 0 : 1 + 2 ** (-9 * p) * Math.sin((p * 9 - 0.75) * ((2 * Math.PI) / 3));
    default: return !k.bend ? p : k.bend > 0 ? p ** (1 + k.bend * 4) : 1 - (1 - p) ** (1 - k.bend * 4);
  }
};
export const outOf = (a: Key, b: Key): Handle => { const len = b.t - a.t; return a.out ? [Math.min(len, Math.max(0, a.out[0])), a.out[1]] : [len / 3, 0]; };
export const intoOf = (a: Key, b: Key): Handle => { const len = b.t - a.t; return b.into ? [Math.max(-len, Math.min(0, b.into[0])), b.into[1]] : [-len / 3, 0]; };
const free = (a: Key, b: Key, t: number, p0: number, p3: number) => {
  const len = b.t - a.t, o = outOf(a, b), i = intoOf(a, b), x1 = o[0] / len, x2 = 1 + i[0] / len, x = (t - a.t) / len; let lo = 0, hi = 1, s = x;
  for (let n = 0; n < 22; n++) { const q = 1 - s, at = 3 * q * q * s * x1 + 3 * q * s * s * x2 + s * s * s; if (at < x) lo = s; else hi = s; s = (lo + hi) / 2; }
  const q = 1 - s; return q * q * q * p0 + 3 * q * q * s * (p0 + o[1]) + 3 * q * s * s * (p3 + i[1]) + s * s * s * p3;
};
/** The value of the points alone at a time. */
export function valueAt(keys: Key[], t: number, r: Span): number {
  const n = keys.length; if (t <= keys[0].t) return keys[0].v; if (t >= keys[n - 1].t) return keys[n - 1].v;
  let lo = 0, hi = n - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (keys[m].t <= t) lo = m; else hi = m; } const a = keys[lo], b = keys[hi]; if (a.how === 'hold') return a.v;
  if (a.beat) t = Math.min(b.t, a.t + Math.floor((t - a.t) / a.beat + 0.05) * a.beat); const p0 = upTo(r, a.v), p3 = upTo(r, b.v); if (a.how === 'free') return downOf(r, free(a, b, t, p0, p3));
  const p = p0 + (p3 - p0) * shape((t - a.t) / (b.t - a.t), a); return a.how === 'spring' ? downOf(r, p) : downTo(r, p);
}

/** The value at a time with everything counted: the slider, its points and its functions. */
export function run(keys: Key[] | undefined, fns: Fn[] | undefined, base: number, time: number, r: Span): number {
  const on = fns?.filter((f) => !f.off), plain = (x: number) => (keys?.length ? valueAt(keys, x, r) : base); if (!on?.length) return plain(time);
  let t = time; for (const f of on) if (f.kind === 'steps') t = Math.floor((t - f.at) * f.rate + 1e-6) / f.rate + f.at;
  const looped = (x: number, way: 'repeat' | 'back' | 'on') => {
    if (!keys || keys.length < 2) return upTo(r, plain(x)); const a = keys[0], b = keys[keys.length - 1], len = b.t - a.t; if (x <= b.t) return upTo(r, plain(x));
    const n = Math.floor((x - a.t) / len), into = x - a.t - n * len; return upTo(r, plain(a.t + (way === 'back' && n % 2 ? len - into : into))) + (way === 'on' ? n * (upTo(r, b.v) - upTo(r, a.v)) : 0);
  };
  const loop = on.find((f) => f.kind === 'loop'); let p = loop ? looped(t, loop.way) : upTo(r, plain(t)); const scale = r.scale ?? 1; let typed = false;
  for (const f of on) {
    const x = t - f.at;
    if (f.kind === 'wiggle') p += f.amount * noise(f.seed, x * f.rate, f.rough);
    else if (f.kind === 'wave') { const c = x * f.rate, q = c - Math.floor(c); p += f.amount * (f.shape === 'sine' ? Math.sin(c * 2 * Math.PI) : f.shape === 'square' ? (q < 0.5 ? 1 : -1) : f.shape === 'saw' ? q * 2 - 1 : 1 - 4 * Math.abs(((q + 0.25) % 1) - 0.5)); }
    else if (f.kind === 'drift') p += f.amount * x;
    else if (f.kind === 'formula') {
      typed = true;
      const v = drive(formula(f.text), { value: downTo({ ...r, whole: false }, p) * scale, time: x, seed: f.seed, at: (s) => plain(s + f.at) * scale, loop: (way) => downTo(r, looped(t, way)) * scale });
      if (Number.isFinite(v)) p = r.log && v / scale <= 0 ? 0 : upTo(r, v / scale);
    }
  }
  const v = downOf(r, p); return typed ? +v.toPrecision(12) : v;
}

export const keyNear = (keys: Key[] | undefined, t: number) => keys?.find((k) => Math.abs(k.t - t) < SAME);
export const putKey = (keys: Key[] | undefined, t: number, v: number, how?: How): Key[] => { const had = keyNear(keys, t); return had ? keys!.map((k) => (k === had ? { ...k, v } : k)) : [...(keys ?? []), { t, v, how }].sort((a, b) => a.t - b.t); };
/** Points and functions moved along in time together, and stretched before that. */
export const moveKeys = (x: { keys?: Keys; fns?: Fns }, by: number, long = 1): { keys?: Keys; fns?: Fns } => ({
  keys: x.keys && Object.fromEntries(Object.entries(x.keys).map(([id, l]) => [id, l.map((k) => ({ ...k, t: k.t * long + by, ...(long !== 1 && { ...(k.beat && { beat: k.beat * long }), out: k.out && ([k.out[0] * long, k.out[1]] as Handle), into: k.into && ([k.into[0] * long, k.into[1]] as Handle) }) }))])),
  fns: x.fns && Object.fromEntries(Object.entries(x.fns).map(([id, l]) => [id, l.map((f) => ({ ...f, at: f.at * long + by }))])),
});

/** One curve as the editor shows it. */
export interface Lane extends Span {
  id: string; name: string; group?: string; /** The groups it is in, from the outside in. */ path?: string[]; /** Holds drawn curves, which have no single number. */ form?: boolean; hue?: string; /** Something else sets its value, so its points rest. */ fed?: { name: string; off: () => void; bake: () => void }; keys: Key[]; fns: Fn[]; /** The slider's own value, used while there are no points. */ base: number; show: (v: number) => string;
  /** From the curve's time to the timeline's, and back. */ at: (t: number) => number; of: (s: number) => number; /** The stretch of the timeline it counts for. */ from: number; to: number;
}
