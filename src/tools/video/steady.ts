import type { Key } from '../media/keys';
import { WIDE, agreed, spotter, walk } from './camera';

/** Leaves out moments that lie on the straight line between their neighbours, for many values at once. */
export function thinned(l: { t: number; v: number[] }[], off: number): { t: number; v: number[] }[] { if (l.length < 3) return l; const a = l[0], b = l.at(-1)!; let far = 0, at = 0; l.forEach((p, i) => { const k = (p.t - a.t) / (b.t - a.t || 1), d = Math.max(...p.v.map((x, j) => Math.abs(x - a.v[j] - (b.v[j] - a.v[j]) * k))); if (d > far) { far = d; at = i; } }); return far <= off ? [a, b] : [...thinned(l.slice(0, at + 1), off).slice(0, -1), ...thinned(l.slice(at), off)]; }
/** Points for one slider. `beat` is how long a picture of the film lasts that they follow. */
export const keysOf = (l: { t: number; v: number[] }[], j: number, beat?: number): Key[] => l.map((p) => ({ t: p.t, v: p.v[j], how: 'line', ...(beat && { beat }) }));

/** How the picture as a whole moves: where it is, how large and how turned at every moment that was looked at. */
export interface Shake { way: number[][]; times: number[]; /** Height of the picture against its width. */ high: number }
/** Watches a stretch of a video. Nothing comes back when `on` calls it off. */
export async function shaken(url: string, a: number, b: number, on: (share: number) => boolean): Promise<Shake | null> {
  const all = Math.max(4, Math.min(600, Math.round((b - a) * 24))), way: number[][] = [], times: number[] = []; let spots: ReturnType<typeof spotter> | undefined, k = 0, high = 1, x = 0, y = 0, z = 0, r = 0;
  const done = await walk(url, Array.from({ length: all + 1 }, (_, i) => a + ((b - a) * i) / all), WIDE, (d, h, share, at) => { times.push(at); spots ??= spotter((high = Math.round(WIDE * h) / WIDE), 120); spots.next(d, WIDE); if (k) { const l = spots.paths.flatMap((p) => { const o = (k - p.from) * 2; return o >= 2 && o < p.at.length ? [[p.at[o - 2], p.at[o - 1], p.at[o], p.at[o + 1]] as [number, number, number, number]] : []; }), m = agreed(l, true); if (m) { const c = m[0], s = m[3], nx = c * x - s * y + m[2], ny = s * x + c * y + m[5]; x = nx; y = ny; z += Math.log(Math.hypot(c, s)); r += Math.atan2(s, c); } } way.push([x, y, z, r]); k++; return on(share); }); return done ? { way, times, high } : null;
}
/** The same for a film of any length. It is watched in pieces short enough to see every picture, and each piece goes on where the last one ended. */
export async function watched(url: string, to: number, on: (share: number) => boolean): Promise<Shake | null> {
  const n = Math.max(1, Math.ceil(to / 24)), out: Shake = { way: [], times: [], high: 1 }; let [X, Y, Z, R] = [0, 0, 0, 0];
  for (let i = 0; i < n; i++) {
    const p = await shaken(url, (to * i) / n, (to * (i + 1)) / n, (q) => on((i + q) / n)); if (!p) return null; out.high = p.high;
    const l = p.way.map(([x, y, z, r]) => { const k = Math.exp(z), c = Math.cos(r) * k, s = Math.sin(r) * k; return [c * X - s * Y + x, s * X + c * Y + y, Z + z, R + r]; }); l.forEach((m, j) => { if (!out.times.length || p.times[j] > out.times.at(-1)! + 1e-3) { out.way.push(m); out.times.push(p.times[j]); } }); if (l.length) [X, Y, Z, R] = l.at(-1)!;
  }
  return out.way.length > 1 ? out : null;
}
/** The opposite of the shaking, and how much larger the picture has to be so that its edges stay out of sight. `how` is 1 for a little, 2 for more and 3 for a picture that stands still. */
export function calmed({ way, times, high }: Shake, how: number): { zoom: number; l: { t: number; v: number[] }[] } {
  const n = way.length - 1;
  const mean = (j: number, i: number) => { if (how >= 3) return way[0][j]; const sd = [0, 8, 22][how]; let s = 0, w = 0; for (let q = Math.max(0, i - sd * 3); q <= Math.min(n, i + sd * 3); q++) { const g = Math.exp(-((q - i) ** 2) / (2 * sd * sd)); s += way[q][j] * g; w += g; } return s / w; };
  // The wanted path after the opposite of the real one, in heights of the picture.
  const put = way.map((m, i) => { const w = [0, 1, 2, 3].map((j) => mean(j, i)), size = Math.exp(w[2] - m[2]), turn = w[3] - m[3], c = Math.cos(turn) * size, s = Math.sin(turn) * size; return [(w[0] - c * m[0] + s * m[1]) / high, (w[1] - s * m[0] - c * m[1]) / high, size, turn]; });
  let need = 1; const asp = 1 / high; for (const [tx, ty, size, turn] of put) for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const X = (i * asp) / 2, Y = j / 2; for (let q = 1; q <= 1.6; q += 0.01) { const px = X / q - tx, py = Y / q - ty, u = (px * Math.cos(-turn) - py * Math.sin(-turn)) / size, v = (px * Math.sin(-turn) + py * Math.cos(-turn)) / size; if (Math.abs(u) <= asp / 2 + 1e-4 && Math.abs(v) <= 0.5 + 1e-4) { need = Math.max(need, q); break; } if (q > 1.58) need = 1.6; } }
  return { zoom: need, l: times.map((t, i) => ({ t, v: [put[i][0] * need, put[i][1] * need, put[i][2] * need, (put[i][3] * 180) / Math.PI] })) };
}
export async function calm(url: string, a: number, b: number, how: number, on: (share: number) => boolean) { const s = await shaken(url, a, b, on); return s && calmed(s, how); }
/** Keyframes for the Transform effect, by the name of its dial. */
export const steadyKeys = (r: { t: number; v: number[] }[]): ['x' | 'y' | 'zoom' | 'angle', Key[]][] => { const l = thinned(r.map((x) => ({ t: x.t, v: [x.v[0], x.v[1], x.v[2], x.v[3] / 60] })), 0.0006); return (['x', 'y', 'zoom', 'angle'] as const).map((k, j) => [k, keysOf(l, j).map((p) => (j === 3 ? { ...p, v: p.v * 60 } : p))]); };
