/** The maths behind the shader nodes, in small parts. A program only takes the parts whose names turn up in it. */
interface Part { gives: string[]; code: string }
const T = ['float', 'vec2', 'vec3', 'vec4'] as const;
const each = (f: (t: string, n: number) => string) => T.map((t, i) => f(t, i + 1)).join('\n');

const HASH = `uint rotl(uint x,int k){return (x<<k)|(x>>(32-k));}
uint fin(uint a,uint b,uint c){c^=b;c-=rotl(b,14);a^=c;a-=rotl(c,11);b^=a;b-=rotl(a,25);c^=b;c-=rotl(b,16);a^=c;a-=rotl(c,4);b^=a;b-=rotl(a,14);c^=b;c-=rotl(b,24);return c;}
uint hu(uint x){uint a=0xdeadbf03u;return fin(a+x,a,a);}
uint hu(uint x,uint y){uint a=0xdeadbf07u;return fin(a+x,a+y,a);}
uint hu(uint x,uint y,uint z){uint a=0xdeadbf0bu;return fin(a+x,a+y,a+z);}
uint hu(uint x,uint y,uint z,uint w){uint a=0xdeadbf0fu,b=a,c=a;a+=x;b+=y;c+=z;a-=c;a^=rotl(c,4);c+=b;b-=a;b^=rotl(a,6);a+=c;c-=b;c^=rotl(b,8);b+=a;a-=c;a^=rotl(c,16);c+=b;b-=a;b^=rotl(a,19);a+=c;c-=b;c^=rotl(b,4);b+=a;return fin(a+w,b,c);}
float hf(uint h){return float(h>>8)/16777215.;}
float h1(float k){return hf(hu(floatBitsToUint(k)));}
float h1(vec2 k){return hf(hu(floatBitsToUint(k.x),floatBitsToUint(k.y)));}
float h1(vec3 k){return hf(hu(floatBitsToUint(k.x),floatBitsToUint(k.y),floatBitsToUint(k.z)));}
float h1(vec4 k){return hf(hu(floatBitsToUint(k.x),floatBitsToUint(k.y),floatBitsToUint(k.z),floatBitsToUint(k.w)));}
vec3 h3(float k){return vec3(h1(k),h1(vec2(k,1.)),h1(vec2(k,2.)));}
vec3 h3(vec2 k){return vec3(h1(k),h1(vec3(k,1.)),h1(vec3(k,2.)));}
vec3 h3(vec3 k){return vec3(h1(k),h1(vec4(k,1.)),h1(vec4(k,2.)));}
vec3 h3(vec4 k){return vec3(h1(k),h1(k.zxwy),h1(k.wzyx));}
float hin(float k){return h1(k);}
vec2 hin(vec2 k){return vec2(h1(k),h1(vec3(k,1.)));}
vec3 hin(vec3 k){return h3(k);}
vec4 hin(vec4 k){return vec4(h1(k),h1(k.wxyz),h1(k.zwxy),h1(k.yzwx));}`;

const corner = (n: number) => { // the corners of a cell, joined two by two
  const all = Array.from({ length: 1 << n }, (_, c) => { const at = Array.from({ length: n }, (_, a) => (c >> a) & 1), k = at.map((b, a) => `uint(i${n > 1 ? `.${'xyzw'[a]}` : ''}${b ? '+1' : ''})`).join(','), o = at.map((b) => `${b}.`).join(','); return `gr(hu(${k}),f${n > 1 ? `-vec${n}(${o})` : `-${o}`})`; });
  for (let a = 0, l = all; ; a++) { const m: string[] = []; for (let i = 0; i < l.length; i += 2) m.push(`mix(${l[i]},${l[i + 1]},s${n > 1 ? `.${'xyzw'[a]}` : ''})`); if (m.length === 1) return m[0]; l = m; }
};
const NOISE = `float ng(float v,uint b){return b!=0u?-v:v;}
float gr(uint h,float x){h&=15u;float g=1.+float(h&7u);return ng(g,h&8u)*x;}
float gr(uint h,vec2 p){h&=7u;float a=h<4u?p.x:p.y,b=2.*(h<4u?p.y:p.x);return ng(a,h&1u)+ng(b,h&2u);}
float gr(uint h,vec3 p){h&=15u;float a=h<8u?p.x:p.y,t=(h==12u||h==14u)?p.x:p.z,b=h<4u?p.y:t;return ng(a,h&1u)+ng(b,h&2u);}
float gr(uint h,vec4 p){h&=31u;float a=h<24u?p.x:p.y,b=h<16u?p.y:p.z,c=h<8u?p.z:p.w;return ng(a,h&1u)+ng(b,h&2u)+ng(c,h&4u);}
${each((t, n) => `float sn(${t} p){p=mod(p,100000.);${n > 1 ? `i${t}` : 'int'} i=${n > 1 ? `i${t}` : 'int'}(floor(p));${t} f=p-floor(p),s=f*f*f*(f*(f*6.-15.)+10.);${n < 3 ? `return ${corner(n)}` : `float v=0.;for(int c=0;c<${1 << n}*ONE;c++){i${t} o=i${t}(${['c', 'c>>1', 'c>>2', 'c>>3'].slice(0, n).join(',')})&1;${t} q=${t}(o),k=mix(1.-s,s,q);i${t} j=i+o;v+=k.x*k.y*k.z${n > 3 ? '*k.w' : ''}*gr(hu(${['x', 'y', 'z', 'w'].slice(0, n).map((a) => `uint(j.${a})`).join(',')}),f-q);}return v`}*${[0.25, 0.6616, 0.982, 0.8344][n - 1]};}`)}`;

const FRACTAL = each((t) => `float fbm(${t} p,int kind,float d,float r,float l,float o,float g,bool nor){
d=clamp(d,0.,15.);int N=int(d);float m=d-floor(d);
int M=(m>0.&&kind!=3?N+1:N)*ONE;float s=0.,v=kind==1?1.:0.,w=1.,z=0.,e=1.;
for(int i=0;i<=M;i++){float x=sn(p),k=i>N?m:1.;
if(kind==0){float q=s+x*w,y=z+w;v=i>N?(nor?mix(v,.5*q/y+.5,m):mix(v,q,m)):(nor?.5*q/y+.5:q);s=q;z=y;}
else if(kind==1)v*=k*w*x+1.;
else if(kind==2){if(e<=.001)break;e=min(e,1.);s=(x+o)*w;v+=k*e*s;e*=g*s;}
else if(kind==3){e=i==0?1.:clamp(s*g,0.,1.);s=o-abs(x);s*=s*e;v+=s*w;}
else v+=i==0?x+o:k*(x+o)*w*v;
w*=r;p*=l;}return v;}`)
  + `\nfloat ro(float s){return 100.+h1(s)*100.;}\nfloat ro(float s,float i){return 100.+h1(vec2(s,i))*100.;}`
  + each((t, n) => { const off = (s: number) => (n === 1 ? `ro(${s}.)` : `${t}(${Array.from({ length: n }, (_, i) => `ro(${s}.,${i}.)`).join(',')})`); return `
void noisy(${t} p,float w,bool col,int k,float d,float r,float l,float o,float g,bool nor,out float v,out vec3 c){if(w!=0.){${n === 1 ? `p+=sn(p+${off(0)})*w;` : `${t} h=${t}(0.);for(int i=0;i<${n}*ONE;i++)h[i]=sn(p+(i==0?${off(0)}:${n > 3 ? `i==1?${off(1)}:i==2?${off(2)}:${off(3)}` : n > 2 ? `i==1?${off(1)}:${off(2)}` : off(1)}));p+=h*w;`}}
c=vec3(0.);for(int i=0;i<(col?3:1)*ONE;i++)c[i]=fbm(i==0?p:p+(i==1?${off(n)}:${off(n + 1)}),k,d,r,l,o,g,nor);v=c.x;if(!col)c=vec3(v);}`; });

/* Voronoi: a point in every cell; how far to the nearest, to the next, or to the line between two. */
const round9 = (n: number, r: number, body: string) => { const a = ['x', 'y', 'z', 'w'].slice(0, n), t = T[n - 1]; return `${a.map((c) => `for(int ${c}=-${r};${c}<=${r}*ONE;${c}++)`).join('')}{${t} o=${n === 1 ? 'float(x)' : `${t}(${a.join(',')})`};${body}}`; };
const VORONOI = `ivec2 pcg(ivec2 v){v=v*1664525+1013904223;v.x+=v.y*1664525;v.y+=v.x*1664525;v^=v>>16;v.x+=v.y*1664525;v.y+=v.x*1664525;return v&0x7fffffff;}
ivec3 pcg(ivec3 v){v=v*1664525+1013904223;v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;v^=v>>16;v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;return v&0x7fffffff;}
ivec4 pcg(ivec4 v){v=v*1664525+1013904223;v.x+=v.y*v.w;v.y+=v.z*v.x;v.z+=v.x*v.y;v.w+=v.y*v.z;v^=v>>16;v.x+=v.y*v.w;v.y+=v.z*v.x;v.z+=v.x*v.y;v.w+=v.y*v.z;return v&0x7fffffff;}
float vq(float k){return h1(k);}
vec2 vq(vec2 k){return vec2(pcg(ivec2(k)))/2147483647.;}
vec3 vq(vec3 k){return vec3(pcg(ivec3(k)))/2147483647.;}
vec4 vq(vec4 k){return vec4(pcg(ivec4(k)))/2147483647.;}
vec3 vk(float k){return h3(k);}
vec3 vk(vec2 k){return vq(vec3(k,0.));}
vec3 vk(vec3 k){return vq(k);}
vec3 vk(vec4 k){return vq(k).xyz;}
struct Vo{float d;vec3 c;vec4 p;};
${each((t, n) => `float vd(${t} a,${t} b,int m,float e){${t} q=abs(a-b);${n === 1 ? 'return q;' : `return m==0?length(q):m==1?${['', 'q.x+q.y', 'q.x+q.y+q.z', 'q.x+q.y+q.z+q.w'][n - 1]}:m==2?${['', 'max(q.x,q.y)', 'max(q.x,max(q.y,q.z))', 'max(max(q.x,q.y),max(q.z,q.w))'][n - 1]}:pow(${['', 'x', 'y', 'z', 'w'].slice(1, n + 1).map((c) => `pow(q.${c},e)`).join('+')},1./e);`}}
vec4 up4(${t} p){return ${['vec4(0.,0.,0.,p)', 'vec4(p,0.,0.)', 'vec4(p,0.)', 'p'][n - 1]};}
Vo vor(${t} P,int f,float sm,float ra,int m,float e){${t} c=floor(P),l=P-c;Vo r;
if(f==2&&sm>0.){float s=0.,h=-1.;vec3 C=vec3(0.);${t} A=${t}(0.);${round9(n, n > 3 ? 1 : 2, `vec3 k=vk(c+o);${t} q=o+vq(c+o)*ra;float d=vd(q,l,m,e);h=h<0.?1.:smoothstep(0.,1.,.5+.5*(s-d)/sm);float g=sm*h*(1.-h);s=mix(s,d,h)-g;g/=1.+3.*sm;C=mix(C,k,h)-g;A=mix(A,q,h)-g;`)}r.d=s;r.c=C;r.p=up4(c+A);return r;}
float a=1e9,b=1e9;${t} oa=${t}(0.),ob=oa,pa=oa,pb=oa;${round9(n, 1, `${t} q=o+vq(c+o)*ra;float d=vd(q,l,m,e);if(d<a){b=a;ob=oa;pb=pa;a=d;oa=o;pa=q;}else if(d<b){b=d;ob=o;pb=q;}`)}
if(f==1){r.d=b;r.c=vk(c+ob);r.p=up4(c+pb);}else{r.d=a;r.c=vk(c+oa);r.p=up4(c+pa);}return r;}
float vedge(${t} P,float ra){${t} c=floor(P),l=P-c,n=${t}(0.);float a=1e9,e=8.;${round9(n, 1, `${t} q=o+vq(c+o)*ra-l;float d=dot(q,q);if(d<a){a=d;n=q;}`)}${round9(n, n > 3 ? 1 : 2, `${t} q=o+vq(c+o)*ra-l,g=q-n;if(dot(g,g)>1e-4)e=min(e,dot((n+q)*.5,normalize(g)));`)}return e;}
float vball(${t} P,float ra){${t} c=floor(P),l=P-c,n=${t}(0.),k=n,nb=n;float a=1e9;${round9(n, 1, `${t} q=o+vq(c+o)*ra;float d=distance(q,l);if(d<a){a=d;n=q;k=o;}`)}a=1e9;${round9(n, 1, `if(o!=${t}(0.)){${t} j=o+k,q=j+vq(c+j)*ra;float d=distance(n,q);if(d<a){a=d;nb=q;}}`)}return distance(nb,n)*.5;}
Vo voro(${t} P,int f,int m,float D,float ro,float la,float sm,float e,float ra,bool nor){Vo s;s.d=f==3?8.:0.;s.c=vec3(0.);s.p=vec4(0.);if(f==4){s.d=vball(P,ra);return s;}
float a=1.,z=f==3?.5+.5*ra:0.,k=1.;D=clamp(D,0.,15.);float top=vd(${t}(0.),${t}(.5+.5*ra),m,e)*(f==1?2.:1.);bool one=D==0.||ro==0.;
if(f==3){for(int i=0;i<=int(ceil(D));i++){float q=vedge(P*k,ra);if(one){s.d=q;z=.5+.5*ra;break;}float w=float(i)<=D?a:a*(D-floor(D));z=mix(z,(.5+.5*ra)/k,w);s.d=mix(s.d,min(s.d,q/k),w);k*=la;a*=ro;}if(nor)s.d/=z;return s;}
for(int i=0;i<=int(ceil(D));i++){Vo q=vor(P*k,f,sm,ra,m,e);if(one){z=1.;s=q;break;}float w=float(i)<=D?1.:D-floor(D);z+=a*w;s.d+=q.d*a*w;s.c+=q.c*a*w;s.p=mix(s.p,q.p/k,a*w);k*=la;a*=ro;}
if(nor){s.d/=z*top;s.c/=z;}return s;}`)}`;

const COLOUR = `float lu(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
vec3 tolin(vec3 c){return mix(c/12.92,pow(max((c+.055)/1.055,0.),vec3(2.4)),step(.04045,c));}
vec3 tosrgb(vec3 c){return mix(c*12.92,1.055*pow(max(c,0.),vec3(1./2.4))-.055,step(.0031308,c));}
vec3 r2h(vec3 c){vec4 K=vec4(0.,-1./3.,2./3.,-1.),p=mix(vec4(c.bg,K.wz),vec4(c.gb,K.xy),step(c.b,c.g)),q=mix(vec4(p.xyw,c.r),vec4(c.r,p.yzx),step(p.x,c.r));float d=q.x-min(q.w,q.y);return vec3(abs(q.z+(q.w-q.y)/(6.*d+1e-10)),d/(q.x+1e-10),q.x);}
vec3 h2r(vec3 c){vec3 p=abs(fract(c.xxx+vec3(1.,2./3.,1./3.))*6.-3.);return c.z*mix(vec3(1.),clamp(p-1.,0.,1.),c.y);}
vec3 r2l(vec3 c){float a=max(c.r,max(c.g,c.b)),b=min(c.r,min(c.g,c.b)),l=(a+b)*.5,d=a-b;return vec3(r2h(c).x,d<1e-7?0.:l>.5?d/max(2.-a-b,1e-6):d/max(a+b,1e-6),l);}
vec3 l2r(vec3 c){vec3 p=clamp(abs(fract(c.xxx+vec3(1.,2./3.,1./3.))*6.-3.)-1.,0.,1.);return (p-.5)*(1.-abs(2.*c.z-1.))*c.y+c.z;}
vec3 split(vec3 c,int m){return m==0?c:m==1?r2h(c):r2l(c);}
vec3 unite(vec3 c,int m){return m==0?c:m==1?h2r(c):l2r(c);}`;
const BLENDS = `vec3 blends(int m,float f,vec3 a,vec3 b){float g=1.-f;vec3 o;
if(m==0)return mix(a,b,f);if(m==1)return a+b*f;if(m==2)return a-b*f;if(m==3)return a*(g+b*f);if(m==4)return 1.-(g+f*(1.-b))*(1.-a);
if(m==5){o=a;for(int i=0;i<3;i++)if(b[i]!=0.)o[i]=g*a[i]+f*a[i]/b[i];return o;}if(m==6)return mix(a,abs(a-b),f);if(m==7)return mix(a,max(a+b-2.*a*b,0.),f);if(m==8)return mix(a,min(a,b),f);if(m==9)return mix(a,max(a,b),f);
if(m==10){for(int i=0;i<3;i++)o[i]=a[i]<.5?a[i]*(g+2.*f*b[i]):1.-(g+2.*f*(1.-b[i]))*(1.-a[i]);return o;}
if(m==11){for(int i=0;i<3;i++){float t=1.-f*b[i];o[i]=a[i]==0.?0.:t<=0.?1.:min(a[i]/t,1.);}return o;}if(m==12){for(int i=0;i<3;i++){float t=g+f*b[i];o[i]=t<=0.?0.:clamp(1.-(1.-a[i])/t,0.,1.);}return o;}
if(m==17){vec3 s=1.-(1.-b)*(1.-a);return g*a+f*((1.-a)*b*a+a*s);}if(m==18)return a+f*(2.*b-1.);
vec3 h=r2h(a),k=r2h(b);if(m==13)return k.y!=0.?mix(a,h2r(vec3(k.x,h.y,h.z)),f):a;if(m==14)return h.y!=0.?h2r(vec3(h.x,g*h.y+f*k.y,h.z)):a;if(m==15)return h2r(vec3(h.xy,g*h.z+f*k.z));return k.y!=0.?mix(a,h2r(vec3(k.xy,h.z)),f):a;}`;
const LIGHTCOL = `vec3 xyz2rgb(vec3 c){return mat3(3.2404542,-.969266,.0556434,-1.5371385,1.8760108,-.2040259,-.4985314,.041556,1.0572252)*c;}
float gs(float x,float m,float a,float b){float t=(x-m)/(x<m?a:b);return exp(-.5*t*t);}
vec3 wave2xyz(float w){return vec3(1.056*gs(w,599.8,37.9,31.)+.362*gs(w,442.,16.,26.7)-.065*gs(w,501.1,20.4,26.2),.821*gs(w,568.8,46.9,40.5)+.286*gs(w,530.9,16.3,31.1),1.217*gs(w,437.,11.8,36.)+.681*gs(w,459.,26.,13.8));}
vec3 wavelen(float w){return max(xyz2rgb(wave2xyz(w))/2.52,0.);}
vec3 hot(float t){if(t<800.)return vec3(5.413294,0.,0.)*smoothstep(0.,800.,t);vec3 s=vec3(0.);for(int i=0;i<16;i++){float w=380.+(float(i)+.5)*25.,m=w*1e-3;s+=wave2xyz(w)*pow(m,-5.)/(exp(min(14387.77/(m*t),80.))-1.);}vec3 c=xyz2rgb(s/max(s.y,1e-30));return max(c,0.);}`;

const MATHS = `float dv(float a,float b){return b!=0.?a/b:0.;}
vec3 dv(vec3 a,vec3 b){return vec3(dv(a.x,b.x),dv(a.y,b.y),dv(a.z,b.z));}
float wr(float v,float a,float b){float r=a-b;return r!=0.?v-r*floor((v-b)/r):b;}
float pp(float a,float b){return b!=0.?abs(fract((a-b)/(b*2.))*b*2.-b):0.;}
float sm2(float a,float b,float c){if(c!=0.){float h=max(c-abs(a-b),0.)/c;return min(a,b)-h*h*h*c/6.;}return min(a,b);}
float tm(float a,float b){return b!=0.?a-b*trunc(a/b):0.;}
float pw(float a,float b){return a>=0.?pow(a,b):fract(b)==0.?(mod(abs(b),2.)>.5?-1.:1.)*pow(-a,b):0.;}
float gcd(float a,float b){int x=abs(int(a)),y=abs(int(b));for(int i=0;i<48&&y!=0;i++){int t=x%y;x=y;y=t;}return float(x);}
vec3 nz(vec3 v){float l=length(v);return l>0.?v/l:vec3(0.);}
mat3 euler(vec3 r){vec3 c=cos(r),s=sin(r);return mat3(c.y*c.z,c.y*s.z,-s.y,s.y*s.x*c.z-c.x*s.z,s.y*s.x*s.z+c.x*c.z,c.y*s.x,s.y*c.x*c.z+s.x*s.z,s.y*c.x*s.z-s.x*c.z,c.y*c.x);}
vec3 spin(vec3 v,vec3 a,float t){a=nz(a);float c=cos(t),s=sin(t);return v*c+cross(a,v)*s+a*dot(a,v)*(1.-c);}`;

const PATTERNS = `vec4 brick(vec3 p,vec4 k,vec4 z,vec4 s,out float tint){float W=s.x,H=s.y;int row=int(floor(p.y/H));float off=0.;if(s.z>.5&&z.y>.5){W*=mod(float(row),z.y)>.5?1.:z.x;}if(k.y>.5)off=mod(float(row),k.y)>.5?0.:W*k.x;
int b=int(floor((p.x+off)/W));float x=p.x+off-W*float(b),y=p.y-H*float(row);uint n=(uint(row)<<16)+(uint(b)&0xFFFFu);n=(n+1013u)&0x7fffffffu;n=(n>>13)^n;uint q=(n*(n*n*60493u+19990303u)+1376312589u)&0x7fffffffu;tint=clamp(.5*float(q)/1073741824.+k.z,0.,1.);
float m=min(min(x,y),min(W-x,H-y)),e=k.w,f;if(m>=e)f=0.;else if(z.z==0.)f=1.;else{m=1.-m/max(e,1e-6);f=m<z.z?smoothstep(0.,1.,m/z.z):1.;}return vec4(f);}
vec3 magic(vec3 p,int n,float d){p=mod(p,6.2831853);float x=sin((p.x+p.y+p.z)*5.),y=cos((-p.x+p.y-p.z)*5.),z=-cos((-p.x-p.y+p.z)*5.);if(n>0){x*=d;y*=d;z*=d;y=-cos(x-y+z);y*=d;if(n>1){x=cos(x-y-z);x*=d;if(n>2){z=sin(-x-y-z);z*=d;if(n>3){x=-cos(-x+y-z);x*=d;if(n>4){y=-sin(-x+y+z);y*=d;if(n>5){y=-cos(-x+y+z);y*=d;if(n>6){x=cos(x+y+z);x*=d;if(n>7){z=sin(x+y-z);z*=d;if(n>8){x=-cos(-x-y+z);x*=d;if(n>9){y=-sin(x-y+z);y*=d;}}}}}}}}}}if(d!=0.){d*=2.;x/=d;y/=d;z/=d;}return vec3(.5-x,.5-y,.5-z);}
vec3 gabor(vec3 p,bool deep,float fr,float an,float a2,vec3 o3){vec2 ph=vec2(0.);vec3 c=floor(p),l=p-c,D=nz(o3);float iso=1.-clamp(an,0.,1.),ac=acos(clamp(D.z,-1.,1.)),az=atan(D.y,D.x);fr=max(fr,.001);int Z=deep?1:0;
for(int z=-Z;z<=Z*ONE;z++)for(int y=-1;y<=ONE;y++)for(int x=-1;x<=ONE;x++){vec3 o=vec3(x,y,z),k=c+o;for(int i=0;i<8*ONE;i++){float s=float(i*3);vec3 q=l-o,v;float w;
if(deep){q-=h3(vec4(k,s+1.));if(dot(q,q)>=1.)continue;vec4 e=vec4(k,s);float A=ac+h1(e)*3.14159265*iso,B=az+h1(e.zxwy)*3.14159265*iso;v=vec3(sin(A)*cos(B),sin(A)*sin(B),cos(A));w=h1(vec4(k,s+2.));}
else{vec3 e=vec3(k.xy,s+1.);q-=vec3(h1(e),h1(e.zxy),0.);if(dot(q,q)>=1.)continue;float A=a2+(h1(vec3(k.xy,s))-.5)*3.14159265*iso;v=vec3(cos(A),sin(A),0.);w=h1(vec3(k.xy,s+2.));}
float d=dot(q,q),t=6.2831853*fr*dot(q,v);ph+=(w<.5?-1.:1.)*(.5+.5*cos(3.14159265*d))*exp(-3.14159265*d)*vec2(cos(t),sin(t));}}
float sc=6.*(deep?.840896:1.);return vec3(ph.y/sc*.5+.5,(atan(ph.y,ph.x)+3.14159265)/6.2831853,length(ph)/sc);}`;

const SKY = `vec3 perez(vec3 d,vec3 s,float T,int kind,float alb){float ct=max(d.z,.001),g=acos(clamp(dot(d,s),-1.,1.)),ts=acos(clamp(s.z,-1.,1.)),x=(4./9.-T/120.)*(3.14159265-2.*ts);
vec3 A=vec3(.1787*T-1.463,-.0193*T-.2592,-.0167*T-.2608),B=vec3(-.3554*T+.4275,-.0665*T+.0008,-.095*T+.0092),C=vec3(-.0227*T+5.3251,-.0004*T+.2125,-.0079*T+.2102),D=vec3(.1206*T-2.5771,-.0641*T-.8989,-.0441*T-1.6537),E=vec3(-.067*T+.3703,-.0033*T+.0452,-.0109*T+.0529);
vec3 F=(1.+A*exp(B/ct))*(1.+C*exp(D*g)+E*cos(g)*cos(g)),G=(1.+A*exp(B))*(1.+C*exp(D*ts)+E*cos(ts)*cos(ts));float t2=ts*ts,t3=t2*ts,T2=T*T;
vec3 Z=vec3((4.0453*T-4.971)*tan(x)-.2155*T+2.4192,(.00166*t3-.00375*t2+.00209*ts)*T2+(-.02903*t3+.06377*t2-.03202*ts+.00394)*T+.11693*t3-.21196*t2+.06052*ts+.25886,(.00275*t3-.0061*t2+.00317*ts)*T2+(-.04214*t3+.0897*t2-.04153*ts+.00516)*T+.15346*t3-.26756*t2+.0667*ts+.26688)*F/G;
Z.x=max(Z.x,0.)*.06;vec3 c=max(xyz2rgb(vec3(Z.y/max(Z.z,1e-4)*Z.x,Z.x,(1.-Z.y-Z.z)/max(Z.z,1e-4)*Z.x)),0.);return kind==3?c*(1.+alb*.35*(1.-ct)):c;}
vec3 air(vec3 d,vec3 s,float alt,float A,float D,float O,bool many){const float R=6360.,H=6420.;vec3 b=vec3(5.8e-3,13.5e-3,33.1e-3)*A,oz=vec3(.65e-3,1.881e-3,.085e-3)*O;float bm=3.996e-3*D;vec3 o=vec3(0.,0.,R+max(alt,.001));float q=dot(o,d),e=dot(o,o),t=-q+sqrt(max(q*q-e+H*H,0.)),gr=q*q-e+R*R;if(gr>0.&&-q-sqrt(gr)>0.)t=-q-sqrt(gr);float st=t/20.;vec3 dep=vec3(0.),S=vec3(0.),M=vec3(0.),U=vec3(0.);float mu=dot(d,s);
for(int i=0;i<20;i++){vec3 p=o+d*(float(i)+.5)*st;float h=length(p)-R;vec3 n=vec3(exp(-h/8.),exp(-h/1.2),max(0.,1.-abs(h-25.)/15.))*st;dep+=n;float k=dot(p,s),l=-k+sqrt(max(k*k-dot(p,p)+H*H,0.));vec3 z=vec3(0.);float w=l/8.;for(int j=0;j<8;j++){float y=length(p+s*(float(j)+.5)*w)-R;z+=vec3(exp(-max(y,0.)/8.),exp(-max(y,0.)/1.2),max(0.,1.-abs(y-25.)/15.))*w;}
float dark=k*k-dot(p,p)+R*R;float on=k<0.&&dark>0.?0.:1.;vec3 tr=exp(-(b*(dep.x+z.x)+bm*1.11*(dep.y+z.y)+oz*(dep.z+z.z)));S+=tr*n.x*on;M+=tr*n.y*on;U+=exp(-(b*(dep.x+z.x*.35)+bm*.5*(dep.y+z.y*.35)))*n.x;}
const float g=.76;float pr=.0596831*(1.+mu*mu),pm=.1193662*((1.-g*g)*(1.+mu*mu))/((2.+g*g)*pow(1.+g*g-2.*g*mu,1.5));vec3 c=(S*b*pr+M*bm*pm)*20.;return many?c+U*b*.0796*4.*max(s.z+.1,0.):c;}`;

/* The surface under the light. Everything a shader gives is a Sh: its own light, how much of what is behind comes through, and holes. */
const SURFACE = `struct Sh{vec3 c;vec3 t;float h;};
Sh lit(vec3 c){return Sh(c,vec3(0.),0.);}
Sh shmix(Sh a,Sh b,float k){return Sh(mix(a.c,b.c,k),mix(a.t,b.t,k),mix(a.h,b.h,k));}
float fre(float c,float e){c=abs(c);float g=e*e-1.+c*c;if(g<=0.)return 1.;g=sqrt(g);float a=(g-c)/(g+c),b=(c*(g+c)-1.)/(c*(g-c)+1.);return .5*a*a*(1.+b*b);}
float f0of(float e){float a=(e-1.)/(e+1.);return a*a;}
vec3 perp(vec3 n){return normalize(abs(n.y)<.99?cross(vec3(0.,1.,0.),n):vec3(1.,0.,0.));}
float shade(int i){return LV[i];}
vec3 room(vec3 d,float r){vec3 s=vec3(0.);if(r<.06)return world(d);vec3 a=perp(d),b=cross(d,a);float z=0.;for(int i=0;i<9;i++){float f=(float(i)+.5)/9.,q=r*r*1.3*sqrt(f),t=float(i)*2.39996;vec3 e=normalize(d+(a*cos(t)+b*sin(t))*q);float w=max(dot(e,d),0.);s+=world(e)*w;z+=w;}return s/max(z,1e-4);}
vec3 amb(vec3 n){vec3 a=perp(n),b=cross(n,a),s=world(n);for(int i=0;i<6;i++){float t=float(i)*1.0471976;s+=world(normalize(n*.6+a*cos(t)*.8+b*sin(t)*.8));}return s/7.;}
vec3 dif(vec3 n,float r){vec3 s=amb(n);float q=r*r,A=1.-.5*q/(q+.33),B=.45*q/(q+.09),v=max(dot(n,VW),0.);for(int i=0;i<LN;i++){float l=dot(n,LD[i]);if(l<=0.)continue;float o=B>0.?A+B*max(dot(normalize(LD[i]-n*l+1e-5),normalize(VW-n*v+1e-5)),0.)*sqrt(max(1.-l*l,0.))*sqrt(max(1.-v*v,0.))/max(max(l,v),.05)*min(l,v):1.;s+=LC[i]*l*o*shade(i);}return s;}
vec3 soak(vec3 n,vec3 r,float g){vec3 s=amb(n),w=clamp(r,0.,1.);for(int i=0;i<LN;i++){float l=dot(n,LD[i]);s+=LC[i]*max((l+w)/((1.+w)*(1.+w)),0.)*mix(1.,shade(i),.6);}return s*(1.+g*.15);}
float dggx(vec3 n,vec3 h,float a,float an,vec3 t){float c=max(dot(n,h),0.);if(abs(an)<.001){float a2=a*a,d=c*c*(a2-1.)+1.;return a2/(3.14159265*d*d);}float k=sqrt(1.-.9*abs(an)),x=max(a/k,.001),y=max(a*k,.001);if(an<0.){float q=x;x=y;y=q;}vec3 T=normalize(t-n*dot(n,t)+1e-6),B=cross(n,T);float p=dot(h,T)/x,q=dot(h,B)/y,d=p*p+q*q+c*c;return 1./(3.14159265*x*y*d*d);}
vec3 film(float c,float nm,float e){float s=sqrt(max(1.-(1.-c*c)/(e*e),0.));vec3 p=12.5663706*e*nm*s/vec3(650.,532.,450.);return 1.+cos(p+3.14159265)*.95;}
vec3 spec(vec3 n,float r,float an,float rot,vec3 tn,vec3 f0,vec3 f9,int di){r=clamp(r,0.,1.);float v=max(dot(n,VW),.001),a=max(r*r,.0008);vec3 t=spin(length(tn)>0.?tn:perp(n),n,rot*6.2831853),R=reflect(-VW,n);
if(abs(an)>.001){vec3 b=an>0.?cross(n,t):t;R=normalize(mix(R,reflect(-VW,normalize(cross(cross(b,VW),b)+1e-6)),abs(an)*r));}
vec4 q=r*vec4(-1.,-.0275,-.572,.022)+vec4(1.,.0425,1.04,-.04);float m=min(q.x*q.x,exp2(-9.28*v))*q.x+q.y;vec2 ab=vec2(-1.04,1.04)*m+q.zw;vec3 E=f0*ab.x+f9*ab.y;if(di==1)E*=1.+f0*(1./max(ab.x+ab.y,.2)-1.);vec3 s=room(R,r)*E;
for(int i=0;i<LN;i++){float l=dot(n,LD[i]);if(l<=0.)continue;vec3 h=normalize(LD[i]+VW);float w=clamp(a+LS[i]*.35,.0008,1.),nh=max(dot(n,h),0.),D=di==2?exp((nh*nh-1.)/(max(nh*nh,1e-4)*w*w))/(3.14159265*w*w*max(nh*nh*nh*nh,1e-4)):dggx(n,h,w,an,t),k=(r+1.)*(r+1.)/8.,G=1./((l*(1.-k)+k)*(v*(1.-k)+k)*4.);vec3 F=f0+(f9-f0)*pow(1.-max(dot(VW,h),0.),5.);s+=LC[i]*min(D*G,400.)*F*l*shade(i)*(a/w)*(a/w)*1.0+LC[i]*F*l*shade(i)*min(D*G,400.)*(1.-(a/w)*(a/w))*.6;}return s;}
vec3 velvet(vec3 n,float r,int k){float v=max(dot(n,VW),.001);vec3 s=vec3(0.);if(k==1)return dif(n,0.)*pow(1.-v,mix(5.,1.2,r))*mix(1.6,.8,r);float g=1./max(r*r,.01);for(int i=0;i<LN;i++){float l=dot(n,LD[i]);if(l<=0.)continue;float c=max(dot(n,normalize(LD[i]+VW)),0.),q=max(1.-c*c,.0001);s+=LC[i]*l*shade(i)*exp(-(c*c/q)*g*.5)*.4/max(l+v-l*v,.1);}return s+amb(n)*pow(1.-v,3.)*.3;}
vec3 through(vec3 n,float e,float r,float dis){vec3 o;vec3 es=vec3(e)*(1.+dis*vec3(-.03,0.,.045));int N=r>.01?14:1;o=vec3(0.);for(int c=0;c<3;c++){if(c>0&&dis<=0.)break;vec3 d=refract(-VW,n,1./max(es[c],1.0001));vec2 q=Q+d.xy/max(-d.z,.25)*TH*vec2(1./AS,1.);vec3 s=vec3(0.);for(int i=0;i<N;i++){float f=float(i)/float(N),t=float(i)*2.39996;s+=behind(q+vec2(cos(t)/AS,sin(t))*sqrt(f)*r*r*.22).rgb;}s/=float(N);if(dis>0.)o[c]=s[c];else o=s;}return o;}
vec3 cook(vec3 n,vec3 k,float c){vec3 n2=n*n,k2=k*k,t0=n2-k2-(1.-c*c),a=sqrt(t0*t0+4.*n2*k2),t1=a+c*c,x=sqrt(max(.5*(a+t0),0.)),t2=2.*x*c,Rs=(t1-t2)/(t1+t2),t3=c*c*a+pow(1.-c*c,2.),t4=t2*(1.-c*c);return .5*(Rs+Rs*(t3-t4)/(t3+t4));}`;

const PARTS: Part[] = [
  { gives: ['rotl', 'hu', 'hf', 'h1', 'h3', 'hin'], code: HASH }, { gives: ['sn', 'gr'], code: NOISE }, { gives: ['fbm', 'noisy'], code: FRACTAL }, { gives: ['voro', 'Vo'], code: VORONOI },
  { gives: ['lu', 'tolin', 'tosrgb', 'r2h', 'h2r', 'split', 'unite'], code: COLOUR }, { gives: ['blends'], code: BLENDS }, { gives: ['hot', 'wavelen', 'xyz2rgb'], code: LIGHTCOL },
  { gives: ['dv', 'wr', 'pp', 'sm2', 'tm', 'pw', 'gcd', 'nz', 'euler', 'spin'], code: MATHS }, { gives: ['brick', 'magic', 'gabor'], code: PATTERNS }, { gives: ['perez', 'air'], code: SKY },
];
export { SURFACE };
/** The parts that a piece of code uses, and those that they use themselves. */
export const partsFor = (code: string): string => { const on = new Set<Part>(), look = (c: string) => { for (const p of PARTS) if (!on.has(p) && p.gives.some((g) => new RegExp(`\\b${g}\\b`).test(c))) { on.add(p); look(p.code); } }; look(code); return PARTS.filter((p) => on.has(p)).map((p) => p.code).join('\n'); };
