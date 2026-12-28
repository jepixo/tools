import { Card, gridOf, type Grid, type Tex, type V3 } from '../fire/grid';
import { BUBBLES, Core } from './core';
import { deviceOf } from './gpu';
import { Foam } from './foam';
import { Sight, type Look } from './sight';
import { calmOf, type Pool, type Tank, type Water } from './solver';
import type { Moment } from '../keep/shelf';

let device: GPUDevice | undefined, looked = false, turn = 0;
/** Asks for the device, so that it is there when the first water is made. `then` is called when it is known. */
export const wake = (then?: () => void) => { if (looked) return; looked = true; void deviceOf().then((d) => { device = d; if (d) { turn++; /* A phone takes the device away when someone looks at something else. */ void d.lost.then(() => { device = undefined; looked = false; if (turn < 6) setTimeout(wake, 1000); }); then?.(); } }); };
/** Which device it is, counted from one, or none. Water made with an earlier one is gone. */
export const ready = () => (device ? turn : 0);
/** The most cubes that the device can hold on to, with room left for everything else. */
export const roomFor = (small: boolean) => Math.min(small ? 1.3e6 : 9e6, Math.floor((device?.limits.maxStorageBufferBindingSize ?? 0) / 48 / 1.15));
/** What the new core cannot do yet stays with the old one. */
export const canDo = (s: Pool) => s.blocks.every((b) => b.shape.kind !== 'picture') && s.sources.every((q) => !q.air);

/** So many drops each way are told to the white water, which is born where they are. */
const FEW = 128;
const HEARD = 'uniform sampler2D S;uniform Grid N;uniform int WIDE;uniform float MOST;layout(location=0) out vec4 o;/*OUT*/vec4 at_(int i){return texelFetch(S,ivec2(i%WIDE,i/WIDE),0);}float two(vec2 a){return (a.x*65280.+a.y*255.)/65535.;}float go(vec2 a){return (two(a)*2.-1.)*MOST;}';
/** Water worked out by WebGPU, for everything around it that only knows WebGL: it looks like a `Water` and hands its surface over as a texture. */
export class FineWater implements Pick<Water, 'n' | 'h' | 'size' | 'tank' | 'steps' | 'time' | 'many' | 'side' | 'airy' | 'blocked' | 'full' | 'places' | 'speeds' | 'solids' | 'skin' | 'foam' | 'bytes'> {
  private core: Core; private canvas: OffscreenCanvas; private to: GPUCanvasContext; private m: Grid; private blank: Tex; private got = -1; private t: Tex; readonly n: Grid; readonly h: number; readonly size: V3; airy = false; foam?: Foam; readonly side = 1; readonly many = 0; blocked = false;
  constructor(readonly card: Card, readonly tank: Tank) {
    this.core = new Core(device!, tank); this.n = gridOf(this.core.n); this.h = this.core.h; this.size = this.core.size; this.m = gridOf(this.core.n.map((x) => x * 2) as V3); this.blank = card.tex(1, 1); this.t = card.tex(this.m.w, this.m.h, 'rgba8', false);
    this.canvas = new OffscreenCanvas(this.m.w, this.m.h); this.to = this.canvas.getContext('webgpu') as GPUCanvasContext; this.to.configure({ device: device!, format: 'rgba8unorm', alphaMode: 'opaque' });
  }
  get steps() { return this.core.steps; } /** Counts how often it began anew. */ get life() { return this.core.life; } get time() { return this.core.time; } get bytes() { return this.core.bytes; } get full() { return this.around?.b ?? this.blank; } get places() { return this.blank; } get speeds() { return this.blank; } get solids() { return this.blocked && this.around ? this.around.w : this.blank; }
  /** The surface as it is now. It is only worked out when someone looks. */
  /** How many seconds ago the surface is asked for. */ back = 0;
  get skin(): Tex {
    const now = this.core.steps + this.back; if (this.got === now) return this.t; this.got = now; if (this.sight) this.sight.got = ''; this.core.skin(1, true, this.back); this.core.onto(this.to, this.m); const g = this.card.g; g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, this.t.t); g.pixelStorei(g.UNPACK_COLORSPACE_CONVERSION_WEBGL, g.NONE); g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, false); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); g.texSubImage2D(g.TEXTURE_2D, 0, 0, 0, g.RGBA, g.UNSIGNED_BYTE, this.canvas); if (this.core.said) this.card.said ||= this.core.said; return this.t;
  }
  private sight?: { s: Sight; c: OffscreenCanvas; to: GPUCanvasContext; t: Tex; got: string; view: string };
  /** Where rays of the eye meet the water, as numbers for the painter. The whole box stays with WebGPU. */
  met(w: number, h: number, k: Look, drop: number, laps = 1): Tex {
    const g = this.card.g; if (!this.sight) { const c = new OffscreenCanvas(16, 16), to = c.getContext('webgpu') as GPUCanvasContext; to.configure({ device: device!, format: 'rgba8unorm', alphaMode: 'opaque' }); this.sight = { s: new Sight(this.core), c, to, t: this.card.tex(16, 16, 'rgba8', false), got: '', view: '' }; }
    const a = this.sight, sig = `${this.core.life}/${this.core.steps}/${drop}/${laps}/${this.back}`, fresh = a.got !== sig, view = JSON.stringify([w, h, k]); if (!fresh && a.view === view) return a.t; a.view = view;
    this.core.together((e) => { if (fresh) { a.got = sig; this.got = -1; this.core.skin(drop, false, this.back); } a.s.take(e, w, h, k, fresh, laps, ([W, H]) => { if (a.c.width !== W || a.c.height !== H) { a.c.width = W; a.c.height = H; } return a.to; }); }); const [W, H] = a.s.size; if (a.t.w !== W || a.t.h !== H) { this.card.free(a.t); a.t = this.card.tex(W, H, 'rgba8', false); }
    g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, a.t.t); g.pixelStorei(g.UNPACK_COLORSPACE_CONVERSION_WEBGL, g.NONE); g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, false); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); g.texSubImage2D(g.TEXTURE_2D, 0, 0, 0, g.RGBA, g.UNSIGNED_BYTE, a.c); if (this.core.said) this.card.said ||= this.core.said; return a.t;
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
  private around?: { c: OffscreenCanvas; to: GPUCanvasContext; t: Tex; u: Tex; b: Tex; w: Tex; p: Tex; v: Tex; /** The fastest that can be told, in cubes a second. */ most: number };
  /** White water runs in WebGL, as it does with the older water. Before each of its steps it hears how the water flows. */
  private stands = ''; private froth(s: Pool, dt: number) {
    const foamy = !!s.froth && s.froth.much > 0, spout = s.forces.some((x) => x.kind === 'tornado'); if (!foamy && this.foam) { this.foam.drop(); this.foam = undefined; } this.blocked = s.blocks.length > 0; if (!foamy && !spout && !(this.blocked && JSON.stringify(s.blocks) !== this.stands)) return; this.stands = JSON.stringify(s.blocks); const { card, core, n } = this, g = card.g, [x, y, z] = core.n, W = Math.min(4096, card.most), H = Math.ceil(((x * y * z + FEW * FEW) * 3) / W);
    if (!this.around) { const c = new OffscreenCanvas(W, H), to = c.getContext('webgpu') as GPUCanvasContext; to.configure({ device: device!, format: 'rgba8unorm', alphaMode: 'opaque' }); this.around = { c, to, t: card.tex(W, H, 'rgba8', false), u: card.tex(n.w, n.h), b: card.tex(n.w, n.h), w: card.tex(n.w, n.h), p: card.tex(FEW, FEW, 'rgba32'), v: card.tex(FEW, FEW), most: 8 / dt }; }
    const { c, to, t, most } = this.around; core.tell(to, W, FEW * FEW, most); g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, t.t); g.pixelStorei(g.UNPACK_COLORSPACE_CONVERSION_WEBGL, g.NONE); g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, false); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); g.texSubImage2D(g.TEXTURE_2D, 0, 0, 0, g.RGBA, g.UNSIGNED_BYTE, c); this.heard(s, dt);
  }
  private heard(s: Pool, dt: number) {
    const { card, n, tank } = this, { t, u, b, w, p, v, most } = this.around!, vals = { S: t, N: n, WIDE: { i: t.w }, MOST: most }, on = Number;
    card.run(`${HEARD}void main(){ivec3 c=cell(N);if(c.z>=N.n.z){o=o1=o2=vec4(0.);return;}int k=(c.x+N.n.x*(c.y+N.n.y*c.z))*3;vec4 a=at_(k),b=at_(k+1),d=at_(k+2);o=vec4(go(a.xy),go(a.zw),go(b.xy),1.);o1=vec4(two(b.zw)*2.,0.,0.,1.);o2=vec4(1.,go(d.xy),0.,two(d.zw)*16.-2.);}`.replace('/*OUT*/', 'layout(location=1) out vec4 o1;layout(location=2) out vec4 o2;'), [u, b, w], vals);
    card.run(`${HEARD}void main(){ivec2 f=ivec2(gl_FragCoord.xy);int k=(N.n.x*N.n.y*N.n.z+f.y*${FEW}+f.x)*3;vec4 a=at_(k),b=at_(k+1),d=at_(k+2);o=dot(a,vec4(1.))+dot(b,vec4(1.))<=0.?vec4(0.,0.,0.,-1.):vec4(vec3(two(a.xy),two(a.zw),two(b.xy))*vec3(N.n),1.);o1=vec4(go(b.zw),go(d.xy),go(d.zw),0.);}`.replace('/*OUT*/', 'layout(location=1) out vec4 o1;'), [p, v], vals);
    if (!s.froth || s.froth.much <= 0) return; this.foam ??= new Foam(card, n, tank.flakes ?? 32768); this.foam.step(s.froth, { P: p, V: v, side: FEW, many: FEW * FEW, U: u, B: b, T: w, W: w, N: n, H: this.h, LO: [on(tank.sides), on(tank.floor), on(tank.sides)], HI: [on(tank.sides), on(tank.top), on(tank.sides)], gravity: s.flow.gravity, time: this.time, seed: s.seed, steep: s.forces.some((x) => x.kind === 'tornado'), calm: calmOf(s, this.size, this.h) }, dt, this.steps);
  }
  step(s: Pool, dt: number) { this.core.step(s, dt); this.froth(s, dt); }
  reset() { this.stands = ''; this.core.reset(); this.foam?.reset(); this.got = -1; }
  save(most: number): Moment | undefined { const foam = this.foam?.weight ?? 0, a = this.core.save(most - foam); if (!a) return undefined; const b = this.foam?.save(), { blocked } = this; return { bytes: a.bytes + (b?.bytes ?? 0), load: () => { this.reset(); a.load(); this.blocked = blocked; if (b) { this.foam ??= new Foam(this.card, this.n, this.tank.flakes ?? 32768); b.load(); } }, drop: () => { a.drop(); b?.drop(); } }; }
  drop() { this.sight?.s.drop(); this.card.free(this.sight?.t); this.core.drop(); this.foam?.drop(); const a = this.around; if (a) this.card.free(a.t, a.u, a.b, a.w, a.p, a.v); this.card.free(this.blank, this.t, this.little?.t); if (this.little) this.card.g.deleteFramebuffer(this.little.f); }
}
