import { turned } from './look';
import { type Glow, Particles, type Swarm } from './particles';
import { BLOCK, Card, gridOf, type Grid, type Pair, type Tex, type V3, type Val } from './grid';

/** Fire and smoke in a box of air. Each step carries everything along with the air, burns fuel, pushes the air around, and then takes
 *  out every bit of flow that would pile air up somewhere. That last part decides how real it looks, so it is solved on finer and
 *  coarser boxes in turn (multigrid) instead of many small steps on the fine one.
 *  Metres and seconds. The floor of the box is at 0, its middle at x = z = 0, up is y. */
export type ShapeKind = 'ball' | 'box' | 'tube' | 'ring' | 'cone' | 'picture';
export const SHAPE_KINDS: ShapeKind[] = ['ball', 'box', 'tube', 'ring', 'cone', 'picture'];
export interface Shape { kind: ShapeKind; pos: V3; /** Degrees round x, y and z. */ turn: V3; /** Half of its width, height and depth. */ size: V3; soft: number; /** How far noise eats into its edge, how fine the noise is, and how fast it changes. */ rough: number; grain: number; pace: number }
export interface Emitter { shape: Shape; smoke: number; fuel: number; heat: number; /** Metres a second. */ push: V3; /** Blows the air apart. */ blast: number; /** 0 while a burst rests. */ on: number }
export type ForceKind = 'wind' | 'point' | 'twist' | 'noise' | 'drag' | 'tornado' | 'stream';
export const FORCE_KINDS: ForceKind[] = ['wind', 'point', 'twist', 'noise', 'drag', 'tornado', 'stream'];
export interface Force { kind: ForceKind; pos: V3; dir: V3; power: number; radius: number; /** Noise: how fine and how fast. A tornado: how fast it rises, as a share of how fast it spins, and how much it sways. A stream takes the air along until it goes as fast as `power`: what a fire feels that is carried through it. */ grain: number; pace: number }
export interface Solid { shape: Shape; /** How fast it moves. */ vel: V3 }
export interface Box { size: V3; /** Cubes along the longest side. */ detail: number; /** The smoke has this many times finer cubes than the air. */ fine: 1 | 2; floor: boolean; sides: boolean; top: boolean }
export interface Physics { lift: number; weight: number; /** How fast heat is lost. */ cool: number; /** Share of the smoke that fades each second. */ fade: number; burn: number; ignite: number; warm: number; soot: number; /** How much burning blows the air up. */ gas: number; /** Seconds a flame lives on. */ life: number; swirl: number; /** Swirls that are smaller than the cubes of the air. */ curls: number; shred: number; drag: number; sharp: number; /** How much cooling flames spread at their edges. */ melt: number; /** How often the pressure is solved a step. */ rounds: number }
export interface Scene { box: Box; physics: Physics; emitters: Emitter[]; forces: Force[]; solids: Solid[]; sparks: Swarm[]; /** Picture for shapes made from one: how much is in it, in its alpha. */ picture?: Tex; seed: number }

export const MOST_EMITTERS = 6, MOST_FORCES = 6, MOST_SOLIDS = 4;
const ROWS = 6;
/** Whether a place is in a shape, from 0 to 1. A shape is six rows of numbers. */
const BODY = `uniform vec3 SZ;uniform float TI,H;uniform int SEED;uniform sampler2D PIC;
float body(vec4 s[ROWS],vec3 x){vec3 d=x-s[1].xyz,q=vec3(dot(d,s[2].xyz),dot(d,s[3].xyz),dot(d,s[4].xyz)),r=max(s[5].xyz,vec3(1e-3));int k=int(s[0].x);float e,m=min(r.x,min(r.y,r.z));
  if(k==0)e=(length(q/r)-1.)*m;else if(k==1){vec3 a=abs(q)-r;e=length(max(a,0.))+min(max(a.x,max(a.y,a.z)),0.);}
  else if(k==2){vec2 a=vec2((length(q.xz/r.xz)-1.)*min(r.x,r.z),abs(q.y)-r.y);e=length(max(a,0.))+min(max(a.x,a.y),0.);}
  else if(k==3){float w=r.y;vec2 a=vec2((length(q.xz/r.xz)-1.)*min(r.x,r.z),q.y);e=length(a)-w;m=w;}
  else if(k==4){float t=clamp(.5-q.y/(2.*r.y),0.,1.);vec2 a=vec2((length(q.xz/r.xz)-t)*min(r.x,r.z),abs(q.y)-r.y);e=length(max(a,0.))+min(max(a.x,a.y),0.);}
  else{vec2 c=q.xy/r.xy*.5+.5;float a=min(c.x,c.y)<0.||max(c.x,c.y)>1.?0.:textureLod(PIC,c,0.).a;e=max((.5-a)*s[0].y*2.+(a<.02?1.:0.),abs(q.z)-r.z);m=.1;}
  if(s[0].z>0.)e+=s[0].z*m*(noise(q*s[0].w+vec3(0.,-TI*s[1].w,TI*s[1].w*.37),SEED)*.8+noise(q*s[0].w*2.3+vec3(TI*s[1].w*.6,0.,0.),SEED+1)*.4);
  float w=max(s[0].y,H*.75);return clamp(.5-e/w,0.,1.);}`.replace(/ROWS/g, String(ROWS));
/** How much fuel burns in a step. In the middle of thick fuel there is no air, so flames are sheets around it. */
const BURNS = 'float burns(float heat,float fuel){float air=clamp(1.15-fuel,0.,1.);return heat>B1.y?min(fuel,B1.x*DT*(.3+heat)*air*(fuel*3.+.05)):0.;}';
const LIST = (name: string, most: number, rows: number) => `uniform vec4 ${name}[${most * rows}];uniform int ${name}N;`;
const SHAPE_OF = (name: string, i: string, rows: number) => `vec4 s[${ROWS}];for(int k=0;k<${ROWS};k++)s[k]=${name}[${i}*${rows}+k];`;
/** Follows the air back or on through a step. `MID` holds how fast it goes in the middle of each cube, in cubes. */
const TRACE = 'uniform sampler2D MID;uniform Grid N;uniform float DT;vec3 trace(vec3 p,float s){vec3 a=tri(MID,p,N).xyz*s*DT;return p+tri(MID,p+a*.5,N).xyz*s*DT;}';
/** Smoke has finer cubes than the air. Where the air turns, small swirls that only the finer cubes can show carry it a little further, after Kim, Thürey, James and Gross (2008). They come out of a box of swirls that fits onto itself on all sides. */
const CURLS = 32, FINE = `uniform sampler2D WH,CU;uniform Grid WG;uniform float CURLS,TI,H;vec3 whirl(vec3 p,vec3 v,float t){float k=fract(t);return tri(WH,fract((p-v*k*.3)/float(${CURLS / 2})+floor(t)*vec3(.37,.61,.23))*float(${CURLS})+.5,WG).xyz*(1.-abs(k*2.-1.));}
vec3 fine(vec3 p){if(CURLS<=0.)return vec3(0.);float w=tri(CU,p,N).w*CURLS*DT;if(w<.02)return vec3(0.);vec3 v=tri(MID,p,N).xyz;float t=TI/.3;return clamp((whirl(p,v,t)+whirl(p,v,t+.5))*w*1.5,-1.5,1.5);}`;
const WHIRLS = `uniform Grid N;out vec4 o;float pn(vec3 p,int s){vec3 i=floor(p),f=p-i;f=f*f*f*(f*(f*6.-15.)+10.);float r=0.;for(int k=0;k<8;k++){ivec3 e=ivec3(k&1,(k>>1)&1,k>>2);vec3 w=mix(1.-f,f,vec3(e));r+=w.x*w.y*w.z*h13((ivec3(i)+e)&7,s);}return r;}
vec3 po(vec3 p){return vec3(pn(p,41),pn(p,47),pn(p,53));}
void main(){vec3 p=vec3(cell(N))/4.;const vec2 e=vec2(.25,0.);vec3 x=po(p+e.xyy)-po(p-e.xyy+8.),y=po(p+e.yxy)-po(p-e.yxy+8.),z=po(p+e.yyx)-po(p-e.yyx+8.);o=vec4(vec3(y.z-z.y,z.x-x.z,x.y-y.x)*2.2,0.);}`;
const SOLIDS = `
#ifdef SOLID
uniform sampler2D SO;bool shut(ivec3 c,Grid g){return get(SO,c,g).a>.5;}
#else
bool shut(ivec3 c,Grid g){return false;}
#endif
`;

const MIDDLE = `uniform sampler2D V;uniform Grid N;uniform float H;uniform vec3 HI;out vec4 o;void main(){ivec3 c=cell(N);vec3 a=get(V,c,N).xyz;ivec3 e=c+1;vec3 b=vec3(get(V,ivec3(e.x,c.yz),N).x,get(V,ivec3(c.x,e.y,c.z),N).y,get(V,ivec3(c.xy,e.z),N).z);b=mix(b,b*HI,vec3(equal(c,N.n-1)));o=vec4((a+b)*.5/H,0.);}`;
/** Most of the box is empty air, so smoke is only worked out in blocks of four cubes that have some in them, or could have after this step. This looks which have some, counting the cubes right next to them. */
const BUSY = `uniform sampler2D D;uniform Grid M,K;out vec4 o;void main(){ivec3 c=cell(K)*${BLOCK};float s=0.;vec2 k=1./vec2(M.n.xy*M.t),e=vec2(M.n.xy)-.5;for(int z=-1;z<=${BLOCK};z++){int q=c.z+z;if(q<0||q>=M.n.z)continue;vec2 l=vec2(ivec2(q%M.t.x,q/M.t.x)*M.n.xy);
  for(int y=0;y<=${BLOCK};y+=2)for(int x=0;x<=${BLOCK};x+=2){vec4 a=textureLod(D,(l+clamp(vec2(c.xy+ivec2(x,y)),vec2(.5),e))*k,0.);s+=a.x+a.y+a.z+a.w;}}
  o=vec4(s,0.,0.,1.);}`;
/** Which blocks can have smoke after this step: those with an emitter in them, and those whose air comes from where there is some. Eight places in each block are followed back, with a few cubes to spare. */
const SOON = `${TRACE}uniform sampler2D BU,CU;uniform Grid K;uniform float UP,CURLS;uniform vec4 EA[${MOST_EMITTERS}],EB[${MOST_EMITTERS}];uniform int EMN;out vec4 o;void main(){ivec3 b=cell(K);o=vec4(0.,0.,0.,1.);
  vec3 lo=vec3(b*${BLOCK}),hi=lo+${BLOCK}.;for(int i=0;i<EMN;i++)if(all(lessThan(lo,EB[i].xyz))&&all(greaterThan(hi,EA[i].xyz))){o.x=1.;return;}
  for(int i=0;i<8;i++){vec3 a=(lo+(vec3(ivec3(i&1,(i>>1)&1,i>>2))+.5)*${BLOCK / 2}.)/UP,q=trace(a,-1.)*UP;float w=1.1+(CURLS>0.?min(1.5,tri(CU,a,N).w*CURLS*DT*2.)*UP:0.);for(int k=0;k<8;k++){ivec3 c=ivec3(floor((q+(vec3(ivec3(k&1,(k>>1)&1,k>>2))*2.-1.)*w)/${BLOCK}.));if(get(BU,c,K).x>0.){o.x=1.;return;}}}}`;
/** Leaves out what lies in an empty block. */
const EMPTY = `uniform sampler2D ON;uniform Grid K;bool none(ivec3 c){return texelFetch(ON,at(c/${BLOCK},K),0).x<=0.;}`;
/** The first look back: where did what is here now come from? */
const CARRY = `${TRACE}${FINE}uniform sampler2D D;uniform Grid M;uniform float UP;${EMPTY}out vec4 o;void main(){ivec3 c=cell(M);if(none(c)){o=vec4(0.);return;}vec3 p=vec3(c)+.5,q=(trace(p/UP,-1.)-fine(p/UP))*UP;o=tri(D,q,M);}`;
/** Undoes most of the blur of looking between cubes: goes the same way back again, sees what is lost, and adds half of it. Then fuel, heat and smoke come in and burn. Air with nothing in it or next to it, away from every emitter, stays empty, which is most of it, so that is found out first. */
const BURN = `${TRACE}${BODY}${FINE.replace(',TI,H;', ';')}${LIST('EM', MOST_EMITTERS, ROWS + 2)}${SOLIDS}uniform sampler2D D,A;uniform Grid M;uniform float UP,SHARP;uniform vec4 B1,B2,EA[${MOST_EMITTERS}],EB[${MOST_EMITTERS}];uniform vec3 LO,HI;${BURNS}${EMPTY}out vec4 o;
void main(){ivec3 c=cell(M);if(none(c)){o=vec4(0.);return;}vec3 p=vec3(c)+.5,v=tri(MID,p/UP,N).xyz*DT,q=p+tri(MID,p/UP-v*.5,N).xyz*-DT*UP;vec4 x=get(A,c,M),a=vec4(0.);bool some=any(greaterThan(x,vec4(0.))),melts=B2.w>0.&&x.w<1.2;
  if(melts){for(int i=0;i<3;i++){ivec3 e=ivec3(0);e[i]=1;a+=get(A,min(c+e,M.n-1),M)+get(A,max(c-e,ivec3(0)),M);}}
  int near=0;for(int i=0;i<EMN;i++)if(all(lessThan(min(p,q)-3.*UP,EB[i].xyz))&&all(greaterThan(max(p,q)+3.*UP,EA[i].xyz)))near|=1<<i;
  if(!some&&near==0&&!any(greaterThan(a,vec4(0.)))){o=vec4(0.);return;}
  vec3 wh=fine(p/UP);q-=wh*UP;
  if(SHARP>0.&&some){vec4 w=tri(A,p+(tri(MID,p/UP+v*.5,N).xyz*DT+wh)*UP,M);ivec3 b=ivec3(floor(q-.5));vec4 l=vec4(1e9),h=vec4(-1e9);for(int i=0;i<8;i++){vec4 v=get(D,b+ivec3(i&1,(i>>1)&1,i>>2),M);l=min(l,v);h=max(h,v);}vec4 e=x+.5*SHARP*(get(D,c,M)-w);x=mix(x,e,vec4(greaterThanEqual(e,l))*vec4(lessThanEqual(e,h)));}
  // Flames that cool spread into the air next to them, so they melt away instead of breaking into strips. The hot middle stays sharp.
  if(melts)x=mix(x,a/6.,min(1.,(x.w+a.w)*4.)*B2.w*(1.-smoothstep(.3,.9,x.w))*vec4(.2,1.,0.,1.));
  vec3 n=vec3(M.n),lo=q/UP,hi=(n-q)/UP;if(any(lessThan(mix(vec3(1.),lo,LO),vec3(0.)))||any(lessThan(mix(vec3(1.),hi,HI),vec3(0.))))x=vec4(0.);
  vec3 w=(p/UP)*H-vec3(SZ.x*.5,0.,SZ.z*.5);float k=1.-exp(-14.*DT);
  // In a fast wind the air crosses a small emitter in less than a step. What passed through it on the way burns too, or there would be gaps.
  vec3 way=(p-q)/UP*H;int far=int(min(4.,length(way)/(H*2.)));
  for(int i=0;i<EMN;i++){vec4 e=EM[i*${ROWS + 2}+${ROWS}];if(e.w<=0.||(near>>i&1)==0)continue;${SHAPE_OF('EM', 'i', ROWS + 2)}float m=body(s,w);for(int j=1;j<=far&&m<1.;j++)m=max(m,body(s,w-way*float(j)/float(far)));m*=e.w;if(m<=0.)continue;x.xzy=max(x.xzy,mix(x.xzy,vec3(e.x,e.y,e.z),m*k));}
  float b=burns(x.y,x.z);x.z-=b;x.y=min(x.y+b*B1.z,3.);x.x+=b*B1.w;x.w=min(x.w*exp(-DT/B2.z)+b*7.,1.6);
  x.y=x.y/pow(1.+3.*B2.x*DT*x.y*x.y*x.y,1./3.)*exp(-B2.x*.12*DT);x.x*=B2.y;x.z*=exp(-DT*.15);
  vec3 rim=min(mix(vec3(9.),p/UP,LO),mix(vec3(9.),(n-p)/UP,HI));x*=smoothstep(0.,3.,min(rim.x,min(rim.y,rim.z)));
  if(shut(ivec3(p/UP),N)||x.x+x.w<.004&&x.y<.01&&x.z<.002)x=vec4(0.);o=max(x,vec4(0.));}`;
/** The air carries itself along. Each side of a cube has its own speed, so each is followed from its own place. */
const FLOW = `${TRACE}uniform sampler2D V;out vec4 o;void main(){vec3 c=vec3(cell(N)),r=vec3(0.);for(int i=0;i<3;i++){vec3 f=vec3(.5);f[i]=0.;vec3 q=trace(c+f,-1.);f=vec3(0.);f[i]=.5;r[i]=tri(V,q+f,N)[i];}o=vec4(r,0.);}`;
const CURL = `uniform sampler2D MID;uniform Grid N;out vec4 o;void main(){ivec3 c=cell(N);const ivec2 e=ivec2(1,0);vec3 x=get(MID,c+e.xyy,N).xyz-get(MID,c-e.xyy,N).xyz,y=get(MID,c+e.yxy,N).xyz-get(MID,c-e.yxy,N).xyz,z=get(MID,c+e.yyx,N).xyz-get(MID,c-e.yyx,N).xyz;vec3 w=vec3(y.z-z.y,z.x-x.z,x.y-y.x)*.5;o=vec4(w,length(w));}`;
/** Everything that pushes the air, in the middle of each cube. */
const PUSH = `uniform sampler2D MID,D,CU;uniform Grid N,M;uniform float UP,SWIRL,SHRED,LIFT,WEIGHT,DRAG;${BODY}${LIST('EM', MOST_EMITTERS, ROWS + 2)}${LIST('FO', MOST_FORCES, 3)}out vec4 o;
/** How the air goes in a tornado, r from its foot: round a core that widens as it climbs and sways, in along the ground, and up in the middle. */
vec3 whirlwind(vec3 r,float spin,float wide,float rise,float sway,vec2 tilt){float y=max(r.y,0.),k=y/SZ.y,t=TI*.7;vec2 lean=vec2(sin(y*1.1/wide*.3-t*1.3)+.5*sin(y*.7/wide*.3+t*2.1),cos(y*.9/wide*.3-t)+.5*sin(y*1.3/wide*.3-t*1.7))*sway*wide*.55*min(1.,k*2.)+tilt*SZ.y*.5*k*(.5+.5*k);vec2 q=r.xz-lean;float R=wide*(.42+.9*k*k+.25*k),slope=wide*(1.8*k+.25)/SZ.y,d=length(q)+1e-4,e=d/R;vec2 n=q/d;
  float round_=spin*1.4/e*(1.-exp(-1.25*e*e)),up=spin*rise*exp(-e*e*.45)*smoothstep(0.,.05,k+.01),in_=-spin*.45*e*exp(-e*.6)*exp(-k*14.)+up*slope*min(e,1.4);vec2 go=tilt*(.25+.5*k)*up;return vec3(-n.y*round_+n.x*in_+go.x,up,n.x*round_+n.y*in_+go.y);}
vec3 storm(vec3 p,int s){return vec3(noise(p,s),noise(p+vec3(31.4,0.,0.),s+3),noise(p+vec3(0.,17.7,0.),s+5));}
void main(){ivec3 c=cell(N);vec3 p=vec3(c)+.5,x=p*H-vec3(SZ.x*.5,0.,SZ.z*.5),v=get(MID,c,N).xyz*H,f=vec3(0.);vec4 d=tri(D,p*UP,M);
  f.y+=LIFT*d.y-WEIGHT*d.x;f-=v*DRAG;float here=clamp(d.x*2.+d.y*3.+d.w*3.,0.,1.);
  if(SWIRL>0.){const ivec2 e=ivec2(1,0);vec3 n=vec3(get(CU,c+e.xyy,N).w-get(CU,c-e.xyy,N).w,get(CU,c+e.yxy,N).w-get(CU,c-e.yxy,N).w,get(CU,c+e.yyx,N).w-get(CU,c-e.yyx,N).w);f+=SWIRL*H*cross(n/(length(n)+1e-4),get(CU,c,N).xyz)*min(here*4.,1.);}
  if(SHRED>0.){float hot=clamp(d.w*1.5+d.y*(1.5-d.y)*1.2,0.,1.);if(hot>.01)f+=SHRED*hot*storm(x*(5./max(SZ.y,.01))*3.+vec3(0.,-TI*2.6,0.),SEED+11);}
  for(int i=0;i<EMN;i++){vec4 e=EM[i*${ROWS + 2}+${ROWS + 1}];float on=EM[i*${ROWS + 2}+${ROWS}].w;if(on<=0.||dot(e.xyz,e.xyz)==0.)continue;${SHAPE_OF('EM', 'i', ROWS + 2)}f+=body(s,x)*on*(e.xyz-v)*14.;}
  for(int i=0;i<FON;i++){vec4 a=FO[i*3],b=FO[i*3+1],g=FO[i*3+2];int k=int(a.w);vec3 r=x-a.xyz;float far=length(r),w=b.w>0.?smoothstep(b.w,0.,far):1.;
    if(k==0)f+=(b.xyz*g.x-v)*2.*w*(b.w>0.?1.:max(here,.25));else if(k==1)f+=r/(far+1e-3)*g.x*w;
    else if(k==2){vec3 n=normalize(b.xyz+1e-6),q=r-n*dot(r,n);float l=length(q);w=b.w>0.?smoothstep(b.w,0.,l):1.;f+=(cross(n,q/(l+1e-3))*g.x-q/(l+1e-3)*abs(g.x)*.35)*w;}
    else if(k==3)f+=storm(x*g.y+vec3(0.,-TI*g.z,TI*g.z*.3),SEED+23+i)*g.x*w*max(here,.05);else if(k==4)f-=v*g.x*w;else if(k==6)f+=b.xyz*(g.x-dot(v,b.xyz))*g.y;else f+=(whirlwind(x-a.xyz,g.x,max(b.w,.02),g.y,g.z,b.xz)-v)*8.;}
  o=vec4(f,0.);}`;
/** Puts the push on the sides of the cubes, and stops the air at walls and things. */
const APPLY = `uniform sampler2D V,F;uniform Grid N;uniform float DT,H;uniform vec3 LO;${SOLIDS}out vec4 o;void main(){ivec3 c=cell(N);vec3 v=get(V,c,N).xyz,a=get(F,c,N).xyz;for(int i=0;i<3;i++){ivec3 e=ivec3(0);e[i]=1;v[i]+=.5*(a[i]+get(F,c-e,N)[i])*DT;if(c[i]==0)v[i]*=LO[i];
#ifdef SOLID
  vec4 s=get(SO,c,N),t=get(SO,c-e,N);if(s.a>.5||t.a>.5)v[i]=s.a>.5?s[i]:t[i];
#endif
  }o=vec4(clamp(v,-H*8./DT,H*8./DT),0.);}`;
/** How much air piles up in each cube: this is what the pressure has to undo. Burning wants some of it. */
const PILE = `uniform sampler2D V,D;uniform Grid N,M;uniform float UP,DT,GAS;uniform vec4 B1;uniform vec3 HI;${BURNS}${BODY}${LIST('EM', MOST_EMITTERS, ROWS + 2)}${SOLIDS}uniform sampler2D P;out vec4 o;void main(){ivec3 c=cell(N);vec3 a=get(V,c,N).xyz;float s=0.;for(int i=0;i<3;i++){ivec3 e=c;e[i]++;s+=(e[i]==N.n[i]?a[i]*HI[i]:get(V,e,N)[i])-a[i];}
  vec4 d=tri(D,(vec3(c)+.5)*UP,M);float b=burns(d.y,d.z)/DT;s-=GAS*b*H;vec3 x=(vec3(c)+.5)*H-vec3(SZ.x*.5,0.,SZ.z*.5);
  for(int i=0;i<EMN;i++){float w=EM[i*${ROWS + 2}+${ROWS + 1}].w*EM[i*${ROWS + 2}+${ROWS}].w;if(w==0.)continue;${SHAPE_OF('EM', 'i', ROWS + 2)}s-=w*body(s,x)*H;}
  if(shut(c,N))s=0.;o=vec4(get(P,c,N).x*.9,s,0.,0.);}`.replace('s-=w*body(s,x)*H', 'pile-=w*body(s,x)*H').replace('float s=0.;for', 'float pile=0.;for').replace('s+=(e[i]', 'pile+=(e[i]').replace('s-=GAS*b*H', 'pile-=GAS*b*H').replace('if(shut(c,N))s=0.;', 'if(shut(c,N))pile=0.;').replace('.x*.9,s,', '.x*.9,pile,');
/** The six cubes next to one. Behind an open side the pressure is none, behind a wall it is the same as here. */
const NEXT = `uniform vec3 LO,HI;${SOLIDS}
void next(sampler2D P,ivec3 c,Grid N,out float s,out float d){s=0.;d=0.;for(int i=0;i<3;i++){ivec3 e=ivec3(0);e[i]=1;if(c[i]==0)d+=2.*LO[i];else if(!shut(c-e,N)){s+=get(P,c-e,N).x;d+=1.;}if(c[i]==N.n[i]-1)d+=2.*HI[i];else if(!shut(c+e,N)){s+=get(P,c+e,N).x;d+=1.;}}}`;
const SMOOTH = `uniform sampler2D P;uniform Grid N;uniform int ODD;${NEXT}out vec4 o;void main(){ivec3 c=cell(N);o=get(P,c,N);if(((c.x+c.y+c.z)&1)!=ODD||shut(c,N))return;float s,d;next(P,c,N,s,d);if(d>0.)o.x=(s-o.y)/d;}`;
/** Two of these at once: first the cubes of one colour of a chessboard, then the others. A phone needs longer to begin a pass than to work out a small box. */
const BOTH = `uniform sampler2D P;uniform Grid N;${NEXT}out vec4 o;float now(ivec3 c){vec2 v=get(P,c,N).xy;float s,d;next(P,c,N,s,d);return d>0.?(s-v.y)/d:v.x;}void main(){ivec3 c=cell(N);o=get(P,c,N);if(shut(c,N))return;if(((c.x+c.y+c.z)&1)==0){o.x=now(c);return;}
  float s=0.,d=0.;for(int i=0;i<3;i++){ivec3 e=ivec3(0);e[i]=1;if(c[i]==0)d+=2.*LO[i];else if(!shut(c-e,N)){s+=now(c-e);d+=1.;}if(c[i]==N.n[i]-1)d+=2.*HI[i];else if(!shut(c+e,N)){s+=now(c+e);d+=1.;}}if(d>0.)o.x=(s-o.y)/d;}`;
/** The coarsest box is so small that its answer is worked out beforehand, for every cube against every other. One pass then gives exactly what many rounds would come near to. */
const WHOLE = `uniform sampler2D P,G;uniform Grid N;out vec4 o;void main(){ivec3 c=cell(N);float s=0.;int me=c.x+N.n.x*(c.y+N.n.y*c.z),all=N.n.x*N.n.y*N.n.z;vec4 g=vec4(0.);ivec3 q=ivec3(0);for(int i=0;i<all;i++){if((i&3)==0)g=texelFetch(G,ivec2(i>>2,me),0);s-=g[i&3]*get(P,q,N).y;if(++q.x==N.n.x){q.x=0;if(++q.y==N.n.y){q.y=0;q.z++;}}}o=vec4(s,get(P,c,N).y,0.,0.);}`, FEW = 256;
function answer([X, Y, Z]: V3, LO: number[], HI: number[]): Float32Array {
  const n = X * Y * Z, a = new Float64Array(n * n), size = [X, Y, Z], step = [1, X, X * Y]; let open = false;
  for (let i = 0; i < n; i++) { const at = [i % X, Math.floor(i / X) % Y, Math.floor(i / X / Y)]; for (let k = 0; k < 3; k++) for (const [edge, side, j] of [[at[k] === 0, LO[k], i - step[k]], [at[k] === size[k] - 1, HI[k], i + step[k]]] as const) { if (edge) { a[i * n + i] += 2 * side; if (side) open = true; } else { a[i * n + i] += 1; a[i * n + j] -= 1; } } }
  // With walls all around only differences count, so the average is set to nothing.
  if (!open) for (let i = 0; i < n * n; i++) a[i] += 1 / n;
  // Turned around in place, which needs no search for the largest one in a set like this.
  for (let p = 0; p < n; p++) { const d = 1 / a[p * n + p]; a[p * n + p] = 1; for (let j = 0; j < n; j++) a[p * n + j] *= d; for (let i = 0; i < n; i++) { if (i === p) continue; const f = a[i * n + p]; if (!f) continue; a[i * n + p] = 0; for (let j = 0; j < n; j++) a[i * n + j] -= f * a[p * n + j]; } }
  const wide = Math.ceil(n / 4) * 4, out = new Float32Array(wide * n); for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) out[i * wide + j] = a[i * n + j]; return out;
}
/** What is still wrong on the finer box is the task for the coarser one. */
const LESS = `uniform sampler2D P;uniform Grid N,C;${NEXT}out vec4 o;void main(){ivec3 c=cell(C)*2;float r=0.;for(int i=0;i<8;i++){ivec3 q=c+ivec3(i&1,(i>>1)&1,i>>2);if(shut(q,N))continue;float s,d;next(P,q,N,s,d);vec2 v=get(P,q,N).xy;r+=v.y-(s-v.x*d);}o=vec4(0.,r*.5,0.,0.);}`;
const MORE = `uniform sampler2D P,Q;uniform Grid N,C;${SOLIDS}uniform vec3 LO,HI;out vec4 o;void main(){ivec3 c=cell(N),b=c>>1,e=(c&1)*2-1;o=get(P,c,N);if(shut(c,N))return;float s=0.;for(int i=0;i<8;i++){ivec3 t=ivec3(i&1,(i>>1)&1,i>>2),q=b+t*e;vec3 w=mix(vec3(.75),vec3(.25),vec3(t));float k=w.x*w.y*w.z;for(int j=0;j<3;j++){if(q[j]<0)k*=1.-2.*LO[j];if(q[j]>=C.n[j])k*=1.-2.*HI[j];}s+=k*get(Q,q,C).x;}o.x+=s*1.08;}`;
const COARSE = 'uniform sampler2D SO;uniform Grid N,C;out vec4 o;void main(){ivec3 c=cell(C)*2;vec4 s=vec4(0.);for(int i=0;i<8;i++)s+=get(SO,c+ivec3(i&1,(i>>1)&1,i>>2),N);o=vec4(0.,0.,0.,s.a>4.5?1.:0.);}';
/** Takes the pressure out of the flow. */
const FREE = `uniform sampler2D V,P;uniform Grid N;uniform vec3 LO;${SOLIDS}out vec4 o;void main(){ivec3 c=cell(N);vec3 v=get(V,c,N).xyz;float p=get(P,c,N).x;bool in_=shut(c,N);for(int i=0;i<3;i++){ivec3 e=ivec3(0);e[i]=1;if(c[i]==0)v[i]=LO[i]>0.?v[i]-2.*p:0.;else if(!in_&&!shut(c-e,N))v[i]-=p-get(P,c-e,N).x;}o=vec4(v,0.);}`;
const THINGS = `uniform Grid N;${BODY}${LIST('SD', MOST_SOLIDS, ROWS + 1)}out vec4 o;void main(){vec3 x=(vec3(cell(N))+.5)*H-vec3(SZ.x*.5,0.,SZ.z*.5);o=vec4(0.);for(int i=0;i<SDN;i++){${SHAPE_OF('SD', 'i', ROWS + 1)}if(body(s,x)>=.5)o=vec4(SD[i*${ROWS + 1}+${ROWS}].xyz,1.);}}`;
/** What is left over after solving, for tests. */
export const LEFT = `uniform sampler2D V;uniform Grid N;uniform vec3 HI;${SOLIDS}out vec4 o;void main(){ivec3 c=cell(N);vec3 a=get(V,c,N).xyz;float s=0.;for(int i=0;i<3;i++){ivec3 e=c;e[i]++;s+=(e[i]==N.n[i]?a[i]*HI[i]:get(V,e,N)[i])-a[i];}o=vec4(shut(c,N)?0.:s,0.,0.,1.);}`;

const rows = (s: Shape): number[] => { const r = turned(s.turn); return [SHAPE_KINDS.indexOf(s.kind), s.soft, s.rough, s.grain, ...s.pos, s.pace, ...r[0], 0, ...r[1], 0, ...r[2], 0, ...s.size, 0]; };
const list = (most: number, each: number, l: number[][]) => { const d = new Float32Array(most * each * 4); l.slice(0, most).forEach((x, i) => d.set(x, i * each * 4)); return d; };
/** Cubes in the air, for a box and how fine it is. Always a multiple of 8, so the coarser boxes fit. */
export const cubesOf = (b: Box): V3 => { const long = Math.max(...b.size), eight = (x: number) => Math.max(16, Math.round((x / long) * b.detail / 8) * 8); return b.size.map(eight) as V3; };

type Level = { g: Grid; p: Pair; solid?: Tex };
/** Where a fire was at one step. */
export interface State { l: Tex[]; sparks: { id: string; cap: number; glow: Glow; counts: number[]; l: Tex[] }[]; steps: number; time: number; full: boolean }
export class Solver {
  readonly n: Grid; readonly m: Grid; readonly h: number; readonly size: V3; private v: Pair; private d: Pair; private carried: Tex; private mid: Tex; private f: Tex; private curl: Tex; private levels: Level[] = []; private blank: Tex; private whirls: Tex; /** Blocks of four fine cubes, which of them have smoke, and which can have some after a step. */ readonly k: Grid; readonly busy: Tex; private soon: Tex; private wg = gridOf([CURLS + 1, CURLS + 1, CURLS + 1]); /** Sparks by the node they come from. */ readonly sparks = new Map<string, { its: Particles; glow: Swarm['glow'] }>(); /** Whether there has been anything in the box. */ private full = false; /** Steps made since the start. */ steps = 0; time = 0;
  constructor(readonly card: Card, readonly box: Box) {
    const n = cubesOf(box); this.n = gridOf(n); this.m = gridOf(n.map((x) => x * box.fine) as V3); this.h = Math.max(...box.size) / Math.max(...n); this.size = n.map((x) => x * this.h) as V3;
    const { w, h } = this.n, m = this.m; this.v = card.pair(w, h); this.d = card.pair(m.w, m.h); this.carried = card.tex(m.w, m.h); this.mid = card.tex(w, h); this.f = card.tex(w, h); this.curl = card.tex(w, h); this.blank = card.tex(1, 1); this.k = gridOf(m.n.map((x) => x / BLOCK) as V3); this.busy = card.tex(this.k.w, this.k.h, 'rgba16', false); this.soon = card.tex(this.k.w, this.k.h, 'rgba16', false); this.whirls = card.tex(this.wg.w, this.wg.h); card.run(WHIRLS, [this.whirls], { N: this.wg });
    for (let g = this.n; ; g = gridOf(g.n.map((x) => x / 2) as V3)) { this.levels.push({ g, p: card.pair(g.w, g.h, 'rg32') }); if (g.n.some((x) => x % 2 || x <= 4)) break; }
  }
  /** Smoke, heat, fuel and flame in each fine cube. */
  get smoke() { return this.d.a; } /** How fast the air is in the middle of each cube, in cubes a second. */ get air() { return this.mid; } get flow() { return this.v.a; }
  /** Bytes it takes up on the graphics card. */
  get bytes() { return (this.n.w * this.n.h * 5 + this.m.w * this.m.h * 3) * 8 + this.levels.reduce((a, l) => a + l.g.w * l.g.h * 16, 0); }
  /** Counts how often it began anew, so that nobody takes step 30 of now for step 30 of before a change. */ life = 0;
  reset() { this.life++; this.card.clear(this.busy, this.curl, this.mid, this.v.a, this.v.b, this.d.a, this.d.b, ...this.levels.flatMap((l) => [l.p.a, l.p.b])); this.steps = 0; this.time = 0; this.full = false; this.sparks.forEach((x) => x.its.reset()); }
  private get keeps() { return [this.busy, this.curl, this.mid, this.v.a, this.d.a, ...this.levels.map((l) => l.p.a)]; }
  /** Bytes of one state on the graphics card. */ get weight() { return [...this.keeps, ...[...this.sparks.values()].flatMap((x) => x.its.keeps)].reduce((a, x) => a + x.w * x.h * (x.form === 'rgba32' ? 16 : 8), 0); }
  /** Everything that the next step depends on, so that it can go on from here later as if nothing had been in between. */
  save(): State { const sparks = [...this.sparks].map(([id, x]) => ({ id, cap: x.its.cap, glow: x.glow, counts: x.its.counts, l: this.card.twins(x.its.keeps).l })); return { l: this.card.twins(this.keeps).l, sparks, steps: this.steps, time: this.time, full: this.full }; }
  load(s: State) { this.life++; s.l.forEach((x, i) => this.card.copy(x, this.keeps[i])); this.steps = s.steps; this.time = s.time; this.full = s.full; for (const [id, x] of [...this.sparks]) if (s.sparks.find((y) => y.id === id)?.cap !== x.its.cap) { x.its.drop(); this.sparks.delete(id); } for (const y of s.sparks) { let x = this.sparks.get(y.id); if (!x) this.sparks.set(y.id, (x = { its: new Particles(this.card, y.cap), glow: y.glow })); x.its.counts = y.counts; y.l.forEach((t, i) => this.card.copy(t, x!.its.keeps[i])); } }
  free(s: State) { this.card.free(...s.l, ...s.sparks.flatMap((x) => x.l)); }
  drop() { this.sparks.forEach((x) => x.its.drop()); this.sparks.clear(); this.card.free(this.v, this.d, this.carried, this.mid, this.f, this.curl, this.blank, this.whirls, this.busy, this.soon, this.last?.g, ...this.levels.flatMap((l) => [l.p, l.solid])); }

  /** Counts how often it began anew, so that nobody takes step 30 of now for step 30 of before a change. */ begun = 0;
  step(s: Scene, dt: number) {
    if (!this.steps) this.begun++; const c = this.card, { n, m, h } = this, ph = s.physics, b = s.box, fly = () => { this.fly(s, dt); this.steps++; this.time += dt; };
    // Sparks alone need no work on the air, and neither does a fire that has not started.
    this.full ||= s.emitters.some((e) => e.on > 0) || s.forces.length > 0; if (!this.full) { fly(); return; }
    const on = Number, LO = [on(!b.sides), on(!b.floor), on(!b.sides)], HI = [on(!b.sides), on(!b.top), on(!b.sides)], UP = b.fine, solid = s.solids.length > 0, D = solid ? '#define SOLID\n' : '';
    const base = { N: n, M: m, H: h, DT: dt, UP, SZ: this.size, TI: this.time, SEED: { i: Math.round(s.seed) }, PIC: s.picture ?? this.blank, LO, HI }, use = (...k: (keyof typeof base)[]) => Object.fromEntries(k.map((x) => [x, base[x]])) as Record<string, Val>;
    const EM = { EM: list(MOST_EMITTERS, ROWS + 2, s.emitters.map((e) => [...rows(e.shape), e.smoke, e.fuel, e.heat, e.on, ...e.push, e.blast])), EMN: { i: Math.min(MOST_EMITTERS, s.emitters.length) } }, body = use('SZ', 'TI', 'H', 'SEED', 'PIC'), WH = { WH: this.whirls, WG: this.wg, CU: this.curl, CURLS: ph.curls }, B1 = [ph.burn, ph.ignite, ph.warm, ph.soot], B2 = [ph.cool, Math.exp(-ph.fade * dt), Math.max(0.01, ph.life), 1 - Math.exp(-30 * ph.melt * dt)];
    if (solid) this.things(s, body); const so: Record<string, Val> = solid ? { SO: this.levels[0].solid! } : {};
    const box = s.emitters.slice(0, MOST_EMITTERS).map((e) => this.reach(e.shape)), all = (k: 0 | 1) => { const d = new Float32Array(MOST_EMITTERS * 4); box.forEach((q, i) => d.set(q[k], i * 4)); return d; };
    c.run(SOON, [this.soon], { ...use('N', 'UP', 'DT'), MID: this.mid, K: this.k, BU: this.busy, CU: this.curl, CURLS: ph.curls, EA: all(0), EB: all(1), EMN: EM.EMN });
    c.run(CARRY, [this.carried], { ON: this.soon, K: this.k, ...use('N', 'M', 'UP', 'DT', 'TI', 'H'), ...WH, MID: this.mid, D: this.d.a });
    c.turn(D + BURN, this.d, 'D', { ...body, ON: this.soon, K: this.k, ...WH, ...use('N', 'M', 'UP', 'DT', 'LO', 'HI'), ...EM, ...so, MID: this.mid, A: this.carried, SHARP: ph.sharp, B1, B2, EA: all(0), EB: all(1) });
    c.turn(FLOW, this.v, 'V', { ...use('N', 'DT'), MID: this.mid });
    c.run(MIDDLE, [this.mid], { ...use('N', 'H', 'HI'), V: this.v.a }); if (ph.swirl > 0 || ph.curls > 0) c.run(CURL, [this.curl], { N: n, MID: this.mid });
    c.run(PUSH, [this.f], { ...body, ...use('N', 'M', 'UP'), ...EM, MID: this.mid, D: this.d.a, CU: this.curl, SWIRL: ph.swirl, SHRED: ph.shred, LIFT: ph.lift, WEIGHT: ph.weight, DRAG: ph.drag, FO: list(MOST_FORCES, 3, s.forces.map((f) => [...f.pos, FORCE_KINDS.indexOf(f.kind), ...f.dir, f.radius, f.power, f.grain, f.pace, 0])), FON: { i: Math.min(MOST_FORCES, s.forces.length) } });
    c.turn(D + APPLY, this.v, 'V', { ...use('N', 'DT', 'H', 'LO'), ...so, F: this.f });
    const top = this.levels[0]; c.turn(D + PILE, top.p, 'P', { ...body, ...use('N', 'M', 'UP', 'DT', 'HI'), ...EM, ...so, V: this.v.a, D: this.d.a, GAS: ph.gas, B1 });
    for (let i = 0; i < Math.max(1, Math.round(ph.rounds)); i++) this.round(0, D, LO, HI);
    c.turn(D + FREE, this.v, 'V', { ...use('N', 'LO'), ...so, P: top.p.a });
    c.run(MIDDLE, [this.mid], { ...use('N', 'H', 'HI'), V: this.v.a }); c.run(BUSY, [this.busy], { M: m, K: this.k, D: this.d.a }); fly();
  }
  /** The part of the box that a shape can reach, in fine cubes: its lowest and its highest corner. */
  private reach(s: Shape): [number[], number[]] {
    const e = s.size.map((x) => Math.max(x, 1e-3)), ring = s.kind === 'ring' ? e[1] : 0, low = Math.min(...e), over = (Math.max(s.soft, this.h * 0.75) * 0.5 + 1.2 * Math.abs(s.rough) * low) * (s.kind === 'ball' ? Math.max(...e) / low : 1) + this.h * 0.5, r = turned(s.turn), q = this.h / this.box.fine, half = [0, 1, 2].map((i) => e.reduce((a, x, j) => a + Math.abs(r[j][i]) * (x + ring + over), 0)), mid = [s.pos[0] + this.size[0] / 2, s.pos[1], s.pos[2] + this.size[2] / 2];
    return [mid.map((x, i) => (x - half[i]) / q), mid.map((x, i) => (x + half[i]) / q)];
  }
  private fly(s: Scene, dt: number) {
    for (const [id, x] of this.sparks) if (!s.sparks.some((w) => w.id === id)) { x.its.drop(); this.sparks.delete(id); }
    s.sparks.forEach((w, i) => { let x = this.sparks.get(w.id); if (!x || (x.its.cap < Particles.room(w) * 0.7 && !this.steps)) { x?.its.drop(); this.sparks.set(w.id, (x = { its: new Particles(this.card, Particles.room(w)), glow: w.glow })); } x.glow = w.glow; x.its.step(w, { MID: this.mid, N: this.n, D: this.d.a, M: this.m, H: this.h, SZ: this.size, PIC: s.picture ?? this.blank, floor: s.box.floor }, dt, Math.round(s.seed) + i * 101); });
  }
  private things(s: Scene, body: Record<string, Val>) {
    const c = this.card; this.levels.forEach((l, i) => { l.solid ??= c.tex(l.g.w, l.g.h, 'rgba16', false); if (!i) c.run(THINGS, [l.solid], { ...body, N: l.g, SD: list(MOST_SOLIDS, ROWS + 1, s.solids.map((x) => [...rows(x.shape), ...x.vel, 0])), SDN: { i: Math.min(MOST_SOLIDS, s.solids.length) } }); else { const up = this.levels[i - 1]; c.run(COARSE, [l.solid], { SO: up.solid!, N: up.g, C: l.g }); } });
  }
  private last?: { open: string; g: Tex };
  /** Once down to the coarsest box and up again. */
  private round(i: number, D: string, LO: number[], HI: number[]) {
    const c = this.card, l = this.levels[i], so: Record<string, Val> = l.solid && D ? { SO: l.solid } : {}, small = l.g.w * l.g.h < 2e5, smooth = (k: number) => { for (let j = 0; j < (small ? k : k * 2); j++) c.turn(D + (small ? BOTH : SMOOTH), l.p, 'P', { ...so, N: l.g, LO, HI, ODD: { i: j & 1 } }); }, low = this.levels[i + 1];
    if (!low) { const many = l.g.n[0] * l.g.n[1] * l.g.n[2], open = [...LO, ...HI].join(); if (D || many > FEW) { smooth(5); return; } if (this.last?.open !== open) { c.free(this.last?.g); this.last = { open, g: c.table(Math.ceil(many / 4), many, answer(l.g.n, LO, HI)) }; } c.turn(WHOLE, l.p, 'P', { G: this.last.g, N: l.g }); return; } smooth(i ? 2 : 1);
    c.run(D + LESS, [low.p.a], { ...so, P: l.p.a, N: l.g, C: low.g, LO, HI }); this.round(i + 1, D, LO, HI);
    c.turn(D + MORE, l.p, 'P', { ...so, Q: low.p.a, N: l.g, C: low.g, LO, HI }); smooth(i ? 2 : 1);
  }
  /** The most and the average that still piles up, for tests. */
  left(s: Scene): Record<string, Val> { return { V: this.v.a, N: this.n, HI: [Number(!s.box.sides), Number(!s.box.top), Number(!s.box.sides)], ...(this.levels[0].solid && s.solids.length ? { SO: this.levels[0].solid } : {}) }; }
}
