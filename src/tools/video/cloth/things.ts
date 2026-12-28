import type { V3 } from '../fire/grid';
import type { Force, Shape } from '../fire/solver';

export type { Force, Shape, V3 };
/** What cloth can lie on: every shape there is, and limbs. A limb is round at both ends, `size` is how thick it is at its top, half its length, and how thick it is at its bottom. */
export type Thing = Omit<Shape, 'kind'> & { kind: Shape['kind'] | 'limb' | 'prism'; /** Seen in this colour instead of plaster. */ colour?: V3 };
export const THINGS: Thing['kind'][] = ['ball', 'box', 'tube', 'ring', 'cone', 'picture', 'limb', 'prism'];
/** Places on every device to the same last digit, though sine is not. */
const same = (x: number) => Math.round(x * 1e9) / 1e9, sin = (x: number) => same(Math.sin(x)), cos = (x: number) => same(Math.cos(x));
/** Degrees round x, y and z as three rows, turned the same way as everything that burns. */
const rows = (d: V3): number[][] => { const [a, b, c] = d.map((x) => (x * Math.PI) / 180), [sa, ca, sb, cb, sc, cc] = [sin(a), cos(a), sin(b), cos(b), sin(c), cos(c)]; return [[cb * cc, cb * sc, -sb], [sa * sb * cc - ca * sc, sa * sb * sc + ca * cc, sa * cb], [ca * sb * cc + sa * sc, ca * sb * sc - sa * cc, ca * cb]]; };
export interface Pose { m: number[][]; size: V3; into: (p: V3) => V3; out: (p: V3) => V3; way: (d: V3) => V3 }
/** From places in space to places in a thing, and back. */
export const posed = (s: Pick<Shape, 'pos' | 'turn' | 'size'>): Pose => {
  const m = rows(s.turn), [a, b, c] = m, [x, y, z] = s.pos, way = (d: V3): V3 => [a[0] * d[0] + b[0] * d[1] + c[0] * d[2], a[1] * d[0] + b[1] * d[1] + c[1] * d[2], a[2] * d[0] + b[2] * d[1] + c[2] * d[2]];
  return { m, size: s.size, way, out: (p) => { const q = way(p); return [q[0] + x, q[1] + y, q[2] + z]; }, into: (p) => { const u = p[0] - x, v = p[1] - y, w = p[2] - z; return [a[0] * u + a[1] * v + a[2] * w, b[0] * u + b[1] * v + b[2] * w, c[0] * u + c[1] * v + c[2] * w]; } };
};
const hyp = (...l: number[]) => { let s = 0; for (const x of l) s += x * x; return Math.sqrt(s); };
/** How far a place is outside of a thing (below 0 when it is inside), and the way out. */
export const dents = (s: Pick<Thing, 'kind' | 'size'>, to: Pose, p: V3): { d: number; n: V3 } => {
  const q = to.into(p), [a, b, c] = s.size.map((x) => Math.max(1e-3, x)); let d = 0, n: V3 = [0, 1, 0];
  /** Round about the middle line, as far out as `r` shares of the width. */
  const round = (r: number) => { const l = hyp(q[0] / a, q[2] / c), g = hyp(q[0] / (a * a), q[2] / (c * c)); return l < 1e-6 ? { e: -r * Math.min(a, c), x: 1, z: 0 } : { e: ((l - r) * l) / g, x: q[0] / (a * a) / g, z: q[2] / (c * c) / g }; };
  /** Two walls that meet: the one on the side and the one on top. A small round edge keeps cloth from hanging on a point. */
  const meet = (e: number, u: V3, f: number, v: V3, soft: number) => { const g = e + soft, h = f + soft; if (g > 0 && h > 0) { const l = hyp(g, h); return { d: l - soft, n: u.map((x, i) => (x * g + v[i] * h) / l) as V3 }; } return e > f ? { d: e, n: u } : { d: f, n: v }; };
  if (s.kind === 'ball') { const l = hyp(q[0] / a, q[1] / b, q[2] / c), g = hyp(q[0] / (a * a), q[1] / (b * b), q[2] / (c * c)); if (l < 1e-6) d = -Math.min(a, b, c); else { d = ((l - 1) * l) / g; n = [q[0] / (a * a) / g, q[1] / (b * b) / g, q[2] / (c * c) / g]; } }
  else if (s.kind === 'tube' || s.kind === 'cone') { const soft = Math.min(a, b, c) * 0.1, t = s.kind === 'tube' ? 1 : Math.min(1, Math.max(0, 0.5 - q[1] / (2 * b))), r = round(t), k = s.kind === 'cone' ? hyp(1, Math.min(a, c) / (2 * b)) : 1, up = k > 1 ? Math.min(a, c) / (2 * b) / k : 0; ({ d, n } = meet(r.e / k, [r.x / k, up, r.z / k], Math.abs(q[1]) - b, [0, q[1] < 0 ? -1 : 1, 0], soft)); }
  else if (s.kind === 'limb') { const u = Math.max(-b, Math.min(b, q[1])), l = hyp(q[0], q[1] - u, q[2]); d = l - (c + ((a - c) * (u + b)) / (2 * b)); n = l < 1e-6 ? [1, 0, 0] : [q[0] / l, (q[1] - u) / l, q[2] / l]; }
  else if (s.kind === 'prism') { let e = -1e9, u: V3 = [0, 0, 1]; for (const [x, z] of [[0.8660254, 0.5], [0, -1], [-0.8660254, 0.5]]) { const g = hyp(x / a, z / c), f = ((x * q[0]) / a + (z * q[2]) / c - 0.5) / g; if (f > e) { e = f; u = [x / a / g, 0, z / c / g]; } } ({ d, n } = meet(e, u, Math.abs(q[1]) - b, [0, q[1] < 0 ? -1 : 1, 0], Math.min(a, b, c) * 0.05)); }
  else if (s.kind === 'ring') { const r = round(1), l = hyp(r.e, q[1]); d = l - b; n = l < 1e-9 ? [0, 1, 0] : [(r.x * r.e) / l, q[1] / l, (r.z * r.e) / l]; }
  else { const soft = Math.min(a, b, c) * 0.08, e: V3 = [Math.abs(q[0]) - a + soft, Math.abs(q[1]) - b + soft, Math.abs(q[2]) - c + soft], g = q.map((x) => (x < 0 ? -1 : 1)), o = e.map((x) => Math.max(0, x)), l = hyp(...o); if (l > 1e-9) { d = l - soft; n = o.map((x, i) => (x / l) * g[i]) as V3; } else { const k = e[0] > e[1] ? (e[0] > e[2] ? 0 : 2) : e[1] > e[2] ? 1 : 2; d = e[k] - soft; n = [0, 0, 0]; n[k] = g[k]; } }
  return { d, n: to.way(n) };
};
