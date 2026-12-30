import type { Thing, V3 } from './scene';
import { placed } from './stage';

/** Cards: six small pictures for each thing, one for each side of the box around it, that keep the light which comes to it from the sky and from other things. `bounce.ts` fills them. */
/** How many points a card has across, so that all of them together stay within what can be worked out for each picture. */
export const cardSize = (things: number, small: boolean) => Math.max(2, Math.min(12, Math.floor(Math.sqrt((small ? 4000 : 14000) / (6 * Math.max(1, things))))));
/** Reads the cards. In programs that draw things they lie in the table beside its rows, because those have no room for another picture. */
export const KEPT = (table: boolean) => `uniform int CARD;
/** Where the box around a thing is: three rows that say where a place is in it, from -1 to 1, three that say where its sides point and how long half of each is, and its middle. */
vec4 BT(int k,int i){return texelFetch(TAB,ivec2(8+k,i),0);}
vec3 card(int i,int side,vec2 q){ivec2 o=ivec2(${table ? '16+' : ''}side*CARD,i*CARD);vec2 e=clamp((q*.5+.5)*float(CARD)-.5,0.,float(CARD)-1.);ivec2 a=min(ivec2(e),ivec2(max(CARD-2,0)));vec2 f=e-vec2(a);a+=o;ivec2 m=o+CARD-1;
#define AT_(x,y) texelFetch(${table ? 'TAB' : 'CARDS'},min(a+ivec2(x,y),m),0).rgb
return mix(mix(AT_(0,0),AT_(1,0),f.x),mix(AT_(0,1),AT_(1,1),f.x),f.y);}
/** The light that comes to a place on a thing from the sky and from other things. */
vec3 kept(int i,vec3 p,vec3 n){vec4 e=vec4(p,1.);vec3 q=clamp(vec3(dot(BT(0,i),e),dot(BT(1,i),e),dot(BT(2,i),e)),-1.,1.),m=vec3(dot(n,BT(3,i).xyz),dot(n,BT(4,i).xyz),dot(n,BT(5,i).xyz)),w=m*m,s=vec3(0.);w=max(w-.03,0.);w/=w.x+w.y+w.z;
  if(w.x>0.)s+=w.x*card(i,m.x<0.?1:0,q.yz);if(w.y>0.)s+=w.y*card(i,m.y<0.?3:2,q.xz);if(w.z>0.)s+=w.z*card(i,m.z<0.?5:4,q.xy);return s;}
`;
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a: ArrayLike<number>, b: ArrayLike<number>) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
/** The box around a thing as rows of the table. Of a floor that reaches far beyond everything else only the part counts that lies near. */
export const boxRows = (t: Thing, [lo, hi]: [V3, V3], mid: V3, R: number): number[] => {
  const m = placed(t), axes = [0, 1, 2].map((k): V3 => [m[k * 4], m[k * 4 + 1], m[k * 4 + 2]]), at: V3 = [m[12], m[13], m[14]], long = axes.map((a) => Math.hypot(...a) || 1e-9), dir = axes.map((a, k) => a.map((x) => x / long[k]) as V3), away = mid.map((x, i) => x - at[i]) as V3;
  const span = [0, 1, 2].map((k) => { const c = dot(away, dir[k]), a = Math.max(lo[k] * long[k], c - R * 2), b = Math.min(hi[k] * long[k], c + R * 2); return a < b ? [(a + b) / 2, Math.max((b - a) / 2, R * 0.004)] : [(lo[k] + hi[k]) * 0.5 * long[k], Math.max(R * 0.004, (hi[k] - lo[k]) * 0.5 * long[k])]; }), c = at.map((x, i) => x + dir.reduce((s, d, k) => s + d[i] * span[k][0], 0)) as V3;
  /* Where sides are not square to each other, a place in the box is told by the sides across from it. */ const [X, Y, Z] = dir, det = dot(X, cross(Y, Z)) || 1, inv = [cross(Y, Z), cross(Z, X), cross(X, Y)].map((v, k) => v.map((x) => x / det / span[k][1]) as V3);
  return [...inv.flatMap((v) => [...v, -dot(v, c)]), ...dir.flatMap((d, k) => [...d, span[k][1]]), ...c, 1, 0, 0, 0, 0];
};
