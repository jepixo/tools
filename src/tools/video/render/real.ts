import { type Gpu, HEAD, type Tex, type Val, once } from './gpu';
import { BARE, BITTEN, BOUNCE, DRESS, FILM, PRINTED, GRAIN, LAMPS, POINT, ROOM, STUFF } from './light';
import { Bounced } from './bounce';
import { KEPT } from './cards';
import { Focus } from './focus';
import { bends, BURNING, dyed, isCloth, large, TABLE, tabled, throws, ways } from './later';
import type { Around } from './room';
import { type Scene, type Thing, type V3, wordOf } from './scene';
import { CEL, INK, NEAR_INK, partsOf, PLACE as MARK } from './toon';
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
#ifdef BOUNCED
/** Light from other things. */ vec3 FROM_=vec3(0.);
#endif
/** Light from all around, from the smaller picture that it was worked out in. Of the four points there around this one, those on the same surface count. */
vec4 aura(Pt s,vec3 r,out float open){if(HAS>0&&s.sheer<=0.){vec2 z=vec2(textureSize(HAZE,0)),q=gl_FragCoord.xy*.5-.5,f=fract(q);ivec2 i=ivec2(floor(q));float d=length(s.p-EYE),w=0.;vec4 a=vec4(0.),l=a,lo=vec4(1.),hi=a;float o=0.;
#ifdef BOUNCED
vec4 b=a;
#endif
for(int k=0;k<4;k++){ivec2 e=ivec2(k&1,k>>1),p=clamp(i+e,ivec2(0),ivec2(z)-1);vec4 g=texelFetch(HAZED,p,0);float m=max(dot(g.xyz,s.g),0.);m*=m;m*=m;float x=((e.x>0?f.x:1.-f.x)*(e.y>0?f.y:1.-f.y)+.01)*(m+1e-4)*exp(-abs(g.w-d)/(d*.012))+1e-9;a+=texelFetch(HAZE,p,0)*x;
#ifdef BOUNCED
b+=texelFetch(HAZE2,p,0)*x;
#else
o+=texelFetch(HAZE2,p,0).r*x;
#endif
vec4 q=texelFetch(HAZEL,p,0);l+=q*x;if(x>1e-6){lo=min(lo,q);hi=max(hi,q);}w+=x;}LIT_=l/w;APART_=w>1e-3?hi-lo:vec4(1.);
#ifdef BOUNCED
FROM_=b.rgb/w;o=b.a;
#endif
open=o/w;return a/w;}return heaven(s.p,s.g,r,vec2(0.),open);}
/** Only along the edges of a shadow every point has to look for itself. */
float reaches(int i,Pt s,float fl){return HAS>0&&s.sheer<=0.&&APART_[i]<.22?LIT_[i]:seen(i,s.p+s.g*SLIP*(.5+1.5*(1.-fl)));}
vec3 lit(Pt s){vec3 sum=vec3(0.),shine=vec3(0.);float nv=max(dot(s.n,s.v),0.),open;
  /* At the outline of a fold everything shines, but only in a sliver of a point. Taken for the whole point it made light specks. So nobody looks more along a surface than it turns within a point. */
  nv=max(nv,min(.4,length(fwidth(normalize(zN)))));vec3 r=reflect(-s.v,s.n);vec4 h=aura(s,r,open);
  for(int i=0;i<MANY;i++){float far;vec4 l=lamp(i,s.p,far);float fl=dot(s.g,l.xyz);if(l.w<=0.||(fl<=0.&&s.through<=0.))continue;float more=LP[i].w<.5?LA[i].w*.5:.5*min(.25,LP[i].w>1.5?.02:LA[i].w/far);vec3 c=LC[i].rgb*l.w;
    if(fl>0.){float k=reaches(i,s,fl)*smoothstep(0.,.12,fl);vec3 z=k+gathered(i,s.p);if(z.r+z.g+z.b>0.){vec3 a,b;answer(s,l.xyz,more,a,b);/*OWN*/sum+=a*c*z*(1.-s.through*.35);shine+=b*c*z;}}
    else{float k=seen(i,s.p-s.g*SLIP*2.);sum+=c*k*-fl*s.through*s.base*mix(vec3(1.),s.base/max(max(s.base.r,max(s.base.g,s.base.b)),.05),.5);}}
  vec3 f=f0Of(s),all=s.base*(1.-s.metal)*(1.-s.clear);
  /* Light that is caught between folds comes out in the colour of the thing (after Jimenez, 2016). */
  vec3 a=max(2.0404*s.base-.3324,0.),b=-4.7951*s.base+.6417,c=2.7552*s.base+.6903;float o=h.a;vec3 back=max(vec3(o),((o*a+b)*o+c)*o);
  
#ifdef BOUNCED
sum+=all*(sky(s.n)*h.rgb+FROM_);if(s.through>0.)sum+=all*(sky(-s.g)*mix(.5,1.,o)+FROM_)*s.through*.5;
#else
sum+=all*sky(s.n)*mix(h.rgb,back,.3);if(s.through>0.)sum+=all*sky(-s.g)*mix(.5,1.,o)*s.through*.5;
#endif

  vec3 g=gleam(f,s.rough,nv),seenm=room(r,s.rough),coatm=room(r,.03);float copen=open;/*RAYS*/float still=min(open,mix(1.,o,s.rough));shine+=seenm*g*still*s.high;
#ifdef BOUNCED
/* Where a thing stands in the way of what is mirrored, that thing shines instead. */shine+=min(FROM_/max(1.-o,.12),vec3(4.))*g*(1.-still)*s.high;
#endif

  if(s.coat>0.){float k=s.coat*(.04+.96*pow(1.-nv,5.));sum*=1.-k;shine=shine*(1.-k)+coatm*k*copen;}
  if(s.fuzz>0.){float pile=s.fuzz*s.fuzz;shine+=s.fuzz*sky(s.n)*h.rgb*pow(1.-nv,mix(3.,2.,pile))*mix(.35,1.2,pile)*mix(vec3(.6),clamp(s.warp*3.+.06,0.,1.),.35+.5*pile);}
  return sum+shine+GLOW;}
`;
/** Things that are smooth or clear show what is really there: one ray for a mirror, a few for glass. Everything a ray meets is lit the simple way. */
const MIRROR = (burns: boolean) => `uniform int CATCH,BEHIND,ME;${RAYS}${BURNING(burns)}${TABLE}
#ifdef BOUNCED
${KEPT(true)}
#endif
vec3 plain(Pt s,int id){vec3 c=vec3(0.);for(int i=0;i<MANY;i++){float f;vec4 l=lamp(i,s.p,f);float k=dot(s.n,l.xyz)*l.w;if(k>0.)c+=LC[i].rgb*k*(glance(i,s.p+s.g*SLIP)+gathered(i,s.p));}vec3 r=reflect(-s.v,s.n),a=sky(s.n)*.75;
#ifdef BOUNCED
if(id>=0)a=kept(id,s.p,s.n);
#endif
return s.base*(1.-s.metal)*(c+a)+room(r,max(s.rough,.2))*gleam(f0Of(s),s.rough,max(dot(s.n,s.v),0.))+(s.metal>0.?s.base*c*s.metal*.25:vec3(0.));}
/** What comes from a side. \`found\` says whether a thing or the ground was there. */
vec3 comes(vec3 p,vec3 d,float rough,out float found,out float far){Hit h=meet(p,d,1e4,.5);float e=below(p,d);found=1.;far=h.t;Pt s;if(e>0.&&e<h.t){vec3 q=p+d*e;far=e;float k=CATCH>0?0.:fades(q);if(k>0.){s=earth();s.p=q;s.v=-d;s.n=s.g=vec3(0.,1.,0.);s.t=vec3(1.,0.,0.);found=k;return mix(backdrop(d),plain(s,-1),k);}}
  if(h.stuff<0){found=0.;return room(d,rough);}s=made(h.stuff);s.p=p+d*h.t;s.v=-d;s.n=h.n;s.g=h.g;if(dot(s.g,d)>0.){s.g=-s.g;s.n=-s.n;}s.t=spin(s.n);if(s.clear>.5)return room(reflect(d,s.n),0.)*.25+backdrop(d)*mix(vec3(1.),s.base,clamp(TT(2,h.stuff).w/.66,0.,1.))*.75;return plain(s,h.stuff)+TT(3,h.stuff).rgb;}
vec3 comes(vec3 p,vec3 d,float rough,out float found){float far;vec3 c=comes(p,d,rough,found,far);vec4 f=burning(p,d,far);found=max(found,f.a);return c*(1.-f.a)+f.rgb;}
/** Through glass, and how much of what the picture will be laid over shows through: in, perhaps thrown back inside once or twice, and out again. */
vec3 across(Pt s,float bend,out float bare){vec3 d=refract(-s.v,s.n,1./bend),p=s.p-d*SLIP*.02,left=vec3(1.);float f;LEFT_=ME;CLOSE_=SLIP*.05;for(int k=0;k<4;k++){Hit h=meet(p,d,1e4,.5);if(h.stuff<0)break;/* A thing that stands in the water is seen through the water up to it. */if(TT(4,h.stuff).a>0.){left*=exp(-DEEP*(1.-COL)*h.t*3.);break;}left*=exp(-DEEP*(1.-COL)*h.t*3.);p+=d*h.t;LEFT_=h.stuff;/* Rays meet a simpler net than the one that is drawn. Where that one lies further in, the way only comes into it here. */if(k==0&&h.stuff==ME&&dot(h.g,d)<0.){p+=d*SLIP*.02;continue;}vec3 n=dot(h.n,d)>0.?-h.n:h.n,e=refract(d,n,bend);bool out_=dot(e,e)>.01;d=out_?e:reflect(d,n);p-=d*SLIP*.02;if(out_)break;}vec3 c=comes(p,d,0.,f);LEFT_=-1;/* The film is only seen where the way goes on about as it came. Light that was bent far aside comes from the surroundings. */float k=BEHIND>0?0.:(1.-f)*smoothstep(.45,.85,dot(d,-s.v));bare=k*dot(left,vec3(.3333));return left*c*(1.-k);}
`;
const DRAW_ = (cloth: boolean, rays: boolean, small = false, holed = false, burns = false, /** What it mirrors is in a smaller picture already. */ found = false, /** There is a picture on it. */ pic = false) => `${HEAD}${GRAIN}${POINT}${ROOM}${BOUNCE}${LAMPS}${SHADOWS}${FILM}${SURFACE(cloth, pic, holed)}${rays && !found ? MIRROR(burns) : ''}${LIT.replace('uniform int HAS;', found ? `uniform int HAS;${FOUND}` : 'uniform int HAS;').replace('/*OWN*/', burns ? 'if(LP[i].w>.5&&LP[i].w<1.5&&LC[i].w>0.)b*=s.coat>0.?0.:smoothstep(.16,.42,s.rough);' : '').replace('/*RAYS*/', rays ? `float worth=max(max(g.r,max(g.g,g.b)),s.coat*(.04+.96*pow(1.-nv,5.)));if((s.rough<.42||s.coat>0.)${small ? '&&worth>.046' : ''}){${found ? 'vec4 x;vec3 t=found4(s,x);if(x.a<0.)t=seenm;' : 'float found;vec3 t=comes(s.p+s.g*SLIP*.1,r,s.rough,found);'}float k=s.coat>0.?1.:1.-smoothstep(.16,.42,s.rough);${small ? 'k*=smoothstep(.046,.08,worth);' : ''}seenm=mix(seenm,t,k);open=mix(open,1.,k);coatm=mix(coatm,t,k);copen=mix(copen,1.,k);}` : '')}uniform float EXPO;${rays && !found ? 'uniform int SELF;' : ''}out vec4 o;
void main(){${rays && !found ? 'NOT_=SELF;' : ''}Pt s=surface();float see=1.;if(s.sheer>0.){float f=abs(dot(s.g,s.v));see=mix(1.-s.sheer,1.,pow(1.-f,2.5));if(see<.004)discard;}${holed ? 'if(HOLE<.02)discard;' : ''}
  float hole=0.;vec3 c=lit(s);
  if(s.clear>0.){float nv=max(dot(s.n,s.v),0.),k=.04+.96*pow(1.-nv,5.);${found ? 'vec4 x;found4(s,x);if(x.a<0.)x=vec4(room(-s.v,0.),0.);c+=s.clear*(1.-k)*x.rgb;hole=s.clear*(1.-k)*x.a;' : rays ? 'float bare;c+=s.clear*(1.-k)*across(s,BEND,bare);hole=s.clear*(1.-k)*bare;' : 'vec3 d=refract(-s.v,s.n,1./BEND),e=normalize(mix(d,-s.v,.25)+d*.6);c+=s.clear*(1.-k)*pow(max(s.base,1e-3),vec3(DEEP*.5))*mix(room(e,s.rough),backdrop(-s.v),smoothstep(.35,.9,nv)*.5);'}}
  vec3 e=srgb(film(c*EXPO));${holed ? '/* How much is here says how many of the points in this one are drawn, so the colour stays whole. */if(SHEER<=0.){o=vec4(e,HOLE);return;}see*=HOLE;' : ''}o=vec4(e*see,see*max(1.-hole,max(e.r,max(e.g,e.b))));}`;
const DRAW = once(DRAW_);
/** What the smaller picture found for this thing. Of the four points there around this one, those on the same thing that face about the same way count. \`x\` is what comes through it, with less than nothing in its last number where nothing was found. */
const FOUND = `uniform int ME;uniform sampler2D GLOSS,CLEARS;
vec3 found4(Pt s,out vec4 x){vec2 z=vec2(textureSize(GLOSS,0)),q=gl_FragCoord.xy*.5-.5,f=fract(q);ivec2 i=ivec2(floor(q));vec4 a=vec4(0.);x=vec4(0.);for(int k=0;k<4;k++){ivec2 e=ivec2(k&1,k>>1),p=clamp(i+e,ivec2(0),ivec2(z)-1);vec4 h=texelFetch(GLOSS,p,0);if(int(h.a+.5)!=ME+1)continue;float n=max(dot(texelFetch(HAZED,p,0).xyz,s.g),0.),w=((e.x>0?f.x:1.-f.x)*(e.y>0?f.y:1.-f.y)+.01)*(n*n*n*n+1e-3);a+=vec4(h.rgb,1.)*w;x+=texelFetch(CLEARS,p,0)*w;}if(a.a<=0.){x.a=-1.;return vec3(0.);}x/=a.a;return a.rgb/a.a;}
`;
/** Only what comes to a shiny thing from its surroundings, and through a clear one, for a smaller picture. */
const GLOSSY_ = (burns: boolean) => `${HEAD}${GRAIN}${POINT}${ROOM}${BOUNCE}${LAMPS}${SHADOWS}${SURFACE(false)}${MIRROR(burns)}uniform int SELF;layout(location=0) out vec4 o;layout(location=1) out vec4 o2;
void main(){NOT_=SELF;Pt s=surface();float nv=max(dot(s.n,s.v),0.),found;vec3 r=reflect(-s.v,s.n),g=gleam(f0Of(s),s.rough,nv);o=vec4(room(r,s.rough),0.);o2=vec4(0.);if(max(max(g.r,max(g.g,g.b)),s.coat*(.04+.96*pow(1.-nv,5.)))>.04)o.rgb=comes(s.p+s.g*SLIP*.1,r,s.rough,found);o.a=float(ME+1);if(s.clear>0.){float bare;vec3 c=across(s,BEND,bare);o2=vec4(c,bare);}}`;
const GLOSSY = once(GLOSSY_);
/** Says that what was drawn with holes is solid where it is. */
const WHOLE = `${HEAD}out vec4 o;void main(){o=vec4(1.);}`;
/** Whether what is around a thing can be seen in it. */
export const shiny = (t: Thing) => (t.stuff.clear ?? 0) > 0.5 || (t.stuff.coat ?? 0) > 0.2 || (t.stuff.rough < 0.4 && ((t.stuff.metal ?? 0) > 0.3 || t.stuff.rough < 0.2));
/** The ground: a surface that fades into what is around, or only the shadows on it. */
const FLOOR = `${HEAD}${GRAIN}${POINT}${ROOM}${BOUNCE}${LAMPS}${SHADOWS}${FILM}${SURFACE(false)}${LIT}uniform float EXPO,DARK,FADE;uniform vec3 MID;uniform int CATCH;out vec4 o;
void main(){Pt s=surface();s.t=vec3(1.,0.,0.);float far=smoothstep(FADE*.35,FADE,length(s.p.xz-MID.xz));if(CATCH>0){vec3 full=vec3(0.),got=vec3(0.);for(int i=0;i<MANY;i++){float q;vec4 l=lamp(i,s.p,q);float c=max(dot(s.n,l.xyz),0.)*l.w;full+=LC[i].rgb*c;if(c>0.)got+=LC[i].rgb*c*(seen(i,s.p+s.n*SLIP)+gathered(i,s.p));}float x;vec4 h=heaven(s.p,s.n,s.n,vec2(0.),x);full+=sky(s.n);got+=sky(s.n)*h.rgb;float k=dot(got,vec3(.333))/max(dot(full,vec3(.333)),1e-4);o=vec4(srgb(film(max(got-full,0.)*.3*EXPO))*step(1e-4,k-1.),clamp((1.-k)*smoothstep(.015,.1,1.-k)*DARK,0.,1.))*(1.-far);return;}
  o=vec4(srgb(film(mix(lit(s),backdrop(-s.v),far)*EXPO)),1.);}`;
const BEHIND_ = (cloudy: boolean, marks = false) => `${marks ? 'layout(location=1) out vec4 m;' : ''}in vec2 u;uniform int HARD;${ROOM}${FILM}uniform vec3 AX,AY,AZ;uniform float EXPO;${marks ? 'layout(location=0) ' : ''}out vec4 o;void main(){${marks ? 'm=vec4(0.);' : ''}vec2 q=u*2.-1.;vec3 d=normalize(AZ+AX*q.x+AY*q.y);o=vec4(srgb(film(${cloudy ? 'clouds(d,backdrop(d),HARD>0)' : 'backdrop(d)'}*EXPO)),1.);}`;
const BEHIND = once(BEHIND_);
/** Light from all around is soft, so half the size is enough for it. First: which way everything faces and how far away it is. */
const PLACE_ = (holed: boolean) => `${HEAD}${holed ? BARE(true) : ''}in vec3 zP,zN;uniform vec3 EYE;uniform int THIN;out vec4 o;void main(){${holed ? 'if(left_()<.5)discard;' : ''}vec3 n=normalize(zN);if(THIN>0&&!gl_FrontFacing)n=-n;o=vec4(n,length(zP-EYE));}`;
export const PLACE = once(PLACE_);
/** The same, and it also says what is wide and even, like a floor: which way it faces is twice as long there. */
const EVENLY = once((holed: boolean) => PLACE_(holed).replace('void main(){', 'uniform float EVEN;void main(){').replace('vec4(n,', 'vec4(n*(1.+EVEN),'));
const HAZY_ = (half: boolean) => `${GRAIN}${POINT}${ROOM}${BOUNCE}${LAMPS}${SHADOWS}const int BLOCK[16]=int[16](0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5);in vec2 u;uniform sampler2D G;uniform vec3 EYE,AX,AY,AZ;layout(location=0) out vec4 o;layout(location=1) out vec4 o2;layout(location=2) out vec4 o3;void main(){ivec2 p=ivec2(gl_FragCoord.xy);vec4 g=texelFetch(G,p,0);o=o2=o3=vec4(1.);${half ? 'H0=(p.x+p.y)&1;HS=2;' : ''}if(g.w<=0.)return;vec2 q=u*2.-1.;vec3 d=normalize(AZ+AX*q.x+AY*q.y);/* Every block of four by four points looks at all directions once, near and far. So nothing of that is left when it is evened out. Chance would leave clouds and slanting lines. */int i4=BLOCK[(p.y&3)*4+(p.x&3)]${half ? '&7' : ''};float a=(float(i4)+.5)/${half ? '8.' : '16.'},b=float(${half ? '(i4&1)*4+(i4&2)+(i4>>2)' : '(i4&1)*8+(i4&2)*2+((i4>>1)&2)+(i4>>3)'})/${half ? '8.+.0625' : '16.+.03125'},open;vec3 P=EYE+d*g.w;vec4 lamps=vec4(1.);for(int i=0;i<MANY;i++){float far,fl;vec4 l=lamp(i,P,far);fl=dot(g.xyz,l.xyz);lamps[i]=fl>0.&&l.w>0.?seen(i,P+g.xyz*SLIP*(.5+1.5*(1.-fl))):0.;}o3=lamps;o=heaven(P,g.xyz,reflect(d,g.xyz),vec2(a,b+1e-3),open);o2=vec4(open);}`;
const HAZY = once(HAZY_);
/** Evens out the edges of shadows, so that they are round where they are cut. */
const ROUND = `uniform sampler2D S,G;uniform int W;out vec4 o;void main(){ivec2 p=ivec2(gl_FragCoord.xy),z=textureSize(S,0)-1;vec4 g=texelFetch(G,p,0);o=texelFetch(S,p,0);if(g.w<=0.)return;vec4 a=o*.3;float w=.3;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){if((x|y)==0)continue;ivec2 e=clamp(p+ivec2(x,y)*W,ivec2(0),z);vec4 h=texelFetch(G,e,0);float k=(x==0||y==0?.17:.1)*exp(-abs(h.w-g.w)/(g.w*.03))*pow(max(dot(h.xyz,g.xyz),0.),8.);a+=texelFetch(S,e,0)*k;w+=k;}o=a/w;}`;
const DIMS = `${GRAIN}${POINT}${ROOM}${BOUNCE}${LAMPS}${SHADOWS}in vec2 u;uniform sampler2D G;uniform vec3 EYE,AX,AY,AZ;out vec4 o;void main(){vec4 g=texelFetch(G,ivec2(gl_FragCoord.xy),0);o=vec4(1.);if(g.w<=0.)return;vec2 q=u*2.-1.;vec3 P=EYE+normalize(AZ+AX*q.x+AY*q.y)*g.w;vec4 l_=vec4(1.);for(int i=0;i<MANY;i++){float far;vec4 l=lamp(i,P,far);l_[i]=dot(g.xyz,l.xyz)>-.1&&l.w>0.?seen(i,P+g.xyz*SLIP):0.;}o=l_;}`;
/** Takes the grain out. Neighbours count when they lie in the same plane, so a floor that runs away from the eye is evened out like a wall. */
const SMOOTH = `uniform sampler2D S,S2,G;uniform int W;uniform vec3 AX,AY,AZ;layout(location=0) out vec4 o;layout(location=1) out vec4 o2;vec3 to_(ivec2 p,vec2 k){vec2 q=(vec2(p)+.5)*k-1.;return normalize(AZ+AX*q.x+AY*q.y);}void main(){ivec2 p=ivec2(gl_FragCoord.xy),z=textureSize(S,0)-1;vec4 g=texelFetch(G,p,0);o=texelFetch(S,p,0);o2=texelFetch(S2,p,0);if(g.w<=0.)return;vec2 k2=2./vec2(z+1);vec3 P=to_(p,k2)*g.w;float off=dot(g.xyz,P),near=1./(g.w*.0025*float(W)+1e-5),own=o.a,alike=W>3?14.:0.;vec4 a=vec4(0.),b=a;float w=0.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){ivec2 e=clamp(p+ivec2(x,y)*W,ivec2(0),z);vec4 h=texelFetch(G,e,0);float n=max(dot(g.xyz,h.xyz),0.);n*=n;n*=n;n*=n;float k=(x==0?1.:.5)*(y==0?1.:.5)/* One, two, one: with steps of one and two that takes out all of a pattern of four by four. */*n*(h.w>0.?exp(-abs(dot(g.xyz,to_(e,k2)*h.w)-off)*near):0.)+1e-6;vec4 c=texelFetch(S,e,0);/* Far neighbours only count when about as much light reaches them: that evens out the many faint edges of the sides of the sky, and leaves what is dark because something stands close. */k*=exp(-abs(c.a-own)*alike);a+=c*k;b+=texelFetch(S2,e,0)*k;w+=k;}o=a/w;o2=b/w;}`;
export const SHEET: Thing = { id: 'ground', net: { x: Float32Array.from([-1, 0, -1, 1, 1, 0, -1, 1, 1, 0, 1, 1, -1, 0, 1, 1]), face: Float32Array.from([0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0]), uv: Float32Array.from([0, 0, 1, 0, 1, 1, 0, 1]), tris: Uint32Array.from([0, 2, 1, 0, 3, 2]), moved: 0, made: 0 }, stuff: { colour: [0.5, 0.5, 0.5], rough: 0.8 } };
export const groundAt = (s: Scene, at: Sight): Thing => { const far = at.R * 40; return { ...SHEET, stuff: s.ground.stuff, at: Float32Array.from([far, 0, 0, 0, 1, 0, 0, 0, far, at.mid[0], s.ground.high, at.mid[2]]) }; };

/** What the floor throws back up of the light that falls on it. Where there is none, or only one in footage, it is grey: nothing real hangs over a black hole. */
export const earthOf = (s: Scene) => (light: (d: V3) => V3): V3 | undefined => { const f = floorOf(s); if (!f && s.ground.kind !== 'solid' && (s.room.kind === 'picture' || s.room.kind === 'plain')) return undefined; const c = f?.stuff.colour ?? (s.ground.kind === 'solid' ? s.ground.stuff.colour : [0.22, 0.22, 0.22]), sides = [[0, 1, 0], [0.7, 0.6, 0.4], [-0.7, 0.6, 0.4], [0, 0.6, -0.8]].map((d) => light(d as V3)); return [0, 1, 2].map((i) => c[i] * (sides.reduce((a, x) => a + x[i], 0) / 4 + s.lamps.reduce((a, l) => a + (l.kind === 'sun' ? l.colour[i] * l.power * Math.max(0, Math.sin((l.up * Math.PI) / 180)) : 0), 0) * 0.85)) as V3; };

export class Real {
  private room?: { w: number; h: number; many: number; f: WebGLFramebuffer; c: WebGLRenderbuffer; d: WebGLRenderbuffer }; private half: Tex[] = []; private deep?: Tex; private marks: Tex[] = []; private under?: Tex; private focus: Focus; private bounced: Bounced;
  constructor(private gpu: Gpu, private stage: Stage, private forest: Forest) { this.focus = new Focus(gpu, stage); this.bounced = new Bounced(gpu, stage); }
  drop() { this.focus.drop(); this.bounced.drop(); this.gpu.free(this.near, this.nearDeep, ...this.half, this.deep, this.under, ...this.marks, ...this.dims); this.dims = []; this.near = this.nearDeep = undefined; this.under = undefined; this.half = []; this.marks = []; this.deep = undefined; this.let_(); }
  private let_() { const g = this.gpu.g, r = this.room; if (r) { g.deleteFramebuffer(r.f); g.deleteRenderbuffer(r.c); g.deleteRenderbuffer(r.d); } this.room = undefined; }
  /** Looks at each point that edges are smoothed with. */ samples = 4; /** For an export. */ exact = false;
  private space(w: number, h: number, most = this.samples) {
    const g = this.gpu.g, many = Math.min(most, g.getParameter(g.MAX_SAMPLES) as number); if (this.room?.w === w && this.room.h === h && this.room.many === many) return this.room; this.let_(); const f = g.createFramebuffer()!, [c, d] = [g.createRenderbuffer()!, g.createRenderbuffer()!]; g.bindFramebuffer(g.FRAMEBUFFER, f);
    for (const [b, form, at] of [[c, g.RGBA8, g.COLOR_ATTACHMENT0], [d, g.DEPTH_COMPONENT24, g.DEPTH_ATTACHMENT]] as const) { g.bindRenderbuffer(g.RENDERBUFFER, b); g.renderbufferStorageMultisample(g.RENDERBUFFER, many, form, w, h); g.framebufferRenderbuffer(g.FRAMEBUFFER, at, g.RENDERBUFFER, b); } return (this.room = { w, h, many, f, c, d });
  }
  /** Light from all around, at half the size, with its grain taken out. */
  private haze(s: Scene, at: Sight, w: number, h: number, /** Draws the shiny things into the smaller picture. */ gloss?: () => void, /** Finds the light that comes from other things. */ from?: (G: Tex, open: Tex) => Tex): Record<string, Val> {
    const { gpu, stage } = this, g = gpu.g, W = Math.ceil(w / 2), H = Math.ceil(h / 2); if (this.half[0]?.w !== W || this.half[0].h !== H) { gpu.free(...this.half, this.deep); const t = (f: Tex['form']) => gpu.tex(W, H, f, { soft: false }); this.half = [t('rgba16'), t('rgba8'), t('rgba8'), t('rgba8'), t('rgba8'), t('rgba8'), t('rgba16'), t('rgba16')]; this.deep = t('depth'); }
    let [G, a, a2, b, b2, L] = this.half; const [, , , , , , X, Y] = this.half; gpu.into([G], this.deep); g.clearColor(0, 0, 0, 0); g.clearDepth(1); g.depthMask(true); g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT); g.enable(g.DEPTH_TEST); g.depthFunc(g.LEQUAL); g.disable(g.BLEND); g.disable(g.CULL_FACE); stage.lay([...s.things.filter((t) => t.seen !== false && !t.stuff.sheer && !t.stuff.net), ...(s.ground.kind !== 'none' ? [groundAt(s, at)] : [])], PLACE, at.vals); if (gloss) { gpu.into([X, Y], this.deep); g.clear(g.COLOR_BUFFER_BIT); gloss(); } g.disable(g.DEPTH_TEST); gpu.shallow();
    gpu.run(HAZY(stage.small), [a, a2, L], { ...at.vals, ...ways(at), G }); for (const W2 of stage.small ? [1, 2, 4, 8] : [1, 2, 4, 8, 4]) { gpu.run(SMOOTH, [b, b2], { S: a, S2: a2, G, W: W2, ...ways(at) }); [a, a2, b, b2] = [b, b2, a, a2]; } return { HAZE: a, HAZE2: from ? from(G, a2) : a2, HAZED: G, HAZEL: L, HAS: 1, ...(gloss ? { GLOSS: X, CLEARS: Y } : {}) };
  }
  private marked(w: number, h: number) { const { gpu } = this; if (this.marks[0]?.w !== w || this.marks[0].h !== h) { gpu.free(...this.marks); this.marks = [gpu.tex(w, h, 'rgba16', { soft: false }), gpu.tex(w, h, 'depth'), gpu.tex(Math.ceil(w / 8), Math.ceil(h / 8), 'rgba8', { soft: false })]; } return this.marks; }
  private ink(s: Scene, at: Sight, shown: Thing[], to: Tex, /** They were drawn with the picture. */ there = false) {
    const { gpu, stage } = this, g = gpu.g, { w, h } = to, [m, d, near] = this.marked(w, h), WIDE = Math.max(0.8, (s.toon.ink / 2000) * h);
    if (!there) { gpu.into([m], d); g.clearColor(0, 0, 0, 0); g.clearDepth(1); g.depthMask(true); g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT); g.enable(g.DEPTH_TEST); g.depthFunc(g.LEQUAL); g.disable(g.BLEND); stage.lay(shown.filter((t) => !t.stuff.net), MARK, at.vals, (t) => ({ ID: t.catch ? 0 : shown.indexOf(t) + 1 })); g.disable(g.DEPTH_TEST); gpu.shallow(); } gpu.run(NEAR_INK, [near], { G: m, WIDE });
    gpu.into([to]); g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA); gpu.pass(INK, { G: m, NEAR_: near, LINE: s.toon.line, WIDE, INNER: s.toon.inner, MANYPARTS: partsOf(shown) }); g.disable(g.BLEND);
  }
  private dims: Tex[] = [];
  /** For the toon look: how much of each lamp gets where, worked out in a smaller picture. */
  private dim(s: Scene, at: Sight, w: number, h: number, part: number): Record<string, Val> {
    const { gpu, stage } = this, g = gpu.g, W = Math.max(2, Math.round(w * part)), H = Math.max(2, Math.round(h * part)); if (this.dims[0]?.w !== W || this.dims[0].h !== H) { gpu.free(...this.dims); this.dims = [gpu.tex(W, H, 'rgba16', { soft: false }), gpu.tex(W, H, 'rgba8', { soft: false }), gpu.tex(W, H, 'depth'), gpu.tex(W, H, 'rgba8', { soft: false })]; } const [G, L, d, M] = this.dims;
    gpu.into([G], d); g.clearColor(0, 0, 0, 0); g.clearDepth(1); g.depthMask(true); g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT); g.enable(g.DEPTH_TEST); g.depthFunc(g.LEQUAL); g.disable(g.BLEND); g.disable(g.CULL_FACE); stage.lay([...s.things.filter((t) => t.seen !== false && !t.stuff.sheer && !t.stuff.net && !bends(t)), ...(s.ground.kind !== 'none' ? [groundAt(s, at)] : [])], PLACE, at.vals); g.disable(g.DEPTH_TEST); gpu.shallow();
    gpu.run(DIMS, [L], { ...at.vals, ...ways(at), G }); let [a, b] = [L, M]; const k = H / 720; for (const W of [1, 2.5, 5, 2]) { gpu.run(ROUND, [b], { S: a, G, W: Math.max(1, Math.round(W * k)) }); [a, b] = [b, a]; } return { DIM: a, DIMG: G };
  }
  private beat = 0; private held = '';
  /** While a film plays, what mirrors show and where glass gathers light may be up to two pictures old. Nobody sees that, and both take long when things move. Not for a thing that could then meet its own old self. */
  private due(s: Scene, easy: boolean): [boolean, boolean] {
    const held = s.things.map((t) => (!t.catch && shiny(t) && !t.convex && !isCloth(t) ? `${t.id},${wordOf(t.low ?? t.net)},${t.at ? [...t.at].join() : ''}` : `${t.id}${t.catch ? '~' : ''}`)).join('/'), late = easy && held === this.held; this.held = held; this.beat = late ? (this.beat + 1) % 3 : 0; return [this.beat === 0, this.beat === 0 ? !late : this.beat === 1];
  }
  private near?: Tex; private nearDeep?: Tex;
  /** How far away the closest thing is at each point, for what is drawn on top and stands between the things. Glass does not count, because one can see through it, unless it shows the fire itself. */
  far(s: Scene, at: Sight, w: number, h: number, wet = false, even?: (t: Thing) => boolean): Tex {
    const { gpu, stage } = this, g = gpu.g; if (this.near?.w !== w || this.near.h !== h) { gpu.free(this.near, this.nearDeep); this.near = gpu.tex(w, h, 'rgba16', { soft: false }); this.nearDeep = gpu.tex(w, h, 'depth'); }
    gpu.into([this.near], this.nearDeep); g.clearColor(0, 0, 0, 0); g.clearDepth(1); g.depthMask(true); g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT); g.enable(g.DEPTH_TEST); g.depthFunc(g.LEQUAL); g.disable(g.BLEND); g.disable(g.CULL_FACE); stage.lay(s.things.filter((t) => (t.seen !== false || t.catch) && !t.stuff.sheer && !((t.stuff.clear ?? 0) > 0.5 && !s.flames && !(wet && t.liquid))), even ? EVENLY : PLACE, at.vals, even && ((t) => ({ EVEN: even(t) ? 1 : 0 }))); g.disable(g.DEPTH_TEST); gpu.shallow(); gpu.tidy(); return this.near;
  }
  /** Draws a scene into a texture. `part` is how large the picture is that the toon look works out light in. `easy` is for a film that plays. */
  paint(s: Scene, at: Sight, all: Around, to: Tex, toon = false, rays = true, part = 1, easy = false, parts = false) {
    const { gpu, stage } = this, g = gpu.g, /* While it moves the ink lies over every edge that would need smoothing. */ inked = toon && part < 1 && (s.toon.ink / 2000) * to.h > 1.5 && !s.things.some((t) => t.seen !== false && (t.stuff.net || t.stuff.sheer || (t.flat && (t.stuff.clear ?? 0) > 0.5))) && s.ground.kind !== 'catch', /* Then the picture and what the ink needs to know are drawn in one go. */ marks = inked ? this.marked(to.w, to.h) : undefined, open = () => { g.viewport(0, 0, to.w, to.h); g.clearColor(0, 0, 0, 0); g.clearDepth(1); g.depthMask(true); g.disable(g.BLEND); g.disable(g.CULL_FACE); g.disable(g.DEPTH_TEST); g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT); };
    const bounced = !toon && (s.bounce ?? 0) > 0; rays &&= !toon && s.things.some((t) => !t.catch && shiny(t)); const glows = !toon && (s.caustics ?? 0) > 0 && s.lamps.length > 0 && s.things.some(throws); const [trees, glow] = rays || glows || bounced ? this.due(s, easy) : [false, false]; if (trees) this.forest.follow(s); const lit = glows ? this.focus.follow(s, at, all, this.forest, -1, !glow, !easy) : { CAUS: 0 }, table: Record<string, Val> = rays || bounced ? tabled(s, at, all, this.forest) : {}, care = this.exact ? 'exact' : easy ? 'live' : 'still', mirrors = (t: Thing): Record<string, Val> => ({ ...table, SELF: t.convex && !t.stuff.clear ? s.things.indexOf(t) : -1, ME: s.things.indexOf(t) }), bright = (t: Thing) => rays && shiny(t) && !isCloth(t),
      _ = bounced && this.bounced.follow(s, table, table.TAB as Tex, `${this.forest.turns}/${at.mid}/${at.R}`, JSON.stringify([s.lamps, all.sig, s.veil?.is, s.ground, s.things.map((t) => [t.stuff.colour, t.stuff.glow, t.stuff.clear, t.stuff.sheer, t.stuff.print?.mean])]), care),
      /* While a film plays a phone follows a quarter of the rays. Once it stands still all of them. */ few = rays && easy && stage.small, gloss = () => { for (const t of s.things) { if (t.seen === false || t.catch || !bright(t) || holed(t) || t.stuff.sheer || !stage.sees(t)) continue; const p = gpu.prog(VERT, GLOSSY(!!s.flames)); if (!p) return; gpu.use(p, { PUNCH: s.punch, ...at.vals, ...lit, ROOM: all.blur, SOFT: all.soft, ...stuffed(t.stuff), zB: placed(t), THIN: t.thin ? 1 : 0, ...mirrors(t) }); stage.draw(t); } },
      soft: Record<string, Val> = toon ? { WHOLE: [to.w, to.h], ...this.dim(s, at, to.w, to.h, Math.min(part, to.h > 900 ? 0.5 : 0.75)) } : this.haze(s, at, to.w, to.h, few ? gloss : undefined, bounced ? (G, open) => this.bounced.look(s, table, { G, open }, care) : undefined), /* Only now, because a phone's chip has to put away and fetch again what is begun and left. */ room = marks ? gpu.into([to, marks[0]], marks[1]) : this.space(to.w, to.h).f; g.bindFramebuffer(g.FRAMEBUFFER, room); open(); const base: Record<string, Val> = { PUNCH: s.punch, ...at.vals, ...lit, ...soft, ROOM: all.blur, SOFT: all.soft, ...(toon ? { STEPS: Math.max(2, Math.round(s.toon.steps)), SOFTLY: s.toon.soft, SHADE: s.toon.shade, RIM: s.toon.rim } : {}) }; if (s.behind) gpu.pass(BEHIND((s.room.clouds ?? 0) > 0, inked), { ...base, HARD: toon ? 1 : 0, ...ways(at) }); g.enable(g.DEPTH_TEST); g.depthFunc(g.LEQUAL);
    /* A graphics card that is busy with one thing for seconds is taken away. What follows rays is drawn piece by piece in a large picture for an export. */
    const pieces = (t: Thing) => { const n = 4; g.enable(g.SCISSOR_TEST); for (let i = 0; i < n * n; i++) { const x = Math.floor(((i % n) * to.w) / n), y = Math.floor((Math.floor(i / n) * to.h) / n); g.scissor(x, y, Math.ceil(to.w / n) + 1, Math.ceil(to.h / n) + 1); stage.draw(t); g.finish(); } g.disable(g.SCISSOR_TEST); };
    const one = (t: Thing, seed: number) => { if (!stage.sees(t)) return; if (t.catch) { const c = gpu.prog(VERT, toon ? CEL(true, false, false, false, inked) : FLOOR); if (c) { gpu.use(c, { ...base, ...stuffed(t.stuff), zB: placed(t), MID: at.mid, CATCH: 1, DARK: t.catch, FADE: 1e9, THIN: t.thin ? 1 : 0 }); stage.draw(t); } return; } const bitten = holed(t), p = gpu.prog(VERT, toon ? CEL(false, false, bitten, (t.stuff.sheer ?? 0) > 0 || !!t.stuff.net, inked) : DRAW(isCloth(t), bright(t), stage.small, bitten, bright(t) && !!s.flames, few && bright(t) && !bitten && !t.stuff.sheer, !!t.stuff.print?.plain)); if (!p) return; gpu.each(p, base, { ...stuffed(t.stuff), ...(isCloth(t) && !toon ? stage.woven(t.stuff) : {}), zB: placed(t), THIN: t.thin ? 1 : 0, SEED: seed, ID: seed + 1, ...(toon ? { RIM: t.flat ? 0 : base.RIM } : {}), ...(bright(t) ? mirrors(t) : {}) }); if (!bitten || toon || t.stuff.sheer) { if (parts && bright(t)) pieces(t); else stage.draw(t); return; } g.enable(g.SAMPLE_ALPHA_TO_COVERAGE); stage.draw(t); g.disable(g.SAMPLE_ALPHA_TO_COVERAGE); const q = gpu.prog(VERT, WHOLE); if (q) { gpu.use(q, { zV: at.V, zB: placed(t) }); g.depthFunc(g.EQUAL); g.colorMask(false, false, false, true); stage.draw(t); g.colorMask(true, true, true, true); g.depthFunc(g.LEQUAL); } }, veil = (t: Thing) => !t.catch && ((t.stuff.sheer ?? 0) > 0 || (toon && t.flat && (t.stuff.clear ?? 0) > 0.5)), glassy = (t: Thing) => toon && bends(t), shown = s.things.filter((t) => t.seen !== false), far = (t: Thing) => { if (t.flat) return 1e9; const m = placed(t); return isCloth(t) || !t.at ? 0 : Math.hypot(m[12] - at.view.eye[0], m[13] - at.view.eye[1], m[14] - at.view.eye[2]); };
    // The closest first and floors last, so that nothing is worked out that something else covers.
    shown.map((t, i) => [far(t), t, i] as const).sort((a, b) => a[0] - b[0]).forEach(([, t, i]) => { if (!veil(t) && !glassy(t)) one(t, i); });
    if (s.ground.kind !== 'none') { const p = gpu.prog(VERT, toon ? CEL(true, false, false, false, inked) : FLOOR), t = groundAt(s, at); if (p) { gpu.use(p, { ...base, ...stuffed(t.stuff), zB: t.at ? placed(t) : SAME, MID: at.mid, CATCH: s.ground.kind === 'catch' ? 1 : 0, DARK: s.ground.shadow, FADE: at.R * 9 }); if (s.ground.kind === 'catch') { g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA); g.depthMask(false); } stage.draw(t); g.disable(g.BLEND); g.depthMask(true); } }
    // What lets things behind it through comes last: first the sides that look away, then those that look here.
    g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA); g.depthMask(false); shown.forEach((t, i) => { if (!veil(t)) return; g.enable(g.CULL_FACE); for (const side of [g.FRONT, g.BACK]) { g.cullFace(side); one(t, i); } g.disable(g.CULL_FACE); }); g.depthMask(true); g.disable(g.BLEND);
    // Drawn glass shows the finished drawing of everything else, bent.
    if (shown.some(glassy)) {
      if (this.under?.w !== to.w || this.under.h !== to.h) { gpu.free(this.under); this.under = gpu.tex(to.w, to.h, 'rgba8'); } gpu.into([this.under]); g.bindFramebuffer(g.READ_FRAMEBUFFER, room); g.blitFramebuffer(0, 0, to.w, to.h, 0, 0, to.w, to.h, g.COLOR_BUFFER_BIT, g.NEAREST); g.bindFramebuffer(g.FRAMEBUFFER, room); g.viewport(0, 0, to.w, to.h);
      const p = gpu.prog(VERT, CEL(false, true, false, false, inked)); if (p) { gpu.use(p, { ...base, ...ways(at), UNDER: this.under }); g.enable(g.CULL_FACE); g.cullFace(g.BACK); for (const t of shown) if (glassy(t)) { gpu.set({ ...stuffed(t.stuff), ...dyed(t), zB: placed(t), THIN: 0, ID: shown.indexOf(t) + 1, LARGE: large(t), BALL: t.ball ? 1 : 0, LIQUID: t.liquid ? 1 : 0, MIDDLE: placed(t).slice(12, 15) }); stage.draw(t); } g.disable(g.CULL_FACE); }
    }
    /* Nobody needs the depths any more, so they do not have to leave the graphics chip. */ g.invalidateFramebuffer(g.FRAMEBUFFER, [g.DEPTH_ATTACHMENT]); if (!marks) { gpu.into([to]); g.bindFramebuffer(g.READ_FRAMEBUFFER, room); g.blitFramebuffer(0, 0, to.w, to.h, 0, 0, to.w, to.h, g.COLOR_BUFFER_BIT, g.NEAREST); g.invalidateFramebuffer(g.READ_FRAMEBUFFER, [g.COLOR_ATTACHMENT0]); g.bindFramebuffer(g.READ_FRAMEBUFFER, null); } if (toon && s.toon.ink > 0) this.ink(s, at, shown, to, !!marks); gpu.tidy();
  }
}
