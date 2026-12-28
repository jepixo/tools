import type { ColourNode } from '../nodes';
import { Fires, type Ask, type Baked, type Shot } from '../fire/fires';
import type { Card, Tex, V3 } from '../fire/grid';
import type { Show } from '../fire/look';
import type { Host } from '../fire/outs';
import { isFire, kinOf, pictured } from '../fire/nodes';
import { WaterPainter, type WaterShow } from './look';
import { isSea, isWaterPicture, poolAt, poolOf, viewIn, waterEye, waterTiming, windOf } from './nodes';
import { Runs, bringIn, type Kind, type Work } from './runs';
import { Sea } from './sea';
import { Water, cubesOf } from './solver';
import { isClothPicture } from '../cloth/nodes';
import { CLOTH, type ClothWork } from '../cloth/cloths';
import { isScenePicture } from '../render/nodes';
import { SPACE } from '../render/space';

/** Water as a simulation that `Runs` can keep going. */
export class WaterWork implements Work {
  private water: Water; private painter: WaterPainter; private stuff?: Tex; private shot?: Shot; private filled = 1; private back?: Tex; private under?: Tex; private seen?: Shot;
  constructor(private card: Card, l: ColourNode[], sim: ColourNode, q: Ask) { this.water = new Water(card, tankOf(l, sim, q, card)); this.painter = new WaterPainter(card, this.water); }
  get steps() { return this.water.steps; }
  reset() { this.water.reset(); }
  drop() { this.painter.drop(); this.water.drop(); this.card.free(this.stuff, this.back, this.under); }
  /** Its surface, for a scene that draws it. */ surface(k: { smooth: number; drop: number }) { return this.painter.surface(k); }
  step(l: ColourNode[], q: Ask, time: number, dt: number) {
    const sim = poolOf(l, q.step.id)!; if (q.picture && q.picture !== this.shot) { this.shot = q.picture; this.stuff = bringIn(this.card, this.stuff, q.picture); const { d } = q.picture; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 127) n++; this.filled = n / (d.length / 4); }
    this.water.step({ ...poolAt(l, sim, time, this.water.steps === 0, dt, half(l, q)), tank: this.water.tank, picture: this.stuff, filled: this.filled }, dt);
  }
  paint(l: ColourNode[], q: Ask, w: number, h: number) {
    if (q.behind && q.behind !== this.seen) { this.seen = q.behind; this.back = bringIn(this.card, this.back, q.behind, true); } if (q.under) this.under = bringIn(this.card, this.under, q.under, true);
    this.painter.paint(viewIn(l, q.step.id), w, h, { pic: q.behind && this.back, under: q.under && this.under }, q.step.show as WaterShow, q.how === 'exact' ? 2 : 1);
  }
}
/** The open sea, which needs no box. */
class SeaWork implements Work {
  private sea: Sea; private back?: Tex; private under?: Tex; private seen?: Shot;
  constructor(private card: Card) { this.sea = new Sea(card); }
  get steps() { return this.sea.steps; }
  reset() { this.sea.reset(); }
  drop() { this.sea.drop(); this.card.free(this.back, this.under); }
  step(l: ColourNode[], q: Ask, _: number, dt: number) { this.sea.step(windOf(l, poolOf(l, q.step.id)!), dt); }
  paint(l: ColourNode[], q: Ask, w: number, h: number) {
    if (q.behind && q.behind !== this.seen) { this.seen = q.behind; this.back = bringIn(this.card, this.back, q.behind, true); } if (q.under) this.under = bringIn(this.card, this.under, q.under, true);
    this.sea.paint(viewIn(l, q.step.id), w, h, { pic: q.behind && this.back, under: q.under && this.under }, Math.max(0, ['picture', 'cover', 'depth'].indexOf(q.step.show)), q.how === 'exact' ? 2 : 1);
  }
}
/** Half of what the camera sees in the middle of the box, for shapes that fill the view. */
const half = (l: ColourNode[], q: Ask): { half: [number, number]; at: V3 } => { const sim = poolOf(l, q.step.id)!, z = sizeOf(l, sim), eye = waterEye(l, q.step.id), tall = Math.max(z[1], Math.max(z[0], z[2]) * 0.8) * 0.5 * eye.far; return { half: [(tall * q.w) / q.h, tall], at: [eye.aim[0] * z[0], (0.5 + eye.aim[1]) * z[1], 0] }; };
const NONE = { half: [1, 1] as [number, number], at: [0, 1, 0] as V3 }, bare = (l: ColourNode[], sim: ColourNode) => poolAt(l, sim, 0, false, 1, NONE).tank, sizeOf = (l: ColourNode[], sim: ColourNode) => bare(l, sim).size;
/** The box, as fine as the graphics card can take it. The surface has eight cubes for each of the flow. */
const tankOf = (l: ColourNode[], sim: ColourNode, _: Ask | undefined, card: Card) => { const t = { ...bare(l, sim) }; for (let i = 0; i < 6; i++) { const n = cubesOf(t).map((x) => (x + 2) * 2), all = n[0] * n[1] * n[2]; if (all < (card.most * 0.9) ** 2 && all < 34e6) break; t.detail = Math.max(24, Math.round(t.detail * 0.8)); } return t; };

export const WATER: Kind = {
  sorry: 'This device cannot work out water: its graphics card has no fine enough numbers', sim: poolOf, timing: waterTiming,
  words: (q, now) => {
    const l = q.moving ? q.at(q.from) : now, sim = poolOf(l, q.step.id), run = new Set(sim ? kinOf(l, sim.id).map((n) => n.id) : []), word = (runs: boolean) => JSON.stringify([kinOf(l, q.step.id).filter((n) => run.has(n.id) === runs).map((n) => [n.id, n.op, n.off ? 1 : 0, n.v, n.ins, ...(isFire(n) ? [] : [n.kind, n.asset, n.from, n.curves, n.say])]), q.moving ?? 0]), pic = pictured(l, q.step.id);
    return { run: word(true) + (pic && sim && !isSea(sim) ? JSON.stringify(waterEye(l, q.step.id)) : ''), look: word(false), stuff: q.stuff };
  },
  frame: (l, sim, card) => (isSea(sim) ? 'sea' : JSON.stringify([bare(l, sim), card.most])), make: (card, l, sim, q) => (isSea(sim) ? new SeaWork(card) : cubesOf(bare(l, sim)).some((x) => !(x > 0)) ? undefined : new WaterWork(card, l, sim, q)),
};

/** All simulations of the studio, whatever they are made of. Each question goes to those of its kind. */
export class Sims {
  readonly fire: Fires; readonly water: Runs; readonly cloth: Runs; readonly space: Runs;
  /** `share` is the graphics context of the nodes, so that pictures need not be copied to get there. */
  constructor(touch: (c: HTMLCanvasElement) => void, share?: () => Host | undefined) { this.fire = new Fires(touch, share); this.water = new Runs(WATER, touch, share); this.cloth = new Runs(CLOTH, touch, share); this.space = new Runs(SPACE, touch, share); }
  private of(q: Pick<Ask, 'at' | 'from' | 'step'>) { const n = q.at(q.from).find((x) => x.id === q.step.id); return isWaterPicture(n) ? this.water : isClothPicture(n) ? this.cloth : isScenePicture(n) ? this.space : this.fire; }
  get finding() { return this.fire.finding || this.water.finding || this.cloth.finding || this.space.finding; }
  /** Why there is no picture of a node, if there is none. */
  troubleOf(n: ColourNode) { return isWaterPicture(n) ? this.water.trouble : isClothPicture(n) ? this.cloth.trouble : isScenePicture(n) ? this.space.trouble : this.fire.trouble; }
  ask(q: Ask) { return this.of(q).ask(q); }
  /** A cloth that is there, so that a finger can pull at it. */
  hold(key: string) { return this.cloth.hold(key) as ClothWork | undefined; }
  fits(q: Parameters<Fires['fits']>[0], b: Baked) { return this.of(q).fits(q, b); }
  sign(q: Parameters<Fires['fits']>[0]) { return this.of(q).sign(q); }
  made(layer: string, id: string, show: Show) { return this.fire.made(layer, id, show) ?? this.water.made(layer, id, show) ?? this.cloth.made(layer, id, show) ?? this.space.made(layer, id, show); }
  /** Before a picture of the film: nothing had to be made yet. */
  begin() { this.fire.pace = this.water.pace = this.cloth.pace = this.space.pace = 0; }
  get pace() { return Math.max(this.fire.pace, this.water.pace, this.cloth.pace, this.space.pace); }
  /** What of a layer is ready to be played without any work, in seconds from where it begins. */
  rows(layer: string): [number, number][] { return [this.fire, this.water, this.cloth, this.space].flatMap((x) => x.rows(layer)); }
  set anew(id: string) { this.fire.anew = id; this.water.anew = id; this.cloth.anew = id; this.space.anew = id; }
  quit() { this.fire.quit(); this.water.quit(); this.cloth.quit(); this.space.quit(); }
}
