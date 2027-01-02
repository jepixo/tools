import { type Card, type Tex, type V3, type Val } from '../fire/grid';
import { towards, type View } from '../fire/look';
import type { WaterWork } from '../water/waters';
import type { Froth } from '../water/foam';
import { FILM, LAMPS } from './light';
import { ROOM } from './room';
import type { Tex as Mine } from './gpu';
import type { Lamp, Scene } from './scene';
import { SHADOWS } from './stage';

/** What the camera sees, as the foam needs it: how far away it is and whether that is something solid, the picture as light, and where foam lies: how much of the water it covers, how thick it is, and which way it leans. */
const LIES = `uniform sampler2D FAR,PIC,F,LAY,WAY,NET;uniform Grid M;uniform vec3 EYE,AX,AY,AZ,C0,C1,C2,T,SZ;uniform float H,SCALE,NETM,TURNS,EXPO;layout(location=0) out vec4 o;layout(location=1) out vec4 o2;layout(location=2) out vec4 o3;
vec4 foam(vec3 p){vec2 q=p.xz/vec2(M.n.xz);float c=texture(LAY,q).x;if(c<.02)return vec4(0.);vec2 lean=vec2(0.);vec4 w=texture(WAY,q)*H*2.;vec2 x=(p.xz-2.)*H;float a=0.;for(int i=0;i<2;i++){vec2 y=(x-(i==0?w.xy:w.zw))/NETM+float(i)*.37;vec3 f=texture(NET,y*1.6).xyz,g=texture(NET,y.yx*.45+.2).xzy;float part=i==0?1.-TURNS:TURNS;a+=max(f.x*.8,g.x)*part;lean+=((f.yz-.5)*1.2+(g.yz-.5)*1.6)*part;}a=clamp((a-.25)*1.45,0.,1.);
  c=1.25*(1.-exp(-max(0.,c-.07)));float k=1.04-c*1.05;return vec4(smoothstep(k,k+.3,a),c*(.35+.75*a),lean);}
void main(){o=o3=vec4(0.);vec4 s=texture(PIC,u);o2=vec4(mix(s.rgb/12.92,pow((s.rgb+.055)/1.055,vec3(2.4)),step(vec3(.04045),s.rgb))/EXPO,s.a);vec4 g=texture(FAR,u);if(g.w<=0.)return;vec2 e=u*2.-1.;vec3 d=EYE+normalize(AZ+AX*e.x+AY*e.y)*g.w-T,p=(vec3(dot(d,C0),dot(d,C1),dot(d,C2))/(SCALE*SCALE)+vec3(SZ.x*.5,0.,SZ.z*.5))/H+2.;
  bool in_=all(greaterThan(p,vec3(1.)))&&all(lessThan(p,vec3(M.n)-1.));bool wet=in_&&abs(tri(F,p,M).x)<2.2;o=vec4(g.w/SCALE,wet?0.:1.,0.,0.);if(!wet)return;float up=dot(g.xyz,C1)/SCALE;vec4 f=foam(p);o3=vec4(f.x*smoothstep(-.2,.35,up)*(1.-.35*exp(-f.y*2.)),f.yzw);}`;
/** Foam and drops with the light of the scene. Drawn looks get one shape with a firm border, in two tones. */
export const LIT_FOAM = (lined: boolean) => `in vec2 u;${LAMPS}${ROOM}${SHADOWS}${FILM}uniform sampler2D FAR,FOAM,FLY;uniform vec3 EYE,AX,AY,AZ,C0,C2;uniform float EXPO,SCALE;out vec4 o;void main(){o=vec4(0.);vec4 f=texture(FOAM,u),g=texture(FAR,u),y=texture(FLY,u);
  if(f.x>.003&&g.w>0.){vec2 e=u*2.-1.;vec3 P=EYE+normalize(AZ+AX*e.x+AY*e.y)*g.w,n=normalize(g.xyz+vec3(0.,.3,0.)-(C0*f.z+C2*f.w)/SCALE*.6),c=sky(n)*.8;for(int i=0;i<MANY;i++){float q;vec4 l=lamp(i,P,q);float k=max(0.,(dot(n,l.xyz)+.35)/1.35)*l.w;if(k>0.)c+=LC[i].rgb*k*seen(i,P+g.xyz*SLIP*3.);}
    ${lined ? 'float w=max(fwidth(f.x),1e-3)*.8,a=smoothstep(.34-w,.34+w,f.x),b=dot(c,vec3(.3,.59,.11))*EXPO,v=max(fwidth(b),1e-3)*.8;c=srgb(film(c*EXPO));c=mix(mix(c,vec3(.62,.72,.86)*max(b,.25)*1.3,.5),mix(c,vec3(.98,.99,1.),.7),smoothstep(.42-v,.42+v,b));o=vec4(min(c,1.)*a,a);' : 'o=vec4(srgb(film(c*.8*EXPO)),1.)*f.x;'}}
  if(y.a>1e-4){float a=1.-exp(-y.a);vec3 c=srgb(film(y.rgb/y.a*EXPO));${lined ? 'float w=max(fwidth(a),1e-3)*.8;a=smoothstep(.3-w,.3+w,a);c=mix(c,vec3(.95,.98,1.),.6);' : ''}o=vec4(c,1.)*a+o*(1.-a);}}`;

/** White water in a 3D Scene: foam that lies on the water, and drops and bubbles that fly and rise. Things hide it, and the lamps of the scene light it. */
export class White {
  private t: Tex[] = []; private fly?: Tex; key = ''; /** The finished layer. */ done?: Mine;
  constructor(private card: Card) {}
  drop() { this.card.free(...this.t, this.fly); this.t = []; this.fly = this.done = undefined; this.key = ''; }
  /** Works out where it is. `at` says where the water stands, as twelve numbers. Gives what `LIT_FOAM` asks for. */
  find(water: WaterWork, k: Froth, look: { smooth: number; drop: number; deep: number }, scene: Scene, at: Float32Array, view: View, far: Tex, pic: Tex, w: number, h: number): { vals: Record<string, Tex | number | ArrayLike<number>>; part?: number[] } | undefined {
    const { card } = this, x = water.white(k); if (!x) return undefined; if (this.fly?.w !== w || this.fly.h !== h) { this.drop(); this.t = [card.tex(w, h, 'rgba16', false), card.tex(w, h), card.tex(w, h)]; this.fly = card.tex(w, h); } const { grid, far: field, h: H, size } = water.surface(look), cols = [0, 1, 2].map((i) => [at[i * 3], at[i * 3 + 1], at[i * 3 + 2]] as V3), T: V3 = [at[9], at[10], at[11]], scale = Math.hypot(...cols[0]), dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], turn = (d: V3): V3 => cols.map((c) => dot(c, d) / scale) as V3, W = view.tall * (w / h), mul = (a: V3, q: number) => a.map((y) => y * q) as V3;
    // Only the part of the picture where its box is can get something.
    let part: number[] | undefined = [1, 1, 0, 0]; for (let c = 0; c < 8 && part; c++) { const p = [(c & 1 ? 0.5 : -0.5) * size[0], c & 2 ? size[1] : 0, (c & 4 ? 0.5 : -0.5) * size[2]], d = T.map((q, i) => q + cols[0][i] * p[0] + cols[1][i] * p[1] + cols[2][i] * p[2] - view.eye[i]) as V3, z = dot(d, view.z); if (z < 0.05) { part = undefined; break; } const a = [(dot(d, view.x) / z / W) * 0.5 + 0.5, (dot(d, view.y) / z / view.tall) * 0.5 + 0.5]; part = [Math.min(part[0], a[0] - 0.02), Math.min(part[1], a[1] - 0.02), Math.max(part[2], a[0] + 0.02), Math.max(part[3], a[1] + 0.02)]; } part = part?.map((q) => Math.min(1, Math.max(0, q))); if (part && (part[0] >= part[2] || part[1] >= part[3])) return undefined;
    card.run(LIES, this.t, { ...x.seen, FAR: far, PIC: pic, F: field, M: grid, EYE: view.eye, AX: mul(view.x, W), AY: mul(view.y, view.tall), AZ: view.z, C0: cols[0], C1: cols[1], C2: cols[2], T, SZ: size, H, SCALE: scale, EXPO: scene.exposure } as Record<string, Val>, undefined, part);
    const mid = T.map((q, i) => q + cols[1][i] * size[1] * 0.5) as V3, l = scene.lamps[0] as Lamp | undefined, to: V3 = !l ? [0, 1, 0] : l.kind === 'sun' ? towards(l.round, l.up) : (l.pos.map((q, i) => q - mid[i]) as V3), long = Math.hypot(...to) || 1, power = l ? l.power / (l.kind === 'sun' ? 1 : Math.max(long * long, 0.0025)) : 0, dim = scene.room.bright;
    x.foam.draw(this.fly, k, { RAW: this.t[1], S: this.t[0], B: x.full, FI: field, N: x.n, M: grid, EYE: mul(turn(view.eye.map((q, i) => q - T[i]) as V3), 1 / scale), AX: mul(turn(view.x), view.tall), AY: mul(turn(view.y), view.tall), AZ: turn(view.z), SZ: size, SUN: mul(turn(to), 1 / long), SUNC: l ? mul(l.colour, power) : [0, 0, 0], SKY: scene.room.colour.map((c, i) => c * dim * [0.75, 0.86, 1][i]) as V3, H: x.h, ASP: w / h, TALL: view.tall, TALLPX: h, TRIM: 0, FADE: 0, MURK: 5 + look.deep * 2 });
    return { part, vals: { FOAM: this.t[2], FLY: this.fly, FAR: far, EYE: view.eye, AX: mul(view.x, W), AY: mul(view.y, view.tall), AZ: view.z, C0: cols[0], C2: cols[2], SCALE: scale } };
  }
}
