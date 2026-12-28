import { agreed, back, looks, seen, slackOf, spot, away, type Path, type Shot } from './camera';
import { unzoomed } from './refine';

/* A lens that gets longer or shorter during a shot. In the picture that looks nearly like going forward: everything streams away from the middle. But who walks or drives does so all the time, and a zoom begins and ends. */
const mid = (l: number[]) => [...l].sort((a, b) => a - b)[l.length >> 1] ?? 0;
/** By how much the picture grows from one to the next, as a logarithm, as most of the spots agree. */
export function growth(paths: Path[], count: number, wide = 3): number[] {
  const rate = Array.from({ length: count }, (_, k) => { const a = Math.max(0, k - wide), b = Math.min(count - 1, k + wide), l = paths.flatMap((p): [number, number, number, number][] => { const u = seen(p, a), v = seen(p, b); return u && v ? [[u[0], u[1], v[0], v[1]]] : []; }), m = l.length > 8 && b > a ? agreed(l, true) : null; return m ? Math.log(Math.hypot(m[0], m[3])) / (b - a) : 0; });
  return rate.map((_, k) => mid(rate.slice(Math.max(0, k - 2), k + 3)));
}
const summed = (rate: number[]) => { const out = [0]; for (let k = 1; k < rate.length; k++) out.push(out[k - 1] + (rate[k - 1] + rate[k]) / 2); return out; };
/** What the lens may have done: a zoom that begins or ends during the shot, or one that goes on through all of it. None when the picture never grows or shrinks much faster than usual. */
export function zooms(paths: Path[], count: number): number[][] {
  if (count < 16) return []; const rate = growth(paths, count), usual = mid(rate), off = rate.map((r) => Math.abs(r - usual)), loose = Math.max(0.0014, 3 * mid(off.filter((x) => x <= mid(off)))), quiet = off.map((x) => x < loose), out: number[][] = [];
  // Between two quiet stretches the way of the camera goes on as before, and what is more than that is the lens.
  const base = (k: number) => { let a = k, b = k; while (a >= 0 && !quiet[a]) a--; while (b < count && !quiet[b]) b++; const l = (i: number, d: number) => { const v: number[] = []; for (let j = i; j >= 0 && j < count && v.length < 8; j += d) if (quiet[j]) v.push(rate[j]); return mid(v); }; return a < 0 && b >= count ? usual : a < 0 ? l(b, 1) : b >= count ? l(a, -1) : l(a, -1) + ((l(b, 1) - l(a, -1)) * (k - a)) / (b - a || 1); }, over = rate.map((r, k) => (quiet[k] ? 0 : r - base(k)));
  for (let k = 0; k < count; ) { if (!over[k]) { k++; continue; } let j = k, sum = 0; while (j < count && over[j] && Math.sign(over[j]) === Math.sign(over[k])) sum += over[j++]; if (Math.abs(sum) < 0.05 || j - k < 4) for (let i = k; i < j; i++) over[i] = 0; else { /* It begins and ends softly, below what stands out. */ for (const d of [-1, 1]) for (let i = d < 0 ? k - 1 : j, n = 0; i >= 0 && i < count && n < 12; i += d, n++) { const x = rate[i] - base(i); if (over[i] || Math.sign(x) !== Math.sign(sum) || Math.abs(x) < 0.0003) break; over[i] = x; } } k = Math.max(j, k + 1); }
  if (over.some((x) => x)) out.push(summed(over)); const all = summed(rate); if (Math.max(...all) - Math.min(...all) > 0.2) out.push(all); return out;
}
/** How well an answer explains what was seen, 0 to 1: how many of the spots fit, and how closely. */
function explained(paths: Path[], a: { shots: Shot[]; focal: number }, /** Counts how far off it is in the picture as it was seen, not as it would be without the zoom. */ inPicture = false): number {
  const n = a.shots.length, far = away(a.shots); let sum = 0, all = 0; for (const p of a.shots.some((x) => x.z) ? unzoomed(paths, a.shots.map((x) => Math.log(x.z ?? 1))) : paths) { if (p.at.length < 24 || p.from >= n) continue; const l = looks(p, a.shots, 14); if (l.length < 4) continue; all++; sum += Math.max(0, 1 - (spot(l, a.focal, far).e * (inPicture ? a.shots[Math.min(n - 1, p.from + (p.at.length >> 2))].z ?? 1 : 1)) / (0.0016 + 0.008 * slackOf(l))); } return sum / Math.max(1, all);
}
/** How much the camera changes its pace and its way. A zoom taken for a move makes it rush forward for a moment. */
export function uneven(shots: Shot[]): number {
  const e = shots.map((s) => back(s.r, s.t)), w = Math.max(2, Math.round(e.length / 16)), v = e.slice(w).map((x, k) => x.map((q, j) => q - e[k][j])), all = v.reduce((a, x) => a + Math.hypot(...x), 0); return all ? v.slice(w).reduce((a, x, k) => a + Math.hypot(...x.map((q, j) => q - v[k][j])), 0) / all : 0;
}
/** Whether a camera that stands still and zooms explains it as well as one that moves. Then it stood still: to look the same without a zoom, everything would have to lie on one flat wall that the camera goes straight at. */
export const stood = (paths: Path[], a: { shots: Shot[]; focal: number; turns: boolean }, moved: { shots: Shot[]; focal: number; turns: boolean }) => a.turns && !moved.turns && explained(paths, a, true) > 0.8 * explained(paths, moved);
/** Which of two answers to believe: the one that explains more, with a camera that goes more evenly. */
export const merit = (paths: Path[], a: { shots: Shot[]; focal: number; turns: boolean }) => explained(paths, a) * (0.02 + (a.turns ? 0.1 : uneven(a.shots))) ** -0.25;
