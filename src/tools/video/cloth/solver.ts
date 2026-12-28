import { along, fitAt, type Fit } from './fit';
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
  /** How different the threads are, from 0 to 1. */ uneven: number; /** How often a tear leaves its thread and goes on along another one, from 0 to 1. */ crook?: number;
}
export const PLAIN: Fabric = { weight: 0.15, give: 0.02, pull: 2000, slant: 0.12, stiff: 1e-5, calm: 0.02, thick: 0.004, rough: 0.4, tear: 0, uneven: 0.3 };
/** What holds a sheet: a part of its edge, or everything inside of a shape, which then takes it along. */
export interface Pin { how: 'edge' | 'corners' | 'points' | 'middle' | 'ends'; side: number; /** How many points. */ many: number; /** How far around each point it holds, in metres. */ wide: number; /** Moves away from where it began, in metres and degrees round the middle of what it holds. */ move: V3; turn: V3; /** Pulls what it holds together along the edge, 1 leaves it as wide as it is. */ gather: number; shape?: Shape; /** Holds it to the body that is closest when it begins, wherever that goes. */ worn?: boolean; /** Whether it holds now. */ on: boolean; /** 1 does not give at all. */ firm: number }
/** Two edges that are sewn together. */
export interface Seam { a: number; aSide: number; b: number; bSide: number; flip: boolean; /** Only this part of both edges, from 0 to 1. */ part?: [number, number]; /** Metres a second. */ speed: number; /** Or as fast as it takes for all of it to close within so many seconds. */ takes?: number; /** Newtons a metre at which the thread breaks. 0 never. */ tear: number; on: boolean; /** What was made in panels is sewn where it was cut. */ whole?: boolean; /** What lies on another piece is sewn onto it. */ onto?: boolean; /** They are tied wherever a point of one is right at a point of the other. */ touch?: boolean }
export interface Solid { shape: Thing; rough: number }
/** A body made of a mesh, as it stands at the end of a step. Points and the way out at each, three numbers a point. */
export interface Skinned { x: Float32Array; n: Float32Array; /** The points that count. */ firm: Uint32Array; rough: number; /** 1 for points of an arm. */ arms?: Uint8Array }
export interface Cut { shape: Shape; on: boolean }
/** A finger that holds on to a point of the cloth and pulls it somewhere. */
export interface Hand { id: number | string; /** The point it took hold of, or a place on a sheet: which sheet, and shares of its width and height. */ i?: number; spot?: [number, number, number]; /** How far around that the grip reaches, in metres. */ wide: number; to: V3; /** How much of the way there it has gone, from 0 to 1. Without it, it is there as fast as a hand can be. */ gone?: number }
/** Where a sheet tears first, or not at all. Places are shares of its width and height. */
export interface TearLine { piece: number; from: [number, number]; to: [number, number]; /** How far it strays from a straight line, from 0 to 1. */ wander: number; /** Nothing tears within `wide` metres of it. */ holds: boolean; wide: number; /** 1 gives way at once. */ weak: number; /** How far it is open already, as a share of its length. */ open: number }
export interface Scene {
  pieces: { piece: Piece; fabric: Fabric; pins: Pin[] }[]; seams: Seam[]; solids: Solid[]; bodies?: Skinned[]; cuts: Cut[]; forces: Force[]; hands?: Hand[]; lines?: TearLine[]; fits?: Fit[];
  /** Clothes are being sewn on: what stands on a neckline goes along with it, and is turned down from 0, standing, to 1. From there to 2 it is let go. */ sewing?: number; gravity: number; /** How easily cloth slides on bodies while it is being put on: 1 is not held at all, and comes to rest soon, because it weighs nothing then. */ slides?: number; /** How much the air holds on to it. */ air: number; /** Air that is blown into each piece and pushes out through its front, in newtons on a square metre. */ puff?: number[]; /** How full of air each piece is that is sewn into something: 1 is as much as fits in, 0 none. */ full?: number[]; /** What the filling weighs, in kilograms a cubic metre: 0 is air, beans are about 40. It presses on what is below it, and rubs, so that it settles in a heap. */ heavy?: number[]; /** How much a light gas in each piece lifts it: 1 is helium. */ lift?: number[]; /** Ropes that break by themselves at this share of their length. */ cutAt?: { piece: number; at: number }[]; floor: boolean; floorRough: number; /** Whether it feels itself. */ self: boolean; /** Small steps in one step. */ fine: number; seed: number; /** How long a step is, as a share of a sixtieth of a second. */ pace?: number;
}
/** How a net is torn, so that another one can go on from there. */
export type Torn = Pick<Mesh, 'n' | 'count' | 'version' | 'uv' | 'at' | 'of' | 'quads' | 'nb' | 'tip' | 'worn' | 'strands' | 'girths'>;
/** Steps a second. */
export const RATE = 60;
/** How far collars are turned over before they are let go: until they are above whatever they will lie on. The rest is done by their weight. */ const OVER = 110 * Math.PI / 180;
const HEAVY = 1.225, LEAN = 10, /** How far what lies on something counts as from a pin. */ LIES = 1, FAR = 8, CELLS = 150000, TOUCH = 14, /** Places that seams bring close to a point. */ KIN = 8, ROWS = 16, /** Things it can lie on. */ MOST = 24, /** How much of the strength is left where it is torn already. */ ONWARD = 0.45, /** How strong rolls of air are, as a share of the wind. */ ROLL = 1.4;

/** What `core/cloth.c` has in its Net, in the same order. */
const NUMBERS = ['n', 'count', 'threads', 'straight', 'bends', 'longs', 'sewn', 'touches', 'room', 'solids', 'fine', 'self', 'floor', 'looks', 'bags'] as const, REALS = ['h', 'gravity', 'drag', 'slow', 'cap', 'spacing', 'thick', 'margin', 'floorRough', 'rough', 'fold', 'coat'] as const;
const LISTS = ['x', 'p', 'v', 'wind', 'air', 'from', 'mid', 'seen', 'w', 'uv', 'of', 'mate', 'quads', 'ta', 'tb', 'tl', 'ti', 'tm', 'pulled', 'ba', 'bm', 'bb', 'bi', 'bt', 'la', 'lb', 'll', 'sa', 'sb', 'sg', 'ss', 'sp', 'c4', 'cs', 'o4', 'os', 'cell', 'list', 'key', 'flat', 'cells', 'shapes', 'stale', 'back', 'ofPoint', 'ofQuad', 'where', 'low', 'high', 'way', 'wide', 'busy', 'patches', 'whole', 'from2', 'to2', 'ws', 'close', 'lain', 'wall', 'out', 'go', 'walls', 'skinAt', 'skinOut', 'skinGo', 'skinCell', 'bagOf', 'bagAim', 'bagHas', 'hold', 'beans', 'lag', 'fresh', 'sc', 'st', 'kin', 'kins', 'limb', 'limbs', 'sd', 'sr', 'sheet', 'rel', 'rels'] as const;
const WHOLE = new Set(['sc', 'sd', 'sheet', 'rel', 'kin', 'limb', 'of', 'mate', 'quads', 'ta', 'tb', 'ba', 'bm', 'bb', 'la', 'lb', 'sa', 'sb', 'c4', 'o4', 'cell', 'list', 'key', 'ofPoint', 'ofQuad', 'where', 'busy', 'close', 'skinCell', 'bagOf']);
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
  private ta!: Int32Array; private tb!: Int32Array; private tl!: Float32Array; private ti!: Float32Array; /** How much too long each thread is, as a share. */ private pulled!: Float32Array; private tk!: Float32Array; private ts!: Float32Array; private straight = 0; private across = 0; private ba!: Int32Array; private bm!: Int32Array; private bb!: Int32Array; private bi!: Float32Array; private bk!: Float32Array; private bt!: Float32Array; private bc!: Float32Array; private tm!: Float32Array; private ll!: Float32Array;
  private sa!: Int32Array; private sb!: Int32Array; private sg!: Float32Array; private ss!: Float32Array; private sp!: Float32Array; private sc!: Int32Array; private st!: Float32Array; private sd!: Int32Array; private sr!: Float32Array; private seamOf: number[] = []; /** What `sewn` calls the second of each. */ private sewnTo: number[] = []; /** How wide each was open at the start. */ private wide0 = new Float32Array(0);
  private threadAt = 0; private held = new Map<string, { i: number; at: V3; on?: { body: number; f: number[]; k: number[]; off?: V3; far?: number } }[]>(); private last: Thing[] = []; private built = -1; private spacing: number; /** Points along the longest side. A pull goes from point to point, so fine cloth needs more small steps to be as firm. */ private long_: number;

  constructor(s: Scene) {
    const m = (this.m = sheet(s.pieces.map((q) => q.piece), s.seed)), R = m.room + 2, Q = m.roomQ; this.spacing = Math.min(...m.gap); this.long_ = Math.max(...m.size.map((q, i) => Math.max(...q) / m.gap[i])); this.free = new Float32Array(R); this.taut = new Float32Array(R);
    const skins = (s.bodies ?? []).reduce((a, b) => a + b.firm.length, 0), need = 65536 + skins * 48 + (skins ? 240000 : 0) + R * (16 * 8 + 8 * 4 + 40 * 8 + 20 * 3 + 13 * 4 + 128 + TOUCH * 40 + KIN * 4 + 4 + MOST * 4) + Q * (16 * 2 + 4 * 8 + 32) + CELLS * 4 + 65536 * 4; this.mem = new WebAssembly.Memory({ initial: Math.ceil(need / 65536) }); const { run, lay, at, __heap_base: base } = new WebAssembly.Instance(core(), { env: { memory: this.mem } }).exports as unknown as { run: () => void; lay: (...n: number[]) => void; at: () => number; __heap_base: WebAssembly.Global };
    this.run = run; this.near_ = lay; this.net = at() / 4; this.top = Math.ceil((base.value as number) / 16) * 16; this.I = new Int32Array(this.mem.buffer); this.F = new Float32Array(this.mem.buffer); this.lists = this.net + NUMBERS.length + REALS.length;
    const four = (name: Name) => this.list(name, R * 4) as Float32Array; this.x = four('x'); this.p = four('p'); this.v = four('v'); this.wind = four('wind'); this.air = four('air'); this.from = four('from'); this.list('mid', Math.max(R, Q) * 4); this.seen = four('seen'); this.w = this.list('w', R) as Float32Array; this.ws = this.list('ws', R) as Float32Array; this.uv = this.list('uv', R * 2) as Float32Array; this.of = this.list('of', R) as Int32Array; this.mate = this.list('mate', R) as Int32Array; this.quads = this.list('quads', Q * 4) as Int32Array;
    this.list('c4', R * TOUCH * 4); this.list('cs', R * TOUCH); this.list('o4', R * TOUCH * 4); this.list('os', R * TOUCH); this.list('cell', CELLS + 1); this.list('list', Q); this.list('key', Q); this.list('flat', Q * 8); this.list('lag', Q); this.list('shapes', MOST * (4 + ROWS * 65)); this.list('close', MOST * (R + 1)); this.lain = this.list('lain', R) as Float32Array; this.wall = four('wall'); this.skinWay = four('out'); four('go'); this.skinAt = this.list('skinAt', skins * 4) as Float32Array; this.skinOut = this.list('skinOut', skins * 4) as Float32Array; this.skinGo = this.list('skinGo', skins * 4) as Float32Array; this.skinCell = this.list('skinCell', skins ? 60000 : 4) as Int32Array; this.set({ room: R * TOUCH, cells: CELLS, spacing: this.spacing, coat: m.thick, /* Points have to be this thick to leave no gap between them that another fold fits through. */ thick: Math.max(m.thick, this.spacing * 0.38), rough: 0.5, fold: Math.min(this.spacing * 1.2, Math.max(this.spacing * 0.8, m.thick * 2)), stale: 1 });
    for (let i = 0; i < m.n; i++) for (let k = 0; k < 3; k++) this.x[i * 4 + k] = m.x[i * 3 + k]; this.p.set(this.x); this.begun = new Float32Array(R * 3); this.begun.set(m.x.subarray(0, m.n * 3)); this.sew(s); this.bags(s); this.threadAt = this.top; this.thread(s);
  }
  private place(name: Name) { const a = NUMBERS.indexOf(name as 'n'), b = REALS.indexOf(name as 'h'); return a >= 0 ? this.net + a : b >= 0 ? this.net + NUMBERS.length + b : this.lists + LISTS.indexOf(name as 'x'); }
  private set(v: Partial<Record<Name, number>>) { for (const [k, x] of Object.entries(v)) (REALS.includes(k as 'h') ? this.F : this.I)[this.place(k as Name)] = x; }
  /** Room for a list in the memory of the core. */
  private list(name: Name, n: number): Float32Array | Int32Array { const at = this.top; this.top = Math.ceil((at + Math.max(4, n) * 4) / 16) * 16; if (this.top > this.mem.buffer.byteLength) throw new Error('No room for this cloth'); this.I[this.place(name)] = at; return WHOLE.has(name) ? new Int32Array(this.mem.buffer, at, n) : new Float32Array(this.mem.buffer, at, n); }
  /** Numbers about the last step, to look into it. */
  get said() { return { looks: this.I[this.place('looks')], touches: this.I[this.place('touches')] }; }

  private had!: Int32Array; private on4!: Int32Array; /** How thin the cloth is at each point. It never changes. */ private thin = new Float64Array(0); private thins = 0;
  /** Works out threads, bends and weights from the squares that are there. */
  private thread(s: Scene) {
    this.long0 = undefined; this.fitted = '-';
    const m = this.m, { n, nb, uv, of, room } = m, q = m.quads, fab = s.pieces.map((x) => x.fabric), mass = new Float32Array(n), was = new Map<number, number>(); this.had ??= new Int32Array(room * 8); this.on4 ??= new Int32Array(room + 2); for (let i = 0; this.built >= 0 && i < this.straight; i++) if (this.pulled[i] > 0) was.set(this.ta[i] * room + this.tb[i], this.pulled[i]);
    this.top = this.threadAt; this.quads.set(q.subarray(0, m.count * 4)); this.uv.set(uv.subarray(0, n * 2)); for (let i = 0; i < n; i++) this.of[i] = of[i];
    for (let i = 0; i < m.count * 4; i += 4) { const a = q[i], c = q[i + 2], area = Math.abs((uv[c * 2] - uv[a * 2]) * (uv[c * 2 + 1] - uv[a * 2 + 1])); for (let k = 0; k < 4; k++) mass[q[i + k]] += (area * fab[of[a]].weight) / 4; }
    // Flat pieces have a hem: a centimetre of the cloth, folded over twice. It keeps a loose edge calm in the wind.
    s.pieces.forEach((_, k) => { if (!m.laid[k]) for (let side = 0; side < 4; side++) { const l = m.edge(k, side); for (let i = 1; i < l.length; i++) { const a = l[i - 1], b = l[i], half = Math.sqrt((uv[a * 2] - uv[b * 2]) ** 2 + (uv[a * 2 + 1] - uv[b * 2 + 1]) ** 2) * 0.01 * fab[k].weight; mass[a] += half; mass[b] += half; } } });
    for (let i = 0, g = 0; i + 1 < m.strands.length; i++) { const a = m.strands[i], b = m.strands[i + 1]; if (a < 0) g++; if (a < 0 || b < 0) continue; const thick = m.girths[g] / Math.max(1e-6, m.girths[0]), half = ((m.laid[of[a]]?.heavy ?? 0.1) * m.apart(a, b) * thick * thick) / 2; mass[a] += half; mass[b] += half; } for (let i = 0; i < n; i++) this.free[i] = mass[i] > 0 ? 1 / mass[i] : 0;
    // Four threads that stand together in the list share no point, because the core works on four at once. A thread from nowhere to nowhere fills the gaps.
    const A: number[] = [], B: number[] = [], had = this.had.fill(-1, 0, room * 8), on = this.on4.fill(0), sa: number[] = [], sb: number[] = [], after: number[] = []; let group = 0;
    const flush = () => {
      const many = sa.length; if (!many) return; for (let i = 0; i < many; i++) after[i] = i + 1; let first = 0;
      while (first < many) { group++; let got = 0; for (let i = first, last = -1; i < many && got < 4; i = after[i]) { const a = sa[i], b = sb[i]; if (on[a] === group || on[b] === group) { last = i; continue; } on[a] = on[b] = group; A.push(a); B.push(b); got++; if (last < 0) first = after[i]; else after[last] = after[i]; } for (; got < 4; got++) { A.push(room); B.push(room + 1); } }
      sa.length = sb.length = 0;
    }, add = (a: number, b: number) => { const [lo, hi] = a < b ? [a, b] : [b, a]; let k = lo * 8; const end = k + 8; for (; k < end && had[k] >= 0; k++) if (had[k] === hi) return; if (k < end) had[k] = hi; sa.push(a); sb.push(b); };
    // Row by row from the top to the bottom, so that what hangs is pulled right from where it hangs.
    const row = (i: number) => m.at[q[i * 4] * 2 + 1], col = (i: number) => m.at[q[i * 4] * 2], order = sorted(m.count, (i) => (of[q[i * 4]] * 512 + 511 - row(i)) * 512 + col(i)), rows: number[][] = []; order.forEach((i, k) => { const l = order[k - 1]; if (l === undefined || row(l) !== row(i) || of[q[l * 4]] !== of[q[i * 4]]) rows.push([]); rows[rows.length - 1].push(i); });
    for (const r of rows) { for (const i of r) add(q[i * 4 + 3], q[i * 4]); for (const i of r) add(q[i * 4 + 2], q[i * 4 + 1]); flush(); } this.across = A.length; for (let i = 0; i + 1 < m.strands.length; i++) { if (m.strands[i] >= 0 && m.strands[i + 1] >= 0) add(m.strands[i + 1], m.strands[i]); else flush(); } flush();
    // And column by column, for what hangs on a side.
    const cols = new Map<number, number[]>(); for (const i of order) { const k = of[q[i * 4]] * 65536 + col(i), l = cols.get(k); if (l) l.push(i); else cols.set(k, [i]); } for (const [, r] of [...cols].sort((a, b) => a[0] - b[0])) { for (const i of r) { add(q[i * 4 + 3], q[i * 4 + 2]); add(q[i * 4], q[i * 4 + 1]); } flush(); } this.straight = A.length;
    for (const r of rows) { for (const i of r) add(q[i * 4], q[i * 4 + 2]); flush(); for (const i of r) add(q[i * 4 + 1], q[i * 4 + 3]); flush(); }
    const t = A.length, real = (name: Name, k: number) => this.list(name, k) as Float32Array, whole = (name: Name, k: number) => this.list(name, k) as Int32Array; this.ta = whole('ta', t); this.tb = whole('tb', t); this.ta.set(A); this.tb.set(B); this.tl = real('tl', t); this.ti = real('ti', t); const tm = (this.tm = real('tm', t)); this.pulled = real('pulled', t); this.pulled.fill(0); this.tk = new Float32Array(t); this.ts = new Float32Array(t).fill(Infinity); this.tl.fill(1); tm.fill(1);
    for (let i = 0; i < t; i++) {
      const a = A[i], b = B[i]; if (a >= room) continue; const f = fab[of[a]], l = m.apart(a, b), side = i < this.straight; this.tl[i] = l; this.tk[i] = 1 / Math.max(1e-3, side ? f.pull : f.pull * f.slant * 0.5); tm[i] = l * (1 + (side ? f.give : Math.max(f.give, 0.06 + 0.25 * (1 - f.slant)))); this.pulled[i] = was.get(a * room + b) ?? 0;
    }
    this.strength(s);
    const L: number[] = [], C: number[] = [];
    for (let i = 0; i < n; i++) for (let back = 0; back < 4; back += 2) {
      const a = nb[i * 4 + back], b = nb[i * 4 + back + 1]; if (a >= 0 && b >= 0) C.push(a, i, b);
      // Long threads go eight and thirty-two points far. They start at every point, or lines would show where they end.
      let e = i, k = 0; for (let far = FAR; far <= FAR * 4; far *= 4) { while (k < far && nb[e * 4 + back + 1] >= 0) { e = nb[e * 4 + back + 1]; k++; } if (k > far / 4) L.push(i, e, k); }
    }
    const line = (k: number) => { const a = C[k * 3], i = C[k * 3 + 1]; return m.at[i * 2 + 1] !== m.at[a * 2 + 1] ? 3 : m.at[i * 2] % 3; }, turn = sorted(C.length / 3, (k) => { const i = C[k * 3 + 1]; return ((of[i] * 512 + 511 - m.at[i * 2 + 1]) * 4 + line(k)) * 512 + m.at[i * 2]; }), long = sorted(L.length / 3, (k) => 64 - L[k * 3 + 2]);
    whole('la', long.length).set(long.map((k) => L[k * 3])); whole('lb', long.length).set(long.map((k) => L[k * 3 + 1])); (this.ll = real('ll', long.length)).set(Float32Array.from(long, (k) => { const a = L[k * 3], b = L[k * 3 + 1]; return m.apart(a, b) * (1 + fab[of[a]].give + 0.03); }));
    // Patches of eight by eight squares, to find out quickly where nothing can touch.
    const ids = new Map<number, number>(), where: number[] = [], patch = (i: number) => { const a = m.at[i * 2] >> 3, b = m.at[i * 2 + 1] >> 3, k = (of[i] * 256 + a) * 256 + b; let p = ids.get(k); if (p === undefined) { ids.set(k, (p = ids.size)); where.push(a, b, of[i], 0); } return p; }, op = whole('ofPoint', n), oq = whole('ofQuad', m.count); for (let i = 0; i < n; i++) op[i] = patch(i); for (let i = 0; i < m.count; i++) oq[i] = patch(q[i * 4]); const P = ids.size; whole('where', P * 4).set(where); real('low', P * 4); real('high', P * 4); real('way', P * 4); real('from2', P * 4); real('to2', P * 4); real('wide', P); whole('busy', P); this.set({ patches: P, whole: untouched(m) ? 1 : 0 });
    const c = turn.length; this.ba = whole('ba', c); this.bm = whole('bm', c); this.bb = whole('bb', c); this.bi = real('bi', c); this.bt = real('bt', c); this.bk = new Float32Array(c); this.bc = new Float32Array(c); turn.forEach((j, k) => { const a = C[j * 3], i = C[j * 3 + 1], b = C[j * 3 + 2], f = fab[of[i]], g = m.gap[of[i]]; this.ba[k] = a; this.bm[k] = i; this.bb[k] = b; /* A line that a piece is folded over at lets it lie flat on itself. */ this.bk[k] = m.soft && m.soft[i] < 0.05 ? Infinity : (g * g) / Math.max(1e-9, f.stiff * (m.soft?.[i] ?? 1)); this.bc[k] = f.calm; });
    this.mate.fill(-1); for (let i = 0; i < this.seamOf.length; i++) { this.mate[this.sa[i]] = this.sb[i]; this.mate[this.sb[i]] = this.sa[i]; }
    this.set({ rels: m.rels ? 1 : 0 }); if (m.rels) { whole('sheet', room).set(m.sheet!.subarray(0, n)); this.rel = whole('rel', 4096); this.sides(this.up); }
    if (m.trunk) { whole('limb', room).set(m.trunk.subarray(0, n)); this.set({ limbs: 1 }); }
    // Beside the seams of drawn pieces everything that seams bring together lies against each other, or they would push each other apart: at an armpit four pieces meet, and a dart would stand up like a fin.
    if (m.laid.some((l) => l?.drawn)) {
      const kin = whole('kin', room * KIN).fill(-1), { sa, sb, sc, st } = this, next = new Map<number, number[]>(), put = (a: number, b: number) => { const l = next.get(a); if (l) l.push(b); else next.set(a, [b]); }; for (let i = 0; i < this.seamOf.length; i++) { const b = st[i] > 0.5 ? sc[i] : sb[i]; put(sa[i], b); put(b, sa[i]); }
      const gap = this.spacing, around = (i: number) => { const l = [i]; for (let k = 0, to = 1; k < 2; k++) { for (let q = l.length - to, end = l.length; q < end; q++) for (let e = 0; e < 4; e++) { const c = nb[l[q] * 4 + e]; if (c >= 0 && !l.includes(c)) l.push(c); } to = l.length; } return l; }; for (let i = 0; i < n; i++) { if (!m.laid[of[i]]?.drawn) continue; const near = around(i).flatMap((q) => next.get(q) ?? []), all = [...new Set([...near, ...near.flatMap((q) => next.get(q) ?? [])])]; let k = 0; const own = [i]; for (const q of all) { if (k >= KIN) break; if (own.some((o) => of[o] === of[q] && (uv[o * 2] - uv[q * 2]) ** 2 + (uv[o * 2 + 1] - uv[q * 2 + 1]) ** 2 < gap * gap * 1.2)) continue; own.push(q); kin[i * KIN + k++] = q; } }
      this.set({ kins: 1 });
    }
    this.set({ n, count: m.count, threads: t, straight: this.straight, bends: c, longs: long.length, stale: 1 }); this.built = m.version;
  }
  /** What is sewn together around something: its pieces, and the room there is inside when it is as full as it gets. */
  private sacks: { of: number[]; most: number; has: number }[] = []; private bagAim!: Float32Array; private bagHas!: Float32Array; private bagOf!: Int32Array; private bean!: Float32Array; /** What lay on something in the last step. */ private rest = new Uint8Array(0);
  private bags(s: Scene) {
    const { m, x } = this, k = s.pieces.length, up = s.pieces.map((_, i) => i), root = (i: number): number => (up[i] === i ? i : root(up[i])); for (const j of s.seams) if (!j.touch && j.aSide < 4 && j.bSide < 4) up[root(j.a)] = root(j.b); const own = (this.bagOf = this.list('bagOf', Math.max(1, k)) as Int32Array); own.fill(0); this.bagAim = this.list('bagAim', k * 2) as Float32Array; this.bagHas = this.list('bagHas', k) as Float32Array; this.bean = this.list('hold', m.room) as Float32Array;
    const mids = s.pieces.map((_, p) => { let n = 0; const c: V3 = [0, 0, 0]; for (let i = 0; i < m.n; i++) if (m.of[i] === p) { n++; for (let e = 0; e < 3; e++) c[e] += x[i * 4 + e]; } return c.map((q) => q / Math.max(1, n)) as V3; });
    for (const r of new Set(up.map((_, i) => root(i)))) {
      const l = up.map((_, i) => i).filter((i) => root(i) === r); if (l.length === 1 && m.laid[l[0]]?.closed) { /* A closed skin holds what it holds as it is. */ let room = 0; const q = m.quads, o = l[0], at = (i: number): V3 => [x[i * 4] - mids[o][0], x[i * 4 + 1] - mids[o][1], x[i * 4 + 2] - mids[o][2]]; for (let k = 0; k < m.count * 4; k += 4) { if (m.of[q[k]] !== o) continue; const [a, b, c, d] = [at(q[k]), at(q[k + 1]), at(q[k + 2]), at(q[k + 3])], e = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], f = [d[0] - b[0], d[1] - b[1], d[2] - b[2]]; room += ((e[1] * f[2] - e[2] * f[1]) * (a[0] + b[0] + c[0] + d[0]) + (e[2] * f[0] - e[0] * f[2]) * (a[1] + b[1] + c[1] + d[1]) + (e[0] * f[1] - e[1] * f[0]) * (a[2] + b[2] + c[2] + d[2])) / 24; } own[o] = this.sacks.length + 1; this.sacks.push({ of: l, most: room, has: room }); continue; }
      if (l.length < 2) continue; const mid = l.reduce<V3>((a, i) => a.map((q, e) => q + mids[i][e] / l.length) as V3, [0, 0, 0]);
      // The side of a piece that looks away from the middle is the outside.
      for (const p of l) { const to: V3 = [0, 0, 0]; for (let q = 0; q < m.count; q++) { const [a, b, c, d] = m.quads.subarray(q * 4, q * 4 + 4); if (m.of[a] !== p) continue; const e = [0, 1, 2].map((i) => x[c * 4 + i] - x[a * 4 + i]), f = [0, 1, 2].map((i) => x[d * 4 + i] - x[b * 4 + i]); to[0] += e[1] * f[2] - e[2] * f[1]; to[1] += e[2] * f[0] - e[0] * f[2]; to[2] += e[0] * f[1] - e[1] * f[0]; } own[p] = (this.sacks.length + 1) * (to.reduce((a, q, e) => a + q * (mids[p][e] - mid[e]), 0) < 0 ? -1 : 1); }
      // Two flat sheets hold what a paper bag does (Robin 2004). For more pieces it goes by how much cloth there is.
      const [w, h] = m.size[l[0]].slice().sort((a, b) => a - b), all = l.reduce((a, p) => a + m.size[p][0] * m.size[p][1], 0), round = l.every((p) => s.pieces[p].piece.kind === 'round'); this.sacks.push({ of: l, most: round ? 0.1524 * w * w * w * (l.length / 2) : l.length === 2 ? w * w * w * (h / (Math.PI * w) - 0.142 * (1 - 1 / 10 ** (h / w))) : 0.0674 * all * Math.sqrt(all), has: 0 });
    }
  }
  /** The weight of what is inside presses on the cloth, the more the deeper it lies. */
  private press(s: Scene, air: Float32Array) {
    const { m, x, v, w, quads: q, of } = this, bag = this.bagOf; this.sacks.forEach((b, i) => {
      const heavy = Math.max(0, ...b.of.map((p) => s.heavy?.[p] ?? 0)), share = Math.min(1, b.has / Math.max(1e-9, b.most * 0.2)); if (!(heavy > 0) || !(share > 0)) return; const mine = (p: number) => Math.abs(bag[p]) === i + 1; let top = -1e9; for (let k = 0; k < m.n; k++) if (mine(of[k]) && x[k * 4 + 1] > top) top = x[k * 4 + 1];
      const push = heavy * s.gravity * share, sum = new Float32Array(m.n * 4); for (let k = 0; k < m.count; k++) { const o = k * 4, g = bag[of[q[o]]]; if (Math.abs(g) !== i + 1) continue; const [a, b_, c, d] = [q[o] * 4, q[o + 1] * 4, q[o + 2] * 4, q[o + 3] * 4], e0 = x[c] - x[a], e1 = x[c + 1] - x[a + 1], e2 = x[c + 2] - x[a + 2], f0 = x[d] - x[b_], f1 = x[d + 1] - x[b_ + 1], f2 = x[d + 2] - x[b_ + 2], deep = top - (x[a + 1] + x[b_ + 1] + x[c + 1] + x[d + 1]) / 4, z = (push * deep * (g > 0 ? 1 : -1)) / 8, n0 = (e1 * f2 - e2 * f1) * z, n1 = (e2 * f0 - e0 * f2) * z, n2 = (e0 * f1 - e1 * f0) * z; for (const j of [a, b_, c, d]) { const t = w[j / 4]; sum[j] += n0 * t; sum[j + 1] += n1 * t; sum[j + 2] += n2 * t; } }
      // Beans press less to the side than down, and hold on to each other: a little while they run, and much once they are slow. So they come to rest in a heap and keep their dents.
      const SIDE = 0.35, g = 0.1; for (let k = 0; k < m.n; k++) if (mine(of[k])) { const o = k * 4, a = sum[o], b_ = sum[o + 1], c = sum[o + 2]; air[o] += a * SIDE; air[o + 1] += b_; air[o + 2] += c * SIDE; const go = Math.sqrt(v[o] * v[o] + v[o + 1] * v[o + 1] + v[o + 2] * v[o + 2]), slow = 1 - Math.min(1, go / 0.15), push_ = Math.sqrt(a * a + b_ * b_ + c * c); this.bean[k] = (g * push_ + 6 + slow * slow * (1.6 * push_ + 120)) * (this.rest[k] ? -1 : 1); }
    });
  }
  private fill(s: Scene) {
    let on = 0; const torn = this.sacks.length && !untouched(this.m) ? this.m.torn : undefined;
    this.sacks.forEach((b, i) => { const full = Math.max(0, ...b.of.map((p) => s.full?.[p] ?? 0)); let leak = false; if (torn) for (let k = 0; k < torn.length && !leak; k += 6) leak = b.of.includes(torn[k]); if (full > 0) on = i + 1; const now = this.steps ? this.bagHas[i] : 0; /* It fills within a third of a second, and runs empty where it is torn. */ const all = full * b.most, beans = b.of.some((p) => (s.heavy?.[p] ?? 0) > 0); b.has = leak ? Math.min(b.has, now) * 0.9 : beans && this.steps > 40 ? /* Beans that were pressed closer together stay so, and take up to a fifth less room. */ Math.max(all * 0.8, Math.min(b.has, all, now * 1.004)) : Math.min(all, Math.max(b.has, now) + all / 20); this.bagAim[i * 2] = b.has; this.bagAim[i * 2 + 1] = full > 0 && !(leak && b.has < b.most * 0.1) ? (b.of.some((p) => (s.heavy?.[p] ?? 0) > 0) ? /* Beans have air between them, so they give way. */ 3e-4 : 1.5e-6) : 1e9; }); this.set({ bags: on });
  }
  /** How much each thread can take. Each has its own strength and some places are worn thinner than others, so tears run crooked. */
  private strength(s: Scene) {
    const { m, ta, tb, ts, on } = this, { of, uv, lot, room } = m; on.clear(); const lines = (s.lines ?? []).map((l) => ({ l, at: this.astray(l) })); if (this.thin.length < room) this.thin = new Float64Array(room); for (; this.thins < m.n; this.thins++) { const a = this.thins, k = of[a], g = m.gap[k] * 5; this.thin[a] = 0.5 + 0.5 * lattice(uv[a * 2] / g + 3.7, uv[a * 2 + 1] / g + 1.3, 5 + k * 9.1); }
    for (let i = 0; i < this.straight; i++) {
      const a = ta[i], b = tb[i]; if (a >= room) continue; const k = of[a], f = s.pieces[k].fabric, thin = f.uneven > 0 ? this.thin[a] : 0, by = 1 - f.uneven * (0.225 * (lot[a] + lot[b]) + 0.75 * thin); let most = f.tear > 0 ? f.tear * by : Infinity;
      for (const { l, at } of lines) { if (l.piece !== k) continue; const [p, d] = at(uv[a * 2], uv[a * 2 + 1]), [q, e] = at(uv[b * 2], uv[b * 2 + 1]), t = (p + q) / 2; if (t < 0 || t > 1) continue; if (l.holds) { if (Math.min(Math.abs(d), Math.abs(e)) < l.wide) { most = Infinity; break; } } else if (l.weak > 0 && d > 0 !== e > 0) { on.add(i); most = Math.min(most, (f.tear > 0 ? f.tear : 0.5) * by * (1 - 0.97 * l.weak)); } }
      ts[i] = most;
    }
    this.lined = lineSays(s);
  }
  /** Threads that a weak line goes over. */ private on = new Set<number>(); private lined = ''; /** How far each line was open. */ private open: number[] = [];
  /** For a place on the sheet in metres: how far along a line it is, as a share of it, and how far off to which side, in metres. */
  private astray(l: TearLine) {
    const [w, h] = this.m.size[l.piece] ?? [1, 1], x = l.from[0] * w, y = l.from[1] * h, dx = l.to[0] * w - x, dy = l.to[1] * h - y, long = Math.max(1e-6, Math.sqrt(dx * dx + dy * dy)), a = dx / long, b = dy / long, much = l.wander * Math.min(0.25, long * 0.25);
    return (u: number, v: number): [number, number] => { const p = (u - x) * a + (v - y) * b, z = p / 0.2, ease = Math.min(1, Math.max(0, p / 0.1)); return [p / long, (v - y) * a - (u - x) * b - (much ? much * ease * (0.7 * lattice(z, 0.5, 11 + l.piece) + 0.3 * lattice(z * 3.1, 4.5, 3) + 0.14 * lattice(z * 9, 8.5, 7)) : 0)]; };
  }
  /** Opens tear lines as far as they say, whether anybody pulls or not. */
  private unzip(s: Scene): boolean {
    let some = false; const { m } = this; for (const c of s.cutAt ?? []) { const held = m.laid[c.piece]?.held; if (!held || this.snapped.has(c.piece)) continue; this.snapped.add(c.piece); const [a, b] = held, d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = d[0] * d[0] + d[1] * d[1] + d[2] * d[2], along = (i: number) => ((m.x[i * 3] - a[0]) * d[0] + (m.x[i * 3 + 1] - a[1]) * d[1] + (m.x[i * 3 + 2] - a[2]) * d[2]) / l, cuts: [number, number][] = []; for (let i = 0; i + 1 < m.strands.length; i++) { const p = m.strands[i], q = m.strands[i + 1]; if (p >= 0 && q >= 0 && m.of[p] === c.piece && along(p) < c.at !== along(q) < c.at) cuts.push([p, q]); } for (const [p, q] of cuts) some = m.snap(p, q) || some; } (s.lines ?? []).forEach((l, n) => {
      const from = this.open[n] ?? 0; if (l.holds || l.open <= from || !m.size[l.piece]) return; this.open[n] = l.open; const at = this.astray(l), { uv, quads: q } = m, end = l.open >= 1 ? 1.02 : l.open, near = m.gap[l.piece] * 1.6, first = from > 0 ? from : -0.02;
      const side = (k: number) => at((uv[q[k * 4] * 2] + uv[q[k * 4 + 2] * 2]) / 2, (uv[q[k * 4] * 2 + 1] + uv[q[k * 4 + 2] * 2 + 1]) / 2)[1] > 0;
      for (let i = 0, all = m.n; i < all; i++) { if (m.of[i] !== l.piece) continue; const [t, d] = at(uv[i * 2], uv[i * 2 + 1]); if (t < first || t >= end || Math.abs(d) > near) continue; const c = m.part(i, side); if (c < 0) continue; this.twin(i, c); some = true; for (let e = 0; e < 4; e++) { const o = m.nb[i * 4 + e]; if (o >= 0) m.tip[o] = 3; } }
    }); if (some) m.near(); return some;
  }
  private snapped = new Set<number>();
  /** A new point begins as the one it comes from. */
  private twin(i: number, c: number) { for (const l of [this.x, this.p, this.v, this.seen, this.from, this.wind, this.air]) l.copyWithin(c * 4, i * 4, i * 4 + 4); this.begun.copyWithin(c * 3, i * 3, i * 3 + 3); this.w[c] = this.w[i]; this.free[c] = this.free[i]; this.taut[c] = this.taut[i]; }
  /** Ties two pieces together where they touch, or an edge to whatever of the other one is closest. */
  private tie(k: Seam, seam: number, l: { a: number; b: number; k: number }[]) {
    const [p, q] = k.aSide > 3 && !k.touch ? [{ of: k.b, side: k.bSide }, k.a] : [{ of: k.a, side: k.touch ? 4 : k.aSide }, k.b], e = this.m.edge(p.of, p.side), part = k.part ?? [0, 1], n = e.length - 1, own = k.touch ? e : e.slice(Math.round(part[0] * n), Math.round(part[1] * n) + 1), all = this.m.edge(q, 4), /* A rope with few points has one half a gap away. */ near = k.touch ? Math.max(0.012, this.m.laid[q]?.strands.length ? this.m.gap[q] * 0.55 : 0) : Infinity;
    for (const i of own) { let best = -1, d = near; for (const j of all) { const w = this.way(i, j); if (w < d) { d = w; best = j; } } if (best >= 0) l.push({ a: i, b: best, k: seam }); }
  }
  /** Which points of two edges belong together. */
  private sew(s: Scene) {
    const l: { a: number; b: number; k: number }[] = []; s.seams.forEach((k, seam) => { if (k.whole || k.onto) { const o = this.m.first[k.a]; let ties = 0; for (let i = 0; i < k.a; i++) ties += this.m.laid[i]?.ties?.length ?? 0; const own = this.m.laid[k.a], at = own?.onto ?? own?.sewn?.length ?? 0; for (const [a, b] of (k.onto ? own?.sewn?.slice(at) : own?.sewn?.slice(0, at)) ?? []) l.push({ a: a + o, b: b < 0 ? b - ties : b + o, k: seam }); return; } if (k.touch || k.aSide > 3 || k.bSide > 3) { this.tie(k, seam, l); return; } const a = this.m.edge(k.a, k.aSide), b = this.m.edge(k.b, k.bSide); if (!a.length || !b.length) return; if (k.flip) b.reverse(); if (k.part) for (const e of [a, b]) { const n = e.length - 1, [u, v] = k.part; e.splice(0, e.length, ...e.slice(Math.round(u * n), Math.round(v * n) + 1)); } const long = a.length >= b.length ? a : b, short = long === a ? b : a; long.forEach((i, q) => { const j = short[Math.round((q / Math.max(1, long.length - 1)) * (short.length - 1))]; if (i !== j) l.push({ a: i, b: j, k: seam }); }); });
    this.sa = this.list('sa', l.length) as Int32Array; this.sb = this.list('sb', l.length) as Int32Array; this.sg = this.list('sg', l.length) as Float32Array; this.ss = this.list('ss', l.length) as Float32Array; this.sp = this.list('sp', l.length) as Float32Array; this.sc = this.list('sc', l.length) as Int32Array; this.st = this.list('st', l.length) as Float32Array; this.sd = this.list('sd', l.length) as Int32Array; this.sr = this.list('sr', l.length) as Float32Array; const { x } = this, T = this.m.ties, U = this.m.thirds;
    l.forEach((q, i) => { this.sa[i] = q.a; this.sd[i] = q.a; this.sr[i] = 0; if (q.b >= 0) { this.sb[i] = this.sc[i] = q.b; this.st[i] = 0; this.sg[i] = this.way(q.a, q.b); return; } const o = (-1 - q.b) * 3, b = T![o], c = T![o + 1], t = T![o + 2], f = U ? U[(-1 - q.b) * 2] : -1, r = f < 0 ? 0 : U![(-1 - q.b) * 2 + 1]; if (r) { this.sd[i] = f; this.sr[i] = r; } const d = [0, 1, 2].map((e) => x[q.a * 4 + e] - x[b * 4 + e] * (1 - t - r) - x[c * 4 + e] * t - (r ? x[f * 4 + e] * r : 0)); this.sb[i] = b; this.sc[i] = c; this.st[i] = t; this.sg[i] = Math.sqrt(d[0] * d[0] + d[1] * d[1] + d[2] * d[2]); }); this.seamOf = l.map((q) => q.k); this.sewnTo = l.map((q) => q.b); this.wide0 = this.sg.slice(); this.set({ sewn: l.length });
  }
  private way(i: number, j: number) { const { x } = this, a = x[i * 4] - x[j * 4], b = x[i * 4 + 1] - x[j * 4 + 1], c = x[i * 4 + 2] - x[j * 4 + 2]; return Math.sqrt(a * a + b * b + c * c); }
  /** Points that a seam holds together. Below 0 the second one is a place in `ties` of the net, from -1 on. */
  sewn(): [number, number][] { return this.seamOf.flatMap((_, i) => (this.sg[i] === 0 ? [[this.sa[i], this.sewnTo[i]] as [number, number]] : [])); }

  /** Goes on from a moment of another one that is made of the same pieces: where every point is now, where it was one step ago, and how it is torn. */
  goOn(x: Float32Array, was: Float32Array, sewn: Int32Array, time: number, torn?: Torn) {
    const { m } = this; if (torn) { const own = new Map<number, number>(), key = (i: number) => (m.of[i] * 4096 + m.at[i * 2]) * 4096 + m.at[i * 2 + 1]; for (let i = 0; i < m.n; i++) if (!own.has(key(i))) own.set(key(i), i); const begun = this.begun.slice(); for (const k of ['uv', 'at', 'of', 'quads', 'nb', 'tip', 'worn'] as const) (m[k] as Int32Array).set(torn[k] as Int32Array); m.strands = torn.strands; m.girths = torn.girths; m.n = torn.n; m.count = torn.count; m.version += torn.version; for (let i = 0; i < m.n; i++) { const o = own.get(key(i)); if (o !== undefined) for (let k = 0; k < 3; k++) this.begun[i * 3 + k] = begun[o * 3 + k]; } }
    for (let i = 0; i < m.n * 4; i++) { const on = (i & 3) < 3; this.x[i] = this.p[i] = on ? x[i] : 0; this.v[i] = on ? (x[i] - was[i]) * RATE : 0; } this.aired = false; const closed = new Set<string>(); for (let i = 0; i < sewn.length; i += 2) closed.add(`${sewn[i]}/${sewn[i + 1]}`); for (let i = 0; i < this.seamOf.length; i++) if (closed.has(`${this.sa[i]}/${this.sewnTo[i]}`)) this.sg[i] = 0;
    this.steps = 1000; this.time = time; this.built = -1; this.set({ stale: 1 });
  }

  /** What the pins hold, and where they want it. */
  private pin(s: Scene) {
    const { m, x, w } = this; for (let i = 0; i < m.n; i++) w[i] = this.free[i];
    s.pieces.forEach(({ pins }, k) => pins.forEach((pin, j) => {
      const key = `${k}/${j}`; if (!pin.on) { this.held.delete(key); return; } let l = this.held.get(key); const here = (i: number): V3 => [x[i * 4], x[i * 4 + 1], x[i * 4 + 2]];
      if (!l) {
        if (pin.shape) { const to = posed(pin.shape); l = []; for (let i = 0; i < m.n; i++) if (m.of[i] === k && dents(pin.shape, to, here(i)).d < m.thick) l.push({ i, at: to.into(here(i)) }); }
        else { const all = [0, 1, 2, 3], e = pin.how === 'ends' ? m.ends(k, pin.side) : pin.how === 'middle' ? m.middle(k) : pin.how === 'corners' ? (pin.side > 3 ? all : [pin.side]).flatMap((q) => m.corners(k, q)) : (pin.side > 3 ? all : [pin.side]).flatMap((q) => m.edge(k, q)), many = Math.max(1, Math.round(pin.many)), got = pin.how === 'points' ? Array.from({ length: many }, (_, q) => e[many < 2 ? e.length >> 1 : Math.round((q / (many - 1)) * (e.length - 1))]) : e; const near = pin.how === 'edge' || !(pin.wide > 0) ? got : got.flatMap((c) => { const o: number[] = []; for (let i = 0; i < m.n; i++) { const du = m.uv[i * 2] - m.uv[c * 2], dv = m.uv[i * 2 + 1] - m.uv[c * 2 + 1]; if (m.of[i] === k && du * du + dv * dv <= pin.wide * pin.wide) o.push(i); } return o; }); l = [...new Set(near)].map((i) => ({ i, at: here(i) })); if (pin.worn && s.bodies?.length) this.wear(l, pin.gather, s.bodies); }
        this.held.set(key, l);
      }
      const mid = l.reduce<V3>((a, q) => [a[0] + q.at[0] / l.length, a[1] + q.at[1] / l.length, a[2] + q.at[2] / l.length], [0, 0, 0]), to = pin.shape ? posed(pin.shape) : posed({ pos: [mid[0] + pin.move[0], mid[1] + pin.move[1], mid[2] + pin.move[2]], turn: pin.turn, size: [1, 1, 1] });
      for (const { i, at, on } of l) {
        if (on) { const b = s.bodies?.[on.body]; if (!b) continue; const q: V3 = [0, 0, 0], o: V3 = [0, 0, 0]; on.f.forEach((f, e) => { for (let a = 0; a < 3; a++) { q[a] += b.x[f * 3 + a] * on.k[e]; o[a] += b.n[f * 3 + a] * on.k[e]; } }); const own = Math.sqrt(o[0] * o[0] + o[1] * o[1] + o[2] * o[2]) + 1e-9; if (!on.off) { /* The points of the body do not lie where the cloth begins, so how far it is beside them stays. */ const l = o[0] * o[0] + o[1] * o[1] + o[2] * o[2] + 1e-9, r = [0, 1, 2].map((a) => at[a] - q[a]), d = (r[0] * o[0] + r[1] * o[1] + r[2] * o[2]) / l, off = r.map((v, a) => v - o[a] * d), much = Math.sqrt(off[0] * off[0] + off[1] * off[1] + off[2] * off[2]); on.off = off.map((v) => (much > 0.03 ? (v * 0.03) / much : v)) as V3; on.far = d * own > 0.004 && d * own < 0.025 ? d * own : m.thick + 0.004; } const far = on.far! / own; this.from.set([q[0] + on.off[0] + o[0] * far, q[1] + on.off[1] + o[1] * far, q[2] + on.off[2] + o[2] * far], i * 4); w[i] = 0; continue; }
        const g = pin.shape ? at : ([(at[0] - mid[0]) * pin.gather, at[1] - mid[1], (at[2] - mid[2]) * pin.gather] as V3), q = to.out(g); if (pin.shape) for (let a = 0; a < 3; a++) q[a] += pin.move[a]; this.from.set(q, i * 4); w[i] = 0;
      }
    }));
  }
  /** Finds the places on the bodies that points are held to: between the four points of the mesh that are closest. */
  private wear(l: { i: number; at: V3; on?: { body: number; f: number[]; k: number[]; off?: V3; far?: number } }[], gather: number, bodies: Skinned[]) {
    const mid = [0, 1, 2].map((a) => l.reduce((s, q) => s + q.at[a], 0) / l.length); for (const q of l) { const p = [mid[0] + (q.at[0] - mid[0]) * gather, q.at[1], mid[2] + (q.at[2] - mid[2]) * gather]; let best = Infinity; bodies.forEach((b, body) => { const near: [number, number][] = []; for (const f of b.firm) { const x = b.x[f * 3] - p[0], y = b.x[f * 3 + 1] - p[1], z = b.x[f * 3 + 2] - p[2], d = x * x + y * y + z * z; if (near.length < 9 || d < near[8][0]) { near.push([d, f]); near.sort((a, c) => a[0] - c[0]); near.length = Math.min(9, near.length); } } if (!near.length || near[0][0] >= best) return; best = near[0][0]; /* Only the side of the body it lies on: an arm beside the hip must not take the waistband along. */ const o = near[0][1] * 3, same = near.filter(([, f]) => b.n[f * 3] * b.n[o] + b.n[f * 3 + 1] * b.n[o + 1] + b.n[f * 3 + 2] * b.n[o + 2] > 0).slice(0, 4), k = same.map(([d]) => 1 / (d + 1e-6)), all = k.reduce((a, c) => a + c, 0); q.on = { body, f: same.map(([, f]) => f), k: k.map((c) => c / all) }; }); }
  }
  /** The point of a sheet that lies closest to a place on it, as shares of its width and height. */
  private closest([piece, a, b]: [number, number, number]): number { const { m } = this, size = m.size[piece]; let best = -1, near = Infinity; if (size) for (let i = 0; i < m.n; i++) { if (m.of[i] !== piece) continue; const u = m.uv[i * 2] - a * size[0], v = m.uv[i * 2 + 1] - b * size[1], d = u * u + v * v; if (d < near) { near = d; best = i; } } return best; }
  /** What fingers hold. They pull no faster than a hand would. */
  private hold(s: Scene) {
    const { x, w, m, hands } = this, solid = s.hands?.length ? s.solids.map(({ shape }) => ({ shape, to: posed(shape) })) : [], /* A hand cannot take cloth through a thing either. */ out = (p: V3) => { for (const { shape, to } of solid) { const { d, n } = dents(shape, to, p); if (d < m.thick) for (let e = 0; e < 3; e++) p[e] += n[e] * (m.thick - d); } }; for (const id of hands.keys()) if (!s.hands?.some((h) => h.id === id)) hands.delete(id);
    for (const h of s.hands ?? []) { let g = hands.get(h.id); if (!g) { const o = h.i ?? this.closest(h.spot!); if (o < 0) continue; const c: V3 = [x[o * 4], x[o * 4 + 1], x[o * 4 + 2]], l: { i: number; by: V3 }[] = []; for (let i = 0; i < m.n; i++) { const du = m.uv[i * 2] - m.uv[o * 2], dv = m.uv[i * 2 + 1] - m.uv[o * 2 + 1]; if (m.of[i] === m.of[o] && du * du + dv * dv <= h.wide * h.wide) l.push({ i, by: [x[i * 4] - c[0], x[i * 4 + 1] - c[1], x[i * 4 + 2] - c[2]] }); } hands.set(h.id, (g = { at: c, from: [...c], l })); }
      const k0 = h.gone ?? 1, d = h.to.map((q, e) => g.from[e] + (q - g.from[e]) * k0 - g.at[e]) as V3, far = Math.sqrt(d[0] * d[0] + d[1] * d[1] + d[2] * d[2]), k = far > 0.06 ? 0.06 / far : 1, parts = Math.max(1, Math.ceil((far * k) / 0.01)); for (let q = 0; q < parts; q++) { for (let e = 0; e < 3; e++) g.at[e] += (d[e] * k) / parts; out(g.at); }
      for (const { i, by } of g.l) { const q: V3 = [g.at[0] + by[0], g.at[1] + by[1], g.at[2] + by[2]]; out(q); this.from.set(q, i * 4); w[i] = 0; } }
  }
  /** Points close to what is held, or to where it lies on something, count as heavier when threads are pulled right. So the cloth follows its pins at once, and does not get long there. */
  private lean() {
    const { m, w, ws, lain } = this, { nb } = m; if (this.near.length < m.n) this.near = new Uint8Array(m.room); const d = this.near.fill(LEAN); let now: number[] = []; const from: number[][] = Array.from({ length: LEAN }, () => []);
    if (this.sacks.length) { if (this.rest.length < m.room) this.rest = new Uint8Array(m.room); for (let i = 0; i < m.n; i++) this.rest[i] = lain[i] ? 1 : 0; }
    for (let i = 0; i < m.n; i++) { if (w[i] === 0) { d[i] = 0; from[0].push(i); } else if (lain[i]) { d[i] = LIES; from[LIES].push(i); } } lain.fill(0);
    for (let k = 0; k < LEAN - 1; k++) { now = now.concat(from[k]); const next: number[] = []; for (const i of now) if (d[i] === k) for (let e = 0; e < 4; e++) { const j = nb[i * 4 + e]; if (j >= 0 && d[j] > k + 1) { d[j] = k + 1; next.push(j); } } now = next; }
    for (let i = 0; i < m.n; i++) ws[i] = (w[i] * d[i]) / LEAN;
  }
  /** What the air does to ropes, and how a light gas lifts what it is in. */
  private breeze(s: Scene) {
    const { m, x, v, w, wind, air } = this, { strands: l } = m; for (let i = 0, g = 0; i < l.length; i++) { const a = l[i]; if (a < 0) { g++; continue; } const b = l[i + 1] >= 0 ? l[i + 1] : l[i - 1]; if (b === undefined || b < 0 || !w[a] || !(s.air > 0)) continue; const o = a * 4, e = b * 4; let r0 = wind[o] - v[o], r1 = wind[o + 1] - v[o + 1], r2 = wind[o + 2] - v[o + 2]; const t0 = x[e] - x[o], t1 = x[e + 1] - x[o + 1], t2 = x[e + 2] - x[o + 2], d = (r0 * t0 + r1 * t1 + r2 * t2) / (t0 * t0 + t1 * t1 + t2 * t2 + 1e-12) * 0.9; r0 -= t0 * d; r1 -= t1 * d; r2 -= t2 * d;
      const fast = Math.sqrt(r0 * r0 + r1 * r1 + r2 * r2), k = Math.min(20, 0.65 * HEAVY * s.air * m.girths[g] * m.apart(a, b) * fast * w[a]); air[o] += r0 * k; air[o + 1] += r1 * k; air[o + 2] += r2 * k; }
    s.lift?.forEach((up, k) => { const b = this.sacks.find((q) => q.of.includes(k)); if (!up || !b) return; /* The gas in it and the air that goes along with it weigh more than the skin does. That is why it is slow. */ let mass = 0; for (let i = 0; i < m.n; i++) if (b.of.includes(m.of[i]) && w[i] > 0) mass += 1 / w[i]; const push = (up * 1.02 * 9.81 * b.has) / Math.max(1e-6, mass) + s.gravity * Math.min(1, up); for (let i = 0; i < m.n; i++) if (b.of.includes(m.of[i]) && w[i] > 0) air[i * 4 + 1] += push; });
  }
  private near = new Uint8Array(0); private lain!: Float32Array; private skinAt!: Float32Array; private skinOut!: Float32Array; private skinGo!: Float32Array; private wall!: Float32Array; private skinWay!: Float32Array; private skinCell!: Int32Array; private near_: (...n: number[]) => void; private worn: { x: Float32Array }[] = [];
  private hands = new Map<number | string, { at: V3; from: V3; l: { i: number; by: V3 }[] }>();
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
    this.breeze(s);
    const beans = !!this.sacks.length && !!s.heavy?.some((p) => p > 0); if (beans) { this.bean.fill(0); this.press(s, air); } this.set({ beans: beans ? 1 : 0 });
    if (s.puff?.some((p) => p)) { const { w, quads: q, of } = this; for (let k = 0; k < m.count; k++) { const o = k * 4, p = s.puff[of[q[o]]] ?? 0; if (!p) continue; const [a, b, c, d] = [q[o] * 4, q[o + 1] * 4, q[o + 2] * 4, q[o + 3] * 4], e0 = x[c] - x[a], e1 = x[c + 1] - x[a + 1], e2 = x[c + 2] - x[a + 2], f0 = x[d] - x[b], f1 = x[d + 1] - x[b + 1], f2 = x[d + 2] - x[b + 2], z = p / 8, n0 = (e1 * f2 - e2 * f1) * z, n1 = (e2 * f0 - e0 * f2) * z, n2 = (e0 * f1 - e1 * f0) * z; for (const i of [a, b, c, d]) { const g = w[i / 4]; air[i] += n0 * g; air[i + 1] += n1 * g; air[i + 2] += n2 * g; } } }
  }
  /** Clothes that are taken in: threads there get shorter, and pull no harder than elastic does. */
  private fitted = ''; private long0?: { tl: Float32Array; tk: Float32Array; tm: Float32Array; ll: Float32Array }; private begun!: Float32Array;
  private fit(s: Scene) {
    const l = (s.fits ?? []).filter((q) => q.much), say = l.length ? JSON.stringify([this.m.version, l]) : ''; if (say === this.fitted) return; this.fitted = say; if (!say && !this.long0) return; const { m, tl, tk, ta, tb } = this, tm = this.tm, ll = this.ll; this.long0 ??= { tl: tl.slice(), tk: tk.slice(), tm: tm.slice(), ll: ll.slice() }; const was = this.long0; tl.set(was.tl); tk.set(was.tk); tm.set(was.tm); ll.set(was.ll);
    const at = (i: number): V3 => [this.begun[i * 3], this.begun[i * 3 + 1], this.begun[i * 3 + 2]]; let out = 0;
    for (const q of l) { const f = fitAt(q), much = new Float32Array(m.n); let low = Infinity; for (let i = 0; i < m.n; i++) if (m.of[i] === q.piece && Math.abs(this.begun[i * 3]) < 0.25) low = Math.min(low, this.begun[i * 3 + 1]); for (let i = 0; i < m.n; i++) if (m.of[i] === q.piece) much[i] = q.much * f(at(i), low); out = Math.max(out, -q.much);
      for (let i = 0; i < ta.length; i++) { const a = ta[i], b = tb[i]; if (a >= m.room || m.of[a] !== q.piece) continue; const k = (much[a] + much[b]) / 2; if (!k) continue; const g = k * along(q, at(a), at(b)); tl[i] *= 1 - g; if (g > 0) tk[i] = Math.max(tk[i], 1 / 300); else tm[i] *= 1 - g; } }
    if (out > 0) for (let i = 0; i < ll.length; i++) ll[i] *= 1 + out;
  }
  /** Whether the air has flowed around it already. */
  private aired = false;
  step(s: Scene) {
    const { m, w, ws, ta, tb } = this, fine = Math.min(64, Math.max(4, Math.round((s.fine * Math.max(1, this.long_ / 60)) / 4) * 4)), long = Math.min(1.6, Math.max(0.01, s.pace ?? 1)), h = long / RATE / fine, soft = 1 / (h * h);
    this.slit(s); const same = this.built === m.version && this.aired; this.aired = true; if (this.built !== m.version) this.thread(s); this.fit(s); this.pin(s); this.hold(s); this.lean(); this.blow(s); this.fill(s); this.shapes(s, fine); this.lay(s);
    // How much each thread and each bend moves for how far it is off stays the same for all small steps.
    for (let i = 0; i < this.ti.length; i++) { const sum = ws[ta[i]] + ws[tb[i]]; this.ti[i] = sum > 0 ? 1 / (sum + this.tk[i] * this.tl[i] * soft) : 0; } 
    // Bending comes to rest at most by a fifth in each small step. More would shake it up instead, because each bend only knows its own three points.
    for (let i = 0; i < this.bi.length; i++) { const sum = w[this.ba[i]] + 4 * w[this.bm[i]] + w[this.bb[i]]; if (!sum || this.bk[i] === Infinity) { this.bi[i] = 0; continue; } const give = this.bk[i] * soft, rub = (this.bc[i] / h) * sum, calm = Math.min(0.2, rub / (rub + sum + give)); this.bt[i] = calm / sum; this.bi[i] = (1 - calm) / (sum + give) + calm / sum; } this.seamOf.forEach((k, i) => { const q = s.seams[k]; /* It waited open until now. */ if (q?.on && this.ss[i] < 0) this.wide0[i] = this.sg[i]; this.ss[i] = q?.on ? Math.max(1e-3, q.takes ? this.wide0[i] / q.takes : q.speed) : -1; });
    this.set({ h, fine, gravity: s.gravity, drag: s.air * HEAVY * 0.5, slow: (1 - Math.min(0.5, 0.06 * h * s.air)) * (s.slides ? 1 - Math.min(0.5, 12 * h * s.slides) : 1), cap: (this.spacing * 0.9) / h, floorRough: s.floorRough, self: s.self ? 1 : this.m.rels ? 2 : 0, floor: s.floor ? 1 : 0, back: this.steps & 1, fresh: same ? 0 : 1 }); this.run(); this.under(); if (s.sewing !== undefined) this.carry(s.sewing); if (this.m.overs && this.up !== (s.sewing !== undefined && s.sewing < 1)) this.sides(!this.up);
    this.steps++; this.time += long / RATE; const ripped = (this.steps & 1) === 0 && this.rip(s); if (this.unpick(s) || ripped) this.thread(s); this.feel(s);
  }
  /** Clothes over clothes. Points can slip between points where an arm presses on them, so after each step whatever looks out of the piece above it goes back under it. A piece lies above those that come after it. Only cloth that faces the same way counts, so a sleeve beside the hip does not pull at it. */
  private under() {
    const { m, x, w } = this, l = m.laid.flatMap((q, k) => (q?.ease || q?.flat ? [k] : [])); if (l.length < 2) return; const C = 0.03, q = m.quads, T = m.thick; if (this.part_?.length !== m.n) this.part_ = this.facing_ = this.next_ = undefined; const n = (this.facing_ ??= new Float64Array(m.n * 3)), next = (this.next_ ??= new Int32Array(m.n)), part = (this.part_ ??= new Uint8Array(m.n));
    for (let u = 1; u < l.length; u++) {
      // Only where the two reach the same height, and there only the cells around them.
      const low = [1e9, 1e9, 1e9], high = [-1e9, -1e9, -1e9]; let foot = 1e9; part.fill(0); for (let i = 0; i < m.n; i++) { const k = l.indexOf(m.of[i]); if (k >= 0 && k <= u) { part[i] = k < u ? 1 : 2; if (k < u) foot = Math.min(foot, x[i * 4 + 1]); } }
      for (let i = 0; i < m.n; i++) if (part[i] === 2) { if (x[i * 4 + 1] < foot - C) { part[i] = 0; continue; } for (let a = 0; a < 3; a++) { const v = x[i * 4 + a]; if (v < low[a]) low[a] = v; if (v > high[a]) high[a] = v; } } if (low[0] > high[0]) continue;
      const X = Math.ceil((high[0] - low[0]) / C) + 3, Y = Math.ceil((high[1] - low[1]) / C) + 3, Z = Math.ceil((high[2] - low[2]) / C) + 3, on = (o: number, a: number) => Math.floor((x[o + a] - low[a]) / C) + 1, first = new Int32Array(X * Y * Z).fill(-1);
      for (let i = m.n - 1; i >= 0; i--) { if (part[i] !== 1) continue; const a = on(i * 4, 0), b = on(i * 4, 1), c = on(i * 4, 2); if (a < 0 || b < 0 || c < 0 || a >= X || b >= Y || c >= Z) { part[i] = 0; continue; } const k = (c * Y + b) * X + a; next[i] = first[k]; first[k] = i; }
      for (let again = 0; again < 2; again++) {
        n.fill(0); for (let k = 0; k < m.count * 4; k += 4) { if (!(part[q[k]] | part[q[k + 1]] | part[q[k + 2]] | part[q[k + 3]])) continue; const a = q[k] * 4, b = q[k + 1] * 4, c = q[k + 2] * 4, d = q[k + 3] * 4, e0 = x[c] - x[a], e1 = x[c + 1] - x[a + 1], e2 = x[c + 2] - x[a + 2], f0 = x[d] - x[b], f1 = x[d + 1] - x[b + 1], f2 = x[d + 2] - x[b + 2], n0 = e1 * f2 - e2 * f1, n1 = e2 * f0 - e0 * f2, n2 = e0 * f1 - e1 * f0; for (let e = 0; e < 4; e++) { const o = q[k + e] * 3; n[o] += n0; n[o + 1] += n1; n[o + 2] += n2; } }
        for (let i = 0; i < m.n; i++) {
          if (part[i] !== 2) continue; const o = i * 4, h = i * 3, a = on(o, 0), b = on(o, 1), c = on(o, 2); let near = C * C, best = -1;
          for (let z = Math.max(0, c - 1); z <= c + 1 && z < Z; z++) for (let y = Math.max(0, b - 1); y <= b + 1 && y < Y; y++) for (let v = Math.max(0, a - 1); v <= a + 1 && v < X; v++) for (let j = first[(z * Y + y) * X + v]; j >= 0; j = next[j]) { const d0 = x[o] - x[j * 4], d1 = x[o + 1] - x[j * 4 + 1], d2 = x[o + 2] - x[j * 4 + 2], d = d0 * d0 + d1 * d1 + d2 * d2; if (d < near && n[j * 3] * n[h] + n[j * 3 + 1] * n[h + 1] + n[j * 3 + 2] * n[h + 2] > 0) { near = d; best = j; } }
          if (best < 0) continue; const p = best * 4, g = best * 3, size = Math.sqrt(n[g] * n[g] + n[g + 1] * n[g + 1] + n[g + 2] * n[g + 2]), far = ((x[o] - x[p]) * n[g] + (x[o + 1] - x[p + 1]) * n[g + 1] + (x[o + 2] - x[p + 2]) * n[g + 2]) / size + T, sum = w[i] + w[best]; if (!(far > 0) || !sum) continue;
          const go = Math.min(far, 0.012) / size, mine = w[i] / sum; for (let e = 0; e < 3; e++) { x[o + e] -= n[g + e] * go * mine; x[p + e] += n[g + e] * go * (1 - mine); }
        }
      }
    }
  }
  private rel?: Int32Array; private up = false;
  /** Tells which sheet stays on which side of which. While collars stand up, what is beyond their folds has no side yet. */
  private sides(up: boolean) { this.up = up; const { m, rel } = this, l = m.overs; rel?.fill(0); for (const [a, b, side] of m.rels ?? []) if (a < 64 && b < 64 && !(up && (l?.includes(a) || l?.includes(b)))) rel![a * 64 + b] = side; }
  /** Puts what stands on a neckline where that is now. */
  private carry(how: number) {
    const turn = Math.min(1, how), hold = Math.min(1, 2 - how), free = 1 - hold;
    const { m, x, p, v } = this, l = m.carried, S = 10; if (!l) return; let c0 = 0, c2 = 0; const n = l.length / S; for (let k = 0; k < l.length; k += S) { c0 += x[l[k + 1] * 4] / n; c2 += x[l[k + 1] * 4 + 2] / n; }
    for (let k = 0; k < l.length; k += S) { const o = l[k] * 4, a = l[k + 1] * 4, b = l[k + 2] * 4, w = l[k + 3], c = l[k + 4] * 4, d = l[k + 5] * 4, z = l[k + 6], t = l[k + 7], far = l[k + 9], h = l[k + 8] - far, at = [0, 1, 2].map((e) => (x[a + e] * (1 - w) + x[b + e] * w) * (1 - t) + (x[c + e] * (1 - z) + x[d + e] * z) * t), q0 = at[0] - c0, q2 = at[2] - c2, r = Math.sqrt(q0 * q0 + q2 * q2) || 1;
      const co = Math.cos(OVER * turn), si = Math.sin(OVER * turn), up = 0.98 * (h + far * co) - 0.2 * far * si, out = 0.2 * (h + far * co) + 0.98 * far * si; for (const [e, to] of [at[0] + (q0 / r) * out, at[1] + up, at[2] + (q2 / r) * out].entries()) { x[o + e] = p[o + e] = x[o + e] * free + to * hold; v[o + e] *= free; } }
  }
  private facing_?: Float64Array; private next_?: Int32Array; private part_?: Uint8Array;
  /** Where each thing is at every small step. */
  /** Finds the skin of a body that is closest to each point. A few points of the mesh together make it smooth between them. */
  private lay(s: Scene) {
    const many = s.bodies?.length ?? 0; this.set({ walls: many ? 1 : 0 }); if (!many) { this.worn = []; return; }
    const C = 0.05, q = s.bodies!, seen = this.skinAt, side = this.skinOut, gone = this.skinGo, l = [1e9, 1e9, 1e9], h = [-1e9, -1e9, -1e9]; const from = q.map((b, o) => (this.worn[o]?.x.length === b.x.length ? this.worn[o].x : b.x)); q.forEach((b, o) => { for (const f of b.firm) for (let a = 0; a < 3; a++) { const v = from[o][f * 3 + a]; if (v < l[a]) l[a] = v; if (v > h[a]) h[a] = v; } });
    // A body that is spread out wide gets larger cells, so that they fit into the room there is.
    let size = C; const cells = (a: number) => Math.ceil((h[a] - l[a]) / size) + 5; while (cells(0) * cells(1) * cells(2) >= this.skinCell.length) size *= 1.25; const [X, Y, Z] = [cells(0), cells(1), cells(2)], [l0, l1, l2] = l.map((v) => v - size * 2), start = this.skinCell.fill(0), of = (o: number, f: number) => (Math.floor((from[o][f * 3 + 2] - l2) / size) * Y + Math.floor((from[o][f * 3 + 1] - l1) / size)) * X + Math.floor((from[o][f * 3] - l0) / size);
    q.forEach((b, o) => { for (const f of b.firm) start[of(o, f) + 1]++; }); for (let i = 0; i < X * Y * Z; i++) start[i + 1] += start[i]; const next = start.slice(0, X * Y * Z);
    q.forEach((b, o) => { const was = from[o]; for (const f of b.firm) { const k = next[of(o, f)]++ * 4, e = f * 3; if (k + 3 >= seen.length) continue; for (let a = 0; a < 3; a++) { seen[k + a] = was[e + a]; side[k + a] = b.n[e + a]; gone[k + a] = b.x[e + a] - was[e + a]; } gone[k + 3] = b.arms?.[f] ?? 0; side[k + 3] = b.rough * (s.slides ? 1 - s.slides : 1); } if (this.worn[o]?.x.length === b.x.length) this.worn[o].x.set(b.x); else this.worn[o] = { x: b.x.slice() }; });
    this.near_(X, Y, Z, l0, l1, l2, size, 0.07);
    // Between points that are far apart cloth runs straight, and a knee would look out of it. So coarse cloth keeps more distance: as much as a bow of 3 cm stands out between two of its points.
    const { m } = this, wall = this.wall, out = this.skinWay, more = m.gap.map((g) => Math.max(0, (g * g) / 0.25 - 0.001)); if (more.some((q) => q > 0)) for (let i = 0; i < m.n; i++) { const far = more[m.of[i]]; if (far > 0 && out[i * 4 + 3]) for (let a = 0; a < 3; a++) wall[i * 4 + a] += out[i * 4 + a] * far; }
  }
  private shapes(s: Scene, fine: number) {
    const l = s.solids.slice(0, MOST), F = this.F, base = this.I[this.place('shapes')] / 4; this.set({ solids: l.length });
    l.forEach(({ shape: b, rough }, i) => { /* Coarse cloth runs straight from point to point, and round things or the edges of a box would look out between them. So it lies a little further away: as much as a bow stands out over the diagonal of a square. */ const gap = Math.max(...this.m.gap), slim = Math.min(...b.size.filter((_, e) => b.kind === 'ball' || e !== 1)), wide = b.kind === 'box' ? (gap > 0.03 ? gap * 0.12 : 0) : ['ball', 'tube', 'ring', 'cone'].includes(b.kind) ? gap ** 2 / (4 * Math.max(0.02, slim)) : 0, more = wide < 0.001 ? 0 : Math.min(wide, slim * 0.2), a = this.last[i]?.kind === b.kind ? this.last[i] : b, moved = (['pos', 'turn', 'size'] as const).some((k) => a[k].some((q, e) => q !== b[k][e])), at = base + i * (4 + ROWS * (fine + 1)); F[at] = THINGS.indexOf(b.kind); F[at + 1] = rough; F[at + 2] = moved ? 1 : 0; const mix = (u: V3, v: V3, k: number) => u.map((q, e) => q + (v[e] - q) * k) as V3;
      for (let k = 0; k <= fine; k++) { const o = at + 4 + ROWS * k; if (!moved && k) { F.copyWithin(o, at + 4, at + 4 + ROWS); continue; } const z = k / fine, size = mix(a.size, b.size, z).map((q) => Math.max(1e-3, q) + more) as V3, to = posed({ pos: mix(a.pos, b.pos, z), turn: mix(a.turn, b.turn, z), size }); F.set(mix(a.pos, b.pos, z), o); to.m.forEach((r, e) => F.set(r, o + 3 + e * 3)); F.set(size, o + 12); } }); this.last = l.map((q) => q.shape);
  }

  /* Tearing */
  /** Cuts whatever is inside of a cut. */
  private slit(s: Scene) { for (const c of s.cuts) { if (!c.on) continue; const to = posed(c.shape), { m, x } = this, q = m.quads, out: number[] = []; for (let k = 0; k < m.count; k++) { const a = q[k * 4] * 4, b = q[k * 4 + 2] * 4; if (dents(c.shape, to, [(x[a] + x[b]) / 2, (x[a + 1] + x[b + 1]) / 2, (x[a + 2] + x[b + 2]) / 2]).d < 0) out.push(k); } if (out.length) m.drop(out); } }
  /** Splits the net where a thread is pulled harder than it can take. Cloth tears along its threads, and so does this. */
  private rip(s: Scene): boolean {
    const { m } = this, cut = this.unzip(s); if (cut) { m.crumbs(8); return true; } if (!s.lines?.length && !s.cutAt?.length && !s.pieces.some((q) => q.fabric.tear > 0)) return false; if (this.lined !== lineSays(s)) this.strength(s); const { pulled, ts, near } = this, { tip, worn } = m, hot: number[] = [], /* It first has to come to rest on its pins. */ early = 1 + 2 * Math.max(0, 1 - this.steps / 60); let start = false; for (let i = 0; i < this.straight; i++) { if (pulled[i] < ts[i] * ONWARD) continue; const a = this.ta[i], b = this.tb[i]; if (a >= m.room) continue; if (m.laid[m.of[a]] && m.laid[m.of[a]]!.strands.length) { if (pulled[i] > ts[i]) hot.push(i); continue; } const way = m.at[a * 2] !== m.at[b * 2] ? 1 : 2, end = (tip[a] | tip[b]) & way; if (pulled[i] > ts[i] * (end ? ONWARD : this.on.has(i) ? early : (worn[a] | worn[b] ? 2 : 1) * (near[a] < 5 ? 3.2 - 0.4 * near[a] : 1) * early)) hot.push(i); } if (!hot.length) return false; hot.sort((a, b) => pulled[b] / ts[b] - pulled[a] / ts[a]); let some = false; const done = new Set<number>();
    for (const i of hot) { if (done.size > 48) break;
      const a = this.ta[i], b = this.tb[i]; if (done.has(a) || done.has(b)) continue; if (m.laid[m.of[a]]?.strands.length) { if (m.snap(a, b)) { done.add(a); done.add(b); some = true; } if (some) break; continue; }
      // It goes on where it is torn already, or starts at the weaker end.
      const way = m.at[a * 2] !== m.at[b * 2] ? 1 : 2, ea = m.tip[a] & way, eb = m.tip[b] & way; /* One new tear a step, so that they grow long instead of many. */ if (!(ea | eb) && start && !this.on.has(i)) continue; let pick = !ea !== !eb ? (ea ? a : b) : m.rim(a) !== m.rim(b) ? (m.rim(a) ? a : b) : m.lot[a] > m.lot[b] ? a : b, crook = s.pieces[m.of[a]].fabric.crook ?? 0.5, made = m.split(pick, pick === a ? b : a, crook); if (made < 0) { pick = pick === a ? b : a; made = m.split(pick, pick === a ? b : a, crook); } if (made < 0) continue; done.add(a); done.add(b); some = true; if (!(ea | eb)) start = true;
      this.twin(pick, made);
    }
    if (some) m.crumbs(8); return some;
  }
  /** Lets go where the thread of a seam broke. */
  private unpick(s: Scene): boolean { let k = 0; const n = this.seamOf.length; for (let i = 0; i < n; i++) { const t = s.seams[this.seamOf[i]]?.tear ?? 0; if (t > 0 && this.sp[i] > t) continue; if (k !== i) { this.sa[k] = this.sa[i]; this.sb[k] = this.sb[i]; this.sc[k] = this.sc[i]; this.st[k] = this.st[i]; this.sd[k] = this.sd[i]; this.sr[k] = this.sr[i]; this.sewnTo[k] = this.sewnTo[i]; this.wide0[k] = this.wide0[i]; this.sg[k] = this.sg[i]; this.sp[k] = this.sp[i]; this.seamOf[k] = this.seamOf[i]; } k++; } this.seamOf.length = this.sewnTo.length = k; if (k !== n) this.set({ sewn: k }); return k !== n; }
  private feel(s: Scene) { const { m, taut, ta, tb } = this, top = new Float32Array(m.n); for (let i = 0; i < this.straight; i++) { const a = ta[i], b = tb[i]; if (a >= m.room) continue; const f = s.pieces[m.of[a]].fabric, q = this.pulled[i] / (f.tear > 0 ? f.tear : 0.2); if (q > top[a]) top[a] = q; if (q > top[b]) top[b] = q; } for (let i = 0; i < m.n; i++) taut[i] += (Math.min(1, Math.max(0, top[i])) - taut[i]) * 0.35; }
  /** How much longer the threads are than they should be, on average and at worst. To test it. */
  long() { let sum = 0, most = 0, n = 0; for (let i = 0; i < this.straight; i++) { if (this.ta[i] >= this.m.room) continue; const q = this.way(this.ta[i], this.tb[i]) / this.tl[i] - 1; sum += Math.max(0, q); most = Math.max(most, q); n++; } return { mean: sum / Math.max(1, n), most }; }
}
/** Everything about tear lines but how far they are open. */
const lineSays = (s: Scene) => (s.lines?.length ? JSON.stringify(s.lines.map((l) => [l.piece, l.from, l.to, l.wander, l.holds, l.wide, l.weak])) : '');
/** Noise between -1 and 1 that is the same on every device. */
const spin = (a: number, b: number, c: number) => { let h = (Math.imul(a, 374761393) + Math.imul(b, 668265263) + Math.imul(c, 1274126177)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 2147483648 - 1; };
export const lattice = (x: number, y: number, z: number): number => {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), f = x - i, g = y - j, e = z - k, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g), w = e * e * (3 - 2 * e), mix = (a: number, b: number, t: number) => a + (b - a) * t;
  return mix(mix(mix(spin(i, j, k), spin(i + 1, j, k), u), mix(spin(i, j + 1, k), spin(i + 1, j + 1, k), u), v), mix(mix(spin(i, j, k + 1), spin(i + 1, j, k + 1), u), mix(spin(i, j + 1, k + 1), spin(i + 1, j + 1, k + 1), u), v), w);
};
/** The numbers from 0 up in the order of their keys, which are whole. What has the same key stays as it was. */
const sorted = (n: number, key: (i: number) => number): number[] => { const l = new Float64Array(n); for (let i = 0; i < n; i++) l[i] = key(i) * 1048576 + i; l.sort(); return Array.from(l, (x) => x % 1048576); };
