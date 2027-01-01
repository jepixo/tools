/* Puts the finished picture together on the graphics card: the shot on air, the one that comes in, the way between them, and what lies over both. Every way is a few lines of our own that say what is seen at a place `u` of the picture when it is `p` of the way there. */

export interface WayKind { id: string; name: string; /** Seconds it is made for. */ long: number; code: string }
/** A flat card in space: `c` its middle, `r` how far it is turned round its upright axis. Gives where the ray through `q` meets it, and how far away. */
const TOOLS = `
const float F=1.2;
vec4 meet(vec2 q,vec3 c,float r){vec3 x=vec3(cos(r),0.,sin(r)),n=vec3(-sin(r),0.,cos(r)),d=vec3(q,F);float e=dot(n,d);if(abs(e)<1e-4)return vec4(9.,9.,-1.,0.);float k=dot(n,c)/e;vec3 h=d*k-c;return vec4(dot(h,x)/asp+.5,h.y+.5,k,abs(e)/length(d));}
float inside(vec2 v){vec2 w=fwidth(v)*1.2+1e-5,m=smoothstep(vec2(0.),w,v)*smoothstep(vec2(0.),w,1.-v);return m.x*m.y;}
float shade(vec2 v,float soft){vec2 z=abs(v-.5)*vec2(asp,1.)-vec2(asp,1.)*.5;float d=length(max(z,0.))+min(max(z.x,z.y),0.);return 1.-smoothstep(-soft,soft,d);}
float eo(float x){return 1.-pow(1.-x,3.);} float io(float x){return x<.5?4.*x*x*x:1.-pow(-2.*x+2.,3.)*.5;}
float rnd(vec2 v){return fract(sin(dot(v,vec2(12.9898,78.233)))*43758.5453);}
vec3 room(vec2 u){return mix(vec3(.035,.035,.045),vec3(.13,.13,.16),smoothstep(1.1,0.,length((u-vec2(.5,.35))*vec2(1.,1.3))));}
`;
export const WAYS: WayKind[] = [
  { id: 'cut', name: 'Cut', long: 0, code: 'return B(u);' },
  { id: 'dissolve', name: 'Dissolve', long: 0.6, code: 'return mix(A(u),B(u),p);' },
  { id: 'black', name: 'Through black', long: 1, code: 'return p<.5?A(u)*(1.-smoothstep(0.,.48,p)):B(u)*smoothstep(.52,1.,p);' },
  { id: 'white', name: 'Flash', long: 0.6, code: 'float k=pow(1.-abs(p*2.-1.),1.6);return mix(p<.5?A(u):B(u),vec3(1.),k);' },
  // The picture that comes in lies in front: it throws a shadow, and the one behind it moves less.
  { id: 'slide', name: 'Slide over', long: 0.7, code: 'float k=io(p),x=u.x-(1.-k);vec3 a=A(vec2(u.x+k*.28,u.y))*(1.-.45*k);a*=1.-.6*exp(-max(0.,-x)*16.)*step(x,0.)*smoothstep(0.,.1,k);return x>0.?B(vec2(x,u.y)):a;' },
  { id: 'push', name: 'Push', long: 0.6, code: 'float k=io(p),v=sin(p*3.14159)*.05;vec3 c=vec3(0.);for(int i=0;i<7;i++){float x=u.x+k+(float(i)/6.-.5)*v;c+=x<1.?A(vec2(x,u.y)):B(vec2(x-1.,u.y));}return c/7.;' },
  { id: 'wipe', name: 'Soft wipe', long: 0.8, code: 'float k=smoothstep(0.,.22,p*1.45-(u.x*.82+(1.-u.y)*.18)*1.2);return mix(A(u),B(u),k);' },
  { id: 'iris', name: 'Circle', long: 0.8, code: 'vec2 q=(u-.5)*vec2(asp,1.);float r=io(p)*(length(vec2(asp,1.))*.52),d=length(q)-r;vec3 a=A((u-.5)*(1.-.08*p)+.5)*(1.-.6*exp(-max(d,0.)*18.)*smoothstep(0.,.08,p));return mix(B((u-.5)*(1.18-.18*io(p))+.5),a,smoothstep(-.0015,.0015,d));' },
  { id: 'zoom', name: 'Zoom through', long: 0.7, code: 'float k=io(p);vec3 c=vec3(0.);float s=p<.5?1.-k*.9:1.45-.45*k,b=sin(p*3.14159)*.16;for(int i=0;i<9;i++){float z=s*(1.-b*float(i)/8.);vec2 v=(u-.5)*z+.5;c+=mix(A(v),B(v),smoothstep(.42,.58,p));}return c/9.;' },
  { id: 'whip', name: 'Whip pan', long: 0.45, code: 'float k=io(p),v=sin(p*3.14159)*.34;vec3 c=vec3(0.);for(int i=0;i<14;i++){float x=u.x+k*2.+(float(i)+rnd(u)-7.)/14.*v,m=mod(x,2.);m=m>1.?2.-m:m;c+=mix(A(vec2(m,u.y)),B(vec2(m,u.y)),smoothstep(.45,.55,p));}return c/14.;' },
  { id: 'cube', name: 'Cube', long: 0.9, code: 'float k=io(p),r=k*1.570796,h=asp*.5,z=F+h+sin(p*3.14159)*.55;vec2 q=(u-.5)*vec2(asp,1.);vec3 m=vec3(0.,0.,z);vec4 a=meet(q,m+h*vec3(-sin(r),0.,-cos(r)),r),b=meet(q,m+h*vec3(cos(r),0.,-sin(r)),r-1.570796);vec3 c=room(u);float ia=a.z>0.?inside(a.xy):0.,ib=b.z>0.?inside(b.xy):0.;c=mix(c,A(a.xy)*mix(.35,1.,cos(r)),ia*step(r,1.55));c=mix(c,B(b.xy)*mix(.35,1.,sin(r)),ib*step(.02,r)*(ia>.5&&a.z<b.z?0.:1.));return c;' },
  { id: 'flip', name: 'Flip', long: 0.9, code: 'float k=io(p),r=k*3.14159;vec2 q=(u-.5)*vec2(asp,1.);vec3 m=vec3(0.,0.,F+sin(p*3.14159)*.7);vec4 h=meet(q,m,r);vec3 c=room(u);float s=shade((u-vec2(.5,.44))/vec2(max(.05,abs(cos(r)))*.72,.72)+.5,.16);c*=1.-.75*s*sin(p*3.14159);if(h.z>0.){float l=mix(.45,1.,abs(cos(r)));c=mix(c,(r<1.5708?A(h.xy):B(vec2(1.-h.x,h.y)))*l,inside(h.xy));}return c;' },
  { id: 'swap', name: 'Swap cards', long: 1, code: 'vec2 q=(u-.5)*vec2(asp,1.);float s=sin(p*3.14159),k=io(p);vec3 pa=vec3(-s*asp*.62,0.,F+s*.5+k*.5),pb=vec3(s*asp*.62,0.,F+s*.5+(1.-k)*.5);float ra=-s*.6,rb=s*.6;vec4 a=meet(q,pa,ra),b=meet(q,pb,rb);vec3 c=room(u);float f=step(.5,p);for(int i=0;i<2;i++){bool w=(i==0)==(f<.5);vec4 h=w?b:a;vec3 o=w?pb:pa;vec4 g=meet(q-vec2(0.,-.035)*s,o,w?rb:ra);c*=1.-.7*s*shade(g.xy,.09);if(h.z>0.)c=mix(c,(w?B(h.xy):A(h.xy))*(1.-.35*s*abs(h.x-(w?0.:1.))),inside(h.xy));}return c;' },
  { id: 'doors', name: 'Doors', long: 1, code: 'float k=io(p),r=k*1.45;vec2 q=(u-.5)*vec2(asp,1.);vec3 c=B((u-.5)/mix(.82,1.,eo(p))+.5)*mix(.35,1.,p);for(int i=0;i<2;i++){float e=i==0?-1.:1.;vec3 hinge=vec3(e*asp*.5,0.,F);float g=e*r;vec3 x=vec3(cos(g),0.,sin(g)),n=vec3(-sin(g),0.,cos(g)),d=vec3(q,F);float t=dot(n,hinge)/dot(n,d);vec3 h=d*t-hinge;vec2 v=vec2(dot(h,x)/asp+(i==0?0.:1.),h.y+.5);bool on=t>0.&&t<1.02&&(i==0?v.x>=0.&&v.x<=.5:v.x>=.5&&v.x<=1.)&&v.y>=0.&&v.y<=1.;if(on)c=A(v)*mix(1.,.3,k);}return c;' },
  { id: 'bars', name: 'Colour bars', long: 1, code: 'vec3 c=p<.5?A(u):B(u);float x=u.x+(u.y-.5)*.28;for(int i=0;i<3;i++){float w=float(i)*.09,q=p*2.9-.55-w,a=q,b=q-.95-(2.-float(i))*.08;float m=smoothstep(b,b+.002,x)*(1.-smoothstep(a,a+.002,x)),s=(1.-smoothstep(a,a+.06,x))*smoothstep(b-.06,b,x);c*=1.-.45*s*(1.-m);vec3 k=i==0?tint:i==1?mix(tint,vec3(1.),.82):mix(tint,vec3(0.),.72);c=mix(c,k*(1.-.18*smoothstep(a-.25,a,x)),m);}return c;' },
  { id: 'light', name: 'Light sweep', long: 0.8, code: 'float x=u.x+(u.y-.5)*.25,e=p*1.5-.25,d=x-e;vec3 c=mix(B(u+vec2(.02*exp(-abs(d)*9.),0.)),A(u+vec2(.02*exp(-abs(d)*9.),0.)),smoothstep(-.02,.02,d));float g=exp(-abs(d)*22.),w=exp(-abs(d)*5.);return c+(vec3(1.)*g*1.3+tint*w*.7)*sin(p*3.14159);' },
  { id: 'glitch', name: 'Glitch', long: 0.5, code: 'float s=sin(p*3.14159),f=floor(p*18.),b=rnd(vec2(floor(u.y*22.),f)),j=(b-.5)*.34*s*step(.45,b);bool n=rnd(vec2(floor(u.y*9.),f+3.))<p;vec2 v=vec2(fract(u.x+j),u.y),o=vec2(.018*s,0.);vec3 c=n?vec3(B(v+o).r,B(v).g,B(v-o).b):vec3(A(v+o).r,A(v).g,A(v-o).b);return c*(1.-.2*s*step(.5,fract(u.y*180.)));' },
  { id: 'burn', name: 'Burn through', long: 1.1, code: 'float n=0.,a=.5;vec2 v=u*vec2(asp,1.)*3.;for(int i=0;i<4;i++){vec2 i0=floor(v),f=fract(v);f=f*f*(3.-2.*f);n+=a*mix(mix(rnd(i0),rnd(i0+vec2(1.,0.)),f.x),mix(rnd(i0+vec2(0.,1.)),rnd(i0+1.),f.x),f.y);v*=2.1;a*=.5;}float d=n*.8+length((u-.5)*vec2(asp,1.))*.22-(p*1.35-.12);vec3 c=mix(B(u),A(u)*smoothstep(0.,.09,d),smoothstep(0.,.004,d));return c+vec3(1.,.42,.08)*exp(-abs(d)*46.)*1.5*sin(p*3.14159);' },
];
export const wayOf = (id: string) => WAYS.find((w) => w.id === id) ?? WAYS[1];
/** Goes by moving what is on the shots. The mixer never sees it: a picture of its own is drawn for it. */
export const MOVE = { id: 'move', name: 'Move', long: 0.9 };
/** All ways in the order they are offered. */
export const ALL_WAYS = [WAYS[0], WAYS[1], MOVE, ...WAYS.slice(2)];

const HEAD = '#version 300 es\nprecision highp float;in vec2 u;out vec4 o;uniform sampler2D a,b;uniform vec2 ka,kb;uniform float p,asp;uniform vec3 tint;\n';
const LOOK = 'vec3 A(vec2 x){vec2 v=(x-.5)*ka+.5;return v.x<0.||v.y<0.||v.x>1.||v.y>1.?vec3(0.):texture(a,v).rgb;}vec3 B(vec2 x){vec2 v=(x-.5)*kb+.5;return v.x<0.||v.y<0.||v.x>1.||v.y>1.?vec3(0.):texture(b,v).rgb;}\n';
const VERT = '#version 300 es\nout vec2 u;void main(){vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1);u=q;gl_Position=vec4(q*2.-1.,0.,1.);}';
const OVER = '#version 300 es\nprecision highp float;in vec2 u;out vec4 o;uniform sampler2D a;uniform float p;void main(){o=texture(a,u)*p;}';

export type Drawable = HTMLCanvasElement | HTMLVideoElement | HTMLImageElement;
/** A picture as it goes in: `kx`, `ky` say how much of it is seen, so that it fills the frame or fits into it. */
export interface Pic { src: Drawable; kx: number; ky: number; /** Changes whenever the picture does. */ turn: number }
export const fitting = (src: Drawable, w: number, h: number, W: number, H: number, fill: boolean, turn: number): Pic => { const k = (fill ? Math.max : Math.min)(W / w, H / h); return { src, kx: W / (w * k), ky: H / (h * k), turn }; };
export const whole = (src: Drawable, turn: number): Pic => ({ src, kx: 1, ky: 1, turn });

interface Prog { p: WebGLProgram; at: (n: string) => WebGLUniformLocation | null }
export class Mixer {
  readonly canvas = document.createElement('canvas'); private g?: WebGL2RenderingContext; private progs = new Map<string, Prog>(); private texs = new Map<string, { t: WebGLTexture; of?: Drawable; turn: number; w: number; h: number }>(); tint: [number, number, number] = [0.88, 0.19, 0.19];
  /** The graphics card took everything back, and what is there has to be made again. */ private lost = false;
  constructor() { this.canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.lost = true; }); this.canvas.addEventListener('webglcontextrestored', () => { this.lost = false; this.progs.clear(); this.coming.clear(); this.aside = undefined; this.texs.clear(); }); }
  private open() { if (!this.g) { const g = this.canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, desynchronized: false, powerPreference: 'high-performance' }); if (!g) return undefined; this.g = g; g.bindVertexArray(g.createVertexArray()); } return this.lost ? undefined : this.g; }
  get works() { return !!this.open(); }
  sized(w: number, h: number) { if (this.canvas.width !== w || this.canvas.height !== h) { this.canvas.width = w; this.canvas.height = h; } }
  /** Hands a program to the card, which works on it by itself. Only asking how it went makes the page wait, so nobody asks before it is needed. */
  private begin(id: string) {
    const had = this.coming.get(id); if (had) return had; const g = this.g!, make = (kind: number, code: string) => { const s = g.createShader(kind)!; g.shaderSource(s, code); g.compileShader(s); return s; }, p = g.createProgram(), f = make(g.FRAGMENT_SHADER, id === 'over' ? OVER : `${HEAD}${LOOK}${TOOLS}vec3 go(){${wayOf(id).code}}void main(){o=vec4(go(),1.);}`);
    g.attachShader(p, make(g.VERTEX_SHADER, VERT)); g.attachShader(p, f); g.linkProgram(p); const made = { p, f }; this.coming.set(id, made); return made;
  }
  private coming = new Map<string, { p: WebGLProgram; f: WebGLShader }>();
  private prog(id: string): Prog {
    const had = this.progs.get(id); if (had) return had; const g = this.g!, { p, f } = this.begin(id); this.coming.delete(id); if (!g.getProgramParameter(p, g.LINK_STATUS) && !g.isContextLost()) throw new Error(`${id}: ${g.getShaderInfoLog(f) ?? ''} ${g.getProgramInfoLog(p) ?? ''}`);
    const known = new Map<string, WebGLUniformLocation | null>(), made: Prog = { p, at: (n) => { if (!known.has(n)) known.set(n, g.getUniformLocation(p, n)); return known.get(n)!; } }; this.progs.set(id, made); return made;
  }
  /** Makes a way ready, so that the first use of it does not stutter. */
  ready(id: string) { if (id !== MOVE.id && this.open() && !this.progs.has(id)) this.begin(id); }
  /** Uses a way once where nobody sees it, if the card is done with it. A card does part of its work only at the first use. */
  finish(id: string): boolean {
    const g = id !== MOVE.id && this.open(), c = g && this.coming.get(id); if (!g || !c) return true; const quick = g.getExtension('KHR_parallel_shader_compile'); if (quick && !g.getProgramParameter(c.p, quick.COMPLETION_STATUS_KHR)) return false;
    try { const q = this.prog(id); if (!this.aside) { const t = g.createTexture()!; g.activeTexture(g.TEXTURE3); g.bindTexture(g.TEXTURE_2D, t); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, 1, 1, 0, g.RGBA, g.UNSIGNED_BYTE, null); this.aside = g.createFramebuffer()!; g.bindFramebuffer(g.FRAMEBUFFER, this.aside); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, t, 0); } g.bindFramebuffer(g.FRAMEBUFFER, this.aside); g.viewport(0, 0, 1, 1); g.useProgram(q.p); g.drawArrays(g.TRIANGLE_STRIP, 0, 4); g.bindFramebuffer(g.FRAMEBUFFER, null); } catch (e) { console.warn(e); } return true;
  }
  private aside?: WebGLFramebuffer;
  /** Puts a picture on the card, unless it is there already. */
  private load(slot: string, unit: number, x: Pic, clear = false) {
    const g = this.g!; let s = this.texs.get(slot); if (!s) { const t = g.createTexture()!; s = { t, turn: -1, w: 0, h: 0 }; this.texs.set(slot, s); g.activeTexture(g.TEXTURE0 + unit); g.bindTexture(g.TEXTURE_2D, t); for (const [k, v] of [[g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]]) g.texParameteri(g.TEXTURE_2D, k, v); }
    g.activeTexture(g.TEXTURE0 + unit); g.bindTexture(g.TEXTURE_2D, s.t); if (s.of === x.src && s.turn === x.turn) return; g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, true); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, clear);
    g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, x.src); s.of = x.src; s.turn = x.turn;
  }
  /** Draws one picture of the show. `b` is only there on the way to it. */
  draw(a: Pic | undefined, b: Pic | undefined, way: string, p: number, over: { id: string; pic: Pic; much: number }[]) {
    const g = this.open(); if (!g) return; const { width: w, height: h } = this.canvas; g.viewport(0, 0, w, h); g.disable(g.BLEND);
    if (!a && !b) { g.clearColor(0, 0, 0, 1); g.clear(g.COLOR_BUFFER_BIT); } else {
      const one = !b || !a, x = (a ?? b)!, id = one ? 'cut' : way, q = this.prog(id); g.useProgram(q.p); this.load(one ? 'b' : 'a', one ? 1 : 0, x); if (!one) this.load('b', 1, b!); const y = one ? x : b!;
      g.uniform1i(q.at('a'), 0); g.uniform1i(q.at('b'), 1); g.uniform2f(q.at('ka'), x.kx, x.ky); g.uniform2f(q.at('kb'), y.kx, y.ky); g.uniform1f(q.at('p'), p); g.uniform1f(q.at('asp'), w / h); g.uniform3f(q.at('tint'), ...this.tint); g.drawArrays(g.TRIANGLE_STRIP, 0, 4);
    }
    if (over.length) { const q = this.prog('over'); g.useProgram(q.p); g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA); g.uniform1i(q.at('a'), 2); for (const o of over) { this.load(`o${o.id}`, 2, o.pic, true); g.uniform1f(q.at('p'), o.much); g.drawArrays(g.TRIANGLE_STRIP, 0, 4); } }
    if (this.texs.size > 14) for (const [k, s] of this.texs) if (k[0] === 'o' && !over.some((o) => `o${o.id}` === k)) { g.deleteTexture(s.t); this.texs.delete(k); }
  }
  /** Waits until the card is done, for measuring only. */
  settle() { const g = this.g; if (g) { const px = new Uint8Array(4); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, px); } }
  quit() { const g = this.g; this.texs.forEach((s) => g?.deleteTexture(s.t)); this.progs.forEach((x) => g?.deleteProgram(x.p)); this.texs.clear(); this.progs.clear(); g?.getExtension('WEBGL_lose_context')?.loseContext(); }
}
