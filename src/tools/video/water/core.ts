import type { Shot } from '../fire/fires';
import type { Grid, V3 } from '../fire/grid';
import { turned } from '../fire/look';
import { FORCE_KINDS, SHAPE_KINDS, type Force, type Shape } from '../fire/solver';
import { Kit, type Kernel } from './gpu';
import { LINES, Stream, type Join } from './thread';
import { EACH, cubesOf, longOf, roomOf, type Pool, type Source, type Tank } from './solver';
import type { Moment } from '../keep/shelf';

/** The finer water. It solves the same task as `Water` in solver.ts, but in WebGPU, where a particle can write into the grid by itself. That makes three things possible:
 *  - Particles lie in memory next to those they meet, because they are sorted into blocks of four cubes each way in every step.
 *  - There are only particles close to the surface. What is deep under water is left to the grid (narrow band, Ferstl and others, 2016), and particles come and go at its edge.
 *  - Only blocks with water in them, and those around, are worked on at all. A thin stream in a high box costs next to nothing.
 *  Each particle also knows how the flow turns and stretches around it (APIC, Jiang and others, 2015) and keeps its own speed as well (as in Fei and others, 2021), so there is less noise and swirls stay.
 *
 *  Metres and seconds outside, cubes and seconds inside, with one row of cubes around the box as its walls: the floor is at y = 1. */
/** A picture that water is made of is kept with so many points each way. */
const PICTURE = 512;
const ROWS = 6, SRC = 10, SOURCES = 4, WAVES = 2, BLOCKS = 4, DRAINS = 2, FORCES = 6;
/** Whole numbers stand for speeds and shares while particles add them up. */
const SPEED = 4096, SHARE = 262144;
const BLOCKED = 'let id=wg.y*4096u+wg.x;if(id>=META[1]){return;}let first=i32(LIST[id])*64;let k=first+i32(li);let c=cellOf(k,B);';
/** How many drops can leave a stream in one step. */
const JOINS = 8191;
/** Room for bubbles. When there are more, the oldest make way. */
export const BUBBLES = 8192;

/** How far a place, in small cubes, is from a stream that is a thread. */
export const LINE_ = `fn line(p:vec3f)->f32{let y=p.y*${LINES}./f32(N.y*2)-.5;let i=clamp(i32(floor(y)),0,${LINES - 2});let t=clamp(y-f32(i),0.,1.);let a=LINE[i*2];let b=LINE[i*2+2];if(max(a.x,b.x)<=0.){return 9.;}var m=mix(a,b,t);if(a.x<=0.){m=vec4f(m.x,b.yzw);}else if(b.x<=0.){m=vec4f(m.x,a.yzw);}let e=mix(LINE[i*2+1],LINE[i*2+3],t);let d=p.xz-m.yz;let q=max(dot(d,d),1e-6);return sqrt(q)-m.x*(1.+e.x*(d.x*d.x-d.y*d.y)/q+e.y*2.*d.x*d.y/q);}\n`;
const PARAMS = `struct Params{G:vec3f,DT:f32,LO:vec3f,H:f32,HI:vec3f,TI:f32,SZ:vec3f,SEED:i32,LIVELY:f32,DRAG:f32,PULL:f32,CROWD:f32,REST:f32,WETS:f32,STILL:f32,AIRY:f32,BORN:u32,SON:i32,WAN:i32,FON:i32,DRN:i32,BLN:i32,SOFTER:f32,SPREAD:f32,THICK:f32,PUSHED:f32,KEPT:f32,CALM:f32,BACK:f32,SPARE0:f32,SPARE1:f32,SPARE2:f32,SO:array<vec4f,${SOURCES * SRC}>,WA:array<vec4f,${WAVES * (ROWS + 1)}>,FO:array<vec4f,${FORCES * 3}>,DR:array<vec4f,${DRAINS * ROWS}>,BL:array<vec4f,${BLOCKS * (ROWS + 2)}>};
struct Bub{x:vec3f,r:f32,v:vec3f,age:f32};
struct Drop{x:vec3f,air:f32,v:vec3f,age:f32,c:vec4u};
fn hash(p:vec3u)->u32{var v=p*1664525u+1013904223u;v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;v^=v>>vec3u(16u);v.x+=v.y*v.z;return v.x^(v.x>>16u);}
fn h13(c:vec3i,s:i32)->f32{return f32(hash(vec3u(c+4096)+u32(s)*7919u)&0xffffffu)/16777215.;}
fn noise(p:vec3f,s:i32)->f32{let i=floor(p);var f=p-i;f=f*f*f*(f*(f*6.-15.)+10.);let c=vec3i(i);let e=vec2i(0,1);let a=mix(vec4f(h13(c,s),h13(c+e.xyx,s),h13(c+e.xxy,s),h13(c+e.xyy,s)),vec4f(h13(c+e.yxx,s),h13(c+e.yyx,s),h13(c+e.yxy,s),h13(c+e.yyy,s)),f.x);let b=mix(a.xz,a.yw,f.y);return mix(b.x,b.y,f.z)*2.-1.;}
`;
/** How far a place is from the outside of a shape, in metres. Below 0 it is inside. */
const BODY = (list: string, name: string) => `fn ${name}(o:i32,x:vec3f)->f32{let s0=Q.${list}[o];let d=x-Q.${list}[o+1].xyz;let q=vec3f(dot(d,Q.${list}[o+2].xyz),dot(d,Q.${list}[o+3].xyz),dot(d,Q.${list}[o+4].xyz));let r=max(Q.${list}[o+5].xyz,vec3f(1e-4));let k=i32(s0.x);let m=min(r.x,min(r.y,r.z));let w=min(r.x,r.z);var e=0.;
  if(k==0){let a=q/r;let l=length(a);e=select(l*(l-1.)/max(length(a/r),1e-6),-m,l<1e-3);}else if(k==3){e=length(vec2f((length(q.xz/r.xz)-1.)*w,q.y))-r.y;}
  else if(k==2||k==4){let t=select(1.,clamp(.5-q.y/(2.*r.y),0.,1.),k==4);let c=select(1.,2.*r.y/length(vec2f(w,2.*r.y)),k==4);let a=vec2f((length(q.xz/r.xz)-t)*w*c,abs(q.y)-r.y);e=length(max(a,vec2f(0.)))+min(max(a.x,a.y),0.);}
  else{let a=abs(q)-r;e=length(max(a,vec3f(0.)))+min(max(a.x,max(a.y,a.z)),0.);}return e;}\n`;
/** What goes on in a pipe before water leaves it. `c` is how far a place is from the middle of the pipe. Two things, and both leave as much water going each way across the pipe, and hold still at its wall, so a stream comes out smooth and roughens on its way down:
 *  the pair of vortices that every bend puts into a pipe (Dean, 1928), which sway a few times in the time that water takes to pass ten widths (swirl switching, Tunstall and Harvey, 1968), and turbulence, made as the turn of a field so that nothing is squeezed. */
const SWIRL = `fn field(p:vec3f,c:vec3f,go:vec3f,r:f32,a:vec3f)->vec3f{let l=c-a*dot(c,a);let k=max(0.,1.-dot(l,l)/(r*r));let q=(p-go*Q.TI)/r;return k*(vec3f(noise(q*1.3,61),noise(q*1.3,62),noise(q*1.3,63))+.4*vec3f(noise(q*2.6,64),noise(q*2.6,65),noise(q*2.6,66)));}
fn swirl(p:vec3f,go:vec3f,r0:f32,m:f32,c:vec3f)->vec3f{let r=max(r0,1.);let fast=length(go);if(fast<1e-4){return vec3f(0.);}let a=go/fast;/* In a stream only a few cubes wide swirls would be all there is. */let much=fast*m*smoothstep(.8,3.2,r);if(much<=0.){return vec3f(0.);}
  let e=vec2f(.12*r,0.);let x=field(p+e.xyy,c+e.xyy,go,r,a)-field(p-e.xyy,c-e.xyy,go,r,a);let y=field(p+e.yxy,c+e.yxy,go,r,a)-field(p-e.yxy,c-e.yxy,go,r,a);let z=field(p+e.yyx,c+e.yyx,go,r,a)-field(p-e.yyx,c-e.yyx,go,r,a);let turn=vec3f(y.z-z.y,z.x-x.z,x.y-y.x)*(r/(2.*e.x));
  let n=normalize(cross(a,select(vec3f(0.,0.,1.),vec3f(1.,0.,0.),abs(a.z)>.7)));let o=cross(a,n);let l=(c-a*dot(c,a))/r;let t=.9*noise(vec3f((Q.TI-dot(c,a)/fast)*.12*fast/r,.5,.5),67);let e1=n*cos(t)+o*sin(t);let e2=cross(a,e1);let gx=dot(l,e1);let gy=dot(l,e2);let k=max(0.,1.-dot(l,l));
  return much*(.15*turn+.25*(e1*(k*k-4.*gy*gy*k)+e2*(4.*gx*gy*k)));}\n`;
/** How fast the nearest solid thing moves at a place, in cubes a second. */
const SOLID = `${BODY('BL', 'block')}fn goes(p:vec3f)->vec3f{let x=world(p);var r=1e3;var v=vec3f(0.);for(var i=0;i<Q.BLN;i++){let o=i*${ROWS + 2};let d=block(o,x);if(d<r){r=d;v=Q.BL[o+${ROWS}].xyz+cross(Q.BL[o+${ROWS + 1}].xyz,x-Q.BL[o+1].xyz)/Q.H;}}return v;}\n`;
const WORLD = 'fn world(p:vec3f)->vec3f{return (p-1.)*Q.H-vec3f(Q.SZ.x*.5,0.,Q.SZ.z*.5);}\n';

type Go = (q: Kernel, x: number, y?: number, z?: number) => void; type By = (q: Kernel, at: number) => void;
interface Level { /** Blocks each way. */ b: V3; /** Where its numbers begin. */ from: number; blocks: number }
export class Core {
  readonly h: number; readonly size: V3; /** Cubes with the walls. */ readonly n: V3; /** And with what is needed to fill up blocks. */ readonly b: V3; readonly cap: number; private kit: Kit; private levels: Level[] = []; private k: Record<string, Kernel> = {}; private twice: Record<string, [Kernel, Kernel]> = {}; private turn = 0; private params: GPUBuffer; private asks: GPUBindGroup; private args: GPUBuffer; private meta: GPUBuffer; private drops: [GPUBuffer, GPUBuffer]; private cells: number; private whole: number; private owed: number[] = []; private born = 0; steps = 0; time = 0; private solid = ''; /** When the surface was last worked out. */ private shown = -9; /** Whether the drops lie in order. */ private sorted = false;
  constructor(readonly d: GPUDevice, readonly tank: Tank) {
    const m = cubesOf(tank), n = (this.n = m.map((x) => x + 2) as V3); this.h = Math.max(...tank.size) / tank.detail; this.size = m.map((x) => x * this.h) as V3; this.b = n.map((x) => Math.ceil(x / 4)) as V3; this.cells = this.b[0] * this.b[1] * this.b[2] * 64; let from = 0;
    for (let b = this.b; ; b = b.map((x) => Math.ceil(x / 2)) as V3) { const blocks = b[0] * b[1] * b[2]; this.levels.push({ b, from, blocks }); from += blocks * 64; if (Math.max(...b) <= 1) break; } this.whole = from; const { cells, whole } = this, blocks = this.levels[0].blocks;
    const binding = d.limits.maxStorageBufferBindingSize, room = m[0] * m[1] * m[2]; this.cap = Math.floor(Math.min(tank.most, room * EACH * 1.1 + 65536, binding / 48));
    const sums = Math.ceil(blocks / 256) + 1, v = (b: V3) => `vec3i(${b})`, head = `${PARAMS}const N=vec3i(${n});const B=${v(this.b)};const CELLS=${cells};const NB=${blocks};const CAP=${this.cap}u;const DC=${v(this.levels[1]?.b ?? this.b)};const DN=${(this.levels[1] ?? this.levels[0]).blocks * 64};
fn of_(c:vec3i,b:vec3i)->i32{let q=c>>vec3u(2u);let l=c&vec3i(3);return (q.x+b.x*(q.y+b.y*q.z))*64+l.x+4*l.y+16*l.z;}fn at(c:vec3i)->i32{return of_(clamp(c,vec3i(0),N-1),B);}
fn cellOf(k:i32,b:vec3i)->vec3i{let q=k>>6u;let l=k&63;return vec3i(q%b.x,(q/b.x)%b.y,q/(b.x*b.y))*4+vec3i(l&3,(l>>2u)&3,l>>4u);}
fn rim(c:vec3i)->bool{return any(c<=vec3i(0))||any(c>=N-1);}`;
    this.head = head; const kit = (this.kit = new Kit(d, head)); this.params = d.createBuffer({ size: 4096, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST }); this.asks = d.createBindGroup({ layout: kit.second, entries: [{ binding: 0, resource: { buffer: this.params } }] });
    this.drops = [kit.store('PA', this.cap, 'Drop', 48), kit.store('PB', this.cap, 'Drop', 48)];
    // Three sets of speeds: after the particles have told theirs, while the grid works on them, and the last ones. `V` only makes room where drops crowd. How open the sides are and how far a solid is. What a cube hangs on to, on all levels.
    kit.store('U', cells * 3, 'vec4f', 16); kit.store('V', cells, 'vec4f', 16); kit.store('W', cells, 'vec4f', 16); kit.store('K', whole, 'vec4f', 16);
    // Pressure and what still flows out, on all levels.
    kit.store('Z', whole, 'f32', 4); kit.store('X', whole, 'f32', 4); kit.store('R', whole, 'f32', 4);
    // How full, how many, their air, a place to work, how full when smoothed, how strongly the surface is bent, the last pressure. How deep under water, four times over.
    kit.store('F', cells * 7, 'f32', 4); kit.store('D', (this.levels[1] ?? this.levels[0]).blocks * 64 * 4, 'f32', 4);
    kit.also('SUM', kit.store('SUMS', cells * 8, 'i32', 4), 'atomic<i32>'); const lot = kit.store('OFF', blocks + 1, 'u32', 4); kit.also('COUNT', lot, 'atomic<u32>'); kit.store('OVER', sums, 'u32', 4); kit.store('ON', blocks * 3, 'u32', 4); kit.store('LIST', blocks, 'u32', 4);
    // The surface, on cubes half as wide: how far it is, and how many particles say so. And which particles are in which cube.
    kit.store('Y', cells * 8, 'u32', 4); kit.store('IDX', this.cap, 'u32', 4);
    this.meta = kit.store('META', 8, 'u32', 4); kit.also('METAS', this.meta, 'atomic<u32>'); kit.store('BUB', BUBBLES, 'Bub', 32); kit.store('PIC', PICTURE ** 2 / 4, 'u32', 4); kit.store('BUBN', 4, 'atomic<u32>', 4); kit.store('LINE', LINES * 2, 'vec4f', 16); kit.store('NEW', JOINS + 1, 'Drop', 48); this.args = kit.store('ARGS', 16, 'u32', 4, GPUBufferUsage.INDIRECT);
    this.build(); this.reset();
  }
  get bytes() { return this.kit.bytes; } get said() { return this.kit.said; }
  reset() { const e = this.d.createCommandEncoder(); for (const k of ['U', 'V', 'K', 'X', 'R', 'F', 'D', 'SUMS', 'ON', 'META', 'BUB']) e.clearBuffer(this.buffer(k)); this.d.queue.submit([e.finish()]); this.owed = []; this.born = 0; this.steps = 0; this.time = 0; this.turn = 0; this.stood.clear(); this.solid = ''; this.sorted = false; this.thread?.reset(); this.thread = undefined; this.redraw = undefined; this.joined = 0; this.shown = -9; this.heard = undefined; this.era++; }
  /** Where all water is and how it moves, for going on from here later. How many drops there are is only heard a few steps later, so there is some room to spare. */
  save(most: number): Moment | undefined {
    const { heard, cells, d } = this; if (!heard || heard.at < this.steps - 12) return undefined; const many = Math.min(this.cap, Math.ceil((heard.drops + this.came - heard.came) * 1.05) + 8192), blocks = this.levels[0].blocks, small = (this.levels[1] ?? this.levels[0]).blocks * 64;
    /* The last speeds and pressures, what is deep, and which blocks matter. Everything else is made anew in each step. */ const l: [string, number, number][] = [['U', cells * 32, cells * 16], ['X', 0, cells * 4], ['F', cells * 24, cells * 4], ['D', 0, small * 16], ['META', 0, 32], ['BUB', 0, BUBBLES * 32], ['LIST', 0, blocks * 4], ['ON', 0, blocks * 12], ['ARGS', 0, 64]], bytes = l.reduce((a, x) => a + x[2], many * 48); if (bytes > most) return undefined;
    const b = d.createBuffer({ size: bytes, usage: GPUBufferUsage.COPY_SRC | GPUBufferUsage.COPY_DST }), all = (back: boolean) => { const e = d.createCommandEncoder(); let at = 0; for (const [of, from, size] of [[this.now, 0, many * 48] as const, ...l.map(([n, from, size]) => [this.buffer(n), from, size] as const)]) { if (back) e.copyBufferToBuffer(b, at, of, from, size); else e.copyBufferToBuffer(of, from, b, at, size); at += size; } d.queue.submit([e.finish()]); }; all(false);
    const { born, steps, time, came, joined, deep, band, air } = this, owed = [...this.owed], stood = new Map(this.stood), thread = this.thread?.copy(); return { bytes, load: () => { this.reset(); all(true); Object.assign(this, { born, steps, time, came, joined, deep, band, air, owed: [...owed], stood: new Map(stood), thread: thread?.copy(), heard: { ...heard, at: steps } }); }, drop: () => b.destroy() };
  }
  drop() { this.era++; this.kit.drop(); this.params.destroy(); this.ears.forEach((x) => x.b.destroy()); }
  buffer(name: string) { return (this.kit as unknown as { stores: Map<string, { b: GPUBuffer }> }).stores.get(name)!.b; }
  /** The particles as they are now. */ get now() { return this.drops[this.turn]; }

  private build() {
    const kit = this.kit, both = (name: string, code: string, size?: string) => { this.twice[name] = [kit.kernel(code, size, { P: 'PA', O: 'PB' }), kit.kernel(code, size, { P: 'PB', O: 'PA' })]; }, one = (name: string, code: string, size?: string) => { this.k[name] = kit.kernel(code, size); };
    const BLOCK = BLOCKED, IN = '@builtin(workgroup_id) wg:vec3u,@builtin(local_invocation_index) li:u32', GO = 'fn at1(c:vec3i)->i32{return of_(clamp(c>>vec3u(1u),vec3i(0),DC*4-1),DC);}\n', EACH_ = '@builtin(global_invocation_id) g:vec3u';
    const DROP_ = 'let i=g.y*262144u+g.x;if(i>=META[0]){return;}', FLOW = (set: string) => `fn side${set}(p:vec3f,a:i32)->f32{let i=floor(p-.5);let f=p-.5-i;let c=vec3i(i);var s=0.;for(var j=0;j<8;j++){let o=vec3i(j&1,(j>>1u)&1,j>>2u);let w=mix(1.-f,f,vec3f(o));s+=w.x*w.y*w.z*U[at(c+o)+CELLS*${set}][a];}return s;}fn flow${set}(p:vec3f)->vec3f{return vec3f(side${set}(p+vec3f(.5,0.,0.),0),side${set}(p+vec3f(0.,.5,0.),1),side${set}(p+vec3f(0.,0.,.5),2));}\n`;
    const WALL = 'fn wall(c:vec3i)->bool{return any(vec3f(c)<Q.LO)||any(vec3f(c)>vec3f(N-1)-Q.HI);}\n', BITS = 'fn bits(w:f32)->vec3<bool>{let b=i32(w+.5);return vec3<bool>((b&1)>0,(b&2)>0,(b&4)>0);}fn pack(k:vec3<bool>)->f32{return dot(vec3f(k),vec3f(1.,2.,4.));}\n', AXIS = 'const AX=array<vec3i,3>(vec3i(1,0,0),vec3i(0,1,0),vec3i(0,0,1));\n';

    // How many groups go over the particles and over the blocks.
    one('args', `// writes ARGS\nfn main(){let p=min(META[0],CAP);let a=(p+63u)/64u;ARGS[0]=min(a,4096u);ARGS[1]=max(1u,(a+4095u)/4096u);ARGS[2]=1u;if(a==0u){ARGS[0]=0u;}let b=META[1];ARGS[4]=min(b,4096u);ARGS[5]=max(1u,(b+4095u)/4096u);ARGS[6]=1u;if(b==0u){ARGS[4]=0u;}}`, '1');
    /** New water from its sources. It is spread evenly by a sequence that never clumps (Roberts, 2018). */
    for (const late of [false, true]) both(late ? 'flows' : 'birth', `// writes P\n${GO}${WORLD}${SWIRL}${BODY('SO', 'mouth')}fn even(i:u32,k:u32)->vec3f{return vec3f(vec3u(i)*vec3u(3679390609u,3152041523u,2700274805u)+k*2654435769u)/4294967296.;}
fn main(${EACH_}){let m=g.y*262144u+g.x;if(m>=Q.BORN){return;}var o=0;var left=i32(m);for(var j=0;j<Q.SON;j++){let much=i32(Q.SO[j*${SRC}+7].x);if(left<much){o=j*${SRC};break;}left-=much;o=-1;}if(o<0){return;}if((Q.SO[o+7].y>0.)!=${late}){return;}
  let id=u32(Q.SO[o+6].w)+u32(left);let k=i32(Q.SO[o].x);let r=Q.SO[o+5].xyz;let e=even(id,u32(Q.SO[o+9].x));var q=e*2.-1.;let t=6.2831853*e.x;let c=vec2f(cos(t),sin(t));
  if(k==0){q=vec3f(c*sqrt(max(0.,1.-q.z*q.z)),q.z)*pow(e.y,.33333)*r;}else if(k==2){let w=c*sqrt(e.y);q=vec3f(w.x,q.z,w.y)*r;}else if(k==3){let s=6.2831853*e.z;let w=sqrt(e.y)*r.y;q=vec3f(c.x*(r.x+cos(s)*w),sin(s)*w,c.y*(r.z+cos(s)*w));}else if(k==4){let w=pow(e.z,.33333);q=vec3f(c.x*sqrt(e.y)*w,1.-2.*w,c.y*sqrt(e.y)*w)*r;}
  else if(k==5){var ok=false;for(var j=0u;j<24u;j++){let h=even(id*24u+j,u32(Q.SO[o+9].x)).xy;let a=vec2u(h*${PICTURE}.);let b=a.y*${PICTURE}u+a.x;if(((PIC[b/4u]>>((b&3u)*8u))&255u)>127u){q=vec3f(h*2.-1.,q.z)*r;ok=true;break;}}if(!ok){return;}}else{q*=r;}
  let rows=Q.SO[o+9].w;if(rows>0.){let w=vec3i(N-2)*2;let l=left/(w.x*w.z);let c=vec3i(left,l,7);let e=(vec3f(h13(c,1),h13(c,2),h13(c,3))-.5)*vec3f(.8,select(.5,0.,l==0),.8);q=vec3f((f32(left%w.x)+.5+e.x)*2./f32(w.x)-1.,1.-(f32(l)+.5+e.y)*2./rows,(f32((left/w.x)%w.z)+.5+e.z)*2./f32(w.z)-1.)*r;}
  let go=Q.SO[o+6].xyz;
  // A stream comes in at the far end of its mouth and fills all of it on the way. Were it to start anywhere inside, its beginning would be full of holes.
  if(Q.SO[o+7].y>0.&&(k==1||k==2)){let l=vec3f(dot(go,Q.SO[o+2].xyz),dot(go,Q.SO[o+3].xyz),dot(go,Q.SO[o+4].xyz));let all=length(l)*.97;for(var i=0;i<3;i++){if(abs(l[i])>all&&(k==1||i==1)){q[i]=-sign(l[i])*r[i];}}}
  let x=Q.SO[o+1].xyz+Q.SO[o+2].xyz*q.x+Q.SO[o+3].xyz*q.y+Q.SO[o+4].xyz*q.z;var p=(x+vec3f(Q.SZ.x*.5,0.,Q.SZ.z*.5))/Q.H+1.;/* A mouth that reaches out of the box begins at its edge, or a slow stream would never come in. */if(k==1||k==2){p=select(p,clamp(p,vec3f(1.02),vec3f(N)-1.02),abs(go)>vec3f(1e-4));}p+=go*Q.SO[o+7].y*(f32(id*2313257605u)/4294967296.);let level=Q.SO[o+8];var d:Drop;d.x=p;d.v=go;d.air=Q.SO[o+7].z;d.age=0.;let wild=Q.SO[o+9].y;if(wild>0.){d.v+=swirl(p,go,min(r.x,r.z)/Q.H,wild,(x-Q.SO[o+1].xyz)/Q.H);}
  // What melts comes loose from its lower edge up. Until then its air says below 0 for how long it still waits.
  let melt=Q.SO[o+7].w;if(melt>0.){d.v=vec3f(0.);d.air=-melt*clamp(.1+.42*(q.y/r.y*.5+.5)+.55*(.5+.9*noise(vec3f(x.x*9.,x.y*2.,x.z*4.),25)),.01,1.);}
  if(dot(x,level.xyz)>level.w||W[at(vec3i(p))].w<-.3||any(p<vec3f(1.01))||any(p>vec3f(N)-1.01)||D[at1(vec3i(p))+DN*2]>2.5){return;}let to=atomicAdd(&METAS[0],1u);if(to<CAP){P[to]=d;}}`);
    /** Drops that come from a stream that has been a thread so far. */
    both('joins', `// writes P\nfn main(${EACH_}){let i=g.x;if(i>=NEW[0].c.x){return;}let to=atomicAdd(&METAS[0],1u);if(to<CAP){P[to]=NEW[i+1u];}}`);
    /** Puts that thread into the surface, for whoever looks at the whole box. */
    one('stamp', `// writes Y\n${LINE_}fn main(${EACH_}){let low=NEW[0].x;let c=vec3i(g)+vec3i(low);let M=N*2;if(any(c<vec3i(0))||any(c>=M)||f32(g.x)>=NEW[0].v.x||f32(g.z)>=NEW[0].v.x){return;}let e=c>>vec3u(1u);let o=c&vec3i(1);let k=at(e)*8+o.x+2*o.y+4*o.z;let l=line(vec3f(c)+.5);if(l>=1.){return;}let y=Y[k];let was=select(unpack2x16float(y),vec2f(1.,0.),y==0u);Y[k]=pack2x16float(vec2f(clamp(l,-1.,was.x),60.));}`, '4,4,4');
    /** Still water starts with particles near its surface only. */
    one('still', `// writes D\n${WORLD}fn main(${EACH_}){let t=vec3i(g);if(any(t>=DC*4)){return;}for(var j=0;j<Q.SON;j++){let o=j*${SRC};if(Q.SO[o+9].z<.5){continue;}let l=Q.SO[o+8];let deep=(l.w-dot(world(vec3f(t*2)+1.),l.xyz))/Q.H;let solid=W[at(t*2)].w;D[of_(t,DC)+DN*2]=select(0.,select(2.,3.,deep>8.&&solid>8.),deep>6.&&solid>6.);}}`, '4,4,4');
    /** Where the deep has come closer to the surface it gets its particles back. */
    both('again', `// writes P\n${GO}${AXIS}${FLOW('2')}fn main(${IN}){${BLOCK}if(rim(c)){return;}let a=at1(c);if(D[a+DN*2]>2.5){return;}let many=8;
  // Water that has come out of the deep in the last step brought no drops along. What went in lost its own, so as much is born here as has come through each side, or water would be lost where it turns over.
  if(D[a+DN*3]<2.5){for(var i=0;i<6;i++){let e=AX[i>>1u]*((i&1)*2-1);if(rim(c+e)||D[at1(c+e)+DN*3]<2.5){continue;}let into=min(-dot(flow2(vec3f(c)+.5+vec3f(e)*.5),vec3f(e))*Q.DT,1.);if(into<=0.){continue;}
    let n=i32(into*8.+h13(c,Q.SEED+20+i));if(n<1){continue;}let to=atomicAdd(&METAS[0],u32(n));if(to+u32(n)>CAP){return;}for(var j=0;j<n;j++){let g=c*2+vec3i(j&1,(j>>1u)&1,j>>2u);var r=vec3f(h13(g,Q.SEED+31+i),h13(g,Q.SEED+42+i),h13(g,Q.SEED+53+i));let s=i>>1u;r[s]=select(r[s]*into,1.-r[s]*into,(i&1)==1);var d:Drop;d.x=vec3f(c)+clamp(r,vec3f(.001),vec3f(.999));d.v=flow2(d.x);d.air=0.;d.age=1.;P[to+u32(j)]=d;}}return;}
  let to=atomicAdd(&METAS[0],u32(many));if(to+u32(many)>CAP){return;}let turn=i32(h13(c,Q.SEED+4)*7.99);
  for(var i=0;i<many;i++){let j=(i*3+turn)&7;let o=vec3i(j&1,(j>>1u)&1,j>>2u);let r=vec3f(h13(c*2+o,Q.SEED+1),h13(c*2+o,Q.SEED+2),h13(c*2+o,Q.SEED+3));var d:Drop;d.x=vec3f(c)+(vec3f(o)+.1+.8*r)*.5;d.v=flow2(d.x);d.air=0.;d.age=1.;P[to+u32(i)]=d;}}`.replace(BLOCK, BLOCK.replace('META[1]', 'atomicLoad(&METAS[1])')));
    // Sorting: count, add up, put in place.
    one('none', `// writes OFF, OVER\nfn main(${EACH_}){if(g.x<arrayLength(&OFF)){OFF[g.x]=0u;}if(g.x<arrayLength(&OVER)){OVER[g.x]=0u;}}`);
    const BACK = `/* Where a drop is, or was a moment ago, for a picture that is lit for a while. Only what flies free goes back the way it came: in the thick of it drops turn too soon for that. */fn at_(d:Drop)->vec3f{if(d.x.x<0.||Q.BACK==0.){return d.x;}return clamp(d.x+d.v*Q.BACK*(1.-smoothstep(.15,.6,F[at(vec3i(d.x))])),vec3f(1.01),vec3f(N)-1.01);}\n`, LIVES = `${GO}${BACK}fn lives(x:vec3f)->i32{if(x.x<0.){return -1;}let c=vec3i(x);if(D[at1(c)+DN*2]>2.5){return -1;}return at(c)>>6u;}\n`;
    both('count', `${LIVES}fn main(${EACH_}){${DROP_}let b=lives(at_(P[i]));if(b>=0){atomicAdd(&COUNT[b],1u);}}`);
    one('mark', `// writes ON\n${GO}fn main(${EACH_}){if(g.x>=NB){return;}let b=i32(g.x);var on=OFF[b]>0u;let c=cellOf(b*64,B);for(var j=0;j<8&&!on;j++){on=D[at1(c+vec3i(j&1,(j>>1u)&1,j>>2u)*2)+DN*2]>1.5;}ON[b]=select(0u,1u,on);}`.replace('g.x>=NB', 'i32(g.x)>=NB'));
    one('list', `// writes ON, LIST\nfn main(${EACH_}){let b=i32(g.x);if(b>=NB){return;}let c=vec3i(b%B.x,(b/B.x)%B.y,b/(B.x*B.y));var on=0u;for(var j=0;j<27;j++){let q=c+vec3i(j%3,(j/3)%3,j/9)-1;if(any(q<vec3i(0))||any(q>=B)){continue;}on=max(on,ON[q.x+B.x*(q.y+B.y*q.z)]);}let was=ON[NB+b];ON[NB+b]=on;if(on+was>0u){LIST[atomicAdd(&METAS[1],1u)]=u32(b);}}`);
    one('up', `// writes OVER\nfn main(${EACH_}){let a=g.x*256u;if(a>=u32(NB)){return;}var s=0u;for(var i=a;i<min(a+256u,u32(NB));i++){s+=OFF[i];}OVER[g.x]=s;}`);
    one('all', `// writes OVER, META\nfn main(){var s=0u;for(var i=0u;i<arrayLength(&OVER);i++){let k=OVER[i];OVER[i]=s;s+=k;}META[0]=s;META[1]=0u;}`, '1');
    one('down', `// writes OFF\nfn main(${EACH_}){let a=g.x*256u;if(a>=u32(NB)){return;}var s=OVER[g.x];for(var i=a;i<min(a+256u,u32(NB));i++){let k=OFF[i];OFF[i]=s;s+=k;}}`);
    both('place', `// writes O\n${LIVES}fn main(${EACH_}){let i=g.y*262144u+g.x;if(i>=arrayLength(&P)||i>=META[2]){return;}let d=P[i];let b=lives(at_(d));if(b>=0){O[atomicAdd(&COUNT[b],1u)]=d;}}`);
    one('keep', '// writes META\nfn main(){META[0]=min(META[0],CAP);META[2]=META[0];}', '1');
    one('clear', `// writes SUMS\nfn main(${IN}){${BLOCK}for(var j=0;j<8;j++){SUMS[k*8+j]=0;}}`);

    /** Particles tell the grid their speed. Speeds belong to the sides of the cubes, how full it is to their middle. */
    both('tell', `fn main(${EACH_}){${DROP_}let d=P[i];let x=d.x;let a=unpack2x16float(d.c.x);let b=unpack2x16float(d.c.y);let e=unpack2x16float(d.c.z);let f=unpack2x16float(d.c.w);let C=array<vec3f,3>(vec3f(a.x,a.y,b.x),vec3f(b.y,e.x,e.y),vec3f(f.x,f.y,-a.x-e.x));let own=at(vec3i(x))*8+7;atomicAdd(&SUM[own],1+(i32(clamp(d.air,0.,1.)*255.)<<12u));
  for(var s=0;s<4;s++){var q=x-.5;var h=vec3f(.5);if(s<3){q[s]+=.5;h[s]=0.;}let i0=floor(q);let t=q-i0;for(var j=0;j<8;j++){let o=vec3i(j&1,(j>>1u)&1,j>>2u);let w3=mix(1.-t,t,vec3f(o));let w=w3.x*w3.y*w3.z;if(w<1e-5){continue;}let c=vec3i(i0)+o;let n=at(c)*8;if(s==3){atomicAdd(&SUM[n+6],i32(w*${SHARE}.));}else{let v=d.v[s]+dot(C[s],vec3f(c)+h-x);atomicAdd(&SUM[n+s*2],i32(w*v*${SPEED}.));atomicAdd(&SUM[n+s*2+1],i32(w*${SHARE}.));}}}}`);
    /** Sums to speeds, and then everything that pushes. Deep under water the grid takes its own last speeds along. */
    one('push', `// writes U, F\n${GO}${WALL}${BITS}${AXIS}${WORLD}${FLOW('2')}${SWIRL}${BODY('WA', 'paddle')}
fn many(c:vec3i)->f32{return f32(SUMS[at(c)*8+6])/${SHARE}.;}
fn full(c:vec3i)->f32{let q=clamp(c,vec3i(Q.LO),N-1-vec3i(Q.HI));var s=many(q);for(var i=0;i<3;i++){let e=AX[i];if(q[i]==1&&Q.LO[i]>.5){s+=many(q-e);}if(q[i]==N[i]-2&&Q.HI[i]>.5){s+=many(q+e);}}return s/(Q.REST*clamp(.5+W[at(q)].w,.4,1.));}
fn storm(p:vec3f,s:i32)->vec3f{return vec3f(noise(p,s),noise(p+vec3f(31.4,0.,0.),s+3),noise(p+vec3f(0.,17.7,0.),s+5));}
fn main(${IN}){${BLOCK}let m=k*8;let own=SUMS[m+7];let n=f32(own&4095);var fill=full(c);var count=n;var air=select(0.,f32(own>>12u)/255./max(n,1.),n>0.);var v=vec3f(0.);var known=vec3<bool>(false);for(var i=0;i<3;i++){let w=f32(SUMS[m+i*2+1])/${SHARE}.;if(w>2e-4){v[i]=f32(SUMS[m+i*2])/${SPEED}./w;known[i]=true;}}
  let deep=D[at1(c)+DN*2];if(deep>1.5&&!rim(c)){fill=1.;count=Q.REST;}for(var i=0;i<3;i++){let e=AX[i];if(min(deep,D[at1(c-e)+DN*2])<1.5){continue;}var f=vec3f(.5);f[i]=0.;let x=vec3f(c)+f;var h=x-flow2(x)*Q.DT*.5;h=x-flow2(h)*Q.DT;v[i]=side2(h+vec3f(AX[i])*.5,i);known[i]=true;}
  F[k]=fill;F[k+CELLS]=count;F[k+CELLS*2]=air;let t=pack(known);U[k]=vec4f(v,t);var o=v;if(t>.5){for(var i=0;i<3;i++){if(!known[i]){continue;}var f=vec3f(.5);f[i]=0.;let x=world(vec3f(c)+f);var a=Q.G;
    for(var j=0;j<Q.FON;j++){let a0=Q.FO[j*3];let a1=Q.FO[j*3+1];let a2=Q.FO[j*3+2];let kind=i32(a0.w);let d=x-a0.xyz;let l_=length(d);var s=1.;if(a1.w>0.){s=smoothstep(1.,.3,l_/a1.w);}if(s<=0.){continue;}
      if(kind==0){a+=normalize(a1.xyz+1e-6)*a2.x*s;}else if(kind==1){a+=d/max(l_,1e-3)*a2.x*s;}else if(kind==2){a+=cross(normalize(a1.xyz+1e-6),d)/max(l_,.05)*a2.x*s;}else if(kind==3){a+=storm(x*a2.y+vec3f(0.,Q.TI*a2.z,0.),Q.SEED+j*11)*a2.x*s;}else if(kind==4){a-=v*Q.H*a2.x*s;}}
    var z=(v[i]+a[i]*Q.DT/Q.H)*exp(-Q.DRAG*Q.DT);
    for(var j=0;j<Q.WAN;j++){let b=j*${ROWS + 1};var p=Q.WA[b+${ROWS}];let s=clamp(.5-paddle(b,x)/Q.H*.5,0.,1.);if(s>0.&&(p.w>1.5||abs(p[i])>0.)){if(p.w>2.){let r=Q.WA[b+5];p=vec4f(p.xyz+swirl(vec3f(c)+f,p.xyz,min(r.x,r.z)/Q.H,p.w-2.,(x-Q.WA[b+1].xyz)/Q.H),p.w);}z=mix(z,p[i]*min(p.w,1.),select(s*.8,s,p.w>1.5));}}o[i]=z;}}
  U[k+CELLS]=vec4f(o,t);}`);
    /** How strongly the surface is bent. First how full the cubes are is smoothed; a wall counts as fuller or emptier than the water beside it, which sets the angle at which the edge of a puddle meets it. */
    const ROUND = (from: string, to: string, wets: boolean) => `// writes F\n${wets ? 'fn some(c:vec3i)->f32{let q=clamp(c,vec3i(Q.LO),N-1-vec3i(Q.HI));var a=clamp(F[at(q)],0.,1.);if(any(q!=c)||W[at(c)].w<-.5){a=clamp(a+Q.WETS*2.*a*(1.-a),0.,1.);}return a;}' : `fn some(c:vec3i)->f32{return F[at(c)+CELLS*${from}];}`}\nfn main(${IN}){${BLOCK}var s=0.;for(var j=0;j<27;j++){let o=vec3i(j%3,(j/3)%3,j/9)-1;let w=2-abs(o);s+=some(c+o)*f32(w.x*w.y*w.z);}F[k+CELLS*${to}]=s/64.;}`;
    one('round1', ROUND('0', '3', true)); one('round2', ROUND('3', '4', false));
    one('bent', `// writes F\nfn f(c:vec3i)->f32{return F[at(c)+CELLS*4];}fn n_(c:vec3i)->vec3f{let e=vec2i(1,0);let g=vec3f(f(c+e.xyy)-f(c-e.xyy),f(c+e.yxy)-f(c-e.yxy),f(c+e.yyx)-f(c-e.yyx));return g/max(length(g),.02);}
fn main(${IN}){${BLOCK}var o=0.;let a=f(c);if(a>.02&&a<.98){let e=vec2i(1,0);o=-Q.PULL*clamp(.5*(n_(c+e.xyy).x-n_(c-e.xyy).x+n_(c+e.yxy).y-n_(c-e.yxy).y+n_(c+e.yyx).z-n_(c-e.yyx).z),-.9,.9);}F[k+CELLS*3]=o;}`);
    /** The bend that counts for a cube is that of the surface around it. If each had its own, uneven pulls would tear drops out of it. */
    one('even', `// writes F\nfn main(${IN}){${BLOCK}var s=0.;var n=0.;for(var j=0;j<27;j++){let o=vec3i(j%3,(j/3)%3,j/9)-1;let q=at(c+o);let a=F[q+CELLS*4];let w=a*(1.-a);if(w<.02){continue;}let v=vec3f(2-abs(o));let u=w*w*v.x*v.y*v.z;s+=u*F[q+CELLS*3];n+=u;}F[k+CELLS*5]=select(0.,s/n,n>1e-6);}`);
    /** In a long step the surface would swing back too far wherever it is bent most, and the smallest waves would grow by themselves. So its pull counts on where the surface will be at the end of the step: neighbours along the surface even out their speeds a little (a half implicit step, as in Hysing, 2006). */
    const EVEN = (a: number, b: number) => `// writes U\n${BITS}${AXIS}fn s_(c:vec3i)->f32{return F[at(c)+CELLS*4];}fn edge(c:vec3i)->f32{return length(vec3f(s_(c+AX[0])-s_(c-AX[0]),s_(c+AX[1])-s_(c-AX[1]),s_(c+AX[2])-s_(c-AX[2])))*.5;}
fn main(${IN}){${BLOCK}var o=U[k+CELLS*${a}];let own=edge(c);if(o.w>.5&&own>.02){let b=bits(o.w);for(var i=0;i<3;i++){if(!b[i]){continue;}let m=Q.STILL*.5*(own+edge(c-AX[i]));var s=0.;var n=0.;for(var j=0;j<6;j++){let q=c+AX[j>>1u]*((j&1)*2-1);if(any(q<vec3i(0))||any(q>=N)){continue;}let v=U[at(q)+CELLS*${a}];if(bits(v.w)[i]){s+=v[i];n+=1.;}}o[i]=(o[i]+m*s)/(1.+m*n);}}U[k+CELLS*${b}]=o;}`;
    one('even1', EVEN(1, 2)); one('even2', EVEN(2, 1));
    const GAP = 'fn gap(c:vec3i,d:vec3i)->f32{let a=F[at(c)];let b=F[at(d)];return clamp((a-.5)/max(a-b,1e-3),.25,1.);}\n', WET = 'fn wet(c:vec3i)->bool{return !rim(c)&&F[at(c)+CELLS]>0.&&W[at(c)].w>-.5;}\n';
    /** What each cube hangs on to: `x`, `y` and `z` the ones below it, `w` all together. Air has 0. */
    one('task', `// writes K\n${GAP}${WET}${AXIS}fn main(${IN}){${BLOCK}var o=vec4f(0.);if(wet(c)){let w=W[k].xyz;for(var i=0;i<3;i++){let e=AX[i];let up=W[at(c+e)][i];if(wet(c-e)){o[i]=w[i];o.w+=w[i];}else if(w[i]>0.){o.w+=w[i]/gap(c,c-e);}if(wet(c+e)){o.w+=up;}else if(up>0.){o.w+=up/gap(c,c+e);}}if(o.w<.01){o=vec4f(0.);}}else if(rim(c)||W[k].w<-.5){o.w=-1.;}K[k]=o;}`);
    /** Thick liquids: neighbours drag each other along, but what only turns is not held back, so that a thread of honey can bend, fold and coil (Batty and Bridson, 2008). First which sides move, `w` in bits: whether a cube is wet, and whether liquid can pull along its three lower edges. */
    one('stiff', `// writes U, V\n${AXIS}${WALL}${WORLD}${SOLID}fn some(c:vec3i)->bool{return K[at(c)].w!=0.||any(c<vec3i(0))||any(c>=N);}fn main(${IN}){${BLOCK}var m=0;let w=K[k].w;if(w>0.){m=1;}let own=w!=0.;for(var i=0;i<3;i++){let a=AX[(i+1)%3];let b=AX[(i+2)%3];let x=some(c-a);let y=some(c-b);let z=some(c-a-b);if((own||x)&&(own||y)&&(z||x)&&(z||y)&&(own||x||y||z)){m|=2<<u32(i);}}
  var v=U[k+CELLS].xyz;let o=W[k];for(var i=0;i<3;i++){if(o[i]<=0.||K[at(c-AX[i])].w<0.||w<0.){v[i]=0.;if(Q.BLN>0&&!wall(c)&&!wall(c-AX[i])){var f=vec3f(.5);f[i]=0.;v[i]=goes(vec3f(c)+f)[i];}}}U[k+CELLS*2]=vec4f(v,f32(m));V[k]=vec4f(0.);}`);
    const MOVES = 'fn moves(c:vec3i,i:i32)->bool{let a=K[at(c)].w;let b=K[at(c-AX[i])].w;return a>=0.&&b>=0.&&(a>0.||b>0.)&&W[at(c)][i]>0.;}\n';
    one('drags', `// writes V\n${AXIS}${MOVES}fn u_(c:vec3i)->vec4f{return U[at(c)+CELLS*2];}fn edge(w:f32,i:i32)->f32{return select(0.,1.,(i32(w)&(2<<u32(i)))>0);}fn wet(w:f32)->f32{return select(0.,2.,(i32(w)&1)>0);}
fn main(${IN}){${BLOCK}let a=u_(c);var o=vec3f(0.);let was=V[k].xyz;let to=U[k+CELLS].xyz;for(var i=0;i<3;i++){if(!moves(c,i)){continue;}let e=AX[i];let m=u_(c-e);let p=u_(c+e);let wm=wet(m.w);let wp=wet(a.w);var s=wp*(a[i]-p[i])+wm*(a[i]-m[i]);var n=wp+wm;
    for(var t=1;t<3;t++){let j=(i+t)%3;let g=3-i-j;let f=AX[j];let up=u_(c+f);let dn=u_(c-f);let x=edge(up.w,g);let y=edge(a.w,g);s+=x*(a[i]-up[i]-up[j]+u_(c+f-e)[j])+y*(a[i]-dn[i]+a[j]-m[j]);n+=x+y;}
    let d=1.+Q.THICK*n;o[i]=Q.KEPT*was[i]+Q.PUSHED*(to[i]-a[i]-Q.THICK*s)/d;}V[k]=vec4f(o,0.);}`);
    one('drawn', `// writes U\nfn main(${IN}){${BLOCK}U[k+CELLS*2]=U[k+CELLS*2]+vec4f(V[k].xyz,0.);}`);
    one('thick', `// writes U\n${AXIS}${MOVES}fn main(${IN}){${BLOCK}var v=U[k+CELLS];let a=U[k+CELLS*2];for(var i=0;i<3;i++){if(moves(c,i)){v[i]=a[i];}}U[k+CELLS]=v;}`);
    /** Water cannot be squeezed, but drops can come too close to each other or leave gaps, above all where something hits it fast. That is solved by itself, as a flow that only moves them apart or together and gives them no speed to keep (density projection, Kugelstadt and others, 2019). Without it a stream would vanish into a pool and push nothing aside. */
    one('crowd', `// writes R, X, F\n${AXIS}fn main(${IN}){${BLOCK}F[k+CELLS*6]=X[k];X[k]=0.;R[k]=0.;if(K[k].w<=0.){return;}var f=F[k];if(f<1.){for(var i=0;i<3;i++){if(min(F[at(c+AX[i])],F[at(c-AX[i])])<.6){return;}}}R[k]=Q.CROWD/Q.DT*clamp(f-1.,-.4,1.);}`);
    one('apart', `// writes V\n${GAP}${AXIS}fn main(${IN}){${BLOCK}let w=W[k];let a=K[k].w>0.;let p=X[k];var o=vec3f(0.);for(var i=0;i<3;i++){let e=AX[i];let n=at(c-e);let b=K[n].w>0.&&c[i]>0;if(w[i]<=0.||(!a&&!b)){continue;}if(a&&b){o[i]=X[n]-p;}else if(a){o[i]=-p/gap(c,c-e);}else{o[i]=X[n]/gap(c-e,c);}}V[k]=vec4f(clamp(o,vec3f(-.5/Q.DT),vec3f(.5/Q.DT)),0.);}`);
    /** What flows out of each cube. */
    one('told', `// writes R, X\n${WALL}${GAP}${AXIS}${WORLD}${SOLID}fn main(${IN}){${BLOCK}if(K[k].w<=0.){R[k]=0.;X[k]=0.;return;}let v=U[k+CELLS];X[k]=F[k+CELLS*6];let w=W[k];var d=0.;for(var i=0;i<3;i++){let e=AX[i];let a=at(c+e);let up=W[a][i];d+=up*U[a+CELLS][i]-w[i]*v[i];if(Q.BLN>0&&w.w<4.){var f=vec3f(.5);f[i]=0.;let x=vec3f(c)+f;if(up<1.&&!wall(c+e)){d+=(1.-up)*goes(x+vec3f(e))[i];}if(w[i]<1.&&!wall(c-e)){d-=(1.-w[i])*goes(x)[i];}}
    if(Q.PULL>0.){let b=at(c-e);if(up>0.&&K[a].w<=0.){d-=up*F[k+CELLS*5]/gap(c,c+e);}if(w[i]>0.&&K[b].w<=0.){d-=w[i]*F[k+CELLS*5]/gap(c,c-e);}}}R[k]=-d;}`);
    this.levels.forEach((l, i) => {
      const L = `const LB=vec3i(${l.b});const LF=${l.from};const LN=LB*4;fn a_(c:vec3i)->i32{return LF+of_(c,LB);}\n`, NEXT = `${L}${AXIS}fn next(c:vec3i,k:vec4f)->f32{var s=0.;for(var i=0;i<3;i++){let e=AX[i];if(k[i]>0.&&c[i]>0){s+=k[i]*X[a_(c-e)];}if(c[i]<LN[i]-1){let a=a_(c+e);let u=K[a][i];if(u>0.){s+=u*X[a];}}}return s;}\n`, all = i > 0, HERE = all ? `if(any(g.xyz>=vec3u(LN))){return;}let c=vec3i(g);let k=a_(c);` : BLOCK, IN_ = all ? EACH_ : IN, size = all ? '4,4,4' : '64';
      for (const odd of [0, 1]) one(`calm${i}${odd}`, `// writes X\n${NEXT}fn main(${IN_}){${HERE}if(((c.x+c.y+c.z)&1)!=${odd}){return;}let q=K[k];if(q.w<=0.){X[k]=0.;return;}X[k]=(R[k]+next(c,q))/q.w;}`, size);
      /** The same, a block at a time: three laps inside each block, with what lies around it as it was. That takes far fewer turns, and on a phone each turn costs. */
      one(`laps${i}`, `// writes X\n${L}${AXIS}var<workgroup> w:array<f32,216>;fn spot(c:vec3i)->i32{return c.x+1+6*(c.y+1+6*(c.z+1));}
fn main(@builtin(workgroup_id) wg:vec3u,@builtin(local_invocation_index) li:u32){${all ? 'let first=LF+(i32(wg.x)+LB.x*(i32(wg.y)+LB.y*i32(wg.z)))*64;let off=any(vec3i(wg)>=LB);' : 'let id=wg.y*4096u+wg.x;let off=id>=META[1];let first=select(0,i32(LIST[min(id,NB-1)])*64,!off);'.replace('NB-1', `${l.blocks - 1}u`)}if(off){return;}let c0=cellOf(first-LF,LB);
  for(var j=0;j<4;j++){let a=i32(li)*4+j;if(a>=216){break;}let q=c0+vec3i(a%6,(a/6)%6,a/36)-1;w[a]=select(X[a_(clamp(q,vec3i(0),LN-1))],0.,any(q<vec3i(0))||any(q>=LN));}workgroupBarrier();
  let k=first+i32(li);let o=vec3i(vec3u(li&3u,(li>>2u)&3u,li>>4u));let c=c0+o;let low=K[k];let r=R[k];var up=vec3f(0.);for(var i=0;i<3;i++){if(c[i]<LN[i]-1){up[i]=K[a_(c+AX[i])][i];}}let at_=spot(o);
  for(var lap=0;lap<6;lap++){if(((o.x+o.y+o.z+lap)&1)==0){var x=0.;if(low.w>0.){let u=max(up,vec3f(0.));x=(r+low.x*w[at_-1]+low.y*w[at_-6]+low.z*w[at_-36]+u.x*w[at_+1]+u.y*w[at_+6]+u.z*w[at_+36])/low.w;}w[at_]=x;}workgroupBarrier();}
  X[k]=w[at_];}`, '64');
      const m = this.levels[i + 1]; if (!m) return; const M = `const MB=vec3i(${m.b});const MF=${m.from};fn m_(c:vec3i)->i32{return MF+of_(c,MB);}\n`;
      const Z = i ? 'fn vol(q:vec3i)->f32{let a=a_(q);return select(Z[a],1.,K[a].w<0.);}\n' : 'fn vol(q:vec3i)->f32{return select(1.,0.,K[a_(q)].w==0.);}\n';
      /** How much of a joined cube is not air. */
      one(`bulk${i}`, `// writes Z\n${L}${M}${Z}fn main(${EACH_}){let t0=vec3i(g);if(any(t0>=MB*4)){return;}var s=0.;for(var j=0;j<8;j++){let q=t0*2+vec3i(j&1,(j>>1u)&1,j>>2u);if(any(q>=LN)){s+=1.;}else{s+=vol(q);}}Z[m_(t0)]=s/8.;}`, '4,4,4');
      /** Joins eight cubes into one. The middles of joined cubes are further apart, so they hang on to each other less, and on to the air as well, by how much water is in them. */
      one(`join${i}`, `// writes K\n${L}${M}${AXIS}${Z}fn main(${EACH_}){let t0=vec3i(g);if(any(t0>=MB*4)){return;}var o=vec4f(0.);var free=false;let V=Z[m_(t0)];for(var j=0;j<8;j++){let t=vec3i(j&1,(j>>1u)&1,j>>2u);let q=t0*2+t;if(any(q>=LN)){continue;}let k=K[a_(q)];if(k.w<=0.){free=free||k.w==0.;continue;}let v=vol(q);var air=k.w;
        for(var i=0;i<3;i++){let e=AX[i];var up=0.;if(q[i]<LN[i]-1){up=K[a_(q+e)][i];}air-=k[i]+up;if(t[i]==0){if(k[i]>0.){let c=k[i]*clamp((v+vol(q-e))/(2.*(V+Z[m_(t0-e)])),.5,1.);o[i]+=c;o.w+=c;}}else if(up>0.){o.w+=up*clamp((v+vol(q+e))/(2.*(V+Z[m_(t0+e)])),.5,1.);}}
        if(air>1e-3){o.w+=air/(1.+air*max(0.,2.*V-v)*${0.5 / 2 ** i});}}if(o.w<1e-3){o=vec4f(0.,0.,0.,select(-1.,0.,free));}K[m_(t0)]=o;}`, '4,4,4');
      one(`less${i}`, `// writes R, X\n${NEXT}${M}fn main(${EACH_}){let t0=vec3i(g);if(any(t0>=MB*4)){return;}var r=0.;for(var j=0;j<8;j++){let q=t0*2+vec3i(j&1,(j>>1u)&1,j>>2u);if(any(q>=LN)){continue;}let a=a_(q);let k=K[a];if(k.w>0.){r+=R[a]-(k.w*X[a]-next(q,k));}}let a=m_(t0);R[a]=r;X[a]=0.;}`, '4,4,4');
      one(`more${i}`, `// writes X\n${L}${M}fn main(${IN_}){${HERE}if(K[k].w<=0.){return;}let b=c>>vec3u(1u);let e=(c&vec3i(1))*2-1;var s=0.;var n=0.;for(var i=0;i<8;i++){let t=vec3i(i&1,(i>>1u)&1,i>>2u);let q=b+t*e;let w=mix(vec3f(.75),vec3f(.25),vec3f(t));if(any(q<vec3i(0))||any(q>=MB*4)){continue;}let a=m_(q);let f=w.x*w.y*w.z;if(K[a].w<=0.){if(K[a].w==0.){n+=f;}continue;}s+=f*X[a];n+=f;}if(n>0.){X[k]+=s/n;}}`, size);
    });
    /** Takes the pressure out of the flow. */
    one('free', `// writes U\n${WALL}${BITS}${GAP}${AXIS}${WORLD}${SOLID}fn main(${IN}){${BLOCK}var v=U[k+CELLS];let w=W[k];var known=bits(v.w);let p=X[k];let a=K[k].w>0.;var o=vec3f(0.);for(var i=0;i<3;i++){let e=AX[i];let n=at(c-e);let b=K[n].w>0.&&c[i]>0;
    if(w[i]<=0.){let x=wall(c);let y=wall(c-e);known[i]=!(x&&y)&&(x||y||max(w.w,W[n].w)>0.);o[i]=0.;if(Q.BLN>0&&!x&&!y){var f=vec3f(.5);f[i]=0.;o[i]=goes(vec3f(c)+f)[i];}continue;}if(!a&&!b){known[i]=false;continue;}var h=0.;if(Q.PULL>0.&&!(a&&b)){h=F[select(n,k,a)+CELLS*5];}var g=0.;if(a&&b){g=p-X[n];}else if(a){g=p/gap(c,c-e)-h/gap(c,c-e);}else{g=h/gap(c-e,c)-X[n]/gap(c-e,c);}o[i]=v[i]-g;known[i]=true;}U[k+CELLS]=vec4f(o,pack(known));}`);
    /** Lets the flow go on a little into the air. */
    const REACH = (a: number, b: number) => `// writes U\n${BITS}${AXIS}fn main(${IN}){${BLOCK}var o=U[k+CELLS*${a}];var known=bits(o.w);if(!all(known)){var s=vec3f(0.);var n=vec3f(0.);for(var i=0;i<6;i++){let q=c+AX[i>>1u]*((i&1)*2-1);if(any(q<vec3i(0))||any(q>=N)){continue;}let v=U[at(q)+CELLS*${a}];let b=vec3f(bits(v.w));s+=v.xyz*b;n+=b;}for(var i=0;i<3;i++){if(!known[i]&&n[i]>0.){o[i]=s[i]/n[i];known[i]=true;}}o.w=pack(known);}U[k+CELLS*${b}]=o;}`;
    one('reach1', REACH(1, 2)); one('reach2', REACH(2, 1));

    /** Moves the particles. They keep their own speed and add what the grid changed, with a little of the grid's own speed for calm, and learn how it turns and stretches around them. */
    both('move', `// writes P\n${AXIS}${WORLD}${SOLID}fn far(p:vec3f)->f32{let i=floor(p-.5);let f=p-.5-i;let c=vec3i(i);var s=0.;for(var j=0;j<8;j++){let o=vec3i(j&1,(j>>1u)&1,j>>2u);let w=mix(1.-f,f,vec3f(o));s+=w.x*w.y*w.z*min(W[at(c+o)].w,9.);}return s;}\n${FLOW('2')}${BODY('DR', 'drain')}
fn some(p:vec3f)->f32{let i=floor(p-.5);let f=p-.5-i;let c=vec3i(i);var s=0.;for(var j=0;j<8;j++){let o=vec3i(j&1,(j>>1u)&1,j>>2u);let w=mix(1.-f,f,vec3f(o));s+=w.x*w.y*w.z*F[at(c+o)];}return s;}
fn soft(p:vec3f)->f32{let i=floor(p-.5);let f=p-.5-i;let c=vec3i(i);var s=0.;for(var j=0;j<8;j++){let o=vec3i(j&1,(j>>1u)&1,j>>2u);let w=mix(1.-f,f,vec3f(o));s+=w.x*w.y*w.z*F[at(c+o)+CELLS*4];}return s;}
fn main(${EACH_}){${DROP_}var d=P[i];if(d.air<0.){d.air=min(d.air+Q.DT,0.);d.v=vec3f(0.);d.c=vec4u(0u);P[i]=d;return;}let p=d.x;var was=vec3f(0.);var now=vec3f(0.);var C=array<vec3f,3>(vec3f(0.),vec3f(0.),vec3f(0.));
  for(var s=0;s<3;s++){var q=p-.5;q[s]+=.5;let i0=floor(q);let t=q-i0;for(var j=0;j<8;j++){let o=vec3i(j&1,(j>>1u)&1,j>>2u);let w=mix(1.-t,t,vec3f(o));let e=vec3f(o)*2.-1.;let a=at(vec3i(i0)+o);let u=U[a+CELLS*2][s];let m=w.x*w.y*w.z;now[s]+=m*u;was[s]+=m*U[a][s];C[s]+=u*vec3f(e.x*w.y*w.z,w.x*e.y*w.z,w.x*w.y*e.z);}}
  var v=mix(now,d.v+now-was,Q.LIVELY);let full=some(p);// The flow moves on with the water. Looking half a step ahead in a flow that is held still would feed every small wave on a falling stream until it tears it apart.
  // Only where it runs into something slower does it look ahead, or in a long step it would be inside before it is held back.
  let quick=length(now);let ahead=flow2(clamp(p+now*Q.DT*.5,vec3f(1.),vec3f(N)-1.));var go=mix(now,ahead,smoothstep(.06,.25,1.-dot(ahead,now)/max(quick*quick,1e-3))*smoothstep(.3,1.,quick*Q.DT));for(var s=0;s<3;s++){var q=p-.5;q[s]+=.5;let i0=floor(q);let t=q-i0;for(var j=0;j<8;j++){let o=vec3i(j&1,(j>>1u)&1,j>>2u);let w=mix(1.-t,t,vec3f(o));go[s]+=w.x*w.y*w.z*V[at(vec3i(i0)+o)][s];}}
  // A bump as small as a cube is too small for the grid to feel its bend, but surface tension takes it back at once, unless it is quick enough to tear off (Weber number above 8).
  // What is torn off gathers into round drops in the same way.
  var held=0.;var pull=vec3f(0.);if(Q.PULL>0.&&full<.8){let a=soft(p);if(a<.42){let e=vec2f(.7,0.);var n=vec3f(soft(p+e.xyy)-soft(p-e.xyy),soft(p+e.yxy)-soft(p-e.yxy),soft(p+e.yyx)-soft(p-e.yyx));let l=length(n);if(l>.01){n/=l;let i=p+n*1.6;let quick_=min(.4/Q.DT,.5*sqrt(Q.PULL/Q.DT));if(soft(i)>.55){let away=max(0.,-dot(d.v-flow2(i),n));held=smoothstep(.42,.28,a)*(1.-smoothstep(.6,1.,away*away*Q.DT/(8.*Q.PULL)));pull=n*held*quick_;v=mix(v,now,held);}else{let k=smoothstep(.01,.12,l)*smoothstep(.42,.3,a);pull=n*k*quick_*.6;v=mix(v,now,k*.5);}}}}
  // What flies alone goes its own way.
  if(full<.35){let k=max(held,smoothstep(.1,.35,full));go=mix(v,go,k);for(var s=0;s<3;s++){C[s]*=k;}}var q=p+(go+pull)*Q.DT;
  // The ground holds back a film on it, and the more so the thinner it is.
  if(Q.LO.y>.5&&p.y<2.6){let e=clamp(some(vec3f(p.x,1.5,p.z)),.15,3.)*Q.H;let k=exp(-Q.DT*3e-6/(e*e));v=vec3f(v.x*k,v.y,v.z*k);q=vec3f(mix(p.x,q.x,k),q.y,mix(p.z,q.z,k));}
  if(Q.SPREAD>0.&&Q.CROWD<=0.&&full>1.05){let e=vec2f(1.,-1.);let g=e.xyy*some(p+e.xyy*.5)+e.yyx*some(p+e.yyx*.5)+e.yxy*some(p+e.yxy*.5)+e.xxx*some(p+e.xxx*.5);q-=clamp(g*Q.SPREAD,vec3f(-.1),vec3f(.1));}
  if(Q.BLN>0){let l=far(q);if(l<.15){let e=vec2f(.7,0.);var n=vec3f(far(q+e.xyy)-far(q-e.xyy),far(q+e.yxy)-far(q-e.yxy),far(q+e.yyx)-far(q-e.yyx));let m=length(n);if(m>1e-3){n/=m;q+=n*min(.15-l,2.);v-=n*min(dot(v-goes(q),n),0.);}}}
  let lo=vec3f(1.02);let hi=vec3f(N)-1.02;let r=vec3i(p*4096.);for(var s=0;s<3;s++){if(q[s]<lo[s]){if(Q.LO[s]>.5){q[s]=lo[s]+h13(r,s)*.25;v[s]=max(v[s],0.);}else{d.x.x=-1.;}}if(q[s]>hi[s]){if(Q.HI[s]>.5){q[s]=hi[s]-h13(r,s)*.25;v[s]=min(v[s],0.);}else{d.x.x=-1.;}}}
  for(var j=0;j<Q.DRN;j++){if(drain(j*${ROWS},world(q))<0.){d.x.x=-1.;}}
  if(d.x.x>=0.){d.x=q;}d.v=v;d.age+=Q.DT;d.c=vec4u(pack2x16float(C[0].xy),pack2x16float(vec2f(C[0].z,C[1].x)),pack2x16float(C[1].yz),pack2x16float(C[2].xy));P[i]=d;}`);
    const SOFT = 'fn soft(p:vec3f)->f32{let i=floor(p-.5);let f=p-.5-i;let c=vec3i(i);var s=0.;for(var j=0;j<8;j++){let o=vec3i(j&1,(j>>1u)&1,j>>2u);let w=mix(1.-f,f,vec3f(o));s+=w.x*w.y*w.z*F[at(c+o)+CELLS*4];}return s;}\n';
    /** Where water runs into slower water it drags air in with it, along the edge between the two. From what speed on depends on how rough a stream is, and how much air goes in on its speed (Kiger and Duncan, 2012; Bin, 1993). */
    both('trap', `// writes BUB\n${FLOW('2')}${SOFT}fn main(${EACH_}){${DROP_}let p=P[i].x;let v=P[i].v;let quick=length(v);let fast=quick*Q.H;if(Q.AIRY<=0.||fast<=Q.AIRY||p.x<0.){return;}let a=soft(p);if(a<.4||a>.92){return;}let z=v/quick;let e=normalize(select(vec3f(1.,0.,0.),vec3f(0.,0.,1.),abs(z.x)>.7));let x=normalize(cross(z,e));let y=cross(z,x);
  let on=p+z*2.5;if(soft(on)<.85){return;}var slow=0.;var gap=vec3f(0.);for(var j=0;j<6;j++){let t=f32(j)*1.0471976;let e=(x*cos(t)+y*sin(t))*2.6;let q=p+e+z*1.2;if(soft(q)>.6&&soft(p+e-z*3.)<.3&&dot(flow2(q),z)<quick*.5){slow+=1.;gap+=q-p;}}if(slow<1.){return;}
  let r=vec3i(p*4096.);let sig=vec4f(h13(r,Q.SEED+11),h13(r,Q.SEED+12),h13(r,Q.SEED+13),h13(r,Q.SEED+14));let size=.00085*exp(.5*sqrt(-2.*log(max(sig.x,1e-4)))*cos(6.2831853*sig.y));
  // The share of the water that passes in this step, times how much air goes with it.
  let share=.25*pow(fast*fast/(9.81*.008),.28)*(1.-Q.AIRY/fast);let much=share*quick*Q.DT*.4*(Q.H*Q.H*Q.H/8.)/(4.18879*size*size*size);var many=i32(much);if(sig.z<fract(much)){many++;}
  for(var j=0;j<min(many,6);j++){let w=vec3f(h13(r+j*7+1,21),h13(r+j*7+2,22),h13(r+j*7+3,23))-.5;let to=atomicAdd(&BUBN[0],1u)%${BUBBLES}u;var b:Bub;b.x=p+gap/max(slow,1.)*.5+z*(1.+w.y)+w*1.5;b.v=v*.6;b.r=size;b.age=0.;BUB[to]=b;}}`);
    /** Bubbles go with the water and rise in it, small ones slower. At the surface they stay for a moment before they burst. */
    one('fizz', `// writes BUB\n${FLOW('2')}${SOFT}fn main(${EACH_}){if(g.x>=${BUBBLES}u){return;}var b=BUB[g.x];if(b.r<=0.){return;}let up=-normalize(Q.G+vec3f(0.,-1e-6,0.));let d=b.r*2000.;let rise=.23*min(1.,d*d/(.6+d*d))*1.05;let to=flow2(b.x)+up*rise/Q.H;b.v=mix(to,b.v,exp(-Q.DT/(.002+.004*d)));var q=b.x+b.v*Q.DT;b.age+=Q.DT;let R=b.r/Q.H;
  let e=vec2f(.8,0.);let a=soft(q);var n=vec3f(soft(q+e.xyy)-soft(q-e.xyy),soft(q+e.yxy)-soft(q-e.yxy),soft(q+e.yyx)-soft(q-e.yyx));let l=length(n);let r=vec3i(q*4096.);
  if(a<.93&&l>.05){n/=l;let far=(a-.5)/max(l/1.6,.05);if(far<R*1.1){q+=n*min(R*1.1-far,.6);b.v-=n*min(dot(b.v,n),0.);if(h13(r,Q.SEED+31)<Q.DT/.22){b.r=0.;}}}
  if(a<.2||any(q<vec3f(1.05))||any(q>vec3f(N)-1.05)){b.r=0.;}q=clamp(q,vec3f(1.05)+R,vec3f(N)-1.05-R);b.x=q;BUB[g.x]=b;}`);
    // How deep, in steps of two cubes.
    one('deep0', `// writes D\nfn main(${EACH_}){let t=vec3i(g);if(any(t>=DC*4)){return;}let a=of_(t,DC);D[a+DN*3]=D[a+DN*2];var s=0.;var n=0.;var o=1.;for(var j=0;j<8;j++){let q=t*2+vec3i(j&1,(j>>1u)&1,j>>2u);if(any(vec3f(q)<Q.LO)||any(vec3f(q)>vec3f(N-1)-Q.HI)){continue;}let b=at(q);if(F[b+CELLS]<.5&&F[b]<.5){o=0.;break;}if(Q.CALM>0.&&length(U[b+CELLS*2].xyz)*Q.DT>Q.CALM){o=0.;break;}s+=min(F[b],1.5);n+=1.;}if(n>.5&&s<=.8*n){o=0.;}D[a]=o;}`, '4,4,4');
    const LAP = (from: number, to: number, need: string) => `// writes D\nfn main(${EACH_}){let t=vec3i(g);if(any(t>=DC*4)){return;}var m=9.;for(var j=0;j<27&&m>0.;j++){m=min(m,D[of_(clamp(t+vec3i(j%3,(j/3)%3,j/9)-1,vec3i(0),DC*4-1),DC)+DN*${from}]);}let a=of_(t,DC);let had=D[a+DN*${from}];D[a+DN*${to}]=select(had,had+1.,m>${need});}`;
    one('deep1', LAP(0, 1, '.5'), '4,4,4'); one('deep2', LAP(1, 2, '1.5'), '4,4,4');
    // The surface. Particles are put in order by single cubes, and then every small cube near the surface looks at those around it (Zhu and Bridson, 2005).
    both('bin', `${BACK}fn main(${EACH_}){${DROP_}atomicAdd(&SUM[at(vec3i(at_(P[i])))],1);}`);
    one('begin', `// writes SUMS\nfn main(@builtin(global_invocation_id) g:vec3u){let id=g.y*4096u+g.x;if(id>=META[1]){return;}let b=i32(LIST[id]);var s=0;if(b>0){s=i32(OFF[b-1]);}for(var j=b*64;j<b*64+64;j++){let n=SUMS[j];SUMS[j]=s;SUMS[j+CELLS]=s;s+=n;}}`, '1');
    both('put', `// writes IDX\n${BACK}fn main(${EACH_}){${DROP_}IDX[atomicAdd(&SUM[at(vec3i(at_(P[i])))],1)]=i;}`);
    // A drop wider than about a centimetre is torn apart in the air. Where cubes are larger than that, lone particles stand for a spray and are drawn small.
    const t = Math.min(1, Math.max(0, (this.h - 0.005) / 0.015)), LONE = (1.4 - 1 * t).toFixed(3);
    both('skin', `// writes Y\n${GO}${BACK}const R2=${(1 / 2.45 ** 2).toFixed(6)};fn main(${IN}){${BLOCK}if(D[at1(c)+DN*2]>1.5){for(var j=0;j<8;j++){Y[k*8+j]=pack2x16float(vec2f(-1.,2.));}return;}
  // Beside a wall it is as it is a little further in, so that water lies flat against it.
  var some=0;var full=true;for(var j=0;j<27;j++){let q=at(c+vec3i(j%3,(j/3)%3,j/9)-1);some+=SUMS[q]-SUMS[q+CELLS];full=full&&F[q]>.6;}
  // A sheet on the floor that is thinner than a cube has few drops, far from each other. How thick it is there follows from how many lie around, and not from where each of them is, so that it is whole.
  var thin=0.;if(Q.LO.y>.5&&c.y<4&&!full&&Q.THICK<.02){var up=0;for(var j=0;j<9;j++){let q=at(vec3i(c.x+j%3-1,2,c.z+j/3-1));up+=SUMS[q]-SUMS[q+CELLS];}thin=1.-smoothstep(4.,20.,f32(up));}
  var film=array<f32,4>(0.,0.,0.,0.);if(thin>.02){var near=0;for(var n=0;n<25;n++){let q=at(clamp(vec3i(c.x+n%5-2,1,c.z+n/5-2),vec3i(0),N-1));for(var i=SUMS[q+CELLS];i<SUMS[q];i++){near++;let x=at_(P[IDX[i]]).xz;for(var j=0;j<4;j++){let d=x-vec2f(c.xz)-vec2f(vec2i(j&1,j>>1u))*.5-.25;let w=max(0.,1.-dot(d,d)*.2);film[j]+=w*w*w*.0318;}}}some+=near;}
  for(var j=0;j<8;j++){let o=vec3i(j&1,(j>>1u)&1,j>>2u);if(some==0&&!rim(c)){Y[k*8+j]=pack2x16float(vec2f(1.,0.));continue;}if(full&&!rim(c)){Y[k*8+j]=pack2x16float(vec2f(-1.,2.));continue;}
    let p=clamp((vec3f(c)+(vec3f(o)+.5)*.5),vec3f(1.75),vec3f(N)-1.75);let m=vec3i(p);var s=vec4f(0.);for(var n=0;n<27;n++){let q=at(m+vec3i(n%3,(n/3)%3,n/9)-1);for(var i=SUMS[q+CELLS];i<SUMS[q];i++){let d=(at_(P[IDX[i]])-p)*2.;var w=max(0.,1.-dot(d,d)*R2);w*=w*w;s+=vec4f(d*w,w);}}
    var y=vec2f(select(1.,min(length(s.xyz/max(s.w,1e-6))-min(Q.SOFTER*mix(${LONE},.88,smoothstep(.4,2.6,s.w)),1.5),1.),s.w>1e-4),min(s.w,50.));if(thin>.02){let t=film[(j&1)+2*(j>>2u)];let l=(f32(c.y)+(f32(o.y)+.5)*.5-1.-t-.32*smoothstep(.015,.06,t))*2.+(1.-thin)*2.;if(l<y.x){y=vec2f(clamp(l,-1.,1.),max(y.y,8.));}}Y[k*8+j]=pack2x16float(y);}}`);
    /** Solids and walls: how open the three lower sides are, and how far the middle is from a solid, in cubes. */
    one('things', `// writes W\n${WALL}${AXIS}${WORLD}${BODY('BL', 'block')}fn near(p:vec3f)->f32{var r=1e3;let x=world(p);for(var i=0;i<Q.BLN;i++){r=min(r,block(i*${ROWS + 2},x)/Q.H);}return r;}
fn main(${EACH_}){let k=i32(g.y*262144u+g.x);if(k>=CELLS){return;}let c=cellOf(k,B);let p=vec3f(c);var o=vec4f(1.,1.,1.,near(p+.5));for(var i=0;i<3;i++){if(wall(c)||wall(c-AX[i])){o[i]=0.;continue;}var f=vec3f(.5);f[i]=0.;if(o.w<3.){o[i]=clamp(near(p+f)+.5,0.,1.);}if(o[i]<.02){o[i]=0.;}}W[k]=o;}`);
  }

  private seen?: Shot;
  /** The picture that a shape is made of. Only how much there is of it counts. */
  private see(x: Shot) { this.seen = x; const o = new Uint8Array(PICTURE ** 2); for (let j = 0; j < PICTURE; j++) for (let i = 0; i < PICTURE; i++) o[j * PICTURE + i] = x.d[(Math.floor(((j + 0.5) * x.h) / PICTURE) * x.w + Math.floor(((i + 0.5) * x.w) / PICTURE)) * 4 + 3]; this.d.queue.writeBuffer(this.buffer('PIC'), 0, o); }
  step(s: Pool, dt: number) {
    if (s.shot && s.shot !== this.seen) this.see(s.shot);
    const { d, levels, k, twice } = this, { flow } = s, T = Number, t = this.tank, lean = ((t.slope ?? 0) * Math.PI) / 180, born = this.pour(s, dt);
    this.ask(s, dt, [-Math.sin(lean) * flow.gravity, -Math.cos(lean) * flow.gravity, 0], born, T);
    const e = d.createCommandEncoder(), p = e.beginComputePass(); p.setBindGroup(1, this.asks); const { go, by, wide } = this.ways(p), ps = 0, bs = 4, size = (l: Level) => l.b as [number, number, number], two = (n: string) => twice[n][this.turn];
    const sig = JSON.stringify([s.blocks.map((b) => rows(b.shape)), t.sides, t.floor, t.top]); if (sig !== this.solid) { this.solid = sig; wide(this.cells, k.things); }
    if (this.band && this.deep && levels.length > 1 && this.lets.some((l) => l.q.kind === 'pool')) go(k.still, ...size(levels[1])); if (born) wide(born, two('birth')); if (this.steps) by(two('again'), bs);
    /* If the surface was just worked out the drops are in order already, but for the few that came since. */
    if (this.quick && this.sorted && !born) go(k.args, 1); else this.sort(go, by, wide); this.sorted = false;
    by(k.clear, bs); by(two('tell'), ps); by(k.push, bs); if (flow.tension > 0) { by(k.round1, bs); by(k.round2, bs); by(k.bent, bs); by(k.even, bs); if (this.steady > 0) { by(k.even1, bs); by(k.even2, bs); } }
    by(k.task, bs); /* The smallest levels cost a phone more turns than they save. */ const some = levels.findIndex((l) => l.blocks <= 16), last = this.quick && some > 0 ? some : levels.length - 1; for (let i = 1; i <= last; i++) { go(k[`bulk${i - 1}`], ...size(levels[i])); go(k[`join${i - 1}`], ...size(levels[i])); }
    const calm = (i: number, laps: number, first = 0) => { for (let j = 0; j < laps * 2; j++) { const q = k[`calm${i}${(j + first) & 1}`]; if (i) go(q, ...size(levels[i])); else by(q, bs); } }, quick = this.quick, laps = (i: number, n = 1) => { for (let j = 0; j < n; j++) if (i) go(k[`laps${i}`], ...size(levels[i])); else by(k.laps0, bs); }, round = (i: number, end = last) => { if (i === end) { if (quick) laps(i, i > 2 ? 3 : 2); else calm(i, 3); return; } if (quick) laps(i); else calm(i, 2); go(k[`less${i}`], ...size(levels[i + 1])); round(i + 1, end); if (i) go(k[`more${i}`], ...size(levels[i])); else by(k.more0, bs); if (quick) laps(i); else calm(i, 2, 1); };
    if (flow.thick > 0) { by(k.stiff, bs); const n = Math.round(Math.min(quick ? 24 : 60, 5 + 1.4 * Math.sqrt(1 + (8 * flow.thick * dt) / this.h ** 2))); for (let i = 0; i < n; i++) { by(k.drags, bs); by(k.drawn, bs); } by(k.thick, bs); }
    if (this.crowd > 0) { by(k.crowd, bs); /* Crowding is a matter of close neighbours. */ round(0, quick ? Math.min(2, last) : undefined); by(k.apart, bs); } by(k.told, bs); for (let i = 0; i < Math.max(1, Math.round(flow.rounds)); i++) round(0);
    by(k.free, bs); by(k.reach1, bs); by(k.reach2, bs); by(k.reach1, bs); by(two('move'), ps); if (this.air > 0) { by(two('trap'), ps); wide(BUBBLES, k.fizz); } /* What flows in comes last. Its first way lies behind it then, and no gap is left at the mouth. */ if (born && this.lets.some((l) => l.fresh > 0)) wide(born, two('flows')); if (this.some) go(two('joins'), this.some / 64); if (levels.length > 1 && this.band && this.deep) { const n = size(levels[1]); go(k.deep0, ...n); go(k.deep1, ...n); go(k.deep2, ...n); }
    p.end(); d.queue.submit([e.finish()]); this.steps++; this.time += dt; /* Whoever keeps moments has to know, too. */ if (this.quick || this.steps % 5 === 0) this.listen();
  }
  /** Puts the particles in order, block by block, leaves out those that are gone, and lists the blocks that matter. */
  private sort(go: Go, by: By, wide: (many: number, q: Kernel) => void) {
    const { k, twice } = this, blocks = this.levels[0].blocks; go(k.keep, 1); go(k.args, 1); wide(Math.max(blocks + 1, 64), k.none); by(twice.count[this.turn], 0); wide(blocks, k.mark); go(k.up, blocks / 256 / 64); go(k.all, 1); go(k.down, blocks / 256 / 64); by(twice.place[this.turn], 0); this.turn = 1 - this.turn; wide(blocks, k.list); go(k.args, 1);
  }
  /** What every program of this simulation begins with, and how many cubes there is room for. */ head = ''; get room() { return this.cells; }
  /** Lets someone else add lists and programs of its own that go over the blocks. */
  more(f: (kit: { store: Kit['store']; kernelAs: (name: string, code: string, size?: string) => void }, IN: string, BLOCK: string) => void) { f({ store: (...a) => this.kit.store(...a), kernelAs: (name, code, size) => { this.k[name] = this.kit.kernel(code, size); } }, '@builtin(workgroup_id) wg:vec3u,@builtin(local_invocation_index) li:u32', BLOCKED); }
  /** Changes when it begins anew. */ get life() { return this.era; }
  private one?: GPUCommandEncoder; private open() { return this.one ?? this.d.createCommandEncoder(); } private close(e: GPUCommandEncoder) { if (e !== this.one) this.d.queue.submit([e.finish()]); }
  /** Hands over all that a picture takes in one go: each time costs a phone a wait. */
  together(f: (e: GPUCommandEncoder) => void) { const e = (this.one = this.d.createCommandEncoder()); try { f(e); } finally { this.one = undefined; } this.d.queue.submit([e.finish()]); }
  /** Runs such programs, one after the other, over all blocks with water, after it has emptied one list. */
  sees(names: string[], empty: string) { const e = this.open(); e.clearBuffer(this.buffer(empty)); const p = e.beginComputePass(); p.setBindGroup(1, this.asks); const { by } = this.ways(p); names.forEach((x) => by(this.k[x], 4)); p.end(); this.close(e); }
  /** Works out the surface as it is now, into `Y`: two halves for each small cube, how far the surface is in small cubes, below 0 in the water, and how many particles say so. */
  skin(drop = 1, /** Whether thin streams are put into it. */ whole = true, /** How many seconds ago it should be, for a picture that is lit for a while. Everything goes back the way it came. */ back = 0) {
    const { d, k, twice } = this; d.queue.writeBuffer(this.params, 120, new Float32Array([drop])); d.queue.writeBuffer(this.params, 144, new Float32Array([-back])); if (whole && this.redraw) this.redraw(back); const e = this.open(); let p = e.beginComputePass(); p.setBindGroup(1, this.asks); const { go, by, wide } = this.ways(p); this.sort(go, by, wide); p.end(); e.clearBuffer(this.buffer('SUMS'), 0, this.cells * 8); /* Blocks that have just run dry are gone over once more, so nothing old stays if this is done in every step. */ if (!this.quick || this.steps !== this.shown + 1) e.clearBuffer(this.buffer('Y')); this.shown = this.steps;
    p = e.beginComputePass(); p.setBindGroup(1, this.asks); this.sorted = !back; const w = this.ways(p); w.by(twice.bin[this.turn], 0); w.by(k.begin, 4); w.by(twice.put[this.turn], 0); w.by(twice.skin[this.turn], 4); if (whole && this.line) { const x = Math.ceil((Math.ceil(this.line.r + 2) * 2) / 4); w.go(k.stamp, x, this.n[1] / 2, x); } p.end(); this.close(e);
  }
  private screen?: { pipe: GPURenderPipeline; group: GPUBindGroup };
  /** Draws the surface into a canvas as numbers, layer beside layer as `grid` says, so that WebGL can take it from there: how far it is in red and green, how many particles say so in blue. */
  onto(c: GPUCanvasContext, grid: Grid) {
    const { d } = this; if (!this.screen) { const module = d.createShaderModule({ code: `@group(0) @binding(0) var<storage,read> Y:array<u32>;@vertex fn vs(@builtin(vertex_index) i:u32)->@builtin(position) vec4f{return vec4f(f32(i&1u)*4.-1.,f32(i>>1u)*4.-1.,0.,1.);}
@fragment fn fs(@builtin(position) at:vec4f)->@location(0) vec4f{let M=vec3i(${grid.n});let B=vec3i(${this.b});let f=vec2i(at.xy);let t=f/M.xy;let c=vec3i(f-t*M.xy,t.y*${grid.t[0]}+t.x);var v=vec2f(1.,0.);if(c.z<M.z){let e=c>>vec3u(1u);let q=e>>vec3u(2u);let l=e&vec3i(3);let o=c&vec3i(1);let y=Y[((q.x+B.x*(q.y+B.y*q.z))*64+l.x+4*l.y+16*l.z)*8+o.x+2*o.y+4*o.z];if(y!=0u){v=unpack2x16float(y);}}let n=u32(clamp(v.x*.5+.5,0.,1.)*65535.+.5);return vec4f(f32(n>>8u)/255.,f32(n&255u)/255.,select(min(v.y/8.4,.95),1.,v.y>55.),1.);}` }), pipe = d.createRenderPipeline({ layout: 'auto', vertex: { module, entryPoint: 'vs' }, fragment: { module, entryPoint: 'fs', targets: [{ format: 'rgba8unorm' }] } }); this.screen = { pipe, group: d.createBindGroup({ layout: pipe.getBindGroupLayout(0), entries: [{ binding: 0, resource: { buffer: this.buffer('Y') } }] }) }; }
    const e = d.createCommandEncoder(), p = e.beginRenderPass({ colorAttachments: [{ view: c.getCurrentTexture().createView(), loadOp: 'clear', storeOp: 'store' }] }); p.setPipeline(this.screen.pipe); p.setBindGroup(0, this.screen.group); p.draw(3); p.end(); d.queue.submit([e.finish()]);
  }
  private told?: { pipe: GPURenderPipeline; group: GPUBindGroup };
  /** Draws the bubbles into a canvas as numbers, two points for each: across and up, then deep and how big, as shares of the box and of 8 mm. */
  list(c: GPUCanvasContext, wide: number) {
    const { d } = this; if (!this.told) { const module = d.createShaderModule({ code: `struct Bub{x:vec3f,r:f32,v:vec3f,age:f32};@group(0) @binding(0) var<storage,read> BUB:array<Bub>;@vertex fn vs(@builtin(vertex_index) i:u32)->@builtin(position) vec4f{return vec4f(f32(i&1u)*4.-1.,f32(i>>1u)*4.-1.,0.,1.);}
fn two(x:f32)->vec2f{let n=u32(clamp(x,0.,1.)*65535.+.5);return vec2f(f32(n>>8u),f32(n&255u))/255.;}@fragment fn fs(@builtin(position) at:vec4f)->@location(0) vec4f{let f=vec2u(at.xy);let i=f.y*${wide}u+f.x;let b=BUB[i/2u];if((i&1u)==0u){return vec4f(two(b.x.x/${this.n[0]}.),two(b.x.y/${this.n[1]}.));}return vec4f(two(b.x.z/${this.n[2]}.),two(b.r/.008));}` }), pipe = d.createRenderPipeline({ layout: 'auto', vertex: { module, entryPoint: 'vs' }, fragment: { module, entryPoint: 'fs', targets: [{ format: 'rgba8unorm' }] } }); this.told = { pipe, group: d.createBindGroup({ layout: pipe.getBindGroupLayout(0), entries: [{ binding: 0, resource: { buffer: this.buffer('BUB') } }] }) }; }
    const e = d.createCommandEncoder(), p = e.beginRenderPass({ colorAttachments: [{ view: c.getCurrentTexture().createView(), loadOp: 'clear', storeOp: 'store' }] }); p.setPipeline(this.told.pipe); p.setBindGroup(0, this.told.group); p.draw(3); p.end(); d.queue.submit([e.finish()]);
  }
  private news?: { pipe: GPURenderPipeline; groups: GPUBindGroup[] };
  /** Draws what white water has to know into a canvas as numbers: for each cube, row by row, its speeds, how full it is, what was squeezed out of it and how far a solid is, in three points. Then come `few` of the drops with place and speed, in three points as well. Speeds are shares of `most` cubes a second. */
  tell(c: GPUCanvasContext, wide: number, few: number, most: number) {
    const { d, n } = this; if (!this.news) { const u = (name: string) => `var<storage,read> ${name}`, module = d.createShaderModule({ code: `struct Drop{x:vec3f,air:f32,v:vec3f,age:f32,c:vec4u};@group(0) @binding(0) ${u('U')}:array<vec4f>;@group(0) @binding(1) ${u('F')}:array<f32>;@group(0) @binding(2) ${u('R')}:array<f32>;@group(0) @binding(3) ${u('W')}:array<vec4f>;@group(0) @binding(4) ${u('P')}:array<Drop>;@group(0) @binding(5) ${u('META')}:array<u32>;
@vertex fn vs(@builtin(vertex_index) i:u32)->@builtin(position) vec4f{return vec4f(f32(i&1u)*4.-1.,f32(i>>1u)*4.-1.,0.,1.);}fn two(x:f32)->vec2f{let n=u32(clamp(x,0.,1.)*65535.+.5);return vec2f(f32(n>>8u),f32(n&255u))/255.;}fn go(x:f32)->vec2f{return two(x/${most.toFixed(2)}*.5+.5);}
const N=vec3i(${n});const B=vec3i(${this.b});@fragment fn fs(@builtin(position) at:vec4f)->@location(0) vec4f{let f=vec2i(at.xy);let i=f.y*${wide}+f.x;let k=i/3;let j=i%3;let all=N.x*N.y*N.z;
  if(k<all){let c=vec3i(k%N.x,(k/N.x)%N.y,k/(N.x*N.y));let q=c>>vec3u(2u);let l=c&vec3i(3);let a=(q.x+B.x*(q.y+B.y*q.z))*64+l.x+4*l.y+16*l.z;let v=U[a+${this.cells * 2}].xyz;if(j==0){return vec4f(go(v.x),go(v.y));}if(j==1){return vec4f(go(v.z),two(F[a]*.5));}return vec4f(go(R[a]),two((W[a].w+2.)/16.));}
  let g=k-all;if(g>=${few}){return vec4f(0.);}let m=min(META[0],arrayLength(&P));if(m<${few}u){return vec4f(0.);}let p=P[u32((f32(g)+.5)*f32(m)/${few}.)];if(p.x.x<0.){return vec4f(0.);}if(j==0){return vec4f(two(p.x.x/f32(N.x)),two(p.x.y/f32(N.y)));}if(j==1){return vec4f(two(p.x.z/f32(N.z)),go(p.v.x));}return vec4f(go(p.v.y),go(p.v.z));}` }), pipe = d.createRenderPipeline({ layout: 'auto', vertex: { module, entryPoint: 'vs' }, fragment: { module, entryPoint: 'fs', targets: [{ format: 'rgba8unorm' }] } }); this.news = { pipe, groups: this.drops.map((P) => d.createBindGroup({ layout: pipe.getBindGroupLayout(0), entries: [this.buffer('U'), this.buffer('F'), this.buffer('R'), this.buffer('W'), P, this.meta].map((buffer, binding) => ({ binding, resource: { buffer } })) })) }; }
    const e = d.createCommandEncoder(), p = e.beginRenderPass({ colorAttachments: [{ view: c.getCurrentTexture().createView(), loadOp: 'clear', storeOp: 'store' }] }); p.setPipeline(this.news.pipe); p.setBindGroup(0, this.news.groups[this.turn]); p.draw(3); p.end(); d.queue.submit([e.finish()]);
  }
  /** How many drops and blocks there were a moment ago, for a film that plays. */ heard?: { drops: number; blocks: number; came: number; at: number }; /** How many ever came in. */ private came = 0; private ears: { b: GPUBuffer; busy: boolean }[] = []; private era = 0;
  private listen() {
    if (this.ears.length < 3) this.ears.push({ b: this.d.createBuffer({ size: 8, usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ }), busy: false }); const ear = this.ears.find((x) => !x.busy), { era, came, steps } = this; if (!ear) return; ear.busy = true; const e = this.d.createCommandEncoder(); e.copyBufferToBuffer(this.meta, 0, ear.b, 0, 8); this.d.queue.submit([e.finish()]);
    ear.b.mapAsync(GPUMapMode.READ).then(() => { const [drops, blocks] = new Uint32Array(ear.b.getMappedRange()); ear.b.unmap(); ear.busy = false; if (era === this.era && blocks) this.heard = { drops, blocks, came, at: steps }; }, () => { ear.busy = false; });
  }
  private ways(p: GPUComputePassEncoder) {
    const go: Go = (q, x, y = 1, z = 1) => { p.setPipeline(q.pipe); p.setBindGroup(0, q.group); p.dispatchWorkgroups(Math.ceil(x), Math.ceil(y), Math.ceil(z)); }, wide = (many: number, q: Kernel) => { const a = Math.ceil(many / 64); go(q, Math.min(a, 4096), Math.ceil(a / 4096)); }, { heard } = this;
    /* A browser checks every turn that takes its size from a list with a turn of its own. While a film plays the size is what was heard a moment ago, with much room to grow, and what is too many ends at once. */
    const by: By = (q, at) => { if (this.quick && heard) { if (at) wide(Math.min(heard.blocks * 1.5 + 128, this.levels[0].blocks) * 64, q); else wide(Math.min((heard.drops + this.came - heard.came) * 1.5 + 20000, this.cap), q); return; } p.setPipeline(q.pipe); p.setBindGroup(0, q.group); p.dispatchWorkgroupsIndirect(this.args, at * 4); };
    return { go, by, wide };
  }
  /** Whether water drags air in. */ bubbly = true; /** From what speed on air is dragged in, in metres a second. A smooth stream goes in without a bubble where a rough one foams. 0 is never. */ air = 0;
  /** Whether what is deep under water is left to the grid. In steps so long that water falls through ten cubes at once, waves would reach down to where no drops are, and show it. */ private deep = true; band = true;
  /** Where solid things were in the last step, which tells how fast they go. */ private stood = new Map<string, { pos: V3; turn: V3 }>();
  /** Lets water in, as a list of how many each source brings now. */
  private lets: { q: Source; shape: Shape; now: number; first: number; fresh: number; level: number[]; seed: number; /** Still water lies in this many layers, so that its surface is flat. */ rows: number }[] = [];
  /** The source that is a thread now, and that thread. */ private spun?: Source; private thread?: Stream; private joined = 0; private redraw?: (back: number) => void; private some = 0; /** Whether a thin stream is a thread of its own, and how wide it is in small cubes, where it stands and how far down it reaches. */ threads = true; line?: { x: number; z: number; r: number; low: number };
  /** Lets a thin stream fall by itself, down to a little above the water, where its drops join the rest. */
  private stream(s: Pool, dt: number) {
    const q = this.threads ? s.sources.find((x) => Stream.fits(x, s.flow, this.h)) : undefined; this.spun = q; this.some = 0; if (!q) { this.thread = undefined; this.line = undefined; this.redraw = undefined; return; } const { h, d } = this, pool = s.sources.reduce((a, x) => (x.kind === 'pool' ? Math.max(a, x.much) : a), 0), over = Math.max(4 * h, 0.008);
    const top = s.blocks.reduce((a, b) => { const e = Math.hypot(...b.shape.size); return Math.hypot(b.shape.pos[0] - q.shape.pos[0], b.shape.pos[2] - q.shape.pos[2]) < e + q.shape.size[0] ? Math.max(a, b.shape.pos[1] + e) : a; }, pool); this.thread ??= new Stream(!this.quick); const l = this.thread.step(q, s.flow, dt, top + over, over + (top === pool && pool > 0 ? Math.min(0.012, pool / 2) : 0)), a = new ArrayBuffer((Math.min(JOINS, 64 + Math.ceil(l.reduce((x, y) => x + y.much, 0) / h ** 3) * EACH * 2) + 1) * 48), f = new Float32Array(a), i = new Uint32Array(a); let n = 0; const most = a.byteLength / 48 - 1;
    for (const x of l) { this.joined += (x.much / h ** 3) * EACH; const many = Math.min(most - n, Math.floor(this.joined)); this.joined -= Math.floor(this.joined); for (let j = 0; j < many; j++) { this.born++; const u = (k: number) => { const v = (this.born * k) % 1; return v; }, w = Math.sqrt(u(0.7548776662)) * x.r, t = 2 * Math.PI * u(0.5698402910), o = (++n) * 12, e = (u(0.6180339887) - 0.5) * h; f.set([(x.x[0] + w * Math.cos(t) + this.size[0] / 2) / h + 1, (x.x[1] + e) / h + 1, (x.x[2] + w * Math.sin(t) + this.size[2] / 2) / h + 1, 0, ...x.v.map((y) => y / h), 0], o); } }
    const { flow } = s, M = this.n.map((x) => x * 2), mid: [number, number] = [(q.shape.pos[0] + this.size[0] / 2) / (h / 2) + 2, (q.shape.pos[2] + this.size[2] / 2) / (h / 2) + 2], to = new Float32Array(LINES * 8), { r, low } = this.thread.shape(q, flow, h / 2, M[1], mid, to); this.line = { x: mid[0], z: mid[1], r, low }; this.some = n; this.came += n; const { thread } = this; this.redraw = (back) => { thread.shape(q, flow, h / 2, M[1], mid, to, back); d.queue.writeBuffer(this.buffer('LINE'), 0, to); };
    const wide = Math.ceil(r + 2) * 2; f.set([Math.floor(mid[0]) - wide / 2, 0, Math.floor(mid[1]) - wide / 2, 0, wide], 0); i[8] = n; d.queue.writeBuffer(this.buffer('LINE'), 0, to); d.queue.writeBuffer(this.buffer('NEW'), 0, a);
  }
  private pour(s: Pool, dt: number) {
    const t = this.tank, lean = ((t.slope ?? 0) * Math.PI) / 180, up = [Math.sin(lean), Math.cos(lean)]; this.lets = []; let all = 0; this.stream(s, dt); if (s.sources.some((q) => q.kind === 'fill' && q.melt)) this.band = false; for (const q of s.sources) if (q.on && q.kind === 'pool') this.deep = this.quick ? Math.min(q.much, this.size[1]) / this.h > 20 || /* A pool that takes up all the room there is would leave none for what falls into it. */ (Math.min(q.much, this.size[1]) * this.size[0] * this.size[2] * EACH) / this.h ** 3 > this.cap * 0.6 : (dt * Math.sqrt(2 * s.flow.gravity * this.size[1])) / this.h < 10; const rough = s.sources.reduce((a, q) => (q.on && q.kind === 'flow' ? Math.max(a, (q.wild ?? 0) * 0.09) : q.on && q.kind !== 'pool' ? 1 : a), 0); this.air = this.bubbly ? 0.785 * (1 + 3.375 * Math.exp(-70 * rough)) : 0;
    s.sources.forEach((q, i) => {
      if (!q.on || q.kind === 'wave' || q === this.spun || this.lets.length >= SOURCES) return; const pool = q.kind === 'pool', shape = pool ? this.still(q.much) : q.kind === 'flow' ? this.stout(q.shape) : q.shape, filled = pool ? 1 : (s.filled ?? 1), room = (roomOf(shape, filled) / this.h ** 3) * EACH, layers = pool && !lean ? Math.max(1, Math.round((Math.min(q.much, this.size[1]) / this.h) * 2)) : 0, many = layers ? layers * 4 * (this.n[0] - 2) * (this.n[2] - 2) : pool ? room : q.kind === 'fill' ? room * Math.min(1, q.much) : (room * Math.hypot(...q.push) * dt * q.much) / Math.max(this.h, longOf(shape, q.push, filled));
      this.owed[i] = (this.owed[i] ?? 0) + many; const now = Math.min(this.cap, Math.floor(this.owed[i])); this.owed[i] -= Math.floor(this.owed[i]); if (now < 1) return;
      this.lets.push({ q, shape, now, first: this.born, fresh: q.kind === 'flow' ? dt : 0, level: pool ? [up[0], up[1], 0, up[1] * q.much - (up[0] * this.size[0]) / 2] : [0, 0, 0, 1], seed: Math.round(s.seed) + i * 7, rows: layers }); this.born = (this.born + now) % 2 ** 24; all += now;
    }); this.came += all; return all;
  }
  private stout(s: Shape): Shape { return s.kind === 'picture' ? s : { ...s, size: s.size.map((x) => Math.max(x, this.h * 1.9)) as V3 }; }
  private still(high: number): Shape { const [x, y, z] = this.size, top = Math.min(y, high); return { kind: 'box', pos: [0, top / 2, 0], size: [x / 2, top / 2, z / 2], turn: [0, 0, 0], soft: 0, rough: 0, grain: 1, pace: 0 }; }
  private ask(s: Pool, dt: number, G: V3, born: number, T: (b: boolean) => number) {
    const { flow } = s, t = this.tank, a = new ArrayBuffer(4096), f = new Float32Array(a), i = new Int32Array(a), waves = s.sources.filter((q) => q.on && q !== this.spun && (q.kind === 'wave' || (q.kind === 'flow' && q.shape.kind !== 'picture'))).slice(0, WAVES);
    const thick = (flow.thick * dt) / this.h ** 2, low = 1 / Math.sqrt(1 + 8 * thick), high = Math.sqrt(3);
    const pull = flow.tension > 0 ? (Math.min(flow.tension, (this.free * this.h ** 3) / (10 * Math.PI * dt * dt)) * dt) / this.h ** 3 : 0;
    f.set([...G, dt, T(t.sides), T(t.floor), T(t.sides), this.h, T(t.sides), T(t.top), T(t.sides), this.time, ...this.size], 0); i[15] = Math.round(s.seed); f.set([flow.lively, flow.drag, pull, this.crowd, EACH, Math.cos(((flow.angle ?? 60) * Math.PI) / 180), (pull * dt * this.steady) / 2, this.air], 16); i.set([born, this.lets.length, waves.length, Math.min(FORCES, s.forces.length), Math.min(DRAINS, s.drains.length), Math.min(BLOCKS, s.blocks.length)], 24); f.set([0, 0.25], 30);
    f.set([thick, 4 / (low + high) ** 2, ((high - low) / (high + low)) ** 2, this.quick ? 1 : 0, 0, 0, 0, 0], 32); let at = 40; const put = (l: number[][], each: number, most: number) => { l.slice(0, most).forEach((x, j) => f.set(x, at + j * each * 4)); at += each * most * 4; };
    put(this.lets.map((l) => [...rows(l.shape), ...l.q.push.map((x) => x / this.h), l.first, l.now, l.fresh, l.q.air ?? 0, l.q.kind === 'fill' ? (l.q.melt ?? 0) : 0, ...l.level, l.seed, l.q.kind === 'flow' ? (l.q.wild ?? 0) : 0, l.q.kind === 'pool' && this.band && this.deep ? 1 : 0, l.rows]), SRC, SOURCES);
    put(waves.map((q) => [...rows(q.kind === 'flow' ? this.stout(q.shape) : q.shape), ...q.push.map((x) => (x * (q.kind === 'flow' ? 1 : q.much)) / this.h), q.kind === 'flow' ? 2 + (q.wild ?? 0) : Math.sin((this.time * 2 * Math.PI) / Math.max(0.05, q.beat ?? 2))]), ROWS + 1, WAVES);
    put(s.forces.map((x) => [...x.pos, FORCE_KINDS.indexOf(x.kind), ...x.dir, x.radius, x.power, x.grain, x.pace, 0]), 3, FORCES); put(s.drains.map((x) => rows(x.shape)), ROWS, DRAINS); put(s.blocks.map((x) => { const was = this.stood.get(x.id), r = turned(x.shape.turn), v = was ? x.shape.pos.map((y, j) => (y - was.pos[j]) / dt / this.h) : [0, 0, 0], w = [0, 0, 0]; if (was) { const q = turned(was.turn); for (let j = 0; j < 3; j++) { const a = q[j], b = r[j]; w[0] += (a[1] * b[2] - a[2] * b[1]) / 2 / dt; w[1] += (a[2] * b[0] - a[0] * b[2]) / 2 / dt; w[2] += (a[0] * b[1] - a[1] * b[0]) / 2 / dt; } } return [...rows(x.shape), ...v, 0, ...w, 0]; }), ROWS + 2, BLOCKS); this.stood = new Map(s.blocks.map((x) => [x.id, { pos: x.shape.pos, turn: x.shape.turn }])); this.d.queue.writeBuffer(this.params, 0, a);
  }
  /** Fewer, larger turns for the pressure, for a film that plays. */ quick = false; /** How much stronger surface tension may be than what is calm with steps this long. */ free = 24; /** How much of the pull counts on the end of the step. */ steady = 1; /** How much of the crowding is undone in each step. */ crowd = 0.5;
}
const rows = (s: Shape): number[] => { const r = turned(s.turn); return [SHAPE_KINDS.indexOf(s.kind), s.soft, s.rough, s.grain, ...s.pos, s.pace, ...r[0], 0, ...r[1], 0, ...r[2], 0, ...s.size, 0]; };
export type { Force };
