import type { Shot } from '../fire/fires';
import type { Tex } from '../fire/grid';
import type { Stuff, Thing, V3 } from './scene';

/** A picture on the graphics card, when it was brought there, and its colour from afar. */
export interface Printed { shot: Shot; tex: Tex; made: number; mean: V3 }
/** Puts a picture on the graphics card, into the texture of the last one if there is one. */
export type Put = (had: Tex | undefined, shot: Shot) => Tex;
let count = 0;
/** Brings a picture to the graphics card, unless it is there already. */
export const bring = (put: Put, had: Printed | undefined, shot: Shot): Printed => {
  if (had?.shot === shot) return had; const { d } = shot, one = d instanceof Float32Array ? 1 : 255, sum = [0, 0, 0, 1e-6], step = Math.max(4, Math.floor(d.length / 4 / 400) * 4); for (let k = 0; k + 3 < d.length; k += step) { const a = d[k + 3] / one; for (let e = 0; e < 3; e++) sum[e] += (d[k + e] / one) ** 2.2 * a; sum[3] += a; }
  return { shot, tex: put(had?.tex, shot), made: ++count, mean: sum.slice(0, 3).map((x) => x / sum[3]) as V3 };
};
/** The pictures of materials, one for each material. */
export class Pictures {
  private all = new Map<string, Printed>();
  constructor(private put: Put, private free: (t: Tex) => void) {}
  /** Takes the newest of them, and lets go of those that are not there any more. */
  take(shots: Map<string, Shot | undefined>) { for (const [id, p] of this.all) if (!shots.get(id)) { this.free(p.tex); this.all.delete(id); } for (const [id, x] of shots) if (x) this.all.set(id, bring(this.put, this.all.get(id), x)); }
  of(id?: string): Printed | undefined { return id ? this.all.get(id) : undefined; }
  /** Puts them on the things that are made of their materials. */
  on(things: Thing[]): Thing[] {
    return things.map((t) => { const { pic } = t.stuff, p = this.of(pic?.of); if (!pic || !p) return t; /* A hair more than once, which has it go on past its edges. */ const stuff: Stuff = { ...t.stuff, wide: [1 / pic.many, 1 / pic.many], print: { tex: { ...p.tex, form: 'rgba8' }, fit: [1, 1, 1.00001, 0], cut: pic.cut, made: p.made, mean: p.mean, plain: true } }; return { ...t, stuff }; });
  }
  drop() { for (const p of this.all.values()) this.free(p.tex); this.all.clear(); }
}
