/** The way to the solver in `core/world.cpp` (Jolt, as Godot ships it), compiled to WebAssembly. It knows nothing about nodes, films or games. Metres, seconds, kilograms, up is Y. */
export type V3 = [number, number, number]; export type Q4 = [number, number, number, number];
export type Kind = 'free' | 'still' | 'led' | 'area' | 'walker'; const KINDS: Kind[] = ['free', 'still', 'led', 'area', 'walker'];
export interface Body { shape: number; kind: Kind; pos: V3; turn: Q4; speed?: V3; /** Radians a second. */ spin?: V3; /** Kilograms. */ mass?: number; grip?: number; bounce?: number; /** How quickly it slows down by itself, and its spin. */ slows?: number; tires?: number; /** How much gravity it feels. */ falls?: number; /** Fifteen layers as bits: which it is on, and which it notices. */ on?: number; sees?: number;
  /** Looks ahead, so that it does not fly through thin walls. */ fast?: boolean; /** Can be jumped through from below. `up` is which side holds. */ oneway?: boolean; up?: V3; /** Never comes to rest by itself. */ restless?: boolean; upright?: boolean; /** Only moves in x and y and turns round z. */ flat?: boolean; /** Bits of what it may not do: along x, y, z, round x, y, z. */ locks?: number; /** Carries what lies on it along, as a conveyor belt does. */ belt?: V3 }
export type Joint = 'weld' | 'point' | 'hinge' | 'slider' | 'rope' | 'limb'; const JOINTS: Joint[] = ['weld', 'point', 'hinge', 'slider', 'rope', 'limb'];
export interface Link { kind: Joint; /** -1 is the world itself. */ a: number; b: number; at: V3; axis?: V3; /** Radians, metres, or of a limb how far it twists and how far it swings. `from` over `to` means no limits. */ from?: number; to?: number; /** Turns a second of the spring at its limits, and how damped it is. */ spring?: number; damped?: number; /** What a motor wants, and how strong it is. */ speed?: number; strength?: number; grip?: number; /** Newtons. 0 never breaks. */ breaks?: number; /** The other end of a rope. */ to2?: V3; collide?: boolean }
export interface Hit { a: number; b: number; /** Metres a second, straight on. */ hard: number; at: V3; /** From the first to the second. */ way: V3; /** How fast they slid along each other. */ slip: number }
export interface News { /** Touches that began with this step. */ hits: Hit[]; /** Pairs that touch now and did not before, and the other way round. */ met: [number, number][]; left: [number, number][]; /** Joints that broke. */ broke: number[] }
export interface Seen { body: number; share: number; at: V3; up: V3 }
export interface Walks { steep?: number; snap?: number; /** Radians. */ glance?: number; margin?: number; slides?: number; holds?: boolean; even?: boolean; blocked?: boolean; ceilings?: boolean; grounded?: boolean; /** On leaving a platform: takes its speed along, only upwards, or not at all. */ leaving?: 0 | 1 | 2; up?: V3; locks?: number }
export interface Walked { pos: V3; speed: V3; real: V3; floor: boolean; wall: boolean; ceiling: boolean; floorUp: V3; wallUp: V3; platform: V3; hits: number[] }
interface Core { memory: WebAssembly.Memory; [k: string]: unknown }
type Fn = (...a: number[]) => number;

let compiled: Promise<WebAssembly.Module> | undefined;
/** Fetches the solver once. `bytes` stands in for that where there is no page, as in tests and in workers that were handed it. */
export const fetchSolver = (bytes?: BufferSource) => (compiled ??= bytes ? WebAssembly.compile(bytes) : (async () => { const url = new URL('./world.wasm', import.meta.url).href, r = await fetch(url); if (!r.ok) throw new Error('The physics could not be loaded.'); return WebAssembly.compile(await r.arrayBuffer()); })().catch((e) => { compiled = undefined; throw e; }));
export const makeSolver = async (bytes?: BufferSource): Promise<Solver> => { const m = await fetchSolver(bytes); return new Solver(new WebAssembly.Instance(m, IMPORTS)); };
const IMPORTS = { env: { emscripten_notify_memory_growth: () => {} }, wasi_snapshot_preview1: { clock_time_get: () => 0 } };

/** Numbers of one body in `state`. */ export const WIDE = 14;
/** One world at a time lives in an instance. */
export class Solver {
  private c: Core; private io = 0; private out = 0; private room = 0; private f32!: Float32Array; private pairs = new Map<number, number>(); /** Place, turn, speed, spin and whether it is awake, for each body. */ state: Float32Array = new Float32Array(0); /** Bodies there are room for. */ many = 0;
  constructor(i: WebAssembly.Instance) { this.c = i.exports as unknown as Core; (this.c._initialize as Fn)(); this.io = this.call('table') >> 2; }
  private call(f: string, ...a: number[]): number { return (this.c[f] as Fn)(...a) as number; }
  /** The table, wherever memory is now. */
  private get t(): Float32Array { if (this.f32?.buffer !== this.c.memory.buffer) this.f32 = new Float32Array(this.c.memory.buffer); return this.f32; }
  private put(...n: number[]) { this.t.set(n, this.io); }
  private got(at: number, n: number): number[] { return Array.from(this.t.subarray(this.io + at, this.io + at + n)); }
  open(gravity: V3, bodies = 1024, contacts = 8192) { this.put(...gravity); this.call('open', bodies, contacts); this.pairs.clear(); this.many = bodies; if (this.room < bodies) { if (this.out) this.call('leave', this.out); this.out = this.call('room', bodies * WIDE * 4); this.room = bodies; } }
  close() { this.call('close'); this.pairs.clear(); }
  tune(gravity: V3, speeds = 10, places = 2, sleeps = true) { this.put(...gravity); this.call('tune', speeds, places, sleeps ? 1 : 0); }
  /** Half of each side. */ box(x: number, y: number, z: number) { return this.call('box', x, y, z); } ball(r: number) { return this.call('ball', r); } /** `half` is half the length between the two round ends. */ pill(half: number, r: number) { return this.call('pill', half, r); } tube(half: number, r: number) { return this.call('tube', half, r); }
  private lend<T>(l: { d: ArrayLike<number>; whole?: boolean }[], fn: (at: number[]) => T): T { const at = l.map((x) => this.call('room', Math.max(16, x.d.length * 4))); l.forEach((x, i) => (x.whole ? new Uint32Array(this.c.memory.buffer) : this.t).set(x.d, at[i] >> 2)); const r = fn(at); at.forEach((p) => this.call('leave', p)); return r; }
  /** The skin that would be stretched round these points. */ hull(points: ArrayLike<number>) { return this.lend([{ d: points }], ([p]) => this.call('hull', p, points.length / 3)); }
  /** Exactly these triangles. Only for what does not move freely. */ net(points: ArrayLike<number>, tris: ArrayLike<number>) { return this.lend([{ d: points }, { d: tris, whole: true }], ([p, t]) => this.call('net', p, points.length / 3, t, tris.length / 3)); }
  group(l: { shape: number; pos: V3; turn: Q4 }[]) { this.put(...l.flatMap((x) => [x.shape, ...x.pos, ...x.turn])); return this.call('group', l.length); }
  volume(shape: number) { return this.call('volume', shape); }
  add(b: Body): number {
    this.put(...b.pos, ...b.turn, ...(b.speed ?? [0, 0, 0]), ...(b.spin ?? [0, 0, 0]), b.grip ?? 1, b.bounce ?? 0, b.mass ?? 1, b.slows ?? 0.1, b.tires ?? 0.1, b.falls ?? 1, b.on ?? 1, b.sees ?? 1, ...(b.belt ?? [0, 0, 0]), ...(b.up ?? [0, 1, 0]));
    return this.call('add', b.shape, KINDS.indexOf(b.kind), (b.fast ? 1 : 0) | (b.oneway ? 2 : 0) | (b.restless ? 4 : 0) | (b.upright ? 8 : 0) | (b.flat ? 16 : 0), b.locks ?? 0);
  }
  drop(b: number) { this.call('drop', b); for (const k of this.pairs.keys()) if (Math.floor(k / 65536) === b || k % 65536 === b) this.pairs.delete(k); }
  place(b: number, pos: V3, turn: Q4, /** Takes this long to get there, and pushes what is in the way. */ time = 0) { this.put(...pos, ...turn); this.call('place', b, time); }
  speed(b: number, speed: V3, spin: V3) { this.put(...speed, ...spin); this.call('speed', b); }
  /** A knock at a place, in newton seconds. */ knock(b: number, by: V3, at: V3) { this.put(...by, ...at); this.call('push', b, 0); }
  /** A push that lasts until the next step, in newtons. */ push(b: number, by: V3, at: V3) { this.put(...by, ...at); this.call('push', b, 1); } twist(b: number, by: V3) { this.put(...by); this.call('push', b, 2); } whirl(b: number, by: V3) { this.put(...by); this.call('push', b, 3); }
  wake(b: number, on = true) { this.call('wake', b, on ? 1 : 0); }
  set(b: number, what: 'grip' | 'bounce' | 'falls' | 'slows' | 'tires' | 'on' | 'sees', v: number) { this.call('set', b, ['grip', 'bounce', 'falls', 'slows', 'tires', 'on', 'sees'].indexOf(what), v); }
  reshape(b: number, shape: number) { this.call('reshape', b, shape); }
  /** Lets it float in what lies below a plane. `lift` 1 just holds it, more lets it rise. */ floats(b: number, at: V3, up: V3, flow: V3, lift: number, drag: number, spin: number, dt: number) { this.put(...at, ...up, ...flow); return !!this.call('floats', b, lift, drag, spin, dt); }
  under(b: number, at: V3, up: V3 = [0, 1, 0]) { this.put(...at, ...up); return this.call('under', b); }
  join(l: Link): number { const free = l.from === undefined || l.to === undefined; this.put(...l.at, ...(l.axis ?? [0, 1, 0]), free ? 1 : l.from!, free ? 0 : l.to!, l.spring ?? 0, l.damped ?? 0.5, l.speed ?? 0, l.strength ?? 0, l.grip ?? 0, l.breaks ?? 0, ...(l.to2 ?? l.at)); return this.call('join', JOINTS.indexOf(l.kind), l.a, l.b, l.collide ? 1 : 0); }
  part(j: number) { this.call('part', j); } drive(j: number, speed: number, strength: number) { this.call('drive', j, speed, strength); }
  step(dt: number, times = 1): News {
    const n = this.call('step', dt, times), broke = n ? this.got(0, n) : [], told = this.call('told'), at = this.call('newsAt') >> 2, t = this.t, hits: Hit[] = [], before = new Map<number, number>(), key = (a: number, b: number) => (a < b ? a * 65536 + b : b * 65536 + a);
    for (let i = 0; i < told; i++) { const o = at + i * 12, a = t[o + 1], b = t[o + 2], k = key(a, b), c = this.pairs.get(k) ?? 0; if (!before.has(k)) before.set(k, c); if (t[o] === 0) { this.pairs.set(k, c + 1); hits.push({ a, b, hard: t[o + 3], at: [t[o + 4], t[o + 5], t[o + 6]], way: [t[o + 7], t[o + 8], t[o + 9]], slip: t[o + 10] }); } else if (c > 1) this.pairs.set(k, c - 1); else this.pairs.delete(k); }
    const met: [number, number][] = [], left: [number, number][] = []; for (const [k, was] of before) { const now = this.pairs.has(k); if (now && !was) met.push([Math.floor(k / 65536), k % 65536]); else if (!now && was) left.push([Math.floor(k / 65536), k % 65536]); }
    this.look(); return { hits, met, left, broke };
  }
  /** Reads where everything is. */
  look() { const n = this.call('read', this.out); this.state = this.t.subarray(this.out >> 2, (this.out >> 2) + n * WIDE); return this.state; }
  touches(a: number, b: number) { return this.pairs.has(a < b ? a * 65536 + b : b * 65536 + a); }
  ray(from: V3, way: V3, sees = 0x7fff, except = -1, areas = false): Seen | undefined { this.put(...from, ...way); const body = this.call('ray', sees, except, areas ? 1 : 0); if (body < 0) return undefined; const g = this.got(0, 7); return { body, share: g[0], at: [g[1], g[2], g[3]], up: [g[4], g[5], g[6]] }; }
  cast(shape: number, from: V3, turn: Q4, way: V3, sees = 0x7fff, except = -1): Seen | undefined { this.put(...from, ...turn, ...way); const body = this.call('cast', shape, sees, except); if (body < 0) return undefined; const g = this.got(0, 7); return { body, share: g[0], at: [g[1], g[2], g[3]], up: [g[4], g[5], g[6]] }; }
  touching(shape: number, pos: V3, turn: Q4 = [0, 0, 0, 1], sees = 0x7fff, except = -1, areas = true): number[] { this.put(...pos, ...turn); return this.got(0, this.call('touching', shape, sees, except, areas ? 1 : 0)); }
  walker(b: number, w: Walks = {}) { const i = this.call('walker', b); this.walks(i, w); return i; }
  walks(i: number, w: Walks) { this.put(w.steep ?? Math.PI / 4, w.snap ?? 0.1, w.glance ?? Math.PI / 12, w.margin ?? 0.001, w.slides ?? 6, w.holds === false ? 0 : 1, w.even ? 1 : 0, w.blocked === false ? 0 : 1, w.ceilings === false ? 0 : 1, w.grounded === false ? 0 : 1, w.leaving ?? 0, ...(w.up ?? [0, 1, 0]), w.locks ?? 0); this.call('walks', i); }
  /** Moves a character with this speed for one step, as `move_and_slide` does in Godot. */
  walk(i: number, speed: V3, dt: number): Walked { this.put(...speed); this.call('walk', i, dt); const g = this.got(0, 40), v = (n: number) => g.slice(n, n + 3) as V3; return { pos: v(0), speed: v(3), real: v(6), floor: !!g[9], wall: !!g[10], ceiling: !!g[11], floorUp: v(12), wallUp: v(15), platform: v(18), hits: g.slice(22, 22 + g[21]) }; }
  /** The world as it is, to go on from later. */
  save(): { d: Uint8Array; pairs: [number, number][] } { const n = this.call('save'), at = this.call('saved'); return { d: new Uint8Array(this.c.memory.buffer).slice(at, at + n), pairs: [...this.pairs] }; }
  load(s: { d: Uint8Array; pairs: [number, number][] }) { const at = this.call('space', s.d.length); new Uint8Array(this.c.memory.buffer).set(s.d, at); this.pairs = new Map(s.pairs); if (!this.call('load')) throw new Error('This state belongs to another world.'); this.look(); }
}
