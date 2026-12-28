import { freeNet, type FreeNet, type Loop, type P2 } from './free';
import type { Laid } from './ropes';
import type { V3 } from './things';

/* Patterns that somebody draws: pieces of any outline with holes and darts, what is sewn to what, and where on the body each piece begins. */

/** A point of a line, as the pen of the shared canvas sets it: centimetres, y goes down, with the places of its two handles. */
export interface Dot { x: number; y: number; ix?: number; iy?: number; ox?: number; oy?: number }
/** The first line of a piece is its outline. A dart is sewn shut between the two points that are farthest from each other. */
export interface Line { kind: 'edge' | 'hole' | 'dart'; pts: Dot[] }
export const BODIES = ['body', 'left arm', 'right arm', 'left leg', 'right leg'] as const;
/** What a piece is laid around: with its middle so many degrees from the front, on arms from above, and so high: metres above the ground, or below the shoulder on an arm. */
export interface Place { on: (typeof BODIES)[number]; turn: number; high: number; /** Metres away from the body, more than it needs. */ off?: number }
export interface Part { name: string; lines: Line[]; /** Degrees that its threads are turned by. */ grain?: number; place: Place }
/** A part of a line, from one of its points to another, in the order they were drawn in, or `back` the other way. */
export interface Stretch { part: string; line: number; from: number; to: number; back?: boolean }
/** Two edges that are sewn to each other, beginning to beginning. The longer one is gathered into the shorter one. */
export interface Join { id: string; a: Stretch; b: Stretch }
export interface Own { parts: Part[]; seams: Join[] }

const rad = Math.PI / 180, STEPS = 14;
/** A line in metres, y up, with the place of each of its points. */
function drawn(pts: Dot[]): { at: P2[]; of: number[]; sharp: boolean[] } {
  const at: P2[] = [], of: number[] = [], n = pts.length, put = (x: number, y: number) => at.push([x / 100, -y / 100]); pts.forEach((p, i) => { const q = pts[(i + 1) % n]; of.push(at.length); put(p.x, p.y); if (p.ox === undefined && q.ix === undefined) return; const a = p.ox ?? p.x, b = p.oy ?? p.y, c = q.ix ?? q.x, d = q.iy ?? q.y; for (let k = 1; k < STEPS; k++) { const t = k / STEPS, u = 1 - t; put(u ** 3 * p.x + 3 * u * u * t * a + 3 * u * t * t * c + t ** 3 * q.x, u ** 3 * p.y + 3 * u * u * t * b + 3 * u * t * t * d + t ** 3 * q.y); } });
  const sharp = of.map((k) => { const a = at[(k + at.length - 1) % at.length], b = at[k], c = at[(k + 1) % at.length], u = [b[0] - a[0], b[1] - a[1]], v = [c[0] - b[0], c[1] - b[1]]; return u[0] * v[0] + u[1] * v[1] < 0.9 * Math.sqrt((u[0] ** 2 + u[1] ** 2) * (v[0] ** 2 + v[1] ** 2)); }); return { at, of, sharp };
}
/** The two ends of a dart. */
const endsOf = (pts: Dot[]): [number, number] => { let most = -1, got: [number, number] = [0, 1]; pts.forEach((p, i) => pts.forEach((q, j) => { const d = (p.x - q.x) ** 2 + (p.y - q.y) ** 2; if (j > i && d > most) { most = d; got = [i, j]; } })); return got; };
/** All seams, with those of the darts. */
export const joinsOf = (o: Own): Join[] => [...o.seams, ...o.parts.flatMap((p) => p.lines.flatMap((l, line): Join[] => { if (l.kind !== 'dart' || l.pts.length < 3) return []; const [i, j] = endsOf(l.pts); return [{ id: `${p.name}:${line}`, a: { part: p.name, line, from: i, to: j }, b: { part: p.name, line, from: i, to: j, back: true } }]; }))];

/** What pieces are laid around: the middle at the top, which way is up, which way the front is, and half as wide and as deep as it is. */
const AROUND: Record<(typeof BODIES)[number], { mid: V3; up: V3; front: V3; wide: number; deep: number }> = (() => {
  const arm = (s: number) => { const a: V3 = [0.2 * s, 1.374, 0.016], b: V3 = [0.613 * s, 1.22, 0.037], d = [a[0] - b[0], a[1] - b[1], a[2] - b[2]], l = Math.sqrt(d[0] ** 2 + d[1] ** 2 + d[2] ** 2), up = d.map((q) => q / l) as V3, k = up[1], f = [-up[0] * k, 1 - up[1] * k, -up[2] * k], m = Math.sqrt(f[0] ** 2 + f[1] ** 2 + f[2] ** 2); return { mid: a, up, front: f.map((q) => q / m) as V3, wide: 0.058, deep: 0.07 }; }, leg = (s: number) => ({ mid: [0.12 * s, 0, 0.02] as V3, up: [0, 1, 0] as V3, front: [0, 0, 1] as V3, wide: 0.075, deep: 0.095 });
  return { body: { mid: [0, 0, 0.025], up: [0, 1, 0], front: [0, 0, 1], wide: 0.19, deep: 0.13 }, 'left arm': arm(1), 'right arm': arm(-1), 'left leg': leg(1), 'right leg': leg(-1) };
})();
/** Bends a piece around the body without stretching it. `wide` is how wide it is. */
function wrap(p: Place, wide: number, /** How much wider than the body. */ roomy: number): (x: number, y: number) => V3 {
  const { mid, up, front, wide: w, deep: d } = AROUND[p.on], side: V3 = [up[1] * front[2] - up[2] * front[1], up[2] * front[0] - up[0] * front[2], up[0] * front[1] - up[1] * front[0]], N = 360, arm = p.on.endsWith('arm'), off = 0.03 + (p.off ?? 0); let a = w * roomy + off, b = d * roomy + off;
  const round = () => { const s = [0]; for (let i = 1; i <= N; i++) { const t = ((i - 0.5) / N) * 2 * Math.PI, c = Math.cos(t), e = Math.sin(t); s.push(s[i - 1] + (Math.sqrt((a * c) ** 2 + (b * e) ** 2) * 2 * Math.PI) / N); } return s; }; let S = round(); const more = wide / (S[N] * 0.96); if (more > 1) { a *= more; b *= more; S = round(); }
  const all = S[N], from = (((p.turn / 360) % 1) + 1) % 1, start = S[Math.floor(from * N)] + (S[Math.floor(from * N) + 1] - S[Math.floor(from * N)]) * ((from * N) % 1);
  return (x, y) => { const s = (((start + x) % all) + all) % all; let i = Math.min(N - 1, Math.floor((s / all) * N)); while (i && S[i] > s) i--; while (i < N - 1 && S[i + 1] < s) i++; const t = ((i + (s - S[i]) / (S[i + 1] - S[i])) / N) * 2 * Math.PI, u = a * Math.sin(t), v = b * Math.cos(t), h = arm ? y - p.high : y + p.high; return [0, 1, 2].map((e) => mid[e] + side[e] * u + front[e] * v + up[e] * h) as V3; };
}

/** How much wider than the body the pieces around it have to begin, so that they lie next to each other and not through each other. */
function roomAround(parts: { on: Place['on']; turn: number; half: number; low: number; high: number }[]): Map<Place['on'], number> {
  const out = new Map<Place['on'], number>(); for (const on of BODIES) { const l = parts.filter((p) => p.on === on), { wide, deep } = AROUND[on], a = wide + 0.03, b = deep + 0.03, all = Math.PI * (3 * (a + b) - Math.sqrt((3 * a + b) * (a + 3 * b))); let most = 1; l.forEach((p, i) => l.slice(i + 1).forEach((q) => { if (p.high <= q.low || q.high <= p.low) return; const turn = Math.abs(((((p.turn - q.turn) % 360) + 540) % 360) - 180), way = (turn / 360) * all; /* What lies on the middle of another piece is meant to lie on it. */ if (turn < 15) return; most = Math.max(most, (p.half + q.half + 0.015) / way); })); out.set(on, Math.min(3, most)); } return out;
}

/** What is wrong with a piece, for whoever draws it. */
export type Trouble = { part: string; why: 'crossed' | 'thin' };
const crosses = (l: P2[]) => { const side = (a: P2, b: P2, c: P2) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]), n = l.length; for (let i = 0; i < n; i++) for (let j = i + 2; j < n; j++) { if (!i && j === n - 1) continue; const a = l[i], b = l[(i + 1) % n], c = l[j], d = l[(j + 1) % n]; if (side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0) return true; } return false; };

/** Sews two rows of points to each other, each point with how far along its edge it is. The one with more points is sewn to places between the points of the other one, so that edges close although their points are not opposite each other. */
export function stitched(a: { i: number; t: number }[], b: { i: number; t: number }[], sewn: [number, number][], ties: [number, number, number][]) {
  const [many, few] = a.length >= b.length ? [a, b] : [b, a]; let k = 0;
  for (const { i, t } of many) { while (k < few.length - 2 && few[k + 1].t < t) k++; const from = few[k], to = few[k + 1], z = Math.min(1, Math.max(0, (t - from.t) / Math.max(1e-9, to.t - from.t))), one = z < 0.06 ? from.i : z > 0.94 ? to.i : -1; if (one === i) continue; if (one >= 0) sewn.push([i, one]); else { ties.push([from.i, to.i, z]); sewn.push([i, -ties.length]); } }
}
/** Makes cloth of a pattern, with points `gap` metres apart. Pieces that cannot be netted are left out, and told in `bad`. */
export function sewnUp(o: Own, gap: number, bad: Trouble[] = []): Laid {
  const x: number[] = [], uv: number[] = [], at: number[] = [], quads: number[] = [], flat: number[] = [], rim: number[] = [], sewn: [number, number][] = [], ties: [number, number, number][] = [], joins = joinsOf(o); let cols = 0, rows = 0, tall = 0, right = 0;
  const made = new Map<string, { net: FreeNet; o: number; of: number[][]; line: P2[][] }>();
  const room = roomAround(o.parts.map((p) => { const xs = p.lines[0]?.pts.map((q) => q.x / 100) ?? [0], ys = p.lines[0]?.pts.map((q) => q.y / 100) ?? [0], tall = (Math.max(...ys) - Math.min(...ys)) / 2; return { on: p.place.on, turn: p.place.turn, half: (Math.max(...xs) - Math.min(...xs)) / 2, low: p.place.high - tall, high: p.place.high + tall }; }));
  for (const p of o.parts) {
    if (!p.lines.length || made.has(p.name)) continue; const lines = p.lines.map((l) => drawn(l.pts)), c = Math.cos((p.grain ?? 0) * rad), s = Math.sin((p.grain ?? 0) * rad), turned = ([a, b]: P2): P2 => [a * c + b * s, b * c - a * s], ends = p.lines.map((_, k) => new Set(joins.flatMap((q) => [q.a, q.b]).filter((e) => e.part === p.name && e.line === k).flatMap((e) => [e.from, e.to])));
    if (lines[0].at.length < 3 || crosses(lines[0].at)) { bad.push({ part: p.name, why: 'crossed' }); continue; }
    // Points that are held: where seams end, and where the line turns, if there is room for a point of its own.
    const loops = lines.map(({ at, of, sharp }, k): Loop => { const got: number[] = [], far = (a: number, b: number) => Math.sqrt((at[a][0] - at[b][0]) ** 2 + (at[a][1] - at[b][1]) ** 2); of.forEach((q, i) => { if (ends[k].has(i)) got.push(q); }); of.forEach((q, i) => { if (!ends[k].has(i) && sharp[i] && got.every((g) => far(g, q) > gap * 0.8)) got.push(q); }); return { at: at.map(turned), marks: got }; });
    // Darts, and edges next to each other that are sewn together, may be thinner than a square.
    const slits = joins.flatMap(({ a, b }): [P2, P2][] => { if (a.part !== p.name || b.part !== p.name || a.line !== b.line) return []; const l = loops[a.line].at, of = lines[a.line].of, [tip, u, v] = a.from === b.from ? [a.from, a.to, b.to] : a.to === b.to ? [a.to, a.from, b.from] : [-1, 0, 0]; if (tip < 0 || [tip, u, v].some((e) => of[e] === undefined)) return []; const t = l[of[tip]], m = [0, 1].map((e) => (l[of[u]][e] + l[of[v]][e]) / 2) as P2, d = u === v ? 0 : gap * 1.5, far = Math.sqrt((m[0] - t[0]) ** 2 + (m[1] - t[1]) ** 2) || 1; return [[t, [m[0] + ((m[0] - t[0]) / far) * d, m[1] + ((m[1] - t[1]) / far) * d]]]; });
    const net = freeNet(loops, gap, slits); if (!net || net.worst < 0.02) bad.push({ part: p.name, why: 'thin' }); if (!net) continue;
    const base = x.length / 3, plain = lines[0].at, [l, r, b, t] = [0, 1].flatMap((e) => [Math.min(...plain.map((q) => q[e])), Math.max(...plain.map((q) => q[e]))]), put = wrap(p.place, r - l, room.get(p.place.on) ?? 1); if (cols && cols + net.nx > 220) { cols = 0; rows += tall + 4; tall = 0; }
    net.at.forEach(([u, v], i) => { const a = u * c - v * s, e = v * c + u * s; x.push(...put(a - (l + r) / 2, e - (b + t) / 2)); uv.push(u + right, v); flat.push(u + right, v); at.push(net.cell[i][0] + cols, net.cell[i][1] + rows); });
    // How far each point is from the closest edge.
    const segs = loops.flatMap((q) => q.at.map((a, i): [P2, P2] => [a, q.at[(i + 1) % q.at.length]])); net.at.forEach(([u, v], i) => { if (net.edge.has(i)) { rim.push(0); return; } let d = Infinity; for (const [q, w] of segs) { const dx = w[0] - q[0], dy = w[1] - q[1], z = Math.min(1, Math.max(0, ((u - q[0]) * dx + (v - q[1]) * dy) / (dx * dx + dy * dy + 1e-15))); d = Math.min(d, (q[0] + dx * z - u) ** 2 + (q[1] + dy * z - v) ** 2); } rim.push(Math.sqrt(d)); });
    for (const q of net.quads) quads.push(q + base); cols += net.nx + 4; tall = Math.max(tall, net.ny); right += r - l + 0.1; made.set(p.name, { net, o: base, of: lines.map((q) => q.of), line: loops.map((q) => q.at) });
  }
  // Points of an edge, each with how far along it is.
  const along = (e: Stretch): { i: number; t: number }[] => { const m = made.get(e.part), S = m?.net.long[e.line], of = m?.of[e.line]; if (!m || !S || of?.[e.from] === undefined || of[e.to] === undefined) return []; const all = S[S.length - 1], a = S[of[e.back ? e.to : e.from]], b = S[of[e.back ? e.from : e.to]], long = (b - a + all) % all || all, near = gap * 1e-4, out: { i: number; t: number }[] = []; for (const [i, [line, s]] of m.net.edge) { if (line !== e.line) continue; let d = (s - a + all) % all; if (d > all - near) d = 0; if (d <= long + near) out.push({ i: i + m.o, t: Math.min(1, d / long) }); if (d === 0 && long === all) out.push({ i: i + m.o, t: 1 }); } if (e.back) for (const q of out) q.t = 1 - q.t; return out.sort((p, q) => p.t - q.t); };
  for (const q of joins) {
    const a = along(q.a), b = along(q.b); if (a.length < 2 || b.length < 2) continue; stitched(a, b, sewn, ties);
  }
  return { x, uv, at, quads, strands: [], girths: [], ends: [[], []], gap, shaped: true, drawn: true, sewn, ...(ties.length ? { ties } : {}), rim, flat, corners: [...made.values()].flatMap(({ net, o }) => net.held.map((i) => i + o)) };
}

/** Reads what was saved. Gives nothing when it is no pattern. */
export function readOwn(text?: string): Own | undefined {
  if (!text) return undefined; try {
    const j = JSON.parse(text) as Own, ok = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x) && Math.abs(x) < 1e4, dot = (p: Dot): Dot => ({ x: p.x, y: p.y, ...(ok(p.ix) && ok(p.iy) ? { ix: p.ix, iy: p.iy } : {}), ...(ok(p.ox) && ok(p.oy) ? { ox: p.ox, oy: p.oy } : {}) }); if (!Array.isArray(j?.parts)) return undefined;
    const parts = j.parts.slice(0, 40).filter((p) => typeof p?.name === 'string' && Array.isArray(p.lines) && BODIES.includes(p.place?.on) && ok(p.place.turn) && ok(p.place.high)).map((p): Part => ({ name: p.name, lines: p.lines.slice(0, 40).filter((l) => ['edge', 'hole', 'dart'].includes(l?.kind) && Array.isArray(l.pts)).map((l) => ({ kind: l.kind, pts: l.pts.slice(0, 400).filter((q) => ok(q?.x) && ok(q.y)).map(dot) })), ...(ok(p.grain) ? { grain: p.grain } : {}), place: { on: p.place.on, turn: p.place.turn, high: p.place.high, ...(ok(p.place.off) ? { off: p.place.off } : {}) } }));
    const edge = (e?: Stretch): e is Stretch => !!e && Number.isInteger(e.from) && Number.isInteger(e.to) && e.from !== e.to && Math.min(e.from, e.to) >= 0 && !!parts.find((p) => p.name === e.part)?.lines[e.line]?.pts[Math.max(e.from, e.to)], trim = ({ part, line, from, to, back }: Stretch): Stretch => ({ part, line, from, to, ...(back ? { back: true } : {}) });
    return parts.length ? { parts, seams: (Array.isArray(j.seams) ? j.seams : []).slice(0, 200).filter((q) => typeof q?.id === 'string' && edge(q.a) && edge(q.b)).map(({ id, a, b }) => ({ id, a: trim(a), b: trim(b) })) } : undefined;
  } catch { return undefined; }
}
