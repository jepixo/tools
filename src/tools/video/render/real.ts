import { type Gpu, HEAD, type Tex, type Val } from './gpu';
import { BOUNCE, DRESS, FILM, GRAIN, LAMPS, POINT, ROOM, STUFF } from './light';
import type { Around } from './room';
import type { Scene, Thing, V3 } from './scene';
import { placed, SAME, SHADOWS, stuffed, VERT, type Sight, type Stage } from './stage';

/** The realistic look, drawn the usual way: every thing once, with four looks a point at its edges. It keeps up with a film. */
/** From a net to a point of a surface with everything there is to know about it. The first look of all three starts with this. */
export const SURFACE = (cloth: boolean) => `in vec3 zP,zN;in vec2 zU;uniform vec3 EYE;${STUFF}${cloth ? DRESS : ''}
bool FRONT;Pt surface(){Pt s;s.p=zP;s.v=normalize(EYE-zP);s.n=normalize(zN);FRONT=gl_FrontFacing;if(THIN>0){if(!FRONT)s.n=-s.n;}s.g=s.n;if(dot(s.n,s.v)<.01)s.n=normalize(s.n+s.v*(.02-dot(s.n,s.v)));
  vec3 px=dFdx(zP),py=dFdy(zP);vec2 ux=dFdx(zU),uy=dFdy(zU);float turn=ux.x*uy.y-uy.x*ux.y;vec3 t=(px*uy.y-py*ux.y)*sign(turn+1e-20);t-=s.n*dot(t,s.n);s.t=dot(t,t)>1e-16?normalize(t):spin(s.n);
  s.base=COL;s.warp=COL;s.rough=ROUGH;s.metal=METAL;s.coat=COAT;s.fuzz=FUZZ;s.silk=SILK;s.through=THRU;s.sheer=SHEER;s.clear=CLEAR;s.high=1.;${cloth ? 'dress(s,zU,ux,uy,FRONT);' : ''}
  return s;}
`;
export const isCloth = (t: Thing) => (t.stuff.weave ?? 5) !== 5 || !!t.stuff.crease || (t.stuff.fuzz ?? 0) > 0 || !!t.stuff.back;
/** All light that a point of a surface sends to the camera. */
export const LIT = `vec3 lit(Pt s,float blur){vec3 sum=vec3(0.),shine=vec3(0.);
  for(int i=0;i<MANY;i++){float far;vec4 l=lamp(i,s.p,far);float fl=dot(s.g,l.xyz);if(l.w<=0.||(fl<=0.&&s.through<=0.))continue;float more=LP[i].w<.5?LA[i].w*.5:.5*min(.25,LP[i].w>1.5?.02:LA[i].w/far);vec3 c=LC[i].rgb*l.w;
    if(fl>0.){float k=seen(i,s.p+s.g*SLIP*(.5+1.5*(1.-fl)))*smoothstep(0.,.12,fl);if(k>0.){vec3 a,b;answer(s,l.xyz,more,a,b);sum+=a*c*k*(1.-s.through*.35);shine+=b*c*k;}}
    else{float k=seen(i,s.p-s.g*SLIP*2.);sum+=c*k*-fl*s.through*s.base*mix(vec3(1.),s.base/max(max(s.base.r,max(s.base.g,s.base.b)),.05),.5);}}
  float nv=max(dot(s.n,s.v),0.),open;vec3 r=reflect(-s.v,s.n);vec4 h=heaven(s.p,s.g,r,blur,open);vec3 f=f0Of(s),all=s.base*(1.-s.metal)*(1.-s.clear);
  /* Light that is caught between folds comes out in the colour of the thing (after Jimenez, 2016). */
  vec3 a=max(2.0404*s.base-.3324,0.),b=-4.7951*s.base+.6417,c=2.7552*s.base+.6903;float o=h.a;vec3 back=max(vec3(o),((o*a+b)*o+c)*o);
  sum+=all*sky(s.n)*mix(h.rgb,back,.5);if(s.through>0.){float x;vec4 q=heaven(s.p,-s.g,-r,blur,x);sum+=all*sky(-s.g)*q.rgb*s.through*.6;}
  vec3 g=gleam(f,s.rough,nv);float still=min(open,mix(1.,o,s.rough));shine+=room(r,s.rough)*g*still*s.high;
  if(s.coat>0.){float k=s.coat*(.04+.96*pow(1.-nv,5.));sum*=1.-k;shine=shine*(1.-k)+room(r,.03)*k*open;}
  if(s.fuzz>0.){float pile=s.fuzz*s.fuzz;shine+=s.fuzz*sky(s.n)*h.rgb*pow(1.-nv,mix(3.,2.,pile))*mix(.35,1.2,pile)*mix(vec3(.6),clamp(s.warp*3.+.06,0.,1.),.35+.5*pile);}
  return sum+shine+GLOW;}
`;
const DRAW = (cloth: boolean) => `${HEAD}${GRAIN}${POINT}${ROOM}${BOUNCE}${LAMPS}${SHADOWS}${FILM}${SURFACE(cloth)}${LIT}uniform float EXPO;uniform int TOBACK;out vec4 o;
void main(){Pt s=surface();float see=1.;if(s.sheer>0.){float f=abs(dot(s.g,s.v));see=mix(1.-s.sheer,1.,pow(1.-f,2.5));if(see<.004)discard;}
  vec3 c=lit(s,.02);
  if(s.clear>0.){float nv=max(dot(s.n,s.v),0.);vec3 d=refract(-s.v,s.n,1./BEND),e=normalize(mix(d,-s.v,.25)+d*.6);float k=.04+.96*pow(1.-nv,5.);vec3 q=pow(max(s.base,1e-3),vec3(DEEP*.5));c+=s.clear*(1.-k)*q*room(e,s.rough);}
  o=vec4(srgb(film(c*EXPO))*see,see);}`;
/** The ground: a surface that fades into what is around, or only the shadows on it. */
const FLOOR = `${HEAD}${GRAIN}${POINT}${ROOM}${BOUNCE}${LAMPS}${SHADOWS}${FILM}${SURFACE(false)}${LIT}uniform float EXPO,DARK,FADE;uniform vec3 MID;uniform int CATCH;out vec4 o;
void main(){Pt s=surface();s.t=vec3(1.,0.,0.);float far=smoothstep(FADE*.35,FADE,length(s.p.xz-MID.xz));if(CATCH>0){vec3 full=vec3(0.),got=vec3(0.);for(int i=0;i<MANY;i++){float q;vec4 l=lamp(i,s.p,q);float c=max(dot(s.n,l.xyz),0.)*l.w;full+=LC[i].rgb*c;if(c>0.)got+=LC[i].rgb*c*seen(i,s.p+s.n*SLIP);}float x;vec4 h=heaven(s.p,s.n,s.n,.08,x);full+=sky(s.n);got+=sky(s.n)*h.rgb;float k=dot(got,vec3(.333))/max(dot(full,vec3(.333)),1e-4);o=vec4(0.,0.,0.,clamp((1.-k)*DARK,0.,1.)*(1.-far));return;}
  o=vec4(srgb(film(mix(lit(s,.05),backdrop(-s.v),far)*EXPO)),1.);}`;
const BEHIND = `in vec2 u;${ROOM}${FILM}uniform vec3 AX,AY,AZ;uniform float EXPO;out vec4 o;void main(){vec2 q=u*2.-1.;o=vec4(srgb(film(backdrop(normalize(AZ+AX*q.x+AY*q.y))*EXPO)),1.);}`;
export const SHEET: Thing = { id: 'ground', net: { x: Float32Array.from([-1, 0, -1, 1, 1, 0, -1, 1, 1, 0, 1, 1, -1, 0, 1, 1]), face: Float32Array.from([0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0]), uv: Float32Array.from([0, 0, 1, 0, 1, 1, 0, 1]), tris: Uint32Array.from([0, 2, 1, 0, 3, 2]), moved: 0, made: 0 }, stuff: { colour: [0.5, 0.5, 0.5], rough: 0.8 } };
export const groundAt = (s: Scene, at: Sight): Thing => { const far = at.R * 40; return { ...SHEET, stuff: s.ground.stuff, at: Float32Array.from([far, 0, 0, 0, 1, 0, 0, 0, far, at.mid[0], s.ground.high, at.mid[2]]) }; };
export const ways = (at: Sight): Record<string, Val> => { const { x, y, z, tall } = at.view; return { AX: x.map((q) => q * tall * at.wide), AY: y.map((q) => q * tall), AZ: z }; };

/** What the ground throws back up of the light that falls on it. */
export const earthOf = (s: Scene) => (light: (d: V3) => V3): V3 | undefined => { if (s.ground.kind !== 'solid') return undefined; const c = s.ground.stuff.colour, sides = [[0, 1, 0], [0.7, 0.6, 0.4], [-0.7, 0.6, 0.4], [0, 0.6, -0.8]].map((d) => light(d as V3)); return [0, 1, 2].map((i) => c[i] * (sides.reduce((a, x) => a + x[i], 0) / 4 + s.lamps.reduce((a, l) => a + (l.kind === 'sun' ? l.colour[i] * l.power * Math.max(0, Math.sin((l.up * Math.PI) / 180)) : 0), 0) * 0.85)) as V3; };

export class Real {
  private room?: { w: number; h: number; many: number; f: WebGLFramebuffer; c: WebGLRenderbuffer; d: WebGLRenderbuffer }; private order = new Uint32Array(0);
  constructor(private gpu: Gpu, private stage: Stage) {}
  drop() { const g = this.gpu.g, r = this.room; if (r) { g.deleteFramebuffer(r.f); g.deleteRenderbuffer(r.c); g.deleteRenderbuffer(r.d); } this.room = undefined; }
  private space(w: number, h: number) {
    const g = this.gpu.g; if (this.room?.w === w && this.room.h === h) return this.room; this.drop(); const many = Math.min(4, g.getParameter(g.MAX_SAMPLES) as number), f = g.createFramebuffer()!, [c, d] = [g.createRenderbuffer()!, g.createRenderbuffer()!]; g.bindFramebuffer(g.FRAMEBUFFER, f);
    for (const [b, form, at] of [[c, g.RGBA8, g.COLOR_ATTACHMENT0], [d, g.DEPTH_COMPONENT24, g.DEPTH_ATTACHMENT]] as const) { g.bindRenderbuffer(g.RENDERBUFFER, b); g.renderbufferStorageMultisample(g.RENDERBUFFER, many, form, w, h); g.framebufferRenderbuffer(g.FRAMEBUFFER, at, g.RENDERBUFFER, b); } return (this.room = { w, h, many, f, c, d });
  }
  /** Draws a scene into a texture. */
  paint(s: Scene, at: Sight, all: Around, to: Tex) {
    const { gpu, stage } = this, g = gpu.g, r = this.space(to.w, to.h); g.bindFramebuffer(g.FRAMEBUFFER, r.f); g.viewport(0, 0, to.w, to.h); g.clearColor(0, 0, 0, 0); g.clearDepth(1); g.depthMask(true); g.disable(g.BLEND); g.disable(g.CULL_FACE); g.disable(g.DEPTH_TEST); g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT);
    const base = { ...at.vals, ROOM: all.blur, SOFT: all.soft }; if (s.behind) gpu.pass(BEHIND, { ...base, ...ways(at) }); g.enable(g.DEPTH_TEST); g.depthFunc(g.LEQUAL);
    const one = (t: Thing, seed: number) => { const p = gpu.prog(VERT, DRAW(isCloth(t))); if (!p) return; gpu.use(p, { ...base, ...stuffed(t.stuff), zB: placed(t), THIN: t.thin ? 1 : 0, SEED: seed }); stage.draw(t); }, veil = (t: Thing) => (t.stuff.sheer ?? 0) > 0, shown = s.things.filter((t) => t.seen !== false);
    shown.forEach((t, i) => { if (!veil(t)) one(t, i); });
    if (s.ground.kind !== 'none') { const p = gpu.prog(VERT, FLOOR), t = groundAt(s, at); if (p) { gpu.use(p, { ...base, ...stuffed(t.stuff), zB: t.at ? placed(t) : SAME, MID: at.mid, CATCH: s.ground.kind === 'catch' ? 1 : 0, DARK: s.ground.shadow, FADE: at.R * 9 }); if (s.ground.kind === 'catch') { g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA); g.depthMask(false); } stage.draw(t); g.disable(g.BLEND); g.depthMask(true); } }
    // What lets things behind it through comes last: first the sides that look away, then those that look here.
    g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA); g.depthMask(false); shown.forEach((t, i) => { if (!veil(t)) return; g.enable(g.CULL_FACE); for (const side of [g.FRONT, g.BACK]) { g.cullFace(side); one(t, i); } g.disable(g.CULL_FACE); }); g.depthMask(true); g.disable(g.BLEND);
    gpu.into([to]); g.bindFramebuffer(g.READ_FRAMEBUFFER, r.f); g.blitFramebuffer(0, 0, to.w, to.h, 0, 0, to.w, to.h, g.COLOR_BUFFER_BIT, g.NEAREST); g.bindFramebuffer(g.READ_FRAMEBUFFER, null); gpu.tidy();
  }
}
