import { Card, gridOf, type Grid, type Tex, type V3, type Val } from './grid';
import type { Solver } from './solver';

/** Makes a picture of the fire and smoke in a box: light that falls through the smoke, the glow of the flames on it, and then one ray for each point of the picture. */
export interface Colours { /** How hot the hottest flame is, in kelvin, for colours like in nature. 0 takes the three colours. */ kelvin: number; core: V3; middle: V3; edge: V3; /** How bright the flames are, and how thick. */ bright: number; thick: number; smoke: V3; dense: number }
export interface Lamp { /** Where it comes from, in degrees round and up. */ round: number; up: number; colour: V3; power: number; sky: V3; skyPower: number; /** How much the flames light the smoke. */ glow: number; /** How much smoke throws light forward. */ forward: number }
export interface Eye { round: number; up: number; far: number; /** Degrees. */ wide: number; aim: V3 }
export interface Look { colours: Colours; lamp: Lamp; eye: Eye; /** Light that spills over around the flames. */ bloom: number; exposure: number; /** Steps a cube of the finer box. */ steps: number }
/** What the picture shows: the finished one, or one thing of it as grey, to colour it with other nodes. */
export type Show = 'picture' | 'flame' | 'smoke' | 'heat';
export const SHOWS: Show[] = ['picture', 'flame', 'smoke', 'heat'];

/** The colour of something that glows at so many kelvin, in linear light, with its brightest part at 1. After Planck, with the CIE curves in the form of Wyman, Sloan and Shirley (2013). */
export const glowing = (k: number): V3 => {
  const bell = (x: number, a: number, m: number, l: number, r: number) => a * Math.exp(-0.5 * ((x - m) * (x < m ? l : r)) ** 2); let X = 0, Y = 0, Z = 0;
  for (let n = 380; n <= 780; n += 10) { const e = 1 / (n ** 5 * (Math.exp(14387769 / (n * k)) - 1)) * 1e15; X += e * (bell(n, 1.056, 599.8, 0.0264, 0.0323) + bell(n, 0.362, 442, 0.0624, 0.0374) + bell(n, -0.065, 501.1, 0.049, 0.0382)); Y += e * (bell(n, 0.821, 568.8, 0.0213, 0.0247) + bell(n, 0.286, 530.9, 0.0613, 0.0322)); Z += e * (bell(n, 1.217, 437, 0.0845, 0.0278) + bell(n, 0.681, 459, 0.0385, 0.0725)); }
  const c: V3 = [3.2406 * X - 1.5372 * Y - 0.4986 * Z, -0.9689 * X + 1.8758 * Y + 0.0415 * Z, 0.0557 * X - 0.204 * Y + 1.057 * Z], most = Math.max(...c); return c.map((x) => Math.max(0, x / most)) as V3;
};
const lerp = (a: V3, b: V3, k: number) => a.map((x, i) => x + (b[i] - x) * k) as V3;
export const RAMP = 32;
/** The colours of the flames from cold to hot, with how much light they give. */
export const flames = (c: Colours): Float32Array => { const d = new Float32Array(RAMP * 4); for (let i = 0; i < RAMP; i++) { const x = i / (RAMP - 1); let col: V3, light: number; if (c.kelvin > 0) { const k = 900 + (c.kelvin - 900) * x; col = glowing(k); light = (k / c.kelvin) ** 5; } else { col = x < 0.5 ? lerp(c.edge, c.middle, x * 2) : lerp(c.middle, c.core, x * 2 - 1); light = 0.06 + 0.94 * x ** 1.6; } d.set([...col.map((q) => q * light), light], i * 4); } return d; };

const FIRE = `uniform vec4 RA[${RAMP}];vec3 fire(float x){x=clamp(x,0.,1.)*${RAMP - 1}.;int i=int(x);return mix(RA[i].rgb,RA[min(i+1,${RAMP - 1})].rgb,x-float(i));}
/** How hot it looks, and how much flame there is. */
float hot(vec4 d){return clamp(d.y*.42+d.w*.28,0.,1.);}`;
/** How much light comes through the smoke to each place: from the lamp, and from the sky above and around. */
const LIGHT = `uniform sampler2D D;uniform Grid M,L;uniform vec3 SUN;uniform float DENSE,H;out vec4 o;
float thick(vec3 p,vec3 d,int n,float far){float s=0.,a=.6;for(int i=0;i<n;i++){float t=far*pow((float(i)+a)/float(n),1.5),w=far*(pow((float(i)+1.)/float(n),1.5)-pow(float(i)/float(n),1.5));vec3 q=p+d*t;if(any(lessThan(q,vec3(0.)))||any(greaterThan(q,vec3(M.n))))break;s+=tri(D,q,M).x*w;}return s;}
void main(){vec3 k=vec3(M.n)/vec3(L.n),p=(vec3(cell(L))+.5)*k;float len=float(max(M.n.x,max(M.n.y,M.n.z))),e=DENSE*H;
  float a=exp(-e*thick(p,SUN,18,len*.8)),b=0.;const vec3 up[4]=vec3[4](vec3(0.,1.,0.),vec3(.8,.5,.33),vec3(-.7,.5,.5),vec3(-.1,.45,-.88));for(int i=0;i<4;i++)b+=exp(-e*.8*thick(p,up[i],5,len*.3))*(i==0?.4:.2);o=vec4(a,b,0.,0.);}`;
/** The light the flames give, on a coarse box. */
const EMBER = `${FIRE}uniform sampler2D D;uniform Grid M,E;out vec4 o;void main(){vec3 k=vec3(M.n)/vec3(E.n),p=vec3(cell(E))*k;o=vec4(0.);for(int i=0;i<8;i++){vec4 d=tri(D,p+k*(vec3(ivec3(i&1,(i>>1)&1,i>>2))*.5+.25),M);o.rgb+=fire(hot(d))*d.w*.125;}}`;
/** Spreads it a little further each time. */
const SPREAD = `uniform sampler2D E0;uniform Grid E;uniform int W;out vec4 o;void main(){ivec3 c=cell(E);vec4 s=get(E0,c,E)*.4;for(int i=0;i<3;i++){ivec3 e=ivec3(0);e[i]=W;ivec3 a=c-e,b=c+e;if(a[i]>=0)s+=get(E0,a,E)*.1;if(b[i]<E.n[i])s+=get(E0,b,E)*.1;}o=s;}`;
const ADD = 'uniform sampler2D A,B;uniform float K;out vec4 o;void main(){ivec2 p=ivec2(gl_FragCoord.xy);o=texelFetch(A,p,0)+texelFetch(B,p,0)*K;}';
/** One ray for each point. Between two looks it counts with the middle of both, or thin flames would be grainy. Towards the open sides of the box it all fades, so that nothing is cut off. Smoke takes light away and throws the lamp, the sky and the flames back; flames add their own. */
const RAY = `${FIRE}uniform sampler2D D,LI,GL;uniform Grid M,L,E;uniform vec3 SZ,EYE,AX,AY,AZ,SUN,SUNC,SKYC,SMOKE;uniform float ASP,DENSE,H,STEP,THICK,BRIGHT,GLOW,G;uniform vec2 OPEN;uniform int SHOW;out vec4 o;
float phase(float c,float g){float q=1.+g*g-2.*g*c;return (1.-g*g)/(q*sqrt(q));}
void main(){vec2 q=(u*2.-1.)*vec2(ASP,1.);vec3 d=normalize(AZ+AX*q.x+AY*q.y),lo=vec3(-SZ.x*.5,0.,-SZ.z*.5),hi=vec3(SZ.x*.5,SZ.y,SZ.z*.5),v=1./(d+vec3(equal(d,vec3(0.)))*1e-6),a=(lo-EYE)*v,b=(hi-EYE)*v,mn=min(a,b),mx=max(a,b);
  float t0=max(max(mn.x,max(mn.y,mn.z)),0.),t1=min(mx.x,min(mx.y,mx.z));o=vec4(0.);if(t1<=t0)return;
  ivec2 px=ivec2(gl_FragCoord.xy)&3,py=ivec2(px.x^px.y,px.y);float tile=float((py.x&1)*8+(py.y&1)*4+(py.x>>1)*2+(py.y>>1)),h=H/STEP,gone=h*(tile+.5)/16.,t=t0+gone,through=1.;vec4 last=vec4(0.);vec3 dice=fract(tile*vec3(.8191725,.6710436,.5497005)+.5);vec3 sum=vec3(0.);float fl=0.,ht=0.,c=dot(d,SUN),ph=mix(phase(c,G),phase(c,-.25),.3);vec3 kl=vec3(L.n)/vec3(M.n),ke=vec3(E.n)/vec3(M.n);
  for(int i=0;i<900;i++){if(t>t1||through<.004)break;vec3 p=(EYE+d*t-lo)/H;dice=fract(dice+vec3(.8191725,.6710436,.5497005));vec3 near=dice-.5,pl=p*kl+near,pe=p*ke+near;p+=near;vec4 z=tri(D,p,M);vec3 r=p/vec3(M.n);vec2 rim=min(r.xz,1.-r.xz);z*=mix(1.,smoothstep(0.,.05,min(rim.x,rim.y)),OPEN.x)*mix(1.,smoothstep(.03,.2,1.-r.y),OPEN.y);vec4 x=(z+last)*.5;last=z;float w=gone;if(x.x+x.w<.004){gone=h*1.6;t+=gone;continue;}gone=h;
    float e=x.x*DENSE,k=1.-exp(-e*w);if(SHOW==0){vec3 li=vec3(0.);if(e>.001){vec4 s=tri(LI,pl,L);li=SMOKE*(SUNC*s.x*ph+SKYC*s.y+tri(GL,pe,E).rgb*GLOW);}
      sum+=through*(li*k+fire(hot(x))*x.w*BRIGHT*(1.-exp(-THICK*x.w*w)));}
    fl+=through*x.w*THICK*w;ht=max(ht,x.y*min(1.,(x.w+x.x)*4.));through*=1.-k;t+=h;}
  if(SHOW==1){o=vec4(vec3(1.-exp(-fl*1.4)),1.);return;}if(SHOW==2){o=vec4(vec3(1.-through),1.);return;}if(SHOW==3){o=vec4(vec3(min(ht*.45,1.)),1.);return;}
  o=vec4(sum,1.-through);}`;
/** Sixteen points next to each other look at sixteen places in the cubes. Together they are smooth, which this does: every point becomes the middle of its sixteen. */
const CALM = 'uniform sampler2D S;uniform vec2 PX;out vec4 o;void main(){vec4 s=vec4(0.);for(int y=-1;y<2;y++)for(int x=-1;x<2;x++)s+=textureLod(S,u+PX*vec2(x,y)*1.3333333,0.)*(x==0?1.:1.5)*(y==0?1.:1.5);o=s/16.;}';
const HALF = 'uniform sampler2D S;uniform vec2 PX;uniform float CUT;out vec4 o;void main(){vec4 s=vec4(0.);for(int i=0;i<4;i++)s+=min(texture(S,u+PX*(vec2(ivec2(i&1,i>>1))*2.-1.)),vec4(40.))*.25;if(CUT>0.)s.rgb*=smoothstep(CUT*.3,CUT*1.5,max(s.r,max(s.g,s.b)));o=vec4(s.rgb,1.);}';
const BACK = 'uniform sampler2D S,T;uniform vec2 PX;out vec4 o;void main(){vec4 s=texture(S,u)*.25;for(int i=0;i<4;i++){vec2 e=vec2(ivec2(i&1,i>>1))*2.-1.;s+=texture(S,u+PX*e)*.0625+texture(S,u+PX*e.xy*vec2(i<2?1.8:0.,i<2?0.:1.8))*.125;}o=texture(T,u)+s;}';
/** Light to what a screen shows. Bright parts roll off gently and lose colour, as on film. What only glows also gets some cover, or it would vanish over a bright picture. */
const FILM = `uniform sampler2D S,B;uniform float BLOOM,EXPO;uniform int SHOW,FLAT;out vec4 o;
vec3 film(vec3 x){float m=max(x.r,max(x.g,x.b));if(m<=0.)return vec3(0.);float t=1.-exp(-m);vec3 c=x/m;c=mix(c,vec3(1.),smoothstep(1.6,9.,m)*.75);return mix(c*t,1.-exp(-x),.7);}
vec3 srgb(vec3 c){return mix(c*12.92,1.055*pow(max(c,vec3(1e-5)),vec3(1./2.4))-.055,step(vec3(.0031308),c));}
void main(){vec4 s=texture(S,u);if(SHOW>0){o=vec4(s.rgb,1.);return;}vec3 c=film((s.rgb+(BLOOM>0.?texture(B,u).rgb*BLOOM:vec3(0.)))*EXPO);c=srgb(c);float a=clamp(max(s.a,max(c.r,max(c.g,c.b))),0.,1.);
  float n=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5;c+=n/255.;o=vec4(clamp(c,0.,a),a);if(FLAT>0)o.rgb/=max(o.a,1e-4);}`;

const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a: V3): V3 => { const l = Math.hypot(...a) || 1; return a.map((x) => x / l) as V3; }, rad = Math.PI / 180;
const towards = (round: number, up: number): V3 => [Math.sin(round * rad) * Math.cos(up * rad), Math.sin(up * rad), Math.cos(round * rad) * Math.cos(up * rad)];

export class Painter {
  private light?: Tex; private l?: Grid; private e?: Grid; private glow: Tex[] = []; private raw: Tex[] = []; private chain: Tex[] = []; private size = ''; private lit = ''; private none: Tex;
  constructor(private card: Card, private s: Solver) { this.none = card.tex(1, 1); }
  drop() { this.card.free(this.light, ...this.glow, ...this.raw, ...this.chain, this.none); }
  private room(w: number, h: number) {
    const c = this.card; if (!this.light) { const m = this.s.m.n, k = Math.max(1, Math.ceil(Math.max(...m) / 80)), low = (q: number) => gridOf(m.map((x) => Math.max(4, Math.ceil(x / q))) as V3); this.l = low(k); this.e = low(Math.max(2, Math.round(Math.max(...m) / 28))); this.light = c.tex(this.l.w, this.l.h); this.glow = Array.from({ length: 3 }, () => c.tex(this.e!.w, this.e!.h)); }
    if (this.size === `${w}x${h}`) return; this.size = `${w}x${h}`; c.free(...this.raw, ...this.chain); this.raw = [c.tex(w, h), c.tex(w, h)]; this.chain = []; let [a, b] = [w, h]; for (let i = 0; i < 6 && Math.min(a, b) > 8; i++) { a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); this.chain.push(c.tex(a, b), c.tex(a, b)); }
  }
  /** Light in the box. Only worked out again when the smoke moved or the lamp did. */
  private shine(k: Look, RA: Float32Array) {
    const sun = towards(k.lamp.round, k.lamp.up), sig = [this.s.steps, this.s.time, ...sun, k.colours.dense, ...RA].join(); if (sig === this.lit) return; this.lit = sig;
    const c = this.card, m = this.s.m, h = this.s.h / this.s.box.fine; c.run(LIGHT, [this.light!], { D: this.s.smoke, M: m, L: this.l!, SUN: sun, DENSE: k.colours.dense, H: h });
    const [a, b, sum] = this.glow, E = this.e!; let x = a, y = b, t = sum, keep = y; c.run(EMBER, [x], { RA, D: this.s.smoke, M: m, E }); c.clear(t);
    // Rings that get wider and weaker, added up: close by it is bright, far away it is dim.
    const spare = c.tex(E.w, E.h); keep = spare; for (const [w, g] of [[1, 0.9], [1, 0.8], [2, 0.7], [2, 0.5], [4, 0.35], [6, 0.2]]) { c.run(SPREAD, [y], { E0: x, E, W: { i: w } }); [x, y] = [y, x]; c.run(ADD, [keep], { A: t, B: x, K: g }); [t, keep] = [keep, t]; }
    const left = [a, b, sum, spare].filter((q) => q !== t); c.free(left[2]); this.glow = [left[0], left[1], t];
  }
  /** Draws onto the canvas. `flat` leaves the colours of see-through parts as they are, for files. */
  paint(k: Look, w: number, h: number, show: Show = 'picture', flat = false) {
    this.room(w, h); const c = this.card, s = this.s, m = s.m, RA = flames(k.colours), step = s.h / s.box.fine, SHOW = { i: SHOWS.indexOf(show) }; if (show === 'picture') this.shine(k, RA);
    const back = towards(k.eye.round, k.eye.up), tall = Math.tan((k.eye.wide * rad) / 2), long = Math.max(s.size[1], Math.max(s.size[0], s.size[2]) * 0.8), at: V3 = [k.eye.aim[0] * s.size[0], (0.5 + k.eye.aim[1]) * s.size[1], k.eye.aim[2] * s.size[2]], far = (k.eye.far * long * 0.5) / tall, eye = at.map((x, i) => x + back[i] * far) as V3, z = back.map((x) => -x) as V3, x = unit(cross(z, Math.abs(z[1]) > 0.999 ? [0, 0, 1] : [0, 1, 0])), y = cross(x, z);
    const mul = (v: V3, q: number): V3 => v.map((n) => n * q) as V3, base: Record<string, Val> = { RA, D: s.smoke, LI: this.light!, GL: this.glow[2], M: m, L: this.l!, E: this.e!, SZ: s.size, EYE: eye, AX: mul(x, tall), AY: mul(y, tall), AZ: z, SUN: towards(k.lamp.round, k.lamp.up), SUNC: mul(k.lamp.colour, k.lamp.power), SKYC: mul(k.lamp.sky, k.lamp.skyPower), SMOKE: k.colours.smoke, ASP: w / h, DENSE: k.colours.dense, H: step, STEP: k.steps, THICK: k.colours.thick, BRIGHT: k.colours.bright, GLOW: k.lamp.glow * k.colours.bright, G: k.lamp.forward, OPEN: [s.box.sides ? 0 : 1, s.box.top ? 0 : 1], SHOW };
    const [first, raw] = this.raw, bloom = show === 'picture' && k.bloom > 0 && this.chain.length > 1; c.run(RAY, [first], base); c.run(CALM, [raw], { S: first, PX: [1 / w, 1 / h] });
    if (bloom) { let from = raw; for (let i = 0; i < this.chain.length; i += 2) { const to = this.chain[i]; c.run(HALF, [to], { S: from, PX: [0.5 / from.w, 0.5 / from.h], CUT: i ? 0 : 0.6 }); from = to; } for (let i = this.chain.length - 4; i >= 0; i -= 2) { const small = i === this.chain.length - 4 ? this.chain[i + 2] : this.chain[i + 3]; c.run(BACK, [this.chain[i + 1]], { S: small, T: this.chain[i], PX: [1 / small.w, 1 / small.h] }); } }
    c.run(FILM, null, { S: raw, B: bloom ? this.chain[this.chain.length > 2 ? 1 : 0] : this.none, BLOOM: bloom ? k.bloom / (this.chain.length / 2) : 0, EXPO: k.exposure, SHOW, FLAT: { i: flat ? 1 : 0 } }, [w, h]);
  }
}
