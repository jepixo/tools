import { IN, firm, ref, sourceOf, upTo } from './graph';
import { collapse, shadeMoves, valuesOf, type Built, type Group } from './shade';
import { effectOf, program, type Effect } from './effects';
import type { Shot } from './fire/fires';
import type { Deep } from '../media/raw';
import { rotoMask } from './roto';
import { arrived } from './feeds';
import { ROUND, WARP, ZONES, nodeValue, restOf, smooth, type ColourNode, type CurveId, type Join, type Lut } from './nodes';

/** Works out colour nodes on the graphics card, in more than 8 bits between them so nothing bands or clips on the way. */
const V = '#version 300 es\nin vec2 p;out vec2 u;void main(){u=p*.5+.5;gl_Position=vec4(p,0.,1.);}';
const SMEAR = `#version 300 es
precision highp float;in vec2 u;out vec4 o;uniform sampler2D s;uniform vec2 dir;uniform float sigma,cut;
void main(){vec4 c=vec4(0.);float a=0.;for(int i=-12;i<=12;i++){float x=float(i)*sigma*.25,w=exp(-.5*x*x/(sigma*sigma));vec4 t=texture(s,u+dir*x);if(cut>0.)t.rgb=max(t.rgb-cut,0.)/(1.-cut);c+=vec4(t.rgb*t.a,t.a)*w;a+=w;}o=vec4(c.rgb/max(c.a,1e-5),c.a/a);}`;
const BLEND = `vec3 soften(vec3 a,vec3 b){return mix(2.*a*b+a*a*(1.-2.*b),sqrt(max(a,0.))*(2.*b-1.)+2.*a*(1.-b),step(.5,b));}
vec3 blend(vec3 a,vec3 b,int m){if(m==1)return a*b;if(m==2)return 1.-(1.-a)*(1.-b);if(m==3)return mix(2.*a*b,1.-2.*(1.-a)*(1.-b),step(.5,a));if(m==4)return soften(a,b);if(m==5)return a+b;if(m==6)return b+(lum(a)-lum(b));if(m==7)return a+(lum(b)-lum(a));return b;}`;
const F = `#version 300 es
precision highp float;precision highp sampler3D;in vec2 u;out vec4 o;
uniform sampler2D s,bl,cv;uniform sampler3D lut;uniform vec2 px;uniform float asp,time;
uniform vec4 lift,gamma,gain,offs,low,mid,high;uniform vec2 split;uniform mat3 mixer;uniform vec4 p1,p2;uniform vec2 p3;uniform vec4 fx;uniform float blur,amount;
uniform vec4 hasCurves;uniform vec4 lutv;uniform vec3 lmin,lmax;uniform vec4 q1,q2,q3;uniform ivec4 mode;uniform vec4 w1,w2;uniform vec2 pen[16];uniform int pens;uniform int peek;uniform sampler2D mk,rt;uniform int inner,wet,last,hdr,warp;uniform vec4 hz[7],hr[7];uniform vec3 wp[48];
const vec3 L=vec3(.2126,.7152,.0722);
float lum(vec3 c){return dot(c,L);}
vec3 hsv(vec3 c){float a=max(c.r,max(c.g,c.b)),b=min(c.r,min(c.g,c.b)),d=a-b,h=0.;if(d>1e-5){if(a==c.r)h=mod((c.g-c.b)/d,6.);else if(a==c.g)h=(c.b-c.r)/d+2.;else h=(c.r-c.g)/d+4.;}return vec3(h/6.,a>1e-5?d/a:0.,a);}
vec3 turn(vec3 c,float a){float k=lum(c);float s1=sin(a),c1=cos(a);const mat3 A=mat3(.299,.596,.211,.587,-.274,-.523,.114,-.322,.312),B=mat3(1.,1.,1.,.956,-.272,-1.106,.621,-.647,1.703);vec3 y=A*c;y.yz=mat2(c1,s1,-s1,c1)*y.yz;c=B*y;return c+(k-lum(c));}
vec4 cur(float x,float row){return texture(cv,vec2((clamp(x,0.,1.)*255.+.5)/256.,(row+.5)/3.));}
float band(float x,float a,float b,float f){f=max(f,1e-4);return smoothstep(a-f,a,x+1e-5)*(1.-smoothstep(b,b+f,x-1e-5));}
float keyAt(vec3 c){c=clamp(c,0.,1.);vec3 h=hsv(c);float d=abs(fract(h.x-q1.x+.5)-.5),l=lum(c),k=band(h.y,q2.x,q2.y,q2.z)*band(l,q3.x,q3.y,q3.z);if(q1.y<.4999)k*=(1.-smoothstep(q1.y,q1.y+max(q1.z,1e-4),d))*smoothstep(.02,.07,h.y*h.z);return k;}
float windowAt(){
  vec2 k=vec2(u.x-.5,.5-u.y)-w1.xy;k.x*=asp;float a=w2.x;k=mat2(cos(a),-sin(a),sin(a),cos(a))*k;vec2 z=max(w1.zw*.5,vec2(.002));float f=w2.y;
  if(mode.y>=5)return texture(rt,u).r;
  if(mode.y==1)return 1.-smoothstep(1.-f,1.+f+.004,length(k/z)); if(mode.y==3)return smoothstep(-f*.5-.002,f*.5+.002,-k.y);
  if(mode.y==2){vec2 e=abs(k)-z;float d=length(max(e,0.))+min(max(e.x,e.y),0.),r=f*min(z.x,z.y)+.001;return 1.-smoothstep(-r,r,d);}
  vec2 g=k/z;if(pens<3)return 1.;float d=1e9,sg=1.;for(int i=0,j=pens-1;i<pens;j=i,i++){vec2 e=(pen[j]-pen[i])*z,w=k-pen[i]*z,b=w-e*clamp(dot(w,e)/max(dot(e,e),1e-9),0.,1.);d=min(d,dot(b,b));bvec3 cc=bvec3(k.y>=pen[i].y*z.y,k.y<pen[j].y*z.y,e.x*w.y>e.y*w.x);if(all(cc)||all(not(cc)))sg=-sg;}
  d=sg*sqrt(d);float r=f*min(z.x,z.y)+.001;return 1.-smoothstep(-r,r,d);
}
float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
${BLEND}
vec3 net(int i,int r){return r<1?vec3(0.):wp[i*4+min(r,4)-1];}
vec3 zones(vec3 c){vec3 x=pow(max(c,0.),vec3(2.2)),ex=vec3(0.);float e=log2(max(dot(x,L),1e-6)/.18),q=1.;for(int i=0;i<7;i++){float k=smoothstep(hr[i].x-hr[i].y,hr[i].x+hr[i].y,e),w=hr[i].w==0.?1.:hr[i].w<0.?1.-k:k;ex+=w*(hz[i].x+hz[i].yzw*3.);q*=mix(1.,hr[i].z,w);}x*=exp2(ex);float k=dot(x,L);return pow(max(k+(x-k)*q,0.),vec3(1./2.2));}
vec3 pulled(vec3 c){vec3 z=max(c,0.),h=hsv(z);float a=h.x*12.,r=min(h.y,1.)*4.,f=fract(a),g=fract(r);int i=int(floor(a))%12,j=(i+1)%12,k=int(floor(r));vec3 d=mix(mix(net(i,k),net(j,k),f),mix(net(i,k+1),net(j,k+1),f),g);if(dot(abs(d),vec3(1.))<1e-5)return c;
  vec2 p=vec2(cos(h.x*6.28318),sin(h.x*6.28318))*h.y+d.xy;float s=clamp(length(p),0.,1.),w=fract(atan(p.y,p.x+1e-7)/6.28318+1.),l=lum(z);vec3 n=h.z*mix(vec3(1.),clamp(abs(mod(w*6.+vec3(0.,4.,2.),6.)-3.)-1.,0.,1.),s);return (n+l-lum(n))*exp2(d.z*1.5);}
void main(){
  vec4 t=texture(s,u);vec3 a=t.rgb,c=a;
  if(fx.y>0.){vec3 z=c;float w=1.;for(int i=0;i<16;i++){float g=float(i)*2.39996,r=(1.+float(i)*.22);vec3 k=texture(s,u+vec2(cos(g),sin(g))*r*px*1.4).rgb,e=k-c;float m=exp(-dot(e,e)/(.0006+.02*fx.y*fx.y));z+=k*m;w+=m;}c=mix(c,z/w,min(1.,fx.y*2.));}
  if(blur>0.)c=texture(bl,u).rgb;
  if(fx.x>0.){vec3 n=(texture(s,u+vec2(px.x,0.)).rgb+texture(s,u-vec2(px.x,0.)).rgb+texture(s,u+vec2(0.,px.y)).rgb+texture(s,u-vec2(0.,px.y)).rgb)*.25;c+=(a-n)*fx.x*1.6;}
  if(p2.x!=0.){float n=0.;for(int i=0;i<16;i++){float g=float(i)*2.39996,r=.0022*float(i+1);n+=lum(texture(s,u+vec2(cos(g)/asp,sin(g))*r).rgb);}float l=lum(a);c+=(l-n/16.)*p2.x*1.5*(1.-pow(abs(l*2.-1.),3.));}
  if(hdr>0)c=zones(c);
  c*=vec3(1.+p1.x*.3,1.-p1.y*.22,1.-p1.x*.3); c=(c-p1.w)*p1.z+p1.w;
  c=c*(gain.x+gain.yzw)+(lift.x+lift.yzw)*(1.-c); c=sign(c)*pow(abs(c),exp2(-(gamma.x+gamma.yzw))); c+=offs.x+offs.yzw;
  float l=lum(c); if(p2.z!=0.)c+=p2.z*.35*(1.-smoothstep(0.,.55,l))*smoothstep(-.02,.12,l+.02); if(p2.w!=0.)c+=p2.w*.35*smoothstep(.45,1.,l);
  l=clamp(lum(c),0.,1.); float A=1.-smoothstep(split.x*.35,split.x*1.65,l),C=smoothstep(split.y-(1.-split.y)*.65,split.y+(1.-split.y)*.65,l),M=max(0.,1.-A-C); c+=(low.x+low.yzw)*A+(mid.x+mid.yzw)*M+(high.x+high.yzw)*C;
  c=mixer*c; if(p3.y!=0.)c=turn(c,p3.y);
  if(p2.y!=0.){vec3 h=hsv(clamp(c,0.,1.));float k=lum(c);c=k+(c-k)*max(0.,1.+p2.y*(p2.y>0.?1.6*(1.-h.y):1.));} {float k=lum(c);c=k+(c-k)*p3.x;}
  if(hasCurves.x>0.){c=clamp(c,0.,1.);c=vec3(cur(c.r,0.).a,cur(c.g,0.).a,cur(c.b,0.).a);c=vec3(cur(c.r,0.).r,cur(c.g,0.).g,cur(c.b,0.).b);}
  if(hasCurves.y>0.){vec3 z=clamp(c,0.,1.),h=hsv(z);float k=lum(z),w=smoothstep(0.,.12,h.y);vec4 e=cur(h.x,1.),g=cur(h.y,2.);float g3=cur(k,2.).b;float sm=mix(1.,e.g*2.,w)*g3*2.*g.r*2.;
    if(abs(e.r-.5)>.001)c=turn(c,(e.r-.5)*6.28318*w); k=lum(c);c=k+(c-k)*sm;c+=((e.b-.5)*w+(g.g-.5))*.8*max(k,.0);}
  if(warp>0)c=pulled(c);
  if(lutv.x>0.){vec3 z=clamp((c-lmin)/(lmax-lmin),0.,1.);c=mix(c,texture(lut,(z*(lutv.y-1.)+.5)/lutv.y).rgb,lutv.x);}
  if(fx.z>0.){vec3 g=max(texture(bl,u).rgb-.35,0.)*1.5;c=1.-(1.-clamp(c,0.,1.))*(1.-clamp(g*fx.z,0.,1.));}
  if(fx.w>0.){vec2 q=floor(u*vec2(asp,1.)*640.);float n=hash(q+fract(time*7.13)*311.)+hash(q*1.7+fract(time*3.7)*173.)-1.;c+=n*fx.w*.22*(1.-pow(abs(clamp(lum(c),0.,1.)*2.-1.),2.)*.7);}
  float k=1.;
  if(mode.x>0){k=keyAt(a);if(q1.w>0.){vec2 r=vec2(.012/asp,.012)*q1.w;for(int i=0;i<8;i++){float g=float(i)*.7854;k+=keyAt(texture(s,u+vec2(cos(g),sin(g))*r*(i%2==0?1.:.5)).rgb);}k/=9.;}if(mode.x>1)k=1.-k;}
  if(mode.y>0){float w=windowAt();k*=mode.w>0?1.-w:w;}
  if(inner>0){float w=texture(mk,u).r;k*=inner>2?0.:inner>1?1.-w:w;}
  if(peek==3){k*=t.a;o=vec4(clamp(a,0.,1.)*k,k);return;}
  if(peek==1){float g=lum(a)*.35+.25;o=vec4(mix(vec3(g),a,k)*t.a,t.a);return;} if(peek==2){o=vec4(vec3(k),1.);return;}
  if(wet==2){o=vec4(c,t.a*mix(1.,k,amount));if(last>0)o.rgb=clamp(o.rgb,0.,1.)*o.a;return;}
  bool far=wet>0||blur>0.;float al=far?mix(t.a,texture(bl,u).a,k*amount):t.a; o=vec4(mix(a,blend(a,c,mode.z),far&&t.a<.004?1.:k*amount),al); if(last>0)o.rgb=clamp(o.rgb,0.,1.)*al;
}`;
/** Puts one more branch on what a merge has so far. */
const JOIN = `#version 300 es
precision highp float;in vec2 u;out vec4 o;uniform sampler2D a,x,b,m;uniform int how,mix_,has,slot;uniform vec4 z;
const vec3 L=vec3(.2126,.7152,.0722);float lum(vec3 c){return dot(c,L);}
${BLEND}
void main(){vec4 A=texture(a,u),X=texture(x,u);float k=has>0?texture(m,u).r:1.,Z=k*X.a;
  if(how==0){vec4 D=texture(b,u);o=vec4(A.rgb+X.rgb-D.rgb,clamp(A.a+X.a-D.a,0.,1.));}else if(how==1){float N=Z+A.a*(1.-Z);o=vec4((mix(X.rgb,blend(A.rgb,X.rgb,mix_),A.a)*Z+A.rgb*A.a*(1.-Z))/max(N,1e-5),N);}else if(how==6){float N=mix(A.a,X.a,k);o=vec4(mix(A.rgb*A.a,X.rgb*X.a,k)/max(N,1e-5),N);}else if(how==7)o=vec4(vec3(clamp(lum(A.rgb),0.,1.)*A.a),1.);
  else if(how==8)o=vec4(vec3(A.a),1.);
  else if(how>=9&&how<=14){float f=how==9?1.:how==10?1.-A.a:how==11?A.a:how==12?A.a:1.-A.a,g=how==9?1.-X.a:how==10?1.:how==11?1.-X.a:how==14?1.-X.a:0.,N=X.a*f+A.a*g;o=vec4((X.rgb*X.a*f+A.rgb*A.a*g)/max(N,1e-5),N);}
  else if(how>=15&&how<=28){vec3 p=A.rgb,q=X.rgb,c=how==15?p+q:how==16?p-q:how==17?p*q:how==18?1.-(1.-p)*(1.-q):how==19?blend(p,q,3):how==20?soften(p,q):how==21?max(p,q):how==22?min(p,q):how==23?abs(p-q):how==24?p+q-2.*p*q:how==25?p/max(q,1e-3):how==26?p/max(1.-q,1e-3):how==27?1.-(1.-p)/max(q,1e-3):(p+q)*.5;float N=A.a+X.a-A.a*X.a;o=vec4((c*A.a*X.a+q*X.a*(1.-A.a)+p*A.a*(1.-X.a))/max(N,1e-5),N);}
  else if(how==29)o=vec4(A.rgb,A.a*X.a);else if(how==30)o=vec4(A.rgb,A.a*(1.-X.a));else if(how==31)o=vec4(A.rgb,A.a*clamp(lum(X.rgb),0.,1.)*X.a);else if(how==32)o=vec4(A.rgb,X.a);else if(how==33)o=vec4(A.rgb,A.a*(z.w>0.?1.-k:k));
  else if(how==34)o=vec4(A.rgb,A.a*smoothstep(z.x,z.x+z.y+.003,distance(A.rgb,X.rgb)));
  else if(how==35){vec2 c=1.-abs(1.-mod(u+(X.rg-.5)*z.xy*X.a,2.));o=texture(a,c);}
  else if(how==2)o=vec4(slot==0?X.r:A.r,slot==1?X.g:A.g,slot==2?X.b:A.b,A.a);
  else{float p=A.r,q=X.r,r=how==3?max(p,q):how==4?p*q:p*(1.-q);o=vec4(vec3(r),1.);}}`;
type How = Join | 'fade' | 'light' | 'alpha';
const JOINS: How[] = ['parallel', 'layers', 'channels', 'add', 'cross', 'take', 'fade', 'light', 'alpha', 'over', 'under', 'atop', 'in', 'outof', 'xor', 'plus', 'minus', 'times', 'screen', 'overlay', 'softly', 'lighten', 'darken', 'differ', 'exclude', 'divide', 'dodge', 'burn', 'mean', 'matte', 'stencil', 'lumamatte', 'copyalpha', 'hold', 'diffkey', 'displace'];
/** A picture or a mask on the graphics card, in one of the reused textures or somewhere fixed. */
type Pic = { t: WebGLTexture; slot: number };
type Tex = { t: WebGLTexture; f: WebGLFramebuffer; w: number; h: number };
type Prog = { p: WebGLProgram; said?: string; at: Map<string, WebGLUniformLocation | null> };
const flat = (id: CurveId, p?: [number, number][]) => { const r = restOf(id); return !p || (p.length === r.length && p.every((x, i) => x[0] === r[i][0] && x[1] === r[i][1])); };
export const PENS = 16;
/** Megabytes for results that are kept. Phones have less to spare. */
const MANY = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches ? 120 : 380;
const clampTo = (v: number, most: number) => Math.max(0, Math.min(most, v));
const MODES = ['normal', 'multiply', 'screen', 'overlay', 'soft', 'add', 'colour', 'light'], SHAPES = ['', 'circle', 'box', 'fade', 'pen', 'roto', 'magic'];
/** Whether a node changes anything at all. */
/** A mask nobody has drawn yet leaves the whole picture in. */
const unmade = (n: ColourNode) => (n.window === 'roto' && !n.roto?.length) || (n.window === 'pen' && (n.pen?.length ?? 0) < 3) || (n.window === 'magic' && !n.magic);
export const works = (n: ColourNode) => !n.off && !n.kind && (!!n.fx || Object.keys(n.v).some((k) => !/^(q|w)\.|^(mix|lut)$/.test(k)) || !!n.lut || !!n.blend && n.blend !== 'normal' || Object.entries(n.curves ?? {}).some(([id, p]) => !flat(id as CurveId, p)));

/** Whether parts of the picture may be see-through after these nodes. */
export const seeThrough = (l?: ColourNode[]) => !!l?.some((n) => n.alpha || n.kind === 'source' || n.kind === 'shade' || (n.kind === 'merge' && !['parallel', 'layers', 'channels'].includes(n.how ?? 'parallel')) || (!n.off && effectOf(n.fx)?.clear));

/** Whether these nodes do anything to a picture. */
export const active = (l?: ColourNode[]) => !!l?.some((n) => works(n) || n.kind === 'source' || n.kind === 'shade' || n.alpha || (n.kind === 'merge' && n.how !== 'parallel' && !n.off));

/** Counts how often a canvas was drawn, so that an unchanged one is not sent to the graphics card again. */
/** Pictures that have more bits than what they show. */
/** Pictures that are on the graphics card already, in the context of one of these. The canvas only stands for them, so whoever is somewhere else has it read. */
const within = new WeakMap<object, { g: WebGL2RenderingContext; t: WebGLTexture; read: () => HTMLCanvasElement }>();
const deeps = new WeakMap<object, Deep>(); export const deepen = (src: object, d: Deep) => deeps.set(src, d);
const drawn = new WeakMap<object, number>(); export const touched = (c: HTMLCanvasElement) => drawn.set(c, (drawn.get(c) ?? 0) + 1);

/** Short names for things and lists of things, so that two states of a graph can be compared at once. */
let count = 0; const tags = new WeakMap<object, number>(), words = new Map<string, number>(); const tag = (x?: object) => { if (!x) return 0; let n = tags.get(x); if (!n) tags.set(x, (n = ++count)); return n; }, word = (s: string) => { let n = words.get(s); if (!n) { if (words.size > 6000) words.clear(); words.set(s, (n = ++count)); } return n; };
/** How often a video element has jumped to another place. */
const jumps = new WeakMap<object, number>();
/** What a picture shows right now. A running video is new every time. */
const stateOf = (src: TexImageSource, exact?: boolean): number => {
  const come = arrived.get(src); if (come !== undefined && !exact) return word(`f${tag(src)}#${come}`);
  if (src instanceof HTMLVideoElement) { if (!jumps.has(src)) { jumps.set(src, 0); for (const e of ['seeked', 'loadeddata', 'pause']) src.addEventListener(e, () => jumps.set(src, jumps.get(src)! + 1)); } return exact || !src.paused || src.seeking ? ++count : word(`v${tag(src)}@${src.currentTime}#${jumps.get(src)}`); }
  if (src instanceof HTMLCanvasElement) { const n = drawn.get(src); return n === undefined ? ++count : word(`c${tag(src)}#${n}`); } return word(`i${tag(src)}`);
};
/** Results that are kept: what a node made, and its mask. */
interface Kept { pic: Pic; mask: Pic | null | undefined; own: Tex[]; at: number; size: number }

/** What is wrong with the code in Script nodes, by node. Empty when it works. */
export const scripts = new Map<string, string>(); /** Programs with somebody's own code that made the graphics card give up. They do not run again. */ const tooMuch = new Set<string>(); const faults = new WeakMap<Built, string>();

/** Whether a fire takes pictures or curves from here. */
const takes = (f: NonNullable<Group['fire']>) => f.pics.length > 0 || !!f.skin?.built.pics.length;

export class Grader {
  readonly canvas = document.createElement('canvas'); readonly ok: boolean;
  private g!: WebGL2RenderingContext; private main!: Prog; private smear!: Prog; private join!: Prog; private src!: Tex; private pool: Tex[] = []; private soft = new Map<string, Tex>(); private kept = new Map<number, Kept>(); private keptSize = 0; private seen = new Map<string, number>(); private turnNo = 0; private held = 0; private shown = ''; private rasters = new Map<number, WebGLTexture>(); private fine = false; private luts = new Map<Lut, WebGLTexture>(); private curves = new WeakMap<object, WebGLTexture>(); private none!: WebGLTexture; private blank!: WebGLTexture; private lost = false;
  constructor() { this.ok = this.open(); this.canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.lost = true; if (this.risky && performance.now() - this.riskyAt < 10_000) tooMuch.add(this.risky); }); this.canvas.addEventListener('webglcontextrestored', () => { this.pool = []; this.soft.clear(); this.kept.clear(); this.keptSize = 0; this.held = 0; this.shown = ''; this.rasters.clear(); this.flatTex = undefined; this.fx.clear(); this.shades.clear(); this.copier = this.other = undefined; this.luts.clear(); this.curves = new WeakMap(); this.lost = !this.open(); if (!this.lost) this.back?.(); }); }
  /** Told when the graphics card is there again: a picture that stands still has to be drawn anew. */ back?: () => void;
  /** Room for somebody else in this graphics context, who hands over textures instead of canvases. */
  get host() { return this.ok && !this.lost ? { canvas: this.canvas, g: this.g, hand: (c: HTMLCanvasElement, t: WebGLTexture, read: () => HTMLCanvasElement) => { within.set(c, { g: this.g, t, read }); } } : undefined; }
  private fx = new Map<string, Prog | null>(); private rough = false; /** Every picture has to be read again: an export goes frame by frame. */ exact = false; /** Gives the picture of another file, or of a fire as large as it is wanted. */ feed?: (n: ColourNode, how?: { w: number; h: number; picture?: Shot; looks?: Shot[]; behind?: Shot; prints?: (Shot | undefined)[] }) => TexImageSource | undefined;
  private make(f: string, quiet = false): Prog { const g = this.g, p = g.createProgram(); let said = ''; for (const [k, t] of [[g.VERTEX_SHADER, V], [g.FRAGMENT_SHADER, f]] as const) { const s = g.createShader(k)!; g.shaderSource(s, t); g.compileShader(s); if (!g.getShaderParameter(s, g.COMPILE_STATUS) && !g.isContextLost()) { said += g.getShaderInfoLog(s) ?? ''; if (!quiet) console.error(said); } g.attachShader(p, s); } g.bindAttribLocation(p, 0, 'p'); g.linkProgram(p); return { p, at: new Map(), said }; }
  private shades = new Map<string, Prog | null>(); /** The program with somebody's own code that was drawn last, and when. */ private risky = ''; private riskyAt = 0;
  /** The program of shader nodes. One that does not compile gives nothing, and says why. */
  private shader(b: Built) { if (tooMuch.has(b.code)) { faults.set(b, 'This was too much for the graphics card, so it was stopped. Change the code to try again.'); return null; } let p = this.shades.get(b.code); if (p === undefined) { const g = this.g; p = this.make(b.code, b.scripts > 0); if (!g.getProgramParameter(p.p, g.LINK_STATUS)) { faults.set(b, p.said ?? ''); g.deleteProgram(p.p); p = null; } this.shades.set(b.code, p); if (this.shades.size > 60) { const [k, old] = this.shades.entries().next().value!; this.shades.delete(k); if (old) g.deleteProgram(old.p); } } else { this.shades.delete(b.code); this.shades.set(b.code, p); } return p; }
  private shade(s: Group, pic: (id: string) => WebGLTexture, to: Tex, w: number, h: number, time: number) {
    const g = this.g; let b = s.built, p = this.shader(b); s.nodes.forEach((n) => { if (n.op === 'script') scripts.set(n.id, p ? '' : faults.get(b) ?? ''); }); if (!p && b.scripts) { b = s.plain(); p = this.shader(b); } if (p && b.scripts && b === s.built) { this.risky = b.code; this.riskyAt = performance.now(); }
    g.bindFramebuffer(g.FRAMEBUFFER, to.f); g.viewport(0, 0, w, h); if (!p) { g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT); return; } const at = this.use(p), set = (i: number, name: string, t: WebGLTexture) => { g.activeTexture(g.TEXTURE0 + i); g.bindTexture(g.TEXTURE_2D, t); g.uniform1i(at(name), i); };
    b.pics.forEach((x, i) => set(i, 'ref' in x && x.ref === IN ? 'uIN' : `uT${i}`, 'curve' in x ? this.curvesOf(s.nodes[x.curve]) : pic(x.ref === IN ? s.base ?? IN : x.ref))); set(b.pics.length, 'uNO', this.blank); g.uniform4f(at('W'), w, h, time, 1); g.uniform4fv(at('U'), valuesOf({ nodes: s.nodes, built: b })); const small = (on: boolean) => b.pics.forEach((x, i) => { if (!('small' in x) || !x.small) return; const t = pic(x.ref === IN ? s.base ?? IN : x.ref), film = t === this.src.t; g.activeTexture(g.TEXTURE0 + i); if (on && !(film && this.mips)) { g.generateMipmap(g.TEXTURE_2D); if (film) this.mips = true; } g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, on || (film && this.rough) ? g.LINEAR_MIPMAP_LINEAR : g.LINEAR); }); small(true); g.drawArrays(g.TRIANGLE_STRIP, 0, 4); small(false); g.activeTexture(g.TEXTURE0);
  }
  private effect(e: Effect) { let p = this.fx.get(e.id); if (p === undefined) { p = this.make(program(e)); if (!this.g.getProgramParameter(p.p, this.g.LINK_STATUS)) p = null; this.fx.set(e.id, p); } return p; }
  private open() {
    const g = this.canvas.getContext('webgl2', { premultipliedAlpha: true, preserveDrawingBuffer: true }); if (!g) return false; this.g = g; this.fine = !!(g.getExtension('EXT_color_buffer_float') || g.getExtension('EXT_color_buffer_half_float')); g.getExtension('OES_texture_float_linear');
    this.main = this.make(F); this.smear = this.make(SMEAR); this.join = this.make(JOIN); if (!g.getProgramParameter(this.main.p, g.LINK_STATUS) || !g.getProgramParameter(this.smear.p, g.LINK_STATUS) || !g.getProgramParameter(this.join.p, g.LINK_STATUS)) return false;
    g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), g.STATIC_DRAW); g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0);
    this.src = { t: this.tex(g.TEXTURE_2D), f: g.createFramebuffer()!, w: 0, h: 0 }; this.none = this.tex(g.TEXTURE_3D); g.texImage3D(g.TEXTURE_3D, 0, g.RGBA8, 1, 1, 1, 0, g.RGBA, g.UNSIGNED_BYTE, new Uint8Array(4)); this.blank = this.bake({}); return true;
  }
  private tex(kind: number) { const g = this.g, t = g.createTexture()!; g.bindTexture(kind, t); for (const k of [g.TEXTURE_WRAP_S, g.TEXTURE_WRAP_T, g.TEXTURE_WRAP_R]) if (kind === g.TEXTURE_3D || k !== g.TEXTURE_WRAP_R) g.texParameteri(kind, k, g.CLAMP_TO_EDGE); g.texParameteri(kind, g.TEXTURE_MIN_FILTER, g.LINEAR); g.texParameteri(kind, g.TEXTURE_MAG_FILTER, g.LINEAR); return t; }
  private room(list: Tex[], i: number, w: number, h: number) {
    const g = this.g; let x = list[i]; if (!x) list[i] = x = { t: this.tex(g.TEXTURE_2D), f: g.createFramebuffer()!, w: 0, h: 0 }; if (x.w === w && x.h === h) return x; x.w = w; x.h = h; g.bindTexture(g.TEXTURE_2D, x.t);
    if (this.fine) g.texImage2D(g.TEXTURE_2D, 0, g.RGBA16F, w, h, 0, g.RGBA, g.HALF_FLOAT, null); else g.texImage2D(g.TEXTURE_2D, 0, g.RGBA8, w, h, 0, g.RGBA, g.UNSIGNED_BYTE, null);
    g.bindFramebuffer(g.FRAMEBUFFER, x.f); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, x.t, 0);
    if (this.fine && g.checkFramebufferStatus(g.FRAMEBUFFER) !== g.FRAMEBUFFER_COMPLETE) { this.fine = false; x.w = 0; return this.room(list, i, w, h); } return x;
  }
  /** Room for steps on the way, one for each size. */
  private side(k: number, w: number, h: number) { const id = `${k}/${w}x${h}`; let x = this.soft.get(id); this.soft.delete(id); if (!x) { const l: Tex[] = []; x = this.room(l, 0, w, h); if (this.soft.size > 15) { const [old, t] = this.soft.entries().next().value!; this.soft.delete(old); this.g.deleteTexture(t.t); this.g.deleteFramebuffer(t.f); } } this.soft.set(id, x); return x; }
  /** The mask of drawn shapes, or one that was worked out for this moment, as a texture. */
  private raster(n: ColourNode, w: number, h: number) {
    const g = this.g, m = n.window === 'magic' ? n.matte : undefined; if (n.window === 'magic' && !m) return this.blank; const id = word(m ? `m${tag(m.d)}` : `r${tag(n.roto)}|${JSON.stringify(Object.entries(n.v).filter(([k]) => /^[rw]\./.test(k)))}|${w}x${h}`); let t = this.rasters.get(id); if (t) { this.rasters.delete(id); this.rasters.set(id, t); return t; }
    g.activeTexture(g.TEXTURE5); t = this.tex(g.TEXTURE_2D); g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, true); if (m) { g.pixelStorei(g.UNPACK_ALIGNMENT, 1); g.texImage2D(g.TEXTURE_2D, 0, g.R8, m.w, m.h, 0, g.RED, g.UNSIGNED_BYTE, m.d); g.pixelStorei(g.UNPACK_ALIGNMENT, 4); } else g.texImage2D(g.TEXTURE_2D, 0, g.RGBA8, g.RGBA, g.UNSIGNED_BYTE, rotoMask(n, w / h, h));
    this.rasters.set(id, t); if (this.rasters.size > 14) { const [old, x] = this.rasters.entries().next().value!; this.rasters.delete(old); g.deleteTexture(x); } return t;
  }
  private bake(c: NonNullable<ColourNode['curves']>) {
    const g = this.g, t = this.tex(g.TEXTURE_2D); g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, false); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA16F, 256, 3, 0, g.RGBA, g.FLOAT, this.table(c)); return t;
  }
  private tables = new WeakMap<object, Shot>(); private flat: Shot = { w: 256, h: 3, d: this.table({}) };
  /** The curves of a node for a program that runs somewhere else. */
  private tableOf(c?: ColourNode['curves']): Shot { if (!c) return this.flat; let t = this.tables.get(c); if (!t) this.tables.set(c, (t = { w: 256, h: 3, d: this.table(c) })); return t; }
  private table(c: NonNullable<ColourNode['curves']>) {
    const d = new Float32Array(256 * 3 * 4), rows: (CurveId | null)[][] = [['r', 'g', 'b', 'y'], ['hh', 'hs', 'hl', null], ['ss', 'sl', 'ls', null]];
    rows.forEach((row, y) => row.forEach((id, k) => { const f = id ? smooth(c[id]?.length ? c[id]! : restOf(id), ROUND.includes(id)) : () => 0.5; for (let x = 0; x < 256; x++) d[(y * 256 + x) * 4 + k] = Math.min(1, Math.max(0, f(x / 255))); }));
    return d;
  }
  private curvesOf(n: ColourNode) { if (!n.curves) return this.blank; let t = this.curves.get(n.curves); if (!t) { t = this.bake(n.curves); this.curves.set(n.curves, t); this.made.push([n.curves, t]); if (this.made.length > 60) { const [k, old] = this.made.shift()!; this.curves.delete(k); this.g.deleteTexture(old); } } return t; }
  private made: [object, WebGLTexture][] = [];
  private lutOf(l: Lut) { const g = this.g; let t = this.luts.get(l); if (!t) { if (this.luts.size > 11) { const [k, old] = this.luts.entries().next().value!; g.deleteTexture(old); this.luts.delete(k); } t = this.tex(g.TEXTURE_3D); const d = new Float32Array(l.size ** 3 * 4); for (let i = 0; i < l.size ** 3; i++) { d[i * 4] = l.data[i * 3]; d[i * 4 + 1] = l.data[i * 3 + 1]; d[i * 4 + 2] = l.data[i * 3 + 2]; d[i * 4 + 3] = 1; } g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, false); g.texImage3D(g.TEXTURE_3D, 0, g.RGBA16F, l.size, l.size, l.size, 0, g.RGBA, g.FLOAT, d); this.luts.set(l, t); } return t; }

  /** Runs the nodes over a picture and leaves the result in `canvas`. `peek` shows what one node picks out instead of what it does. */
  run(src: TexImageSource, w: number, h: number, nodes: ColourNode[], time = 0, peek?: { id: string; how: 1 | 2 }): HTMLCanvasElement | null {
    if (!this.ok || this.lost || w < 1 || h < 1) return null; const g = this.g, c = this.canvas; w = Math.round(w); h = Math.round(h); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; this.shown = ''; }
    const state = stateOf(src, this.exact), size = 'videoWidth' in src ? src.videoWidth : 'naturalWidth' in src ? src.naturalWidth : (src as HTMLCanvasElement).width;
    if (this.held !== state) { this.held = 0; g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, this.src.t); g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, true); try { this.send(src); } catch { return null; } this.held = state; this.mips = false; }
    const big = Math.max(size / w, 1) > 1.4; this.rough = big; g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, this.src.t); if (big && !this.mips) { g.generateMipmap(g.TEXTURE_2D); this.mips = true; } g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, big ? g.LINEAR_MIPMAP_LINEAR : g.LINEAR); // a large picture made small without jagged edges
    this.graph(nodes, w, h, time, word(`in${state}/${w}x${h}`), peek); return c;
  }
  private send(src: TexImageSource) { const g = this.g, own = within.get(src); if (own) { src = own.read(); g.activeTexture(g.TEXTURE0); } const d = deeps.get(src); if (!d || !this.fine) { g.texImage2D(g.TEXTURE_2D, 0, g.RGBA8, g.RGBA, g.UNSIGNED_BYTE, src); return; } g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, false); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA16F, d.w, d.h, 0, g.RGBA, g.HALF_FLOAT, d.data); }
  /** Works through the wires. A texture is used again as soon as nothing needs what is in it. */
  private mips = false;
  /** Everything a node's result depends on, as one number. */
  private stamp(n: ColourNode, of: (id: string) => number, time: number, src?: TexImageSource) {
    if (n.group?.fire) return takes(n.group.fire) ? ++count : word(`fire${src ? stateOf(src, this.exact) : 0}`);
    if (n.group) { const s = n.group, live = s.built.moves || s.nodes.some(shadeMoves); return word(['shade', tag(s.built), [...valuesOf(s)].map((x) => +x.toFixed(5)).join(), s.built.pics.map((p) => ('curve' in p ? tag(s.nodes[p.curve].curves) : 0)).join(), n.from?.map(of).join('+'), n.alpha ? 1 : 0, live ? time : ''].join('|')); }
    const e = effectOf(n.fx), v = JSON.stringify(n.v), moves = (n.v.grain ?? 0) > 0 || (!!e?.moves && !n.off);
    return word([n.kind, n.how, n.fx, n.off ? 1 : 0, n.blend, n.key ? 1 : 0, n.keyOut ? 1 : 0, n.window, n.windowOut ? 1 : 0, n.maskOut ? 1 : 0, v, tag(n.curves), tag(n.lut), tag(n.pen), tag(n.roto), tag(n.matte?.d), n.from?.map(of).join('+'), n.mask ? of(n.mask) : '', moves ? time : '', n.kind === 'source' ? (src ? stateOf(src, this.exact) : 0) : ''].join('|'));
  }
  /** Keeps a result for the next time, as long as there is room. Two times the same means that it will probably be the same again. */
  private keep(id: string, stamp: number, pic: Pic, mask: Pic | null | undefined, mine: Pic[], refs: number[], w: number, h: number) {
    const same = this.seen.get(id) === stamp; this.seen.set(id, stamp); if (this.seen.size > 500) this.seen.clear(); if (!same || this.exact || !mine.includes(pic) || (mask && !mine.includes(mask))) return; const size = w * h * (this.fine ? 8 : 4) * (mask ? 2 : 1), most = MANY * 1024 * 1024; if (size > most / 2) return;
    const own = [pic, ...(mask ? [mask] : [])].map((p) => { const x = this.pool[p.slot]; refs[p.slot] = 0; delete this.pool[p.slot]; p.slot = -1; return x; }); this.kept.set(stamp, { pic, mask, own, at: this.turnNo, size }); this.keptSize += size;
    if (this.keptSize > most) for (const [k, x] of [...this.kept].sort((a, b) => a[1].at - b[1].at)) { if (this.keptSize <= most || x.at === this.turnNo) break; this.kept.delete(k); this.keptSize -= x.size; x.own.forEach((t) => { this.g.deleteTexture(t.t); this.g.deleteFramebuffer(t.f); }); }
  }
  private graph(all: ColourNode[], w: number, h: number, time: number, root0: number, peek?: { id: string; how: 1 | 2 }) {
    let l = firm(all); const eye = peek && l.some((n) => n.id === peek.id.split(':')[0]) ? peek.id : undefined, o = l.find((n) => n.out), a = peek ? undefined : l.find((n) => n.alpha); let end = eye ?? (o && ref(o)), cutId = a && ref(a, true);
    if (end && l.some((n) => n.kind === 'shade')) { const c = collapse(eye ? l : upTo(l, end, cutId), end, cutId, !!eye); l = c.list; end = c.end; cutId = c.cut; }
    const cut = cutId ? l.find((n) => n.id === cutId) : undefined, whole = end ? upTo(l, end, cut?.id) : [], uses = new Map<string, number>(), masked = new Set<string>(), base = new Map<string, string>();
    const want = (id: string) => uses.set(id, (uses.get(id) ?? 0) + 1), srcs = new Map<string, TexImageSource | undefined>(), stamps = new Map<string, number>([[IN, root0]]), of = (id: string) => stamps.get(id) ?? 0; this.turnNo++;
    for (const n of whole) { n.from.forEach((id) => { if (n.kind === 'masks' || (n.kind === 'shade' && whole.some((m) => m.id === id && m.kind === 'masks')) || (n.kind === 'merge' && (n.how === 'layers' || n.how === 'hold'))) masked.add(id); }); if (n.mask) masked.add(n.mask); if (n.kind === 'merge' && (n.how ?? 'parallel') === 'parallel') base.set(n.id, sourceOf(whole, n)); if (n.kind === 'source' && !n.off) srcs.set(n.id, this.feed?.(n)); if (n.group?.fire && !takes(n.group.fire)) srcs.set(n.id, this.feed?.(n, { w, h })); stamps.set(n.id, this.stamp(n, of, time, srcs.get(n.id))); }
    const state = `${end ? of(end) : root0}/${cut ? `${of(cut.id)}${cut.alphaOut}` : ''}/${peek?.how}/${w}`; if (state === this.shown) return; this.shown = state;
    // Only what changed is worked out again: a kept result also spares everything before it.
    const live = new Set<string>(), found = new Map<string, Kept>(), visit = (id: string) => { if (id === IN || live.has(id) || found.has(id)) return; const n = whole.find((x) => x.id === id); if (!n) return; const k = id === end && !cut ? undefined : this.kept.get(of(id)); if (k && (!masked.has(id) || k.mask !== undefined)) { k.at = this.turnNo; found.set(id, k); return; } live.add(id); n.from.forEach(visit); if (n.mask) visit(n.mask); if (base.has(id)) visit(base.get(id)!); };
    if (end) visit(end); if (cut) visit(cut.id); const list = whole.filter((n) => live.has(n.id)); for (const n of list) { n.from.forEach(want); if (n.mask) want(n.mask); if (base.has(n.id)) want(base.get(n.id)!); }
    if (cut && end) { want(end); masked.add(cut.id); want(cut.id); }
    const g = this.g, refs: number[] = [], pics = new Map<string, Pic>([[IN, { t: this.src.t, slot: -1 }]]), masks = new Map<string, Pic | null>(); found.forEach((k, id) => { pics.set(id, k.pic); if (k.mask !== undefined) masks.set(id, k.mask); });
    const take = (): [Tex, Pic] => { let i = this.pool.findIndex((x, k) => x && !(refs[k] > 0) && x.w === w && x.h === h); if (i < 0) { i = 0; while (refs[i] > 0 || (this.pool[i] && this.pool.length < 16)) i++; } refs[i] = 1; const x = this.room(this.pool, i, w, h); return [x, { t: x.t, slot: i }]; }, hold = (p: Pic | null | undefined, k: number) => { if (p && p.slot >= 0) refs[p.slot] += k; };
    const plain: ColourNode = { id: '', v: {} }, done = (n: ColourNode, pic: Pic, mask: Pic | null | undefined) => { const k = uses.get(n.id) ?? 0; hold(pic, k); pics.set(n.id, pic); if (mask !== undefined) { hold(mask, k); masks.set(n.id, mask); } };
    const root = pics.get(IN)!; if (!whole.length) { this.node(plain, root.t, null, w, h, time, 0, null); return; }
    for (const n of list) {
      const last = n.id === end && !cut, look = last && peek ? peek.how : 0, inner = n.mask ? masks.get(n.mask) ?? null : null; let pic = pics.get(n.from[0] ?? IN) ?? root, mask: Pic | null | undefined; const mine: Pic[] = [];
      if (n.kind === 'source' || n.kind === 'shade') {
        const [to, p] = take(); mine.push(p); const fire = n.group?.fire, seen = (id: string) => (masks.get(id) && whole.some((m) => m.id === id && m.kind === 'masks') ? masks.get(id)! : pics.get(id) ?? root).t, { shape, skin, behind, prints } = fire ?? {}, src = fire && takes(fire) ? this.feed?.(n, { w, h, picture: shape ? this.caught(n.id, seen(shape), of(shape), fire.by, w, h) : undefined, behind: behind ? this.caught(`${n.id}/b`, seen(behind), of(behind), -2, w, h) : undefined, prints: prints?.map((r, i) => (r ? this.caught(`${n.id}/p${i}`, seen(r), of(r), -2, w, h) : undefined)), looks: skin?.built.pics.map((x, i) => { if ('curve' in x) return this.tableOf(skin.nodes[x.curve].curves); const id = x.ref === IN ? skin.base ?? IN : x.ref; return this.caught(`${n.id}/${i}`, seen(id), of(id), -1, w, h); }) }) : srcs.get(n.id); if (n.group && !fire) this.shade(n.group, seen, to, w, h, time); else if (src) this.bring(src, to, w, h, fire ? 2 : Math.round(nodeValue(n, 's.fit'))); else { g.bindFramebuffer(g.FRAMEBUFFER, to.f); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT); } pic = p;
        if (masked.has(n.id)) { const [on, q] = take(); mine.push(q); this.merge(p.t, p.t, p.t, null, 'light', 1, 'normal', on, w, h); mask = q; }
        if (last) { this.node({ ...plain, mask: look ? 'x' : undefined }, p.t, null, w, h, time, look, look ? mask ?? null : null); return; }
      } else if (!n.kind) {
        const picks = !!(n.key || n.window || inner || (n.mask && n.maskOut)), byAlpha = !picks && !n.off && !!effectOf(n.fx)?.clear; if (masked.has(n.id) && !last) { mask = null; if (picks) { const [to, p] = take(); this.node(n, pic.t, to, w, h, time, 2, inner); mine.push(p); mask = p; } }
        if (last) { this.node(n.off && !look ? plain : n, pic.t, null, w, h, time, look, inner); return; }
        if (works(n)) { const [to, p] = take(); this.node(n, pic.t, to, w, h, time, 0, inner); mine.push(p); pic = p; if (byAlpha && masked.has(n.id)) { const [on, q] = take(); mine.push(q); this.merge(p.t, p.t, p.t, null, 'alpha', 1, 'normal', on, w, h); mask = q; } }
      } else {
        const only = n.kind === 'masks', how = only ? (['add', 'cross', 'take'].includes(n.how ?? '') ? n.how! : 'add') : n.how ?? 'parallel', from = only ? n.from.map((id) => masks.get(id) ?? null) : n.from.map((id) => pics.get(id) ?? root), b = pics.get(base.get(n.id) ?? IN) ?? root;
        const white = (): Pic => { const [to, p] = take(); mine.push(p); this.node(plain, root.t, to, w, h, time, 2, null); return p; }; let sum: Pic | null = only ? (from.length ? from[0] ?? white() : null) : how === 'parallel' ? b : (from[0] as Pic) ?? root;
        const pick = clampTo(how === 'switch' ? Math.round(nodeValue(n, 'm.pick')) - 1 : how === 'dissolve' ? Math.floor(nodeValue(n, 'm.at')) - 1 : 0, from.length - 1); if (how === 'switch' || how === 'dissolve') { sum = (from[pick] as Pic) ?? root; const k = nodeValue(n, 'm.at') - 1 - pick; if (how === 'dissolve' && k > 0 && from[pick + 1] && !n.off) { const [to, p] = take(); mine.push(p); this.fade(sum.t, from[pick + 1]!.t, k, to, w, h); sum = p; } }
        else if (!n.off) (how === 'parallel' ? from : from.slice(1)).forEach((x, i) => { if (how === 'channels' && i > 1) return; const [to, p] = take(); mine.push(p); const m = how === 'hold' || (how === 'layers' && !['source', 'shade'].includes(whole.find((q) => q.id === n.from[i + 1])?.kind ?? '')) ? masks.get(n.from[i + 1]) ?? null : null; this.merge(sum!.t, (x ?? white()).t, b.t, m, how, i + 1, n.blend, to, w, h, how === 'diffkey' ? [nodeValue(n, 'm.near'), nodeValue(n, 'm.soft'), 0, 0] : how === 'displace' ? [nodeValue(n, 'm.x'), nodeValue(n, 'm.y'), 0, 0] : how === 'hold' && n.maskOut ? [0, 0, 0, 1] : undefined); if (mine.includes(sum!)) { hold(sum, -1); mine.splice(mine.indexOf(sum!), 1); } sum = p; });
        if (only) { mask = sum; pic = root; } else { const amount = nodeValue(n, 'mix'); if (amount < 1 && !n.off && sum !== b) { const [to, p] = take(); mine.push(p); this.fade((how === 'parallel' ? b : (from[0] as Pic) ?? root).t, sum!.t, amount, to, w, h); pic = p; } else pic = sum ?? root; if (n.mask && !inner && n.maskOut && !n.off && how !== 'hold') pic = (how === 'parallel' ? b : (from[0] as Pic)) ?? root; else if (inner && !n.off && how !== 'hold') { const [to, p] = take(); mine.push(p); const under = ((how === 'parallel' ? b : (from[0] as Pic)) ?? root).t; this.merge(n.maskOut ? pic.t : under, n.maskOut ? under : pic.t, under, inner, 'fade', 1, 'normal', to, w, h); pic = p; } if (masked.has(n.id)) { const [to, p] = take(); mine.push(p); this.merge(pic.t, pic.t, pic.t, null, 'alpha', 1, 'normal', to, w, h); mask = p; } }
        if (last) { this.node({ ...plain, mask: only ? 'x' : undefined }, pic.t, null, w, h, time, look, only ? mask ?? null : null); return; }
      }
      if (n.id !== end || cut) this.keep(n.id, of(n.id), pic, mask, mine, refs, w, h); done(n, pic, mask); mine.forEach((p) => hold(p, -1)); [...n.from, ...(n.mask ? [n.mask] : []), ...(base.has(n.id) ? [base.get(n.id)!] : [])].forEach((id) => { hold(pics.get(id), -1); hold(masks.get(id), -1); });
    }
    if (cut && end) this.node({ ...plain, mask: 'x', maskOut: cut.alphaOut }, (pics.get(end) ?? root).t, null, w, h, time, 3, masks.get(cut.id) ?? null);
  }
  private merge(a: WebGLTexture, x: WebGLTexture, b: WebGLTexture, m: Pic | null, how: How, slot: number, blend: ColourNode['blend'], to: Tex, w: number, h: number, more: number[] = [0, 0, 0, 0]) {
    const g = this.g, at = this.use(this.join); g.bindFramebuffer(g.FRAMEBUFFER, to.f); g.viewport(0, 0, w, h); [a, x, b, m?.t ?? this.blank].forEach((t, i) => { g.activeTexture(g.TEXTURE0 + i); g.bindTexture(g.TEXTURE_2D, t); }); (['a', 'x', 'b', 'm'] as const).forEach((q, i) => g.uniform1i(at(q), i));
    g.uniform1i(at('how'), Math.max(0, JOINS.indexOf(how))); g.uniform4fv(at('z'), more); g.uniform1i(at('mix_'), Math.max(0, MODES.indexOf(blend ?? 'normal'))); g.uniform1i(at('has'), m ? 1 : 0); g.uniform1i(at('slot'), slot); g.drawArrays(g.TRIANGLE_STRIP, 0, 4);
  }
  private fade(a: WebGLTexture, x: WebGLTexture, k: number, to: Tex, w: number, h: number) { const g = this.g; this.merge(a, x, a, { t: this.level(k), slot: -1 }, 'fade', 1, 'normal', to, w, h); g.activeTexture(g.TEXTURE0); }
  /** A small copy of a picture that a fire is made of or coloured with, read back because fires burn in a graphics context of their own. How much is there goes into its alpha. */
  private catches = new Map<string, { stamp: string; shot: Shot }>();
  private caught(id: string, from: WebGLTexture, state: number, by: number, w: number, h: number): Shot {
    const k = Math.min(1, (by < -1 ? 1024 : by < 0 ? 512 : 256) / Math.max(w, h)), W = Math.max(2, Math.round(w * k)), H = Math.max(2, Math.round(h * k)), stamp = `${state}/${by}/${W}x${H}`, had = this.catches.get(id); if (had?.stamp === stamp) return had.shot;
    const g = this.g, to = this.side(4, W, H), at = this.use(this.copy()); g.bindFramebuffer(g.FRAMEBUFFER, to.f); g.viewport(0, 0, W, H); g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, from); g.uniform1i(at('s'), 0); g.uniform2f(at('z'), 1, 1); g.uniform1i(at('un'), 0); g.drawArrays(g.TRIANGLE_STRIP, 0, 4);
    const n = W * H * 4, d = new Uint8Array(n), f = this.fine ? new Float32Array(n) : d, k255 = this.fine ? 255 : 1; g.readPixels(0, 0, W, H, g.RGBA, this.fine ? g.FLOAT : g.UNSIGNED_BYTE, f); for (let i = 0; i < n; i += 4) { const a = f[i + 3] * k255, l = Math.min(255, (f[i] * 0.2126 + f[i + 1] * 0.7152 + f[i + 2] * 0.0722) * k255); if (by < 0) { for (let c = 0; c < 4; c++) d[i + c] = Math.max(0, Math.min(255, f[i + c] * k255)); continue; } d[i + 3] = Math.max(0, Math.min(255, !by ? a : ((by === 1 ? l : 255 - l) * a) / 255)); }
    const shot = { w: W, h: H, d }; this.catches.set(id, { stamp, shot }); if (this.catches.size > 20) this.catches.delete(this.catches.keys().next().value!); return shot;
  }
  private other?: WebGLTexture;
  /** Puts another file's picture over the whole of a texture, cut to its shape. */
  private bring(src: TexImageSource, to: Tex, w: number, h: number, fit = 0) {
    const g = this.g, e = this.copy(), W = 'videoWidth' in src ? src.videoWidth : 'naturalWidth' in src ? src.naturalWidth : (src as HTMLCanvasElement).width, H = 'videoHeight' in src ? src.videoHeight : 'naturalHeight' in src ? src.naturalHeight : (src as HTMLCanvasElement).height;
    g.activeTexture(g.TEXTURE0); const own = within.get(src); if (own?.g === g) g.bindTexture(g.TEXTURE_2D, own.t); else { this.other ??= this.tex(g.TEXTURE_2D); g.bindTexture(g.TEXTURE_2D, this.other); g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, true); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); try { this.send(src); } catch { return; } finally { g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); } }
    const at = this.use(e), k = W / H / (w / h); g.bindFramebuffer(g.FRAMEBUFFER, to.f); g.viewport(0, 0, w, h); g.uniform1i(at('s'), 0); g.uniform2f(at('z'), fit > 1 ? 1 : k > 1 !== fit > 0 ? 1 / k : 1, fit > 1 ? 1 : k > 1 !== fit > 0 ? 1 : k); g.uniform1i(at('un'), 1); g.drawArrays(g.TRIANGLE_STRIP, 0, 4);
  }
  private copier?: Prog; private copy() { return (this.copier ??= this.make('#version 300 es\nprecision highp float;in vec2 u;out vec4 o;uniform sampler2D s;uniform vec2 z;uniform int un;void main(){o=texture(s,(u-.5)*z+.5);if(un>0){vec2 p=abs((u-.5)*z);if(max(p.x,p.y)>.5)o=vec4(0.);o.rgb/=max(o.a,1e-5);}}')); }
  private flatTex?: WebGLTexture;
  private level(k: number) { const g = this.g; g.activeTexture(g.TEXTURE3); this.flatTex ??= this.tex(g.TEXTURE_2D); g.bindTexture(g.TEXTURE_2D, this.flatTex); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA16F, 1, 1, 0, g.RGBA, g.FLOAT, new Float32Array([k, k, k, 1])); return this.flatTex; }
  private use(p: Prog) { const g = this.g; g.useProgram(p.p); return (n: string) => { let l = p.at.get(n); if (l === undefined) p.at.set(n, (l = g.getUniformLocation(p.p, n))); return l; }; }
  private node(n: ColourNode, from: WebGLTexture, to: Tex | null, w: number, h: number, time: number, peek: number, inner: Pic | null) {
    const g = this.g, v = (id: string) => nodeValue(n, id), blur = v('blur'), glow = v('glow'), rad = Math.PI / 180, quad = () => g.drawArrays(g.TRIANGLE_STRIP, 0, 4); let bl = from, wet = 0;
    const e = n.fx && !peek ? effectOf(n.fx) : undefined, prog = e && this.effect(e), sigma0 = e?.soft?.((id) => v(`f.${e.id}.${id}`));
    if (blur > 0 || glow > 0 || (prog && sigma0)) {
      const sigma = (sigma0 ?? (blur > 0 ? blur * blur * 0.08 + 0.0008 : 0.022)) * h, k = Math.min(1, 5 / sigma), W = Math.max(2, Math.round(w * k)), H = Math.max(2, Math.round(h * k)), a = this.side(0, W, H), b = this.side(1, W, H), at = this.use(this.smear);
      g.viewport(0, 0, W, H); g.uniform1i(at('s'), 0); g.uniform1f(at('sigma'), Math.max(0.3, sigma * k)); g.uniform1f(at('cut'), prog && e?.gate ? e.gate((id) => v(`f.${e.id}.${id}`)) : 0); g.activeTexture(g.TEXTURE0); g.bindFramebuffer(g.FRAMEBUFFER, a.f); g.bindTexture(g.TEXTURE_2D, from); g.uniform2f(at('dir'), 1 / W, 0); quad(); g.bindFramebuffer(g.FRAMEBUFFER, b.f); g.bindTexture(g.TEXTURE_2D, a.t); g.uniform1f(at('cut'), 0); g.uniform2f(at('dir'), 0, 1 / H); quad(); bl = b.t;
    }
    if (e && prog) {
      let clean = from; if (from === this.src.t && this.rough) { const c = this.side(3, w, h), at = this.use(this.copy()); g.bindFramebuffer(g.FRAMEBUFFER, c.f); g.viewport(0, 0, w, h); g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, from); g.uniform1i(at('s'), 0); g.uniform2f(at('z'), 1, 1); g.uniform1i(at('un'), 0); quad(); clean = c.t; } // the smaller copies of a large picture would show seams where an effect jumps
      const to2 = this.side(2, w, h), at = this.use(prog); g.bindFramebuffer(g.FRAMEBUFFER, to2.f); g.viewport(0, 0, w, h); g.activeTexture(g.TEXTURE1); g.bindTexture(g.TEXTURE_2D, bl); g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, clean); g.uniform1i(at('s'), 0); g.uniform1i(at('bl'), 1); g.uniform1f(at('asp'), w / h); g.uniform1f(at('t'), time % 1000); g.uniform1fv(at('v[0]'), e.names.map((id) => v(`f.${e.id}.${id}`))); quad(); bl = to2.t; wet = e.id === 'cutm' ? 2 : 1;
    }
    const drawnMask = n.window === 'roto' || n.window === 'magic' ? this.raster(n, w, h) : this.blank; const at = this.use(this.main), four = (u: string, id: string) => g.uniform4f(at(u), v(`${id}.y`), v(`${id}.r`), v(`${id}.g`), v(`${id}.b`));
    g.bindFramebuffer(g.FRAMEBUFFER, to?.f ?? null); g.viewport(0, 0, w, h); [from, bl, this.curvesOf(n)].forEach((t, i) => { g.activeTexture(g.TEXTURE0 + i); g.bindTexture(g.TEXTURE_2D, t); }); g.activeTexture(g.TEXTURE3); g.bindTexture(g.TEXTURE_3D, n.lut ? this.lutOf(n.lut) : this.none);
    g.uniform1i(at('s'), 0); g.uniform1i(at('bl'), 1); g.uniform1i(at('cv'), 2); g.uniform1i(at('lut'), 3); g.uniform2f(at('px'), 1 / w, 1 / h); g.uniform1f(at('asp'), w / h); g.uniform1f(at('time'), time);
    four('lift', 'lift'); four('gamma', 'gamma'); four('gain', 'gain'); four('offs', 'offset'); four('low', 'low'); four('mid', 'mid'); four('high', 'high'); g.uniform2f(at('split'), v('split.a'), Math.min(0.999, Math.max(v('split.a'), v('split.b'))));
    g.uniformMatrix3fv(at('mixer'), false, ['rr', 'gr', 'br', 'rg', 'gg', 'bg', 'rb', 'gb', 'bb'].map((x) => v(`mix.${x}`)));
    g.uniform4f(at('p1'), v('temp'), v('tint'), v('con'), v('pivot')); g.uniform4f(at('p2'), v('detail'), v('boost'), v('shadow'), v('light')); g.uniform2f(at('p3'), v('sat'), v('hue') * rad); g.uniform4f(at('fx'), v('sharp'), v('noise'), wet ? 0 : glow, v('grain')); g.uniform1f(at('blur'), wet || blur); g.uniform1i(at('wet'), wet); g.uniform1i(at('last'), to ? 0 : 1); g.uniform1f(at('amount'), v('mix'));
    const ids = Object.keys(n.v), hdr = ids.some((k) => k.startsWith('hz.')), warp = ids.some((k) => k.startsWith('wp.') && n.v[k]); g.uniform1i(at('hdr'), hdr ? 1 : 0); g.uniform1i(at('warp'), warp ? 1 : 0);
    if (hdr) { g.uniform4fv(at('hz[0]'), ZONES.flatMap(([id]) => [v(`${id}.y`), v(`${id}.r`), v(`${id}.g`), v(`${id}.b`)])); g.uniform4fv(at('hr[0]'), ZONES.flatMap(([id, , , way]) => (way ? [v(`${id}.at`), v(`${id}.fall`), v(`${id}.sat`), way] : [0, 1, v(`${id}.sat`), 0]))); } if (warp) g.uniform3fv(at('wp[0]'), WARP.map((x) => n.v[x.id] ?? 0));
    const has = (l: CurveId[]) => (l.some((id) => !flat(id, n.curves?.[id])) ? 1 : 0); g.uniform4f(at('hasCurves'), has(['y', 'r', 'g', 'b']), has(['hh', 'hs', 'hl', 'ls', 'ss', 'sl']), 0, 0); g.uniform4f(at('lutv'), n.lut ? v('lut') : 0, n.lut?.size ?? 1, 0, 0); g.uniform3fv(at('lmin'), n.lut?.min ?? [0, 0, 0]); g.uniform3fv(at('lmax'), n.lut?.max ?? [1, 1, 1]);
    g.uniform4f(at('q1'), v('q.hue') / 360, v('q.wide') / 720, v('q.soft') / 360, v('q.clean')); g.uniform4f(at('q2'), v('q.s0') - (v('q.s0') <= 0 ? 1 : 0), v('q.s1') + (v('q.s1') >= 1 ? 1 : 0), v('q.ss'), 0); g.uniform4f(at('q3'), v('q.l0') - (v('q.l0') <= 0 ? 1 : 0), v('q.l1') + (v('q.l1') >= 1 ? 1 : 0), v('q.ls'), 0);
    g.uniform4i(at('mode'), n.key ? (n.keyOut ? 2 : 1) : 0, SHAPES.indexOf(unmade(n) ? '' : n.window ?? ''), Math.max(0, MODES.indexOf(n.blend ?? 'normal')), n.windowOut ? 1 : 0); g.uniform4f(at('w1'), v('w.x'), v('w.y'), v('w.w'), v('w.h')); g.uniform4f(at('w2'), v('w.turn') * rad, v('w.soft'), 0, 0);
    const pen = (n.pen ?? []).slice(0, PENS); g.uniform1i(at('pens'), pen.length); if (pen.length) g.uniform2fv(at('pen[0]'), pen.flat()); g.uniform1i(at('peek'), peek);
    g.activeTexture(g.TEXTURE4); g.bindTexture(g.TEXTURE_2D, inner?.t ?? this.blank); g.uniform1i(at('mk'), 4); g.activeTexture(g.TEXTURE5); g.bindTexture(g.TEXTURE_2D, drawnMask); g.uniform1i(at('rt'), 5); g.uniform1i(at('inner'), !n.mask ? 0 : inner ? (n.maskOut ? 2 : 1) : n.maskOut ? 3 : 0); quad();
  }
}
let one: Grader | undefined;
export const grader = () => (one ??= new Grader());
