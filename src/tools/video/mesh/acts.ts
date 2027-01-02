import { rayAt, scaleAt, seenAt, meets, type Sight } from './cam';
import { run, type Args } from './commands';
import { goes } from './bones';
import { add, cross, dot, len, mul, sub, unit, wayOf, type V3 } from './mesh';
import { axesNow, outSize, outward, solid, tell, type Desk3 } from './solid';
import type { Rgba, Shot } from './view';
import { HUES } from './solid';
import { Work, type Ui } from './work';
import { facesOf, linesOf, pointsOf } from './edit';
import { edge, webOf } from './mesh';
import type { Layer } from '../model';

/** Moving, turning, sizing and all else that follows the pointer until one presses again. Each step begins from how everything was, so nothing adds up and Escape leaves no trace. */
export type ActKind = 'move' | 'turn' | 'size' | 'fatten' | 'each' | 'inset' | 'bevel' | 'slide' | 'reach';
export interface Bound { /** The axis, or the plane it stands on. */ way: V3; plane: boolean; /** 0 to 2 for X to Z. */ k: number; local: boolean }
export interface Hold { shift: boolean; ctrl: boolean }
const AX = ['X', 'Y', 'Z'], num = (x: number, d = 3) => `${+x.toFixed(d)}`;
export class Act {
  said = ''; lines: NonNullable<Shot['lines']> = []; bound?: Bound; typed = ''; steps = 1; cuts = 1; private args: Args = {}; private x0: number; private y0: number; private x: number; private y: number; private hold: Hold = { shift: false, ctrl: false }; private turned = 0; private lastA = 0; private spots: V3[]; private near?: V3; readonly mid: V3; private each: boolean; private slow = { x: 0, y: 0 };
  constructor(private desk: Desk3, readonly kind: ActKind, private sight: Sight, x: number, y: number, private base: { layer: Layer; ui: Ui }, /** What was done just before and belongs to it. */ private pre?: { id: string; args: Args; before: { layer: Layer; ui: Ui }; into?: string }, /** Letting go ends it. */ readonly drag = false, private edge = '') {
    this.x0 = this.x = x; this.y0 = this.y = y; const w = this.draft(), q = solid(); this.spots = w.spots(); const c = q.pivot === '3D Cursor' && kind !== 'move' ? q.ui.cursor : q.pivot === 'Active' && w.ui.mode === 'object' && kind !== 'move' ? (Array.from(w.world(w.ui.active).slice(9, 12)) as V3) : w.middle(); this.mid = c; this.each = q.pivot === 'Individual' && kind !== 'move'; const m = seenAt(sight, c); this.lastA = m ? Math.atan2(y - m[1], x - m[0]) : 0;
    if (this.spots.length) { let far = Infinity; for (const p of this.spots.length > 3000 ? [] : this.spots) { const s = seenAt(sight, p), d = s ? Math.hypot(s[0] - x, s[1] - y) : Infinity; if (d < far) { far = d; this.near = p; } } } this.go();
  }
  private draft() { const h = this.desk.home!; return new Work(this.base.layer, h.scene, this.base.ui, this.desk.at(), 30, solid().auto); }
  look(s: Sight) { this.sight = s; this.go(); }
  move(x: number, y: number, h: Hold) { const k = h.shift ? 0.1 : 1; this.slow = { x: this.slow.x + (x - this.x) * (k - 1), y: this.slow.y + (y - this.y) * (k - 1) }; this.x = x; this.y = y; this.hold = h; this.go(); }
  /** Keys while it goes on: axes, numbers, and more or fewer cuts. */
  key(e: KeyboardEvent): boolean {
    const k = e.key.toLowerCase(), i = 'xyz'.indexOf(k); if (k.length === 1 && i >= 0 && !e.ctrlKey && !e.metaKey && ['move', 'turn', 'size', 'fatten'].includes(this.kind)) { this.along(i, e.shiftKey); return true; }
    if (/^[0-9.\-]$/.test(e.key) || (k === ',' )) { this.typed = e.key === '-' ? (this.typed.startsWith('-') ? this.typed.slice(1) : `-${this.typed}`) : this.typed + (k === ',' ? '.' : e.key); this.go(); return true; } if (k === 'backspace') { this.typed = this.typed.slice(0, -1); this.go(); return true; }
    if (k === 'o' && ['move', 'turn', 'size'].includes(this.kind)) { tell({ fall: { ...solid().fall, on: !solid().fall.on } }); this.go(); return true; } if (k === 'pageup' || k === '+' || k === 'arrowup') return this.wheel(1); if (k === 'pagedown' || k === 'arrowdown') return this.wheel(-1); return false;
  }
  /** Keeps to one axis. The same axis again goes by the thing's own, and a third time lets go. */
  along(k: number, plane = false) { const b = this.bound, first = !b || b.k !== k || b.plane !== plane, space = solid().space; if (!first && b.local) this.bound = undefined; else { const local = first ? space === 'Local' : true; this.bound = { k, plane, local: !first || local, way: axesNow(this.desk, this.sight, first ? space : space === 'Local' ? 'Global' : 'Local', this.base)[k] }; } this.go(); }
  /** Grows how far others are taken along, or the number of steps. */
  wheel(d: number): boolean { if (this.kind === 'bevel') this.steps = Math.max(1, Math.min(32, this.steps + d)); else if (this.kind === 'slide') this.cuts = Math.max(1, Math.min(64, this.cuts + d)); else if (solid().fall.on && ['move', 'turn', 'size'].includes(this.kind)) tell({ fall: { ...solid().fall, size: Math.max(0.001, solid().fall.size * (d > 0 ? 1.1 : 1 / 1.1)) } }); else return false; this.go(); return true; }
  private value(v: number): number { const t = this.typed && this.typed !== '-' && this.typed !== '.' ? Number(this.typed) : NaN; return Number.isFinite(t) ? t : v; }
  private common(): Args { const q = solid(), f = q.fall; return { ...(f.on && { reach: f.size, fall: f.kind, linked: f.linked }) }; }
  private go() {
    const s = this.sight, q = solid(), z = this.mid, sx = this.x + this.slow.x, sy = this.y + this.slow.y, snap = q.snap.on !== this.hold.ctrl, typed = !!this.typed, axes = q.way === 'blender' ? undefined : undefined; void axes; let id = '', a: Args = {}; this.lines = []; const b = this.bound;
    if (b) { const long = scaleAt(s, z) * 4000, ink = (k: number): Rgba => [HUES[k][0], HUES[k][1], HUES[k][2], 0.8]; if (!b.plane) this.lines.push({ a: sub(z, mul(b.way, long)), b: add(z, mul(b.way, long)), colour: ink(b.k), wide: 1.2 }); else [1, 2].forEach((d) => { const k = (b.k + d) % 3, w = axesNow(this.desk, s, b.local ? 'Local' : 'Global', this.base)[k]; this.lines.push({ a: sub(z, mul(w, long)), b: add(z, mul(w, long)), colour: ink(k), wide: 1.2 }); }); }
    if (this.kind === 'move') {
      const r0 = rayAt(s, this.x0, this.y0), r1 = rayAt(s, sx, sy); let by: V3 = [0, 0, 0]; const line = (r: { o: V3; d: V3 }, w: V3) => { const n = cross(r.d, w), m = cross(n, r.d), k = dot(w, m); return Math.abs(k) < 1e-9 ? 0 : dot(sub(r.o, z), m) / k; };
      if (b && !b.plane) { const flat = Math.abs(dot(b.way, s.z)) > 0.995; let t = flat ? ((this.y0 - sy) * scaleAt(s, z)) : line(r1, b.way) - line(r0, b.way); if (snap && q.snap.to !== 'Vertex' && q.snap.to !== 'Face') t = Math.round(t / this.grid()) * this.grid(); t = this.value(t); by = mul(b.way, t); }
      else { const w = b ? b.way : s.z, tilt = b && Math.abs(dot(b.way, s.z)) < 0.05 ? s.z : w, p0 = meets(r0, z, tilt), p1 = meets(r1, z, tilt); if (p0 && p1) by = sub(p1, p0); if (b) by = sub(by, mul(b.way, dot(by, b.way))); if (snap && q.snap.to !== 'Vertex' && q.snap.to !== 'Face') { const g = this.grid(); by = by.map((x) => Math.round(x / g) * g) as V3; } if (typed) by = mul(axesNow(this.desk, s, 'Global', this.base)[0], this.value(0)); }
      if (snap && !typed && (q.snap.to === 'Vertex' || q.snap.to === 'Face') && this.goal) { const to = this.goal(this.x, this.y, q.snap.to), from = this.near ?? z; if (to) { by = sub(to, from); if (b) by = b.plane ? sub(by, mul(b.way, dot(by, b.way))) : mul(b.way, dot(by, b.way)); this.lines.push({ a: from, b: to, colour: [1, 1, 1, 0.8], wide: 1.5 }); } }
      if (q.snap.to === 'Grid' && snap && !typed) { const g = this.grid(), t = add(z, by).map((x) => Math.round(x / g) * g) as V3; by = sub(t, z); if (b) by = b.plane ? sub(by, mul(b.way, dot(by, b.way))) : mul(b.way, dot(by, b.way)); }
      const o = outward(q.axes, by); this.said = b && !b.plane ? `D: ${num(dot(by, b.way))} m along ${b.local ? 'local ' : 'global '}${AX[b.k]}` : `Dx: ${num(o[0])} m   Dy: ${num(o[1])} m   Dz: ${num(o[2])} m   (${num(len(by))} m)`; id = 'transform.translate'; a = { by, ...this.common() };
    } else if (this.kind === 'turn') {
      const m = seenAt(s, z) ?? [s.w / 2, s.h / 2], ang = Math.atan2(sy - m[1], sx - m[0]); let d = ang - this.lastA; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; this.lastA = ang; this.turned -= (d * 180) / Math.PI; const axis = b ? b.way : s.z, sign = b && dot(b.way, s.z) < 0 ? -1 : 1; let v = this.turned * sign; if (snap) v = Math.round(v / (this.hold.shift ? 1 : 5)) * (this.hold.shift ? 1 : 5); v = this.value(v); this.said = `Rotation: ${num(v, 2)}°${b ? ` along ${b.local ? 'local ' : 'global '}${AX[b.k]}` : ''}`; const p = seenAt(s, z); if (p && !typed) this.lines.push({ a: z, b: (() => { const r = rayAt(s, this.x, this.y); return meets(r, z, s.z) ?? z; })(), colour: [1, 1, 1, 0.5], wide: 1 }); id = 'transform.rotate'; a = { angle: v, axis, ...this.pivot(), ...this.common() };
    } else if (this.kind === 'size') {
      const m = seenAt(s, z) ?? [s.w / 2, s.h / 2], r0 = Math.max(8, Math.hypot(this.x0 - m[0], this.y0 - m[1])), sg = (sx - m[0]) * (this.x0 - m[0]) + (sy - m[1]) * (this.y0 - m[1]) < 0 ? -1 : 1; let k = (Math.hypot(sx - m[0], sy - m[1]) / r0) * sg; if (this.drag && b) k = 1 + (((sx - this.x0) * (this.x0 - m[0]) + (sy - this.y0) * (this.y0 - m[1])) / (r0 * r0)); if (snap) k = Math.round(k * 10) / 10; k = this.value(k); const local = !!b?.local, by: V3 = [k, k, k]; let space = 'Global'; if (b) { const one = b.plane ? 1 : k, all = b.plane ? k : 1; by.fill(all); by[q.axes[b.k].i] = one; if (local) space = 'Local'; } const o = outSize(q.axes, by); this.said = b ? `Scale: ${num(k)} along ${local ? 'local ' : 'global '}${AX[b.k]}` : `Scale X: ${num(o[0])}   Y: ${num(o[1])}   Z: ${num(o[2])}`; id = 'transform.resize'; a = { by, space, ...this.pivot(), ...this.common() };
    } else if (this.kind === 'fatten' || this.kind === 'each') { let v = (this.y0 - sy + (sx - this.x0)) * scaleAt(s, z) * 0.7; if (snap) v = Math.round(v / this.grid()) * this.grid(); v = this.value(v); this.said = `${this.kind === 'each' ? 'Depth' : 'Shrink/Fatten'}: ${num(v)} m`; id = this.kind === 'each' ? 'mesh.extrude_faces' : 'transform.shrink_fatten'; a = { by: v }; }
    else if (this.kind === 'inset') { const m = seenAt(s, z) ?? [this.x0, this.y0], d = (Math.hypot(this.x0 - m[0], this.y0 - m[1]) - Math.hypot(sx - m[0], sy - m[1])) * scaleAt(s, z), deep = this.hold.ctrl; if (deep) this.args = { ...this.args, deep: (this.y0 - sy) * scaleAt(s, z) }; else this.args = { ...this.args, by: Math.max(0, this.value(d)) }; this.said = `Thickness: ${num((this.args.by as number) ?? 0)} m   Depth: ${num((this.args.deep as number) ?? 0)} m   Ctrl for depth`; id = 'mesh.inset'; a = { by: 0, ...this.args }; }
    else if (this.kind === 'bevel') { const v = Math.max(0, this.value(Math.hypot(sx - this.x0, sy - this.y0) * scaleAt(s, z) * 0.6)); this.said = `Width: ${num(v)} m   Segments: ${this.steps}   Wheel for segments`; id = 'mesh.bevel'; a = { by: v, steps: this.steps }; }
    else if (this.kind === 'slide') { const v = Math.max(-1, Math.min(1, this.value(((sx - this.x0) / 140) * (this.cuts > 1 ? 0.5 : 1)))); this.said = `Edge slide: ${num(v)}   Cuts: ${this.cuts}`; id = 'mesh.loopcut'; a = { edge: this.edge, cuts: this.cuts, slide: Math.abs(v) < 0.04 && !typed ? 0 : v }; }
    this.now = { id, a }; const w = this.draft(), why = run(w, id, a); if (why) this.said = why; tell({ draft: { layer: w.layer, ui: w.ui } }); this.work = w;
  }
  /** Finds a place of something else at a point of the screen, to land on. */ goal?: (x: number, y: number, to: 'Vertex' | 'Face') => V3 | undefined;
  private now = { id: '', a: {} as Args }; private work?: Work;
  private grid() { const s = this.sight, k = scaleAt(s, this.mid) * 60; return 10 ** Math.floor(Math.log10(k) + 0.3) * (this.hold.shift ? 0.1 : 1); }
  private pivot(): Args { return this.each ? { pivot: 'Individual' } : { pivot: 'Point', mid: this.mid }; }
  /** Puts it into the project. */
  done() { const w = this.work; if (!w) { this.cancel(); return; } const { id, a } = this.now, p = this.pre; this.desk.keep(w); tell({ last: p ? { id: p.id, args: { ...p.args, ...(p.into && a.by ? { [p.into]: a.by } : {}) }, before: p.before, after: w.layer } : { id, args: a, before: this.base, after: w.layer } }); }
  /** Leaves everything as it was. What came just before it, such as the copy that was to be moved, stays: that is how one makes it in place. */
  cancel() { if (this.pre) { const w = this.draft(); this.desk.keep(w); tell({ last: { id: this.pre.id, args: this.pre.args, before: this.pre.before, after: w.layer } }); } else tell({ draft: undefined }); }
}
/** Which way new faces go: the way that the chosen ones look. */
export const normalOf = (desk: Desk3, base: { layer: Layer; ui: Ui }): V3 | undefined => { const h = desk.home; if (!h) return undefined; const w = new Work(base.layer, h.scene, base.ui, desk.at()), x = w.meshOf(); if (!x) return undefined; const f = facesOf(x.mesh, w.pick); let n: V3 = [0, 0, 0]; if (f.size) for (const i of f) n = add(n, wayOf(x.mesh.v, x.mesh.f[i])); else { const e = webOf(x.mesh), p = pointsOf(x.mesh, w.pick), l = linesOf(x.mesh, w.pick); for (const k of l) for (const i of e.faces.get(k) ?? []) n = add(n, wayOf(x.mesh.v, x.mesh.f[i])); if (len(n) < 1e-9) for (const q of p) for (const i of e.round[q]) n = add(n, wayOf(x.mesh.v, x.mesh.f[i])); } if (len(n) < 1e-9) return undefined; const m = w.world(w.ui.active), o = goes(m, [0, 0, 0]); return unit(sub(goes(m, unit(n)), o)); };
export { edge };
