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
import { armOf, camTurn, lead, pace, pillOf, wayOf, type Arm, type Look, type Steer, type Walk } from './walk';
import { fetchPaths, groundOf, type Ground } from '../paths/paths';
import { WIDE, fetchSolver, makeSolver, type Link, type News, type Q4, type Solver, type V3, type Walked } from './solver';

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
type Kind = 'free' | 'still' | 'led' | 'area' | 'walker';
interface Rec { id: string; kind: Kind; /** Its number in the solver. */ b: number; how: number; size: V3; body?: ColourNode; mass: number; volume: number; /** When it is let go, in seconds of the world. */ late: number; blown: number; /** Its sliders may put it somewhere else, and its form may change. */ moves: boolean; bends: boolean; shape: string; was: Stand; /** The place before that. */ before?: Stand; /** The points it is of a mesh that fell apart, seen from its middle. */ part?: { points: number[]; own: Float32Array }; /** How a character goes. */ walk?: Walk; /** Taken out of a game. */ gone?: boolean }
interface Bump { t: number; a: number; b: number; hard: number; at: V3 }
const bare = (r: string) => r.split(':')[0];
/** All nodes behind this one, but not those that only say how it looks or falls. */
const behind = (l: List, n: ColourNode, out = new Set<string>()): Set<string> => { if (out.has(n.id)) return out; out.add(n.id); for (const [k, r] of Object.entries(n.ins ?? {})) if (!/^(stuff\d?|body)$/.test(k)) { const m = mapOf(l).get(bare(r)); if (m) behind(l, m, out); } for (const b of n.bones ?? []) for (const id of [b.ik?.to, b.aim]) { const m = id ? mapOf(l).get(id) : undefined; if (m) behind(l, m, out); } return out; };

/** Whoever plays a scene as a game. It hears of every step and may change anything. */
export interface Play { /** Before each step, with everything as it is then. */ before(l: List, t: number): void; after(news: News, t: number): void; /** What scripts and rules changed in the nodes. */ edit(l: List): List; /** Counts up with every such change. */ version: number; steer(id: string): Steer | undefined; look(): Look; given(n: ColourNode): number | undefined }
/** One hit of a thing in a game, and how many there were. */ interface Struck { many: number; hard: number; t: number }
export class Run {
  raw: Layer; readonly from: number; private s?: Solver; private recs: Rec[] = []; private of = new Map<string, number[]>(); private times: number[] = []; private frames: Float32Array[] = []; private bytes = 0; bumps: Bump[] = []; private inside = new Map<number, { t: number; many: number }[]>(); private links: { n: string; j: number }[] = []; private mine: number[] = [];
  private alive: Set<string>; private calm = 0; private pull = ''; used = 0; /** What the last step left, for numbers that lead back into it. */ last?: Falls; private world!: ColourNode; private rest!: List; private hangs = false; private done_ = 0;
  constructor(raw: Layer, readonly scene: string, readonly key: string, readonly play?: Play) {
    this.raw = raw; this.alive = aliveIn(raw); const l = this.now(startOf(raw)), w = worldIn(l, scene); this.from = startOf(raw) + Math.max(0, reader(mapOf(l)).f(w, 'start'));
  }
  /** How many things are in motion. */ get awake() { const S = this.s?.state; return S ? this.recs.filter((x) => !x.gone && x.kind === 'free' && S[x.b * WIDE + 13] > 0.5).length : 0; }
  get till() { return this.times.at(-1) ?? this.from; } get idle() { return !this.s; }
  /** The nodes at a moment, as if nothing fell. */
  private now(t: number): List { const p = this.play; if (!this.alive.size && this.rest && (!p || p.version === this.told_)) return this.rest; const was = busy; busy = this; try { let l = this.alive.size || !this.plain ? (this.plain = fullOf(still(this.raw as Item & Layer, t))) : this.plain; if (p) { this.told_ = p.version; l = p.edit(l); } return (this.rest = l); } finally { busy = was; } }
  private plain?: List; private told_ = -1; /** The nodes as they were last. */ get nodes() { return this.rest; }
  leave() { this.s?.close(); const s = this.s; this.s = undefined; return s; }

  /** Begins at once, with a solver of its own. */ begin(s: Solver) { this.last = { moved: new Map(), motion: () => 0, given: this.play?.given }; this.start(s); } /** The nodes with what was changed in them just now. */ fresh() { return this.now(this.till); }
  private start(s: Solver) {
    const l = this.now(this.from), w = (this.world = worldIn(l, this.scene)); this.s = s; this.recs = []; this.of.clear(); this.links = []; this.mine = []; this.calm = 0; this.pull = ''; this.hangs = false; this.riders.clear(); this.grounds.clear();
    const plans = this.plan(l, objectsOf(l, this.scene)), many = plans.reduce((q, x) => q + (x.split?.all.length ?? 1), 0) + (this.play ? 1500 : 0); void w;
    s.open(NONE, Math.max(64, many + 8), Math.min(60000, Math.max(4096, many * 24))); this.tune(l); this.enter(l, plans);
    this.arm = armOf(l, this.scene); this.tie(l); s.look(); if (this.arm) this.follow(l, 0); if (!this.times.length) { this.times = [this.from]; this.frames = [this.take()]; } this.done_ = 0;
  }
  /** What becomes of things in the solver: which stand, fall, are led, or are a part of another one. */
  private plan(l: List, things: ColourNode[], also: Iterable<string> = []) {
    const r = reader(mapOf(l)), loose = opt(this.world, 'walls') === 1, bodyOf = (n: ColourNode) => r.at(n, 'body', 'body3d'), walkOf = (n: ColourNode) => r.at(n, 'body', 'walker3d');
    const freed = new Set([...also, ...things.filter((n) => { const b = bodyOf(n); return walkOf(n) || (b && opt(b, 'kind') === 0); }).map((n) => n.id)]), carrier = (n: ColourNode) => { let u = mapOf(l).get(bare(n.ins?.up ?? '')); for (let i = 0; u && i < 64; i++) { if (freed.has(u.id)) return u.id; if (bodyOf(u)) return undefined; u = mapOf(l).get(bare(u.ins?.up ?? '')); } return undefined; };
    const apart = (n: ColourNode, body?: ColourNode) => { if (!body || opt(body, 'parts') !== 1 || opt(n, 'kind') !== 8) return undefined; const g = shapeOf(l, n); if (!g || g.dense) return undefined; const all = partsIn(g.mesh); return all.length > 1 ? { g, all: all.slice(0, PIECES) } : undefined; };
    return things.flatMap((n) => {
      const goes = walkOf(n), body = goes ?? bodyOf(n); /* An empty one is only there for others to hang on. */ if ((!body && loose) || (opt(n, 'kind') === 8 && !n.ins?.geo && !goes)) return []; const on = body ? undefined : carrier(n); if (on) { this.riders.set(on, [...(this.riders.get(on) ?? []), n.id]); return []; } const deep = behind(l, n), hung = [...deep].some((id) => id !== n.id && freed.has(id)), moves = hung || [...deep].some((id) => this.alive.has(id)), k = body && !goes ? opt(body, 'kind') : 1, kind: Kind = goes ? 'walker' : k === 0 ? 'free' : k === 3 ? 'area' : moves || k === 2 ? 'led' : 'still'; if (hung && kind !== 'free') this.hangs = true;
      const geo = opt(n, 'kind') === 8 ? mapOf(l).get(bare(n.ins?.geo ?? '')) : undefined, bends = !!geo && [...behind(l, geo)].some((id) => this.alive.has(id) || freed.has(id)); return [{ n, body, kind, moves, bends, split: kind === 'free' ? apart(n, body) : undefined }];
    });
  }
  private enter(l: List, plans: ReturnType<Run['plan']>, speed?: V3, spin?: V3) {
    const s = this.s!, r = reader(mapOf(l)), rec = this.recs; for (const { n, body, kind, moves, bends, split: q } of plans) {
      const stand = standOf(worldOf(l, n)), how = body && kind !== 'walker' ? opt(body, 'shape') : 0, late = kind === 'free' ? r.f(body!, 'late') : 0, list: number[] = []; this.of.set(n.id, list);
      const put = (shape: number, at: Stand, key: string, part?: Rec['part'], walk?: Walk) => { if (shape < 0) return; const x: Rec = { id: n.id, kind, b: -1, how, size: stand.size, body, mass: 1, volume: s.volume(shape), late, blown: body && kind === 'free' ? r.f(body, 'blown') : 0, moves, bends, shape: key, was: at, part, walk }; x.mass = body && kind === 'free' ? (opt(body, 'weigh') ? Math.max(1e-3, x.volume * 1000 * r.f(body, 'dense')) : r.f(body, 'mass') / (part ? q!.all.length : 1)) : 1; x.b = this.add(l, x, shape, late > 0, speed, spin); if (x.b >= 0) { if (walk) { walk.i = s.walker(x.b, pace(r, body!)); } this.mine[x.b] = rec.length; list.push(rec.length); rec.push(x); } };
      if (kind === 'walker') { const [x, , z] = axesOf(stand.turn), face = Math.atan2(z[0], z[2]); void x; put(this.stands(l, n, body!, stand), { ...stand, turn: turnY(face) }, '', undefined, { i: -1, v: [0, 0, 0], face, off: 0, asked: Infinity, left: 0, held: false, floor: false, rises: false }); continue; }
      if (!q) { const got = opt(n, 'kind') === 8 || how ? shapeOf(l, n) : undefined; put(this.form(l, n, how, stand, kind === 'free' || kind === 'area', got), stand, got?.key ?? ''); continue; }
      const [ax, ay, az] = axesOf(stand.turn), to = (x: number, y: number, z: number): V3 => { const a = x * stand.size[0], b = y * stand.size[1], c = z * stand.size[2]; return [0, 1, 2].map((k) => stand.pos[k] + ax[k] * a + ay[k] * b + az[k] * c) as V3; }, V = q.g.mesh.v;
      for (const p of q.all) { const at = p.map((j) => to(V[j * 3], V[j * 3 + 1], V[j * 3 + 2])), mid = [0, 1, 2].map((k) => at.reduce((a, x) => a + x[k], 0) / at.length) as V3, own = Float32Array.from(at.flatMap((x) => [x[0] - mid[0], x[1] - mid[1], x[2] - mid[2]])); const k = s.hull(outer(own, [1, 1, 1])); put(k >= 0 ? k : s.box(...boundsOf(own, [1, 1, 1]).half), { pos: mid, turn: [0, 0, 0, 1], size: [1, 1, 1] }, '', { points: p, own }); }
    }
  }
  /** What a character is to walls: a capsule or a box round it and what hangs on it, always upright. */
  private stands(l: List, n: ColourNode, body: ColourNode, at: Stand): number {
    const s = this.s!, how = opt(body, 'shape'), on = this.riders.get(n.id) ?? []; if (how === 2 && (n.ins?.geo || opt(n, 'kind') !== 8 || on.length)) return this.form(l, n, 0, at, true); const back = undo([...axesOf(turnY(Math.atan2(axesOf(at.turn)[2][0], axesOf(at.turn)[2][2]))).flat(), ...at.pos]), all: number[] = [];
    for (const id of [n.id, ...on]) { const c = mapOf(l).get(id)!; if (opt(c, 'kind') === 8 && !c.ins?.geo) continue; const g = shapeOf(l, c); if (!g) continue; const x = cloudOf(g).x, m = times(back, worldOf(l, c)), step = Math.max(1, Math.floor(x.length / 3 / 4000)) * 3; for (let i = 0; i < x.length; i += step) for (let k = 0; k < 3; k++) all.push(m[k] * x[i] + m[3 + k] * x[i + 1] + m[6 + k] * x[i + 2] + m[9 + k]); }
    const { mid, half } = all.length ? boundsOf(all, [1, 1, 1]) : { mid: [0, 0.9, 0] as V3, half: [0.35, 0.9, 0.35] as V3 }, shape = how === 1 ? s.box(...half) : s.pill(...pillOf(half)); return Math.hypot(...mid) < 1e-6 ? shape : s.group([{ shape, pos: mid, turn: [0, 0, 0, 1] }]);
  }
  /** What a camera follows, and where that brought it. */ private arm?: Arm; private seen_: Q4 & number[] = [0, 0, 0, 1];
  private follow(l: List, dt: number) {
    const a = this.arm!, r = reader(mapOf(l)), chase = mapOf(l).get(a.chase), n = chase && r.at(chase, 'of', 'object3d'), i = n && this.of.get(n.id)?.[0]; if (!chase || !n) return; const x = i === undefined ? undefined : this.recs[i], st = this.s!.state, o = x ? x.b * WIDE : 0, base = x && x.kind !== 'still' ? [st[o], st[o + 1], st[o + 2]] as V3 : (Array.from(worldOf(l, n).slice(9, 12)) as V3), m = x && x.kind !== 'still' ? quat(st, o + 3) : standOf(worldOf(l, n)).turn, z = axesOf(m)[2], heading = x?.walk ? x.walk.face : Math.atan2(z[0], z[2]);
    lead(a, r, chase, base, heading, dt, this.play?.look(), (from, way) => { const hit = this.s!.cast((a.ball ??= this.s!.ball(0.18)), from, [0, 0, 0, 1], way, 0x7fff, x ? x.b : -1); return hit?.share ?? 1; }); this.seen_ = camTurn(a.yaw, a.pitch) as Q4;
  }
  /** What hangs on a loose thing and has no body of its own is a part of it. */
  private riders = new Map<string, string[]>(); private form(l: List, n: ColourNode, how: number, at: Stand, rigid: boolean, got?: Got): number {
    const s = this.s!, k = formOf(s, l, n, how, at.size, rigid, got), on = this.riders.get(n.id); if (k < 0 || !on) return k; const [x, y, z] = axesOf(at.turn), back = undo([...x, ...y, ...z, ...at.pos]);
    return s.group([{ shape: k, pos: NONE, turn: [0, 0, 0, 1] }, ...on.flatMap((id) => { const c = mapOf(l).get(id)!, q = standOf(times(back, worldOf(l, c))), shape = formOf(s, l, c, 0, q.size, true); return shape < 0 ? [] : [{ shape, pos: q.pos, turn: q.turn }]; })]);
  }
  private add(l: List, x: Rec, shape: number, held: boolean, speed?: V3, spin?: V3): number {
    const r = reader(mapOf(l)), b = x.walk ? undefined : x.body, F = (k: string, d: number) => (b ? r.f(b, k) : d), V = (k: string) => (b ? r.v(b, k) : NONE), on = x.body ? 1 << (Math.round(r.f(x.body, 'layer')) - 1) : 1, meets = b ? opt(b, 'meets') : 0, bits = (k: string, a: number) => V(k).reduce((q, v, i) => q | (v > 0.5 ? a << i : 0), 0), free = x.kind === 'free' && !held;
    return this.s!.add({ shape, kind: free ? 'free' : x.kind === 'area' ? 'area' : x.kind === 'walker' ? 'walker' : x.kind === 'still' ? 'still' : 'led', pos: x.was.pos, turn: x.was.turn, grip: F('grip', 0.6), bounce: F('bounce', 0), on, sees: meets === 1 ? on : meets === 2 ? 0x7fff & ~on : 0x7fff, ...(x.kind === 'free' ? { mass: x.mass, slows: F('slows', 0.1), tires: F('tires', 0.1), falls: F('falls', 1), speed: speed ?? V('speed'), spin: spin ?? (V('spin').map((d) => d * R) as V3), fast: opt(b!, 'fast') === 1, locks: bits('stay', 1) | bits('stiff', 8) } : { oneway: !!b && opt(b, 'pass') === 1, belt: V('belt') }) });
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
  private take(): Float32Array { const n = this.recs.length, f = new Float32Array((n + (this.arm ? 1 : 0)) * 7), s = this.s!.state; this.recs.forEach((x, i) => { if (x.gone) return; for (let k = 0; k < 7; k++) f[i * 7 + k] = s[x.b * WIDE + k]; if (x.walk) f.set(turnY(x.walk.face), i * 7 + 3); }); if (this.arm) f.set([...this.arm.at, ...this.seen_], n * 7); return f; }

  /** Goes on up to a moment, or until so many milliseconds are over. */
  go(t: number, most = Infinity): boolean {
    if (t <= this.till) return true; const begun = performance.now(); if (!this.s) { const s = borrow(this); if (!s) return false; this.start(s); }
    // Somebody else had the solver. The way up to where it was is the same as before, so nothing is written down on it.
    while (this.till < t || this.done_ < this.steps) { this.step(); if (performance.now() - begun > most) return this.till >= t; } return true;
  }
  private steps = 0; private clock = 0;
  private step() {
    const s = this.s!, again = this.done_ < this.steps, was = again ? (this.done_ ? this.clock : this.from) : this.till; let l = this.rest; const w0 = this.world, speed = Math.max(0, reader(mapOf(l)).f(w0, 'speed')), stands = speed < 0.02, t = was + (stands ? STEP : STEP / speed); this.clock = t; this.done_++; if (!again) this.steps++;
    if (this.play) this.play.before(l, t); if (this.alive.size || this.play) { l = this.now(t); this.world = worldIn(l, this.scene); } if (stands) { if (!again) this.note(t, this.frames.at(-1)!); return; }
    if (this.hangs) l = laid({ nodes: l }, this.read()).nodes!; const since = (t - this.from); let led = false; if (this.alive.size || this.play) this.tune(l); const many = this.recs.length;
    const go: number[] = []; this.recs.forEach((x, i) => {
      if (x.gone) return; const held = x.kind === 'free' && x.late > 0; if (held && since > x.late) { go.push(i); return; } if (!x.moves || !(held || x.kind === 'led' || x.kind === 'area')) return; const n = mapOf(l).get(x.id); if (!n || x.part) return; const at = standOf(worldOf(l, n)); x.before = x.was; if (at.pos.some((q, k) => Math.abs(q - x.was.pos[k]) > 1e-7) || at.turn.some((q, k) => Math.abs(q - x.was.turn[k]) > 1e-7)) { s.place(x.b, at.pos, at.turn, STEP); led = true; } else if (x.kind !== 'still') s.speed(x.b, NONE, NONE);
      if (x.bends || at.size.some((q, k) => Math.abs(q - x.size[k]) > 1e-4)) { const g = shapeOf(l, n); if (g && (g.key !== x.shape || at.size.some((q, k) => Math.abs(q - x.size[k]) > 1e-4))) { const k = this.form(l, n, x.how, at, held || x.kind === 'area', g); if (k >= 0) { s.reshape(x.b, k); x.shape = g.key; x.size = at.size; led = true; } } } x.was = at;
    });
    if (go.length) this.release(l, go); const r = reader(mapOf(l)); this.blow(l, since); for (const x of this.recs) if (x.walk && !x.gone) { this.walks(l, x); led = true; } if (this.links.length && this.alive.size) for (const { n, j } of this.links) if (this.alive.has(n)) { const m = mapOf(l).get(n); if (m && opt(m, 'motor') === 1) s.drive(j, opt(m, 'kind') === 2 ? r.f(m, 'turns') * R : r.f(m, 'runs'), r.f(m, 'power')); }
    const news = s.step(STEP, RATES[opt(this.world, 'rate')] / 60); if (this.arm) { this.follow(l, STEP); led = true; } void many; if (news.broke.length) this.links = this.links.filter((x) => !news.broke.includes(x.j)); let awake = led || go.length > 0; for (const x of this.recs) if (x.kind === 'free' && !x.gone && s.state[x.b * WIDE + 13]) { awake = true; break; }
    if (again) return; for (const h of news.hits) { const a = this.mine[h.a], b = this.mine[h.b]; if (this.play) { for (const e of [a, b]) if (h.hard > 0.15 && e !== undefined) { const q = this.struck.get(this.recs[e].id); this.struck.set(this.recs[e].id, { many: (q?.many ?? 0) + 1, hard: h.hard, t }); } } else if (h.hard > 0.15 && a !== undefined && b !== undefined && this.bumps.length < 2e5) this.bumps.push({ t, a, b, hard: h.hard, at: h.at }); }
    for (const [l_, by] of [[news.met, 1], [news.left, -1]] as const) for (const p of l_) for (const [x, y] of [p, [p[1], p[0]]]) { const i = this.mine[x]; if (i === undefined || this.recs[i].kind !== 'area' || this.recs[this.mine[y]]?.kind === 'still') continue; const q = this.inside.get(i) ?? []; if (this.play && q.length > 1) q.shift(); q.push({ t, many: Math.max(0, (q.at(-1)?.many ?? 0) + by) }); this.inside.set(i, q); }
    this.note(t, awake || this.calm < 2 ? this.take() : this.frames.at(-1)!); this.calm = awake ? 0 : this.calm + 1; if (this.driven || this.play) { /* Only the numbers. Where things stand, the nodes themselves have to say here. */ const { motion } = this.at(t); this.last = { moved: new Map(), motion, given: this.play?.given }; } this.play?.after(news, t);
  }
  private struck = new Map<string, Struck>();
  /** Whether a number that comes from here leads back into it. */
  private driven = false; feeds() { this.driven = true; }
  private note(t: number, f: Float32Array) { if (this.play) { this.times = [this.times.at(-1) ?? t, t]; this.frames = [this.frames.at(-1) ?? f, f]; this.memo = undefined; return; } if (f !== this.frames.at(-1)) this.bytes += f.byteLength + 64; this.times.push(t); this.frames.push(f); if (this.bytes > MOST) { const end = this.times.length - 1, keep = (_: unknown, i: number) => !(i & 1) || i === end; this.times = this.times.filter(keep); this.frames = this.frames.filter(keep); this.bytes = new Set(this.frames).size * (f.byteLength + 64); } }
  /** What was led by its keyframes until now flies on by itself. */
  private release(l: List, list: number[]) {
    const s = this.s!; for (const i of list) { const x = this.recs[i], n = mapOf(l).get(x.id)!; if (!n) continue; const a = x.before, b = x.was, moved = a && x.moves && !x.part; let speed: V3 | undefined, spin: V3 | undefined; if (moved) { const d = twist(a.turn, b.turn), own = reader(mapOf(l)), add = own.v(x.body!, 'speed'), more = own.v(x.body!, 'spin'); speed = b.pos.map((q, k) => (q - a.pos[k]) / STEP + add[k]) as V3; spin = d.map((q, k) => q / STEP + more[k] * R) as V3; }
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
  private read(): Falls { const f = this.take(); return { moved: this.told(f, f, 0, Infinity), motion: () => 0 }; }

  /* ---------- reading it ---------- */
  private find(t: number): number { const l = this.times; let lo = 0, hi = l.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (l[m] <= t) lo = m; else hi = m; } return lo; }
  private told(a: Float32Array, b: Float32Array, k: number, since: number, span = 0): Map<string, Moved> {
    const out = new Map<string, Moved>(), l = this.rest, seen = new Set<string>(); this.recs.forEach((x, i) => {
      if (x.gone || (x.kind !== 'free' && x.kind !== 'walker') || (x.kind === 'free' && (since === Infinity ? x.late > 0 : since <= this.lateOf(x)))) return; const o = i * 7; if (o + 7 > a.length) return; const at = [0, 1, 2].map((q) => a[o + q] + (b[o + q] - a[o + q]) * k) as V3, turn = between(a, b, o + 3, k);
      if (!x.part) { const n = mapOf(l).get(x.id); if (n) out.set(x.id, { pos: at, turn: degreesOf(...axesOf(turn)), scale: x.size, ...(span > 0 && { goes: [0, 1, 2].map((q) => (b[o + q] - a[o + q]) / span) as V3 }), ...(x.walk && x.walk.off > 0.05 && { air: true }) }); return; }
      if (seen.has(x.id)) return; seen.add(x.id); const g = shapeOf(l, mapOf(l).get(x.id)!); if (!g) return; const v = new Array<number>(g.mesh.v.length).fill(0); for (const j of this.of.get(x.id)!) { const y = this.recs[j], q = j * 7, [X, Y, Z] = axesOf(between(a, b, q + 3, k)), P = [0, 1, 2].map((e) => a[q + e] + (b[q + e] - a[q + e]) * k), { points, own } = y.part!; for (let e = 0; e < points.length; e++) { const u = own[e * 3], w = own[e * 3 + 1], z = own[e * 3 + 2], to = points[e] * 3; for (let c = 0; c < 3; c++) v[to + c] = P[c] + X[c] * u + Y[c] * w + Z[c] * z; } }
      const { shapes: _, weights: __, ...mesh } = g.mesh; void _; void __; out.set(x.id, { pos: [0, 0, 0], turn: [0, 0, 0], scale: [1, 1, 1], mesh: { ...mesh, v } });
    }); if (this.arm) { const o = a.length - 7, p = b.length - 7; if (a.length === b.length) { out.set(this.arm.cam, { pos: [0, 1, 2].map((q) => a[o + q] + (b[p + q] - a[o + q]) * k) as V3, turn: degreesOf(...axesOf(between(a, b, o + 3, k))), scale: [1, 1, 1] }); } } return out;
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
    if (this.play) { const q = this.struck.get(id); return what === 7 ? (q?.many ?? 0) : what === 5 ? (q?.hard ?? 0) : q ? t - q.t : 1000; } const mine = this.hits(id); let lo = 0, hi = mine.length; while (lo < hi) { const m = (lo + hi) >> 1; if (mine[m].t <= t) lo = m + 1; else hi = m; } if (what === 7) return lo; const last = mine[lo - 1]; return what === 5 ? (last?.hard ?? 0) : last ? t - last.t : 1000;
  }
  private kept = new Map<string, { n: number; l: Bump[] }>();
  /** Every hit that a thing got or gave, in order. */
  hits(id: string): Bump[] { const l = new Set(this.of.get(id) ?? []); let q = this.kept.get(id); if (!q) this.kept.set(id, (q = { n: 0, l: [] })); for (; q.n < this.bumps.length; q.n++) { const b = this.bumps[q.n]; if (l.has(b.a) || l.has(b.b)) q.l.push(b); } return q.l; }
  /** Moves a character for one step: as its script says, or as whoever plays or its sliders want it. */
  private walks(l: List, x: Rec) {
    const W = x.walk!, s = this.s!, n = mapOf(l).get(x.id), b = n && reader(mapOf(l)).at(n, 'body', 'walker3d'); if (!b) return; if (W.own) { W.own = false; return; } const r = reader(mapOf(l)), by = opt(b, 'by'), steer = by === 2 ? this.hunts(l, x, b, r) : this.play && by === 0 ? this.play.steer(x.id) : undefined, pull = -r.v(this.world, 'pull')[1];
    const want = wayOf(r, b, W, steer ?? { ahead: r.f(b, 'ahead'), aside: r.f(b, 'aside'), jump: r.f(b, 'jump') > 0.5, fast: r.f(b, 'fast') }, this.eyeWay(l), pull, STEP), got = s.walk(W.i, want, STEP); this.walked(x, got, r.f(b, 'push') * len([want[0], 0, want[2]]));
  }
  /* ---------- finding the way ---------- */
  private grounds = new Map<string, Ground | undefined>();
  /** Where someone of this size can walk, over everything that stands still. It is worked out when it is first needed, and again after something was taken away or came. */
  private ground(l: List, id: string): Ground | undefined {
    const n = mapOf(l).get(id)!, b = reader(mapOf(l)).at(n, 'body', 'walker3d'), g = shapeOf(l, n), m = worldOf(l, n), half = g ? boundsOf(cloudOf(g).x, [0, 3, 6].map((e) => Math.hypot(m[e], m[e + 1], m[e + 2])) as V3).half : ([0.3, 0.9, 0.3] as V3), steep = b ? reader(mapOf(l)).f(b, 'steep') : 45, wide = Math.max(0.05, Math.max(half[0], half[2])), feet = { high: half[1] * 2, wide: Math.round(wide * 20) / 20 || 0.05, climb: Math.max(0.1, half[1] * 0.3), steep }, key = JSON.stringify(feet); if (this.grounds.has(key)) return this.grounds.get(key);
    const p: number[] = [], t: number[] = []; for (const x of this.recs) { if (x.gone || x.kind !== 'still') continue; const o = mapOf(l).get(x.id), q = o && shapeOf(l, o); if (!q) continue; const c = cloudOf(q), M = worldOf(l, o), from = p.length / 3, flip = M[0] * (M[4] * M[8] - M[5] * M[7]) - M[1] * (M[3] * M[8] - M[5] * M[6]) + M[2] * (M[3] * M[7] - M[4] * M[6]) < 0; for (let i = 0; i < c.x.length; i += 3) for (let k = 0; k < 3; k++) p.push(M[k] * c.x[i] + M[3 + k] * c.x[i + 1] + M[6 + k] * c.x[i + 2] + M[9 + k]); const f = c.tris(); for (let i = 0; i < f.length; i += 3) t.push(from + f[i], from + f[i + (flip ? 2 : 1)], from + f[i + (flip ? 1 : 2)]); }
    const made = groundOf(p, t, feet); this.grounds.set(key, made); return made;
  }
  /** The corners from a thing to a place. */ way(id: string, to: V3): { l: V3[]; whole: boolean } | undefined { const l = this.rest, at = this.where(id)?.pos, g = at && this.ground(l, id); return g && at ? g.way(at, to) : undefined; } /** Somewhere that it could walk to. */ some(id: string, r: number): V3 | undefined { return this.ground(this.rest, id)?.some(r); }
  /** How one that goes after something wants to go now. */
  private hunts(l: List, x: Rec, b: ColourNode, r: ReturnType<typeof reader>): Steer {
    const W = x.walk!, still_: Steer = { ahead: 0, aside: 0, jump: false, fast: 0, to: [0, 0] }, n = r.at(b, 'after', 'object3d'); if (!n || n.off || (this.play && !this.one(n.id) && !mapOf(l).has(n.id))) return still_; const own = this.where(n.id), to = own ? own.pos : (Array.from(worldOf(l, n).slice(9, 12)) as V3), at = this.where(x.id)!.pos, flat = (p: V3) => Math.hypot(p[0] - at[0], p[2] - at[2]);
    if (flat(to) <= r.f(b, 'near') && Math.abs(to[1] - at[1]) < 2) { W.path = undefined; W.holds = 0; return still_; } if (len([to[0] - at[0], to[1] - at[1], to[2] - at[2]]) > r.f(b, 'sees')) { W.path = undefined; return still_; }
    if (!W.path || (W.holds = (W.holds ?? 0) - 1) <= 0) { W.path = this.ground(l, x.id)?.way(at, to).l ?? [to]; /* Not all of them in the same step. */ W.holds = 12 + (x.b % 7); } while (W.path.length > 1 && flat(W.path[0]) < 0.35) W.path.shift(); const c = W.path[0], d = flat(c); if (W.path.length === 1 && d < 0.1) return still_; return { ...still_, fast: r.f(b, 'fast'), to: [(c[0] - at[0]) / (d || 1), (c[2] - at[2]) / (d || 1)] };
  }
  private walked(x: Rec, got: Walked, push: number) { const W = x.walk!; W.v = got.speed; W.floor = got.floor; W.got = got; if (push > 0) for (const h of new Set(got.hits)) { const y = this.recs[this.mine[h]]; if (y?.kind !== 'free' || y.late > 0) continue; const S = this.s!.state, o = y.b * WIDE, d: V3 = [S[o] - got.pos[0], 0, S[o + 2] - got.pos[2]], m = len(d) || 1; this.s!.knock(y.b, d.map((q) => (q / m) * push * Math.min(4, y.mass) * 0.25) as V3, [S[o], S[o + 1], S[o + 2]]); } }
  /** The way the camera of the scene looks, in radians round. */
  private eyeWay(l: List): number { if (this.arm) return this.arm.yaw; const e = mapOf(l).get(bare(mapOf(l).get(this.scene)?.ins?.eye ?? '')); if (!e) return Math.PI; const m = worldOf(l, e); return Math.atan2(-m[6], -m[8]); }

  /* ---------- for games: anything can be changed while it runs ---------- */
  private one(id: string) { const i = this.of.get(id)?.[0], x = i === undefined ? undefined : this.recs[i]; return x?.gone ? undefined : x; }
  /** Whether it is moved by the solver and not by its sliders. */ own(id: string) { const x = this.one(id); return !!x && (x.kind === 'free' || x.kind === 'walker') && !(x.late > 0); }
  where(id: string): { pos: V3; turn: Q4 } | undefined { const x = this.one(id); if (!x) return undefined; const S = this.s!.state, o = x.b * WIDE; return { pos: [S[o], S[o + 1], S[o + 2]], turn: x.walk ? turnY(x.walk.face) : quat(S, o + 3) }; }
  put(id: string, pos: V3, turn: Q4) { const x = this.one(id); if (!x) return; if (x.walk) { const z = axesOf(turn)[2]; x.walk.face = Math.atan2(z[0], z[2]); turn = opt(x.body!, 'shape') === 2 ? turn : [0, 0, 0, 1]; } this.s!.place(x.b, pos, turn, 0); this.s!.wake(x.b); const S = this.s!.state, o = x.b * WIDE; S.set([...pos, ...turn], o); if (this.arm && this.arm.of === id) this.arm.fresh = true; }
  goes(id: string): { speed: V3; spin: V3 } { const x = this.one(id), S = this.s!.state; if (!x) return { speed: [0, 0, 0], spin: [0, 0, 0] }; if (x.walk) return { speed: x.walk.v, spin: [0, 0, 0] }; const o = x.b * WIDE + 7; return { speed: [S[o], S[o + 1], S[o + 2]], spin: [S[o + 3], S[o + 4], S[o + 5]] }; }
  send(id: string, speed: V3, spin: V3) { const x = this.one(id); if (!x) return; if (x.walk) { x.walk.v = speed; return; } this.s!.speed(x.b, speed, spin); this.s!.wake(x.b); this.s!.state.set([...speed, ...spin], x.b * WIDE + 7); }
  knock(id: string, by: V3, at?: V3, how: 'knock' | 'push' | 'twist' | 'whirl' = 'knock') { const x = this.one(id); if (!x) return; if (x.walk) { x.walk.v = x.walk.v.map((q, i) => q + by[i]) as V3; if (by[1] > 0) x.walk.floor = false; return; } if (x.kind !== 'free') return; this.s!.wake(x.b); if (how === 'twist' || how === 'whirl') this.s![how](x.b, by); else this.s![how](x.b, by, at ?? this.where(id)!.pos); }
  /** Moves a character with this speed, for a script that does so itself. */ walk(id: string, speed: V3): Walked | undefined { const x = this.one(id); if (!x?.walk) return undefined; const got = this.s!.walk(x.walk.i, speed, STEP); x.walk.own = true; this.walked(x, got, 0); this.s!.look(); return got; }
  walking(id: string) { return this.one(id)?.walk; }
  heavy(id: string) { return this.one(id)?.mass ?? 0; } kindOf(id: string) { return this.one(id)?.kind; }
  setOf(id: string, what: 'grip' | 'bounce' | 'falls' | 'slows' | 'tires' | 'on' | 'sees', v: number) { const x = this.one(id); if (x) this.s!.set(x.b, what, v); }
  /** What touches it now. */ touching(id: string): string[] { const x = this.one(id), out = new Set<string>(); if (x) for (const y of this.recs) if (!y.gone && y !== x && this.s!.touches(x.b, y.b)) out.add(y.id); if (x?.walk?.got) for (const h of x.walk.got.hits) { const n = this.nameAt(h); if (n && n !== id) out.add(n); } return [...out]; }
  ray(from: V3, to: V3, except?: string, sees = 0x7fff, areas = false) { const x = except ? this.one(except) : undefined, h = this.s!.ray(from, to.map((q, i) => q - from[i]) as V3, sees, x?.b ?? -1, areas), id = h && this.nameAt(h.body); return h && id ? { id, at: h.at, up: h.up } : undefined; }
  /** The thing a body of the solver belongs to. */ nameAt(b: number): string | undefined { const i = this.mine[b]; return i === undefined ? undefined : this.recs[i]?.id; }
  remove(id: string) { for (const i of this.of.get(id) ?? []) { const x = this.recs[i]; if (x.gone) continue; if (x.kind === 'still') this.grounds.clear(); this.links = this.links.filter((q) => { void q; return true; }); this.s!.drop(x.b); this.mine[x.b] = undefined as never; x.gone = true; } this.of.delete(id); this.struck.delete(id); this.inside.clear(); }
  /** Takes in things that were added to the nodes. */ join(l: List, ids: string[], speed?: V3, spin?: V3) { const all = new Set(ids), things = objectsOf(l, this.scene).filter((n) => all.has(n.id)); if (!things.length) return; const on = things.filter((n) => !this.of.has(n.id)); this.enter(l, this.plan(l, on), speed, spin); if (on.some((n) => this.one(n.id)?.kind === 'still')) this.grounds.clear(); this.s!.look(); const [a, b] = this.frames, f = this.take(); if (a && b) { const wide = (g: Float32Array) => { const h = f.slice(), had = g.length - (this.arm ? 7 : 0); h.set(g.subarray(0, had)); if (this.arm) h.set(g.subarray(g.length - 7), h.length - 7); return h; }; this.frames = [wide(a), wide(b)]; this.memo = undefined; } }
  /** Something is moved by a script from now on, and all that hangs on it with it. */
  touched(l: List, id: string) { for (const x of this.recs) { if (x.gone || x.moves || x.part || x.kind === 'free' || x.kind === 'walker') continue; const n = mapOf(l).get(x.id); if (!n || !behind(l, n).has(id)) continue; x.moves = true; if (x.kind !== 'still') continue; this.grounds.clear(); const i = this.recs.indexOf(x), shape = this.form(l, n, x.how, x.was, false); this.s!.drop(x.b); this.mine[x.b] = undefined as never; x.kind = 'led'; x.b = this.add(l, x, shape, false); this.mine[x.b] = i; this.s!.look(); } }
  /** The camera that follows something. */ get chase() { return this.arm; }
  has(id: string) { return this.of.has(id); } nameOf(rec: number) { return this.recs[rec]?.id; } heaviness(rec: number) { const x = this.recs[rec]; return x?.kind === 'free' ? x.mass : 0; }
}
const turnY = (a: number): Q4 => [0, Math.sin(a / 2), 0, Math.cos(a / 2)];
const quat = (f: ArrayLike<number>, o: number): Q4 => [f[o], f[o + 1], f[o + 2], f[o + 3]];
const between = (a: Float32Array, b: Float32Array, o: number, k: number): Q4 => { const s = a[o] * b[o] + a[o + 1] * b[o + 1] + a[o + 2] * b[o + 2] + a[o + 3] * b[o + 3] < 0 ? -1 : 1, q = [0, 1, 2, 3].map((i) => a[o + i] + (b[o + i] * s - a[o + i]) * k) as Q4, m = Math.hypot(...q) || 1; return q.map((x) => x / m) as Q4; };
/** From one turn to another, as an axis that is as long as the angle. */
const twist = (a: Q4, b: Q4): V3 => { const [x, y, z, w] = [-a[0], -a[1], -a[2], a[3]], q: Q4 = [b[3] * x + b[0] * w + b[1] * z - b[2] * y, b[3] * y - b[0] * z + b[1] * w + b[2] * x, b[3] * z + b[0] * y - b[1] * x + b[2] * w, b[3] * w - b[0] * x - b[1] * y - b[2] * z], s = q[3] < 0 ? -1 : 1, m = Math.hypot(q[0], q[1], q[2]), k = m < 1e-9 ? 2 : (2 * Math.atan2(m, q[3] * s)) / m; return [q[0] * k * s, q[1] * k * s, q[2] * k * s]; };
/** Air that is stirred: three waves in each direction that never line up. */
const stir = (p: V3, grain: number, t: number): V3 => [0, 1, 2].map((i) => { const a = p[(i + 1) % 3] * grain, b = p[(i + 2) % 3] * grain; return 0.5 * Math.sin(a + t * 1.7 + i * 2.1) + 0.32 * Math.sin(b * 1.9 - t * 2.3 + i) + 0.18 * Math.sin((a + b) * 3.1 + t * 3.7 + i * 4.2); }) as V3;
const NOTHING: Falls = { moved: new Map(), motion: () => 0 };

/** Writes into the nodes where things are now. What drew them before draws them there. */
export function laid<T extends { nodes?: ColourNode[] }>(x: T, f: Falls): T {
  if (f.also) x = { ...x, nodes: f.also(x.nodes!) }; if (!f.moved.size) return x; const l = x.nodes!, r = reader(mapOf(l)), boxed = l.some(isGroup), more: ColourNode[] = []; const nodes = l.map((n): ColourNode => {
    const m = f.moved.get(n.id); if (!m) return n; if (n.op === 'cam3d') { const { pos: _q, turn: _r, up: _u, aim: _a, arm: _m, ...ins } = n.ins ?? {}; void _q; void _r; void _u; void _a; void _m; const v = { ...n.v }; for (const [k, a] of [['pos', m.pos], ['turn', m.turn]] as const) (['x', 'y', 'z'] as const).forEach((c, i) => { const d = `s.cam3d.${k}.${c}`; v[d] = boxed ? undone(l, n.id, d, a[i]) : a[i]; }); for (const k of HUNG) delete v[k]; return { ...n, v, ins }; } const v = { ...n.v }, own = opt(n, 'kind') === 8, set = (k: string, a: V3) => (['x', 'y', 'z'] as const).forEach((c, i) => { const d = `s.object3d.${k}.${c}`; v[d] = boxed ? undone(l, n.id, d, a[i]) : a[i]; }), { pos: _p, turn: _t, up, aim, body: _b, ...ins } = n.ins ?? {}; void _p; void _t; void _b; let pos = m.pos;
    if (own) { if (m.mesh || up || aim || m.scale.some((q) => Math.abs(q - 1) > 1e-6)) { set('scale', m.scale); delete ins.scale; } if (m.mesh) { const id = `${n.id}~parts`; more.push({ id, kind: 'shade', op: 'mesh3d', from: [], v: {}, mesh: m.mesh, within: n.within }); ins.geo = `${id}:g`; } }
    else { let foot = footOf(l, n); if (m.scale.some((q) => Math.abs(q - 1) > 1e-5)) { const s = r.v(n, 'size').map((q, i) => q * Math.abs(m.scale[i])) as V3; set('size', s); delete ins.size; foot *= Math.abs(m.scale[1]); } pos = [pos[0], pos[1] - foot, pos[2]]; }
    set('pos', pos); set('turn', m.turn); m.goes?.forEach((q, i) => { v[SPEED[i]] = q; }); if (m.air) v['s.object3d.air'] = 1; for (const k of HUNG) delete v[k]; return { ...n, v, ins };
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
  const l = x.nodes ?? [], by = mapOf(l), ids = new Set<string>(), go = (id: string, skip = /^(stuff\d?)$/) => { if (ids.has(id)) return; const n = by.get(id); if (!n) return; ids.add(id); for (const [k, r] of Object.entries(n.ins ?? {})) if (!skip.test(k)) go(bare(r)); for (const b of n.bones ?? []) for (const q of [b.ik?.to, b.aim]) if (q) go(q); }; const s = by.get(scene)!; const seen = by.get(bare(s.ins?.eye ?? ''))?.ins?.arm ? /^(t\d+|fall|eye)$/ : /^(t\d+|fall)$/; for (const [k, r] of Object.entries(s.ins ?? {})) if (seen.test(k)) go(bare(r)); for (const n of l) if (isGroup(n)) ids.add(n.id);
  const mine = (o?: object) => Object.entries(o ?? {}).filter(([k]) => isNamed(k) && ids.has(partsOf(k)[0])), drives = mine(x.drives); return JSON.stringify([startOf(x), Object.entries(s.ins ?? {}).filter(([k]) => seen.test(k)), l.filter((n) => ids.has(n.id)).map((n) => [n.id, n.op, n.off ? 1 : 0, Object.entries(n.v).filter(([k]) => !LOOK.test(k)), Object.entries(n.ins ?? {}).filter(([k]) => !k.startsWith('stuff')), n.asset, word(n.mesh), word(n.bones), n.say, n.within, n.face?.knobs, n.when]), mine(x.keys), mine(x.fns), drives, drives.length ? [x.nums, x.drives, x.keys, x.fns] : 0]);
};
const scenesOf = (x: Layer): string[] => { const l = x.nodes ?? [], by = mapOf(l), body = (id: string) => { const n = by.get(id), b = n?.op === 'object3d' && !n.off && n.ins?.body ? by.get(bare(n.ins.body)) : undefined; return (b?.op === 'body3d' || b?.op === 'walker3d') && !b.off; }; return l.filter((n) => n.op === 'scene3d' && n.kind === 'shade' && !n.off && (armOf(l, n.id) || Object.entries(n.ins ?? {}).some(([k, r]) => /^t\d+$/.test(k) && body(bare(r))))).map((n) => n.id); };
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
export const ready = async (bytes?: BufferSource, paths?: BufferSource) => { await Promise.all([fetchSolver(bytes), (!bytes || paths) && fetchPaths(paths).catch((e) => console.warn(e))]); while (pool.length < 3) pool.push(await makeSolver()); drop.at = at; drop.mark = mark; drop.lay = laid; };

/** Milliseconds that one picture of the player may wait for physics, and those that are taken from idle moments. */
const LIVE = 14, SPARE = 6; let rests = 0, waits = 0, counting = 0, timer: ReturnType<typeof setTimeout> | undefined; const wanted = new Map<Run, number>(), idle = typeof document !== 'undefined';
const later = () => { timer ??= setTimeout(() => { timer = undefined; const [r, t] = wanted.entries().next().value ?? []; if (!r) return; if (r.go(t!, 24)) { wanted.delete(r); rests = 0; drop.round++; for (const f of [...drop.again]) f(); } later(); }, 0); };
/** Works ahead while nothing else is going on, so that jumping about in the film never waits. */
const ahead = (r: Run) => { if (!idle || waits) return; const end = endOf(r.raw, r.till), go = () => { waits = 0; if (kept.get(`${r.raw.id}/${r.scene}`) !== r || r.idle || wanted.size) return; if (!r.go(Math.min(end, r.till + 0.5), SPARE) || r.till < end - 0.01) ahead(r); }; waits = typeof requestIdleCallback === 'function' ? requestIdleCallback(go) : Number(setTimeout(go, 30)); };
function at(raw: object, t: number): Falls | undefined {
  if (busy) return busy.last ?? NOTHING; const game = games.get(raw); if (game) return game(t); const s = setOf(raw as Layer); turn++; let late = false;
  for (const r of s.runs) { r.used = turn; if (r.till >= t) continue; if (drop.exact) { r.go(t); wanted.delete(r); continue; } const now = performance.now(); if (now < rests || !r.go(t, LIVE)) { if (now >= rests) rests = performance.now() + 8; late = true; wanted.set(r, t); later(); } else ahead(r); }
  s.late = late; if (late) drop.round++; const tills = s.runs.map((r) => Math.min(t, r.till)).join(); if (s.all?.t === t && s.all.tills === tills) return s.all.f; const l = s.runs.map((r) => r.at(Math.min(t, r.till))), f: Falls = l.length === 1 ? l[0] : { moved: new Map(l.flatMap((x) => [...x.moved])), motion: (id, w) => { const i = s.runs.findIndex((r) => r.has(id)); return i < 0 ? 0 : l[i].motion(id, w); } }; s.all = { t, tills, f }; return f;
}
/** Layers that are being played, and what moved in them. */ export const games = new WeakMap<object, (t: number) => Falls>();
const mark = (raw: object) => (games.has(raw) || sets.get(raw)?.late ? ++counting : 0);

/* ---------- for those who want to know more ---------- */
export interface Knock { t: number; /** The two things. */ a: string; b: string; /** Metres a second. */ hard: number; at: V3; /** Kilograms of the lighter one that moves. */ mass: number }
/** Everything that bumped into something, up to a moment. */
export const knocks = (raw: Layer, t: number): Knock[] => { const was = drop.exact; drop.exact = true; try { at(raw, t); } finally { drop.exact = was; } return setOf(raw).runs.flatMap((r) => r.bumps.filter((b) => b.t <= t).map((b) => { const m = [r.heaviness(b.a), r.heaviness(b.b)].filter((x) => x > 0); return { t: b.t, a: r.nameOf(b.a), b: r.nameOf(b.b), hard: b.hard, at: b.at, mass: m.length ? Math.min(...m) : 1 }; })).sort((a, b) => a.t - b.t); };
/** Forgets everything, for tests. */
export const forget = () => { for (const r of kept.values()) give(r); kept.clear(); };
