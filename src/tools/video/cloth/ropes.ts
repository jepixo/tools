import type { V3 } from './things';

/** Pieces that are not cut from a sheet: ropes, the planks of a bridge, and a balloon. Everything about them is laid out here, point by point. */
export interface Laid {
  /** Places in the room, three numbers a point. */ x: number[]; /** Metres along and across, as for a sheet. */ uv: number[]; /** Column and row. */ at: number[]; quads: number[];
  /** Ropes: the points of each in order, with -1 after every one, and how thick each is. */ strands: number[]; girths: number[]; /** Points at the start and at the end. */ ends: [number[], number[]];
  /** Metres between points. */ gap: number; /** It comes back to its shape: threads are as long as they are here, and not as on a flat sheet. */ shaped?: boolean; /** It has no edge at all. */ closed?: boolean; /** Its pieces have any outline. */ drawn?: boolean; /** Which sheet each point belongs to, where some lie on others: `rels` says on which side of the second one the first one stays. */ sheet?: number[]; rels?: [number, number, number][]; /** From which of `sewn` on something is sewn onto another piece. That holds from the beginning. */ onto?: number; /** Sheets that are folded over once everything is sewn. */ overs?: number[]; /** What stands on a neckline goes along with it until everything is sewn. Ten numbers for each of its points: the point, two places on the neckline (two points each, and how far from one to the other), how far from one place to the other, how high above, and how far of that is beyond the line it is folded over at. */ carried?: number[]; /** How much more or less than its fabric it resists being bent at each point: next to nothing on a line that it is folded over at. */ soft?: number[]; /** 1 for points of clothes that no arm is in. */ trunk?: number[]; /** Creases that wearing it has pressed in, two numbers a point: where it is across them, counted in creases, and how strong they are there, from 0 to 1. */ folds?: number[]; /** How far each point is from the edge of its panel, in metres, or RIB where it is knitted in ribs. */ rim?: number[]; /** Where threads are longer or shorter than the way from point to point here: how much along the columns' way and the rows' way, and how far apart points are here, four numbers a point. */ ease?: number[]; /** Points where three or more panels meet. The picture leaves them where they are, or the edges that end there would part. */ corners?: number[]; /** Points that are sewn together. Below 0 the second one is a place between two points: -1 is the first of `ties`, -2 the next. */ sewn?: [number, number][]; /** From which point to which, and how far along, from 0 to 1. A place inside of a square has a third point, and how much of that. */ ties?: [from: number, to: number, along: number, third?: number, much?: number][]; /** Neighbours, four a point, where rows and columns do not say it. */ nb?: number[];
  /** The panels it is made of: the first point of each, and its squares across and up. */ panels?: { o: number; nx: number; ny: number; /** Rows that are knitted. */ rib?: [number, number]; soft: number; /** Rows with a seam across. */ across: number[] }[]; /** Where each point lies on the flat piece, once somebody changed that: metres, x and y. Threads are as long as they are there, and not as they begin on the body. */ flat?: number[]; /** Then this is how long the threads from each point are: to the right, up, up and right, up and left. */ spans?: number[]; /** Kilograms a metre of rope. */ heavy?: number; /** Boards, so thick. */ board?: number; /** Where the middle of what it holds was at the start, for each end. */ held?: [V3, V3];
}
const add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], far = (a: V3, b: V3) => Math.sqrt((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2);
/** How a rope hangs between two points: places at any length along it. `slack` is how much longer than the way it is, as a share. */
export function hang(from: V3, to: V3, slack: number): { long: number; at: (s: number) => V3 } {
  const way = far(from, to), long = way * (1 + Math.max(0, slack)), N = 96, path = (deep: number) => Array.from({ length: N + 1 }, (_, i): V3 => { const t = i / N, p = add(from, add(to, from, -1), t); return [p[0], p[1] - deep * 4 * t * (1 - t), p[2]]; }), size = (l: V3[]) => l.reduce((a, p, i) => a + (i ? far(p, l[i - 1]) : 0), 0);
  let lo = 0, hi = long; for (let i = 0; i < 40 && slack > 0; i++) { const m = (lo + hi) / 2; if (size(path(m)) < long) lo = m; else hi = m; } const l = path(slack > 0 ? (lo + hi) / 2 : 0), sum = [0]; for (let i = 1; i <= N; i++) sum.push(sum[i - 1] + far(l[i], l[i - 1]));
  return { long, at: (s) => { const q = Math.min(1, Math.max(0, s / long)) * sum[N]; let i = 1; while (i < N && sum[i] < q) i++; const k = (q - sum[i - 1]) / Math.max(1e-9, sum[i] - sum[i - 1]); return add(l[i - 1], add(l[i], l[i - 1], -1), k); } };
}
/** What `rim` says of ribbed cuffs. */
export const RIB = -0.3;
/** How thick a plank is. */
export const PLANK = 0.028;
const density = 700, weighs = (d: number) => (density * Math.PI * d * d) / 4;
/** One rope between two places. */
export function rope(from: V3, to: V3, slack: number, thick: number, detail: number): Laid {
  const h = hang(from, to, slack), n = Math.max(4, Math.round(detail)), x: number[] = [], uv: number[] = [], at: number[] = [], strands: number[] = []; for (let i = 0; i <= n; i++) { x.push(...h.at((i / n) * h.long)); uv.push(0, (i / n) * h.long); at.push(0, i); strands.push(i); }
  return { x, uv, at, quads: [], strands: [...strands, -1], girths: [thick], ends: [[0], [n]], gap: h.long / n, heavy: weighs(thick), held: [from, to] };
}
/** One string from a hand to each of these places. */
export function strings(hand: V3, tops: V3[], slack: number, thick: number, detail: number): Laid {
  const n = Math.max(4, Math.round(detail / 3)), x: number[] = [...hand], uv: number[] = [0, 0], at: number[] = [0, 0], strands: number[] = [], ends: number[] = []; let gap = 1;
  tops.forEach((to, k) => { const h = hang(hand, to, slack); gap = Math.min(gap, h.long / n); strands.push(0); for (let i = 1; i <= n; i++) { strands.push(x.length / 3); x.push(...h.at((i / n) * h.long)); uv.push(0, (i / n) * h.long); at.push(k + 1, i); } ends.push(x.length / 3 - 1); strands.push(-1); });
  return { x, uv, at, quads: [], strands, girths: tops.map(() => thick), ends: [[0], ends], gap, heavy: weighs(thick), held: [hand, tops[0]] };
}
export interface Span { from: V3; to: V3; slack: number; /** From side to side, and from the planks to the hand ropes. */ wide: number; high: number; planks: number; thick: number }
/** Across a bridge to its right side. */
const over = ({ from, to }: Span): V3 => { const x = to[0] - from[0], z = to[2] - from[2], l = Math.sqrt(x * x + z * z) || 1; return [-z / l, 0, x / l]; }, /* Half as deep as the way to the next one: then all points of a rope are as far apart. They are drawn deeper. */ DEEP = 0.5, IN = 0.94;
/** The ropes of a bridge: two below the planks, two for the hands, and thin ones between them. */
export function bridgeRopes(b: Span): Laid {
  const h = hang(b.from, b.to, b.slack), side = over(b), n = Math.max(3, Math.round(b.planks)), step = h.long / n, along = [0, ...Array.from({ length: n }, (_, k) => [(k + 0.5 - DEEP / 2) * step, (k + 0.5 + DEEP / 2) * step]).flat(), h.long], x: number[] = [], uv: number[] = [], at: number[] = [], strands: number[] = [], girths: number[] = [], ends: [number[], number[]] = [[], []];
  let col = 0; const put = (p: V3, u: number, v: number, c: number, r: number) => { x.push(...p); uv.push(u, v); at.push(c, r); return x.length / 3 - 1; }, main: number[][] = [];
  for (const up of [0, b.high]) for (const s of [-1, 1]) { const c = col++, l = along.map((q, r) => put(add(add(h.at(q), side, (s * b.wide * IN) / 2), [0, up, 0]), c * 0.5, q, c, r)); main.push(l); strands.push(...l, -1); girths.push(up ? b.thick * 0.85 : b.thick); ends[0].push(l[0]); ends[1].push(l[l.length - 1]); }
  // The thin ones go up and down between the hand and the foot rope, from one plank to the one after the next.
  const parts = Math.max(2, Math.round(b.high / Math.max(0.12, step))); for (const s of [0, 1]) { const low = main[s], top = main[s + 2], c = col++; let row = 0, v = 0; const l: number[] = []; for (let k = 1, up = true; k < along.length - 2; k += 2, up = !up) { const a = up ? low[k] : top[k], z = up ? top[Math.min(along.length - 1, k + 2)] : low[Math.min(along.length - 1, k + 2)], p = x.slice(a * 3, a * 3 + 3) as V3, q = x.slice(z * 3, z * 3 + 3) as V3; if (!l.length) l.push(a); const d = far(p, q); for (let i = 1; i < parts; i++) l.push(put(add(p, add(q, p, -1), i / parts), c * 0.5, v + (d * i) / parts, c, row++)); v += d; row++; l.push(z); } strands.push(...l, -1); girths.push(b.thick * 0.5); }
  const mid = (l: number[]) => l.reduce<V3>((a, i) => [a[0] + x[i * 3] / l.length, a[1] + x[i * 3 + 1] / l.length, a[2] + x[i * 3 + 2] / l.length], [0, 0, 0]); return { x, uv, at, quads: [], strands, girths, ends, gap: step / 2, heavy: weighs(b.thick), held: [mid(ends[0]), mid(ends[1])] };
}
/** Its planks. Each lies on the two foot ropes. */
export function bridgePlanks(b: Span): Laid {
  const h = hang(b.from, b.to, b.slack), side = over(b), n = Math.max(3, Math.round(b.planks)), step = h.long / n, N = 5, x: number[] = [], uv: number[] = [], at: number[] = [], quads: number[] = [], /* Evenly spaced, or its stiffness would pull it out of shape. What sticks out over the ropes is only drawn. */ share = [-0.5, -0.25, 0, 0.25, 0.5].map((q) => q * IN);
  for (let k = 0; k < n; k++) { const o = x.length / 3; for (const [r, e] of [-1, 1].entries()) { const s = (k + 0.5 + (e * DEEP) / 2) * step, p = h.at(s); for (let i = 0; i < N; i++) { x.push(...add(p, side, share[i] * b.wide)); uv.push((share[i] + 0.5) * b.wide, s); at.push(i, k * 2 + r); } } for (let i = 0; i < N - 1; i++) quads.push(o + i, o + i + 1, o + N + i + 1, o + N + i); }
  return { x, uv, at, quads, strands: [], girths: [], ends: [[], []], gap: step * DEEP, board: PLANK };
}
/** A closed skin in the shape of a balloon that hangs from its middle. `wide` metres across. */
export function balloon(mid: V3, wide: number, detail: number): Laid {
  /* Even, so that there is a point right at the bottom, where the string goes. */ const N = 2 * Math.max(2, Math.round(detail / 8)), ids = new Map<string, number>(), x: number[] = [], uv: number[] = [], at: number[] = [], quads: number[] = [], R = wide / 2;
  const faces: [V3, V3, V3][] = [[[0, 0, 1], [1, 0, 0], [0, 1, 0]], [[1, 0, 0], [0, 0, -1], [0, 1, 0]], [[0, 0, -1], [-1, 0, 0], [0, 1, 0]], [[-1, 0, 0], [0, 0, 1], [0, 1, 0]], [[0, 1, 0], [1, 0, 0], [0, 0, -1]], [[0, -1, 0], [1, 0, 0], [0, 0, 1]]];
  faces.forEach(([o, a, b], f) => { const point = (i: number, j: number) => { const c = [0, 1, 2].map((e) => Math.round((o[e] * N + a[e] * (2 * i - N) + b[e] * (2 * j - N)) * 1)) as V3, key = c.join(); const had = ids.get(key); if (had !== undefined) return had; /* Evenly spread over the ball: the sides of the cube are bent out by an angle. */ const s = c.map((q) => { const t = q / N, t2 = t * t; return t * (0.7854 + 0.2146 * t2 + 0.0 * t2 * t2); }) as V3, m = Math.sqrt(s[0] ** 2 + s[1] ** 2 + s[2] ** 2), [p, q, r] = s.map((e) => e / m), low = Math.max(0, -q), thin = 1 - 0.3 * low * low * low, y = q > 0 ? q * 1.04 : q * (1 + 0.36 * low);
      const id = x.length / 3; ids.set(key, id); x.push(mid[0] + p * thin * R, mid[1] + y * R, mid[2] + r * thin * R); uv.push((f + i / N) * R * 1.57, (j / N) * R * 1.57); at.push(f * (N + 2) + i, j); return id; };
    for (let j = N - 1; j >= 0; j--) for (let i = 0; i < N; i++) quads.push(point(i, j), point(i + 1, j), point(i + 1, j + 1), point(i, j + 1)); });
  // Who is across from whom at each point: those after the next, going round it.
  const n = x.length / 3, next = Array.from({ length: n }, () => new Map<number, number>()); for (let k = 0; k < quads.length; k += 4) for (let e = 0; e < 4; e++) next[quads[k + e]].set(quads[k + ((e + 1) & 3)], quads[k + ((e + 3) & 3)]);
  const nb: number[] = []; next.forEach((m) => { if (m.size !== 4) { nb.push(-1, -1, -1, -1); return; } const a = m.keys().next().value!, b = m.get(a)!, c = m.get(b)!, d = m.get(c)!; nb.push(a, c, b, d); });
  let end = 0; for (let i = 0; i < n; i++) if (x[i * 3 + 1] < x[end * 3 + 1]) end = i; return { x, uv, at, quads, strands: [], girths: [], ends: [[end], [end]], gap: (R * 1.57) / N, shaped: true, closed: true, nb, held: [mid, mid] };
}
/** Where a balloon ends below, so that a string can be tied there. */
export const knotOf = (mid: V3, wide: number): V3 => [mid[0], mid[1] - (wide / 2) * 1.36, mid[2]];
