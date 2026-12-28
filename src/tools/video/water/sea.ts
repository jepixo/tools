import { Card, type Pair, type Tex, type V3, type Val } from '../fire/grid';
import { towards, type Lamp } from '../fire/look';
import type { View } from './look';
import { SKY, TURNING, type Stand, type Whirl } from './whirl';

/** The open sea. A sea is far too wide for particles, so it is made the way film seas are (Tessendorf, 2001): thousands of waves of every length, each as strong as the wind makes it, are added up by a Fourier transform. Every wave runs at the speed
 *  that waves of its length have. Crests are pulled together, and where a crest folds over itself it breaks and leaves foam, which thins out over time.
 *  Two patches lie over each other, a wide one for the swell and a small one for ripples. They fit onto themselves on all sides, and their sizes do not divide, so nothing repeats that one could see. */
export interface SeaWind { /** Metres a second. */ wind: number; /** Degrees round. 0 blows away from the camera. */ way: number; /** How sharp the crests are. */ chop: number; /** Metres that the wide patch measures. */ wide: number; /** Makes all waves higher or lower. */ high: number; foam: number; /** Seconds that foam lasts. */ life: number; speed: number; seed: number; /** Points along a side of a patch, as a power of two. */ fine: number }

/** Two complex numbers in one point: height with the push along x, and the push along z with nothing. */
const START = `uniform float SIZE,WIND,HIGH,SMALL,BIG;uniform vec2 WAY;uniform int N,SEED;out vec4 o;
vec2 bell(ivec3 c){float a=max(h13(c,SEED),1e-6),b=6.2831853*h13(c,SEED+9);return sqrt(-2.*log(a))*vec2(cos(b),sin(b));}
/** How strong a wave is in the wind (Phillips). */
float strong(vec2 k){float l=length(k);if(l<1e-4||l<BIG||l>=SMALL)return 0.;float w=WIND*WIND/9.81,d=dot(k/l,WAY),t=l*WIND*.004;return exp(-1./(l*l*w*w))/(l*l*l*l)*(d*d*(d<0.?.12:1.)+.03)*exp(-t*t);}
void main(){ivec2 i=ivec2(gl_FragCoord.xy),c=(i+N/2)%N-N/2;vec2 k=6.2831853*vec2(c)/SIZE;float a=HIGH*6.2831853/SIZE*.045;vec2 m=vec2(sqrt(strong(k)),sqrt(strong(-k)))*a;ivec2 j=(N-i)%N;o=vec4(bell(ivec3(i,1))*m.x,bell(ivec3(j,1))*m.y*vec2(1.,-1.))*.70710678;}`;
const NOW = `uniform sampler2D S;uniform float SIZE,T;uniform int N;out vec4 o;vec2 mul(vec2 a,vec2 b){return vec2(a.x*b.x-a.y*b.y,a.x*b.y+a.y*b.x);}
void main(){ivec2 i=ivec2(gl_FragCoord.xy),c=(i+N/2)%N-N/2;vec4 s=texelFetch(S,i,0);vec2 k=6.2831853*vec2(c)/SIZE;float l=max(length(k),1e-4),w=sqrt(9.81*l*(1.+l*l*7.4e-5))*T;vec2 e=vec2(cos(w),sin(w)),h=mul(s.xy,e)+mul(s.zw,vec2(e.x,-e.y));if(abs(c.x)==N/2||abs(c.y)==N/2)h=vec2(0.);
  // What pushes sideways is a quarter turn behind the height.
  vec2 x=vec2(-h.y,h.x)*k.x/l,z=vec2(-h.y,h.x)*k.y/l;o=vec4(h.x-x.y,h.y+x.x,z);}`;
/** One of the steps of a fast Fourier transform (Stockham), along rows or columns. */
const TURN = `uniform sampler2D S;uniform int N,HALF,DOWN;out vec4 o;vec2 mul(vec2 a,vec2 b){return vec2(a.x*b.x-a.y*b.y,a.x*b.y+a.y*b.x);}
void main(){ivec2 f=ivec2(gl_FragCoord.xy);int i=DOWN==1?f.y:f.x,g=i/(HALF*2)*HALF,r=i%HALF,a=g+r,b=a+N/2;vec4 p=texelFetch(S,DOWN==1?ivec2(f.x,a):ivec2(a,f.y),0),q=texelFetch(S,DOWN==1?ivec2(f.x,b):ivec2(b,f.y),0);float w=3.14159265*float(i%(HALF*2))/float(HALF);vec2 e=vec2(cos(w),sin(w));o=p+vec4(mul(q.xy,e),mul(q.zw,e));}`;
/** Where the surface folds over itself it breaks. Foam stays for a while and spreads a little. */
const BREAK = `uniform sampler2D S,L;uniform float SIZE,CHOP,FOAM,KEEP,GAIN;uniform int N;out vec4 o;vec4 at_(ivec2 c){return texelFetch(S,(c+N)%N,0);}
void main(){ivec2 c=ivec2(gl_FragCoord.xy);const ivec2 e=ivec2(1,0);float d=CHOP*float(N)/SIZE*.5;vec4 a=at_(c+e.xy),b=at_(c-e.xy),p=at_(c+e.yx),q=at_(c-e.yx);float xx=(a.y-b.y)*d,zz=(p.z-q.z)*d,xz=(p.y-q.y)*d,j=(1.+xx)*(1.+zz)-xz*xz;
  float was=0.;for(int i=0;i<4;i++)was+=texelFetch(L,(c+ivec2(i&1,i>>1)*2-1+N)%N,0).w*.12;was+=texelFetch(L,c,0).w*.52;vec2 g=vec2(a.x-b.x,p.x-q.x)*float(N)/SIZE*.5;o=vec4(g/max(vec2(1.+xx,1.+zz),.35),at_(c).x,min(was*KEEP+clamp((FOAM-j)*2.5,0.,1.)*GAIN,1.4));}`;

const ROWS = 200, ALONG = 224;
/** A net of points that is even on the screen, from the horizon to the feet, laid onto the sea. The far rows are drawn first, so near waves hide what is behind them. */
const NET = `#ifdef WHIRL
${TURNING}
uniform float ROWN,ALON;
#endif
uniform sampler2D A,B;uniform vec3 EYE,AX,AY,AZ;uniform float SA,SB,CHOP,ASP,TALL,HOR,LOW,FAR;out vec3 at_;out vec2 flat_;out float dist;
vec4 deep(sampler2D s,vec2 q,float l){return textureLod(s,q,l);}
void main(){int i=gl_InstanceID,v=gl_VertexID;float row=(float(i)+float(v&1))/${ROWS}.,x=(float(v>>1)/${ALONG}.*2.-1.)*mix(1.15,3.,smoothstep(.1,.8,row));row=row*row*.35+row*.65;float y=mix(HOR-.002,LOW,row);vec3 d=normalize(AZ+(AX*x*ASP+AY*y));float t=d.y<-1e-4?min(-EYE.y/d.y,FAR):FAR;vec2 q=EYE.xz+d.xz*t;
#ifdef WHIRL
  // More than half of the rows lie where the sea climbs to the whirl.
  {float r_=(float(i)+float(v&1))/ROWN,away=length(WHI.xy-EYE.xz),n_=max(EYE.y*.55/max(TALL*1.02-HOR*TALL,.05),2.),b_=max(away-WHI.z*7.,n_*1.6),a_=away+WHI.z*7.;x=(float(v>>1)/ALON*2.-1.)*mix(1.12,2.4,smoothstep(.7,1.,r_));vec2 h_=normalize((AZ+(AX*x*ASP+AY*HOR)).xz);t=r_<.14?1./mix(1./FAR,1./a_,r_/.14):r_<.76?mix(a_,b_,(r_-.14)/.62):1./mix(1./b_,1./n_,(r_-.76)/.24);q=EYE.xz+h_*t;}
#endif

  // Far away many waves fall between two points, and only their average counts.
  float calm_=1.-smoothstep(FAR*.25,FAR*.8,t),gap=t*2.5*ASP*TALL/${ALONG}.;float la=log2(max(gap*float(textureSize(A,0).x)/SA,1.)),lb=log2(max(gap*float(textureSize(B,0).x)/SB,1.));vec4 a=deep(A,q/SA,la),b=deep(B,q/SB,lb);a*=calm_;b*=calm_;vec3 p=vec3(q.x+(a.y+b.y)*CHOP,a.x+b.x,q.y+(a.z+b.z)*CHOP);
#ifdef WHIRL
  // The waves are carried round. Where they are pulled apart they flatten, and what is left there are the arms.
  vec3 s_=vec3(0.);float all_=0.;for(int k=0;k<2;k++){vec2 w=turn_(k);vec3 z=before(q,w.x);float pull=2.*z.z,flat__=w.y/(1.+.12*pull*pull);vec4 c=(deep(A,z.xy/SA,la)+deep(B,z.xy/SB,lb))*calm_;s_+=vec3(spin(c.yz,z.z),c.x).xzy*flat__;all_+=w.y*w.y;}all_=mix(1.,sqrt(all_),smoothstep(.3,1.5,omega(length(q-WHI.xy))*WP));s_/=all_;p=vec3(q.x+s_.x*CHOP,s_.y+whirled(q),q.y+s_.z*CHOP);
#endif
  at_=p;flat_=q;dist=t;vec3 e=p-EYE;float z=dot(e,AZ);gl_Position=vec4(dot(e,AX)/(TALL*TALL*ASP),dot(e,AY)/(TALL*TALL),0.,z);if(z<.05)gl_Position=vec4(9.,9.,9.,1.);}`;
const SKIN = `precision highp sampler2D;
#ifdef WHIRL
${TURNING}
#define WHIRLED 1.
#else
#define WHIRLED 0.
#endif
in vec3 at_;in vec2 flat_;in float dist;uniform sampler2D GA,GB,PIC,LOW_;uniform vec3 EYE,TINT,BODY,SKYC,AX,AY,AZ;uniform float CLOUD,SA,SB,SHINE,ROUGH,HAS,UNDER,TI,FAR,ASP,TALL,EXPO,SHOW;uniform vec4 LP[4],LC[4];uniform int LAMPS;out vec4 o;
float h2(vec2 p){p=fract(p*vec2(.1031,.103));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float net(vec2 p){vec2 i=floor(p),f=fract(p);float a=9.,b=9.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 g=vec2(x,y),r=g+vec2(h2(i+g),h2(i+g+17.3))-f;float d=dot(r,r);if(d<a){b=a;a=d;}else if(d<b)b=d;}return sqrt(b)-sqrt(a);}
float cloud(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1.,0.)),f.x),mix(h2(i+vec2(0.,1.)),h2(i+1.),f.x),f.y);}
vec3 lin(vec3 c){return mix(c/12.92,pow((c+.055)/1.055,vec3(2.4)),step(vec3(.04045),c));}
vec4 back(vec2 q,float l){vec4 c=HAS>.5?textureLod(PIC,q,l):vec4(0.);return UNDER>.5?c+textureLod(LOW_,q,l)*(1.-c.a):c;}
/** The sky that is mirrored: the picture behind above the horizon, or a plain one. */
vec3 sky(vec3 d,float blur){
#ifdef WHIRL
  if(CLOUDS>0.)return clouds(normalize(vec3(d.x,max(d.y,.01),d.z)),at_,SKYC);
#endif
  float up=max(d.y,0.);vec3 s=mix(SKYC*vec3(.95,.97,1.),SKYC*vec3(.36,.55,.9),pow(up,.45));float z=dot(d,AZ);if(HAS+UNDER>.5&&z>.05){vec2 q=vec2(dot(d,AX)/(TALL*TALL*ASP),dot(d,AY)/(TALL*TALL))/z*.5+.5;q=1.-abs(1.-mod(q,2.));vec4 c=back(q,2.+blur*4.);s=mix(s,lin(c.a>0.?c.rgb/max(c.a,1e-3):vec3(0.)),c.a*.8);}return s;}
void main(){float la=max(0.,log2(max(length(dFdx(flat_)),length(dFdy(flat_)))*float(textureSize(GA,0).x)/SA)),lb=max(0.,log2(max(length(dFdx(flat_)),length(dFdy(flat_)))*float(textureSize(GB,0).x)/SB));vec4 a=textureLod(GA,flat_/SA,la),b=textureLod(GB,flat_/SB,lb);
#ifdef WHIRL
  float arm=arms(flat_);vec4 was_[2];float thread=0.,x_=length(flat_-WHI.xy)/WHI.z,streak=0.;{vec4 a_=vec4(0.),b_=vec4(0.);float all_=0.;for(int k=0;k<2;k++){vec2 w=turn_(k);vec3 z=before(flat_,w.x);float px=max(length(dFdx(z.xy)),length(dFdy(z.xy))),pull=2.*z.z,flat__=1./(1.+.03*pull*pull);vec4 c=textureLod(GA,z.xy/SA,max(0.,log2(px*float(textureSize(GA,0).x)/SA))),e=textureLod(GB,z.xy/SB,max(0.,log2(px*float(textureSize(GB,0).x)/SB)));c.xy=spin(c.xy,z.z)*flat__;e.xy=spin(e.xy,z.z)*flat__;c.z*=flat__;e.z*=flat__;a_+=c*w.y;b_+=e*w.y;all_+=w.y*w.y;vec2 y=z.xy-WHI.xy;y=spin(y,1.7*log(max(length(y)/WHI.z,.3)));was_[k]=vec4(y,w.y,z.z);thread+=w.y*puffs(spin(z.xy-WHI.xy,7.5*log(max(length(z.xy-WHI.xy)/WHI.z,.3)))*.3+float(k)*4.);streak+=w.y*smoothstep(.44,.72,puffs(y*.05+float(k)*9.)*.62+puffs(y*.34+float(k)*5.)*.42+.05*arm);}
    all_=mix(1.,sqrt(all_),smoothstep(.3,1.5,omega(x_*WHI.z)*WP));a=vec4(a_.xyz/all_,a_.w);b=vec4(b_.xyz/all_,b_.w);float e=.35;vec2 g_=vec2(whirled(flat_+vec2(e,0.))-whirled(flat_-vec2(e,0.)),whirled(flat_+vec2(0.,e))-whirled(flat_-vec2(0.,e)))/(2.*e);a.xy+=g_;
    // Foam gathers on the arms and is drawn out into streaks. Round the foot the sea is white.
    a.w=a.w*.6+1.25*streak*mix(.45,1.25,smoothstep(.3,.58,thread))*exp(-max(x_-1.,0.)*.12)+.45*smoothstep(4.5,1.5,x_)*smoothstep(-.3,1.6,heaps(flat_))+(.25+1.1*smoothstep(.36,.62,thread))*exp(-max(x_-.8,0.)*max(x_-.8,0.)*1.6);}
#endif
  vec3 to=at_-EYE,v=normalize(-to);float far=length(to);vec2 g=a.xy+b.xy;vec3 n=normalize(vec3(-g.x,1.,-g.y));float c=clamp(dot(n,v),.02,1.);
  // Far out each point stands for many waves, and one sees the sides that face the eye. They mirror less than a flat sea would, and higher sky. So a sea keeps its own colour up to the horizon.
  float many=smoothstep(.5,4.,la+lb*.5);c=min(1.,mix(c,sqrt(c*c+.045),many));
  // Seen flat, a rough sea mirrors less than a still one would.
  float blur=clamp(ROUGH+min(la,6.)*.06,0.,1.),k=mix(.02+.98*pow(1.-c,5.*exp(-1.2*blur)),.02+.98*pow(1.-c,5.)/(1.+blur*6.),.35);vec3 r=reflect(-v,n);r.y=mix(abs(r.y),sqrt(r.y*r.y+.12),many);
  vec3 col=sky(normalize(r),blur)*k*SHINE;float hi=a.z+b.z;vec3 sun=LAMPS>0?LP[0].xyz:vec3(0.,1.,0.);
  // Light that went into the water comes out again in its colour, most of all through thin crests with the sun behind them.
  vec3 deep=BODY*(SKYC*.42+(LAMPS>0?LC[0].rgb*max(sun.y,0.)*.35:vec3(0.)));float thin=max(0.,hi)*pow(max(dot(v,-normalize(sun*vec3(1.,.2,1.)-n*.35)),0.),3.);if(LAMPS>0)deep+=mix(TINT*TINT,BODY*2.5,min(CLOUD/9.,.85))*LC[0].rgb*min(thin*.2,.4);deep+=BODY*SKYC*clamp(hi*.22,-.2,.6);col+=deep*(1.-k);
  for(int i=0;i<LAMPS;i++){vec3 h=normalize(LP[i].xyz+v);float s=max(dot(n,h),0.),e=mix(500.,50.,blur);col+=LC[i].rgb*pow(s,e)*(e+8.)*.012*mix(.04,1.,pow(1.-max(dot(h,v),0.),5.))*SHINE;}
  // Foam is a net of bubbles that opens up as it gets old.
  
#ifdef WHIRL
  a.w*=smoothstep(.5,1.05,x_);
#endif
  float fo=a.w*1.05+b.w*.55;if(fo>.02){vec2 q=flat_+g*.6;float w=clamp(1.-far/260.,0.,1.);
    // It is torn and pulled along, so no two of its holes are alike: large ones, small ones in what is left between them, and froth.
    q+=(vec2(cloud(q*.4),cloud(q*.4+9.))-.5)*2.2+(vec2(cloud(q*1.3+3.),cloud(q*1.3+17.))-.5)*.6;fo*=.5+cloud(q*.33+5.)*.95;float big=net(q*vec2(.75,1.05)),mid=net(q*2.3+4.),fine_=net(q*6.7);
#ifdef WHIRL
    big=mid=fine_=0.;for(int k=0;k<2;k++){vec2 z=was_[k].xy+g*.6;z+=(vec2(cloud(z*.4),cloud(z*.4+9.))-.5)*2.2;big+=net(z*vec2(.75,1.05)*.5)*was_[k].z;mid+=net(z*1.3+4.)*was_[k].z;fine_+=net(z*3.7)*was_[k].z;}w=clamp(1.-far/900.,.3,1.);{/* Lace: holes in holes, thinner towards its edges, and broken up by the swells. */float hole=0.;for(int k=0;k<2;k++){vec2 z=was_[k].xy;z+=(vec2(cloud(z*.13),cloud(z*.13+9.))-.5)*7.;hole+=min(1.,net(z*.17)*1.5)*was_[k].z*.55+min(1.,net(z*.46+3.)*1.4)*was_[k].z*.45;}fo*=mix(1.,.2+1.05*smoothstep(.95,.3,hole),smoothstep(40.,160.,far)*.7+.3);fo*=.45+.75*smoothstep(-1.2,1.2,hi*.4+heaps(flat_)*.5);}
#endif
    float t=mix(.5,min(1.,big*1.25)*(.45+.55*min(1.,mid*1.5))*.8+.34*fine_+.12*mid,w),m=smoothstep(.02,.5,fo*1.25-t*.62*(1.-smoothstep(.35,.95,fo)));vec3 l=SKYC*.62;for(int i=0;i<LAMPS;i++)l+=LC[i].rgb*max(dot(n,LP[i].xyz),0.)*.5;
#ifdef WHIRL
    for(int i=0;i<LAMPS;i++)l+=LC[i].rgb*max(dot(n,LP[i].xyz)*.7+.3,0.)*.75*smoothstep(5.,1.,x_);
#endif
    col=mix(col,l*(.82+.18*cloud(q*9.)),clamp(m,0.,1.)*mix(.94,.5+.44*clamp(fo,0.,1.),WHIRLED));}
  float haze=1.-exp(-far/FAR*2.2);haze*=haze;vec3 s=sky(normalize(vec3(to.x,.02*far,to.z)),.6);
#ifdef WHIRL
  if(HAZE>0.)haze=(1.-exp(-far/HAZE))/.6;
#endif
  col=mix(col,s,haze*.6);
#ifdef WHIRL
  col=max(col,BODY*SKYC*.1);
#endif
  o=vec4(col*EXPO,1.);if(SHOW>.5)o=vec4(vec3(SHOW>1.5?clamp(.5+hi*.2,0.,1.):1.),1.);}`;
const FILM = `uniform sampler2D S;uniform int MANY,SHOW;out vec4 o;vec3 srgb(vec3 c){return mix(c*12.92,1.055*pow(max(c,vec3(1e-5)),vec3(1./2.4))-.055,step(vec3(.0031308),c));}
void main(){ivec2 a=ivec2(gl_FragCoord.xy)*MANY;o=vec4(0.);for(int y=0;y<MANY;y++)for(int x=0;x<MANY;x++){vec4 s=texelFetch(S,a+ivec2(x,y),0);vec3 c=s.rgb;float m=max(c.r,max(c.g,c.b));if(m>.7){float k=.7+.3*(1.-exp(-(m-.7)/.3));c=mix(c/m*k,vec3(k),smoothstep(1.,6.,m)*.8);}o+=vec4((SHOW>0?c:clamp(srgb(c),0.,1.))*s.a,s.a);}o/=float(MANY*MANY);}`;

type Patch = { start: Tex; sum: Pair; grad: Pair; size: number };
export class Sea {
  private l: Patch[] = []; private n = 0; private sig = ''; private raw?: Tex; private sum?: Pair; private none: Tex; steps = 0; time = 0; private last?: SeaWind;
  constructor(private card: Card) { this.none = card.tex(1, 1); }
  private room(n: number) { if (n === this.n) return; this.free(); this.n = n; this.l = [0, 1].map(() => ({ start: this.card.tex(n, n, 'rgba32'), sum: this.card.pair(n, n, this.card.fine ? 'rgba32' : 'rgba16'), grad: { a: this.even(n), b: this.even(n) }, size: 1 })); }
  /** A picture that repeats, with smaller copies of itself. */
  private even(n: number) { const g = this.card.g, t = this.card.tex(n, n); g.bindTexture(g.TEXTURE_2D, t.t); for (const k of [g.TEXTURE_WRAP_S, g.TEXTURE_WRAP_T]) g.texParameteri(g.TEXTURE_2D, k, g.REPEAT); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR); g.generateMipmap(g.TEXTURE_2D); return t; }
  private height: Tex[] = [];
  private free() { this.l.forEach((p) => this.card.free(p.start, p.sum, p.grad)); this.card.free(...this.height); this.height = []; this.l = []; }
  drop() { this.free(); this.card.free(this.raw, this.sum, this.none); }
  reset() { this.steps = 0; this.time = 0; this.sig = ''; this.l.forEach((p) => this.card.clear(p.grad.a, p.grad.b)); }
  private small(t: Tex) { const g = this.card.g; g.bindTexture(g.TEXTURE_2D, t.t); g.generateMipmap(g.TEXTURE_2D); }
  step(s: SeaWind, dt: number) {
    const c = this.card, n = 2 ** Math.round(Math.min(9, Math.max(6, s.fine))); this.room(n); while (this.height.length < 2) this.height.push(this.even(n)); const sizes = [s.wide, s.wide / 8.37], a = (s.way * Math.PI) / 180, WAY = [Math.sin(a), -Math.cos(a)], sig = JSON.stringify([n, sizes, s.wind, s.way, s.high, s.seed]); this.last = s; this.steps++; this.time += dt * s.speed;
    if (sig !== this.sig) { this.sig = sig; this.l.forEach((p, i) => { p.size = sizes[i]; const cut = (2 * Math.PI * n * 0.32) / sizes[0]; c.run(START, [p.start], { SIZE: p.size, WIND: Math.max(0.5, s.wind), HIGH: s.high, SMALL: i ? 1e9 : cut, BIG: i ? cut : 0, WAY, N: { i: n }, SEED: { i: Math.round(s.seed) + i * 31 } }); }); }
    this.l.forEach((p, i) => {
      c.run(NOW, [p.sum.a], { S: p.start, SIZE: p.size, T: this.time, N: { i: n } }); for (const DOWN of [0, 1]) for (let h = 1; h < n; h *= 2) c.turn(TURN, p.sum, 'S', { N: { i: n }, HALF: { i: h }, DOWN: { i: DOWN } });
      c.run(BREAK, [p.grad.b], { S: p.sum.a, L: p.grad.a, SIZE: p.size, CHOP: s.chop, FOAM: s.foam <= 0 ? -9 : 0.42 + s.foam * 0.3, GAIN: 1 - Math.exp(-dt * 7), KEEP: Math.exp(-dt / Math.max(0.05, s.life * (i ? 0.4 : 1))), N: { i: n } }); [p.grad.a, p.grad.b] = [p.grad.b, p.grad.a]; this.small(p.grad.a); c.run(COPY, [this.height[i]], { S: p.sum.a }); this.small(this.height[i]);
    });
  }
  /** Draws onto the canvas. The camera stands `k.eye.far` high in metres and looks `k.eye.up` degrees down. */
  paint(k: View, w: number, h: number, { pic, under }: { pic?: Tex; under?: Tex } = {}, show = 0, rays = 1, whirl?: Whirl, stand?: Stand, /** Draws something into the picture before it is developed. */ over?: (sea: Tex, vals: Record<string, Val>, later: number) => Tex, /** For how long the shutter is open, and how many moments of that are added up. */ open = 0, moments = 1) {
    const c = this.card, s = this.last; if (!s || !this.l.length) return; const W = Math.round(w * rays), T = Math.round(h * rays); if (this.raw?.w !== W || this.raw.h !== T) { c.free(this.raw); this.raw = c.tex(W, T); } c.clear(this.raw);
    const rad = Math.PI / 180, tall = stand?.tall ?? Math.tan((k.eye.wide * rad) / 2), up = k.eye.up * rad, round = k.eye.round * rad, z: V3 = [Math.sin(round) * Math.cos(up), -Math.sin(up), -Math.cos(round) * Math.cos(up)], x: V3 = [Math.cos(round), 0, Math.sin(round)], y: V3 = [x[1] * z[2] - x[2] * z[1], x[2] * z[0] - x[0] * z[2], x[0] * z[1] - x[1] * z[0]], EYE = [k.body.place[0], Math.max(0.3, k.eye.far) + k.body.place[1], k.body.place[2]], mul = (v: V3, q: number) => v.map((n) => n * q) as V3, four = (fn: (l: Lamp) => number[]) => { const d = new Float32Array(16); k.lamps.slice(0, 4).forEach((l, i) => d.set(fn(l), i * 4)); return d; }, FAR = stand ? 2500 : 900;
    if (stand) { z.splice(0, 3, ...stand.z); x.splice(0, 3, ...stand.x); y.splice(0, 3, ...stand.y); EYE.splice(0, 3, ...stand.eye); }
    const W_: Record<string, Val> = whirl ? { WHI: [...whirl.at, whirl.wide, whirl.fast], WT: whirl.time, CLIMB: whirl.climb, ROWN: rays > 1 ? 900 : 420, ALON: rays > 1 ? 720 : 300, CLOUDS: whirl.clouds, HAZE: whirl.haze } : {}, HOR = -z[1] / Math.hypot(z[0], z[2]);
    const base: Record<string, Val> = { ...W_, A: this.height[0], B: this.height[1], GA: this.l[0].grad.a, GB: this.l[1].grad.a, SA: this.l[0].size, SB: this.l[1].size, CHOP: s.chop, EYE, AX: mul(x, tall), AY: mul(y, tall), AZ: z, ASP: w / h, TALL: tall, HOR: (stand ? HOR : Math.tan(up)) / tall, LOW: stand ? Math.min(-1.6, HOR / tall - 0.5) : -3.2, FAR, PIC: pic ?? this.none, LOW_: under ?? this.none, HAS: pic ? 1 : 0, UNDER: under ? 1 : 0, CLOUD: k.stuff.cloud, TINT: k.stuff.tint, BODY: k.stuff.body, SKYC: k.sky, SHINE: k.stuff.shine, ROUGH: k.stuff.rough, TI: this.time, EXPO: k.exposure, SHOW: show, LAMPS: { i: Math.min(4, k.lamps.length) }, LP: four((l) => [...(l.kind === 'sun' ? towards(l.round, l.up) : towards(0, 60)), 0]), LC: four((l) => [...mul(l.colour, l.power), 0]) };
    const D = whirl ? '\n#define WHIRL\n' : ''; let all: Tex = this.raw;
    for (let i = 0; i < moments; i++) {
      const raw = this.raw; if (i) { base.WT = whirl!.time + (open * i) / moments; W_.WT = base.WT; }
      if (whirl?.clouds) c.run(SKY, [raw], { ...W_, EYE, AX: base.AX, AY: base.AY, AZ: z, SKYC: k.sky, ASP: w / h }); else if (i) c.clear(raw);
      c.strips(D + NET, D + SKIN, ((whirl ? (W_.ALON as number) : ALONG) + 1) * 2, whirl ? (W_.ROWN as number) : ROWS, raw, base); all = over?.(raw, base, (open * i) / moments) ?? raw;
      if (moments > 1) { if (this.sum?.a.w !== W || this.sum.a.h !== T) { c.free(this.sum); this.sum = c.pair(W, T); } if (!i) c.clear(this.sum.a); c.turn(ADD, this.sum, 'A', { S: all, PART: 1 / moments }); all = this.sum.a; }
    }
    c.run(FILM, null, { S: all, MANY: { i: Math.max(1, Math.round(rays)) }, SHOW: { i: show } }, [w, h]);
  }
}
const ADD = 'uniform sampler2D S,A;uniform float PART;out vec4 o;void main(){ivec2 f=ivec2(gl_FragCoord.xy);o=texelFetch(A,f,0)+min(texelFetch(S,f,0),vec4(60.))*PART;}';
const COPY = 'uniform sampler2D S;out vec4 o;void main(){o=texelFetch(S,ivec2(gl_FragCoord.xy),0);}';
