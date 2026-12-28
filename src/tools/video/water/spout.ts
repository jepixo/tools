import type { Card, Grid, Pair, Tex, V3 } from '../fire/grid';
import { towards } from '../fire/look';
import { COLUMN, EASED } from './column';
import type { View } from './look';
import { Sea, type SeaWind } from './sea';

/** Everything about a waterspout in the open sea, in metres and seconds as they are out there. */
export interface Storm { wind: SeaWind; /** How wide its foot is, from the middle, and how high the clouds hang. */ wide: number; high: number; /** How fast the water in it goes round and up, and which way round. */ fast: number; rise: number; wild: number; tilt: [number, number]; foam: number; clouds: boolean; haze: number; /** The camera: how far away and how high, where it looks, and how wide. */ away: number; /** How much the sea climbs towards it. */ climb: number; up: number; down: number; round: number; lens: number; /** Metres for each metre of the box, and where the sea stands in it. */ much: number; level: number }
/** What is simulated: how full its cubes are. */
interface Box { full: Tex; n: Grid; h: number; size: V3 }

export class Spout {
  private sea: Sea; private ease?: Pair; private to?: Tex; private time = 0; /** How far it has turned and climbed, and how much of its height it has reached. */ private gone = 0; private rose = 0; private up = 0; private done = -1;
  constructor(private card: Card) { this.sea = new Sea(card); }
  reset() { this.sea.reset(); this.time = this.gone = this.rose = this.up = 0; this.done = -1; }
  drop() { this.sea.drop(); this.card.free(this.ease, this.to); }
  step(s: Storm, dt: number) {
    this.time += dt; this.gone += (dt * 1.1 * s.fast) / s.wide; this.rose += dt * Math.abs(s.rise); this.sea.step(s.wind, dt);
    // Water needs its time to climb. When the whirl gets weak the column falls apart from its top.
    const there = Math.min(1.25, Math.max(0, (Math.abs(s.fast) - 8) / 8)), most = (dt * Math.max(8, Math.abs(s.rise) * 0.8)) / s.high; this.up += Math.max(-most * 1.4, Math.min(most, there - this.up));
  }
  paint(k: View, s: Storm, box: Box | undefined, w: number, h: number, pics: { pic?: Tex; under?: Tex }, show: number, exact: boolean, live: boolean, /** For how many seconds the shutter is open. */ open = 0) {
    const c = this.card, rays = exact ? 2 : 1, rad = Math.PI / 180, a = s.round * rad, b = s.down * rad, W = Math.round(w * rays), H = Math.round(h * rays), z: V3 = [Math.sin(a) * Math.cos(b), -Math.sin(b), -Math.cos(a) * Math.cos(b)], x: V3 = [Math.cos(a), 0, Math.sin(a)], y: V3 = [x[1] * z[2] - x[2] * z[1], x[2] * z[0] - x[0] * z[2], x[0] * z[1] - x[1] * z[0]], lamp = k.lamps[0];
    if (box && this.done !== this.time) { this.done = this.time; if (this.ease?.a.w !== box.n.w || this.ease.a.h !== box.n.h) { c.free(this.ease); this.ease = c.pair(box.n.w, box.n.h); } c.run(EASED, [this.ease.b], { B: box.full, N: box.n }); c.run(EASED, [this.ease.a], { B: this.ease.b, N: box.n }); }
    if (this.to?.w !== W || this.to.h !== H) { c.free(this.to); this.to = c.tex(W, H); } const to = this.to;
    this.sea.paint(k, w, h, pics, show, rays, { at: [0, 0], wide: s.wide, fast: s.fast * 0.75 * Math.min(1, this.up * 2.5), time: this.time, clouds: s.clouds ? s.high : 0, haze: s.haze, climb: 2.3 * s.wide * s.climb * Math.min(1, Math.abs(s.fast) / 26) * Math.min(1, this.up * 1.8) }, { eye: [-Math.sin(a) * s.away, s.up, Math.cos(a) * s.away], x, y, z, tall: Math.tan((s.lens * rad) / 2) }, show ? undefined : (sea, vals, later) => {
      c.run((box ? '#define MADE\n' : '') + COLUMN, [to], { ...vals, WHI: [0, 0, s.wide, s.fast * 0.75], CLOUDS: s.high, HAZE: s.haze || 4000, BEHIND: sea, ...(box && { E: this.ease!.a, N: box.n, SZ: box.size, H: box.h }), SC: s.much, LEV: s.level, SUN: lamp ? towards(lamp.round, lamp.up) : [0, 1, 0], SUNC: lamp ? lamp.colour.map((q) => q * lamp.power * 2.1) : [0, 0, 0], BODY: k.stuff.body, SKYC: k.sky, WILD: s.wild, GONE: this.gone + (later * 1.1 * s.fast) / s.wide, ROSE: this.rose + later * s.rise, UP: this.up, FOAMS: s.foam, FINE: exact ? 1 : 0.4, SEEDS: (later * 997) % 7, TILT: s.tilt, STEPS: { i: exact ? 130 : live ? 48 : 110 } }); return to;
    }, open, open > 0 ? 3 : 1);
  }
}
