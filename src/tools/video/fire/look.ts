import { BLOCK, Card, gridOf, type Grid, type Pair, type Tex, type V3, type Val } from './grid';
import type { Solver } from './solver';

/** Makes a picture of the fire and smoke in a box: light that falls through the smoke, the glow of the flames on it, and then one ray for each point of the picture. */
export interface Colours { /** How hot the hottest flame is, in kelvin, for colours like in nature. 0 takes the three colours. */ kelvin: number; core: V3; middle: V3; edge: V3; /** How bright the flames are, and how thick. */ bright: number; thick: number; smoke: V3; dense: number; /** One colour for all flames. */ flame?: V3; /** How much darker colder flames are. 1 is like glowing coal. */ contrast: number; /** Blue where fresh fuel burns. */ blue: number; /** How much the flames light the smoke. */ glow: number }
export interface Lamp { kind: 'sun' | 'lamp' | 'spot'; /** Where a sun shines from, in degrees round and up. */ round: number; up: number; /** Where a lamp is and what a spot looks at, in metres. */ pos: V3; aim: V3; /** Degrees, and how soft its edge is. */ cone: number; edge: number; /** Of a lamp it is what arrives one metre away. */ colour: V3; power: number; /** How much smoke throws light forward. */ forward: number }
export interface Eye { round: number; up: number; far: number; /** Degrees. */ wide: number; aim: V3; /** A camera that is known in full, like that of a film. The rest does not count then. */ full?: View }
/** The fire as a thing in space: moved, turned round the middle of its box, and scaled. It burns the same. */
export interface Body { place: V3; turn: V3; scale: number; /** It is moved, turned and scaled round the middle of its floor, not of its box. */ foot?: boolean }
export interface Look { colours: Colours; lamps: Lamp[]; /** Light from above and all around. */ sky: V3; eye: Eye; body: Body; /** What nodes decide. */ skin?: Skin; /** Light that spills over around the flames. */ bloom: number; exposure: number; /** It fades towards the sides of the picture, over this share of its height, so that nothing is cut off when the picture is made smaller. */ rim?: number; /** Steps a cube of the finer box. */ steps: number; /** Among things that stand between it and the lamps: how far each lamp sees, four small pictures beside each other, and how it sees the cubes of the smoke. */ hidden?: { tex: Tex; told: Float32Array; is: string } }
/** What the picture shows: the finished one, or one thing of it as grey, to colour it with other nodes. */
export type Show = 'picture' | 'flame' | 'smoke' | 'heat' | 'sparks' | 'cover' | 'depth' | 'shade' | 'light' | 'taut';
export const SHOWS: Show[] = ['picture', 'flame', 'smoke', 'heat', 'sparks', 'cover', 'depth', 'shade', 'light', 'taut'];

/** The colour of something that glows at so many kelvin, in linear light, with its brightest part at 1. After Planck, with the CIE curves in the form of Wyman, Sloan and Shirley (2013). */
export const glowing = (k: number): V3 => {
  const bell = (x: number, a: number, m: number, l: number, r: number) => a * Math.exp(-0.5 * ((x - m) * (x < m ? l : r)) ** 2); let X = 0, Y = 0, Z = 0;
  for (let n = 380; n <= 780; n += 10) { const e = 1 / (n ** 5 * (Math.exp(14387769 / (n * k)) - 1)) * 1e15; X += e * (bell(n, 1.056, 599.8, 0.0264, 0.0323) + bell(n, 0.362, 442, 0.0624, 0.0374) + bell(n, -0.065, 501.1, 0.049, 0.0382)); Y += e * (bell(n, 0.821, 568.8, 0.0213, 0.0247) + bell(n, 0.286, 530.9, 0.0613, 0.0322)); Z += e * (bell(n, 1.217, 437, 0.0845, 0.0278) + bell(n, 0.681, 459, 0.0385, 0.0725)); }
  const c: V3 = [3.2406 * X - 1.5372 * Y - 0.4986 * Z, -0.9689 * X + 1.8758 * Y + 0.0415 * Z, 0.0557 * X - 0.204 * Y + 1.057 * Z], most = Math.max(...c); return c.map((x) => Math.max(0, x / most)) as V3;
};
/** Nodes that decide colours and thickness at every place of the fire, as code: `DRIVE` puts what `ids` name into `dv_…`. */
export interface Skin { code: string; ids: string[]; vals: Record<string, Val>; /** Changes when it would look different. */ sig: string }
const lerp = (a: V3, b: V3, k: number) => a.map((x, i) => x + (b[i] - x) * k) as V3;
export const RAMP = 32;
/** The colours of the flames from cold to hot, with how much light they give. */
export const flames = (c: Colours): Float32Array => { const d = new Float32Array(RAMP * 4); for (let i = 0; i < RAMP; i++) { const x = i / (RAMP - 1); let col: V3, light: number; if (c.kelvin > 0) { const k = 900 + (c.kelvin - 900) * x; col = glowing(k); light = (k / c.kelvin) ** (5 * c.contrast); } else { col = x < 0.5 ? lerp(c.edge, c.middle, x * 2) : lerp(c.middle, c.core, x * 2 - 1); light = 0.06 + 0.94 * x ** (1.6 * c.contrast); } if (c.flame) { col = c.flame; light = 1; } d.set([...col.map((q) => q * light), light], i * 4); } return d; };

const FIRE = `uniform vec4 RA[${RAMP}];vec3 fire(float x){x=clamp(x,0.,1.)*${RAMP - 1}.;int i=int(x);return mix(RA[i].rgb,RA[min(i+1,${RAMP - 1})].rgb,x-float(i));}
/** How hot it looks, and how much flame there is. */
float hot(vec4 d){return clamp(d.y*.42+d.w*.28,0.,1.);}`;
/** What the code of nodes may not use as a name, because it is taken here. */
const TAKEN = /(?<![.\w])(at|cell|get|tri|hash|h13|noise|fire|hot|skin|phase|both|u|o|Grid|D|LI|LJ|GL|M|L|E|SZ|EYE|AX|AY|AZ|LP|LC|LG|LA|LAMPS|SKYC|SMOKE|ASP|DENSE|H|STEP|THICK|BRIGHT|GLOW|OPEN|SHOW|RA|BLUE|CONTRAST|CORE|MIDDLE|EDGE)\b/g;
export const apart = (code: string) => code.replace(TAKEN, 'n_$1');
/** How the place `p`, counted in cubes, looks: `cS` smoke, `cD` how dense it is, `cF` flames, `cB` how bright and `cT` how thick. Without nodes it is the same everywhere but for the heat. */
const LOOKING = (s?: Skin) => { const on = (id: string) => !!s?.ids.includes(id), pick = (id: string, or: string) => (on(id) ? `max(dv_${id},0.)` : or), own = ['core', 'middle', 'edge'].some(on), glow = on('kelvin'); return `${FIRE}uniform vec3 SZ,SMOKE,CORE,MIDDLE,EDGE;uniform float DENSE,THICK,BRIGHT,BLUE,H,CONTRAST;${s?.code ?? ''}
vec3 cS,cF;float cD,cB,cT;
void skin(vec3 p,vec4 x,vec3 way){${s ? 'vec3 m=p*H;FI=vec4(hot(x),x.w,x.x,x.z);Q=m.xy/SZ.xy;PO=m-vec3(SZ.x*.5,0.,SZ.z*.5);GE=m/min(SZ.x,min(SZ.y,SZ.z));KK=SZ.xy*.5;AS=SZ.x/SZ.y;TI=W.z;PX=.004;VW=N0=NT=-way;DR=way;DRIVE();' : ''}
  cS=${pick('smoke', 'SMOKE')};cD=${pick('dense', 'DENSE')};cB=${pick('bright', 'BRIGHT')};cT=${pick('thick', 'THICK')};float y=hot(x);
  ${on('flame') ? 'cF=max(dv_flame,0.);' : own ? `cF=(y<.5?mix(${pick('edge', 'EDGE')},${pick('middle', 'MIDDLE')},y*2.):mix(${pick('middle', 'MIDDLE')},${pick('core', 'CORE')},y*2.-1.))*(.06+.94*pow(y,1.6*CONTRAST));` : glow ? 'float k=max(dv_kelvin,901.),t=900.+(k-900.)*y;cF=fire((t-900.)/6100.)*pow(t/k,5.*CONTRAST);' : 'cF=fire(y);'}
  if(BLUE>0.){float f=smoothstep(.02,.35,x.z)*smoothstep(1.4,.2,x.x*3.);f=clamp(f*BLUE,0.,1.);cF=cF*pow(1.-f,3.)+vec3(.05,.2,1.)*.025*f;}}`; };
/** How dense the smoke is where nodes decide it, before light falls through it. */
const THICKEN = (s: Skin) => `${LOOKING(s)}uniform sampler2D D;uniform Grid M;out vec4 o;void main(){ivec3 c=cell(M);o=get(D,c,M);if(o.x>.001){skin(vec3(c)+.5,o,vec3(0.,0.,-1.));o.x*=cD;}}`;
/** Which parts of the box are close enough to smoke or fire to need light. Each is `WIDE` cubes wide, and `R` more on all sides count. */
const WIDE = 8, AROUND = `uniform sampler2D BU;uniform Grid K,Q;uniform float R;out vec4 o;void main(){vec3 c=vec3(cell(Q))*${WIDE}.;ivec3 a=max(ivec3(floor((c-R)/${BLOCK}.)),ivec3(0)),b=min(ivec3(floor((c+${WIDE}.+R)/${BLOCK}.)),K.n-1);o=vec4(0.);for(int z=a.z;z<=b.z;z++)for(int y=a.y;y<=b.y;y++)for(int x=a.x;x<=b.x;x++)if(texelFetch(BU,at(ivec3(x,y,z),K),0).x>0.){o=vec4(1.);return;}}`;
const NEAR = `uniform sampler2D AR;uniform Grid Q;bool some(vec3 p){return get(AR,ivec3(p)/${WIDE},Q).x>0.;}`;
/** How much light comes through the smoke to each place, from up to four lamps and from the sky above and around. */
const LIGHT = (many: boolean, among = false) => `${among ? `uniform sampler2D HID;uniform vec4 TOLD[16];uniform float SIDE;
/* Whether a thing stands between a place and a lamp. */float free(int i,vec3 p){vec4 c=TOLD[i*4]*p.x+TOLD[i*4+1]*p.y+TOLD[i*4+2]*p.z+TOLD[i*4+3];if(c.w<=0.)return 1.;vec3 q=c.xyz/c.w*.5+.5;if(min(q.x,q.y)<.01||max(q.x,q.y)>.99)return 1.;vec2 t=(q.xy*.5+vec2(ivec2(i&1,i>>1))*.5)*SIDE-.5,f=fract(t);ivec2 b=ivec2(floor(t));float s=0.;for(int k=0;k<4;k++){ivec2 e=ivec2(k&1,k>>1);if(texelFetch(HID,b+e,0).x+.002>q.z)s+=(e.x>0?f.x:1.-f.x)*(e.y>0?f.y:1.-f.y);}return s;}
` : ''}uniform sampler2D D;uniform Grid M,L;uniform vec4 LP[4];uniform int LAMPS;uniform vec3 UP[4];uniform float DENSE,H;layout(location=0) out vec4 o;${many ? 'layout(location=1) out vec4 o2;' : ''}${NEAR}
float thick(vec3 p,vec3 d,int n,float far){float s=0.,a=.6;for(int i=0;i<n;i++){float t=far*pow((float(i)+a)/float(n),1.5),w=far*(pow((float(i)+1.)/float(n),1.5)-pow(float(i)/float(n),1.5));vec3 q=p+d*t;if(any(lessThan(q,vec3(0.)))||any(greaterThan(q,vec3(M.n))))break;s+=tri(D,q,M).x*w;}return s;}
void main(){vec3 k=vec3(M.n)/vec3(L.n),p=(vec3(cell(L))+.5)*k;float len=float(max(M.n.x,max(M.n.y,M.n.z))),e=DENSE*H;vec4 a=vec4(1.);if(!some(p)){${many ? 'o=o2=a;' : 'o=a;'}return;}
  for(int i=0;i<LAMPS;i++){bool near=LP[i].w>.5;vec3 to=near?LP[i].xyz-p:LP[i].xyz;float far=near?min(length(to),len*1.2):len*.8;float s=${among ? 'free(i,p)' : '1.'};if(s>0.)s*=exp(-e*thick(p,normalize(to+1e-5),18,far));if(i==0)a.x=s;else if(i==1)a.y=s;else if(i==2)a.z=s;else a.w=s;}
  float b=0.;for(int i=0;i<4;i++)b+=exp(-e*.8*thick(p,UP[i],5,len*.3))*(i==0?.4:.2);${many ? 'o=a;o2=vec4(b);' : 'o=vec4(a.xyz,b);'}}`;
/** The light the flames give, on a coarse box. */
const EMBER = (s?: Skin) => `${LOOKING(s)}uniform sampler2D D;uniform Grid M,E;${NEAR}out vec4 o;void main(){vec3 k=vec3(M.n)/vec3(E.n),p=vec3(cell(E))*k;o=vec4(0.);if(!some(p+k*.5))return;for(int i=0;i<8;i++){vec3 q=p+k*(vec3(ivec3(i&1,(i>>1)&1,i>>2))*.5+.25);vec4 d=tri(D,q,M);if(d.w<.001)continue;skin(q,d,vec3(0.,0.,-1.));o.rgb+=cF*cB*d.w*.125;}}`;
/** Spreads it a little further each time. */
/** Two rings in one go, the second made of the first. On a phone every pass costs more to set up than these few places take to read. */
const SPREAD = `uniform sampler2D E0,A;uniform Grid E;uniform ivec3 W;uniform vec3 G;layout(location=0) out vec4 o;layout(location=1) out vec4 all;
vec4 ring(ivec3 c,int w){vec4 s=get(E0,c,E)*.4;for(int i=0;i<3;i++){ivec3 e=ivec3(0);e[i]=w;ivec3 a=c-e,b=c+e;if(a[i]>=0)s+=get(E0,a,E)*.1;if(b[i]<E.n[i])s+=get(E0,b,E)*.1;}return s;}
void main(){ivec3 c=cell(E);vec4 one=ring(c,W.x),s=one*.4;for(int i=0;i<3;i++){ivec3 e=ivec3(0);e[i]=W.y;ivec3 a=c-e,b=c+e;if(a[i]>=0)s+=ring(a,W.x)*.1;if(b[i]<E.n[i])s+=ring(b,W.x)*.1;}o=s;all=get(A,c,E)+one*G.x+s*G.y;}`;
/** One ray for each point. Thin smoke covers little, so it is dimmed to match on a screen, or it would have a pale rim. Between two looks it counts with the middle of both, or thin flames would be grainy. Towards the open sides of the box it all fades, so that nothing is cut off. Smoke takes light away and throws the lamps, the sky and the flames back; flames add their own. */
const RAY = (s: Skin | undefined, many: boolean, held = false) => `${LOOKING(s)}${held ? 'uniform sampler2D FAR;uniform float FARK;' : ''}uniform sampler2D D,LI,LJ,GL,BU;uniform Grid M,L,E,K;uniform vec3 EYE,AX,AY,AZ,SKYC;uniform vec4 LP[4],LC[4],LG[4],LA[4];uniform float ASP,STEP,GLOW;uniform vec2 OPEN;uniform int SHOW,LAMPS;out vec4 o;
float phase(float c,float g){float q=1.+g*g-2.*g*c;return (1.-g*g)/(q*sqrt(q));}
float both(float c,float g){return mix(phase(c,g),phase(c,-.25),.3);}
void main(){vec2 q=(u*2.-1.)*vec2(ASP,1.);vec3 d=normalize(AZ+AX*q.x+AY*q.y),lo=vec3(-SZ.x*.5,0.,-SZ.z*.5),hi=vec3(SZ.x*.5,SZ.y,SZ.z*.5),v=1./(d+vec3(equal(d,vec3(0.)))*1e-6),a=(lo-EYE)*v,b=(hi-EYE)*v,mn=min(a,b),mx=max(a,b);
  float t0=max(max(mn.x,max(mn.y,mn.z)),0.),t1=min(mx.x,min(mx.y,mx.z));o=vec4(0.);${held ? '{float f=texture(FAR,u).w;if(f>0.)t1=min(t1,f*FARK);}' : ''}if(t1<=t0)return;
  ivec2 px=ivec2(gl_FragCoord.xy)&3,py=ivec2(px.x^px.y,px.y);float tile=float((py.x&1)*8+(py.y&1)*4+(py.x>>1)*2+(py.y>>1)),h=H/STEP,gone=h*(tile+.5)/16.,t=t0+gone,through=1.,edge=-1.;vec4 last=vec4(0.);vec3 dice=fract(tile*vec3(.8191725,.6710436,.5497005)+.5);vec3 sum=vec3(0.),smoke=vec3(0.);float fl=0.,ht=0.;vec3 kl=vec3(L.n)/vec3(M.n),ke=vec3(E.n)/vec3(M.n);float ph[4];for(int i=0;i<4;i++)ph[i]=both(dot(d,LP[i].xyz),LG[i].x);
  for(int i=0;i<900;i++){if(t>t1||through<.004)break;vec3 p=(EYE+d*t-lo)/H;
    if(t>=edge){ivec3 b=clamp(ivec3(floor(p/${BLOCK}.)),ivec3(0),K.n-1);vec3 e=((vec3(b)+step(0.,d))*${BLOCK}.*H+lo-EYE)*v;edge=max(min(e.x,min(e.y,e.z)),t);if(texelFetch(BU,at(b,K),0).x<=0.){t+=h*max(1.,ceil((edge-t)/h));last=vec4(0.);gone=h;continue;}}dice=fract(dice+vec3(.8191725,.6710436,.5497005));vec3 near=dice-.5,pl=p*kl+near,pe=p*ke+near;p+=near;vec4 z=tri(D,p,M);vec3 r=p/vec3(M.n);vec2 rim=min(r.xz,1.-r.xz);z*=mix(1.,smoothstep(0.,.05,min(rim.x,rim.y)),OPEN.x)*mix(1.,smoothstep(.03,.2,1.-r.y),OPEN.y);vec4 x=(z+last)*.5;last=z;float w=gone;if(x.x+x.w<.004){gone=h*1.6;t+=gone;continue;}gone=h;
    skin(p,x,d);float e=x.x*cD,k=1.-exp(-e*w);if(SHOW==0){vec3 li=vec3(0.);if(e>.001){vec4 s=tri(LI,pl,L);vec3 lit=SKYC*${many ? 'tri(LJ,pl,L).x' : 's.w'}+tri(GL,pe,E).rgb*GLOW;
        for(int n=0;n<LAMPS;n++){float g=ph[n];if(LP[n].w>.5){vec3 to=(LP[n].xyz-p)*H;float far=max(dot(to,to),.0025);to/=sqrt(far);g=both(dot(d,to),LG[n].x)/far;if(LP[n].w>1.5)g*=smoothstep(LG[n].y,LG[n].z,dot(-to,LA[n].xyz));}lit+=LC[n].rgb*g*(n==0?s.x:n==1?s.y:n==2?s.z:s.w);}li=cS*lit;}
      smoke+=through*li*k;sum+=through*cF*x.w*cB*(1.-exp(-cT*x.w*w));}
    fl+=through*x.w*cT*w;ht=max(ht,x.y*min(1.,(x.w+x.x)*4.));through*=1.-k;t+=h;}
  if(SHOW==1){o=vec4(vec3(1.-exp(-fl*1.4)),1.);return;}if(SHOW==2){o=vec4(vec3(1.-through),1.);return;}if(SHOW==3){o=vec4(vec3(min(ht*.45,1.)),1.);return;}

  o=vec4(sum+smoke*pow(1.-through,1.2),1.-through);}`;
/** Sixteen points next to each other look at sixteen places in the cubes. Together they are smooth, which this does: every point becomes the middle of its sixteen. */
const CALM = 'uniform sampler2D S;uniform vec2 PX;out vec4 o;void main(){vec4 s=vec4(0.);for(int y=-1;y<2;y++)for(int x=-1;x<2;x++)s+=textureLod(S,u+PX*vec2(x,y)*1.3333333,0.)*(x==0?1.:1.5)*(y==0?1.:1.5);o=s/16.;}';
/** Makes a small picture larger without corners: each point is a smooth curve through the sixteen round it. */
const GROW = 'uniform sampler2D S;uniform vec2 PX;out vec4 o;void main(){vec2 q=u/PX-.5,f=fract(q),i=q-f+.5,a=(1.-f)*(1.-f)*(1.-f)/6.,d=f*f*f/6.,b=2./3.-f*f*(1.-f*.5),c=1.-a-b-d,g=a+b,h=c+d,x=i-1.+b/g,y=i+1.+d/h;o=(textureLod(S,x*PX,0.)*g.x+textureLod(S,vec2(y.x,x.y)*PX,0.)*h.x)*g.y+(textureLod(S,vec2(x.x,y.y)*PX,0.)*g.x+textureLod(S,y*PX,0.)*h.x)*h.y;}';
const HALF = 'uniform sampler2D S;uniform vec2 PX;uniform float CUT;out vec4 o;void main(){vec4 s=vec4(0.);for(int i=0;i<4;i++)s+=min(texture(S,u+PX*(vec2(ivec2(i&1,i>>1))*2.-1.)),vec4(40.))*.25;if(CUT>0.)s.rgb*=smoothstep(CUT*.3,CUT*1.5,max(s.r,max(s.g,s.b)));o=vec4(s.rgb,1.);}';
const BACK = 'uniform sampler2D S,T;uniform vec2 PX;out vec4 o;void main(){vec4 s=texture(S,u)*.25;for(int i=0;i<4;i++){vec2 e=vec2(ivec2(i&1,i>>1))*2.-1.;s+=texture(S,u+PX*e)*.0625+texture(S,u+PX*e.xy*vec2(i<2?1.8:0.,i<2?0.:1.8))*.125;}o=texture(T,u)+s;}';
/** Light to what a screen shows. Bright parts roll off gently and lose colour, as on film. What only glows also gets some cover, or it would vanish over a bright picture. */
const FILM = `uniform sampler2D S,B;uniform float BLOOM,EXPO,RIM,ASP;uniform int SHOW,FLAT;out vec4 o;
vec3 film(vec3 x){float m=max(x.r,max(x.g,x.b));if(m<=0.)return vec3(0.);float t=1.-exp(-m);vec3 c=x/m;c=mix(c,vec3(1.),smoothstep(1.6,9.,m)*.75);return mix(c*t,1.-exp(-x),.7);}
vec3 srgb(vec3 c){return mix(c*12.92,1.055*pow(max(c,vec3(1e-5)),vec3(1./2.4))-.055,step(vec3(.0031308),c));}
void main(){vec4 s=texture(S,u);if(SHOW>0){o=vec4(s.rgb,1.);return;}vec2 e=min(u,1.-u)*vec2(ASP,1.);float side=RIM>0.?smoothstep(0.,RIM,min(e.x,e.y)):1.;s*=side;vec3 c=film((s.rgb+(BLOOM>0.?texture(B,u).rgb*BLOOM*side:vec3(0.)))*EXPO);c=srgb(c);float a=clamp(max(s.a,max(c.r,max(c.g,c.b))),0.,1.);
  float n=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5;c+=n/255.;o=vec4(clamp(c,0.,a),a);if(FLAT>0)o.rgb/=max(o.a,1e-4);}`;

const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a: V3): V3 => { const l = Math.hypot(...a) || 1; return a.map((x) => x / l) as V3; }, rad = Math.PI / 180;
export const towards = (round: number, up: number): V3 => [Math.sin(round * rad) * Math.cos(up * rad), Math.sin(up * rad), Math.cos(round * rad) * Math.cos(up * rad)];

/** Where the camera is, in metres, with its right, its up and the way it looks. `tall` is half of what it sees one metre away. */
export interface View { eye: V3; x: V3; y: V3; z: V3; tall: number; /** It sees everything the same size: it stands this much further back than where it was put. */ back?: number }
export const viewOf = (e: Eye, size: V3): View => { if (e.full) return e.full; const back = towards(e.round, e.up), tall = Math.tan((e.wide * rad) / 2), long = Math.max(size[1], Math.max(size[0], size[2]) * 0.8), at: V3 = [e.aim[0] * size[0], (0.5 + e.aim[1]) * size[1], e.aim[2] * size[2]], far = (e.far * long * 0.5) / tall, z = back.map((q) => -q) as V3, x = unit(cross(z, Math.abs(z[1]) > 0.999 ? [0, 0, 1] : [0, 1, 0])); return { eye: at.map((q, i) => q + back[i] * far) as V3, x, y: cross(x, z), z, tall }; };

/** From places in the box to places in space and back, and the same for directions. */
export const spaceOf = (b: Body, size: V3) => { const m = turned(b.turn), mid: V3 = [0, b.foot ? 0 : size[1] / 2, 0], way = (d: V3): V3 => [0, 1, 2].map((i) => m[0][i] * d[0] + m[1][i] * d[1] + m[2][i] * d[2]) as V3, back = (d: V3): V3 => m.map((r) => r[0] * d[0] + r[1] * d[1] + r[2] * d[2]) as V3; return { way, back, out: (p: V3): V3 => { const q = way(p.map((x, i) => (x - mid[i]) * b.scale) as V3); return q.map((x, i) => x + mid[i] + b.place[i]) as V3; }, into: (p: V3): V3 => back(p.map((x, i) => (x - mid[i] - b.place[i]) / b.scale) as V3).map((x, i) => x + mid[i]) as V3 }; };
/** Degrees round x, y and z as three rows, which are the sides of a turned thing. */
export const turned = (d: V3): number[][] => { const [a, b, c] = d.map((x) => (x * Math.PI) / 180), [sa, ca, sb, cb, sc, cc] = [Math.sin(a), Math.cos(a), Math.sin(b), Math.cos(b), Math.sin(c), Math.cos(c)]; return [[cb * cc, cb * sc, -sb], [sa * sb * cc - ca * sc, sa * sb * sc + ca * cc, sa * cb], [ca * sb * cc + sa * sc, ca * sb * sc - sa * cc, ca * cb]]; };

/** The part of the picture that the box is in, from its left and bottom to its right and top, as shares. Around it there is nothing to look for. Nothing when the camera is in the box or next to it. */
export function partOf(e: Eye | View, b: Body, size: V3, shape: number): number[] | undefined {
  const see = 'tall' in e ? e : viewOf(e, size), space = spaceOf(b, size), eye = space.into(see.eye), [x, y, z] = [see.x, see.y, see.z].map(space.back), far = Math.hypot(...eye), all = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => { const v = [(i & 1 ? 0.5 : -0.5) * size[0], i & 2 ? size[1] : 0, (i & 4 ? 0.5 : -0.5) * size[2]].map((n, j) => n - eye[j]), on = (d: V3) => v[0] * d[0] + v[1] * d[1] + v[2] * d[2], deep = on(z); return deep > 0.01 * far ? [(on(x) / deep / see.tall / shape + 1) / 2, (on(y) / deep / see.tall + 1) / 2] : undefined; });
  return all.every((q) => q) ? [Math.min, Math.max].flatMap((f) => [0, 1].map((j) => f(...all.map((q) => q![j])))) : undefined;
}
/** Where light of the sky is looked for. */
const UP: V3[] = [[0, 1, 0], [0.8, 0.5, 0.33], [-0.7, 0.5, 0.5], [-0.1, 0.45, -0.88]];
/** Rays for each cube of the smoke, across and down. */
const RAYS = 3, FEWER = 2;
export class Painter {
  private light?: Tex; private around?: Tex; private q?: Grid; private light2?: Tex; private thicker?: Tex; private codes = new Map<string, string>(); private l?: Grid; private e?: Grid; private glow: Tex[] = []; private raw: Tex[] = []; private chain: Tex[] = []; private size = ''; /** How big the picture is that the rays make. It has as many points as the cubes need, and is then drawn larger. */ private rays?: Pair; private lit = ''; private none: Tex;
  /** What belongs to the size before this one, for a scene where a mirror shows the fire too: then two sizes take turns. */ private spare?: { size: string; raw: Tex[]; chain: Tex[]; rays?: Pair };
  constructor(private card: Card, private s: Solver) { this.none = card.tex(1, 1); }
  /** The last picture as light, before it is made fit for a screen. */ get bare() { return this.raw[0]; }
  private glints = new Map<number, Float32Array>(); private glint(kelvin: number) { let r = this.glints.get(kelvin); if (!r) { if (this.glints.size > 20) this.glints.clear(); this.glints.set(kelvin, (r = flames({ kelvin, contrast: 1.6 } as Colours))); } return r; }
  drop() { this.card.free(this.light, this.around, this.light2, this.thicker, ...this.glow, ...this.raw, this.rays, ...this.chain, ...(this.spare ? [...this.spare.raw, ...this.spare.chain, this.spare.rays] : []), this.none); }
  private room(w: number, h: number) {
    const c = this.card; if (!this.light) { const m = this.s.m.n, k = Math.max(1, Math.round((Math.max(...m) / 48) * 2) / 2), low = (q: number) => gridOf(m.map((x) => Math.max(4, Math.ceil(x / q))) as V3); this.l = low(k); this.e = low(Math.max(2, Math.round(Math.max(...m) / 28))); this.q = gridOf(m.map((x) => Math.ceil(x / WIDE)) as V3); this.around = c.tex(this.q.w, this.q.h, 'rgba8', false); this.light = c.tex(this.l.w, this.l.h); this.glow = Array.from({ length: 4 }, () => c.tex(this.e!.w, this.e!.h)); }
    if (this.size === `${w}x${h}`) return; const had = this.spare, now = `${w}x${h}`; this.spare = this.size ? { size: this.size, raw: this.raw, chain: this.chain, rays: this.rays } : undefined; if (had?.size === now) { this.size = now; this.raw = had.raw; this.chain = had.chain; this.rays = had.rays; return; }
    if (had) c.free(...had.raw, ...had.chain, had.rays); this.size = now; this.rays = undefined; this.raw = [c.tex(w, h)]; this.chain = []; let [a, b] = [w, h]; for (let i = 0; i < 6 && Math.min(a, b) > 8; i++) { a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); this.chain.push(c.tex(a, b), c.tex(a, b)); }
  }
  /** Which start of the fire the light was worked out for. */ private lights = 0;
  /** The same words for the same nodes, so that they are only put together once. */
  private code(name: string, s: Skin | undefined, make: () => string) { const k = `${name}/${s?.ids.join() ?? ''}/${s?.code ?? ''}`; let c = this.codes.get(k); if (!c) { if (this.codes.size > 24) this.codes.clear(); this.codes.set(k, (c = make())); } return c; }
  /** Light in the box. Only worked out again when the smoke moved or a lamp did. */
  private shine(k: Look, base: Record<string, Val>) {
    const { skin } = k, thick = skin?.ids.includes('dense') ? skin : undefined, lamps = JSON.stringify([k.lamps.map((l) => [l.kind, l.round, l.up, l.pos]), k.body, skin?.sig, k.colours, k.hidden?.is]), sig = `${this.s.life}/${this.s.steps}/${this.s.time}/${lamps}`; if (sig === this.lit) return; this.lit = sig;
    const c = this.card, m = this.s.m, many = k.lamps.length > 3; let D = this.s.smoke; c.run(AROUND, [this.around!], { BU: base.BU, K: base.K, Q: this.q!, R: (m.n[0] / this.l!.n[0]) * 1.6 + 1 }); if (many) this.light2 ??= c.tex(this.l!.w, this.l!.h); if (thick) { this.thicker ??= c.tex(m.w, m.h); c.run(this.code('thick', thick, () => THICKEN(thick)), [this.thicker], { ...base, D }); D = this.thicker; }
    c.run(this.code(`light${many ? 4 : ''}${k.hidden ? 'h' : ''}`, undefined, () => LIGHT(many, !!k.hidden)), many ? [this.light!, this.light2!] : [this.light!], { D, M: m, L: this.l!, AR: base.AR, Q: base.Q, LP: base.LP, LAMPS: base.LAMPS, ...UP.reduce((o, d, i) => ({ ...o, [`UP[${i}]`]: spaceOf(k.body, this.s.size).back(d) }), {}), DENSE: thick ? 1 : k.colours.dense, H: base.H, ...(k.hidden && { HID: k.hidden.tex, TOLD: k.hidden.told, SIDE: k.hidden.tex.w }) });
    let [x, y, sum, next] = this.glow; const E = this.e!; c.run(this.code('ember', skin, () => EMBER(skin)), [x], base); c.clear(sum);
    // Rings that get wider and weaker, added up: close by it is bright, far away it is dim.
    for (const [w, g, v, f] of [[1, 0.9, 1, 0.8], [2, 0.7, 2, 0.5], [4, 0.35, 6, 0.2]]) { c.run(SPREAD, [y, next], { E0: x, A: sum, E, W: { i: [w, v, 0] }, G: [g, f, 0] }); [x, y] = [y, x]; [sum, next] = [next, sum]; }
    this.glow = [x, y, sum, next];
  }
  /** Draws onto the canvas, with fewer rays while it `moves`. `flat` leaves the colours of see-through parts as they are, for files. */
  paint(k: Look, w: number, h: number, show: Show = 'picture', flat = false, moves = false, /** It stands in a scene: seen like the scene, up to the closest thing at each point, and drawn into a texture. */ among?: { view: View; far: Tex; to: Tex }) {
    this.room(w, h); const c = this.card, s = this.s, m = s.m, { skin } = k, RA = flames(skin?.ids.includes('kelvin') ? { ...k.colours, kelvin: 7000, contrast: 0 } : k.colours), step = s.h / s.box.fine, SHOW = { i: SHOWS.indexOf(show) };
    const see = among?.view ?? viewOf(k.eye, s.size), { tall } = see, space = spaceOf(k.body, s.size), eye = space.into(see.eye), [x, y, z] = [see.x, see.y, see.z].map(space.back);
    const mul = (v: V3, q: number): V3 => v.map((n) => n * q) as V3, o = k.colours, four = (fn: (l: Lamp) => number[]) => { const d = new Float32Array(16); k.lamps.slice(0, 4).forEach((l, i) => d.set(fn(l), i * 4)); return d; }, cubes = (w: V3) => { const p = space.into(w); return [(p[0] + s.size[0] / 2) / step, p[1] / step, (p[2] + s.size[2] / 2) / step]; }, cone = (deg: number) => Math.cos((Math.min(179, Math.max(1, deg)) * rad) / 2);
    const base: Record<string, Val> = { RA, D: s.smoke, M: m, BU: s.busy, K: s.k, AR: this.around!, Q: this.q!, E: this.e!, SZ: s.size, SMOKE: o.smoke, CORE: o.core, MIDDLE: o.middle, EDGE: o.edge, DENSE: o.dense, THICK: o.thick, BRIGHT: o.bright, BLUE: o.blue, CONTRAST: o.contrast, H: step, LP: four((l) => (l.kind === 'sun' ? [...space.back(towards(l.round, l.up)), 0] : [...cubes(l.pos), l.kind === 'spot' ? 2 : 1])), LAMPS: { i: Math.min(4, k.lamps.length) }, ...skin?.vals };
    if (this.lights !== s.begun) { this.lights = s.begun; this.lit = ''; } if (show === 'picture') this.shine(k, base); const many = k.lamps.length > 3, [raw] = this.raw, alone = show === 'sparks', bloom = (show === 'picture' || alone) && k.bloom > 0 && this.chain.length > 1;
    // How many points a cube in the middle of the fire is wide. More rays than a few for each show nothing new, and while the film plays even fewer do.
    const far = Math.hypot(...eye.map((q, i) => q - [0, s.size[1] / 2, 0][i])), wide = (step * h) / (2 * tall * Math.max(far, 1e-3)), less = Math.min(1, Math.max(0.25, (moves ? FEWER : RAYS) / wide)), [rw, rh] = [w, h].map((q) => Math.max(2, Math.round(q * less))); if (this.rays?.a.w !== rw || this.rays.a.h !== rh) { c.free(this.rays); this.rays = c.pair(rw, rh); } const { a: first, b: calm } = this.rays;
    const part = partOf(among?.view ?? k.eye, k.body, s.size, w / h);
    if (alone) c.clear(raw); else c.run(this.code(`${among ? 'held' : ''}${many ? 'ray4' : 'ray'}`, skin, () => RAY(skin, many, !!among)), [first], { ...base, ...(among ? { FAR: among.far, FARK: 1 / k.body.scale } : {}), LI: this.light!, ...(many ? { LJ: this.light2 ?? this.none } : {}), GL: this.glow[2], L: this.l!, EYE: eye, AX: mul(x, tall), AY: mul(y, tall), AZ: z, LC: four((l) => [...mul(l.colour, l.kind === 'sun' ? l.power : l.power / k.body.scale ** 2), 0]), LG: four((l) => { const out = cone(l.cone); return [l.forward, out, Math.max(out + 1e-3, out + (1 - out) * Math.min(1, Math.max(0, l.edge))), 0]; }), LA: four((l) => [...space.back(unit(l.aim.map((n, i) => n - l.pos[i]) as V3)), 0]), SKYC: k.sky, ASP: w / h, STEP: k.steps, GLOW: o.glow, OPEN: [s.box.sides ? 0 : 1, s.box.top ? 0 : 1], SHOW }, undefined, part); if (!alone) { const PX = [1 / rw, 1 / rh]; if (rw === w && rh === h) c.run(CALM, [raw], { S: first, PX }, undefined, part); else { c.run(CALM, [calm], { S: first, PX }, undefined, part); c.run(GROW, [raw], { S: calm, PX }, undefined, part && [part[0] - 6 / rw, part[1] - 6 / rh, part[2] + 6 / rw, part[3] + 6 / rh]); } }
    if (alone || show === 'picture') s.sparks.forEach((q) => q.its.draw(raw, q.glow, this.glint(q.glow.kelvin), { D: s.smoke, M: m, H: step, SZ: s.size, EYE: eye, AX: mul(x, tall), AY: mul(y, tall), AZ: z, TALL: tall, ASP: w / h, DENSE: o.dense, THICK: o.thick, PX: 1.3 / h, ...(among ? { FAR: among.far, FARK: 1 / k.body.scale } : {}) }, !alone));
    if (bloom) { let from = raw; for (let i = 0; i < this.chain.length; i += 2) { const to = this.chain[i]; c.run(HALF, [to], { S: from, PX: [0.5 / from.w, 0.5 / from.h], CUT: i ? 0 : 0.6 }); from = to; } for (let i = this.chain.length - 4; i >= 0; i -= 2) { const small = i === this.chain.length - 4 ? this.chain[i + 2] : this.chain[i + 3]; c.run(BACK, [this.chain[i + 1]], { S: small, T: this.chain[i], PX: [1 / small.w, 1 / small.h] }); } }
    c.run(FILM, among ? [among.to] : null, { S: raw, B: bloom ? this.chain[this.chain.length > 2 ? 1 : 0] : this.none, BLOOM: bloom ? k.bloom / (this.chain.length / 2) : 0, EXPO: k.exposure, RIM: k.rim ?? 0, ASP: w / h, SHOW: alone ? { i: 0 } : SHOW, FLAT: { i: flat ? 1 : 0 } }, [w, h]);
  }
}
