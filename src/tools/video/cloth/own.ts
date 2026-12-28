import type { Doc } from '../../../studio/model';
import { freeNet, type FreeNet, type Loop, type P2 } from './free';
import type { Laid } from './ropes';
import type { V3 } from './things';
import { ARM, LEG, TRUNK } from './wear';
import { lies } from './fitted';

/* Patterns that somebody draws: pieces of any outline with holes and darts, what is sewn to what, and where on the body each piece begins. */

/** A point of a line, as the pen of the shared canvas sets it: centimetres, y goes down, with the places of its two handles. */
export interface Dot { x: number; y: number; ix?: number; iy?: number; ox?: number; oy?: number }
/** The first line of a piece is its outline. A dart is sewn shut between the two points that are farthest from each other. */
export interface Line { kind: 'edge' | 'hole' | 'dart'; pts: Dot[] }
export const BODIES = ['body', 'left arm', 'right arm', 'left leg', 'right leg', 'neck'] as const;
/** What a piece is laid around: with its middle so many degrees from the front, on arms from above, and so high: metres above the ground, or below the shoulder on an arm. */
export interface Place { on: (typeof BODIES)[number]; turn: number; high: number; /** Metres away from the body, more than it needs. */ off?: number; /** It lies as this piece of a ready-made garment does: see `fitted`. */ as?: string }
export interface Part { name: string; /** The part before it that this one is the mirror of: the same points in the same order, on the other side. */ twin?: string; /** What it is called, where its name is only a number. */ title?: string; lines: Line[]; /** Degrees that its threads are turned by. */ grain?: number; place: Place; /** Edges with a band in them that pulls them together to a share of their length. */ bands?: { line: number; from: number; to: number; share: number }[]; /** It lies on this other part, where it is drawn on top of it, and is sewn onto it all around but for its open edges. */ on?: string; open?: { from: number; to: number }[]; /** Lines from edge to edge that it is folded over at. */ folds?: Dot[][]; /** Rows of stitches through all its layers. Where it is padded, down fills the room between them. */ stitches?: Dot[][]; /** How many times stiffer it is than its fabric, as a collar with a lining is. */ stiff?: number }
/** A part of a line, from one of its points to another, in the order they were drawn in, or `back` the other way. */
export interface Stretch { part: string; line: number; from: number; to: number; back?: boolean }
/** Two edges that are sewn to each other, beginning to beginning. The longer one is gathered into the shorter one. */
export interface Join { id: string; a: Stretch; b: Stretch }
export interface Own { parts: Part[]; seams: Join[] }

/** What reads a pattern off a canvas. It is empty until there is a drawing in the video. `now` holds the drawings. */
export const papers: { now: Map<string, { design?: { doc: Doc; page: string } }>; read?: (d: Doc, page?: string, put?: string) => Own | undefined; stamp?: (d: Doc, page?: string) => number; list?: (d: Doc) => { name: string; page: { id: string } }[] } = { now: new Map() };
const paperIn = (n?: { asset?: string }) => (n?.asset ? papers.now.get(n.asset)?.design?.doc : undefined);
/** The pattern of a Pattern node: what is drawn on the canvas it points to, or what it holds itself. `empty` while nothing is drawn there. */
export function patternIn(n?: { asset?: string; say?: Record<string, string> }): Own | 'empty' | undefined { if (!n?.asset) return readOwn(n?.say?.own); const d = paperIn(n); return (d && papers.read?.(d, n.say?.page, n.say?.put)) || 'empty'; }
/** All patterns there are, for a list to choose from. */
export const patternsOf = (l: { id: string; name: string; hidden?: boolean; design?: { doc: Doc } }[]) => l.flatMap((a) => (a.design && !a.hidden ? (papers.list?.(a.design.doc) ?? []).map(({ name, page }, _, all) => ({ asset: a.id, page: page.id, name: all.length > 1 || name !== a.name ? `${a.name}: ${name}` : name })) : []));
/** Changes when the drawing does. */
export const stampOf = (n: { asset?: string; say?: Record<string, string> }) => { const d = paperIn(n); return d ? papers.stamp?.(d, n.say?.page) ?? 0 : 0; };

const rad = Math.PI / 180, STEPS = 14;
/** A line in metres, y up, with the place of each of its points. */
function drawn(pts: Dot[]): { at: P2[]; of: number[]; sharp: boolean[] } {
  const at: P2[] = [], of: number[] = [], n = pts.length, put = (x: number, y: number) => at.push([x / 100, -y / 100]); pts.forEach((p, i) => { const q = pts[(i + 1) % n]; of.push(at.length); put(p.x, p.y); if (p.ox === undefined && q.ix === undefined) return; const a = p.ox ?? p.x, b = p.oy ?? p.y, c = q.ix ?? q.x, d = q.iy ?? q.y; for (let k = 1; k < STEPS; k++) { const t = k / STEPS, u = 1 - t; put(u ** 3 * p.x + 3 * u * u * t * a + 3 * u * t * t * c + t ** 3 * q.x, u ** 3 * p.y + 3 * u * u * t * b + 3 * u * t * t * d + t ** 3 * q.y); } });
  const sharp = of.map((k) => { const a = at[(k + at.length - 1) % at.length], b = at[k], c = at[(k + 1) % at.length], u = [b[0] - a[0], b[1] - a[1]], v = [c[0] - b[0], c[1] - b[1]]; return u[0] * v[0] + u[1] * v[1] < 0.9 * Math.sqrt((u[0] ** 2 + u[1] ** 2) * (v[0] ** 2 + v[1] ** 2)); }); return { at, of, sharp };
}
/** A line that is not closed. */
const openly = (pts: Dot[]): P2[] => { const { at, of } = drawn(pts); return at.slice(0, of[of.length - 1] + 1); };
/** The two ends of a dart. */
const endsOf = (pts: Dot[]): [number, number] => { let most = -1, got: [number, number] = [0, 1]; pts.forEach((p, i) => pts.forEach((q, j) => { const d = (p.x - q.x) ** 2 + (p.y - q.y) ** 2; if (j > i && d > most) { most = d; got = [i, j]; } })); return got; };
/** All seams, with those of the darts. */
export const joinsOf = (o: Own): Join[] => [...o.seams, ...o.parts.flatMap((p) => p.lines.flatMap((l, line): Join[] => { if (l.kind !== 'dart' || l.pts.length < 3) return []; const [i, j] = endsOf(l.pts); return [{ id: `${p.name}:${line}`, a: { part: p.name, line, from: i, to: j }, b: { part: p.name, line, from: i, to: j, back: true } }]; }))];

interface Limb { mid: V3; up: V3; front: V3; /** Half as wide as it is, and how far its back and its front are from the middle, at a height. */ at: (h: number) => [wide: number, back: number, front: number, aside: number] }
/** What pieces are laid around: the middle at the top, which way is up, which way the front is, and how thick it is. */
const AROUND: Record<(typeof BODIES)[number], Limb> = (() => {
  const arm = (s: number): Limb => { const a: V3 = [ARM.from[0] * s, ARM.from[1], ARM.from[2]], b: V3 = [ARM.wrist[0] * s, ARM.wrist[1], ARM.wrist[2]], d = [a[0] - b[0], a[1] - b[1], a[2] - b[2]], l = Math.sqrt(d[0] ** 2 + d[1] ** 2 + d[2] ** 2), up = d.map((q) => q / l) as V3, k = up[1], f = [-up[0] * k, 1 - up[1] * k, -up[2] * k], m = Math.sqrt(f[0] ** 2 + f[1] ** 2 + f[2] ** 2); /* The elbow is a little above the line. */ return { mid: a, up, front: f.map((q) => q / m) as V3, at: (h) => { const r = ARM.fat(Math.max(0, h)); return [r, -r, r + 0.024 * Math.max(0, 1 - Math.abs(h - 0.22) / 0.22), 0]; } }; };
  const leg = (s: number): Limb => ({ mid: [0, 0, 0], up: [0, 1, 0], front: [0, 0, 1], at: (h) => [(LEG.out(h) - LEG.in(h)) / 2, LEG.back(h), LEG.front(h), (s * (LEG.out(h) + LEG.in(h))) / 2] });
  return { body: { mid: [0, 0, 0], up: [0, 1, 0], front: [0, 0, 1], at: (h) => [TRUNK.wide(h), TRUNK.back(h), TRUNK.front(h), 0] }, 'left arm': arm(1), 'right arm': arm(-1), 'left leg': leg(1), 'right leg': leg(-1), neck: { mid: [0, 0, 0], up: [0, 1, 0], front: [0, 0, 1], at: (h) => { const low = Math.min(1, Math.max(0, (1.5 - h) / 0.08)); return [0.054 + 0.026 * low, -0.022 - 0.012 * low, 0.074, 0]; } } };
})();
/** How far a piece reaches to the left and to the right of its middle at a height, or nothing where it does not reach. */
type Reaches = { p: Place; low: number; high: number; at: (h: number) => [number, number] | undefined };
/** Bends the pieces around a part of the body without stretching them. At every height there is as much room as they need to lie next to each other with a small gap, and no less than the body takes. */
function wraps(on: Place['on'], all: Reaches[]): (p: Place, x: number, h: number) => V3 {
  const { mid, up, front, at } = AROUND[on], side: V3 = [up[1] * front[2] - up[2] * front[1], up[2] * front[0] - up[0] * front[2], up[0] * front[1] - up[1] * front[0]], low = Math.min(...all.map((q) => q.low)), high = Math.max(...all.map((q) => q.high)), M = 96, N = 240, step = (high - low) / M || 1, away = 0.022 + Math.max(0, ...all.map((q) => q.p.off ?? 0)), round = (a: number, b: number) => Math.PI * (3 * (a + b) - Math.sqrt((3 * a + b) * (a + 3 * b)));
  const need = Array.from({ length: M + 1 }, (_, m) => { const h = low + m * step, [w, back, fore] = at(h), body = round(w + away, (fore - back) / 2 + away), here = all.flatMap((q) => { const r = q.at(h); return r ? [{ turn: q.p.turn, l: r[0], r: r[1] }] : []; }); let most = body; for (const a of here) for (const b of here) { const way = a === b ? 1 : ((((b.turn - a.turn) / 360) % 1) + 1) % 1; /* What lies on another piece is meant to lie on it. */ if (way < 0.04 || (a !== b && way > 0.96)) continue; most = Math.max(most, (a.r + b.l + 0.02) / way); } return Math.min(most / body, 4); });
  // It widens and narrows evenly.
  const wide = need.map((_, m) => Math.max(...need.slice(Math.max(0, m - 3), m + 4))), even = wide.map((_, m) => { let s = 0, n = 0; for (let e = -5; e <= 5; e++) { s += wide[Math.min(M, Math.max(0, m + e))] * (6 - Math.abs(e)); n += 6 - Math.abs(e); } return s / n; });
  const rings = even.map((k, m) => { const [w, back, fore, aside] = at(low + m * step), a = (w + away) * k, b = ((fore - back) / 2 + away) * k, S = new Float64Array(N + 1); for (let i = 1; i <= N; i++) { const t = ((i - 0.5) / N) * 2 * Math.PI, c = Math.cos(t), e = Math.sin(t); S[i] = S[i - 1] + (Math.sqrt((a * c) ** 2 + (b * e) ** 2) * 2 * Math.PI) / N; } return { a, b, aside, deep: (fore + back) / 2, S }; });
  return (p, x, h) => { const f = Math.min(M - 1e-6, Math.max(0, (h - low) / step)), m = Math.floor(f), spot = ({ a, b, aside, deep, S }: (typeof rings)[number]) => { const from = (((p.turn / 360) % 1) + 1) % 1, all_ = S[N], i0 = Math.floor(from * N), s = (((S[i0] + (S[i0 + 1] - S[i0]) * (from * N - i0) + x) % all_) + all_) % all_; let lo = 0, hi = N; while (hi - lo > 1) { const c = (lo + hi) >> 1; if (S[c] <= s) lo = c; else hi = c; } const t = ((lo + (s - S[lo]) / (S[lo + 1] - S[lo])) / N) * 2 * Math.PI; return [aside + a * Math.sin(t), deep + b * Math.cos(t)]; }, u = spot(rings[m]), v = spot(rings[m + 1]), g = f - m, c = u[0] + (v[0] - u[0]) * g, d = u[1] + (v[1] - u[1]) * g, y = on.endsWith('arm') ? -h : h; return [0, 1, 2].map((e) => mid[e] + side[e] * c + front[e] * d + up[e] * y) as V3; };
}
/** The outline of a piece as `wraps` needs it. */
function reachesOf(p: Place, line: P2[]): { x: number; y: number } & Reaches {
  const xs = line.map((q) => q[0]), ys = line.map((q) => q[1]), x = (Math.min(...xs) + Math.max(...xs)) / 2, y = (Math.min(...ys) + Math.max(...ys)) / 2, tall = Math.max(...ys) - y, arm = p.on.endsWith('arm');
  return { p, x, y, low: p.high - tall, high: p.high + tall, at: (h) => { const v = y + (arm ? p.high - h : h - p.high); let l = -Infinity, r = -Infinity; line.forEach((a, i) => { const b = line[(i + 1) % line.length]; if (a[1] === b[1] || Math.min(a[1], b[1]) > v || Math.max(a[1], b[1]) < v) return; const u = a[0] + ((b[0] - a[0]) * (v - a[1])) / (b[1] - a[1]) - x; r = Math.max(r, u); l = Math.max(l, -u); }); return r > -Infinity ? [l, r] : undefined; } };
}

/** How far apart layers begin that lie on each other. */
const LAYER = 0.006;
/** A collar is sewn on standing up, and is turned down when it is on. */
const stands = (p: Part) => p.place.on === 'neck' && !p.on;
/** The lines a piece is folded over at: how far beyond one a place is, and where it lies once it is folded. The side that is sewn to something stays, and where that does not tell, the larger one. */
export function creasesOf(p: Part, joins: Join[] = []): { over: (q: P2) => number; seen: (q: P2) => P2 }[] {
  if (!p.folds?.length || !p.lines[0]) return []; const { at, of } = drawn(p.lines[0].pts), sewn = joins.flatMap((q) => [q.a, q.b]).filter((e) => e.part === p.name && !e.line && of[e.from] !== undefined && of[e.to] !== undefined).flatMap((e) => { const out: P2[] = [], [a, b] = e.back ? [of[e.to], of[e.from]] : [of[e.from], of[e.to]]; for (let i = a; ; i = (i + 1) % at.length) { out.push(at[i]); if (i === b || out.length > at.length) break; } return out; });
  return p.folds.flatMap((f) => {
    const l = openly(f).filter((q, i, all) => !i || Math.abs(q[0] - all[i - 1][0]) + Math.abs(q[1] - all[i - 1][1]) > 1e-6); if (l.length < 2) return [];
    const near = (q: P2): { d: number; at: P2 } => { let best = Infinity, d = 0, to: P2 = q; for (let i = 1; i < l.length; i++) { const a = l[i - 1], dx = l[i][0] - a[0], dy = l[i][1] - a[1], m = dx * dx + dy * dy, t = ((q[0] - a[0]) * dx + (q[1] - a[1]) * dy) / m, k = Math.min(i === l.length - 1 ? Infinity : 1, Math.max(i === 1 ? -Infinity : 0, t)), u: P2 = [a[0] + dx * k, a[1] + dy * k], e = (q[0] - u[0]) ** 2 + (q[1] - u[1]) ** 2; if (e < best) { best = e; to = u; d = Math.sqrt(e) * (Math.sign((q[0] - a[0]) * dy - (q[1] - a[1]) * dx) || 1); } } return { d, at: to }; };
    const sum = (m: P2[]) => m.reduce((s, q) => s + Math.sign(near(q).d), 0), held = sum(sewn), side = Math.sign(sewn.length && Math.abs(held) > sewn.length * 0.3 ? -held : -at.reduce((s, q) => s + near(q).d, 0)) || 1; return [{ over: (q: P2) => near(q).d * side, seen: (q: P2): P2 => { const u = near(q).at; return [2 * u[0] - q[0], 2 * u[1] - q[1]]; } }];
  });
}

/** The way every piece is bent around the part of the body that it is laid around, from its own metres. */
function bends(o: Own): (k: number, p: P2) => V3 {
  const reach = o.parts.map((p) => reachesOf(p.place, p.lines[0] ? drawn(p.lines[0].pts).at : [[0, 0]])), base = o.parts.map((p) => (p.on ? o.parts.findIndex((q) => q.name === p.on && q !== p) : -1)), folded = o.parts.map((p) => creasesOf(p, o.seams)), bent = new Map(BODIES.map((on) => { const l = reach.filter((q, k) => base[k] < 0 && q.p.on === on && q.high > q.low); return [on, l.length ? wraps(on, l) : undefined] as const; }));
  const own = o.parts.map((p) => { const at = p.place.as && p.lines[0] ? lies(p.place.as) : undefined; if (!at) return undefined; const l = drawn(p.lines[0].pts).at, xs = l.map((q) => q[0]), ys = l.map((q) => q[1]), x = Math.min(...xs), y = Math.min(...ys), w = Math.max(...xs) - x || 1, h = Math.max(...ys) - y || 1; return ([a, e]: P2) => at((a - x) / w, (e - y) / h); });
  const plain = (k: number, [a, e]: P2): V3 => { const worn = own[k]?.([a, e]); if (worn) return worn; const { place } = o.parts[k], mine = reach[k]; return (bent.get(place.on) ?? (() => [0, place.high, 0] as V3))(place, a - mine.x, place.on.endsWith('arm') ? place.high - (e - mine.y) : place.high + e - mine.y); };
  /** Which way is out there: away from the middle of what it lies around. */ const out = (k: number, p: P2): V3 => { const s = 0.006, m = plain(k, p), u = plain(k, [p[0] + s, p[1]]), v = plain(k, [p[0], p[1] + s]), d = u.map((q, i) => q - m[i]), f = v.map((q, i) => q - m[i]), n = [d[1] * f[2] - d[2] * f[1], d[2] * f[0] - d[0] * f[2], d[0] * f[1] - d[1] * f[0]], l = Math.sqrt(n[0] * n[0] + n[1] * n[1] + n[2] * n[2]) || 1, { mid, up } = AROUND[o.parts[k].place.on], w = m.map((q, i) => q - mid[i]), h = w[0] * up[0] + w[1] * up[1] + w[2] * up[2], side = Math.sign(w.reduce((r, q, i) => r + (q - up[i] * h) * n[i], 0)) || 1; return n.map((q) => (q / l) * side) as V3; };
  const put = (k: number, p: P2, off: number): V3 => {
    /* What is folded over lies on the outside of the rest, and the nearer to the fold, the closer. */ if (!stands(o.parts[k])) for (const f of folded[k]) { const d = f.over(p); if (d <= 0) continue; p = f.seen(p); off += Math.min(LAYER, d * 0.5 + 0.001); }
    if (base[k] >= 0 && base[base[k]] !== k) return put(base[k], p, off + LAYER); const m = plain(k, p); if (!off) return m; const n = out(k, p); return m.map((q, i) => q + n[i] * off) as V3;
  };
  return (k, p) => put(k, p, 0);
}
/** The outlines of all pieces as they stand around the body before they are sewn, in metres, with the middle of each. */
export function standing(o: Own): { name: string; title: string; place: Place; line: V3[]; mid: V3 }[] { const put = bends(o); return o.parts.map((p, k) => { const { at } = drawn(p.lines[0]?.pts ?? [{ x: 0, y: 0 }]), xs = at.map((q) => q[0]), ys = at.map((q) => q[1]); return { name: p.name, title: p.title ?? p.name, place: p.place, line: at.map((q) => put(k, q)), mid: put(k, [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2]) }; }); }

/** What is wrong with a piece, for whoever draws it. */
export type Trouble = { part: string; why: 'crossed' | 'thin' };
const crosses = (l: P2[]) => { const side = (a: P2, b: P2, c: P2) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]), n = l.length; for (let i = 0; i < n; i++) for (let j = i + 2; j < n; j++) { if (!i && j === n - 1) continue; const a = l[i], b = l[(i + 1) % n], c = l[j], d = l[(j + 1) % n]; if (side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0) return true; } return false; };

/** Sews two rows of points to each other, each point with how far along its edge it is. The one with more points is sewn to places between the points of the other one, so that edges close although their points are not opposite each other. */
export function stitched(a: { i: number; t: number }[], b: { i: number; t: number }[], sewn: [number, number][], ties: NonNullable<Laid['ties']>) {
  const [many, few] = a.length >= b.length ? [a, b] : [b, a]; let k = 0;
  for (const { i, t } of many) { while (k < few.length - 2 && few[k + 1].t < t) k++; const from = few[k], to = few[k + 1], z = Math.min(1, Math.max(0, (t - from.t) / Math.max(1e-9, to.t - from.t))), one = z < 0.06 ? from.i : z > 0.94 ? to.i : -1; if (one === i) continue; if (one >= 0) sewn.push([i, one]); else { ties.push([from.i, to.i, z]); sewn.push([i, -ties.length]); } }
}
/** Makes cloth of a pattern, with points `gap` metres apart. Pieces that cannot be netted are left out, and told in `bad`. */
/** How much shorter the threads are at a place next to a band, along the rows and up them. */
function bandAt(l: { out: P2[]; share: number }[], u: number, v: number): [number, number] {
  let a = 1, b = 1; for (const { out, share } of l) { let best = Infinity, tx = 1, ty = 0; for (let i = 1; i < out.length; i++) { const [q, w] = [out[i - 1], out[i]], dx = w[0] - q[0], dy = w[1] - q[1], z = Math.min(1, Math.max(0, ((u - q[0]) * dx + (v - q[1]) * dy) / (dx * dx + dy * dy + 1e-15))), d = (q[0] + dx * z - u) ** 2 + (q[1] + dy * z - v) ** 2; if (d < best) { best = d; const k = Math.sqrt(dx * dx + dy * dy) || 1; tx = dx / k; ty = dy / k; } } const k = Math.min(1, Math.max(0, (Math.sqrt(best) - 0.012) / 0.028)), s = 1 - (1 - share) * (1 - k * k * (3 - 2 * k)); a = Math.min(a, 1 - (1 - s) * tx * tx); b = Math.min(b, 1 - (1 - s) * ty * ty); } return [a, b];
}
/** Which sheets lie on which: for a point of the first, on which side of the squares of the second it stays. What is folded over is a sheet of its own. */
function layered(o: Own, x: number[], quads: number[], sheet: number[], joins: Join[]): [number, number, number][] {
  const n = o.parts.length, pairs: [above: number, below: number][] = []; o.parts.forEach((p, k) => { const on = o.parts.findIndex((q) => q.name === p.on); if (on >= 0 && on !== k) pairs.push([k, on]); if (p.folds?.length) { pairs.push([n + k, k]); for (const q of joins) for (const [a, b] of [[q.a, q.b], [q.b, q.a]]) if (a.part === p.name && b.part !== p.name) pairs.push([n + k, o.parts.findIndex((q) => q.name === b.part)]); if (on >= 0) pairs.push([n + k, on]); } }); if (!pairs.length) return [];
  // Whether the squares of a sheet look away from the body or towards it.
  const looks = new Float64Array(n * 2); for (let i = 0; i < quads.length; i += 4) { const s = sheet[quads[i]]; if (sheet[quads[i + 1]] !== s || sheet[quads[i + 2]] !== s) continue; const at = (c: number, e: number) => x[quads[i + c] * 3 + e], u = [0, 1, 2].map((e) => at(1, e) - at(0, e)), v = [0, 1, 2].map((e) => at(2, e) - at(0, e)), k = s % n, on = o.parts[k].on, { mid, up } = AROUND[(o.parts.find((q) => q.name === on) ?? o.parts[k]).place.on], w = mid.map((q, e) => at(0, e) - q), h = w[0] * up[0] + w[1] * up[1] + w[2] * up[2]; looks[s] += (u[1] * v[2] - u[2] * v[1]) * (w[0] - up[0] * h) + (u[2] * v[0] - u[0] * v[2]) * (w[1] - up[1] * h) + (u[0] * v[1] - u[1] * v[0]) * (w[2] - up[2] * h); }
  /* A collar is laid out standing, and what is beyond its fold is turned over later. */ o.parts.forEach((p, k) => { if (stands(p)) looks[n + k] *= -1; });
  const seen = new Set<string>(); return pairs.flatMap(([a, b]): [number, number, number][] => { const id = `${a}/${b}`; if (b < 0 || seen.has(id)) return []; seen.add(id); return [[a, b, looks[b] < 0 ? -1 : 1], [b, a, looks[a] < 0 ? 1 : -1]]; });
}
export function sewnUp(o: Own, gap: number, bad: Trouble[] = []): Laid {
  const rows_: NonNullable<Laid['stitches']> = [], beyond: number[] = [], waist: number[] = [], ease: number[] = [], pulled = o.parts.some((p) => p.bands?.length); const x: number[] = [], uv: number[] = [], at: number[] = [], quads: number[] = [], flat: number[] = [], rim: number[] = [], trunk: number[] = [], soft: number[] = [], sheet: number[] = [], sewn: [number, number][] = [], ties: NonNullable<Laid['ties']> = [], joins = joinsOf(o); let cols = 0, rows = 0, tall = 0, right = 0;
  const made = new Map<string, { net: FreeNet; o: number; of: number[][]; line: P2[][]; turned: (p: P2) => P2; plain: (p: P2) => P2 }>();
  const put = bends(o);
  for (const p of o.parts) {
    if (!p.lines.length || made.has(p.name)) continue; const lines = p.lines.map((l) => drawn(l.pts)), c = Math.cos((p.grain ?? 0) * rad), s = Math.sin((p.grain ?? 0) * rad), turned = ([a, b]: P2): P2 => [a * c + b * s, b * c - a * s], ends = p.lines.map((_, k) => new Set(joins.flatMap((q) => [q.a, q.b]).filter((e) => e.part === p.name && e.line === k).flatMap((e) => [e.from, e.to])));
    if (lines[0].at.length < 3 || crosses(lines[0].at)) { bad.push({ part: p.name, why: 'crossed' }); continue; }
    // Points that are held: where seams end, and where the line turns, if there is room for a point of its own.
    const loops = lines.map(({ at, of, sharp }, k): Loop => { const got: number[] = [], far = (a: number, b: number) => Math.sqrt((at[a][0] - at[b][0]) ** 2 + (at[a][1] - at[b][1]) ** 2); of.forEach((q, i) => { if (ends[k].has(i)) got.push(q); }); of.forEach((q, i) => { if (!ends[k].has(i) && sharp[i] && got.every((g) => far(g, q) > gap * 0.8)) got.push(q); }); return { at: at.map(turned), marks: got }; });
    // Darts, and edges next to each other that are sewn together, may be thinner than a square.
    const slits = joins.flatMap(({ a, b }): [P2, P2][] => { if (a.part !== p.name || b.part !== p.name || a.line !== b.line) return []; const l = loops[a.line].at, of = lines[a.line].of, [tip, u, v] = a.from === b.from ? [a.from, a.to, b.to] : a.to === b.to ? [a.to, a.from, b.from] : [-1, 0, 0]; if (tip < 0 || [tip, u, v].some((e) => of[e] === undefined)) return []; const t = l[of[tip]], m = [0, 1].map((e) => (l[of[u]][e] + l[of[v]][e]) / 2) as P2, d = u === v ? 0 : gap * 1.5, far = Math.sqrt((m[0] - t[0]) ** 2 + (m[1] - t[1]) ** 2) || 1; return [[t, [m[0] + ((m[0] - t[0]) / far) * d, m[1] + ((m[1] - t[1]) / far) * d]]]; });
    const bands = (p.bands ?? []).flatMap((e) => { const l = loops[e.line]?.at, of = lines[e.line]?.of; if (!l || of[e.from] === undefined || of[e.to] === undefined) return []; const out: P2[] = [l[of[e.from]]]; for (let i = of[e.from]; i !== of[e.to]; ) { i = (i + 1) % l.length; out.push(l[i]); } return [{ out, share: Math.min(1, Math.max(0.2, e.share)) }]; }); /* A seam or a band ends on a point of the net. */ const net = freeNet(loops, gap, slits); if (!net || net.worst < 0.02) bad.push({ part: p.name, why: 'thin' }); if (!net) continue;
    const base = x.length / 3, plain = lines[0].at, [l, r] = [Math.min(...plain.map((q) => q[0])), Math.max(...plain.map((q) => q[0]))], k_ = o.parts.indexOf(p), arm = p.place.on.endsWith('arm'), creases = creasesOf(p, joins); if (cols && cols + net.nx > 220) { cols = 0; rows += tall + 4; tall = 0; }
    net.at.forEach(([u, v], i) => { const a = u * c - v * s, e = v * c + u * s; x.push(...put(k_, [a, e])); uv.push(u + right, v); flat.push(u + right, v); trunk.push(arm ? 0 : 1); const past = Math.max(0, ...creases.map((q) => q.over([a, e]))); beyond.push(past); sheet.push(past > 0 ? o.parts.length + k_ : k_); soft.push(creases.some((q) => Math.abs(q.over([a, e])) < gap * 0.6) ? 0.01 : p.stiff ?? 1); if (pulled) ease.push(...bandAt(bands, u, v), gap / 2, gap / 2); at.push(net.cell[i][0] + cols, net.cell[i][1] + rows); });
    // How far each point is from the closest edge.
    const segs = loops.flatMap((q) => q.at.map((a, i): [P2, P2] => [a, q.at[(i + 1) % q.at.length]])); net.at.forEach(([u, v], i) => { if (net.edge.has(i)) { rim.push(0); return; } let d = Infinity; for (const [q, w] of segs) { const dx = w[0] - q[0], dy = w[1] - q[1], z = Math.min(1, Math.max(0, ((u - q[0]) * dx + (v - q[1]) * dy) / (dx * dx + dy * dy + 1e-15))); d = Math.min(d, (q[0] + dx * z - u) ** 2 + (q[1] + dy * z - v) ** 2); } rim.push(Math.sqrt(d)); });
    // Trousers hang from their waistband.
    if (p.place.as?.startsWith('trousers')) for (const e of p.bands ?? []) { const S = net.long[e.line], of = lines[e.line]?.of; if (!S || of[e.from] === undefined || of[e.to] === undefined) continue; const all = S[S.length - 1], a = S[of[e.from]], long = (S[of[e.to]] - a + all) % all; for (const [i, [line, s]] of net.edge) if (line === e.line && (s - a + all) % all <= long + gap * 1e-4) waist.push(i + base); }
    if (p.stitches?.length) rows_.push({ from: right, to: right + r - l + 0.05, lines: p.stitches.map((s) => openly(s).map(turned).flatMap(([a, b]) => [a + right, b])) });
    for (const q of net.quads) quads.push(q + base); cols += net.nx + 4; tall = Math.max(tall, net.ny); right += r - l + 0.1; made.set(p.name, { net, o: base, of: lines.map((q) => q.of), line: loops.map((q) => q.at), turned, plain: ([u, v]) => [u * c - v * s, v * c + u * s] });
  }
  // Points of an edge, each with how far along it is.
  const along = (e: Stretch): { i: number; t: number }[] => { const m = made.get(e.part), S = m?.net.long[e.line], of = m?.of[e.line]; if (!m || !S || of?.[e.from] === undefined || of[e.to] === undefined) return []; const all = S[S.length - 1], a = S[of[e.back ? e.to : e.from]], b = S[of[e.back ? e.from : e.to]], long = (b - a + all) % all || all, near = gap * 1e-4, out: { i: number; t: number }[] = []; for (const [i, [line, s]] of m.net.edge) { if (line !== e.line) continue; let d = (s - a + all) % all; if (d > all - near) d = 0; if (d <= long + near) out.push({ i: i + m.o, t: Math.min(1, d / long) }); if (d === 0 && long === all) out.push({ i: i + m.o, t: 1 }); } if (e.back) for (const q of out) q.t = 1 - q.t; return out.sort((p, q) => p.t - q.t); };
  const necks = new Map<number, { u: number; v: number; i: number; j: number; w: number }[]>();
  for (const q of joins) {
    const a = along(q.a), b = along(q.b); if (a.length < 2 || b.length < 2) continue; stitched(a, b, sewn, ties);
    for (const [e, f, p, r] of [[a, b, q.a, q.b], [b, a, q.b, q.a]] as const) { const k = o.parts.findIndex((x) => x.name === p.part); if (!stands(o.parts[k]) || r.part === p.part) continue; const l = necks.get(k) ?? []; necks.set(k, l); let at = 0; for (const { i, t } of e) { while (at < f.length - 2 && f[at + 1].t < t) at++; const m = f[at], n = f[at + 1]; l.push({ u: flat[i * 2], v: flat[i * 2 + 1], i: m.i, j: n.i, w: Math.min(1, Math.max(0, (t - m.t) / Math.max(1e-9, n.t - m.t))) }); } }
  }
  // What stands on a neckline: each point between the two places below it.
  const carried: number[] = []; for (const [k, l] of necks) { l.sort((a, b) => a.u - b.u); const { net, o: from } = made.get(o.parts[k].name)!; if (l.length > 1) for (let i = from; i < from + net.at.length; i++) { /* Straight above the place on its lower edge that is closest. */ const u = flat[i * 2], v = flat[i * 2 + 1]; let far = Infinity, q = 0, t = 0; for (let k = 0; k < l.length - 1; k++) { const dx = l[k + 1].u - l[k].u, dy = l[k + 1].v - l[k].v, m = dx * dx + dy * dy; if (m < 1e-12) continue; const z = Math.min(1, Math.max(0, ((u - l[k].u) * dx + (v - l[k].v) * dy) / m)), d = (l[k].u + dx * z - u) ** 2 + (l[k].v + dy * z - v) ** 2; if (d < far) { far = d; q = k; t = z; } } const a = l[q], b = l[q + 1]; carried.push(i, a.i, a.j, a.w, b.i, b.j, b.w, t, Math.sqrt(far), beyond[i]); } }
  { const n = carried.length / 10, at = (i: number, e: number) => x[i * 3 + e]; let c0 = 0, c2 = 0; for (let k = 0; k < carried.length; k += 10) { c0 += at(carried[k + 1], 0) / n; c2 += at(carried[k + 1], 2) / n; } for (let k = 0; k < carried.length; k += 10) { const [i, a, b, w, c, d, z, t, h] = carried.slice(k, k + 9), [q0, q1, q2] = [0, 1, 2].map((e) => (at(a, e) * (1 - w) + at(b, e) * w) * (1 - t) + (at(c, e) * (1 - z) + at(d, e) * z) * t), l = Math.sqrt((q0 - c0) ** 2 + (q2 - c2) ** 2) || 1; x[i * 3] = q0 + ((q0 - c0) / l) * h * 0.2; x[i * 3 + 1] = q1 + h * 0.98; x[i * 3 + 2] = q2 + ((q2 - c2) / l) * h * 0.2; } }
  // What lies on another piece is sewn onto it, each point to the place where it lies.
  const onto = sewn.length;
  for (const p of o.parts) {
    const m = made.get(p.name), on = p.on && p.on !== p.name ? made.get(p.on) : undefined; if (!m || !on) continue; const S = m.net.long[0], of = m.of[0], all = S[S.length - 1], open = (p.open ?? []).flatMap(({ from, to }) => (of[from] === undefined || of[to] === undefined ? [] : [[S[of[from]], (S[of[to]] - S[of[from]] + all) % all || all]])), Q = on.net.quads, A = on.net.at;
    for (const [i, [line, s]] of m.net.edge) {
      if (line || open.some(([a, long]) => { const d = (s - a + all) % all; return d > gap * 0.02 && d < long - gap * 0.02; })) continue; const [u, v] = on.turned(m.plain(m.net.at[i])); let best: number[] | undefined, off = 0.3;
      for (let k = 0; k < Q.length && off > 1e-9; k += 4) { const a = A[Q[k]]; if (Math.abs(a[0] - u) > gap * 3 || Math.abs(a[1] - v) > gap * 3) continue; for (const [e, f] of [[1, 2], [2, 3]]) { const b = A[Q[k + e]], c = A[Q[k + f]], bx = b[0] - a[0], by = b[1] - a[1], cx = c[0] - a[0], cy = c[1] - a[1], D = bx * cy - by * cx; if (!D) continue; const t = ((u - a[0]) * cy - (v - a[1]) * cx) / D, r = (bx * (v - a[1]) - by * (u - a[0])) / D, w = Math.max(0, -t, -r, t + r - 1); if (w < off) { off = w; best = [Q[k], Q[k + e], Q[k + f], t, r]; } } }
      if (!best) continue; const [a, b, c, t, r] = best; ties.push([a + on.o, b + on.o, Math.max(1e-6, t), c + on.o, Math.max(1e-6, r)]); sewn.push([i + m.o, -ties.length]);
    }
  }
  const overs = o.parts.flatMap((p, k) => (stands(p) && p.folds?.length ? [o.parts.length + k] : [])), rels = layered(o, x, quads, sheet, joins);
  return { x, uv, at, quads, ...(rels.length ? { rels, sheet } : {}), ...(overs.length ? { overs } : {}), ...(carried.length ? { carried } : {}), ...(sewn.length > onto ? { onto } : {}), ...(rows_.length ? { stitches: rows_ } : {}), strands: [], girths: [], ends: [[], waist], gap, shaped: true, drawn: true, sewn, ...(ties.length ? { ties } : {}), ...(pulled ? { ease } : {}), ...(soft.some((q) => q !== 1) ? { soft } : {}), rim, flat, trunk, corners: [...made.values()].flatMap(({ net, o }) => net.held.map((i) => i + o)) };
}

/** Reads what was saved. Gives nothing when it is no pattern. */
export function readOwn(text?: string): Own | undefined {
  if (!text) return undefined; try {
    const j = JSON.parse(text) as Own, ok = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x) && Math.abs(x) < 1e4, dot = (p: Dot): Dot => ({ x: p.x, y: p.y, ...(ok(p.ix) && ok(p.iy) ? { ix: p.ix, iy: p.iy } : {}), ...(ok(p.ox) && ok(p.oy) ? { ox: p.ox, oy: p.oy } : {}) }); const spans = (l: unknown) => (Array.isArray(l) && l.length ? l.slice(0, 40).filter((e) => Number.isInteger(e?.from) && Number.isInteger(e?.to) && e.from !== e.to).map(({ from, to }) => ({ from, to })) : undefined), lines = (k: 'folds' | 'stitches', l: unknown): Partial<Part> => (Array.isArray(l) && l.length ? { [k]: l.slice(0, 80).filter((m) => Array.isArray(m) && m.length > 1).map((m: Dot[]) => m.slice(0, 60).filter((q) => ok(q?.x) && ok(q.y)).map(dot)) } : {}); if (!Array.isArray(j?.parts)) return undefined;
    const parts = j.parts.slice(0, 40).filter((p) => typeof p?.name === 'string' && Array.isArray(p.lines) && BODIES.includes(p.place?.on) && ok(p.place.turn) && ok(p.place.high)).map((p): Part => ({ name: p.name, lines: p.lines.slice(0, 40).filter((l) => ['edge', 'hole', 'dart'].includes(l?.kind) && Array.isArray(l.pts)).map((l) => ({ kind: l.kind, pts: l.pts.slice(0, 400).filter((q) => ok(q?.x) && ok(q.y)).map(dot) })), ...(ok(p.grain) ? { grain: p.grain } : {}), ...(typeof p.on === 'string' ? { on: p.on } : {}), ...(spans(p.open) && { open: spans(p.open) }), ...(ok(p.stiff) && p.stiff > 0 ? { stiff: p.stiff } : {}), ...lines('folds', p.folds), ...lines('stitches', p.stitches), place: { on: p.place.on, turn: p.place.turn, high: p.place.high, ...(ok(p.place.off) ? { off: p.place.off } : {}), ...(typeof p.place.as === 'string' ? { as: p.place.as } : {}) } }));
    const edge = (e?: Stretch): e is Stretch => !!e && Number.isInteger(e.from) && Number.isInteger(e.to) && e.from !== e.to && Math.min(e.from, e.to) >= 0 && !!parts.find((p) => p.name === e.part)?.lines[e.line]?.pts[Math.max(e.from, e.to)], trim = ({ part, line, from, to, back }: Stretch): Stretch => ({ part, line, from, to, ...(back ? { back: true } : {}) });
    return parts.length ? { parts, seams: (Array.isArray(j.seams) ? j.seams : []).slice(0, 200).filter((q) => typeof q?.id === 'string' && edge(q.a) && edge(q.b)).map(({ id, a, b }) => ({ id, a: trim(a), b: trim(b) })) } : undefined;
  } catch { return undefined; }
}
