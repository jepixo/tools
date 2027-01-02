import type { Val } from './gpu';
import type { Around } from './room';
import type { Scene, Thing } from './scene';
import { placed, type Sight } from './stage';
import type { Forest } from './tree';
import { boxRows, cardSize, KEPT } from './cards';

/** What a ray finds out about the things it meets: all looks that follow rays use this. */
export const ways = (at: Sight): Record<string, Val> => { const { x, y, z, tall } = at.view; return { AX: x.map((q) => q * tall * at.wide), AY: y.map((q) => q * tall), AZ: z }; };
/** Whether a thing needs the closer look that fabric gets. */
export const isCloth = (t: Scene['things'][number]) => (t.stuff.weave ?? 5) !== 5 || !!t.stuff.crease || (t.stuff.fuzz ?? 0) > 0 || !!t.stuff.back || (!!t.stuff.print && !t.stuff.print.plain) || !!t.stuff.hem || !!t.stuff.net;
/** Things that light goes through and is bent by, and all that gather light into bright lines. */
export const bends = (t: Thing) => (t.stuff.clear ?? 0) > 0.5 && !t.flat && !t.catch, throws = (t: Thing) => !t.catch && !t.flat && (bends(t) || ((t.stuff.metal ?? 0) > 0.5 && t.stuff.rough < 0.42 && !isCloth(t)));
/** Whether a clear thing keeps light off what is behind it, because that light is gathered and put back where it lands. */
export const gathers = (s: Scene, t: Thing) => (s.caustics ?? 0) > 0 && bends(t) && !(s.drawn && t.liquid);
/** Drawn water does not ask how thick it is. Its colour fades with the dial that says how quickly water takes it, so clear water is clear there too. */
export const dyed = (t: Thing) => (t.liquid ? { COL: t.stuff.colour.map((x) => 1 + (x - 1) * Math.min(1, (t.stuff.deep ?? 1) / 0.66)) } : {});
/** Rows of the table that are always there. With more things it has more. */
export const MOST = 32;
const cross = (a: number[], b: number[]) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
/** Drawn looks work light out in a smaller picture and only cut it into shapes in the large one, so their edges stay as sharp as the screen. Of the four points there around a place, those on the same surface count. */
/** Glass and water look for what lies behind them in the finished drawing. A bar right in front of them is in there too, so where one is hit the look goes straight on. In front is what is closer than the place `p` and also on the outer side of the surface there: a thing on the bottom of a pool can be closer to the eye than water farther back. `far` is a picture that says in its last number how far things are. */
export const ASIDE = (far: string) => `bool hid(vec2 q,vec3 p,vec3 n,float d){q=clamp(q,0.,.9999);float w=texelFetch(${far},ivec2(q*vec2(textureSize(${far},0))),0).w;if(w<=0.||w>=d*.998)return false;vec2 e=q*2.-1.;return dot(EYE+normalize(AZ+AX*e.x+AY*e.y)*w-p,n)>d*.004;}
vec2 aside(vec2 q,vec2 at,vec3 p,vec3 n,float d){vec2 one=1./vec2(textureSize(${far},0));return hid(q+one*vec2(1.5,.5),p,n,d)||hid(q+one*vec2(-.5,1.5),p,n,d)||hid(q+one*vec2(-1.5,-.5),p,n,d)||hid(q+one*vec2(.5,-1.5),p,n,d)?at:q;}
/** Where the look goes in water: along the bent way, up to the first thing that the drawing shows there. So a thing on the bottom is lifted a little, one just below the surface hardly at all, and each shows once. The first number says how far. */
vec2 sunk(vec2 at,vec3 p,vec3 v,vec3 n,float most,float d){vec3 way=refract(-v,n,1./1.33);vec2 size=vec2(textureSize(${far},0)),q=at,e;float a=0.,b=-1.,l=texelFetch(${far},ivec2(at*size),0).w,s=clamp((l-d)*.6,most*.04,most*.3),t,over;bool lost=false;
  #define LOOK_ {vec3 w=p+way*t-EYE;e=clamp(vec2(dot(w,AX)/dot(AX,AX),dot(w,AY)/dot(AY,AY))/max(dot(w,AZ),1e-4)*.5+.5,.002,.998);l=texelFetch(${far},ivec2(e*size),0).w;over=l>0.?length(w)-l:-most;}
  /* What the way passes behind is not met: it would jump from far in front to far behind. */
  for(int i=0;i<12&&a<most;i++){t=a+s;LOOK_ if(over<=0.){a=t;if(!lost)q=e;s=clamp(-over*.6,most*.04,most*.3);}else if(over<s*1.2&&!hid(e,p,n,d)){b=t;lost=true;break;}else{a=t;s=most*.05;lost=true;}}
  if(b>0.)for(int i=0;i<4;i++){t=(a+b)*.5;LOOK_ if(over>0.)b=t;else a=t;if(abs(over)<most*.02){q=e;lost=false;}else if(over<=0.)q=e;}
  /* It went behind something. What is there nobody has drawn, so it takes what is seen next to that, a little off its edge. */
  if(lost)q=mix(q,at,.2);return aside(q,at,p,n,d);}
`;
export const NEAR4 = `vec4 near4(sampler2D S,sampler2D D,vec2 at,vec3 g,float d){vec2 z=vec2(textureSize(S,0)),q=at*z-.5,f=fract(q);ivec2 i=ivec2(floor(q)),m=ivec2(z)-1;vec4 a=vec4(0.);float w=0.;for(int k=0;k<4;k++){ivec2 e=ivec2(k&1,k>>1),p=clamp(i+e,ivec2(0),m);vec4 h=texelFetch(D,p,0);float n=max(dot(h.xyz,g),0.),x=(e.x>0?f.x:1.-f.x)*(e.y>0?f.y:1.-f.y)*(n*n+1e-3)*exp(-abs(h.w-d)/(d*.02))+1e-7;a+=texelFetch(S,p,0)*x;w+=x;}return a/w;}
`;
/** How far a thing reaches from its middle, in metres. */
const reach = new WeakMap<ArrayLike<number>, [number, number]>();
export const large = (t: Thing) => { const { x, moved } = t.net, had = reach.get(x); let r = had?.[0] === moved ? had[1] : -1; if (r < 0) { const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = 0; i < x.length; i += 4) for (let k = 0; k < 3; k++) { const v = x[i + k]; if (v < lo[k]) lo[k] = v; if (v > hi[k]) hi[k] = v; } r = Math.max(...lo.map((v, k) => hi[k] - v)) / 2; reach.set(x, [moved, r]); } const m = placed(t); return r * Math.max(...[0, 4, 8].map((k) => Math.hypot(m[k], m[k + 1], m[k + 2]))); };
/** Clear things in the drawn looks. They show the finished drawing of what is behind them, where light would come from once it has bent on its way in and out: a ball turns it upside down, a pane only moves it. On top go the few shapes that say glass: a darker rim, the light that gathers across from the lamp, and a clean white window. */
export const CLEAR = `
/** How round it is here: the radius of a ball that would fit. */
float round_(vec3 p,vec3 n,float most){return clamp((length(dFdx(p))+length(dFdy(p)))/(length(dFdx(n))+length(dFdy(n))+1e-6),most*.05,most);}
vec2 bent(vec3 p,vec3 v,vec3 n,float R,float k,vec3 E,vec3 X,vec3 Y,vec3 Z){vec3 d=refract(-v,n,1./k),q=p+d*2.*R*max(-dot(n,d),0.),m=(p-n*R-q)/R,e=refract(d,m,k);if(dot(e,e)<.01)e=d;vec3 w=q+e*R*2.6-E;return clamp(vec2(dot(w,X)/dot(X,X),dot(w,Y)/dot(Y,Y))/max(dot(w,Z),1e-4)*.5+.5,.002,.998);}
/** Water: what is behind it only shifts with the waves. Steep parts take the colour of the sky, and the lamp breaks up into a few white shapes. */
vec4 liquid(vec4 back,vec3 tint,vec3 v,vec3 n,vec3 l,vec3 sky_){float nv=max(dot(n,v),0.),w=max(fwidth(nv),.01),h=max(dot(n,normalize(l+v)),0.),x=max(fwidth(h),.002);vec3 c=back.rgb*mix(vec3(1.),tint*tint,.8);float steep=smoothstep(.52+w,.52-w,nv),more=smoothstep(.27+w,.27-w,nv),shine=smoothstep(.985-x,.985+x,h);vec3 on=mix(sky_*mix(vec3(1.),tint,.5),sky_*1.12+.06,more);float k=max(max(.24,steep*.48),more*.75);on=mix(on,vec3(1.),shine);k=mix(k,1.,shine);return vec4(mix(c,min(on,1.),k),back.a+(1.-back.a)*k);}
/** \`flat_\` says how flat it is, \`l\` where the lamp is. Gives the colour, and in a how much of what is behind is left. */
vec4 glass(vec4 back,vec3 tint,vec3 p,vec3 mid,vec3 v,vec3 n,vec3 l,float flat_,float most,vec3 X,vec3 Y){vec3 x=normalize(X),y=normalize(Y);vec2 q=vec2(dot(n,x),dot(n,y)),a=normalize(vec2(dot(l,x),dot(l,y))+vec2(-1e-3,1e-3));float r=length(q),w=max(fwidth(r),2e-3),side=dot(q,a),up=dot(q,vec2(-a.y,a.x)),s=max(fwidth(side)+fwidth(up),2e-3),still=1.-flat_;
  vec3 c=back.rgb*mix(vec3(1.),tint,.75);float k=0.;vec3 on=vec3(0.);
  float rim=smoothstep(.9-w,.9+w,r+side*.05)*still;c*=mix(vec3(1.),vec3(.5,.66,.82),rim);on=mix(vec3(.62,.76,.86),vec3(.3,.42,.56),.5-.5*side);k=rim*.42;
  float glow=smoothstep(-s,s,.115-abs(length(q+a*.12)-.70))*smoothstep(.40-s,.40+s,-side)*still;c=mix(c,min(c*1.25+.22*back.a,1.),glow);on=mix(on,vec3(1.),glow);k=max(k,glow*.35);
  float shine=smoothstep(-s,s,.10-abs(r-.70))*smoothstep(-s,s,.33-abs(up-.06))*smoothstep(-s,s,side-.2);shine*=1.-smoothstep(-s,s,.022-abs(up-.17));vec2 dot_=vec2(side-.40,up+.42);shine=max(shine*still,smoothstep(.055+s,.055-s,length(dot_))*still);
  /* On a flat side the window is a slanted band. */
  float turn=dot(n,l)*.6+n.y*.4;c*=mix(vec3(1.),turn>.45?vec3(1.16,1.18,1.2):turn>-.05?vec3(.98,1.02,1.06):vec3(.66,.78,.9),flat_);k=max(k,flat_*.12);p-=mid;float b=(dot(p,x)+dot(p,y)*.8)/most+n.x*.35-n.z*.2,bw=max(fwidth(b),1e-3);float band=smoothstep(-bw,bw,.13-abs(b-.12))+smoothstep(-bw,bw,.035-abs(b-.36));k=max(k,band*flat_*.42);on=mix(on,vec3(1.),band*flat_);
  on=mix(on,vec3(1.),shine);k=mix(k,1.,shine);k=max(k,.06);float see=back.a+(1.-back.a)*k;return vec4(mix(c,on,k),see);}
`;
/** The flames in what mirrors them. Left out of the program where nothing burns. */
export const BURNING = (on: boolean) => (on ? `uniform sampler2D FLAME;uniform vec4 FLAMEM;uniform vec2 FLAMEW;
/** The fire, where a ray goes through it before it has gone this far. */
vec4 burning(vec3 p,vec3 d,float far){if(FLAMEM.w<=0.)return vec4(0.);vec3 n=p-FLAMEM.xyz;n.y=0.;float l=length(n);if(l<FLAMEW.x*.3)return vec4(0.);n/=l;float k=dot(d,n);if(k>-1e-3)return vec4(0.);float t=-l/k;if(t>far)return vec4(0.);vec3 q=p+d*t-FLAMEM.xyz;vec2 c=vec2(dot(q,vec3(n.z,0.,-n.x)),q.y)/FLAMEW;if(max(abs(c.x),abs(c.y))>=1.)return vec4(0.);vec4 s=textureLod(FLAME,c*.5+.5,0.);return vec4(s.rgb*FLAMEM.w,clamp(s.a,0.,1.));}
` : 'vec4 burning(vec3 p,vec3 d,float far){return vec4(0.);}\n');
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
  const many = s.things.length, bounced = (s.bounce ?? 0) > 0, wide = bounced ? 16 : 8, T = new Float32Array(Math.ceil(Math.max(1, many) / MOST) * MOST * wide * 4), put = (k: number, i: number, v: ArrayLike<number>) => T.set(v, (i * wide + k) * 4), K = cardSize(many, f.small);
  s.things.forEach((t, i) => {
    if (bounced) put(8, i, boxRows(t, f.boundsOf(t.low ?? t.net), at.mid, at.R));
    const m = t.stuff, cloth = isCloth(t), c = cloth && m.second ? (m.colour.map((x, k) => (x * 0.7 + m.second![k] * 0.3) * 0.95) as number[]) : m.colour; put(0, i, [...(m.print?.mean ?? c), m.rough]); put(1, i, [m.metal ?? 0, m.coat ?? 0, m.fuzz ?? 0, m.silk ?? 0]); put(2, i, [m.through ?? 0, m.clear ?? 0, m.bend ?? 1.5, t.catch ? -t.catch : m.deep ?? 1]); put(3, i, [...(m.glow ?? [0, 0, 0]), t.low ? 0.6 : 0.03]); put(4, i, [...m.colour.map((x) => Math.sqrt(Math.max(x, 1e-3)) * 0.96), (m.clear ?? 0) > 0.5 ? (t.flat ? 0 : -1) : m.net ? 0.2 : 1 - (m.sheer ?? 0) * 0.85]);
    if (t.ball) { const p = placed(t), [a, b, d] = [0, 1, 2].map((k) => [p[k * 4] * t.ball![k], p[k * 4 + 1] * t.ball![k], p[k * 4 + 2] * t.ball![k]]), n = [cross(b, d), cross(d, a), cross(a, b)], det = a[0] * n[0][0] + a[1] * n[0][1] + a[2] * n[0][2] || 1; n.forEach((r, k) => { const q = r.map((x) => x / det); put(5 + k, i, [...q, -(q[0] * p[12] + q[1] * p[13] + q[2] * p[14])]); }); }
  });
  const e = s.ground.stuff, f_ = s.flames; return { FLAMEM: f_ ? [...f_.mid, f_.gain] : [0, 0, 0, 0], ...(f_ ? { FLAME: f_.tex, FLAMEW: f_.half } : {}), ...at.vals, ...ways(at), ROOM: all.blur, ROOM0: all.map, PICKS: all.picks, SOFT: all.soft, TAB: bounced ? f.table(T, 16, 16 + 6 * K, many * K) : f.table(T), CARD: K, GR0: [...e.colour, e.rough], GR1: [e.metal ?? 0, e.coat ?? 0, 0, 0], HIGH0: s.ground.high, FADE: at.R * 9, MID: at.mid, GROUND: s.ground.kind === 'none' ? 0 : 1, CATCH: s.ground.kind === 'catch' ? 1 : 0, DARK: s.ground.shadow, BEHIND: s.behind ? 1 : 0, TIMES: s.bounces, BOXES: f.boxes, WAYS: f.ways, CORNERS: f.corners, BOXED: s.things.some((t) => !t.catch) ? 1 : 0 };
};
