import type { Laid } from './ropes';

/* The flat pieces that clothes are cut from. A garment begins sewn, around the body, so its pieces are found the other way round: they are laid flat so that every thread keeps its length as well as it can. */

export type P2 = [number, number];
/** The four sides of a piece, as it lies: below, right, above, left. Places on it go from left to right and from below to above, as a share of its points. */
export type Side = 0 | 1 | 2 | 3;
/** A point of an outline that was moved, in centimetres. */
export interface Move { side: Side; t: number; by: P2 }
/** A part of a side. It runs from `from` to `to`, which may be the smaller one. */
export interface Edge { name: string; side: Side; from: number; to: number }
/** Two edges that are sewn to each other, beginning with beginning. Those a garment comes with are called after the sides they join. */
export interface Stitch { id: string; a: Edge; b: Edge; /** The number it is shown with, for those that were added. */ n?: number }
/** What was changed: the forms of pieces by their names, which seams of the garment were undone, and which were added. */
export interface Cutting { pieces: Record<string, { moves?: Move[] }>; undone?: string[]; sewn?: Stitch[] }
/** A piece as it lies on the table. */
export interface Flat {
  name: string; /** Squares across and up. */ nx: number; ny: number; /** Metres, row by row from below, x and y. */ at: Float64Array; /** Where its outline can be taken hold of. */ grips: { side: Side; t: number; corner: boolean; /** The outline turns here, as below an arm. It stays where it is when others move. */ sharp?: boolean }[];
  /** The piece on the other side of the body, and whether it lies the other way round. A back is its own. */ twin?: { name: string; flip: boolean };
  /** Rows that are pulled together, like a knitted cuff: which row, and to what share of the width. */ drawn: Record<number, number>;
}

const NAMES: Record<number, string[]> = { 4: ['Right front leg', 'Right back leg', 'Left front leg', 'Left back leg'], 6: ['Right front', 'Left front', 'Back', 'Collar', 'Right sleeve', 'Left sleeve'] };
const far = (x: ArrayLike<number>, a: number, b: number) => Math.sqrt((x[a * 2] - x[b * 2]) ** 2 + (x[a * 2 + 1] - x[b * 2 + 1]) ** 2);
/** How long the thread between two points of a garment is. */
export type Reach = (a: number, b: number) => number;
/** The lengths of threads as they were laid out, with what is gathered or drawn in. The same as `apart` of the net. */
export const reachOf = (l: Laid): Reach => (a, b) => {
  const d = Math.sqrt((l.x[a * 3] - l.x[b * 3]) ** 2 + (l.x[a * 3 + 1] - l.x[b * 3 + 1]) ** 2 + (l.x[a * 3 + 2] - l.x[b * 3 + 2]) ** 2), e = l.ease; if (!e) return d;
  const c = Math.abs(l.at[a * 2] - l.at[b * 2]) * (e[a * 4 + 2] + e[b * 4 + 2]), r = Math.abs(l.at[a * 2 + 1] - l.at[b * 2 + 1]) * (e[a * 4 + 3] + e[b * 4 + 3]), u = (e[a * 4] + e[b * 4]) / 2, v = (e[a * 4 + 1] + e[b * 4 + 1]) / 2; return c + r > 0 ? d * Math.sqrt((c * c * u * u + r * r * v * v) / (c * c + r * r)) : d;
};

/** Lays the panels of a garment flat. */
export function flatten(l: Laid): Flat[] {
  const reach = reachOf(l), all = (l.panels ?? []).map(({ o, nx, ny }, k): Flat => {
    const id = (i: number, j: number) => o + j * (nx + 1) + i, n = (nx + 1) * (ny + 1), at = new Float64Array(n * 2), wide = Array.from({ length: ny + 1 }, (_, j) => { let s = 0; for (let i = 0; i < nx; i++) s += reach(id(i, j), id(i + 1, j)); return s; }), drawn: Record<number, number> = {};
    // Ribs pull cloth together that was cut as wide as what is beside it.
    if (ny > 8) for (const up of [true, false]) { const row = (j: number) => (up ? j : ny - j), W = (j: number) => wide[row(Math.min(ny, j))]; let j = 0; while (j < ny / 2 && W(j) < 0.8 * Math.max(...[1, 2, 3, 4].map((e) => W(j + e)))) j++; const less = Math.min(0, W(j) - W(j + 3)) / 3; for (let i = 0; i < j; i++) drawn[row(i)] = Math.min(1, W(i) / (W(j) + less * (j - i))); }
    // It begins as a sheet whose rows are as long as they should be.
    let y = 0; for (let j = 0; j <= ny; j++) { if (j) { let s = 0; for (let i = 0; i <= nx; i++) s += reach(id(i, j), id(i, j - 1)); y += s / (nx + 1); } let x = -wide[j] / (drawn[j] ?? 1) / 2; for (let i = 0; i <= nx; i++) { at[(j * (nx + 1) + i) * 2] = x; at[(j * (nx + 1) + i) * 2 + 1] = y; if (i < nx) x += reach(id(i, j), id(i + 1, j)) / (drawn[j] ?? 1); } }
    const T: [number, number, number, number][] = [], add = (i: number, j: number, u: number, v: number, w: number) => { const a = j * (nx + 1) + i, b = v * (nx + 1) + u; T.push([a, b, j === v ? reach(o + a, o + b) / (drawn[j] ?? 1) : i !== u && (drawn[j] || drawn[v]) ? far(at, a, b) : reach(o + a, o + b), w]); };
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { if (i < nx) add(i, j, i + 1, j, 0.8); if (j < ny) add(i, j, i, j + 1, 0.8); if (i < nx && j < ny) { add(i, j, i + 1, j + 1, 0.25); add(i + 1, j, i, j + 1, 0.25); } }
    for (let r = 0; r < 500; r++) for (let q = 0; q < T.length; q++) { const [a, b, rest, w] = T[r & 1 ? T.length - 1 - q : q], x = at[b * 2] - at[a * 2], z = at[b * 2 + 1] - at[a * 2 + 1], d = Math.sqrt(x * x + z * z) + 1e-9, e = ((d - rest) / d) * 0.5 * w; at[a * 2] += x * e; at[a * 2 + 1] += z * e; at[b * 2] -= x * e; at[b * 2 + 1] -= z * e; }
    // It lies straight, with its middle at 0.
    const m = nx >> 1, a = m * 2, b = (ny * (nx + 1) + m) * 2, turn = Math.atan2(at[b] - at[a], at[b + 1] - at[a + 1]), c = Math.cos(turn), s = Math.sin(turn); let mx = 0, low = Infinity; for (let i = 0; i < n; i++) { const x = at[i * 2], z = at[i * 2 + 1]; at[i * 2] = x * c - z * s; at[i * 2 + 1] = x * s + z * c; mx += at[i * 2] / n; low = Math.min(low, at[i * 2 + 1]); } for (let i = 0; i < n; i++) { at[i * 2] -= mx; at[i * 2 + 1] -= low; }
    return { name: NAMES[l.panels!.length]?.[k] ?? `Piece ${k + 1}`, nx, ny, at, grips: grips({ nx, ny, at }), drawn };
  });
  // Which one is on the other side of the body: where its points are mirrored.
  all.forEach((p, k) => { const { o, nx, ny } = l.panels![k], place = (q: number, i: number, j: number) => { const g = l.panels![q], a = (g.o + j * (g.nx + 1) + i) * 3; return [l.x[a], l.x[a + 1], l.x[a + 2]]; }; void o; all.forEach((t, q) => { const g = l.panels![q]; if (p.twin || g.nx !== nx || g.ny !== ny) return; for (const flip of [true, false]) { let off = 0; for (const [i, j] of [[0, 0], [nx, 0], [0, ny], [nx, ny], [nx >> 1, ny >> 1]]) { const a = place(k, i, j), b = place(q, flip ? nx - i : i, j); off = Math.max(off, Math.abs(a[0] + b[0]), Math.abs(a[1] - b[1]), Math.abs(a[2] - b[2])); } if (off < 0.004) p.twin = { name: t.name, flip }; } }); });
  // Both sides of the body are held at the same places.
  all.forEach((p, k) => { const t = p.twin && all.find((q) => q.name === p.twin!.name); if (!t) return; const other = (g: Flat['grips'][number]) => { const m = mirrored(p, { side: g.side, t: g.t, by: [0, 0] })!; return { ...g, side: m.side, t: m.t }; }; if (t === p) { if (!p.twin!.flip) return; const half = p.grips.filter((g) => g.side === 1 || (g.side !== 3 && g.t <= 0.5)); p.grips = [...half, ...half.filter((g) => g.side === 1 || g.t < 0.5).map(other)]; } else if (all.indexOf(t) > k) t.grips = p.grips.map(other); });
  return all;
}

/** The points of a side, in order. */
export const sideOf = ({ nx, ny }: Pick<Flat, 'nx' | 'ny'>, side: Side): number[] => (side === 0 ? Array.from({ length: nx + 1 }, (_, i) => i) : side === 2 ? Array.from({ length: nx + 1 }, (_, i) => ny * (nx + 1) + i) : Array.from({ length: ny + 1 }, (_, j) => j * (nx + 1) + (side === 1 ? nx : 0)));
/** Its corners, and the points between them that make its form: each time the one that is farthest from a straight line. */
function grips(p: Pick<Flat, 'nx' | 'ny' | 'at'>): Flat['grips'] {
  const out: Flat['grips'] = []; for (const side of [0, 1, 2, 3] as Side[]) {
    const l = sideOf(p, side), N = l.length - 1, on = [0, N], near = Math.max(1, Math.round(N * 0.12)), x = (k: number): P2 => [p.at[l[k] * 2], p.at[l[k] * 2 + 1]];
    while (on.length < 6) { let best = -1, most = 0.006; for (let q = 1; q < on.length; q++) { const a = x(on[q - 1]), b = x(on[q]), dx = b[0] - a[0], dy = b[1] - a[1], len = Math.sqrt(dx * dx + dy * dy) + 1e-9; for (let k = on[q - 1] + near; k <= on[q] - near; k++) { const c = x(k), d = Math.abs((c[0] - a[0]) * dy - (c[1] - a[1]) * dx) / len; if (d > most) { most = d; best = k; } } } if (best < 0) break; on.push(best); on.sort((a, b) => a - b); }
    // A long straight side can be bent as well.
    for (let q = on.length - 1; q > 0; q--) if (on.length < 6 && on[q] - on[q - 1] > N * 0.45) on.splice(q, 0, Math.round((on[q] + on[q - 1]) / 2));
    for (const k of on) if (side === 0 || side === 2 || (k && k < N)) { const a = x(Math.max(0, k - 2)), b = x(k), c = x(Math.min(N, k + 2)), p1 = Math.atan2(b[1] - a[1], b[0] - a[0]), p2 = Math.atan2(c[1] - b[1], c[0] - b[0]), bend = Math.abs(Math.atan2(Math.sin(p2 - p1), Math.cos(p2 - p1))), corner = k === 0 || k === N; out.push({ side, t: k / N, corner, ...(!corner && bend > 0.45 ? { sharp: true } : {}) }); }
  }
  return out;
}

/** The sides of its panel that a point lies on, and how far along. */
const sidesAt = ({ o, nx, ny }: { o: number; nx: number; ny: number }, i: number): [Side, number][] => { const c = (i - o) % (nx + 1), r = Math.floor((i - o) / (nx + 1)), l: [Side, number][] = []; if (!r) l.push([0, c]); if (c === nx) l.push([1, r]); if (r === ny) l.push([2, c]); if (!c) l.push([3, r]); return l; };
const panelAt = (P: { o: number }[], i: number) => { let k = P.length - 1; while (k && i < P[k].o) k--; return k; };
const longSide = (p: { nx: number; ny: number }, side: Side) => (side === 0 || side === 2 ? p.nx : p.ny);
/** The seams a garment comes with: stitches that follow each other along two sides. `of` gives the stitches of each. */
export function seamsOf(l: Laid): (Stitch & { of: number[] })[] {
  const P = l.panels ?? [], names = NAMES[P.length] ?? P.map((_, k) => `Piece ${k + 1}`), at = (i: number) => panelAt(P, i), /* Where three pieces meet, each is sewn to each. */ heaps = new Map<number, number[]>(), index = new Map<string, number>(), lines = new Map<string, [number, number, number][]>();
  (l.sewn ?? []).forEach(([a, b], q) => { index.set(`${a}/${b}`, q); const h = [...new Set([...(heaps.get(a) ?? [a]), ...(heaps.get(b) ?? [b])])].sort((x, y) => x - y); for (const i of h) heaps.set(i, h); });
  for (const h of new Set(heaps.values())) h.forEach((a, n) => h.slice(n + 1).forEach((b) => { const q = index.get(`${a}/${b}`) ?? -1, A = at(a), B = at(b); for (const [s, u] of sidesAt(P[A], a)) for (const [t, v] of sidesAt(P[B], b)) { if (A === B && s === t) continue; const k = `${A}:${s}~${B}:${t}`; lines.set(k, [...(lines.get(k) ?? []), [u, v, q]]); } }));
  const out: (Stitch & { of: number[] })[] = []; for (const [k, all] of lines) {
    const [[A, s], [B, t]] = k.split('~').map((x) => x.split(':').map(Number)), a = P[A], b = P[B], put = (run: [number, number, number][]) => { if (run.length < 2) return; const e = run[run.length - 1], id = `${names[A]}:${s}~${names[B]}:${t}`, twice = out.filter((q) => q.id.split('#')[0] === id).length; out.push({ id: twice ? `${id}#${twice}` : id, a: { name: names[A], side: s as Side, from: run[0][0] / longSide(a, s as Side), to: e[0] / longSide(a, s as Side) }, b: { name: names[B], side: t as Side, from: run[0][1] / longSide(b, t as Side), to: e[1] / longSide(b, t as Side) }, of: run.map((q) => q[2]).filter((q) => q >= 0) }); };
    all.sort((x, y) => x[0] - y[0]); let run: typeof all = []; for (const q of all) { if (all.some((x) => x !== q && x[0] === q[0]) && !all.some((x) => Math.abs(x[0] - q[0]) === 1 && Math.abs(x[1] - q[1]) === 1)) continue; const w = run[run.length - 1]; if (w && (q[0] - w[0] !== 1 || Math.abs(q[1] - w[1]) !== 1 || (run.length > 1 && q[1] - w[1] !== w[1] - run[run.length - 2][1]))) { put(run); run = []; } run.push(q); } put(run);
  } return out;
}
/** Where a place on the outline is on the piece's other side. */
const mirrored = (p: Flat, m: Move): Move | undefined => { if (!p.twin) return undefined; if (!p.twin.flip) return { ...m }; const side = (m.side === 1 ? 3 : m.side === 3 ? 1 : m.side) as Side; return { side, t: m.side === 0 || m.side === 2 ? 1 - m.t : m.t, by: [0 - m.by[0], m.by[1]] }; };
