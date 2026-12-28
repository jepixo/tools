import { flatten, type Flat } from './pattern';
import type { Laid } from './ropes';
import type { V3 } from './things';
import { jacket, trousers } from './wear';

/* Where the pieces of a ready-made garment lie on the body, so that one that was opened on the canvas begins as it is worn, also after its pieces were changed. */

/** Which garment, with its dials, and which of its pieces. */
export const asName = (kind: 'trousers' | 'jacket', dials: number[], k: number) => [kind, ...dials.map((d) => +d.toFixed(3)), k].join('|');
const made = new Map<string, { l: Laid; all: Flat[]; box: { x: number; y: number; w: number; h: number }[] }>();
function garment(as: string) {
  const [kind, ...n] = as.split('|'), v = n.map(Number), k = v.pop()!; if ((kind !== 'trousers' && kind !== 'jacket') || v.length !== (kind === 'trousers' ? 3 : 6) || [...v, k].some((x) => !Number.isFinite(x) || Math.abs(x) > 10)) return undefined; const id = as.slice(0, as.lastIndexOf('|')); let g = made.get(id);
  if (!g) { const l = kind === 'trousers' ? trousers(v[0], v[1], v[2], 40) : jacket(v[0], v[1], v[2], v[3], 40, v[4], v[5] > 0), all = flatten(l), box = all.map((p) => { let x = Infinity, X = -Infinity, y = Infinity, Y = -Infinity; for (let i = 0; i < p.at.length; i += 2) { x = Math.min(x, p.at[i]); X = Math.max(X, p.at[i]); y = Math.min(y, p.at[i + 1]); Y = Math.max(Y, p.at[i + 1]); } return { x, y, w: X - x || 1, h: Y - y || 1 }; }); if (made.size > 12) made.clear(); made.set(id, (g = { l, all, box })); }
  return g.all[k] ? { ...g, p: g.all[k], b: g.box[k], o: g.l.panels![k].o } : undefined;
}
/** The place on the body of a place on the piece, given as shares of its width and height, from the left and from below. */
export function lies(as: string): ((u: number, v: number) => V3) | undefined {
  const g = garment(as); if (!g) return undefined; const { l, p: { nx, ny, at }, b, o } = g, W = nx + 1, spot = (i: number): V3 => [l.x[(o + i) * 3], l.x[(o + i) * 3 + 1], l.x[(o + i) * 3 + 2]];
  return (u, v) => {
    const X = b.x + u * b.w, Y = b.y + v * b.h; let near = 0, best = Infinity; for (let i = 0; i < at.length / 2; i++) { const d = (at[i * 2] - X) ** 2 + (at[i * 2 + 1] - Y) ** 2; if (d < best) { best = d; near = i; } }
    // In one of the squares around the closest point it lies between three of its corners. Outside of all of them it is where that point is.
    const c = near % W, r = Math.floor(near / W); let got: V3 | undefined, off = 1e-3; for (const [i, j] of [[c - 1, r - 1], [c, r - 1], [c - 1, r], [c, r]]) { if (i < 0 || j < 0 || i >= nx || j >= ny) continue; const q = [j * W + i, j * W + i + 1, (j + 1) * W + i + 1, (j + 1) * W + i]; for (const [A, B, C] of [[q[0], q[1], q[2]], [q[0], q[2], q[3]]]) { const ax = at[A * 2], ay = at[A * 2 + 1], bx = at[B * 2] - ax, by = at[B * 2 + 1] - ay, cx = at[C * 2] - ax, cy = at[C * 2 + 1] - ay, D = bx * cy - by * cx; if (!D) continue; const s = ((X - ax) * cy - (Y - ay) * cx) / D, t = (bx * (Y - ay) - by * (X - ax)) / D, out = Math.max(0, -s, -t, s + t - 1); if (out < off || (!got && out < 0.6)) { off = Math.min(off, out); const [P, Q, R] = [spot(A), spot(B), spot(C)]; got = [0, 1, 2].map((e) => P[e] + (Q[e] - P[e]) * s + (R[e] - P[e]) * t) as V3; if (!out) return got; } } }
    return got ?? spot(near);
  };
}
