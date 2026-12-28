import { Card, gridOf, type Grid, type Tex, type V3 } from '../fire/grid';
import { BUBBLES, Core } from './core';
import { deviceOf } from './gpu';
import type { Pool, Tank, Water } from './solver';

let device: GPUDevice | undefined, looked = false;
/** Asks for the device, so that it is there when the first water is made. `then` is called when it is known. */
export const wake = (then?: () => void) => { if (looked) return; looked = true; void deviceOf().then((d) => { device = d; if (d) { void d.lost.then(() => { device = undefined; looked = false; }); then?.(); } }); };
export const ready = () => !!device;
/** The most cubes that the device can hold on to, with room left for everything else. */
export const roomFor = (small: boolean) => Math.min(small ? 1.3e6 : 9e6, Math.floor((device?.limits.maxStorageBufferBindingSize ?? 0) / 48 / 1.15));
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
  private little?: { c: OffscreenCanvas; to: GPUCanvasContext; t: Tex; f: WebGLFramebuffer; d: Uint8Array };
  /** The bubbles as they are now: place and size in metres, four numbers each. Asking waits for the graphics card. */
  bubbles(): Float32Array {
    if (this.core.air <= 0) return new Float32Array(0); const W = 256, H = (BUBBLES * 2) / W, g = this.card.g; if (!this.little) { const c = new OffscreenCanvas(W, H), to = c.getContext('webgpu') as GPUCanvasContext; to.configure({ device: device!, format: 'rgba8unorm', alphaMode: 'opaque' }); this.little = { c, to, t: this.card.tex(W, H, 'rgba8', false), f: g.createFramebuffer()!, d: new Uint8Array(W * H * 4) }; }
    const { c, to, t, f, d } = this.little, { h, size, core } = this, out: number[] = []; core.list(to, W); g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, t.t); g.pixelStorei(g.UNPACK_COLORSPACE_CONVERSION_WEBGL, g.NONE); g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, false); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); g.texSubImage2D(g.TEXTURE_2D, 0, 0, 0, g.RGBA, g.UNSIGNED_BYTE, c);
    g.bindFramebuffer(g.FRAMEBUFFER, f); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, t.t, 0); g.pixelStorei(g.PACK_ALIGNMENT, 1); g.readPixels(0, 0, W, H, g.RGBA, g.UNSIGNED_BYTE, d); g.bindFramebuffer(g.FRAMEBUFFER, null);
    const at = (i: number) => (d[i] * 256 + d[i + 1]) / 65535; for (let i = 0; i < d.length; i += 8) { const r = at(i + 6) * 0.008; if (r > 0) out.push((at(i) * core.n[0] - 1) * h - size[0] / 2, (at(i + 2) * core.n[1] - 1) * h, (at(i + 4) * core.n[2] - 1) * h - size[2] / 2, r); } return Float32Array.from(out);
  }
  /** Whether a film plays, and time counts more than being exactly the same every time. */ set quick(x: boolean) { this.core.quick = x; }
  step(s: Pool, dt: number) { this.core.step(s, dt); }
  reset() { this.core.reset(); this.got = -1; }
  drop() { this.core.drop(); this.card.free(this.blank, this.t, this.little?.t); if (this.little) this.card.g.deleteFramebuffer(this.little.f); }
}
