import type { V3 } from '../fire/grid';

/** A net as the renderer knows it: places and which way they face, four numbers each, and triangles. */
interface Web { x: Float32Array; face: Float32Array; tris: Uint32Array }
/** A small ball of triangles, made from twenty by cutting each into four, `times` over. */
const orb = (times: number): { x: V3[]; t: [number, number, number][] } => {
  const g = (1 + Math.sqrt(5)) / 2, unit = (p: V3): V3 => { const l = Math.hypot(...p); return p.map((q) => q / l) as V3; }, x = ([[-1, g, 0], [1, g, 0], [-1, -g, 0], [1, -g, 0], [0, -1, g], [0, 1, g], [0, -1, -g], [0, 1, -g], [g, 0, -1], [g, 0, 1], [-g, 0, -1], [-g, 0, 1]] as V3[]).map(unit);
  let t: [number, number, number][] = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
  for (let i = 0; i < times; i++) { const had = new Map<string, number>(), mid = (a: number, b: number) => { const k = a < b ? `${a},${b}` : `${b},${a}`; let m = had.get(k); if (m === undefined) { m = x.length; x.push(unit([0, 1, 2].map((e) => x[a][e] + x[b][e]) as V3)); had.set(k, m); } return m; }; t = t.flatMap(([a, b, c]) => { const p = mid(a, b), q = mid(b, c), r = mid(c, a); return [[a, p, r], [p, b, q], [r, q, c], [p, q, r]] as [number, number, number][]; }); }
  return { x, t };
};
const ORBS = [orb(0), orb(1), orb(2)];
/** The net of water with the bubbles that are in it. A bubble is a hole in the water, so it faces inwards, and light bends and mirrors on it as on every other surface: many of them look white without anyone painting them white.
 *  `list` has place and size of each, in metres. */
export const holed = <N extends Web>(net: N, list: Float32Array, fine = 1): N => {
  const n = list.length / 4; if (!n) return net; const o = ORBS[fine], V = o.x.length, T = o.t.length, from = net.x.length / 4, x = new Float32Array(net.x.length + n * V * 4), face = new Float32Array(x.length), tris = new Uint32Array(net.tris.length + n * T * 3); x.set(net.x); face.set(net.face); tris.set(net.tris);
  for (let i = 0, p = net.x.length, q = net.tris.length; i < n; i++) { const [a, b, c, r] = list.subarray(i * 4, i * 4 + 4), at = from + i * V; for (const d of o.x) { x[p] = a + d[0] * r; x[p + 1] = b + d[1] * r; x[p + 2] = c + d[2] * r; x[p + 3] = 1; face[p] = -d[0]; face[p + 1] = -d[1]; face[p + 2] = -d[2]; p += 4; } for (const [e, f, g] of o.t) { tris[q++] = at + e; tris[q++] = at + g; tris[q++] = at + f; } }
  return { ...net, x, face, tris };
};
