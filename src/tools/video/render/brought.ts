import type { Shot } from '../fire/fires';
import type { Thing } from './scene';

/** What simulations put into a scene, as it was in the picture that was drawn last: water as a net, sheets of cloth, and what they lie on. Views that draw the scene by themselves take it from here, so that nothing is worked out twice. */
const last = new Map<string, Thing[]>(), subs = new Set<() => void>();
export const brought = (scene: string, l: Thing[]) => { if (!l.length && !last.has(scene)) return; /* Pictures belong to the graphics card of whoever made them. */ if (l.length) last.set(scene, l.map((t) => ({ ...t, stuff: { ...t.stuff, print: undefined, torn: undefined } }))); else last.delete(scene); subs.forEach((f) => f()); };
export const broughtTo = (scene: string): Thing[] => last.get(scene) ?? [];
/** The pictures on materials, as they were read last, for views that have a graphics card of their own. */
const pics = new Map<string, Map<string, Shot>>();
export const picsFrom = (scene: string, l: Map<string, Shot>) => { const had = pics.get(scene); if (had?.size === l.size && [...l].every(([k, x]) => had.get(k) === x)) return; if (l.size) pics.set(scene, l); else if (!had) return; else pics.delete(scene); subs.forEach((f) => f()); };
export const picsTo = (scene: string): Map<string, Shot> | undefined => pics.get(scene);
export const onBrought = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };
