import { Card, gridOf, type Grid, type Pair, type Tex, type V3 } from '../fire/grid';
import { spaceOf, towards, viewOf, type Body, type Eye, type Lamp } from '../fire/look';
import type { Froth } from './foam';
import type { FineWater } from './fine';
import { MEETS } from './sight';
import type { Water } from './solver';
type Wet = (Water | FineWater) & { back?: number };

/** Makes a picture of the water in a box. The particles become one smooth surface, and then one light ray for each point of the picture goes through it: it bends where it enters and where it
 *  leaves, is thrown back where the surface is flat to it, loses colour on its way through the water, and lands on the picture behind. */
export interface Stuff { /** What is left of white light after a metre of it. */ tint: V3; /** How quickly it takes that colour. */ deep: number; /** How strongly it bends light: 1.33 is water. */ bend: number; /** Light that something in it throws back, as in milk. */ murk: number; /** The same for water that is only cloudy, for each metre: it hides what is deep and lets what is shallow be seen. */ cloud: number; body: V3; /** How blurred reflections are. */ rough: number; /** 1 is a mirror, like mercury. */ metal: number; /** It gives light of its own. */ glow: V3; shine: number }
/** The floor of the box and what stands in it, if it is drawn. */
export interface Ground { colour: V3; /** Seen only through the water, or everywhere. */ seen: 'no' | 'under' | 'all'; /** How strongly the waves gather light on it. */ web: number; /** The sides of the box are walls of the same stuff, as in a pool. */ walls?: boolean; /** Metres from joint to joint when it is tiled. */ tile?: number }
export interface View { stuff: Stuff; ground: Ground; froth?: Froth; lamps: Lamp[]; sky: V3; eye: Eye; body: Body; /** How far the picture behind is from the middle of the box, in metres. */ behind: number; /** How often the surface is smoothed. */ smooth: number; /** How big a drop is that is on its own. */ drop: number; exposure: number; /** Metres that are cut off at the left end, where a wave maker stands. */ trim?: number; /** Metres over which it fades away towards its sides, to go over into what is behind. */ fade?: number; /** Small waves that the wind makes on top of those that are simulated. */ ripple?: number }
export type WaterShow = 'picture' | 'cover' | 'depth';
export const WATER_SHOWS: WaterShow[] = ['picture', 'cover', 'depth'];

/** The surface has cubes half as wide as those of the flow. */
export const FINER = 2;
/** How far a particle reaches, in fine cubes, and how many layers that is. */
const REACH = 2.45, LAYERS = 5;
/** Where water is all around, so far that nothing there can be part of the surface: once for particles that need not be drawn, and once, less strict, for cubes that are simply full. */
const DEEP = `uniform sampler2D B;uniform Grid N;out vec4 o;void main(){ivec3 c=cell(N);o=vec4(1.);for(int z=-3;z<4;z++)for(int y=-3;y<4;y++)for(int x=-3;x<4;x++){int d=x*x+y*y+z*z;if(d>11||get(B,c+ivec3(x,y,z),N).x>.6)continue;o.x=0.;if(d<4){o.y=0.;return;}}}`;
const DROP = `uniform sampler2D P,DE;uniform Grid M,N;uniform int SIDE;flat out vec3 r;flat out ivec3 b;
void main(){int i=gl_VertexID/${LAYERS},k=gl_VertexID-i*${LAYERS}-${(LAYERS - 1) / 2};vec4 p=texelFetch(P,ivec2(i%SIDE,i/SIDE),0);gl_PointSize=${LAYERS}.;gl_Position=vec4(9.,9.,9.,1.);r=vec3(0.);b=ivec3(0);if(p.w<0.||get(DE,ivec3(p.xyz),N).x>.5)return;
  vec3 q=p.xyz*${FINER}.;ivec3 c=ivec3(floor(q)),l=c+ivec3(0,0,k);if(l.z<0||l.z>=M.n.z||any(lessThan(c.xy,ivec2(${(LAYERS - 1) / 2})))||any(greaterThan(c.xy,M.n.xy-${1 + (LAYERS - 1) / 2})))return;ivec2 a=at(l,M);r=q-vec3(c)-.5;b=ivec3(a,k);gl_Position=vec4((vec2(a)+.5)/vec2(M.n.xy*M.t)*2.-1.,0.,1.);}`;
/** Where the particles near each cube are on the average, seen from it. */
const LAND = `flat in vec3 r;flat in ivec3 b;out vec4 o;void main(){vec3 d=r-vec3(ivec2(gl_FragCoord.xy)-b.xy,b.z);float k=max(0.,1.-dot(d,d)*${(1 / REACH ** 2).toFixed(5)});k*=k*k;o=vec4(d*k,k);}`;
/** How far each cube is from the surface, in fine cubes: below 0 is water (Zhu and Bridson, 2005). */
const FAR = `uniform sampler2D S,WS,DE;uniform Grid M,N;uniform float R,SOLID;out vec4 o;void main(){ivec3 c=cell(M);if(get(DE,c/${FINER},N).y>.5){o=vec4(-1.,2.,0.,0.);return;}
  if(SOLID>.5){vec3 p=(vec3(c)+.5)/${FINER}.;float d=tri(WS,p,N).w;if(d<.8){if(d<-1.2){o=vec4(1.,0.,0.,0.);return;}vec3 g;for(int i=0;i<3;i++){vec3 e=vec3(0.);e[i]=.6;g[i]=tri(WS,p+e,N).w-tri(WS,p-e,N).w;}c+=ivec3(round(normalize(g+1e-5)*(.8-d)*${FINER}.));}}
  // Beside a wall or a solid it is as it is a little further in, so that water lies flat against it.
  vec4 s=get(S,clamp(c,ivec3(${FINER + 1}),M.n-${FINER + 2}),M);o=vec4(s.w>1e-4?min(length(s.xyz/s.w)-R*mix(1.4,.88,smoothstep(.4,2.6,s.w)),1.):1.,s.w,0.,0.);}`;
/** Smooths bumps that single particles leave. Drops and thin sheets, where there are few, are only rounded a little and keep their shape, and nothing is worn away by more than a fraction of a cube, or thin streams would vanish. */
const SOFT = `uniform sampler2D F;uniform Grid M;uniform float WIDE,ALL;out vec4 o;void main(){ivec3 c=cell(M);o=get(F,c,M);if(o.y>55.)return;/* A thin stream is as it should be already. */vec3 p=vec3(c)+.5;float s=0.,n=0.;for(int i=0;i<8;i++){vec2 q=tri(F,p+(vec3(ivec3(i&1,(i>>1)&1,i>>2))*2.-1.)*WIDE,M).xy;s+=q.x;n+=q.y;}o.x+=clamp((s*.125-o.x)*max(ALL,smoothstep(.25,1.1,n*.125)),-.16,.16);}`;
/** Which way the surface faces, once for each cube. */
/** Water full of air is torn: its surface is moved in and out by a rush of little lumps that fall with it. */
const TORN = `uniform sampler2D F,BF;uniform Grid M,N;uniform float NOW,H;out vec4 o;void main(){ivec3 c=cell(M);o=get(F,c,M);if(abs(o.x)>1.6)return;vec3 p=vec3(c)+.5;vec2 a=tri(BF,p/${FINER}.,N).zw;float k=a.y>.01?smoothstep(.3,.65,a.x/a.y):0.;if(k<=0.)return;p.y+=NOW*2.4/H;o.x+=k*(noise(p*vec3(.42,.16,.42),41)*.75+noise(p*vec3(.8,.35,.8),42)*.75);}`;
const FACE = `uniform sampler2D F;uniform Grid M;out vec4 o;void main(){ivec3 c=cell(M);const ivec2 e=ivec2(1,0);float f=get(F,c,M).x;o=vec4(f,vec3(get(F,c+e.xyy,M).x-get(F,c-e.xyy,M).x,get(F,c+e.yxy,M).x-get(F,c-e.yxy,M).x,get(F,c+e.yyx,M).x-get(F,c-e.yyx,M).x)*.5);}`;

/** Where water has just been the ground stays dark and shiny, and dries slowly. A few drops do not count: they are drawn as wide as a cube, which would leave blots. */
const WET = `uniform sampler2D T,L,BF;uniform Grid N;uniform float KEEP;out vec4 o;void main(){ivec2 f=ivec2(gl_FragCoord.xy),z=textureSize(T,0)-1;float n=0.,m=0.,b=0.;for(int y=-4;y<5;y++)for(int x=-4;x<5;x++){float w=max(0.,1.-length(vec2(x,y))/4.8);n+=w*step(2.2,texelFetch(T,clamp(f+ivec2(x,y)*2,ivec2(0),z),0).x);m+=w;}
  // How much water there is in a sheet that is too thin to have a surface of its own here.
  for(int y=-1;y<2;y++)for(int x=-1;x<2;x++)for(int h=1;h<4;h++)b+=tri(BF,vec3((vec2(f+ivec2(x,y)*3)+.5)/${FINER}.,float(h)+.5).xzy,N).x*(x==0?2.:1.)*(y==0?2.:1.)/16.;
  float film=smoothstep(.03,.22,b);o=vec4(max(texelFetch(L,f,0).x*KEEP,max(film,smoothstep(.22,.6,n/m))),film,0.,0.);}`;
/** Seen from above: how high the water stands and which way it faces, once for each column of cubes. */
const TOP = `uniform sampler2D F;uniform Grid M;out vec4 o;void main(){ivec2 f=ivec2(gl_FragCoord.xy);vec3 p=vec3(float(f.x)+.5,float(M.n.y)-2.5,float(f.y)+.5);float a=tri(F,p,M).x;o=vec4(0.,0.,1.,0.);for(int i=0;i<160;i++){vec3 q=p-vec3(0.,1.5,0.);if(q.y<1.5)return;float b=tri(F,q,M).x;if(b<0.){p.y-=1.5*clamp(a/(a-b),0.,1.);vec3 n=normalize(tri(F,p,M).yzw+1e-5);o=vec4(p.y,n);return;}p=q;a=b;}}`;
/** Sends light down through each column. Where the waves gather it on the floor it adds up to bright lines. */
const LENS = `uniform sampler2D T;uniform Grid M;uniform vec3 SUN;uniform float BEND;out float k;void main(){ivec2 z=M.n.xz;ivec2 f=ivec2(gl_VertexID%z.x,gl_VertexID/z.x);vec4 t=texelFetch(T,f,0);vec2 p=vec2(f)+.5;k=1.;if(t.x>0.){vec3 n=normalize(mix(vec3(0.,1.,0.),t.yzw,smoothstep(2.,6.,t.x-2.))),d=refract(-SUN,dot(n,SUN)>.05?n:SUN,1./BEND);p+=d.xz/max(-d.y,.2)*(t.x-2.);}
  // As much light comes in from outside as goes out there, but only through water: none on the dry end of a beach.
  vec2 q=2.+mod(p-2.,vec2(z)-4.);if(distance(p,q)>1.&&texelFetch(T,ivec2(q),0).x<=0.)k=0.;p=q;gl_PointSize=3.;gl_Position=vec4(p/vec2(z)*2.-1.,0.,1.);}`;
const SPOT = 'in float k;out vec4 o;void main(){vec2 d=abs(gl_PointCoord-.5)*3.;vec2 w=max(1.-d*.6667,0.);o=vec4(k*w.x*w.y*.4444);}';

/** Blocks of 4 x 4 x 4 cubes: 1 is air all through, -1 water all through, 0 needs a closer look. Rays pass the first two in one go. */
const BLOCK = `uniform sampler2D F,WS;uniform Grid M,K,N;uniform float SOLID;out vec4 o;void main(){ivec3 c=cell(K)*4;bool dry=true,wet=true;for(int z=-1;z<5;z++)for(int y=-1;y<5;y++)for(int x=-1;x<5;x++){float f=get(F,c+ivec3(x,y,z),M).x;if(f<.35)dry=false;if(f>-.35)wet=false;if(!dry&&!wet){o=vec4(0.);return;}}
  if(SOLID>.5&&tri(WS,(vec3(c)+2.)/${FINER}.,N).w*${FINER}.<6.){o=vec4(0.);return;}o=vec4(dry?1.:-1.);}`;

/** What rays met is told as numbers when WebGPU has followed them already. See `Sight`. */
const MET = `uniform sampler2D EV;uniform int EVH;float next_=0.;vec4 ev(ivec2 p){return texelFetch(EV,p,0);}vec3 unsent(vec4 b){vec2 a=vec2(b.x+b.y*256.,b.z+b.w*256.)*255./65535.*2.-1.;vec3 n=vec3(a,1.-abs(a.x)-abs(a.y));if(n.z<0.)n.xy=(1.-abs(n.yx))*vec2(n.x>=0.?1.:-1.,n.y>=0.?1.:-1.);return normalize(n);}
int met(int turn,out float w,out float near,out vec3 n){ivec2 f=ivec2(gl_FragCoord.xy);w=0.;near=1.;n=vec3(0.,1.,0.);if(turn>=${MEETS})return 0;ivec2 at_=ivec2(f.x*2,f.y+turn*EVH);vec4 a=ev(at_);w=(a.x*255.+a.y*65280.)/128.;near=a.w;n=unsent(ev(at_+ivec2(1,0)));next_=0.;if(turn<${MEETS - 1}){vec4 b=ev(at_+ivec2(0,EVH));next_=b.z>0.?(b.x*255.+b.y*65280.)/128.:0.;}return int(a.z*255.+.5);}\n`;
const TOPS = `uniform sampler2D EV;uniform int FROM;out vec4 o;MET void main(){ivec2 f=ivec2(gl_FragCoord.xy);ivec2 a=ivec2(f.x*2,f.y+FROM);vec4 q=ev(a);o=q.z>0.?vec4((q.x*255.+q.y*65280.)/128.,unsent(ev(a+ivec2(1,0)))):vec4(0.,0.,1.,0.);}`.replace('uniform sampler2D EV;', '').replace('MET', MET);
const RAY = `uniform vec2 JIT;uniform sampler2D BK;uniform Grid K;uniform sampler2D F,PIC,LOW,WB,WS,WT;uniform Grid M,N;uniform vec3 GROUND;uniform float SEEN;uniform vec3 EYE,AX,AY,AZ,SZ,TINT,MILK,GLOWS,SKYC,BZ,BX,BY,BO;uniform float TRIM,SIDES,TILE,FADE,RIP,NOW,ASP,H,DEEP,BEND,MURK,ROUGH,METAL,SHINE,FARB,TALL,HAS,UNDER,FLOOR,PXR,EXPO;uniform vec4 LP[4],LC[4];uniform int LAMPS,SHOW;uniform sampler2D BF,LAY,WAY,SOON,NET,RIN,HUNG;uniform float STEEP,CLOUD,FIZZ,FOAMY,NETM,TURNS,TURNS2,AIRY;layout(location=0) out vec4 o;layout(location=1) out vec4 o2;
/** A smooth curve through the sixty-four cubes around a place, made of eight looks between cubes. */
vec4 cubic(vec3 p){vec3 q=p-.5,f=fract(q),i=q-f+.5,a=(1.-f)*(1.-f)*(1.-f)/6.,d=f*f*f/6.,b=2./3.-f*f*(1.-f*.5),c=1.-a-b-d,g=a+b,h=c+d,x=i-1.+b/g,y=i+1.+d/h;
  return ((tri(F,x,M)*g.x+tri(F,vec3(y.x,x.yz),M)*h.x)*g.y+(tri(F,vec3(x.x,y.y,x.z),M)*g.x+tri(F,vec3(y.xy,x.z),M)*h.x)*h.y)*g.z+((tri(F,vec3(x.xy,y.z),M)*g.x+tri(F,vec3(y.x,x.y,y.z),M)*h.x)*g.y+(tri(F,vec3(x.x,y.yz),M)*g.x+tri(F,y,M)*h.x)*h.y)*h.z;}
vec3 lin(vec3 c){return mix(c/12.92,pow((c+.055)/1.055,vec3(2.4)),step(vec3(.04045),c));}
/** The picture behind, over what the film shows under this layer. */
float FILL=1.;
vec4 both(vec2 q,float l){vec4 c=HAS>.5?textureLod(PIC,q,l):vec4(0.);return UNDER>.5?c+textureLod(LOW,q,l)*(1.-c.a):c;}
vec3 shot(vec2 q,float l){q=1.-abs(1.-mod(q,2.));return lin(both(q,l).rgb);}
/** What is all around: a sky over a darker ground, in the colours of the picture behind, with soft lamps. */
vec3 round_(vec3 d,float blur){float up=d.y;vec3 s=mix(SKYC*.16,SKYC*mix(1.02,.72,smoothstep(.05,.6,up)),smoothstep(-.25,.12,up));s+=SKYC*(1.-blur*.6)*(1.7*smoothstep(.55,.95,up)+1.3*smoothstep(.12,.05,abs(dot(d,BX)-.72))*smoothstep(-.25,.2,up)+.8*smoothstep(.2,.1,abs(dot(d,BX)+.8))*smoothstep(-.1,.3,up));if(HAS+UNDER>.5)s=mix(s,shot(vec2(dot(d,BX),dot(d,BY))*.45+.5,5.)*1.2,.45*FILL);
  for(int i=0;i<LAMPS;i++){vec3 l=LP[i].xyz;float k=max(dot(d,l),0.),e=mix(900.,30.,blur);s+=LC[i].rgb*(pow(k,e)*mix(22.,1.6,blur)+pow(k,14.)*.22);}return s;}
/** A lit panel, so far round and up, so wide and high. Blurred mirrors blur its edge. */
vec3 panel(vec3 d,vec3 z,vec2 s,vec3 c,float e){float k=dot(d,z);if(k<=.05)return vec3(0.);vec3 x=normalize(vec3(z.z,0.,-z.x)),y=cross(z,x);vec2 p=abs(vec2(dot(d,x),dot(d,y)))/k/s;vec2 q=smoothstep(vec2(1.+e),vec2(1.-e),p);return c*q.x*q.y*(1.15-.3*dot(p,p))/(1.+e);}
/** Metal shows nothing but what is around it, so it stands in a dark studio with four panels. They are where the renderer has them. */
vec3 studio(vec3 w,float blur){vec3 d=vec3(dot(w,BX),dot(w,BY),-dot(w,BZ));float e=.06+blur*1.6;vec3 s=mix(vec3(.05),vec3(.3,.305,.32),smoothstep(-.5,.9,d.y));
  s+=panel(d,vec3(-.586,.669,.458),vec2(.62,.5),vec3(4.6,4.5,4.3),e)+panel(d,vec3(.821,.407,.4),vec2(.3,.75),vec3(1.9,2.,2.2),e)+panel(d,vec3(.324,.5,-.803),vec2(.16,.8),vec3(3.2,3.4,3.7),e)+panel(d,vec3(-.481,.276,-.832),vec2(.12,.7),vec3(1.9,1.8,1.7),e)+panel(d,vec3(-.985,.05,.17),vec2(.1,1.2),vec3(1.5,1.5,1.6),e);
  if(HAS+UNDER>.5)s+=shot(vec2(d.x,d.y)*.45+.5,5.)*.3*FILL;return s*(.45+SKYC*1.6);}
/** Where a ray lands: on the picture behind, or around it. The third number says how much of it is the picture. */
vec3 land(vec3 p,vec3 d){float z=dot(d,BZ);if(HAS+UNDER<.5||z<=.02)return vec3(.5,.5,0.);vec3 x=p+d*(FARB-dot(p-BO,BZ))/z-BO;float far=dot(x,BZ);vec2 q=vec2(dot(x,BX)/ASP,dot(x,BY))/(far*TALL)*.5+.5,e=max(abs(q-.5)-.5,0.);return vec3(q,(1.-smoothstep(0.,.9,length(e))*.85)*smoothstep(.02,.25,z));}
/** How much light still reaches a place from a side, past the rest of the water. */
float shade(vec3 p,vec3 d){
#ifdef TOLD
  return .8;
#endif
  float s=0.;for(int i=1;i<9;i++){float t=float(i*i)*.35+.8;s+=clamp(.6-tri(F,p+d*t,M).x,0.,1.)*(.35*float(i)+.3);}return exp(-s*.35);}
float mirror(float c,float n){float g=sqrt(max(0.,n*n-1.+c*c)),a=(g-c)/(g+c),b=(c*(g+c)-1.)/(c*(g-c)+1.);return clamp(.5*a*a*(1.+b*b),0.,1.);}
/** How much air the water at a place carries. */
float airy(vec3 p){vec2 a=tri(BF,p/${FINER}.,N).zw;return a.y>.01?a.x/a.y:0.;}
/** Light that comes back out of white water. It has gone from bubble to bubble so often that it comes from everywhere. */
vec3 white(vec3 p,vec3 n){vec3 g=SKYC*(.4+.22*n.y);for(int j=0;j<LAMPS;j++)g+=LC[j].rgb*max(0.,(dot(n,LP[j].xyz)+.5)/1.5)*.4*shade(p+n,LP[j].xyz);return g;}
/** The layer of foam at a place seen from above: how much of the water it covers, and how thick it is. Where there is little of it only the walls between its bubbles are left. */
vec4 net_(sampler2D way,vec2 q,vec2 x,float turns,float strict){vec4 w=texture(way,q)*H*${FINER}.;vec3 s=vec3(0.);
  // Where the water has pulled the pattern out of shape, it counts for little: it would look like hair.
  vec2 z=vec2(M.n.xz),t=vec2(3.,0.);vec4 wx=(texture(way,q+t.xy/z)-texture(way,q-t.xy/z))/3.,wy=(texture(way,q+t.yx/z)-texture(way,q-t.yx/z))/3.;float sum_=0.;
  for(int i=0;i<2;i++){vec4 pull=i==0?vec4(wx.xy,wy.xy):vec4(wx.zw,wy.zw);float part=(i==0?1.-turns:turns)*exp(-min(dot(pull,pull)*strict,3.));vec2 y=(x-(i==0?w.xy:w.zw))/NETM+float(i)*.37;vec3 f=texture(NET,y*1.6).xyz,g=texture(NET,y.yx*.45+.2).xzy;s+=vec3(max(f.x*.8,g.x),(f.yz-.5)*1.2+(g.yz-.5)*1.6)*part;sum_+=part;}return vec4(s,sum_);}
/** The same on water that stands up. Its pattern is taken back along the flow for a while, twice in turns, so that it is drawn out into streaks along the way the water goes. */
vec4 hung(vec3 p,vec3 n){vec3 x=p/${FINER}.;float c=tri(HUNG,x,N).w;if(c<.02)return vec4(0.);vec3 a=vec3(0.);const float T=.7;for(int i=0;i<2;i++){float t=NOW/T+float(i)*.5,go=fract(t),w=1.-abs(go*2.-1.);vec3 q=x;for(int j=0;j<5;j++)q-=tri(HUNG,q,N).xyz*go*T*.2;q=q*H*${FINER}./NETM*2.6+floor(t)*7.3+float(i)*3.1;vec3 b=vec3(0.);float m=1.;for(int j=0;j<4;j++){b+=vec3(1.-abs(noise(q,61+j))*1.6,noise(q+9.,61+j),noise(q+17.,61+j))*m;q*=2.07;m*=.62;}a+=b*w/2.24;}
  c=1.25*(1.-exp(-max(0.,c-.05)));float k=1.04-c*1.05;return vec4(smoothstep(k,k+.35,a.x),c*(.35+.75*a.x),a.yz*.5);}
vec4 foam(vec3 p){vec2 q=p.xz/vec2(M.n.xz);float c=texture(LAY,q).x;if(c<.02)return vec4(0.);vec2 x=(p.xz-2.)*H;vec4 b=net_(WAY,q,x,TURNS,.8);if(b.w<.9){vec4 s=net_(SOON,q,x+.61,TURNS2,.3);b+=s/s.w*(1.-b.w);}float a=b.x;vec2 lean=b.yz;a=clamp((a-.25)*1.45,0.,1.);
  c=max(0.,c-.07);c=1.25*(1.-exp(-c));vec2 e=1.5/vec2(M.n.xz);lean+=vec2(texture(LAY,q+vec2(e.x,0.)).x-texture(LAY,q-vec2(e.x,0.)).x,texture(LAY,q+vec2(0.,e.y)).x-texture(LAY,q-vec2(0.,e.y)).x)*.35;float k=1.04-c*1.05;return vec4(smoothstep(k,k+.3,a),c*(.35+.75*a),lean);}
/** How far through water a ray came that reaches the floor. */
float under_=0.,gone_=0.;
/** The floor, or a solid thing, with the light that the waves gather on it. */
vec3 earth(vec3 p,vec3 n,vec3 d){float web=texture(WB,p.xz/vec2(M.n.xz)).x;if(FOAMY>.5)web*=1.-.55*min(texture(LAY,p.xz/vec2(M.n.xz)).x,1.);vec3 l=SKYC*(.5+.22*n.y);for(int i=0;i<LAMPS;i++)l+=LC[i].rgb*max(dot(n,LP[i].xyz),0.)*(i==0?web:1.)*.62;float g=0.;if(TILE<=0.)g=noise(p*1.7,3)*.5+noise(p*.45,4)*.5;else{vec3 w=(p-vec3(M.n)*.5)*H/TILE,a=abs(n);vec2 q=a.y>.5?w.xz:a.x>.5?w.zy:w.xy,e=min(fract(q),1.-fract(q))*TILE,id=floor(q);float line=smoothstep(.0,.004,min(e.x,e.y)-.002);return GROUND*l*mix(.62,.94+.12*h13(ivec3(id,a.y>.5?1:2),7),line);}
#ifdef TOLD
  float wet=under_;
#else
  float wet=1.-smoothstep(-.4,1.,tri(F,p+n*1.6,M).x);
#endif
  vec2 wt=n.y>.8?texture(WT,p.xz/vec2(M.n.xz)).xy:vec2(0.);float damp=wt.x;if(n.y>.8&&textureSize(WT,0).x>1)wet*=smoothstep(.05,.4,damp);float dry=1.-max(wet,damp);vec3 c=GROUND*l*(1.+g*.09)*(1.-.42*(1.-dry));if(damp>wet){float k=mirror(clamp(-dot(n,d),.02,1.),1.33);vec3 m=normalize(n+vec3(noise(p*.35,8),0.,noise(p*.35,9))*.12);c+=round_(reflect(d,m),.25)*k*smoothstep(.35,.95,damp)*.8;}
  // Foam that runs up a shore on such a sheet.
  if(FOAMY>.5&&wt.y>.02&&gone_<3.){vec4 f=foam(p);c=mix(c,white(p,normalize(n+vec3(0.,.3,0.)-vec3(f.z,0.,f.w)*2.2))*(.55+.5*smoothstep(.1,1.2,f.y)),f.x*wt.y*(1.-.35*exp(-f.y*2.))*(1.-smoothstep(1.,3.,gone_)));}return c;}
#ifdef SOLID
float stone(vec3 p){return tri(WS,p/${FINER}.,N).w*${FINER}.;}
vec3 side(vec3 p){vec3 g;for(int i=0;i<3;i++){vec3 e=vec3(0.);e[i]=1.2;g[i]=stone(p+e)-stone(p-e);}return normalize(g+1e-5);}
#endif
/** Ripples: short waves that run across each other. */
vec3 rippled(vec3 n,vec3 p){if(n.y<.2)return n;if(FOAMY>.5){vec2 z=vec2(M.n.xz),q=p.xz/z,e=vec2(1.,0.);vec2 g=vec2(texture(RIN,q+e.xy/z).x-texture(RIN,q-e.xy/z).x,texture(RIN,q+e.yx/z).x-texture(RIN,q-e.yx/z).x)/(2.*H);n=normalize(n-vec3(g.x,0.,g.y)*n.y*n.y);}if(RIP<=0.)return n;vec2 q=p.xz*H,g=vec2(0.);float k=38.,a=.055;vec2 w=vec2(.8,.6);for(int i=0;i<6;i++){float s=dot(q,w)*k+NOW*sqrt(9.8*k)*.6+float(i)*2.1+1.3*sin(dot(q,w.yx*vec2(1.,-1.))*k*.23+float(i));g+=w*cos(s)*a;w=mat2(.6,.8,-.8,.6)*w;k*=1.37;a*=.86;}g*=.6+.8*noise(vec3(q*2.2,NOW*.25),12);return normalize(n-vec3(g.x,0.,g.y)*RIP*n.y);}
float first_=0.;bool ended=false;vec3 hitp=vec3(1e4);
vec3 sum=vec3(0.),through=vec3(1.),last=vec3(0.),to=vec3(0.);float cover=0.,deep=0.;
/** What a way through the water does to light: some is swallowed, more of the red than of the blue in clear water, and some is thrown back by what floats in it. That gives a sea, a river and a pool their own colours. */
void soak(float way){vec3 k=DEEP*(1.-TINT)*3.+CLOUD,t=exp(-k*way*H);if(CLOUD>0.)sum+=through*(1.-t)*MILK*(SKYC*.42+(LAMPS>0?LC[0].rgb*max(LP[0].y,0.)*.35:vec3(0.)));through*=t;}
void go(){vec2 s=((u+JIT)*2.-1.)*vec2(ASP,1.);vec3 d=normalize(AZ+AX*s.x+AY*s.y),n3=vec3(M.n),lo=vec3(2.+TRIM/H,2.,2.),hi=n3-2.,org=(EYE+vec3(SZ.x*.5,0.,SZ.z*.5))/H+2.,v=1./(d+vec3(equal(d,vec3(0.)))*1e-6),a=(lo-org)*v,b=(hi-org)*v,mn=min(a,b),mx=max(a,b);
  float t0=max(max(mn.x,max(mn.y,mn.z)),0.),t1=min(mx.x,min(mx.y,mx.z));
  if(t1<=t0){// Below the floor lies as much ground as makes it a slab.
    if(SEEN>1.5&&FLOOR>.5){vec3 g=vec3(lo.x,lo.y-n3.x*.035,lo.z),h=vec3(hi.x,lo.y,hi.z);a=(g-org)*v;b=(h-org)*v;mn=min(a,b);mx=max(a,b);t0=max(mn.x,max(mn.y,mn.z));t1=min(mx.x,min(mx.y,mx.z));if(t1>t0&&t0>0.){vec3 q=org+d*t0;cover=1.;first_=t0;hitp=q;sum=earth(q,-sign(d)*step(vec3(t0-1e-4),mn),d)*mix(.7,1.,smoothstep(0.,n3.x*.035,q.y-g.y));through=vec3(0.);ended=true;}}return;}
  vec3 p=org+d*t0,wall=t0>0.?-sign(d)*step(vec3(t0-1e-4),mn):vec3(0.);float way=0.,near=1e3,where=t0;bool in_=false,hit=false;int turns=0;
#ifndef TOLD
  float f=tri(F,p,M).x;
#endif
  // Going from one surface to the next is kept apart from what happens there: the first is short and done a hundred times, the second long and done a few times.
  int left=260;for(int turn=0;turn<9;turn++){int what=0;float w=0.,g=0.,rock=1e3;vec3 e=vec3(0.),n=vec3(0.);float out_=0.;bool edge=false;
#ifdef TOLD
    vec3 facing;float close_;what=met(turn,w,close_,facing);if(!in_&&!hit)near=min(near,close_);under_=in_?1.:0.;vec3 by=d+vec3(equal(d,vec3(0.)))*1e-6;e=((step(0.,d)*(hi-lo)+lo)-p)/by;out_=max(min(e.x,min(e.y,e.z)),0.);if(what==2||what==4){p+=d*w;where+=w;if(in_)way+=w;}
#else
    for(;left>0;left--){
      // Outside, how far the surface is says how far it can go at once.
#ifdef SOLID
      rock=stone(p);if(rock<.05&&(in_||SEEN>1.5)){what=1;break;}
#endif
      if((f<0.)!=in_){what=2;break;}
      if(!in_&&!hit&&f<.6){float z=f/(max(length(tri(F,p,M).yzw),.25)*PXR*(where+1.));near=min(near,z);}w=clamp(abs(f)*.8,in_?.8:.35,in_?1.2:1.6);
#ifdef SOLID
      if(rock<2.5)w=min(w,max(rock*.8,.1));
#endif
      vec3 by=d+vec3(equal(d,vec3(0.)))*1e-6;e=((step(0.,d)*(hi-lo)+lo)-p)/by;out_=min(e.x,min(e.y,e.z));
      float b=get(BK,ivec3(p)/4,K).x;if(b!=0.&&(b<0.)==in_){vec3 z=((floor(p/4.)+step(0.,d))*4.-p)/by;float far=min(z.x,min(z.y,z.z))-.01;if(far>w&&far<out_){p+=d*far;where+=far;if(in_)way+=far;f=tri(F,p,M).x;continue;}}
      if(w>=out_){what=3;break;}
      g=tri(F,p+d*w,M).x;if((g<0.)!=in_){what=4;break;}p+=d*w;where+=w;if(in_)way+=w;f=g;}
#endif
    if(what==0)break;
#ifdef SOLID
    if(what==1){if(in_)soak(way);else if(!hit){hit=true;cover=1.;first_=where;hitp=p;}gone_=in_?way:0.;sum+=through*earth(p,side(p),d);through=vec3(0.);ended=true;break;}
#endif
    if(what==2)edge=!in_;
    else if(what==3){p+=d*out_;where+=out_;if(in_)way+=out_;bool low=SEEN>.5&&e.y<=out_+1e-4&&d.y<0.&&(in_||SEEN>1.5)&&FLOOR>.5;n=sign(d)*step(e,vec3(out_+1e-4));
      if(low||(in_&&SIDES>.5&&SEEN>.5&&abs(n.y)<.5)){if(in_)soak(way);else if(!hit){hit=true;cover=1.;first_=where;hitp=p;}gone_=in_?way:0.;sum+=through*earth(p,low?vec3(0.,1.,0.):-n,d);through=vec3(0.);ended=true;break;}if(!in_)break;edge=true;}
#ifndef TOLD
    else{float x=0.,y=w,fx=f,fy=g;for(int k=0;k<4;k++){float m=x+(y-x)*clamp(fx/(fx-fy),.08,.92),z=tri(F,p+d*m,M).x;if((z<0.)==in_){x=m;fx=z;}else{y=m;fy=z;}}w=mix(x,y,clamp(fx/(fx-fy),0.,1.));p+=d*w;where+=w;if(in_)way+=w;}
#endif
#ifdef TOLD
    if(what!=3)n=facing;
#else
    if(!edge){n=normalize(cubic(p).yzw+1e-6);}else if(!in_)n=dot(wall,wall)>0.?normalize(wall):normalize(cubic(p).yzw+1e-6);
#endif
    if(!edge)n=rippled(n,p);
    vec3 face=in_?-n:n;if(dot(face,d)>-.02)face=normalize(face-d*(dot(face,d)+.02));float c=-dot(face,d);
    if(!in_){
      float air=0.;if(AIRY>.5&&!edge){air=airy(p-n*.8);
        // Bubbles burst through the surface of white water, so it is rough and mirrors nothing clearly.
        if(air>.02){vec3 w=p*mix(vec3(1.5,.22,1.5),vec3(1.1),clamp(n.y,0.,1.))+vec3(0.,NOW*37.,0.);face=normalize(face+(vec3(noise(w,31),noise(w,32),noise(w,33))+vec3(noise(w*2.3,34),0.,noise(w*2.3,35))*.6)*.42*min(air*1.6,1.));if(dot(face,d)>-.05)face=normalize(face-d*(dot(face,d)+.05));c=-dot(face,d);}}
      if(FOAMY>.5&&(n.y>-.2||STEEP>.5)&&!edge){vec4 f=STEEP>.5?hung(p,n):foam(p);if(f.x>.003){if(!hit){hit=true;cover=1.;first_=where;hitp=p;}float a=f.x*(STEEP>.5?1.:smoothstep(-.2,.35,n.y))*(1.-.35*exp(-f.y*2.));sum+=through*white(p,normalize(n+vec3(0.,.3,0.)-vec3(f.z,0.,f.w)*2.2))*(.55+.5*smoothstep(.1,1.2,f.y))*a;through*=1.-a;}}
      float k=mirror(c,BEND)*(1.-.85*min(air*1.5,1.));vec3 r=reflect(d,face);if(!hit){hit=true;cover=1.;first_=where;hitp=p;}
      vec3 light=METAL>.5?studio(r,max(ROUGH,min(air,.5))):round_(r,max(ROUGH,min(air,.5)));if(METAL>0.){vec3 m=MILK+(1.-MILK)*pow(1.-c,5.);sum+=through*light*m*METAL;through*=1.-METAL;}
      sum+=through*light*k*SHINE;through*=1.-k;
      if(MURK>0.){vec3 g=SKYC*(.35+.3*face.y)*shade(p,normalize(face+vec3(0.,.6,0.)));for(int j=0;j<LAMPS;j++)g+=LC[j].rgb*max(0.,(dot(face,LP[j].xyz)+.25)/1.25)*.42*shade(p+face,LP[j].xyz);
#ifdef TOLD
        float th=min(next_,11.2);
#else
        float th=0.;for(int j=1;j<9;j++)th+=clamp(.5-tri(F,p+d*float(j)*1.4,M).x,0.,1.)*1.4;
#endif
        float m=1.-exp(-MURK*th*H);sum+=through*MILK*g*m;through*=1.-m;}
      sum+=through*GLOWS;d=refract(d,face,1./BEND);in_=true;way=0.;
      // White water: along the ray more and more of the light that comes back is from bubbles. A hand of water with a fifth of air in it lets next to nothing through.
      if(AIRY>.5){float T=1.,s=1.3,far=0.,shake=h13(ivec3(gl_FragCoord.xy,7),1);vec3 L=vec3(0.),lit=vec3(-1.),end=((step(0.,d)*(hi-lo)+lo)-p)/(d+vec3(equal(d,vec3(0.)))*1e-6);float room=min(end.x,min(end.y,end.z));for(int j=0;j<12&&far<room;j++){s=min(s,room-far+.01);vec3 q=p+d*(far+s*(.41+.18*shake));if(tri(F,q,M).x>.3)break;far+=s;float a=airy(q);if(a>.004){if(lit.x<0.)lit=white(p,normalize(face+vec3(0.,.35,0.)));float e=exp(-a*FIZZ*s*H);L+=T*(1.-e)*lit*exp(-DEEP*far*H*(1.-TINT)*5.);T*=e;if(T<.02)break;}s=min(s*1.28,5.);}sum+=through*L*.96;through*=T;}
    }else{
      soak(way);deep+=way;way=0.;vec3 e=refract(d,face,BEND);turns++;
      if(dot(e,e)<.01){d=reflect(d,face);if(turns>4){sum+=through*round_(d,.6)*.5;through=vec3(0.);break;}}
      else{float k=mirror(-dot(face,e)>0.?-dot(face,e):c,BEND);sum+=through*k*round_(reflect(d,face),.7)*.6;through*=1.-k;d=e;in_=false;if(edge)break;}
    }
    p+=d*.12;where+=.12;
#ifndef TOLD
    f=tri(F,p,M).x;if(!in_)f=max(f,1e-3);else f=min(f,-1e-3);
#endif
    if(max(through.x,max(through.y,through.z))<.01)break;}
  if(!hit)cover=clamp(1.-near,0.,1.);last=p;to=d;}
void main(){o2=vec4(0.);FILL=both(vec2(.5),20.).a;go();o2=vec4(first_*H,0.,0.,1.);float edge_=1.;if(FADE>0.&&cover>0.){vec3 e=min(hitp-vec3(2.+TRIM/H,2.,2.),vec3(M.n)-2.-hitp)*H;edge_=smoothstep(0.,FADE,min(e.x,e.z));if(edge_<=0.){o=vec4(0.);o2=vec4(0.);return;}}if(ended&&SHOW==0){o=vec4(sum,1.)*edge_;return;}vec3 x=(last-2.)*H-vec3(SZ.x*.5,0.,SZ.z*.5),l=cover>0.?land(x,to):vec3(u,0.);
  // Where neighbours land far apart, each stands for a wider piece of the picture. Without that it would be grainy.
  vec2 z=vec2(UNDER>.5?textureSize(LOW,0):textureSize(PIC,0));float wide=max(length(dFdx(l.xy)*z),length(dFdy(l.xy)*z)),blur=clamp(log2(max(wide,1.))-.5,ROUGH*4.,5.);o=vec4(0.);if(cover<=0.)return;cover*=edge_;
  if(SHOW==1){o=vec4(vec3(cover),1.);return;}if(SHOW==2){o=vec4(vec3(1.-exp(-deep*H*3.)),1.);return;}
  vec4 full=vec4((sum+through*mix(round_(to,ROUGH),shot(l.xy,blur),l.z))*cover,cover);float there=HAS+UNDER>.5?both(1.-abs(1.-mod(l.xy,2.)),blur).a:0.;if(there>.995){o=full;return;}
  // With nothing behind it, it stays see-through itself: only what shines or takes light away is there.
  float bright=max(sum.r,max(sum.g,sum.b)),see=dot(through,vec3(.3333)),al=clamp(1.-see*.92+bright*.6,0.,1.);o=mix(vec4((sum+through*round_(to,.5)*.35)*cover,al*cover),full,there);}`;
/** Light to what a screen shows. The picture behind has to come out as it went in, so only what is brighter than white rolls off. */
const FILM = `uniform sampler2D S,WH;uniform float FOAM;uniform float EXPO;uniform int SHOW,MANY;uniform float SMALL;out vec4 o;vec3 srgb(vec3 c){return mix(c*12.92,1.055*pow(max(c,vec3(1e-5)),vec3(1./2.4))-.055,step(vec3(.0031308),c));}
vec4 one(vec4 s){vec3 c=s.a>0.?s.rgb/s.a*EXPO:vec3(0.);float m=max(c.r,max(c.g,c.b));if(m>.8){float k=.8+.2*(1.-exp(-(m-.8)/.2));c=mix(c/m*k,vec3(k),smoothstep(1.,6.,m)*.8);}return vec4(clamp(srgb(c),0.,1.)*s.a,s.a);}
void main(){if(SHOW>0){o=vec4(texture(S,u).rgb,1.);return;}ivec2 a=ivec2(gl_FragCoord.xy)*MANY;o=vec4(0.);if(SMALL>.5)o=one(texture(S,u));else{for(int y=0;y<MANY;y++)for(int x=0;x<MANY;x++)o+=one(texelFetch(S,a+ivec2(x,y),0));o/=float(MANY*MANY);}
  if(FOAM>.5){vec4 f=texture(WH,u);if(f.a>1e-4){float a=1.-exp(-f.a);vec4 c=one(vec4(f.rgb/f.a,1.));o=vec4(mix(o.rgb,c.rgb,a),1.-(1.-o.a)*(1.-a));}}}`;

/** A surface over the particles, and the pictures of it. */
export class WaterPainter {
  private m: Grid; private vol?: { sum: Tex; f: Pair; blocks: Tex }; private k: Grid; private deep?: Tex; private made = ''; private raw?: Tex; private far?: Tex; private white?: Tex; private tops?: Tex; private web?: Tex; private wet?: Pair; private wetAt = 0; private none: Tex;
  constructor(private card: Card, private s: Wet) { this.m = gridOf(s.n.n.map((x) => x * FINER) as V3); this.k = gridOf(this.m.n.map((x) => Math.ceil(x / 4)) as V3); this.none = card.tex(1, 1); }
  /** The whole box as pictures. It takes a lot of room, so it is only made for those who look at it that way. */
  private get all() { return (this.vol ??= { sum: this.card.tex(this.m.w, this.m.h), f: this.card.pair(this.m.w, this.m.h), blocks: this.card.tex(this.k.w, this.k.h, 'rgba16', false) }); }
  private get sum() { return this.all.sum; } private get f() { return this.all.f; } private get blocks() { return this.all.blocks; }
  drop() { this.card.free(this.lit, this.vol?.sum, this.vol?.f, this.vol?.blocks, this.deep, this.raw, this.far, this.white, this.tops, this.web, this.wet, this.none); }
  get bytes() { return this.vol ? this.m.w * this.m.h * 24 : 0; }
  /** Only worked out again when the water has moved. */
  private faced = false;
  private skin(k: Pick<View, 'smooth' | 'drop'>, /** Only how far it is to the surface: all that a net of it needs. */ bare = false) {
    const sig = `${this.s.life}/${this.s.steps}/${k.smooth}/${k.drop}/${this.s.back ?? 0}`; const c = this.card, M = this.m; if (sig === this.made && (bare || this.faced)) return; const known = sig === this.made; this.made = sig; this.faced = !bare;
    if (!known) { const made = this.s.skin; if (made) c.run('uniform sampler2D S;uniform float NUMB;out vec4 o;void main(){o=texelFetch(S,ivec2(gl_FragCoord.xy),0);if(NUMB>.5)o=vec4((o.r*65280.+o.g*255.)/65535.*2.-1.,o.b>.98?60.:o.b*8.4,0.,0.);}', [this.f.a], { S: made, NUMB: made.form === 'rgba8' ? 1 : 0 }); else { this.deep ??= c.tex(this.s.n.w, this.s.n.h, 'rgba8', false); c.run(DEEP, [this.deep], { B: this.s.full, N: this.s.n }); c.clear(this.sum); c.points(DROP, LAND, this.s.many * LAYERS, [this.sum], { P: this.s.places, DE: this.deep, N: this.s.n, M, SIDE: { i: this.s.side } }); c.run(FAR, [this.f.a], { S: this.sum, DE: this.deep, M, R: k.drop, WS: this.s.solids, N: this.s.n, SOLID: this.s.blocked ? 1 : 0 }); }
    [0.5, 1.5, 1, 0.5, 1, 0.5].slice(0, Math.round(k.smooth) + 1).forEach((WIDE, i) => c.turn(SOFT, this.f, 'F', { M, WIDE, ALL: i ? 0 : 1 })); if (this.s.airy) c.turn(TORN, this.f, 'F', { M, N: this.s.n, BF: this.s.full, NOW: this.s.time, H: this.s.h / FINER }); }
    if (!bare) { c.turn(FACE, this.f, 'F', { M }); c.run(BLOCK, [this.blocks], { F: this.f.a, M, K: this.k, WS: this.s.solids, N: this.s.n, SOLID: this.s.blocked ? 1 : 0 }); }
  }
  /** The surface for others that draw it: in `far` how far each fine cube is from it, below 0 in the water. A place in cubes is a place in the box divided by `h`, plus 2. */
  surface(k: Pick<View, 'smooth' | 'drop'>) { this.skin(k, true); return { far: this.f.a, grid: this.m, h: this.s.h / FINER, size: this.s.size }; }
  /** Draws onto the canvas. What is behind is as large as the canvas. */
  private lit?: Pair;
  /** Draws a picture that is lit for `open` seconds, as a camera does. What moves leaves a streak, and round drops look like needles. Several moments are drawn and added up. */
  blur(k: View, w: number, h: number, pics: { pic?: Tex; under?: Tex }, show: WaterShow, rays: number, open: number, moments = 7) {
    if (!(open > 0) || !('back' in this.s) || show !== 'picture') { this.paint(k, w, h, pics, show, rays, true); return; }
    if (this.lit?.a.w !== w || this.lit.a.h !== h) { this.card.free(this.lit); this.lit = this.card.pair(w, h); } this.card.clear(this.lit.a); for (let i = 0; i < moments; i++) { this.s.back = (open * i) / (moments - 1); const j = i + 1; this.paint(k, w, h, pics, show, 1, true, { to: this.lit, part: 1 / moments, at: [((j * 0.7548776662) % 1) - 0.5, ((j * 0.569840291) % 1) - 0.5], last: i === moments - 1 }); } this.s.back = 0;
  }
  paint(k: View, w: number, h: number, { pic, under }: { /** What is wired behind it. */ pic?: Tex; /** What the film shows under its layer. */ under?: Tex } = {}, show: WaterShow = 'picture', rays = 1, /** Only where rays meet the water is worked out, where that can be done. Milk, foam and things that stand in it still need the whole box. */ swift = false, /** One moment of several that are added up. */ one?: { to: Pair; part: number; at: [number, number]; last: boolean }) {
    const foamy = show === 'picture' && !!k.froth && !!this.s.foam, told = swift && 'met' in this.s && !this.s.blocked && !this.s.airy && !foamy; if (!told) this.skin(k); const W = Math.round(w * rays), T = Math.round(h * rays); const c = this.card, s = this.s, o = k.stuff, see = viewOf(k.eye, s.size), space = spaceOf(k.body, s.size), eye = space.into(see.eye), [x, y, z] = [see.x, see.y, see.z].map(space.back), mul = (v: V3, q: number) => v.map((n) => n * q) as V3, four = (fn: (l: Lamp) => number[]) => { const d = new Float32Array(16); k.lamps.slice(0, 4).forEach((l, i) => d.set(fn(l), i * 4)); return d; };
    if (this.raw?.w !== W || this.raw.h !== T) { c.free(this.raw, this.far); this.raw = c.tex(W, T); this.far = c.tex(W, T, 'rgba16', false); }
    const H = s.h / FINER, dist = Math.hypot(...eye.map((q, i) => q - [0, s.size[1] / 2, 0][i]));
    const L = four((l) => [...space.back(l.kind === 'sun' ? towards(l.round, l.up) : unit(space.into(l.pos).map((q, i) => q - [0, s.size[1] / 2, 0][i]) as V3)), 0]), SUN = (k.lamps.length ? [L[0], L[1], L[2]] : [0, 1, 0]) as V3, solid = s.blocked && k.ground.seen !== 'no', M = this.m, SEEN = ['no', 'under', 'all'].indexOf(k.ground.seen);
    const JIT = (one ? [one.at[0] / W, one.at[1] / T] : [0, 0]) as [number, number], EYE_ = eye.map((q, i) => (q + [s.size[0] / 2, 0, s.size[2] / 2][i]) / H + 2) as V3, trim = 2 + (k.trim ?? 0) / H, PXR = (2 * see.tall) / T, ev = told ? (s as FineWater).met(W, T, { org: EYE_, ax: mul(x, see.tall), ay: mul(y, see.tall), az: z, lo: [trim, 2, 2], hi: M.n.map((q) => q - 2) as V3, asp: w / h, jit: JIT, bend: Math.max(1.0001, o.bend), seen: SEEN, floor: s.tank.floor, sides: !!(k.ground.walls || k.fade), px: PXR }, k.drop, one || rays > 1 ? 3 : 1) : undefined, F = told ? this.none : this.f.a;
    if (SEEN) { if (!this.web) { this.tops = c.tex(M.n[0], M.n[2], 'rgba16', false); this.web = c.tex(M.n[0], M.n[2]); } if (ev) c.run(TOPS, [this.tops!], { EV: ev, FROM: { i: T * MEETS } }); else c.run(TOP, [this.tops!], { F, M }); this.wet ??= c.pair(M.n[0], M.n[2]); if (s.time !== this.wetAt) { if (s.time < this.wetAt) c.clear(this.wet.a); c.turn(WET, this.wet, 'L', { BF: s.full, N: s.n, T: this.tops!, KEEP: Math.exp(-Math.max(0, s.time - this.wetAt) / 3.5) }); this.wetAt = s.time; } c.clear(this.web); if (k.ground.web > 0) { c.points(LENS, SPOT, M.n[0] * M.n[2], [this.web], { T: this.tops!, M, SUN: SUN[1] > 0.1 ? SUN : [0, 1, 0], BEND: 1 + (Math.max(1.0001, o.bend) - 1) * k.ground.web }); } else c.clear(this.web, [1, 1, 1, 1]); }
    const foam = show === 'picture' && k.froth ? s.foam : undefined;
    c.run((solid ? '#define SOLID\n' : '') + (ev ? '#define TOLD\n' + MET : '') + RAY, [this.raw, this.far!], { ...(ev && { EV: ev, EVH: { i: T } }), LAY: this.none, WAY: this.none, SOON: this.none, NET: this.none, RIN: this.none, HUNG: this.none, STEEP: 0, NETM: 1, TURNS: 0, TURNS2: 0, FOAMY: 0, ...foam?.seen(k.froth!), CLOUD: o.cloud, BF: s.full, AIRY: s.airy ? 1 : 0, FIZZ: 95, BK: told ? this.none : this.blocks, K: this.k, WB: this.web ?? this.none, WT: this.wet?.a ?? this.none, FADE: k.fade ?? 0, RIP: k.ripple ?? 0, NOW: s.time, WS: s.solids, N: s.n, GROUND: k.ground.colour, SEEN, FLOOR: s.tank.floor ? 1 : 0, F, M: this.m, PIC: pic ?? this.none, LOW: under ?? this.none, HAS: pic ? 1 : 0, UNDER: under ? 1 : 0, EYE: eye, AX: mul(x, see.tall), AY: mul(y, see.tall), AZ: z, BX: x, BY: y, BZ: z, BO: eye, TALL: see.tall, FARB: dist + k.behind / k.body.scale, SZ: s.size, H, ASP: w / h, PXR, TINT: o.tint, DEEP: o.deep, BEND: Math.max(1.0001, o.bend), MURK: o.murk, MILK: o.body, ROUGH: o.rough, METAL: o.metal, SHINE: o.shine, GLOWS: o.glow, SKYC: k.sky, LAMPS: { i: Math.min(4, k.lamps.length) }, LP: L, LC: four((l) => [...mul(l.colour, l.power), 0]), SHOW: { i: WATER_SHOWS.indexOf(show) }, EXPO: k.exposure, JIT, TRIM: k.trim ?? 0, SIDES: k.ground.walls || k.fade ? 1 : 0, TILE: k.ground.tile ?? 0 });
    if (foam) { if (this.white?.w !== w || this.white.h !== h) { c.free(this.white); this.white = c.tex(w, h); } const lamp = k.lamps[0]; foam.draw(this.white, k.froth!, { RAW: this.raw, S: this.far!, B: s.full, FI: this.f.a, N: s.n, M, EYE: eye, AX: mul(x, see.tall), AY: mul(y, see.tall), AZ: z, SZ: s.size, SUN, SUNC: lamp ? mul(lamp.colour, lamp.power) : [0, 0, 0], SKY: k.sky, H: s.h, ASP: w / h, TALL: see.tall, TALLPX: h, TRIM: k.trim ?? 0, FADE: k.fade ?? 0, MURK: 5 + o.deep * 2 }); }
    if (one) { c.turn('uniform sampler2D S,A;uniform float PART;out vec4 o;void main(){ivec2 f=ivec2(gl_FragCoord.xy);o=texelFetch(A,f,0)+min(texelFetch(S,f,0),vec4(60.))*PART;}', one.to, 'A', { S: this.raw, PART: one.part }); if (!one.last) return; }
    c.run(FILM, null, { FOAM: foam ? 1 : 0, WH: this.white ?? this.none, S: one ? one.to.a : this.raw, EXPO: k.exposure, MANY: { i: Math.max(1, Math.round(rays)) }, SMALL: rays < 1 ? 1 : 0, SHOW: { i: WATER_SHOWS.indexOf(show) } }, [w, h]);
  }
}
const unit = (a: V3): V3 => { const l = Math.hypot(...a) || 1; return a.map((x) => x / l) as V3; };
