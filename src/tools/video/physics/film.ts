import { gusty, opt, plain, reader } from '../fire/nodes';
import { degreesOf, mapOf, shapeOf, times, undo, worldOf, footOf, type Got, type List } from '../mesh/nodes';
import { countOf, type Mesh } from '../mesh/mesh';
import { triangles } from '../mesh/mods';
import { fullOf, still, type Item, type Layer } from '../model';
import { isNamed, partsOf, type ColourNode } from '../nodes';
import { isGroup, undone } from '../group';
import { objectsOf } from '../render/nodes';
import { HUNG, SPEED } from '../mesh/nodes';
import { drop, type Falls, type Moved } from './falls';
import { FORCES, JOINTS, RATES } from './nodes';
import { WIDE, fetchSolver, makeSolver, type Link, type Q4, type Solver, type V3 } from './solver';

/* Physics in a film. A film can be looked at anywhere and always has to show the same, while a solver only knows how to go on from where it is. So the things of a scene are let go where the layer begins, in even steps, and
 *  where each of them was after every step is written down. Any moment is then read from that. It starts anew only when something changes that the things feel: not a colour, not a light, not the camera. */

const STEP = 1 / 60, R = Math.PI / 180, /** Bytes of written-down places for one scene. Past that every second one is left out. */ MOST = 96e6, NONE: V3 = [0, 0, 0];

/* ---------- turns ---------- */
const quatOf = (x: V3, y: V3, z: V3): Q4 => {
  const t = x[0] + y[1] + z[2]; if (t > 0) { const s = Math.sqrt(t + 1) * 2; return [(y[2] - z[1]) / s, (z[0] - x[2]) / s, (x[1] - y[0]) / s, s / 4]; }
  if (x[0] > y[1] && x[0] > z[2]) { const s = Math.sqrt(1 + x[0] - y[1] - z[2]) * 2; return [s / 4, (y[0] + x[1]) / s, (z[0] + x[2]) / s, (y[2] - z[1]) / s]; }
  if (y[1] > z[2]) { const s = Math.sqrt(1 + y[1] - x[0] - z[2]) * 2; return [(y[0] + x[1]) / s, s / 4, (z[1] + y[2]) / s, (z[0] - x[2]) / s]; }
  const s = Math.sqrt(1 + z[2] - x[0] - y[1]) * 2; return [(z[0] + x[2]) / s, (z[1] + y[2]) / s, s / 4, (x[1] - y[0]) / s];
};
const axesOf = ([x, y, z, w]: ArrayLike<number> & Iterable<number>): [V3, V3, V3] => [[1 - 2 * (y * y + z * z), 2 * (x * y + z * w), 2 * (x * z - y * w)], [2 * (x * y - z * w), 1 - 2 * (x * x + z * z), 2 * (y * z + x * w)], [2 * (x * z + y * w), 2 * (y * z - x * w), 1 - 2 * (x * x + y * y)]];
interface Stand { pos: V3; turn: Q4; /** Below 0 where it is mirrored. */ size: V3 }
/** Twelve numbers as a place, a turn and a size. */
const standOf = (m: ArrayLike<number>): Stand => {
  const c = [0, 3, 6].map((i): V3 => [m[i], m[i + 1], m[i + 2]]), size = c.map((a) => Math.hypot(...a) || 1e-9) as V3, [x, y, z] = c.map((a, i) => a.map((q) => q / size[i]) as V3);
  if (x[0] * (y[1] * z[2] - y[2] * z[1]) + x[1] * (y[2] * z[0] - y[0] * z[2]) + x[2] * (y[0] * z[1] - y[1] * z[0]) < 0) { size[0] = -size[0]; for (let i = 0; i < 3; i++) x[i] = -x[i]; }
  return { pos: [m[9], m[10], m[11]], turn: quatOf(x, y, z), size };
};
const len = (a: V3) => Math.hypot(a[0], a[1], a[2]), cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/* ---------- forms ---------- */
const [LOOKS, BOX, BALL, PILL, TUBE, HULL, FACES] = [0, 1, 2, 3, 4, 5, 6];
interface Cloud { x: ArrayLike<number>; tris: () => ArrayLike<number> }
const cloudOf = (g: Got): Cloud => (g.dense ? { x: g.dense.net.x, tris: () => g.dense!.net.tris } : { x: g.mesh.v, tris: () => triangles(g.mesh).mesh.f.flatMap((f) => (f.length === 3 ? f : [])) });
/** Of very many points only those that lie outermost: what is stretched round them is the same but for a hair. */
const outer = (x: ArrayLike<number>, s: V3): number[] => {
  const n = x.length / 3, all = (l: Iterable<number>) => { const out: number[] = []; for (const i of l) out.push(x[i * 3] * s[0], x[i * 3 + 1] * s[1], x[i * 3 + 2] * s[2]); return out; }; if (n <= 240) return all(Array(n).keys());
  const keep = new Set<number>(); for (let k = 0; k < 200; k++) { const y = 1 - (2 * k + 1) / 200, r = Math.sqrt(1 - y * y), a = k * 2.399963, d = [Math.cos(a) * r * s[0], y * s[1], Math.sin(a) * r * s[2]]; let best = -Infinity, at = 0; for (let i = 0; i < n; i++) { const q = x[i * 3] * d[0] + x[i * 3 + 1] * d[1] + x[i * 3 + 2] * d[2]; if (q > best) { best = q; at = i; } } keep.add(at); } return all(keep);
};
const boundsOf = (x: ArrayLike<number>, s: V3): { mid: V3; half: V3 } => { const a: V3 = [Infinity, Infinity, Infinity], b: V3 = [-Infinity, -Infinity, -Infinity]; for (let i = 0; i < x.length; i++) { const k = i % 3, q = x[i] * s[k]; if (q < a[k]) a[k] = q; if (q > b[k]) b[k] = q; } return x.length ? { mid: a.map((q, i) => (q + b[i]) / 2) as V3, half: a.map((q, i) => Math.max(1e-3, (b[i] - q) / 2)) as V3 } : { mid: [0, 0, 0], half: [0.05, 0.05, 0.05] }; };
/** The solver's shape for a thing. `rigid` says that it may not be hollow or have dents, because it moves freely. */
const formOf = (s: Solver, l: List, n: ColourNode, how: number, size: V3, rigid: boolean, got?: Got): number => {
  const kind = opt(n, 'kind'), at = (mid: V3, shape: number, turn: Q4 = [0, 0, 0, 1]) => (Math.hypot(...mid) < 1e-6 && turn[3] === 1 ? shape : s.group([{ shape, pos: mid, turn }]));
  if (kind !== 8 && how === LOOKS) {
    const [a, b, c] = reader(mapOf(l)).v(n, 'size').map((x, i) => Math.max(5e-4, Math.abs(x * size[i]) / 2)) as V3, same = Math.abs(a - c) < 1e-4 * Math.max(a, c);
    if (kind === 0) return s.box(a, b, c); if (kind === 1 && same && Math.abs(a - b) < 1e-4 * a) return s.ball(a); if (kind === 2 && same) return s.tube(b, a);
    // What is only a sheet is a slab under it, so that nothing slips through.
    if (kind === 5 || (kind === 6 && !same)) return at([0, -0.05, 0], s.box(a, 0.05, c)); if (kind === 6) return at([0, -0.05, 0], s.tube(0.05, a));
    if (kind === 4 && rigid) { const hole = reader(mapOf(l)).f(n, 'hole'), many = 14, thin = Math.min(0.5, Math.max(0.02, hole)); return s.group(Array.from({ length: many }, (_, i) => { const p: number[] = []; for (const e of [i, i + 1]) for (let k = 0; k < 8; k++) { const u = (e / many) * Math.PI * 2, q = (k / 8) * Math.PI * 2, r = 1 - thin + Math.cos(q) * thin; p.push(Math.cos(u) * r * a, Math.sin(q) * b, Math.sin(u) * r * c); } return { shape: s.hull(p), pos: NONE, turn: [0, 0, 0, 1] as Q4 }; })); }
  }
  const g = got ?? shapeOf(l, n); if (!g || !(g.dense || countOf(g.mesh))) return s.ball(0.05); const cloud = cloudOf(g), exact = how === FACES || (how === LOOKS && !(kind !== 8 && kind !== 4));
  if (exact && !rigid) { const t = cloud.tris(); if (t.length) { const x = Float32Array.from(cloud.x, (q, i) => q * size[i % 3]), flip = size[0] * size[1] * size[2] < 0, k = s.net(x, flip ? Array.from(t, (_, i) => t[i - (i % 3) + [0, 2, 1][i % 3]]) : t); if (k >= 0) return k; } }
  const { mid, half } = boundsOf(cloud.x, size); if (how === BOX) return at(mid, s.box(...half)); if (how === BALL) return at(mid, s.ball(Math.max(...half)));
  if (how === PILL || how === TUBE) { const long = half.indexOf(Math.max(...half)), r = Math.max(...half.filter((_, i) => i !== long)), turn: Q4 = long === 1 ? [0, 0, 0, 1] : long === 0 ? [0, 0, Math.SQRT1_2, Math.SQRT1_2] : [Math.SQRT1_2, 0, 0, Math.SQRT1_2]; return at(mid, how === PILL ? s.pill(Math.max(0, half[long] - r), r) : s.tube(half[long], r), turn); }
  // A mesh that moves freely is one skin round each part that hangs together, so that a chair keeps the space between its legs if they are parts of their own.
  if (rigid && !g.dense && (how === FACES || how === LOOKS)) { const p = partsIn(g.mesh); if (p.length > 1 && p.length <= 64) { const k = p.map((i) => s.hull(outer(i.flatMap((j) => [g.mesh.v[j * 3], g.mesh.v[j * 3 + 1], g.mesh.v[j * 3 + 2]]), size))).filter((x) => x >= 0); if (k.length) return s.group(k.map((shape) => ({ shape, pos: NONE, turn: [0, 0, 0, 1] }))); } }
  const k = s.hull(outer(cloud.x, size)); return k >= 0 ? k : at(mid, s.box(...half));
};
/** The points of every part of a mesh that hangs together. */
const parts = new WeakMap<Mesh, number[][]>();
export const partsIn = (m: Mesh): number[][] => {
  let had = parts.get(m); if (had) return had; const n = countOf(m), up = Int32Array.from({ length: n }, (_, i) => i), top = (i: number) => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }; for (const f of m.f) for (let i = 1; i < f.length; i++) { const a = top(f[0]), b = top(f[i]); if (a !== b) up[Math.max(a, b)] = Math.min(a, b); }
  const by = new Map<number, number[]>(), used = new Uint8Array(n); for (const f of m.f) for (const i of f) used[i] = 1; for (let i = 0; i < n; i++) if (used[i]) { const k = top(i); let l = by.get(k); if (!l) by.set(k, (l = [])); l.push(i); } parts.set(m, (had = [...by.values()])); return had;
};
/** Loose parts that fall one by one, at most. */
const PIECES = 3000;

/* ---------- one scene ---------- */
type Kind = 'free' | 'still' | 'led' | 'area';
interface Rec { id: string; kind: Kind; /** Its number in the solver. */ b: number; how: number; size: V3; body?: ColourNode; mass: number; volume: number; /** When it is let go, in seconds of the world. */ late: number; blown: number; /** Its sliders may put it somewhere else, and its form may change. */ moves: boolean; bends: boolean; shape: string; was: Stand; /** The place before that. */ before?: Stand; /** The points it is of a mesh that fell apart, seen from its middle. */ part?: { points: number[]; own: Float32Array } }
interface Bump { t: number; a: number; b: number; hard: number; at: V3 }
const bare = (r: string) => r.split(':')[0];
/** All nodes behind this one, but not those that only say how it looks or falls. */
const behind = (l: List, n: ColourNode, out = new Set<string>()): Set<string> => { if (out.has(n.id)) return out; out.add(n.id); for (const [k, r] of Object.entries(n.ins ?? {})) if (!/^(stuff\d?|body)$/.test(k)) { const m = mapOf(l).get(bare(r)); if (m) behind(l, m, out); } for (const b of n.bones ?? []) for (const id of [b.ik?.to, b.aim]) { const m = id ? mapOf(l).get(id) : undefined; if (m) behind(l, m, out); } return out; };

class Run {
  raw: Layer; readonly from: number; private s?: Solver; private recs: Rec[] = []; private of = new Map<string, number[]>(); private times: number[] = []; private frames: Float32Array[] = []; private bytes = 0; bumps: Bump[] = []; private inside = new Map<number, { t: number; many: number }[]>(); private links: { n: string; j: number }[] = []; private mine: number[] = [];
  private alive: Set<string>; private calm = 0; private pull = ''; used = 0; /** What the last step left, for numbers that lead back into it. */ last?: Falls; private world!: ColourNode; private rest!: List; private hangs = false; private done_ = 0;
  constructor(raw: Layer, readonly scene: string, readonly key: string) {
    this.raw = raw; this.alive = aliveIn(raw); const l = this.now(startOf(raw)), w = worldIn(l, scene); this.from = startOf(raw) + Math.max(0, reader(mapOf(l)).f(w, 'start'));
  }
  get till() { return this.times.at(-1) ?? this.from; } get idle() { return !this.s; }
  /** The nodes at a moment, as if nothing fell. */
  private now(t: number): List { if (!this.alive.size && this.rest) return this.rest; const was = busy; busy = this; try { return (this.rest = fullOf(still(this.raw as Item & Layer, t))); } finally { busy = was; } }
  leave() { this.s?.close(); const s = this.s; this.s = undefined; return s; }

  private start(s: Solver) {
    const l = this.now(this.from), r = reader(mapOf(l)), w = (this.world = worldIn(l, this.scene)), things = objectsOf(l, this.scene), loose = opt(w, 'walls') === 1, bodyOf = (n: ColourNode) => r.at(n, 'body', 'body3d'), rec: Rec[] = []; this.s = s; this.recs = rec; this.of.clear(); this.links = []; this.mine = []; this.calm = 0; this.pull = ''; this.hangs = false; this.riders.clear();
    const freed = new Set(things.filter((n) => { const b = bodyOf(n); return b && opt(b, 'kind') === 0; }).map((n) => n.id)), carrier = (n: ColourNode) => { let u = mapOf(l).get(bare(n.ins?.up ?? '')); for (let i = 0; u && i < 64; i++) { if (freed.has(u.id)) return u.id; if (bodyOf(u)) return undefined; u = mapOf(l).get(bare(u.ins?.up ?? '')); } return undefined; }, plans = things.flatMap((n) => {
      const body = bodyOf(n); /* An empty one is only there for others to hang on. */ if ((!body && loose) || (opt(n, 'kind') === 8 && !n.ins?.geo)) return []; const on = body ? undefined : carrier(n); if (on) { this.riders.set(on, [...(this.riders.get(on) ?? []), n.id]); return []; } const deep = behind(l, n), hung = [...deep].some((id) => id !== n.id && freed.has(id)), moves = hung || [...deep].some((id) => this.alive.has(id)), k = body ? opt(body, 'kind') : 1, kind: Kind = k === 0 ? 'free' : k === 3 ? 'area' : moves || k === 2 ? 'led' : 'still'; if (hung && kind !== 'free') this.hangs = true;
      const geo = opt(n, 'kind') === 8 ? mapOf(l).get(bare(n.ins?.geo ?? '')) : undefined, bends = !!geo && [...behind(l, geo)].some((id) => this.alive.has(id) || freed.has(id)); return [{ n, body, kind, moves, bends }];
    });
    const apart = (p: (typeof plans)[number]) => { if (p.kind !== 'free' || !p.body || opt(p.body, 'parts') !== 1 || opt(p.n, 'kind') !== 8) return undefined; const g = shapeOf(l, p.n); if (!g || g.dense) return undefined; const all = partsIn(g.mesh); return all.length > 1 ? { g, all: all.slice(0, PIECES) } : undefined; }, split = plans.map(apart), many = plans.reduce((q, _, i) => q + (split[i]?.all.length ?? 1), 0);
    s.open(NONE, Math.max(64, many + 8), Math.min(60000, Math.max(4096, many * 24))); this.tune(l);
    plans.forEach(({ n, body, kind, moves, bends }, i) => {
      const stand = standOf(worldOf(l, n)), how = body ? opt(body, 'shape') : 0, q = split[i], late = kind === 'free' ? r.f(body!, 'late') : 0, list: number[] = []; this.of.set(n.id, list);
      const put = (shape: number, at: Stand, key: string, part?: Rec['part']) => { if (shape < 0) return; const x: Rec = { id: n.id, kind, b: -1, how, size: stand.size, body, mass: 1, volume: s.volume(shape), late, blown: body && kind === 'free' ? r.f(body, 'blown') : 0, moves, bends, shape: key, was: at, part }; x.mass = body && kind === 'free' ? (opt(body, 'weigh') ? Math.max(1e-3, x.volume * 1000 * r.f(body, 'dense')) : r.f(body, 'mass') / (part ? q!.all.length : 1)) : 1; x.b = this.add(l, x, shape, late > 0); if (x.b >= 0) { list.push(rec.length); rec.push(x); } };
      if (!q) { const got = opt(n, 'kind') === 8 || how ? shapeOf(l, n) : undefined; put(this.form(l, n, how, stand, kind === 'free' || kind === 'area', got), stand, got?.key ?? ''); return; }
      const [ax, ay, az] = axesOf(stand.turn), to = (x: number, y: number, z: number): V3 => { const a = x * stand.size[0], b = y * stand.size[1], c = z * stand.size[2]; return [0, 1, 2].map((k) => stand.pos[k] + ax[k] * a + ay[k] * b + az[k] * c) as V3; }, V = q.g.mesh.v;
      for (const p of q.all) { const at = p.map((j) => to(V[j * 3], V[j * 3 + 1], V[j * 3 + 2])), mid = [0, 1, 2].map((k) => at.reduce((a, x) => a + x[k], 0) / at.length) as V3, own = Float32Array.from(at.flatMap((x) => [x[0] - mid[0], x[1] - mid[1], x[2] - mid[2]])); const k = s.hull(outer(own, [1, 1, 1])); put(k >= 0 ? k : s.box(...boundsOf(own, [1, 1, 1]).half), { pos: mid, turn: [0, 0, 0, 1], size: [1, 1, 1] }, '', { points: p, own }); }
    });
    rec.forEach((x, i) => { this.mine[x.b] = i; }); this.tie(l); s.look(); if (!this.times.length) { this.times = [this.from]; this.frames = [this.take()]; } this.done_ = 0;
  }
  /** What hangs on a loose thing and has no body of its own is a part of it. */
  private riders = new Map<string, string[]>(); private form(l: List, n: ColourNode, how: number, at: Stand, rigid: boolean, got?: Got): number {
    const s = this.s!, k = formOf(s, l, n, how, at.size, rigid, got), on = this.riders.get(n.id); if (k < 0 || !on) return k; const [x, y, z] = axesOf(at.turn), back = undo([...x, ...y, ...z, ...at.pos]);
    return s.group([{ shape: k, pos: NONE, turn: [0, 0, 0, 1] }, ...on.flatMap((id) => { const c = mapOf(l).get(id)!, q = standOf(times(back, worldOf(l, c))), shape = formOf(s, l, c, 0, q.size, true); return shape < 0 ? [] : [{ shape, pos: q.pos, turn: q.turn }]; })]);
  }
  private add(l: List, x: Rec, shape: number, held: boolean, speed?: V3, spin?: V3): number {
    const r = reader(mapOf(l)), b = x.body, F = (k: string, d: number) => (b ? r.f(b, k) : d), V = (k: string) => (b ? r.v(b, k) : NONE), on = b ? 1 << (Math.round(F('layer', 1)) - 1) : 1, meets = b ? opt(b, 'meets') : 0, bits = (k: string, a: number) => V(k).reduce((q, v, i) => q | (v > 0.5 ? a << i : 0), 0), free = x.kind === 'free' && !held;
    return this.s!.add({ shape, kind: free ? 'free' : x.kind === 'area' ? 'area' : x.kind === 'still' ? 'still' : 'led', pos: x.was.pos, turn: x.was.turn, grip: F('grip', 0.6), bounce: F('bounce', 0), on, sees: meets === 1 ? on : meets === 2 ? 0x7fff & ~on : 0x7fff, ...(x.kind === 'free' ? { mass: x.mass, slows: F('slows', 0.1), tires: F('tires', 0.1), falls: F('falls', 1), speed: speed ?? V('speed'), spin: spin ?? (V('spin').map((d) => d * R) as V3), fast: opt(b!, 'fast') === 1, locks: bits('stay', 1) | bits('stiff', 8) } : { oneway: !!b && opt(b, 'pass') === 1, belt: V('belt') }) });
  }
  /** Joints, once all that they hold is there. */
  private tie(l: List, only?: Set<number>) {
    const s = this.s!, r = reader(mapOf(l)), w = this.world; if (!Object.keys(w.ins ?? {}).some((k) => k[0] === 'j')) return; const seen = new Set<string>(), first = (n?: ColourNode) => (n ? this.of.get(n.id)?.[0] : undefined);
    for (let i = 1; i <= JOINTS; i++) {
      const n = r.at(w, `j${i}`, 'joint3d'); if (!n || seen.has(n.id)) continue; seen.add(n.id); const a = first(r.at(n, 'a', 'object3d')), b = first(r.at(n, 'b', 'object3d')); if (a === undefined && b === undefined) continue; if (only && !only.has(a ?? -1) && !only.has(b ?? -1)) continue; const A = a === undefined ? undefined : this.recs[a], B = b === undefined ? undefined : this.recs[b], pa = A?.was.pos, pb = B?.was.pos, kind = opt(n, 'kind'), put = opt(n, 'at') === 1, one = (pa ?? pb)!;
      const at: V3 = put ? r.v(n, 'pos') : kind === 4 ? (pa ?? [one[0], one[1] + 1, one[2]]) : pa && pb ? ([0, 1, 2].map((k) => (pa[k] + pb[k]) / 2) as V3) : one, to: V3 = put ? r.v(n, 'to') : (pb ?? [one[0], one[1] + 1, one[2]]), axis = [0, 1, 2].map((k) => Number(k === opt(n, 'axis'))) as V3, stop = opt(n, 'stop') === 1, motor = opt(n, 'motor') === 1;
      const link: Link = { kind: (['weld', 'point', 'hinge', 'slider', 'rope', 'limb'] as const)[kind], a: A?.b ?? -1, b: B?.b ?? -1, at, axis, to2: to, spring: r.f(n, 'spring'), damped: r.f(n, 'damped'), breaks: r.f(n, 'breaks'), collide: opt(n, 'clash') === 1, ...((kind === 2 || kind === 3) && { grip: r.f(n, 'grip'), ...(motor && { speed: kind === 2 ? r.f(n, 'turns') * R : r.f(n, 'runs'), strength: r.f(n, 'power') }) }), ...(kind === 2 && stop && { from: r.f(n, 'from') * R, to: r.f(n, 'till') * R }), ...(kind === 3 && stop && { from: r.f(n, 'back'), to: r.f(n, 'on') }), ...(kind === 4 && { from: 0, to: Math.max(1e-3, len([at[0] - to[0], at[1] - to[1], at[2] - to[2]]) * r.f(n, 'slack')) }), ...(kind === 5 && { from: r.f(n, 'twist') * R, to: r.f(n, 'swing') * R }) };
      const j = s.join(link); if (j >= 0) this.links.push({ n: n.id, j });
    }
  }
  private tune(l: List) { const r = reader(mapOf(l)), w = this.world, pull = r.v(w, 'pull'), is = `${pull}/${r.f(w, 'rounds')}`; if (is === this.pull) return; this.pull = is; this.s!.tune(pull, Math.round(r.f(w, 'rounds')), 2, true); for (const x of this.recs) if (x.kind === 'free') this.s!.wake(x.b); }
  private take(): Float32Array { const f = new Float32Array(this.recs.length * 7), s = this.s!.state; this.recs.forEach((x, i) => { for (let k = 0; k < 7; k++) f[i * 7 + k] = s[x.b * WIDE + k]; }); return f; }

  /** Goes on up to a moment, or until so many milliseconds are over. */
  go(t: number, most = Infinity): boolean {
    if (t <= this.till) return true; const begun = performance.now(); if (!this.s) { const s = borrow(this); if (!s) return false; this.start(s); }
    // Somebody else had the solver. The way up to where it was is the same as before, so nothing is written down on it.
    while (this.till < t || this.done_ < this.steps) { this.step(); if (performance.now() - begun > most) return this.till >= t; } return true;
  }
  private steps = 0; private clock = 0;
  private step() {
    const s = this.s!, again = this.done_ < this.steps, was = again ? (this.done_ ? this.clock : this.from) : this.till; let l = this.rest; const w0 = this.world, speed = Math.max(0, reader(mapOf(l)).f(w0, 'speed')), stands = speed < 0.02, t = was + (stands ? STEP : STEP / speed); this.clock = t; this.done_++; if (!again) this.steps++;
    if (this.alive.size) { l = this.now(t); this.world = worldIn(l, this.scene); } if (stands) { if (!again) this.note(t, this.frames.at(-1)!); return; }
    if (this.hangs) l = laid({ nodes: l }, this.read(s.state)).nodes!; const since = (t - this.from); let led = false; if (this.alive.size) this.tune(l);
    const go: number[] = []; this.recs.forEach((x, i) => {
      const held = x.kind === 'free' && x.late > 0; if (held && since > x.late) { go.push(i); return; } if (!x.moves || !(held || x.kind === 'led' || x.kind === 'area')) return; const n = mapOf(l).get(x.id); if (!n || x.part) return; const at = standOf(worldOf(l, n)); x.before = x.was; if (at.pos.some((q, k) => Math.abs(q - x.was.pos[k]) > 1e-7) || at.turn.some((q, k) => Math.abs(q - x.was.turn[k]) > 1e-7)) { s.place(x.b, at.pos, at.turn, STEP); led = true; } else if (x.kind !== 'still') s.speed(x.b, NONE, NONE);
      if (x.bends || at.size.some((q, k) => Math.abs(q - x.size[k]) > 1e-4)) { const g = shapeOf(l, n); if (g && (g.key !== x.shape || at.size.some((q, k) => Math.abs(q - x.size[k]) > 1e-4))) { const k = this.form(l, n, x.how, at, held || x.kind === 'area', g); if (k >= 0) { s.reshape(x.b, k); x.shape = g.key; x.size = at.size; led = true; } } } x.was = at;
    });
    if (go.length) this.release(l, go); const r = reader(mapOf(l)); this.blow(l, since); if (this.links.length && this.alive.size) for (const { n, j } of this.links) if (this.alive.has(n)) { const m = mapOf(l).get(n); if (m && opt(m, 'motor') === 1) s.drive(j, opt(m, 'kind') === 2 ? r.f(m, 'turns') * R : r.f(m, 'runs'), r.f(m, 'power')); }
    const news = s.step(STEP, RATES[opt(this.world, 'rate')] / 60); if (news.broke.length) this.links = this.links.filter((x) => !news.broke.includes(x.j)); let awake = led || go.length > 0; for (const x of this.recs) if (x.kind === 'free' && s.state[x.b * WIDE + 13]) { awake = true; break; }
    if (again) return; for (const h of news.hits) { const a = this.mine[h.a], b = this.mine[h.b]; if (h.hard > 0.15 && a !== undefined && b !== undefined && this.bumps.length < 2e5) this.bumps.push({ t, a, b, hard: h.hard, at: h.at }); }
    for (const [l_, by] of [[news.met, 1], [news.left, -1]] as const) for (const p of l_) for (const [x, y] of [p, [p[1], p[0]]]) { const i = this.mine[x]; if (i === undefined || this.recs[i].kind !== 'area' || this.recs[this.mine[y]]?.kind === 'still') continue; const q = this.inside.get(i) ?? []; q.push({ t, many: Math.max(0, (q.at(-1)?.many ?? 0) + by) }); this.inside.set(i, q); }
    this.note(t, awake || this.calm < 2 ? this.take() : this.frames.at(-1)!); this.calm = awake ? 0 : this.calm + 1; if (this.driven) this.last = this.at(t);
  }
  /** Whether a number that comes from here leads back into it. */
  private driven = false; feeds() { this.driven = true; }
  private note(t: number, f: Float32Array) { if (f !== this.frames.at(-1)) this.bytes += f.byteLength + 64; this.times.push(t); this.frames.push(f); if (this.bytes > MOST) { const end = this.times.length - 1, keep = (_: unknown, i: number) => !(i & 1) || i === end; this.times = this.times.filter(keep); this.frames = this.frames.filter(keep); this.bytes = new Set(this.frames).size * (f.byteLength + 64); } }
  /** What was led by its keyframes until now flies on by itself. */
  private release(l: List, list: number[]) {
    const s = this.s!; for (const i of list) { const x = this.recs[i], n = mapOf(l).get(x.id)!, a = x.before, b = x.was, moved = a && x.moves && !x.part; let speed: V3 | undefined, spin: V3 | undefined; if (moved) { const d = twist(a.turn, b.turn), own = reader(mapOf(l)), add = own.v(x.body!, 'speed'), more = own.v(x.body!, 'spin'); speed = b.pos.map((q, k) => (q - a.pos[k]) / STEP + add[k]) as V3; spin = d.map((q, k) => q / STEP + more[k] * R) as V3; }
      const shape = x.part ? s.hull(outer(x.part.own, [1, 1, 1])) : this.form(l, n, x.how, x.was, true); s.drop(x.b); this.mine[x.b] = undefined as never; x.late = 0; x.b = this.add(l, x, shape, false, speed, spin); this.mine[x.b] = i; } this.tie(l, new Set(list));
  }
  /** Wind and the like, and water. */
  private blow(l: List, time: number) {
    const w = this.world, r = reader(mapOf(l)), s = this.s!, forces: { kind: number; n: ColourNode }[] = []; for (let i = 1; i <= FORCES; i++) { const n = r.at(w, `o${i}`, 'fireforce'); if (n && r.f(n, 'power') !== 0) forces.push({ kind: opt(n, 'kind'), n }); } const pool = r.at(w, 'pool', 'watersim'), still = pool && [1, 2, 3, 4].map((i) => r.at(pool, `e${i}`, 'wateremit')).find((n) => n && opt(n, 'kind') === 3), sea = !!still || opt(w, 'sea') === 1; if (!forces.length && !sea) return;
    const all = forces.map(({ kind, n }) => { const power = r.f(n, 'power'), dir = r.v(n, 'dir'), g = kind ? undefined : gusty(dir, power, r.f(n, 'gust'), time * r.f(n, 'pace')); return { kind, pos: r.v(n, 'pos'), dir: g?.dir ?? dir, power: g?.power ?? power, reach: r.f(n, 'radius'), grain: r.f(n, 'grain'), pace: r.f(n, 'pace'), rise: r.f(n, 'rise') }; }), level = still ? r.f(still, 'high') : sea ? r.f(w, 'level') : 0, box = still && r.v(pool!, 'size'), flow = sea ? r.v(w, 'flow') : NONE, heavy = sea ? r.f(w, 'lift') : 0, thick = sea ? r.f(w, 'thick') : 0;
    for (const x of this.recs) {
      if (x.kind !== 'free' || x.late > 0) continue; const o = x.b * WIDE, S = s.state, p: V3 = [S[o], S[o + 1], S[o + 2]], v: V3 = [S[o + 7], S[o + 8], S[o + 9]], push: V3 = [0, 0, 0], area = x.volume ** (2 / 3);
      const wind = (to: V3, k: number) => { const d = to.map((q, i) => q - v[i]) as V3, how = len(d), a = Math.min(0.6 * area * how * k, x.mass / STEP); for (let i = 0; i < 3; i++) push[i] += d[i] * a; }, pull = (d: V3, k: number) => { for (let i = 0; i < 3; i++) push[i] += d[i] * k * x.mass; };
      if (x.blown) for (const f of all) {
        const d = p.map((q, i) => q - f.pos[i]) as V3, far = len(d), near = f.reach > 0 && f.kind && f.kind < 5 ? Math.max(0, 1 - (far / f.reach) ** 2) ** 2 : 1; if (near <= 0) continue; const k = near * x.blown;
        if (f.kind === 0) wind(f.dir.map((q) => q * f.power) as V3, k); else if (f.kind === 1) pull(far > 1e-4 ? (d.map((q) => q / far) as V3) : [0, 1, 0], f.power * k); else if (f.kind === 2) { const a = len(f.dir) || 1, c = cross(f.dir.map((q) => q / a) as V3, d), m = len(c); if (m > 1e-4) pull(c.map((q) => q / m) as V3, f.power * k); }
        else if (f.kind === 3) wind(stir(p, f.grain, time * f.pace).map((q) => q * f.power) as V3, k); else if (f.kind === 4) for (let i = 0; i < 3; i++) push[i] -= v[i] * Math.min(1 / STEP, Math.max(0, f.power) * k) * x.mass;
        else { const core = Math.max(0.05, f.reach || 1), h = Math.max(0, d[1]), cx = d[0] - f.dir[0] * h, cz = d[2] - f.dir[2] * h, q = Math.hypot(cx, cz) || 1e-4, turn = f.power * (q < core ? q / core : (core / q) ** 0.6), out = Math.min(1, (4 * core) / q); wind([(-cz / q) * turn - (cx / q) * f.power * 0.45 * out, f.power * f.rise * Math.exp(-((q / (2 * core)) ** 2)), (cx / q) * turn - (cz / q) * f.power * 0.45 * out], k * 3); }
      }
      if (len(push) > x.mass * 0.02) s.push(x.b, push, p); if (sea && p[1] - Math.cbrt(x.volume) * 3 < level && (!box || (Math.abs(p[0]) < box[0] / 2 && Math.abs(p[2]) < box[2] / 2))) { if (len(flow) > 0) s.wake(x.b); s.floats(x.b, [0, level, 0], [0, 1, 0], flow, (heavy * 1000 * x.volume) / x.mass, thick, thick * 0.1, STEP); }
    }
  }
  /** Where all loose things are, straight from the solver. */
  private read(state: Float32Array): Falls { const f = new Float32Array(this.recs.length * 7); this.recs.forEach((x, i) => { for (let k = 0; k < 7; k++) f[i * 7 + k] = state[x.b * WIDE + k]; }); return { moved: this.told(f, f, 0, Infinity), motion: () => 0 }; }

  /* ---------- reading it ---------- */
  private find(t: number): number { const l = this.times; let lo = 0, hi = l.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (l[m] <= t) lo = m; else hi = m; } return lo; }
  private told(a: Float32Array, b: Float32Array, k: number, since: number, span = 0): Map<string, Moved> {
    const out = new Map<string, Moved>(), l = this.rest, seen = new Set<string>(); this.recs.forEach((x, i) => {
      if (x.kind !== 'free' || (since === Infinity ? x.late > 0 : since <= this.lateOf(x))) return; const o = i * 7, at = [0, 1, 2].map((q) => a[o + q] + (b[o + q] - a[o + q]) * k) as V3, turn = between(a, b, o + 3, k);
      if (!x.part) { const n = mapOf(l).get(x.id); if (n) out.set(x.id, { pos: at, turn: degreesOf(...axesOf(turn)), scale: x.size, ...(span > 0 && { goes: [0, 1, 2].map((q) => (b[o + q] - a[o + q]) / span) as V3 }) }); return; }
      if (seen.has(x.id)) return; seen.add(x.id); const g = shapeOf(l, mapOf(l).get(x.id)!); if (!g) return; const v = new Array<number>(g.mesh.v.length).fill(0); for (const j of this.of.get(x.id)!) { const y = this.recs[j], q = j * 7, [X, Y, Z] = axesOf(between(a, b, q + 3, k)), P = [0, 1, 2].map((e) => a[q + e] + (b[q + e] - a[q + e]) * k), { points, own } = y.part!; for (let e = 0; e < points.length; e++) { const u = own[e * 3], w = own[e * 3 + 1], z = own[e * 3 + 2], to = points[e] * 3; for (let c = 0; c < 3; c++) v[to + c] = P[c] + X[c] * u + Y[c] * w + Z[c] * z; } }
      const { shapes: _, weights: __, ...mesh } = g.mesh; void _; void __; out.set(x.id, { pos: [0, 0, 0], turn: [0, 0, 0], scale: [1, 1, 1], mesh: { ...mesh, v } });
    }); return out;
  }
  private lates = new Map<string, number>(); private lateOf(x: Rec) { let k = this.lates.get(x.id); if (k === undefined) this.lates.set(x.id, (k = reader(mapOf(this.rest)).f(x.body!, 'late'))); return k; }
  private memo?: { t: number; f: Falls };
  /** Everything at a moment that has been reached. */
  at(t: number): Falls {
    if (this.memo?.t === t && t < this.till) return this.memo.f; const i = this.find(t), n = this.times.length, j = Math.min(n - 1, i + 1), k = j === i ? 0 : Math.min(1, Math.max(0, (t - this.times[i]) / (this.times[j] - this.times[i] || 1))), a = this.frames[i], b = this.frames[j]; if (!a) return NOTHING; const f: Falls = { moved: t <= this.from ? new Map() : this.told(a, b, k, t - this.from, j === i ? 0 : this.times[j] - this.times[i]), motion: (id, what) => this.motion(id, what, t, i, j, k) }; this.memo = { t, f }; return f;
  }
  private motion(id: string, what: number, t: number, i: number, j: number, k: number): number {
    const l = this.of.get(id); if (!l?.length) return 0; const o = l[0] * 7, a = this.frames[i], b = this.frames[j], dt = Math.max(1e-6, this.times[j] - this.times[i]);
    if (what === 0) return t < this.from || i === j ? 0 : Math.hypot(b[o] - a[o], b[o + 1] - a[o + 1], b[o + 2] - a[o + 2]) / dt; if (what === 1) return t < this.from || i === j ? 0 : len(twist(quat(a, o + 3), quat(b, o + 3))) / dt / R; if (what < 5) { const c = o + what - 2; return a[c] + (b[c] - a[c]) * k; }
    if (what === 8) { let m = 0; for (const x of l) { const q = this.inside.get(x); if (q) for (let e = q.length - 1; e >= 0; e--) if (q[e].t <= t) { m += q[e].many; break; } } return m; }
    const mine = this.hits(id); let lo = 0, hi = mine.length; while (lo < hi) { const m = (lo + hi) >> 1; if (mine[m].t <= t) lo = m + 1; else hi = m; } if (what === 7) return lo; const last = mine[lo - 1]; return what === 5 ? (last?.hard ?? 0) : last ? t - last.t : 1000;
  }
  private kept = new Map<string, { n: number; l: Bump[] }>();
  /** Every hit that a thing got or gave, in order. */
  hits(id: string): Bump[] { const l = new Set(this.of.get(id) ?? []); let q = this.kept.get(id); if (!q) this.kept.set(id, (q = { n: 0, l: [] })); for (; q.n < this.bumps.length; q.n++) { const b = this.bumps[q.n]; if (l.has(b.a) || l.has(b.b)) q.l.push(b); } return q.l; }
  has(id: string) { return this.of.has(id); } nameOf(rec: number) { return this.recs[rec]?.id; } heaviness(rec: number) { const x = this.recs[rec]; return x?.kind === 'free' ? x.mass : 0; }
}
const quat = (f: ArrayLike<number>, o: number): Q4 => [f[o], f[o + 1], f[o + 2], f[o + 3]];
const between = (a: Float32Array, b: Float32Array, o: number, k: number): Q4 => { const s = a[o] * b[o] + a[o + 1] * b[o + 1] + a[o + 2] * b[o + 2] + a[o + 3] * b[o + 3] < 0 ? -1 : 1, q = [0, 1, 2, 3].map((i) => a[o + i] + (b[o + i] * s - a[o + i]) * k) as Q4, m = Math.hypot(...q) || 1; return q.map((x) => x / m) as Q4; };
/** From one turn to another, as an axis that is as long as the angle. */
const twist = (a: Q4, b: Q4): V3 => { const [x, y, z, w] = [-a[0], -a[1], -a[2], a[3]], q: Q4 = [b[3] * x + b[0] * w + b[1] * z - b[2] * y, b[3] * y - b[0] * z + b[1] * w + b[2] * x, b[3] * z + b[0] * y - b[1] * x + b[2] * w, b[3] * w - b[0] * x - b[1] * y - b[2] * z], s = q[3] < 0 ? -1 : 1, m = Math.hypot(q[0], q[1], q[2]), k = m < 1e-9 ? 2 : (2 * Math.atan2(m, q[3] * s)) / m; return [q[0] * k * s, q[1] * k * s, q[2] * k * s]; };
/** Air that is stirred: three waves in each direction that never line up. */
const stir = (p: V3, grain: number, t: number): V3 => [0, 1, 2].map((i) => { const a = p[(i + 1) % 3] * grain, b = p[(i + 2) % 3] * grain; return 0.5 * Math.sin(a + t * 1.7 + i * 2.1) + 0.32 * Math.sin(b * 1.9 - t * 2.3 + i) + 0.18 * Math.sin((a + b) * 3.1 + t * 3.7 + i * 4.2); }) as V3;
const NOTHING: Falls = { moved: new Map(), motion: () => 0 };

/** Writes into the nodes where things are now. What drew them before draws them there. */
export function laid<T extends { nodes?: ColourNode[] }>(x: T, f: Falls): T {
  if (!f.moved.size) return x; const l = x.nodes!, r = reader(mapOf(l)), boxed = l.some(isGroup), more: ColourNode[] = []; const nodes = l.map((n): ColourNode => {
    const m = f.moved.get(n.id); if (!m) return n; const v = { ...n.v }, own = opt(n, 'kind') === 8, set = (k: string, a: V3) => (['x', 'y', 'z'] as const).forEach((c, i) => { const d = `s.object3d.${k}.${c}`; v[d] = boxed ? undone(l, n.id, d, a[i]) : a[i]; }), { pos: _p, turn: _t, up, aim, body: _b, ...ins } = n.ins ?? {}; void _p; void _t; void _b; let pos = m.pos;
    if (own) { if (m.mesh || up || aim || m.scale.some((q) => Math.abs(q - 1) > 1e-6)) { set('scale', m.scale); delete ins.scale; } if (m.mesh) { const id = `${n.id}~parts`; more.push({ id, kind: 'shade', op: 'mesh3d', from: [], v: {}, mesh: m.mesh, within: n.within }); ins.geo = `${id}:g`; } }
    else { let foot = footOf(l, n); if (m.scale.some((q) => Math.abs(q - 1) > 1e-5)) { const s = r.v(n, 'size').map((q, i) => q * Math.abs(m.scale[i])) as V3; set('size', s); delete ins.size; foot *= Math.abs(m.scale[1]); } pos = [pos[0], pos[1] - foot, pos[2]]; }
    set('pos', pos); set('turn', m.turn); m.goes?.forEach((q, i) => { v[SPEED[i]] = q; }); for (const k of HUNG) delete v[k]; return { ...n, v, ins };
  }); return { ...x, nodes: more.length ? [...more, ...nodes] : nodes };
}

/* ---------- which scenes there are ---------- */
const startOf = (x: Layer) => ('asset' in x ? (x.fell ?? x.from) : 'text' in x ? (x.fell ?? 0) : 0), endOf = (x: Layer, t: number) => ('asset' in x ? x.to : 'duration' in x ? (x.duration as number) : t + 10);
const worldIn = (l: List, scene: string) => { const n = mapOf(l).get(scene); return (n && reader(mapOf(l)).at(n, 'fall', 'world3d')) ?? plain('world3d'); };
/** Nodes that have something that changes by itself. */
const aliveIn = (x: Layer): Set<string> => { const out = new Set<string>(); for (const o of [x.keys, x.fns, x.drives]) for (const [k, q] of Object.entries(o ?? {})) if (isNamed(k) && (typeof q === 'string' || (q as unknown[]).length)) out.add(partsOf(k)[0]); const l = x.nodes ?? []; for (const n of l) { if (isGroup(n) && out.has(n.id)) for (const k of n.face?.knobs ?? []) for (const r of k.to) out.add(r.node); if ((n.when)) out.add(n.id); } return out; };
/** What the things in a scene feel, as a word. */
const words = new WeakMap<object, number>(); let count = 0; const word = (x?: object) => { if (!x) return 0; let k = words.get(x); if (!k) words.set(x, (k = ++count)); return k; };
const LOOK = /^s\.object3d\.(dark|as)$/;
const keyOf = (x: Layer, scene: string): string => {
  const l = x.nodes ?? [], by = mapOf(l), ids = new Set<string>(), go = (id: string, skip = /^(stuff\d?)$/) => { if (ids.has(id)) return; const n = by.get(id); if (!n) return; ids.add(id); for (const [k, r] of Object.entries(n.ins ?? {})) if (!skip.test(k)) go(bare(r)); for (const b of n.bones ?? []) for (const q of [b.ik?.to, b.aim]) if (q) go(q); }; const s = by.get(scene)!; for (const [k, r] of Object.entries(s.ins ?? {})) if (/^(t\d+|fall)$/.test(k)) go(bare(r)); for (const n of l) if (isGroup(n)) ids.add(n.id);
  const mine = (o?: object) => Object.entries(o ?? {}).filter(([k]) => isNamed(k) && ids.has(partsOf(k)[0])), drives = mine(x.drives); return JSON.stringify([startOf(x), Object.entries(s.ins ?? {}).filter(([k]) => /^(t\d+|fall)$/.test(k)), l.filter((n) => ids.has(n.id)).map((n) => [n.id, n.op, n.off ? 1 : 0, Object.entries(n.v).filter(([k]) => !LOOK.test(k)), Object.entries(n.ins ?? {}).filter(([k]) => !k.startsWith('stuff')), n.asset, word(n.mesh), word(n.bones), n.say, n.within, n.face?.knobs, n.when]), mine(x.keys), mine(x.fns), drives, drives.length ? [x.nums, x.drives, x.keys, x.fns] : 0]);
};
const scenesOf = (x: Layer): string[] => { const l = x.nodes ?? [], by = mapOf(l), body = (id: string) => { const n = by.get(id), b = n?.op === 'object3d' && !n.off && n.ins?.body ? by.get(bare(n.ins.body)) : undefined; return b?.op === 'body3d' && !b.off; }; return l.filter((n) => n.op === 'scene3d' && n.kind === 'shade' && !n.off && Object.entries(n.ins ?? {}).some(([k, r]) => /^t\d+$/.test(k) && body(bare(r)))).map((n) => n.id); };
interface Set_ { runs: Run[]; all?: { t: number; tills: string; f: Falls }; late: boolean }
const sets = new WeakMap<object, Set_>(), kept = new Map<string, Run>(); let turn = 0, busy: Run | undefined;
const setOf = (raw: Layer): Set_ => {
  let s = sets.get(raw); if (s) return s; const runs = scenesOf(raw).map((id) => { const name = `${raw.id}/${id}`, key = keyOf(raw, id), had = kept.get(name); if (had?.key === key) { had.raw = raw; return had; } if (had) give(had); const r = new Run(raw, id, key); if ((raw.nums ?? []).some((n) => n.num === 'motion')) r.feeds(); kept.set(name, r); return r; });
  sets.set(raw, (s = { runs, late: false })); if (kept.size > 24) { const [name, old] = [...kept].sort((a, b) => a[1].used - b[1].used)[0]; if (!runs.includes(old)) { give(old); kept.delete(name); } } return s;
};

/* ---------- solvers, which are few ---------- */
const pool: Solver[] = []; const give = (r: Run) => { const s = r.leave(); if (s) pool.push(s); };
const borrow = (r: Run): Solver | undefined => { if (!pool.length) { const old = [...kept.values()].filter((x) => x !== r && !x.idle).sort((a, b) => a.used - b.used)[0]; if (old) give(old); } return pool.pop(); };
/** Fetches the solver. `bytes` stands in for that in tests. */
export const ready = async (bytes?: BufferSource) => { await fetchSolver(bytes); while (pool.length < 3) pool.push(await makeSolver()); drop.at = at; drop.mark = mark; drop.lay = laid; };

/** Milliseconds that one picture of the player may wait for physics, and those that are taken from idle moments. */
const LIVE = 14, SPARE = 6; let rests = 0, waits = 0, counting = 0, timer: ReturnType<typeof setTimeout> | undefined; const wanted = new Map<Run, number>(), idle = typeof document !== 'undefined';
const later = () => { timer ??= setTimeout(() => { timer = undefined; const [r, t] = wanted.entries().next().value ?? []; if (!r) return; if (r.go(t!, 24)) { wanted.delete(r); rests = 0; drop.round++; for (const f of [...drop.again]) f(); } later(); }, 0); };
/** Works ahead while nothing else is going on, so that jumping about in the film never waits. */
const ahead = (r: Run) => { if (!idle || waits) return; const end = endOf(r.raw, r.till), go = () => { waits = 0; if (kept.get(`${r.raw.id}/${r.scene}`) !== r || r.idle || wanted.size) return; if (!r.go(Math.min(end, r.till + 0.5), SPARE) || r.till < end - 0.01) ahead(r); }; waits = typeof requestIdleCallback === 'function' ? requestIdleCallback(go) : Number(setTimeout(go, 30)); };
function at(raw: object, t: number): Falls | undefined {
  if (busy) return busy.last ?? NOTHING; const s = setOf(raw as Layer); turn++; let late = false;
  for (const r of s.runs) { r.used = turn; if (r.till >= t) continue; if (drop.exact) { r.go(t); wanted.delete(r); continue; } const now = performance.now(); if (now < rests || !r.go(t, LIVE)) { if (now >= rests) rests = performance.now() + 8; late = true; wanted.set(r, t); later(); } else ahead(r); }
  s.late = late; if (late) drop.round++; const tills = s.runs.map((r) => Math.min(t, r.till)).join(); if (s.all?.t === t && s.all.tills === tills) return s.all.f; const l = s.runs.map((r) => r.at(Math.min(t, r.till))), f: Falls = l.length === 1 ? l[0] : { moved: new Map(l.flatMap((x) => [...x.moved])), motion: (id, w) => { const i = s.runs.findIndex((r) => r.has(id)); return i < 0 ? 0 : l[i].motion(id, w); } }; s.all = { t, tills, f }; return f;
}
const mark = (raw: object) => (sets.get(raw)?.late ? ++counting : 0);

/* ---------- for those who want to know more ---------- */
export interface Knock { t: number; /** The two things. */ a: string; b: string; /** Metres a second. */ hard: number; at: V3; /** Kilograms of the lighter one that moves. */ mass: number }
/** Everything that bumped into something, up to a moment. */
export const knocks = (raw: Layer, t: number): Knock[] => { const was = drop.exact; drop.exact = true; try { at(raw, t); } finally { drop.exact = was; } return setOf(raw).runs.flatMap((r) => r.bumps.filter((b) => b.t <= t).map((b) => { const m = [r.heaviness(b.a), r.heaviness(b.b)].filter((x) => x > 0); return { t: b.t, a: r.nameOf(b.a), b: r.nameOf(b.b), hard: b.hard, at: b.at, mass: m.length ? Math.min(...m) : 1 }; })).sort((a, b) => a.t - b.t); };
/** Forgets everything, for tests. */
export const forget = () => { for (const r of kept.values()) give(r); kept.clear(); };
