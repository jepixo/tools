import { Focus } from './focus';
import { type Gpu, HEAD, type Tex, type Val, once } from './gpu';
import { BOUNCE, FILM, GATHERED, GRAIN, LAMPS, POINT, ROOM, VEIL } from './light';
import { BURNING, isCloth, MOST, TABLE, tabled } from './later';
import { SURFACE } from './real';
import { CELLS, type Around } from './room';
import type { Scene } from './scene';
import { holed, placed, stuffed, VERT, type M4, type Sight, type Stage } from './stage';
import { type Forest, RAYS } from './tree';

/** The ray traced look. Things are drawn once the usual way to find what each point shows, and from there on light is followed back as it bounces.
 *  It works in passes, and each pass in tiles that are as large as the graphics card can take in the time there is. What was gathered stays, so it can stop and carry on at any moment. */
const TURN = 'vec2 fold(vec3 n){n/=abs(n.x)+abs(n.y)+abs(n.z);vec2 q=n.xz;if(n.y<0.)q=(1.-abs(q.yx))*vec2(q.x<0.?-1.:1.,q.y<0.?-1.:1.);return q;}vec3 unfold(vec2 q){vec3 n=vec3(q.x,1.-abs(q.x)-abs(q.y),q.y);if(n.y<0.)n.xz=(1.-abs(n.zx))*vec2(n.x<0.?-1.:1.,n.z<0.?-1.:1.);return normalize(n);}\n';
/** Numbers that look like chance but fill a square evenly (Sobol, with Owen's scrambling done by a hash, after Burley 2020). */
const DICE = `uint SEEDP,SEEDI,SEEDD;uint mix32(uint x){x^=x>>16;x*=0x7feb352du;x^=x>>15;x*=0x846ca68bu;x^=x>>16;return x;}
uint flip(uint x){x=((x>>1)&0x55555555u)|((x&0x55555555u)<<1);x=((x>>2)&0x33333333u)|((x&0x33333333u)<<2);x=((x>>4)&0x0f0f0f0fu)|((x&0x0f0f0f0fu)<<4);x=((x>>8)&0x00ff00ffu)|((x&0x00ff00ffu)<<8);return (x>>16)|(x<<16);}
uint owen(uint x,uint s){x=flip(x);x+=s;x^=x*0x6c50b47cu;x^=x*0xb82f1e52u;x^=x*0xc7afe638u;x^=x*0x8d22f6e6u;return flip(x);}
vec2 dice(){uint s=mix32(SEEDP+SEEDD*0x9e3779b9u);SEEDD++;uint i=owen(SEEDI,s),y=0u,v=0x80000000u,j=i;for(int k=0;k<32&&j!=0u;k++){if((j&1u)!=0u)y^=v;j>>=1;v^=v>>1;}return vec2(owen(flip(i),mix32(s^0xa511e9b3u))>>8,owen(y,mix32(s^0x63d83595u))>>8)/16777216.;}
`;
/** The first look: where each point is, which way it faces, and what it is made of. */
const FIRST_ = (cloth: boolean, holed: boolean, pic = false) => `${HEAD}${POINT}${TURN}${SURFACE(cloth, pic, holed)}uniform float ID,PASS;layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;layout(location=2) out vec4 o2;layout(location=3) out vec4 o3;
void main(){Pt s=surface();if(s.sheer>0.${holed ? '||HOLE<1.' : ''}){float f=abs(dot(s.g,s.v)),see=mix(1.-s.sheer,1.,pow(1.-f,2.5))${holed ? '*HOLE' : ''},r=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy)+PASS*5.588238,vec2(.06711056,.00583715))));if(r>see)discard;}
  vec3 x=spin(s.n),y=cross(s.n,x);float turn=fract(atan(dot(s.t,y),dot(s.t,x))/3.14159265+1.);o0=vec4(s.p,1.+ID+turn*.99);o1=vec4(fold(s.n),fold(s.g));o2=vec4(sqrt(clamp(s.base,0.,1.)),s.metal);o3=vec4(s.rough,s.fuzz,s.silk,s.through);}`;
const FIRST = once(FIRST_);
const WALK = `${HEAD}${GRAIN}${POINT}${TURN}${ROOM}uniform sampler2D ROOM0,PICKS;${BOUNCE}${LAMPS}${RAYS}/*FIRE*/${TABLE}${GATHERED}${VEIL}${DICE}
in vec2 u;uniform sampler2D G0,G1,G2,G3;uniform vec3 EYE,AX,AY,AZ;uniform vec2 JIT;uniform int PASS,TIMES,BEHIND,CATCH;uniform float DARK,SLIP;layout(location=0) out vec4 o;layout(location=1) out vec4 alb;layout(location=2) out vec4 gui;
vec3 cone(vec3 z,float tan_,vec2 r){vec3 x=spin(z),y=cross(z,x);float a=r.x*6.2831853,q=sqrt(r.y)*tan_;return normalize(z+(x*cos(a)+y*sin(a))*q);}
/** One side the surroundings mostly shine from, and how likely it was. */
vec3 bright(vec2 r,vec2 q,out float p){int i=int(r.x*4096.);vec2 c=texelFetch(PICKS,ivec2(i&63,i>>6),0).xy;vec2 w=(c+vec2(fract(r.x*4096.)*.0+q.x,q.y))/vec2(${CELLS[0]}.,${CELLS[1]}.);float a=(w.x-.5)*6.2831853,b=(w.y-.5)*3.14159265;vec3 d=vec3(sin(a)*cos(b),sin(b),cos(a)*cos(b));p=textureLod(ROOM0,w,0.).a;return d;}
vec4 around(vec3 d){return textureLod(ROOM0,turn2(d),0.);}
/** Which way light may have come, off tiny bumps (after Heitz, 2018), and how likely that is. */
vec3 bump(vec3 v,vec2 a,vec2 r){vec3 h=normalize(vec3(a*v.xy,v.z));float l=dot(h.xy,h.xy);vec3 x=l>1e-9?vec3(-h.y,h.x,0.)/sqrt(l):vec3(1.,0.,0.),y=cross(h,x);float q=sqrt(r.x),f=6.2831853*r.y,p=q*cos(f),w=q*sin(f),s=.5*(1.+h.z);w=(1.-s)*sqrt(max(1.-p*p,0.))+s*w;vec3 n=x*p+y*w+h*sqrt(max(1.-p*p-w*w,0.));return normalize(vec3(a*n.xy,max(n.z,1e-6)));}
float likely(Pt s,vec3 l,vec3 odds){float nl=dot(s.n,l),p=0.;if(dot(s.g,l)<0.||nl<=0.)return s.through>0.?odds.z*max(-dot(s.g,l),0.)/PI:0.;vec3 h=normalize(s.v+l),b=cross(s.n,s.t);p=odds.y*nl/PI;
  for(int k=0;k<2;k++){float w=k==0?odds.x*(1.-s.coat*.4):odds.x*s.coat*.4;if(w<=0.)continue;vec2 a=k==0?wide2(s,0.):vec2(.004);vec3 vv=vec3(dot(s.v,s.t),dot(s.v,b),max(dot(s.v,s.n),1e-3)),hh=vec3(dot(h,s.t),dot(h,b),dot(h,s.n));vec3 q=vec3(hh.xy/a,hh.z);float d=1./(PI*a.x*a.y*pow(dot(q,q),2.)),g=2.*vv.z/(vv.z+length(vec3(a*vv.xy,vv.z)));p+=w*d*g/(4.*vv.z);}return p;}
/** What a surface throws towards the viewer of light that comes from a side. */
vec3 thrown(Pt s,vec3 l){float side=dot(s.g,l);if(side<=0.){if(s.through<=0.)return vec3(0.);return -side*s.through*s.base*mix(vec3(1.),s.base/max(max(s.base.r,max(s.base.g,s.base.b)),.05),.5);}vec3 a,b;answer(s,l,0.,a,b);return a*(1.-s.through*.35)+b;}
/** Gathered light has no grain, and would lose its fine lines with the grain of the rest. So it is taken out before, as the colours of things are, and comes back after. */
vec3 lines(vec3 p,vec3 n){vec3 l=vec3(0.),f=vec3(0.);if(CAUS==0)return vec3(1.);for(int i=0;i<MANY;i++){float q;vec4 m=lamp(i,p,q);vec3 c=LC[i].rgb*max(dot(n,m.xyz),0.)*m.w;f+=c;l+=c*gathered(i,p);}return 1.+min(l/(sky(n)+f*.3+.02),vec3(20.));}
/** What lies behind glass or water guides how grain is taken out there, so it keeps its own edges. Always the same way for one ray, as a guide with grain of its own would be none. */
void behind(Pt s,int id,float far){vec3 p=s.p,d=-s.v,n=s.n,g=s.n,a=vec3(1.);float c0=abs(dot(n,d)),b0=TT(2,id).z,k0=(1.-b0)/(1.+b0),k=k0*k0+(1.-k0*k0)*pow(1.-c0,5.);for(int i=0;i<4;i++){float bend=TT(2,id).z;bool leaves=dot(n,d)>0.;vec3 m=leaves?-n:n,e=refract(d,m,leaves?bend:1./bend);d=normalize(dot(e,e)<.01?reflect(d,m):e);p-=d*SLIP*.02;LEFT_=id;CLOSE_=SLIP*.05;Hit h=meet(p,d,1e4,.5);LEFT_=-1;float f=below(p,d);if(f>0.&&(h.stuff<0||f<h.t)&&fades(p+d*f)>.01&&CATCH==0){far+=f;g=vec3(0.,d.y<0.?1.:-1.,0.);a=earth().base*lines(p+d*f,g);break;}if(h.stuff<0)break;far+=h.t;p+=d*h.t;id=h.stuff;n=h.n;Pt q=made(id);if(q.clear<.5){g=dot(h.g,d)>0.?-n:n;a=max(q.base*(1.-q.metal)+q.metal*q.base,vec3(.02))*mix(lines(p,g),vec3(1.),q.metal);break;}}alb=vec4(max(mix(a,vec3(1.),k),.02),1.);gui=vec4(normalize(mix(g,s.n,clamp(k,.1,.9))+1e-5),far);}
void main(){ivec2 px=ivec2(gl_FragCoord.xy);SEEDP=mix32(uint(px.x)+mix32(uint(px.y)*0x1f123bb5u));SEEDI=uint(PASS);SEEDD=0u;vec2 q=u*2.-1.+JIT;vec3 ray=normalize(AZ+AX*q.x+AY*q.y),from=EYE;alb=vec4(1.);gui=vec4(0.);
  vec4 g0=texelFetch(G0,px,0);Pt s;int id=-1;bool hit=g0.w>.5;float t=hit?length(g0.xyz-EYE):1e9,e=below(EYE,ray);vec3 sum=vec3(0.),thr=vec3(1.);float cover=1.;bool floor_=false;
  if(e>0.&&e<t){vec3 p=EYE+ray*e;if(CATCH>0||fades(p)>0.){hit=true;floor_=true;s=earth();s.p=p;s.n=s.g=vec3(0.,ray.y<0.?1.:-1.,0.);s.t=vec3(1.,0.,0.);t=e;}}
  if(!hit){if(BEHIND>0)o=vec4(/*SKY*/backdrop(ray)/*SKY*/,1.);else o=alb=vec4(0.);return;}
  if(!floor_){vec4 g1=texelFetch(G1,px,0),g2=texelFetch(G2,px,0),g3=texelFetch(G3,px,0);id=int(g0.w)-1;s=made(id);s.p=g0.xyz;s.n=unfold(g1.xy);s.g=unfold(g1.zw);s.base=g2.rgb*g2.rgb;s.metal=g2.a;s.rough=g3.x;s.fuzz=g3.y;s.silk=g3.z;s.through=g3.w;vec3 x=spin(s.n);float a=(fract(g0.w)/.99-0.)*PI;s.t=x*cos(a)+cross(s.n,x)*sin(a);}
  s.v=-ray;
  float held=!floor_&&TT(2,id).w<0.?-TT(2,id).w:0.;if(held>0.||(floor_&&CATCH>0)){vec3 full=sky(s.n),got=vec3(0.);for(int i=0;i<MANY;i++){float f;vec4 l=lamp(i,s.p,f);float c=max(dot(s.n,l.xyz),0.)*l.w;full+=LC[i].rgb*c;vec3 d=LP[i].w<.5?cone(l.xyz,LA[i].w,dice()):cone(l.xyz,(LP[i].w>1.5?.1:LA[i].w)/f,dice());if(c>0.){SHUT=CAUS;got+=LC[i].rgb*c*(open(s.p+s.n*SLIP*.005,d,f,.5)*VEILING(i,s.p)+gathered(i,s.p));SHUT=0;}}float p;vec3 d=bright(dice(),dice(),p);if(d.y>0.)got+=min(around(d).rgb*d.y/(PI*max(p,1e-4)),vec3(20.))*open(s.p+s.n*SLIP*.005,d,1e4,.5);float k=1.-dot(got,vec3(.333))/max(dot(full,vec3(.333)),1e-4);o=vec4(max(got-full,0.)*.3,held>0.?k*held:k*DARK*fades(s.p));gui=vec4(s.n,t);return;}
  float fog=1.;vec3 back=vec3(0.);if(floor_){fog=fades(s.p);back=backdrop(ray);}
  bool clear_=s.clear>.5;alb=vec4(clear_?vec3(1.):max(s.base*(1.-s.metal)+gleam(f0Of(s),s.rough,max(dot(s.n,s.v),0.)),.02)*(clear_||s.metal>.5?vec3(1.):lines(s.p,s.n)),1.);gui=vec4(s.n,t);bool soft=false,soft_=false,straight=BEHIND==0;if(clear_)behind(s,id,t);
  for(int b=0;b<=TIMES;b++){if(id>=0)sum+=thr*TT(3,id).rgb;float slip=id<0?SLIP*.005:SLIP*(b==0?TT(3,id).a:.05);
    if(s.clear>.5){if(b==0)for(int i=0;i<MANY;i++){float f;vec4 l=lamp(i,s.p,f);if(l.w<=0.||dot(s.g,l.xyz)<=0.)continue;vec3 x,y;Pt q=s;q.rough=max(q.rough,.03);answer(q,l.xyz,LP[i].w<.5?LA[i].w*.5:.5*min(.25,(LP[i].w>1.5?.1:LA[i].w)/f),x,y);SHUT=0;if(LP[i].w<.5||LP[i].w>1.5||LC[i].w<=0.)sum+=y*LC[i].rgb*l.w*open(s.p+s.g*SLIP*.02,l.xyz,f,.5)*VEILING(i,s.p);}vec2 r=dice();float bend=TT(2,id).z,c=dot(s.n,s.v);bool in_=c<0.;vec3 n=in_?-s.n:s.n;c=abs(c);if(s.rough>.02){vec3 x=spin(n),y=cross(n,x),v=vec3(dot(s.v,x),dot(s.v,y),c),h=bump(v,vec2(s.rough*s.rough),dice());n=normalize(x*h.x+y*h.y+n*h.z);c=max(dot(n,s.v),1e-3);}float k0=(1.-bend)/(1.+bend);k0*=k0;float eta=in_?bend:1./bend,s2=eta*eta*(1.-c*c),ct=sqrt(max(1.-s2,0.)),k=s2>=1.?1.:k0+(1.-k0)*pow(1.-(in_?ct:c),5.);vec3 d;if(r.x<k){d=reflect(-s.v,n);straight=false;}else d=normalize(refract(-s.v,n,eta));
      from=s.p-d*SLIP*.02;ray=d;if(b==TIMES){sum+=thr*room(d,.3);break;}}
    else{
      vec3 r=vec3(dice(),dice().x);float w=0.;
      for(int i=0;i<MANY;i++){float f;vec4 l=lamp(i,s.p,f);if(l.w<=0.)continue;vec2 z=dice();vec3 d=LP[i].w<.5?cone(l.xyz,LA[i].w,z):cone(l.xyz,(LP[i].w>1.5?.1:LA[i].w)/f,z);float side=dot(s.g,d);if(side<=0.&&s.through<=0.)continue;vec3 a=thrown(s,d);float more=LP[i].w<.5?LA[i].w*.5:.5*min(.25,(LP[i].w>1.5?.1:LA[i].w)/f);if(side>0.){vec3 x,y;answer(s,l.xyz,more,x,y);if(LP[i].w>.5&&LP[i].w<1.5&&LC[i].w>0.&&!soft_&&s.rough<=.35)y=vec3(0.);a=x*(1.-s.through*.35)+y;}a*=LC[i].rgb*l.w;if(max(a.r,max(a.g,a.b))<1e-5)continue;SHUT=CAUS;vec3 c=thr*a*(open(s.p+(side>0.?s.g:-s.g)*slip,d,f,z.x)*VEILING(i,s.p)+(side>0.?gathered(i,s.p):vec3(0.)));SHUT=0;sum+=b>0?min(c,vec3(3.)):c;}
      // Of all that is around, one bright side is asked on purpose, and one is found by chance. Each counts as much as it is good at.
      float nv=max(dot(s.n,s.v),1e-3);vec3 gl=gleam(f0Of(s),s.rough,nv);float ps=dot(gl,vec3(.333))+s.coat*(.04+.96*pow(1.-nv,5.)),pd=dot(s.base,vec3(.333))*(1.-s.metal)+s.fuzz*.15,pt=s.through*dot(s.base,vec3(.333))*.6;vec3 odds=vec3(ps,pd,pt)/max(ps+pd+pt,1e-4);odds.x=clamp(odds.x,.1,1.);odds/=odds.x+odds.y+odds.z;
      float p;vec3 d=bright(dice(),dice(),p);vec3 a=thrown(s,d);if(p>0.&&max(a.r,max(a.g,a.b))>1e-5){float m=likely(s,d,odds);vec3 c=thr*a/PI*around(d).rgb*p/(p*p+m*m)*open(s.p+(dot(s.g,d)>0.?s.g:-s.g)*slip,d,1e4,r.z);sum+=min(c,vec3(b>0?3.:40.));}
      vec3 bt=cross(s.n,s.t);if(r.z<odds.x){vec2 a2=wide2(s,0.);if(s.coat>0.&&dice().x<s.coat*.4)a2=vec2(.004);vec3 v=vec3(dot(s.v,s.t),dot(s.v,bt),max(dot(s.v,s.n),1e-3)),h=bump(v,a2,r.xy);h=s.t*h.x+bt*h.y+s.n*h.z;d=reflect(-s.v,h);}else{float c=sqrt(1.-r.x),k=sqrt(r.x),f=r.y*6.2831853;vec3 n=r.z<odds.x+odds.y?s.n:-s.g;vec3 x=spin(n);d=normalize((x*cos(f)+cross(n,x)*sin(f))*k+n*c);}
      float m=likely(s,d,odds);if(m<=0.)break;thr*=thrown(s,d)/PI/m;if(!(max(thr.r,max(thr.g,thr.b))>1e-4))break;w=m;soft=true;soft_=soft_||r.z>=odds.x||s.rough>.35;ray=d;from=s.p+(dot(s.g,d)>0.?s.g:-s.g)*slip;
      if(b==TIMES)break;
      if(b>1){float k=min(max(thr.r,max(thr.g,thr.b)),.95);if(dice().x>k)break;thr/=k;}
      // The next thing.
      Hit h=meet(from,ray,1e4,dice().x);float e2=below(from,ray);vec3 hp=from+ray*h.t;/* Its lamp lights what is dull, so only what shines asks for the flames. */if(!soft_){vec4 y=burning(from,ray,e2>0.?min(e2,h.t):h.t);sum+=thr*y.rgb;thr*=1.-y.a;}if(e2>0.&&e2<h.t){vec3 p2=from+ray*e2;float k=CATCH>0?0.:fades(p2);if(k>.01){h.t=e2;id=-1;s=earth();s.p=p2;s.n=s.g=vec3(0.,ray.y<0.?1.:-1.,0.);s.t=vec3(1.,0.,0.);s.v=-ray;continue;}}
      if(h.stuff<0){vec4 l=around(ray);sum+=min(thr*l.rgb*w*w/(w*w+l.a*l.a),vec3(b>0?3.:40.));break;}
      id=h.stuff;s=made(id);s.p=hp;s.v=-ray;s.n=h.n;s.g=h.g;if(s.clear<.5&&dot(s.g,ray)>0.){s.g=-s.g;s.n=-s.n;}if(s.clear<.5&&dot(s.n,s.v)<.01)s.n=normalize(s.n+s.v*(.02-dot(s.n,s.v)));s.t=spin(s.n);if(s.clear<.5)s.rough=max(s.rough,b>0||soft_?.35:.1);continue;}
    // Out of glass or into it.
    LEFT_=id;CLOSE_=SLIP*.05;Hit h=meet(from,ray,1e4,dice().x);LEFT_=-1;float e2=below(from,ray);if(!soft_){vec4 y=burning(from,ray,e2>0.?min(e2,h.t):h.t);sum+=thr*y.rgb;thr*=1.-y.a;}if(id>=0&&dot(ray,s.g)<0.&&h.stuff>=0)thr*=exp(-TT(2,id).w*(1.-TT(0,id).rgb)*h.t*3.);if(e2>0.&&e2<h.t&&fades(from+ray*e2)>.01&&CATCH==0){id=-1;s=earth();s.p=from+ray*e2;s.n=s.g=vec3(0.,ray.y<0.?1.:-1.,0.);s.t=vec3(1.,0.,0.);s.v=-ray;continue;}
    if(h.stuff<0){if(straight&&!soft){cover=1.-dot(thr,vec3(.3333));break;}sum+=thr*(b==0&&!soft&&BEHIND>0?backdrop(ray):min(around(ray).rgb,vec3(soft?6.:60.)));break;}id=h.stuff;s=made(id);s.p=from+ray*h.t;s.v=-ray;s.n=h.n;s.g=h.g;if(s.clear<.5&&dot(s.g,ray)>0.){s.g=-s.g;s.n=-s.n;}s.t=spin(s.n);}
  if(!(sum.r+sum.g+sum.b<1e6))sum=vec3(0.);o=vec4(mix(back,sum,fog),cover);}`;
const walk_ = (cloudy: boolean, burns: boolean) => { const w = WALK.replace('/*FIRE*/', BURNING(burns)); return cloudy ? w.replace('/*SKY*/backdrop(ray)/*SKY*/', 'clouds(ray,backdrop(ray),false)') : w; };
const walk = once(walk_);
/** Adds a finished pass to the mean of those before it. */
const GATHER = `uniform sampler2D A0,A1,A2,N0,N1,N2;uniform float K;layout(location=0) out vec4 a;layout(location=1) out vec4 b;layout(location=2) out vec4 c;void main(){ivec2 p=ivec2(gl_FragCoord.xy);a=mix(texelFetch(A0,p,0),texelFetch(N0,p,0),K);b=mix(texelFetch(A1,p,0),texelFetch(N1,p,0),K);c=mix(texelFetch(A2,p,0),texelFetch(N2,p,0),K);}`;
/** Takes grain out of the light. Each point becomes the mean of points around it that lie on the same surface and face the same way (Dammertz and others, 2010). The colours of things are taken out before and come back after, so prints and threads stay sharp. */
const CALM = `uniform sampler2D S,G;uniform int W;uniform float SIG,ZED;out vec4 o;float lum(vec3 c){return dot(c,vec3(.3,.6,.1));}void main(){ivec2 p=ivec2(gl_FragCoord.xy),z=textureSize(S,0)-1;vec4 m=texelFetch(S,p,0),g=texelFetch(G,p,0);if(g.w<=0.){o=m;return;}
  float mean=0.,k0=0.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec4 q=texelFetch(S,clamp(p+ivec2(x,y)*W,ivec2(0),z),0);mean+=lum(q.rgb);k0++;}mean/=k0;vec4 s=vec4(0.);float w=0.;
  for(int y=-2;y<3;y++)for(int x=-2;x<3;x++){ivec2 e=p+ivec2(x,y)*W;if(any(lessThan(e,ivec2(0)))||any(greaterThan(e,z)))continue;vec4 q=texelFetch(S,e,0),h=texelFetch(G,e,0);if(h.w<=0.)continue;float a=(x==0?.375:abs(x)==1?.25:.0625)*(y==0?.375:abs(y)==1?.25:.0625),n=max(dot(normalize(g.xyz+1e-6),normalize(h.xyz+1e-6)),0.);n*=n;n*=n;n*=n;n*=n;n*=n;float d=abs(g.w-h.w)/(ZED*g.w*float(W)*length(vec2(x,y))+1e-5),l=abs(lum(m.rgb)-lum(q.rgb))/(SIG*(mean+.02));a*=n*exp(-d-l);s+=q*a;w+=a;}o=w>1e-5?s/w:m;}`;
/** Takes the colours of things out of the light. A point that is far brighter than all around it was hit by a rare ray: it only counts as much as its neighbours. */
const APART = 'uniform sampler2D S,A;uniform int FEW;out vec4 o;vec4 at(ivec2 p){vec4 s=texelFetch(S,p,0);return s/max(texelFetch(A,p,0),vec4(.02));}void main(){ivec2 p=ivec2(gl_FragCoord.xy),z=textureSize(S,0)-1;o=at(p);if(FEW>0){float m=0.,n=0.,l=dot(o.rgb,vec3(.3,.6,.1));for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){if(x==0&&y==0)continue;float k=dot(at(clamp(p+ivec2(x,y),ivec2(0),z)).rgb,vec3(.3,.6,.1));if(k>m){n=m;m=k;}else n=max(n,k);}if(l>n&&l>1e-4)o.rgb*=n/l;}}';
const SHOW = `uniform sampler2D S,A,C;${FILM}uniform float EXPO,K;out vec4 o;void main(){ivec2 p=ivec2(gl_FragCoord.xy);vec4 s=texelFetch(S,p,0);if(K>0.){vec4 c=texelFetch(C,p,0);s=mix(s,c*max(texelFetch(A,p,0),vec4(.02)),K);}s.a=clamp(s.a,0.,1.);o=vec4(srgb(film(s.rgb*EXPO)),s.a);o.rgb=min(o.rgb,vec3(1.));}`;

/** Where in a point the rays of a pass go through, spread evenly. */
const nudge = (i: number): [number, number] => { let f = 1, a = 0, b = 0, k = i + 1; while (k) { f /= 2; a += f * (k % 2); k = Math.floor(k / 2); } f = 1; k = i + 1; while (k) { f /= 3; b += f * (k % 3); k = Math.floor(k / 3); } return [a - 0.5, b - 0.5]; };

export class Traced {
  private size = ''; private g: Tex[] = []; private depth?: Tex; private now: Tex[] = []; private a: Tex[] = []; private b: Tex[] = []; private c: Tex[] = []; /** Finished passes, and rows of the next one that are done. */ passes = 0; private row = 0; private sig = ''; private first = -1;
  /** Rows in one go. It finds out by itself how many the graphics card can take. */ rows = 32; private fences: { f: WebGLSync; at: number; rows: number }[] = []; private done = 0; /** Milliseconds the graphics card took for a whole pass, as far as can be told. */ pace = 0;
  constructor(private gpu: Gpu, private stage: Stage, readonly forest: Forest) { this.focus = new Focus(gpu, stage); }
  private focus: Focus; private lit: Record<string, Val> = {};
  drop() { this.focus.drop(); this.gpu.free(...this.g, this.depth, ...this.now, ...this.a, ...this.b, ...this.c); this.g = []; this.now = []; this.a = []; this.b = []; this.c = []; this.depth = undefined; this.size = this.sig = ''; this.passes = this.row = 0; }
  private room(w: number, h: number) { const { gpu } = this, s = `${w}x${h}`; if (s === this.size) return; gpu.free(...this.g, this.depth, ...this.now, ...this.a, ...this.b, ...this.c); this.size = s; const t = (form: Tex['form']) => gpu.tex(w, h, form, { soft: false }); this.g = [t('rgba32'), t('rgba16'), t('rgba8'), t('rgba8')]; this.depth = t('depth'); this.now = [t('rgba16'), t('rgba16'), t('rgba16')]; this.a = [t('rgba32'), t('rgba16'), t('rgba16')]; this.b = [t('rgba32'), t('rgba16'), t('rgba16')]; this.c = [t('rgba16'), t('rgba16')]; this.passes = this.row = 0; this.first = -1; }
  /** Draws what each point shows. Every pass looks through another place in the points, which makes edges smooth. */
  private look(s: Scene, at: Sight, w: number, h: number, J: [number, number]) {
    const { gpu, stage } = this, g = gpu.g, V: M4 = Float32Array.from(at.V); for (let c = 0; c < 4; c++) { V[c * 4] -= J[0] * V[c * 4 + 3]; V[c * 4 + 1] -= J[1] * V[c * 4 + 3]; } void w; void h; gpu.into(this.g, this.depth); g.depthMask(true); g.clearColor(0, 0, 0, 0); g.clearDepth(1); g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT); g.enable(g.DEPTH_TEST); g.depthFunc(g.LEQUAL); g.disable(g.BLEND); g.disable(g.CULL_FACE);
    s.things.slice(0, MOST).forEach((t, i) => { if (t.seen === false) return; const p = gpu.prog(VERT, FIRST(isCloth(t), holed(t), !!t.stuff.print?.plain)); if (!p) return; gpu.use(p, { ...at.vals, ...stuffed(t.stuff), ...(isCloth(t) ? stage.woven(t.stuff) : {}), zV: V, zB: placed(t), THIN: t.thin ? 1 : 0, SEED: i, ID: i, PASS: this.passes }); stage.draw(t); }); g.disable(g.DEPTH_TEST);
  }
  /** Whether there is room for another piece: two may wait, so that the graphics card never stands still. Learns how large they may be, to take about `ms` each. */
  /** Waits here until the last piece is done, for an export. A browser never says so by itself before a page has let go of its turn, but reading a point back waits for everything before it. */
  settle(ms: number, h: number) { const g = this.gpu.g; this.gpu.into([this.now[0]]); g.readPixels(0, 0, 1, 1, g.RGBA, g.FLOAT, new Float32Array(4)); this.gpu.tidy(); const now = performance.now(); for (const x of this.fences.splice(0)) { g.deleteSync(x.f); this.pieced(ms, h, Math.max(0.5, now - Math.max(x.at, this.done)), x.rows); } this.done = now; }
  private pieced(ms: number, h: number, took: number, rows: number) { const each = took / rows; this.pace = this.pace ? this.pace * 0.9 + each * h * 0.1 : each * h; this.rows = Math.max(4, Math.min(4096, Math.round(this.rows * Math.min(1.6, Math.max(0.35, ms / took))))); }
  private idle(ms: number, h: number): boolean {
    const g = this.gpu.g; while (this.fences.length) { const [x] = this.fences, r = g.clientWaitSync(x.f, 0, 0); if (r === g.TIMEOUT_EXPIRED) break; const now = performance.now(), took = Math.max(0.5, now - Math.max(x.at, this.done)); this.done = now; g.deleteSync(x.f); this.fences.shift(); this.pieced(ms, h, took, x.rows); }
    return this.fences.length < 2;
  }
  /** Goes on for one piece. \`ms\` is how long the graphics card may be busy with it; 0 finishes the pass. Says whether there is something new to show. */
  go(s: Scene, at: Sight, all: Around, w: number, h: number, sig: string, ms = 0): boolean {
    const { gpu } = this, g = gpu.g; if (!gpu.ok) return false; this.room(w, h); const moved = this.forest.follow(s); if (moved || sig !== this.sig) { this.sig = sig; this.passes = this.row = 0; this.first = -1; } if (ms && !this.idle(ms, h)) return false;
    const J = nudge(this.passes).map((x, i) => (x * 2) / (i ? h : w)) as [number, number], code = walk((s.room.clouds ?? 0) > 0, !!s.flames); if (this.first !== this.passes) { this.first = this.passes; this.lit = this.focus.follow(s, at, all, this.forest, this.passes); this.look(s, at, w, h, J); this.row = 0; }
    const p = gpu.prog(PLAINV, code); if (!p) return false; const many = ms ? Math.min(h - this.row, this.rows) : h - this.row; gpu.into(this.now); g.disable(g.DEPTH_TEST); g.enable(g.SCISSOR_TEST); g.scissor(0, this.row, w, many); gpu.use(p, { ...tabled(s, at, all, this.forest), ...this.lit, G0: this.g[0], G1: this.g[1], G2: this.g[2], G3: this.g[3], JIT: J, PASS: this.passes }); gpu.cover(); g.disable(g.SCISSOR_TEST); this.row += many; let anew = false;
    if (this.row >= h) { const [A, B, N] = [this.a, this.b, this.now]; gpu.run(GATHER, B, { A0: A[0], A1: A[1], A2: A[2], N0: N[0], N1: N[1], N2: N[2], K: 1 / (this.passes + 1) }); this.a = B; this.b = A; this.passes++; this.row = 0; anew = true; }
    if (ms) { const f = g.fenceSync(g.SYNC_GPU_COMMANDS_COMPLETE, 0); if (f) this.fences.push({ f, at: performance.now(), rows: many }); g.flush(); } gpu.tidy(); return anew;
  }
  /** Makes a picture of what was gathered. \`clean\` from 0 to 1 is how much grain is taken out at the start; it fades as passes add up. */
  show(s: Scene, to: Tex, clean = 1) {
    const { gpu } = this, K = this.passes ? clean * Math.min(1, Math.max(0, 1.15 - this.passes / 220)) : 0; let [x, y] = this.c; if (K > 0) { gpu.run(APART, [x], { S: this.a[0], A: this.a[1], FEW: this.passes < 64 ? 1 : 0 }); const n = this.passes < 40 ? 5 : 4; for (let i = 0; i < n; i++) { gpu.run(CALM, [y], { S: x, G: this.a[2], W: 1 << i, SIG: Math.min(1.5, 4 / Math.sqrt(this.passes)) * 0.55 ** i + 0.02, ZED: 0.004 }); [x, y] = [y, x]; } }
    gpu.run(SHOW, [to], { S: this.a[0], A: this.a[1], C: x, EXPO: s.exposure, PUNCH: s.punch, K }); gpu.tidy();
  }
}
const PLAINV = '#version 300 es\nlayout(location=0) in vec2 p;out vec2 u;void main(){u=p*.5+.5;gl_Position=vec4(p,1.,1.);}';
