import { TILE } from '../cloth/weave';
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
/** A picture that lies on a sheet of cloth. `q` is the place on the sheet in metres. */
export const PRINTED = `uniform sampler2D PIC;uniform vec4 FIT;uniform vec2 WIDE;uniform int PRINT;vec4 printed(vec2 q,vec2 dx,vec2 dy){if(PRINT==0)return vec4(0.);vec2 e=(q/WIDE-.5)*FIT.xy;e=FIT.z>1.?fract(e*FIT.z+.5):e+.5;if(min(e.x,e.y)<0.||max(e.x,e.y)>1.)return vec4(0.);vec2 k=FIT.xy*FIT.z/WIDE;vec4 c=textureGrad(PIC,e,dx*k,dy*k);return vec4(pow(max(c.rgb,0.),vec3(2.2)),c.a);}
`;
/** Cloth close up, with its threads, creases, hem and print. The threads come from pictures that the cloth makes once, with smaller copies, so they blur into their mean from afar.
 *  `q` is the place on the sheet in metres, `dx` and `dy` how it changes from point to point, `front` which side is seen. */
/** Where a sheet has holes: along tears, which end in loose threads, and between the cords of a net. `HOLE` is how much of the sheet is here. A tear is a small picture that says how far away it is, because the net of triangles can only split along its own lines, and that shows as steps.
 *  A drawn net has cords that are never thinner than a line. */
const holes = (drawn: boolean) => `uniform sampler2D TORN;uniform vec2 FRAY;uniform float NET;float HOLE=1.;
float lot(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*3.);}float wander(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(lot(i),lot(i+vec2(1,0)),f.x),mix(lot(i+vec2(0,1)),lot(i+1.),f.x),f.y);}
void holes(vec2 q,vec2 dx,vec2 dy,inout vec2 g,inout float top,inout float high){HOLE=1.;float gap=FRAY.x,odd=WIDE.x*7.;
  if(gap>0.){vec2 tr=texture(TORN,q/WIDE).rg;if(tr.r>.2){float s=gap*(1./tr.r-1.),b=gap*(.12+wander(q/gap*.4+odd)*.95+wander(q/gap*1.3)*.5+wander(q/gap*5.)*.2),fs=max(length(vec2(dFdx(s),dFdy(s))),1e-6);
    if(s<b+fs){bool along=tr.g>.5;float a=along?q.x:q.y,fw=max(length(along?vec2(dx.x,dy.x):vec2(dx.y,dy.y)),1e-6),wd=max(THREAD*1.3,fw*2.4),bend=(wander(q/gap*2.5+3.)-.5)*wd*3.*(1.-s/b),k=(a+bend)/wd,l=lot(vec2(floor(k),odd+1.)),end=b*(1.-FRAY.y*l*l*1.05),thread=smoothstep(.5,.34,abs(fract(k)-.5)*(1.+.35*(1.-s/b))),loose=1.-smoothstep(b-fs,b+fs*.2,s);
      HOLE=mix(1.,smoothstep(end-fs*.5,end+fs*.5,s)*thread,loose);top=mix(top,along?0.:1.,loose);high=mix(high,.75,loose);g*=1.-loose*.7;}}}
  if(NET>0.){vec2 e=vec2(q.x+q.y,q.x-q.y)*.70710678/NET,f=fract(e+.5)-.5,fw=max(vec2(length(vec2(dx.x+dx.y,dy.x+dy.y)),length(vec2(dx.x-dx.y,dy.x-dy.y)))*.70710678/NET,1e-5),ed=min(q,WIDE-q)/NET;float edge=min(ed.x,ed.y),knot=length(f);vec2 r=${drawn ? 'max(vec2(.065),fw*.75)' : 'vec2(.065)'};
    float cord=max(smoothstep(r.x+fw.x*.6,r.x-fw.x*.6,abs(f.x))*min(1.,r.x*2./fw.x),smoothstep(r.y+fw.y*.6,r.y-fw.y*.6,abs(f.y))*min(1.,r.y*2./fw.y));cord=max(cord,smoothstep(r.x*2.1+fw.x,r.x*2.1-fw.x,knot));cord=max(cord,smoothstep(.16+fw.x,.16-fw.x,edge));
    HOLE*=cord;bool one=abs(f.x)<abs(f.y);float o=clamp((one?f.x:f.y)/r.x,-1.,1.);if(edge>.16&&knot>r.x*2.1)g+=(one?vec2(1.,1.):vec2(1.,-1.))*-o*.9;high*=.8+.2*sin(((one?e.y:e.x)*9.+o*.8)*6.2831853)*(1.-smoothstep(.05,.3,max(fw.x,fw.y)*9.));top=1.;}}
`;
/** The same for a shader that only asks whether anything is there. */
export const BARE = (drawn = false) => `in vec2 zU;uniform vec2 WIDE;uniform float THREAD;${holes(drawn)}float left_(){vec2 g=vec2(0.);float a=1.,b=1.;holes(zU,dFdx(zU),dFdy(zU),g,a,b);return HOLE;}\n`;
/** For a drawn thing, whose threads nobody sees. */
export const BITTEN = `${holes(true)}void bitten(vec2 q,vec2 dx,vec2 dy){vec2 g=vec2(0.);float a=1.,b=1.;holes(q,dx,dy,g,a,b);if(HOLE<.5)discard;}\n`;
export const DRESS = (holed: boolean) => `${PRINTED}${holed ? holes(false) : ''}in float zE;uniform sampler2D WV,WN;uniform float HEM;uniform vec3 STITCH;
void dress(inout Pt s,vec2 q,vec2 dx,vec2 dy,bool front){float side=front?1.:-1.;vec3 b=cross(s.n,s.t);vec2 c=q/THREAD,ct=c/${TILE}.;float wide=max(length(dx),length(dy))/THREAD,lost=smoothstep(.1,.6,wide);
  vec4 pic=printed(q,dx,dy);if(PRINT>1){if(pic.a<.5)discard;pic.a=1.;}vec4 w4=texture(WV,ct,.85),w5=texture(WN,q*1.7),w6=texture(WN,q*.61+.37);
  float top=w4.a,high=mix(1.,w4.b/.72,min(HIGH*1.6,1.)),worn=clamp((w5.b+w6.b)*.5/.72-.72,0.,1.);vec2 g=(w4.xy-.5)*6.*HIGH;g+=((w5.xy-.5)*.55+(w6.xy-.5)*.75)*CREASE*3.;
  ${holed ? 'holes(q,dx,dy,g,top,high);if(NET>0.)s.sheer=max(s.sheer,1e-4);' : ''}float hem=0.,sew=0.;if(HEM>0.){float real=1.;vec2 ed=min(q,WIDE-q),es=vec2(q.x<WIDE.x*.5?1.:-1.,q.y<WIDE.y*.5?1.:-1.);bool aside=ed.x<ed.y;float e=zE<0.?1.:min(ed.x,ed.y);if(zE>0.){/* Clothes: every panel has an edge, and says how far away it is. */float ex=dFdx(zE),ey=dFdy(zE),r=1./((dx.x*dy.y-dx.y*dy.x)+1e-18);vec2 to=vec2(ex*dy.y-ey*dx.y,ey*dx.x-ex*dy.x)*r;aside=abs(to.x)>abs(to.y);es=vec2(to.x>0.?1.:-1.,to.y>0.?1.:-1.);e=zE-.001;/* In the middle of a narrow band two edges are as far, and the distance stands still: no seam runs there. */real=smoothstep(.25,.6,length(to));}float al=aside?q.y:q.x,fw=max(length(aside?vec2(dx.x,dy.x):vec2(dx.y,dy.y)),1e-6),fine=1.-smoothstep(HEM*.1,HEM*.45,fw);hem=1.-smoothstep(HEM-fw,HEM+fw,e);
    float edge=exp(-pow((e-HEM)/(HEM*.13+fw),2.)),lip=exp(-e/(HEM*.16+fw)),d=(e-HEM*.78)/(HEM*.07+fw*.6),run=fract(al/(HEM*.42)),dash=smoothstep(0.,.12,run)*smoothstep(.78,.66,run);sew=exp(-d*d)*mix(.6,dash,fine)*fine*real;vec2 pull=aside?vec2(es.x,0.):vec2(0.,es.y);g+=pull*(-edge*.5+lip*.7+d*exp(-d*d)*-.6*dash)*fine*real;high*=1.-(edge*.28+.22*exp(-d*d*.35)*(1.-sew))*fine*real;}
  /* Knitted in ribs: cuffs, hems and collars. */float rib=zE<0.?smoothstep(-.02,-.05,zE):0.;if(rib>0.){float w=q.x/.009,f=1.-smoothstep(.15,.6,length(vec2(dx.x,dy.x))/.009),c0=cos(w*6.2832);g=mix(g,vec2(sin(w*6.2832)*.9*f,0.),rib);high*=mix(1.,.72+.28*c0*f,rib);s.rough=mix(s.rough,.95,rib);s.base*=mix(1.,.42,rib);s.fuzz=mix(s.fuzz,.5,rib);}
  s.n=normalize(s.n-side*(s.t*g.x*side+b*g.y));if(dot(s.n,s.v)<.02)s.n=normalize(s.n+s.v*(.04-dot(s.n,s.v)));s.t=normalize(s.t-s.n*dot(s.t,s.n));
  vec3 warp=s.base,weft=mix(TWO,s.base,rib);if(!front){vec3 w=mix(warp,weft,BACK);weft=mix(weft,warp,BACK);warp=w;}s.warp=warp;top=clamp(top-worn*CREASE*1.4,0.,1.);
  float yarns=(texture(WN,q*vec2(9.7,.7)).a+texture(WN,q*vec2(.8,8.9)+.5).a-1.)*(WEAVE>3?.25:WEAVE==3?.4:.85)*min(HIGH*1.5,1.);
  s.base=mix(weft,warp,top)*(1.+yarns*.45);s.base=mix(s.base,pic.rgb*(1.+yarns*.12),pic.a*(front?1.:1.-BACK*.75));s.base=mix(s.base,STITCH,sew*.9);s.sheer*=1.-hem*.45;
  float pile=s.fuzz*s.fuzz;s.base*=mix(1.,.25+1.1*pow(1.-max(dot(s.n,s.v),0.),1.5),pile);s.rough=clamp(sqrt(s.rough*s.rough+lost*HIGH*HIGH*.22),.04,1.);s.high=clamp(high,0.,1.);if(WEAVE==2&&top<.4)s.t=cross(s.n,s.t);}
`;
/** For what is lit: how much light was gathered here from a lamp, compared with what it gives without anything in the way. */
/** How much of a lamp comes through smoke to a place. For each lamp a small picture says how much smoke stands in its way, and between which depths. */
export const VEIL = `
#ifdef VEILED
uniform sampler2D VEIL;uniform mat4 VM[4];uniform vec4 VEILS;
float veil(int i,vec3 p){if(VEILS[i]<=0.)return 1.;vec4 c=VM[i]*vec4(p,1.);if(c.w<=0.)return 1.;vec3 q=c.xyz/c.w*.5+.5;if(min(q.x,q.y)<.01||max(q.x,q.y)>.99)return 1.;vec4 v=texture(VEIL,q.xy*.5+vec2(ivec2(i&1,i>>1))*.5);return exp(-v.x*clamp((q.z-v.y)/max(v.z-v.y,1e-5),0.,1.));}
#define VEILING(i,p) veil(i,p)
#else
#define VEILING(i,p) 1.
#endif
`;
export const GATHERED = `uniform sampler2D CAU;uniform mat4 CM[4];uniform vec4 CD[4];uniform int CAUS;uniform float CTILE,CTOL,CMUCH;
vec3 gathered(int i,vec3 p){if(CAUS==0)return vec3(0.);vec4 c=CM[i]*vec4(p,1.);vec2 q=c.xy/c.w;if(c.w<=0.||max(abs(q.x),abs(q.y))>.995)return vec3(0.);vec4 t=textureLod(CAU,(q*.5+.5+vec2(i&1,i>>1))*CTILE,0.);float l=dot(t.rgb,vec3(.3333));if(l<1e-4)return vec3(0.);/* It can be hundreds of times as bright as the lamp. No screen shows that, so it is held back a little, and its lines keep their shape. */vec3 v=mix(t.rgb,vec3(l),smoothstep(6.,60.,l)*.85);return v*CMUCH*(l>1.?(1.+.9*log(l))/l:1.)*smoothstep(1.,.8,max(abs(q.x),abs(q.y)))*smoothstep(2.,1.,abs(t.a/l-dot(vec4(p,1.),CD[i]))/CTOL);}
`;
