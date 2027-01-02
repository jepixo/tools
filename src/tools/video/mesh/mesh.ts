import type { Net } from '../render/scene';

/** A mesh that can be modelled: points, and faces with as many corners as they like. It is plain data, so it is saved with the node it is on. Metres, up is Y. */
export type V3 = [number, number, number];
export interface Mesh {
  /** Three numbers a point. */ v: number[];
  /** The points of each face, going round against the clock when it is seen from outside. */ f: number[][];
  /** Edges that no face has. */ e?: [number, number][];
  /** Two numbers for each corner of each face. */ uv?: number[][];
  /** 1 for each face that is shaded smoothly. */ smooth?: number[];
  /** Which material each face has. */ slot?: number[];
  /** What is special about an edge: its two points, how much subdividing leaves it sharp, whether the skin is cut there, and whether shading breaks there. */ marks?: Mark[];
  /** How much each bone moves a point, by the name of the bone: point, weight, point, weight. */ weights?: Record<string, number[]>;
  /** Other places for all points, to blend into. */ shapes?: { name: string; v: number[] }[];
}
export type Mark = [a: number, b: number, crease: number, seam: 0 | 1, sharp: 0 | 1];
export const EMPTY: Mesh = { v: [], f: [] };

export const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], mul = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k], dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], len = (a: V3) => Math.hypot(a[0], a[1], a[2]), unit = (a: V3): V3 => { const l = len(a); return l > 1e-12 ? [a[0] / l, a[1] / l, a[2] / l] : [0, 0, 0]; }, lerp = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
export const at = (m: Mesh, i: number): V3 => [m.v[i * 3], m.v[i * 3 + 1], m.v[i * 3 + 2]];
export const countOf = (m: Mesh) => m.v.length / 3;

/** One number for an edge, whichever way it is said. */
const WIDE = 2 ** 26;
export const edge = (a: number, b: number) => (a < b ? a * WIDE + b : b * WIDE + a), endsOf = (k: number): [number, number] => [Math.floor(k / WIDE), k % WIDE];
/** Which way a face looks, as long as twice its area. Works for faces that are not flat. */
export const wayOf = (v: ArrayLike<number>, f: number[]): V3 => { let x = 0, y = 0, z = 0; for (let i = 0; i < f.length; i++) { const a = f[i] * 3, b = f[(i + 1) % f.length] * 3; x += (v[a + 1] - v[b + 1]) * (v[a + 2] + v[b + 2]); y += (v[a + 2] - v[b + 2]) * (v[a] + v[b]); z += (v[a] - v[b]) * (v[a + 1] + v[b + 1]); } return [x, y, z]; };
export const middle = (v: ArrayLike<number>, f: number[]): V3 => { const s: V3 = [0, 0, 0]; for (const i of f) for (let k = 0; k < 3; k++) s[k] += v[i * 3 + k]; return mul(s, 1 / (f.length || 1)); };

/** Who is next to whom. */
export interface Web { /** The faces of each edge. */ faces: Map<number, number[]>; /** The faces of each point. */ round: number[][]; /** The points that each point has an edge with. */ next: number[][] }
const webs = new WeakMap<Mesh, Web>(), /* Who is next to whom stays the same while points only move. */ still = new WeakMap<object, { e: Mesh['e']; n: number; w: Web }>();
export const webOf = (m: Mesh): Web => {
  let w = webs.get(m); if (w) return w; const n = countOf(m), had = still.get(m.f); if (had && had.n === n && had.e === m.e) { webs.set(m, had.w); return had.w; } const faces = new Map<number, number[]>(), round: number[][] = Array.from({ length: n }, () => []), next: number[][] = Array.from({ length: n }, () => []), join = (a: number, b: number, f?: number) => { const k = edge(a, b); let l = faces.get(k); if (!l) { faces.set(k, (l = [])); next[a].push(b); next[b].push(a); } if (f !== undefined) l.push(f); };
  m.f.forEach((f, i) => f.forEach((a, j) => { round[a].push(i); join(a, f[(j + 1) % f.length], i); })); for (const [a, b] of m.e ?? []) join(a, b); webs.set(m, (w = { faces, round, next })); still.set(m.f, { e: m.e, n, w }); return w;
};
/** Every edge once. */
export const edgesOf = (m: Mesh): number[] => [...webOf(m).faces.keys()];
export const marksOf = (m: Mesh) => new Map((m.marks ?? []).map((x) => [edge(x[0], x[1]), x]));

/** Cuts a face with any number of corners into triangles, as corners of it. Corners that go inwards are fine. */
export const cutUp = (v: ArrayLike<number>, f: number[], /** Which corners are the same point, where a round runs over one twice. */ same: number[] = f): number[] => {
  const n = f.length; if (n === 3) return [0, 1, 2]; const w = wayOf(v, f), ax = Math.abs(w[0]), ay = Math.abs(w[1]), az = Math.abs(w[2]), [p, q] = az >= ax && az >= ay ? (w[2] > 0 ? [0, 1] : [1, 0]) : ay >= ax ? (w[1] > 0 ? [2, 0] : [0, 2]) : w[0] > 0 ? [1, 2] : [2, 1], X = f.map((i) => v[i * 3 + p]), Y = f.map((i) => v[i * 3 + q]), area = (a: number, b: number, c: number) => (X[b] - X[a]) * (Y[c] - Y[a]) - (Y[b] - Y[a]) * (X[c] - X[a]);
  if (n === 4) { const out = (a: number, b: number, c: number, d: number) => Math.min(area(a, b, c), area(a, c, d)); return out(0, 1, 2, 3) >= out(1, 2, 3, 0) ? [0, 1, 2, 0, 2, 3] : [1, 2, 3, 1, 3, 0]; }
  const left = f.map((_, i) => i), t: number[] = [], inside = (a: number, b: number, c: number, x: number) => area(a, b, x) >= -1e-14 && area(b, c, x) >= -1e-14 && area(c, a, x) >= -1e-14;
  while (left.length > 3) {
    let best = -1, good = -Infinity; for (let i = 0; i < left.length; i++) { const a = left[(i + left.length - 1) % left.length], b = left[i], c = left[(i + 1) % left.length], s = area(a, b, c); if (s <= 1e-14) continue; if (left.some((x) => x !== a && x !== b && x !== c && same[x] !== same[a] && same[x] !== same[b] && same[x] !== same[c] && inside(a, b, c, x))) continue; const l = Math.max((X[b] - X[a]) ** 2 + (Y[b] - Y[a]) ** 2, (X[c] - X[b]) ** 2 + (Y[c] - Y[b]) ** 2, (X[a] - X[c]) ** 2 + (Y[a] - Y[c]) ** 2), k = s / l; if (k > good) { good = k; best = i; } }
    if (best < 0) best = 0; t.push(left[(best + left.length - 1) % left.length], left[best], left[(best + 1) % left.length]); left.splice(best, 1);
  } t.push(...left); return t;
};

/** What the renderers need of it: triangles, with a point more wherever shading or the skin breaks. `from` says which point of the mesh each one is, and `tri` which face each triangle is of. */
export interface Drawn extends Net { from: Uint32Array; tri: Uint32Array }
/** Everything about that which stays the same while a mesh only bends: which points share their shading, and the triangles. */
interface Frame { smooth?: number[]; marks?: Mark[]; uv?: number[][]; slot?: number[]; made: number; from: Uint32Array; group: Uint32Array; st: Float32Array; tris: Uint32Array; tri: Uint32Array; /** For each group that shares its shading: face, corner, face, corner. */ parts: Uint32Array; starts: Uint32Array }
const frames = new WeakMap<number[][], Frame[]>(), nets = new WeakMap<Mesh, Map<number, Drawn>>(); let made = 0, moves = 0;
const frameOf = (m: Mesh, only: number): Frame => {
  const l = frames.get(m.f) ?? [], had = l.find((x) => x.smooth === m.smooth && x.marks === m.marks && x.uv === m.uv && x.slot === m.slot && (x as { only?: number }).only === only); if (had) return had;
  const { v, f, uv } = m, w = webOf(m), marks = marksOf(m), groups: number[][] = [], home = f.map((x) => new Int32Array(x.length).fill(-1)), from: number[] = [], group: number[] = [], st: number[] = [], tris: number[] = [], tri: number[] = [], seen = new Map<string, number>();
  /** Faces round a point that no sharp edge parts share their shading. */
  const gather = (i: number, j: number) => { const p = f[i][j], id = groups.push([]) - 1, go = [i]; home[i][j] = id; while (go.length) { const c = go.pop()!, q = f[c], k = q.indexOf(p); groups[id].push(c, k); if (!m.smooth?.[c]) continue; for (const r of [q[(k + 1) % q.length], q[(k + q.length - 1) % q.length]]) { const e = edge(p, r); if (marks.get(e)?.[4]) continue; for (const d of w.faces.get(e) ?? []) { if (!m.smooth[d]) continue; const z = f[d].indexOf(p); if (home[d][z] < 0) { home[d][z] = id; go.push(d); } } } } };
  f.forEach((q, i) => { if (q.length < 3) return; q.forEach((_, j) => { if (home[i][j] < 0) gather(i, j); }); if (only >= 0 && (m.slot?.[i] ?? 0) !== only) return; const c = q.map((p, j) => { const a = uv?.[i]?.[j * 2] ?? 0, b = uv?.[i]?.[j * 2 + 1] ?? 0, key = `${home[i][j]},${p},${a.toFixed(5)},${b.toFixed(5)}`; let k = seen.get(key); if (k === undefined) { seen.set(key, (k = from.length)); from.push(p); group.push(home[i][j]); st.push(a, b); } return k; }); for (const [a, b, d] of threes(cutUp(v, q))) { tris.push(c[a], c[b], c[d]); tri.push(i); } });
  const starts = new Uint32Array(groups.length + 1); groups.forEach((g, i) => { starts[i + 1] = starts[i] + g.length; }); const parts = new Uint32Array(starts[groups.length]); groups.forEach((g, i) => parts.set(g, starts[i]));
  const x: Frame & { only: number } = { smooth: m.smooth, marks: m.marks, uv: m.uv, slot: m.slot, only, made: ++made, from: Uint32Array.from(from), group: Uint32Array.from(group), st: Float32Array.from(st), tris: Uint32Array.from(tris), tri: Uint32Array.from(tri), parts, starts }; frames.set(m.f, [...l.slice(-5), x]); return x;
};
/** With `only` just the faces that have this material. */
export const drawn = (m: Mesh, only = -1): Drawn => {
  let mine = nets.get(m); if (!mine) nets.set(m, (mine = new Map())); const had = mine.get(only); if (had) return had; const q = frameOf(m, only), { v, f } = m, N = f.length, ways = new Float64Array(N * 3), wide = new Float64Array(N), G = q.starts.length - 1, look = new Float32Array(G * 3);
  for (let i = 0; i < N; i++) { const w = wayOf(v, f[i]), l = Math.hypot(w[0], w[1], w[2]) || 1; ways[i * 3] = w[0] / l; ways[i * 3 + 1] = w[1] / l; ways[i * 3 + 2] = w[2] / l; wide[i] = l; }
  for (let g = 0; g < G; g++) { const a = q.starts[g], b = q.starts[g + 1]; let x = 0, y = 0, z = 0; if (b - a === 2) { const i = q.parts[a] * 3; x = ways[i]; y = ways[i + 1]; z = ways[i + 2]; } else for (let e = a; e < b; e += 2) { const i = q.parts[e], l = f[i], k = q.parts[e + 1], n = l.length, p = l[k] * 3, r = l[(k + 1) % n] * 3, s = l[(k + n - 1) % n] * 3, ax = v[r] - v[p], ay = v[r + 1] - v[p + 1], az = v[r + 2] - v[p + 2], bx = v[s] - v[p], by = v[s + 1] - v[p + 1], bz = v[s + 2] - v[p + 2], c = (ax * bx + ay * by + az * bz) / (Math.sqrt((ax * ax + ay * ay + az * az) * (bx * bx + by * by + bz * bz)) || 1), /* Large faces count for more, so that they look flat beside a rounded edge. */ t = Math.acos(c < -1 ? -1 : c > 1 ? 1 : c) * wide[i]; x += ways[i * 3] * t; y += ways[i * 3 + 1] * t; z += ways[i * 3 + 2] * t; } const l = Math.hypot(x, y, z) || 1; look[g * 3] = x / l; look[g * 3 + 1] = y / l; look[g * 3 + 2] = z / l; }
  const n = q.from.length, x = new Float32Array(n * 4), face = new Float32Array(n * 4); for (let i = 0; i < n; i++) { const p = q.from[i] * 3, g = q.group[i] * 3; x[i * 4] = v[p]; x[i * 4 + 1] = v[p + 1]; x[i * 4 + 2] = v[p + 2]; x[i * 4 + 3] = 1; face[i * 4] = look[g]; face[i * 4 + 1] = look[g + 1]; face[i * 4 + 2] = look[g + 2]; }
  const out: Drawn = { x, face, uv: q.st, tris: q.tris, moved: ++moves, made: q.made, from: q.from, tri: q.tri }; mine.set(only, out); return out;
};
export const threes = (l: ArrayLike<number>): [number, number, number][] => Array.from({ length: Math.floor(l.length / 3) }, (_, i) => [l[i * 3], l[i * 3 + 1], l[i * 3 + 2]]);
export const boxOf = (v: ArrayLike<number>, step = 3): [V3, V3] => { const a: V3 = [Infinity, Infinity, Infinity], b: V3 = [-Infinity, -Infinity, -Infinity]; for (let i = 0; i + 2 < v.length; i += step) for (let k = 0; k < 3; k++) { a[k] = Math.min(a[k], v[i + k]); b[k] = Math.max(b[k], v[i + k]); } return a[0] > b[0] ? [[0, 0, 0], [0, 0, 0]] : [a, b]; };
/** How large its skin is, and how much it holds. */
export const measured = (m: Mesh) => { let area = 0, holds = 0; for (const l of m.f) { area += len(wayOf(m.v, l)) / 2; for (const t of threes(cutUp(m.v, l))) { const [a, b, c] = t.map((i) => at(m, l[i])); holds += dot(a, cross(b, c)) / 6; } } return { area, holds }; };

/** A mesh on the bench: everything can be pushed around, and `done` makes a mesh of it again. What hangs on points and edges (weights, shapes, creases, seams) goes along by itself. */
export interface Face { l: number[]; uv?: number[]; soft: number; slot: number; gone?: boolean }
export class Bench {
  v: number[]; f: Face[]; loose: Map<number, [number, number]>; marks: Map<number, Mark>; private gone = new Set<number>(); private weights: Map<string, Map<number, number>>; private shapes: { name: string; v: number[] }[]; private hasUv: boolean;
  constructor(m: Mesh) { this.v = m.v.slice(); this.f = m.f.map((l, i) => ({ l: l.slice(), uv: m.uv?.[i]?.slice(), soft: m.smooth?.[i] ?? 0, slot: m.slot?.[i] ?? 0 })); this.loose = new Map((m.e ?? []).map(([a, b]) => [edge(a, b), [a, b]])); this.marks = marksOf(m); this.weights = new Map(Object.entries(m.weights ?? {}).map(([k, l]) => [k, new Map(Array.from({ length: l.length / 2 }, (_, i) => [l[i * 2], l[i * 2 + 1]] as const))])); this.shapes = (m.shapes ?? []).map((s) => ({ name: s.name, v: s.v.slice() })); this.hasUv = !!m.uv; }
  get many() { return this.v.length / 3; }
  at(i: number): V3 { return [this.v[i * 3], this.v[i * 3 + 1], this.v[i * 3 + 2]]; }
  put(i: number, p: V3) { this.v[i * 3] = p[0]; this.v[i * 3 + 1] = p[1]; this.v[i * 3 + 2] = p[2]; }
  /** A new point. It takes weights and shapes from the points it is made of. */
  point(p: V3, of: [number, number][] = []): number { const i = this.many; this.v.push(...p); for (const w of this.weights.values()) { let s = 0; for (const [q, k] of of) s += (w.get(q) ?? 0) * k; if (s > 1e-6) w.set(i, s); } for (const s of this.shapes) { const d: V3 = [0, 0, 0]; for (const [q, k] of of) for (let e = 0; e < 3; e++) d[e] += (s.v[q * 3 + e] - this.v[q * 3 + e]) * k; s.v.push(p[0] + d[0], p[1] + d[1], p[2] + d[2]); } return i; }
  /** A point on the way from one to another. */
  between(a: number, b: number, k = 0.5) { return this.point(lerp(this.at(a), this.at(b), k), [[a, 1 - k], [b, k]]); }
  face(l: number[], like?: Partial<Face>): number { this.f.push({ l, uv: like?.uv?.length === l.length * 2 ? like.uv.slice() : this.hasUv ? l.flatMap(() => [0, 0]) : undefined, soft: like?.soft ?? 0, slot: like?.slot ?? 0 }); return this.f.length - 1; }
  line(a: number, b: number) { if (a !== b) this.loose.set(edge(a, b), [a, b]); }
  drop(i: number) { this.f[i].gone = true; } remove(p: number) { this.gone.add(p); }
  mark(a: number, b: number, crease: number, seam: 0 | 1, sharp: 0 | 1) { if (crease || seam || sharp) this.marks.set(edge(a, b), [Math.min(a, b), Math.max(a, b), crease, seam, sharp]); else this.marks.delete(edge(a, b)); }
  /** Where a point of the finished mesh was before, and the other way round. */
  to = new Map<number, number>(); faceTo = new Map<number, number>();
  /** Points that belong together become one: `join` says which one each goes to. */
  done(join?: Map<number, number>): Mesh {
    const home = (p: number) => { let q = p, n = 0; while (join?.has(q) && join.get(q) !== q && n++ < 64) q = join.get(q)!; return q; }, f: Face[] = [], was: number[] = [], seen = new Set<string>();
    this.f.forEach((x, i) => { if (x.gone || x.l.some((p) => this.gone.has(p))) return; let { l, uv } = x; if (join) { const n: number[] = [], t: number[] = []; l.forEach((p, j) => { const q = home(p); if (n.at(-1) === q) return; n.push(q); if (uv) t.push(uv[j * 2], uv[j * 2 + 1]); }); if (n.length > 1 && n[0] === n.at(-1)) { n.pop(); t.length = Math.max(0, t.length - 2); } l = n; uv = uv && t; if (new Set(l).size < l.length) { const once: number[] = [], ts: number[] = []; l.forEach((p, j) => { if (!once.includes(p)) { once.push(p); if (uv) ts.push(uv[j * 2], uv[j * 2 + 1]); } }); l = once; uv = uv && ts; } } if (l.length < 3) { if (l.length === 2) this.line(l[0], l[1]); return; } const key = [...l].sort((a, b) => a - b).join(); if (seen.has(key)) return; seen.add(key); f.push({ ...x, l, uv }); was.push(i); });
    const used = new Set<number>(f.flatMap((x) => x.l)), have = new Set(f.flatMap((x) => x.l.map((p, j) => edge(p, x.l[(j + 1) % x.l.length])))), lines = [...this.loose.values()].map(([a, b]) => [home(a), home(b)] as [number, number]).filter(([a, b], i, all) => a !== b && !this.gone.has(a) && !this.gone.has(b) && !have.has(edge(a, b)) && all.findIndex((q) => edge(q[0], q[1]) === edge(a, b)) === i); for (const [a, b] of lines) { used.add(a); used.add(b); }
    this.to = new Map(); const v: number[] = [], keep: number[] = []; for (let p = 0; p < this.many; p++) if (!this.gone.has(p) && home(p) === p && (used.has(p) || !this.fresh.has(p) )) { this.to.set(p, keep.length); keep.push(p); v.push(...this.at(p)); } const go = (p: number) => this.to.get(home(p))!;
    if (join) for (const p of join.keys()) { const q = this.to.get(home(p)); if (q !== undefined) this.to.set(p, q); } this.faceTo = new Map(was.map((x, i) => [x, i]));
    const out: Mesh = { v, f: f.map((x) => x.l.map(go)) }, marks: Mark[] = [], once = new Set<number>(); for (const [a, b, c, s, h] of this.marks.values()) { const p = go(a), q = go(b); if (p === undefined || q === undefined || p === q || once.has(edge(p, q)) || !(have.has(edge(home(a), home(b))) || lines.some((l) => edge(...l) === edge(home(a), home(b))))) continue; once.add(edge(p, q)); marks.push([Math.min(p, q), Math.max(p, q), c, s, h]); }
    if (lines.length) out.e = lines.map(([a, b]) => [go(a), go(b)]); if (this.hasUv || f.some((x) => x.uv)) out.uv = f.map((x) => x.uv ?? x.l.flatMap(() => [0, 0])); if (f.some((x) => x.soft)) out.smooth = f.map((x) => x.soft); if (f.some((x) => x.slot)) out.slot = f.map((x) => x.slot); if (marks.length) out.marks = marks;
    const weights = [...this.weights].map(([k, w]) => [k, [...w].flatMap(([p, x]) => (home(p) === p && this.to.has(p) ? [this.to.get(p)!, x] : []))] as const).filter(([, l]) => l.length); if (weights.length) out.weights = Object.fromEntries(weights); if (this.shapes.length) out.shapes = this.shapes.map((s) => ({ name: s.name, v: keep.flatMap((p) => [s.v[p * 3], s.v[p * 3 + 1], s.v[p * 3 + 2]]) })); return out;
  }
  /** Points that go again when no face and no edge took them. */ fresh = new Set<number>();
  /** Every point of these goes when nothing holds it any more. */ tidy(l: Iterable<number>) { for (const p of l) this.fresh.add(p); }
}
/** Puts several meshes into one. */
export const joined = (l: Mesh[]): Mesh => {
  if (l.length === 1) return l[0]; const out: Mesh = { v: [], f: [] }, uv = l.some((m) => m.uv), soft = l.some((m) => m.smooth), slot = l.some((m) => m.slot); if (uv) out.uv = []; if (soft) out.smooth = []; if (slot) out.slot = [];
  for (const m of l) { const o = countOf(out); for (const x of m.v) out.v.push(x); m.f.forEach((f, i) => { out.f.push(f.map((p) => p + o)); if (uv) out.uv!.push(m.uv?.[i] ?? f.flatMap(() => [0, 0])); if (soft) out.smooth!.push(m.smooth?.[i] ?? 0); if (slot) out.slot!.push(m.slot?.[i] ?? 0); }); if (m.e) (out.e ??= []).push(...m.e.map(([a, b]) => [a + o, b + o] as [number, number])); if (m.marks) (out.marks ??= []).push(...m.marks.map(([a, b, ...r]) => [a + o, b + o, ...r] as Mark)); for (const [k, w] of Object.entries(m.weights ?? {})) ((out.weights ??= {})[k] ??= []).push(...w.map((x, i) => (i % 2 ? x : x + o))); }
  const names = [...new Set(l.flatMap((m) => m.shapes?.map((s) => s.name) ?? []))]; if (names.length) out.shapes = names.map((name) => ({ name, v: l.flatMap((m) => m.shapes?.find((s) => s.name === name)?.v ?? m.v) })); return out;
};
/** Moves, turns and scales it by twelve numbers, three columns and a place. */
export const placed = (m: Mesh, t: ArrayLike<number>): Mesh => { const go = (v: number[]) => { const o = new Array<number>(v.length); for (let i = 0; i < v.length; i += 3) for (let k = 0; k < 3; k++) o[i + k] = t[k] * v[i] + t[3 + k] * v[i + 1] + t[6 + k] * v[i + 2] + t[9 + k]; return o; }, flips = dot(cross([t[0], t[1], t[2]], [t[3], t[4], t[5]]), [t[6], t[7], t[8]]) < 0, out = { ...m, v: go(m.v), ...(m.shapes && { shapes: m.shapes.map((s) => ({ ...s, v: go(s.v) })) }) }; return flips ? turnedOver(out) : out; };
/** Every face looks the other way. */
export const turnedOver = (m: Mesh, only?: Set<number>): Mesh => ({ ...m, f: m.f.map((l, i) => (!only || only.has(i) ? [l[0], ...l.slice(1).reverse()] : l)), ...(m.uv && { uv: m.uv.map((u, i) => (!only || only.has(i) ? (() => { const o = [u[0], u[1]]; for (let j = u.length / 2 - 1; j > 0; j--) o.push(u[j * 2], u[j * 2 + 1]); return o; })() : u)) }) });
