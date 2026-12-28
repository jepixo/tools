import { after, firm, outOf } from './graph';
import { settled, undone } from './group';
import { cameraOf } from './fire/nodes';
import { RIDE, ride } from './fire/ride';
import { oversOf, placesOf, ratioOf, still, type Asset, type Clip, type Layer, type Place, type Project, type TextItem } from './model';
import type { ColourNode, Pt } from './nodes';
import { LIT, SIDES } from './placing';
import { FILMED } from './render/nodes';
import { anchorOf, aroundAt, chainOf, spotAt, untouched, type Chain, type Spot, type Track } from './place';

/* Lets what is wired to a place go along with it. The nodes for tracking say what hangs where. Before a moment of a layer is drawn, they are taken out of its graph again, and what they stand for is written into the settings of the layer and its nodes. So nothing that draws has to know about them. */

const OPS = new Set(['tracker', 'place', 'goes', 'pinned']);
export const isTracking = (n: ColourNode) => n.kind === 'shade' && OPS.has(n.op!);
/** Whether something in a layer hangs on a place. */
export const tied = (x: object) => !!(x as Layer).nodes?.some(isTracking);
interface Desk { project: Project; assets: Map<string, Asset>; /** How large a text is, in pixels of a canvas that is `w` wide. */ size?: (x: TextItem, w: number, h: number) => { w: number; h: number } }
/** Which project a layer is in, by the layer itself and by its name, for copies of it. */
const homes = new WeakMap<object, Desk>(), names = new Map<string, Desk>(), tracks = new Map<string, Track>(); let round = 0;
/** Goes up whenever a layer may hang on something else than before. */
export const turnOf = () => round;
/** The project that is worked on or drawn. Has to be told before its layers are asked for. */
export function settle(desk: Desk) {
  const { project: p } = desk; round++; for (const q of [p, ...(p.lines ?? []).map((l) => l.project)]) for (const t of q.tracks ?? []) tracks.set(t.id, t); for (const x of [...p.clips, ...p.texts, ...(p.whole ? [p.whole] : [])]) if (tied(x)) { homes.set(x, desk); names.set(x.id, desk); }
}
const trackOf = (d: Desk, id: string) => d.project.tracks?.find((t) => t.id === id) ?? tracks.get(id);

/** Where a film is on the canvas: its middle, its size and its turn, all in canvas widths and heights. */
interface Box { x: number; y: number; w: number; h: number; turn: number; flipX: boolean; flipY: boolean }
const boxOf = (d: Desk, c: Clip): Box | undefined => { const a = d.assets.get(c.asset); if (!a?.w) return undefined; const [W, H] = ratioOf(d.project), k = (c.fill ? Math.max : Math.min)(W / a.w, H / a.h) * c.scale; return { x: 0.5 + c.x, y: 0.5 + c.y, w: (a.w * k) / W, h: (a.h * k) / H, turn: c.rotation, flipX: c.flipX, flipY: c.flipY }; };
const rot = (x: number, y: number, deg: number): Pt => { const c = Math.cos((deg * Math.PI) / 180), s = Math.sin((deg * Math.PI) / 180); return [x * c - y * s, x * s + y * c]; };
/** From shares of a layer's own picture to shares of the canvas, and back. `r` is how much wider than high the canvas is. */
const outward = (b: Box, [u, v]: Pt, r: number): Pt => { const [x, y] = rot((b.flipX ? 0.5 - u : u - 0.5) * b.w * r, (b.flipY ? 0.5 - v : v - 0.5) * b.h, b.turn); return [b.x + x / r, b.y + y]; }, inward = (b: Box, [X, Y]: Pt, r: number): Pt => { const [x, y] = rot((X - b.x) * r, Y - b.y, -b.turn), u = x / r / b.w, v = y / b.h; return [0.5 + (b.flipX ? -u : u), 0.5 + (b.flipY ? -v : v)]; };
/** The clip that shows a film at a moment of the project, or the one that does so next to it. */
const hostOf = (d: Desk, file: string, T: number, not: string): Place | undefined => { const l = [...placesOf(d.project.clips), ...oversOf(d.project.clips)].filter((x) => x.clip.asset === file && x.clip.id !== not), off = (x: Place) => Math.max(x.start - T, T - x.end, 0); return l.sort((a, b) => off(a) - off(b))[0]; };
/** When a moment of a layer is in the project. */
const timeOf = (d: Desk, x: Layer, t: number): number => { if ('text' in x) return x.start + t; if (!('asset' in x)) return t; const at = [...placesOf(d.project.clips), ...oversOf(d.project.clips)].find((p) => p.clip.id === x.id); return at ? at.start + (t - x.from) / x.speed : t; };

/** What a film's places look like from a layer. */
interface View { /** The second of the film. */ now: number; /** From shares of the film's picture to those of the layer's own. */ put: (p: Pt) => Pt; /** How wide the film is, counted in widths of the layer's picture. */ wide: number; turn: number; /** The layer's own picture, height against width. */ high: number }
let deep = 0;
function viewOf(d: Desk, x: Layer, t: number, track: Track): View | undefined {
  if ('asset' in x && x.asset === track.file) { const a = d.assets.get(x.asset); return { now: t, put: (p) => p, wide: 1, turn: 0, high: a?.w ? a.h / a.w : track.high }; }
  const T = timeOf(d, x, t), h = hostOf(d, track.file, T, x.id); if (!h || deep > 3) return undefined; const now = h.clip.from + (T - h.start) * h.clip.speed, [W, H] = ratioOf(d.project), r = W / H; deep++; const from = boxOf(d, still(h.clip, now)); deep--; if (!from) return undefined;
  const size = 'text' in x ? d.size?.(x, 1600, 1600 / r) : undefined, own: Box | undefined = 'asset' in x ? boxOf(d, x) : 'text' in x && size ? { x: 0.5 + x.x, y: 0.5 + x.y, w: size.w / 1600, h: (size.h * r) / 1600, turn: x.rotation, flipX: false, flipY: false } : undefined; return own ? { now, put: (p) => inward(own, outward(from, p, r), r), wide: from.w / own.w, turn: from.turn - own.turn, high: own.h / own.w / r } : { now, put: (p) => outward(from, p, r), wide: from.w, turn: from.turn, high: 1 / r };
}

const PIN = ['ax', 'ay', 'bx', 'by', 'cx', 'cy', 'dx', 'dy'], AWAY = [-3, -3, -2.9, -3, -2.9, -2.9, -3, -2.9];
/** How high a picture that is wired in is, against its width: that of the file it comes from when it fills its frame. */
const tallOf = (d: Desk, l: ColourNode[], ref: string | undefined, rest: number) => { const n = l.find((x) => x.id === ref), a = n?.kind === 'source' && Math.round(n.v['s.fit'] ?? 0) === 2 ? d.assets.get(n.asset ?? '') : undefined; return a?.w ? a.h / a.w : rest; };

/** Moves a whole layer along with a place. At the moment when the place was made it is just where its own sliders say, and from there on it goes, grows and turns with it. */
function carried<T extends Clip | TextItem>(d: Desk, x: T, c: Chain, track: Track, t: number): T {
  const T_ = timeOf(d, x, t), [W, H] = ratioOf(d.project), r = W / H, a = c.places[0] ? anchorOf(c.places[0]).t : track.cam?.times[0] ?? track.from, h = hostOf(d, track.file, T_, x.id); if (!h || deep > 3) return x; const now = h.clip.from + (T_ - h.start) * h.clip.speed; deep++; const b0 = boxOf(d, still(h.clip, a)), b1 = boxOf(d, still(h.clip, now)); deep--;
  const s0 = spotAt(track, untouched(c), a), s1 = spotAt(track, c, now); if (!b0 || !b1 || !s0 || !s1) return x; if (s1.behind) return { ...x, opacity: 0 }; const o0 = outward(b0, s0.at, r), o1 = outward(b1, s1.at, r), k = (b1.w * s1.size) / (b0.w * s0.size), sign = b1.flipX !== b1.flipY ? -1 : 1, turn = sign * (s1.turn + s1.spin) + b1.turn - b0.turn, [X, Y] = rot((0.5 + x.x - o0[0]) * r * k, (0.5 + x.y - o0[1]) * k, turn), at = { x: o1[0] + X / r - 0.5, y: o1[1] + Y - 0.5, rotation: x.rotation + turn };
  if (!('text' in x)) return { ...x, ...at, scale: x.scale * k };
  // Letters that burn grow and shrink as a finished picture, flames and all. A new size of the letters would leave the flames as they are. The sides of that picture come into view, so smoke and flames fade there.
  if (!x.nodes?.some((n) => n.op === 'firesim')) return { ...x, ...at, size: x.size * k }; const l = firm(x.nodes.filter((n) => !isTracking(n))), grow: ColourNode = { id: '~grow', v: { 'f.xform.zoom': k }, fx: 'xform' }; return { ...x, ...at, nodes: after(l, outOf(l), grow).map((n) => (n.op === 'fire' && !(n.v['s.fire.rim'] > 0) ? { ...n, v: { ...n.v, 's.fire.rim': 0.18 } } : n)) };
}
/** A fire that stands on a place. Its own sliders still count: they move, turn and grow it from there. */
function standing(l: ColourNode[], n: ColourNode, s: Spot, v: View): ColourNode[] {
  const p = v.put(s.at), flat = settled(l), me = flat.find((x) => x.id === n.id) ?? n, own = (k: string, or: number) => me.v[`s.fire.${k}`] ?? or, scale = own('scale', 1), cam = s.eye && n.ins?.eye && l.find((x) => x.id === n.ins!.eye.split(':')[0])?.op === 'tracker' ? { ...cameraOf(flat.map((x) => (x.id === n.id ? { ...x, ins: { ...x.ins, eye: '' } } : x)), n.id), ...s.eye } : undefined;
  const lens: ColourNode | undefined = cam && { id: `${n.id}~eye`, kind: 'shade', op: 'firecam', v: { 's.firecam.round': cam.round, 's.firecam.up': cam.up, 's.firecam.far': cam.far, 's.firecam.wide': cam.wide }, from: [] }, seen = lens ? [lens, ...flat.map((x) => (x.id === n.id ? { ...x, ins: { ...x.ins, eye: lens.id } } : x))] : flat;
  const [to] = ride(firm(seen), n.id, [{ t: 0, at: p, wide: s.wide * v.wide * scale, turn: s.turn + v.turn - own('turn.z', 0) }], 1 / v.high); if (!to) return [n]; const k = to.v[3] / scale, value = [to.v[0] + own('place.x', 0) * k, to.v[1] + own('place.y', 0) * k, to.v[2] + own('place.z', 0) * k, to.v[3], to.v[4]], set = Object.fromEntries(RIDE.map((q, i) => [`s.fire.${q}`, undone(l, n.id, `s.fire.${q}`, value[i])])), { on: _, eye, ...ins } = n.ins ?? {}; void _;
  return [...(lens ? [{ ...lens, within: n.within }] : []), { ...n, v: { ...n.v, ...set, 's.fire.turn.y': (n.v['s.fire.turn.y'] ?? 0) - s.spin }, ins: { ...ins, ...(lens ? { eye: lens.id } : eye && !cam ? { eye } : {}) } }];
}

/** A 3D scene that stands on a place, seen through the camera of the film. Its floor is the ground there, and the Place is as wide as the space that the scene shows. */
function filmed(n: ColourNode, c: Chain, track: Track, v: View): ColourNode {
  const { on: _, ...ins } = n.ins ?? {}, a = aroundAt(track, c, v.now); void _; if (!a) return { ...n, ins }; type V = [number, number, number]; const dot = (p: V, q: V) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2], add = (p: V, q: V, k: number): V => [p[0] + q[0] * k, p[1] + q[1] * k, p[2] + q[2] * k], unit = (p: V): V => { const l = Math.hypot(...p) || 1; return [p[0] / l, p[1] / l, p[2] / l]; }, cross = (p: V, q: V): V => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];
  // The sides of the scene as the camera sees them: right, down and ahead.
  const Y = unit(a.up), flat = add(a.side, Y, -dot(a.side, Y)), X = Math.hypot(...flat) > 0.05 ? unit(flat) : unit(cross(Y, Math.abs(Y[2]) > 0.9 ? [0, 1, 0] : [0, 0, 1])), Z = cross(X, Y), into = (d: V): V => [dot(d, X), dot(d, Y), dot(d, Z)], long = n.v['s.scene3d.size.x'] ?? 2;
  // What the middle and the sides of the layer's picture look at. A film that is moved, turned or cropped is only a straight way off.
  const o = v.put([0, 0]), u = v.put([1, 0]), w = v.put([0, 1]), [ax, ay, bx, by] = [u[0] - o[0], u[1] - o[1], w[0] - o[0], w[1] - o[1]], m = ax * by - ay * bx || 1, ray = (P: number, Q: number): V => { const p = P - o[0], q = Q - o[1]; return [((p * by - q * bx) / m - 0.5) / a.lens, (((q * ax - p * ay) / m - 0.5) * track.high) / a.lens, 1]; }, mid = ray(0.5, 0.5), right = add(ray(1, 0.5), mid, -1), high = add(ray(0.5, 0), mid, -1), tall = Math.hypot(...high), eye = into(a.at).map((x) => -x * long) as V, val = [...eye, ...into(unit(right)), ...into(unit(high)), ...into(mid), tall];
  return { ...n, ins, v: { ...n.v, ...Object.fromEntries(FILMED.map((k, i) => [k, val[i]])) } };
}

/** A light on the film from a fire that stands on a place: what each pixel looks at, and where the flames are. */
function shining(n: ColourNode, c: Chain, track: Track, v: View): ColourNode {
  const { on: _, ...ins } = n.ins ?? {}, a = aroundAt(track, c, v.now), s = spotAt(track, c, v.now); void _; if (!a || !s) return { ...n, ins };
  // From the layer's picture to the film's, which both are straight ways: three corners tell all.
  const o = v.put([0, 0]), u = v.put([1, 0]), w = v.put([0, 1]), [ax, ay, bx, by] = [u[0] - o[0], u[1] - o[1], w[0] - o[0], w[1] - o[1]], m = ax * by - ay * bx || 1, film = (X: number, Y: number): Pt => { const p = X - o[0], q = Y - o[1]; return [(p * by - q * bx) / m, (q * ax - p * ay) / m]; }, ray = (p: Pt): Pt => [(p[0] - 0.5) / a.lens, ((p[1] - 0.5) * track.high) / a.lens], r0 = ray(film(0, 0)), r1 = ray(film(1, 0)), r2 = ray(film(0, 1));
  const high = 0.9 * (n.v['s.firelight.high'] ?? 1), at = a.at.map((x, i) => x + a.up[i] * high), sides = Array.from({ length: SIDES + 1 }, (_, i) => a.sides[i] ?? [0, 0, 0, 0, 0]), foot = v.put(s.at), wide = s.wide * v.wide * 2, tall = (wide * 1.5) / v.high, val = [r0[0], r1[0] - r0[0], r2[0] - r0[0], r0[1], r1[1] - r0[1], r2[1] - r0[1], ...at, ...sides.flat(), ...a.up, foot[0], 1 - foot[1] + tall * 0.5, wide, tall, 1];
  return { ...n, ins, v: { ...n.v, ...Object.fromEntries(LIT.map((k, i) => [`s.firelight.${k}`, val[i]])) } };
}

/** A layer at a moment, `t` in its own seconds, with everything that hangs on a place where it belongs, and without the nodes that said so. `raw` is the layer as it is in the project. */
export function follow<T extends object>(at: T, raw: object, t: number): T {
  let x = at as unknown as Layer; const l = x.nodes!, d = homes.get(raw) ?? names.get((raw as Layer).id), found = (ref: string | undefined) => { const c = ref && d ? chainOf(l, ref) : undefined, track = c && trackOf(d!, c.track); return track ? { c: c!, track } : undefined; };
  const go = l.find((n) => n.op === 'goes' && !n.off && n.ins?.on), on = go && 'x' in x ? found(go.ins!.on) : undefined; if (on) x = carried(d!, x as Clip | TextItem, on.c, on.track, t);
  const nodes = x.nodes!.flatMap((n): ColourNode[] => {
    if (n.op === 'pinned' && n.kind === 'shade') { const pic = n.ins?.pic ?? 'in', f = n.off ? undefined : found(n.ins?.on), v = f && viewOf(d!, x, t, f.track), tall = v && tallOf(d!, l, pic, v.high), s = v && spotAt(f.track, f.c, v.now, tall), q = s && !s.behind ? s.quad?.map(v!.put) : undefined, { kind: _k, op: _o, ins: _i, port: _p, ...rest } = n; void [_k, _o, _i, _p]; const value = q ? q.flat() : f ? AWAY : undefined; return [{ ...rest, from: [pic], ...(n.off || !value ? { off: true, v: {} } : { fx: 'pin', v: { ...Object.fromEntries(PIN.map((k, i) => [`f.pin.${k}`, value[i]])), 'f.pin.fine': 1 } }) }]; }
    if (isTracking(n)) return []; if (n.op === 'firelight') { const f = found(n.ins?.on), v = f && viewOf(d!, x, t, f.track), { on: _, ...ins } = n.ins ?? {}; void _; return [v ? shining(n, f.c, f.track, v) : { ...n, ins }]; } if (n.op === 'scene3d' && n.ins?.on) { const f = found(n.ins.on), v = f && viewOf(d!, x, t, f.track), { on: _, ...ins } = n.ins; void _; return [v ? filmed(n, f.c, f.track, v) : { ...n, ins }]; } if (n.op !== 'fire' || !n.ins?.on) { return n.op === 'fire' && n.ins?.eye && l.find((m) => m.id === n.ins!.eye.split(':')[0])?.op === 'tracker' ? [{ ...n, ins: Object.fromEntries(Object.entries(n.ins).filter(([k]) => k !== 'eye')) }] : [n]; }
    const f = found(n.ins.on), v = f && viewOf(d!, x, t, f.track), s = v && spotAt(f.track, f.c, v.now); return s ? standing(x.nodes!, n, s, v!) : [{ ...n, ins: Object.fromEntries(Object.entries(n.ins).filter(([k]) => k !== 'on')) }];
  });
  // A layer whose graph held nothing else goes on as one without a graph.
  const idle = nodes.every((n) => !n.kind && !n.fx && !n.window && !n.key && !n.mask && !n.curves && !n.lut && !Object.keys(n.v).length); return { ...x, nodes: idle ? undefined : nodes } as unknown as T;
}

/** A place as it is seen on the picture of the layer whose graph it is in, for a handle on it: its corners and middle now, where it would be without its own sliders, and how a spot on that picture is told to the film. */
export function seenPlace(x: Layer, t: number, id: string): { quad?: Pt[]; at: Pt; bare: Spot; now: number; back: (p: Pt) => Pt; first: boolean; held: boolean } | undefined {
  const d = homes.get(x) ?? names.get(x.id), l = still(x, t, true).nodes ?? [], n = l.find((y) => y.id === id), c = d && chainOf(l, id), track = c && trackOf(d!, c.track); if (!n || !c || !track || deep) return undefined; const v = viewOf(d!, still(x, t), t, track), s = v && spotAt(track, c, v.now), bare = v && spotAt(track, untouched(c), v.now); if (!v || !s || !bare || s.behind || bare.behind) return undefined;
  const o = v.put([0, 0]), a = v.put([1, 0]), b = v.put([0, 1]), [ax, ay, bx, by] = [a[0] - o[0], a[1] - o[1], b[0] - o[0], b[1] - o[1]], m = ax * by - ay * bx || 1; return { quad: s.quad?.map(v.put), at: v.put(s.at), bare, now: v.now, first: c.places.length === 1, held: l.some((y) => y.op === 'goes' && chainOf(l, y.ins?.on)?.places.some((q) => q.id === id)), back: ([X, Y]) => { const p = X - o[0], q = Y - o[1]; return [(p * by - q * bx) / m, (q * ax - p * ay) / m]; } };
}
/** Which second of a film a layer shows at a moment of its own. */
export const filmAt = (p: Project, assets: Map<string, Asset>, x: Layer, t: number, file: string): number => { if ('asset' in x && x.asset === file) return t; const d = { project: p, assets }, T = timeOf(d, x, t), h = hostOf(d, file, T, x.id); return h ? h.clip.from + (T - h.start) * h.clip.speed : 0; };
/** How much larger and how far turned a layer is than its own sliders say, because it goes along with something. What is pulled on the picture has to be taken back by that. */
export function carriedBy(x: object, t: number): { size: number; turn: number } { const plain = { size: 1, turn: 0 }; if (!tied(x) || !('x' in x)) return plain; const a = still(x as Clip, t, true) as Clip & TextItem, b = still(x as Clip, t) as Clip & TextItem, k = 'text' in x ? (b.size / a.size) * (b.nodes?.find((n) => n.id === '~grow')?.v['f.xform.zoom'] ?? 1) : b.scale / a.scale; return { size: k || 1, turn: b.rotation - a.rotation }; }

/** What the places in a layer rest on, for whoever keeps something that was worked out from them. */
export const restsOn = (x: Layer): unknown => { if (!tied(x)) return undefined; const d = homes.get(x) ?? names.get(x.id), ids = [...new Set(x.nodes!.flatMap((n) => (n.op === 'tracker' && n.say?.track ? [n.say.track] : [])))]; return ids.map((id) => { const t = d && trackOf(d, id); if (!t) return id; const own = 'asset' in x && x.asset === t.file, h = own ? undefined : hostOf(d, t.file, timeOf(d, x, 'asset' in x ? x.from : 0), x.id); return [id, t.made, x.nodes!.filter(isTracking).map((n) => [n.id, n.op, n.off, n.v, n.ins]), h && [h.start, { ...h.clip, nodes: 0, comp: 0, grade: 0 }]]; }); };
