import { HEAD, once } from './gpu';
import { BARE, BOUNCE, FILM, GRAIN, LAMPS, POINT, ROOM } from './light';
import { ASIDE, CLEAR, isCloth, NEAR4 } from './later';
import type { Thing } from './scene';
import { SURFACE } from './real';
import { SHADOWS } from './stage';

const MARKED = '{vec3 n=normalize(zN);if(THIN>0&&!gl_FrontFacing)n=-n;n/=abs(n.x)+abs(n.y)+abs(n.z);vec2 q=n.xz;if(n.y<0.)q=(1.-abs(q.yx))*vec2(q.x<0.?-1.:1.,q.y<0.?-1.:1.);m=vec4(q,ID,length(zP-EYE));}';
/** The drawn look: light falls in steps, shadows have a colour of their own, the edge that faces away from us catches light, and ink runs along everything.
 *  It is drawn like the realistic one, only with less to work out. */
const CEL_ = (ground: boolean, clear = false, holed = false, /** It lets things through, so its light is not in the smaller picture. */ alone = false, /** It also says what the ink has to know, as PLACE does. */ marks = false) => `${HEAD}${GRAIN}${POINT}${ROOM}${BOUNCE}${LAMPS}${alone ? SHADOWS : ''}${FILM}${SURFACE(false, !ground, holed)}uniform vec2 WHOLE;uniform float EXPO,STEPS,SOFTLY,RIM,FADE,DARK;uniform vec3 SHADE,MID;uniform int CATCH;uniform sampler2D DIM,DIMG;${NEAR4}${clear ? `uniform sampler2D UNDER;uniform vec3 AX,AY,AZ;uniform float LARGE;uniform int BALL,LIQUID;uniform vec3 MIDDLE;${CLEAR}${ASIDE('DIMG')}` : ''}${marks ? 'uniform float ID;layout(location=1) out vec4 m;layout(location=0) ' : ''}out vec4 o;
/** Rounds down to steps, with an edge that is as sharp as a point of the picture or as soft as is wanted. */
float cut(float x,float n){x=clamp(x,0.,1.)*n;float f=fract(x),w=max(SOFTLY*.5,min(fwidth(x),.5));return min((floor(x)+smoothstep(1.-w,1.,f))/max(n-1.,1.),1.);}
void main(){Pt s=surface();float see=1.;${marks ? (ground ? 'm=vec4(0.);' : MARKED) : ''}${clear ? 'float far_,R=round_(s.p,s.n,LARGE),d_=length(s.p-EYE);vec2 at_=gl_FragCoord.xy/WHOLE;if(LIQUID>0){vec3 l=lamp(0,s.p,far_).xyz,r=reflect(-s.v,s.n);o=liquid(texture(UNDER,sunk(at_,s.p,s.v,normalize(mix(s.v,s.n,.75)),LARGE*1.6,d_)),srgb(s.base),s.v,s.n,l,srgb(film(room(vec3(r.x,abs(r.y)+.15,r.z),.5)*EXPO)));return;}o=glass(texture(UNDER,aside(bent(s.p,s.v,s.n,R,BEND,EYE,AX,AY,AZ),at_,s.p,s.n,d_)),srgb(s.base),s.p,MIDDLE,s.v,s.n,lamp(0,s.p,far_).xyz,smoothstep(.55,.95,R/LARGE)*(BALL>0?0.:1.),LARGE,AX,AY);return;' : ''}if(s.sheer>0.)see=1.-s.sheer*.7;
  /* All lamps together, as a share of what they could give. */
  ${alone ? '' : 'vec4 dim=near4(DIM,DIMG,gl_FragCoord.xy/WHOLE,s.g,length(s.p-EYE)),dw=max(fwidth(dim)*.75,1e-3);dim=smoothstep(.5-dw,.5+dw,dim);'}float got=0.,all=1e-3;vec3 tone=vec3(0.),h=s.v;for(int i=0;i<MANY;i++){float far;vec4 l=lamp(i,s.p,far);float c=dot(LC[i].rgb,vec3(.3,.6,.1))*l.w,nl=dot(s.n,l.xyz),k=nl<=-.05?0.:${alone ? 'smoothstep(.35,.65,seen(i,s.p+s.g*SLIP))' : 'dim[i]'};got+=c*clamp(nl*1.05+.08,0.,1.)*k;all+=c;tone+=LC[i].rgb*l.w;if(i==0)h=normalize(s.v+l.xyz);}
  float v=${ground ? 'smoothstep(.2,.8,got/all/max(dot(s.n,normalize(LP[0].xyz)),.2))' : 'cut(pow(got/all,.8),STEPS)'};tone/=max(max(tone.r,max(tone.g,tone.b)),1e-3);
  ${ground ? 'float far=smoothstep(FADE*.35,FADE,length(s.p.xz-MID.xz));if(CATCH>0){o=vec4(SHADE*SHADE*.4*(1.-v)*DARK*(1.-far),(1.-v)*DARK*(1.-far));return;}' : ''}
  vec3 light=mix(tone,vec3(1.),.4)*1.12,c=s.base*mix(SHADE,light,v);float nv=max(dot(s.n,s.v),0.);
  ${ground ? 'o=vec4(srgb(film(mix(c,backdrop(-s.v),far)*EXPO)),1.);' : `/* Metal shows its room in steps, everything else that is smooth has one bright spot. */
  if(s.metal>.5||s.clear>.5){vec3 m=room(reflect(-s.v,s.n),s.rough*.6);float q=cut(clamp(dot(m,vec3(.3,.6,.1))*.62*EXPO,0.,1.),STEPS+1.);vec3 deep=s.base*s.base;c=mix(deep*mix(SHADE,vec3(1.),.35)*.55,s.base*1.05,smoothstep(0.,.75,q));c=mix(c,vec3(1.2),smoothstep(.9,1.,q)*.75);if(s.clear>.5){c=mix(s.base*mix(SHADE,vec3(1.),.8),vec3(1.2),smoothstep(.55,.62,q));see=clamp(.22+smoothstep(.55,.62,q)*.7+pow(1.-nv,3.)*.5,0.,1.);}}
  float spot=max(dot(s.n,h),0.),size=mix(.9985,.955,s.rough*s.rough),w=max(fwidth(spot),2e-4);if(s.silk>.2){float q=length(cross(s.t,h))*max(dot(s.n,s.v),0.);w=max(fwidth(q),.01);c+=(s.base+.06)*.7*smoothstep(.9-w,.9+w,q)*v;}else if((s.rough<.62&&s.fuzz<=.05)||s.coat>0.)c=mix(c,vec3(1.25),smoothstep(size-w,size+w,spot)*step(.4,v)*(s.metal>.5?1.:.85));
  float e=pow(1.-nv,2.2)*smoothstep(-.4,.5,dot(s.n,vec3(0.,1.,0.))+.35);w=max(fwidth(e),.02);c+=(s.base*.6+.25)*RIM*smoothstep(.42-w,.42+w,e)*mix(.45,1.,v);
  o=vec4(srgb(film(c*EXPO))*see,see);`}}`;
export const CEL = once(CEL_);
/** Which way each point faces, how far away it is, and which thing it belongs to. */
const PLACE_ = (holed: boolean) => `${HEAD}${holed ? BARE(true) : ''}in vec3 zP,zN;uniform vec3 EYE;uniform int THIN;uniform float ID;out vec4 o;void main(){${holed ? 'if(left_()<.5)discard;' : ''}vec3 n=normalize(zN);if(THIN>0&&!gl_FrontFacing)n=-n;n/=abs(n.x)+abs(n.y)+abs(n.z);vec2 q=n.xz;if(n.y<0.)q=(1.-abs(q.yx))*vec2(q.x<0.?-1.:1.,q.y<0.?-1.:1.);o=vec4(q,ID,length(zP-EYE));}`;
export const PLACE = once(PLACE_);
/** Where ink can be at all, in an eighth of the size. Most of a picture is far from any line. */
export const NEAR_INK = `uniform sampler2D G;uniform float WIDE;out vec4 o;vec3 un(vec2 q){vec3 n=vec3(q.x,1.-abs(q.x)-abs(q.y),q.y);if(n.y<0.)n.xz=(1.-abs(n.zx))*vec2(n.x<0.?-1.:1.,n.z<0.?-1.:1.);return normalize(n);}
void main(){ivec2 z=textureSize(G,0)-1;vec2 m=floor(gl_FragCoord.xy)*8.+3.5;float r=4.+WIDE+1.;vec4 c=texelFetch(G,min(ivec2(m),z),0);vec3 n=un(c.xy);o=vec4(0.);for(int y=0;y<6;y++)for(int x=0;x<6;x++){vec4 h=texelFetch(G,clamp(ivec2(m+(vec2(x,y)/2.5-1.)*r),ivec2(0),z),0);if(h.z!=c.z||(c.z>.5&&(dot(n,un(h.xy))<.8||abs(h.w-c.w)>c.w*.02))){o=vec4(1.);return;}}}`;
/** How much of a line a thing can carry, by how thick it is in the picture. A rope or a finger far away is no thicker than two lines, and would be nothing but ink that flickers as it moves. It keeps its own colour instead, and its line comes back smoothly as it gets closer. Counts how much of the same surface lies around: half on the edge of something large, ever less on something thin. */
export const ROOMY = (id: string, one: string, far: string) => `uniform int MANYPARTS;float roomy(ivec2 p,float id,float d,float wide,float high){float R=wide*13.,n=0.,all=0.;ivec2 z=textureSize(${id},0)-1;int i=int(id*${one}+.5)-1;/* Cloth, ropes and bodies lie in front of themselves, so there it also counts how far each point is. */bool parts=i>=0&&i<32&&(MANYPARTS>>i&1)>0;
  for(int k=0;k<40;k++){float a=float(k)*2.3999632,q=(float(k)+.5)/40.,r=sqrt(q)*R,w=1.-q*q;ivec2 e=clamp(p+ivec2(round(vec2(cos(a),sin(a))*r)),ivec2(0),z);all+=w;if(abs(texelFetch(${id},e,0).${one==='1.'?'z':'a'}-id)<.001)n+=w*(parts?smoothstep(2.,1.,abs(texelFetch(${far},e,0).w-d)/(d*R/high)):1.);}return smoothstep(.18,.38,n/all);}`;
/** Which things can lie in front of themselves. */
export const partsOf = (things: Thing[]) => things.reduce((a, t, i) => (i < 32 && (isCloth(t) || t.id.startsWith('person')) ? a | (1 << i) : a), 0);
/** Ink along the edge of things, and thinner where one part of a thing passes in front of another or bends sharply. Looks at rings of points around each one: the more of them lie on something else, the darker. */
export const INK = `in vec2 u;uniform sampler2D G,NEAR_;uniform vec3 LINE;uniform float WIDE,INNER;out vec4 o;vec3 un(vec2 q){vec3 n=vec3(q.x,1.-abs(q.x)-abs(q.y),q.y);if(n.y<0.)n.xz=(1.-abs(n.zx))*vec2(n.x<0.?-1.:1.,n.z<0.?-1.:1.);return normalize(n);}
${ROOMY('G', '1.', 'G')}
void main(){o=vec4(0.);if(texelFetch(NEAR_,ivec2(gl_FragCoord.xy)/8,0).r<=0.)return;vec2 z=vec2(textureSize(G,0));ivec2 p=ivec2(gl_FragCoord.xy);vec4 g=texelFetch(G,p,0);vec3 n=un(g.xy);float d=g.w>0.?g.w:1e3,out_=0.,in_=0.;vec4 top=g;for(int k=0;k<20;k++){float a=float(k)*2.3999632,r=sqrt((float(k)+.5)/20.)*WIDE;vec2 e=vec2(cos(a),sin(a))*r;vec4 h=texelFetch(G,clamp(p+ivec2(round(e)),ivec2(0),ivec2(z)-1),0);float q=h.w>0.?h.w:1e3;if(h.w>0.&&(top.w<=0.||h.w<top.w*.99))top=h;
    if(h.z!=g.z){/* The thing in front keeps its line inside of its own edge and gives half of it away. */out_+=1.;}
    else if(g.z>.5){vec4 b=texelFetch(G,clamp(p-ivec2(round(e)),ivec2(0),ivec2(z)-1),0);float bend=abs(q+(b.z==g.z?b.w:2.*d-q)-2.*d)/d;in_+=max(smoothstep(.006,.014,bend),smoothstep(.55,.2,dot(n,un(h.xy))));}}
  float x=clamp(smoothstep(.02,.4,out_/20.)+smoothstep(.12,.5,in_/20.)*INNER,0.,1.);if(x>0.&&top.w>0.)x*=roomy(p,top.z,top.w,WIDE,float(textureSize(G,0).y));o=vec4(LINE*x,x);}`;
