import { Bench, joined, placed, type Mesh, type V3 } from './mesh';

/** Meshes to start from. All stand around their middle, a metre or two wide, as they do in every 3D program, and have a skin that a picture fits on. */
export const MAKES = ['Cube', 'Plane', 'Grid', 'Circle', 'UV Sphere', 'Ico Sphere', 'Cylinder', 'Cone', 'Torus', 'Prism', 'Single Vert'] as const;
export interface Make { kind: number; size: number; /** How many steps round, and up. */ round: number; up: number; high: number; /** Of a cone how wide its top is, of a ring how thick. */ thin: number; /** Whether a tube, a cone or a circle is closed. */ lids: boolean }
const T = Math.PI * 2;
const cube = (s: number): Mesh => { const h = s / 2, v: number[] = []; for (let i = 0; i < 8; i++) v.push(i & 1 ? h : -h, i & 2 ? h : -h, i & 4 ? h : -h); return { v, f: [[0, 4, 6, 2], [1, 3, 7, 5], [0, 1, 5, 4], [2, 6, 7, 3], [0, 2, 3, 1], [4, 5, 7, 6]], uv: [[0.375, 0, 0.625, 0, 0.625, 0.25, 0.375, 0.25], [0.375, 0.5, 0.375, 0.75, 0.625, 0.75, 0.625, 0.5], [0.125, 0.5, 0.375, 0.5, 0.375, 0.75, 0.125, 0.75].map((x, i) => (i % 2 ? x - 0.25 : x)), [0.625, 0.5, 0.875, 0.5, 0.875, 0.75, 0.625, 0.75].map((x, i) => (i % 2 ? x - 0.25 : x)), [0.375, 1, 0.625, 1, 0.625, 0.75, 0.375, 0.75], [0.375, 0.25, 0.375, 0.5, 0.625, 0.5, 0.625, 0.25]] }; };
/** Rows of points as squares. `wrap` closes it round. */
const sheet = (U: number, V: number, at: (u: number, v: number) => V3, wrapU = false, wrapV = false, soft = false): Mesh => {
  const nu = wrapU ? U : U + 1, nv = wrapV ? V : V + 1, v: number[] = [], f: number[][] = [], uv: number[][] = []; for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) v.push(...at(i / U, j / V)); const p = (i: number, j: number) => (j % nv) * nu + (i % nu);
  for (let j = 0; j < V; j++) for (let i = 0; i < U; i++) { f.push([p(i, j), p(i + 1, j), p(i + 1, j + 1), p(i, j + 1)]); uv.push([i / U, j / V, (i + 1) / U, j / V, (i + 1) / U, (j + 1) / V, i / U, (j + 1) / V]); } return { v, f, uv, ...(soft && { smooth: f.map(() => 1) }) };
};
/** Rings of points between two ends, which are a point each or a lid. The rings go up. */
const spun = (rings: [r: number, y: number][], n: number, top: 'point' | 'lid' | '', low: 'point' | 'lid' | '', ends: [number, number], soft: number[]): Mesh => {
  const v: number[] = [], f: number[][] = [], uv: number[][] = [], smooth: number[] = [], K = rings.length; for (const [r, y] of rings) for (let i = 0; i < n; i++) v.push(Math.cos((i / n) * T) * r, y, -Math.sin((i / n) * T) * r); const p = (k: number, i: number) => k * n + (i % n), high = (k: number) => (k + (low === 'point' ? 1 : 0)) / (K - 1 + (low === 'point' ? 1 : 0) + (top === 'point' ? 1 : 0) || 1);
  for (let k = 0; k + 1 < K; k++) for (let i = 0; i < n; i++) { f.push([p(k, i), p(k, i + 1), p(k + 1, i + 1), p(k + 1, i)]); uv.push([i / n, high(k), (i + 1) / n, high(k), (i + 1) / n, high(k + 1), i / n, high(k + 1)]); smooth.push(soft[0]); }
  const disc = (i: number): [number, number] => [0.5 + Math.cos((i / n) * T) * 0.5, 0.5 + Math.sin((i / n) * T) * 0.5];
  if (low === 'point') { const c = v.length / 3; v.push(0, ends[0], 0); for (let i = 0; i < n; i++) { f.push([c, p(0, i + 1), p(0, i)]); uv.push([(i + 0.5) / n, 0, (i + 1) / n, high(0), i / n, high(0)]); smooth.push(soft[0]); } } else if (low) { f.push(Array.from({ length: n }, (_, i) => p(0, n - 1 - i))); uv.push(Array.from({ length: n }, (_, i) => disc(n - 1 - i)).flat()); smooth.push(0); }
  if (top === 'point') { const c = v.length / 3; v.push(0, ends[1], 0); for (let i = 0; i < n; i++) { f.push([c, p(K - 1, i), p(K - 1, i + 1)]); uv.push([(i + 0.5) / n, 1, i / n, high(K - 1), (i + 1) / n, high(K - 1)]); smooth.push(soft[0]); } } else if (top) { f.push(Array.from({ length: n }, (_, i) => p(K - 1, i))); uv.push(Array.from({ length: n }, (_, i) => disc(i)).flat()); smooth.push(0); }
  return { v, f, uv, ...(smooth.some(Boolean) && { smooth }) };
};
const icosphere = (r: number, steps: number): Mesh => {
  const g = (1 + Math.sqrt(5)) / 2, P: V3[] = [[-1, g, 0], [1, g, 0], [-1, -g, 0], [1, -g, 0], [0, -1, g], [0, 1, g], [0, -1, -g], [0, 1, -g], [g, 0, -1], [g, 0, 1], [-g, 0, -1], [-g, 0, 1]]; let v: V3[] = P.map((p) => { const l = Math.hypot(...p); return p.map((x) => x / l) as V3; }), f = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
  for (let s = 1; s < steps; s++) { const mid = new Map<string, number>(), half = (a: number, b: number) => { const k = a < b ? `${a},${b}` : `${b},${a}`; let i = mid.get(k); if (i === undefined) { const q = v[a].map((x, e) => x + v[b][e]) as V3, l = Math.hypot(...q); i = v.push(q.map((x) => x / l) as V3) - 1; mid.set(k, i); } return i; }; f = f.flatMap(([a, b, c]) => { const x = half(a, b), y = half(b, c), z = half(c, a); return [[a, x, z], [b, y, x], [c, z, y], [x, y, z]]; }); }
  const uv = f.map((t) => { const u = t.map((i) => Math.atan2(-v[i][2], v[i][0]) / T + 0.5), wide = Math.max(...u) - Math.min(...u) > 0.5; return t.flatMap((i, k) => [wide && u[k] < 0.5 ? u[k] + 1 : u[k], Math.asin(Math.max(-1, Math.min(1, v[i][1]))) / Math.PI + 0.5]); }); return { v: v.flatMap((p) => p.map((x) => x * r)), f, uv, smooth: f.map(() => 1) };
};
export const making = ({ kind, size: s, round, up, high, thin, lids }: Make): Mesh => {
  const n = Math.max(3, Math.min(512, Math.round(round))), m = Math.max(1, Math.min(512, Math.round(up))), r = s / 2;
  switch (kind) {
    case 0: return cube(s);
    case 1: return { v: [-r, 0, r, r, 0, r, r, 0, -r, -r, 0, -r], f: [[0, 1, 2, 3]], uv: [[0, 0, 1, 0, 1, 1, 0, 1]] };
    case 2: return sheet(n, m, (u, v) => [(u - 0.5) * s, 0, (0.5 - v) * s]);
    case 3: { const v = Array.from({ length: n }, (_, i) => [Math.cos((i / n) * T) * r, 0, -Math.sin((i / n) * T) * r]).flat(); return lids ? { v, f: [Array.from({ length: n }, (_, i) => i)], uv: [Array.from({ length: n }, (_, i) => [0.5 + Math.cos((i / n) * T) / 2, 0.5 + Math.sin((i / n) * T) / 2]).flat()] } : { v, f: [], e: Array.from({ length: n }, (_, i) => [i, (i + 1) % n] as [number, number]) }; }
    case 4: { const k = Math.max(3, m); return spun(Array.from({ length: k - 1 }, (_, i) => { const a = ((i + 1) / k) * Math.PI; return [Math.sin(a) * r, -Math.cos(a) * r]; }), n, 'point', 'point', [-r, r], [1]); }
    case 5: return icosphere(r, Math.max(1, Math.min(7, m)));
    case 6: case 9: { const N = kind === 9 ? 3 : n; return spun(Array.from({ length: m + 1 }, (_, i) => [r, (i / m - 0.5) * high]), N, lids ? 'lid' : '', lids ? 'lid' : '', [0, 0], [kind === 9 || N < 9 ? 0 : 1]); }
    case 7: { const sharp = thin < 1e-4; return spun(Array.from({ length: sharp ? m : m + 1 }, (_, i) => [r + (thin - r) * (i / m), (i / m - 0.5) * high]), n, sharp ? 'point' : lids ? 'lid' : '', lids ? 'lid' : '', [0, high / 2], [n < 9 ? 0 : 1]); }
    case 8: return sheet(n, Math.max(3, m), (u, v) => { const a = u * T, b = v * T, q = r + Math.cos(b) * thin; return [Math.cos(a) * q, Math.sin(b) * thin, -Math.sin(a) * q]; }, true, true, true);
    default: return { v: [0, 0, 0], f: [] };
  }
};
/** Turns an outline round the upright axis, or along it like a screw. */
export const turnedRound = (m: Mesh, o: { angle: number; steps: number; rise: number; soft: boolean }): Mesh => {
  const N = Math.max(2, Math.round(o.steps)), full = Math.abs(Math.abs(o.angle) - 360) < 1e-6 && Math.abs(o.rise) < 1e-9, L = full ? N : N + 1, n = m.v.length / 3, lines = m.e?.length ? m.e : edgesRound(m); if (!lines.length) return m; const v: number[] = [], f: number[][] = [], uv: number[][] = [];
  for (let k = 0; k < L; k++) { const a = ((k / N) * o.angle * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a); for (let i = 0; i < n; i++) v.push(m.v[i * 3] * c + m.v[i * 3 + 2] * s, m.v[i * 3 + 1] + (k / N) * o.rise, -m.v[i * 3] * s + m.v[i * 3 + 2] * c); }
  for (let k = 0; k < N; k++) lines.forEach(([a, b], j) => { const p = k * n, q = ((k + 1) % L) * n; f.push([b + p, a + p, a + q, b + q]); uv.push([k / N, (j + 1) / lines.length, k / N, j / lines.length, (k + 1) / N, j / lines.length, (k + 1) / N, (j + 1) / lines.length]); }); const b = new Bench({ v, f, uv, ...(o.soft && { smooth: f.map(() => 1) }) }), join = new Map<number, number>(); for (let i = 0; i < n; i++) if (Math.hypot(m.v[i * 3], m.v[i * 3 + 2]) < 1e-6 && Math.abs(o.rise) < 1e-9) for (let k = 1; k < L; k++) join.set(k * n + i, i); return b.done(join);
};
const edgesRound = (m: Mesh): [number, number][] => { const many = new Map<string, [number, number, number]>(); for (const l of m.f) l.forEach((a, i) => { const b = l[(i + 1) % l.length], k = a < b ? `${a},${b}` : `${b},${a}`, h = many.get(k); if (h) h[2]++; else many.set(k, [a, b, 1]); }); return [...many.values()].filter((x) => x[2] === 1).map(([a, b]) => [a, b]); };
export { joined, placed };
