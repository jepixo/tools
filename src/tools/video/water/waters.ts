import type { ColourNode } from '../nodes';
import { Fires, type Ask, type Baked, type Shot } from '../fire/fires';
import type { Card, Tex, V3 } from '../fire/grid';
import type { Show } from '../fire/look';
import type { Host } from '../fire/outs';
import { isFire, kinOf, markOf, pictured } from '../fire/nodes';
import { FineWater, canDo, ready, roomFor, wake } from './fine';
import type { Froth } from './foam';
import { WaterPainter, type WaterShow } from './look';
import { isSea, bestOf, isWaterPicture, poolAt, poolOf, viewIn, waterEye, waterTiming, stormOf, windOf, shutterOf } from './nodes';
import { Runs, bringIn, type Kind, type Work } from './runs';
import type { Moment } from '../keep/shelf';
import { Sea } from './sea';
import { Spout } from './spout';
import { Water, cubesOf } from './solver';
import { isClothPicture } from '../cloth/nodes';
import { CLOTH, type ClothWork } from '../cloth/cloths';
import { isScenePicture } from '../render/nodes';
import { SPACE } from '../render/space';

/** Water as a simulation that `Runs` can keep going. */
export class WaterWork implements Work {
  private water: Water | FineWater; private painter: WaterPainter; /** The open sea around the box, with a whirl in it. */ private spout?: Spout; private stuff?: Tex; private shot?: Shot; private filled = 1; private back?: Tex; private under?: Tex; private seen?: Shot; private made = 0; private owed = 0; /** Seconds of water so far, how many when it was last drawn, and how many from one picture to the next. */ private ran = 0; private drawn = -1; private frame = 0; /** Steps made of one that is asked for. */ private turns = 1; /** On a phone two short steps are made as one long one. */ private pairs = false;
  constructor(private card: Card, l: ColourNode[], sim: ColourNode, q: Ask) { this.turns = q.how === 'exact' && finer(l, sim) ? Math.ceil(bestOf(sim)) : 1; this.pairs = q.how !== 'exact' && small() && finer(l, sim) && waterTiming(l, sim).rate > 60; const tank = tankOf(l, sim, q, card); this.water = finer(l, sim) ? new FineWater(card, tank) : new Water(card, tank); this.painter = new WaterPainter(card, this.water); }
  get steps() { return this.made; }
  reset() { this.water.reset(); this.spout?.reset(); this.made = this.owed = this.ran = this.frame = 0; this.drawn = -1; }
  save(most: number): Moment | undefined { if (this.spout) return undefined; const m = this.water.save(most), { made, owed, ran } = this; return m && { bytes: m.bytes, load: () => { m.load(); this.made = made; this.owed = owed; this.ran = ran; this.frame = 0; this.drawn = -1; }, drop: m.drop }; }
  drop() { this.painter.drop(); this.spout?.drop(); this.water.drop(); this.card.free(this.stuff, this.back, this.under); }
  /** Its surface, for a scene that draws it. */ surface(k: { smooth: number; drop: number }) { return this.painter.surface(k); }
  /** Its white water, for a scene that draws it. */ white(k: Froth) { const { foam, full, n, h, size } = this.water; return foam && { foam, seen: foam.seen(k), full, n, h, size }; }
  /** The bubbles in it, four numbers each: place and size in metres. */ bubbles() { return this.water instanceof FineWater ? this.water.bubbles() : undefined; }
  step(l: ColourNode[], q: Ask, time: number, dt: number) {
    const sim = poolOf(l, q.step.id)!; if (q.picture && q.picture !== this.shot) { this.shot = q.picture; this.stuff = bringIn(this.card, this.stuff, q.picture); const { d } = q.picture; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 127) n++; this.filled = n / (d.length / 4); }
    const storm = stormOf(l, sim); if (storm) (this.spout ??= new Spout(this.card)).step(storm, dt / waterTiming(l, sim).speed);
    if (this.water instanceof FineWater) this.water.quick = q.how === 'live'; this.made++; this.owed += dt; this.ran += dt; if (this.pairs && this.water.steps && this.made % 2) return; const all = this.owed; this.owed = 0; for (let i = 0; i < this.turns; i++) this.water.step({ ...poolAt(l, sim, time + (dt * i) / this.turns, this.water.steps === 0, all / this.turns, half(l, q)), tank: this.water.tank, picture: this.stuff, shot: this.shot, filled: this.filled }, all / this.turns);
  }
  paint(l: ColourNode[], q: Ask, w: number, h: number) {
    if (q.behind && q.behind !== this.seen) { this.seen = q.behind; this.back = bringIn(this.card, this.back, q.behind, true); } if (q.under) this.under = bringIn(this.card, this.under, q.under, true);
    const see = viewIn(l, q.step.id), pics = { pic: q.behind && this.back, under: q.under && this.under }, show = q.step.show as WaterShow, storm = this.spout && stormOf(l, poolOf(l, q.step.id)!); if (storm) { const t = waterTiming(l, poolOf(l, q.step.id)!), s = this.water; this.spout!.paint(see, storm, s instanceof FineWater && s.steps ? { full: s.full, n: s.n, h: s.h, size: s.size } : undefined, w, h, pics, Math.max(0, ['picture', 'cover', 'depth'].indexOf(show)), q.how === 'exact', q.how === 'live', q.how === 'exact' ? shutterOf(l, q.step.id) / 24 : 0); return; } if (q.how !== 'exact') { this.painter.paint(see, w, h, pics, show, 1, q.how === 'live'); return; }
    if (this.ran > this.drawn) this.frame = this.drawn >= 0 ? Math.min(0.1, this.ran - this.drawn) : 0; this.drawn = this.ran; this.painter.blur(see, w, h, pics, show, 2, this.frame * shutterOf(l, q.step.id));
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
/** Whether the new core takes it: where the browser has WebGPU, and for what it can do. */
const finer = (l: ColourNode[], sim: ColourNode) => !!ready() && canDo(poolAt(l, sim, 0, true, 1, NONE));
const small = () => typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
/** The box, as fine as the graphics card can take it. The surface has eight cubes for each of the flow. A film that plays has to keep up, an export has time: there the new core makes smaller cubes. */
const tankOf = (l: ColourNode[], sim: ColourNode, q: Ask | undefined, card: Card) => { const t = { ...bare(l, sim) }, exact = q?.how === 'exact'; if (finer(l, sim)) { if (exact) t.detail *= bestOf(sim); const most = exact ? roomFor(small()) : small() ? 1.6e5 : 1.5e6; for (;;) { const n = cubesOf(t); if (n[0] * n[1] * n[2] < most || t.detail < 28) break; t.detail *= 0.95; } t.detail = Math.round(t.detail); /* Finer cubes take more drops for the same water, and where they run out water goes missing. */ if (exact) t.most = Math.max(t.most, Math.min(6e6, Math.round(t.most * (t.detail / bare(l, sim).detail) ** 3))); } const least = finer(l, sim) && exact ? 1.2e8 : 34e6; for (let i = 0; i < 6; i++) { const n = cubesOf(t).map((x) => (x + 2) * 2), all = n[0] * n[1] * n[2]; if (all < (card.most * 0.9) ** 2 && all < least) break; t.detail = Math.max(24, Math.round(t.detail * 0.8)); } return t; };

export const WATER: Kind = {
  sorry: 'This device cannot work out water: its graphics card has no fine enough numbers', sim: poolOf, timing: waterTiming,
  words: (q, now) => {
    const l = q.moving ? q.at(q.from) : now, sim = poolOf(l, q.step.id), run = new Set(sim ? kinOf(l, sim.id).map((n) => n.id) : []), word = (runs: boolean) => JSON.stringify([kinOf(l, q.step.id).filter((n) => run.has(n.id) === runs).map((n) => [n.id, n.op, n.off ? 1 : 0, n.v, n.ins, ...(n.mesh ? [markOf(n.mesh)] : []), ...(isFire(n) ? [] : [n.kind, n.asset, n.from, n.curves, n.say])]), q.moving ?? 0]), pic = pictured(l, q.step.id);
    return { run: word(true) + (pic && sim && !isSea(sim) ? JSON.stringify(waterEye(l, q.step.id)) : ''), look: word(false), stuff: q.stuff };
  },
  frame: (l, sim, card, q) => (isSea(sim) ? 'sea' : JSON.stringify([bare(l, sim), card.most, finer(l, sim) && ready(), finer(l, sim) && q?.how === 'exact' ? bestOf(sim) : 0])), make: (card, l, sim, q) => (isSea(sim) ? new SeaWork(card) : cubesOf(bare(l, sim)).some((x) => !(x > 0)) ? undefined : new WaterWork(card, l, sim, q)),
};

/** All simulations of the studio, whatever they are made of. Each question goes to those of its kind. */
export class Sims {
  readonly fire: Fires; readonly water: Runs; readonly cloth: Runs; readonly space: Runs;
  /** `share` is the graphics context of the nodes, so that pictures need not be copied to get there. */
  constructor(touch: (c: HTMLCanvasElement) => void, share?: () => Host | undefined) { this.fire = new Fires(touch, share); this.water = new Runs(WATER, touch, share); this.cloth = new Runs(CLOTH, touch, share); this.space = new Runs(SPACE, touch, share); wake(); }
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
