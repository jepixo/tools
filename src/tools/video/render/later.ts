import type { Val } from './gpu';
import type { Around } from './room';
import type { Scene } from './scene';
import type { Sight } from './stage';
import type { Forest } from './tree';

/** What a ray finds out about the things it meets: all looks that follow rays use this. */
export const ways = (at: Sight): Record<string, Val> => { const { x, y, z, tall } = at.view; return { AX: x.map((q) => q * tall * at.wide), AY: y.map((q) => q * tall), AZ: z }; };
/** Whether a thing needs the closer look that fabric gets. */
export const isCloth = (t: Scene['things'][number]) => (t.stuff.weave ?? 5) !== 5 || !!t.stuff.crease || (t.stuff.fuzz ?? 0) > 0 || !!t.stuff.back || !!t.stuff.print || !!t.stuff.hem;
export const MOST = 32;
/** Close up is not needed there. */
export const TABLE = `uniform vec4 T0[${MOST}],T1[${MOST}],T2[${MOST}],T3[${MOST}];uniform vec4 GR0,GR1;uniform float HIGH0,FADE;uniform vec3 MID;uniform int GROUND;
Pt made(int i){Pt s;s.base=T0[i].rgb;s.warp=s.base;s.rough=T0[i].a;s.metal=T1[i].x;s.coat=T1[i].y;s.fuzz=T1[i].z;s.silk=T1[i].w;s.through=T2[i].x;s.sheer=0.;s.clear=T2[i].y;s.high=1.;return s;}
Pt earth(){Pt s;s.base=GR0.rgb;s.warp=s.base;s.rough=GR0.a;s.metal=GR1.x;s.coat=GR1.y;s.fuzz=s.silk=s.through=s.sheer=s.clear=0.;s.high=1.;return s;}
/** Where a ray meets the ground. */
float below(vec3 o,vec3 d){if(GROUND==0||abs(d.y)<1e-5)return -1.;float t=(HIGH0-o.y)/d.y;return t>1e-4?t:-1.;}
/** How much of the ground is still there so far out. */
float fades(vec3 p){return 1.-smoothstep(FADE*.35,FADE,length(p.xz-MID.xz));}
`;
export const tabled = (s: Scene, at: Sight, all: Around, f: Forest): Record<string, Val> => {
  const T = [0, 0, 0, 0].map(() => new Float32Array(MOST * 4)), SEE = new Float32Array(MOST).fill(1), TINT = new Float32Array(MOST * 3).fill(1); s.things.slice(0, MOST).forEach((t, i) => { const m = t.stuff, cloth = isCloth(t), c = cloth && m.second ? m.colour.map((x, k) => (x * 0.7 + m.second![k] * 0.3) * 0.95) as number[] : m.colour, ink = m.print?.mean ?? c; T[0].set([...ink, m.rough], i * 4); T[1].set([m.metal ?? 0, m.coat ?? 0, m.fuzz ?? 0, m.silk ?? 0], i * 4); T[2].set([m.through ?? 0, m.clear ?? 0, m.bend ?? 1.5, t.catch ? -t.catch : m.deep ?? 1], i * 4); T[3].set([...(m.glow ?? [0, 0, 0]), t.low ? 0.6 : 0.03], i * 4); SEE[i] = (m.clear ?? 0) > 0.5 ? 0 : 1 - (m.sheer ?? 0) * 0.85; TINT.set(m.colour.map((x) => Math.sqrt(Math.max(x, 1e-3)) * 0.96), i * 3); });
  const e = s.ground.stuff; return { ...at.vals, ...ways(at), ROOM: all.blur, ROOM0: all.map, PICKS: all.picks, SOFT: all.soft, T0: T[0], T1: T[1], T2: T[2], T3: T[3], SEE, TINT, GR0: [...e.colour, e.rough], GR1: [e.metal ?? 0, e.coat ?? 0, 0, 0], HIGH0: s.ground.high, FADE: at.R * 9, MID: at.mid, GROUND: s.ground.kind === 'none' ? 0 : 1, CATCH: s.ground.kind === 'catch' ? 1 : 0, DARK: s.ground.shadow, BEHIND: s.behind ? 1 : 0, TIMES: s.bounces, BOXES: f.boxes, WAYS: f.ways, CORNERS: f.corners, BOXED: s.things.some((t) => !t.catch) ? 1 : 0 };
};
