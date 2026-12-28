import { Card, gridOf, type Grid, type Tex, type V3 } from '../fire/grid';
import { Core } from './core';
import { deviceOf } from './gpu';
import type { Pool, Tank, Water } from './solver';

let device: GPUDevice | undefined, looked = false;
/** Asks for the device, so that it is there when the first water is made. `then` is called when it is known. */
export const wake = (then?: () => void) => { if (looked) return; looked = true; void deviceOf().then((d) => { device = d; if (d) { void d.lost.then(() => { device = undefined; looked = false; }); then?.(); } }); };
export const ready = () => !!device;
/** What the new core cannot do yet stays with the old one. */
export const canDo = (s: Pool) => s.flow.thick <= 0 && !s.blocks.length && !(s.froth && s.froth.much > 0) && s.sources.every((q) => q.shape.kind !== 'picture' && !q.melt && !q.air);

/** Water worked out by WebGPU, for everything around it that only knows WebGL: it looks like a `Water` and hands its surface over as a texture. */
export class FineWater implements Pick<Water, 'n' | 'h' | 'size' | 'tank' | 'steps' | 'time' | 'many' | 'side' | 'airy' | 'blocked' | 'full' | 'places' | 'speeds' | 'solids' | 'skin' | 'foam' | 'bytes'> {
  private core: Core; private canvas: OffscreenCanvas; private to: GPUCanvasContext; private m: Grid; private blank: Tex; private got = -1; private t: Tex; readonly n: Grid; readonly h: number; readonly size: V3; airy = false; foam = undefined; readonly side = 1; readonly many = 0; readonly blocked = false;
  constructor(readonly card: Card, readonly tank: Tank) {
    this.core = new Core(device!, tank); this.n = gridOf(this.core.n); this.h = this.core.h; this.size = this.core.size; this.m = gridOf(this.core.n.map((x) => x * 2) as V3); this.blank = card.tex(1, 1); this.t = card.tex(this.m.w, this.m.h, 'rgba8', false);
    this.canvas = new OffscreenCanvas(this.m.w, this.m.h); this.to = this.canvas.getContext('webgpu') as GPUCanvasContext; this.to.configure({ device: device!, format: 'rgba8unorm', alphaMode: 'opaque' });
  }
  get steps() { return this.core.steps; } get time() { return this.core.time; } get bytes() { return this.core.bytes; } get full() { return this.blank; } get places() { return this.blank; } get speeds() { return this.blank; } get solids() { return this.blank; }
  /** The surface as it is now. It is only worked out when someone looks. */
  get skin(): Tex {
    if (this.got === this.core.steps) return this.t; this.got = this.core.steps; this.core.skin(); this.core.onto(this.to, this.m); const g = this.card.g; g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, this.t.t); g.pixelStorei(g.UNPACK_COLORSPACE_CONVERSION_WEBGL, g.NONE); g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, false); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); g.texSubImage2D(g.TEXTURE_2D, 0, 0, 0, g.RGBA, g.UNSIGNED_BYTE, this.canvas); if (this.core.said) this.card.said ||= this.core.said; return this.t;
  }
  step(s: Pool, dt: number) { this.core.step(s, dt); }
  reset() { this.core.reset(); this.got = -1; }
  drop() { this.core.drop(); this.card.free(this.blank, this.t); }
}
