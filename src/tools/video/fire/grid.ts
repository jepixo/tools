/** Boxes of little cubes on the graphics card. WebGL2 cannot draw into a whole 3D texture at once, so the layers of a box lie
 *  side by side in one flat texture and one draw call works out all of them. */
export type V3 = [number, number, number];
export interface Grid { n: V3; /** Layers across and down. */ t: [number, number]; w: number; h: number }
export const gridOf = (n: V3): Grid => { let across = 1; while (across * n[0] < Math.ceil(n[2] / across) * n[1]) across++; const down = Math.ceil(n[2] / across); return { n, t: [across, down], w: across * n[0], h: down * n[1] }; };
export interface Tex { t: WebGLTexture; w: number; h: number; form: Form }
/** Two textures that take turns: one is read while the other is written. */
export interface Pair { a: Tex; b: Tex }
export type Form = 'rgba16' | 'rgba32' | 'rg32' | 'rgba8';
type Prog = { p: WebGLProgram; at: Map<string, WebGLUniformLocation | null> };
export type Val = number | number[] | Tex | Grid | Float32Array | { i: number | number[] };

const VERT = '#version 300 es\nin vec2 p;out vec2 u;void main(){u=p*.5+.5;gl_Position=vec4(p,0.,1.);}';
/** What every program can use. `at` finds a cube in the flat texture, `tri` reads between cubes. Places count in cubes, the middle of the first one is at .5. */
const HEAD = `#version 300 es
precision highp float;precision highp int;precision highp sampler2D;in vec2 u;
struct Grid{ivec3 n;ivec2 t;};
ivec2 at(ivec3 c,Grid g){return ivec2((c.z%g.t.x)*g.n.x+c.x,(c.z/g.t.x)*g.n.y+c.y);}
ivec3 cell(Grid g){ivec2 f=ivec2(gl_FragCoord.xy),t=f/g.n.xy;return ivec3(f-t*g.n.xy,t.y*g.t.x+t.x);}
vec4 get(sampler2D s,ivec3 c,Grid g){return texelFetch(s,at(clamp(c,ivec3(0),g.n-1),g),0);}
vec4 tri(sampler2D s,vec3 p,Grid g){vec3 n=vec3(g.n);p=clamp(p,vec3(.5),n-.5);float z=p.z-.5,a=floor(z),b=min(a+1.,n.z-1.),w=float(g.t.x);vec2 k=1./vec2(g.n.xy*g.t);
  return mix(textureLod(s,(p.xy+vec2(mod(a,w),floor(a/w))*n.xy)*k,0.),textureLod(s,(p.xy+vec2(mod(b,w),floor(b/w))*n.xy)*k,0.),z-a);}
uint hash(uvec3 v){v=v*1664525u+1013904223u;v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;v^=v>>16u;v.x+=v.y*v.z;return v.x^(v.x>>16u);}
float h13(ivec3 c,int s){return float(hash(uvec3(c+ivec3(4096))+uvec3(uint(s)*7919u))&0xffffffu)/16777215.;}
float noise(vec3 p,int s){vec3 i=floor(p),f=p-i;f=f*f*f*(f*(f*6.-15.)+10.);ivec3 c=ivec3(i);vec4 a=vec4(h13(c,s),h13(c+ivec3(0,1,0),s),h13(c+ivec3(0,0,1),s),h13(c+ivec3(0,1,1),s)),b=vec4(h13(c+ivec3(1,0,0),s),h13(c+ivec3(1,1,0),s),h13(c+ivec3(1,0,1),s),h13(c+ivec3(1,1,1),s));a=mix(a,b,f.x);a.xy=mix(a.xz,a.yw,f.y);return mix(a.x,a.y,f.z)*2.-1.;}
`;

/** The same for programs that say where things are, and what stands before the code that only gives them colour. */
const BEFORE = HEAD.replace('in vec2 u;', '').replace(/^ivec3 cell.*$/m, ''), PLAIN = '#version 300 es\nprecision highp float;precision highp int;';
/** Draws only the tiles of a flat texture that a coarse map says something is going on in. A tile is a square of cubes in one layer. */
const TILE = 8, TILES = `uniform Grid T_,O_;uniform sampler2D ON_;uniform int WIDE_;void main(){ivec3 m=(T_.n+${TILE - 1})/${TILE};int i=gl_InstanceID;ivec3 b=ivec3(i%m.x,(i/m.x)%m.y,i/(m.x*m.y)),a=ivec3(b.xy*${TILE},b.z)*WIDE_/${TILE};bool on=false;for(int j=0;j<WIDE_*WIDE_;j++)on=on||get(ON_,a+ivec3(j%WIDE_,j/WIDE_,0),O_).x>0.;
  ivec2 k=min((b.xy+ivec2(gl_VertexID&1,gl_VertexID>>1))*${TILE},T_.n.xy),f=ivec2(b.z%T_.t.x,b.z/T_.t.x)*T_.n.xy+k;gl_Position=on?vec4(vec2(f)/vec2(T_.n.xy*T_.t)*2.-1.,0.,1.):vec4(9.,9.,9.,1.);}`;
/** A block is this many cubes wide, high and deep. */
export const BLOCK = 4;
/** Draws into flat textures. Everything the simulation and its picture need from WebGL2. */
export class Card {
  readonly ok: boolean; readonly fine: boolean; /** What does not compile here is only tried once. */ private progs = new Map<string, Prog | undefined>(); private frames = new Map<string, WebGLFramebuffer>(); private all = new Set<Tex>(); /** What went wrong, for the person at the screen. */ said = '';
  private mine: WebGLVertexArrayObject;
  constructor(readonly g: WebGL2RenderingContext) {
    this.mine = g.createVertexArray()!; g.bindVertexArray(this.mine);
    this.fine = !!g.getExtension('EXT_color_buffer_float'); this.ok = this.fine || !!g.getExtension('EXT_color_buffer_half_float'); g.getExtension('OES_texture_float_linear');
    g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0); g.disable(g.DEPTH_TEST); g.disable(g.BLEND);
  }
  /** The graphics context may be shared with the program that puts the nodes together. So everything that it leaves set is put right before this one works, and what it counts on is put back afterwards. */
  enter() { const g = this.g; g.bindVertexArray(this.mine); for (const k of [g.DEPTH_TEST, g.BLEND, g.SCISSOR_TEST, g.CULL_FACE]) g.disable(k); g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, false); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); g.pixelStorei(g.UNPACK_ALIGNMENT, 4); }
  leave() { const g = this.g; g.bindVertexArray(null); g.bindFramebuffer(g.FRAMEBUFFER, null); for (const k of [g.DEPTH_TEST, g.BLEND, g.SCISSOR_TEST, g.CULL_FACE]) g.disable(k); g.pixelStorei(g.UNPACK_COLORSPACE_CONVERSION_WEBGL, g.BROWSER_DEFAULT_WEBGL); g.pixelStorei(g.UNPACK_ALIGNMENT, 4); g.activeTexture(g.TEXTURE0); }
  /** Where goes what is drawn onto the canvas: into a texture instead, for whoever has one. */ screen: WebGLFramebuffer | null = null;
  onto(t?: Tex) { if (t) this.frame([t]); this.screen = t ? this.frames.get(String(this.name(t)))! : null; }
  /** What is in a texture of four bytes a point, the lowest row first. */
  bytes(x: Tex): Uint8Array { const g = this.g, d = new Uint8Array(x.w * x.h * 4); this.frame([x]); g.readPixels(0, 0, x.w, x.h, g.RGBA, g.UNSIGNED_BYTE, d); return d; }
  /** The widest texture there is. */
  get most() { return this.g.getParameter(this.g.MAX_TEXTURE_SIZE) as number; }
  tex(w: number, h: number, form: Form = 'rgba16', soft = form !== 'rg32' && form !== 'rgba32'): Tex {
    const g = this.g, t = g.createTexture()!, x: Tex = { t, w, h, form }; g.bindTexture(g.TEXTURE_2D, t); for (const k of [g.TEXTURE_WRAP_S, g.TEXTURE_WRAP_T]) g.texParameteri(g.TEXTURE_2D, k, g.CLAMP_TO_EDGE); for (const k of [g.TEXTURE_MIN_FILTER, g.TEXTURE_MAG_FILTER]) g.texParameteri(g.TEXTURE_2D, k, soft ? g.LINEAR : g.NEAREST);
    if (form === 'rgba8') g.texImage2D(g.TEXTURE_2D, 0, g.RGBA8, w, h, 0, g.RGBA, g.UNSIGNED_BYTE, null); else if (form === 'rg32') g.texImage2D(g.TEXTURE_2D, 0, this.fine ? g.RG32F : g.RG16F, w, h, 0, g.RG, this.fine ? g.FLOAT : g.HALF_FLOAT, null); else if (form === 'rgba32' && this.fine) g.texImage2D(g.TEXTURE_2D, 0, g.RGBA32F, w, h, 0, g.RGBA, g.FLOAT, null); else g.texImage2D(g.TEXTURE_2D, 0, g.RGBA16F, w, h, 0, g.RGBA, g.HALF_FLOAT, null);
    this.all.add(x); this.clear(x); return x;
  }
  /** A table of numbers, four to a point. */
  table(w: number, h: number, d: Float32Array): Tex { const g = this.g, x = this.tex(w, h, 'rgba32'); g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, x.t); g.texSubImage2D(g.TEXTURE_2D, 0, 0, 0, w, h, g.RGBA, g.FLOAT, d); return x; }
  pair(w: number, h: number, form: Form = 'rgba16'): Pair { return { a: this.tex(w, h, form), b: this.tex(w, h, form) }; }
  free(...l: (Tex | Pair | undefined)[]) { for (const x of l) { if (!x) continue; if ('a' in x) { this.free(x.a, x.b); continue; } if (!this.all.delete(x)) continue; for (const [k, f] of this.frames) if (this.uses.get(k)?.includes(x)) { this.g.deleteFramebuffer(f); this.frames.delete(k); this.uses.delete(k); } this.g.deleteTexture(x.t); } }
  private uses = new Map<string, Tex[]>(); private names = new WeakMap<Tex, number>(); private count = 0;
  private name(x: Tex) { let n = this.names.get(x); if (!n) this.names.set(x, (n = ++this.count)); return n; }
  private frame(l: Tex[]) {
    const g = this.g, k = l.map((x) => this.name(x)).join(); let f = this.frames.get(k); if (f) { g.bindFramebuffer(g.FRAMEBUFFER, f); return; }
    f = g.createFramebuffer()!; g.bindFramebuffer(g.FRAMEBUFFER, f); l.forEach((x, i) => g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0 + i, g.TEXTURE_2D, x.t, 0)); g.drawBuffers(l.map((_, i) => g.COLOR_ATTACHMENT0 + i)); this.frames.set(k, f); this.uses.set(k, l);
  }
  /** Puts what one texture holds into another of the same size and kind, exactly. */
  copy(from: Tex, to: Tex) { const g = this.g; this.frame([from]); g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, to.t); g.copyTexSubImage2D(g.TEXTURE_2D, 0, 0, 0, 0, 0, from.w, from.h); }
  /** Copies of textures, for something that is kept, and how many bytes they are. */
  twins(l: Tex[]): { l: Tex[]; bytes: number } { return { l: l.map((x) => { const t = this.tex(x.w, x.h, x.form); this.copy(x, t); return t; }), bytes: l.reduce((a, x) => a + x.w * x.h * { rgba8: 4, rgba16: 8, rg32: 8, rgba32: 16 }[x.form], 0) }; }
  /** Says that nothing of what was there is needed. Phones otherwise fetch it all from memory before they draw over it. */
  private fresh(n: number) { const g = this.g; g.invalidateFramebuffer(g.FRAMEBUFFER, Array.from({ length: n }, (_, i) => g.COLOR_ATTACHMENT0 + i)); }
  clear(...l: (Tex | number[])[]) { const g = this.g, [r, q, b, a] = (l.find(Array.isArray) as number[] | undefined) ?? [0, 0, 0, 0]; for (const x of l) { if (Array.isArray(x)) continue; this.frame([x]); g.viewport(0, 0, x.w, x.h); g.clearColor(r, q, b, a); g.clear(g.COLOR_BUFFER_BIT); } }
  private prog(code: string, vert?: string): Prog | undefined {
    const tiled = vert === TILES, key = vert ? `${vert}\n//\n${code}` : code; let p = this.progs.get(key); if (p || this.progs.has(key)) return p; const g = this.g, x = g.createProgram()!; for (const [k, t] of [[g.VERTEX_SHADER, vert ? BEFORE + vert : VERT], [g.FRAGMENT_SHADER, vert && !tiled ? PLAIN + code : tiled ? HEAD.replace('in vec2 u;', '') + code : HEAD + code]] as const) { const s = g.createShader(k)!; g.shaderSource(s, t); g.compileShader(s); g.attachShader(x, s); if (!g.getShaderParameter(s, g.COMPILE_STATUS) && !g.isContextLost()) { this.said = g.getShaderInfoLog(s) ?? ''; console.error(this.said); } g.deleteShader(s); }
    g.bindAttribLocation(x, 0, 'p'); g.linkProgram(x); if (!g.getProgramParameter(x, g.LINK_STATUS)) { if (!g.isContextLost()) this.said ||= g.getProgramInfoLog(x) ?? 'link'; this.progs.set(key, undefined); return undefined; } p = { p: x, at: new Map() }; this.progs.set(key, p); return p;
  }
  /** Runs a program over whole textures, or over the canvas. `part` is all of a texture that can get something, from its left and bottom to its right and top, as shares. The rest is emptied. */
  run(code: string, to: Tex[] | null, vals: Record<string, Val>, size?: [number, number], part?: number[]) {
    const g = this.g, p = this.prog(code); if (!p) return; if (to) { this.frame(to); if (!part) this.fresh(to.length); g.viewport(0, 0, to[0].w, to[0].h); } else { g.bindFramebuffer(g.FRAMEBUFFER, this.screen); g.viewport(0, 0, size![0], size![1]); }
    if (part && to) { g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT); const { w, h } = to[0], [a, b, c, d] = [part[0] * w - 5, part[1] * h - 5, part[2] * w + 5, part[3] * h + 5].map((x, i) => Math.min(i % 2 ? h : w, Math.max(0, Math.round(x)))); if (c <= a || d <= b) return; g.enable(g.SCISSOR_TEST); g.scissor(a, b, c - a, d - b); }
    this.fill(p, vals); g.drawArrays(g.TRIANGLES, 0, 3); if (part) g.disable(g.SCISSOR_TEST); g.activeTexture(g.TEXTURE0);
  }
  /** Runs a program over the parts of flat textures where something is going on: `on` is a map with a number for every eight cubes each way, `wide` how many of its cubes one of these is across. Everywhere else what was there stays. */
  some(code: string, to: Tex[], vals: Record<string, Val>, grid: Grid, on: { map: Tex; grid: Grid }, wide = 1) { const g = this.g, p = this.prog(code, TILES); if (!p) return; this.frame(to); g.viewport(0, 0, to[0].w, to[0].h); this.fill(p, { ...vals, T_: grid, O_: on.grid, ON_: on.map, WIDE_: { i: wide } }); g.drawArraysInstanced(g.TRIANGLE_STRIP, 0, 4, Math.ceil(grid.n[0] / TILE) * Math.ceil(grid.n[1] / TILE) * grid.n[2]); g.activeTexture(g.TEXTURE0); }
  /** Draws many small squares into a texture and adds their light to it. `vert` says where each one is. */
  dots(vert: string, code: string, many: number, to: Tex, vals: Record<string, Val>, corners = 4) { const g = this.g, p = this.prog(code, vert); if (!p) return; this.frame([to]); g.viewport(0, 0, to.w, to.h); this.fill(p, vals); g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE); g.drawArraysInstanced(g.TRIANGLE_STRIP, 0, corners, many); g.disable(g.BLEND); g.activeTexture(g.TEXTURE0); }
  /** Draws points into flat textures. With `sum`, what falls onto the same place adds up. `vert` says where each one is and how wide. */
  points(vert: string, code: string, many: number, to: Tex[], vals: Record<string, Val>, sum = true) { const g = this.g, p = many > 0 ? this.prog(code, vert) : undefined; if (!p) return; this.frame(to); g.viewport(0, 0, to[0].w, to[0].h); this.fill(p, vals); if (sum) { g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE); } g.drawArrays(g.POINTS, 0, many); g.disable(g.BLEND); g.activeTexture(g.TEXTURE0); }
  /** Draws strips of triangles one after the other. Later ones lie over earlier ones. */
  strips(vert: string, code: string, corners: number, many: number, to: Tex, vals: Record<string, Val>) { const g = this.g, p = this.prog(code, vert); if (!p) return; this.frame([to]); g.viewport(0, 0, to.w, to.h); this.fill(p, vals); g.drawArraysInstanced(g.TRIANGLE_STRIP, 0, corners, many); g.activeTexture(g.TEXTURE0); }
  private fill(p: Prog, vals: Record<string, Val>) {
    const g = this.g; g.bindVertexArray(this.mine); g.useProgram(p.p); const at = (n: string) => { let l = p.at.get(n); if (l === undefined) p.at.set(n, (l = g.getUniformLocation(p.p, n))); return l; }; let unit = 0;
    for (const [k, v] of Object.entries(vals)) {
      if (typeof v === 'number') g.uniform1f(at(k), v);
      else if (v instanceof Float32Array) g.uniform4fv(at(`${k}[0]`), v);
      else if (Array.isArray(v)) { if (v.length === 2) g.uniform2f(at(k), v[0], v[1]); else if (v.length === 3) g.uniform3f(at(k), v[0], v[1], v[2]); else if (v.length === 9) g.uniformMatrix3fv(at(k), false, v); else g.uniform4f(at(k), v[0], v[1], v[2], v[3]); }
      else if ('i' in v) { if (typeof v.i === 'number') g.uniform1i(at(k), v.i); else g.uniform3i(at(k), v.i[0], v.i[1], v.i[2]); }
      else if ('n' in v) { g.uniform3i(at(`${k}.n`), ...v.n); g.uniform2i(at(`${k}.t`), ...v.t); }
      else { g.activeTexture(g.TEXTURE0 + unit); g.bindTexture(g.TEXTURE_2D, v.t); g.uniform1i(at(k), unit++); }
    }
  }
  /** Runs a program from one half of a pair into the other, and swaps them. */
  turn(code: string, x: Pair, name: string, vals: Record<string, Val>, also: Tex[] = []) { this.run(code, [x.b, ...also], { ...vals, [name]: x.a }); [x.a, x.b] = [x.b, x.a]; }
  /** Forgets everything, after the graphics card was lost or the studio is left. */
  drop() { this.free(...this.all); for (const p of this.progs.values()) if (p) this.g.deleteProgram(p.p); this.progs.clear(); }
}
