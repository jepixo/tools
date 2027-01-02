import { setOf, exact } from '../model';
import { nodeValue } from '../nodes';
import { COMMANDS, run, type Args, type Command } from '../mesh/commands';
import { countOf, type Mesh, type V3 } from '../mesh/mesh';
import { inSize, inward, outSize, outward, solid, type Desk3 } from '../mesh/solid';
import { Work, calledOf, dial, isEmpty } from '../mesh/work';

/** A script at work on the scene, whatever language it is in. Everything it does happens to a copy, which is kept as one step to undo when the script has ended well, and is thrown away when it has not. Numbers go in and out as people see them, with the axes of the layout that is chosen. */
const SPOT = /^(pos|turn|stands at|location|rotation|place|by)$/i, SIZE = /^(size|scale|dimensions)$/i;
/** Directions and places of a command, turned from what people count in to what is kept, or back. */
export const turned = (c: Command, args: Args, way: 'in' | 'out'): Args => {
  const { axes } = solid(), go = (v: V3, size: boolean) => (way === 'in' ? (size ? inSize : inward) : size ? outSize : outward)(axes, v), out: Args = { ...args };
  if (c.id === 'object.set' && Array.isArray(args.to) && args.to.length === 3) { if (SPOT.test(String(args.socket))) out.to = go(args.to as unknown as V3, false) as never; else if (SIZE.test(String(args.socket))) out.to = go(args.to as unknown as V3, true) as never; return out; }
  if (c.id === 'mesh.from_data' && Array.isArray(args.points)) { const p = args.points as unknown as (number | V3)[]; out.points = (typeof p[0] === 'number' ? Array.from({ length: p.length / 3 }, (_, i) => go([p[i * 3], p[i * 3 + 1], p[i * 3 + 2]] as V3, false)) : (p as V3[]).map((q) => go(q, false))) as never; }
  for (const p of c.args) if (p.space && Array.isArray(out[p.id])) out[p.id] = go(out[p.id] as V3, p.space === 'size'); return out;
};
export interface ThingNow { name: string; type: 'Mesh' | 'Empty' | 'Light' | 'Camera' | 'Armature'; at: V3; turn: V3; scale: V3; hidden: boolean; parent?: string }
export class Session {
  w: Work; private frame_: number; private readonly fps: number; private from: number; /** Where the playhead goes when the script is done. */ private moved = false;
  constructor(private desk: Desk3) { const w = desk.work(); if (!w) throw new Error('There is no 3D scene to work on.'); this.w = w; this.fps = exact(setOf(desk.s.project).fps); this.from = desk.s.engine.clock.t - w.t; this.frame_ = Math.round(desk.s.engine.clock.t * this.fps) + 1; }
  private see(v: ArrayLike<number>, size = false): V3 { return (size ? outSize : outward)(solid().axes, [v[0], v[1], v[2]]).map((x) => Math.round(x * 1e9) / 1e9) as V3; }
  /** Runs a command and gives back the name of the active thing. */
  run(id: string, args: Args = {}): string { const c = COMMANDS.find((x) => x.id === id); if (!c) throw new Error(`There is no command ${id}.`); const why = run(this.w, id, turned(c, args, 'in')); if (why) throw new Error(why); this.w.said = ''; const a = this.w.active; return a ? calledOf(a) : ''; }
  get frame() { return this.frame_; }
  set frame(n: number) { this.frame_ = Math.max(1, Math.round(n)); this.moved = true; const { w } = this; this.w = new Work(w.layer, w.scene, w.ui, (this.frame_ - 1) / this.fps - this.from, this.fps, w.auto); }
  get rate() { return this.fps; }
  private find(name: string) { const n = this.w.things.find((x) => calledOf(x) === name) ?? this.w.things.find((x) => calledOf(x).toLowerCase() === name.toLowerCase()); if (!n) throw new Error(`There is nothing called ${name} in the scene.`); return n; }
  names(): string[] { return this.w.things.map(calledOf); }
  chosen(): string[] { return this.w.chosen.map(calledOf); }
  /** Everything about a thing that can be told in a few words. */
  thing(name: string): ThingNow { const n = this.w.live(this.find(name).id)!, m = this.w.world(n.id), g = (k: string, d: number): V3 => ['x', 'y', 'z'].map((q) => nodeValue(n, dial(n, `${k}.${q}`)) ?? d) as V3, up = this.w.parentOf(n.id); return { name: calledOf(n), type: n.op === 'firelamp' ? 'Light' : n.op === 'cam3d' ? 'Camera' : n.op === 'rig3d' ? 'Armature' : isEmpty(n) ? 'Empty' : 'Mesh', at: this.see([m[9], m[10], m[11]]), turn: n.op === 'firelamp' ? [0, 0, 0] : this.see(g('turn', 0)), scale: this.see([0, 3, 6].map((i) => Math.hypot(m[i], m[i + 1], m[i + 2])), true), hidden: !!n.off, ...(up && { parent: calledOf(up) }) }; }
  private mesh(name: string, raw: boolean): Mesh { const n = this.find(name); if (n.op !== 'object3d') throw new Error(`${name} has no mesh.`); if (!raw) return this.w.shape(n.id); this.w.melt(n.id); return this.w.meshOf(n.id)?.mesh ?? this.w.shape(n.id); }
  /** The points of a mesh in one row, x, y and z after each other. Raw means before its modifiers. */
  points(name: string, raw = true): Float64Array<ArrayBuffer> { const { v } = this.mesh(name, raw), o = Float64Array.from(v), { axes } = solid(), [a, b, c] = axes; for (let i = 0; i < o.length; i += 3) { const p = [o[i], o[i + 1], o[i + 2]]; o[i] = p[a.i] * a.s; o[i + 1] = p[b.i] * b.s; o[i + 2] = p[c.i] * c.s; } return o; }
  faces(name: string, raw = true): number[][] { return this.mesh(name, raw).f.map((l) => l.slice()); }
  /** Puts the points of a mesh somewhere else. There have to be as many as before. */
  setPoints(name: string, p: ArrayLike<number>) { const m = this.mesh(name, true), n = this.find(name), { axes } = solid(), v = new Array<number>(p.length); if (p.length !== m.v.length) throw new Error(`${name} has ${countOf(m)} points, and these are ${p.length / 3}.`); for (let i = 0; i < p.length; i += 3) axes.forEach((a, k) => { const q = p[i + k] * a.s; if (!Number.isFinite(q)) throw new Error(`Point ${i / 3} of ${name} has no place.`); v[i + a.i] = q; }); this.w.setMesh(this.w.meshOf(n.id)!.node.id, { ...m, v }); }
  /** Makes everything that was done one step in the project. */
  keep() { this.desk.keep(this.w, `script${Date.now()}`); if (this.moved) { this.desk.s.engine.pause(); this.desk.s.engine.seek(Math.max(0, (this.frame_ - 1) / this.fps)); } }
}
