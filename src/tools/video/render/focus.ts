import { HEAD, type Gpu, type Tex, type Val } from './gpu';
import { TABLE, tabled, throws } from './later';
import { GRAIN, POINT } from './light';
import type { Around } from './room';
import type { Scene } from './scene';
import { placed, type M4, type Sight, type Stage } from './stage';
import { type Forest, RAYS } from './tree';

/** Light that glass, water and bare metal gather: bright lines and spots, with the colours of a rainbow at their edges.
 *  Seen from each lamp, a grid of rays goes to every such thing. Each ray is followed through it until it lands on something. There it leaves a soft patch, as long and as wide as the gap to its neighbours has become, and as bright as its light is then spread. The patches are added up in a map that lies on the scene as the shadow maps do.
 *  Over the passes of a traced picture the rays fall in ever new places while the patches get smaller, so lines get sharper without grain (the idea of progressive photon maps, Hachisuka and others, 2008).
 *  A red and a violet ray are followed. All colours in between land between the two. */
const SEND = `${HEAD}${GRAIN}${POINT}${RAYS}${TABLE}uniform mat4 INV;uniform vec4 RECT,LAMP;uniform float WIDTH,SPREAD,SLIP,GRID;uniform vec2 JIG;uniform int WHO;layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;layout(location=2) out vec4 o2;
/** Where a ray lands, with how blurred it is by then. Below 0: nowhere. */
vec4 lands(vec3 o,vec3 d,Hit h,float more,out vec3 tint){tint=vec3(1.);vec3 p=o+d*h.t;float way=length(p-o),soft=0.;if(TT(2,WHO).y<.5){tint=TT(0,WHO).rgb;if(dot(h.n,d)>-.02)return vec4(-1.);d=reflect(d,h.n);p+=h.g*SLIP*.02;soft=TT(0,WHO).a;soft*=soft*.8;NOT_=WHO;h=meet(p,d,1e4,.5);}
  else for(int k=0;k<9;k++){int id=h.stuff;if(id<0||TT(4,id).a>0.)break;float bend=TT(2,id).z*(1.+more),c=dot(h.n,d);bool leaves=c>0.;vec3 n=leaves?-h.n:h.n;c=abs(c);float eta=leaves?bend:1./bend;vec3 e=refract(d,n,eta);bool inside=!leaves;if(dot(e,e)<.01){e=reflect(d,n);inside=true;}else{float f=(1.-bend)/(1.+bend),g=pow(1.-min(c,abs(dot(e,n))),5.);f*=f;tint*=1.-(f+(1.-f)*g);}
    d=normalize(e);p-=d*SLIP*.02;LEFT_=id;CLOSE_=SLIP*.05;h=meet(p,d,1e4,.5);LEFT_=-1;if(inside&&h.stuff>=0)tint*=exp(-TT(2,id).w*(1.-TT(0,id).rgb)*h.t*3.);if(h.stuff>=0&&TT(4,h.stuff).a<=0.)p+=d*h.t;}
  float e=below(p,d);if(e>0.&&(h.stuff<0||e<h.t)&&fades(p+d*e)>.01)h.t=e;else if(h.stuff<0||TT(4,h.stuff).a<=0.)return vec4(-1.);return vec4(p+d*h.t,h.t*((LAMP.w>.5?WIDTH/max(way,.05):WIDTH)*.6+soft)+1e-5);}
void main(){vec2 q=RECT.xy+(floor(gl_FragCoord.xy)+.5+JIG)/GRID*RECT.zw;vec4 a=INV*vec4(q,-1.,1.),b=INV*vec4(q,1.,1.);vec3 o=a.xyz/a.w,d=normalize(b.xyz/b.w-o);if(LAMP.w>.5)o=LAMP.xyz;o0=o1=o2=vec4(-1.);Hit h=meet(o,d,1e4,.5);if(h.stuff!=WHO)return;vec3 t,u;o0=lands(o,d,h,-SPREAD*.5,t);if(SPREAD>0.){NOT_=-1;o2=lands(o,d,h,SPREAD*.5,u);t=(t+u)*.5;}else o2=o0;o1=vec4(t,1.);}`;
const DROP = `${HEAD}uniform sampler2D P0,P1,T0;uniform mat4 M;uniform vec4 D,PLACE;uniform vec3 SIDE;uniform float CELL,TEXEL,MANYW,KEEN;uniform int GRID;out vec2 c;out vec3 e;out float z;
bool at(ivec2 i,float f,out vec4 q){if(min(i.x,i.y)<0||max(i.x,i.y)>=GRID)return false;vec4 a=texelFetch(P0,i,0),b=texelFetch(P1,i,0);if(a.w<0.||b.w<0.)return false;q=M*mix(vec4(a.xyz,1.),vec4(b.xyz,1.),f);q.xy/=q.w;return true;}
/** How far it is to the neighbours. Where one of them landed on something else, only the other counts. */
vec2 gap(ivec2 i,ivec2 s,float f,vec2 q,vec2 none){vec4 a,b;bool l=at(i-s,f,a),r=at(i+s,f,b);if(!l&&!r)return none;vec2 x=q-a.xy,y=b.xy-q;if(!l)return y;if(!r)return x;float m=dot(x,x),n=dot(y,y);return m>n*9.?y:n>m*9.?x:(x+y)*.5;}
vec3 hue(float t){vec3 a=(t-vec3(.12,.47,.84))/vec3(.2,.17,.17);vec3 h=exp(-a*a);h.r+=.22*exp(-pow((t-1.)/.1,2.));return h;}
void main(){int n=GRID*GRID,k=gl_InstanceID%n,w=gl_InstanceID/n;ivec2 i=ivec2(k%GRID,k/GRID);float f=MANYW>1.?(float(w)+.5)/MANYW:.5;vec4 q;gl_Position=vec4(2.,2.,2.,1.);c=vec2(0.);e=vec3(0.);z=0.;if(!at(i,f,q))return;
  vec4 p0=texelFetch(P0,i,0),p1=texelFetch(P1,i,0);vec3 p=mix(p0.xyz,p1.xyz,f);vec4 s=M*vec4(p+SIDE*mix(p0.w,p1.w,f),1.);float soft=max(length(s.xy/s.w-q.xy),TEXEL);vec2 a=gap(i,ivec2(1,0),f,q.xy,vec2(CELL,0.))*.62*KEEN,b=gap(i,ivec2(0,1),f,q.xy,vec2(0.,CELL))*.62*KEEN;
  /* Between two colours nothing stays dark. */vec2 h=vec2(0.);if(MANYW>1.){vec4 e0=M*vec4(p0.xyz,1.),e1=M*vec4(p1.xyz,1.);h=(e1.xy/e1.w-e0.xy/e0.w)/MANYW*.6;}
  float xx=a.x*a.x+b.x*b.x+h.x*h.x+soft*soft,yy=a.y*a.y+b.y*b.y+h.y*h.y+soft*soft,xy=a.x*a.y+b.x*b.y+h.x*h.y,m=(xx+yy)*.5,r=sqrt((xx-yy)*(xx-yy)*.25+xy*xy),l1=min(sqrt(m+r),.4),l2=min(sqrt(max(m-r,soft*soft*.5)),.4);vec2 v=abs(xy)>1e-12?normalize(vec2(xy,m+r-xx)):xx>=yy?vec2(1.,0.):vec2(0.,1.);
  e=texelFetch(T0,i,0).rgb*CELL*CELL/(6.2831853*l1*l2*.956);if(MANYW>1.){vec3 all=vec3(0.);for(float j=0.;j<MANYW;j++)all+=hue((j+.5)/MANYW);e*=hue(f)/all;}if(max(e.r,max(e.g,e.b))<.003)return;c=(vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.)*2.5;z=dot(vec4(p,1.),D);q.xy+=v*c.x*l1+vec2(-v.y,v.x)*c.y*l2;gl_Position=vec4(q.xy*PLACE.z+PLACE.xy,0.,1.);}`;
const PATCH = `${HEAD}in vec2 c;in vec3 e;in float z;uniform vec4 PLACE,TILE;out vec4 o;void main(){vec2 u=gl_FragCoord.xy*TILE.w;if(dot(c,c)>6.25||any(lessThan(u,TILE.xy))||any(greaterThan(u,TILE.xy+TILE.z)))discard;vec3 l=e*exp(-.5*dot(c,c));o=vec4(l,dot(l,vec3(.3333))*z);}`;
const FILL = '#version 300 es\nlayout(location=0) in vec2 p;out vec2 u;void main(){u=p*.5+.5;gl_Position=vec4(p,1.,1.);}';
const times = (m: ArrayLike<number>, p: number[]) => [0, 1, 2, 3].map((r) => m[r] * p[0] + m[4 + r] * p[1] + m[8 + r] * p[2] + m[12 + r]);
const back = (m: ArrayLike<number>): M4 => { const a = Array.from({ length: 4 }, (_, r) => [m[r], m[4 + r], m[8 + r], m[12 + r], ...[0, 1, 2, 3].map((c) => +(c === r))]); for (let c = 0; c < 4; c++) { let p = c; for (let r = c; r < 4; r++) if (Math.abs(a[r][c]) > Math.abs(a[p][c])) p = r; [a[c], a[p]] = [a[p], a[c]]; const d = a[c][c] || 1e-12; a[c] = a[c].map((x) => x / d); for (let r = 0; r < 4; r++) if (r !== c) { const k = a[r][c]; a[r] = a[r].map((x, i) => x - k * a[c][i]); } } const o = new Float32Array(16); for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) o[c * 4 + r] = a[r][4 + c]; return o; };

export class Focus {
  private map?: Tex; private hits: Tex[] = []; private empty?: WebGLVertexArrayObject; private sig = ''; private vals: Record<string, Val> = { CAUS: 0 };
  constructor(private gpu: Gpu, private stage: Stage) {}
  drop() { this.gpu.free(this.map, ...this.hits); if (this.empty) this.gpu.g.deleteVertexArray(this.empty); this.map = this.empty = undefined; this.hits = []; this.sig = ''; }
  /** Makes the map anew if something has changed, or for every \`pass\` of a traced picture, each time with other rays. */
  follow(s: Scene, at: Sight, all: Around, forest: Forest, pass = -1, /** The last map will do, if there is one. */ late = false, /** For a picture that is kept, not for one of a film at play: more rays, so that thin lines stay thin. */ fine = false): Record<string, Val> {
    const much = s.caustics ?? 0, who = much > 0 ? s.things.slice(0, 32).map((t, i) => [t, i] as const).filter(([t]) => throws(t)) : []; if (!who.length || !s.lamps.length) return (this.vals = { CAUS: 0 });
    const spread = Math.max(0, s.rainbow ?? 0) * 0.13, sig = JSON.stringify([this.stage.drawn, much > 0, spread, pass, fine, who.map(([t]) => [t.stuff.clear, t.stuff.bend, t.stuff.deep, t.stuff.colour, t.stuff.rough, t.stuff.metal]), s.lamps.map((l) => l.wide)]); if (sig === this.sig || (late && this.vals.CAUS)) return { ...this.vals, CMUCH: much }; this.sig = sig;
    const { gpu, stage } = this, g = gpu.g, small = stage.small, N = (small ? 88 : 160) * (fine ? 2 : 1), KEEN = pass < 0 ? 1 : Math.max(0.4, (pass + 1) ** -0.25), K = spread > 0 ? (small ? 7 : 11) : 1, lamps = s.lamps.slice(0, 4), one = lamps.length === 1, side = small ? 1024 : 2048, tile = one ? 1 : 0.5, LM = at.vals.LM as Float32Array, CM = new Float32Array(64), CD = new Float32Array(16);
    this.map ??= gpu.tex(side, side, 'rgba16'); if (this.hits[0]?.w !== N) { gpu.free(...this.hits); this.hits = [gpu.tex(N, N, 'rgba32', { soft: false }), gpu.tex(N, N, 'rgba16', { soft: false }), gpu.tex(N, N, 'rgba32', { soft: false })]; } this.empty ??= g.createVertexArray()!; gpu.into([this.map]); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT);
    const send = gpu.prog(FILL, SEND), drop = gpu.prog(DROP, PATCH); if (!send || !drop) return (this.vals = { CAUS: 0 }); const table = tabled(s, at, all, forest), jig = pass < 0 ? [0, 0] : [((pass * 0.7548777) % 1) - 0.5, ((pass * 0.5698403) % 1) - 0.5];
    lamps.forEach((l, i) => {
      const m = LM.slice(i * 16, i * 16 + 16), boxes = who.map(([t, k]) => { const [lo, hi] = stage.boundsOf(t.net), at_ = placed(t); let x0 = 9, x1 = -9, y0 = 9, y1 = -9; for (let c = 0; c < 8; c++) { const p = times(m, times(at_, [c & 1 ? hi[0] : lo[0], c & 2 ? hi[1] : lo[1], c & 4 ? hi[2] : lo[2]])), [x, y] = [p[0] / p[3], p[1] / p[3]]; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } return { k, x: (x0 + x1) / 2, y: (y0 + y1) / 2, r: Math.max(x1 - x0, y1 - y0) / 2 + 1e-4 }; }).filter((b) => b.r < 2).sort((a, b) => b.r - a.r).slice(0, small ? 4 : 8); if (!boxes.length) return;
      // The map only covers where gathered light can be.
      const lo = [0, 1].map((a) => Math.max(-1, Math.min(...boxes.map((b) => (a ? b.y : b.x) - b.r * 4.5)))), hi = [0, 1].map((a) => Math.min(1, Math.max(...boxes.map((b) => (a ? b.y : b.x) + b.r * 4.5)))), half = Math.max(hi[0] - lo[0], hi[1] - lo[1]) / 2, mid = [0, 1].map((a) => (hi[a] + lo[a]) / 2), M = Float32Array.from(m); for (let c = 0; c < 4; c++) for (let a = 0; a < 2; a++) M[c * 4 + a] = (m[c * 4 + a] - mid[a] * m[c * 4 + 3]) / half; CM.set(M, i * 16);
      const inv = back(m), p0 = times(inv, [0, 0, -1]), p1 = times(inv, [0, 0, 1]), px = times(inv, [0.01, 0, 0]), pz = times(inv, [0, 0, 0]), unit = (v: number[]) => { const n = Math.hypot(...v) || 1; return v.map((x) => x / n); }, d = unit([0, 1, 2].map((e) => p1[e] / p1[3] - p0[e] / p0[3])), x = unit([0, 1, 2].map((e) => px[e] / px[3] - pz[e] / pz[3])), sun = l.kind === 'sun'; CD.set([...d, -(d[0] * at.mid[0] + d[1] * at.mid[1] + d[2] * at.mid[2])], i * 4);
      const place = [((i & 1) + 0.5) * tile * 2 - 1, ((i >> 1) + 0.5) * tile * 2 - 1, tile], wide = sun ? Math.tan((Math.max(0.05, l.wide ?? 1.5) * Math.PI) / 180) : Math.max(0.002, l.wide ?? 0.2);
      for (const b of boxes) {
        g.disable(g.BLEND); gpu.into(this.hits); gpu.use(send, { ...table, INV: inv, RECT: [b.x - b.r, b.y - b.r, b.r * 2, b.r * 2], LAMP: [...l.pos, sun ? 0 : 1], WIDTH: wide, SPREAD: (s.things[b.k].stuff.clear ?? 0) > 0.5 ? spread : 0, GRID: N, JIG: jig, WHO: b.k }); gpu.cover();
        const k = (s.things[b.k].stuff.clear ?? 0) > 0.5 ? K : 1; gpu.into([this.map!]); g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE); gpu.use(drop, { P0: this.hits[0], T0: this.hits[1], P1: this.hits[2], M, D: CD.slice(i * 4, i * 4 + 4), SIDE: x, PLACE: [...place, 0], TILE: [(i & 1) * tile, (i >> 1) * tile, tile, 1 / side], CELL: (b.r * 2) / N / half, TEXEL: (pass < 0 ? 1.5 : 1.1) / (side * tile), MANYW: k, GRID: N, KEEN }); g.bindVertexArray(this.empty!); g.drawArraysInstanced(g.TRIANGLE_STRIP, 0, 4, N * N * k); g.disable(g.BLEND);
      }
    });
    gpu.tidy(); return (this.vals = { CAU: this.map, CM, CD, CAUS: 1, CTILE: tile, CTOL: at.R * 0.07, CMUCH: much });
  }
}
