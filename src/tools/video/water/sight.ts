import type { V3 } from '../fire/grid';
import { LINE_, type Core } from './core';

/** How often a ray can meet the surface before it is let go. */
export const MEETS = 5;
/** Where the eye is, in small cubes from the corner of the box, and what a ray may run into. */
export interface Look { org: V3; ax: V3; ay: V3; az: V3; lo: V3; hi: V3; asp: number; /** How far the points of the picture are moved, for one of several that are added up. */ jit?: [number, number]; bend: number; /** 0 no ground, 1 seen through the water only, 2 everywhere. */ seen: number; floor: boolean; sides: boolean; /** How much of the way a point of the picture is wide. */ px: number }

const SEE = `struct Look{org:vec3f,seen:f32,ax:vec3f,sides:f32,ay:vec3f,floor_:f32,az:vec3f,bend:f32,lo:vec3f,px:f32,hi:vec3f,asp:f32,w:f32,h:f32,a:f32,b:f32,line_:vec4f};\n`;
const SMALL = `fn small(c:vec3i)->i32{let q=clamp(c,vec3i(0),N*2-1);let o=q&vec3i(1);return at(q>>vec3u(1u))*8+o.x+2*o.y+4*o.z;}\n`;
/** Ways to face as one number, and back, so that both sides follow the same way. */
const SENT = `fn sent(n:vec3f)->u32{let a=n/(abs(n.x)+abs(n.y)+abs(n.z));let o=select(a.xy,(1.-abs(a.yx))*select(vec2f(-1.),vec2f(1.),a.xy>=vec2f(0.)),a.z<0.);return pack2x16unorm(o*.5+.5);}
fn got(u:u32)->vec3f{let o=unpack2x16unorm(u)*2.-1.;var n=vec3f(o,1.-abs(o.x)-abs(o.y));if(n.z<0.){n=vec3f((1.-abs(n.yx))*select(vec2f(-1.),vec2f(1.),n.xy>=vec2f(0.)),n.z);}return normalize(n);}
`;
/** Goes through the water block by block and cube by cube. Only a cube that has a piece of the surface in it is looked into. */
const WALK = `${SMALL}${SENT}fn far_(c:vec3i)->f32{let y=FINE[small(c)];return select(unpack2x16float(y).x,1.,y==0u);}
${LINE_}fn grid(p:vec3f)->f32{let q=p-.5;let i0=floor(q);let t=q-i0;let c=vec3i(i0);let e=vec2i(0,1);let a=mix(vec4f(far_(c),far_(c+e.xyx),far_(c+e.xxy),far_(c+e.xyy)),vec4f(far_(c+e.yxx),far_(c+e.yyx),far_(c+e.yxy),far_(c+e.yyy)),t.x);let b=mix(a.xz,a.yw,t.y);return mix(b.x,b.y,t.z);}
/** The surface of the cubes and that of a thin stream, whichever is closer. */
fn soft(p:vec3f)->f32{let g=grid(p);if(L.line_.z<=0.){return g;}let d=p.xz-L.line_.xy;let m=L.line_.z+2.;if(dot(d,d)>m*m){return g;}return min(g,line(p));}
fn face(p:vec3f)->vec3f{if(L.line_.z>0.){let d=p.xz-L.line_.xy;let m=L.line_.z+2.;if(dot(d,d)<m*m){let l=line(p);if(l<grid(p)+.05){let e=vec2f(.25,0.);return normalize(vec3f(line(p+e.xyy)-line(p-e.xyy),clamp((line(p+vec3f(0.,1.1,0.))-line(p-vec3f(0.,1.1,0.)))*.227,-1.5,1.5),line(p+e.yyx)-line(p-e.yyx))+vec3f(1e-6,0.,0.));}}}let q=p-.5;let i0=floor(q);let t=q-i0;let c=vec3i(i0);var s=vec3f(0.);for(var j=0;j<8;j++){let o=vec3i(j&1,(j>>1u)&1,j>>2u);let y=NORM[small(c+o)];if(y!=0u){let w=mix(1.-t,t,vec3f(o));s+=got(y)*(w.x*w.y*w.z);}}return normalize(s+vec3f(0.,1e-5,0.));}
struct Met{w:f32,kind:u32,near:f32};
fn walk(p0:vec3f,d:vec3f,inside:bool,end:f32,wide:f32,way:f32)->Met{let by=1./(d+vec3f(d==vec3f(0.))*1e-6);let up=vec3f(d>=vec3f(0.));var t=0.;var near=1e3;var last=-1;var m=vec4u(0u);
  // Where the ray passes a thin stream it goes in small steps, for that is thinner than the cubes.
  var ta=1e9;var tb=-1.;if(L.line_.z>0.){let o=p0.xz-L.line_.xy;let a=max(dot(d.xz,d.xz),1e-6);let b=dot(o,d.xz);let q=b*b-a*(dot(o,o)-L.line_.z*L.line_.z);if(q>0.){let s=sqrt(q);ta=max(0.,(-b-s)/a);tb=min(end,(-b+s)/a);if(d.y*1.>0.){ta=max(ta,(L.line_.w-1.-p0.y)/d.y);}else if(d.y<0.){tb=min(tb,(L.line_.w-1.-p0.y)/d.y);}if(tb<=ta){ta=1e9;}}}
  for(var n=0;n<190;n++){if(t>=end){break;}
    if(t>=ta&&t<tb){var a=soft(p0+d*t);if((a<0.)!=inside){if(t>.2){return Met(t,4u,near);}a=select(1e-3,-1e-3,inside);}let to=min(t+clamp(abs(a)*.7,.22,2.5),tb+.01);let e=soft(p0+d*to);if(!inside){near=min(near,max(e,0.)/(wide*(way+to+1.)));}
      if((e<0.)!=inside){var x=t;var y=to;var fx=a;var fy=e;for(var i=0;i<4;i++){let g=x+(y-x)*clamp(fx/(fx-fy),.08,.92);let f=soft(p0+d*g);if((f<0.)==inside){x=g;fx=f;}else{y=g;fy=f;}}return Met(mix(x,y,clamp(fx/(fx-fy),0.,1.)),4u,near);}t=to;continue;}
    let end_=select(end,min(end,ta),t<ta);let p=p0+d*(t+2e-3);let c=clamp(vec3i(floor(p*.5)),vec3i(0),N-1);let q=c>>vec3u(2u);let b=q.x+B.x*(q.y+B.y*q.z);if(b!=last){last=b;m=MASK[b];}
    let whole=(m.x|m.y)==0u&&((inside&&(m.z&m.w)==0xffffffffu)||(!inside&&(m.z|m.w)==0u));if(whole){let z=((vec3f(q)+up)*8.-p0)*by;t=min(max(min(z.x,min(z.y,z.z)),t)+2e-3,max(end_,t+2e-3));continue;}
    let l=c&vec3i(3);let k=u32(l.x+4*l.y+16*l.z);let bit=1u<<(k&31u);let some=(select(m.x,m.y,k>31u)&bit)!=0u;let wet=(select(m.z,m.w,k>31u)&bit)!=0u;let z=((vec3f(c)+up)*2.-p0)*by;let out=min(max(min(z.x,min(z.y,z.z)),t)+2e-3,max(end_,t+2e-3));
    if(!some){if(wet!=inside){return Met(t,2u,near);}t=out;continue;}
    var a=soft(p0+d*t);if((a<0.)!=inside){if(t>.2){return Met(t,4u,near);}a=select(1e-3,-1e-3,inside);}let stop=min(out,end_);
    for(var j=0;j<6&&t<stop;j++){let to=min(t+.75,stop);let e=soft(p0+d*to);if(!inside){near=min(near,max(e,0.)/(wide*(way+to+1.)));}if((e<0.)!=inside){var x=t;var y=to;var fx=a;var fy=e;for(var i=0;i<2;i++){let g=x+(y-x)*clamp(fx/(fx-fy),.08,.92);let f=soft(p0+d*g);if((f<0.)==inside){x=g;fx=f;}else{y=g;fy=f;}}return Met(mix(x,y,clamp(fx/(fx-fy),0.,1.)),4u,near);}t=to;a=e;}}
  return Met(end,3u,near);}
fn told(m:Met,n:u32)->vec2u{return vec2u(min(u32(m.w*128.+.5),65535u)|(m.kind<<16u)|(u32(clamp(m.near,0.,1.)*255.+.5)<<24u),n);}\n`;

/** What the eye meets in water that WebGPU works out: for each point of the picture where its ray meets the surface, how often, and which way the surface faces there. Shading it is left to whoever draws, with nothing but these numbers.
 *  It takes the place of handing over the whole box, which on a phone costs more than the water itself. */
export class Sight {
  private at: [number, number] = [0, 0]; private meets?: GPUBuffer; private screen?: { pipe: GPURenderPipeline; group: GPUBindGroup }; private wide = 0; private view: GPUBuffer; private groups?: { pipe: GPUComputePipeline; group: GPUBindGroup }[]; /** How wide and high the numbers are as a picture. */ size: [number, number] = [0, 0];
  constructor(private core: Core) {
    const { d } = core; core.more((kit, IN, BLOCK) => {
      kit.store('FINE', core.room * 8, 'u32', 4); kit.store('MASK', core.room / 64, 'vec4u', 16); kit.store('NORM', core.room * 8, 'u32', 4);
      /** The surface with its smallest bumps taken out. Where only a few particles say where it is it stays as sharp as it was. */
      for (const [name, from, to] of [['even_', 'Y', 'FINE'], ['evenb', 'FINE', 'Y']]) kit.kernelAs(name, `// writes ${to}\n${SMALL}fn main(${IN}){${BLOCK}for(var j=0;j<8;j++){let o=c*2+vec3i(j&1,(j>>1u)&1,j>>2u);let y0=${from}[k*8+j];let own=select(unpack2x16float(y0),vec2f(1.,0.),y0==0u);var s=vec2f(0.);{for(var i=0;i<27;i++){let e=vec3i(i%3,(i/3)%3,i/9)-1;let v=vec3f(2-abs(e));let y=${from}[small(o+e*2)];s+=select(unpack2x16float(y),vec2f(1.,0.),y==0u)*(v.x*v.y*v.z);}s/=64.;}${to}[k*8+j]=pack2x16float(vec2f(own.x+clamp((s.x-own.x)*max(.6,smoothstep(.25,1.1,s.y)),-.34,.34),own.y));}}`);
      /** Which way it faces, once for each small cube close to it. */
      kit.kernelAs('faces', `// writes NORM\n${SMALL}${SENT}fn d_(c:vec3i)->f32{let y=FINE[small(c)];return select(unpack2x16float(y).x,1.,y==0u);}fn main(${IN}){${BLOCK}for(var j=0;j<8;j++){let y=FINE[k*8+j];var n=0u;if(y!=0u&&abs(unpack2x16float(y).x)<.999){let o=c*2+vec3i(j&1,(j>>1u)&1,j>>2u);let e=vec2i(1,0);let g=vec3f(d_(o+e.xyy)-d_(o-e.xyy),d_(o+e.yxy)-d_(o-e.yxy),d_(o+e.yyx)-d_(o-e.yyx));let l=length(g);if(l>1e-4){n=max(1u,sent(g/l));}}NORM[k*8+j]=n;}}`);
      kit.kernelAs('marks', `// writes MASK\n${SMALL}var<workgroup> w:array<atomic<u32>,4>;fn main(${IN}){let id=wg.y*4096u+wg.x;let off=id>=META[1];if(!off){let first=i32(LIST[id])*64;let k=first+i32(li);let c=cellOf(k,B);var wet=true;var dry=true;for(var j=0;j<64&&(wet||dry);j++){let y=FINE[small(c*2+vec3i(j&3,(j>>2u)&3,j>>4u)-1)];if(y==0u||unpack2x16float(y).x>=0.){wet=false;}else{dry=false;}}
  let bit=1u<<(li&31u);let half=li>>5u;if(!wet&&!dry){atomicOr(&w[half],bit);}else if(wet){atomicOr(&w[2u+half],bit);}}workgroupBarrier();if(li==0u&&!off){MASK[LIST[id]]=vec4u(atomicLoad(&w[0]),atomicLoad(&w[1]),atomicLoad(&w[2]),atomicLoad(&w[3]));}}`);
    });
    this.view = d.createBuffer({ size: 144, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });
  }
  /** Gets ready for a picture of this size. */
  private fit(w: number, h: number) {
    if (this.at[0] === w && this.at[1] === h) return; this.at = [w, h]; const { d } = this.core, [x, , z] = this.core.n.map((q) => q * 2); this.meets?.destroy(); const all = w * h * MEETS + x * z; this.meets = d.createBuffer({ size: all * 8, usage: GPUBufferUsage.STORAGE }); this.wide = Math.max(w, x); this.size = [this.wide * 2, h * MEETS + z];
    const head = `${this.core.head}${SEE}@group(0) @binding(0) var<uniform> L:Look;@group(0) @binding(1) var<storage,read> FINE:array<u32>;@group(0) @binding(2) var<storage,read> MASK:array<vec4u>;@group(0) @binding(4) var<storage,read> NORM:array<u32>;@group(0) @binding(5) var<storage,read> LINE:array<vec4f>;@group(0) @binding(3) var<storage,read_write> MEET:array<vec2u>;\n${WALK}`;
    const make = (code: string) => { const module = d.createShaderModule({ code: head + code }), pipe = d.createComputePipeline({ layout: 'auto', compute: { module, entryPoint: 'main' } }); return { pipe, group: d.createBindGroup({ layout: pipe.getBindGroupLayout(0), entries: [this.view, this.core.buffer('FINE'), this.core.buffer('MASK'), this.meets!, this.core.buffer('NORM'), this.core.buffer('LINE')].map((buffer, binding) => ({ binding, resource: { buffer } })) }) }; };
    this.groups = [make(`@compute @workgroup_size(8,8) fn main(@builtin(global_invocation_id) g:vec3u){let W=u32(L.w);let H=u32(L.h);if(g.x>=W||g.y>=H){return;}let me=g.y*W+g.x;for(var i=0u;i<${MEETS}u;i++){MEET[me+i*W*H]=vec2u(0u);}
  let s=(((vec2f(g.xy)+.5)/vec2f(L.w,L.h)+vec2f(L.a,L.b))*2.-1.)*vec2f(L.asp,1.);var d=normalize(L.az+L.ax*s.x+L.ay*s.y);let v=1./(d+vec3f(d==vec3f(0.))*1e-6);let a=(L.lo-L.org)*v;let b=(L.hi-L.org)*v;let mn=min(a,b);let mx=max(a,b);let t0=max(max(mn.x,max(mn.y,mn.z)),0.);let t1=min(mx.x,min(mx.y,mx.z));if(t1<=t0){return;}
  var p=L.org+d*t0;let wall=select(vec3f(0.),-sign(d)*step(vec3f(t0-1e-4),mn),t0>0.);var way=t0;var inside=false;var turns=0;
  for(var i=0u;i<${MEETS}u;i++){let by=d+vec3f(d==vec3f(0.))*1e-6;let e=((step(vec3f(0.),d)*(L.hi-L.lo)+L.lo)-p)/by;let out=max(min(e.x,min(e.y,e.z)),0.);let m=walk(p,d,inside,out,L.px,way);var n=vec3f(0.,1.,0.);var edge=false;
    if(m.kind==3u){MEET[me+i*W*H]=told(m,0u);let low=L.seen>.5&&e.y<=out+1e-4&&d.y<0.&&(inside||L.seen>1.5)&&L.floor_>.5;n=sign(d)*step(e,vec3f(out+1e-4));if(low||!inside||(L.sides>.5&&L.seen>.5&&abs(n.y)<.5)){return;}p+=d*out;edge=true;}
    else{p+=d*m.w;way+=m.w;edge=m.kind==2u&&!inside;if(edge&&dot(wall,wall)>0.){n=normalize(wall);}else{n=face(p);}let u=sent(n);n=got(u);MEET[me+i*W*H]=told(m,u);}
    var f=select(n,-n,inside);if(dot(f,d)>-.02){f=normalize(f-d*(dot(f,d)+.02));}
    if(!inside){d=refract(d,f,1./L.bend);inside=true;}else{let r=refract(d,f,L.bend);turns++;if(dot(r,r)<.01){d=reflect(d,f);if(turns>4){return;}}else{d=r;inside=false;if(edge){return;}}}p+=d*.12;way+=.12;}}`),
      /** Seen from above: how high the water stands in each column, for the light that it gathers on the floor. */
      make(`@compute @workgroup_size(8,8) fn main(@builtin(global_invocation_id) g:vec3u){let M=vec3u(N*2);if(g.x>=M.x||g.y>=M.z){return;}let me=u32(L.w*L.h)*${MEETS}u+g.y*M.x+g.x;let p=vec3f(f32(g.x)+.5,f32(M.y)-2.5,f32(g.y)+.5);let d=normalize(vec3f(1e-4,-1.,1e-4));var m=walk(p,d,false,p.y-2.,1.,0.);if(m.kind==3u){MEET[me]=vec2u(0u);return;}let y=p.y-m.w;m.w=y;MEET[me]=told(m,sent(face(vec3f(p.x,y,p.z))));}`)];
    const module = d.createShaderModule({ code: `@group(0) @binding(0) var<storage,read> MEET:array<vec2u>;@vertex fn vs(@builtin(vertex_index) i:u32)->@builtin(position) vec4f{return vec4f(f32(i&1u)*4.-1.,f32(i>>1u)*4.-1.,0.,1.);}
@fragment fn fs(@builtin(position) at:vec4f)->@location(0) vec4f{let f=vec2u(at.xy);let x=f.x>>1u;var i=0u;if(f.y<${h * MEETS}u){if(x>=${w}u){return vec4f(0.);}i=f.y*${w}u+x;}else{if(x>=${x}u){return vec4f(0.);}i=${w * h * MEETS}u+(f.y-${h * MEETS}u)*${x}u+x;}let m=MEET[i];return unpack4x8unorm(select(m.x,m.y,(f.x&1u)==1u));}` });
    const pipe = d.createRenderPipeline({ layout: 'auto', vertex: { module, entryPoint: 'vs' }, fragment: { module, entryPoint: 'fs', targets: [{ format: 'rgba8unorm' }] } }); this.screen = { pipe, group: d.createBindGroup({ layout: pipe.getBindGroupLayout(0), entries: [{ binding: 0, resource: { buffer: this.meets } }] }) };
  }
  /** Follows a ray for each point of a picture of `w` times `h` points, and draws what they met into a canvas of `size`, two points for each time: how far on, what it was and how close it passed, then the way the surface faces. Rows go from the bottom up. */
  take(w: number, h: number, k: Look, fresh: boolean, /** How often the surface is smoothed. Odd. */ laps: number, to: (size: [number, number]) => { getCurrentTexture(): GPUTexture }) {
    this.fit(w, h); const { core, view, groups, screen } = this, { d } = core; d.queue.writeBuffer(view, 0, new Float32Array([...k.org, k.seen, ...k.ax, k.sides ? 1 : 0, ...k.ay, k.floor ? 1 : 0, ...k.az, k.bend, ...k.lo, k.px, ...k.hi, k.asp, w, h, ...(k.jit ?? [0, 0]), ...(core.line && core.line.r > 0 ? [core.line.x, core.line.z, core.line.r, core.line.low] : [0, 0, 0, 0])]));
    if (fresh) core.sees([...Array.from({ length: laps }, (_, i) => (i % 2 ? 'evenb' : 'even_')), 'faces', 'marks'], 'MASK'); const e = d.createCommandEncoder(), p = e.beginComputePass(), [x, , z] = core.n; groups!.forEach((q, i) => { p.setPipeline(q.pipe); p.setBindGroup(0, q.group); if (i) p.dispatchWorkgroups(Math.ceil(x / 4), Math.ceil(z / 4)); else p.dispatchWorkgroups(Math.ceil(w / 8), Math.ceil(h / 8)); }); p.end();
    const r = e.beginRenderPass({ colorAttachments: [{ view: to(this.size).getCurrentTexture().createView(), loadOp: 'clear', storeOp: 'store' }] }); r.setPipeline(screen!.pipe); r.setBindGroup(0, screen!.group); r.draw(3); r.end(); d.queue.submit([e.finish()]);
  }
  drop() { this.meets?.destroy(); this.view.destroy(); }
}
