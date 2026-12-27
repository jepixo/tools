import { Card, type Grid, type Pair, type Tex, type V3, type Val } from './grid';
import { turned } from './look';
import type { Shape } from './solver';

/** Little things that fly on their own through the air of a box: sparks now, drops of water later. Where they are and how fast lives in two textures,
 *  one point for each, and one draw call moves all of them. A spark that is born takes the place of the oldest one. */
export interface Swarm {
  /** The node it comes from. */ id: string; shape: Shape; /** How many are born in a second, as long as it is on. */ rate: number; on: number;
  dir: V3; speed: number; /** Degrees away from that direction. */ spread: number; /** How much they differ, from 0 to 1. */ vary: number; life: number; /** How fast they fall, in metres a second every second. */ fall: number; /** How strongly the air takes them along. */ follow: number; bounce: number;
  /** How it looks. */ glow: Glow;
}
export interface Glow { kelvin: number; bright: number; /** Metres. */ size: number; /** For how many seconds of its way a spark is drawn as a line. */ streak: number; /** How fast they go dark. */ cool: number; blink: number }
/** What a program needs to know about the box: its air, and what they fly through. */
export interface Air { MID: Tex; N: Grid; H: number; SZ: V3; PIC: Tex; floor: boolean }
const KINDS = ['ball', 'box', 'tube', 'ring', 'cone', 'picture'], MOST = 8192;

const MOVE = `uniform sampler2D P,V,MID,PIC;uniform Grid N;uniform vec3 SZ,AT,SX,SY,SZ_,SS,DIR;uniform float DT,H,SPEED,COS,VARY,LIFE,FALL,FOLLOW,BOUNCE,FLOOR;uniform int KIND,SIDE,CAP,FROM,MANY,SEED;layout(location=0) out vec4 o;layout(location=1) out vec4 o2;
void main(){ivec2 f=ivec2(gl_FragCoord.xy);int i=f.y*SIDE+f.x,k=(i-FROM%CAP+CAP)%CAP;vec4 p=texelFetch(P,f,0),v=texelFetch(V,f,0);
  if(k<MANY&&i<CAP){int id=FROM+k;
#define R(j) h13(ivec3(id,j,id>>12),SEED)
    float a=6.2831853*R(0),r=R(1);vec3 q=vec3(0.);
    if(KIND==0){float z=R(2)*2.-1.;q=vec3(vec2(cos(a),sin(a))*sqrt(1.-z*z),z)*pow(r,.3333);}else if(KIND==1)q=vec3(r,R(2),R(3))*2.-1.;else if(KIND==3)q=vec3(cos(a),0.,sin(a));
    else if(KIND==5){q=vec3(9.);for(int j=0;j<10;j++){vec2 c=vec2(R(20+j*2),R(21+j*2));if(textureLod(PIC,c,0.).a>.5){q=vec3(c*2.-1.,R(3)*2.-1.);break;}}}
    else{float y=R(2)*2.-1.;q=vec3(vec2(cos(a),sin(a))*sqrt(r)*(KIND==4?.5-y*.5:1.),y).xzy;}
    q*=SS;vec3 at=AT+SX*q.x+SY*q.y+SZ_*q.z,d=normalize(DIR+vec3(1e-5,2e-5,0.)),e=normalize(abs(d.y)>.9?cross(d,vec3(1.,0.,0.)):cross(d,vec3(0.,1.,0.))),g=cross(d,e);float c=mix(1.,COS,R(4)),s=sqrt(max(0.,1.-c*c)),b=6.2831853*R(5);
    vec3 way=d*c+(e*cos(b)+g*sin(b))*s;float late=DT*R(6);v=vec4(way*SPEED*mix(1.,R(7)*1.5,VARY),LIFE*mix(1.,.3+R(8)*1.1,VARY));o=vec4(at+v.xyz*late,q.x>8.?-1.:late);o2=v;return;}
  if(p.w<0.){o=p;o2=v;return;}
  p.w+=DT;if(p.w>v.w){o=vec4(p.xyz,-1.);o2=v;return;}
  vec3 c=(p.xyz+vec3(SZ.x*.5,0.,SZ.z*.5))/H,air=vec3(0.);if(all(greaterThan(c,vec3(0.)))&&all(lessThan(c,vec3(N.n))))air=tri(MID,c,N).xyz*H;
  float own=.6+.8*h13(ivec3(i,7,0),3);v.xyz=air+(v.xyz-air)*exp(-FOLLOW*own*DT);v.y-=FALL*DT;p.xyz+=v.xyz*DT;if(FLOOR>.5&&p.y<0.&&v.y<0.){p.y=-p.y*BOUNCE;v.y*=-BOUNCE;v.xz*=.7;}o=p;o2=v;}`;

/** What stands before the code that puts points where they belong. */
const SHOWN = (n: boolean) => `uniform sampler2D P,V,D;uniform Grid M;uniform vec3 EYE,AX,AY,AZ,SZ;uniform float TALL,ASP,H,DENSE,SIZE,STREAK,PX,COOL,BLINK,TI;uniform int SIDE;uniform vec4 RA[32];out vec3 col;out vec2 uv;
vec3 ramp(float x){x=clamp(x,0.,1.)*31.;int i=int(x);return mix(RA[i].rgb,RA[min(i+1,31)].rgb,x-float(i));}
vec3 put(vec3 p){vec3 d=p-EYE;float z=dot(d,AZ);return vec3(dot(d,AX)/(TALL*TALL*ASP),dot(d,AY)/(TALL*TALL),z);}
void main(){int i=gl_InstanceID;ivec2 f=ivec2(i%SIDE,i/SIDE);vec4 p=texelFetch(P,f,0),v=texelFetch(V,f,0);uv=vec2(float(gl_VertexID&1),float(gl_VertexID>>1))*2.-1.;col=vec3(0.);gl_Position=vec4(2.,2.,2.,1.);if(p.w<0.)return;
  vec3 a=put(p.xyz),b=put(p.xyz-v.xyz*min(STREAK,p.w));if(a.z<.03||b.z<.03)return;vec2 s=a.xy/a.z,e=b.xy/b.z,w=(s-e)*vec2(ASP,1.);float len=length(w),own=.6+.8*h13(ivec3(i,3,0),5),r=SIZE*own/(a.z*TALL),thin=max(r,PX);vec2 d=len>1e-5?w/len:vec2(1.,0.),n=vec2(-d.y,d.x),at=mix(e,s,uv.x*.5+.5)+(d*uv.x*thin+n*uv.y*thin)/vec2(ASP,1.);
  float life=1.-p.w/max(v.w,1e-3),hot=pow(max(life,0.),COOL),lit=mix(1.,.25+1.5*h13(ivec3(i,int(TI*24.),1),9),BLINK),see=1.;
  ${n ? '{vec3 q=(p.xyz+vec3(SZ.x*.5,0.,SZ.z*.5))/H,g=normalize(EYE-p.xyz),t=(mix(vec3(0.),vec3(M.n),step(vec3(0.),g))-q)/(g+vec3(equal(g,vec3(0.)))*1e-6);float far=max(0.,min(t.x,min(t.y,t.z))),k=0.;if(all(greaterThan(q,vec3(-1.)))&&all(lessThan(q,vec3(M.n)+1.)))for(int j=0;j<12;j++)k+=tri(D,q+g*far*(float(j)+.5)/12.,M).x;see=exp(-k*far/12.*H*DENSE);}' : ''}
  col=ramp(hot)*lit*see*min(1.,(r*r)/(thin*thin))*thin/(thin+len*.5);gl_Position=vec4(at,0.,1.);}`;
const DOT = 'in vec3 col;in vec2 uv;uniform float BRIGHT;out vec4 o;void main(){float r=dot(uv,uv*vec2(.35,1.));o=vec4(col*BRIGHT*max(0.,1.-r)*max(0.,1.-r),0.);}';

export class Particles {
  private s: { p: Pair; v: Pair }; private side: number; readonly cap: number; /** Born since the start. */ private born = 0; private owed = 0; private time = 0;
  constructor(private card: Card, want: number) { this.cap = Math.min(MOST, Math.max(16, Math.ceil(want))); this.side = Math.ceil(Math.sqrt(this.cap)); const t = (): Pair => card.pair(this.side, this.side, 'rgba32'); this.s = { p: t(), v: t() }; this.reset(); }
  /** How many there have to be room for. */
  static room(w: Swarm) { return Math.min(MOST, Math.max(256, w.rate * w.life * 1.4)); }
  reset() { this.born = 0; this.owed = 0; this.time = 0; for (const x of [this.s.p.a, this.s.p.b]) this.card.clear(x, [0, 0, 0, -1]); }
  drop() { this.card.free(this.s.p, this.s.v); }
  step(w: Swarm, air: Air, dt: number, seed: number) {
    this.owed += w.rate * w.on * dt; const many = Math.min(this.cap, Math.floor(this.owed)); this.owed -= Math.floor(this.owed); const { p, v } = this.s, m = turned(w.shape.turn), i = (x: number) => ({ i: x });
    this.card.run(MOVE, [p.b, v.b], { P: p.a, V: v.a, MID: air.MID, PIC: air.PIC, N: air.N, H: air.H, SZ: air.SZ, AT: w.shape.pos, SX: m[0], SY: m[1], SZ_: m[2], SS: w.shape.size, DIR: w.dir, DT: dt, SPEED: w.speed, COS: Math.cos((Math.min(180, w.spread) * Math.PI) / 180), VARY: w.vary, LIFE: w.life, FALL: w.fall, FOLLOW: w.follow, BOUNCE: w.bounce, FLOOR: air.floor ? 1 : 0, KIND: i(KINDS.indexOf(w.shape.kind)), SIDE: i(this.side), CAP: i(this.cap), FROM: i(this.born), MANY: i(many), SEED: i(seed) });
    [p.a, p.b] = [p.b, p.a]; [v.a, v.b] = [v.b, v.a]; this.born += many; this.time += dt;
  }
  /** Adds their light to a picture. `through` is the smoke they can hide behind. */
  draw(to: Tex, look: Glow, ramp: Float32Array, eye: Record<string, Val>, through: boolean) { this.card.dots(SHOWN(through), DOT, this.cap, to, { ...eye, P: this.s.p.a, V: this.s.v.a, SIDE: { i: this.side }, RA: ramp, SIZE: look.size, STREAK: look.streak, COOL: look.cool, BLINK: look.blink, BRIGHT: look.bright, TI: this.time }); }
}
