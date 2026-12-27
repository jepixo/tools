import { CORE } from './core/core';
import { dents, posed, THINGS, type Force, type Shape, type Thing, type V3 } from './things';
import { sheet, untouched, type Mesh, type Piece } from './mesh';

/** Cloth, worked out on the processor. Every sheet is a net of points whose threads run along and across it, as in woven cloth.
 *  A step is cut into many small ones, and each small one pulls every thread right once (XPBD with small steps, Macklin and others 2016 and 2019).
 *  What happens in the small steps is in `core/cloth.c`. Here is what happens once a step: which threads there are, what holds them, the wind, and tears. */
export interface Fabric {
  /** Kilograms a square metre. */ weight: number;
  /** How far it gives along and across before it is taut, as a share. */ give: number;
  /** How hard it is to stretch up to there, in newtons a metre. */ pull: number;
  /** How hard it is to pull aslant, as a share of that. */ slant: number;
  /** How hard it is to bend, in newton metres. */ stiff: number;
  /** Seconds until bending comes to rest. */ calm: number;
  /** Metres. */ thick: number;
  /** Friction. */ rough: number;
  /** How much longer than it is a thread gets before it breaks, as a share. 0 never. */ tear: number;
  /** How different the threads are, from 0 to 1. */ uneven: number;
}
export const PLAIN: Fabric = { weight: 0.15, give: 0.02, pull: 2000, slant: 0.12, stiff: 1e-5, calm: 0.02, thick: 0.004, rough: 0.4, tear: 0, uneven: 0.3 };
/** What holds a sheet: a part of its edge, or everything inside of a shape, which then takes it along. */
export interface Pin { how: 'edge' | 'corners' | 'points' | 'middle'; side: number; /** How many points. */ many: number; /** How far around each point it holds, in metres. */ wide: number; /** Moves away from where it began, in metres and degrees round the middle of what it holds. */ move: V3; turn: V3; /** Pulls what it holds together along the edge, 1 leaves it as wide as it is. */ gather: number; shape?: Shape; /** Whether it holds now. */ on: boolean; /** 1 does not give at all. */ firm: number }
/** Two edges that are sewn together. */
export interface Seam { a: number; aSide: number; b: number; bSide: number; flip: boolean; /** Only this part of both edges, from 0 to 1. */ part?: [number, number]; /** Metres a second. */ speed: number; /** Newtons a metre at which the thread breaks. 0 never. */ tear: number; on: boolean }
export interface Solid { shape: Thing; rough: number }
/** A body made of a mesh, as it stands at the end of a step. Points and the way out at each, three numbers a point. */
export interface Skinned { x: Float32Array; n: Float32Array; /** The points that count. */ firm: Uint32Array; rough: number }
export interface Cut { shape: Shape; on: boolean }
/** A finger that holds on to a point of the cloth and pulls it somewhere. */
export interface Hand { id: number; /** The point, and how far around it the grip reaches in metres. */ i: number; wide: number; to: V3 }
export interface Scene {
  pieces: { piece: Piece; fabric: Fabric; pins: Pin[] }[]; seams: Seam[]; solids: Solid[]; bodies?: Skinned[]; cuts: Cut[]; forces: Force[]; hands?: Hand[];
  gravity: number; /** How much the air holds on to it. */ air: number; /** Air that is blown into each piece and pushes out through its front, in newtons on a square metre. */ puff?: number[]; floor: boolean; floorRough: number; /** Whether it feels itself. */ self: boolean; /** Small steps in one step. */ fine: number; seed: number; /** How long a step is, as a share of a sixtieth of a second. */ pace?: number;
}
/** Steps a second. */
export const RATE = 60;
const HEAVY = 1.225, LEAN = 10, /** How far what lies on something counts as from a pin. */ LIES = 1, FAR = 8, CELLS = 150000, TOUCH = 14, ROWS = 16, /** Things it can lie on. */ MOST = 24, /** How much of the strength is left where it is torn already. */ ONWARD = 0.45, /** How strong rolls of air are, as a share of the wind. */ ROLL = 1.4;

/** What `core/cloth.c` has in its Net, in the same order. */
const NUMBERS = ['n', 'count', 'threads', 'straight', 'bends', 'longs', 'sewn', 'touches', 'room', 'solids', 'fine', 'self', 'floor', 'looks'] as const, REALS = ['h', 'gravity', 'drag', 'slow', 'cap', 'spacing', 'thick', 'margin', 'floorRough', 'rough', 'fold', 'coat'] as const;
const LISTS = ['x', 'p', 'v', 'wind', 'air', 'from', 'mid', 'seen', 'w', 'uv', 'of', 'mate', 'quads', 'ta', 'tb', 'tl', 'ti', 'tm', 'pulled', 'ba', 'bm', 'bb', 'bi', 'bt', 'la', 'lb', 'll', 'sa', 'sb', 'sg', 'ss', 'sp', 'c4', 'cs', 'o4', 'os', 'cell', 'list', 'key', 'flat', 'cells', 'shapes', 'stale', 'back', 'ofPoint', 'ofQuad', 'where', 'low', 'high', 'way', 'wide', 'busy', 'patches', 'whole', 'from2', 'to2', 'ws', 'close', 'lain', 'wall', 'out', 'go', 'walls'] as const;
const WHOLE = new Set(['of', 'mate', 'quads', 'ta', 'tb', 'ba', 'bm', 'bb', 'la', 'lb', 'sa', 'sb', 'c4', 'o4', 'cell', 'list', 'key', 'ofPoint', 'ofQuad', 'where', 'busy', 'close']);
type Name = (typeof NUMBERS)[number] | (typeof REALS)[number] | (typeof LISTS)[number];
let code: WebAssembly.Module | undefined; export const core = () => (code ??= new WebAssembly.Module(Uint8Array.from(atob(CORE), (c) => c.charCodeAt(0))));
/** Compiles the core ahead, so that nothing has to wait for it later. */
export const warm = async () => { code ??= await WebAssembly.compile(Uint8Array.from(atob(CORE), (c) => c.charCodeAt(0))); };

export class Solver {
  readonly m: Mesh; steps = 0; time = 0;
  /** Places now and speeds. Four numbers a point, the last one is always 0. */ readonly x: Float32Array; readonly v: Float32Array;
  /** How taut it is at each point, from 0 to 1 where it tears, or where it is a fifth too long. */ readonly taut: Float32Array;
  private mem: WebAssembly.Memory; private run: () => void; private top: number; private I!: Int32Array; private F!: Float32Array; private net: number; private lists: number;
  private p: Float32Array; private wind: Float32Array; private air: Float32Array; private from: Float32Array; private seen: Float32Array; /** One over the mass. 0 is held. */ private w: Float32Array; /** The same for pulling threads right. */ private ws: Float32Array; private free: Float32Array; private mate: Int32Array; private quads: Int32Array; private of: Int32Array; private uv: Float32Array;
  private ta!: Int32Array; private tb!: Int32Array; private tl!: Float32Array; private ti!: Float32Array; /** How much too long each thread is, as a share. */ private pulled!: Float32Array; private tk!: Float32Array; private ts!: Float32Array; private straight = 0; private across = 0; private ba!: Int32Array; private bm!: Int32Array; private bb!: Int32Array; private bi!: Float32Array; private bk!: Float32Array; private bt!: Float32Array; private bc!: Float32Array;
  private sa!: Int32Array; private sb!: Int32Array; private sg!: Float32Array; private ss!: Float32Array; private sp!: Float32Array; private seamOf: number[] = [];
  private threadAt = 0; private held = new Map<string, { i: number; at: V3 }[]>(); private last: Thing[] = []; private built = -1; private spacing: number; /** Points along the longest side. A pull goes from point to point, so fine cloth needs more small steps to be as firm. */ private long_: number;

  constructor(s: Scene) {
    const m = (this.m = sheet(s.pieces.map((q) => q.piece), s.seed)), R = m.room + 2, Q = m.roomQ; this.spacing = Math.min(...m.gap); this.long_ = Math.max(...m.size.map((q, i) => Math.max(...q) / m.gap[i])); this.free = new Float32Array(R); this.taut = new Float32Array(R);
    const need = 65536 + R * (16 * 8 + 8 * 4 + 40 * 8 + 20 * 3 + 12 * 4 + 80 + TOUCH * 40 + MOST * 4) + Q * (16 * 2 + 4 * 8 + 32) + CELLS * 4 + 65536 * 4; this.mem = new WebAssembly.Memory({ initial: Math.ceil(need / 65536) }); const { run, at, __heap_base: base } = new WebAssembly.Instance(core(), { env: { memory: this.mem } }).exports as unknown as { run: () => void; at: () => number; __heap_base: WebAssembly.Global };
    this.run = run; this.net = at() / 4; this.top = Math.ceil((base.value as number) / 16) * 16; this.I = new Int32Array(this.mem.buffer); this.F = new Float32Array(this.mem.buffer); this.lists = this.net + NUMBERS.length + REALS.length;
    const four = (name: Name) => this.list(name, R * 4) as Float32Array; this.x = four('x'); this.p = four('p'); this.v = four('v'); this.wind = four('wind'); this.air = four('air'); this.from = four('from'); this.list('mid', Math.max(R, Q) * 4); this.seen = four('seen'); this.w = this.list('w', R) as Float32Array; this.ws = this.list('ws', R) as Float32Array; this.uv = this.list('uv', R * 2) as Float32Array; this.of = this.list('of', R) as Int32Array; this.mate = this.list('mate', R) as Int32Array; this.quads = this.list('quads', Q * 4) as Int32Array;
    this.list('c4', R * TOUCH * 4); this.list('cs', R * TOUCH); this.list('o4', R * TOUCH * 4); this.list('os', R * TOUCH); this.list('cell', CELLS + 1); this.list('list', Q); this.list('key', Q); this.list('flat', Q * 8); this.list('shapes', MOST * (4 + ROWS * 65)); this.list('close', MOST * (R + 1)); this.lain = this.list('lain', R) as Float32Array; this.wall = four('wall'); this.out = four('out'); this.go = four('go'); this.set({ room: R * TOUCH, cells: CELLS, spacing: this.spacing, coat: m.thick, /* Points have to be this thick to leave no gap between them that another fold fits through. */ thick: Math.max(m.thick, this.spacing * 0.38), rough: 0.5, fold: Math.min(this.spacing * 1.2, Math.max(this.spacing * 0.8, m.thick * 2)), stale: 1 });
    for (let i = 0; i < m.n; i++) for (let k = 0; k < 3; k++) this.x[i * 4 + k] = m.x[i * 3 + k]; this.p.set(this.x); this.sew(s); this.threadAt = this.top; this.thread(s);
  }
  private place(name: Name) { const a = NUMBERS.indexOf(name as 'n'), b = REALS.indexOf(name as 'h'); return a >= 0 ? this.net + a : b >= 0 ? this.net + NUMBERS.length + b : this.lists + LISTS.indexOf(name as 'x'); }
  private set(v: Partial<Record<Name, number>>) { for (const [k, x] of Object.entries(v)) (REALS.includes(k as 'h') ? this.F : this.I)[this.place(k as Name)] = x; }
  /** Room for a list in the memory of the core. */
  private list(name: Name, n: number): Float32Array | Int32Array { const at = this.top; this.top = Math.ceil((at + Math.max(4, n) * 4) / 16) * 16; if (this.top > this.mem.buffer.byteLength) throw new Error('No room for this cloth'); this.I[this.place(name)] = at; return WHOLE.has(name) ? new Int32Array(this.mem.buffer, at, n) : new Float32Array(this.mem.buffer, at, n); }
  /** Numbers about the last step, to look into it. */
  get said() { return { looks: this.I[this.place('looks')], touches: this.I[this.place('touches')] }; }

  /** Works out threads, bends and weights from the squares that are there. */
  private thread(s: Scene) {
    const m = this.m, { n, nb, uv, of, room } = m, q = m.quads, fab = s.pieces.map((x) => x.fabric), mass = new Float32Array(n), was = new Map<number, number>(); if (this.built >= 0) for (let i = 0; i < this.straight; i++) if (this.pulled[i] > 0) was.set(this.ta[i] * room + this.tb[i], this.pulled[i]);
    this.top = this.threadAt; this.quads.set(q.subarray(0, m.count * 4)); this.uv.set(uv.subarray(0, n * 2)); for (let i = 0; i < n; i++) this.of[i] = of[i];
    for (let i = 0; i < m.count * 4; i += 4) { const a = q[i], c = q[i + 2], area = Math.abs((uv[c * 2] - uv[a * 2]) * (uv[c * 2 + 1] - uv[a * 2 + 1])); for (let k = 0; k < 4; k++) mass[q[i + k]] += (area * fab[of[a]].weight) / 4; } for (let i = 0; i < n; i++) this.free[i] = mass[i] > 0 ? 1 / mass[i] : 0;
    // Four threads that stand together in the list share no point, because the core works on four at once. A thread from nowhere to nowhere fills the gaps.
    const A: number[] = [], B: number[] = [], had = new Set<number>(); let set: [number, number][] = []; const flush = () => { let l = set; set = []; while (l.length) { const now: [number, number][] = [], on = new Set<number>(), later: [number, number][] = []; for (const t of l) { if (now.length < 4 && !on.has(t[0]) && !on.has(t[1])) { now.push(t); on.add(t[0]); on.add(t[1]); } else later.push(t); if (now.length === 4 && later.length > 12) { later.push(...l.slice(l.indexOf(t) + 1)); break; } } while (now.length < 4) now.push([room, room + 1]); for (const [a, b] of now) { A.push(a); B.push(b); } l = later; } }, add = (a: number, b: number) => { const k = a < b ? a * room + b : b * room + a; if (had.has(k)) return; had.add(k); set.push([a, b]); };
    // Row by row from the top to the bottom, so that what hangs is pulled right from where it hangs.
    const row = (i: number) => m.at[q[i * 4] * 2 + 1], col = (i: number) => m.at[q[i * 4] * 2], order = Array.from({ length: m.count }, (_, i) => i).sort((a, b) => of[q[a * 4]] - of[q[b * 4]] || row(b) - row(a) || col(a) - col(b)), rows: number[][] = []; order.forEach((i, k) => { const l = order[k - 1]; if (l === undefined || row(l) !== row(i) || of[q[l * 4]] !== of[q[i * 4]]) rows.push([]); rows[rows.length - 1].push(i); });
    for (const r of rows) { for (const i of r) add(q[i * 4 + 3], q[i * 4]); for (const i of r) add(q[i * 4 + 2], q[i * 4 + 1]); flush(); } this.across = A.length;
    // And column by column, for what hangs on a side.
    const cols = new Map<number, number[]>(); for (const i of order) { const k = of[q[i * 4]] * 65536 + col(i), l = cols.get(k); if (l) l.push(i); else cols.set(k, [i]); } for (const [, r] of [...cols].sort((a, b) => a[0] - b[0])) { for (const i of r) { add(q[i * 4 + 3], q[i * 4 + 2]); add(q[i * 4], q[i * 4 + 1]); } flush(); } this.straight = A.length;
    for (const r of rows) { for (const i of r) add(q[i * 4], q[i * 4 + 2]); flush(); for (const i of r) add(q[i * 4 + 1], q[i * 4 + 3]); flush(); }
    const t = A.length, real = (name: Name, k: number) => this.list(name, k) as Float32Array, whole = (name: Name, k: number) => this.list(name, k) as Int32Array; this.ta = whole('ta', t); this.tb = whole('tb', t); this.ta.set(A); this.tb.set(B); this.tl = real('tl', t); this.ti = real('ti', t); const tm = real('tm', t); this.pulled = real('pulled', t); this.pulled.fill(0); this.tk = new Float32Array(t); this.ts = new Float32Array(t).fill(Infinity); this.tl.fill(1); tm.fill(1);
    for (let i = 0; i < t; i++) {
      const a = A[i], b = B[i]; if (a >= room) continue; const f = fab[of[a]], dx = uv[a * 2] - uv[b * 2], dy = uv[a * 2 + 1] - uv[b * 2 + 1], l = Math.sqrt(dx * dx + dy * dy), side = i < this.straight; this.tl[i] = l; this.tk[i] = 1 / Math.max(1e-3, side ? f.pull : f.pull * f.slant * 0.5); tm[i] = l * (1 + (side ? f.give : Math.max(f.give, 0.06 + 0.25 * (1 - f.slant)))); this.pulled[i] = was.get(a * room + b) ?? 0;
      // Each thread has its own strength, so tears run crooked.
      if (f.tear > 0 && side) this.ts[i] = f.tear * (1 - f.uneven * (m.lot[a] + m.lot[b]) * 0.5);
    }
    const L: number[][] = [], C: number[][] = [];
    for (let i = 0; i < n; i++) for (const [back, on] of [[0, 1], [2, 3]]) {
      const a = nb[i * 4 + back], b = nb[i * 4 + on]; if (a >= 0 && b >= 0) C.push([a, i, b]);
      // Long threads go eight and thirty-two points far. They start at every point, or lines would show where they end.
      for (const far of [FAR, FAR * 4]) { let e = i, k = 0; while (k < far && nb[e * 4 + on] >= 0) { e = nb[e * 4 + on]; k++; } if (k > far / 4) L.push([i, e, k]); }
    }
    const line = (c: number[]) => (m.at[c[1] * 2 + 1] !== m.at[c[0] * 2 + 1] ? 3 : m.at[c[1] * 2] % 3); C.sort((a, b) => of[a[1]] - of[b[1]] || m.at[b[1] * 2 + 1] - m.at[a[1] * 2 + 1] || line(a) - line(b) || m.at[a[1] * 2] - m.at[b[1] * 2]); L.sort((a, b) => b[2] - a[2]);
    whole('la', L.length).set(L.map((x) => x[0])); whole('lb', L.length).set(L.map((x) => x[1])); real('ll', L.length).set(L.map(([a, b]) => { const dx = uv[a * 2] - uv[b * 2], dy = uv[a * 2 + 1] - uv[b * 2 + 1]; return Math.sqrt(dx * dx + dy * dy) * (1 + fab[of[a]].give + 0.03); }));
    // Patches of eight by eight squares, to find out quickly where nothing can touch.
    const ids = new Map<string, number>(), where: number[] = [], patch = (i: number) => { const a = m.at[i * 2] >> 3, b = m.at[i * 2 + 1] >> 3, k = `${of[i]}/${a}/${b}`; let p = ids.get(k); if (p === undefined) { ids.set(k, (p = ids.size)); where.push(a, b, of[i], 0); } return p; }, op = whole('ofPoint', n), oq = whole('ofQuad', m.count); for (let i = 0; i < n; i++) op[i] = patch(i); for (let i = 0; i < m.count; i++) oq[i] = patch(q[i * 4]); const P = ids.size; whole('where', P * 4).set(where); real('low', P * 4); real('high', P * 4); real('way', P * 4); real('from2', P * 4); real('to2', P * 4); real('wide', P); whole('busy', P); this.set({ patches: P, whole: untouched(m) ? 1 : 0 });
    const c = C.length; this.ba = whole('ba', c); this.bm = whole('bm', c); this.bb = whole('bb', c); this.bi = real('bi', c); this.bt = real('bt', c); this.bk = new Float32Array(c); this.bc = new Float32Array(c); C.forEach(([a, i, b], k) => { const f = fab[of[i]], g = m.gap[of[i]]; this.ba[k] = a; this.bm[k] = i; this.bb[k] = b; this.bk[k] = (g * g) / Math.max(1e-9, f.stiff); this.bc[k] = f.calm; });
    this.mate.fill(-1); for (let i = 0; i < this.seamOf.length; i++) { this.mate[this.sa[i]] = this.sb[i]; this.mate[this.sb[i]] = this.sa[i]; } this.set({ n, count: m.count, threads: t, straight: this.straight, bends: c, longs: L.length, stale: 1 }); this.built = m.version;
  }
  /** Which points of two edges belong together. */
  private sew(s: Scene) {
    const l: { a: number; b: number; k: number }[] = []; s.seams.forEach((k, seam) => { const a = this.m.edge(k.a, k.aSide), b = this.m.edge(k.b, k.bSide); if (!a.length || !b.length) return; if (k.flip) b.reverse(); if (k.part) for (const e of [a, b]) { const n = e.length - 1, [u, v] = k.part; e.splice(0, e.length, ...e.slice(Math.round(u * n), Math.round(v * n) + 1)); } const long = a.length >= b.length ? a : b, short = long === a ? b : a; long.forEach((i, q) => { const j = short[Math.round((q / Math.max(1, long.length - 1)) * (short.length - 1))]; if (i !== j) l.push({ a: i, b: j, k: seam }); }); });
    this.sa = this.list('sa', l.length) as Int32Array; this.sb = this.list('sb', l.length) as Int32Array; this.sg = this.list('sg', l.length) as Float32Array; this.ss = this.list('ss', l.length) as Float32Array; this.sp = this.list('sp', l.length) as Float32Array; l.forEach((q, i) => { this.sa[i] = q.a; this.sb[i] = q.b; this.sg[i] = this.way(q.a, q.b); }); this.seamOf = l.map((q) => q.k); this.set({ sewn: l.length });
  }
  private way(i: number, j: number) { const { x } = this, a = x[i * 4] - x[j * 4], b = x[i * 4 + 1] - x[j * 4 + 1], c = x[i * 4 + 2] - x[j * 4 + 2]; return Math.sqrt(a * a + b * b + c * c); }
  /** Points that a seam holds together. */
  sewn(): [number, number][] { return this.seamOf.flatMap((_, i) => (this.sg[i] === 0 ? [[this.sa[i], this.sb[i]] as [number, number]] : [])); }

  /** What the pins hold, and where they want it. */
  private pin(s: Scene) {
    const { m, x, w } = this; for (let i = 0; i < m.n; i++) w[i] = this.free[i];
    s.pieces.forEach(({ pins }, k) => pins.forEach((pin, j) => {
      const key = `${k}/${j}`; if (!pin.on) { this.held.delete(key); return; } let l = this.held.get(key); const here = (i: number): V3 => [x[i * 4], x[i * 4 + 1], x[i * 4 + 2]];
      if (!l) {
        if (pin.shape) { const to = posed(pin.shape); l = []; for (let i = 0; i < m.n; i++) if (m.of[i] === k && dents(pin.shape, to, here(i)).d < m.thick) l.push({ i, at: to.into(here(i)) }); }
        else { const all = [0, 1, 2, 3], e = pin.how === 'middle' ? m.middle(k) : pin.how === 'corners' ? (pin.side > 3 ? all : [pin.side]).flatMap((q) => m.corners(k, q)) : (pin.side > 3 ? all : [pin.side]).flatMap((q) => m.edge(k, q)), many = Math.max(1, Math.round(pin.many)), got = pin.how === 'points' ? Array.from({ length: many }, (_, q) => e[many < 2 ? e.length >> 1 : Math.round((q / (many - 1)) * (e.length - 1))]) : e; const near = pin.how === 'edge' || !(pin.wide > 0) ? got : got.flatMap((c) => { const o: number[] = []; for (let i = 0; i < m.n; i++) { const du = m.uv[i * 2] - m.uv[c * 2], dv = m.uv[i * 2 + 1] - m.uv[c * 2 + 1]; if (m.of[i] === k && du * du + dv * dv <= pin.wide * pin.wide) o.push(i); } return o; }); l = [...new Set(near)].map((i) => ({ i, at: here(i) })); }
        this.held.set(key, l);
      }
      const mid = l.reduce<V3>((a, q) => [a[0] + q.at[0] / l.length, a[1] + q.at[1] / l.length, a[2] + q.at[2] / l.length], [0, 0, 0]), to = pin.shape ? posed(pin.shape) : posed({ pos: [mid[0] + pin.move[0], mid[1] + pin.move[1], mid[2] + pin.move[2]], turn: pin.turn, size: [1, 1, 1] });
      for (const { i, at } of l) { const g = pin.shape ? at : ([(at[0] - mid[0]) * pin.gather, at[1] - mid[1], (at[2] - mid[2]) * pin.gather] as V3), q = to.out(g); if (pin.shape) for (let a = 0; a < 3; a++) q[a] += pin.move[a]; this.from.set(q, i * 4); w[i] = 0; }
    }));
  }
  /** What fingers hold. They pull no faster than a hand would. */
  private hold(s: Scene) {
    const { x, w, m, hands } = this; for (const id of hands.keys()) if (!s.hands?.some((h) => h.id === id)) hands.delete(id);
    for (const h of s.hands ?? []) { let g = hands.get(h.id); if (!g) { const c: V3 = [x[h.i * 4], x[h.i * 4 + 1], x[h.i * 4 + 2]], l: { i: number; by: V3 }[] = []; for (let i = 0; i < m.n; i++) { const du = m.uv[i * 2] - m.uv[h.i * 2], dv = m.uv[i * 2 + 1] - m.uv[h.i * 2 + 1]; if (m.of[i] === m.of[h.i] && du * du + dv * dv <= h.wide * h.wide) l.push({ i, by: [x[i * 4] - c[0], x[i * 4 + 1] - c[1], x[i * 4 + 2] - c[2]] }); } hands.set(h.id, (g = { at: c, l })); }
      const d = h.to.map((q, e) => q - g.at[e]) as V3, far = Math.sqrt(d[0] * d[0] + d[1] * d[1] + d[2] * d[2]), k = far > 0.06 ? 0.06 / far : 1; for (let e = 0; e < 3; e++) g.at[e] += d[e] * k; for (const { i, by } of g.l) { this.from.set([g.at[0] + by[0], g.at[1] + by[1], g.at[2] + by[2]], i * 4); w[i] = 0; } }
  }
  /** Points close to what is held, or to where it lies on something, count as heavier when threads are pulled right. So the cloth follows its pins at once, and does not get long there. */
  private lean() {
    const { m, w, ws, lain } = this, { nb } = m; if (this.near.length < m.n) this.near = new Uint8Array(m.room); const d = this.near.fill(LEAN); let now: number[] = []; const from: number[][] = Array.from({ length: LEAN }, () => []);
    for (let i = 0; i < m.n; i++) { if (w[i] === 0) { d[i] = 0; from[0].push(i); } else if (lain[i]) { d[i] = LIES; from[LIES].push(i); } } lain.fill(0);
    for (let k = 0; k < LEAN - 1; k++) { now = now.concat(from[k]); const next: number[] = []; for (const i of now) if (d[i] === k) for (let e = 0; e < 4; e++) { const j = nb[i * 4 + e]; if (j >= 0 && d[j] > k + 1) { d[j] = k + 1; next.push(j); } } now = next; }
    for (let i = 0; i < m.n; i++) ws[i] = (w[i] * d[i]) / LEAN;
  }
  private near = new Uint8Array(0); private lain!: Float32Array; private wall!: Float32Array; private out!: Float32Array; private go!: Float32Array; private worn: { x: Float32Array }[] = [];
  private hands = new Map<number, { at: V3; l: { i: number; by: V3 }[] }>();
  /** The air around it: how fast it blows at each point, and pushes that do not come from the air. */
  private blow(s: Scene) {
    const { m, x, v, wind, air } = this, t = this.time; wind.fill(0); air.fill(0);
    for (const f of s.forces) { const [dx, dy, dz] = f.dir, l = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1, u = [dx / l, dy / l, dz / l], [cx, cy, cz] = f.pos, R = f.radius, P = f.power;
      for (let i = 0; i < m.n; i++) {
        const k = i * 4, a = x[k] - cx, b = x[k + 1] - cy, c = x[k + 2] - cz; let near = 1; if (R > 0) { const far = Math.sqrt(a * a + b * b + c * c), q = Math.min(1, far / R); near = 1 - q * q * (3 - 2 * q); if (near <= 0) continue; }
        if (f.kind === 'wind') {
          // Gusts travel with the wind. They are what makes a flag wave.
          const g = 0.3, q = 1.4, y0 = (x[k] - u[0] * P * t) * q, y1 = (x[k + 1] - u[1] * P * t) * q, y2 = (x[k + 2] - u[2] * P * t) * q, amp = P * g * near, e = s.seed * 17.3; wind[k] += u[0] * P * near + lattice(y0 + e, y1, y2 + t * 0.7) * amp; wind[k + 1] += u[1] * P * near + lattice(y0 + 31.7, y1 + e, y2 - t * 0.6) * amp; wind[k + 2] += u[2] * P * near + lattice(y0 - 17.1, y1 + t * 0.5, y2 + e) * amp;
          // Rolls of air that come off whatever holds the cloth, first to one side and then to the other. They run along with the wind and lean a little.
          const w = Math.hypot(u[0], u[2]) || 1, along = x[k] * u[0] + x[k + 1] * u[1] + x[k + 2] * u[2] - 0.7 * P * t, roll = lattice(along * 1.5 + e, x[k + 1] * 0.7 + t * 0.3, 5.5 + s.seed) * P * near * ROLL; wind[k] += (-u[2] / w) * roll; wind[k + 2] += (u[0] / w) * roll;
        } else if (f.kind === 'point') { const far = Math.sqrt(a * a + b * b + c * c) + 1e-3, p = (P * near) / far; wind[k] += a * p; wind[k + 1] += b * p; wind[k + 2] += c * p; }
        else if (f.kind === 'twist') { const d = a * u[0] + b * u[1] + c * u[2], q0 = a - u[0] * d, q1 = b - u[1] * d, q2 = c - u[2] * d, far = Math.sqrt(q0 * q0 + q1 * q1 + q2 * q2) + 1e-3, p = (P * near) / far; wind[k] += (u[1] * q2 - u[2] * q1) * p; wind[k + 1] += (u[2] * q0 - u[0] * q2) * p; wind[k + 2] += (u[0] * q1 - u[1] * q0) * p; }
        else if (f.kind === 'noise') { const y0 = x[k] * f.grain, y1 = x[k + 1] * f.grain, y2 = x[k + 2] * f.grain, z = t * f.pace, p = P * near; wind[k] += lattice(y0, y1, y2 + z) * p * 1.6; wind[k + 1] += lattice(y0 + 31.7, y1, y2 + z) * p * 1.6; wind[k + 2] += lattice(y0, y1 + 17.1, y2 - z) * p * 1.6; }
        else { const p = -P * near; air[k] += v[k] * p; air[k + 1] += v[k + 1] * p; air[k + 2] += v[k + 2] * p; }
      } }
    if (s.puff?.some((p) => p)) { const { w, quads: q, of } = this; for (let k = 0; k < m.count; k++) { const o = k * 4, p = s.puff[of[q[o]]] ?? 0; if (!p) continue; const [a, b, c, d] = [q[o] * 4, q[o + 1] * 4, q[o + 2] * 4, q[o + 3] * 4], e0 = x[c] - x[a], e1 = x[c + 1] - x[a + 1], e2 = x[c + 2] - x[a + 2], f0 = x[d] - x[b], f1 = x[d + 1] - x[b + 1], f2 = x[d + 2] - x[b + 2], z = p / 8, n0 = (e1 * f2 - e2 * f1) * z, n1 = (e2 * f0 - e0 * f2) * z, n2 = (e0 * f1 - e1 * f0) * z; for (const i of [a, b, c, d]) { const g = w[i / 4]; air[i] += n0 * g; air[i + 1] += n1 * g; air[i + 2] += n2 * g; } } }
  }
  step(s: Scene) {
    const { m, w, ws, ta, tb } = this, fine = Math.min(64, Math.max(4, Math.round((s.fine * Math.max(1, this.long_ / 60)) / 4) * 4)), long = Math.min(1.6, Math.max(0.01, s.pace ?? 1)), h = long / RATE / fine, soft = 1 / (h * h);
    this.slit(s); if (this.built !== m.version) this.thread(s); this.pin(s); this.hold(s); this.lean(); this.blow(s); this.shapes(s, fine); this.lay(s);
    // How much each thread and each bend moves for how far it is off stays the same for all small steps.
    for (let i = 0; i < this.ti.length; i++) { const sum = ws[ta[i]] + ws[tb[i]]; this.ti[i] = sum > 0 ? 1 / (sum + this.tk[i] * this.tl[i] * soft) : 0; } 
    // Bending comes to rest at most by a fifth in each small step. More would shake it up instead, because each bend only knows its own three points.
    for (let i = 0; i < this.bi.length; i++) { const sum = w[this.ba[i]] + 4 * w[this.bm[i]] + w[this.bb[i]]; if (!sum) { this.bi[i] = 0; continue; } const give = this.bk[i] * soft, rub = (this.bc[i] / h) * sum, calm = Math.min(0.2, rub / (rub + sum + give)); this.bt[i] = calm / sum; this.bi[i] = (1 - calm) / (sum + give) + calm / sum; } this.seamOf.forEach((k, i) => { this.ss[i] = s.seams[k]?.on ? Math.max(1e-3, s.seams[k].speed) : -1; });
    this.set({ h, fine, gravity: s.gravity, drag: s.air * HEAVY * 0.5, slow: 1 - Math.min(0.5, 0.06 * h * s.air), cap: (this.spacing * 0.9) / h, floorRough: s.floorRough, self: s.self ? 1 : 0, floor: s.floor ? 1 : 0, back: this.steps & 1 }); this.run();
    this.steps++; this.time += long / RATE; const ripped = (this.steps & 1) === 0 && this.rip(s); if (this.unpick(s) || ripped) this.thread(s); this.feel(s);
  }
  /** Where each thing is at every small step. */
  /** Finds the skin of a body that is closest to each point. A few points of the mesh together make it smooth between them. */
  private lay(s: Scene) {
    const { m, x, wall, out, go } = this, many = s.bodies?.length ?? 0; this.set({ walls: many ? 1 : 0 }); if (!many) { this.worn = []; return; } for (let i = 0; i < m.n; i++) out[i * 4 + 3] = 0;
    s.bodies!.forEach((b, o) => { const C = 0.05, FARTHEST = 0.07, was = this.worn[o]?.x.length === b.x.length ? this.worn[o].x : b.x, { firm, x: q, n } = b; let l0 = 1e9, l1 = 1e9, l2 = 1e9, h0 = -1e9, h1 = -1e9, h2 = -1e9; for (const f of firm) { const k = f * 3, a = q[k], c = q[k + 1], d = q[k + 2]; if (a < l0) l0 = a; if (a > h0) h0 = a; if (c < l1) l1 = c; if (c > h1) h1 = c; if (d < l2) l2 = d; if (d > h2) h2 = d; }
      l0 -= C * 2; l1 -= C * 2; l2 -= C * 2; const X = Math.ceil((h0 - l0) / C) + 2, Y = Math.ceil((h1 - l1) / C) + 2, Z = Math.ceil((h2 - l2) / C) + 2, start = new Int32Array(X * Y * Z + 1), cell = (a: number, c: number, d: number) => (Math.floor((d - l2) / C) * Y + Math.floor((c - l1) / C)) * X + Math.floor((a - l0) / C), of = new Int32Array(firm.length), list = new Int32Array(firm.length); for (let i = 0; i < firm.length; i++) { const k = firm[i] * 3; start[(of[i] = cell(q[k], q[k + 1], q[k + 2])) + 1]++; } for (let i = 0; i < start.length - 1; i++) start[i + 1] += start[i]; const at = start.slice(); for (let i = 0; i < firm.length; i++) list[at[of[i]]++] = firm[i] * 3;
      for (let i = 0; i < m.n; i++) { const k = i * 4, a = x[k], c = x[k + 1], d = x[k + 2]; if (!(a > l0 + C && a < h0 + C && c > l1 + C && c < h1 + C && d > l2 + C && d < h2 + C)) continue; const e = cell(a, c, d); let best = FARTHEST * FARTHEST; for (let z = -1; z < 2; z++) for (let y = -1; y < 2; y++) { const r = e + (z * Y + y) * X; for (let j = start[r - 1]; j < start[r + 2]; j++) { const f = list[j], u = q[f] - a, v = q[f + 1] - c, w = q[f + 2] - d, l = u * u + v * v + w * w; if (l < best) best = l; } } if (best >= FARTHEST * FARTHEST) continue;
        let w0 = 0, p0 = 0, p1 = 0, p2 = 0, n0 = 0, n1 = 0, n2 = 0, g0 = 0, g1 = 0, g2 = 0; const S = 1 / (0.00035 + best * 0.3); for (let z = -1; z < 2; z++) for (let y = -1; y < 2; y++) { const r = e + (z * Y + y) * X; for (let j = start[r - 1]; j < start[r + 2]; j++) { const f = list[j], u = q[f] - a, v = q[f + 1] - c, w = q[f + 2] - d, far = (u * u + v * v + w * w - best) * S; if (far > 1) continue; const h = (1 - far) * (1 - far); w0 += h; p0 += u * h; p1 += v * h; p2 += w * h; n0 += n[f] * h; n1 += n[f + 1] * h; n2 += n[f + 2] * h; g0 += (q[f] - was[f]) * h; g1 += (q[f + 1] - was[f + 1]) * h; g2 += (q[f + 2] - was[f + 2]) * h; } }
        const l = Math.sqrt(n0 * n0 + n1 * n1 + n2 * n2); if (l < w0 * 0.3) continue; const t = 1 / w0; wall[k] = a + p0 * t; wall[k + 1] = c + p1 * t; wall[k + 2] = d + p2 * t; wall[k + 3] = b.rough; out[k] = n0 / l; out[k + 1] = n1 / l; out[k + 2] = n2 / l; out[k + 3] = 1; go[k] = g0 * t; go[k + 1] = g1 * t; go[k + 2] = g2 * t; }
      if (this.worn[o]?.x.length === b.x.length) this.worn[o].x.set(b.x); else this.worn[o] = { x: b.x.slice() }; });
  }
  private shapes(s: Scene, fine: number) {
    const l = s.solids.slice(0, MOST), F = this.F, base = this.I[this.place('shapes')] / 4; this.set({ solids: l.length });
    l.forEach(({ shape: b, rough }, i) => { const a = this.last[i]?.kind === b.kind ? this.last[i] : b, moved = (['pos', 'turn', 'size'] as const).some((k) => a[k].some((q, e) => q !== b[k][e])), at = base + i * (4 + ROWS * (fine + 1)); F[at] = THINGS.indexOf(b.kind); F[at + 1] = rough; F[at + 2] = moved ? 1 : 0; const mix = (u: V3, v: V3, k: number) => u.map((q, e) => q + (v[e] - q) * k) as V3;
      for (let k = 0; k <= fine; k++) { const o = at + 4 + ROWS * k; if (!moved && k) { F.copyWithin(o, at + 4, at + 4 + ROWS); continue; } const z = k / fine, size = mix(a.size, b.size, z).map((q) => Math.max(1e-3, q)) as V3, to = posed({ pos: mix(a.pos, b.pos, z), turn: mix(a.turn, b.turn, z), size }); F.set(mix(a.pos, b.pos, z), o); to.m.forEach((r, e) => F.set(r, o + 3 + e * 3)); F.set(size, o + 12); } }); this.last = l.map((q) => q.shape);
  }

  /* Tearing */
  /** Cuts whatever is inside of a cut. */
  private slit(s: Scene) { for (const c of s.cuts) { if (!c.on) continue; const to = posed(c.shape), { m, x } = this, q = m.quads, out: number[] = []; for (let k = 0; k < m.count; k++) { const a = q[k * 4] * 4, b = q[k * 4 + 2] * 4; if (dents(c.shape, to, [(x[a] + x[b]) / 2, (x[a + 1] + x[b + 1]) / 2, (x[a + 2] + x[b + 2]) / 2]).d < 0) out.push(k); } if (out.length) m.drop(out); } }
  /** Splits the net where a thread is pulled harder than it can take. Cloth tears along its threads, and so does this. */
  private rip(s: Scene): boolean {
    if (!s.pieces.some((q) => q.fabric.tear > 0)) return false; const { m, pulled, ts, near } = this, { tip, worn } = m, hot: number[] = [], /* It first has to come to rest on its pins. */ early = 1 + 2 * Math.max(0, 1 - this.steps / 60); let start = false; for (let i = 0; i < this.straight; i++) { if (pulled[i] < ts[i] * ONWARD) continue; const a = this.ta[i], b = this.tb[i], way = m.at[a * 2] !== m.at[b * 2] ? 1 : 2, end = (tip[a] | tip[b]) & way; if (pulled[i] > ts[i] * (end ? ONWARD : (worn[a] | worn[b] ? 2 : 1) * (near[a] < 5 ? 1.7 : 1) * early)) hot.push(i); } if (!hot.length) return false; hot.sort((a, b) => pulled[b] / ts[b] - pulled[a] / ts[a]); let some = false; const done = new Set<number>();
    for (const i of hot) { if (done.size > 48) break;
      const a = this.ta[i], b = this.tb[i]; if (done.has(a) || done.has(b)) continue;
      // It goes on where it is torn already, or starts at the weaker end.
      const way = m.at[a * 2] !== m.at[b * 2] ? 1 : 2, ea = m.tip[a] & way, eb = m.tip[b] & way; /* One new tear a step, so that they grow long instead of many. */ if (!(ea | eb) && start) continue; let pick = !ea !== !eb ? (ea ? a : b) : m.rim(a) !== m.rim(b) ? (m.rim(a) ? a : b) : m.lot[a] > m.lot[b] ? a : b, made = m.split(pick, pick === a ? b : a); if (made < 0) { pick = pick === a ? b : a; made = m.split(pick, pick === a ? b : a); } if (made < 0) continue; done.add(a); done.add(b); some = true; if (!(ea | eb)) start = true;
      for (const l of [this.x, this.p, this.v, this.seen, this.from, this.wind, this.air]) l.copyWithin(made * 4, pick * 4, pick * 4 + 4); this.w[made] = this.w[pick]; this.free[made] = this.free[pick]; this.taut[made] = this.taut[pick];
    }
    if (some) m.crumbs(8); return some;
  }
  /** Lets go where the thread of a seam broke. */
  private unpick(s: Scene): boolean { let k = 0; const n = this.seamOf.length; for (let i = 0; i < n; i++) { const t = s.seams[this.seamOf[i]]?.tear ?? 0; if (t > 0 && this.sp[i] > t) continue; if (k !== i) { this.sa[k] = this.sa[i]; this.sb[k] = this.sb[i]; this.sg[k] = this.sg[i]; this.sp[k] = this.sp[i]; this.seamOf[k] = this.seamOf[i]; } k++; } this.seamOf.length = k; if (k !== n) this.set({ sewn: k }); return k !== n; }
  private feel(s: Scene) { const { m, taut, ta, tb } = this, top = new Float32Array(m.n); for (let i = 0; i < this.straight; i++) { const a = ta[i], b = tb[i]; if (a >= m.room) continue; const f = s.pieces[m.of[a]].fabric, q = this.pulled[i] / (f.tear > 0 ? f.tear : 0.2); if (q > top[a]) top[a] = q; if (q > top[b]) top[b] = q; } for (let i = 0; i < m.n; i++) taut[i] += (Math.min(1, Math.max(0, top[i])) - taut[i]) * 0.35; }
  /** How much longer the threads are than they should be, on average and at worst. To test it. */
  long() { let sum = 0, most = 0, n = 0; for (let i = 0; i < this.straight; i++) { if (this.ta[i] >= this.m.room) continue; const q = this.way(this.ta[i], this.tb[i]) / this.tl[i] - 1; sum += Math.max(0, q); most = Math.max(most, q); n++; } return { mean: sum / Math.max(1, n), most }; }
}
/** Noise between -1 and 1 that is the same on every device. */
const spin = (a: number, b: number, c: number) => { let h = (Math.imul(a, 374761393) + Math.imul(b, 668265263) + Math.imul(c, 1274126177)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 2147483648 - 1; };
export const lattice = (x: number, y: number, z: number): number => {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), f = x - i, g = y - j, e = z - k, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g), w = e * e * (3 - 2 * e), mix = (a: number, b: number, t: number) => a + (b - a) * t;
  return mix(mix(mix(spin(i, j, k), spin(i + 1, j, k), u), mix(spin(i, j + 1, k), spin(i + 1, j + 1, k), u), v), mix(mix(spin(i, j, k + 1), spin(i + 1, j, k + 1), u), mix(spin(i, j + 1, k + 1), spin(i + 1, j + 1, k + 1), u), v), w);
};
