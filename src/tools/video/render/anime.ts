import { type Gpu, HEAD, type Tex, once } from './gpu';
import { CLEAR, isCloth, large, NEAR4, ways } from './later';
import { BOUNCE, FILM, GRAIN, LAMPS, POINT, ROOM } from './light';
import { SURFACE } from './real';
import type { Around } from './room';
import type { Net, Scene, Thing } from './scene';
import { placed, SHADOWS, stuffed, VERT, type Sight, type Stage } from './stage';

/** As an animator would draw it. A drawing leaves things out: small folds melt into a few clear shapes, each shape has one flat colour, and its edge is sharp and round.
 *  So light is not cut into steps where it falls. It is first gathered in a picture of its own, evened out within each thing, and only then cut. Lines are found in the same pictures. They swell and thin out, stop where light is strong, and are a little different in every drawing.
 *  `drawing` counts drawings. An animator makes a new one for every second or third picture of a film, while the camera moves on every one. */
const NOISE = `float rnd(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}float wave(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(rnd(i),rnd(i+vec2(1.,0.)),f.x),mix(rnd(i+vec2(0.,1.)),rnd(i+1.),f.x),f.y)*2.-1.;}\n`;
/** What is there: colour and which thing; which way it faces and how far; light, shine, what it mirrors, and what kind of thing it is. */
const LOOK_ = (holed: boolean) => `${HEAD}${GRAIN}${POINT}${ROOM}${BOUNCE}${LAMPS}${SHADOWS}${FILM}${SURFACE(false, true, holed)}uniform float ID,KIND,LARGE;uniform int BALL,LIQUID;${CLEAR}layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;layout(location=2) out vec4 o2;layout(location=3) out vec4 o3;
void main(){Pt s=surface();float got=0.,all=1e-3,shine=0.;for(int i=0;i<MANY;i++){float far;vec4 l=lamp(i,s.p,far);float c=dot(LC[i].rgb,vec3(.3,.6,.1))*l.w,nl=dot(s.n,l.xyz),k=nl>-.2?seen(i,s.p+s.g*SLIP):0.;got+=c*min(nl,k*1.6-.6);all+=c;if(i==0)shine=s.silk>.2?length(cross(s.t,normalize(s.v+l.xyz)))*max(dot(s.n,normalize(s.v+l.xyz)),0.):max(dot(s.n,normalize(s.v+l.xyz)),0.);}
  vec3 r=reflect(-s.v,s.n);float open,env=r.y;vec4 h=heaven(s.p,s.g,s.n,vec2(0.),open);o0=vec4(srgb(s.base),ID/255.);o1=vec4(s.n,length(s.p-EYE));vec3 q3=s.n/(abs(s.n.x)+abs(s.n.y)+abs(s.n.z));vec2 q2=q3.xz;if(q3.y<0.)q2=(1.-abs(q2.yx))*vec2(q2.x<0.?-1.:1.,q2.y<0.?-1.:1.);o3=vec4(q2,ID,o1.w);o2=vec4(got/all+(h.a-.8)*.75,shine,env,KIND);if(s.clear>.5){float R=round_(s.p,s.n,LARGE);o2.y=BALL>0?0.:smoothstep(.55,.95,R/LARGE);o2.z=LIQUID>0?-LARGE:R;}}`;
const LOOK = once(LOOK_);
/** Only what is where, for the large picture. */
const SHAPE_ = (holed: boolean) => `${HEAD}${GRAIN}${POINT}${SURFACE(false, true, holed)}uniform float ID;${FILM}layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;void main(){Pt s=surface();o0=vec4(srgb(s.base),ID/255.);o1=vec4(s.n,length(s.p-EYE));}`;
const SHAPE = once(SHAPE_);
/** Evens out what lies on one thing, wider with each round. */
const EVEN = `uniform sampler2D S,P;uniform int W;out vec4 o;vec3 un(vec2 q){vec3 n=vec3(q.x,1.-abs(q.x)-abs(q.y),q.y);if(n.y<0.)n.xz=(1.-abs(n.zx))*vec2(n.x<0.?-1.:1.,n.z<0.?-1.:1.);return normalize(n);}
void main(){ivec2 p=ivec2(gl_FragCoord.xy),z=textureSize(S,0)-1;vec4 m=texelFetch(S,p,0),n=texelFetch(P,p,0);if(n.z<.5){o=m;return;}vec3 g=un(n.xy),a=m.rgb*.3;float w=.3;
  for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){if((x|y)==0)continue;ivec2 e=clamp(p+ivec2(x,y)*W,ivec2(0),z);vec4 h=texelFetch(P,e,0);if(abs(h.z-n.z)>.5)continue;float k=(x==0||y==0?.17:.1)*exp(-abs(h.w-n.w)/(n.w*.05))*(.15+max(dot(un(h.xy),g),0.));a+=texelFetch(S,e,0).rgb*k;w+=k;}o=vec4(a/w,m.w);}`;
/** Where a line can be at all, in an eighth of the size, found in the small pictures: most of a picture is far from any. */
const MAYBE = `uniform sampler2D P,M;uniform float K;out vec4 o;void main(){ivec2 z=textureSize(P,0)-1;vec2 a=floor(gl_FragCoord.xy)*8.*K;int n=int(ceil(8.*K))+2;o=vec4(0.);ivec2 b=ivec2(a)-1;float id=-1.,lo=1e9,hi=0.;vec3 g=vec3(0.);
  for(int y=0;y<n;y++)for(int x=0;x<n;x++){ivec2 e=clamp(b+ivec2(x,y),ivec2(0),z);vec4 h=texelFetch(P,e,0);if(id<0.){id=h.z;g=texelFetch(M,e,0).xyz;}else if(abs(h.z-id)>.5){o=vec4(1.);return;}if(id<.5)continue;lo=min(lo,h.w);hi=max(hi,h.w);if(dot(texelFetch(M,e,0).xyz,g)<.8){o=vec4(1.);return;}}if(id>.5&&hi>lo*1.012)o=vec4(1.);}`;
/** The same with what lies next to it, as far as a line reaches. */
const WIDER = `uniform sampler2D S;uniform int R;out vec4 o;void main(){ivec2 p=ivec2(gl_FragCoord.xy),z=textureSize(S,0)-1;o=vec4(0.);for(int y=-R;y<=R;y++)for(int x=-R;x<=R;x++)if(texelFetch(S,clamp(p+ivec2(x,y),ivec2(0),z),0).r>0.){o=vec4(1.);return;}}`;
/** Ink spreads from its line as far as the line is thick there: first to the sides, and PAINT then goes up and down. Each point keeps the line that reaches it best, and how far to the side that is. */
const SIDE = `in vec2 u;uniform sampler2D E,NEARINK;uniform int R;out vec4 o;void main(){o=vec4(0.);if(texelFetch(NEARINK,ivec2(gl_FragCoord.xy)/8,0).r<=0.)return;ivec2 p=ivec2(gl_FragCoord.xy),z=textureSize(E,0)-1;float best=-1e3;for(int x=-R;x<=R;x++){float w=texelFetch(E,clamp(p+ivec2(x,0),ivec2(0),z),0).r;if(w>0.&&w-abs(float(x))>best){best=w-abs(float(x));o=vec4(w,float(x),0.,1.);}}}`;
/** What changes so slowly that a small picture of it is enough: how the hand shakes, washes of colour, and the surroundings. */
const SLOW = `in vec2 u;uniform vec2 WH;uniform float SEED_,H,WOB,EXPO;uniform vec3 AX,AY,AZ;${NOISE}${ROOM}${FILM}layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;void main(){vec2 q=u*WH/H,z_=u*2.-1.;o0=vec4(vec2(wave(q*5.+SEED_*3.7),wave(q*5.+40.+SEED_*3.7))*WOB+vec2(wave(q*23.+SEED_),wave(q*23.+80.+SEED_))*WOB*.3,wave(q*2.3)*.6+wave(q*6.)*.4,1.);
  o1=vec4(backdrop(normalize(AZ+AX*z_.x*.35+AY*(z_.y+wave(q*vec2(3.,6.))*.12))),1.);}`;
/** Where lines are, and how thick each is here. */
const EDGE = `in vec2 u;uniform sampler2D B,N,S,M,NS,MAY;uniform float INK,SEED_,H;${NOISE}${NEAR4}out vec4 o;void main(){o=vec4(0.);if(texelFetch(MAY,ivec2(gl_FragCoord.xy)/8,0).r<=0.)return;ivec2 p=ivec2(gl_FragCoord.xy),z=textureSize(B,0)-1;vec4 n=texelFetch(N,p,0);float id=texelFetch(B,p,0).a,out_=0.,fold=0.;vec2 at_=gl_FragCoord.xy/vec2(z+1);vec4 s_=near4(S,NS,at_,n.xyz,max(n.w,1e-3));float kind=s_.w;
  for(int k=0;k<4;k++){ivec2 d=k==0?ivec2(1,0):k==1?ivec2(0,1):k==2?ivec2(-1,0):ivec2(0,-1),q=clamp(p+d,ivec2(0),z),b=clamp(p-d,ivec2(0),z);float j=texelFetch(B,q,0).a;vec4 m=texelFetch(N,q,0),l=texelFetch(N,b,0);if(abs(j-id)>.001){if(id>0.&&(j<=0.||n.w<=m.w))out_=1.;continue;}if(id<=0.||abs(texelFetch(B,b,0).a-id)>.001)continue;
    /* A jump in how far it is: a fold that hides what is behind it. */
    float jump=(m.w+l.w-2.*n.w)/n.w;if(jump>.012)out_=max(out_,smoothstep(.012,.03,jump));if(kind<.5||kind>3.5){ivec2 f=d*max(2,int(H*.003));vec2 f_=vec2(f)/vec2(z+1);vec4 u=texture(M,at_+f_),v=texture(M,at_-f_);float c=1.-dot(u.xyz,v.xyz);fold=max(fold,smoothstep(.55,1.2,c));}}
  if(out_+fold<=0.)return;vec2 q_=gl_FragCoord.xy/H;float light=s_.x,swell=.72+.45*wave(q_*7.+SEED_*13.)+.25*wave(q_*19.+SEED_*5.);swell*=mix(1.35,.62,smoothstep(-.25,.55,light));o=vec4(max(out_*max(swell,.22),fold*max(swell-.35,0.)*.75)*INK,0.,0.,1.);}`;
const PAINT_ = (cloudy: boolean) => `in vec2 u;uniform sampler2D B,N,S,E,UNDER,NS,NEARINK,SLOW0,SLOW1;uniform int OVER,BEHIND,SAME_;uniform float SEED_,H,RANGE;uniform vec3 SHADE,LINE,EYE,AX,AY,AZ,LAMP;uniform vec4 LC[4];uniform int MANY;uniform float EXPO;${NOISE}${CLEAR}${ROOM}${FILM}${NEAR4}out vec4 o;
vec3 rich(vec3 c,float k){float l=dot(c,vec3(.3,.59,.11));return max(mix(vec3(l),c,k),0.);}
/** An edge as sharp as a drawn one. */
float cut(float x,float at){float w=max(fwidth(x)*.75,1e-4);return smoothstep(at-w,at+w,x);}
void main(){vec2 px=gl_FragCoord.xy,q=px/H,z=vec2(textureSize(B,0));vec4 slow=texture(SLOW0,u);vec2 hand=slow.xy;bool line_=texelFetch(NEARINK,ivec2(gl_FragCoord.xy)/8,0).r>0.;
  ivec2 p=clamp(ivec2(px+hand*.6),ivec2(0),ivec2(z)-1);vec4 b=texelFetch(B,p,0),n=texelFetch(N,p,0),f=SAME_>0?texelFetch(S,p,0):line_?near4(S,NS,(px+hand*.6)/z,n.xyz,max(n.w,1e-3)):texture(S,(px+hand*.6)/z);f.w=floor(f.w+.5);/* The same surroundings as in every look, painted in one wash. */vec2 z_=u*2.-1.;vec3 back=texture(SLOW1,u).rgb;${cloudy ? 'if(BEHIND>0&&b.a<=0.)back=clouds(normalize(AZ+AX*(z_.x+hand.x/z.x*2.)+AY*(z_.y+hand.y/z.y*2.)),back,true);' : ''}back=rich(srgb(film(back*EXPO)),1.3);
  /* The colour of the light and of what lies in shade, as white paper would show them. */vec3 fill=sky(vec3(0.,1.,0.))*.55+sky(normalize(-AZ+vec3(0.,.3,0.)))*.45,sun=vec3(0.);for(int i=0;i<MANY;i++)sun+=LC[i].rgb;vec3 white=srgb(film((min(sun,vec3(3.))*.8+fill)*EXPO)),gloom=srgb(film(fill*EXPO));white=mix(vec3(1.),white,.85)*1.04;gloom/=max(dot(gloom,vec3(.3,.59,.11)),.05);gloom=mix(vec3(1.),gloom,.55)*mix(1.,dot(white,vec3(.3,.59,.11)),.5);vec4 was=OVER>0?texture(UNDER,u):vec4(back,1.)*float(BEHIND);float see=b.a>0.?1.:was.a;vec3 c=was.a>0.?was.rgb/was.a:back;
  float grit=wave(q*120.)*.8,wash=slow.z;
  if(b.a>0.){vec3 a=b.rgb;float kind=f.w,far=f.x;
    vec3 lit=rich((a*1.06+.03)*white,1.12),dim=rich(a*SHADE*gloom,1.3),deep=rich(a*SHADE*SHADE*.9*gloom,1.25);a*=white;
    if(kind>2.5&&kind<3.5){/* The ground is painted: washes of colour and one sharp shadow. */c=lit*(1.+wash*.045+grit*.012);float t=cut(f.x,.22);vec3 sh=rich(b.rgb*1.06*SHADE*gloom*vec3(.94,.92,1.04),1.35)*(1.+wash*.05);c=mix(sh,c,t);}
    else if(kind>.5&&kind<1.5){/* Metal: hard bands, dark along the horizon and white where the lamp is. */float e=f.z;vec3 dark=rich(a*a*vec3(.4,.3,.42),1.35),mid=rich(a*vec3(.84,.74,.72),1.35),high=mix(rich(a,1.1),vec3(1.),.35);c=mix(mid,rich(a*vec3(.95,.9,.9),1.2),cut(-e,.62));c=mix(c,dark,cut(e,-.2));c=mix(c,mid,cut(e,.06));c=mix(c,high,cut(e,.2));c=mix(c,rich(a,1.15),cut(e,.62));c=mix(c,vec3(1.,1.,.97),cut(f.y,.978));}
    else if(kind>1.5&&kind<2.5){/* Glass shows the finished drawing behind it, bent. */vec4 g=f;vec2 e=(px+hand*.6)/z*2.-1.;vec3 d=normalize(AZ+AX*e.x+AY*e.y),P=EYE+d*n.w;vec4 o_=glass(texture(UNDER,bent(P,-d,n.xyz,g.z,1.5,EYE,AX,AY,AZ)),a,P,vec3(0.),-d,n.xyz,LAMP,g.y,g.z,AX,AY);see=o_.a;if(g.z<0.){vec3 r=reflect(d,n.xyz);o_=liquid(texture(UNDER,bent(P,-d,normalize(mix(-d,n.xyz,.55)),-g.z*.3,1.33,EYE,AX,AY,AZ)),a,-d,n.xyz,LAMP,srgb(film(room(vec3(r.x,abs(r.y)+.15,r.z),.5)*EXPO)));see=o_.a;}c=o_.rgb/max(see,.01);}
    else{float t=cut(far,.16),t2=cut(far,-.22);c=mix(deep,dim,t2);c=mix(c,lit,t);/* A thin line of full colour where light turns into shade. */float w=fwidth(far)*2.4+1e-4;c=mix(c,rich(a*vec3(.98,.72,.72),1.7),(1.-smoothstep(0.,1.,abs(far-.16+w*.4)/w))*.55);
      if(kind>4.5){float s=cut(f.y,.9+.0*far)*step(.0,1.);c=mix(c,rich(a*1.25+.1,1.05),cut(f.y*step(.3,far),.86));}else c=mix(c,mix(a,vec3(1.),.82),cut(f.y,.982)*t);
      /* Air: a soft brush over the flat colours, warm from above. */c*=1.+.06*n.y;c+=vec3(.05,.03,.0)*max(n.y,0.)*t;}
    c*=1.+grit*.008;}
  /* Ink: each point asks the lines close to it whether they are as thick as they are far. */
  float ink=0.;vec3 tint=LINE;if(line_){int R=int(RANGE);vec2 at=px+hand;ivec2 m=ivec2(at),got=ivec2(-1),top=ivec2(z)-1;for(int y=-R;y<=R;y++){ivec2 e=clamp(m+ivec2(0,y),ivec2(0),top);vec2 h=texelFetch(E,e,0).xy;if(h.x<=0.)continue;e.x+=int(h.y);float k=clamp(h.x-length(vec2(e)+.5-at)+.5,0.,1.);if(k>ink){ink=k;got=e;}}if(got.x>=0)tint=texelFetch(B,clamp(got,ivec2(0),top),0).rgb;}
  vec3 pen=clamp(mix(LINE,rich(tint*.3,1.4),.45),0.,1.);o=vec4(clamp(c,0.,1.)*see*(1.-ink)+pen*ink,see*(1.-ink)+ink);}`;
const PAINT = once(PAINT_);

export class Anime {
  private t: Tex[] = []; private depth?: Tex; private less?: Tex; private near: Tex[] = []; private slow: Tex[] = []; private sig = '';
  constructor(private gpu: Gpu, private stage: Stage) {}
  drop() { this.gpu.free(...this.t, this.depth, this.less, ...this.near, ...this.slow); this.t = []; this.near = []; this.slow = []; this.sig = ''; this.depth = this.less = undefined; }
  /** `part` is how large the picture is that light is worked out in. */
  paint(s: Scene, at: Sight, all: Around, to: Tex, drawing = 0, part = 1) {
    const { gpu, stage } = this, g = gpu.g, { w, h } = to, W2 = Math.max(2, Math.round(w * part)), H2 = Math.max(2, Math.round(h * part)), two = part < 1, sig = `${w}/${h}/${W2}/${H2}`;
    if (this.sig !== sig) { this.drop(); this.sig = sig; const t = (f: Tex['form'], big = true, soft = false) => gpu.tex(big ? w : W2, big ? h : H2, f, { soft }); this.t = [t('rgba8'), t('rgba16'), t('rgba16', false, true), t('rgba16', false, true), t('rg16', true, false), t('rgba8', true, true), t('rgba16', false, true), t('rgba16', false), t('rg16', true, false), ...(two ? [t('rgba8', false), t('rgba16', false)] : [])]; this.near = [0, 1, 2].map(() => gpu.tex(Math.ceil(w / 8), Math.ceil(h / 8), 'rgba8', { soft: false })); this.slow = [0, 1].map(() => gpu.tex(Math.ceil(w / 6), Math.ceil(h / 6), 'rgba16')); this.depth = t('depth'); this.less = two ? t('depth', false) : undefined; }
    const [B, N, S0, S1, E, under, even, P, side, B2 = B, N2 = N] = this.t, clear = (t: Thing) => (t.stuff.clear ?? 0) > 0.5, seen = s.things.filter((t) => t.seen !== false && !t.catch), any = seen.some(clear), ink = Math.max(1.1, (s.toon.ink / 2000) * h), k = H2 / 720;
    gpu.run(SLOW, this.slow, { ...at.vals, ...ways(at), ROOM: all.blur, SOFT: all.soft, WH: [w, h], SEED_: drawing, H: h, WOB: h * 0.0016 });
    // What is clear is drawn onto the finished drawing of everything else, and only where it is.
    for (const over of any ? [false, true] : [false]) {
      if (over) { const from = gpu.into([to]); gpu.into([under]); g.bindFramebuffer(g.READ_FRAMEBUFFER, from); g.blitFramebuffer(0, 0, w, h, 0, 0, w, h, g.COLOR_BUFFER_BIT, g.NEAREST); g.bindFramebuffer(g.READ_FRAMEBUFFER, null); gpu.part = this.spot(seen.filter(clear), at, ink / h + 0.012); }
      const draw = (code: (holed: boolean) => string, into: Tex[], depth?: Tex) => {
        gpu.into(into, depth); g.clearColor(0, 0, 0, 0); g.clearDepth(1); g.depthMask(true); g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT); g.enable(g.DEPTH_TEST); g.depthFunc(g.LEQUAL); g.disable(g.BLEND); g.disable(g.CULL_FACE); const vals = { ...at.vals, ROOM: all.blur, SOFT: all.soft };
        const own = (t: Thing) => { const m = t.stuff, kind = t.flat ? 3 : clear(t) ? 2 : (m.metal ?? 0) > 0.5 ? 1 : isCloth(t) ? ((m.silk ?? 0) > 0.2 ? 5 : 4) : 0; return { ...stuffed(m), ID: s.things.indexOf(t) + 1, KIND: kind, ...(kind === 2 ? { LARGE: large(t), BALL: t.ball ? 1 : 0, LIQUID: t.liquid ? 1 : 0 } : {}) }; }, lay = (l: Thing[]) => stage.lay(l, code, vals, own), hide = (on: boolean) => g.colorMask(!on, !on, !on, !on);
        /* What only catches shadows hides what is behind it. */ hide(true); lay(s.things.filter((t) => t.catch && t.seen !== false)); hide(over); lay(seen.filter((t) => !clear(t))); hide(false); if (over) lay(seen.filter(clear)); g.disable(g.DEPTH_TEST); gpu.shallow();
      };
      draw(LOOK, [B2, N2, S0, P], this.less ?? this.depth); if (two) draw(SHAPE, [B, N], this.depth);
      let [a, b] = [S0, S1]; gpu.run(EVEN, [even], { S: N2, P, W: Math.max(1, Math.round(2.5 * k)) }); for (const W of [1.5, 3, 6, 9, 5, 2]) { gpu.run(EVEN, [b], { S: a, P, W: Math.max(1, Math.round(W * k)) }); [a, b] = [b, a]; }
      const range = Math.min(12, Math.ceil(ink * 1.6)), [may, wide] = this.near; gpu.run(MAYBE, [may], { P, M: even, K: W2 / w }); gpu.run(WIDER, [wide], { S: may, R: Math.ceil((range + h * 0.0025) / 8) }); gpu.run(EDGE, [E], { B, N, M: even, S: a, NS: N2, MAY: may, INK: ink, SEED_: drawing, H: h }); gpu.run(SIDE, [side], { E, NEARINK: wide, R: range });
      gpu.run(PAINT((s.room.clouds ?? 0) > 0), [to], { ...at.vals, ...ways(at), ROOM: all.blur, SOFT: all.soft, EYE: at.view.eye, LAMP: at.vals.LP ? [...(at.vals.LP as Float32Array).slice(0, 3)] : [0.3, 1, 0.3], B, N, S: a, NS: N2, E: side, NEARINK: wide, SLOW0: this.slow[0], SLOW1: this.slow[1], SAME_: two ? 0 : 1, UNDER: over ? under : undefined, OVER: over ? 1 : 0, BEHIND: s.behind ? 1 : 0, SEED_: drawing, H: h, RANGE: range, SHADE: s.toon.shade.map((x) => x ** (1 / 2.2)), LINE: s.toon.line.map((x) => x ** (1 / 2.2) * 0.75) });
    }
    gpu.tidy();
  }
  /** The part of the picture that some things take up, with a rim. */
  private spot(l: Thing[], at: Sight, rim: number): number[] | undefined {
    const o = [1, 1, 0, 0], V = at.V; for (const t of l) { const [lo, hi] = this.stage.boundsOf(t.net), m = placed(t); for (let i = 0; i < 8; i++) { const p = [i & 1 ? hi[0] : lo[0], i & 2 ? hi[1] : lo[1], i & 4 ? hi[2] : lo[2]], q = [0, 1, 2].map((k) => m[k] * p[0] + m[4 + k] * p[1] + m[8 + k] * p[2] + m[12 + k]), [x, y, w] = [0, 1, 3].map((k) => V[k] * q[0] + V[4 + k] * q[1] + V[8 + k] * q[2] + V[12 + k]); if (w <= 1e-3) return undefined; const u = x / w / 2 + 0.5, v = y / w / 2 + 0.5; o[0] = Math.min(o[0], u - rim); o[1] = Math.min(o[1], v - rim); o[2] = Math.max(o[2], u + rim); o[3] = Math.max(o[3], v + rim); } }
    return o.map((x) => Math.min(1, Math.max(0, x)));
  }
}

/** How many drawings a second there are. The camera moves on in every picture all the same. */
export const DRAWINGS = 12;
/** What moves fast is not drawn sharp but drawn long: it is pulled back to where it was in the drawing before, in streaks. `before` are the things of that drawing. */
export function smear(things: Thing[], before: Thing[], much: number, count: () => number): Thing[] {
  if (much <= 0) return things; const had = new Map(before.map((t) => [t.id, t]));
  return things.map((t) => {
    const b = had.get(t.id); if (!b || t.flat || t.catch || t.seen === false) return t; const m = placed(t), o = placed(b), r = Math.max(1e-3, large(t));
    if (t.net !== b.net && t.net.x.length === b.net.x.length && t.net.uv && t.thin) {
      const { x, uv } = t.net, [wide, high] = t.stuff.wide ?? [1, 1], y = b.net.x, n = x.length / 4, mid = [0, 0, 0], go = [0, 0, 0]; let all = 0; for (let i = 0; i < n; i++) { all += Math.hypot(x[i * 4] - y[i * 4], x[i * 4 + 1] - y[i * 4 + 1], x[i * 4 + 2] - y[i * 4 + 2]) / n; for (let k = 0; k < 3; k++) { mid[k] += x[i * 4 + k] / n; go[k] += (x[i * 4 + k] - y[i * 4 + k]) / n; } }
      /* A sheet that flies one way as a whole leaves tails. One that flaps in the wind does not: every corner would pull its own way. */ const v = Math.hypot(...go), one = Math.min(1, Math.max(0, (v / (all || 1) - 0.86) * 9)); if (v < r * 0.02 || one <= 0) return t; let moved = false; const z = x.slice();
      for (let i = 0; i < n; i++) { const j = i * 4, d = [x[j] - y[j], x[j + 1] - y[j + 1], x[j + 2] - y[j + 2]], far = Math.hypot(...d) / r; if (far < 0.05) continue; const behind = -((x[j] - mid[0]) * go[0] + (x[j + 1] - mid[1]) * go[1] + (x[j + 2] - mid[2]) * go[2]) / (v * r), a = uv[i * 2] / wide, e = uv[i * 2 + 1] / high, rim = Math.max(Math.abs(a - 0.5), Math.abs(e - 0.5)) * 2, round = Math.atan2(e - 0.5, a - 0.5), tail = Math.max(0, Math.sin(round * 5 + 1) * 0.7 + Math.sin(round * 9 + 2) * 0.45) ** 1.5, /* A few long tails along the rim, and all of what lies behind. */ k = (Math.max(0, behind) * 0.6 + rim ** 3 * (0.3 + 1.8 * tail) + (Math.min(Math.abs(a - 0.5), Math.abs(e - 0.5)) * 2) ** 3 * 1.3) * Math.min(1, (far - 0.05) * 9) * much * one * 1.5; for (let c = 0; c < 3; c++) z[j + c] -= d[c] * k; moved ||= k > 0; }
      if (!moved) return t; const net: Net = { ...t.net, x: z, moved: count() }; return { ...t, net };
    }
    const d = [12, 13, 14].map((k) => m[k] - o[k]), far = Math.hypot(...d), k = Math.min(0.9, Math.max(0, far / r - 0.45) * 0.4) * much; if (k <= 0.01) return t;
    const u = d.map((x) => x / far), a = 1 + k, q = 1 / Math.sqrt(a), at = Float32Array.from(m); for (const c of [0, 4, 8]) { const w = u[0] * m[c] + u[1] * m[c + 1] + u[2] * m[c + 2]; for (let e = 0; e < 3; e++) at[c + e] = q * m[c + e] + (a - q) * w * u[e]; } for (let e = 0; e < 3; e++) at[12 + e] = m[12 + e] - u[e] * r * k * 0.5;
    return { ...t, at: Float32Array.from([0, 1, 2, 4, 5, 6, 8, 9, 10, 12, 13, 14].map((e) => at[e])) };
  });
}
