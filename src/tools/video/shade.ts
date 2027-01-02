import { AXES, dialId, inputsOf, moreDials, optsOf, outputsOf, scriptOf, shaderOf, sockDials, type Bundle, type Ctx, type Shader, type Sock, type SockKind } from './shaders';
import { SURFACE, partsFor } from './shadelib';
import type { ColourNode } from './nodes';
import { isWaterPicture } from './water/nodes';
import { isClothPicture, printsOf } from './cloth/nodes';
import { isScenePicture, picsOf } from './render/nodes';
import { isFire, isFirePicture, pictured, showOf, skinned, type FireStep, type Skinned } from './fire/nodes';
import { apart } from './fire/look';

/** Turns shader nodes that are wired together into one program for the graphics card. Wires are written as `node` or `node:output`. */
const IN = 'in';
type Node = ColourNode & { from: string[] };
/** The node a wire comes from. */
export const bare = (ref: string) => { const i = ref.indexOf(':'); return i < 0 ? ref : ref.slice(0, i); };
export const portOf = (ref: string) => { const i = ref.indexOf(':'); return i < 0 ? '' : ref.slice(i + 1); };
export const stem = (id: string) => id.replace(/_[fvcs]$/, '');
/** The output a wire comes from. When the type of the node changed, its wires stay with the output that took the place of the old one. */
export const outletOf = (n: ColourNode, port?: string): Sock | undefined => { const l = outputsOf(n as { v: Record<string, number> }); return port ? l.find((x) => x.id === port) ?? l.find((x) => stem(x.id) === stem(port)) ?? l[0] : l[0]; };
/** What is wired into an input. */
export const wireOf = (n: ColourNode, id: string): string | undefined => { const w = n.ins; if (!w) return undefined; if (w[id]) return w[id]; if (!/_[fvcs]$/.test(id)) return undefined; const k = Object.keys(w).find((x) => x !== id && /_[fvcs]$/.test(x) && stem(x) === stem(id)); return k ? w[k] : undefined; };
/** The wires that count in the state the node is in. */
export const wiresOf = (n: ColourNode): string[] => (n.kind === 'shade' ? inputsOf(n).map((i) => wireOf(n, i.id)).filter((x): x is string => !!x) : []);
const tidy = (n: ColourNode, port: string) => { const o = outletOf(n, port), first = outputsOf(n)[0]; return !o || o.id === first?.id ? n.id : `${n.id}:${o.id}`; };

/** Whether what comes out of a wire can be looked at. */
export const givesPicture = (n: ColourNode, port = '') => 'fvcsw'.includes(outletOf(n, port)?.t ?? '-');
/** Whether a wire may go into an input. No node means the clip. */
export const suits = (a: ColourNode | undefined, port: string, to: SockKind) => { if (!a || a.kind !== 'shade') return 'fvcsp'.includes(to); const t = outletOf(a, port)?.t; return !!t && (t === to || ('fvc'.includes(t) && 'fvcs'.includes(to)) || (to === 'p' && 'fvcsw'.includes(t)) || (to === 't' && t === 'f')); };
/** The input that a new wire goes to when nobody chose one: one of the same kind, if it can be a free one. */
export const entry = (n: ColourNode, a?: ColourNode, port = ''): string | undefined => { const t = a?.kind === 'shade' ? outletOf(a, port)?.t ?? 'c' : 'c', best = n.op === 'material' && t !== 'v' ? 's' : t, l = inputsOf(n).filter((i) => suits(a, port, i.t) && i.t !== 'p'), p = inputsOf(n).find((i) => i.t === 'p'); const free = (i: Sock) => (wireOf(n, i.id) ? 4 : 0), near = (i: Sock) => (i.t === best ? 0 : i.t === 's' || best === 's' ? 2 : i.t === 'f' ? 3 : 1); return (p && t !== 'v' && t !== 'f' ? p : [...l].sort((x, y) => free(x) + near(x) - free(y) - near(y))[0])?.id; };
/** The wire that takes the place of a node when it goes: what was wired into it and is most like what came out. */
export const through = (n: ColourNode, port = ''): string | undefined => { const t = outletOf(n, port)?.t, l = inputsOf(n).filter((i) => wireOf(n, i.id) && (i.t === t || ('fvcs'.includes(i.t) && 'fvcs'.includes(t ?? '-') && (i.t === 's') === (t === 's')) || (t === 's' && i.t === 'c'))); const i = l.find((x) => x.t === t) ?? l[0]; return i && wireOf(n, i.id); };
/** Whether a node changes a picture that goes through it. Others only make something, and wait to be wired. */
export const passes = (n: ColourNode) => { const o = outletOf(n)?.t; return (o === 'c' || o === 's') && inputsOf(n).some((i) => i.t === 'c' || i.t === 's') && shaderOf(n.op).group !== 'Shader texture'; };

const GL: Partial<Record<SockKind, string>> = { f: 'float', v: 'vec3', c: 'vec3', s: 'Sh' }, ZERO: Partial<Record<SockKind, string>> = { f: '0.', v: 'vec3(0.)', c: 'vec3(0.)', s: 'Sh(vec3(0.),vec3(0.),0.)' };
/** From one kind of value to another. */
const turn = (x: string, a: SockKind, b: SockKind): string => {
  if (a === b || !GL[b]) return x; if (!GL[a]) return ZERO[b]!;
  if (a === 's') { const y = `(${x}.c+${x}.t*behind(Q).rgb)`; return b === 'f' ? `lu(${y})` : y; }
  if (b === 's') return `lit(${a === 'f' ? `vec3(${x})` : x})`;
  if (a === 'f') return `vec3(${x})`; if (b === 'f') return a === 'c' ? `lu(${x})` : `dot(${x},vec3(.3333333))`; return x;
};

type Slot = { n: number; at: number; keys: string[]; rest: number[]; light?: boolean; ran?: boolean };
export type Pic = { ref: string; /** Smaller versions of it are read too. */ small?: boolean } | { curve: number };
export interface Built { code: string; slots: Slot[]; room: number; pics: Pic[]; /** Changes by itself. */ moves: boolean; scripts: number }
/** Shader nodes that one program does the work of. */
export interface Group { key: string; nodes: ColourNode[]; built: Built; plain: () => Built; /** What takes the place of the clip, in graphs that were joined. */ base?: string; /** It is no program but a picture of a fire. */ fire?: FireStep & { /** What of the picture counts: how see-through it is, how bright or how dark. */ by: number } }
interface Piece { gives: string[]; code: string }
interface Scope { lines: string[]; memo: Map<string, Record<string, unknown>>; kept: Map<string, string>; world: boolean; sunk: boolean; n: number }

/* What the programs stand on. A piece is only taken when its name turns up. */
const pieces = (code: string): Piece[] => code.split(/\n(?=(?:struct|void|float|vec[234]|mat3|Sh) \w+(?:\(|\{))/).map((c) => ({ gives: [/^\w+ (\w+)/.exec(c)![1]], code: c }));
const surface = pieces(SURFACE), EARLY = ['Sh', 'lit', 'shmix', 'fre', 'f0of', 'perp'], early = surface.filter((p) => EARLY.includes(p.gives[0])), late = surface.filter((p) => !EARLY.includes(p.gives[0]));
const BASE = pieces(`vec4 tap(sampler2D t,vec2 q){return textureLod(t,q,max(0.,log2(float(textureSize(t,0).x)/W.x)));}
vec4 near(sampler2D t,vec2 q){ivec2 s=textureSize(t,0);return texelFetch(t,clamp(ivec2(floor(q*vec2(s))),ivec2(0),s-1),0);}
vec4 cubic(sampler2D t,vec2 q){vec2 s=vec2(textureSize(t,0)),p=q*s-.5,f=fract(p),i=p-f;vec2 a=f*f,b=a*f,w0=(1.-3.*f+3.*a-b)/6.,w1=(4.-6.*a+3.*b)/6.,w2=(1.+3.*f+3.*a-3.*b)/6.,w3=b/6.,g0=w0+w1,g1=w2+w3,h0=(w1/g0-.5+i)/s,h1=(w3/g1+1.5+i)/s;return (tap(t,h0)*g0.x+tap(t,vec2(h1.x,h0.y))*g1.x)*g0.y+(tap(t,vec2(h0.x,h1.y))*g0.x+tap(t,h1)*g1.x)*g1.y;}
vec4 shot(sampler2D t,vec2 q,int e,int k){if(e==2&&(min(q.x,q.y)<0.||max(q.x,q.y)>1.))return vec4(0.);if(e==0)q=fract(q);else if(e==3)q=1.-abs(mod(q,2.)-1.);else q=clamp(q,0.,1.);return k==1?near(t,q):k==2?cubic(t,q):tap(t,q);}
vec3 bent(sampler2D t,vec3 c){vec3 x=clamp(c,0.,1.)*.99609375+.001953125;x=vec3(textureLod(t,vec2(x.r,.16667),0.).a,textureLod(t,vec2(x.g,.16667),0.).a,textureLod(t,vec2(x.b,.16667),0.).a);x=clamp(x,0.,1.)*.99609375+.001953125;return vec3(textureLod(t,vec2(x.r,.16667),0.).r,textureLod(t,vec2(x.g,.16667),0.).g,textureLod(t,vec2(x.b,.16667),0.).b);}
vec3 bent3(sampler2D t,vec3 c){vec3 x=clamp(c,0.,1.)*.99609375+.001953125;return vec3(textureLod(t,vec2(x.r,.16667),0.).r,textureLod(t,vec2(x.g,.16667),0.).g,textureLod(t,vec2(x.b,.16667),0.).b);}
vec2 toq(vec2 p){return p/KK*.5+.5;}
vec3 turned(vec3 v){vec3 a=perp(N0);return normalize(a*v.x+cross(N0,a)*v.y+N0*v.z);}
mat3 facing(vec3 z){z=normalize(z+1e-6);vec3 a=perp(z);return mat3(a,cross(z,a),z);}
vec4 CLIP(vec2 q){return min(q.x,q.y)<0.||max(q.x,q.y)>1.?vec4(0.):tap(uIN,q);}
vec3 behindsoft(){vec3 s=vec3(0.);for(int i=0;i<12*ONE;i++){float t=float(i)*2.39996;s+=behind(Q+vec2(cos(t),sin(t))*sqrt(float(i)+.5)*.02/KK).rgb;}return s/12.;}
vec3 rounded(vec3 n,float r){vec2 g=vec2(0.);for(int i=0;i<24*ONE;i++){float t=float(i)*2.39996;vec2 d=vec2(cos(t),sin(t));g+=d*(1.-CLIP(Q+d*r*sqrt((float(i)+.5)/24.)/KK*.5).a);}return normalize(n+vec3(g/8.,0.));}`);
/** Light on what the Displacement makes. Without one there is nothing in the way. */
const HILLS = pieces(`vec3 slope(vec2 o){float e=max(PX*1.5,.002);vec3 h=vec3(0.);for(int i=0;i<3*ONE;i++)h[i]=HT(o+vec2(i==1?e:0.,i==2?e:0.));return turned(vec3((h.x-h.yz)/e,1.));}
float shadow(vec3 p,int l,float s){vec2 o=p.xy-PO.xy;float h=HT(o),m=0.,j=h1(gl_FragCoord.xy);vec3 d=LD[l];for(int i=0;i<18*ONE;i++){float t=.6*pow((float(i)+j)/18.,1.6)+PX;m=max(m,(HT(o+d.xy*t)-h-d.z*t)/(t*(LS[l]*s+.04)));}return clamp(1.-m,0.,1.);}
vec4 ray(vec3 p,vec3 d,float l){float a=0.;for(int i=1;i<=40*ONE;i++){float t=l*float(i)/40.;vec3 q=p+d*t;if(q.z<HT(q.xy-PO.xy)){float b=t;for(int k=0;k<5*ONE;k++){float m=(a+b)*.5;q=p+d*m;if(q.z<HT(q.xy-PO.xy))b=m;else a=m;}return vec4(p+d*b,1.);}a=t;}return vec4(0.);}
float occ(float r,float s){float h=HT(vec2(0.))*s,m=0.;if(r<=0.)return 1.;for(int i=0;i<16*ONE;i++){float t=float(i)*2.39996,q=r*sqrt((float(i)+.5)/16.);m+=clamp((HT(vec2(cos(t),sin(t))*q)*s-h)/q,0.,1.);}return clamp(1.-m/8.,0.,1.);}`), PLAIN = pieces(`vec3 slope(vec2 o){return N0;}
float shadow(vec3 p,int l,float s){return 1.;}
vec4 ray(vec3 p,vec3 d,float l){return vec4(0.);}
float occ(float r,float s){return 1.;}
float HT(vec2 o){return 0.;}`);
const LAST = pieces(`vec3 toon(vec3 n,float a,float s,int k){vec3 o=k==0?amb(n)*.35:vec3(0.);for(int i=0;i<LN;i++){float c=k==0?dot(n,LD[i]):dot(reflect(-LD[i],n),VW),t=acos(clamp(c,-1.,1.))/1.5707963;o+=LC[i]*shade(i)*(t<a?1.:s>0.?clamp(1.-(t-a)/s,0.,1.):0.)*step(0.,dot(n,LD[i]));}return o;}
vec3 strand(vec3 T,float off,float ru,float rv,int k){vec3 s=amb(N0)*.3;float a=asin(clamp(dot(T,VW),-1.,1.)),w=max(ru*ru,.004);vec3 v=normalize(VW-T*dot(T,VW)+1e-5);for(int i=0;i<LN;i++){float b=asin(clamp(dot(T,LD[i]),-1.,1.)),m=a+b-2.*off,c=dot(normalize(LD[i]-T*dot(T,LD[i])+1e-5),v),z=k==0?sqrt(clamp(.5+.5*c,0.,1.)):exp(-(1.+c)/max(rv*rv,.02));s+=LC[i]*shade(i)*exp(-m*m/(2.*w))*.4/sqrt(w)*z*mix(1.,.6,rv)*max(cos(b),0.);}return s;}
float phase(int k,float c,vec4 p){float g=clamp(p.x,-.98,.98),q=1.+g*g-2.*g*c;if(k==0)return (1.-g*g)/pow(q,1.5);if(k==3)return .75*(1.+c*c);
if(k==2)return (1.-g*g)/pow(q,1.5)*(1.+p.y*c*c)/(1.+p.y*(1.+2.*g*g)/3.);
if(k==4){float d=clamp(p.w,5.,50.),h=exp(-.0990567/(d-1.67154)),e=exp(-2.20679/(d+3.91029)-.428934),a=exp(3.62489-8.29288/(d+5.52825)),w=exp(-.599085/(d-.641583)-.665888);return mix((1.-h*h)/pow(1.+h*h-2.*h*c,1.5),(1.-e*e)/pow(1.+e*e-2.*e*c,1.5)*(1.+a*c*c)/(1.+a*(1.+2.*e*e)/3.),w);}
float n=max(p.y,1.01)-1.,z=1./(3.*n*n),d9=2.*z,d1=4.*z,v=-log(max(2.*clamp(p.z,.001,.499)*(d9-1.)+1.,1e-4))/log(d9),s=clamp(.5*(1.-c),1e-4,1.),d=4.*s*z,o=1.-d;if(abs(o)<1e-3){d=1.001;o=-.001;}float dv=pow(d,v),dz=pow(d1,v),r=(v*o-(1.-dv)+(d*(1.-dv)-v*o)/s)/(o*o*dv);return clamp(r+(1.-dz)/(4.*(d1-1.)*dz)*(3.*c*c-1.),0.,60.);}
vec3 fog(int k,vec4 p){vec3 s=amb(N0);for(int i=0;i<LN;i++)s+=LC[i]*shade(i)*phase(k,-dot(LD[i],VW),p)*.5;return s;}`);
const NORMAL = ['vec3(0.,0.,1.)', 'normalize(vec3(PO.xy,sqrt(max(1.-dot(PO.xy,PO.xy),1e-4))))', 'normalize(vec3(PO.x,0.,sqrt(max(1.-PO.x*PO.x,1e-4))))', 'normalize(vec3(pow(abs(Q*2.-1.),vec2(5.))*sign(Q-.5)*1.4,1.))'];
const COVER = ['1.', 'clamp((1.-length(PO.xy))/PX+.5,0.,1.)', 'clamp((1.-abs(PO.x))/PX+.5,0.,1.)', '1.'];
const place = (shape: number): Piece => ({ gives: ['place'], code: `void place(){PO=vec3((Q*2.-1.)*KK,0.);NT=${NORMAL[shape]};${shape === 1 ? 'PO.z=NT.z;' : shape === 2 ? 'PO.z=NT.z;' : ''}N0=NT;DR=${shape === 1 || shape === 2 ? 'NT' : 'normalize(vec3(PO.xy+vec2(0.,.35),-1.2))'};GE=${shape === 1 || shape === 2 ? 'PO*.5+.5' : 'vec3(Q*KK,0.)'};VW=${shape === 1 || shape === 2 ? 'vec3(0.,0.,1.)' : 'normalize(vec3(-PO.xy,5.))'};}` });
const SAVE = 'vec2 sQ=Q;vec3 sP=PO,sG=GE,sN=N0,sT=NT,sV=VW,sD=DR;', BACK = 'Q=sQ;PO=sP;GE=sG;N0=sN;NT=sT;VW=sV;DR=sD;';
const ROOM = 'vec3 b=normalize(d+1e-6);float up=b.y*.5+.5;vec3 s=mix(vec3(.05),vec3(.32),smoothstep(.1,1.,up));s+=1.6*smoothstep(.55,.0,max(abs(b.x+.45),abs(b.y-.65)))*step(0.,b.z);s+=.5*smoothstep(.3,.0,abs(b.x-.85))*smoothstep(-.6,.4,b.y);';

/** The names a program can use at every place, and what they are to begin with. */
const GLOBALS = 'vec2 Q,KK;vec3 PO,N0,NT,VW,GE,DR;float TH=.3,AS,TI,PX,LR=1.;int LI=0,LN=0;vec4 LP[4];vec3 LD[4],LC[4];float LS[4],LV[4],LM[4];vec4 FI=vec4(0.);';
const MOST_PICS = 14, MOST_ROOM = 180;
/** What all nodes above some wires are, a node only once. */
const above = (by: Map<string, ColourNode>, refs: string[], skip?: (s: Sock) => boolean): ColourNode[] => { const out: ColourNode[] = [], seen = new Set<string>(), go = [...refs]; while (go.length) { const n = by.get(bare(go.shift()!)); if (!n || n.kind !== 'shade' || isFire(n) || seen.has(n.id)) continue; seen.add(n.id); out.push(n); for (const i of inputsOf(n)) { const w = wireOf(n, i.id); if (w && !skip?.(i)) go.push(w); } } return out; };

const words = (c: string) => new Set(c.match(/[A-Za-z_]\w*/g));
/** The pieces that some code asks for, and those that they ask for. */
const needed = (order: Piece[], code: string) => { const on = new Set<Piece>(), go = [code]; while (go.length) { const w = words(go.pop()!); for (const p of order) if (!on.has(p) && w.has(p.gives[0])) { on.add(p); go.push(p.code); } } return order.filter((p) => on.has(p)).map((p) => p.code).join('\n'); };

class Maker {
  private levels: Piece[][] = [[], [], [], []]; private made = new Map<string, string>(); private globals = new Set<string>(); private slots: Slot[] = []; private floats: [number, number] | null = null; private room = 0; private pics: Pic[] = []; private scripts = 0; private n = 0; private smallIn = false;
  constructor(private list: ColourNode[], private by: Map<string, ColourNode>, private bad: boolean, refs: string[], private burns = false) { this.most = burns ? 8 : MOST_PICS; for (const w of [...refs, ...list.flatMap(wiresOf)]) { const m = by.get(bare(w)), o = m?.kind === 'shade' ? outletOf(m, portOf(w)) : undefined; if (o) this.used.add(`${m!.id}:${o.id}`); } }
  private used = new Set<string>(); private most: number;
  private at(n: ColourNode) { return this.list.indexOf(n); }
  private scope(world = false, sunk = false): Scope { return { lines: [], memo: new Map(), kept: new Map(), world, sunk: world || sunk, n: 0 }; }
  private keep(s: Scope, t: string, code: string) { const x = `x${++this.n}`; s.lines.push(`${t} ${x}=${code};`); return x; }
  /** Room for a slider. Sliders are not part of the program, so moving one never makes a new one. */
  private uniform(n: ColourNode, keys: string[], rest: number[], light = false, ran = false): string {
    const k = `u:${n.id}:${keys.join()}`, had = this.made.get(k); if (had) return had; let code: string, at: number;
    if (this.room >= MOST_ROOM) code = keys.length > 1 ? `vec3(${keys.map((x, i) => lit(toLight(n.v[x] ?? rest[i], light))).join()})` : `(${lit(toLight(n.v[keys[0]] ?? rest[0], light))})`;
    else { if (keys.length > 1) { at = this.room * 4; code = `U[${this.room++}].xyz`; } else { if (!this.floats) this.floats = [this.room++, 0]; const [r, c] = this.floats; at = r * 4 + c; code = `U[${r}].${'xyzw'[c]}`; this.floats = c === 3 ? null : [r, c + 1]; } this.slots.push({ n: this.at(n), at, keys, rest, light, ran }); }
    this.made.set(k, code); return code;
  }
  private picture(ref: string, small = false) { const i = this.pics.findIndex((p) => 'ref' in p && p.ref === ref), had = this.pics[i]; if (had && small && 'ref' in had) had.small = true; if (i >= 0) return `uT${i}`; if (this.pics.length >= this.most) return 'uNO'; return `uT${this.pics.push({ ref, ...(small && { small }) }) - 1}`; }
  /** A function of its own, so it can be asked again at another place. */
  private func(key: string, level: number, s: Scope, body: (name: string, s: Scope) => string) { const k = `${key}/${s.world ? 1 : 0}${s.sunk ? 1 : 0}`, had = this.made.get(k); if (had) return had; const name = `F${++this.n}`; const code = body(name, s); this.levels[level].push({ gives: [name], code }); this.made.set(k, name); return name; }
  private levelOf(s: Scope) { return s.world ? 0 : s.sunk ? 1 : 2; }
  private inner(s: Scope) { return this.scope(s.world, s.sunk); }

  /** The code of what comes out of a wire, as another kind of value. */
  wire(s: Scope, ref: string, want: SockKind): string {
    const n = this.by.get(bare(ref));
    if (bare(ref) === IN || (n && (n.kind !== 'shade' || isFire(n)))) { if (!GL[want] || (isFire(n) && !isFirePicture(n) && !isWaterPicture(n) && !isClothPicture(n) && !isScenePicture(n))) return ZERO[want] ?? ''; const x = `${bare(ref) === IN ? 'CLIP(Q)' : `tap(${this.picture(isFire(n) ? tidy(n!, portOf(ref)) : bare(ref))},Q)`}.rgb`; return want === 'f' ? `lu(${x})` : want === 'v' ? x : want === 'c' ? `tolin(${x})` : `lit(tolin(${x}))`; }
    const o = n && outletOf(n, portOf(ref)); if (!n || !o) return ZERO[want] ?? ''; return turn(this.out(s, n, o), o.t, want);
  }
  private out(s: Scope, n: ColourNode, o: Sock): string {
    const k = `${n.id}:${o.id}`, had = s.kept.get(k); if (had) return had; const t = GL[o.t]; if (!t) return ''; let x = String(this.emit(s, n)[o.id] ?? ZERO[o.t]);
    if (!/^[\w.]+$/.test(x)) x = this.keep(s, t, x); s.kept.set(k, x); return x;
  }
  private emit(s: Scope, n: ColourNode): Record<string, unknown> { let r = s.memo.get(n.id); if (!r) { r = n.off ? this.muted(s, n) : shaderOf(n.op).code(this.ctx(s, n)); s.memo.set(n.id, r); } return r; }
  /** A node that is off lets through what comes in. */
  private muted(s: Scope, n: ColourNode): Record<string, unknown> {
    const ins = inputsOf(n), r: Record<string, unknown> = {}; if (n.op === 'material') return { out: 'Sh(vec3(0.),vec3(1.),0.)' };
    for (const o of outputsOf(n)) { const fits = (i: Sock) => (i.t === o.t ? 0 : GL[i.t] && GL[o.t] && i.t !== 's' && o.t !== 's' ? 1 : 9), l = ins.filter((i) => fits(i) < 9).sort((a, b) => Number(!wireOf(n, a.id)) - Number(!wireOf(n, b.id)) || fits(a) - fits(b)), i = l[0]; if (i && GL[o.t]) r[o.id] = turn(this.input(s, n, i), i.t, o.t); else if (i && o.t === 'b') r[o.id] = this.bundle(s, n, i.id); else if (i && o.t === 't') r[o.id] = this.text(s, n, i.id); }
    return r;
  }
  private input(s: Scope, n: ColourNode, i: Sock): string {
    const w = wireOf(n, i.id); if (w && (bare(w) === IN || this.by.has(bare(w)))) return this.wire(s, w, i.t);
    if (i.auto) return i.auto === 'GR' ? (optsOf(n).type > 3 ? 'PO' : 'GE') : i.auto; if (!AXES[i.t]) return ZERO[i.t] ?? ''; return this.uniform(n, sockDials(n.op!, i).map((d) => d.id), i.def, i.t === 'c');
  }
  private bundle(s: Scope, n: ColourNode, id: string): Bundle | undefined { const w = wireOf(n, id), m = w && this.by.get(bare(w)); if (!m || m.kind !== 'shade') return undefined; const o = outletOf(m, portOf(w)); return o?.t === 'b' ? (this.emit(s, m)[o.id] as Bundle | undefined) : undefined; }
  private text(s: Scope, n: ColourNode, id: string): string { const w = wireOf(n, id), m = w && this.by.get(bare(w)), o = m && m.kind === 'shade' ? outletOf(m, portOf(w!)) : undefined; if (!m || !o) return n.say?.[id] ?? shaderOf(n.op).says?.find((x) => x[0] === id)?.[2] ?? ''; if (o.t === 't') return String(this.emit(s, m)[o.id] ?? ''); return o.t === 'f' ? String(+this.fixed(s, w!).toFixed(4)) : ''; }
  /** A number that is the same for the whole picture. */
  private fixed(s: Scope, ref: string): number { const m = this.by.get(bare(ref)); if (!m || m.kind !== 'shade') return 0; if ((m.op === 'value' || m.op === 'integer') && !m.off) { const x = this.still(s, m, 'v'); return m.op === 'integer' ? Math.round(x) : x; } const o = outletOf(m, portOf(ref)); if (!o || o.t !== 'f') return 0; const x = String(this.emit(s, m)[o.id] ?? ''), q = /^\(?(-?[\d.]+)\)?$/.exec(x); return q ? parseFloat(q[1]) || 0 : 0; }
  private still(s: Scope, n: ColourNode, id: string): number { const w = wireOf(n, id); if (w && this.by.has(bare(w))) return this.fixed(s, w); const i = shaderOf(n.op).ins.find((x) => x.id === id); return n.v[dialId(n.op!, id)] ?? i?.def[0] ?? 0; }

  private ctx(s: Scope, n: ColourNode): Ctx {
    const sh = shaderOf(n.op), ins = inputsOf(n), k = this.at(n), wired = (id: string) => { const w = wireOf(n, id); return !!w && (bare(w) === IN || this.by.has(bare(w))); }, get = (z: Scope, id: string) => { const i = ins.find((x) => x.id === id); return i ? this.input(z, n, i) : ZERO[sh.ins.find((x) => x.id === id)?.t ?? 'f'] ?? '0.'; }, kind = (id: string) => ins.find((x) => x.id === id)?.t ?? 'f';
    const say = (id: string) => n.say?.[id] ?? sh.says?.find((x) => x[0] === id)?.[2] ?? '', zone = (i: number) => { for (const [t, c] of [['float', 'i'], ['float', 'f'], ['vec3', 'v'], ['vec3', 'c']]) this.globals.add(`${t} Z${i}${c}=${t}(0.);`); return `Z${i}`; };
    return {
      o: optsOf(n), i: new Proxy({}, { get: (_, id: string) => get(s, id) }) as Record<string, string>, on: wired, uses: (id) => this.used.has(`${n.id}:${id}`), world: s.world, sunk: s.sunk, burns: this.burns, code: '', keep: (t, code) => { const a = /^(\w+)\[(\d+)\]$/.exec(t); return a ? this.keep(s, `${a[1]}[${a[2]}]`, code) : this.keep(s, t, code); }, put: (code) => void s.lines.push(code),
      fn: (ids) => { const t = ids.map((id) => GL[kind(id)]!), name = this.func(`fn:${n.id}:${ids.join()}`, this.levelOf(s), s, (me) => { const z = this.inner(s), r = ids.map((id) => get(z, id)); ids.forEach((_, i) => this.globals.add(`${t[i]} ${me}${'abcdefgh'[i]};`)); return `void ${me}(){${z.lines.join('')}${r.map((x, i) => `${me}${'abcdefgh'[i]}=${x};`).join('')}}`; }); return { call: `${name}();`, got: ids.map((_, i) => `${name}${'abcdefgh'[i]}`) }; },
      beside: (id) => `${this.func(`at:${n.id}:${id}`, this.levelOf(s), s, (me) => { const z = this.inner(s), x = get(z, id), t = GL[kind(id)]!; return s.world ? `${t} ${me}(vec2 o){${SAVE}vec3 d=normalize(DR+perp(DR)*o.x+cross(DR,perp(DR))*o.y);PO=GE=DR=d;${z.lines.join('')}${t} r=${x};${BACK}return r;}` : `${t} ${me}(vec2 o){${SAVE}Q+=o/KK*.5;place();${z.lines.join('')}${t} r=${x};${BACK}return r;}`; })}(@)`,
      pic: (id, small) => { const w = wireOf(n, id); if (w && bare(w) !== IN && this.by.has(bare(w))) return this.picture(this.by.get(bare(w))!.kind === 'shade' ? tidy(this.by.get(bare(w))!, portOf(w)) : bare(w), small); if (small) this.smallIn = true; return 'uIN'; },
      curve: () => { const i = this.pics.findIndex((p) => 'curve' in p && p.curve === k); return i >= 0 ? `uT${i}` : this.pics.length >= this.most ? 'uNO' : `uT${this.pics.push({ curve: k }) - 1}`; },
      dial: (id) => { const d = moreDials(sh).find((x) => x.id === dialId(sh.id, id)); return this.uniform(n, [dialId(sh.id, id)], [d?.reset ?? 0], sh.id === 'ramp' && /^[rgb]\d$/.test(id)); },
      text: (id) => this.text(s, n, id), num: (id) => this.still(s, n, id), say, bundle: (id) => this.bundle(s, n, id), random: this.uniform(this.list[0], ['ran'], [0], false, true),
      closure: (id) => { const w = wireOf(n, id), m = w && this.by.get(bare(w)); if (!m || m.op !== 'closout' || m.off) return undefined; return this.func(`cl:${m.id}`, this.levelOf(s), s, (me) => { const z = this.inner(s), own = inputsOf(m), r = ['f', 'v', 'c'].map((x) => this.input(z, m, own.find((i) => i.id === x)!)), zs = above(this.by, ['f', 'v', 'c'].flatMap((x) => wireOf(m, x) ?? []), (i) => i.t === 'k').filter((x) => x.op === 'closin').map((x) => zone(this.at(x))); return `void ${me}(inout float a,inout vec3 b,inout vec3 c){${zs.map((q) => `float ${q}p=${q}f;vec3 ${q}q=${q}v,${q}r=${q}c;${q}f=a;${q}v=b;${q}c=c;`).join('')}${z.lines.join('')}a=${r[0]};b=${r[1]};c=${r[2]};${zs.map((q) => `${q}f=${q}p;${q}v=${q}q;${q}c=${q}r;`).join('')}}`; }); },
      zone: () => { if (sh.id !== 'script') return zone(k); const name = `S${k}`; if (!this.made.has(name)) { this.made.set(name, name); this.scripts++; this.levels[3].push({ gives: [name], code: this.bad ? `vec3 ${name}(float a,float b,vec3 p,vec3 q){return vec3(1.,0.,1.);}` : scriptOf(name, say('code')) }); } return name; },
      pair: () => { const m = this.pairOf(n); return m ? { zone: zone(this.at(m)), ins: (id) => this.input(s, m, shaderOf('repin').ins.find((i) => i.id === id)!) } : undefined; },
    };
  }
  /** The nearest Repeat Input above a Repeat Output, past loops that are inside. */
  private pairOf(n: ColourNode): ColourNode | undefined { const seen = new Set<string>(), refs = (m: ColourNode) => inputsOf(m).flatMap((i) => wireOf(m, i.id) ?? []), go = refs(n); while (go.length) { const m = this.by.get(bare(go.shift()!)); if (!m || m.kind !== 'shade' || seen.has(m.id)) continue; seen.add(m.id); if (m.op === 'repin') return m; if (m.op === 'repout') { const p = this.pairOf(m); go.push(...(p ? refs(p) : refs(m))); } else go.push(...refs(m)); } return undefined; }

  /** What light a World or a lamp gives in a direction. */
  private glow(name: string, n: ColourNode, white: string): string { const s = this.scope(true), surf = wireOf(n, 'surf'), vol = shaderOf(n.op).ins.some((i) => i.id === 'vol') ? wireOf(n, 'vol') : undefined; let x = surf && this.by.has(bare(surf)) ? `${this.keep(s, 'Sh', this.wire(s, surf, 's'))}.c` : white; if (vol && this.by.has(bare(vol))) { const y = this.keep(s, 'Sh', this.wire(s, vol, 's')); x = `(${x}*${y}.t+${y}.c)`; } return `vec3 ${name}(vec3 d){${SAVE}PO=GE=N0=NT=DR=d;VW=-d;${s.lines.join('')}vec3 r=${x};${BACK}return max(r,0.);}`; }
  private lamp(n: ColourNode, i: number): string {
    const s = this.scope(true), o = optsOf(n), get = (id: string) => this.input(s, n, shaderOf('lightout').ins.find((x) => x.id === id)!), pos = this.keep(s, 'vec3', get('pos')), size = get('size'), pow = get('pow'), aim = o.type === 2 ? get('aim') : '', cone = o.type === 2 ? get('cone') : '', soft = o.type === 2 ? get('soft') : '', g = `G${i}`; this.levels[0].push({ gives: [g], code: this.glow(g, n, 'vec3(1.)') });
    const far = o.type === 1 ? `vec3 q=normalize(${pos}+1e-6);LR=1.;LP[${i}]=vec4(q,0.);LS[${i}]=${size}*.4;float e=${pow}*.125;` : `vec3 q=${pos}-PO;LR=max(length(q),.02);q/=LR;LP[${i}]=vec4(${pos},1.);LS[${i}]=${size}/LR;float e=${pow}/(LR*LR);`;
    this.levels[0].push({ gives: [`L${i}`], code: `void L${i}(){${s.lines.join('')}${far}${o.type === 2 ? `float h=cos(radians(clamp(${cone},1.,179.))*.5);e*=smoothstep(h,mix(h+1e-3,1.,clamp(${soft},0.,1.)),dot(-q,normalize(${aim}-${pos}+1e-6)));` : ''}LI=${i};LD[${i}]=q;LC[${i}]=${g}(-q)*e;}` }); return `L${i}();`;
  }

  /** Code for the picture of a fire: `DRIVE` works out what is wired into some inputs of a node, at the place that the names in GLOBALS stand for. */
  drive(n: ColourNode, ids: string[]): Built {
    const s = this.scope(), ins = inputsOf(n), got = ids.map((id) => { const i = ins.find((x) => x.id === id)!; return [`${GL[i.t]} dv_${id};`, `dv_${id}=${this.wire(s, wireOf(n, id)!, i.t)};`]; }), last = `void DRIVE(){${s.lines.join('')}${got.map((x) => x[1]).join('')}}`;
    const where: Piece = { gives: ['place'], code: 'void place(){PO.xy=vec2(Q.x-.5,Q.y)*KK*2.;GE.xy=Q*KK*2./(2.*min(KK.x,KK.y));}' }, sky: Piece = { gives: ['world'], code: `vec3 world(vec3 d){${ROOM}return s*.75;}` }, order = [...early, ...BASE, { gives: ['behind'], code: 'vec4 behind(vec2 q){return vec4(0.);}' }, where, ...this.levels[3], ...this.levels[0], sky, ...this.levels[1], ...PLAIN, ...late, ...LAST, ...this.levels[2]];
    const body = needed(order, last), all = `${body}\n${last}`, clip = words(all).has('uIN'), pics = [...this.pics, ...(clip ? [{ ref: IN, ...(this.smallIn && { small: true }) }] : [])];
    const code = apart(`uniform vec4 W;uniform vec4 U[${Math.max(1, this.room)}];${this.pics.map((_, i) => `uniform sampler2D uT${i};`).join('')}${clip ? 'uniform sampler2D uIN;' : ''}uniform sampler2D uNO;
#define ONE int(W.w)
${GLOBALS}${got.map((x) => x[0]).join('')}
${[...this.globals].join('')}
${partsFor(all)}
${all}`); return { code, slots: this.slots, room: Math.max(1, this.room), pics, moves: /\bTI\b/.test(all), scripts: this.scripts };
  }

  build(ref: string, out: boolean, mat?: ColourNode): Built {
    const n = this.by.get(bare(ref))!, o = outletOf(n, portOf(ref)) ?? { id: 'none', name: '', t: 'b' as const, def: [], min: 0, max: 0 }, m = n.op === 'material' ? n : mat, opts = m ? optsOf(m) : undefined, shape = opts?.shape ?? 0, live = !!m && !m.off;
    const into = (id: string) => { const w = live ? wireOf(m, id) : undefined; return w && (bare(w) === IN || this.by.has(bare(w))) ? w : undefined; }, node = (id: string, op: string) => { const w = into(id), x = w && this.by.get(bare(w)); return x && x.op === op && !x.off ? x : undefined; };
    const world = o.t === 'w' ? n : node('world', 'worldout'), lamps = ['l1', 'l2', 'l3', 'l4'].flatMap((id) => node(id, 'lightout') ?? []);
    const sky: Piece = { gives: ['world'], code: world ? this.glow('world', world, 'vec3(0.)') : `vec3 world(vec3 d){${ROOM}return s*${lamps.length ? '.3' : '.75'};}` };
    const lights = lamps.length ? `${lamps.map((l, i) => this.lamp(l, i)).join('')}LN=${lamps.length};` : world ? 'LN=0;' : 'LN=1;LD[0]=normalize(vec3(-.5,.7,.9));LP[0]=vec4(-1.2,1.7,2.2,1.);LC[0]=vec3(1.);LS[0]=.3;';
    let bend = '', hills = PLAIN; const mid: Piece[] = [];
    if (into('disp')) { const s = this.scope(false, true), x = this.wire(s, into('disp')!, 'v'); mid.push({ gives: ['DISP'], code: `vec3 DISP(){${s.lines.join('')}return ${x};}` }, { gives: ['HT'], code: `float HT(vec2 o){${SAVE}Q+=o/KK*.5;place();float r=dot(DISP(),N0);${BACK}return r;}` }); hills = HILLS; bend = 'vec3 dd=DISP();Q-=dd.xy/KK*.5;place();N0=slope(vec2(0.));'; }
    let thick = ''; if (live) { const s = this.scope(false, true), x = this.input(s, m, shaderOf('material').ins.find((i) => i.id === 'thick')!); mid.push({ gives: ['THICK'], code: `float THICK(){${s.lines.join('')}return ${x};}` }); thick = 'TH=max(THICK(),0.);'; }
    const back = into('back'), rear = back && bare(back) !== IN ? `tap(${this.picture(this.by.get(bare(back))!.kind === 'shade' ? tidy(this.by.get(bare(back))!, portOf(back)) : bare(back))},clamp(q,0.,1.))` : 'tap(uIN,clamp(q,0.,1.))';
    const s = this.scope(), cut = opts?.cut ?? 0; let end: string, cover = m ? COVER[shape] : '1.';
    if (o.t === 's') { const x = this.keep(s, 'Sh', this.out(s, n, o)), a = n.op === 'material' || m ? (cut ? `mix(1.,behind(Q).a,clamp(lu(${x}.t),0.,1.))` : 'CLIP(Q).a') : out ? 'CLIP(Q).a' : '1.'; end = `OUT=vec4(tosrgb(max(${x}.c+${x}.t*behind(Q).rgb,0.)),clamp(1.-${x}.h,0.,1.)*${a}*cover);`; }
    else if (o.t === 'w') { end = 'float a=(Q.x-.5)*6.2831853,b=(Q.y-.5)*3.1415927;OUT=vec4(tosrgb(world(vec3(sin(a)*cos(b),sin(b),-cos(a)*cos(b)))),1.);'; cover = '1.'; }
    else if (o.t === 'f' || o.t === 'v' || o.t === 'c') { const x = this.keep(s, GL[o.t]!, this.out(s, n, o)); end = `OUT=vec4(${o.t === 'f' ? `vec3(${x})` : o.t === 'v' ? x : `tosrgb(max(${x},0.))`},${out ? `CLIP(Q).a${m ? '*cover' : ''}` : '1.'});`; }
    else end = 'OUT=vec4(0.);';
    const main = (lit: boolean) => `void main(){Q=u;AS=W.x/W.y;KK=vec2(max(AS,1.),max(1./AS,1.));TI=W.z;PX=2./min(W.x,W.y);place();float cover=${cover};${thick}${bend}${lit ? `${lights}for(int i=0;i<4;i++){LV[i]=1.;}${bend ? 'for(int i=0;i<LN;i++)LV[i]=shadow(PO,i,1.);' : ''}for(int i=0;i<4;i++)LM[i]=LV[i];LI=0;` : ''}${s.lines.join('')}${end}if(any(isnan(OUT))||any(isinf(OUT)))OUT=vec4(0.,0.,0.,1.);}`;
    const order: Piece[] = [...early, ...BASE.slice(0, BASE.findIndex((p) => p.gives[0] === 'behindsoft')), { gives: ['behind'], code: `vec4 behind(vec2 q){vec4 c=${rear};return vec4(tolin(c.rgb),c.a);}` }, ...BASE.slice(BASE.findIndex((p) => p.gives[0] === 'behindsoft')), place(shape), ...this.levels[3], ...this.levels[0], sky, ...this.levels[1], ...mid, ...hills, ...late, ...LAST, ...this.levels[2]];
    // Only what is asked for, from the end to the start, so that small graphs are small programs.
    const pick = (code: string) => needed(order, code);
    let last = main(false), body = pick(last); const needs = [...words(body + last)].some((w) => ['LD', 'LC', 'LN', 'LI', 'LP', 'LM', 'LS'].includes(w)); if (needs) { last = main(true); body = pick(last); }
    const all = `${body}\n${last}`, used = words(all), units = this.pics.map((_, i) => `uniform sampler2D uT${i};`).join(''), pics = [...this.pics]; const clip = used.has('uIN') ? 'uniform sampler2D uIN;' : ''; if (clip) pics.push({ ref: IN, ...(this.smallIn && { small: true }) });
    const code = `#version 300 es
precision highp float;precision highp int;precision highp sampler2D;in vec2 u;out vec4 OUT;uniform vec4 W;uniform vec4 U[${Math.max(1, this.room)}];${units}${clip}uniform sampler2D uNO;
#define ONE int(W.w)
${GLOBALS}
${[...this.globals].join('')}
${partsFor(all)}
${all}`;
    return { code, slots: this.slots, room: Math.max(1, this.room), pics, moves: /\bTI\b/.test(all.replace('TI=W.z', '')), scripts: this.scripts };
  }
}
const lit = (x: number) => { const y = Number.isFinite(x) ? x : 0, t = String(+y.toFixed(6)); return /[.e]/.test(t) ? t : `${t}.`; };
const toLight = (x: number, on?: boolean) => (!on ? x : x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4);
const spread = (id: string) => { let h = 2166136261; for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619); h ^= h >>> 15; return ((h >>> 0) % 9973) / 9973; };
/** Where the sliders stand now. */
export const valuesOf = (g: { nodes: ColourNode[]; built: Built }): Float32Array => { const d = new Float32Array(g.built.room * 4); for (const s of g.built.slots) { const n = g.nodes[s.n]; s.keys.forEach((k, i) => { d[s.at + i] = s.ran ? spread(n.id) : toLight(n.v[k] ?? s.rest[i], s.light); }); } return d; };

/** A fire has no program of its own here. */
const EMPTY: Built = { code: '', slots: [], room: 1, pics: [], moves: false, scripts: 0 };
const cache = new Map<string, Built>();
/** Whether what a node does cannot be told by sliders alone. */
const wordy = (x: Shader) => x.group === 'Shader text' || x.ins.some((i) => i.t === 't');
const grouped = (whole: ColourNode[], refs: string[], more: unknown[], make: (nodes: ColourNode[], by: Map<string, ColourNode>, bad: boolean) => Built): Group => {
  const by = new Map(whole.map((n) => [n.id, n])), nodes = above(by, refs, (i) => i.t === 'p'), at = new Map(nodes.map((n, i) => [n.id, i])), text = nodes.some((n) => wordy(shaderOf(n.op)));
  // Wires to pictures stay written as ids, so the program knows which pictures it takes.
  const name = (r: string) => (at.has(bare(r)) ? `${at.get(bare(r))}:${portOf(r)}` : by.has(bare(r)) || bare(r) === IN ? `@${r}` : '');
  const key = JSON.stringify([...refs.map(name), ...more, nodes.map((n) => [n.op, n.off ? 1 : 0, Object.values(optsOf(n)), inputsOf(n).map((i) => { const w = wireOf(n, i.id); return w ? (i.t === 'p' && at.has(bare(w)) ? `@${w}` : name(w)) : ''; }), n.say ?? 0, text ? n.v : 0])]);
  let built = cache.get(key); if (!built) { built = make(nodes, by, false); cache.set(key, built); if (cache.size > 200) cache.delete(cache.keys().next().value!); } else { cache.delete(key); cache.set(key, built); } return { key, nodes, built, plain: () => make(nodes, by, true), base: nodes.find((n) => n.ins?.['~'])?.ins!['~'] };
};
const group = (whole: ColourNode[], ref: string, out: boolean, mat?: ColourNode): Group => grouped(whole, mat ? [ref, mat.id] : [ref], [out ? 1 : 0, !!mat], (nodes, by, bad) => new Maker(nodes, by, bad, [ref]).build(ref, out, mat));
/** The program that colours a fire, if nodes do. */
const skinOf = (whole: ColourNode[], id: string): Skinned | undefined => { const k = skinned(whole, id); if (!k) return undefined; const refs = k.ids.map((x) => wireOf(k.dye, x)!), g = grouped(whole, refs, ['fire', k.ids], (nodes, by, bad) => new Maker(nodes, by, bad, refs, true).drive(k.dye, k.ids)); return { ids: k.ids, nodes: g.nodes, built: g.built, plain: g.plain, base: g.base }; };
/** Puts shader nodes that hang together into one step each. Every wire that leaves them for something else becomes a step of its own, under the name of the wire. */
export const collapse = (whole: Node[], end?: string, cut?: string, peek = false): { list: Node[]; end?: string; cut?: string } => {
  if (!whole.some((n) => n.kind === 'shade')) return { list: whole, end, cut }; const by = new Map(whole.map((n) => [n.id, n])), roots = new Map<string, Group>(), mats = peek ? whole.filter((m) => m.op === 'material' && !m.off) : [];
  const clean = (r: string) => { const n = by.get(bare(r)); return n?.kind === 'shade' ? tidy(n, portOf(r)) : bare(r); };
  const root = (r: string, out = false): string => { const c = clean(r), n = by.get(bare(c)); if (n?.kind !== 'shade') return c; const id = c; if (!roots.has(id) && isFire(n)) { const wet = isWaterPicture(n), p = isFirePicture(n) || wet ? pictured(whole, n.id) : undefined, skin = isFirePicture(n) ? skinOf(whole, n.id) : undefined, fire: Group['fire'] = { id: n.id, show: showOf(portOf(c)), pics: [], by: p?.by ?? 0, skin }; roots.set(id, { key: 'fire', nodes: [n], built: EMPTY, plain: () => EMPTY, fire }); if (p && (bare(p.ref) === IN || by.has(bare(p.ref)))) { fire.shape = bare(p.ref) === IN ? IN : root(p.ref); fire.pics.push(fire.shape); } if (wet) { const r = n.ins?.behind ?? IN; fire.behind = bare(r) === IN || !by.has(bare(r)) ? IN : root(r); if (!fire.pics.includes(fire.behind)) fire.pics.push(fire.behind); } if (isClothPicture(n) || isScenePicture(n)) { fire.prints = [...printsOf(whole, n.id), ...(isScenePicture(n) ? picsOf(whole, n.id).map((x) => x.ref) : [])].map((r) => (r && (bare(r) === IN || by.has(bare(r))) ? (bare(r) === IN ? IN : root(r)) : undefined)); for (const r of fire.prints) if (r && !fire.pics.includes(r)) fire.pics.push(r); } if (skin) { if (skin.base) skin.base = root(skin.base); for (const x of skin.built.pics) if ('ref' in x) { const r = x.ref === IN ? skin.base ?? IN : root(x.ref); if (!fire.pics.includes(r)) fire.pics.push(r); } } } if (!roots.has(id)) { const mat = peek && out && n.op !== 'material' ? mats.find((m) => above(by, [m.id]).includes(n)) : undefined, g = group(whole, c, out, mat); roots.set(id, g); g.built.pics.forEach((p) => { if ('ref' in p && p.ref !== IN) root(p.ref); }); if (g.base) g.base = root(g.base); } return id; };
  const e = end ? root(end, true) : end, k = cut ? root(cut) : cut; const plain = whole.map((n) => (n.kind === 'shade' ? n : { ...n, from: n.from.map((r) => root(r)), mask: n.mask ? root(n.mask) : n.mask }));
  const list = plain.flatMap((n): Node[] => (n.kind !== 'shade' ? [n] : [...roots].filter(([id]) => bare(id) === n.id).map(([id, g]) => ({ id, v: {}, kind: 'shade' as const, group: g, ...(id === k ? { alpha: true, alphaOut: n.alphaOut } : {}), from: g.fire ? g.fire.pics : [...new Set(g.built.pics.flatMap((p) => ('ref' in p ? [p.ref === IN ? g.base ?? IN : p.ref] : [])))] }))));
  return { list, end: e, cut: k };
};
/** Whether a shader node changes by itself. */
export const shadeMoves = (n: ColourNode) => n.kind === 'shade' && !n.off && (['scenetime', 'particleinfo'].includes(n.op ?? '') || (n.op === 'attribute' && (optsOf(n).of === 4 || (optsOf(n).of === 5 && /time/i.test(n.say?.name ?? '')))) || (n.op === 'script' && /\b(time|TI)\b/.test(n.say?.code ?? '')));
