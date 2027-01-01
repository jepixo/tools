import type { Thing } from './scene';

/** What simulations put into a scene, as it was in the picture that was drawn last: water as a net, sheets of cloth, and what they lie on. Views that draw the scene by themselves take it from here, so that nothing is worked out twice. */
const last = new Map<string, Thing[]>(), subs = new Set<() => void>();
export const brought = (scene: string, l: Thing[]) => { if (!l.length && !last.has(scene)) return; /* Pictures belong to the graphics card of whoever made them. */ if (l.length) last.set(scene, l.map((t) => ({ ...t, stuff: { ...t.stuff, print: undefined, torn: undefined } }))); else last.delete(scene); subs.forEach((f) => f()); };
export const broughtTo = (scene: string): Thing[] => last.get(scene) ?? [];
export const onBrought = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };
