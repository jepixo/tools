import { type Gpu, HEAD, type Tex, type Val } from './gpu';
import { PLACE } from './real';
import type { Net, Scene, Thing, V3 } from './scene';
import { placed, VERT, type Sight, type Stage } from './stage';

/** A picture made of brush strokes. It is no filter over a finished picture: every stroke has a place of its own on a thing, so it stays there when the thing or the camera moves.
 *  A stroke follows the form: along a fold, or around a body where the light on it stays the same. It takes its colour from the light at its place. Light parts get short, thick, warm strokes, dark parts long and thin ones. Large strokes come first, and small ones only where there is something to say.
 *  The paint has a height, so at the end a lamp falls on the canvas from the side. */
const MANY = 1024, LAYERS = [{ size: 0.085, long: 2.6, cover: 3.4, fine: 0, high: 0.75 }, { size: 0.042, long: 2.9, cover: 2.4, fine: 0.55, high: 1 }, { size: 0.019, long: 3.2, cover: 2.4, fine: 1, high: 0.7 }];
const NOISE = `float rnd(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}float wave(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(rnd(i),rnd(i+vec2(1.,0.)),f.x),mix(rnd(i+vec2(0.,1.)),rnd(i+1.),f.x),f.y)*2.-1.;}\n`;
const STROKE = `${HEAD}${NOISE}uniform sampler2D SP,SN,ST,PIC,G;uniform mat4 zV;uniform vec3 EYE;uniform float SIZE,LONG,COVER,FINE,H,PXM,LOOSE,NEAR_;uniform vec2 WH;out vec2 q;flat out vec4 col;flat out vec3 say;flat out vec2 mid;flat out float wide_;
void main(){mid=vec2(0.);wide_=0.;gl_Position=vec4(2.,2.,2.,1.);q=vec2(0.);col=vec4(0.);say=vec3(0.);ivec2 i=ivec2(gl_InstanceID%${MANY},gl_InstanceID/${MANY});vec4 P=texelFetch(SP,i,0),N=texelFetch(SN,i,0),T=texelFetch(ST,i,0);bool sky=P.w<=0.,ground=P.w>2.5;vec3 v=EYE-P.xyz;float far=length(v);v/=far;if(P.w>1.5&&!ground&&dot(N.xyz,v)<0.)N.xyz=-N.xyz;if(!sky&&dot(N.xyz,v)<.06)return;
  vec4 c=zV*vec4(P.xyz,1.);if(c.w<=0.)return;vec2 u=c.xy/c.w*.5+.5;if(any(lessThan(u,vec2(-.04)))||any(greaterThan(u,vec2(1.04))))return;vec2 at=clamp(u,.001,.999);float g=textureLod(G,at,0.).w;if(sky?g>0.:(g<=0.||g<far*.985))return;
  float r0=rnd(vec2(i)+.7),r1=rnd(vec2(i)+13.1),r2=rnd(vec2(i)*1.7+5.),scale=PXM/far,size=SIZE*H;/* Loose and large where nothing happens, small on what the picture is about. */if(sky)size*=1.7;else if(ground)size*=clamp(1.55*sqrt(NEAR_/far),.7,1.7);else size*=FINE>.9?.8:.72;vec2 rim=vec2(0.);
  /* Colour, only from around on the same thing. */
  vec3 a=vec3(0.);float w=0.,lo=9.,hi=-9.;for(int k=0;k<9;k++){vec2 e=clamp(at+vec2(k%3-1,k/3-1)*size*.42/WH,.001,.999);float d=textureLod(G,e,0.).w;if(sky?d>0.:(d<=0.||d>far*1.05)){rim+=vec2(k%3-1,k/3-1);continue;}if(!sky&&d<far*.95)continue;vec3 x=textureLod(PIC,e,0.).rgb;float l=dot(x,vec3(.3,.59,.11));lo=min(lo,l);hi=max(hi,l);float m=k==4?2.:1.;a+=x*m;w+=m;}if(w<=0.)return;a/=w;float lum=dot(a,vec3(.3,.59,.11)),busy=hi-lo;bool brim=FINE>.9&&!sky&&!ground&&dot(rim,rim)>.5;if(FINE>.9&&(sky||ground))busy*=.55;if(brim)busy=1.;
  /* Of all places as many get a stroke as it takes to cover them, however near they are. Which ones never changes. */
  float want=COVER/(size*size*LONG*.62);if(FINE>0.)want*=mix(1.,clamp(busy*(FINE>.9?6.5:9.)-(FINE>.9?.28:.2),0.,1.),FINE);float have=T.w*scale*scale*max(sky?1.:dot(N.xyz,v),.15);float keep=want/max(1./max(have,1e-9),1e-9);if(N.w>keep)return;size*=smoothstep(0.,.12,keep-N.w+.02);
  a=mix(vec3(lum),a,1.16);a*=1.+(r0-.5)*.24*LOOSE;a+=vec3(.05,.012,-.045)*(r1-.5)*2.*LOOSE;a+=mix(vec3(-.012,-.004,.035),vec3(.03,.018,-.012),smoothstep(.15,.7,lum));col=vec4(clamp(a,0.,1.),r2);
  float thick=mix(.35,1.,smoothstep(.2,.85,lum)),half_=size*mix(1.12,.86,lum)*(.8+.45*r1)*.5,len=half_*LONG*mix(1.25,.8,lum)*(.75+.5*r0);
  vec4 c2=zV*vec4(P.xyz+T.xyz*far*.01,1.);vec2 d=(c2.xy/c2.w*.5+.5-u)*WH;float flat_=length(d)/(far*.01*scale+1e-6);d=length(d)>1e-6?normalize(d):vec2(1.,0.);len*=mix(1.,clamp(flat_,.4,1.),.8);/* Along an edge the last strokes follow it. */if(brim)d=normalize(vec2(-rim.y,rim.x));float t=(r2-.5)*(brim?.35:1.1)*LOOSE;d=mat2(cos(t),sin(t),-sin(t),cos(t))*d;
  int s=gl_VertexID>>1;float x=float(s)/5.*2.-1.,y=float(gl_VertexID&1)*2.-1.;vec2 side=vec2(-d.y,d.x);
  vec2 p=u*WH+d*x*len+side*(y*half_*1.15+x*x*len*(r1-.5)*.35*LOOSE);q=vec2(x,y*1.15);say=vec3(sky?0.:far,thick*(sky?.3:ground?.65:1.),len/half_);mid=u*WH;wide_=half_*2.;gl_Position=vec4(p/WH*2.-1.,0.,1.);}`;
const BRUSH = `${HEAD}${NOISE}in vec2 q;flat in vec4 col;flat in vec3 say;flat in vec2 mid;flat in float wide_;uniform sampler2D G;uniform vec2 WH;uniform float LOOSE,TH;layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;
void main(){float s=q.x*.5+.5,hair=wave(vec2(q.y*9.+col.a*91.,s*2.2+col.a*17.)),fine=wave(vec2(q.y*23.+col.a*57.,s*3.5)),wet=1.-s*.55;
  float edge=1.-abs(q.y)-.13*hair*(.5+s)-.06*fine,head=smoothstep(0.,.09,s+.05*hair-.03),tail=smoothstep(0.,.3,1.-s-.22*(hair*.6+.5)-.1*fine),a=smoothstep(0.,.16,edge)*head*tail;a*=mix(1.,smoothstep(-.75,-.1,hair+fine*.5+wet*.9-.35),.8);
  /* A stroke may run over the edge of its thing a little, but never over what stands in front of it. */
  vec2 z=WH-1.,to=mid-gl_FragCoord.xy;float g=texelFetch(G,ivec2(clamp(gl_FragCoord.xy,vec2(0.),z)),0).w,over=min(length(to),wide_*(.16+.3*hair+.12*fine)*LOOSE*(TH<.8&&wide_<WH.y*.03?.35:1.));vec2 b=gl_FragCoord.xy+normalize(to+1e-4)*max(over,0.);float e=texelFetch(G,ivec2(clamp(b,vec2(0.),z)),0).w;
  if(say.x>0.){if((g>0.&&g<say.x*.97)||e<=0.||e>say.x*1.12)discard;}else if(e>0.)discard;
  if(a<.02)discard;float h=(.35+.34*hair+.16*fine+.4*smoothstep(.5,.95,abs(q.y)))*say.y*TH;o0=vec4(col.rgb*(1.+hair*.07+fine*.04),a*.96);o1=vec4(h,say.y,0.,a);}`;
const UNDER = `in vec2 u;uniform sampler2D PIC;uniform vec2 WH;${NOISE}layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;void main(){vec3 a=vec3(0.);for(int k=0;k<16;k++){float r=sqrt((float(k)+.5)/16.)*.05,t=float(k)*2.4;a+=textureLod(PIC,clamp(u+vec2(cos(t),sin(t))*r*vec2(WH.y/WH.x,1.),0.,1.),0.).rgb;}a/=16.;float l=dot(a,vec3(.3,.59,.11));o0=vec4(mix(mix(vec3(l),a,.6),vec3(.52,.34,.2)*(.45+l),.4),1.);o1=vec4(.05,.1,0.,1.);}`;
const DRY = `uniform sampler2D C,T;uniform float H,RELIEF;${NOISE}out vec4 o;float high(ivec2 p){vec2 z=vec2(p)/H*1080.;float cloth=(sin(z.x*1.05)+sin(z.y*1.05))*.25+.5;vec4 t=texelFetch(T,clamp(p,ivec2(0),textureSize(T,0)-1),0);return t.r+cloth*.07*(1.-t.g*.7);}
void main(){ivec2 p=ivec2(gl_FragCoord.xy);float k=RELIEF*max(H/1080.,.6);vec2 d=vec2(high(p+ivec2(1,0))-high(p-ivec2(1,0)),high(p+ivec2(0,1))-high(p-ivec2(0,1)))*k;vec3 n=normalize(vec3(-d,1.)),l=normalize(vec3(-.55,.6,.75));vec3 c=texelFetch(C,p,0).rgb;float s=dot(n,l)/l.z,g=pow(max(dot(n,normalize(l+vec3(0.,0.,1.))),0.),48.);c*=mix(1.,s,.62);c+=g*.07*max(length(d)*4.,.15);o=vec4(clamp(c,0.,1.),1.);}`;

interface Seeds { many: number; p: Tex; n: Tex; t: Tex }
const luck = (seed: number) => { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const cross = (a: number[], b: number[]) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a: number[]) => { const l = Math.hypot(...a) || 1; return a.map((x) => x / l); }, dot = (a: number[], b: number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

export class Painted {
  private seeds: Seeds[] = []; private t: Tex[] = []; private depth?: Tex; private empty?: WebGLVertexArrayObject; private sig = '';
  constructor(private gpu: Gpu, private stage: Stage) {}
  drop() { for (const s of this.seeds) this.gpu.free(s.p, s.n, s.t); this.gpu.free(...this.t, this.depth); this.seeds = []; this.t = []; this.depth = undefined; if (this.empty) this.gpu.g.deleteVertexArray(this.empty); this.empty = undefined; }
  /** Finds places for strokes on everything, spread by area, always the same ones. */
  private sow(s: Scene, at: Sight, layer: number, density: number, sun: V3) {
    const P: number[] = [], N: number[] = [], T: number[] = [], next = luck(77 + layer * 1009), all: [number[], number[], number[]][] = [], R = at.R;
    const on = (t: Thing, net: Net) => {
      const m = placed(t), go = (x: ArrayLike<number>, i: number, w: number) => [0, 1, 2].map((r) => m[r] * x[i] + m[4 + r] * x[i + 1] + m[8 + r] * x[i + 2] + m[12 + r] * w), { tris } = net, n = tris.length / 3, area = new Float32Array(n); let sum = 0; for (let i = 0; i < n; i++) { const [a, b, c] = [0, 1, 2].map((k) => go(net.x, tris[i * 3 + k] * 4, 1)); area[i] = sum += Math.hypot(...cross(b.map((x, k) => x - a[k]), c.map((x, k) => x - a[k]))) / 2; }
      const dens = t.flat ? density * 0.35 : density, many = Math.min(t.flat ? 60000 : 30000, Math.ceil(sum * dens)), real = many / sum;
      for (let i = 0, k = 0; i < many; i++) { const w = ((i + next()) / many) * sum; while (k < n - 1 && area[k] < w) k++; let a = next(), b = next(); if (a + b > 1) { a = 1 - a; b = 1 - b; } const v = [0, 1, 2].map((e) => tris[k * 3 + e] * 4), x = v.map((e) => go(net.x, e, 1)), f = v.map((e) => unit(go(net.face, e, 0))), mix = (l: number[][]) => [0, 1, 2].map((e) => l[0][e] * (1 - a - b) + l[1][e] * a + l[2][e] * b), p = mix(x), nn = unit(mix(f));
        // Along a fold: the way in which the surface bends least. Where it bends alike all around, along lines of the same light.
        let way = cross(nn, sun); if (t.flat) way = [1, 0, 0.12]; else { const e1 = unit(x[1].map((q, e) => q - x[0][e])), e2 = cross(nn, e1), d1 = x[1].map((q, e) => q - x[0][e]), d2 = x[2].map((q, e) => q - x[0][e]), n1 = f[1].map((q, e) => q - f[0][e]), n2 = f[2].map((q, e) => q - f[0][e]), u1 = [dot(d1, e1), dot(d1, e2)], u2 = [dot(d2, e1), dot(d2, e2)], det = u1[0] * u2[1] - u1[1] * u2[0] || 1e-12, g = (c: number[]) => { const q1 = dot(n1, c), q2 = dot(n2, c); return [(q1 * u2[1] - q2 * u1[1]) / det, (q2 * u1[0] - q1 * u2[0]) / det]; }, [A, B] = [g(e1), g(e2)], xy = (A[1] + B[0]) / 2, h = (A[0] - B[1]) / 2, r = Math.hypot(h, xy), mean = Math.abs(A[0] + B[1]) / 2; if (r > 0.25 * mean && r * R > 1.2) { const ang = 0.5 * Math.atan2(xy, h), big = mean ? Math.sign(A[0] + B[1]) || 1 : 1, tt = big > 0 ? ang + Math.PI / 2 : ang; way = [0, 1, 2].map((e) => e1[e] * Math.cos(tt) + e2[e] * Math.sin(tt)); } }
        all.push([[...p, t.flat ? 3 : t.thin ? 2 : 1], [...nn, next()], [...unit(way), real]]); }
    };
    for (const t of s.things) if (t.seen !== false && !t.catch) on(t, t.low ?? t.net);
    // The sky, far away on a ball around everything.
    const far = R * 30, eyes = Math.hypot(...at.view.eye.map((x, i) => x - at.mid[i])), many = Math.min(40000, Math.round(density * 12.566 * eyes * eyes)), eye = at.view.eye; for (let i = 0; i < many; i++) { const y = 1 - next() * 1.7, a = next() * 6.2831853, q = Math.sqrt(Math.max(0, 1 - y * y)), d = [Math.cos(a) * q, y, Math.sin(a) * q]; all.push([[...d.map((x, k) => eye[k] + x * far), -1], [-d[0], -d[1], -d[2], next()], [...unit(cross(d, [0, 1, 0.2])), many / (12.566 * 0.85 * far * far)]]); }
    for (let i = all.length - 1; i > 0; i--) { const j = Math.floor(next() * (i + 1)); [all[i], all[j]] = [all[j], all[i]]; } for (const [p, n, t] of all) { P.push(...p); N.push(...n); T.push(...t); }
    const rows = Math.max(1, Math.ceil(all.length / MANY)), tex = (l: number[]) => { const d = new Float32Array(MANY * rows * 4); d.set(l); return this.gpu.tex(MANY, rows, 'rgba32', { data: d, soft: false }); }; this.seeds.push({ many: all.length, p: tex(P), n: tex(N), t: tex(T) });
  }
  /** \`pic\` is the lit picture that strokes take their colours from. */
  paint(s: Scene, at: Sight, pic: Tex, to: Tex, loose = 1, relief = 1) {
    const { gpu, stage } = this, g = gpu.g, { w, h } = to; if (this.t[0]?.w !== w || this.t[0].h !== h) { gpu.free(...this.t, this.depth); this.t = [gpu.tex(w, h, 'rgba16', { soft: false }), gpu.tex(w, h, 'rgba16'), gpu.tex(w, h, 'rgba16')]; this.depth = gpu.tex(w, h, 'depth'); } this.empty ??= g.createVertexArray()!;
    const pxm = h / (2 * at.view.tall), eyes = Math.hypot(...at.view.eye.map((x, i) => x - at.mid[i])), sun = at.vals.LP ? unit([...(at.vals.LP as Float32Array).slice(0, 3)]) : [0, 1, 0], sig = s.things.map((t) => `${t.id},${t.net.moved}`).join(); if (sig !== this.sig) { this.sig = sig; for (const x of this.seeds) gpu.free(x.p, x.n, x.t); this.seeds = []; LAYERS.forEach((l, i) => { const px = l.size * h; this.sow(s, at, i, ((l.cover * 2.2) / (px * px * l.long * 0.62)) * (pxm / eyes) ** 2, sun as V3); }); }
    const [G, C, T] = this.t, p = gpu.prog(VERT, PLACE); if (!p) return; gpu.into([G], this.depth); g.clearColor(0, 0, 0, 0); g.clearDepth(1); g.depthMask(true); g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT); g.enable(g.DEPTH_TEST); g.depthFunc(g.LEQUAL); g.disable(g.BLEND); g.disable(g.CULL_FACE); gpu.use(p, at.vals); for (const t of s.things) if (t.seen !== false && !t.catch) { gpu.set({ zB: placed(t), THIN: t.thin ? 1 : 0 }); stage.draw(t); } g.disable(g.DEPTH_TEST);
    const base: Record<string, Val> = { PIC: pic, G, WH: [w, h], H: h, PXM: pxm, NEAR_: eyes, LOOSE: loose, EYE: at.view.eye, zV: at.V }; gpu.run(UNDER, [C, T], base); const b = gpu.prog(STROKE, BRUSH); if (!b) return; g.enable(g.BLEND); g.blendFunc(g.SRC_ALPHA, g.ONE_MINUS_SRC_ALPHA);
    LAYERS.forEach((l, i) => { const x = this.seeds[i]; gpu.into([C, T]); gpu.use(b, { ...base, SP: x.p, SN: x.n, ST: x.t, SIZE: l.size, LONG: l.long, COVER: l.cover, FINE: l.fine, TH: l.high }); g.bindVertexArray(this.empty!); g.drawArraysInstanced(g.TRIANGLE_STRIP, 0, 12, x.many); }); g.disable(g.BLEND);
    gpu.run(DRY, [to], { C, T, H: h, RELIEF: relief * 1.25 }); gpu.tidy();
  }
}
