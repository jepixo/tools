/** A picture on the graphics card in a quarter of its room. Blocks of four by four points become sixteen bytes: two colours of eight bits a channel, see-through part included, and for each point where it lies between them, in sixteen steps. Packing and opening are one small pass each, on any card that has WebGL2. */
export interface Pack { t: WebGLTexture; w: number; h: number; bytes: number }
const HEAD = '#version 300 es\nprecision highp float;precision highp int;precision highp usampler2D;precision highp sampler2D;', VERT = `${HEAD}void main(){gl_Position=vec4(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.,0.,1.);}`;
/** Finds the line through the colours of a block along which they differ most. */
const PACK = `${HEAD}uniform sampler2D S;out uvec4 o;
uint word(vec4 c){uvec4 q=uvec4(clamp(c,0.,1.)*255.+.5);return q.x|q.y<<8|q.z<<16|q.w<<24;}vec4 open(uint x){return vec4(x&255u,x>>8&255u,x>>16&255u,x>>24)/255.;}
void main(){ivec2 at=ivec2(gl_FragCoord.xy)*4,far=textureSize(S,0)-1;vec4 c[16],m=vec4(0.),lo=vec4(1.),hi=vec4(0.);for(int i=0;i<16;i++){c[i]=texelFetch(S,min(at+ivec2(i&3,i>>2),far),0);m+=c[i];lo=min(lo,c[i]);hi=max(hi,c[i]);}m/=16.;
  vec4 d=hi-lo;if(dot(d,d)<1e-6){uint w=word(m);o=uvec4(w,w,0u,0u);return;}
  mat4 v=mat4(0.);for(int i=0;i<16;i++){vec4 q=c[i]-m;v+=outerProduct(q,q);}/* Channels may run against each other, so the box alone does not say which way the line goes. */vec4 s=v[0];float most=v[0][0];for(int k=1;k<4;k++)if(v[k][k]>most){most=v[k][k];s=v[k];}d=dot(s,s)>1e-12?normalize(s):normalize(d);for(int k=0;k<5;k++){vec4 q=v*d;float n=dot(q,q);if(n<1e-14)break;d=q/sqrt(n);}
  float a=1e9,b=-1e9;for(int i=0;i<16;i++){float t=dot(c[i]-m,d);a=min(a,t);b=max(b,t);}uint A=word(m+d*a),B=word(m+d*b);vec4 p=open(A),e=open(B)-p;float n=max(dot(e,e),1e-8);uvec2 w=uvec2(0u);
  for(int i=0;i<16;i++){uint k=uint(clamp(dot(c[i]-p,e)/n,0.,1.)*15.+.5);if(i<8)w.x|=k<<uint(i*4);else w.y|=k<<uint(i*4-32);}o=uvec4(A,B,w);}`;
const OPEN = `${HEAD}uniform usampler2D S;out vec4 o;vec4 open(uint x){return vec4(x&255u,x>>8&255u,x>>16&255u,x>>24)/255.;}
void main(){ivec2 p=ivec2(gl_FragCoord.xy),q=p&3;uvec4 b=texelFetch(S,p>>2,0);int i=q.x+q.y*4;uint k=(i<8?b.z>>uint(i*4):b.w>>uint(i*4-32))&15u;o=mix(open(b.x),open(b.y),float(k)/15.);}`;
export class Packer {
  private progs: (WebGLProgram | null)[] = [null, null]; private from?: { t: WebGLTexture; w: number; h: number }; private frame?: WebGLFramebuffer; private bare?: WebGLVertexArrayObject; private bad = false;
  private g: WebGL2RenderingContext;
  /** `screen` is what stands for the canvas, if it is not that itself. */
  constructor(private card: { g: WebGL2RenderingContext; screen: WebGLFramebuffer | null }) { this.g = card.g; }
  private prog(i: number) { if (this.progs[i] || this.bad) return this.progs[i]; const { g } = this, p = g.createProgram()!; for (const [k, t] of [[g.VERTEX_SHADER, VERT], [g.FRAGMENT_SHADER, i ? OPEN : PACK]] as const) { const s = g.createShader(k)!; g.shaderSource(s, t); g.compileShader(s); g.attachShader(p, s); g.deleteShader(s); } g.linkProgram(p); if (!g.getProgramParameter(p, g.LINK_STATUS)) { this.bad = true; console.warn(g.getProgramInfoLog(p)); return null; } return (this.progs[i] = p); }
  private own(): WebGLVertexArrayObject { return (this.bare ??= this.g.createVertexArray()!); }
  private plain(t: WebGLTexture) { const { g } = this; g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, t); for (const k of [g.TEXTURE_MIN_FILTER, g.TEXTURE_MAG_FILTER]) g.texParameteri(g.TEXTURE_2D, k, g.NEAREST); for (const k of [g.TEXTURE_WRAP_S, g.TEXTURE_WRAP_T]) g.texParameteri(g.TEXTURE_2D, k, g.CLAMP_TO_EDGE); }
  private pass(i: number, t: WebGLTexture, w: number, h: number): boolean { const { g } = this, p = this.prog(i); if (!p) return false; g.disable(g.DEPTH_TEST); g.disable(g.BLEND); g.disable(g.SCISSOR_TEST); g.disable(g.CULL_FACE); g.viewport(0, 0, w, h); g.useProgram(p); g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, t); g.uniform1i(g.getUniformLocation(p, 'S'), 0); g.bindVertexArray(this.own()); g.drawArrays(g.TRIANGLES, 0, 3); g.bindVertexArray(null); return true; }
  /** Packs what the canvas shows, or a frame that is given. */
  pack(w: number, h: number, frame = this.card.screen): Pack | undefined {
    const { g } = this; if (!this.prog(0) || !this.prog(1)) return undefined; if (this.from?.w !== w || this.from.h !== h) { if (this.from) g.deleteTexture(this.from.t); const t = g.createTexture()!; this.plain(t); g.texStorage2D(g.TEXTURE_2D, 1, g.RGBA8, w, h); this.from = { t, w, h }; }
    g.bindFramebuffer(g.FRAMEBUFFER, frame); g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, this.from.t); g.copyTexSubImage2D(g.TEXTURE_2D, 0, 0, 0, 0, 0, w, h);
    const t = g.createTexture()!, W = Math.ceil(w / 4), H = Math.ceil(h / 4); this.plain(t); g.texStorage2D(g.TEXTURE_2D, 1, g.RGBA32UI, W, H); this.frame ??= g.createFramebuffer()!; g.bindFramebuffer(g.FRAMEBUFFER, this.frame); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, t, 0); this.pass(0, this.from.t, W, H); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, null, 0); g.bindFramebuffer(g.FRAMEBUFFER, null); return { t, w, h, bytes: W * H * 16 };
  }
  /** Draws it onto the canvas, or into a frame that is given. */
  show(p: Pack, frame = this.card.screen) { this.g.bindFramebuffer(this.g.FRAMEBUFFER, frame); this.pass(1, p.t, p.w, p.h); }
  free(p: Pack) { this.g.deleteTexture(p.t); }
  drop() { const { g } = this; if (this.from) g.deleteTexture(this.from.t); if (this.frame) g.deleteFramebuffer(this.frame); if (this.bare) g.deleteVertexArray(this.bare); this.progs.forEach((p) => p && g.deleteProgram(p)); this.from = this.frame = this.bare = undefined; this.progs = [null, null]; }
}
