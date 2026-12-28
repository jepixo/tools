/** What fabrics look like up close, made once on the graphics card: a piece of 64 by 64 threads that repeats, and a crumpled sheet.
 *  Smaller copies of them come along (mipmaps), so a cloth that is far away neither shimmers nor costs more than one that is close. */
export const TILE = 64;
const HEAD = '#version 300 es\nprecision highp float;precision highp int;\n';
/** Noise that repeats after `m` steps. */
const NOISE = `float R(vec2 p,float s){p+=s*17.3;p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*(1.+s*.01));}
float N(vec2 p,vec2 m,float s){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);vec2 a=mod(i,m),b=mod(i+1.,m);return mix(mix(R(a,s),R(vec2(b.x,a.y),s),f.x),mix(R(vec2(a.x,b.y),s),R(b,s),f.x),f.y);}
float F(vec2 p,vec2 m,float s){float o=0.,a=.5;for(int i=0;i<4;i++){o+=a*N(p,m,s+float(i));p*=2.;m*=2.;a*=.5;}return o/.9375;}`;
/** First picture: how high it is (in two bytes), and which of the two threads lies on top. */
const HIGH = `${HEAD}${NOISE}in vec2 u;out vec4 o;uniform int k;const float T=${TILE}.;
/** Whether the thread that runs along the piece lies over the one across. */
float over(vec2 i){i=mod(i,T);if(k==1)return step(mod(i.x+i.y,4.),2.5);if(k==2)return step(mod(i.x*3.+i.y,8.),6.5);return mod(i.x+i.y,2.);}
/** One thread that is seen from above: how high it is. d: beside its middle, along: how far along it. Its fibres run around it. */
float yarn(float d,float along,float id,float z,float wide,float seed){float fat=wide*(.86+.3*N(vec2(along*.35,id),vec2(ceil(T*.35),T),seed));along=mod(along,T);d+=(N(vec2(along*.5,id+31.),vec2(T*.5,T),seed)-.5)*.1;float q=d/fat;if(abs(q)>1.)return -9.;float r=sqrt(1.-q*q),turn=sin(6.2831853*(along*2.+q*.9)+6.*N(vec2(along*2.,id),vec2(T*2.,T),seed+3.)),hair=N(vec2(along*3.,d*11.+id*7.),vec2(T*3.,1e4),seed+5.)-.5;return z+r*fat*1.15+(turn*.05+hair*.12)*r;}
vec2 woven(vec2 c){float h=-9.,on=1.;vec2 i=floor(c),f=c-i-.5;for(int e=-1;e<2;e++){vec2 a=vec2(i.x+float(e),i.y);float s=f.y>0.?1.:-1.,z=mix(over(a),over(a+vec2(0.,s)),smoothstep(0.,1.,abs(f.y)))*2.-1.;float w=yarn(f.x-float(e),c.y,mod(a.x,T),z*(k==0?.3:.24),k==0?.52:.56,1.);if(w>h){h=w;on=1.;}
a=vec2(i.x,i.y+float(e));s=f.x>0.?1.:-1.;z=1.-mix(over(a),over(a+vec2(s,0.)),smoothstep(0.,1.,abs(f.x)))*2.;w=yarn(f.y-float(e),c.x,mod(a.y,T),z*(k==0?.3:.24),k==0?.52:.5,2.);if(w>h){h=w;on=0.;}}return vec2(max(h,-.55),on);}
/** Loops that hang in each other. Each shows as a V. */
vec2 knit(vec2 c){float h=-.5;vec2 q=c*vec2(.5,.75),i=floor(q);for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 e=i+vec2(x,y),p=q-e-vec2(.5,0.);float s=p.x>0.?1.:-1.;p.x=abs(p.x);vec2 a=vec2(.09,-.12),b=vec2(.33,.98),d=b-a;float t=clamp(dot(p-a,d)/dot(d,d),0.,1.);vec2 r=p-a-d*t;r.x*=1.;float l=length(r)/.225;if(l<1.){vec2 id=mod(e,vec2(T*.5,T*.75));float n=R(id,s),tw=sin(6.2831853*(t*2.5+l*s*.7)+n*6.);float z=sqrt(1.-l*l)*(.62+.08*n)+.34*sin(t*3.14159)-.12+tw*.045+(N(q*vec2(24.,16.),vec2(T*12.,T*12.),4.)-.5)*.1;h=max(h,z);}}return vec2(h,1.);}
/** Skin: small rounded fields of uneven size with furrows between them, and pores. */
vec2 hide(vec2 c){float h=0.;for(int o=0;o<2;o++){float z=o==0?.34:.8;vec2 q=c*z*.78125*1.,m=vec2(T*z*.78125);m=floor(m);q=c/T*m;q+=(vec2(F(c/T*8.,vec2(8.),9.),F(c/T*8.,vec2(8.),21.))-.5)*1.6;vec2 b=floor(q);float a=9.,d=9.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 e=b+vec2(x,y),w=mod(e,m),r=e+.1+.8*vec2(R(w,1.),R(w,2.))-q;float l=dot(r,r);if(l<a){d=a;a=l;}else if(l<d)d=l;}float edge=sqrt(d)-sqrt(a);h+=(o==0?.75:.3)*(1.-exp(-edge*edge*9.))*(1.-.3*a);}h-=.25*smoothstep(.72,.9,N(c*2.,vec2(T*2.),6.));return vec2(h-.4,1.);}
/** Pile: many short hairs that stand up. */
vec2 pile(vec2 c){return vec2((F(c*2.,vec2(T*2.),3.)-.5)*1.3,1.);}
/** Creases of a sheet that was worn: planes that meet in soft ridges. */
vec2 worn(vec2 c){float h=0.,a=1.;vec2 m=vec2(4.);for(int i=0;i<4;i++){vec2 q=c/T*m;q+=(vec2(N(q,m,20.+float(i)),N(q,m,40.+float(i)))-.5)*1.1;float r=1.-abs(N(q,m,60.+float(i))*2.-1.);h+=a*r*r;a*=.42;m*=2.;}return vec2(h*.6-.6,F(c/T*8.,vec2(8.),80.));}
/** A laid rope, once around from side to side: strands that wind up it, each of yarns that run almost along it. */
vec2 laid(vec2 c){float p=(c.x+c.y)/T*4.,i=floor(p),f=(p-i)*2.-1.,z=sqrt(max(0.,1.-f*f*.96)),q=(c.x*28.-c.y*6.)/T+f*.25,w=R(mod(vec2(floor(q),7.),T),2.);float y=abs(fract(q)-.5)*2.;return vec2(z*1.25-.55+(1.-y*y)*.17*z+(w-.5)*.08+(N(vec2(c.x*4.,c.y),vec2(T*4.,T),4.)-.5)*.2,clamp(z*.9+w*.25-.05,0.,1.));}
/** A sawn board: rings that were cut along the grain, pores, and cracks. */
vec2 wood(vec2 c){vec2 q=c/T;float b=F(q*vec2(5.,1.),vec2(5.,1.),30.),g=fract(q.x*17.+b*7.),ring=smoothstep(0.,.75,g)*smoothstep(1.,.88,g),fine=N(vec2(c.x*8.,c.y*.125),vec2(T*8.,8.),33.),pore=smoothstep(.74,.9,N(vec2(c.x*6.,c.y*.25),vec2(T*6.,16.),35.)),crack=smoothstep(.03,0.,abs(N(q*vec2(14.,1.),vec2(14.,1.),37.)-.5))*smoothstep(.5,.7,N(q*vec2(9.,3.),vec2(9.,3.),39.));return vec2(.2-ring*.2-pore*.2-crack*.8+(fine-.5)*.22,clamp(.92-ring*.4-pore*.3-crack*.9+(fine-.5)*.55,0.,1.));}
void main(){vec2 c=u*T,r=k==7?laid(c):k==8?wood(c):k==3?knit(c):k==4?hide(c):k==5?pile(c):k==6?worn(c):woven(c);float h=clamp(r.x*.4+.5,0.,.9999)*255.;o=vec4(floor(h)/255.,fract(h),r.y,1.);}`;
/** Second: how it leans to both sides, how deep down it is among what is around it, and which thread it is. */
const LEANS = `${HEAD}in vec2 u;out vec4 o;uniform sampler2D s;uniform float px;uniform int k;float H(vec2 d){vec4 c=texture(s,u+d*px);return (c.r*255.+c.g)/255./.4;}
void main(){float n=${TILE}.,e=1./(px*2.)/n;float x=(H(vec2(1.,0.))-H(vec2(-1.,0.)))*e,y=(H(vec2(0.,1.))-H(vec2(0.,-1.)))*e,h=H(vec2(0.)),m=0.,w=0.;for(int i=0;i<24;i++){float a=float(i)*2.4,r=(float(i)+1.)*.75*(k==6?3.:1.);m+=H(vec2(cos(a),sin(a))*r);w+=1.;}float deep=clamp(.72+(h-m/w)*(k==6?1.6:.75),0.,1.);if(k==6){x*=6.;y*=6.;}o=vec4(clamp(vec2(x,y)/6.+.5,0.,1.),deep,texture(s,u).b);}`;
const VERT = '#version 300 es\nlayout(location=0) in vec2 p;out vec2 u;void main(){u=p*.5+.5;gl_Position=vec4(p,0.,1.);}';

/** Makes one of these pieces: 0 to 5, 7 and 8 are the weaves, 6 is the crumpled sheet. Leaves what is bound in a mess. */
export function weave(g: WebGL2RenderingContext, k: number, size: number, prog: (vert: string, frag: string) => { p: WebGLProgram; at: (name: string) => WebGLUniformLocation | null } | undefined, flat: WebGLVertexArrayObject): WebGLTexture | undefined {
  const one = prog(VERT, HIGH), two = prog(VERT, LEANS); if (!one || !two) return; const f = g.createFramebuffer()!, make = (mips: boolean) => { const t = g.createTexture()!; g.bindTexture(g.TEXTURE_2D, t); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA8, size, size, 0, g.RGBA, g.UNSIGNED_BYTE, null); for (const [a, b] of [[g.TEXTURE_WRAP_S, g.REPEAT], [g.TEXTURE_WRAP_T, g.REPEAT], [g.TEXTURE_MIN_FILTER, mips ? g.LINEAR_MIPMAP_LINEAR : g.NEAREST], [g.TEXTURE_MAG_FILTER, mips ? g.LINEAR : g.NEAREST]]) g.texParameteri(g.TEXTURE_2D, a, b); return t; };
  g.disable(g.BLEND); g.disable(g.DEPTH_TEST); g.disable(g.CULL_FACE); g.activeTexture(g.TEXTURE0); g.bindVertexArray(flat); g.bindFramebuffer(g.FRAMEBUFFER, f); g.viewport(0, 0, size, size);
  const high = make(false), out = make(true); g.bindTexture(g.TEXTURE_2D, null); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, high, 0); g.useProgram(one.p); g.uniform1i(one.at('k'), k); g.drawArrays(g.TRIANGLES, 0, 3);
  g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, out, 0); g.useProgram(two.p); g.bindTexture(g.TEXTURE_2D, high); g.uniform1i(two.at('s'), 0); g.uniform1i(two.at('k'), k); g.uniform1f(two.at('px'), 1 / size); g.drawArrays(g.TRIANGLES, 0, 3);
  g.bindTexture(g.TEXTURE_2D, out); g.generateMipmap(g.TEXTURE_2D); const sharp = g.getExtension('EXT_texture_filter_anisotropic'); if (sharp) g.texParameteri(g.TEXTURE_2D, sharp.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, g.getParameter(sharp.MAX_TEXTURE_MAX_ANISOTROPY_EXT) as number)); g.deleteFramebuffer(f); g.deleteTexture(high); return out;
}
