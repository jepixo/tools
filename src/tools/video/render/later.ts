import type { Val } from './gpu';
import type { Around } from './room';
import type { Scene, Thing } from './scene';
import { placed, type Sight } from './stage';
import type { Forest } from './tree';

/** What a ray finds out about the things it meets: all looks that follow rays use this. */
export const ways = (at: Sight): Record<string, Val> => { const { x, y, z, tall } = at.view; return { AX: x.map((q) => q * tall * at.wide), AY: y.map((q) => q * tall), AZ: z }; };
/** Whether a thing needs the closer look that fabric gets. */
export const isCloth = (t: Scene['things'][number]) => (t.stuff.weave ?? 5) !== 5 || !!t.stuff.crease || (t.stuff.fuzz ?? 0) > 0 || !!t.stuff.back || !!t.stuff.print || !!t.stuff.hem;
/** Things that light goes through and is bent by, and all that gather light into bright lines. */
export const bends = (t: Thing) => (t.stuff.clear ?? 0) > 0.5 && !t.flat && !t.catch, throws = (t: Thing) => !t.catch && !t.flat && (bends(t) || ((t.stuff.metal ?? 0) > 0.5 && t.stuff.rough < 0.42 && !isCloth(t)));
/** Whether a clear thing keeps light off what is behind it, because that light is gathered and put back where it lands. */
export const gathers = (s: Scene, t: Thing) => (s.caustics ?? 0) > 0 && bends(t);
export const MOST = 32;
const cross = (a: number[], b: number[]) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
/** Close up is not needed there. */
export const TABLE = `uniform vec4 GR0,GR1;uniform float HIGH0,FADE;uniform vec3 MID;uniform int GROUND;
Pt made(int i){Pt s;s.base=TT(0,i).rgb;s.warp=s.base;s.rough=TT(0,i).a;s.metal=TT(1,i).x;s.coat=TT(1,i).y;s.fuzz=TT(1,i).z;s.silk=TT(1,i).w;s.through=TT(2,i).x;s.sheer=0.;s.clear=TT(2,i).y;s.high=1.;return s;}
Pt earth(){Pt s;s.base=GR0.rgb;s.warp=s.base;s.rough=GR0.a;s.metal=GR1.x;s.coat=GR1.y;s.fuzz=s.silk=s.through=s.sheer=s.clear=0.;s.high=1.;return s;}
/** Where a ray meets the ground. */
float below(vec3 o,vec3 d){if(GROUND==0||abs(d.y)<1e-5)return -1.;float t=(HIGH0-o.y)/d.y;return t>1e-4?t:-1.;}
/** How much of the ground is still there so far out. */
float fades(vec3 p){return 1.-smoothstep(FADE*.35,FADE,length(p.xz-MID.xz));}
`;
export const tabled = (s: Scene, at: Sight, all: Around, f: Forest): Record<string, Val> => {
  const T = new Float32Array(MOST * 32), put = (k: number, i: number, v: ArrayLike<number>) => T.set(v, (i * 8 + k) * 4);
  s.things.slice(0, MOST).forEach((t, i) => {
    const m = t.stuff, cloth = isCloth(t), c = cloth && m.second ? (m.colour.map((x, k) => (x * 0.7 + m.second![k] * 0.3) * 0.95) as number[]) : m.colour; put(0, i, [...(m.print?.mean ?? c), m.rough]); put(1, i, [m.metal ?? 0, m.coat ?? 0, m.fuzz ?? 0, m.silk ?? 0]); put(2, i, [m.through ?? 0, m.clear ?? 0, m.bend ?? 1.5, t.catch ? -t.catch : m.deep ?? 1]); put(3, i, [...(m.glow ?? [0, 0, 0]), t.low ? 0.6 : 0.03]); put(4, i, [...m.colour.map((x) => Math.sqrt(Math.max(x, 1e-3)) * 0.96), (m.clear ?? 0) > 0.5 ? (t.flat ? 0 : -1) : 1 - (m.sheer ?? 0) * 0.85]);
    if (t.ball) { const p = placed(t), [a, b, d] = [0, 1, 2].map((k) => [p[k * 4] * t.ball![k], p[k * 4 + 1] * t.ball![k], p[k * 4 + 2] * t.ball![k]]), n = [cross(b, d), cross(d, a), cross(a, b)], det = a[0] * n[0][0] + a[1] * n[0][1] + a[2] * n[0][2] || 1; n.forEach((r, k) => { const q = r.map((x) => x / det); put(5 + k, i, [...q, -(q[0] * p[12] + q[1] * p[13] + q[2] * p[14])]); }); }
  });
  const e = s.ground.stuff; return { ...at.vals, ...ways(at), ROOM: all.blur, ROOM0: all.map, PICKS: all.picks, SOFT: all.soft, TAB: f.table(T), GR0: [...e.colour, e.rough], GR1: [e.metal ?? 0, e.coat ?? 0, 0, 0], HIGH0: s.ground.high, FADE: at.R * 9, MID: at.mid, GROUND: s.ground.kind === 'none' ? 0 : 1, CATCH: s.ground.kind === 'catch' ? 1 : 0, DARK: s.ground.shadow, BEHIND: s.behind ? 1 : 0, TIMES: s.bounces, BOXES: f.boxes, WAYS: f.ways, CORNERS: f.corners, BOXED: s.things.some((t) => !t.catch) ? 1 : 0 };
};
