import { Card, gridOf, type Grid, type Pair, type Tex, type V3, type Val } from '../fire/grid';
import type { Shot } from '../fire/fires';
import { turned } from '../fire/look';
import { Foam, type Froth } from './foam';
import { FORCE_KINDS, SHAPE_KINDS, type Force, type Shape } from '../fire/solver';
import type { Moment } from '../keep/shelf';

/** Water in a box. The water itself is particles, which never lose any of it and can fly apart into drops. In each step they hand their speed to a
 *  grid, the grid takes out every bit of flow that would squeeze the water together, and the particles take the change back. That is the PIC/FLIP
 *  method (Zhu and Bridson, 2005), the one film tools use for water. The squeezing is solved on finer and coarser boxes in turn, as for fire, but here the boxes follow
 *  the shape of the water: a coarse cube is worth exactly the fine ones in it that hold water (multigrid by joining cubes).
 *  WebGL2 has no way for a particle to write into a grid, so particles are drawn into it as points of three by three cubes that add up.
 *
 *  Metres and seconds outside. Inside a place counts in cubes, with one row of cubes around the box as its walls: the floor is at y = 1. */
/** Lets a pass write to a part of its result by number. WebGL wants such numbers to be known beforehand, so it works on copies, which are handed on at the end. */
const byName = (code: string) => { const l: string[] = []; return code.replace(/((?:layout\(location=\d\) )?out vec4 )(\w+);/g, (_, a: string, n: string) => { l.push(n); return `${a}${n}_;vec4 ${n};`; }).replace('void main(){', 'void work_(){') + `void main(){work_();${l.map((n) => `${n}_=${n};`).join('')}}`; };
export interface Source { shape: Shape; /** A wave does not bring water, it pushes what is there back and forth, as a paddle would. */ kind: 'fill' | 'flow' | 'wave' | 'pool'; /** Metres a second: how the water sets off, how it flows out, or how fast it is pushed at the most. */ push: V3; /** Seconds from wave to wave. */ beat?: number; /** Whether it works in this step. A fill does so once. */ on: boolean; /** How much of its water comes out, 1 is a full stream. */ much: number; /** How much air is mixed into it, 0 to 1. A tap at home gives nearly 1: white, rough water that falls apart. */ air?: number; /** How unsteady a stream leaves its mouth, 0 to 1. The swirls are small there and pull its surface into waves on the way. */ wild?: number; /** Seconds in which a fill comes loose, from its lower edge up. Until then it stands still. */ melt?: number }
export interface Block { /** Stays the same while it moves, so its speed is known. */ id: string; shape: Shape }
export interface Drain { shape: Shape }
export interface Tank { size: V3; /** Cubes along the longest side. */ detail: number; /** How much its floor rises from left to right, in degrees, as a beach does. */ slope?: number; floor: boolean; sides: boolean; top: boolean; /** The most particles there can be, and flakes of foam. */ most: number; flakes?: number }
export interface Flow { /** How fast its time goes. Slow time makes a small box stand for a big one. */ pace?: number; /** Metres a second every second, downwards. */ gravity: number; /** 1 keeps all splashes, 0 is calm and thick. */ lively: number; /** How thick it is, in square metres a second. Honey is about 0.01, but in a big box it needs more to look like it. */ thick: number; /** How much the surface pulls itself together, in cubic metres a second squared: 0.000072 for water, half of that for honey. */ tension: number; /** The angle at which it meets a wall, in degrees: small when it spreads out on it, over 90 when it draws itself into beads. */ angle?: number; drag: number; rounds: number }
export interface Pool { tank: Tank; flow: Flow; sources: Source[]; forces: Force[]; blocks: Block[]; drains: Drain[]; /** White water, if there is any. */ froth?: Froth; seed: number; /** What a shape is made of: how much is in it, in its alpha. */ picture?: Tex; /** The same picture as points, for whoever cannot use a texture. */ shot?: Shot; /** The share of that picture that is filled. */ filled?: number }

export const MOST_BLOCKS = 4, MOST_FORCES = 6, MOST_DRAINS = 2, MOST_WAVES = 2, EACH = 8;
const ROWS = 6;

/** How far a place is from the outside of a shape, in metres. Below 0 it is inside. */
const BODY = `uniform vec3 SZ;uniform float TI,H;uniform int SEED;uniform sampler2D PIC;
vec3 world(vec3 p){return (p-1.)*H-vec3(SZ.x*.5,0.,SZ.z*.5);}
float body(vec4 s[${ROWS}],vec3 x){vec3 d=x-s[1].xyz,q=vec3(dot(d,s[2].xyz),dot(d,s[3].xyz),dot(d,s[4].xyz)),r=max(s[5].xyz,vec3(1e-3));int k=int(s[0].x);float e,m=min(r.x,min(r.y,r.z));
  if(k==0){vec3 a=q/r;float l=length(a);e=l<1e-3?-m:l*(l-1.)/length(a/r);}else if(k==1){vec3 a=abs(q)-r;e=length(max(a,0.))+min(max(a.x,max(a.y,a.z)),0.);}
  else if(k==2){vec2 a=vec2((length(q.xz/r.xz)-1.)*min(r.x,r.z),abs(q.y)-r.y);e=length(max(a,0.))+min(max(a.x,a.y),0.);}
  else if(k==3){vec2 a=vec2((length(q.xz/r.xz)-1.)*min(r.x,r.z),q.y);e=length(a)-r.y;}
  else if(k==4){float t=clamp(.5-q.y/(2.*r.y),0.,1.),w=min(r.x,r.z);vec2 a=vec2((length(q.xz/r.xz)-t)*w*2.*r.y/length(vec2(w,2.*r.y)),abs(q.y)-r.y);e=length(max(a,0.))+min(max(a.x,a.y),0.);}
  else{vec2 c=q.xy/r.xy*.5+.5;float a=min(c.x,c.y)<0.||max(c.x,c.y)>1.?0.:textureLod(PIC,c,0.).a;vec2 b=vec2((.5-a)*max(s[0].y*2.,H*2.)+(a<.02?H*4.:0.),abs(q.z)-r.z);e=length(max(b,0.))+min(max(b.x,b.y),0.);}
  return e;}`;
/** Swirls that ride along with a stream, about as big as it is thick. Up to a sixth of its speed, as in a pipe with a rough mouth. */
const SWIRL = 'vec3 swirl(vec3 p,vec3 go,float r,float m){vec3 q=(p-go*TI)/max(r,1.);return length(go)*.16*m*(vec3(noise(q*1.3,61),noise(q*1.3,62),noise(q*1.3,63))+.6*vec3(noise(q*2.7,64),noise(q*2.7,65),noise(q*2.7,66)));}';
const LIST = (name: string, most: number, rows: number) => `uniform vec4 ${name}[${most * rows}];uniform int ${name}N;`;
const SHAPE_OF = (name: string, i: string, rows: number) => `vec4 s[${ROWS}];for(int k=0;k<${ROWS};k++)s[k]=${name}[${i}*${rows}+k];`;

/** Walls and solid things. Each side of a cube has a number for how open it is, so slopes and balls are smooth and not made of steps. `W`: how open the three lower sides are, and how
 *  far the middle is from a solid, in cubes. `S`: how fast that solid moves, in cubes a second. A cube at the rim is a wall, or a hole that water leaves through. */
const WALLS = `uniform sampler2D W;uniform Grid N;uniform vec3 LO,HI;
bool rim(ivec3 c){return any(equal(c,ivec3(0)))||any(equal(c,N.n-1));}
bool wall(ivec3 c){return any(lessThan(vec3(c),LO))||any(greaterThan(vec3(c),vec3(N.n-1)-HI));}`;
const THINGS = byName(`uniform Grid N;uniform vec3 LO,HI;${BODY}${LIST('BL', MOST_BLOCKS, ROWS + 1)}layout(location=0) out vec4 o;layout(location=1) out vec4 v;
bool wall(ivec3 c){return any(lessThan(vec3(c),LO))||any(greaterThan(vec3(c),vec3(N.n-1)-HI));}
vec4 near(vec3 p){vec4 r=vec4(0.,0.,0.,1e3);vec3 x=world(p);for(int i=0;i<BLN;i++){${SHAPE_OF('BL', 'i', ROWS + 1)}float e=body(s,x)/H;if(e<r.w)r=vec4(BL[i*${ROWS + 1}+${ROWS}].xyz,e);}return r;}
void main(){ivec3 c=cell(N);vec3 p=vec3(c);vec4 m=near(p+.5);o=vec4(1.,1.,1.,m.w);v=vec4(m.xyz,0.);for(int i=0;i<3;i++){ivec3 e=ivec3(0);e[i]=1;if(wall(c)||wall(c-e)){o[i]=0.;continue;}vec3 f=vec3(.5);f[i]=0.;if(m.w<3.)o[i]=clamp(near(p+f).w+.5,0.,1.);if(o[i]<.02)o[i]=0.;}}`);

/** One point for each particle and each of three layers. It covers three by three cubes around the one it is in. */
const DROP = `uniform sampler2D P,V,DE;uniform Grid N,C;uniform int SIDE;flat out vec3 r;flat out vec4 vel;flat out ivec3 b;
void main(){int i=gl_VertexID/3,k=gl_VertexID-i*3-1;ivec2 f=ivec2(i%SIDE,i/SIDE);vec4 p=texelFetch(P,f,0);gl_PointSize=3.;gl_Position=vec4(9.,9.,9.,1.);r=vec3(0.);vel=vec4(0.);b=ivec3(0);if(p.w<0.||get(DE,ivec3(p.xyz)>>1,C).x>2.5)return;
  ivec3 c=ivec3(floor(p.xyz)),l=c+ivec3(0,0,k);if(l.z<0||l.z>=N.n.z||any(lessThan(c.xy,ivec2(1)))||any(greaterThan(c.xy,N.n.xy-2)))return;ivec2 q=at(l,N);r=p.xyz-vec3(c);vel=texelFetch(V,f,0);b=ivec3(q,k);gl_Position=vec4((vec2(q)+.5)/vec2(N.n.xy*N.t)*2.-1.,0.,1.);}`;
/** Speeds belong to the sides of the cubes, how full it is to their middle. The last number counts the particles in a cube, and what it has behind the point is their air, a thirty-second for a full one. */
const LAND = `flat in vec3 r;flat in vec4 vel;flat in ivec3 b;layout(location=0) out vec4 o;layout(location=1) out vec4 w;
void main(){ivec2 e=ivec2(gl_FragCoord.xy)-b.xy;vec3 d=vec3(e,b.z)-r,s=max(1.-abs(d),0.),m=max(1.-abs(d+.5),0.);w=vec4(s.x*m.y*m.z,m.x*s.y*m.z,m.x*m.y*s.z,m.x*m.y*m.z);o=vec4(w.xyz*vel.xyz,e==ivec2(0)&&b.z==0?1.+clamp(vel.w,0.,.98)*.03125:0.);}`;

/** Where something is going on: every eight cubes each way with a particle in them, and those around. It stays for a few steps more, so that both textures of a pair have been emptied before it is left out. */
const STIR = `uniform sampler2D A,ON_,R;uniform Grid N,O;out vec4 o;void main(){ivec3 c=cell(O)*8;float m=0.;for(int j=0;j<512&&m<.5;j++){ivec3 q=c+ivec3(j&7,(j>>3)&7,j>>6);if(any(greaterThanEqual(q,N.n)))continue;m=max(m,max(get(A,q,N).w,get(R,q,N).y));}o=vec4(m>.5?1.:0.,texelFetch(ON_,ivec2(gl_FragCoord.xy),0).x,0.,0.);}`;
const STIRRED = `uniform sampler2D M;uniform Grid O;out vec4 o;void main(){ivec3 c=cell(O);float m=0.;for(int j=0;j<27;j++)m=max(m,get(M,c+ivec3(j%3,(j/3)%3,j/9)-1,O).x);o=vec4(m>.5?1.:max(0.,get(M,c,O).y-.25));}`;
/** Deep under water nothing happens that the grid does not know by itself. How deep, in steps of two cubes: from 2 on the grid carries its own speeds along, and where it is 3 the particles only drift along and are not asked
 *  (the narrow band of Ferstl and others, 2016, but particles are left out instead of taken away, so no water is ever lost). */
const DEEPER = `uniform sampler2D B,D;uniform Grid N,C;uniform int LAP;uniform vec3 LO,HI;out vec4 o;void main(){ivec3 c=cell(C);if(LAP==0){float s=0.,n=0.;for(int j=0;j<8;j++){ivec3 q=c*2+ivec3(j&1,(j>>1)&1,j>>2);if(any(lessThan(vec3(q),LO))||any(greaterThan(vec3(q),vec3(N.n-1)-HI)))continue;vec4 b=get(B,q,N);if(b.y<.5){o=vec4(0.);return;}s+=min(b.x,1.5);n+=1.;}o=vec4(n<.5||s>.8*n?1.:0.);return;}
  float m=9.;for(int j=0;j<27&&m>0.;j++)m=min(m,get(D,c+ivec3(j%3,(j/3)%3,j/9)-1,C).x);o=vec4(max(get(D,c,C).x,m>float(LAP)-.5?float(LAP)+1.:0.));}`;

/** Which sides have a known speed is kept in the last number, one bit for each. */
const BITS = 'bvec3 bits(float w){int b=int(w+.5);return bvec3(b&1,b&2,b&4);}float pack(bvec3 k){return float(int(k.x)|(int(k.y)<<1)|(int(k.z)<<2));}';
/** Sums to speeds, and then everything that pushes. The speeds before and after are both kept: particles take over the difference. */
const PUSH = byName(`uniform sampler2D A,B,U,R,DE;uniform Grid C;${WALLS}uniform vec3 G;uniform float DT,DRAG,REST;${BODY}${LIST('FO', MOST_FORCES, 3)}${LIST('WA', MOST_WAVES, ROWS + 1)}${BITS}${SWIRL}layout(location=0) out vec4 o;layout(location=1) out vec4 o2;layout(location=2) out vec4 o3;
vec3 storm(vec3 p,int s){return vec3(noise(p,s),noise(p+vec3(31.4,0.,0.),s+3),noise(p+vec3(0.,17.7,0.),s+5));}
/** How full a cube is, 1 is just right. What fell onto the wall beside it counts too, or water would gather there unseen. A wall is as full as what is next to it. */
float full(ivec3 c){ivec3 q=clamp(c,ivec3(LO),N.n-1-ivec3(HI));float s=get(B,q,N).w;for(int i=0;i<3;i++){ivec3 e=ivec3(0);e[i]=1;if(q[i]==1&&LO[i]>.5)s+=get(B,q-e,N).w;if(q[i]==N.n[i]-2&&HI[i]>.5)s+=get(B,q+e,N).w;}return s/(REST*clamp(.5+get(W,q,N).w,.4,1.));}
float deep(ivec3 c){return get(DE,c>>1,C).x;}
vec3 flow_(vec3 p){return vec3(tri(U,p+vec3(.5,0.,0.),N).x,tri(U,p+vec3(0.,.5,0.),N).y,tri(U,p+vec3(0.,0.,.5),N).z);}
void main(){ivec3 c=cell(N);vec4 m=texelFetch(A,ivec2(gl_FragCoord.xy),0),w=texelFetch(B,ivec2(gl_FragCoord.xy),0);vec2 ar=vec2(max(fract(m.w+.0005)-.001,0.)*4.,floor(m.w+.0005)*.125);o3=vec4(full(c),m.w,ar);bvec3 k=greaterThan(w.xyz,vec3(1e-4));o=vec4(0.);for(int i=0;i<3;i++)if(k[i])o[i]=m[i]/w[i];
  float dp=deep(c);if(dp>1.5&&!rim(c)){vec4 old=tri(R,vec3(c)+.5-flow_(vec3(c)+.5)*DT,N);ar=old.zw;o3=vec4(1.,REST+old.w*0.,ar);}
  for(int i=0;i<3;i++){ivec3 e=ivec3(0);e[i]=1;if(min(dp,deep(c-e))<1.5)continue;vec3 f=vec3(.5);f[i]=0.;vec3 x=vec3(c)+f,h=x-flow_(x)*DT*.5;h=x-flow_(h)*DT;o[i]=flow_(h)[i];k[i]=true;}
  o.w=pack(k);o2=o;if(o.w<.5)return;
  // Water full of bubbles is lighter, and rises where it is under water.
  float lift=ar.y>0.?ar.x/ar.y*.25*smoothstep(1.5,.5,abs(o.y)*H)*smoothstep(.7,1.,o3.x):0.;
  for(int i=0;i<3;i++){if(!k[i])continue;vec3 f=vec3(.5);f[i]=0.;vec3 x=world(vec3(c)+f),a=G*(1.-lift*2.);
    for(int j=0;j<FON;j++){vec4 a0=FO[j*3],a1=FO[j*3+1],a2=FO[j*3+2];int t=int(a0.w);vec3 d=x-a0.xyz;float l=length(d),s=a1.w>0.?smoothstep(1.,.3,l/a1.w):1.;if(s<=0.)continue;
      if(t==0)a+=normalize(a1.xyz+1e-6)*a2.x*s;else if(t==1)a+=d/max(l,1e-3)*a2.x*s;else if(t==2)a+=cross(normalize(a1.xyz+1e-6),d)/max(l,.05)*a2.x*s;else if(t==3)a+=storm(x*a2.y+vec3(0.,TI*a2.z,0.),SEED+j*11)*a2.x*s;else if(t==4)a-=o.xyz*H*a2.x*s;}
    o2[i]=(o[i]+a[i]*DT/H)*exp(-DRAG*DT);
    for(int j=0;j<WAN;j++){${SHAPE_OF('WA', 'j', ROWS + 1)}vec4 p=WA[j*${ROWS + 1}+${ROWS}];float m=clamp(.5-body(s,x)/H*.5,0.,1.);if(m>0.&&(p.w>1.5||abs(p[i])>0.))if(p.w>2.)p.xyz+=swirl(vec3(c)+f,p.xyz,min(s[5].x,min(s[5].y,s[5].z))/H,p.w-2.);o2[i]=mix(o2[i],p[i]*min(p.w,1.),p.w>1.5?m:m*.8);}}}`);
const COPY = 'uniform sampler2D S;out vec4 o;void main(){o=texelFetch(S,ivec2(gl_FragCoord.xy),0);}';
/** For thick water: how much of the space around each edge of a cube is water, and in its middle. Walls and solids count as full, so it sticks to them. */
const EDGES = `${WALLS}uniform sampler2D B;out vec4 o;float part(ivec3 c){return wall(c)||get(W,c,N).w<-.5?1.:clamp(get(B,c,N).x*1.15,0.,1.);}
void main(){ivec3 c=cell(N);const ivec2 e=ivec2(1,0);float a=part(c),x=part(c-e.xyy),y=part(c-e.yxy),z=part(c-e.yyx);o=vec4((a+y+z+part(c-e.yxx))*.25,(a+x+z+part(c-e.xyx))*.25,(a+x+y+part(c-e.xxy))*.25,a);}`;
/** Thick water: neighbours drag each other along, and it holds on to the floor, the walls and to solids. Nothing drags at its surface, so a thread of honey can turn and bend freely and lays itself in coils
 *  (all of the stress counts for that, not just how speeds even out: Batty and Bridson, 2008). Since the lowest layer cannot slip, the upper ones run ahead and roll over the edge. */
const THICKEN = byName(`${WALLS}uniform sampler2D V,V0,VB,S,E;uniform float K,AS,ON;${BITS}out vec4 o;
vec4 at_(ivec3 c){if(any(lessThan(c,ivec3(0)))||any(greaterThanEqual(c,N.n)))return vec4(0.);if(wall(c)||get(W,c,N).w<-.5){vec3 s=wall(c)?vec3(0.):get(S,c,N).xyz;return vec4(s,7.);}return get(V,c,N);}
void main(){ivec3 c=cell(N);vec4 v=get(V,c,N),z=get(V0,c,N),old=get(VB,c,N);bvec3 k=bits(v.w);o=v;if(v.w<.5)return;vec4 up[3],dn[3];vec4 e0=get(E,c,N),eu[3];for(int i=0;i<3;i++){ivec3 e=ivec3(0);e[i]=1;up[i]=at_(c+e);dn[i]=at_(c-e);eu[i]=get(E,min(c+e,N.n-1),N);}
  for(int i=0;i<3;i++){if(!k[i])continue;ivec3 a=ivec3(0);a[i]=1;float own=max(.5*(e0.w+get(E,c-a,N).w),.15),s=0.,n=0.,f=2.*e0.w;if(bits(up[i].w)[i]){s+=f*up[i][i];n+=f;}f=2.*get(E,c-a,N).w;if(bits(dn[i].w)[i]){s+=f*dn[i][i];n+=f;}
    for(int j=0;j<3;j++){if(j==i)continue;ivec3 b=ivec3(0);b[j]=1;int q=3-i-j;
      // Above and below it in the other two directions: how fast that side goes, and how the side across tilts.
      f=eu[j][q];if(bits(up[j].w)[i]){vec4 x=up[j],y=at_(c+b-a);s+=f*x[i];n+=f;if(bits(x.w)[j]&&bits(y.w)[j])s+=f*(x[j]-y[j]);}
      f=e0[q];if(bits(dn[j].w)[i]){vec4 x=at_(c),y=dn[i];s+=f*dn[j][i];n+=f;if(bits(x.w)[j]&&bits(y.w)[j])s-=f*(x[j]-y[j]);}}
    o[i]=v[i]+ON*(v[i]-old[i])+AS*((own*z[i]+K*s)/(own+K*n)-v[i]);}}`);

/** How strongly the surface is bent, for surface tension. First how full the cubes are is smoothed; a wall counts as fuller or emptier than the water beside it, which sets the angle at which the edge of a puddle meets it. */
const ROUND = `${WALLS}uniform sampler2D B;uniform float WETS,LAST;out vec4 o;float fill_(ivec3 c){ivec3 q=clamp(c,ivec3(LO),N.n-1-ivec3(HI));float a=clamp(get(B,q,N).x,0.,1.);if(LAST>.5)return a;if(q!=c||get(W,c,N).w<-.5)a=clamp(a+WETS*2.*a*(1.-a),0.,1.);return a;}
void main(){ivec3 c=cell(N);float s=0.;for(int z=-1;z<2;z++)for(int y=-1;y<2;y++)for(int x=-1;x<2;x++)s+=fill_(c+ivec3(x,y,z))*float((2-abs(x))*(2-abs(y))*(2-abs(z)));o=vec4(s/64.);}`;
const BENT = `uniform sampler2D F;uniform Grid N;uniform float PULL;out vec4 o;float f(ivec3 c){return get(F,clamp(c,ivec3(0),N.n-1),N).x;}
vec3 n(ivec3 c){const ivec2 e=ivec2(1,0);vec3 g=vec3(f(c+e.xyy)-f(c-e.xyy),f(c+e.yxy)-f(c-e.yxy),f(c+e.yyx)-f(c-e.yyx));return g/max(length(g),.02);}
void main(){ivec3 c=cell(N);const ivec2 e=ivec2(1,0);o=vec4(0.);float a=f(c);if(a<.02||a>.98)return;o.x=-PULL*clamp(.5*(n(c+e.xyy).x-n(c-e.xyy).x+n(c+e.yxy).y-n(c-e.yxy).y+n(c+e.yyx).z-n(c-e.yyx).z),-.9,.9);}`;

/** The task on the finest box. `K`: how strongly a cube hangs together with the one below it in x, y and z, and all it hangs on to. A cube of air has 0. Water next to air hangs on to that too, which is what holds the surface at the pressure of air.
 *  Where the surface runs between two cubes is taken from how full they are, so that calm water lies flat. */
const TASK = byName(`${WALLS}uniform sampler2D B;out vec4 o;bool wet(ivec3 c){return !rim(c)&&get(B,c,N).y>0.&&get(W,c,N).w>-.5;}
float gap(ivec3 c,ivec3 d){float a=get(B,c,N).x,b=get(B,d,N).x;return clamp((a-.5)/max(a-b,1e-3),.25,1.);}
void main(){ivec3 c=cell(N);o=vec4(0.);if(!wet(c))return;vec3 w=get(W,c,N).xyz;for(int i=0;i<3;i++){ivec3 e=ivec3(0);e[i]=1;float up=get(W,c+e,N)[i];if(wet(c-e)){o[i]=w[i];o.w+=w[i];}else if(w[i]>0.)o.w+=w[i]/gap(c,c-e);if(wet(c+e))o.w+=up;else if(up>0.)o.w+=up/gap(c,c+e);}if(o.w<.01)o=vec4(0.);}`);
/** What flows out of each cube, and what is still known about its pressure from the step before. Where particles crowd, a little more has to flow out. */
const TOLD = `${WALLS}uniform sampler2D K,V,S,B,P,CU;uniform float CROWD,PULL;
float gap(ivec3 c,ivec3 d){float a=get(B,c,N).x,b=get(B,d,N).x;return clamp((a-.5)/max(a-b,1e-3),.25,1.);}
out vec4 o;void main(){ivec3 c=cell(N);o=vec4(0.);if(get(K,c,N).w<=0.)return;vec4 v=get(V,c,N),w=get(W,c,N),s=get(S,c,N);float d=0.;for(int i=0;i<3;i++){ivec3 e=ivec3(0);e[i]=1;float up=get(W,c+e,N)[i],b=wall(c-e)?0.:s[i],t=wall(c+e)?0.:s[i];d+=up*get(V,c+e,N)[i]+(1.-up)*t-w[i]*v[i]-(1.-w[i])*b;
    // The pull of a bent surface presses on the water from outside.
    if(PULL>0.){float h=get(CU,c,N).x;if(up>0.&&get(K,c+e,N).w<=0.)d-=up*.5*(h+get(CU,c+e,N).x)/max(gap(c,c+e),.6);if(w[i]>0.&&get(K,c-e,N).w<=0.)d-=w[i]*.5*(h+get(CU,c-e,N).x)/max(gap(c,c-e),.6);}}
  float full=get(B,c,N).x;d-=CROWD*clamp(full-1.,0.,1.5);o=vec4(get(P,c,N).x,-d,0.,0.);}`;
/** Everything a cube hangs on to, times its pressure. */
const NEXT = 'uniform sampler2D P,K;uniform Grid N;float next(ivec3 c,vec4 k){float s=0.;for(int i=0;i<3;i++){ivec3 e=ivec3(0);e[i]=1;if(k[i]>0.)s+=k[i]*get(P,c-e,N).x;if(c[i]<N.n[i]-1){float u=get(K,c+e,N)[i];if(u>0.)s+=u*get(P,c+e,N).x;}}return s;}';
/** Two half sweeps in one pass: cubes of one colour first, and then the others from what those have become. A change of target costs a phone far more than reading a few numbers twice. */
const SMOOTH = `uniform int ODD;${NEXT}float now(ivec3 c){vec4 k=get(K,c,N);return k.w<=0.?0.:(get(P,c,N).y+next(c,k))/k.w;}
out vec4 o;void main(){ivec3 c=cell(N);vec4 k=get(K,c,N);if(k.w<=0.){o=vec4(0.);return;}o=get(P,c,N);if(((c.x+c.y+c.z)&1)==ODD){o.x=(o.y+next(c,k))/k.w;return;}float s=0.;for(int i=0;i<3;i++){ivec3 e=ivec3(0);e[i]=1;if(k[i]>0.)s+=k[i]*now(c-e);if(c[i]<N.n[i]-1){float u=get(K,c+e,N)[i];if(u>0.)s+=u*now(c+e);}}o.x=(o.y+s)/k.w;}`;
/** Joins eight cubes into one, with all that they hang on to outside. */
const JOIN = byName(`uniform sampler2D K;uniform Grid N,C;out vec4 o;void main(){ivec3 c=cell(C)*2;o=vec4(0.);for(int j=0;j<8;j++){ivec3 t=ivec3(j&1,(j>>1)&1,j>>2),q=c+t;if(any(greaterThanEqual(q,N.n)))continue;vec4 k=get(K,q,N);o.w+=k.w;for(int i=0;i<3;i++)if(t[i]==0)o[i]+=k[i];else o.w-=2.*k[i];}if(o.w<1e-3)o=vec4(0.);}`);
const LESS = `uniform Grid C;${NEXT}out vec4 o;void main(){ivec3 c=cell(C)*2;float r=0.;for(int j=0;j<8;j++){ivec3 q=c+ivec3(j&1,(j>>1)&1,j>>2);if(any(greaterThanEqual(q,N.n)))continue;vec4 k=get(K,q,N);if(k.w<=0.)continue;vec2 p=get(P,q,N).xy;r+=p.y-(k.w*p.x-next(q,k));}o=vec4(0.,r,0.,0.);}`;
const MORE = `uniform sampler2D P,K,Q,L;uniform Grid N,C;uniform float OVER;out vec4 o;void main(){ivec3 c=cell(N),b=c>>1,e=(c&1)*2-1;o=get(P,c,N);if(get(K,c,N).w<=0.){o=vec4(0.);return;}float s=0.,n=0.;for(int i=0;i<8;i++){ivec3 t=ivec3(i&1,(i>>1)&1,i>>2),q=b+t*e;vec3 w=mix(vec3(.75),vec3(.25),vec3(t));float k=w.x*w.y*w.z;if(any(lessThan(q,ivec3(0)))||any(greaterThanEqual(q,C.n))||get(L,q,C).w<=0.)continue;s+=k*get(Q,q,C).x;n+=k;}if(n>0.)o.x+=s/n*OVER;}`;
/** Takes the pressure out of the flow. What lies deep in a wall gets its speed from the water beside it later, so walls hold nothing back. */
const FREE = byName(`${WALLS}uniform float PULL;uniform sampler2D V,P,K,S,B,CU;${BITS}out vec4 o;
float gap(ivec3 c,ivec3 d){float a=get(B,c,N).x,b=get(B,d,N).x;return clamp((a-.5)/max(a-b,1e-3),.25,1.);}
void main(){ivec3 c=cell(N);vec4 v=get(V,c,N),w=get(W,c,N),s=get(S,c,N);bvec3 k=bits(v.w);float p=get(P,c,N).x;bool a=get(K,c,N).w>0.;o=vec4(0.);for(int i=0;i<3;i++){ivec3 e=ivec3(0);e[i]=1;bool b=get(K,c-e,N).w>0.;if(w[i]<=0.){bool x=wall(c),y=wall(c-e);k[i]=!(x&&y)&&(x||y||max(w.w,get(W,c-e,N).w)>0.);o[i]=x||y||!k[i]?0.:s[i];continue;}if(!a&&!b){k[i]=false;continue;}float q=get(P,c-e,N).x,h=PULL>0.&&!(a&&b)?.5*(get(CU,c,N).x+get(CU,c-e,N).x):0.,g=a&&b?p-q:a?p/gap(c,c-e)-h/max(gap(c,c-e),.6):h/max(gap(c-e,c),.6)-q/gap(c-e,c);o[i]=v[i]-g;k[i]=true;}o.w=pack(k);}`);
/** Lets the flow go on a little into the air, so that what leaves the surface knows its way. */
const REACH = byName(`uniform sampler2D V;uniform Grid N;${BITS}out vec4 o;void main(){ivec3 c=cell(N);o=get(V,c,N);bvec3 k=bits(o.w);if(all(k))return;vec3 s=vec3(0.),n=vec3(0.);for(int i=0;i<6;i++){ivec3 e=ivec3(0);e[i>>1]=(i&1)*2-1;ivec3 q=c+e;if(any(lessThan(q,ivec3(0)))||any(greaterThanEqual(q,N.n)))continue;vec4 v=get(V,q,N);vec3 b=vec3(bits(v.w));s+=v.xyz*b;n+=b;}for(int i=0;i<3;i++)if(!k[i]&&n[i]>0.){o[i]=s[i]/n[i];k[i]=true;}o.w=pack(k);}`);

/** The speed of the water at a place. */
const FLOW = 'vec3 flow(sampler2D s,vec3 p){return vec3(tri(s,p+vec3(.5,0.,0.),N).x,tri(s,p+vec3(0.,.5,0.),N).y,tri(s,p+vec3(0.,0.,.5),N).z);}';
/** Moves the particles. They keep their own speed and add what the grid changed (FLIP), with a little of the grid's own speed for calm (PIC). */
const MOVE = `uniform sampler2D P,V,V1,V0,S,B,AE,DE;uniform Grid C;${WALLS}uniform float AIRY;uniform float DT,LIVELY,SOLID,SPREAD;uniform vec3 G;${BODY}${LIST('DR', MOST_DRAINS, ROWS)}${FLOW}layout(location=0) out vec4 o;layout(location=1) out vec4 o2;
void main(){ivec2 f=ivec2(gl_FragCoord.xy);vec4 p=texelFetch(P,f,0),v=texelFetch(V,f,0);o=p;o2=v;if(p.w<0.)return;
  // What has not melted yet waits where it is. Below 0 its air says for how long.
  if(v.w<0.){o.w+=DT;o2=vec4(0.,0.,0.,min(v.w+DT,0.));return;}
  vec3 a=flow(V1,p.xyz),b=flow(V0,p.xyz),n=vec3(N.n),own=v.xyz;v.xyz=get(DE,ivec3(p.xyz)>>1,C).x>2.5?a:mix(a,v.xyz+a-b,LIVELY);
  // Halfway there it looks again which way the water goes.
  vec3 m=clamp(p.xyz+a*DT*.5,vec3(1.),n-1.),go=flow(V1,m);
  float full=tri(B,p.xyz,N).x;if(full<.35)go=mix(v.xyz,go,smoothstep(.1,.35,full));vec3 q=p.xyz+go*DT;
  // A film of water that is thinner than a cube runs down a slope by itself. The grid would see steps there and hold it back.
  if(SOLID>.5){float d=tri(W,p.xyz,N).w,thin=full*clamp(.5+d,.4,1.);if(d<1.&&thin<.8){vec3 g;for(int i=0;i<3;i++){vec3 e=vec3(0.);e[i]=.6;g[i]=tri(W,p.xyz+e,N).w-tri(W,p.xyz-e,N).w;}g=normalize(g+1e-5);vec3 s=(own+G*DT/H)*exp(-DT*.8);s-=g*min(dot(s,g),0.);float k=smoothstep(.8,.5,thin)*smoothstep(1.,.6,d);v.xyz=mix(v.xyz,s,k);q=mix(q,p.xyz+s*DT,k);}}
  // The ground holds back a film on it, and the more so the thinner it is. This only shows where cubes are as small as millimetres.
  if(LO.y>.5&&p.y<2.6){float e=clamp(tri(B,vec3(p.x,1.5,p.z),N).x,.15,3.)*H,k=exp(-DT*3e-6/(e*e));v.xz*=k;q.xz=mix(p.xz,q.xz,k);}
  if(SPREAD>0.&&full>1.05){vec3 g=vec3(0.);const vec2 e=vec2(1.,-1.);g+=e.xyy*tri(B,p.xyz+e.xyy*.5,N).x+e.yyx*tri(B,p.xyz+e.yyx*.5,N).x+e.yxy*tri(B,p.xyz+e.yxy*.5,N).x+e.xxx*tri(B,p.xyz+e.xxx*.5,N).x;q-=clamp(g*SPREAD,-.1,.1);}
  if(SOLID>.5){float d=tri(W,q,N).w;if(d<.3){vec3 g;for(int i=0;i<3;i++){vec3 e=vec3(0.);e[i]=.6;g[i]=tri(W,q+e,N).w-tri(W,q-e,N).w;}float l=length(g);if(l>1e-3){g/=l;q+=g*(.3-d);vec3 s=tri(S,q,N).xyz;float k=dot(v.xyz-s,g);if(k<0.)v.xyz-=g*k;}}}
  vec3 lo=vec3(1.02),hi=n-1.02;for(int i=0;i<3;i++){if(q[i]<lo[i]){if(LO[i]>.5){q[i]=lo[i]+h13(ivec3(f,i),SEED)*.25;v[i]=max(v[i],0.);}else p.w=-1.;}if(q[i]>hi[i]){if(HI[i]>.5){q[i]=hi[i]-h13(ivec3(f,i),SEED)*.25;v[i]=min(v[i],0.);}else p.w=-1.;}}
  if(p.w>=0.)for(int i=0;i<DRN;i++){${SHAPE_OF('DR', 'i', ROWS)}if(body(s,world(q))<0.)p.w=-1.;}
  if(p.w<0.){o=vec4(0.,0.,0.,-1.);o2=vec4(0.);return;}
  // Air is stirred in where the water breaks, mixes with what is around, and gets out again as the bubbles rise.
  if(v.w>.3){float s=length(v.xyz)*H;vec3 r=vec3(h13(ivec3(f,SEED),51),h13(ivec3(f,SEED),52),h13(ivec3(f,SEED),53))-.5;v.xyz+=r*vec3(1.,.4,1.)*length(v.xyz)*min(v.w,1.)*sqrt(DT)*1.1*smoothstep(1.6,3.,s)*smoothstep(1.3,.8,full);}
  if(AIRY>0.){vec4 k=tri(B,q,N);if(k.w>.01)v.w=mix(v.w,k.z/k.w,1.-exp(-DT*5.));v.w+=(1.-v.w)*(1.-exp(-DT*7.*AIRY*tri(AE,q,N).x));v.w*=exp(-DT*1.1*smoothstep(.55,.95,k.x)*smoothstep(3.,1.,length(v.xyz)*H));}o=vec4(q,p.w+DT);o2=v;}`;
/** Lets new particles in. They are spread evenly by a sequence that never clumps (Roberts, 2018), so fresh water has no lumps. */
const BIRTH = `uniform int SIDE,CAP,FROM;uniform int FIRST;uniform vec4 LEVEL;uniform float FRESH,AIR,MELT,WILD;uniform vec3 GO;uniform vec4 SO[${ROWS}];uniform Grid N;${BODY}${SWIRL}flat out vec4 a;flat out vec4 b;
vec3 even(uint i,uint k){return vec3(uvec3(i)*uvec3(3518319155u,2882110345u,2360945575u)+uvec3(k*2654435769u))/4294967296.;}
void main(){int slot=(FROM+gl_VertexID)%CAP;uint id=uint(FIRST+gl_VertexID);gl_PointSize=1.;gl_Position=vec4((vec2(slot%SIDE,slot/SIDE)+.5)/float(SIDE)*2.-1.,0.,1.);int k=int(SO[0].x);vec3 r=SO[5].xyz,e=even(id,uint(SEED)),q=e*2.-1.;float t=6.2831853*e.x;bool ok=true;
  if(k==0){q=vec3(vec2(cos(t),sin(t))*sqrt(max(0.,1.-q.z*q.z)),q.z)*pow(e.y,.33333)*r;}else if(k==2)q=vec3(cos(t)*sqrt(e.y),q.z,sin(t)*sqrt(e.y))*r;
  else if(k==3){float s=6.2831853*e.z,w=sqrt(e.y)*r.y;q=vec3(cos(t)*(r.x+cos(s)*w),sin(s)*w,sin(t)*(r.z+cos(s)*w));}else if(k==4){float w=pow(e.z,.33333);q=vec3(cos(t)*sqrt(e.y)*w,1.-2.*w,sin(t)*sqrt(e.y)*w)*r;}
  else if(k==5){ok=false;for(uint j=0u;j<24u;j++){vec2 c=even(id*24u+j,uint(SEED)).xy;if(textureLod(PIC,c,0.).a>.5){q=vec3(c*2.-1.,q.z)*r;ok=true;break;}}}else q*=r;
  vec3 x=SO[1].xyz+SO[2].xyz*q.x+SO[3].xyz*q.y+SO[4].xyz*q.z,p=(x+vec3(SZ.x*.5,0.,SZ.z*.5))/H+1.;p+=GO*FRESH*(float(id*3242174889u)/4294967296.);
  if(dot(x,LEVEL.xyz)>LEVEL.w)ok=false;if(any(lessThan(p,vec3(1.01)))||any(greaterThan(p,vec3(N.n)-1.01)))ok=false;b=vec4(GO,AIR);if(WILD>0.)b.xyz+=swirl(p,GO,min(r.x,min(r.y,r.z))/H,WILD);vec3 up=q/r;
  if(MELT>0.){b=vec4(0.,0.,0.,-MELT*clamp(.1+.42*(up.y*.5+.5)+.55*(.5+.9*noise(vec3(x.x*9.,x.y*2.,x.z*4.),25)),.01,1.));}
  // Water from a tap with air in it has holes, and no two parts of it are equally fast. Both move along with it.
  if(AIR>0.){vec3 m=p-GO*TI;/* A stream only a few cubes wide would be torn apart by it. */float A=AIR*clamp(min(r.x,min(r.y,r.z))/H*.6-.7,.15,1.);if(noise(m*.8,21)<A*.62-1.)ok=false;float l=length(GO);vec3 u=GO/max(l,1e-3),w=vec3(noise(m*.4,22),noise(m*.4,23),noise(m*.4,24));b.xyz+=(w-u*dot(w,u)*.7)*l*A*.2;}
  a=ok?vec4(p,0.):vec4(0.,0.,0.,-1.);}`;
const BORN = 'flat in vec4 a;flat in vec4 b;layout(location=0) out vec4 o;layout(location=1) out vec4 v;void main(){o=a;v=b;}';

/** What is left over after solving, for tests: what still flows out of each cube of water. */
export const LEFT = `${WALLS}uniform sampler2D K,V,S;out vec4 o;void main(){ivec3 c=cell(N);o=vec4(0.);if(get(K,c,N).w<=0.)return;vec4 v=get(V,c,N),w=get(W,c,N),s=get(S,c,N);float d=0.;for(int i=0;i<3;i++){ivec3 e=ivec3(0);e[i]=1;float up=get(W,c+e,N)[i],b=wall(c-e)?0.:s[i],t=wall(c+e)?0.:s[i];d+=up*get(V,c+e,N)[i]+(1.-up)*t-w[i]*v[i]-(1.-w[i])*b;}o=vec4(d,1.,0.,1.);}`;

const rows = (s: Shape): number[] => { const r = turned(s.turn); return [SHAPE_KINDS.indexOf(s.kind), s.soft, s.rough, s.grain, ...s.pos, s.pace, ...r[0], 0, ...r[1], 0, ...r[2], 0, ...s.size, 0]; };
const list = (most: number, each: number, l: number[][]) => { const d = new Float32Array(most * each * 4); l.slice(0, most).forEach((x, i) => d.set(x, i * each * 4)); return d; };
/** Cubes of water along the sides of a box, without its walls. */
export const cubesOf = (b: Pick<Tank, 'size' | 'detail'>): V3 => { const h = Math.max(...b.size) / b.detail; return b.size.map((x) => Math.max(4, Math.round(x / h))) as V3; };
/** How much a shape holds, in cubic metres. */
export const roomOf = (s: Shape, filled = 1): number => { const [x, y, z] = s.size.map(Math.abs); return s.kind === 'ball' ? (4 / 3) * Math.PI * x * y * z : s.kind === 'tube' ? 2 * Math.PI * x * y * z : s.kind === 'cone' ? (2 / 3) * Math.PI * x * y * z : s.kind === 'ring' ? Math.PI * y * y * Math.PI * (x + z) : 8 * x * y * z * (s.kind === 'picture' ? filled : 1); };
/** How long a shape is along a direction, on the average. */
export const longOf = (s: Shape, d: V3, filled = 1) => { const r = turned(s.turn), l = Math.hypot(...d) || 1, u = r.map((a) => Math.abs((a[0] * d[0] + a[1] * d[1] + a[2] * d[2]) / l)), wide = [s.size[1] * s.size[2], s.size[0] * s.size[2], s.size[0] * s.size[1]].reduce((a, x, i) => a + 4 * x * u[i], 0) * (s.kind === 'box' || s.kind === 'picture' ? 1 : Math.PI / 4) * (s.kind === 'picture' ? filled : 1); return roomOf(s, filled) / Math.max(1e-9, wide); };

/** Between which corners a paddle pushes the water. No foam is born there, nor close to it, where a wave that has just been made is still steeper than any at sea. */
export const calmOf = (s: Pool, size: V3, h: number): [V3, V3] | undefined => { const w = s.sources.find((q) => q.on && q.kind === 'wave')?.shape; if (!w) return; const r = turned(w.turn), at = (k: number) => w.pos.map((x, i) => (x + k * 3 * (Math.abs(r[0][i]) * w.size[0] + Math.abs(r[1][i]) * w.size[1] + Math.abs(r[2][i]) * w.size[2]) + (i === 1 ? 0 : size[i] / 2)) / h + 1) as V3; return [at(-1), at(1)]; };

type Level = { g: Grid; k: Tex; p: Pair };
export class Water {
  readonly n: Grid; readonly h: number; readonly size: V3; readonly side: number; readonly cap: number; private p: Pair; private v: Pair; private sum: Tex; private how: Tex;  private rich_: Pair; private on: Pair; private deep: Pair; private og: Grid; private u: Pair; private was: Tex; private walls: Tex; private moves: Tex; private thin?: Tex; private edges?: Tex; private third?: Tex; private bent?: Pair; private levels: Level[] = []; foam?: Foam; private blank: Tex;
  /** Born since the start, and how much of a particle each source still owes. */ private born = 0; private owed: number[] = []; private last = new Map<string, V3>(); private solid = ''; steps = 0; time = 0; /** Whether there may be air in the water. */ airy = false; /** How far the surface is, if something else has worked it out already. */ skin?: Tex;
  constructor(readonly card: Card, readonly tank: Tank) {
    const m = cubesOf(tank), n = m.map((x) => x + 2) as V3; this.n = gridOf(n); this.h = Math.max(...tank.size) / tank.detail; this.size = m.map((x) => x * this.h) as V3; const { w, h } = this.n;
    this.side = Math.min(card.most, Math.ceil(Math.sqrt(Math.min(tank.most, m[0] * m[1] * m[2] * EACH * 1.3)))); this.cap = this.side ** 2; this.p = card.pair(this.side, this.side, 'rgba32'); this.v = card.pair(this.side, this.side); this.sum = card.tex(w, h); this.how = card.tex(w, h); this.rich_ = card.pair(w, h); this.og = gridOf(n.map((x) => Math.ceil(x / 8)) as V3); this.on = card.pair(this.og.w, this.og.h, 'rgba8'); this.u = card.pair(w, h); this.was = card.tex(w, h); this.walls = card.tex(w, h); this.moves = card.tex(w, h); this.blank = card.tex(1, 1);
    for (let g = this.n; ; g = gridOf(g.n.map((x) => Math.ceil(x / 2)) as V3)) { this.levels.push({ g, k: card.tex(g.w, g.h, 'rgba16', false), p: card.pair(g.w, g.h, 'rg32') }); if (Math.max(...g.n) <= 4) break; } this.deep = card.pair(this.levels[1].g.w, this.levels[1].g.h);
    this.reset();
  }
  /** Particles that were born, as many as there is room for. */
  get many() { return Math.min(this.cap, this.born); }
  /** Where the particles are, how fast they go, how full each cube is, and where solids are. */
  get places() { return this.p.a; } get speeds() { return this.v.a; } get full() { return this.rich; } private get rich() { return this.rich_.a; } get solids() { return this.walls; }
  /** Whether something solid stands in it. */ get blocked() { return this.last.size > 0; }
  get bytes() { return this.cap * 48 + this.n.w * this.n.h * 8 * 8 + this.levels.reduce((a, l) => a + l.g.w * l.g.h * 24, 0); }
  /** Counts how often it began anew, so that nobody takes step 30 of now for step 30 of before a change. */ life = 0;
  reset() { this.life++; const c = this.card; c.clear(this.p.a, this.p.b, [0, 0, 0, -1]); c.clear(this.v.a, this.v.b, this.sum, this.how, this.rich_.a, this.rich_.b, this.on.a, this.on.b, this.deep.a, this.deep.b, this.u.a, this.u.b, this.was, ...this.levels.flatMap((l) => [l.p.a, l.p.b])); this.born = 0; this.owed = []; this.last.clear(); this.solid = ''; this.steps = 0; this.time = 0; this.foam?.reset(); }
  /** Where all water is and how it moves. Of the particles only the rows that hold some. */
  save(most: number): Moment | undefined {
    const c = this.card, g = c.g, rows = Math.max(1, Math.ceil(this.many / this.side)), now = () => [this.p.a, this.v.a, this.u.a, this.rich_.a, this.on.a, this.deep.a, ...this.levels.map((l) => l.p.a)], part = (x: Tex, i: number) => (i < 2 ? rows : x.h), each = (x: Tex) => ({ rgba8: 4, rgba16: 8, rg32: 8, rgba32: 16 })[x.form], bytes = now().reduce((a, x, i) => a + x.w * part(x, i) * each(x), 0) + (this.foam?.weight ?? 0); if (bytes > most) return undefined;
    const copy = (from: Tex, to: Tex) => { c.frame([from]); g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, to.t); g.copyTexSubImage2D(g.TEXTURE_2D, 0, 0, 0, 0, 0, from.w, Math.min(from.h, to.h)); }, l = now().map((x, i) => { const t = c.tex(x.w, part(x, i), x.form); copy(x, t); return t; }), foam = this.foam?.save(), { born, steps, time, airy, band } = this, owed = [...this.owed], last = new Map(this.last);
    return { bytes, load: () => { this.reset(); const to = now(); l.forEach((x, i) => copy(x, to[i])); Object.assign(this, { born, steps, time, airy, band, owed: [...owed], last: new Map(last) }); if (foam) { this.foam ??= new Foam(c, this.n, this.tank.flakes ?? 32768); foam.load(); } }, drop: () => { c.free(...l); foam?.drop(); } };
  }
  drop() { this.foam?.drop(); this.card.free(this.p, this.v, this.sum, this.how, this.rich_, this.on, this.deep, this.u, this.was, this.walls, this.moves, this.thin, this.edges, this.third, this.bent, this.blank, ...this.levels.flatMap((l) => [l.k, l.p])); }

  step(s: Pool, dt: number) {
    const c = this.card, N = this.n, { flow, tank } = s, on = Number, LO = [on(tank.sides), on(tank.floor), on(tank.sides)], HI = [on(tank.sides), on(tank.top), on(tank.sides)], body: Record<string, Val> = { SZ: this.size, TI: this.time, H: this.h, SEED: { i: Math.round(s.seed) }, PIC: s.picture ?? this.blank }, walls: Record<string, Val> = { W: this.walls, N, LO, HI }, SIDE = { i: this.side };
    const lean = ((tank.slope ?? 0) * Math.PI) / 180, down: V3 = [-Math.sin(lean) * flow.gravity, -Math.cos(lean) * flow.gravity, 0];
    this.pour(s, dt, body); this.things(s, dt, body, LO, HI);
    const low = this.levels[1], top = this.levels[0], busy = { map: this.on.a, grid: this.og }, part = (code: string, to: Tex[], vals: Record<string, Val>, l = 0) => (l > 1 ? c.run(code, to, vals) : c.some(code, to, vals, this.levels[l].g, busy, l + 1)), turn = (code: string, x: Pair, name: string, vals: Record<string, Val>, l = 0) => { part(code, [x.b], { ...vals, [name]: x.a }, l); [x.a, x.b] = [x.b, x.a]; };
    c.clear(this.sum, this.how); c.points(DROP, LAND, this.many * 3, [this.sum, this.how], { P: this.p.a, V: this.v.a, N, SIDE, DE: this.deep.a, C: low.g });
    c.run(STIR, [this.on.b], { A: this.sum, R: this.rich, ON_: this.on.a, N, O: this.og }); c.run(STIRRED, [this.on.a], { M: this.on.b, O: this.og });
    const airy = !!s.froth?.much || s.sources.some((q) => q.air); this.airy = airy;
    part(PUSH, [this.was, this.u.b, this.rich_.b], { U: this.u.a, R: this.rich_.a, DE: this.deep.a, C: low.g, ...body, ...walls, A: this.sum, B: this.how, REST: EACH, G: down, DT: dt, DRAG: flow.drag, FO: list(MOST_FORCES, 3, s.forces.map((f) => [...f.pos, FORCE_KINDS.indexOf(f.kind), ...f.dir, f.radius, f.power, f.grain, f.pace, 0])), FON: { i: Math.min(MOST_FORCES, s.forces.length) }, ...this.waves(s) }); [this.u.a, this.u.b] = [this.u.b, this.u.a]; [this.rich_.a, this.rich_.b] = [this.rich_.b, this.rich_.a];
    if (flow.thick > 0) { const k = (flow.thick * dt) / (this.h * this.h), rounds = Math.min(48, Math.ceil(6 + Math.sqrt(k) * 3.2)); this.thin ??= c.tex(N.w, N.h); part(COPY, [this.thin], { S: this.u.a }); this.edges ??= c.tex(N.w, N.h); part(EDGES, [this.edges], { ...walls, B: this.rich }); this.third ??= c.tex(N.w, N.h);
      // Each round goes on in the way the last ones went, by as much as is best for thickness like this (Chebyshev's method). Without that thick honey would need hundreds of rounds.
      const most = 3, least = 1 / (1 + 8 * k), mid = (most + least) / 2, half = (most - least) / 2; let was = this.u.a, now = this.u.b, r = half / mid; part(THICKEN, [now], { ...walls, V: was, VB: was, V0: this.thin, S: this.moves, E: this.edges, K: k, AS: 1 / mid, ON: 0 }); let spare = this.third;
      for (let i = 1; i < rounds; i++) { const q = 1 / ((2 * mid) / half - r); part(THICKEN, [spare], { ...walls, V: now, VB: was, V0: this.thin, S: this.moves, E: this.edges, K: k, AS: (2 * q) / half, ON: q * r }); r = q; [was, now, spare] = [now, spare, was]; }
      [this.u.a, this.u.b, this.third] = [now, was, spare]; }
    // Surface tension, never more than what is still calm with steps this long.
    const PULL = flow.tension > 0 ? (Math.min(flow.tension, this.h ** 3 / (10 * Math.PI * dt * dt)) * dt) / this.h ** 3 : 0; if (PULL) { this.bent ??= c.pair(N.w, N.h); part(ROUND, [this.bent.a], { ...walls, B: this.rich, LAST: 0, WETS: Math.cos(((flow.angle ?? 60) * Math.PI) / 180) }); turn(ROUND, this.bent, 'B', { ...walls, LAST: 1, WETS: 0 }); turn(BENT, this.bent, 'F', { N, PULL }); } const CU = this.bent?.a ?? this.blank;
    part(TASK, [top.k], { ...walls, B: this.rich });
    for (let i = 1; i < this.levels.length; i++) part(JOIN, [this.levels[i].k], { K: this.levels[i - 1].k, N: this.levels[i - 1].g, C: this.levels[i].g }, i);
    turn(TOLD, top.p, 'P', { ...walls, K: top.k, V: this.u.a, S: this.moves, B: this.rich, CROWD: 0.5, CU, PULL });
    for (let i = 0; i < Math.max(1, Math.round(flow.rounds)); i++) this.round(0, part, turn);
    turn(FREE, this.u, 'V', { ...walls, P: top.p.a, K: top.k, S: this.moves, B: this.rich, CU, PULL });
    for (let i = 0; i < 3; i++) turn(REACH, this.u, 'V', { N });
    // Only the rows that hold particles.
    const g = c.g; g.enable(g.SCISSOR_TEST); g.scissor(0, 0, this.side, Math.ceil(this.many / this.side)); c.run(MOVE, [this.p.b, this.v.b], { DE: this.deep.a, C: low.g, ...body, ...walls, AIRY: airy ? Math.min(1.5, Math.max(0.01, (s.froth?.much ?? 0) / 8)) : 0, AE: this.foam?.stirred ?? this.blank, P: this.p.a, V: this.v.a, V1: this.u.a, V0: this.was, S: this.moves, B: this.rich, DT: dt, LIVELY: flow.lively, SOLID: s.blocks.length ? 1 : 0, SPREAD: 0.25, G: down, DR: list(MOST_DRAINS, ROWS, s.drains.map((d) => rows(d.shape))), DRN: { i: Math.min(MOST_DRAINS, s.drains.length) } });
    g.disable(g.SCISSOR_TEST); if (this.band) for (let i = 0; i < 3; i++) c.turn(DEEPER, this.deep, 'D', { B: this.rich, N, C: low.g, LAP: { i }, LO, HI });
    [this.p.a, this.p.b] = [this.p.b, this.p.a]; [this.v.a, this.v.b] = [this.v.b, this.v.a]; this.steps++; this.time += dt;
    if (s.froth && s.froth.much > 0) { this.foam ??= new Foam(c, N, tank.flakes ?? 32768); this.foam.step(s.froth, { P: this.p.a, V: this.v.a, side: this.side, many: this.many, U: this.u.a, B: this.rich, T: top.p.a, W: this.walls, N, H: this.h, LO: LO as V3, HI: HI as V3, gravity: flow.gravity, time: this.time, seed: s.seed, calm: calmOf(s, this.size, this.h) }, dt, this.steps); } else if (this.foam) { this.foam.drop(); this.foam = undefined; }
  }
  /** Lets water in. A fill comes at once, a stream as much as flows through its shape. When there is no room left, the oldest water makes place. */
  private pour(s: Pool, dt: number, body: Record<string, Val>) {
    const tank = s.tank, lean = ((tank.slope ?? 0) * Math.PI) / 180, up = [Math.sin(lean), Math.cos(lean)];
    s.sources.forEach((q, i) => {
      if (!q.on || q.kind === 'wave') return; const pool = q.kind === 'pool', shape = pool ? this.still(tank, q.much) : q.kind === 'flow' ? this.stout(q.shape) : q.shape, filled = pool ? 1 : (s.filled ?? 1), room = (roomOf(shape, filled) / this.h ** 3) * EACH, quick = Math.hypot(...q.push), many = pool ? room : q.kind === 'fill' ? room * Math.min(1, q.much) : (room * quick * dt * q.much) / Math.max(this.h, longOf(shape, q.push, filled)); this.owed[i] = (this.owed[i] ?? 0) + many; const now = Math.min(this.cap, Math.floor(this.owed[i])); this.owed[i] -= Math.floor(this.owed[i]); if (now < 1) return;
      this.card.points(BIRTH, BORN, now, [this.p.a, this.v.a], { ...body, SIDE: { i: this.side }, CAP: { i: this.cap }, FROM: { i: this.born % this.cap }, FIRST: { i: this.born }, SEED: { i: Math.round(s.seed) + i * 7 }, FRESH: q.kind === 'flow' ? dt : 0, AIR: q.air ?? 0, WILD: q.kind === 'flow' ? (q.wild ?? 0) : 0, MELT: q.kind === 'fill' ? (q.melt ?? 0) : 0, GO: q.push.map((x) => x / this.h), SO: list(1, ROWS, [rows(shape)]), N: this.n, LEVEL: pool ? [up[0], up[1], 0, up[1] * q.much - (up[0] * this.size[0]) / 2] : [0, 0, 0, 1] }, false); this.born += now;
    });
  }
  /** A stream thinner than about four cubes would fall apart, so it is never let in thinner than that. */
  private stout(s: Shape): Shape { return s.kind === 'picture' ? s : { ...s, size: s.size.map((x) => Math.max(x, this.h * 1.9)) as V3 }; }
  /** Still water that stands so high at the lower end. */
  private still(t: Tank, high: number): Shape { const [x, y, z] = this.size, top = Math.min(y, high); return { kind: 'box', pos: [0, top / 2, 0], size: [x / 2, top / 2, z / 2], turn: [0, 0, 0], soft: 0, rough: 0, grain: 1, pace: 0 }; }
  /** Wave makers, and mouths that something flows out of: in there it goes as fast as they say. */
  private waves(s: Pool): Record<string, Val> { const l = s.sources.filter((q) => q.on && (q.kind === 'wave' || (q.kind === 'flow' && q.shape.kind !== 'picture'))).slice(0, MOST_WAVES); return { WA: list(MOST_WAVES, ROWS + 1, l.map((q) => [...rows(q.kind === 'flow' ? this.stout(q.shape) : q.shape), ...q.push.map((x) => (x * (q.kind === 'flow' ? 1 : q.much)) / this.h), q.kind === 'flow' ? 2 + (q.wild ?? 0) : Math.sin((this.time * 2 * Math.PI) / Math.max(0.05, q.beat ?? 2))])), WAN: { i: l.length } }; }
  /** Where solids and walls are. Only worked out again when something moved. */
  private things(s: Pool, dt: number, body: Record<string, Val>, LO: number[], HI: number[]) {
    const l = s.blocks.slice(0, MOST_BLOCKS), way = l.map((b): V3 => { const p = this.last.get(b.id); return p ? (b.shape.pos.map((x, i) => (x - p[i]) / dt / this.h) as V3) : [0, 0, 0]; }), sig = JSON.stringify([l.map((b) => rows(b.shape)), way, LO, HI]); this.last = new Map(l.map((b) => [b.id, b.shape.pos])); if (sig === this.solid) return; this.solid = sig;
    this.card.run(THINGS, [this.walls, this.moves], { ...body, N: this.n, LO, HI, BL: list(MOST_BLOCKS, ROWS + 1, l.map((b, i) => [...rows(b.shape), ...way[i], 0])), BLN: { i: l.length } });
  }
  /** Once down to the coarsest box and up again. */
  private round(i: number, part: (code: string, to: Tex[], vals: Record<string, Val>, l?: number) => void, turn: (code: string, x: Pair, name: string, vals: Record<string, Val>, l?: number) => void) {
    const l = this.levels[i], low = this.levels[i + 1], smooth = (k: number, first = 0) => { for (let j = 0; j < k; j++) turn(SMOOTH, l.p, 'P', { K: l.k, N: l.g, ODD: { i: first } }, i); }; if (!low) { smooth(this.last_); return; }
    smooth(i ? this.deepest : this.pre); part(LESS, [low.p.a], { P: l.p.a, K: l.k, N: l.g, C: low.g }, i + 1); for (let j = 0; j < (i < this.wide ? 1 : 2); j++) this.round(i + 1, part, turn); turn(MORE, l.p, 'P', { K: l.k, Q: low.p.a, L: low.k, N: l.g, C: low.g, OVER: this.over }, i); smooth(i ? this.deepest : this.post, 1);
  }
  /** Whether what is deep under water is left to the grid. */ band = true;
  over = 1.7; pre = 2; post = 2; deepest = 2; wide = 9; last_ = 3;
  /** What still piles up, for tests. */
  left(s: Pool): Record<string, Val> { const o = Number, t = s.tank; return { W: this.walls, N: this.n, LO: [o(t.sides), o(t.floor), o(t.sides)], HI: [o(t.sides), o(t.top), o(t.sides)], K: this.levels[0].k, V: this.u.a, S: this.moves }; }
}
