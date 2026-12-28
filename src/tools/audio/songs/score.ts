import { uid } from '../../media/small';
import type { Note } from '../scales';

/* Writing music as text: notes, chords by name, and the ways of playing them. */

const STEP: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const rootOf = (s: string) => STEP[s[0]!]! + (s[1] === '#' ? 1 : s[1] === 'b' ? -1 : 0);
/** `C4` is the middle of the piano. */
export const keyOf = (s: string) => { const m = /^([A-G][#b]?)(-?\d)$/.exec(s); if (!m) throw new Error(`${s} is not a note`); return rootOf(m[1]!) + 12 * (Number(m[2]) + 1); };
export const put = (p: number, t: number, d: number, v: number): Note => ({ id: uid(), p, t, d, v: Math.min(1, Math.max(0.05, v)) });
/** One in so many, the same every time. A player is never quite even. */
const human = (n: number) => { const x = Math.sin(n * 127.1 + 31.7) * 43758.5453; return x - Math.floor(x) - 0.5; };

/** A melody: `C4:1.5` is a note and how many beats it lasts, `C4+E4:2` sounds together, `-:1` is a rest, `!` is louder, `?` softer, and `|` is only there to read it by. */
export function tune(text: string, v = 0.75, o: { long?: number; up?: number; touch?: number } = {}): Note[] {
  let t = 0, n = 0; const l: Note[] = []; for (const w of text.split(/\s+/)) { if (!w || w === '|') continue; const m = /^(-|[A-G][#b]?\d(?:\+[A-G][#b]?\d)*)(?::([\d.]+))?([!?]*)$/.exec(w); if (!m) throw new Error(`${w} cannot be read`); const d = Number(m[2] ?? 1), loud = v + 0.12 * (m[3]!.split('!').length - 1) - 0.14 * (m[3]!.split('?').length - 1) + human(n++) * (o.touch ?? 0.06); if (m[1] !== '-') for (const p of m[1]!.split('+')) l.push(put(keyOf(p) + (o.up ?? 0), t, d * (o.long ?? 0.98), loud)); t += d; } return l;
}
/** How many beats a melody has. */
export const beats = (text: string) => text.split(/\s+/).filter((w) => w && w !== '|').reduce((s, w) => s + Number(/:([\d.]+)/.exec(w)?.[1] ?? 1), 0);

const KIND: Record<string, number[]> = { '': [0, 4, 7], m: [0, 3, 7], 5: [0, 7, 12], 6: [0, 4, 7, 9], m6: [0, 3, 7, 9], 7: [0, 4, 7, 10], m7: [0, 3, 7, 10], maj7: [0, 4, 7, 11], maj9: [0, 4, 7, 11, 14], m9: [0, 3, 7, 10, 14], 9: [0, 4, 7, 10, 14], 13: [0, 4, 10, 14, 21], '7b9': [0, 4, 7, 10, 13], add9: [0, 4, 7, 14], madd9: [0, 3, 7, 14], sus4: [0, 5, 7], sus2: [0, 2, 7], dim: [0, 3, 6], dim7: [0, 3, 6, 9], m7b5: [0, 3, 6, 10], aug: [0, 4, 8] };
export interface Chord { root: number; low: number; keys: number[]; t: number; d: number }
/** `Gm:3 Ab:3 Cm/G:6`, each chord with its beats. */
export function road(text: string): Chord[] { let t = 0; return text.split(/\s+/).filter((w) => w && w !== '|').map((w) => { const m = /^([A-G][#b]?)([^/:]*)(?:\/([A-G][#b]?))?(?::([\d.]+))?$/.exec(w), k = m && KIND[m[2]!]; if (!m || !k) throw new Error(`${w} is not a chord`); const root = rootOf(m[1]!), d = Number(m[4] ?? 4), c = { root, low: m[3] ? rootOf(m[3]) : root, keys: k.map((x) => root + x), t, d }; t += d; return c; }); }
const about = (p: number, mid: number) => { let q = p % 12; while (q < mid - 6) q += 12; return q; };
/** Each chord near the one before, so that the hands hardly move. */
export function voiced(l: Chord[], n: number, mid: number): number[][] { let was = mid; return l.map((c) => { const all: number[] = []; for (const k of c.keys) for (let q = ((k % 12) + 12) % 12; q < 120; q += 12) all.push(q); all.sort((a, b) => a - b); let best: number[] = [], far = 1e9; for (let i = 0; i + n <= all.length; i++) { const x = all.slice(i, i + n), a = x.reduce((p, q) => p + q, 0) / n, w = Math.abs(a - was) + Math.abs(a - mid) * 0.35; if (w < far) { far = w; best = x; } } was = best.reduce((p, q) => p + q, 0) / n; return best; }); }
/** Chords, held or struck at the given moments of every bar: when, how long, how hard. */
export function chords(l: Chord[], o: { n?: number; mid?: number; v?: number; at?: [number, number, number?][]; bar?: number; roll?: number } = {}): Note[] {
  const { n = 4, mid = 62, v = 0.6, bar = 4, roll = 0 } = o, keys = voiced(l, n, mid); return l.flatMap((c, i) => (o.at ? Array.from({ length: Math.ceil(c.d / bar) }, (_, b) => o.at!.map(([t, d, h]) => [b * bar + t, d, h ?? 1] as const)).flat().filter(([t]) => t < c.d) : [[0, c.d * 0.99, 1] as const]).flatMap(([t, d, h], j) => keys[i]!.map((p, k) => put(p, c.t + t + k * roll, Math.min(d, c.d - t) - k * roll, v * h + human(i * 7 + j * 3 + k) * 0.07))));
}
/** The low part: `0` is the root, `1` the fifth, `2` the root an octave up, `3` the third or whatever comes second in the chord, played at the moments of every bar. */
export function low(l: Chord[], at: [number, number, number?, number?][], o: { mid?: number; v?: number; bar?: number } = {}): Note[] { const { mid = 36, v = 0.8, bar = 4 } = o; return l.flatMap((c) => Array.from({ length: Math.ceil(c.d / bar) }, (_, b) => at.map(([t, d, which = 0, h = 1]) => { const r = about(c.low, mid); return [b * bar + t, d, which === 1 ? r + 7 : which === 2 ? r + 12 : which === 3 ? r + ((c.keys[1]! - c.root + 120) % 12) : r, h] as const; })).flat().filter(([t]) => t < c.d).map(([t, d, p, h], i) => put(p, c.t + t, Math.min(d, c.d - t), v * h + human(i + c.t) * 0.05))); }
/** The chord one key after the other. `way` says which one is next, `step` how fast, and the first of every `lean` is played harder. */
export function run(l: Chord[], step: number, way: number[], o: { n?: number; mid?: number; v?: number; lean?: number; long?: number; grow?: number } = {}): Note[] { const { n = 5, mid = 72, v = 0.62, lean = 4, long = 0.95, grow = 0 } = o, keys = voiced(l, n, mid), end = l[l.length - 1]!.t + l[l.length - 1]!.d; return l.flatMap((c, i) => Array.from({ length: Math.round(c.d / step) }, (_, j) => { const t = c.t + j * step; return put(keys[i]![way[Math.round(t / step) % way.length]! % n]!, t, step * long, (v + (Math.round(t / step) % lean ? 0 : 0.16) + human(j + i * 13) * 0.08) * (1 - grow + grow * (t / end))); })); }
/** Drums by letter, as in the ideas: an X is loud, an x plain, an o soft. */
const PAD: Record<string, number> = { K: 36, R: 37, S: 38, C: 39, T: 40, L: 41, H: 42, G: 43, P: 44, M: 45, O: 46, U: 47, V: 48, X: 49, B: 50, D: 51 };
export function drums(text: string, step = 0.25): Note[] { return text.trim().split('\n').flatMap((line) => { const [pad, ...rest] = line.trim().split(/\s+/); return [...rest.join('')].flatMap((c, i) => (c === '-' ? [] : [put(PAD[pad!]!, i * step, step * 0.9, (c === 'X' ? 0.98 : c === 'x' ? 0.78 : 0.46) + human(i * 3 + pad!.charCodeAt(0)) * 0.06)])); }); }
/** Moves everything by some keys, or later. */
export const by = (l: Note[], keys: number, late = 0, v = 1): Note[] => l.map((n) => ({ ...n, id: uid(), p: n.p + keys, t: n.t + late, v: Math.min(1, n.v * v) }));
/** The same thing over and over until it fills the beats. */
export const fill = (l: Note[], span: number, all: number): Note[] => Array.from({ length: Math.ceil(all / span) }, (_, i) => l.map((n) => ({ ...n, id: uid(), t: n.t + i * span })).filter((n) => n.t < all - 1e-6)).flat();
/** As with the pedal down: every note rings until its bar is over. */
export const pedal = (l: Note[], bar: number): Note[] => l.map((n) => ({ ...n, d: Math.max(n.d, Math.ceil((n.t + 1e-6) / bar) * bar - n.t - 0.02) }));
