import type { Net, V3 } from './scene';
import type { Pieces } from './fine.worker';

/** Very dense nets are drawn with no more triangles than the picture can show. They are cut into pieces beside the page, each piece in several finenesses, and for every view those are chosen that are off by less than a point of the screen.
 *  Until the pieces are there, and while somebody still works on the net, all of it is drawn. */
export const DENSE = 150_000;
const SAY = 16;
export interface Fine { pieces: Pieces; /** The same points, in the order that suits the pieces. */ net: Net; /** Few triangles, for rays and for light from the sky. */ low: Net; /** Which net it was made of. */ made: number; moved: number; /** How far the coarse one may be off, in the net's own size. */ off: number }
interface Job { made: number; moved: number; since: number; asked: boolean; done?: Fine; wrong?: boolean }
const jobs = new WeakMap<Uint32Array, Job>(); let worker: Worker | undefined, last = 0, open_ = 0; const waits = new Map<number, (p?: Pieces) => void>();
/** Whether any net is still being cut. */ export const cutting = () => open_ > 0;
/** Without the fourth number of each point. */
export const three = (x: Float32Array) => { const o = new Float32Array((x.length / 4) * 3); for (let i = 0, k = 0; i < x.length; i += 4) { o[k++] = x[i]; o[k++] = x[i + 1]; o[k++] = x[i + 2]; } return o; };
const ask = (n: Net): Promise<Pieces | undefined> => { const id = ++last, pos = three(n.x), face = three(n.face); if (!worker) { worker = new Worker(new URL('./fine.worker.ts', import.meta.url), { type: 'module' }); worker.onmessage = (e: MessageEvent<{ id: number; p?: Pieces }>) => { waits.get(e.data.id)?.(e.data.p); waits.delete(e.data.id); }; worker.onerror = () => { for (const f of waits.values()) f(); waits.clear(); }; } return new Promise((ok) => { waits.set(id, ok); worker!.postMessage({ id, pos, face, tris: n.tris }, [pos.buffer, face.buffer]); }); };
/** The pieces of a dense net, once they are there. `now` counts milliseconds. */
export const fineOf = (n: Net, now: number, wait = 700): Fine | undefined => {
  if (n.tris.length < DENSE * 3) return undefined; let j = jobs.get(n.tris); if (!j || j.made !== n.made || j.moved !== n.moved) { if (j?.asked && !j.done && !j.wrong) open_--; j = { made: n.made, moved: n.moved, since: now, asked: false }; jobs.set(n.tris, j); open_++; }
  if (j.done || j.wrong) return j.done; if (!j.asked && now - j.since >= wait) { j.asked = true; const mine = j; const end = (p?: Pieces) => { if (jobs.get(n.tris) !== mine) return; open_--; if (p) mine.done = fineFrom(n, p); else mine.wrong = true; }; try { ask(n).then(end); } catch { end(); } } return j.done;
};
/** For whoever has the pieces already. */
export const keepFine = (n: Net, p: Pieces) => { jobs.set(n.tris, { made: n.made, moved: n.moved, since: 0, asked: true, done: fineFrom(n, p) }); };
export const fineFrom = (n: Net, pieces: Pieces): Fine => {
  const sort = (x: Float32Array, k: number) => { const { order } = pieces, o = new Float32Array(order.length * k); for (let i = 0; i < order.length; i++) for (let e = 0; e < k; e++) o[i * k + e] = x[order[i] * k + e]; return o; }; n = { ...n, x: sort(n.x, 4), face: sort(n.face, 4), ...(n.uv && { uv: sort(n.uv, 2) }), tris: pieces.tris };
  const to = new Map<number, number>(), t: number[] = [], e = pieces.off; for (const p of pieces.low) { let v = to.get(p); if (v === undefined) to.set(p, (v = to.size)); t.push(v); }
  const x = new Float32Array(to.size * 4), face = new Float32Array(to.size * 4), uv = n.uv && new Float32Array(to.size * 2); for (const [from, i] of to) { x.set(n.x.subarray(from * 4, from * 4 + 4), i * 4); face.set(n.face.subarray(from * 4, from * 4 + 4), i * 4); uv?.set(n.uv!.subarray(from * 2, from * 2 + 2), i * 2); }
  // Drawn in by as much as it is off, so that no ray that starts on the fine surface starts inside the coarse one.
  const way = new Float32Array(to.size * 3); for (let i = 0; i < t.length; i += 3) { const [a, b, c] = [t[i] * 4, t[i + 1] * 4, t[i + 2] * 4], u = [0, 1, 2].map((e) => x[b + e] - x[a + e]), v = [0, 1, 2].map((e) => x[c + e] - x[a + e]), q = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], out = q[0] * face[a] + q[1] * face[a + 1] + q[2] * face[a + 2] < 0 ? -1 : 1; for (const p of [a, b, c]) for (let k = 0; k < 3; k++) way[(p / 4) * 3 + k] += q[k] * out; } for (let i = 0; i < to.size; i++) { const l = Math.hypot(way[i * 3], way[i * 3 + 1], way[i * 3 + 2]) || 1; for (let k = 0; k < 3; k++) x[i * 4 + k] -= (way[i * 3 + k] / l) * e; }
  return { pieces, net: n, low: { x, face, ...(uv && { uv }), tris: Uint32Array.from(t), made: 1, moved: 0 }, made: n.made, moved: n.moved, off: e };
};
/** What is looked at from where. Without an eye, everything is as far off as `off` says, in metres. */
export interface Glance { eye?: V3; /** Points of the screen for a metre that is a metre away, divided by how many points it may be off. */ k: number; off?: number; /** Six planes of what is seen, four numbers each. */ sides?: Float32Array }
export interface Choice_ { counts: Int32Array; offsets: Int32Array; many: number; tris: number }
/** Chooses pieces. `m` says where the net stands, as sixteen numbers. */
export const choose = (p: Pieces, m: ArrayLike<number>, g: Glance, to?: Choice_): Choice_ => {
  const n = p.many.length, o = to && to.counts.length >= n ? to : { counts: new Int32Array(n), offsets: new Int32Array(n), many: 0, tris: 0 }, size = Math.max(Math.hypot(m[0], m[1], m[2]), Math.hypot(m[4], m[5], m[6]), Math.hypot(m[8], m[9], m[10])), { say, first, many } = p, { eye, sides, k } = g, off = (g.off ?? 0) / size; let c = 0, all = 0, end = -1;
  const seen = (err: number, i: number) => { if (err <= 0) return true; if (err >= 1e29) return false; if (!eye) return err <= off; const x = say[i], y = say[i + 1], z = say[i + 2], d = Math.hypot(m[0] * x + m[4] * y + m[8] * z + m[12] - eye[0], m[1] * x + m[5] * y + m[9] * z + m[13] - eye[1], m[2] * x + m[6] * y + m[10] * z + m[14] - eye[2]) - say[i + 3] * size; return d > 0 && err * size * k <= d; };
  for (let i = 0; i < n; i++) { const s = i * SAY; if (eye ? !seen(say[s + 4], s + 5) || seen(say[s + 9], s + 10) : !seen(say[s + 14], 0) || seen(say[s + 15], 0)) continue; if (sides) { const x = say[s], y = say[s + 1], z = say[s + 2], X = m[0] * x + m[4] * y + m[8] * z + m[12], Y = m[1] * x + m[5] * y + m[9] * z + m[13], Z = m[2] * x + m[6] * y + m[10] * z + m[14], r = -say[s + 3] * size; let out = false; for (let q = 0; q < 24 && !out; q += 4) out = sides[q] * X + sides[q + 1] * Y + sides[q + 2] * Z + sides[q + 3] < r; if (out) continue; }
    all += many[i]; if (first[i] === end) o.counts[c - 1] += many[i]; else { o.counts[c] = many[i]; o.offsets[c++] = first[i] * 4; } end = first[i] + many[i]; }
  o.many = c; o.tris = all / 3; return o;
};
/** The six sides of what a camera sees, from its matrix. */
export const sidesOf = (V: ArrayLike<number>): Float32Array => { const o = new Float32Array(24), row = (r: number) => [V[r], V[4 + r], V[8 + r], V[12 + r]], w = row(3); for (let a = 0; a < 3; a++) for (const [s, at] of [[1, 0], [-1, 1]]) { const q = row(a).map((x, i) => w[i] + s * x), l = Math.hypot(q[0], q[1], q[2]) || 1; o.set(q.map((x) => x / l), (a * 2 + at) * 4); } return o; };
