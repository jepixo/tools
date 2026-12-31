import wasmUrl from './core/sculpt.wasm?url';

/** The sculpting engine: C in WebAssembly, with every mesh in one memory that is read from here without copying. See core/ for what it does. */
export type Ptr = number;
interface Raw {
  memory: WebAssembly.Memory; alloc(n: number): Ptr; release(p: Ptr): void; taken(): number; mesh_new(nv: number, nf: number): Ptr; mesh_free(m: Ptr): void; mesh_room(m: Ptr, nv: number, nf: number): void; mesh_ready(m: Ptr, sort: number): void; mesh_links(m: Ptr): void; mesh_ways(m: Ptr): void; mesh_boxes(m: Ptr): void; mesh_all(m: Ptr, what: number): void; mesh_box(m: Ptr, o: Ptr, seen: number): void; mesh_flip(m: Ptr): void; mesh_part(m: Ptr, how: number, g: number): Ptr; mesh_join(a: Ptr, b: Ptr, t: Ptr, masked: number): Ptr;
  stroke_begin(m: Ptr): void; stroke_many(m: Ptr): number; stroke_take(m: Ptr, i: Ptr, p: Ptr, c: Ptr): void; stroke_swap(m: Ptr, i: Ptr, p: Ptr, c: Ptr, n: number): void; commit(m: Ptr): void; stroke_back(m: Ptr): void; ray(m: Ptr, ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, back: number): number; hit_at(): Ptr;
  dab_at(): Ptr; lut_at(): Ptr; gather(m: Ptr, set: number): number; set_plane(set: number): Ptr; set_points(set: number): Ptr; set_weights(set: number): Ptr; set_many(set: number): number; act(m: Ptr, set: number, kind: number): void; paint(m: Ptr, set: number, what: number): void; paint_mask(m: Ptr, set: number, by: number): void;
  divide(m: Ptr, smooth: number): Ptr; level_up(l: Ptr, h: Ptr, smooth: number): void; level_down(l: Ptr, h: Ptr, smooth: number): void; level_cage(l: Ptr, h: Ptr): void; undivide(h: Ptr): Ptr; block_tris(m: Ptr, b: number, o: Ptr): void; blocks_tris(m: Ptr, b: number, n: number, o: Ptr): void; runs(d: Ptr, n: number, bit: number, gap: number, o: Ptr, most: number): number; seen(m: Ptr, planes: Ptr, gap: number, o: Ptr, most: number): number;
  bake(low: Ptr, fine: Ptr, size: number, most: number, way: Ptr, hue: Ptr, rise: Ptr): void; bake_edge(size: number, way: Ptr, hue: Ptr, rise: Ptr, wide: number): void; touch_some(m: Ptr, l: Ptr, n: number, what: number): void; groups_from(m: Ptr, to: Ptr): void; lay_on(m: Ptr, to: Ptr, t: Ptr, far: number, how: number, what: number, by: number): void; remesh_begin(): void; remesh_with(m: Ptr, t: Ptr, how: number): void; remesh(res: number, pad: number, cell: number): Ptr; even_out(m: Ptr, times: number, by: number, to: Ptr): void; smooth_all(m: Ptr, times: number, by: number, back: number, masked: number, borders: number): void; triangles(m: Ptr): void; refine(m: Ptr, x: number, y: number, z: number, r: number, size: number, merge: number, grows: number, most: number): number; is_free(m: Ptr): number; fewer(m: Ptr, want: number, groups: number, colour: number): void;
  mask(m: Ptr, how: number, a: number, b: number, c: number): void; mask_sky(m: Ptr, looks: number, strength: number, power: number, out: Ptr): void; groups(m: Ptr, how: number, a: number, x: number, y: number, z: number, seed: number): number; hide(m: Ptr, how: number, g: number): number; on_screen(m: Ptr, pv: Ptr, img: Ptr, w: number, h: number, what: number, by: number, eye: Ptr, seed: number): void; clip_screen(m: Ptr, pv: Ptr, inv: Ptr, pl: Ptr, n: number, closed: number, img: Ptr, w: number, h: number, group: number): void; deform(m: Ptr, how: number, ax: number, k: number, opt: number): void; transform(m: Ptr, t: Ptr, from: number): void; heart(m: Ptr, o: Ptr): void; push(m: Ptr, h: Ptr, by: number): void; pattern(m: Ptr, how: number, size: number, oct: number, rough: number, seed: number, scale: Ptr, h: Ptr, uv: number): void;
  weld(m: Ptr, by: number): void; align(m: Ptr): number; close_holes(m: Ptr): number; cut(m: Ptr, x: number, y: number, z: number, d: number, cap: number, mirror: number): Ptr; resym(m: Ptr, ax: number, side: number, by: number): number; extract(m: Ptr, thick: number, even: number, both: number, groups: number, loops: number): Ptr; crease(m: Ptr, how: number, a: number): void; fill(m: Ptr, r: number, g: number, b: number, mat: number, what: number): void; blend(a: Ptr, b: Ptr, k: number, n: number): void; measure(m: Ptr, o: Ptr): void; live(m: Ptr): number;
}
export const NONE = 0xffffffff, BLOCK = 256, PIECE = 512;
/** Where things are in a mesh, counted in numbers of four bytes. As in core/base.h. */
const AT = { nv: 0, nf: 1, cv: 2, cf: 3, nb: 4, live: 5, p: 6, n: 7, gn: 8, c: 9, f: 10, fn: 11, g: 12, fl: 13, uv: 14, cr: 15, mt: 16, vh: 17, cn: 18, box: 19, bd: 20, vd: 21, mo: 42, dt: 43, c0: 44 } as const;
/** What a brush does, as in core/brush.c. */
export const ACT = { draw: 0, inflate: 1, layer: 2, clay: 3, plane: 4, smooth: 5, relax: 6, pinch: 7, grab0: 8, grab: 9, snake: 10, rotate: 11, scale: 12, morph: 13, nudge: 14, blob: 15, rough: 16, sharpen: 17, elastic: 18, bend: 19 } as const;
export type Act = keyof typeof ACT;
export const FLAG = { back: 1, cavity: 2, group: 4, topo: 8, colour: 16, depth: 32, square: 64, before: 128, fixed: 256, keep: 512, line: 1024, edges: 2048, tube: 4096, signed: 8192, wrap: 16384, ownWay: 32768, masked: 1 << 20 } as const;

/** A mesh as plain arrays, for going to a worker, into a file or into the history. */
export interface Plain { p: Float32Array; f: Uint32Array; c?: Uint8Array; g?: Uint16Array; fl?: Uint8Array; uv?: Float32Array; cr?: Uint8Array; mt?: Uint8Array; /** A form to go back to, and how it differs from the level below. */ mo?: Float32Array; dt?: Float32Array; c0?: Uint8Array }
export const partsOf = (x: Plain): ArrayBuffer[] => Object.values(x).filter((a) => ArrayBuffer.isView(a)).map((a) => (a as Uint8Array).buffer as ArrayBuffer);

export class Core {
  readonly x: Raw; private box: Ptr; /** Something ran out of room. */ static full = 'There is no memory left for this many points';
  constructor(i: WebAssembly.Instance) { this.x = i.exports as unknown as Raw; this.box = this.x.alloc(256); }
  static async from(bytes: BufferSource): Promise<Core> { const env = { js_sin: Math.sin, js_cos: Math.cos, js_pow: Math.pow, js_exp: Math.exp, js_acos: Math.acos, js_atan2: Math.atan2, js_log: Math.log, js_say: () => { throw new Error(Core.full); } }; const m = await WebAssembly.compile(bytes); return new Core(await WebAssembly.instantiate(m, { env })); }
  /* The memory can grow with every call, and then these have to be taken again. So they are never kept. */
  f(p: Ptr, n: number) { return new Float32Array(this.x.memory.buffer, p, n); } u(p: Ptr, n: number) { return new Uint32Array(this.x.memory.buffer, p, n); } i(p: Ptr, n: number) { return new Int32Array(this.x.memory.buffer, p, n); } b(p: Ptr, n: number) { return new Uint8Array(this.x.memory.buffer, p, n); } h(p: Ptr, n: number) { return new Uint16Array(this.x.memory.buffer, p, n); }
  /** Lends some memory for as long as `fn` runs. */
  lend<T>(bytes: number, fn: (p: Ptr) => T): T { const p = this.x.alloc(bytes); try { return fn(p); } finally { this.x.release(p); } }
  /** Puts numbers where the engine can read them, for as long as `fn` runs. */
  give<T>(a: ArrayLike<number>, fn: (p: Ptr) => T): T { return this.lend(a.length * 4, (p) => { this.f(p, a.length).set(a); return fn(p); }); }
  form(x: Plain, sort = true): Form { const m = this.x.mesh_new(x.p.length / 3, x.f.length / 4), o = new Form(this, m); o.fill(x); this.x.mesh_ready(m, sort ? 1 : 0); return o; }
  hit(): Float32Array { return this.f(this.x.hit_at(), 16); }
  remesh(all: { form: Form; at?: ArrayLike<number>; how?: 0 | 1 | 2 }[], res: number, cell = 0): Form | undefined { this.x.remesh_begin(); for (const q of all) this.give(q.at ?? [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0], (t) => this.x.remesh_with(q.form.m, t, q.how ?? 0)); const m = this.x.remesh(res, 0, cell); return m ? new Form(this, m) : undefined; }
}
let ready: Promise<Core> | undefined; export const core: { now?: Core } = {};
/** The engine of this page. It is only fetched when something is sculpted. */
export const boot = () => (ready ??= fetch(wasmUrl).then(async (r) => { if (!r.ok) throw new Error('The sculpting engine could not be loaded'); return (core.now = await Core.from(await r.arrayBuffer())); }).catch((e) => { ready = undefined; throw e; }));

/** One mesh in the engine. */
export class Form {
  /** Counts up when its triangles, or how many points it has, have changed as a whole. */ made = 0; gone = false;
  constructor(readonly core: Core, public m: Ptr) {}
  private at(k: number) { return this.core.u(this.m, 48)[k]; }
  get many() { return this.at(AT.nv); } get slots() { return this.at(AT.nf); } get faces() { return this.at(AT.live); } get blocks() { return this.at(AT.nb); } get room() { return this.at(AT.cv); }
  get p() { return this.core.f(this.at(AT.p), this.many * 3); } get n() { return this.core.f(this.at(AT.n), this.many * 3); } get gn() { return this.core.b(this.at(AT.gn), this.many * 4); } get c() { return this.core.b(this.at(AT.c), this.many * 4); } get f() { return this.core.u(this.at(AT.f), this.slots * 4); } get g() { return this.core.h(this.at(AT.g), this.slots); } get fl() { return this.core.b(this.at(AT.fl), this.slots); }
  get uv() { const q = this.at(AT.uv); return q ? this.core.f(q, this.slots * 8) : undefined; } get cr() { const q = this.at(AT.cr); return q ? this.core.b(q, this.slots * 4) : undefined; } get mt() { const q = this.at(AT.mt); return q ? this.core.b(q, this.many) : undefined; } get box() { return this.core.f(this.at(AT.box), this.blocks * 6); }
  /** Where the marks of what has changed are. */ get faceMarks() { return this.at(AT.bd); } get pointMarks() { return this.at(AT.vd); }
  private own(k: number, bytes: number) { const p = this.core.x.alloc(bytes); this.core.b(p, bytes).fill(0); const old = this.at(k); this.core.u(this.m, 48)[k] = p; if (old) this.core.x.release(old); return p; }
  setUv(uv?: Float32Array) { if (!uv) { const q = this.at(AT.uv); if (q) { this.core.u(this.m, 48)[AT.uv] = 0; this.core.x.release(q); } return; } const p = this.own(AT.uv, this.at(AT.cf) * 32); this.core.f(p, uv.length).set(uv); }
  fill(x: Plain) { this.p.set(x.p); this.f.set(x.f); if (x.c) this.c.set(x.c); if (x.g) this.g.set(x.g); if (x.fl) this.fl.set(x.fl); if (x.uv) this.setUv(x.uv); if (x.cr) { const p = this.own(AT.cr, this.at(AT.cf) * 4); this.core.b(p, x.cr.length).set(x.cr); } if (x.mt) { const p = this.own(AT.mt, this.at(AT.cv)); this.core.b(p, x.mt.length).set(x.mt); } if (x.mo) this.core.f(this.own(AT.mo, this.at(AT.cv) * 12), x.mo.length).set(x.mo); if (x.dt) this.core.f(this.own(AT.dt, this.at(AT.cv) * 12), x.dt.length).set(x.dt); if (x.c0) this.core.b(this.own(AT.c0, this.at(AT.cv) * 4), x.c0.length).set(x.c0); }
  plain(): Plain { return { p: this.p.slice(), f: this.f.slice(), c: this.c.slice(), g: this.g.slice(), ...(this.fl.some((q) => q) && { fl: this.fl.slice() }), ...(this.uv && { uv: this.uv.slice() }), ...(this.cr?.some((q) => q) && { cr: this.cr.slice() }), ...(this.mt && { mt: this.mt.slice() }), ...(this.at(AT.mo) && { mo: this.core.f(this.at(AT.mo), this.many * 3).slice() }), ...(this.at(AT.dt) && { dt: this.core.f(this.at(AT.dt), this.many * 3).slice() }), ...(this.at(AT.c0) && { c0: this.core.b(this.at(AT.c0), this.many * 4).slice() }) }; }
  /** The stored form, or nothing. */ get mo() { const q = this.at(AT.mo); return q ? this.core.f(q, this.many * 3) : undefined; }
  setMo(x?: Float32Array) { if (x) this.core.f(this.own(AT.mo, this.at(AT.cv) * 12), x.length).set(x); else { const q = this.at(AT.mo); if (q) { this.core.u(this.m, 48)[AT.mo] = 0; this.core.x.release(q); } } }
  setMt() { if (!this.mt) this.own(AT.mt, this.at(AT.cv)); }
  copy(): Form { return new Form(this.core, this.core.x.mesh_part(this.m, 0, 0)); }
  free() { if (this.gone) return; this.gone = true; this.core.x.mesh_free(this.m); }
  /** Where a line meets it: place, normal and how far, and what is there. */
  ray(o: ArrayLike<number>, d: ArrayLike<number>, back = false) { const face = this.core.x.ray(this.m, o[0], o[1], o[2], d[0], d[1], d[2], back ? 1 : 0); if (face < 0) return undefined; const h = this.core.hit(); return { face, at: [h[0], h[1], h[2]] as [number, number, number], way: [h[3], h[4], h[5]] as [number, number, number], far: h[6], colour: [h[7], h[8], h[9]] as [number, number, number], group: h[10], point: h[11] }; }
  bounds(seen = false): { a: [number, number, number]; b: [number, number, number] } { return this.core.lend(24, (o) => { this.core.x.mesh_box(this.m, o, seen ? 1 : 0); const [a, b, c, d, e, f] = this.core.f(o, 6); return a > d ? { a: [0, 0, 0], b: [0, 0, 0] } : { a: [a, b, c], b: [d, e, f] }; }); }
  measure() { return this.core.lend(24, (o) => { this.core.x.measure(this.m, o); const [open, bad, thin, volume, area, tris] = this.core.f(o, 6); return { open, bad, thin, volume, area, tris }; }); }
  heart(): [number, number, number] { return this.core.lend(12, (o) => { this.core.x.heart(this.m, o); const [a, b, c] = this.core.f(o, 3); return [a, b, c]; }); }
}
