import { Card, type Grid, type Pair, type Tex, type V3, type Val } from '../fire/grid';

/** White water: spray, foam and bubbles. Little things of their own that the water throws off where streams meet and where it breaks (after Ihmsen and others, 2012). In the air they are spray and fall. On the surface they are foam:
 *  they drift along and burst after a while. Under water they are bubbles and rise. Which of them one is follows from where it is, so each turns into the next by itself. */
export interface Froth { /** How much of it there is, 1 is like real water. */ much: number; /** Seconds that foam lasts. */ life: number; /** Metres that a flake is wide. */ size: number; /** How fast bubbles rise, in metres a second. */ rise: number }
/** What it needs to know of the water. */
export interface Around { /** Particles, how fast they go, and how many there are. */ P: Tex; V: Tex; side: number; many: number; /** Speed of the water in the grid, how full it is, and what would pile up in it. */ U: Tex; B: Tex; T: Tex; W: Tex; N: Grid; H: number; LO: V3; HI: V3; gravity: number; time: number; seed: number; /** Between these two corners no foam is born: something pushes the water there. */ calm?: [V3, V3] }

const FLOW = 'vec3 flow(sampler2D s,vec3 p){return vec3(tri(s,p+vec3(.5,0.,0.),N).x,tri(s,p+vec3(0.,.5,0.),N).y,tri(s,p+vec3(0.,0.,.5),N).z);}';
/** How much air a place takes in: where water is squeezed together or tears apart fast, close to its surface. */
const AIR = `uniform sampler2D U,B,T,W;uniform Grid N;uniform float H;out vec4 o;void main(){ivec3 c=cell(N);o=vec4(0.);vec4 b=get(B,c,N);if(b.x<.08)return;const ivec2 e=ivec2(1,0);
  // What had to be taken out of the flow in this step, and how much it turns.
  float hit=abs(get(T,c,N).y)*H,open=0.;for(int i=0;i<6;i++){ivec3 d=ivec3(0);d[i>>1]=(i&1)*2-1;open=max(open,1.-get(B,c+d,N).x);}
  vec3 x=get(U,c+e.xyy,N).xyz-get(U,c-e.xyy,N).xyz,y=get(U,c+e.yxy,N).xyz-get(U,c-e.yxy,N).xyz,z=get(U,c+e.yyx,N).xyz-get(U,c-e.yyx,N).xyz;vec3 v=(get(U,c,N).xyz+vec3(get(U,c+e.xyy,N).x,get(U,c+e.yxy,N).y,get(U,c+e.yyx,N).z))*.5*H;
  float curl=length(vec3(y.z-z.y,z.x-x.z,x.y-y.x))*.5*H,fast=length(v);o=vec4((smoothstep(.12,1.1,hit)*1.5+smoothstep(.25,1.4,curl)*.7)*smoothstep(.35,1.6,fast)*(.25+.75*smoothstep(.15,.7,open))*smoothstep(.2,1.4,get(W,c,N).w),0.,0.,1.);}`;
const MOVE = `uniform sampler2D F,G,P,V,U,B,A,W;uniform Grid N;uniform vec3 LO,HI,QA,QB;uniform float DT,H,GRAV,MUCH,LIFE,RISE,MANY;uniform int SIDE,FROM,STEP;layout(location=0) out vec4 o;layout(location=1) out vec4 o2;${FLOW}
void main(){ivec2 f=ivec2(gl_FragCoord.xy);vec4 p=texelFetch(F,f,0),v=texelFetch(G,f,0);o=p;o2=v;ivec3 id=ivec3(f,STEP);
  if(p.w<=0.){o=vec4(0.);o2=vec4(0.);
    // A free one looks at three particles of water, and comes to life where the most air is taken in.
    float best=0.;ivec2 at_=ivec2(0);for(int i=0;i<3;i++){int k=int(h13(id,31+i)*MANY);ivec2 q=ivec2(k%SIDE,k/SIDE);vec4 w=texelFetch(P,q,0);if(w.w<0.||(all(greaterThan(w.xyz,QA))&&all(lessThan(w.xyz,QB))))continue;float a=tri(A,w.xyz,N).x;if(a>best){best=a;at_=q;}}
    if(h13(id,40)>=1.-exp(-best*MUCH*DT*14.))return;vec4 w=texelFetch(P,at_,0);vec3 r=vec3(h13(id,41),h13(id,42),h13(id,43))-.5;o=vec4(w.xyz+r,LIFE*(.35+1.3*h13(id,44)*h13(id,45)));o2=vec4(texelFetch(V,at_,0).xyz+r*.12*length(texelFetch(V,at_,0).xyz),h13(id,46));return;}
  float full=tri(B,p.xyz,N).x;vec3 u=flow(U,p.xyz);
  if(full<.2){v.y-=GRAV/H*DT;v.xyz*=exp(-DT*(.4+1.6*v.w));p.w-=DT*.5;}
  else if(full<.75){if(p.y<2.2&&LO.y>.5&&full<.4)p.w-=DT*2.5;vec3 to=u;to.y+=(.42-full)*-3.;v.xyz=mix(v.xyz,to,1.-exp(-DT*30.));p.w-=DT;}
  else{v.xyz=mix(v.xyz,u+vec3(0.,RISE/H*(.5+v.w),0.),1.-exp(-DT*12.));p.w-=DT*.25;}
  p.xyz+=v.xyz*DT;float d=tri(W,p.xyz,N).w;if(d<0.){vec3 g;for(int i=0;i<3;i++){vec3 e=vec3(0.);e[i]=.6;g[i]=tri(W,p.xyz+e,N).w-tri(W,p.xyz-e,N).w;}p.xyz+=normalize(g+1e-5)*-d;v.xyz*=.5;if(full<.3)p.w-=DT*5.;}
  vec3 lo=vec3(1.02),hi=vec3(N.n)-1.02;for(int i=0;i<3;i++){if(p[i]<lo[i]){if(LO[i]>.5){p[i]=lo[i];v[i]=max(0.,v[i]);if(full<.3)p.w-=DT*5.;}else p.w=0.;}if(p[i]>hi[i]){if(HI[i]>.5){p[i]=hi[i];v[i]=min(0.,v[i]);if(full<.3)p.w-=DT*5.;}else p.w=0.;}}
  o=p;o2=v;}`;
/** Each one as a soft flake. `S` holds how far away the water is at every point of the picture: what lies behind that shines through only a little. */
const FLAKE = `uniform sampler2D F,G,S,B,FI;uniform Grid N,M;uniform vec3 EYE,AX,AY,AZ,SZ,SUN,SUNC,SKY;uniform float TRIM,FADE,LIFE,H,SIZE,ASP,TALL,TALLPX,MURK;uniform int SIDE;out vec4 col;out float kind;out float big;flat out vec4 lace;
void main(){int i=gl_VertexID;ivec2 f=ivec2(i%SIDE,i/SIDE);vec4 p=texelFetch(F,f,0),v=texelFetch(G,f,0);col=lace=vec4(0.);kind=big=0.;gl_PointSize=1.;gl_Position=vec4(9.,9.,9.,1.);if(p.w<=0.||(p.x-1.)*H<TRIM)return;
  vec3 x=(p.xyz-1.)*H-vec3(SZ.x*.5,0.,SZ.z*.5),d=x-EYE;float z=dot(d,AZ);if(z<.02)return;vec2 q=vec2(dot(d,AX)/(TALL*TALL*ASP),dot(d,AY)/(TALL*TALL))/z;float full=tri(B,p.xyz,N).x,air=1.-smoothstep(.1,.3,full),wet=smoothstep(.75,1.,full);
  float wide=SIZE*mix(mix(1.,.8,wet),.3+.3*v.w,air)*(.6+.8*v.w),px=wide/(z*TALL)*TALLPX,size=max(px,1.);float a=min(1.,px*px)*mix(mix(.55,.22,wet),.8,air)*smoothstep(0.,.5,p.w);
  vec2 s=q*.5+.5;float at_=texture(S,s).x,far=length(d);if(at_>0.&&far>at_)a*=exp(-(far-at_)*MURK);
  // On the water it is a scrap of a net of bubbles, flat on the surface. The net opens up as it gets old, and scraps that lie over each other close it.
  float on=(1.-air)*(1.-wet),old=1.-clamp(p.w/LIFE,0.,1.);if(on>.5){px*=4.2*mix(.7,1.25,old);size=max(px,2.);a=min(1.,px*px*.25)*smoothstep(0.,.5,p.w)*mix(.75,.45,old);if(at_>0.&&far>at_+SIZE*6.)a*=exp(-(far-at_-SIZE*6.)*MURK);lace=vec4(v.w,fract(v.w*7.31),old,max(.22,abs(normalize(d).y)));}
  a*=smoothstep(TRIM,TRIM+max(FADE,.25),(p.x-1.)*H+(TRIM>0.||FADE>0.?0.:9.));if(FADE>0.){vec3 e=min(p.xyz-1.,vec3(N.n)-1.-p.xyz)*H;a*=smoothstep(0.,FADE,min(e.x,e.z));}
  // The rest of the water throws a little shade on it.
  float dark=0.;for(int k=1;k<6;k++)dark+=clamp(.6-tri(FI,p.xyz*2.+SUN*float(k)*1.6,M).x,0.,1.);
  col=vec4((SKY*.75+SUNC*.75*exp(-dark*.22))*a,a);kind=air;big=smoothstep(5.,14.,size);gl_PointSize=min(size,64.);gl_Position=vec4(q,0.,1.);}`;
/** Foam and bubbles are brighter at their rim than in their middle, drops of spray are full. */
const SOFT = 'in vec4 col;in float kind;in float big;flat in vec4 lace;uniform sampler2D NET;out vec4 o;void main(){vec2 q=gl_PointCoord*2.-1.;if(lace.w>0.){q.y/=lace.w;float r=dot(q,q);if(r>1.)discard;float t=6.283*lace.x;vec2 c=mat2(cos(t),sin(t),-sin(t),cos(t))*q*.13+lace.xy*vec2(3.7,5.3);float n=textureLod(NET,c,0.).x,m=textureLod(NET,c*.31+.3,2.5).x;float k=smoothstep(.12+lace.z*.6,.5+lace.z*.6,n)*smoothstep(1.,.25,r+(.5-m)*1.6);if(k<=0.)discard;o=col*k;return;}float r=dot(q,q);if(r>1.)discard;float k=1.-r,ring=smoothstep(.15,.7,r)*smoothstep(1.,.8,r);o=col*mix(mix(k*1.1,.35*k+.95*ring,big),k*1.3,kind);}';

/** A picture of a net of bubbles that repeats: bright where walls of bubbles are, dark in the holes. Big holes with small ones between them. */
const NETS = `out vec4 o;vec2 at2(ivec2 c,int m,int s){c=(c%m+m)%m;return vec2(h13(ivec3(c,s),3),h13(ivec3(c,s),4));}
float net(vec2 p,int m,int s){vec2 i=floor(p),f=p-i;float a=9.,b=9.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 g=vec2(x,y),r=g+at2(ivec2(i+g),m,s)-f;float d=length(r);if(d<a){b=a;a=d;}else if(d<b)b=d;}return b-a;}
void main(){vec2 q=u;float a=net(q*16.,16,1),b=net(q*40.,40,2),c=net(q*96.,96,5);float w=max(1.-smoothstep(.0,.55,a),(1.-smoothstep(0.,.5,b))*.8);o=vec4(clamp(w*.85+(1.-smoothstep(0.,.5,c))*.3,0.,1.));}`;
export class Foam {
  private p: Pair; private v: Pair; private air: Tex; private net?: Tex; readonly side: number;
  constructor(private card: Card, n: Grid, most: number) { this.side = Math.ceil(Math.sqrt(most)); this.p = card.pair(this.side, this.side, 'rgba32'); this.v = card.pair(this.side, this.side); this.air = card.tex(n.w, n.h); this.reset(); }
  reset() { this.card.clear(this.p.a, this.p.b, this.v.a, this.v.b); }
  drop() { this.card.free(this.p, this.v, this.air, this.net); }
  get places() { return this.p.a; }
  step(k: Froth, w: Around, dt: number, steps: number) {
    const c = this.card, i = (x: number) => ({ i: x }); c.run(AIR, [this.air], { U: w.U, B: w.B, T: w.T, W: w.W, N: w.N, H: w.H });
    c.run(MOVE, [this.p.b, this.v.b], { F: this.p.a, G: this.v.a, P: w.P, V: w.V, U: w.U, B: w.B, A: this.air, W: w.W, N: w.N, LO: w.LO, HI: w.HI, QA: w.calm?.[0] ?? [0, 0, 0], QB: w.calm?.[1] ?? [0, 0, 0], DT: dt, H: w.H, GRAV: w.gravity, MUCH: k.much, LIFE: k.life, RISE: k.rise, MANY: w.many, SIDE: i(w.side), STEP: i(steps + w.seed * 9973) }); [this.p.a, this.p.b] = [this.p.b, this.p.a]; [this.v.a, this.v.b] = [this.v.b, this.v.a];
  }
  /** Adds them up into a picture: their light, and how much they cover. */
  draw(to: Tex, k: Froth, eye: Record<string, Val>) { if (!this.net) { const g = this.card.g, t = (this.net = this.card.tex(512, 512, 'rgba8')); g.bindTexture(g.TEXTURE_2D, t.t); for (const w of [g.TEXTURE_WRAP_S, g.TEXTURE_WRAP_T]) g.texParameteri(g.TEXTURE_2D, w, g.REPEAT); this.card.run(NETS, [t], {}); } this.card.clear(to); this.card.points(FLAKE, SOFT, this.side ** 2, [to], { ...eye, NET: this.net, LIFE: k.life, F: this.p.a, G: this.v.a, SIDE: { i: this.side }, SIZE: k.size }); }
}
