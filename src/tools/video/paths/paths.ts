/** Finds the way over the ground of a scene. Where one can walk is worked out by Recast, as Godot does it: triangles go in, flat pieces that touch one another come out. Going from piece to piece and pulling the way straight is done here. */
export type V3 = [number, number, number];
interface Core { memory: WebAssembly.Memory; room(floats: number, ints: number): number; bake(nv: number, nt: number, cs: number, ch: number, high: number, wide: number, climb: number, slope: number): number; _initialize(): void }
export interface Feet { high: number; /** Half its width. */ wide: number; climb: number; /** Degrees. */ steep: number }
let core: Core | undefined, asked: Promise<void> | undefined;
/** Fetches the part that works out where one can walk. `bytes` stands in for that in tests. */
export const fetchPaths = (bytes?: BufferSource): Promise<void> => (asked ??= (async () => { let b = bytes; if (!b) { const r = await fetch(new URL('./paths.wasm', import.meta.url).href); if (!r.ok) throw new Error('What finds the way could not be loaded.'); b = await r.arrayBuffer(); } const { instance } = await WebAssembly.instantiate(b as ArrayBuffer, { env: { emscripten_notify_memory_growth: () => {} } }); core = instance.exports as unknown as Core; core._initialize(); })().catch((e) => { asked = undefined; throw e; }));
export const pathsReady = () => !!core;

const LINE = 1023; /** The ground of a scene as pieces, or nothing if there is none to walk on. */
export function groundOf(points: ArrayLike<number>, tris: ArrayLike<number>, f: Feet): Ground | undefined {
  if (!core || !tris.length) return undefined; let wide = 1; for (const k of [0, 2]) { let lo = Infinity, hi = -Infinity; for (let i = k; i < points.length; i += 3) { lo = Math.min(lo, points[i]); hi = Math.max(hi, points[i]); } wide = Math.max(wide, hi - lo); }
  const cs = Math.max(0.05, f.wide / 2, wide / LINE), ch = Math.max(0.05, Math.min(0.2, cs / 2)), at = core.room(points.length, tris.length) >> 2, m = new Int32Array(core.memory.buffer), pv = m[at] >> 2, pt = m[at + 1] >> 2; new Float32Array(core.memory.buffer).set(points, pv); m.set(tris, pt);
  const o = core.bake(points.length / 3, tris.length / 3, cs, ch, f.high, f.wide, Math.max(f.climb, ch), f.steep) >> 2; if (!o) return undefined; const I = new Int32Array(core.memory.buffer), F = new Float32Array(core.memory.buffer), [nv, np, most] = [I[o], I[o + 1], I[o + 2]], [x, y, z, s, h] = F.subarray(o + 3, o + 8); if (!np) return undefined;
  const v: V3[] = Array.from({ length: nv }, (_, i) => { const q = o + 8 + i * 3; return [x + I[q] * s, y + I[q + 1] * h, z + I[q + 2] * s]; }), polys = Array.from({ length: np }, (_, i) => { const q = o + 8 + nv * 3 + i * most, l: number[] = []; for (let j = 0; j < most && I[q + j] >= 0; j++) l.push(I[q + j]); return l; }); return new Ground(v, polys);
}
const cross = (a: V3, b: V3, c: V3) => (b[0] - a[0]) * (c[2] - a[2]) - (c[0] - a[0]) * (b[2] - a[2]), away = (a: V3, b: V3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
/** The place on a triangle that is nearest. */
function onTri(p: V3, a: V3, b: V3, c: V3): V3 {
  const d = (x: V3, y: V3) => x[0] * y[0] + x[1] * y[1] + x[2] * y[2], s = (x: V3, y: V3): V3 => [x[0] - y[0], x[1] - y[1], x[2] - y[2]], on = (x: V3, y: V3, k: number): V3 => [x[0] + y[0] * k, x[1] + y[1] * k, x[2] + y[2] * k], ab = s(b, a), ac = s(c, a), ap = s(p, a), d1 = d(ab, ap), d2 = d(ac, ap); if (d1 <= 0 && d2 <= 0) return a; const bp = s(p, b), d3 = d(ab, bp), d4 = d(ac, bp); if (d3 >= 0 && d4 <= d3) return b; const vc = d1 * d4 - d3 * d2; if (vc <= 0 && d1 >= 0 && d3 <= 0) return on(a, ab, d1 / (d1 - d3 || 1)); const cp = s(p, c), d5 = d(ab, cp), d6 = d(ac, cp); if (d6 >= 0 && d5 <= d6) return c; const vb = d5 * d2 - d1 * d6; if (vb <= 0 && d2 >= 0 && d6 <= 0) return on(a, ac, d2 / (d2 - d6 || 1)); const va = d3 * d6 - d5 * d4; if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) return on(b, s(c, b), (d4 - d3) / (d4 - d3 + d5 - d6 || 1)); const q = 1 / (va + vb + vc || 1); return on(on(a, ab, vb * q), ac, vc * q);
}
export class Ground {
  /** Which piece is behind each edge of a piece. */ private next: number[][]; private mid: V3[]; /** Places to go through from piece to piece: the ends of every door, and some in between where it is wide. */ private gates: { to: number; from: number; e: number; at: V3 }[] = []; private out: number[][];
  constructor(readonly v: V3[], readonly polys: number[][]) {
    const by = new Map<string, [number, number]>(); this.next = polys.map((p) => p.map(() => -1)); polys.forEach((p, i) => p.forEach((a, e) => { const b = p[(e + 1) % p.length], k = a < b ? `${a},${b}` : `${b},${a}`, o = by.get(k); if (o) { this.next[i][e] = o[0]; this.next[o[0]][o[1]] = i; } else by.set(k, [i, e]); })); this.mid = polys.map((p) => [0, 1, 2].map((k) => p.reduce((q, i) => q + v[i][k], 0) / p.length) as V3);
    this.out = polys.map((p, i) => p.flatMap((a, e) => { const j = this.next[i][e]; if (j < 0) return []; const A = v[a], B = v[p[(e + 1) % p.length]], many = Math.min(7, Math.ceil(away(A, B) / 3)); return Array.from({ length: many + 1 }, (_, k) => { const q = 0.01 + (0.98 * k) / many; return this.gates.push({ to: j, from: i, e, at: [A[0] + (B[0] - A[0]) * q, A[1] + (B[1] - A[1]) * q, A[2] + (B[2] - A[2]) * q] }) - 1; }); }));
  }
  /** The nearest place on the ground, and its piece. Height counts for less, because things float over the ground a little. */
  near(p: V3): { at: V3; poly: number; far: number } { let best = { at: p, poly: 0, far: Infinity }; this.polys.forEach((l, i) => { for (let k = 2; k < l.length; k++) { const at = onTri(p, this.v[l[0]], this.v[l[k - 1]], this.v[l[k]]), far = away(at, p); if (far < best.far) best = { at, poly: i, far }; } }); return best; }
  /** The corners of the shortest way, the goal last. Where the goal cannot be reached it leads to the nearest place that can. */
  way(from: V3, to: V3): { l: V3[]; whole: boolean } {
    const a = this.near(from), b = this.near(to); if (a.poly === b.poly) return { l: [b.at], whole: true }; const { gates, out } = this, n = gates.length, cost = new Float64Array(n + 1).fill(Infinity), via = new Int32Array(n + 1).fill(-1), done = new Uint8Array(n + 1), heap: [number, number][] = []; let end = -1, close = away(a.at, b.at), best = Infinity;
    const push = (x: [number, number]) => { let i = heap.push(x) - 1; while (i) { const u = (i - 1) >> 1; if (heap[u][0] <= x[0]) break; heap[i] = heap[u]; i = u; } heap[i] = x; }, pop = () => { const top = heap[0], x = heap.pop()!; if (heap.length) { let i = 0; for (;;) { let c = i * 2 + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[c][0] >= x[0]) break; heap[i] = heap[c]; i = c; } heap[i] = x; } return top; };
    const go = (poly: number, at: V3, so: number, by: number) => { for (const k of out[poly]) { const g = gates[k], c = so + away(at, g.at); if (done[k] || c >= cost[k] || (by >= 0 && g.to === gates[by].from)) continue; cost[k] = c; via[k] = by; push([c + away(g.at, b.at), k]); } }; go(a.poly, a.at, 0, -1);
    while (heap.length) { const [total, k] = pop(); if (total >= best) break; if (done[k]) continue; done[k] = 1; const g = gates[k], far = away(g.at, b.at); if (g.to === b.poly) { if (cost[k] + far < best) { best = cost[k] + far; end = k; } continue; } if (best === Infinity && far < close) { close = far; end = k; } go(g.to, g.at, cost[k], k); }
    const whole = best < Infinity, goal = whole ? b.at : this.onPiece(end < 0 ? a.poly : gates[end].to, b.at), doors: [V3, V3][] = []; for (let k = end; k >= 0; k = via[k]) { const { from: f, e } = gates[k], p = this.polys[f]; doors.push([this.v[p[e]], this.v[p[(e + 1) % p.length]]]); } doors.reverse(); return { l: taut(a.at, goal, doors, this.mid[a.poly]), whole };
  }
  private onPiece(i: number, p: V3): V3 { const l = this.polys[i]; let best = this.v[l[0]], far = Infinity; for (let k = 2; k < l.length; k++) { const at = onTri(p, this.v[l[0]], this.v[l[k - 1]], this.v[l[k]]), d = away(at, p); if (d < far) { far = d; best = at; } } return best; }
  /** Somewhere on the ground, by a number from 0 to 1. */
  some(r: number): V3 { const size = this.polys.map((l) => { let a = 0; for (let k = 2; k < l.length; k++) a += Math.abs(cross(this.v[l[0]], this.v[l[k - 1]], this.v[l[k]])); return a; }); let q = r * size.reduce((x, y) => x + y, 0); for (let i = 0; i < size.length; i++) { if (q <= size[i]) return this.mid[i]; q -= size[i]; } return this.mid[0]; }
}
/** Pulls a string tight through doors. */
function taut(from: V3, to: V3, doors: [V3, V3][], inside: V3): V3[] {
  if (!doors.length) return [to]; /* Pieces all turn the same way round, so the first door tells which side is which. */ const turned = cross(inside, doors[0][0], doors[0][1]) < 0, gates: [V3, V3][] = [...doors.map(([a, b]): [V3, V3] => (turned ? [b, a] : [a, b])), [to, to]], out: V3[] = []; let apex = from, [l, r] = [from, from], li = 0, ri = 0; const same = (a: V3, b: V3) => Math.abs(a[0] - b[0]) + Math.abs(a[2] - b[2]) < 1e-6;
  for (let i = 0, turns = 0; i < gates.length && turns < 20000; i++, turns++) {
    const [R, L] = gates[i]; if (cross(apex, r, R) >= 0) { if (same(apex, r) || cross(apex, l, R) < 0) { r = R; ri = i; } else { if (!out.length || !same(out[out.length - 1], l)) out.push(l); apex = r = l; i = ri = li; continue; } }
    if (cross(apex, l, L) <= 0) { if (same(apex, l) || cross(apex, r, L) > 0) { l = L; li = i; } else { if (!out.length || !same(out[out.length - 1], r)) out.push(r); apex = l = r; i = li = ri; continue; } }
  }
  if (!out.length || !same(out[out.length - 1], to)) out.push(to); return out;
}
