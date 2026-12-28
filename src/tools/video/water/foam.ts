import { Card, type Grid, type Pair, type Tex, type V3, type Val } from '../fire/grid';
import type { Moment } from '../keep/shelf';

/** White water: spray, foam and bubbles. Little things of their own that the water throws off where streams meet and where it breaks (after Ihmsen and others, 2012). In the air they are spray and fall. On the surface they are foam:
 *  they drift along and burst after a while. Under water they are bubbles and rise. Which of them one is follows from where it is, so each turns into the next by itself. */
export interface Froth { /** How much of it there is, 1 is like real water. */ much: number; /** Seconds that foam lasts. */ life: number; /** Metres that a flake is wide. */ size: number; /** How fast bubbles rise, in metres a second. */ rise: number }
/** What it needs to know of the water. */
export interface Around { /** Particles, how fast they go, and how many there are. */ P: Tex; V: Tex; side: number; many: number; /** Speed of the water in the grid, how full it is, and what would pile up in it. */ U: Tex; B: Tex; T: Tex; W: Tex; N: Grid; H: number; LO: V3; HI: V3; gravity: number; time: number; seed: number; /** Whether water stands up as a wall, as in a waterspout. Foam has to lie on that too. */ steep?: boolean; /** Between these two corners no foam is born: something pushes the water there. */ calm?: [V3, V3] }

/** The layer of foam has this many places along each cube of the flow. */
const FINE = 4;
const FLOW = 'vec3 flow(sampler2D s,vec3 p){return vec3(tri(s,p+vec3(.5,0.,0.),N).x,tri(s,p+vec3(0.,.5,0.),N).y,tri(s,p+vec3(0.,0.,.5),N).z);}';
/** How much air a place takes in: where water is squeezed together or tears apart fast, close to its surface. */
const AIR = `uniform sampler2D U,B,T,W;uniform Grid N;uniform float H,STEEP,NOW;out vec4 o;void main(){ivec3 c=cell(N);o=vec4(0.);vec4 b=get(B,c,N);if(b.x<.08)return;const ivec2 e=ivec2(1,0);
  // What had to be taken out of the flow in this step, and how much it turns.
  float hit=abs(get(T,c,N).y)*H,open=0.;for(int i=0;i<6;i++){ivec3 d=ivec3(0);d[i>>1]=(i&1)*2-1;open=max(open,1.-get(B,c+d,N).x);}
  // Over some centimetres, however small the cubes are, or a finer beach would have less foam.
  int D=H>.012?clamp(int(.05/H+.5),1,4):1;vec3 x=get(U,c+e.xyy*D,N).xyz-get(U,c-e.xyy*D,N).xyz,y=get(U,c+e.yxy*D,N).xyz-get(U,c-e.yxy*D,N).xyz,z=get(U,c+e.yyx*D,N).xyz-get(U,c-e.yyx*D,N).xyz;hit*=sqrt(float(D));vec3 v=(get(U,c,N).xyz+vec3(get(U,c+e.xyy,N).x,get(U,c+e.yxy,N).y,get(U,c+e.yyx,N).z))*.5*H;
  float curl=length(vec3(y.z-z.y,z.x-x.z,x.y-y.x))*.5*H,fast=length(v);o=vec4((smoothstep(.12,1.1,hit)*1.5+smoothstep(.25,1.4,curl)*.7+(b.w>.01?b.z/b.w:0.)*.35*open)*smoothstep(.35,1.6,fast)*(.25+.75*smoothstep(.15,.7,open))*smoothstep(.2,1.4,get(W,c,N).w),0.,0.,1.);
  // The wind of a whirl tears the water white where it goes fast, in gusts.
  if(STEEP>.5){o.x*=.3;vec3 q=vec3(c)*H*1.1;q.y-=NOW*2.5;o.x+=open*smoothstep(3.5,7.5,fast)*(.25+1.6*smoothstep(-.1,.55,noise(q,71)+.4*noise(q*2.7,72)));}}`;
/** Sizes, from a chance between 0 and 1: very many small ones and few big ones, about ten to one from end to end. Bubbles in breaking waves and drops from a splash both fall off so steeply that
 *  there are ten times fewer at twice the size (Deane and Stokes, 2002; Villermaux and Bossa, 2011). The number before the point says where one is: 2 in the air, 4 just fallen in. */
const WIDE = 'float wide_(float v){return .34*inversesqrt(1.-min(fract(v),.999)*.99);}';
const MOVE = `uniform sampler2D LAY;uniform sampler2D F,G,P,V,U,B,A,W;uniform Grid N;uniform vec3 LO,HI,QA,QB;uniform float STEEP,DT,H,GRAV,MUCH,LIFE,RISE,MANY;uniform int SIDE,FROM,STEP;layout(location=0) out vec4 o;layout(location=1) out vec4 o2;${WIDE}${FLOW}
void main(){ivec2 f=ivec2(gl_FragCoord.xy);vec4 p=texelFetch(F,f,0),v=texelFetch(G,f,0);o=p;o2=v;ivec3 id=ivec3(f,STEP);
  if(p.w<=0.){o=vec4(0.);o2=vec4(0.);
    // A free one looks at three particles of water, and comes to life where the most air is taken in.
    float best=0.;ivec2 at_=ivec2(0);for(int i=0;i<3;i++){int k=int(h13(id,31+i)*MANY);ivec2 q=ivec2(k%SIDE,k/SIDE);vec4 w=texelFetch(P,q,0);if(w.w<0.||(all(greaterThan(w.xyz,QA))&&all(lessThan(w.xyz,QB))))continue;float a=tri(A,w.xyz,N).x;if(a>best){best=a;at_=q;}}
    if(h13(id,40)>=1.-exp(-best*MUCH*DT*14.))return;vec4 w=texelFetch(P,at_,0);vec3 r=vec3(h13(id,41),h13(id,42),h13(id,43))-.5,go=texelFetch(V,at_,0).xyz;float h=min(h13(id,46),.999);o=vec4(w.xyz+r,LIFE*(.35+1.3*h13(id,44)*h13(id,45)));
    // Close to the surface about half of them are thrown out of it as drops. What hits the water bounces off it, a few fly far and most do not.
    float full=tri(B,w.xyz,N).x;if(full<.95&&h13(id,47)<(STEEP>.5?.4:.72)){const vec2 e=vec2(1.,0.);vec3 up=-vec3(tri(B,w.xyz+e.xyy,N).x-tri(B,w.xyz-e.xyy,N).x,tri(B,w.xyz+e.yxy,N).x-tri(B,w.xyz-e.yxy,N).x,tri(B,w.xyz+e.yyx,N).x-tri(B,w.xyz-e.yyx,N).x);up=normalize(up+vec3(0.,.35,0.));float s=length(go),far=h13(id,48);go-=up*min(dot(go,up),0.);go=go*.75+normalize(up+r*2.2)*s*(.08+.62*far*far*far*far);o.xyz+=up*(1.2-full);h+=2.;}
    else go+=r*.12*length(go);o2=vec4(go,h);return;}
  float full=tri(B,p.xyz,N).x,big=wide_(v.w);if(v.w>=4.){v.w=fract(v.w);}vec3 u=flow(U,p.xyz);bool fly=v.w>=2.;
  // Foam that is a little above the water it lies on is no spray: it stays, and sinks back onto it.
  if(full<(STEEP>.5?.06:.2)&&!(!fly&&max(tri(B,p.xyz-vec3(0.,1.2,0.),N).x,tri(B,p.xyz-vec3(0.,.6,0.),N).x)>.15)){v.y-=GRAV/H*DT;v.xyz*=exp(-DT*(.15+.75/big));p.w-=DT*.35;/* Where the water has left it lying on sand or stone it bursts, and is no drop. */if(!fly){if(tri(W,p.xyz,N).w<1.5||(p.y<2.5&&LO.y>.5))p.w=min(p.w,LIFE*.3)-DT*5.;else v.w+=2.;}}
  // A drop that falls in is water again. It leaves a ring of waves, and now and then a bubble.
  else if(fly){v.w=fract(v.w)+4.;v.xyz=u;if(h13(id,49)<exp(-LIFE*.45))p.w=min(p.w,DT*1.5);}
  else if(full<.75){/* On a lone splash it bursts at once, on a thin sheet that runs up a shore it lasts. */if((p.y<2.2&&LO.y>.5||tri(W,p.xyz,N).w<1.2)&&full<.45){float m=0.;for(int i=0;i<8;i++){float a=float(i)*.7854;m+=tri(B,p.xyz+vec3(cos(a),0.,sin(a))*(i%2==0?2.:3.2),N).x;}p.w-=DT*mix(6.,.4,smoothstep(.2,1.1,m));}vec3 to=u;to.y+=(.42-full)*-3.;
    // Bubbles on water pull each other together, since each sits in a dent. So foam gathers in rafts and strings, up to where it is dense.
    {vec2 z=vec2(N.n.xz),e=vec2(1.3,0.),q=p.xz/z;vec2 g=vec2(texture(LAY,q+e.xy/z).x-texture(LAY,q-e.xy/z).x,texture(LAY,q+e.yx/z).x-texture(LAY,q-e.yx/z).x);float m=length(g);if(m>1e-3)to.xz+=g/m*min(m*.08,.025)*(1.-smoothstep(.7,1.5,texture(LAY,q).x)*1.6)/H;}
   v.xyz=mix(v.xyz,to,1.-exp(-DT*30.));p.w-=DT;}
  else{v.xyz=mix(v.xyz,u+vec3(0.,RISE/H*(.3+.7*big),0.),1.-exp(-DT*12.));p.w-=DT*.25;}
  // What drifts back to where a paddle pushes would pile up there.
  if(all(greaterThan(p.xyz,QA))&&all(lessThan(p.xyz,QB)))p.w-=DT*3.;
  p.xyz+=v.xyz*DT;float d=tri(W,p.xyz,N).w;if(d<0.){vec3 g;for(int i=0;i<3;i++){vec3 e=vec3(0.);e[i]=.6;g[i]=tri(W,p.xyz+e,N).w-tri(W,p.xyz-e,N).w;}p.xyz+=normalize(g+1e-5)*-d;v.xyz*=.5;if(fly)p.w=0.;}
  vec3 lo=vec3(1.02),hi=vec3(N.n)-1.02;for(int i=0;i<3;i++){if(p[i]<lo[i]){if(LO[i]>.5){p[i]=lo[i];v[i]=max(0.,v[i]);if(fly)p.w=0.;}else p.w=0.;}if(p[i]>hi[i]){if(HI[i]>.5){p[i]=hi[i];v[i]=min(0.,v[i]);if(full<.3)p.w-=DT*5.;}else p.w=0.;}}
  o=p;o2=v;}`;

/** Seen from above, foam is one layer that the water carries. Each flake on the surface adds its share to how much there is at a place. */
const LIE = `uniform sampler2D F,G,B;uniform Grid N;uniform float H,SIZE,LIFE,CELL;uniform int SIDE;flat out float k;${WIDE}void main(){ivec2 f=ivec2(gl_VertexID%SIDE,gl_VertexID/SIDE),z=N.n.xz*${FINE};vec4 p=texelFetch(F,f,0),v=texelFetch(G,f,0);gl_PointSize=1.;gl_Position=vec4(9.,9.,9.,1.);k=0.;if(p.w<=0.||v.w>=2.)return;float full=tri(B,p.xyz,N).x;if(full<.15||full>.93)return;
  float r=SIZE*3.4*sqrt(wide_(v.w))/CELL,w=max(r,2.2);k=r*r/(w*w)*.8*min(1.,p.w/(LIFE*.8))*smoothstep(.93,.7,full);gl_PointSize=2.*w;gl_Position=vec4(p.xz*float(${FINE})/vec2(z)*2.-1.,0.,1.);}`;
const LAIN = 'flat in float k;out vec4 o;void main(){vec2 q=gl_PointCoord*2.-1.;float r=1.-dot(q,q);if(r<=0.)discard;o=vec4(k*r*r);}';
/** On water that stands up, foam cannot be a layer seen from above. There it is kept in the cubes, together with how the water moves. */
const HANG = `uniform sampler2D F,G,B;uniform Grid N;uniform float H,SIZE,LIFE;uniform int SIDE;flat out float k;${WIDE}void main(){ivec2 f=ivec2(gl_VertexID%SIDE,gl_VertexID/SIDE);vec4 p=texelFetch(F,f,0),v=texelFetch(G,f,0);gl_PointSize=1.;gl_Position=vec4(9.,9.,9.,1.);k=0.;if(p.w<=0.||v.w>=2.)return;float r=SIZE*3.4*sqrt(wide_(v.w))/H;k=r*r*1.6*min(1.,p.w/(LIFE*.8));gl_Position=vec4((vec2(at(ivec3(floor(p.xyz)),N))+.5)/vec2(N.n.xy*N.t)*2.-1.,0.,1.);}`;
const HUNG = 'flat in float k;out vec4 o;void main(){o=vec4(k);}';
const EVEN = `uniform sampler2D A,U;uniform Grid N;out vec4 o;${FLOW}void main(){ivec3 c=cell(N);vec3 p=vec3(c)+.5;float s=0.;for(int i=0;i<8;i++)s+=tri(A,p+vec3(i&1,(i>>1)&1,i>>2)-.5,N).x;o=vec4(flow(U,p),s/8.);}`;
/** How far the surface has carried the pattern of the foam. Two of them take turns, so that neither is pulled out of shape for long. */
const CARRY = `uniform sampler2D D,U,B;uniform Grid N;uniform float DT,TI,TURN;out vec4 o;${FLOW}void main(){ivec2 f=ivec2(gl_FragCoord.xy);vec2 q=(vec2(f)+.5)/2.,go=vec2(0.);for(int y=N.n.y-2;y>0;y--)if(get(B,ivec3(ivec2(q),y).xzy,N).x>.4){go=flow(U,vec3(q.x,float(y)+.5,q.y)).xz;break;}
  vec2 z=vec2(N.n.xz);o=texture(D,(q-go*DT)/z)+go.xyxy*DT;vec2 a=fract(vec2(TI,TI+TURN*.5)/TURN),b=fract(vec2(TI-DT,TI-DT+TURN*.5)/TURN);if(a.x<b.x)o.xy=vec2(0.);if(a.y<b.y)o.zw=vec2(0.);}`;
/** Little waves, on a sheet seen from above: how high it is now, and how high it was. Each drop that falls in pushes a dent into it, which runs away as a ring. */
const RING = `uniform sampler2D R;uniform float C,KEEP;out vec4 o;void main(){ivec2 f=ivec2(gl_FragCoord.xy),z=textureSize(R,0)-1;vec2 h=texelFetch(R,f,0).xy;float s=0.;for(int i=0;i<4;i++){ivec2 e=ivec2(0);e[i>>1]=(i&1)*2-1;s+=texelFetch(R,clamp(f+e,ivec2(0),z),0).x;}for(int i=0;i<4;i++)s+=texelFetch(R,clamp(f+ivec2(i&1,i>>1)*2-1,ivec2(0),z),0).x*.5;o=vec4((2.*h.x-h.y+C*(s/6.-h.x)*1.5)*KEEP,h.x*KEEP,0.,0.);}`;
const DENT = `uniform sampler2D F,G;uniform Grid N;uniform float SIZE,CELL;uniform int SIDE;flat out float k;${WIDE}void main(){ivec2 f=ivec2(gl_VertexID%SIDE,gl_VertexID/SIDE);vec4 p=texelFetch(F,f,0),v=texelFetch(G,f,0);gl_PointSize=1.;gl_Position=vec4(9.,9.,9.,1.);k=0.;if(p.w<=0.||v.w<4.)return;float r=SIZE*wide_(v.w)*2.2/CELL,w=clamp(r,1.6,4.);k=-min(r*CELL,CELL*3.)*min(1.,r/w)*.55;gl_PointSize=2.*w;gl_Position=vec4(p.xz/vec2(N.n.xz)*2.-1.,0.,1.);}`;
const DENTED = 'flat in float k;out vec4 o;void main(){vec2 q=gl_PointCoord*2.-1.;float r=1.-dot(q,q);if(r<=0.)discard;o=vec4(vec2(k*r*r),0.,0.);}';

/** Drops in the air and single bubbles. `S` holds how far away the water is at every point of the picture: what lies behind that shines through only a little. */
const FLAKE = `uniform sampler2D F,G,S,B,FI;uniform Grid N,M;uniform vec3 EYE,AX,AY,AZ,SZ,SUN,SUNC,SKY;uniform float BIG,TRIM,FADE,LIFE,H,SIZE,ASP,TALL,TALLPX,MURK,OPEN;uniform int SIDE;flat out vec4 col;flat out vec4 way;flat out vec4 sun;flat out float sort;${WIDE}
void main(){int i=gl_VertexID;ivec2 f=ivec2(i%SIDE,i/SIDE);vec4 p=texelFetch(F,f,0),v=texelFetch(G,f,0);col=way=sun=vec4(0.);sort=0.;gl_PointSize=1.;gl_Position=vec4(9.,9.,9.,1.);if(p.w<=0.||(p.x-1.)*H<TRIM)return;
  float w=wide_(v.w),full=tri(B,p.xyz,N).x;bool fly=v.w>=2.&&v.w<4.,on=!fly&&full<.8;
  // Small bubbles are not worth a point each: on the water they are part of the layer of foam, and under it they make the water white.
  if(!fly&&w<(on?1.5:.9))return;
  vec3 x=(p.xyz-1.)*H-vec3(SZ.x*.5,0.,SZ.z*.5),d=x-EYE,g=v.xyz*H;float z=dot(d,AZ);if(z<.02)return;vec2 T=vec2(TALL*TALL*ASP,TALL*TALL),q=vec2(dot(d,AX),dot(d,AY))/T/z,go=vec2(dot(g,AX),dot(g,AY))/(TALL*TALL)/z*.5*TALLPX*OPEN;
  float px=/* A bubble that floats bursts before it gets wider than half a centimetre or so, and drops of more than that break up. */min(SIZE*(fly?.5:on?1.3:.7)*w,on?.0032:fly?.0022*BIG:1.)/(z*TALL)*TALLPX,wide=max(px,1.),a=min(1.,px*px)*smoothstep(0.,.06,p.w);/* The finest of it is mist. */bool mist=BIG>1.&&fly&&fract(v.w)<.4;if(mist){px=.3*(.5+fract(v.w)*3.)/(z*TALL)*TALLPX;wide=px;a=.045*smoothstep(0.,.5,p.w);}vec2 s=q*.5+.5;float at_=texture(S,s).x,far=length(d);if(at_>0.&&far>at_){if(texture(S,s).y>.5)return;a*=exp(-max(0.,far-at_-(on?SIZE*8.:0.))*MURK);}
  a*=smoothstep(TRIM,TRIM+max(FADE,.25),(p.x-1.)*H+(TRIM>0.||FADE>0.?0.:9.));if(FADE>0.){vec3 e=min(p.xyz-1.,vec3(N.n)-1.-p.xyz)*H;a*=smoothstep(0.,FADE,min(e.x,e.z));}/* A single bubble is seen from close by, however fine the picture is. */if(!fly)a*=smoothstep(.014,.03,px/TALLPX);if(a<.004)return;
  float run=fly?min(length(go),wide*1.4+1.5):0.,size=wide+run;sort=mist?9.:fly?1.:on?2.:3.;if(mist){run=0.;size=wide;}way=vec4(run>.01?go/run:vec2(1.,0.),run/size,wide/size);sun=vec4(dot(SUN,normalize(AX)),dot(SUN,normalize(AY)),-dot(SUN,normalize(AZ)),size);if(on)way=vec4(0.,0.,max(.45,abs(normalize(d).y)),1.);
  float dark=0.;for(int k=1;k<6;k++)dark+=clamp(.6-tri(FI,p.xyz*2.+SUN*float(k)*1.6,M).x,0.,1.);
  // The share of the time that a fast drop is at each place of its streak.
  /* A drop is clear. A small one lets the light through and only glints, so it covers little. */float glint=fly?mix(.22,1.,smoothstep(3.,14.,px)):1.;col=vec4(SKY*(fly?.8:.62)+SUNC*(fly?.2:.5)*exp(-dark*.22),(fly?a*wide/(wide+run*.8):a)*glint);gl_PointSize=min(size,64.);gl_Position=vec4(q,0.,1.);}`;
/** A drop shows what is behind it upside down, with a dark rim and two spots of light, as every ball of water does. A bubble is only a thin skin: clear in the middle and bright at its rim. */
const SOFT = `flat in vec4 col;flat in vec4 way;flat in vec4 sun;flat in float sort;uniform sampler2D RAW;uniform vec3 SKY,SUNC;uniform vec2 RES;out vec4 o;void main(){vec2 q=vec2(gl_PointCoord.x,1.-gl_PointCoord.y)*2.-1.;float a=col.a;
  if(sort<1.5){float l=clamp(dot(q,way.xy),-way.z,way.z);vec2 c=(q-way.xy*l)/way.w;float r=dot(c,c);if(r>1.)discard;float wide=sun.w*way.w;if(wide<2.5){o=vec4(col.rgb,1.)*a*(1.-r)*mix(.55,1.3,smoothstep(1.,2.5,wide));return;}
    float z=sqrt(1.-r);vec3 n=vec3(c,z);vec4 b=textureLod(RAW,gl_FragCoord.xy/RES-c*(.5+r)*(6.+wide)/RES,1.);vec3 s=mix(SKY*mix(.95,.3,smoothstep(-.6,.6,c.y)),b.rgb,min(b.a,1.));s*=mix(.45,1.05,smoothstep(0.,.55,z));/* From further away the bright spots are too small to be seen as such. */s+=SUNC*mix(.08,1.,smoothstep(6.,18.,wide))*(pow(max(dot(n,normalize(sun.xyz+vec3(0.,0.,1.))),0.),50.)*5.+pow(max(dot(n,normalize(vec3(-sun.xy,.6))),0.),8.)*.55);o=vec4(s,1.)*a*3.*smoothstep(1.,.75,r)*mix(1.,smoothstep(1.,.35,abs(l)/max(way.z,.01)),min(way.z*1.6,1.));return;}
  if(sort>8.){float m=max(0.,1.-dot(q,q));o=vec4(col.rgb,1.)*a*m*m;return;}
  float flat_=sort<2.5?way.z:1.;q.y/=flat_;float r=dot(q,q);if(r>1.)discard;float z=sqrt(1.-r),rim=pow(1.-z,2.2),edge=smoothstep(1.,.9,r);vec3 n=vec3(q,z);float hot=pow(max(dot(n,normalize(sun.xyz+vec3(0.,0.,1.))),0.),70.)+.35*pow(max(dot(n,normalize(vec3(-sun.xy,1.2))),0.),40.);float k=(sort<2.5?.06+.75*rim:.02+.4*rim)*edge;o=(vec4(col.rgb*1.15,1.)*k+vec4(SUNC*2.,1.)*hot*.8)*a;}`;

/** A picture of a net of bubbles that repeats: bright where walls of bubbles are, dark in the holes. Big holes with small ones between them. */
const NETS = `out vec4 o;vec2 at2(ivec2 c,int m,int s){c=(c%m+m)%m;return vec2(h13(ivec3(c,s),3),h13(ivec3(c,s),4));}
float net(vec2 p,int m,int s){vec2 i=floor(p),f=p-i;float a=9.,b=9.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 g=vec2(x,y),r=g+at2(ivec2(i+g),m,s)-f;float d=length(r);if(d<a){b=a;a=d;}else if(d<b)b=d;}return b-a;}
float all_(vec2 q){float a=net(q*16.,16,1),b=net(q*40.,40,2),c=net(q*96.,96,5);float w=max(1.-smoothstep(.0,.55,a),(1.-smoothstep(0.,.5,b))*.8);return clamp(w*.85+(1.-smoothstep(0.,.5,c))*.3,0.,1.);}
// The pattern, and which way it leans.
void main(){float a=all_(u);vec2 e=vec2(1./256.,0.);o=vec4(a,vec2(all_(u+e)-a,all_(u+e.yx)-a)*.5+.5,1.);}`;
/** Seconds after which the pattern of the foam starts anew. A second one starts more often, for where the water pulls the first out of shape. */
const TURN = 3, SOON = 0.7;
export class Foam {
  private p: Pair; private v: Pair; private air: Tex; private net?: Tex; private layer: Tex; private way: Pair; private soon: Pair; private rings: Pair; private at: number; private hung?: [Tex, Tex]; readonly side: number;
  constructor(private card: Card, private n: Grid, most: number) { this.side = Math.ceil(Math.sqrt(most)); this.p = card.pair(this.side, this.side, 'rgba32'); this.v = card.pair(this.side, this.side); this.air = card.tex(n.w, n.h); this.at = 0; const [x, , z] = n.n; this.layer = card.tex(x * FINE, z * FINE); this.way = card.pair(x * 2, z * 2); this.soon = card.pair(x * 2, z * 2); this.rings = card.pair(x * 2, z * 2); this.reset(); }
  reset() { this.card.clear(this.p.a, this.p.b, this.v.a, this.v.b, this.air, this.layer, this.way.a, this.way.b, this.soon.a, this.soon.b, this.rings.a, this.rings.b); }
  save(): Moment { const now = () => [this.p.a, this.v.a, this.air, this.layer, this.way.a, this.soon.a, this.rings.a], { l, bytes } = this.card.twins(now()), { at } = this; return { bytes, load: () => { this.reset(); const to = now(); l.forEach((x, i) => this.card.copy(x, to[i])); this.at = at; }, drop: () => this.card.free(...l) }; }
  /** How many bytes that takes. */ get weight() { return this.side ** 2 * 24 + this.n.w * this.n.h * 8 + this.layer.w * this.layer.h * 8 + this.way.a.w * this.way.a.h * 24; }
  drop() { this.card.free(this.p, this.v, this.air, this.net, this.layer, this.way, this.soon, this.rings, ...(this.hung ?? [])); }
  get places() { return this.p.a; }
  /** Where the water takes in air. */ get stirred() { return this.air; }
  step(k: Froth, w: Around, dt: number, steps: number) {
    const c = this.card, i = (x: number) => ({ i: x }), N = w.N, SIDE = i(this.side), H = w.H; this.at = w.time; c.run(AIR, [this.air], { U: w.U, B: w.B, T: w.T, W: w.W, N, H, STEEP: w.steep ? 1 : 0, NOW: w.time });
    c.run(MOVE, [this.p.b, this.v.b], { STEEP: w.steep ? 1 : 0, LAY: this.layer, F: this.p.a, G: this.v.a, P: w.P, V: w.V, U: w.U, B: w.B, A: this.air, W: w.W, N, LO: w.LO, HI: w.HI, QA: w.calm?.[0] ?? [0, 0, 0], QB: w.calm?.[1] ?? [0, 0, 0], DT: dt, H, GRAV: w.gravity, MUCH: k.much, LIFE: k.life, RISE: k.rise, MANY: w.many, SIDE: i(w.side), STEP: i(steps + w.seed * 9973) }); [this.p.a, this.p.b] = [this.p.b, this.p.a]; [this.v.a, this.v.b] = [this.v.b, this.v.a];
    c.clear(this.layer); c.points(LIE, LAIN, this.side ** 2, [this.layer], { F: this.p.a, G: this.v.a, B: w.B, N, H, SIZE: k.size, LIFE: k.life, CELL: H / FINE, SIDE });
    if (w.steep) { this.hung ??= [c.tex(this.n.w, this.n.h), c.tex(this.n.w, this.n.h)]; const [a, b] = this.hung; c.clear(a); c.points(HANG, HUNG, this.side ** 2, [a], { F: this.p.a, G: this.v.a, N, H, SIZE: k.size, LIFE: k.life, SIDE }); c.run(EVEN, [b], { A: a, U: w.U, N }); }
    for (const [way, TURN_] of [[this.way, TURN], [this.soon, SOON]] as const) c.turn(CARRY, way, 'D', { U: w.U, B: w.B, N, DT: dt, TI: w.time, TURN: TURN_ });
    // Waves this short run about a third of a metre a second. In one go they may not run further than from cube to cube.
    const cell = H / 2, far = (0.32 * dt) / cell, goes = Math.min(3, Math.max(1, Math.ceil(far / 0.75))), C = Math.min(0.6, (far / goes) ** 2); c.points(DENT, DENTED, this.side ** 2, [this.rings.a], { F: this.p.a, G: this.v.a, N, SIZE: k.size, CELL: cell, SIDE }); for (let j = 0; j < goes; j++) c.turn(RING, this.rings, 'R', { C, KEEP: Math.exp((-dt / goes) * 1.6) });
  }
  /** What the water is drawn with: the layer of foam, how it has moved, its pattern, and rings on the water. */
  seen(k: Froth): Record<string, Val> { if (!this.net) { const g = this.card.g, t = (this.net = this.card.tex(512, 512, 'rgba8')); g.bindTexture(g.TEXTURE_2D, t.t); for (const w of [g.TEXTURE_WRAP_S, g.TEXTURE_WRAP_T]) g.texParameteri(g.TEXTURE_2D, w, g.REPEAT); this.card.run(NETS, [t], {}); g.bindTexture(g.TEXTURE_2D, t.t); g.generateMipmap(g.TEXTURE_2D); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR); } const turns = (s: number) => Math.abs(2 * ((this.at / s) % 1) - 1); return { LAY: this.layer, WAY: this.way.a, SOON: this.soon.a, NET: this.net, RIN: this.rings.a, NETM: k.size * 32, TURNS: turns(TURN), TURNS2: turns(SOON), FOAMY: 1, ...(this.hung && { HUNG: this.hung[1], STEEP: 1 }) }; }
  /** Adds the drops and bubbles up into a picture: their light, and how much they cover. */
  draw(to: Tex, k: Froth, eye: Record<string, Val>) { this.card.clear(to); this.card.points(FLAKE, SOFT, this.side ** 2, [to], { ...eye, /* In a whirl metres high, what flies is not single drops but puffs of them. */ BIG: this.hung ? 9 : 1, LIFE: k.life, F: this.p.a, G: this.v.a, SIDE: { i: this.side }, SIZE: k.size, OPEN: 1 / 700, RES: [to.w, to.h] }); }
}
