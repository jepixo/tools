/** The little that all looks need from WebGL2: programs that know what kind each of their settings is, textures, and drawing into them.
 *  It works in the context of whoever asks and leaves it tidy, so fire, water and cloth can live in the same one. */
export type Form = 'rgba8' | 'rg8' | 'rgba16' | 'rg16' | 'rgba32' | 'r32' | 'depth' | 'rgba32u';
export interface Tex { t: WebGLTexture; w: number; h: number; form: Form }
/** A picture of how far things are, read as numbers instead of being compared. */
export interface Raw { raw: Tex }
export type Val = number | boolean | ArrayLike<number> | Tex | Raw | undefined;
interface Spot { l: WebGLUniformLocation; name: string; kind: number; many: number; unit: number; /** What it was told last. */ had?: number[] }
export interface Prog { p: WebGLProgram; at: Map<string, Spot>; units: Spot[] }
const FULL = '#version 300 es\nlayout(location=0) in vec2 p;out vec2 u;void main(){u=p*.5+.5;gl_Position=vec4(p,1.,1.);}';
export const HEAD = '#version 300 es\nprecision highp float;precision highp int;precision highp sampler2D;precision highp usampler2D;precision highp sampler2DShadow;\n';

/** Words for a program that are only put together once for the same questions. They are long, and they are asked for with every thing in every picture. */
export const once = <A extends unknown[]>(make: (...a: A) => string) => { const had = new Map<string, string>(); return (...a: A): string => { const k = a.join(); let s = had.get(k); if (s === undefined) had.set(k, (s = make(...a))); return s; }; };

export class Gpu {
  /** What went wrong, for the person at the screen. */ said = ''; readonly ok: boolean; readonly most: number;
  /** By the words of the second half, and in there by those of the first. */ private progs = new Map<string, Map<string, Prog | undefined>>(); private frames = new Map<string, WebGLFramebuffer>(); private names = new WeakMap<WebGLTexture, number>(); private count = 0; private all = new Set<Tex>(); private flat?: WebGLVertexArrayObject; private bare?: WebGLSampler; private none: Partial<Record<Form, Tex>> = {}; private now?: Prog;
  constructor(readonly g: WebGL2RenderingContext) { this.ok = !!g.getExtension('EXT_color_buffer_float'); g.getExtension('OES_texture_float_linear'); this.most = g.getParameter(g.MAX_TEXTURE_SIZE) as number; }
  tex(w: number, h: number, form: Form, o: { data?: ArrayBufferView | null; soft?: boolean; mips?: boolean; round?: boolean } = {}): Tex { const x: Tex = { t: this.g.createTexture()!, w, h, form }; this.names.set(x.t, ++this.count); this.all.add(x); this.fill(x, o.data ?? null, o); return x; }
  /** Puts new numbers into a texture, or gives it another size. */
  fill(x: Tex, data: ArrayBufferView | null, o: { soft?: boolean; mips?: boolean; round?: boolean } = {}) {
    const g = this.g, [inner, outer, type] = { rgba8: [g.RGBA8, g.RGBA, g.UNSIGNED_BYTE], rg8: [g.RG8, g.RG, g.UNSIGNED_BYTE], rgba16: [g.RGBA16F, g.RGBA, data instanceof Float32Array ? g.FLOAT : g.HALF_FLOAT], rg16: [g.RG16F, g.RG, g.HALF_FLOAT], rgba32: [g.RGBA32F, g.RGBA, g.FLOAT], r32: [g.R32F, g.RED, g.FLOAT], depth: [g.DEPTH_COMPONENT24, g.DEPTH_COMPONENT, g.UNSIGNED_INT], rgba32u: [g.RGBA32UI, g.RGBA_INTEGER, g.UNSIGNED_INT] }[x.form], soft = o.soft ?? (x.form === 'rgba8' || x.form === 'rg8' || x.form === 'rgba16' || x.form === 'rg16' || x.form === 'depth');
    g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, x.t); g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, false); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); g.pixelStorei(g.UNPACK_ALIGNMENT, 1); g.texImage2D(g.TEXTURE_2D, 0, inner, x.w, x.h, 0, outer, type, data); g.pixelStorei(g.UNPACK_ALIGNMENT, 4);
    const set: [number, number][] = [[g.TEXTURE_WRAP_S, o.round ? g.REPEAT : g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE], [g.TEXTURE_MAG_FILTER, soft ? g.LINEAR : g.NEAREST], [g.TEXTURE_MIN_FILTER, o.mips ? g.LINEAR_MIPMAP_LINEAR : soft ? g.LINEAR : g.NEAREST]]; if (x.form === 'depth') set.push([g.TEXTURE_COMPARE_MODE, g.COMPARE_REF_TO_TEXTURE], [g.TEXTURE_COMPARE_FUNC, g.LEQUAL]); for (const [k, v] of set) g.texParameteri(g.TEXTURE_2D, k, v); if (o.mips) g.generateMipmap(g.TEXTURE_2D);
  }
  /** Makes the smaller versions of a texture again after it was drawn into. */
  shrink(x: Tex) { const g = this.g; g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, x.t); g.generateMipmap(g.TEXTURE_2D); }
  /** New rows of a texture that keeps its size. */
  rows(x: Tex, from: number, many: number, data: ArrayBufferView, wide = x.w) { const g = this.g; g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, x.t); g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, false); g.texSubImage2D(g.TEXTURE_2D, 0, 0, from, wide, many, x.form === 'rgba32u' ? g.RGBA_INTEGER : g.RGBA, x.form === 'rgba32u' ? g.UNSIGNED_INT : x.form === 'rgba8' ? g.UNSIGNED_BYTE : data instanceof Float32Array ? g.FLOAT : g.HALF_FLOAT, data); }
  free(...l: (Tex | undefined)[]) { for (const x of l) if (x && this.all.delete(x)) { const n = String(this.names.get(x.t)); for (const [k, f] of this.frames) if (k.split('/')[0].split(',').includes(n)) { this.g.deleteFramebuffer(f); this.frames.delete(k); } this.g.deleteTexture(x.t); } }
  drop() { const g = this.g; this.free(...this.all); for (const x of new Set([this.progs, ...this.kinds.values()])) { for (const l of x.values()) for (const p of l.values()) if (p) g.deleteProgram(p.p); x.clear(); } if (this.flat) g.deleteVertexArray(this.flat); if (this.bare) g.deleteSampler(this.bare); this.flat = this.bare = undefined; this.none = {}; }
  /** Only this part of every texture is drawn into: from its left and bottom to its right and top, as shares. */ part?: number[];
  /** Draws from here on into these textures. `level` is for the smaller versions of a texture. */
  into(to: Tex[], depth?: Tex, level = 0): WebGLFramebuffer {
    const g = this.g, key = `${[...to, ...(depth ? [depth] : [])].map((x) => this.names.get(x.t))}/${level}`; let f = this.frames.get(key); g.bindFramebuffer(g.FRAMEBUFFER, f ?? (f = g.createFramebuffer()!)); if (!this.frames.has(key)) { this.frames.set(key, f); to.forEach((x, i) => g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0 + i, g.TEXTURE_2D, x.t, level)); if (depth) g.framebufferTexture2D(g.FRAMEBUFFER, g.DEPTH_ATTACHMENT, g.TEXTURE_2D, depth.t, 0); if (to.length) g.drawBuffers(to.map((_, i) => g.COLOR_ATTACHMENT0 + i)); else { g.drawBuffers([g.NONE]); g.readBuffer(g.NONE); } }
    const x = to[0] ?? depth!, w = Math.max(1, x.w >> level), h = Math.max(1, x.h >> level); g.viewport(0, 0, w, h); if (this.part) { const [a, b, c, d] = this.part.map((q, i) => (i < 2 ? Math.floor : Math.ceil)(q * (i % 2 ? h : w))); g.enable(g.SCISSOR_TEST); g.scissor(a, b, Math.max(0, c - a), Math.max(0, d - b)); } return f;
  }
  /** Puts a program together, once. */
  /** Words that programs are made with, for what only some scenes have. */ private kinds = new Map<string, Map<string, Map<string, Prog | undefined>>>(); private with_ = '';
  with(words: string) { if (words === this.with_) return; this.kinds.set(this.with_, this.progs); this.progs = this.kinds.get(words) ?? new Map(); this.with_ = words; }
  prog(vert: string, frag: string): Prog | undefined {
    let l = this.progs.get(frag); if (!l) this.progs.set(frag, (l = new Map())); if (l.has(vert)) return l.get(vert); const g = this.g, p = g.createProgram()!;
    for (const [k, t] of [[g.VERTEX_SHADER, vert], [g.FRAGMENT_SHADER, this.with_ ? frag.replace('\n', `\n#define ${this.with_}\n`) : frag]] as const) { const s = g.createShader(k)!; g.shaderSource(s, t); g.compileShader(s); if (!g.getShaderParameter(s, g.COMPILE_STATUS) && !g.isContextLost()) { this.said ||= g.getShaderInfoLog(s) || 'shader'; console.error(g.getShaderInfoLog(s)); } g.attachShader(p, s); g.deleteShader(s); }
    g.linkProgram(p); let made: Prog | undefined;
    if (g.getProgramParameter(p, g.LINK_STATUS)) { const at = new Map<string, Spot>(), units: Spot[] = [], n = g.getProgramParameter(p, g.ACTIVE_UNIFORMS) as number; g.useProgram(p); this.now = undefined; for (let i = 0; i < n; i++) { const u = g.getActiveUniform(p, i)!, l = g.getUniformLocation(p, u.name); if (!l) continue; const kinds: number[] = [g.SAMPLER_2D, g.SAMPLER_2D_SHADOW, g.UNSIGNED_INT_SAMPLER_2D], s: Spot = { l, name: u.name.replace(/\[0\]$/, ''), kind: u.type, many: u.size, unit: kinds.includes(u.type) ? units.length : -1 }; if (s.unit >= 0) { units.push(s); g.uniform1i(l, s.unit); } at.set(u.name.replace(/\[0\]$/, ''), s); } made = { p, at, units }; } else if (!g.isContextLost()) this.said ||= g.getProgramInfoLog(p) ?? 'link';
    l.set(vert, made); return made;
  }
  /** Something of the right kind for a sampler that nothing was given to: without it Chrome draws nothing. */
  private blank(kind: number): Tex { const g = this.g, form: Form = kind === g.SAMPLER_2D_SHADOW ? 'depth' : kind === g.UNSIGNED_INT_SAMPLER_2D ? 'rgba32u' : 'rgba8'; return (this.none[form] ??= this.tex(1, 1, form, { data: form === 'rgba8' ? new Uint8Array(4) : new Uint32Array(4).fill(form === 'depth' ? 0xffffffff : 0).subarray(0, form === 'depth' ? 1 : 4) })); }
  /** Takes a program and all of its settings. Textures that were not given are blank. */
  use(p: Prog, vals: Record<string, Val>) { const g = this.g; this.shared = undefined; g.useProgram(p.p); this.now = p; for (const s of p.units) { if (typeof vals[s.name] === 'object') continue; const b = this.blank(s.kind); g.activeTexture(g.TEXTURE0 + s.unit); g.bindTexture(g.TEXTURE_2D, b.t); g.bindSampler(s.unit, null); } this.set(vals); }
  /** For many things in a row that have most settings in common: `all` is only sent when the program or `all` is another one than for the last thing. So `own` has to hold everything in which things can differ. */
  each(p: Prog, all: Record<string, Val>, own: Record<string, Val>) { if (this.now === p && this.shared === all) { this.set(own); return; } this.use(p, { ...all, ...own }); this.shared = all; }
  private shared?: Record<string, Val>;
  /** Changes some settings of the program that is in use. */
  set(vals: Record<string, Val>) {
    const g = this.g, p = this.now!; for (const k in vals) {
      const v = vals[k], s = p.at.get(k); if (!s || v === undefined) continue; const { l, kind } = s;
      if (typeof v === 'object' && ('t' in v || 'raw' in v)) { const raw = 'raw' in v; g.activeTexture(g.TEXTURE0 + s.unit); g.bindTexture(g.TEXTURE_2D, raw ? v.raw.t : v.t); if (raw && !this.bare) { this.bare = g.createSampler()!; for (const [a, b] of [[g.TEXTURE_MIN_FILTER, g.NEAREST], [g.TEXTURE_MAG_FILTER, g.NEAREST], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE], [g.TEXTURE_COMPARE_MODE, g.NONE]]) g.samplerParameteri(this.bare, a, b); } g.bindSampler(s.unit, raw ? this.bare! : null); continue; }
      const n = typeof v === 'number' ? v : typeof v === 'boolean' ? +v : undefined, a = n === undefined ? (v as Float32List) : [n];
      /* A program keeps what it was told. Things next to each other are often made of the same. */ if (s.many === 1 && a.length < 5) { const had = s.had; if (had && had.length === a.length) { let same = true; for (let i = 0; i < a.length; i++) if (had[i] !== a[i]) { same = false; had[i] = a[i]; } if (same) continue; } else s.had = Array.from(a as ArrayLike<number>); }
      if (kind === g.FLOAT) g.uniform1fv(l, a); else if (kind === g.FLOAT_VEC2) g.uniform2fv(l, a); else if (kind === g.FLOAT_VEC3) g.uniform3fv(l, a); else if (kind === g.FLOAT_VEC4) g.uniform4fv(l, a); else if (kind === g.FLOAT_MAT4) g.uniformMatrix4fv(l, false, a); else if (kind === g.INT || kind === g.BOOL) g.uniform1iv(l, a as Int32List); else if (kind === g.INT_VEC2) g.uniform2iv(l, a as Int32List); else if (kind === g.UNSIGNED_INT) g.uniform1ui(l, (a as number[])[0]);
    }
  }
  /** One triangle that covers everything. */
  cover() { const g = this.g; g.bindVertexArray(this.whole()); g.drawArrays(g.TRIANGLES, 0, 3); }
  whole(): WebGLVertexArrayObject { const g = this.g; if (!this.flat) { this.flat = g.createVertexArray()!; g.bindVertexArray(this.flat); g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0); } return this.flat; }
  private heads = new Map<string, string>(); private whole_(frag: string) { let h = this.heads.get(frag); if (!h) this.heads.set(frag, (h = HEAD + frag)); return h; }
  /** Runs a program over every point of some textures. */
  run(frag: string, to: Tex[], vals: Record<string, Val>, level = 0, /** It is added to what is there. */ onto = false): boolean { const p = this.prog(FULL, this.whole_(frag)); if (!p) return false; this.into(to, undefined, level); /* All of it is drawn anew. A phone's chip works in small tiles, and this spares it from fetching the old picture into each of them. */ if (!onto && !this.part && to.length && !frag.includes('discard')) this.g.invalidateFramebuffer(this.g.FRAMEBUFFER, to.map((_, i) => this.g.COLOR_ATTACHMENT0 + i)); this.use(p, vals); this.cover(); return true; }
  /** The depths of what was just drawn are not needed again, so they need not be written to memory. */
  shallow() { this.g.invalidateFramebuffer(this.g.FRAMEBUFFER, [this.g.DEPTH_ATTACHMENT]); }
  /** The same into whatever is drawn into now. */
  pass(frag: string, vals: Record<string, Val>): boolean { const p = this.prog(FULL, this.whole_(frag)); if (!p) return false; this.use(p, vals); this.cover(); return true; }
  /** Leaves the context as others expect it. */
  tidy() { const g = this.g; this.part = undefined; g.bindVertexArray(null); for (const k of [g.DEPTH_TEST, g.BLEND, g.CULL_FACE, g.SCISSOR_TEST, g.POLYGON_OFFSET_FILL, g.SAMPLE_ALPHA_TO_COVERAGE]) g.disable(k); g.depthMask(true); g.colorMask(true, true, true, true); for (let i = 0; i < 16; i++) g.bindSampler(i, null); g.activeTexture(g.TEXTURE0); g.useProgram(null); this.now = undefined; }
}
