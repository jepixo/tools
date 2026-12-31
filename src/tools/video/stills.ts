import type { Layer } from './model';
import type { ColourNode } from './nodes';

/* Scenes in space where nothing moves. Drawn once they are only a picture, so a show that has the same scene on air, beside it and in a list pays for it once. */

/** What works something out step by step and has a clock of its own. */
export const SIMS = new Set(['firesim', 'watersim', 'clothsim', 'cloth', 'water', 'fire']);
const CALM = new Set(['scene3d', 'object3d', 'stuff3d', 'room3d', 'firecam', 'firelamp']);
/** Whether a layer is such a scene and nothing else. Looks that are drawn anew by hand or get cleaner with time do not count. */
const known = new WeakMap<ColourNode[], boolean>();
export function stands(x: Layer): boolean {
  if (!x.nodes || x.comp || x.keys || x.fns || x.drives) return false; let is = known.get(x.nodes);
  if (is === undefined) { is = x.nodes.some((n) => n.op === 'scene3d') && x.nodes.every((n) => (n.op ? CALM.has(n.op) && !(n.op === 'scene3d' && [1, 3].includes(Math.round(n.v['s.scene3d.look'] ?? 0))) && !Object.values(n.ins ?? {}).includes('in') : !n.fx && !n.tool && !n.asset && !n.window)); known.set(x.nodes, is); } return is;
}
/** A picture settles while its room and its shadows are made, so it is drawn again a few times, further and further apart, and then no more. */
const AGAIN = [0, 60, 700, 2500];
class Still {
  c?: HTMLCanvasElement; private n = 0; private next = 0; constructor(readonly w: number, readonly h: number) {}
  get done() { return this.n >= AGAIN.length; }
  /** Whether it is worth drawing once more now. */
  get due() { return !this.done && performance.now() >= this.next; }
  see(src: CanvasImageSource) { this.next = performance.now() + (AGAIN[++this.n] ?? 0); if (this.n < 2) return; const c = (this.c ??= document.createElement('canvas')); c.width = this.w; c.height = this.h; c.getContext('2d')!.drawImage(src, 0, 0, this.w, this.h); }
}
const stills = new WeakMap<ColourNode[], Map<string, Still>>();
/** The kept picture of a scene. One that is there already and larger will do as well, so a smaller picture never costs another drawing. */
export function stillOf(nodes: ColourNode[], of: string, w: number, h: number): Still {
  let m = stills.get(nodes); if (!m) stills.set(nodes, (m = new Map())); const k = `${w}/${h}/${of}`; for (const [j, x] of m) if (x.done && x.w >= w && x.h >= h && j.endsWith(`/${of}`)) return x;
  let s = m.get(k); if (!s) { if (m.size > 5) m.delete(m.keys().next().value!); m.set(k, (s = new Still(w, h))); } return s;
}
