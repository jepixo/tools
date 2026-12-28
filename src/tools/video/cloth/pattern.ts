import { RIB, type Laid } from './ropes';

/* The flat pieces that clothes are cut from. A garment begins sewn, around the body, so its pieces are found the other way round: they are laid flat so that every thread keeps its length as well as it can. What somebody changes is kept as how far points of an outline were moved. So all that was not touched stays exactly as it is, the dials of the garment go on working under it, and it fits a quick version with fewer points as well. */

export type P2 = [number, number];
/** The four sides of a piece, as it lies: below, right, above, left. Places on it go from left to right and from below to above, as a share of its points. */
export type Side = 0 | 1 | 2 | 3;
/** A point of an outline that was moved, in centimetres. */
export interface Move { side: Side; t: number; by: P2 }
/** What was changed, by the name of the piece. */
export interface Cutting { pieces: Record<string, { moves?: Move[] }> }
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

const same = (a: { side: Side; t: number }, b: { side: Side; t: number }) => a.side === b.side && Math.abs(a.t - b.t) < 0.004;
/** The moves of a piece with those that come from its other side. */
export const mirrored = (p: Flat, m: Move): Move | undefined => { if (!p.twin) return undefined; if (!p.twin.flip) return { ...m }; const side = (m.side === 1 ? 3 : m.side === 3 ? 1 : m.side) as Side; return { side, t: m.side === 0 || m.side === 2 ? 1 - m.t : m.t, by: [0 - m.by[0], m.by[1]] }; };
/** Moves a point of an outline to where it should be, and the one on the other side of the body with it. */
export function moved(c: Cutting, all: Flat[], name: string, m: Move, both = true): Cutting {
  const put = (c: Cutting, name: string, m: Move): Cutting => { const old = c.pieces[name]?.moves ?? [], rest = old.filter((q) => !same(q, m)), moves = Math.abs(m.by[0]) + Math.abs(m.by[1]) > 1e-4 ? [...rest, m] : rest, { [name]: _, ...others } = c.pieces; void _; return { ...c, pieces: moves.length ? { ...others, [name]: { ...c.pieces[name], moves } } : others }; };
  const p = all.find((q) => q.name === name), t = both && p ? mirrored(p, m) : undefined; let next = put(c, name, m); if (t && !(p!.twin!.name === name && same(t, m))) next = put(next, p!.twin!.name, t); return next;
}

/** How far each place of a piece goes, in metres: `u` across and `v` up, from 0 to 1. Corners and sharp turns hold the outline where they are, what is smooth goes along with its neighbours, and inside it goes over evenly. */
export function shifts(p: Pick<Flat, 'grips'>, moves: Move[]): (u: number, v: number) => P2 {
  const corner = (u: 0 | 1, v: 0 | 1): P2 => moves.find((m) => same(m, { side: v ? 2 : 0, t: u }))?.by ?? [0, 0], C = [corner(0, 0), corner(1, 0), corner(0, 1), corner(1, 1)];
  const line = (side: Side): ((t: number) => P2) => {
    const [a, b] = side === 0 ? [C[0], C[1]] : side === 1 ? [C[1], C[3]] : side === 2 ? [C[2], C[3]] : [C[0], C[2]], l: [number, P2][] = [[0, a], [1, b]]; for (const g of p.grips) if (g.side === side && !g.corner) { const by = moves.find((m) => same(m, g))?.by; if (by || g.sharp) l.push([g.t, by ?? [0, 0]]); } for (const m of moves) if (m.side === side && m.t > 0.004 && m.t < 0.996 && !l.some(([t]) => Math.abs(t - m.t) < 0.004)) l.push([m.t, m.by]); l.sort((q, r) => q[0] - r[0]);
    if (l.every(([, by]) => !by[0] && !by[1])) return () => [0, 0];
    // It bends evenly through them, and never farther out than they are.
    const way = (e: 0 | 1) => { const d = l.slice(1).map(([t, by], i) => (by[e] - l[i][1][e]) / (t - l[i][0])), s = l.map((_, i) => (i === 0 ? d[0] : i === l.length - 1 ? d[i - 1] : d[i - 1] * d[i] <= 0 ? 0 : (2 * d[i - 1] * d[i]) / (d[i - 1] + d[i]))); return (t: number) => { let i = 0; while (i < l.length - 2 && t > l[i + 1][0]) i++; const h = l[i + 1][0] - l[i][0], x = Math.min(1, Math.max(0, (t - l[i][0]) / h)), x2 = x * x, x3 = x2 * x; return (2 * x3 - 3 * x2 + 1) * l[i][1][e] + (x3 - 2 * x2 + x) * h * s[i] + (3 * x2 - 2 * x3) * l[i + 1][1][e] + (x3 - x2) * h * s[i + 1]; }; }, X = way(0), Y = way(1); return (t) => [X(t), Y(t)];
  }, [B, R, A, L] = ([0, 1, 2, 3] as Side[]).map(line);
  return (u, v) => { const b = B(u), a = A(u), l = L(v), r = R(v); return [0, 1].map((e) => ((1 - v) * b[e] + v * a[e] + (1 - u) * l[e] + u * r[e] - ((1 - u) * (1 - v) * C[0][e] + u * (1 - v) * C[1][e] + (1 - u) * v * C[2][e] + u * v * C[3][e])) / 100) as P2; };
}
/** A place of a piece as it lies, between its points. */
export const placeOn = (p: Flat) => (u: number, v: number): P2 => { const x = Math.min(p.nx - 1e-6, Math.max(0, u * p.nx)), y = Math.min(p.ny - 1e-6, Math.max(0, v * p.ny)), i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, q = (i_: number, j_: number, e: number) => p.at[((j + j_) * (p.nx + 1) + i + i_) * 2 + e]; return [0, 1].map((e) => (1 - b) * ((1 - a) * q(0, 0, e) + a * q(1, 0, e)) + b * ((1 - a) * q(0, 1, e) + a * q(1, 1, e))) as P2; };

/** The outline of a piece from one place of a side to another, in centimetres. */
export function outline(p: Flat, moves: Move[], side: Side, a = 0, b = 1): P2[] { const lies = placeOn(p), go = shifts(p, moves), n = a === b ? 0 : Math.max(2, Math.round((side === 0 || side === 2 ? p.nx : p.ny) * 2 * (b - a))); return Array.from({ length: n + 1 }, (_, i): P2 => { const t = n ? a + ((b - a) * i) / n : a, [u, v] = side === 0 ? [t, 0] : side === 1 ? [1, t] : side === 2 ? [t, 1] : [0, t], [x, y] = lies(u, v), [dx, dy] = go(u, v); return [(x + dx) * 100, (y + dy) * 100]; }); }

type Panel = NonNullable<Laid['panels']>[number];
/** Values of a grid between its points, and beyond its edge straight on. */
const between = (a: ArrayLike<number>, many: number, { o, nx, ny }: { o: number; nx: number; ny: number }) => (u: number, v: number, e: number) => { const x = u * nx, y = v * ny, i = Math.min(nx - 1, Math.max(0, Math.floor(x))), j = Math.min(ny - 1, Math.max(0, Math.floor(y))), s = x - i, t = y - j, q = (i: number, j: number) => a[(o + j * (nx + 1) + i) * many + e]; return (1 - t) * ((1 - s) * q(i, j) + s * q(i + 1, j)) + t * ((1 - s) * q(i, j + 1) + s * q(i + 1, j + 1)); };

/** Cuts a garment the way it was changed on the table, and nets it anew: there are more rows where a piece got longer and fewer where it got shorter, ribs stay as high as they were, and it begins on the body where the new piece would lie. What was not changed keeps its lengths to the thread. */
export function recut(l: Laid, all: Flat[], c: Cutting): Laid {
  const P = l.panels; if (!P || !P.some((_, k) => all[k] && c.pieces[all[k].name]?.moves?.length)) return l;
  const reach = reachOf(l), n = l.x.length / 3, part = new Int32Array(n), own = P.map((p, k) => { for (let i = p.o; i < p.o + (p.nx + 1) * (p.ny + 1); i++) part[i] = k; const f = all[k], lies = between(f.at, 2, { o: 0, nx: f.nx, ny: f.ny }), go = shifts(f, c.pieces[f.name]?.moves ?? []), drawn = (v: number) => { const y = Math.min(f.ny, Math.max(0, v * f.ny)), a = Math.floor(y), b = Math.min(f.ny, a + 1), t = y - a; return (1 - t) * (f.drawn[a] ?? 1) + t * (f.drawn[b] ?? 1); }, to = (u: number, v: number): P2 => { const [x, y] = go(u, v); return [lies(u, v, 0) + x, lies(u, v, 1) + y]; }; return { p, f, lies, go, drawn, to }; });
  // Pieces that are sewn row to row share their rows.
  const group = P.map((_, k) => k), find = (k: number): number => (group[k] === k ? k : find(group[k])), row = (i: number) => Math.floor((i - P[part[i]].o) / (P[part[i]].nx + 1)), column = (i: number) => (i - P[part[i]].o) % (P[part[i]].nx + 1), edge = (i: number) => column(i) === 0 || column(i) === P[part[i]].nx;
  for (const [a, b] of l.sewn ?? []) if (P[part[a]].ny === P[part[b]].ny && row(a) === row(b) && edge(a) && edge(b)) group[find(part[a])] = find(part[b]);
  // An armhole meets a sleeve crosswise, and that has as many points as before, so its rows are kept.
  const kept = new Set<string>(); for (const pair of l.sewn ?? []) { const [a, b] = pair; if (find(part[a]) !== find(part[b])) for (const i of pair) if (edge(i)) kept.add(`${find(part[i])}:${row(i)}`); }
  const rows = new Map<number, number[]>(), gone = (q: P2, r: P2) => Math.sqrt((q[0] - r[0]) ** 2 + (q[1] - r[1]) ** 2);
  for (let k = 0; k < P.length; k++) { const g = find(k); if (rows.has(g)) continue; const { ny } = P[g], long: number[] = [], old: number[] = []; for (let j = 0; j < ny; j++) { let most = 0, was = 0; own.forEach((q, m) => { if (find(m) !== g) return; for (const u of [0, 0.25, 0.5, 0.75, 1]) { most = Math.max(most, gone(q.to(u, j / ny), q.to(u, (j + 1) / ny))); was = Math.max(was, Math.hypot(q.lies(u, j / ny, 0) - q.lies(u, (j + 1) / ny, 0), q.lies(u, j / ny, 1) - q.lies(u, (j + 1) / ny, 1))); } }); long.push(most); old.push(was); }
    // Rows that keep their height stay as they are. The others are laid out anew, as far apart as they were.
    const V = [0], odd = (j: number) => !(kept.has(`${g}:${j}`) && kept.has(`${g}:${j + 1}`)) && (long[j] > old[j] * 1.15 || long[j] < old[j] * 0.85); for (let j = 0; j < ny;) { if (!odd(j)) { V.push(++j / ny); continue; } let e = j, sum = 0, was = 0; while (e < ny && odd(e)) { sum += long[e]; was += old[e]; e++; } const many = Math.max(1, Math.min(200, Math.round((sum / was) * (e - j)))); let q = j, before = 0; for (let i = 1; i < many; i++) { const s = (sum * i) / many; while (q < e - 1 && before + long[q] < s) before += long[q++]; V.push((q + Math.min(1, (s - before) / Math.max(1e-9, long[q]))) / ny); } V.push(e / ny); j = e; }
    rows.set(g, V); }
  const x: number[] = [], uv: number[] = [], at: number[] = [], quads: number[] = [], ease: number[] = [], rim: number[] = [], flat: number[] = [], spans: number[] = [], panels: Panel[] = []; let cols = 0;
  own.forEach(({ p, f, lies, go, drawn, to }, k) => {
    const V = rows.get(find(k))!, { nx } = p, ny = V.length - 1, o = x.length / 3, X = between(l.x, 3, p), UV = between(l.uv, 2, p), base = (i: number, j: number) => p.o + j * (p.nx + 1) + i, T = V.map((v) => Array.from({ length: nx + 1 }, (_, i) => to(i / nx, v)));
    // How much more or less cloth there is than the flat piece says, because no body is flat.
    const extra = new Float64Array((p.nx + 1) * (p.ny + 1) * 2); for (let j = 0; j <= p.ny; j++) for (let i = 0; i <= p.nx; i++) { const a = [Math.max(0, i - 1), Math.min(p.nx, i + 1)], b = [Math.max(0, j - 1), Math.min(p.ny, j + 1)], q = (i: number, j: number): P2 => [lies(i / p.nx, j / p.ny, 0), lies(i / p.nx, j / p.ny, 1)], keep = (z: number) => Math.min(1.25, Math.max(0.8, z)); extra[(j * (p.nx + 1) + i) * 2] = keep((reach(base(a[0], j), base(i, j)) + reach(base(i, j), base(a[1], j))) / (gone(q(a[0], j), q(i, j)) + gone(q(i, j), q(a[1], j))) / drawn(j / p.ny)); extra[(j * (p.nx + 1) + i) * 2 + 1] = keep((reach(base(i, b[0]), base(i, j)) + reach(base(i, j), base(i, b[1]))) / (gone(q(i, b[0]), q(i, j)) + gone(q(i, j), q(i, b[1])))); } const more = between(extra, 2, { o: 0, nx: p.nx, ny: p.ny });
    // Heights on the old piece along its middle, to keep ribs and waistbands as high as they were.
    const H = [0]; for (let j = 0; j < p.ny; j++) H.push(H[j] + Math.hypot(lies(0.5, (j + 1) / p.ny, 0) - lies(0.5, j / p.ny, 0), lies(0.5, (j + 1) / p.ny, 1) - lies(0.5, j / p.ny, 1))); const all_ = H[p.ny], vAt = (h: number) => { let j = 0; while (j < p.ny - 1 && H[j + 1] < h) j++; return (j + (h - H[j]) / (H[j + 1] - H[j])) / p.ny; }, whole = !!p.rib && p.rib[0] <= 0 && p.rib[1] >= p.ny, below = p.rib && !whole && p.rib[0] <= 0 ? H[p.rib[1]] : 0, above = p.rib && !whole && p.rib[0] > 0 ? all_ - H[p.rib[0]] : 0, bands = (p.across ?? []).map((j) => all_ - H[j]);
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
      const u = i / nx, v = V[j], q = T[j][i];
      // Where on the old piece this place lies: there it begins on the body.
      let a = u, b = v; for (let r = 0; r < 8; r++) { const e = 0.02, w = [lies(a, b, 0), lies(a, b, 1)], ux = (lies(a + e, b, 0) - w[0]) / e, uy = (lies(a + e, b, 1) - w[1]) / e, vx = (lies(a, b + e, 0) - w[0]) / e, vy = (lies(a, b + e, 1) - w[1]) / e, det = ux * vy - uy * vx; if (Math.abs(det) < 1e-9) break; const dx = q[0] - w[0], dy = q[1] - w[1]; a = Math.min(2, Math.max(-1, a + (dx * vy - dy * vx) / det)); b = Math.min(2.5, Math.max(-1.5, b + (ux * dy - uy * dx) / det)); }
      const still = Math.abs(q[0] - lies(u, v, 0)) + Math.abs(q[1] - lies(u, v, 1)) < 1e-7; for (let e = 0; e < 3; e++) x.push(still ? X(u, v, e) : X(a, b, e)); const [dx, dy] = go(u, v); uv.push(UV(u, v, 0) + dx, UV(u, v, 1) + dy); at.push(cols + i, j); flat.push(q[0], q[1]);
      let low = 0, high = 0, left = 0, right = 0; for (let e = 0; e < j; e++) low += gone(T[e][i], T[e + 1][i]); for (let e = j; e < ny; e++) high += gone(T[e][i], T[e + 1][i]); for (let e = 0; e < i; e++) left += gone(T[j][e], T[j][e + 1]); for (let e = i; e < nx; e++) right += gone(T[j][e], T[j][e + 1]);
      const pull = above && high < above * 1.6 ? drawn(vAt(all_ - high)) : below && low < below * 1.6 ? drawn(vAt(low)) : above || below ? 1 : drawn(v), wide = (left + right) / nx, tall = (gone(T[Math.max(0, j - 1)][i], q) + gone(q, T[Math.min(ny, j + 1)][i])) / (j && j < ny ? 2 : 1); ease.push(more(u, v, 0) * pull, more(u, v, 1), wide, tall);
      const knit = whole || (below && low < below - 1e-4) || (above && high < above - 1e-4); rim.push(knit ? RIB : Math.min(left * p.soft, right * p.soft, low - below, high - above, ...bands.map((h) => Math.abs(high - h))));
    }
    // Every thread is as much longer or shorter than its line on the flat piece as the one that was there before. So what was not changed keeps its lengths exactly.
    const from = (i: number, j: number): number => { if (below && Math.abs(gone(to(0.5, 0), to(0.5, p.rib![1] / p.ny)) / below - 1) > 0.08) { let low = 0; for (let e = 0; e < j; e++) low += gone(T[e][i], T[e + 1][i]); return low < below ? vAt(low) * p.ny : Math.max(p.rib![1], V[j] * p.ny); } if (above && Math.abs(gone(to(0.5, 1), to(0.5, p.rib![0] / p.ny)) / above - 1) > 0.08) { let high = 0; for (let e = j; e < ny; e++) high += gone(T[e][i], T[e + 1][i]); return high < above ? vAt(all_ - high) * p.ny : Math.min(p.rib![0], V[j] * p.ny); } return V[j] * p.ny; };
    const R = T.map((l_, j) => l_.map((_, i) => from(i, j))), span = (i: number, j: number, c: number, r: number): number => {
      if (i + c < 0 || i + c > nx || j + r > ny) return 0; let a = Math.round(R[j][i]), b = Math.round(R[j + r][i + c]); if (r && a === b) { if (R[j + r][i + c] > b && b < p.ny) b++; else if (a) a--; else b++; } if (!r) b = a;
      const g = (i: number, j: number): P2 => [lies(i / p.nx, j / p.ny, 0), lies(i / p.nx, j / p.ny, 1)]; return (gone(T[j][i], T[j + r][i + c]) * reach(base(i, a), base(i + c, b))) / Math.max(1e-6, gone(g(i, a), g(i + c, b)));
    }; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) spans.push(span(i, j, 1, 0), span(i, j, 0, 1), span(i, j, 1, 1), span(i, j, -1, 1));
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = o + j * (nx + 1) + i; quads.push(a, a + 1, a + nx + 2, a + nx + 1); } cols += nx + 2; void f; panels.push({ ...p, o, nx, ny });
  });
  // Seams go along with the edges they are on. Where one side has more points, some of them share a stitch, so that the longer edge is gathered into the shorter one.
  const spot = (i: number): [number, number, number] => { const p = P[part[i]]; return [part[i], column(i) / p.nx, row(i) / p.ny]; }, nearest = ([k, u, v]: [number, number, number]) => { const p = panels[k], V = rows.get(find(k))!; let j = 0; for (let q = 1; q <= p.ny; q++) if (Math.abs(V[q] - v) < Math.abs(V[j] - v)) j = q; return p.o + j * (p.nx + 1) + Math.round(u * p.nx); };
  const lines = new Map<string, [number, number][]>(), sideAt = (i: number, b: number): string => { const p = P[part[i]], c = column(i), r = row(i); void b; return `${part[i]}:${c === 0 ? 'l' : c === p.nx ? 'r' : r === 0 ? 'b' : 't'}`; }; for (const [a, b] of l.sewn ?? []) { const key = `${sideAt(a, b)}/${sideAt(b, a)}`; lines.set(key, [...(lines.get(key) ?? []), [a, b]]); }
  const sewn = new Map<string, [number, number]>(), tie = (a: number, b: number) => { if (a !== b) sewn.set(`${a}/${b}`, [a, b]); };
  for (const l_ of lines.values()) for (let q = 0; q < l_.length; q++) { const [a, b] = l_[q], A = spot(a), B = spot(b); tie(nearest(A), nearest(B)); const next = l_[q + 1]; if (!next) continue; const C = spot(next[0]), D = spot(next[1]), steps = Math.max(...[[A, C], [B, D]].map(([s, e]) => { const { o, nx } = panels[s[0]], a = nearest(s) - o, b = nearest(e) - o; return s[0] === e[0] ? Math.max(Math.abs((a % (nx + 1)) - (b % (nx + 1))), Math.abs(Math.floor(a / (nx + 1)) - Math.floor(b / (nx + 1)))) : 0; })); if (Math.abs(A[1] - C[1]) * P[A[0]].nx > 1.5 || Math.abs(A[2] - C[2]) * P[A[0]].ny > 1.5) continue; for (let z = 1; z < Math.min(steps, 12); z++) { const t = z / Math.min(steps, 12), m = (s: [number, number, number], e: [number, number, number]): [number, number, number] => [s[0], s[1] + (e[1] - s[1]) * t, s[2] + (e[2] - s[2]) * t]; tie(nearest(m(A, C)), nearest(m(B, D))); } }
  const ends = l.ends.map((l_, up) => { const on = new Set(l_); return panels.flatMap((p, k) => { const q = P[k], first = q.o + (up ? q.ny : 0) * (q.nx + 1); return on.has(first + (q.nx >> 1)) ? Array.from({ length: p.nx + 1 }, (_, i) => p.o + (up ? p.ny : 0) * (p.nx + 1) + i) : []; }); }) as Laid['ends'];
  return { ...l, x, uv, at, quads, ease, rim, flat, spans, panels, ends, sewn: [...sewn.values()], corners: (l.corners ?? []).map((i) => nearest(spot(i))) };
}

/** Reads what was saved. Whatever is not as it should be counts as unchanged. */
export function readCut(text?: string): Cutting {
  const none: Cutting = { pieces: {} }; if (!text) return none; try { const j = JSON.parse(text) as Cutting, ok = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x); if (!j?.pieces || typeof j.pieces !== 'object') return none; const pieces: Cutting['pieces'] = {}; for (const [name, q] of Object.entries(j.pieces)) { const moves = (Array.isArray(q?.moves) ? q.moves : []).filter((m) => [0, 1, 2, 3].includes(m?.side) && ok(m.t) && m.t >= 0 && m.t <= 1 && ok(m.by?.[0]) && ok(m.by?.[1])).slice(0, 64).map((m): Move => ({ side: m.side, t: m.t, by: [Math.max(-100, Math.min(100, m.by[0])), Math.max(-100, Math.min(100, m.by[1]))] })); if (moves.length) pieces[name] = { ...q, moves }; } return { pieces }; } catch { return none; }
}
