import type { Shot } from '../fire/fires';
import type { Thing } from './scene';

/** What simulations put into a scene: water as a net, sheets of cloth, and what they lie on. Views that draw the scene by themselves take it from here, so that nothing is worked out twice.
 *  The picture drawn last is kept as it is. Of the others, also of those made ahead of the film, a light copy is kept, because their pictures are shown again later without being drawn again. */
interface Kept { graph: unknown; t: number; l: Thing[]; all: Map<number, Thing[]>; bytes: number }
const last = new Map<string, Kept>(), subs = new Set<() => void>(), room = () => (typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches ? 10e6 : 48e6), moment = (t: number) => Math.round(t * 120);
/* Pictures belong to the graphics card of whoever made them. */
const bare = (l: Thing[]) => l.map((t) => ({ ...t, stuff: { ...t.stuff, print: undefined, torn: undefined } }));
/** `graph` is another one after every change of the nodes, and `ahead` says that nobody looks at this moment yet. */
export const brought = (scene: string, l: Thing[], t = 0, graph?: unknown, ahead = false) => {
  let k = last.get(scene); if (!k && !l.length) return; if (!k || k.graph !== graph) last.set(scene, (k = { graph, t: k?.t ?? t, l: k?.l ?? [], all: new Map(), bytes: 0 }));
  if (!ahead) { k.t = t; k.l = bare(l); } const at = moment(t), most = room(); if (l.length && !k.all.has(at) && k.bytes < most) { const size = l.reduce((a, x) => { const n = x.low ?? x.net; return a + (n.moved ? n.x.byteLength + n.face.byteLength : 0); }, 0); if (size < most / 24) { k.bytes += size; k.all.set(at, bare(l).map((x) => { const n = x.low ?? x.net; return { ...x, low: undefined, net: n.moved ? { ...n, x: n.x.slice(), face: n.face.slice() } : n }; })); } }
  if (!ahead) subs.forEach((f) => f());
};
/** What was there at a moment. Without it, what was there last. */
export const broughtTo = (scene: string, t?: number): Thing[] => { const k = last.get(scene); if (!k) return []; if (t === undefined || Math.abs(k.t - t) < 0.006) return k.l; const at = moment(t); for (const d of [0, 1, -1, 2, -2]) { const l = k.all.get(at + d); if (l) return l; } return k.l; };
/** The pictures on materials, as they were read last, for views that have a graphics card of their own. */
const pics = new Map<string, Map<string, Shot>>();
export const picsFrom = (scene: string, l: Map<string, Shot>) => { const had = pics.get(scene); if (had?.size === l.size && [...l].every(([k, x]) => had.get(k) === x)) return; if (l.size) pics.set(scene, l); else if (!had) return; else pics.delete(scene); subs.forEach((f) => f()); };
export const picsTo = (scene: string): Map<string, Shot> | undefined => pics.get(scene);
export const onBrought = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };
