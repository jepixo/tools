import { Card, type Grid, type Pair, type Tex, type V3, type Val } from './grid';
import { turned } from './look';
import type { Shape } from './solver';

/** Little things that fly on their own through the air of a box: sparks now, drops of water later. Where they are and how fast lives in two textures,
 *  one point for each, and one draw call moves all of them. A spark that is born takes the place of the oldest one.
 *  How they behave goes by a study that followed 400,000 embers over a burning pile (UC Irvine, 2024), and by photographs of bonfires with long
 *  exposures. They come off the fuel where it cracks, so in sudden bursts with quiet in between. Most are tiny and gone at once, a few big ones last. They
 *  are thrown at all kinds of angles, about 33 degrees from upright, and small whirls in the air bend their ways into hooks and loops. */
export interface Swarm {
  /** The node it comes from. */ id: string; shape: Shape; /** How many are born in a second, as long as it is on. */ rate: number; on: number;
  dir: V3; speed: number; /** Degrees away from that direction. */ spread: number; /** How much they differ, from 0 to 1. */ vary: number; life: number; /** How fast they fall, in metres a second every second. */ fall: number; /** How strongly the air takes them along. */ follow: number; bounce: number; /** How much of them comes in bursts, from 0 to 1. */ pops: number; /** How much small whirls push them around. */ wild: number;
  /** How it looks. */ glow: Glow;
}
export interface Glow { kelvin: number; bright: number; /** Metres. */ size: number; /** For how many seconds of its way a spark is drawn as a line. */ streak: number; /** How fast they go dark. */ cool: number; blink: number }
/** What a program needs to know about the box: its air, and what they fly through. */
export interface Air { MID: Tex; N: Grid; /** What burns. */ D: Tex; M: Grid; H: number; SZ: V3; PIC: Tex; floor: boolean }
const KINDS = ['ball', 'box', 'tube', 'ring', 'cone', 'picture'], MOST = 8192;

/** How big a spark is against the others. Most are small. The same number says how long it lasts and how hard it is to carry. */
const OWN = 'float own(int i){float r=h13(ivec3(i,3,0),5);return min(.55/sqrt(1.-r*.96),2.6);}';
const MOVE = `uniform sampler2D P,V,MID,PIC,D;uniform Grid N,M;uniform vec3 SZ,AT,SX,SY,SZ_,SS,DIR;uniform vec4 POP;uniform float DT,TI,H,SPEED,COS,VARY,LIFE,FALL,FOLLOW,BOUNCE,FLOOR,WILD;uniform int KIND,SIDE,CAP,FROM,MANY,SEED;layout(location=0) out vec4 o;layout(location=1) out vec4 o2;layout(location=2) out vec4 o3;
${OWN}
/** A place in the shape by chance. */
vec3 spot(ivec3 id){
#define R(j) h13(id+ivec3(0,j,0),SEED)
  float a=6.2831853*R(0),r=R(1);vec3 q=vec3(0.);
  if(KIND==0){float z=R(2)*2.-1.;q=vec3(vec2(cos(a),sin(a))*sqrt(1.-z*z),z)*pow(r,.3333);}else if(KIND==1)q=vec3(r,R(2),R(3))*2.-1.;else if(KIND==3)q=vec3(cos(a),0.,sin(a));
  else if(KIND==5){q=vec3(9.);for(int j=0;j<10;j++){vec2 c=vec2(R(20+j*2),R(21+j*2));if(textureLod(PIC,c,0.).a>.5){q=vec3(c*2.-1.,R(3)*2.-1.);break;}}}
  else{float y=R(2)*2.-1.;q=vec3(vec2(cos(a),sin(a))*sqrt(r)*(KIND==4?.5-y*.5:1.),y).xzy;}
  return q;}
vec3 put(vec3 q){q*=SS;return AT+SX*q.x+SY*q.y+SZ_*q.z;}
vec4 fire(vec3 p){return tri(D,(p+vec3(SZ.x*.5,0.,SZ.z*.5))*vec3(M.n)/SZ,M);}
/** Of a few places the one where the most burns: sparks come off the fuel. */
vec3 bed(ivec3 id){vec3 best=spot(id);float most=-1.;for(int k=0;k<4;k++){vec3 q=spot(id+ivec3(0,k*40,0));if(q.x>8.)continue;vec4 d=fire(put(q));float m=d.z*2.+d.w+R(90+k)*.2;if(m>most){most=m;best=q;}}return best;}
void main(){ivec2 f=ivec2(gl_FragCoord.xy);int i=f.y*SIDE+f.x,k=(i-FROM%CAP+CAP)%CAP;vec4 p=texelFetch(P,f,0),v=texelFetch(V,f,0);float big=own(i);o3=vec4(0.);
  if(k<MANY&&i<CAP){ivec3 id=ivec3(FROM+k,0,(FROM+k)>>12);bool pop=R(110)<POP.x;ivec3 all=ivec3(int(POP.y),500,int(POP.y)>>12);
    // Those of one burst leave from the same crack, about the same way.
    vec3 q=bed(pop?all:id),d=normalize(DIR+vec3(1e-5,2e-5,0.)),e=normalize(abs(d.y)>.9?cross(d,vec3(1.,0.,0.)):cross(d,vec3(0.,1.,0.))),g=cross(d,e);float c=mix(1.,COS,R(4)),s=sqrt(max(0.,1.-c*c)),b=6.2831853*R(5);vec3 way=d*c+(e*cos(b)+g*sin(b))*s,at=put(q);
    if(pop){float l=h13(all+ivec3(0,4,0),SEED),m=6.2831853*h13(all+ivec3(0,5,0),SEED),u=mix(1.,COS,l),w=sqrt(max(0.,1.-u*u));way=normalize((d*u+(e*cos(m)+g*sin(m))*w)*1.6+way);at+=(vec3(R(12),R(13),R(14))-.5)*min(SS.x,SS.z)*.12;}
    float late=DT*R(6);v=vec4(way*SPEED*mix(1.,(pop?.7+POP.z:.2)+R(7)*R(7)*1.8,VARY),LIFE*mix(1.,big*(.45+R(8)*.75),VARY));o=vec4(at+v.xyz*late,q.x>8.?-1.:late);o2=v;return;}
  if(p.w<0.){o=p;o2=v;return;}
  p.w+=DT;if(p.w>v.w){o=vec4(p.xyz,-1.);o2=v;return;}
  vec3 c=(p.xyz+vec3(SZ.x*.5,0.,SZ.z*.5))/H,air=vec3(0.),was=v.xyz;if(all(greaterThan(c,vec3(0.)))&&all(lessThan(c,vec3(N.n))))air=tri(MID,c,N).xyz*H;
  // Whirls that are smaller than the cubes of the air, and stronger where it is fast.
  if(WILD>0.){vec3 q=p.xyz*(7./max(.2,SZ.y*.45))+vec3(0.,-TI*1.4,0.);air+=vec3(noise(q,61)+noise(q*2.7,62)*.6,(noise(q,63)+noise(q*2.7,64)*.6)*.7,noise(q,65)+noise(q*2.7,66)*.6)*WILD*(.35+length(air)*.55);}
  v.xyz=air+(v.xyz-air)*exp(-FOLLOW*DT/big);v.y-=FALL*mix(1.,big,.7)*DT;p.xyz+=v.xyz*DT;if(FLOOR>.5&&p.y<0.&&v.y<0.){p.y=-p.y*BOUNCE;v.y*=-BOUNCE;v.xz*=.7;was=v.xyz;}o=p;o2=v;o3=vec4((v.xyz-was)/DT,length(v.xyz-air));}`;

/** What stands before the code that puts points where they belong. */
const BENDS = 6, SHOWN = (n: boolean, /** Things stand in front of some. */ held = false) => `${held ? 'uniform sampler2D FAR;uniform float FARK;' : ''}uniform sampler2D P,V,A,D;uniform Grid M;uniform vec3 EYE,AX,AY,AZ,SZ;uniform float TALL,ASP,H,DENSE,SIZE,STREAK,PX,COOL,BLINK,TI,THICK;uniform int SIDE;uniform vec4 RA[32];out vec3 col;out vec2 uv;${OWN}
vec3 ramp(float x){x=clamp(x,0.,1.)*31.;int i=int(x);return mix(RA[i].rgb,RA[min(i+1,31)].rgb,x-float(i));}
vec3 put(vec3 p){vec3 d=p-EYE;float z=dot(d,AZ);return vec3(dot(d,AX)/(TALL*TALL*ASP),dot(d,AY)/(TALL*TALL),z);}
void main(){int i=gl_InstanceID;ivec2 f=ivec2(i%SIDE,i/SIDE);vec4 p=texelFetch(P,f,0),v=texelFetch(V,f,0),b=texelFetch(A,f,0);col=vec3(0.);uv=vec2(0.);gl_Position=vec4(2.,2.,2.,1.);if(p.w<0.)return;
  // It is drawn as the way it went while a camera would have been open, bent like that way.
  float side=float(gl_VertexID&1)*2.-1.,k=float(gl_VertexID>>1)/${BENDS}.,far=min(STREAK,p.w),s=far*(1.-k);vec3 bend=b.xyz*min(1.,40./(length(b.xyz)+1e-3)),x=p.xyz-v.xyz*s+.5*bend*s*s,y=x+(v.xyz-bend*s)*max(far,.004)*.1;
  vec3 a=put(x),c=put(y),e=put(p.xyz-v.xyz*far+.5*bend*far*far),h=put(p.xyz);if(a.z<.03||c.z<.03||e.z<.03||h.z<.03)return;vec2 at=a.xy/a.z,w=(c.xy/c.z-at)*vec2(ASP,1.),whole=(h.xy/h.z-e.xy/e.z)*vec2(ASP,1.);float len=length(whole),big=own(i),r=SIZE*big/(a.z*TALL),thin=max(r,PX);vec2 d=length(w)>1e-6?normalize(w):vec2(1.,0.),q=vec2(-d.y,d.x);
  uv=vec2(k*2.-1.,side);at+=(d*(k*2.-1.)*thin+q*side*thin)/vec2(ASP,1.);
  // Coal glows brighter in wind, flickers as it tumbles, and fades to a dull red before it goes dark.
  float life=1.-p.w/max(v.w,1e-3),hot=pow(max(life,0.),COOL)*mix(.82,1.,h13(ivec3(i,4,0),5)),beat=TI*mix(9.,26.,h13(ivec3(i,5,0),5))+float(i),lit=mix(1.,.72+.38*sin(beat)+.3*sin(beat*2.3+1.),BLINK)*(.75+min(b.w*.22,.6)),see=smoothstep(0.,.22,life);
  ${n ? 'vec3 z=(p.xyz+vec3(SZ.x*.5,0.,SZ.z*.5))/H,g=normalize(EYE-p.xyz),t=(mix(vec3(0.),vec3(M.n),step(vec3(0.),g))-z)/(g+vec3(equal(g,vec3(0.)))*1e-6);float way=max(0.,min(t.x,min(t.y,t.z))),m=0.,fire=0.;if(all(greaterThan(z,vec3(-1.)))&&all(lessThan(z,vec3(M.n)+1.)))for(int j=0;j<12;j++){vec4 l=tri(D,z+g*way*(float(j)+.5)/12.,M);m+=l.x;fire+=l.w;}see*=exp(-m*way/12.*H*DENSE)*(.08+.92*exp(-fire*way/12.*H*THICK*2.2));' : ''}
  col=ramp(hot)*max(lit,.1)*see*min(1.,(r*r)/(thin*thin))*thin/(thin+len*.5);gl_Position=vec4(at,0.,1.);${held ? 'float q_=textureLod(FAR,at*.5+.5,0.).w;if(q_>0.&&length(p.xyz-EYE)>q_*FARK)col=vec3(0.);' : ''}}`;
/** Bright in front, thin and dim behind. */
const DOT = 'in vec3 col;in vec2 uv;uniform float BRIGHT;out vec4 o;void main(){float x=uv.x,h=max(0.,(x-.35)/.65),w=mix(.25,1.,smoothstep(-1.1,.5,x))*sqrt(max(0.,1.-h*h)),k=max(w,fwidth(uv.y)*.85),y=uv.y/k,a=max(0.,1.-y*y);o=vec4(col*BRIGHT*a*a*(w/k)*smoothstep(-1.,-.5,x)*mix(.5,1.15,x*.5+.5),0.);}';

/** What cracks at a moment: how hard, from 0. Mostly nothing, now and then a little, seldom a lot. The same every time for the same seed. */
const crack = (n: number, seed: number) => { const h = (k: number) => { let x = Math.imul(n * 7 + k, 374761393) ^ Math.imul(seed + 17, 668265263); x = Math.imul(x ^ (x >>> 13), 1274126177); return ((x ^ (x >>> 16)) >>> 0) / 4294967296; }; return h(1) < 0.3 ? 0.35 / Math.sqrt(1 - 0.985 * h(2)) : 0; };
/** Slots for cracks in a second, and how much `crack` gives on the average. */
const SLOTS = 9, USUAL = 0.3 * 0.35 * 1.78;
export class Particles {
  private s: { p: Pair; v: Pair; a: Tex }; private side: number; readonly cap: number; /** Born since the start. */ private born = 0; private owed = 0; private time = 0;
  constructor(private card: Card, want: number) { this.cap = Math.min(MOST, Math.max(16, Math.ceil(want))); this.side = Math.ceil(Math.sqrt(this.cap)); const t = (): Pair => card.pair(this.side, this.side, 'rgba32'); this.s = { p: t(), v: t(), a: card.tex(this.side, this.side) }; this.reset(); }
  /** How many there have to be room for. */
  static room(w: Swarm) { return Math.min(MOST, Math.max(256, w.rate * w.life * 2.2)); }
  reset() { this.born = 0; this.owed = 0; this.time = 0; for (const x of [this.s.p.a, this.s.p.b]) this.card.clear(x, [0, 0, 0, -1]); }
  /** Everything that the next step depends on. */ get keeps() { return [this.s.p.a, this.s.v.a, this.s.a]; } get counts(): number[] { return [this.born, this.owed, this.time]; } set counts([a, b, c]: number[]) { this.born = a; this.owed = b; this.time = c; }
  drop() { this.card.free(this.s.p, this.s.v, this.s.a); }
  step(w: Swarm, air: Air, dt: number, seed: number) {
    // Some come all the time, the rest when something cracks.
    const slot = Math.floor(this.time * SLOTS), fresh = slot !== Math.floor((this.time - dt) * SLOTS) || !this.time, hard = w.pops > 0 && w.on ? crack(slot, seed) : 0, burst = fresh ? (hard / USUAL / SLOTS) * w.rate * w.pops * w.on : 0, flow = w.rate * (1 - w.pops) * w.on * dt; this.owed += flow + burst; const many = Math.min(this.cap, Math.floor(this.owed)); this.owed -= Math.floor(this.owed); const { p, v } = this.s, m = turned(w.shape.turn), i = (x: number) => ({ i: x });
    this.card.run(MOVE, [p.b, v.b, this.s.a], { P: p.a, V: v.a, D: air.D, M: air.M, POP: [burst / Math.max(1e-6, flow + burst), slot, Math.min(1, hard * 0.5), 0], TI: this.time, WILD: w.wild, MID: air.MID, PIC: air.PIC, N: air.N, H: air.H, SZ: air.SZ, AT: w.shape.pos, SX: m[0], SY: m[1], SZ_: m[2], SS: w.shape.size, DIR: w.dir, DT: dt, SPEED: w.speed, COS: Math.cos((Math.min(180, w.spread) * Math.PI) / 180), VARY: w.vary, LIFE: w.life, FALL: w.fall, FOLLOW: w.follow, BOUNCE: w.bounce, FLOOR: air.floor ? 1 : 0, KIND: i(KINDS.indexOf(w.shape.kind)), SIDE: i(this.side), CAP: i(this.cap), FROM: i(this.born), MANY: i(many), SEED: i(seed) });
    [p.a, p.b] = [p.b, p.a]; [v.a, v.b] = [v.b, v.a]; this.born += many; this.time += dt;
  }
  /** Adds their light to a picture. `through` is the smoke they can hide behind. */
  draw(to: Tex, look: Glow, ramp: Float32Array, eye: Record<string, Val>, through: boolean) { this.card.dots(SHOWN(through, !!eye.FAR), DOT, this.cap, to, { ...eye, P: this.s.p.a, V: this.s.v.a, A: this.s.a, SIDE: { i: this.side }, RA: ramp, SIZE: look.size, STREAK: look.streak, COOL: look.cool, BLINK: look.blink, BRIGHT: look.bright, TI: this.time }, BENDS * 2 + 2); }
}
