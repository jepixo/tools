import { towards, viewOf, type View } from '../fire/look';
import { HEAD, type Gpu, type Prog, type Tex, type Val } from './gpu';
import { gathers, isCloth } from './later';
import { BARE, GATHERED, VEIL } from './light';
import { weave } from '../cloth/weave';
import { choose, sidesOf, type Choice_, type Glance } from './fine';
import type { Pieces } from './fine.worker';
import { type Lamp, type Net, type Scene, type Stuff, type Thing, type V3, wordOf } from './scene';

/** Holds the things of a scene on the graphics card, says where everything is seen from, and draws the shadow maps that all looks use. */
export type M4 = Float32Array;
export const SKIES = 16;
export const mul = (a: M4, b: M4): M4 => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s; } return o; };
export const unit = (a: V3): V3 => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
/** Undoes what a matrix does. */
export const opposite = (m: M4): M4 => { const a = Array.from({ length: 4 }, (_, r) => [...Array.from({ length: 4 }, (_, c) => m[c * 4 + r]), ...[0, 1, 2, 3].map((c) => +(c === r))]); for (let c = 0; c < 4; c++) { let p = c; for (let r = c + 1; r < 4; r++) if (Math.abs(a[r][c]) > Math.abs(a[p][c])) p = r; [a[c], a[p]] = [a[p], a[c]]; const d = a[c][c] || 1e-30; for (let k = 0; k < 8; k++) a[c][k] /= d; for (let r = 0; r < 4; r++) if (r !== c) { const f = a[r][c]; for (let k = 0; k < 8; k++) a[r][k] -= f * a[c][k]; } } const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r][4 + c]; return o; };
const seat = (eye: V3, x: V3, y: V3, z: V3): M4 => Float32Array.from([x[0], y[0], -z[0], 0, x[1], y[1], -z[1], 0, x[2], y[2], -z[2], 0, -dot(x, eye), -dot(y, eye), dot(z, eye), 1]);
const lens = (tall: number, wide: number, n: number, f: number): M4 => Float32Array.from([1 / (tall * wide), 0, 0, 0, 0, 1 / tall, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, (2 * f * n) / (n - f), 0]), box = (r: number, n: number, f: number): M4 => Float32Array.from([1 / r, 0, 0, 0, 0, 1 / r, 0, 0, 0, 0, 2 / (n - f), 0, 0, 0, (f + n) / (n - f), 1]);
/** How a lamp sees a round space. Everything behind it, seen from the lamp, falls into the same picture. */
export const shone = (l: Lamp, mid: V3, R: number): M4 => {
  if (l.kind === 'sun') { const d = towards(l.round, l.up), z = d.map((x) => -x) as V3, [x, y] = aside(z); return mul(box(R, 0, R * 2), seat(mid.map((q, i) => q + d[i] * R) as V3, x, y, z)); }
  const far = Math.hypot(...mid.map((q, i) => q - l.pos[i])), among = far < R * 1.05, z: V3 = among ? [0, -1, 0] : unit(mid.map((q, i) => q - l.pos[i]) as V3), [x, y] = aside(z); return mul(among ? lens(4, 1, R * 0.02, R * 2) : lens(R / Math.sqrt(far * far - R * R), 1, far - R, far + R), seat(l.pos, x, y, z));
};
const aside = (z: V3): [V3, V3] => { const x = unit(cross(z, Math.abs(z[1]) > 0.98 ? [0, 0, 1] : [0, 1, 0])); return [x, cross(x, z)]; };
/** Sides that light from all around is looked for on, spread evenly. */
export const ROUND: V3[] = Array.from({ length: SKIES }, (_, i) => { const y = 1 - ((i + 0.5) / SKIES) * 1.7, r = Math.sqrt(Math.max(0, 1 - y * y)), a = i * 2.39996323; return [Math.cos(a) * r, y, Math.sin(a) * r]; });
export const SAME: M4 = Float32Array.from([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
export const placed = (t: Thing): M4 => (t.at ? Float32Array.from([t.at[0], t.at[1], t.at[2], 0, t.at[3], t.at[4], t.at[5], 0, t.at[6], t.at[7], t.at[8], 0, t.at[9], t.at[10], t.at[11], 1]) : SAME);

/** Which way a flat thing faces, and half its size across. */
const lies = (t: Thing): [number, number] => { const m = placed(t), l = Math.hypot(m[4], m[5], m[6]) || 1; return [m[5] / l, Math.min(Math.hypot(m[0], m[1], m[2]), Math.hypot(m[8], m[9], m[10]))]; };
/** The floor that things stand on, if somebody has put one there: the largest sheet that faces up. It throws light back up. */
export const floorOf = (s: Scene): Thing | undefined => s.things.filter((t) => t.flat && !t.catch && t.seen !== false && !(t.stuff.clear || t.stuff.sheer) && lies(t)[0] > 0.9).sort((a, b) => lies(b)[1] - lies(a)[1])[0];

export const VERT = `${HEAD}invariant gl_Position;layout(location=0) in vec4 aP;layout(location=1) in vec4 aN;layout(location=2) in vec2 aU;uniform mat4 zB,zV;out vec3 zP,zN;out vec2 zU;out float zE;void main(){vec4 p=zB*vec4(aP.xyz,1.);zP=p.xyz;zE=aN.w;zN=mat3(zB)*aN.xyz;zU=aU;gl_Position=zV*p;}`;
/** What stands before the first place a sun map can see still throws its shadow into it. */
const CAST = VERT.replace('gl_Position=zV*p;', 'gl_Position=zV*p;if(zV[3][3]==1.)gl_Position.z=max(gl_Position.z,-gl_Position.w);');
const DARK = (holed: boolean) => `${HEAD}${holed ? BARE() : ''}uniform float SHEER;void main(){${holed ? 'if(NET<=0.&&left_()<.5)discard;' : ''}if(SHEER>fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715)))))discard;}`;
const HIDES = 'uniform sampler2D S;uniform float K;out vec4 o;void main(){o=vec4(texelFetch(S,ivec2((floor(gl_FragCoord.xy)+.5)*K),0).r);}';
/** The lamp maps again, a quarter as fine: wide soft edges look there, so that few looks are enough and no grain is left. */
const LESS = 'uniform sampler2D S;void main(){gl_FragDepth=texelFetch(S,ivec2(gl_FragCoord.xy)*4+2,0).r;}';
/** How much light reaches a place: from a lamp, with an edge that gets softer the farther away the thing is that stands in the way, and from all around. */
export const SHADOWS = `uniform sampler2DShadow SH,SHS,AO;uniform sampler2D SHR,AOR;uniform mat4 LM[4];uniform vec4 LW[4];uniform vec4 SK[${SKIES}],SC[${SKIES}];uniform mat4 SM[${SKIES}];uniform float SLIP,HALF;uniform vec2 SOFTER;
const mat2 GOLD=mat2(-.7373688,.6754903,-.6754903,-.7373688);${VEIL}
float cast_(int i,vec3 p){vec4 c=LM[i]*vec4(p,1.);vec3 q=c.xyz/c.w*.5+.5;q.z=min(q.z,1.);vec2 lo=vec2(ivec2(i&1,i>>1))*.5;if(min(q.x,q.y)<.002||max(q.x,q.y)>.998||c.w<=0.)return 1.;float n=0.,z=0.,big=LW[i].x;vec2 w0=vec2(cos(float(i)*1.3),sin(float(i)*1.3)),w=w0;
  vec2 at=q.xy*HALF+lo;/* Closer together in the middle, so that nothing is missed that a wide lamp is mostly hidden by. */for(int k=0;k<12;k++){float d=float(k)/11.*big*HALF;float r=textureLod(SHR,clamp(at+w*d,lo+.001,lo+HALF-.001),0.).r;if(r<q.z-LW[i].w){z+=r;n++;}w=GOLD*w;}
  if(n<.5)return 1.;z/=n;float r=clamp((q.z-z)*LW[i].y,SOFTER.x,big)*HALF,s=0.;
  bool far=r>SOFTER.x*4.;float soft=q.z-(far?LW[i].w*2.:0.);w=w0;
  for(int k=0;k<16;k++){float d=sqrt((float(k)+.5)/16.)*r;vec3 e=vec3(clamp(at+w*d,lo+.002,lo+HALF-.002),soft);s+=far?texture(SHS,e):texture(SH,e);w=GOLD*w;}/* A lamp among the things does not see all of them. Its shadows end softly there. */if(c.w!=1.){vec2 b=min(q.xy,1.-q.xy);return mix(1.,s/16.,smoothstep(0.,.1,min(b.x,b.y)));}return s/16.;}
/** The same with one look, for what is only seen in a mirror. */
float glance_(int i,vec3 p){vec4 c=LM[i]*vec4(p,1.);vec3 q=c.xyz/c.w*.5+.5;vec2 lo=vec2(ivec2(i&1,i>>1))*.5;if(min(q.x,q.y)<.002||max(q.x,q.y)>.998||c.w<=0.)return 1.;return texture(SHS,vec3(clamp(q.xy*HALF+lo,lo+.002,lo+HALF-.002),min(q.z,1.)-LW[i].w*2.));}
float seen(int i,vec3 p){float k=cast_(i,p);return k>0.?k*VEILING(i,p):0.;}float glance(int i,vec3 p){float k=glance_(i,p);return k>0.?k*VEILING(i,p):0.;}
/** Which of the sides heaven asks: all of them, or every second one where neighbours ask the others. */
int H0=0,HS=1;
/** Light from all sides that are free. Gives it, and how free the place is. With \`r\` also how free the side is that is mirrored. \`dice\` makes edges soft, the more the farther away the thing is that stands in the way: every point looks at another place, and the grain of that is taken out later. */
vec4 heaven(vec3 p,vec3 n,vec3 r,vec2 dice,out float clear_){vec3 s=vec3(0.),all=vec3(1e-4);float w=1e-3,o=0.,mw=1e-3,mo=0.;vec2 w0=vec2(cos(dice.x*6.2831853),sin(dice.x*6.2831853));for(int i=H0;i<${SKIES};i+=HS){vec2 w1=w0;w0=GOLD*w0;if(HS>1)w0=GOLD*w0;float c=dot(n,SK[i].xyz),m=max(dot(r,SK[i].xyz),0.);m*=m;m*=m;if(c<=0.&&m<.05)continue;vec4 q=SM[i]*vec4(p+n*SLIP,1.);vec3 z=q.xyz*.5+.5;z.z=min(z.z,1.);vec2 lo=vec2(ivec2(i&3,i>>2))*.25,e=min(z.xy,1.-z.xy);float v=1.;
  if(min(e.x,e.y)>.01){if(dice.y>0.){vec2 d=w1*sqrt(fract(dice.y+float(i)*.754878));/* What is right above a place counts too, or a small thing high up would darken it as if it were close. */float k=z.z-min(textureLod(AOR,clamp(z.xy+d*.2,.004,.996)*.25+lo,0.).r,textureLod(AOR,z.xy*.25+lo,0.).r);z.xy=clamp(z.xy+d*clamp(k*(HS>1?2.2:1.1),.004,HS>1?.3:.2),.004,.996);}
    v=mix(1.,texture(AO,vec3(z.xy*.25+lo,z.z)),smoothstep(.01,.12,min(e.x,e.y)));}
  mo+=m*v;mw+=m;c=max(c,0.);vec3 l=SC[i].rgb*c;s+=l*v;all+=l;o+=c*v;w+=c;}clear_=mo/mw;return vec4(s/all,o/w);}
${GATHERED}`;
interface Held { va: WebGLVertexArrayObject; px: WebGLBuffer; pn: WebGLBuffer; pu: WebGLBuffer; pi: WebGLBuffer; moved: number; made: number; many: number; net: Net; used: number }
/** Everything about where a scene is seen from and lit from, worked out once for each picture. */
export interface Sight { view: View; V: M4; mid: V3; R: number; vals: Record<string, Val>; near: number; wide: number }
export const bounds = (n: Net): [V3, V3] => { const lo: V3 = [1e9, 1e9, 1e9], hi: V3 = [-1e9, -1e9, -1e9], { x } = n; for (let i = 0; i < x.length; i += 4) for (let a = 0; a < 3; a++) { const v = x[i + a]; if (v < lo[a]) lo[a] = v; if (v > hi[a]) hi[a] = v; } return [lo, hi]; };
/** The settings of a material, as the shaders name them. */
export const stuffed = (s: Stuff): Record<string, Val> => ({ COL: s.colour, TWO: s.second ?? s.colour, GLOW: s.glow ?? [0, 0, 0], ROUGH: s.rough, METAL: s.metal ?? 0, COAT: s.coat ?? 0, FUZZ: s.fuzz ?? 0, SILK: s.silk ?? 0, THRU: s.through ?? 0, SHEER: s.sheer ?? 0, CLEAR: s.clear ?? 0, BEND: s.bend ?? 1.5, DEEP: s.deep ?? 1, BACK: s.back ?? 0, WEAVE: s.weave ?? 5, THREAD: s.thread ?? 0.003, HIGH: s.high ?? 0, CREASE: s.crease ?? 0, HEM: s.hem ?? 0, STITCH: s.stitch ?? s.colour, WIDE: s.wide ?? [1, 1], PRINT: s.print ? (s.print.cut ? 2 : 1) : 0, ...(s.print ? { PIC: s.print.tex, FIT: s.print.fit } : {}), ...pierced(s) });
/** Whether a thing has holes that its net of triangles does not have. */
export const holed = (t: Thing) => !!t.stuff.torn || !!t.stuff.net;
const pierced = (s: Stuff): Record<string, Val> => ({ NET: s.net ?? 0, FRAY: s.torn ? [s.torn.gap, s.torn.fray] : [0, 0], ...(s.torn ? { TORN: s.torn.tex } : {}) });

/** Light and shade of clouds, for each time of the day. */
const CLOUDS: Partial<Record<Scene['room']['kind'], [V3, V3]>> = { day: [[2.5, 2.42, 2.25], [0.92, 1.1, 1.45]], evening: [[2.3, 1.15, 0.62], [0.62, 0.36, 0.5]], night: [[0.13, 0.17, 0.3], [0.03, 0.045, 0.1]] };
const cloudy = (s: Scene): Record<string, Val> => { const c = CLOUDS[s.room.kind], much = c ? s.room.clouds ?? 0 : 0, l = s.lamps[0], d = l?.kind === 'sun' ? towards(l.round, l.up) : [0.4, 0.6, 0.5]; return { CLOUD: [...d, much], CLIT: (c?.[0] ?? [1, 1, 1]).map((x, i) => x * s.room.bright * s.room.colour[i]), CDIM: (c?.[1] ?? [1, 1, 1]).map((x, i) => x * s.room.bright * s.room.colour[i]) }; };

/** In a wide world shadows are only drawn this far around where one looks, in metres. */ const AROUND = 16; /** Sides of the sky that are drawn anew for each picture of a game, at least. */ const TURN = 4;
export class Stage {
  private held = new Map<string, Held>(); private turn = 0; private lampMap?: Tex; private lessMap?: Tex; private skyMap?: Tex; drawn = '';
  /** \`small\` spares what phones are slow at. */
  constructor(readonly gpu: Gpu, readonly small = false) { this.multi = gpu.g.getExtension('WEBGL_multi_draw'); }
  drop() { this.chosen.clear(); for (const h of this.held.values()) this.let_(h); this.held.clear(); this.gpu.free(this.lampMap, this.lessMap, this.skyMap); this.lampMap = this.lessMap = this.skyMap = undefined; this.drawn = ''; this.sky = []; for (const t of this.weaves) if (t) this.gpu.g.deleteTexture(t.t); this.weaves = []; }
  private weaves: (Tex | undefined)[] = [];
  /** Close-ups of a fabric and of a crumpled sheet, made when they are first needed. `see` asks for them before anything is drawn, because making them leaves the context in a mess. */
  woven(s: Stuff): Record<string, Val> { const { gpu, small } = this, g = gpu.g, of = (k: number) => { if (!(k in this.weaves)) { const size = k === 6 || small ? 512 : 1024, t = weave(g, k, size, (v, f) => { const p = gpu.prog(v, f); return p && { p: p.p, at: (n) => p.at.get(n)?.l ?? null }; }, gpu.whole()); this.weaves[k] = t && { t, w: size, h: size, form: 'rgba8' }; } return this.weaves[k]; }; return { WV: of(s.weave ?? 5), WN: of(6) }; }
  private let_(h: Held) { const g = this.gpu.g; g.deleteVertexArray(h.va); for (const b of [h.px, h.pn, h.pu, h.pi]) g.deleteBuffer(b); }
  private hold(key: string, n: Net): Held {
    const g = this.gpu.g; let h = this.held.get(key); const put = (at: number, b: WebGLBuffer, d: ArrayBufferView, how: number) => { g.bindBuffer(at, b); g.bufferData(at, d, how); };
    if (!h) { const va = g.createVertexArray()!, [px, pn, pu, pi] = [0, 0, 0, 0].map(() => g.createBuffer()!); g.bindVertexArray(va); ([[px, 4], [pn, 4], [pu, 2]] as [WebGLBuffer, number][]).forEach(([b, k], i) => { g.bindBuffer(g.ARRAY_BUFFER, b); g.enableVertexAttribArray(i); g.vertexAttribPointer(i, k, g.FLOAT, false, 0, 0); }); g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, pi); h = { va, px, pn, pu, pi, moved: -1, made: -1, many: 0, net: n, used: 0 }; this.held.set(key, h); }
    /* Only what has changed goes to the graphics chip. While cloth moves its points do, but never which of them make a triangle. */
    const was = h.net; h.net = n; h.used = this.turn; g.bindVertexArray(h.va); if (was.x !== n.x || h.moved !== n.moved || h.made !== n.made) { put(g.ARRAY_BUFFER, h.px, n.x, g.DYNAMIC_DRAW); put(g.ARRAY_BUFFER, h.pn, n.face, g.DYNAMIC_DRAW); h.moved = n.moved; }
    if (was.uv !== n.uv || was.x.length !== n.x.length || h.made !== n.made) put(g.ARRAY_BUFFER, h.pu, n.uv ?? new Float32Array((n.x.length / 4) * 2), g.STATIC_DRAW);
    if (was.tris !== n.tris || h.made !== n.made) { put(g.ELEMENT_ARRAY_BUFFER, h.pi, n.tris, g.STATIC_DRAW); h.many = n.tris.length; } h.made = n.made; return h;
  }
  /** Draws the net of a thing with the program in use. */
  draw(t: Thing, low = false) {
    const g = this.gpu.g, fine = low ? undefined : t.fine; if (!fine) { const h = low && t.low ? this.hold(`${t.id}/low`, t.low) : this.hold(t.id, t.net); g.drawElements(g.TRIANGLES, h.many, g.UNSIGNED_INT, 0); return; }
    /* Only as many triangles as can be seen from here. */ const key = `${t.id}/fine`, h = this.hold(key, { ...t.net, tris: fine.pieces.tris }), m = placed(t), at = `${this.glance.is}/${[...m]}`; let c = this.chosen.get(key); if (!c) this.chosen.set(key, (c = [])); let x = c.find((x) => x.at === at && x.p === fine.pieces); if (!x) { x = c.length < 6 ? { at, p: fine.pieces, o: undefined } : c.shift()!; x.at = at; x.p = fine.pieces; x.o = choose(fine.pieces, m, this.glance, x.o); c.push(x); } const o = x.o!; this.many += o.tris;
    if (this.multi) this.multi.multiDrawElementsWEBGL(g.TRIANGLES, o.counts, 0, g.UNSIGNED_INT, o.offsets, 0, o.many); else for (let i = 0; i < o.many; i++) g.drawElements(g.TRIANGLES, o.counts[i], g.UNSIGNED_INT, o.offsets[i]); void h;
  }
  private chosen = new Map<string, { at: string; p: Pieces; o?: Choice_ }[]>(); private glance: Glance & { is: string } = { is: '', k: 1 }; private multi: { multiDrawElementsWEBGL(mode: number, counts: Int32Array, a: number, type: number, offsets: Int32Array, b: number, many: number): void } | null; /** Triangles of dense nets that were drawn since somebody last set this to 0. */ many = 0;
  /** From where things are looked at from here on. */
  look(is: string, g: Glance) { this.glance = { ...g, is }; }
  /** Draws many things with one simple shader, and those with holes with one that knows of them. */
  lay(things: Thing[], code: (holed: boolean) => string, vals: Record<string, Val>, own: (t: Thing) => Record<string, Val> = () => ({})) {
    for (const some of [false, true]) { const l = things.filter((t) => holed(t) === some && this.sees(t)), p = l.length ? this.gpu.prog(VERT, code(some)) : undefined; if (!p) continue; this.gpu.use(p, vals); for (const t of l) { this.gpu.set({ zB: placed(t), THIN: t.thin ? 1 : 0, ...(some ? { WIDE: t.stuff.wide ?? [1, 1], THREAD: t.stuff.thread ?? 0.003, ...pierced(t.stuff) } : {}), ...own(t) }); this.draw(t); } }
  }
  private sides?: Float32Array;
  /** Whether any of a thing can be in the picture. What can't be is not handed to the graphics chip at all. */
  sees(t: Thing): boolean { if (!this.sides) return true; const [c, r] = this.round(t), { sides } = this; for (let q = 0; q < 24; q += 4) if (sides[q] * c[0] + sides[q + 1] * c[1] + sides[q + 2] * c[2] + sides[q + 3] < -r) return false; return true; }
  /** A ball around a thing, where it stands. */
  private round(t: Thing): [V3, number] { const [a, b] = this.boundsOf(t.low ?? t.net), m = placed(t), c = a.map((x, i) => (x + b[i]) / 2), size = Math.sqrt(Math.max(m[0] ** 2 + m[1] ** 2 + m[2] ** 2, m[4] ** 2 + m[5] ** 2 + m[6] ** 2, m[8] ** 2 + m[9] ** 2 + m[10] ** 2)); return [[0, 1, 2].map((k) => m[k] * c[0] + m[4 + k] * c[1] + m[8 + k] * c[2] + m[12 + k]) as V3, (Math.hypot(...b.map((x, i) => x - a[i])) / 2) * size * 1.1 + 1e-3]; }
  /** Every picture is made once and never again, as in a game. Then it only has to be quick: light from the sky follows a few sides at a time, a single lamp gets the whole map, and in a wide world shadows are fine where one looks. */ swift = false;
  /** Which sides of the sky were drawn of what, and how. */ private sky: { is: string; V: M4 }[] = []; private next = 0; /** Once for each picture, however often it is asked. */ turned = false; private stood = new Map<string, V3>(); /** How far things went since the oldest side was drawn. */ private late = 0;
  /** What was not drawn for a while is let go. */
  sweep() { this.turn++; for (const [k, h] of this.held) if (this.turn - h.used > 60) { this.let_(h); this.held.delete(k); this.chosen.delete(k); } }

  /** Where everything is, with the maps of what is in the shade. */
  see(s: Scene, w: number, h: number, light: (d: V3) => V3): Sight {
    const { gpu, small } = this, g = gpu.g; for (const t of s.things) if (isCloth(t)) this.woven(t.stuff); let lo: V3 = [1e9, 1e9, 1e9], hi: V3 = [-1e9, -1e9, -1e9]; const signs: string[] = [], floor = floorOf(s), lying = s.things.filter((t) => t.flat); let near_: V3 | undefined, far_: V3 | undefined;
    // Sheets come last: what stands on them says how closely the maps look.
    for (const t of [...s.things.filter((t) => !t.flat), ...lying]) { if (t === lying[0] && hi[0] >= lo[0]) { const r = Math.max(...hi.map((x, i) => x - lo[i])) * 0.75; near_ = lo.map((x) => x - r) as V3; far_ = hi.map((x) => x + r) as V3; } if (near_ && lies(t)[0] > 0.9) { signs.push(`${t.id},${t.at ? [...t.at].map((x) => x.toFixed(5)) : ''},${t.catch ?? 0}`); continue; } const [a, b] = this.boundsOf(t.low ?? t.net), m = placed(t); for (let c = 0; c < 8; c++) { const p = [c & 1 ? b[0] : a[0], c & 2 ? b[1] : a[1], c & 4 ? b[2] : a[2]]; for (let k = 0; k < 3; k++) { const v = m[k] * p[0] + m[4 + k] * p[1] + m[8 + k] * p[2] + m[12 + k], q = near_ ? Math.min(far_![k], Math.max(near_[k], v)) : v; if (q < lo[k]) lo[k] = q; if (q > hi[k]) hi[k] = q; } } signs.push(`${t.id},${wordOf(t.net)},${t.at ? [...t.at].map((x) => x.toFixed(5)) : ''},${t.stuff.sheer ?? 0},${t.catch ?? 0},${gathers(s, t)}`); }
    if (!(hi[0] >= lo[0])) { lo = [-1, 0, -1]; hi = [1, 1, 1]; } let mid = lo.map((x, i) => (x + hi[i]) / 2) as V3, R = Math.max(0.05, Math.hypot(...hi.map((x, i) => x - lo[i])) / 2) * 1.02; const lamps = s.lamps.slice(0, 4), view = viewOf(s.eye, s.stage), { swift } = this, sole = swift && lamps.length === 1 && !s.veil && !s.flames;
    if (swift) { /* Where the maps look from goes in steps, or every edge would crawl while things move. */ if (R > AROUND) { R = AROUND; mid = view.eye.map((x, i) => Math.min(Math.max(x - view.z[i] * AROUND * 0.7, lo[i]), hi[i])) as V3; } const q = 2 ** Math.ceil(Math.log2(R)) / 16; if (R < AROUND) R = Math.ceil(R / q + 0.9) * q; mid = mid.map((x) => Math.round(x / q) * q) as V3; } const reach = R * 2;
    const LM: M4[] = [], [LP, LC, LA, LW] = [0, 0, 0, 0].map(() => new Float32Array(16)), side = small ? 1024 : 2048, half = sole ? side : side / 2; lamps.forEach((l, i) => {
      if (l.kind === 'sun') { const d = towards(l.round, l.up), z = d.map((x) => -x) as V3, [x, y] = aside(z), tan = Math.tan((Math.max(0.05, l.wide ?? 1.5) * Math.PI) / 180); LM.push(mul(box(R, 0, reach * 2), seat(mid.map((q, e) => q + d[e] * reach) as V3, x, y, z))); LP.set([...d, 0], i * 4); LW.set([Math.min(0.24, tan * 1.2 + 0.004), (tan * reach) / R, 0, 0.0015], i * 4); LA[i * 4 + 3] = tan; }
      else { /* A lamp that stands among the things looks down, where most shadows fall. */ const away = Math.max(0.05, Math.hypot(...mid.map((q, e) => q - l.pos[e]))), among = l.kind === 'lamp' && away < R * 0.6 && l.pos[1] > lo[1], z: V3 = among ? [0, -1, 0] : unit(mid.map((q, e) => q - l.pos[e]) as V3), far = away, [x, y] = aside(z), wide = among ? 4 : Math.min(3, far > R * 1.05 ? R / Math.sqrt(far * far - R * R) : 3), n = among ? Math.max(0.02, (l.pos[1] - lo[1]) * 0.25) : Math.max(0.02, (far - R) * 0.5), f = far + reach, size = Math.max(0.002, l.wide ?? 0.2), out = Math.cos((Math.min(179, Math.max(1, l.cone)) * Math.PI) / 360); LM.push(mul(lens(wide, 1, n, f), seat(l.pos, x, y, z))); LP.set([...l.pos, l.kind === 'spot' ? 2 : 1], i * 4); LA.set([...unit(l.aim.map((q, e) => q - l.pos[e]) as V3), Math.max(out + 1e-3, out + (1 - out) * Math.min(1, Math.max(0, l.edge)))], i * 4); LC[i * 4 + 3] = out;
        // How wide the soft edge can get, seen in the map, and how much of it each step of depth between the thing and its shadow gives.
        LW.set([Math.min(0.24, (among ? (size / wide / Math.max(0.1, l.pos[1] - lo[1])) * 0.5 : ((size / wide) * R) / Math.max(0.05, far * far - R * R)) + 0.004), (size / (2 * wide)) * ((f - n) / (n * f)), 0, 0.0006], i * 4); if (l.kind === 'lamp') LA[i * 4 + 3] = size; }
      LC.set(l.colour.map((c) => c * l.power), i * 4); if (l.flames && s.flames && l.kind === 'lamp') LC[i * 4 + 3] = 1;
    }); while (LM.length < 4) LM.push(new Float32Array(16));
    const SM = ROUND.map((d) => { const z = d.map((x) => -x) as V3, [x, y] = aside(z); return mul(box(R, 0, reach * 2), seat(mid.map((q, e) => q + d[e] * reach) as V3, x, y, z)); }), flat = (l: M4[]) => { const o = new Float32Array(l.length * 16); l.forEach((m, i) => o.set(m, i * 16)); return o; };
    this.lampMap ??= gpu.tex(side, side, 'depth'); this.lessMap ??= gpu.tex(side / 4, side / 4, 'depth'); this.skyMap ??= gpu.tex(small ? 768 : 1024, small ? 768 : 1024, 'depth');
    const sig = JSON.stringify([signs, lamps.map((l) => [l.kind, l.round, l.up, l.pos]), ...(swift ? [mid, R, sole] : [])]), lampsNew = sig !== this.drawn, due: number[] = []; for (let k = 0; k < SKIES; k++) { const i = ((this.next + k) * 5) % SKIES; if (this.sky[i]?.is !== sig) due.push(i); }
    /* Nobody sees that light from the sky is a few pictures old in some places. */ if (swift && this.sky.length === SKIES && due.length) { /* What moves fast would stand in the dark of where it was, so then more of them are new. */ if (!this.turned) { let far = 0; for (const t of s.things) { const m = placed(t), was = this.stood.get(t.id); if (was) far = Math.max(far, Math.hypot(m[12] - was[0], m[13] - was[1], m[14] - was[2])); this.stood.set(t.id, [m[12], m[13], m[14]]); } if (this.stood.size > s.things.length * 2 + 8) this.stood.clear(); const turn = Math.min(SKIES, Math.max(TURN, Math.ceil((SKIES * far) / (R * 0.04)))); this.late = Math.min(R * 0.04, (far * SKIES) / turn); due.length = Math.min(due.length, turn); this.next = (this.next + turn) % SKIES; } else due.length = 0; this.turned = true; } else if (!swift) this.late = 0; if (lampsNew || due.length) {
      if (lampsNew) this.turns++; this.drawn = sig; const p = gpu.prog(CAST, DARK(false)), torn = s.things.some((t) => t.stuff.torn) ? gpu.prog(CAST, DARK(true)) : undefined; if (p) { g.enable(g.DEPTH_TEST); g.depthFunc(g.LEQUAL); g.depthMask(true); g.disable(g.BLEND); g.disable(g.CULL_FACE); g.enable(g.POLYGON_OFFSET_FILL); gpu.use(p, {}); g.clearDepth(1);
        const cast = (V: M4, low: boolean, up = false) => { let now = p; gpu.use(p, { zV: V }); for (const t of s.things) { /* What is beside all that the map shows. */ if (V[15] === 1) { const [c, r] = this.round(t), a = r / R; if ([0, 1].some((k) => Math.abs(V[k] * c[0] + V[4 + k] * c[1] + V[8 + k] * c[2] + V[12 + k]) > 1 + a)) continue; } if (((t.stuff.clear ?? 0) > 0.5 && (low || !gathers(s, t))) || t.catch || (t === floor && up)) continue; const q = t.stuff.torn && torn && !low ? torn : p; if (q !== now) { now = q; gpu.use(q, { zV: V }); } gpu.set({ zB: placed(t), SHEER: t.stuff.net ? (s.drawn ? 1.1 : 0.8) : (t.stuff.sheer ?? 0) * 0.85, ...(q === p ? {} : { WIDE: t.stuff.wide ?? [1, 1], THREAD: t.stuff.thread ?? 0.003, ...pierced(t.stuff) }) }); this.draw(t, low); } }, part = this.skyMap.w / 4;
        /* A shadow can show nothing smaller than a point of its map. */ this.look(`lamp/${R}`, { k: 1, off: (R * 2) / half });
        if (lampsNew) { gpu.into([], this.lampMap); g.clear(g.DEPTH_BUFFER_BIT); g.polygonOffset(1.5, 2); lamps.forEach((l, i) => { g.viewport((i & 1) * half, (i >> 1) * half, half, half); cast(LM[i], false, l.kind === 'sun' ? l.up > 0 : !!floor && l.pos[1] > placed(floor)[13]); }); } gpu.into([], this.skyMap); g.polygonOffset(2, 4); if (due.length === SKIES) g.clear(g.DEPTH_BUFFER_BIT); else if (due.length) g.enable(g.SCISSOR_TEST); for (const i of due) { const x = (i & 3) * part, y = (i >> 2) * part; if (due.length < SKIES) { g.scissor(x, y, part, part); g.clear(g.DEPTH_BUFFER_BIT); } g.viewport(x, y, part, part); cast(SM[i], true, true); this.sky[i] = { is: sig, V: SM[i] }; } g.disable(g.SCISSOR_TEST); g.disable(g.POLYGON_OFFSET_FILL); if (lampsNew) { g.depthFunc(g.ALWAYS); gpu.into([], this.lessMap); gpu.pass(LESS, { S: { raw: this.lampMap } }); g.depthFunc(g.LEQUAL); } }
    }
    const SC = new Float32Array(SKIES * 4); ROUND.forEach((d, i) => SC.set(light(d), i * 4));
    const dist = Math.hypot(...view.eye.map((x, i) => x - mid[i])), near = Math.max(0.02, dist - R * 3), /* The camera of a film may look past the middle of the picture. */ sx = dot(view.z, view.x), sy = dot(view.z, view.y), P = lens(view.tall, w / h, near, dist + Math.max(40, R * 30)), V = (P.set([sx / (view.tall * (w / h)), sy / view.tall], 8), mul(P, seat(view.eye, view.x, view.y, view.z.map((q, i) => q - view.x[i] * sx - view.y[i] * sy) as V3))), sk = new Float32Array(SKIES * 4); ROUND.forEach((d, i) => sk.set(d, i * 4));
    const pts = (h / 2 / view.tall) / (small ? 1.25 : 0.8); this.sides = sidesOf(V); this.look(`${view.eye}/${pts}/${[...V]}`, { eye: view.eye, k: pts, sides: this.sides });
    return { view, V, mid, R, near, wide: w / h, vals: { SH: this.lampMap, SHS: this.lessMap, SHR: { raw: this.lampMap }, AO: this.skyMap, AOR: { raw: this.skyMap }, LM: flat(LM), LW, LP, LC, LA, MANY: lamps.length, SK: sk, SC, SM: flat(SM.map((V, i) => this.sky[i]?.V ?? V)), SLIP: Math.max(R * 0.012, this.late), HALF: half / side, SOFTER: [1.2 / half, 0], EYE: view.eye, zV: V, EXPO: s.exposure, ...cloudy(s) } };
  }
  private turns = 0; private told?: { tex: Tex; turn: number };
  /** How far each lamp sees, for smoke that things throw their shadow on. After `see`. */
  hides(): { tex: Tex; is: string } | undefined { const { gpu } = this; if (!this.lampMap) return undefined; const side = this.small ? 256 : 512; if (this.told?.turn !== this.turns) { const tex = this.told?.tex ?? gpu.tex(side, side, 'rgba32', { soft: false }); gpu.run(HIDES, [tex], { S: { raw: this.lampMap }, K: this.lampMap.w / side }); this.told = { tex, turn: this.turns }; } return { tex: this.told.tex, is: String(this.turns) }; }
  private boxes = new WeakMap<Net, { moved: number; b: [V3, V3] }>();
  boundsOf(n: Net) { let b = this.boxes.get(n); if (b?.moved !== n.moved) this.boxes.set(n, (b = { moved: n.moved, b: bounds(n) })); return b!.b; }
}
