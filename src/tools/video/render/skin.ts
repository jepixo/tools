import type { Card, Grid, Tex, V3 } from '../fire/grid';
import type { Net } from './scene';

/** Water as a net. The simulation knows how far every small cube is from the surface. Those numbers are brought over from the graphics card, one byte each, and wherever they change their sign a piece of the net is made (surface nets, Gibson, 1998). A net fits every look, throws shadows and is found by rays. */
export interface Surface { far: Tex; grid: Grid; /** How wide a small cube is, in metres. */ h: number; size: V3 }
/** Four cubes in one point, from every `STEP`th cube on. */
const PACK = `uniform sampler2D F;uniform Grid M;uniform ivec3 Z;uniform int STEP,ACROSS;out vec4 o;void main(){vec4 a=vec4(0.);ivec2 f=ivec2(gl_FragCoord.xy);int i=(f.y*ACROSS+f.x)*4;for(int k=0;k<4;k++){int j=i+k;ivec3 c=ivec3(j%Z.x,(j/Z.x)%Z.y,j/(Z.x*Z.y));float d=1.;if(c.z<Z.z)d=STEP>1?tri(F,(vec3(c)+.5)*float(STEP),M).x:get(F,c,M).x;/* Along the sides of the box the net is closed. */if(any(equal(c,ivec3(0)))||any(greaterThanEqual(c,Z-1)))d=max(d,.35);a[k]=clamp(d/float(STEP)*.5+.5,0.,1.);}o=a;}`;
export interface Skinned { net: Net; low?: Net }
export class Skin {
  private at?: Tex; private bytes = new Uint8Array(0); private index = new Int32Array(0); private count = 0; private store?: { b: WebGLBuffer; sync?: WebGLSync; job?: { z: V3; step: number; s: Surface } };
  constructor(private card: Card) {}
  drop() { this.card.free(this.at); this.at = undefined; if (this.store) { this.card.g.deleteBuffer(this.store.b); if (this.store.sync) this.card.g.deleteSync(this.store.sync); } this.store = undefined; }
  /** The net of now. When there is no time to wait for the card it is that of a picture or two ago, and nothing while there is none. */
  take(s: Surface, step: number, wait: boolean): Skinned | undefined {
    const { card } = this, g = card.g, z = s.grid.n.map((n) => Math.max(4, Math.floor(n / step))) as V3, all = Math.ceil((z[0] * z[1] * z[2]) / 4), w = Math.min(card.most, Math.ceil(Math.sqrt(all))), h = Math.ceil(all / w); let old: Skinned | undefined;
    if (!wait && this.store?.job && this.store.sync) { const st = g.clientWaitSync(this.store.sync, 0, 0); if (st === g.TIMEOUT_EXPIRED) return undefined; g.deleteSync(this.store.sync); this.store.sync = undefined; const { z: y, step: k, s: was } = this.store.job; this.room(y); g.bindBuffer(g.PIXEL_PACK_BUFFER, this.store.b); g.getBufferSubData(g.PIXEL_PACK_BUFFER, 0, this.bytes); g.bindBuffer(g.PIXEL_PACK_BUFFER, null); old = this.weave(y, k, was); }
    if (this.at?.w !== w || this.at.h !== h) { card.free(this.at); this.at = card.tex(w, h, 'rgba8', false); }
    card.run(PACK, [this.at], { F: s.far, M: s.grid, Z: { i: z }, STEP: { i: step }, ACROSS: { i: w } }); /* It is still bound, so it can be read. */ g.pixelStorei(g.PACK_ALIGNMENT, 1);
    if (wait) { this.room(z, w * h * 4); g.readPixels(0, 0, w, h, g.RGBA, g.UNSIGNED_BYTE, this.bytes); const made = this.weave(z, step, s); /* While a film plays there is no time for that. */ made.net.face = even(made.net.face, made.net.tris); return made; }
    this.store ??= { b: g.createBuffer()! }; g.bindBuffer(g.PIXEL_PACK_BUFFER, this.store.b); g.bufferData(g.PIXEL_PACK_BUFFER, Math.max(w * h * 4, this.bytes.length), g.STREAM_READ); g.readPixels(0, 0, w, h, g.RGBA, g.UNSIGNED_BYTE, 0); g.bindBuffer(g.PIXEL_PACK_BUFFER, null); this.store.sync = g.fenceSync(g.SYNC_GPU_COMMANDS_COMPLETE, 0) ?? undefined; this.store.job = { z, step, s }; g.flush(); return old;
  }
  private room([a, b, c]: V3, much = Math.ceil((a * b * c) / 4) * 4) { if (this.bytes.length < much) this.bytes = new Uint8Array(much); if (this.index.length < a * b * c) this.index = new Int32Array(a * b * c); }
  private few = new Uint8Array(0);
  private weave([A, B, C]: V3, step: number, s: Surface): Skinned {
    const at = (k: number): V3 => [-s.size[0] / 2 - 2 * s.h + 0.5 * k * s.h, -2 * s.h + 0.5 * k * s.h, -s.size[2] / 2 - 2 * s.h + 0.5 * k * s.h], net = woven(this.bytes, this.index, A, B, C, s.h * step, at(step), ++this.count); if (net.tris.length < 12000) return { net };
    // Rays make do with every second cube. There is air all around them, or the net would be open where the water stands at a side of its box, and rays would leave it there without being bent.
    const [a, b, c] = [A, B, C].map((x) => ((x + 1) >> 1) + 2), d = this.bytes, few = this.few.length < a * b * c ? (this.few = new Uint8Array(a * b * c)) : this.few, one = [1, A, A * B]; if (this.index.length < a * b * c) this.index = new Int32Array(a * b * c); few.fill(255, 0, a * b * c);
    for (let z = 1; z < c - 1; z++) for (let y = 1; y < b - 1; y++) for (let x = 1, i = (z * b + y) * a + 1; x < a - 1; x++, i++) { const j = ((z * 2 - 2) * B + y * 2 - 2) * A + x * 2 - 2, r = x * 2 - 1 < A ? one[0] : 0, u = y * 2 - 1 < B ? one[1] : 0, o = z * 2 - 1 < C ? one[2] : 0; few[i] = (d[j] + d[j + r] + d[j + u] + d[j + u + r] + d[j + o] + d[j + o + r] + d[j + o + u] + d[j + o + u + r]) >> 3; }
    const k = s.h * step * 2; return { net, low: woven(few, this.index, a, b, c, k, at(step * 2).map((x) => x - k) as V3, this.count) };
  }
}
/** Bytes to a net: below 127.5 is water. `h` is how wide a cube is and `at` where the middle of the first one lies. */
export function woven(d: Uint8Array, index: Int32Array, A: number, B: number, C: number, h: number, at: V3, count: number): Net {
  const AB = A * B, X: number[] = [], F: number[] = [], T: number[] = []; let n = 0; const v = new Float32Array(8);
  for (let z = 0; z < C - 1; z++) for (let y = 0; y < B - 1; y++) { let i = z * AB + y * A; const end = i + A - 1; let left = (d[i] < 128 ? 1 : 0) + (d[i + A] < 128 ? 1 : 0) + (d[i + AB] < 128 ? 1 : 0) + (d[i + AB + A] < 128 ? 1 : 0);
    for (let x = 0; i < end; i++, x++) {
      const right = (d[i + 1] < 128 ? 1 : 0) + (d[i + 1 + A] < 128 ? 1 : 0) + (d[i + 1 + AB] < 128 ? 1 : 0) + (d[i + 1 + AB + A] < 128 ? 1 : 0), sum = left + right; left = right; if (sum === 0 || sum === 8) continue;
      v[0] = d[i] - 127.5; v[1] = d[i + 1] - 127.5; v[2] = d[i + A] - 127.5; v[3] = d[i + A + 1] - 127.5; v[4] = d[i + AB] - 127.5; v[5] = d[i + AB + 1] - 127.5; v[6] = d[i + AB + A] - 127.5; v[7] = d[i + AB + A + 1] - 127.5;
      let px = 0, py = 0, pz = 0, m = 0; for (let a = 0; a < 8; a++) for (let k = 0; k < 3; k++) { const b = a | (1 << k); if (b === a || v[a] < 0 === v[b] < 0) continue; const t = v[a] / (v[a] - v[b]); px += (a & 1) + (k === 0 ? t : 0); py += ((a >> 1) & 1) + (k === 1 ? t : 0); pz += (a >> 2) + (k === 2 ? t : 0); m++; }
      px /= m; py /= m; pz /= m; const qx = 1 - px, qy = 1 - py, qz = 1 - pz;
      let gx = ((v[1] - v[0]) * qy + (v[3] - v[2]) * py) * qz + ((v[5] - v[4]) * qy + (v[7] - v[6]) * py) * pz, gy = ((v[2] - v[0]) * qx + (v[3] - v[1]) * px) * qz + ((v[6] - v[4]) * qx + (v[7] - v[5]) * px) * pz, gz = ((v[4] - v[0]) * qx + (v[5] - v[1]) * px) * qy + ((v[6] - v[2]) * qx + (v[7] - v[3]) * px) * py; const l = Math.hypot(gx, gy, gz) || 1; gx /= l; gy /= l; gz /= l;
      index[i] = n++; X.push(at[0] + (x + px) * h, at[1] + (y + py) * h, at[2] + (z + pz) * h, 1); F.push(gx, gy, gz, 0);
      // Each edge with water at one end only is shared by four pieces. The one that comes last joins them.
      const wet = v[0] < 0; if (y && z && v[1] < 0 !== wet) four(T, index[i], index[i - A], index[i - A - AB], index[i - AB], wet); if (x && z && v[2] < 0 !== wet) four(T, index[i], index[i - AB], index[i - AB - 1], index[i - 1], wet); if (x && y && v[4] < 0 !== wet) four(T, index[i], index[i - 1], index[i - 1 - A], index[i - A], wet);
    } }
  return { x: Float32Array.from(X), face: Float32Array.from(F), tris: Uint32Array.from(T), made: count, moved: count };
}
const four = (T: number[], a: number, b: number, c: number, d: number, wet: boolean) => { if (wet) T.push(a, b, c, a, c, d); else T.push(a, c, b, a, d, c); };
/** Each corner knows which way the surface faces from its own cube alone, so that turns a little from cube to cube, and what is seen through water gets teeth. Corners that hang together agree on it, but not over an edge, like that of a tank. */
const even = (f: Float32Array, T: ArrayLike<number>, laps = 2) => {
  for (let lap = 0; lap < laps; lap++) { const g = f.slice(); for (let t = 0; t < T.length; t += 3) for (let i = 0; i < 3; i++) { const a = T[t + i] * 4, b = T[t + ((i + 1) % 3)] * 4, w = (f[a] * f[b] + f[a + 1] * f[b + 1] + f[a + 2] * f[b + 2] - 0.72) * 2; if (w > 0) for (let k = 0; k < 3; k++) { g[a + k] += f[b + k] * w; g[b + k] += f[a + k] * w; } } for (let i = 0; i < g.length; i += 4) { const l = Math.hypot(g[i], g[i + 1], g[i + 2]) || 1; g[i] /= l; g[i + 1] /= l; g[i + 2] /= l; } f = g; }
  return f;
};
