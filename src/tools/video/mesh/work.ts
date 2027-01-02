import { putKey } from '../../media/keys';
import { firm } from '../graph';
import { LAMPS, opt, reader } from '../fire/nodes';
import { uid } from '../../media/small';
import { nodesOf, still, type Layer } from '../model';
import { isNamed, named, nodeValue, partsOf, type ColourNode } from '../nodes';
import { SAME, goes, lengthOf, points, restOf, times, turnedBy, undo, type Bone, type M34, type Pose } from './bones';
import { degreesOf } from './bones';
import { pointsOf, shares, type Mode, type Sel } from './edit';
import { EMPTY, add, countOf, cross, dot, len, mul, sub, unit, type Mesh, type V3 } from './mesh';
import { HUNG, chainOf, footOf, mapOf, meshFrom, poseNow, shapeOf, standsIn, worldOf } from './nodes';

/** Changes to a 3D scene, tried out on a draft of its layer. Everything that people, scripts and agents can do goes through here: a command changes the draft, and whoever ran it puts the draft in the project as one step. */
export type Doing = 'object' | 'edit' | 'pose';
/** What is chosen, and what one is doing. It is not part of the project. */
export interface Ui { sel: string[]; active: string; mode: Doing; /** Points, edges or faces. */ how: Mode; on: Set<number>; /** Bones that are chosen; while a skeleton is built also their ends, as `bone:head` and `bone:tail`. */ bones: string[]; bone: string; /** Where new things go, and what can be turned round. */ cursor: V3 }
export const FRESH: Ui = { sel: [], active: '', mode: 'object', how: 'v', on: new Set(), bones: [], bone: '', cursor: [0, 0, 0] };
export const STANDS = ['object3d', 'rig3d', 'cam3d', 'firelamp'];
export const isThing = (n?: ColourNode): n is ColourNode => n?.kind === 'shade' && STANDS.includes(n.op!);
/** An empty is an object that takes a mesh and has none: it only stands there for others. */
export const isEmpty = (n: ColourNode) => n.op === 'object3d' && opt(n, 'kind') === 8 && !n.ins?.geo;
const bare = (r: string) => r.split(':')[0], XYZ = ['x', 'y', 'z'] as const;
export const dial = (n: ColourNode, id: string) => `s.${n.op}.${id}`;
/** What a thing is called: its own name, or what it is. */
const KIND: Record<string, string> = { rig3d: 'Armature', cam3d: 'Camera' }, SHAPES = ['Box', 'Ball', 'Tube', 'Cone', 'Ring', 'Plane', 'Disc', 'Prism'];
export const calledOf = (n: ColourNode) => n.name ?? KIND[n.op!] ?? (n.op === 'firelamp' ? ['Sun', 'Point', 'Spot'][opt(n, 'kind')] : n.op === 'object3d' ? SHAPES[opt(n, 'kind')] ?? (n.ins?.geo ? 'Mesh' : 'Empty') : n.op === 'scene3d' ? 'Scene' : n.op!);
/** Everything in a scene as one sees it in a list: what stands there, with cameras and lights. */
export const everythingIn = (l: ColourNode[], scene: string): ColourNode[] => { const n = mapOf(l).get(scene), lamps = LAMPS.flatMap((k) => { const r = n?.ins?.[k], u = r ? mapOf(l).get(bare(r)) : undefined; return u?.op === 'firelamp' ? [u] : []; }); return [...standsIn(l, scene), ...lamps]; };

export class Work {
  layer: Layer; ui: Ui; /** Something to tell. */ said = ''; private at?: { of: Layer; l: ColourNode[] };
  constructor(layer: Layer, readonly scene: string, ui: Ui, /** The moment, in the layer's own time. */ readonly t: number, /** Pictures a second. */ readonly fps = 30, /** Every change makes a key where one stands. */ readonly auto = false) { this.layer = { ...layer }; this.ui = { ...ui, sel: ui.sel.slice(), /* Nobody changes it in place, and it can be large. */ on: ui.on, bones: ui.bones.slice() }; }
  /** The nodes as they are kept. */ get nodes(): ColourNode[] { return nodesOf(this.layer); }
  set nodes(l: ColourNode[]) { this.layer = { ...this.layer, nodes: l }; }
  /** The nodes as they are at this moment, with every slider that moves where it is now. */
  get now(): ColourNode[] { if (this.at?.of !== this.layer) this.at = { of: this.layer, l: nodesOf(still(this.layer, this.t, true)) }; return this.at.l; }
  node(id: string) { return mapOf(this.nodes).get(id); } live(id: string) { return mapOf(this.now).get(id); }
  get active() { return this.node(this.ui.active); }
  /** Chosen things that are still there, the one that counts last. */
  get chosen(): ColourNode[] { const l = this.ui.sel.map((id) => this.node(id)).filter(isThing); return l.sort((a, b) => Number(a.id === this.ui.active) - Number(b.id === this.ui.active)); }
  get things() { return everythingIn(this.nodes, this.scene); }
  update(id: string, patch: Partial<ColourNode> | ((n: ColourNode) => ColourNode)) { this.nodes = this.nodes.map((n) => (n.id === id ? (typeof patch === 'function' ? patch(n) : { ...n, ...patch }) : n)); }
  has(id: string, d: string) { return !!this.layer.keys?.[named(id, d)]?.length; }
  /** Sets sliders. One that moves over time gets a key here instead. */
  put(id: string, all: Record<string, number>, key = this.auto) {
    const n = this.node(id); if (!n) return; const plain: Record<string, number> = {}, keys = { ...this.layer.keys }; let moves = false;
    for (const [d, v0] of Object.entries(all)) { const v = Math.abs(v0) < 1e-12 ? 0 : v0, k = named(id, d); if (keys[k]?.length || (key && nodeValue(this.live(id), d) !== v)) { keys[k] = putKey(keys[k] ?? [], this.t, v, 'smooth'); moves = true; } else plain[d] = v; }
    if (Object.keys(plain).length) this.nodes = this.nodes.map((x) => (x.id === id ? { ...x, v: { ...x.v, ...plain } } : x)); if (moves) this.layer = { ...this.layer, keys };
  }
  /** Puts keys for sliders as they are now. */
  key(id: string, dials: string[]) { const n = this.live(id); if (!n) return; const keys = { ...this.layer.keys }; for (const d of dials) { const k = named(id, d); keys[k] = putKey(keys[k] ?? [], this.t, nodeValue(n, d), 'smooth'); } this.layer = { ...this.layer, keys }; }
  unkey(id: string, dials: string[], all = false) { const keys = { ...this.layer.keys }; for (const d of dials) { const k = named(id, d), l = keys[k]; if (!l) continue; const v = nodeValue(this.live(id), d), rest = all ? [] : l.filter((x) => Math.abs(x.t - this.t) > 0.5 / this.fps); if (rest.length) keys[k] = rest; else { delete keys[k]; this.nodes = this.nodes.map((x) => (x.id === id ? { ...x, v: { ...x.v, [d]: v } } : x)); } } this.layer = { ...this.layer, keys: Object.keys(keys).length ? keys : undefined }; }
  free(name: string) { const m = /^(.*?)\.(\d{3,})$/.exec(name), base = m ? m[1] : name, used = new Set(this.nodes.map((n) => n.name)); if (!used.has(name)) return name; for (let i = 1; ; i++) { const t = `${base}.${String(i).padStart(3, '0')}`; if (!used.has(t)) return t; } }
  add(op: string, v: Record<string, number> = {}, more: Partial<ColourNode> = {}): ColourNode { const n: ColourNode = { id: uid(), kind: 'shade', op, from: [], ins: {}, ...more, v: Object.fromEntries(Object.entries(v).map(([k, x]) => [/^[bk]\./.test(k) ? k : `s.${op}.${k}`, x])) }; this.nodes = [...firm(this.nodes), n]; return n; }
  wire(id: string, socket: string, ref?: string) { this.update(id, (n) => { const ins = { ...n.ins }; if (ref) ins[socket] = ref; else delete ins[socket]; return { ...n, ins }; }); }
  /** Puts a thing in the scene. */
  stand(id: string) { const s = this.node(this.scene); if (!s || Object.values(s.ins ?? {}).some((r) => bare(r) === id)) return; const n = this.node(id)!; if (n.op === 'firelamp') { const k = LAMPS.find((x) => !s.ins?.[x]); if (!k) { this.said = 'A scene has room for four lights.'; return; } this.wire(this.scene, k, `${id}:u`); return; } for (let i = 1; i <= 500; i++) if (!s.ins?.[`t${i}`]) { this.wire(this.scene, `t${i}`, `${id}:t`); if (n.op === 'cam3d' && !s.ins?.eye) this.wire(this.scene, 'eye', `${id}:y`); return; } }
  /** Takes nodes away, with their wires, their keys and what only they used. */
  drop(ids: string[]) {
    const gone = new Set(ids); const used = (id: string) => this.nodes.some((n) => !gone.has(n.id) && (Object.values(n.ins ?? {}).some((r) => bare(r) === id) || n.from?.some((r) => bare(r) === id)));
    for (const id of ids) for (const k of this.kidsOf(id)) if (!gone.has(k.id)) this.hang(k.id, undefined, true);
    for (const go = [...ids]; go.length; ) { const n = this.node(go.pop()!); for (const r of Object.values(n?.ins ?? {})) { const m = this.node(bare(r)); if (m && !gone.has(m.id) && !STANDS.includes(m.op!) && (m.kind === 'shade' || m.kind === 'source') && !['scene3d', 'room3d'].includes(m.op!) && !used(m.id)) { gone.add(m.id); go.push(m.id); } } }
    const clean = <V,>(all?: Record<string, V>) => { const l = Object.entries(all ?? {}).filter(([k]) => !isNamed(k) || !gone.has(partsOf(k)[0])); return l.length ? Object.fromEntries(l) : undefined; };
    this.nodes = firm(this.nodes).filter((n) => !gone.has(n.id)).map((n) => (Object.values(n.ins ?? {}).some((r) => gone.has(bare(r))) ? { ...n, ins: Object.fromEntries(Object.entries(n.ins!).filter(([, r]) => !gone.has(bare(r)))) } : n)).map((n) => (n.bones?.some((b) => (b.ik && gone.has(b.ik.to)) || (b.aim && gone.has(b.aim))) ? { ...n, bones: n.bones.map((b) => ({ ...b, ...(b.ik && gone.has(b.ik.to) && { ik: undefined }), ...(b.aim && gone.has(b.aim) && { aim: undefined }) })) } : n));
    this.layer = { ...this.layer, keys: clean(this.layer.keys), fns: clean(this.layer.fns), drives: clean(this.layer.drives) } as Layer; this.choose(this.ui.sel.filter((x) => !gone.has(x)));
  }
  choose(ids: string[], active = ids.at(-1) ?? '') { this.ui.sel = [...new Set(ids)]; this.ui.active = active; if (this.ui.mode !== 'object' && !ids.includes(active)) this.ui.mode = 'object'; }

  /* ---------- where things stand ---------- */
  parentOf(id: string) { const r = this.node(id)?.ins?.up; return r ? this.node(bare(r)) : undefined; }
  kidsOf(id: string) { return this.nodes.filter((n) => n.ins?.up && bare(n.ins.up) === id); }
  /** Whether one of the chosen things already carries this one along. */
  carried(id: string, ids = new Set(this.ui.sel)): boolean { let p = this.parentOf(id); for (let i = 0; p && i < 64; i++) { if (ids.has(p.id)) return true; p = this.parentOf(p.id); } return false; }
  world(id: string): M34 { const n = this.live(id); return n ? worldOf(this.now, n) : SAME(); }
  /** Puts a thing where these twelve numbers say, whatever it hangs on. */
  stay(id: string, m: ArrayLike<number>) {
    const n = this.live(id); if (!n) return; if (n.op === 'firelamp') { const at: V3 = [m[9], m[10], m[11]], z = unit([m[6], m[7], m[8]]), kind = opt(n, 'kind'), was = reader(mapOf(this.now)), far = len(sub(was.v(n, 'pos'), was.v(n, 'aim'))) || 1; this.put(id, { ...this.three(n, 'pos', at), ...(kind === 2 ? this.three(n, 'aim', sub(at, mul(z, far))) : kind === 0 ? { [dial(n, 'up')]: (Math.asin(Math.max(-1, Math.min(1, z[1]))) * 180) / Math.PI, [dial(n, 'round')]: (Math.atan2(z[0], z[2]) * 180) / Math.PI } : {}) }); return; }
    // What it hangs on comes off: that is all the matrix that is not its own.
    const own = this.ownOf(id), base = times(worldOf(this.now, { ...n, ins: { ...n.ins, aim: undefined as never } }), undo(own)), q = times(undo(base), m), { at, turn, size } = apart(q, this.turnOf(n)); this.lay(id, at, turn, size);
  }
  private three(n: ColourNode, id: string, v: V3) { return Object.fromEntries(XYZ.map((k, i) => [dial(n, `${id}.${k}`), v[i]])); }
  private turnOf(n: ColourNode): V3 { return reader(mapOf(this.now)).v(n, 'turn'); }
  /** A thing's own place, turn and size as twelve numbers. */
  private ownOf(id: string): M34 { const n = this.live(id)!, r = reader(mapOf(this.now)), at = r.v(n, 'pos'), t = turnedBy(r.v(n, 'turn')), s: V3 = n.op === 'cam3d' ? [1, 1, 1] : n.op === 'rig3d' ? r.v(n, 'size') : opt(n, 'kind') === 8 ? r.v(n, 'scale') : [1, 1, 1]; return Float64Array.from([...mul(t[0], s[0]), ...mul(t[1], s[1]), ...mul(t[2], s[2]), at[0], at[1] + footOf(this.now, n), at[2]]); }
  /** Sets place, turn and size, and only what is different. */
  lay(id: string, at: V3, turn: V3, size: V3) { const n = this.live(id)!, r = reader(mapOf(this.now)), near = (a: V3, b: V3) => a.every((x, i) => Math.abs(x - b[i]) < 1e-7 * Math.max(1, Math.abs(x))), all: Record<string, number> = {}, set = (k: string, v: V3) => { if (!near(v, r.v(n, k))) Object.assign(all, this.three(n, k, v.map((x) => +x.toFixed(6)) as V3)); };
    if (n.op === 'object3d' && opt(n, 'kind') !== 8) { const was = r.v(n, 'size'), next = was.map((x, i) => x * Math.abs(size[i])) as V3; set('pos', [at[0], at[1] - (opt(n, 'kind') > 4 ? 0 : next[1] / 2), at[2]]); set('turn', turn); set('size', next); } else { set('pos', at); set('turn', turn); if (n.op === 'rig3d') set('size', size); else if (n.op === 'object3d') set('scale', size); } this.put(id, all); }
  /** Hangs a thing on another one, or on nothing. It stays where it is. */
  hang(id: string, on?: string, keep = true, bone?: string) {
    const m = this.world(id); if (on && (on === id || this.under(on, id))) { this.said = 'A thing cannot hang on something that hangs on it.'; return; } this.update(id, (n) => { const v = { ...n.v }; for (const k of HUNG) delete v[k]; const say = { ...n.say }; delete say.bone; if (bone) say.bone = bone; return { ...n, v, say: Object.keys(say).length ? say : undefined }; }); this.wire(id, 'up', on && `${on}:t`);
    if (!on || !keep) { if (keep) this.stay(id, m); return; } const own = this.ownOf(id), up = times(this.world(id), undo(own)), inv = undo(up); this.update(id, (n) => ({ ...n, v: { ...n.v, ...Object.fromEntries(HUNG.map((k, i) => [k, inv[i]])) } })); this.stay(id, m);
  }
  private under(id: string, top: string): boolean { let p = this.parentOf(id); for (let i = 0; p && i < 64; i++) { if (p.id === top) return true; p = this.parentOf(p.id); } return false; }

  /* ---------- meshes ---------- */
  /** The node that holds the mesh of a thing, and the mesh as it can be changed: without what modifiers do to it. */
  meshOf(id = this.ui.active): { node: ColourNode; mesh: Mesh } | undefined { const n = this.live(id); if (n?.op !== 'object3d') return undefined; const base = chainOf(this.now, n).base; if (!base) return undefined; const got = base.mesh ?? meshFrom(this.now, `${base.id}:g`)?.mesh; return got && { node: base, mesh: got }; }
  setMesh(id: string, mesh: Mesh) { this.update(id, (n) => { const v = { ...n.v }; for (const k of Object.keys(v)) if (k.startsWith('s.mesh3d.')) delete v[k]; return { ...n, mesh, v }; }); }
  get pick(): Sel { return { mode: this.ui.how, on: this.ui.on }; }
  /** Changes the mesh that is being edited. */
  edit(fn: (m: Mesh, s: Sel) => { mesh: Mesh; sel?: Sel; said?: string }) { const x = this.meshOf(); if (!x) { this.said = 'Choose a mesh first.'; return; } const d = fn(x.mesh, this.pick); if (d.said) { this.said = d.said; return; } if (d.mesh !== x.mesh) this.setMesh(x.node.id, d.mesh); if (d.sel) { this.ui.how = d.sel.mode; this.ui.on = new Set(d.sel.on); } }
  /** The mesh of a thing with everything that modifiers do. */
  shape(id: string): Mesh { const n = this.live(id); return (n && n.op === 'object3d' && shapeOf(this.now, n)?.mesh) || EMPTY; }
  /** A box, a ball and so on becomes a mesh that can be changed point by point. */
  melt(id: string) {
    const n = this.live(id); if (n?.op !== 'object3d' || opt(n, 'kind') === 8) return; const mesh = shapeOf(this.now, n)!.mesh, foot = footOf(this.now, n), m = this.add('mesh3d', {}, { mesh, frame: n.frame }), y = dial(n, 'pos.y'), k = named(id, y);
    this.update(id, (x) => { const v = { ...x.v, [dial(n, 'kind')]: 8 }; if (foot) v[y] = (v[y] ?? 0) + foot; for (const d of ['size.x', 'size.y', 'size.z', 'round', 'hole']) delete v[dial(n, d)]; return { ...x, v, ins: { ...x.ins, geo: `${m.id}:g` } }; }); const l = this.layer.keys?.[k]; if (l && foot) this.layer = { ...this.layer, keys: { ...this.layer.keys, [k]: l.map((q) => ({ ...q, v: q.v + foot })) } };
  }

  /* ---------- moving, turning, sizing: the same for things, points and bones ---------- */
  /** `by` gives twelve numbers for a share from 0 to 1, about a place. */
  shift(by: (share: number, mid: V3) => M34, o: { mid?: V3; reach?: number; fall?: number; linked?: boolean; each?: boolean } = {}) {
    const { ui } = this, mid = o.mid ?? this.middle();
    if (ui.mode === 'object') { const top = this.chosen.filter((n) => !this.carried(n.id)), all = by(1, mid), go = top.map((n) => { const w = this.world(n.id); return [n.id, times(o.each ? by(1, [w[9], w[10], w[11]]) : all, w)] as const; }); for (const [id, m] of go) this.stay(id, m); return; }
    if (ui.mode === 'pose') { const n = this.live(ui.active); if (!n?.bones) return; const w = worldOf(this.now, n), inv = undo(w), all = by(1, mid), pick = new Set(ui.bones), by_ = new Map(n.bones.map((b) => [b.id, b])), led = (b: Bone): boolean => { let u = b.up && by_.get(b.up); while (u) { if (pick.has(u.id)) return true; u = u.up && by_.get(u.up); } return false; };
      const was = poseNow(this.now, n); for (const b of n.bones) { if (!pick.has(b.id) || led(b)) continue; const p = was.get(b.id)!, at = goes(w, [p[9], p[10], p[11]]), next = times(inv, times(o.each ? by(1, at) : all, times(w, p))); this.bend(n.id, b.id, next); } return; }
    const n = this.live(ui.active); if (!n) return; const w = worldOf(this.now, n), inv = undo(w), kept = new Map<number, M34>(), get = (k: number) => { let m = kept.get(k); if (!m) kept.set(k, (m = times(inv, times(by(k, mid), w)))); return m; };
    if (n.op === 'rig3d') { const l = new Set(ui.bones), m = get(1), at = (id: string, end: string) => l.has(`${id}:${end}`) || l.has(id); this.update(n.id, (x) => { const old = x.bones ?? [], head = new Map(old.map((b) => [b.id, at(b.id, 'head') ? goes(m, b.head) : b.head])), tail = new Map(old.map((b) => [b.id, at(b.id, 'tail') || old.some((k) => k.tied && k.up === b.id && at(k.id, 'head')) ? goes(m, b.tail) : b.tail])); return { ...x, bones: old.map((b) => { const h = b.tied && b.up && tail.has(b.up) ? tail.get(b.up)! : head.get(b.id)!; return { ...b, head: h, tail: tail.get(b.id)! }; }) }; }); return; }
    this.edit((m, s) => ({ mesh: this.bent(m, shares(m, s, o.reach ?? 0, o.fall ?? 0, o.linked), get) }));
  }
  private bent(m: Mesh, share: Map<number, number>, get: (k: number) => M34): Mesh { const v = m.v.slice(), shapes = m.shapes?.map((s) => ({ ...s, v: s.v.slice() })), one = get(1); for (const [i, k] of share) { const a: V3 = [v[i * 3], v[i * 3 + 1], v[i * 3 + 2]], b = goes(k >= 1 ? one : get(k), a); for (let e = 0; e < 3; e++) { v[i * 3 + e] = b[e]; shapes?.forEach((s) => { s.v[i * 3 + e] += b[e] - a[e]; }); } } return { ...m, v, ...(shapes && { shapes }) }; }
  /** Poses a bone so that it is where these twelve numbers say, in the space of its skeleton. */
  bend(rig: string, bone: string, next: M34) {
    const n = this.live(rig), b = n?.bones?.find((x) => x.id === bone); if (!n || !b) return; const u = b.up ? n.bones!.find((x) => x.id === b.up) : undefined, pu = u && poseNow(this.now, n).get(u.id), home = u && pu ? times(pu, times(undo(restOf(u)), restOf(b))) : restOf(b), q = times(undo(home), next), was = ['rx', 'ry', 'rz'].map((k) => n.v[`b.${bone}.${k}`] ?? 0) as V3, { at, turn, size } = apart(q, was), all: Record<string, number> = {}, set = (k: string, v: number, rest: number) => { const d = `b.${bone}.${k}`, r = +v.toFixed(5); if (Math.abs(r - (n.v[d] ?? rest)) > 1e-6) all[d] = r; };
    if (!b.tied) XYZ.forEach((k, i) => set(`p${k}`, at[i], 0)); XYZ.forEach((k, i) => { set(`r${k}`, turn[i], 0); set(`s${k}`, size[i], 1); }); this.put(rig, all);
  }
  pose(rig: string, bone: string, p: Partial<Pose>) { const all: Record<string, number> = {}; for (const [k, c] of [['place', 'p'], ['turn', 'r'], ['size', 's']] as const) p[k]?.forEach((v, i) => { all[`b.${bone}.${c}${XYZ[i]}`] = v; }); this.put(rig, all); }
  /** The middle of what is chosen, in the space of the scene. */
  middle(): V3 {
    const { ui } = this, l = this.spots(); if (!l.length) return ui.cursor; return mul(l.reduce(add, [0, 0, 0]), 1 / l.length);
  }
  /** Every place that is chosen. */
  spots(): V3[] {
    const { ui } = this; if (ui.mode === 'object') return this.chosen.map((n) => { const m = this.world(n.id); return [m[9], m[10], m[11]]; }); const n = this.live(ui.active); if (!n) return []; const w = worldOf(this.now, n);
    if (n.op === 'rig3d') { if (ui.mode === 'pose') { const p = poseNow(this.now, n); return ui.bones.flatMap((id) => { const m = p.get(id); return m ? [goes(w, [m[9], m[10], m[11]])] : []; }); } return (n.bones ?? []).flatMap((b) => [...(ui.bones.includes(b.id) || ui.bones.includes(`${b.id}:head`) ? [b.head] : []), ...(ui.bones.includes(b.id) || ui.bones.includes(`${b.id}:tail`) ? [b.tail] : [])]).map((p) => goes(w, p)); }
    const x = this.meshOf(); return x ? [...pointsIn(x.mesh, this.pick)].map((i) => goes(w, [x.mesh.v[i * 3], x.mesh.v[i * 3 + 1], x.mesh.v[i * 3 + 2]])) : [];
  }
}
const pointsIn = (m: Mesh, s: Sel) => (countOf(m) ? pointsOf(m, s) : new Set<number>());
/** Takes twelve numbers apart into a place, a turn and a size. Of all turns that mean the same it takes the one closest to `was`, so that keys do not spin. */
export const apart = (m: ArrayLike<number>, was: V3 = [0, 0, 0]): { at: V3; turn: V3; size: V3 } => {
  let x: V3 = [m[0], m[1], m[2]], y: V3 = [m[3], m[4], m[5]], z: V3 = [m[6], m[7], m[8]]; const size: V3 = [len(x), len(y), len(z)]; if (dot(cross(x, y), z) < 0) { size[0] = -size[0]; x = mul(x, -1); } x = unit(x); y = unit(sub(y, mul(x, dot(x, y)))); z = cross(x, y);
  const t = degreesOf(x, y, z), near = (v: number, w: number) => v + Math.round((w - v) / 360) * 360, two = [t, [t[0] + 180, 180 - t[1], t[2] + 180] as V3].map((q) => q.map((v, i) => near(v, was[i])) as V3), far = (q: V3) => q.reduce((a, v, i) => a + Math.abs(v - was[i]), 0); return { at: [m[9], m[10], m[11]], turn: far(two[0]) <= far(two[1]) ? two[0] : two[1], size };
};
export { lengthOf, points };
