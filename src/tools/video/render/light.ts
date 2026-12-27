import { ROOM } from './room';

/** How light and things act on each other. All looks use the same words, so that a thing keeps its colours when the look changes.
 *  A white, rough thing under a room of brightness 1 comes out as 1. */

/** What there is to know about one point of a surface. */
export const POINT = `struct Pt{vec3 p,n,g,v,t;vec3 base;float rough,metal,coat,fuzz,silk,through,sheer,clear;vec3 warp;float high;};
vec3 spin(vec3 n){return normalize(cross(abs(n.y)<.95?vec3(0.,1.,0.):vec3(1.,0.,0.),n));}
`;
/** Soft noise of the pattern that single points of a picture start with (Jimenez, 2014). */
export const GRAIN = 'float grain(vec2 p){return fract(52.9829189*fract(dot(floor(p),vec2(.06711056,.00583715))));}\n';
export const BOUNCE = `const float PI=3.14159265;
vec3 f0Of(Pt s){return mix(vec3(.04),s.base,s.metal);}
/** How wide the threads or brush marks stretch a shine: along them and across. */
vec2 wide2(Pt s,float more){float r=max(s.rough,.045),a=min(r*r+more,1.);return vec2(max(a*mix(1.,.35,s.silk),.002),min(a*mix(1.,1.9,s.silk),1.));}
/** Bumps too small to see that throw light back (GGX), and how they shade each other (Smith). */
float bumps(vec3 n,vec3 t,vec3 b,vec3 v,vec3 l,vec3 h,vec2 a){float nh=max(dot(n,h),0.),th=dot(t,h)/a.x,bh=dot(b,h)/a.y,d=th*th+bh*bh+nh*nh,nl=max(dot(n,l),1e-4),nv=max(dot(n,v),1e-3),g=nl*length(vec3(a.x*dot(t,v),a.y*dot(b,v),nv))+nv*length(vec3(a.x*dot(t,l),a.y*dot(b,l),nl));return .5/max(g,1e-5)/(PI*a.x*a.y*d*d);}
vec3 schlick(vec3 f,float c){float k=1.-clamp(c,0.,1.);float q=k*k;return f+(vec3(1.)-f)*q*q*k;}
/** Light that is spread evenly, and light that shines, for a lamp at \`l\`. Both already count how steeply it falls. \`more\` is how large the lamp looks. */
void answer(Pt s,vec3 l,float more,out vec3 flat_,out vec3 shine){flat_=shine=vec3(0.);float nl=dot(s.n,l);if(nl<=0.)return;vec3 h=normalize(s.v+l),b=cross(s.n,s.t),f=schlick(f0Of(s),dot(s.v,h));float nv=max(dot(s.n,s.v),1e-3),k=1.;
  if(s.coat>0.){float r=.004+more,c=.04+.96*pow(1.-max(dot(s.v,h),0.),5.);shine+=vec3(PI*bumps(s.n,s.t,b,s.v,l,h,vec2(r))*c*s.coat*nl);k=1.-c*s.coat;}
  shine+=PI*bumps(s.n,s.t,b,s.v,l,h,wide2(s,more))*f*nl*k*s.high;flat_=s.base*(1.-s.metal)*(1.-s.clear)*(vec3(1.)-f)*nl*k;
  if(s.fuzz>0.){float nh=dot(s.n,h),sn=sqrt(max(1.-nh*nh,0.)),ir=1./mix(.55,.28,s.fuzz),d=(2.+ir)*pow(sn,ir)/(2.*PI),pile=s.fuzz*s.fuzz;shine+=PI*d*nl/(4.*(nl+nv-nl*nv)+1e-3)*s.fuzz*mix(1.,1.6,pile)*mix(vec3(.5),clamp(sqrt(s.warp),0.,1.),.7+.2*pile)*k;}}
/** How much of what is all around shines back from a surface seen like this (a fit by Karis, 2014). */
vec3 gleam(vec3 f,float rough,float nv){vec4 r=rough*vec4(-1.,-.0275,-.572,.022)+vec4(1.,.0425,1.04,-.04);float a=min(r.x*r.x,exp2(-9.28*nv))*r.x+r.y;vec2 q=vec2(-1.04,1.04)*a+r.zw;return f*q.x+q.y;}
`;
export const LAMPS = `uniform vec4 LP[4],LC[4],LA[4];uniform int MANY;
/** Which way a lamp is, and how strong it is here. */
vec4 lamp(int i,vec3 p,out float far){far=1e4;if(LP[i].w<.5)return vec4(LP[i].xyz,1.);vec3 d=LP[i].xyz-p;float l=dot(d,d),e=1./max(l,.0025);far=sqrt(l);d/=far;if(LP[i].w>1.5)e*=smoothstep(LC[i].w,LA[i].w,dot(-d,LA[i].xyz));return vec4(d,e);}
`;
/** From light to a screen. Up to four fifths of white everything keeps its colour. What is brighter rolls off and turns white, as on film. */
export const FILM = `vec3 srgb(vec3 c){return mix(c*12.92,1.055*pow(max(c,vec3(1e-5)),vec3(1./2.4))-.055,step(vec3(.0031308),c));}
/** \`PUNCH\` makes light parts lighter and dark parts deeper around a middle grey, and colours a little fuller. 0 leaves everything as it is. */
uniform float PUNCH;
vec3 film(vec3 c){float l=dot(c,vec3(.2126,.7152,.0722));if(PUNCH>0.&&l>0.){float k=.34*pow(l/.34,1.+PUNCH*.5);k=mix(k,l,smoothstep(.34,2.,l));c=max(mix(vec3(l),c,1.+PUNCH*.22),0.)*(k/l);}float m=max(c.r,max(c.g,c.b));if(m>.76){float k=.76+.24*(1.-exp(-(m-.76)/.55));c=mix(c/m*k,vec3(k),smoothstep(1.2,8.,m)*.85);}return c;}
`;
export { ROOM };

/** What a point of a thing is made of. Things that need more than one colour bring words of their own: \`dress\` changes the point. */
export const STUFF = `uniform vec3 COL,GLOW,TWO;uniform float ROUGH,METAL,COAT,FUZZ,SILK,THRU,SHEER,CLEAR,BEND,DEEP,BACK,THREAD,HIGH,CREASE,SEED;uniform int WEAVE,THIN;
`;
/** The threads of cloth: how high the cloth is at a place and which of the two threads lies on top. Counts in threads. 0 plain, 1 twill, 2 satin, 3 knit, 4 leather, 5 smooth. */
export const THREADS = `float zR(vec2 p){return fract(sin(dot(mod(p,289.),vec2(127.1,311.7)))*43758.5453);}
float zNoise(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return mix(mix(zR(i),zR(i+vec2(1.,0.)),f.x),mix(zR(i+vec2(0.,1.)),zR(i+1.),f.x),f.y);}
vec2 zThread(vec2 c,int k){vec2 i=floor(c),f=c-i,g=sqrt(max(1.-(2.*f-1.)*(2.*f-1.),0.));
if(k==3){vec2 q=vec2(c.x*.5,c.y*.62);float s=abs(fract(q.x)-.5)*2.,y=fract(q.y+s*.75);float a=1.-pow(abs(y*2.-1.),2.2),b=sqrt(max(1.-pow(abs(s*2.-1.),2.5),0.));return vec2(a*b,step(.5,fract(q.x)));}
if(k==4){vec2 q=c*.45,b=floor(q);float a=9.,d=9.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 e=b+vec2(x,y),z=e+.15+.7*vec2(zR(e),zR(e+17.3))-q;float l=dot(z,z);if(l<a){d=a;a=l;}else if(l<d)d=l;}return vec2(smoothstep(.0,.35,sqrt(d)-sqrt(a))*.8+.2*zNoise(c*2.),1.);}
float m=k==0?2.:k==1?4.:5.,over=k==0?step(mod(i.x+i.y,2.),.5):k==1?step(mod(i.x+i.y,4.),2.5):step(mod(i.x*2.+i.y,5.),3.5);
float w=k==0?.5+.5*g.y:.62+.38*sin(3.14159*clamp((mod((k==1?i.x+i.y:i.x*2.+i.y),m)+f.y)/(m-1.),0.,1.));return over>.5?vec2(g.x*w,1.):vec2(g.y*(.45+.4*g.x)*(k==0?1.:.75),0.);}
/** How high small creases are. They are sharp lines that cross, as in linen that was worn. */
float zFold(vec2 p){float s=0.,a=1.;for(int i=0;i<3;i++){p=mat2(.8,.6,-.6,.8)*p*1.7+3.1;float r=1.-abs(zNoise(p+zNoise(p*.7)*1.5)*2.-1.);s+=a*r*r*r;a*=.55;}return s;}
`;
/** Cloth close up. \`q\` is the place on the sheet in metres, \`dx\` and \`dy\` how it changes from point to point, \`front\` which side is seen. */
export const DRESS = `${THREADS}void dress(inout Pt s,vec2 q,vec2 dx,vec2 dy,bool front){vec2 c=q/THREAD;float side=front?1.:-1.,wide=max(length(dx),length(dy))/THREAD,near=WEAVE==5?0.:1.-smoothstep(.16,.42,wide),top=WEAVE==1||WEAVE==2?.77:WEAVE==0?.5:1.,high=.75;vec2 g=vec2(0.);vec3 b=cross(s.n,s.t);
  if(near>.003){vec2 h=zThread(c,WEAVE);float e=.12;g=clamp(vec2(zThread(c+vec2(e,0.),WEAVE).x-h.x,zThread(c+vec2(0.,e),WEAVE).x-h.x)/e*HIGH*near,-1.6,1.6);top=mix(top,h.y,near);high=mix(high,.62+.3*h.x,near);}
  if(CREASE>0.){vec2 k=q*7.;float e=.05,h=zFold(k);g+=vec2(zFold(k+vec2(e,0.))-h,zFold(k+vec2(0.,e))-h)/e*CREASE*.55;}
  s.n=normalize(s.n-side*(s.t*g.x*side+b*g.y));if(dot(s.n,s.v)<.02)s.n=normalize(s.n+s.v*(.04-dot(s.n,s.v)));s.t=normalize(s.t-s.n*dot(s.t,s.n));
  vec3 warp=s.base,weft=TWO;if(!front){vec3 w=mix(warp,weft,BACK);weft=mix(weft,warp,BACK);warp=w;}s.warp=warp;s.base=mix(weft,warp,top)*(.72+.28*high/.75);s.base*=1.-.06*near*zR(floor(c.xx)+SEED);
  if(WEAVE<4&&HIGH>0.){float k=1.-smoothstep(.15,.6,wide*.3);if(k>0.){float y=zNoise(vec2(c.x*.3,c.y*.018))+zNoise(vec2(c.y*.3,c.x*.018)+7.)-1.;s.base*=1.+y*k*.22*min(HIGH,1.);}}
  float pile=s.fuzz*s.fuzz;s.base*=mix(1.,.25+1.1*pow(1.-max(dot(s.n,s.v),0.),1.5),pile);s.high=min(high*1.2,1.);if(WEAVE==2&&top<.4)s.t=cross(s.n,s.t);}
`;
