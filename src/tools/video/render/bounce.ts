import type { Gpu, Tex, Val } from './gpu';
import { cardSize, KEPT } from './cards';
import { TABLE } from './later';
import { BOUNCE, GRAIN, LAMPS, POINT } from './light';
import { ROOM, type Around } from './room';
import type { Net, Scene, V3 } from './scene';
import { floorOf, placed, SHADOWS, type Stage } from './stage';
import { RAYS } from './tree';

/** Light that goes from thing to thing: a red wall makes the floor in front of it red, and a sign that glows lights the street.
 *  Every point of a smaller picture sends one ray or a few to where its light may come from. Neighbours look in other directions, always the same ones, and share what they found with whoever lies on the same surface. Nothing is taken over from the picture before, so nothing trails behind, a cut from camera to camera is right at once, and a moment looks the same however one came to it.
 *  What a ray finds has to know its own light. The lamps are asked right there. What comes to it from further things and from the sky is kept on cards: six small pictures for each thing, one for each side of the box around it. They are only made anew when something moves or the light changes, not when the camera does.
 *  Read, not copied: Lumen keeps light on cards too (Epic's documentation and the talk by Wright and others, 2022); neighbours that look in other directions are from Keller and Heidrich, 2001. */
const G1 = 0.7548776662, G2 = 0.569840291;
const FIND = `${GRAIN}${POINT}${ROOM}${BOUNCE}${LAMPS}${SHADOWS}${RAYS}${TABLE}uniform sampler2D CARDS;uniform int CATCH;${KEPT(false)}
/** Things that glow, up to eight. They are looked for on purpose, or a small one would only be found by luck. */
uniform int GLOWN,PLACES;uniform int GLOWS[8];uniform sampler2D SKIN;
bool sought(int i){for(int k=0;k<GLOWN;k++)if(GLOWS[k]==i)return true;return false;}
vec3 lamps_(vec3 p,vec3 n){vec3 c=vec3(0.);for(int i=0;i<MANY;i++){float f;vec4 l=lamp(i,p,f);float k=dot(n,l.xyz)*l.w;if(k>0.)c+=LC[i].rgb*k*glance(i,p+n*SLIP);}return c;}
/** Which way to look: more often to where a surface gets most of its light from. */
vec3 way(vec3 n,vec2 r){float z=1.-2.*r.y,a=r.x*6.2831853,q=sqrt(max(0.,1.-z*z));return normalize(n+vec3(cos(a)*q,z,sin(a)*q)*.998);}
/** Numbers that fill a square evenly, however many of them are taken. */
vec2 spread(int i){uint k=uint(i+1);return vec2(k*uvec2(${Math.round(G1 * 2 ** 32)}u,${Math.round(G2 * 2 ** 32)}u))/4294967296.;}
/** What comes from a side: the light of the first thing there, and that of the sky as far as \`open_\` says. */
vec3 comes(vec3 from,vec3 d,float dice,float open_){vec3 left=vec3(1.),o=from;for(int k=0;k<3;k++){Hit h=meet(o,d,1e4,dice);float e=below(o,d);
  if(e>0.&&(h.stuff<0||e<h.t)){vec3 q=o+d*e,u=vec3(0.,1.,0.);float f=CATCH>0?0.:fades(q);return left*(f>0.?earth().base*(lamps_(q,u)+sky(u))*f:vec3(0.))+left*open_*(1.-f)*room(d,.5);}
  if(h.stuff<0)return left*open_*room(d,.5);vec3 q=o+d*h.t,n=dot(h.n,d)>0.?-h.n:h.n;
  if(TT(2,h.stuff).y>.5){/* Light goes through glass and water. */left*=TT(4,h.stuff).rgb;o=q+d*SLIP*.1;continue;}
  vec3 g=TT(3,h.stuff).rgb;if(GLOWN>0&&g.r+g.g+g.b>0.&&sought(h.stuff))g=vec3(0.);return left*(g+TT(0,h.stuff).rgb*(lamps_(q,n)+kept(h.stuff,q,n)));}return vec3(0.);}
/** The light of the things that glow. A few of their places are weighed as if nothing were in between, and one of them, the brighter the likelier, is asked whether anything is. (Resampling: Talbot, Cline and Egbert, 2005.) */
vec3 glows(vec3 p,vec3 n,int at,float dice){vec3 all=vec3(0.),to=vec3(0.);float w=0.,far=0.;int is=-1,m=PLACES/GLOWN;float share=1./float(m);
  for(int j=0;j<GLOWN;j++){vec3 g=TT(3,GLOWS[j]).rgb;for(int k=0;k<m;k++){int e=(at*m+k)&255;vec4 a=texelFetch(SKIN,ivec2(e*2,j),0),b=texelFetch(SKIN,ivec2(e*2+1,j),0);vec3 d=a.xyz-p;float l=dot(d,d),r=sqrt(l),z=dot(n,d),c=-dot(b.xyz,d);if(z<=0.||c<=0.)continue;vec3 v=g*z*c*a.w*share/(l*(l*PI+a.w*share));float q=max(v.r,max(v.g,v.b));all+=v;w+=q;float s=q/w;if(dice<s){dice/=s;to=d/r;far=r;is=GLOWS[j];}else dice=(dice-s)/(1.-s);}}
  if(is<0)return vec3(0.);Hit h=meet(p,to,1e4,.5);return h.stuff!=is&&h.t<far-SLIP*.3?vec3(0.):all;}
/** Mean of a few looks from a place, the first with this number. */
vec3 looks(vec3 p,vec3 n,int at,int step_,int many,float open_){vec3 s=vec3(0.);for(int k=0;k<many;k++){int i=at+k*step_;vec2 r=spread(i);s+=min(comes(p,way(n,r),fract(r.x*7.+r.y*3.),open_),vec3(24.));if(GLOWN>0)s+=glows(p,n,i,fract(r.x*3.+r.y*11.));}return s/float(many);}
/** A number for each point of a square of eight by eight, as far apart for neighbours as can be. */
int own(ivec2 p){int a=p.x^p.y,b=p.y;return ((a&1)<<5)|((b&1)<<4)|((a&2)<<2)|((b&2)<<1)|((a&4)>>1)|((b&4)>>2);}
`;
/** Where the points of the cards lie: the first place of the thing itself that is met from that side of its box. */
const SPOTS = `${FIND}layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;void main(){ivec2 f=ivec2(gl_FragCoord.xy);int i=f.y/CARD,s=f.x/CARD,x=s>>1;vec2 q=(vec2(f%CARD)+.5)/float(CARD)*2.-1.;float g=(s&1)==0?1.:-1.;vec3 u=x==0?vec3(g,q):x==1?vec3(q.x,g,q.y):vec3(q,g),z=vec3(BT(3,i).w,BT(4,i).w,BT(5,i).w),A=BT(3+x,i).xyz,d=-A*g,o=BT(6,i).xyz+BT(3,i).xyz*u.x*z.x+BT(4,i).xyz*u.y*z.y+BT(5,i).xyz*u.z*z.z;
  float back=SLIP*.05+z[x]*.02,left=z[x]*2.+back*2.;o-=d*back;o0=o1=vec4(0.);for(int k=0;k<6;k++){Hit h=meet(o,d,left,.5);if(h.stuff<0)return;if(h.stuff==i){vec3 n=dot(h.n,d)>0.?-h.n:h.n;o0=vec4(o+d*h.t,1.);o1=vec4(n,1.);return;}o+=d*(h.t+SLIP*.01);left-=h.t+SLIP*.01;}}`;
/** One more bounce for all cards. */
const ONCE_MORE = `${FIND}uniform sampler2D P0,P1;uniform int TIME,MANYR;out vec4 o;void main(){ivec2 f=ivec2(gl_FragCoord.xy);vec4 p=texelFetch(P0,f,0);o=vec4(0.);if(p.w<=0.)return;vec3 n=texelFetch(P1,f,0).xyz;o=vec4(looks(p.xyz+n*SLIP*.4,n,own((f+ivec2(0,f.x/CARD*3))&7)+TIME*64,64,MANYR,1.),1.);}`;
/** Neighbours on a card share what they found. Points where nothing of the thing is take what is next to them. */
const SHARE = `uniform sampler2D S,P1;uniform int CARD;out vec4 o;void main(){ivec2 f=ivec2(gl_FragCoord.xy),a=f/CARD*CARD;vec4 s=vec4(0.),n=texelFetch(P1,f,0);for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){ivec2 e=f+ivec2(x,y);if(any(lessThan(e,a))||any(greaterThanEqual(e,a+CARD)))continue;vec4 q=texelFetch(S,e,0);if(q.a<=0.)continue;float k=(x==0?1.:.6)*(y==0?1.:.6);if(n.w>0.){vec4 m=texelFetch(P1,e,0);if(m.w>0.){float c=max(dot(m.xyz,n.xyz),0.);k*=c*c*c*c+.02;}else k*=.02;}s+=vec4(q.rgb,1.)*k;}o=s.a>0.?vec4(s.rgb/s.a,1.):vec4(0.);}`;
const PLACE_ = 'uniform vec3 EYE,AX,AY,AZ;vec3 spot(ivec2 p,float far,vec2 z){vec2 q=(vec2(p)+.5)/z*2.-1.;return EYE+normalize(AZ+AX*q.x+AY*q.y)*far;}';
const LOOK = `${FIND}${PLACE_}uniform sampler2D G;uniform int DIV,FROM,MANYR;uniform float SHARE_;out vec4 o;void main(){ivec2 p=ivec2(gl_FragCoord.xy),z=textureSize(G,0),e=min(p*DIV+(DIV>>1),z-1);vec4 g=texelFetch(G,e,0);o=vec4(0.);if(g.w<=0.)return;vec3 P=spot(e,g.w,vec2(z));o=vec4(looks(P+g.xyz*SLIP*.4,g.xyz,own(p&7)+FROM*64,64,MANYR,0.)*SHARE_,SHARE_);}`;
/** Each point takes part of what those around it found that lie on the same surface. */
const CALM = `${PLACE_}uniform sampler2D S,G;uniform int DIV,W;uniform float NEAR;out vec4 o;void main(){ivec2 p=ivec2(gl_FragCoord.xy),z=textureSize(S,0)-1,y2=textureSize(G,0);vec2 y3=vec2(y2);ivec2 e0=min(p*DIV+(DIV>>1),y2-1);vec4 g=texelFetch(G,e0,0);o=texelFetch(S,p,0);if(g.w<=0.)return;vec3 P=spot(e0,g.w,y3);float w=1.,near=NEAR*g.w*float(W*DIV);vec4 s=o;
  for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){if((x|y)==0)continue;ivec2 e=p+ivec2(x,y)*W;if(any(lessThan(e,ivec2(0)))||any(greaterThan(e,z)))continue;ivec2 e1=min(e*DIV+(DIV>>1),y2-1);vec4 h=texelFetch(G,e1,0);if(h.w<=0.)continue;float n=max(dot(g.xyz,h.xyz),0.);n*=n;n*=n;n*=n;vec3 D=spot(e1,h.w,y3)-P;/* Halves to both sides, at steps of four, two and one: that takes out whatever repeats every eight points. */ float k=(x==0?1.:.5)*(y==0?1.:.5)*n*exp(-abs(dot(D,g.xyz))/near-dot(D,D)/(near*near*600.));s+=texelFetch(S,e,0)*k;w+=k;}o=s/w;}`;
/** Puts it beside what the smaller picture knows already of how free each place is, so that it costs no further picture. */
const BESIDE = `uniform sampler2D S,G,O;uniform int DIV;uniform float MUCH;out vec4 o;void main(){ivec2 p=ivec2(gl_FragCoord.xy);o.a=texelFetch(O,p,0).r;if(DIV==1){o.rgb=texelFetch(S,p,0).rgb*MUCH;return;}vec4 g=texelFetch(G,p,0);o.rgb=vec3(0.);if(g.w<=0.)return;ivec2 z=textureSize(S,0)-1,y=textureSize(G,0)-1;vec2 q=(vec2(p)-.5)/float(DIV),f=fract(q);ivec2 i=ivec2(floor(q));vec3 s=vec3(0.);float w=0.;for(int k=0;k<4;k++){ivec2 e=ivec2(k&1,k>>1),a=clamp(i+e,ivec2(0),z);vec4 h=texelFetch(G,min(a*DIV+(DIV>>1),y),0);if(h.w<=0.)continue;float n=max(dot(h.xyz,g.xyz),0.);n*=n;n*=n;float x=((e.x>0?f.x:1.-f.x)*(e.y>0?f.y:1.-f.y)+.01)*(n+1e-4)*exp(-abs(h.w-g.w)/(g.w*.02))+1e-9;s+=texelFetch(S,a,0).rgb*x;w+=x;}o.rgb=w>0.?s/w*MUCH:vec3(0.);}`;

/** Light from all around without what the floor throws back, where there is a floor: rays find that one themselves. */
const bared = new WeakMap<Float32Array, Around>();
export const bare = (all: Around, s: Scene): Around => {
  if (!floorOf(s) && s.ground.kind !== 'solid') return all; const had = bared.get(all.soft); if (had) return had; const from = (d: V3): V3 => (d[1] < 0 ? [0, 0, 0] : all.from([d[0], Math.max(d[1], 0.021), d[2]])), nine = new Float64Array(27), W = 48, H = 24;
  for (let y = H / 2; y < H; y++) { const b = ((y + 0.5) / H - 0.5) * Math.PI, c = Math.cos(b), area = c * (Math.PI / H) * ((2 * Math.PI) / W); for (let x = 0; x < W; x++) { const a = ((x + 0.5) / W) * Math.PI * 2 - Math.PI, d: V3 = [Math.sin(a) * c, Math.sin(b), Math.cos(a) * c], l = from(d), [p, q, r] = d, n = [0.282095, 0.488603 * q, 0.488603 * r, 0.488603 * p, 1.092548 * p * q, 1.092548 * q * r, 0.315392 * (3 * r * r - 1), 1.092548 * p * r, 0.546274 * (p * p - q * q)]; for (let k = 0; k < 9; k++) for (let i = 0; i < 3; i++) nine[k * 3 + i] += l[i] * n[k] * area; } }
  const soft = new Float32Array(36), dull = [1, 2 / 3, 2 / 3, 2 / 3, 0.25, 0.25, 0.25, 0.25, 0.25]; for (let k = 0; k < 9; k++) for (let i = 0; i < 3; i++) soft[k * 4 + i] = nine[k * 3 + i] * dull[k]; const made = { ...all, soft, from }; bared.set(all.soft, made); return made;
};
const COPY = 'uniform sampler2D S;out vec4 o;void main(){o=texelFetch(S,ivec2(gl_FragCoord.xy)-ivec2(16,0),0);}';
/** Places spread evenly over a net, 256 of them, in an order in which any few of them lie far apart, with the way each faces, and how large the skin is. */
const skins = new WeakMap<Net, { is: string; area: number; d: Float32Array }>();
const skinOf = (n: Net) => {
  const is = `${n.moved},${n.made}`, had = skins.get(n); if (had?.is === is) return had; const { x, tris: t } = n, many = t.length / 3, sum = new Float64Array(many), ways = new Float32Array(many * 3); let area = 0; for (let i = 0; i < many; i++) { const [a, b, c] = [t[i * 3] * 4, t[i * 3 + 1] * 4, t[i * 3 + 2] * 4], w = cross([x[b] - x[a], x[b + 1] - x[a + 1], x[b + 2] - x[a + 2]], [x[c] - x[a], x[c + 1] - x[a + 1], x[c + 2] - x[a + 2]]), l = Math.hypot(...w), f = n.face, out = w[0] * f[a] + w[1] * f[a + 1] + w[2] * f[a + 2] < 0 ? -1 : 1; ways.set(w.map((q) => (q / (l || 1)) * out), i * 3); sum[i] = area += l / 2; }
  const d = new Float32Array(256 * 6); for (let k = 0, i = 0; k < 256; k++) { const at = ((k + 0.5) / 256) * area; while (i < many - 1 && sum[i] < at) i++; let to = 0; for (let b = 0; b < 8; b++) if (k & (1 << b)) to |= 128 >> b; const r = Math.sqrt((k * 0.7548776662 + 0.5) % 1), q = (k * 0.569840291 + 0.5) % 1, u = [1 - r, r * (1 - q), r * q]; for (let e = 0; e < 3; e++) { d[to * 6 + e] = u[0] * x[t[i * 3] * 4 + e] + u[1] * x[t[i * 3 + 1] * 4 + e] + u[2] * x[t[i * 3 + 2] * 4 + e]; d[to * 6 + 3 + e] = ways[i * 3 + e]; } }
  const made = { is, area, d }; skins.set(n, made); return made;
};
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
/** How many looks: for a film that plays, for one that stands still, and for an export. */
export type Care = 'live' | 'still' | 'exact';

export class Bounced {
  private spots: Tex[] = []; private cards: Tex[] = []; private pics: Tex[] = []; private out?: Tex; private sig = ''; private stood = ''; private laid?: Tex; private glow: Record<string, Val> = {}; card = 0;
  constructor(private gpu: Gpu, private stage: Stage) {}
  drop() { this.gpu.free(...this.spots, ...this.cards, ...this.pics, this.out, this.skin); this.skin = undefined; this.spots = []; this.cards = []; this.pics = []; this.out = undefined; this.sig = this.stood = ''; }
  private skin?: Tex; private shone = '';
  /** Which things glow, the strongest first, and places on the skin of each. */
  private glowing(s: Scene, where: string): Record<string, Val> {
    const l = s.things.map((t, i): [number, number] => [i, t.catch || t.seen === false ? 0 : Math.max(...(t.stuff.glow ?? [0]))]).filter((x) => x[1] > 0).sort((a, b) => b[1] - a[1]).slice(0, 8).map((x) => x[0]); if (!l.length) return { GLOWN: 0 };
    const sig = `${where}/${l}`; if (sig !== this.shone || !this.skin) { this.shone = sig; const d = new Float32Array(512 * 8 * 4); l.forEach((i, k) => { const t = s.things[i], m = placed(t), at = skinOf(t.low ?? t.net), big = Math.hypot(m[0], m[1], m[2]); for (let q = 0; q < 256; q++) { const [x, y, z, a, b, c] = at.d.subarray(q * 6, q * 6 + 6); d.set([m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14], at.area * big * big, (m[0] * a + m[4] * b + m[8] * c) / big, (m[1] * a + m[5] * b + m[9] * c) / big, (m[2] * a + m[6] * b + m[10] * c) / big, 0], (k * 512 + q * 2) * 4); } }); if (this.skin) this.gpu.rows(this.skin, 0, 8, d); else this.skin = this.gpu.tex(512, 8, 'rgba32', { data: d }); }
    return { GLOWN: l.length, GLOWS: Int32Array.from([...l, ...Array(8 - l.length).fill(0)]), SKIN: this.skin, PLACES: this.stage.small ? 16 : 32 };
  }
  /** Makes the cards fit the scene. `where` says in a word how everything stands, `light` how it is lit. */
  follow(s: Scene, vals_: Record<string, Val>, table: Tex, where: string, light: string, care: Care) {
    const { gpu } = this, things = s.things.length, vals = { ...vals_, ...(this.glow = this.glowing(s, where)) }, K = (this.card = cardSize(things, this.stage.small)), W = 6 * K, H = K * things; if (this.cards[0]?.w !== W || this.cards[0].h !== H) { gpu.free(...this.spots, ...this.cards); this.spots = [gpu.tex(W, H, 'rgba32'), gpu.tex(W, H, 'rgba16', { soft: false })]; this.cards = [gpu.tex(W, H, 'rgba16', { soft: false }), gpu.tex(W, H, 'rgba16', { soft: false })]; this.sig = this.stood = ''; }
    const sig = `${where}/${light}/${care}`; if (sig === this.sig && table === this.laid) return; this.laid = table; this.sig = sig; if (where !== this.stood) { this.stood = where; gpu.run(SPOTS, this.spots, { ...vals, CARD: K, GLOWN: 0 }); }
    let [a, b] = this.cards; const [P0, P1] = this.spots, g = gpu.g; gpu.into([a]); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT); const [times, many] = care === 'live' ? (this.stage.small ? [2, 4] : [3, 8]) : [4, 16];
    for (let i = 0; i < times; i++) { gpu.run(ONCE_MORE, [b], { ...vals, CARD: K, CARDS: a, P0, P1, TIME: i, MANYR: many }); [a, b] = [b, a]; for (let k = 0; k < (i === times - 1 ? 3 : 1); k++) { gpu.run(SHARE, [b], { S: a, P1, CARD: K }); [a, b] = [b, a]; } } this.cards = [a, b];
    /* What mirrors them reads them beside the table. */ gpu.into([table]); g.viewport(16, 0, W, H); gpu.pass(COPY, { S: a });
  }
  /** Works out how much light comes to each point of the smaller picture from other things. Gives that beside how free each place is. */
  look(s: Scene, vals: Record<string, Val>, half: { G: Tex; open: Tex }, care: Care): Tex {
    const { gpu, stage } = this, g = gpu.g, all = { ...vals, ...this.glow }, { w, h } = half.G, DIV = stage.small && care === 'live' ? 2 : 1, W = Math.ceil(w / DIV), H = Math.ceil(h / DIV); if (this.pics[0]?.w !== W || this.pics[0].h !== H) { gpu.free(...this.pics); this.pics = [gpu.tex(W, H, 'rgba16', { soft: false }), gpu.tex(W, H, 'rgba16', { soft: false })]; } if (this.out?.w !== w || this.out.h !== h) { gpu.free(this.out); this.out = gpu.tex(w, h, 'rgba16', { soft: false }); }
    let [a, b] = this.pics; const [turns, many] = care === 'live' ? [1, stage.small ? 1 : 2] : care === 'still' ? [2, 4] : [stage.small ? 2 : 3, 4], q: Record<string, Val> = { ...all, CARD: this.card, CARDS: this.cards[0], G: half.G, DIV, MANYR: many, SHARE_: 1 / turns };
    for (let i = 0; i < turns; i++) { if (i) { g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE); } gpu.run(LOOK, [a], { ...q, FROM: i * many }, 0, i > 0); g.disable(g.BLEND); if (care === 'exact') g.finish(); }
    for (const k of care === 'live' ? [8, 4, 2, 1] : [8, 4, 2, 1, 2, 1]) { gpu.run(CALM, [b], { EYE: vals.EYE, AX: vals.AX, AY: vals.AY, AZ: vals.AZ, S: a, G: half.G, DIV, W: k, NEAR: 0.004 }); [a, b] = [b, a]; }
    gpu.run(BESIDE, [this.out], { S: a, G: half.G, O: half.open, DIV, MUCH: s.bounce ?? 0 }); return this.out;
  }
}
