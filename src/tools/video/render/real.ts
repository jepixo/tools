import { type Gpu, HEAD, type Tex, type Val } from './gpu';
import { BARE, BITTEN, BOUNCE, DRESS, FILM, PRINTED, GRAIN, LAMPS, POINT, ROOM, STUFF } from './light';
import { Focus } from './focus';
import { bends, isCloth, large, TABLE, tabled, throws, ways } from './later';
import type { Around } from './room';
import type { Scene, Thing, V3 } from './scene';
import { CEL, INK, NEAR_INK, PLACE as MARK } from './toon';
import { holed, floorOf, placed, SAME, SHADOWS, stuffed, VERT, type Sight, type Stage } from './stage';
import { type Forest, RAYS } from './tree';

/** The realistic look, drawn the usual way: every thing once, with four looks a point at its edges. It keeps up with a film. */
/** From a net to a point of a surface with everything there is to know about it. The first look of all three starts with this. */
export const SURFACE = (cloth: boolean, drawn = false, holed = false) => `in vec3 zP,zN;in vec2 zU;uniform vec3 EYE;${STUFF}${cloth ? DRESS(holed) : drawn ? `${PRINTED}${holed ? BITTEN : ''}` : ''}
bool FRONT;Pt surface(){Pt s;s.p=zP;s.v=normalize(EYE-zP);s.n=normalize(zN);FRONT=gl_FrontFacing;if(THIN>0){if(!FRONT)s.n=-s.n;}s.g=s.n;if(dot(s.n,s.v)<.01)s.n=normalize(s.n+s.v*(.02-dot(s.n,s.v)));
  vec3 px=dFdx(zP),py=dFdy(zP);vec2 ux=dFdx(zU),uy=dFdy(zU);float turn=ux.x*uy.y-uy.x*ux.y;vec3 t=(px*uy.y-py*ux.y)*sign(turn+1e-20);t-=s.n*dot(t,s.n);s.t=dot(t,t)>1e-16?normalize(t):spin(s.n);
  s.base=COL;s.warp=COL;s.rough=ROUGH;s.metal=METAL;s.coat=COAT;s.fuzz=FUZZ;s.silk=SILK;s.through=THRU;s.sheer=SHEER;s.clear=CLEAR;s.high=1.;${cloth ? 'dress(s,zU,ux,uy,FRONT);' : drawn ? `${holed ? 'bitten(zU,ux,uy);if(NET>0.)s.sheer=1e-4;' : ''}if(!FRONT)s.base=mix(s.base,TWO,BACK);vec4 pic=printed(zU,ux,uy);if(PRINT>1){if(pic.a<.5)discard;pic.a=1.;}s.base=mix(s.base,pic.rgb,pic.a*(FRONT?1.:1.-BACK*.75));` : ''}
  return s;}
`;
/** All light that a point of a surface sends to the camera. */
export const LIT = `uniform sampler2D HAZE,HAZE2,HAZED,HAZEL;uniform int HAS;
/** What the smaller picture says of the lamps: how much of each gets here, and how far its four points are apart in that. */
vec4 LIT_=vec4(1.),APART_=vec4(1.);
/** Light from all around, from the smaller picture that it was worked out in. Of the four points there around this one, those on the same surface count. */
vec4 aura(Pt s,vec3 r,out float open){if(HAS>0&&s.sheer<=0.){vec2 z=vec2(textureSize(HAZE,0)),q=gl_FragCoord.xy*.5-.5,f=fract(q);ivec2 i=ivec2(floor(q));float d=length(s.p-EYE),w=0.;vec4 a=vec4(0.),l=a,lo=vec4(1.),hi=a;float o=0.;for(int k=0;k<4;k++){ivec2 e=ivec2(k&1,k>>1),p=clamp(i+e,ivec2(0),ivec2(z)-1);vec4 g=texelFetch(HAZED,p,0);float m=max(dot(g.xyz,s.g),0.);m*=m;m*=m;float x=((e.x>0?f.x:1.-f.x)*(e.y>0?f.y:1.-f.y)+.01)*(m+1e-4)*exp(-abs(g.w-d)/(d*.012))+1e-9;a+=texelFetch(HAZE,p,0)*x;o+=texelFetch(HAZE2,p,0).r*x;vec4 q=texelFetch(HAZEL,p,0);l+=q*x;if(x>1e-6){lo=min(lo,q);hi=max(hi,q);}w+=x;}LIT_=l/w;APART_=w>1e-3?hi-lo:vec4(1.);open=o/w;return a/w;}return heaven(s.p,s.g,r,vec2(0.),open);}
/** Only along the edges of a shadow every point has to look for itself. */
float reaches(int i,Pt s,float fl){return HAS>0&&s.sheer<=0.&&APART_[i]<.22?LIT_[i]:seen(i,s.p+s.g*SLIP*(.5+1.5*(1.-fl)));}
vec3 lit(Pt s){vec3 sum=vec3(0.),shine=vec3(0.);float nv=max(dot(s.n,s.v),0.),open;vec3 r=reflect(-s.v,s.n);vec4 h=aura(s,r,open);
  for(int i=0;i<MANY;i++){float far;vec4 l=lamp(i,s.p,far);float fl=dot(s.g,l.xyz);if(l.w<=0.||(fl<=0.&&s.through<=0.))continue;float more=LP[i].w<.5?LA[i].w*.5:.5*min(.25,LP[i].w>1.5?.02:LA[i].w/far);vec3 c=LC[i].rgb*l.w;
    if(fl>0.){float k=reaches(i,s,fl)*smoothstep(0.,.12,fl);vec3 z=k+gathered(i,s.p);if(z.r+z.g+z.b>0.){vec3 a,b;answer(s,l.xyz,more,a,b);sum+=a*c*z*(1.-s.through*.35);shine+=b*c*z;}}
    else{float k=seen(i,s.p-s.g*SLIP*2.);sum+=c*k*-fl*s.through*s.base*mix(vec3(1.),s.base/max(max(s.base.r,max(s.base.g,s.base.b)),.05),.5);}}
  vec3 f=f0Of(s),all=s.base*(1.-s.metal)*(1.-s.clear);
  /* Light that is caught between folds comes out in the colour of the thing (after Jimenez, 2016). */
  vec3 a=max(2.0404*s.base-.3324,0.),b=-4.7951*s.base+.6417,c=2.7552*s.base+.6903;float o=h.a;vec3 back=max(vec3(o),((o*a+b)*o+c)*o);
  sum+=all*sky(s.n)*mix(h.rgb,back,.3);if(s.through>0.)sum+=all*sky(-s.g)*mix(.5,1.,o)*s.through*.5;
  vec3 g=gleam(f,s.rough,nv),seenm=room(r,s.rough),coatm=room(r,.03);float copen=open;/*RAYS*/float still=min(open,mix(1.,o,s.rough));shine+=seenm*g*still*s.high;
  if(s.coat>0.){float k=s.coat*(.04+.96*pow(1.-nv,5.));sum*=1.-k;shine=shine*(1.-k)+coatm*k*copen;}
  if(s.fuzz>0.){float pile=s.fuzz*s.fuzz;shine+=s.fuzz*sky(s.n)*h.rgb*pow(1.-nv,mix(3.,2.,pile))*mix(.35,1.2,pile)*mix(vec3(.6),clamp(s.warp*3.+.06,0.,1.),.35+.5*pile);}
  return sum+shine+GLOW;}
`;
/** Things that are smooth or clear show what is really there: one ray for a mirror, a few for glass. Everything a ray meets is lit the simple way. */
const MIRROR = `uniform int CATCH,BEHIND,ME;${RAYS}${TABLE}vec3 plain(Pt s){vec3 c=vec3(0.);for(int i=0;i<MANY;i++){float f;vec4 l=lamp(i,s.p,f);float k=dot(s.n,l.xyz)*l.w;if(k>0.)c+=LC[i].rgb*k*(glance(i,s.p+s.g*SLIP)+gathered(i,s.p));}vec3 r=reflect(-s.v,s.n);return s.base*(1.-s.metal)*(c+sky(s.n)*.75)+room(r,max(s.rough,.2))*gleam(f0Of(s),s.rough,max(dot(s.n,s.v),0.))+(s.metal>0.?s.base*c*s.metal*.25:vec3(0.));}
/** What comes from a side. \`found\` says whether a thing or the ground was there. */
vec3 comes(vec3 p,vec3 d,float rough,out float found){Hit h=meet(p,d,1e4,.5);float e=below(p,d);found=1.;Pt s;if(e>0.&&e<h.t){vec3 q=p+d*e;float k=CATCH>0?0.:fades(q);if(k>0.){s=earth();s.p=q;s.v=-d;s.n=s.g=vec3(0.,1.,0.);s.t=vec3(1.,0.,0.);found=k;return mix(backdrop(d),plain(s),k);}}
  if(h.stuff<0){found=0.;return room(d,rough);}s=made(h.stuff);s.p=p+d*h.t;s.v=-d;s.n=h.n;s.g=h.g;if(dot(s.g,d)>0.){s.g=-s.g;s.n=-s.n;}s.t=spin(s.n);if(s.clear>.5)return room(reflect(d,s.n),0.)*.25+backdrop(d)*s.base*.75;return plain(s)+TT(3,h.stuff).rgb;}
/** Through glass, and how much of what the picture will be laid over shows through: in, perhaps thrown back inside once or twice, and out again. */
vec3 across(Pt s,float bend,out float bare){vec3 d=refract(-s.v,s.n,1./bend),p=s.p-d*SLIP*.02,left=vec3(1.);float f;LEFT_=ME;CLOSE_=SLIP*.05;for(int k=0;k<4;k++){Hit h=meet(p,d,1e4,.5);if(h.stuff<0||TT(4,h.stuff).a>0.)break;left*=exp(-DEEP*(1.-COL)*h.t*3.);p+=d*h.t;LEFT_=h.stuff;vec3 n=dot(h.n,d)>0.?-h.n:h.n,e=refract(d,n,bend);bool out_=dot(e,e)>.01;d=out_?e:reflect(d,n);p-=d*SLIP*.02;if(out_)break;}vec3 c=comes(p,d,0.,f);LEFT_=-1;/* The film is only seen where the way goes on about as it came. Light that was bent far aside comes from the surroundings. */float k=BEHIND>0?0.:(1.-f)*smoothstep(.45,.85,dot(d,-s.v));bare=k*dot(left,vec3(.3333));return left*c*(1.-k);}
`;
const DRAW = (cloth: boolean, rays: boolean, small = false, holed = false) => `${HEAD}${GRAIN}${POINT}${ROOM}${BOUNCE}${LAMPS}${SHADOWS}${FILM}${SURFACE(cloth, false, holed)}${rays ? MIRROR : ''}${LIT.replace('/*RAYS*/', rays ? `float worth=max(max(g.r,max(g.g,g.b)),s.coat*(.04+.96*pow(1.-nv,5.)));if((s.rough<.42||s.coat>0.)${small ? '&&worth>.046' : ''}){float found;vec3 t=comes(s.p+s.g*SLIP*.1,r,s.rough,found);float k=s.coat>0.?1.:1.-smoothstep(.16,.42,s.rough);${small ? 'k*=smoothstep(.046,.08,worth);' : ''}seenm=mix(seenm,t,k);open=mix(open,1.,k);coatm=mix(coatm,t,k);copen=mix(copen,1.,k);}` : '')}uniform float EXPO;${rays ? 'uniform int SELF;' : ''}out vec4 o;
void main(){${rays ? 'NOT_=SELF;' : ''}Pt s=surface();float see=1.;if(s.sheer>0.){float f=abs(dot(s.g,s.v));see=mix(1.-s.sheer,1.,pow(1.-f,2.5));if(see<.004)discard;}${holed ? 'if(HOLE<.02)discard;' : ''}
  float hole=0.;vec3 c=lit(s);
  if(s.clear>0.){float nv=max(dot(s.n,s.v),0.),k=.04+.96*pow(1.-nv,5.);${rays ? 'float bare;c+=s.clear*(1.-k)*across(s,BEND,bare);hole=s.clear*(1.-k)*bare;' : 'vec3 d=refract(-s.v,s.n,1./BEND),e=normalize(mix(d,-s.v,.25)+d*.6);c+=s.clear*(1.-k)*pow(max(s.base,1e-3),vec3(DEEP*.5))*mix(room(e,s.rough),backdrop(-s.v),smoothstep(.35,.9,nv)*.5);'}}
  vec3 e=srgb(film(c*EXPO));${holed ? '/* How much is here says how many of the points in this one are drawn, so the colour stays whole. */if(SHEER<=0.){o=vec4(e,HOLE);return;}see*=HOLE;' : ''}o=vec4(e*see,see*max(1.-hole,max(e.r,max(e.g,e.b))));}`;
/** Says that what was drawn with holes is solid where it is. */
const WHOLE = `${HEAD}out vec4 o;void main(){o=vec4(1.);}`;
/** Whether what is around a thing can be seen in it. */
export const shiny = (t: Thing) => (t.stuff.clear ?? 0) > 0.5 || (t.stuff.coat ?? 0) > 0.2 || (t.stuff.rough < 0.4 && ((t.stuff.metal ?? 0) > 0.3 || t.stuff.rough < 0.2));
/** The ground: a surface that fades into what is around, or only the shadows on it. */
const FLOOR = `${HEAD}${GRAIN}${POINT}${ROOM}${BOUNCE}${LAMPS}${SHADOWS}${FILM}${SURFACE(false)}${LIT}uniform float EXPO,DARK,FADE;uniform vec3 MID;uniform int CATCH;out vec4 o;
void main(){Pt s=surface();s.t=vec3(1.,0.,0.);float far=smoothstep(FADE*.35,FADE,length(s.p.xz-MID.xz));if(CATCH>0){vec3 full=vec3(0.),got=vec3(0.);for(int i=0;i<MANY;i++){float q;vec4 l=lamp(i,s.p,q);float c=max(dot(s.n,l.xyz),0.)*l.w;full+=LC[i].rgb*c;if(c>0.)got+=LC[i].rgb*c*(seen(i,s.p+s.n*SLIP)+gathered(i,s.p));}float x;vec4 h=heaven(s.p,s.n,s.n,vec2(0.),x);full+=sky(s.n);got+=sky(s.n)*h.rgb;float k=dot(got,vec3(.333))/max(dot(full,vec3(.333)),1e-4);o=vec4(srgb(film(max(got-full,0.)*.3*EXPO))*step(1e-4,k-1.),clamp((1.-k)*smoothstep(.015,.1,1.-k)*DARK,0.,1.))*(1.-far);return;}
  o=vec4(srgb(film(mix(lit(s),backdrop(-s.v),far)*EXPO)),1.);}`;
const BEHIND = `in vec2 u;uniform int HARD;${ROOM}${FILM}uniform vec3 AX,AY,AZ;uniform float EXPO;out vec4 o;void main(){vec2 q=u*2.-1.;vec3 d=normalize(AZ+AX*q.x+AY*q.y);o=vec4(srgb(film(clouds(d,backdrop(d),HARD>0)*EXPO)),1.);}`;
/** Light from all around is soft, so half the size is enough for it. First: which way everything faces and how far away it is. */
export const PLACE = (holed: boolean) => `${HEAD}${holed ? BARE(true) : ''}in vec3 zP,zN;uniform vec3 EYE;uniform int THIN;out vec4 o;void main(){${holed ? 'if(left_()<.5)discard;' : ''}vec3 n=normalize(zN);if(THIN>0&&!gl_FrontFacing)n=-n;o=vec4(n,length(zP-EYE));}`;
const HAZY = (half: boolean) => `${GRAIN}${POINT}${ROOM}${BOUNCE}${LAMPS}${SHADOWS}in vec2 u;uniform sampler2D G;uniform vec3 EYE,AX,AY,AZ;layout(location=0) out vec4 o;layout(location=1) out vec4 o2;layout(location=2) out vec4 o3;void main(){ivec2 p=ivec2(gl_FragCoord.xy);vec4 g=texelFetch(G,p,0);o=o2=o3=vec4(1.);${half ? 'H0=(p.x+p.y)&1;HS=2;' : ''}if(g.w<=0.)return;vec2 q=u*2.-1.;vec3 d=normalize(AZ+AX*q.x+AY*q.y);float a=grain(vec2(p)),b=grain(vec2(p.yx)+47.3),open;vec3 P=EYE+d*g.w;vec4 lamps=vec4(1.);for(int i=0;i<MANY;i++){float far,fl;vec4 l=lamp(i,P,far);fl=dot(g.xyz,l.xyz);lamps[i]=fl>0.&&l.w>0.?seen(i,P+g.xyz*SLIP*(.5+1.5*(1.-fl))):0.;}o3=lamps;o=heaven(P,g.xyz,reflect(d,g.xyz),vec2(a,b+1e-3),open);o2=vec4(open);}`;
const DIMS = `${GRAIN}${POINT}${ROOM}${BOUNCE}${LAMPS}${SHADOWS}in vec2 u;uniform sampler2D G;uniform vec3 EYE,AX,AY,AZ;out vec4 o;void main(){vec4 g=texelFetch(G,ivec2(gl_FragCoord.xy),0);o=vec4(1.);if(g.w<=0.)return;vec2 q=u*2.-1.;vec3 P=EYE+normalize(AZ+AX*q.x+AY*q.y)*g.w;vec4 l_=vec4(1.);for(int i=0;i<MANY;i++){float far;vec4 l=lamp(i,P,far);l_[i]=dot(g.xyz,l.xyz)>-.1&&l.w>0.?seen(i,P+g.xyz*SLIP):0.;}o=l_;}`;
const SMOOTH = `uniform sampler2D S,S2,G;uniform int W;layout(location=0) out vec4 o;layout(location=1) out vec4 o2;void main(){ivec2 p=ivec2(gl_FragCoord.xy),z=textureSize(S,0)-1;vec4 g=texelFetch(G,p,0);vec4 a=vec4(0.),b=a;float w=0.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){ivec2 e=clamp(p+ivec2(x,y)*W,ivec2(0),z);vec4 h=texelFetch(G,e,0);float n=max(dot(g.xyz,h.xyz),0.);n*=n;n*=n;n*=n;float k=(x==0?1.:.75)*(y==0?1.:.75)*n*exp(-abs(g.w-h.w)/(g.w*.004*float(W)+1e-5))+1e-6;a+=texelFetch(S,e,0)*k;b+=texelFetch(S2,e,0)*k;w+=k;}o=a/w;o2=b/w;}`;
export const SHEET: Thing = { id: 'ground', net: { x: Float32Array.from([-1, 0, -1, 1, 1, 0, -1, 1, 1, 0, 1, 1, -1, 0, 1, 1]), face: Float32Array.from([0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0]), uv: Float32Array.from([0, 0, 1, 0, 1, 1, 0, 1]), tris: Uint32Array.from([0, 2, 1, 0, 3, 2]), moved: 0, made: 0 }, stuff: { colour: [0.5, 0.5, 0.5], rough: 0.8 } };
export const groundAt = (s: Scene, at: Sight): Thing => { const far = at.R * 40; return { ...SHEET, stuff: s.ground.stuff, at: Float32Array.from([far, 0, 0, 0, 1, 0, 0, 0, far, at.mid[0], s.ground.high, at.mid[2]]) }; };

/** What the floor throws back up of the light that falls on it. Where there is none, or only one in footage, it is grey: nothing real hangs over a black hole. */
export const earthOf = (s: Scene) => (light: (d: V3) => V3): V3 | undefined => { const f = floorOf(s); if (!f && s.ground.kind !== 'solid' && (s.room.kind === 'picture' || s.room.kind === 'plain')) return undefined; const c = f?.stuff.colour ?? (s.ground.kind === 'solid' ? s.ground.stuff.colour : [0.22, 0.22, 0.22]), sides = [[0, 1, 0], [0.7, 0.6, 0.4], [-0.7, 0.6, 0.4], [0, 0.6, -0.8]].map((d) => light(d as V3)); return [0, 1, 2].map((i) => c[i] * (sides.reduce((a, x) => a + x[i], 0) / 4 + s.lamps.reduce((a, l) => a + (l.kind === 'sun' ? l.colour[i] * l.power * Math.max(0, Math.sin((l.up * Math.PI) / 180)) : 0), 0) * 0.85)) as V3; };

export class Real {
  private room?: { w: number; h: number; many: number; f: WebGLFramebuffer; c: WebGLRenderbuffer; d: WebGLRenderbuffer }; private half: Tex[] = []; private deep?: Tex; private marks: Tex[] = []; private under?: Tex; private focus: Focus;
  constructor(private gpu: Gpu, private stage: Stage, private forest: Forest) { this.focus = new Focus(gpu, stage); }
  drop() { this.focus.drop(); this.gpu.free(...this.half, this.deep, this.under, ...this.marks, ...this.dims); this.dims = []; this.under = undefined; this.half = []; this.marks = []; this.deep = undefined; this.let_(); }
  private let_() { const g = this.gpu.g, r = this.room; if (r) { g.deleteFramebuffer(r.f); g.deleteRenderbuffer(r.c); g.deleteRenderbuffer(r.d); } this.room = undefined; }
  private space(w: number, h: number) {
    const g = this.gpu.g; if (this.room?.w === w && this.room.h === h) return this.room; this.let_(); const many = Math.min(4, g.getParameter(g.MAX_SAMPLES) as number), f = g.createFramebuffer()!, [c, d] = [g.createRenderbuffer()!, g.createRenderbuffer()!]; g.bindFramebuffer(g.FRAMEBUFFER, f);
    for (const [b, form, at] of [[c, g.RGBA8, g.COLOR_ATTACHMENT0], [d, g.DEPTH_COMPONENT24, g.DEPTH_ATTACHMENT]] as const) { g.bindRenderbuffer(g.RENDERBUFFER, b); g.renderbufferStorageMultisample(g.RENDERBUFFER, many, form, w, h); g.framebufferRenderbuffer(g.FRAMEBUFFER, at, g.RENDERBUFFER, b); } return (this.room = { w, h, many, f, c, d });
  }
  /** Light from all around, at half the size, with its grain taken out. */
  private haze(s: Scene, at: Sight, w: number, h: number): Record<string, Val> {
    const { gpu, stage } = this, g = gpu.g, W = Math.ceil(w / 2), H = Math.ceil(h / 2); if (this.half[0]?.w !== W || this.half[0].h !== H) { gpu.free(...this.half, this.deep); const t = (f: Tex['form']) => gpu.tex(W, H, f, { soft: false }); this.half = [t('rgba16'), t('rgba8'), t('rgba8'), t('rgba8'), t('rgba8'), t('rgba8')]; this.deep = t('depth'); }
    let [G, a, a2, b, b2, L] = this.half; gpu.into([G], this.deep); g.clearColor(0, 0, 0, 0); g.clearDepth(1); g.depthMask(true); g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT); g.enable(g.DEPTH_TEST); g.depthFunc(g.LEQUAL); g.disable(g.BLEND); g.disable(g.CULL_FACE); stage.lay([...s.things.filter((t) => t.seen !== false && !t.stuff.sheer && !t.stuff.net), ...(s.ground.kind !== 'none' ? [groundAt(s, at)] : [])], PLACE, at.vals); g.disable(g.DEPTH_TEST);
    gpu.run(HAZY(stage.small), [a, a2, L], { ...at.vals, ...ways(at), G }); for (const W2 of stage.small ? [1, 2, 3] : [1, 2, 3, 1]) { gpu.run(SMOOTH, [b, b2], { S: a, S2: a2, G, W: W2 }); [a, a2, b, b2] = [b, b2, a, a2]; } return { HAZE: a, HAZE2: a2, HAZED: G, HAZEL: L, HAS: 1 };
  }
  private ink(s: Scene, at: Sight, shown: Thing[], to: Tex) {
    const { gpu, stage } = this, g = gpu.g, { w, h } = to; if (this.marks[0]?.w !== w || this.marks[0].h !== h) { gpu.free(...this.marks); this.marks = [gpu.tex(w, h, 'rgba16', { soft: false }), gpu.tex(w, h, 'depth'), gpu.tex(Math.ceil(w / 8), Math.ceil(h / 8), 'rgba8', { soft: false })]; } const [m, d, near] = this.marks, WIDE = Math.max(0.8, (s.toon.ink / 2000) * h);
    gpu.into([m], d); g.clearColor(0, 0, 0, 0); g.clearDepth(1); g.depthMask(true); g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT); g.enable(g.DEPTH_TEST); g.depthFunc(g.LEQUAL); g.disable(g.BLEND); stage.lay(shown.filter((t) => !t.stuff.net), MARK, at.vals, (t) => ({ ID: t.catch ? 0 : shown.indexOf(t) + 1 })); g.disable(g.DEPTH_TEST); gpu.run(NEAR_INK, [near], { G: m, WIDE });
    gpu.into([to]); g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA); gpu.pass(INK, { G: m, NEAR_: near, LINE: s.toon.line, WIDE, INNER: s.toon.inner }); g.disable(g.BLEND);
  }
  private dims: Tex[] = [];
  /** For the toon look: how much of each lamp gets where, worked out in a smaller picture. */
  private dim(s: Scene, at: Sight, w: number, h: number, part: number): Record<string, Val> {
    const { gpu, stage } = this, g = gpu.g, W = Math.max(2, Math.round(w * part)), H = Math.max(2, Math.round(h * part)); if (this.dims[0]?.w !== W || this.dims[0].h !== H) { gpu.free(...this.dims); this.dims = [gpu.tex(W, H, 'rgba16', { soft: false }), gpu.tex(W, H, 'rgba8', { soft: false }), gpu.tex(W, H, 'depth')]; } const [G, L, d] = this.dims;
    gpu.into([G], d); g.clearColor(0, 0, 0, 0); g.clearDepth(1); g.depthMask(true); g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT); g.enable(g.DEPTH_TEST); g.depthFunc(g.LEQUAL); g.disable(g.BLEND); g.disable(g.CULL_FACE); stage.lay([...s.things.filter((t) => t.seen !== false && !t.stuff.sheer && !t.stuff.net && !bends(t)), ...(s.ground.kind !== 'none' ? [groundAt(s, at)] : [])], PLACE, at.vals); g.disable(g.DEPTH_TEST);
    gpu.run(DIMS, [L], { ...at.vals, ...ways(at), G }); return { DIM: L, DIMG: G, SMALL: 1 };
  }
  /** Draws a scene into a texture. `part` is how large the picture is that the toon look works out light in. */
  paint(s: Scene, at: Sight, all: Around, to: Tex, toon = false, rays = true, part = 1) {
    const { gpu, stage } = this, g = gpu.g, soft: Record<string, Val> = toon ? { WHOLE: [to.w, to.h], ...(part < 1 ? this.dim(s, at, to.w, to.h, part) : { SMALL: 0 }) } : this.haze(s, at, to.w, to.h), r = this.space(to.w, to.h); g.bindFramebuffer(g.FRAMEBUFFER, r.f); g.viewport(0, 0, to.w, to.h); g.clearColor(0, 0, 0, 0); g.clearDepth(1); g.depthMask(true); g.disable(g.BLEND); g.disable(g.CULL_FACE); g.disable(g.DEPTH_TEST); g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT);
    rays &&= !toon && s.things.some((t) => !t.catch && shiny(t)); const glows = !toon && (s.caustics ?? 0) > 0 && s.lamps.length > 0 && s.things.some(throws); if (rays || glows) this.forest.follow(s); const lit = glows ? this.focus.follow(s, at, all, this.forest) : { CAUS: 0 }; g.bindFramebuffer(g.FRAMEBUFFER, r.f); g.viewport(0, 0, to.w, to.h); const table: Record<string, Val> = rays ? tabled(s, at, all, this.forest) : {}, base: Record<string, Val> = { PUNCH: s.punch, ...at.vals, ...lit, ...soft, ROOM: all.blur, SOFT: all.soft, ...(toon ? { STEPS: Math.max(2, Math.round(s.toon.steps)), SOFTLY: s.toon.soft, SHADE: s.toon.shade, RIM: s.toon.rim } : {}) }; if (s.behind) gpu.pass(BEHIND, { ...base, HARD: toon ? 1 : 0, ...ways(at) }); g.enable(g.DEPTH_TEST); g.depthFunc(g.LEQUAL);
    const bright = (t: Thing) => rays && shiny(t) && !isCloth(t), one = (t: Thing, seed: number) => { if (t.catch) { const c = gpu.prog(VERT, toon ? CEL(true) : FLOOR); if (c) { gpu.use(c, { ...base, ...stuffed(t.stuff), zB: placed(t), MID: at.mid, CATCH: 1, DARK: t.catch, FADE: 1e9, THIN: t.thin ? 1 : 0 }); stage.draw(t); } return; } const bitten = holed(t), p = gpu.prog(VERT, toon ? CEL(false, false, bitten) : DRAW(isCloth(t), bright(t), stage.small, bitten)); if (!p) return; gpu.use(p, { ...base, ...stuffed(t.stuff), ...(isCloth(t) && !toon ? stage.woven(t.stuff) : {}), zB: placed(t), THIN: t.thin ? 1 : 0, SEED: seed, ...(t.flat ? { RIM: 0 } : {}), ...(bright(t) ? { ...table, SELF: t.convex && !t.stuff.clear ? s.things.indexOf(t) : -1, ME: s.things.indexOf(t) } : {}) }); if (!bitten || toon || t.stuff.sheer) { stage.draw(t); return; } g.enable(g.SAMPLE_ALPHA_TO_COVERAGE); stage.draw(t); g.disable(g.SAMPLE_ALPHA_TO_COVERAGE); const q = gpu.prog(VERT, WHOLE); if (q) { gpu.use(q, { zV: at.V, zB: placed(t) }); g.depthFunc(g.EQUAL); g.colorMask(false, false, false, true); stage.draw(t); g.colorMask(true, true, true, true); g.depthFunc(g.LEQUAL); } }, veil = (t: Thing) => !t.catch && ((t.stuff.sheer ?? 0) > 0 || (toon && t.flat && (t.stuff.clear ?? 0) > 0.5)), glassy = (t: Thing) => toon && bends(t), shown = s.things.filter((t) => t.seen !== false), far = (t: Thing) => { if (t.flat) return 1e9; const m = placed(t); return isCloth(t) || !t.at ? 0 : Math.hypot(m[12] - at.view.eye[0], m[13] - at.view.eye[1], m[14] - at.view.eye[2]); };
    // The closest first and floors last, so that nothing is worked out that something else covers.
    shown.map((t, i) => [far(t), t, i] as const).sort((a, b) => a[0] - b[0]).forEach(([, t, i]) => { if (!veil(t) && !glassy(t)) one(t, i); });
    if (s.ground.kind !== 'none') { const p = gpu.prog(VERT, toon ? CEL(true) : FLOOR), t = groundAt(s, at); if (p) { gpu.use(p, { ...base, ...stuffed(t.stuff), zB: t.at ? placed(t) : SAME, MID: at.mid, CATCH: s.ground.kind === 'catch' ? 1 : 0, DARK: s.ground.shadow, FADE: at.R * 9 }); if (s.ground.kind === 'catch') { g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA); g.depthMask(false); } stage.draw(t); g.disable(g.BLEND); g.depthMask(true); } }
    // What lets things behind it through comes last: first the sides that look away, then those that look here.
    g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA); g.depthMask(false); shown.forEach((t, i) => { if (!veil(t)) return; g.enable(g.CULL_FACE); for (const side of [g.FRONT, g.BACK]) { g.cullFace(side); one(t, i); } g.disable(g.CULL_FACE); }); g.depthMask(true); g.disable(g.BLEND);
    // Drawn glass shows the finished drawing of everything else, bent.
    if (shown.some(glassy)) {
      if (this.under?.w !== to.w || this.under.h !== to.h) { gpu.free(this.under); this.under = gpu.tex(to.w, to.h, 'rgba8'); } gpu.into([this.under]); g.bindFramebuffer(g.READ_FRAMEBUFFER, r.f); g.blitFramebuffer(0, 0, to.w, to.h, 0, 0, to.w, to.h, g.COLOR_BUFFER_BIT, g.NEAREST); g.bindFramebuffer(g.FRAMEBUFFER, r.f); g.viewport(0, 0, to.w, to.h);
      const p = gpu.prog(VERT, CEL(false, true)); if (p) { gpu.use(p, { ...base, ...ways(at), UNDER: this.under }); g.enable(g.CULL_FACE); g.cullFace(g.BACK); for (const t of shown) if (glassy(t)) { gpu.set({ ...stuffed(t.stuff), zB: placed(t), THIN: 0, LARGE: large(t), BALL: t.ball ? 1 : 0, LIQUID: t.liquid ? 1 : 0, MIDDLE: placed(t).slice(12, 15) }); stage.draw(t); } g.disable(g.CULL_FACE); }
    }
    gpu.into([to]); g.bindFramebuffer(g.READ_FRAMEBUFFER, r.f); g.blitFramebuffer(0, 0, to.w, to.h, 0, 0, to.w, to.h, g.COLOR_BUFFER_BIT, g.NEAREST); g.bindFramebuffer(g.READ_FRAMEBUFFER, null); if (toon && s.toon.ink > 0) this.ink(s, at, shown, to); gpu.tidy();
  }
}
