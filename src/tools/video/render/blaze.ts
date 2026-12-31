import type { ColourNode } from '../nodes';
import type { Ask } from '../fire/fires';
import { BLOCK, type Card, type Tex, type V3 } from '../fire/grid';
import { flames, Painter, RAMP, spaceOf, type Lamp as FireLamp, type Look, type View } from '../fire/look';
import { bodyOf, glowsOf, lookOf, plain, sceneOf, timingOf } from '../fire/nodes';
import { Solver, cubesOf } from '../fire/solver';
import { shiny } from './real';
import type { Lamp, Scene, Veil } from './scene';
import { mul, opposite, placed, shone } from './stage';
import type { Moment } from '../keep/shelf';

/** A phone. */
const small_ = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;

/** How much flame there is at each height of the box, how hot it looks, and where its middle is. */
const TELL = `uniform sampler2D D,BU;uniform Grid M,K;out vec4 o;void main(){int y=int(gl_FragCoord.x);o=vec4(0.);for(int z=0;z<K.n.z;z++)for(int x=0;x<K.n.x;x++){ivec3 b=ivec3(x,y,z);if(texelFetch(BU,at(b,K),0).x<=0.)continue;for(int i=0;i<8;i++){vec3 p=(vec3(b)+vec3(ivec3(i&1,(i>>1)&1,i>>2))*.5+.25)*${BLOCK}.;vec4 d=tri(D,p,M);float w=d.w*d.w*.125,h=clamp(d.y*.42+d.w*.28,0.,1.);o+=vec4(w,w*h,w*p.x,w*p.z);}}}`;
/** Fire as someone draws it: a few flat colours with firm borders, and smoke in two tones. */
const DRAWN = `uniform sampler2D S;out vec4 o;void main(){vec4 s=texture(S,u);float l=max(s.r,max(s.g,s.b)),e=max(fwidth(l),1e-4)*.8,f=max(fwidth(s.a),1e-4)*.8,warm=smoothstep(.12,.4,(s.r-s.b)/max(l,1e-3));
  float a=smoothstep(.4-f,.4+f,s.a);vec3 c=s.rgb/max(s.a,1e-3);/* Smoke has a few tones with firm borders. The darkest lean to blue, as shadows of drawn things do. */float y=max(dot(c,vec3(.3,.59,.11)),.02),z=log2(y)/.75,r=fract(z),wz=clamp(fwidth(z)*.8,1e-3,.5),n=floor(z)+smoothstep(1.-wz,1.,r),tone=exp2((n+.55)*.75);vec3 smoke=mix(c*tone/y,vec3(.19,.17,.27)*tone*4.5,.35*(1.-smoothstep(.12,.34,tone))),deep=c/max(max(c.r,max(c.g,c.b)),1e-3);float i=smoothstep(.45-e,.45+e,l),j=smoothstep(.72-e,.72+e,l),k=smoothstep(.93-e,.93+e,l);
  vec3 flame=mix(mix(mix(deep*vec3(.78,.5,.5),deep*vec3(1.,.8,.7),i),mix(deep,vec3(1.,.86,.35),.55),j),vec3(1.,.97,.82),k);float q=smoothstep(.22-e,.22+e,l*warm);c=mix(smoke,flame,q);a=max(a,q);o=vec4(c*a,a);}`;

/** What a fire gave over the last moments, so that its light does not jump about: the first row follows it within half a second, the second within two. */
const CALM = `uniform sampler2D NOW,WAS;uniform vec2 MUCH;out vec4 o;void main(){ivec2 p=ivec2(gl_FragCoord.xy);o=mix(texelFetch(WAS,p,0),texelFetch(NOW,ivec2(p.x,0),0),p.y>0?MUCH.y:MUCH.x);}`;
/** The light of a fire as someone draws it: rings of warm colour with firm borders on all that faces it, and a soft glow on what is wide and even, like a floor. */
const POOL = `uniform sampler2D FAR;uniform vec3 EYE,AX,AY,AZ,AT,COL;uniform float POW,BEAT;out vec4 o;void main(){vec4 g=texture(FAR,u);o=vec4(0.,0.,0.,1.);if(g.w<=0.)return;vec2 q=u*2.-1.;vec3 P=EYE+normalize(AZ+AX*q.x+AY*q.y)*g.w,d=AT-P;float r=max(dot(d,d),.01),even=step(1.5,length(g.xyz)),e=log2(POW*max(dot(normalize(g.xyz),d/sqrt(r))*.9+.1,0.)/r+1e-4),w=max(fwidth(e),1e-4)*.8;w=min(w,.5);
  float l=smoothstep(-2.2-w,-2.2+w,e)*.34+smoothstep(-.7-w,-.7+w,e)*.33+smoothstep(.8-w,.8+w,e)*.33;/* A little noise, or the glow would show steps of its own. */vec3 col=COL;if(even>.5){col=pow(COL,vec3(.62));l=smoothstep(-4.4,1.9,e)+(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.;}l=max(l*BEAT,0.);o=vec4(col*l,1.-.32*l);}`;

/** How much smoke stands in the way of each lamp, seen from the lamp: how thick it is in all, and between which depths it stands. Four small pictures beside each other. */
const VEILS = `uniform sampler2D D;uniform Grid M;uniform vec4 BACK[16],INTO[4];uniform vec4 ON;uniform float DENSE;out vec4 o;void main(){vec2 q=u*2.;ivec2 e=ivec2(q);int i=e.x+e.y*2;o=vec4(0.,0.,1.,1.);if(ON[i]<=0.)return;vec2 t=(q-vec2(e))*2.-1.;mat4 B=mat4(BACK[i*4],BACK[i*4+1],BACK[i*4+2],BACK[i*4+3]),I=mat4(INTO[0],INTO[1],INTO[2],INTO[3]);vec4 c0=B*vec4(t,-1.,1.),c1=B*vec4(t,1.,1.);
  vec3 a=(I*vec4(c0.xyz/c0.w,1.)).xyz,b=(I*vec4(c1.xyz/c1.w,1.)).xyz,d=b-a,v=1./(d+vec3(equal(d,vec3(0.)))*1e-9),n=vec3(M.n),p=min(-a*v,(n-a)*v),r=max(-a*v,(n-a)*v);float in_=max(max(p.x,p.y),max(p.z,0.)),out_=min(min(r.x,r.y),min(r.z,1.));if(in_>=out_)return;
  float s=0.,x=-1.,y=0.,w=(out_-in_)/28.;for(int k=0;k<28;k++){float t=in_+(float(k)+.5)*w,m=tri(D,a+d*t,M).x;if(m>.004){if(x<0.)x=t-w*.5;y=t+w*.5;s+=m;}}if(x<0.)return;
  /* How far along is told as the depth that the lamp's own map has there. */float W0=1./c0.w,W1=1./c1.w;vec2 z=vec2(x,y);z=(z*W1-(1.-z)*W0)/(z*W1+(1.-z)*W0)*.5+.5;o=vec4(s*w*length(d)*DENSE,z,1.);}`;
/** Fire and smoke in a 3D Scene. It burns as anywhere else, but stands among the things of the scene: they hide it, the lamps of the scene shine through its smoke, and its flames light the things. */
const wide = new WeakMap<object, V3>();
export class Blaze {
  /** What the flames gave in the last step, and over the last moments. */ private now?: Tex; private calm: Tex[] = []; private beat = 1; private toldOf = ''; private solver?: Solver; private painter?: Painter; private boxed = ''; private owed = 0; private sums = new Float32Array(0); private glow?: Lamp; private store?: { b: WebGLBuffer; sync?: WebGLSync; n: number }; private to?: Tex; private flat?: Tex; private toldAt = -1;
  constructor(private card: Card) {}
  drop() { const { g } = this.card; this.painter?.drop(); this.solver?.drop(); this.card.free(this.veils, this.now, ...this.calm, this.to, this.flat, this.rings, this.void_, this.seen); this.now = undefined; this.calm = []; this.void_ = this.seen = this.mirrored = undefined; this.veils = undefined; this.rings = undefined; if (this.store) { g.deleteBuffer(this.store.b); if (this.store.sync) g.deleteSync(this.store.sync); } this.solver = this.painter = this.to = this.flat = this.store = this.glow = undefined; this.boxed = this.held = ''; this.owed = 0; this.toldAt = -1; }
  reset() { this.solver?.reset(); this.calm.forEach((x) => this.card.clear(x)); this.mirrored = undefined; this.held = ''; this.owed = 0; this.toldAt = -1; this.glow = undefined; if (this.store?.sync) { this.card.g.deleteSync(this.store.sync); this.store.sync = undefined; } }
  /** Where the fire is, and how calm its light, for going on from here later. */
  save(most: number): Moment | undefined {
    const { solver: s, card, owed } = this; if (!s || s.weight > most) return undefined; const x = s.save(), { l, bytes } = card.twins(this.calm); return { bytes: s.weight + bytes, load: () => { if (this.solver !== s) return; this.reset(); s.load(x); this.owed = owed; if (l.length === this.calm.length) l.forEach((q, i) => card.copy(q, this.calm[i])); }, drop: () => { if (this.solver === s) s.free(x); card.free(...l); } };
  }
  step(l: ColourNode[], sim: ColourNode, time: number, dt: number) {
    const { card } = this, own = timingOf(l, sim), s = sceneOf(l, sim, time - own.before, { half: [1, 1], at: [0, 1, 0] }), boxed = JSON.stringify([s.box, card.most]); if (cubesOf(s.box).some((x) => !(x > 0))) return;
    if (this.boxed !== boxed) { this.drop(); this.boxed = boxed; const box = { ...s.box }; for (let i = 0; i < 6; i++) { const n = cubesOf(box), all = n[0] * n[1] * n[2] * box.fine ** 3; if (all < (card.most * 0.9) ** 2 && all < 34e6) break; if (box.fine === 2) box.fine = 1; else box.detail = Math.max(32, box.detail * 0.75); } this.solver = new Solver(card, box); this.painter = new Painter(card, this.solver); }
    const pace = own.speed / own.rate; for (this.owed += dt; this.owed > pace * 0.999; this.owed -= pace) { this.solver!.step({ ...s, box: this.solver!.box }, pace); this.follow(pace); }
  }
  /** Once a step, so that it comes out the same however the film is played. */
  private follow(dt: number) {
    const { card } = this, s = this.solver!, n = s.k.n[1]; if (this.now?.w !== n) { card.free(this.now, ...this.calm); this.now = card.tex(n, 1, 'rgba32'); this.calm = [card.tex(n, 2, 'rgba32'), card.tex(n, 2, 'rgba32')]; this.calm.forEach((x) => card.clear(x)); }
    const [was, next] = this.calm; card.run(TELL, [this.now], { D: s.smoke, BU: s.busy, M: s.m, K: s.k }); card.run(CALM, [next], { NOW: this.now, WAS: was, MUCH: [1 - Math.exp(-dt / 0.4), 1 - Math.exp(-dt / 2)] }); this.calm = [next, was];
  }
  /** Something as wide and even as a floor, next to the fire. */
  even(t: Scene['things'][number], all: Float32Array): boolean {
    if (t.flat) return true; if (!t.convex || t.ball || t.liquid || !this.solver) return false; let half = wide.get(t.net); if (!half) { const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9], { x } = t.net; for (let i = 0; i < x.length; i += 4) for (let c = 0; c < 3; c++) { lo[c] = Math.min(lo[c], x[i + c]); hi[c] = Math.max(hi[c], x[i + c]); } wide.set(t.net, (half = hi.map((q, c) => q - lo[c]) as V3)); }
    const m = placed(t), size = half.map((q, c) => q * Math.hypot(m[c * 4], m[c * 4 + 1], m[c * 4 + 2])).sort((a, b) => b - a); return size[1] > 1.5 * Math.max(this.solver.size[0], this.solver.size[2]) * Math.hypot(all[0], all[1], all[2]);
  }
  /** The air that it moves, for others that fly in it. */
  get air() { const s = this.solver; return s && { flow: s.air, smoke: s.smoke, n: s.n.n, t: s.n.t, m: s.m.n, u: s.m.t, h: s.h, size: s.size }; }
  private hidden?: Look['hidden'];
  /** Things stand between the smoke and the lamps. */
  shade(l: ColourNode[], id: string, all: Float32Array, x?: { tex: { t: WebGLTexture; w: number; h: number }; is: string; LM: Float32Array }) {
    const { solver: s } = this; if (!s || !x) { this.hidden = undefined; return; } const { scale, turn } = bodyOf(l, id), space = spaceOf({ place: [all[9], all[10], all[11]], turn, scale, foot: true }, s.size), h = s.h / s.box.fine, at = (c: V3) => space.out([c[0] * h - s.size[0] / 2, c[1] * h, c[2] * h - s.size[2] / 2]), o = at([0, 0, 0]), out = new Float32Array(16), told = new Float32Array(64); for (let c = 0; c < 3; c++) { const p: V3 = [0, 0, 0]; p[c] = 1; at(p).forEach((q, r) => { out[c * 4 + r] = q - o[r]; }); } out.set([...o, 1], 12);
    for (let i = 0; i < 4; i++) told.set(mul(x.LM.subarray(i * 16, i * 16 + 16), out), i * 16); this.hidden = { tex: { ...x.tex, form: 'rgba32' }, told, is: x.is };
  }
  /** How it looks, seen from the scene. */
  private look(l: ColourNode[], id: string, scene: Scene, all: Float32Array): Look {
    const n = l.find((x) => x.id === id), pic: ColourNode = { ...plain('fire'), id: `${id}/fire`, ins: n?.ins?.dye ? { dye: n.ins.dye } : {} }, k = lookOf([...l, pic], pic.id), own = k.lamps[0], { scale, turn } = bodyOf(l, id), dim = Math.min(1.4, scene.room.bright * 1.6);
    return { ...k, hidden: this.hidden, lamps: scene.lamps.map((x): FireLamp => ({ ...x, power: x.power / 0.6, forward: own.forward })), sky: scene.room.colour.map((c, i) => c * dim * [0.34, 0.4, 0.5][i]) as V3, body: { place: [all[9], all[10], all[11]], turn, scale, foot: true } };
  }
  /** The light of its flames, as a lamp in the scene. While a film plays it is that of a picture or two ago. */
  lamp(l: ColourNode[], id: string, scene: Scene, all: Float32Array, wait: boolean, /** For a drawn look: calm, with `beat` for how it flickers. */ calm = false): Lamp | undefined {
    const { solver: s, card } = this; if (!s) return undefined; const of = calm ? 'calm' : ''; if (this.toldOf !== of) { this.toldOf = of; this.toldAt = -1; this.glow = undefined; if (this.store?.sync) { card.g.deleteSync(this.store.sync); this.store.sync = undefined; } } if (this.toldAt === s.steps && (wait || this.glow)) return this.glow; const g = card.g, n = s.k.n[1], rows = calm ? 2 : 1; if (!this.now || this.now.w !== n) return undefined; if (this.sums.length !== n * 4 * rows) this.sums = new Float32Array(n * 4 * rows);
    const count = () => { if (!calm) return one(this.sums); const slow = one(this.sums.subarray(n * 4)); const sent = (at: number) => { let x = 0; for (let i = 0; i < n; i++) x += Math.max(0, this.sums[(at + i) * 4 + 1]); return x; }; const more = sent(0) / Math.max(sent(n), 1e-9); this.beat = slow ? Math.min(1, more * 3) * (1 + 0.1 * Math.tanh(4 * (more - 1)) + /* It breathes a little. */ 0.05 * Math.sin(s.time * 3.1) + 0.03 * Math.sin(s.time * 5.3 + 1)) : 0; return slow; };
    const one = (d: Float32Array) => {
      const H = s.h / s.box.fine, V = (BLOCK * H) ** 3; let w = 0, h = 0, x = 0, y = 0, z = 0; for (let i = 0; i < n; i++) { const a = d[i * 4]; if (!(a > 0)) continue; w += a; h += d[i * 4 + 1]; x += d[i * 4 + 2]; z += d[i * 4 + 3]; y += a * (i + 0.5) * BLOCK; } if (!(w * V > 1e-7)) return undefined;
      const k = this.look(l, id, scene, all), ramp = flames(k.colours), at = Math.min(RAMP - 1, Math.round((h / w) * (RAMP - 1))) * 4, c = [ramp[at], ramp[at + 1], ramp[at + 2]], top = Math.max(...c, 1e-4), space = spaceOf(k.body, s.size), size = Math.cbrt(w * V) * k.body.scale;
      // What it sends to every side, held back by how thick the flames themselves are.
      const all_ = w * V * k.colours.bright * Math.max(0.2, k.colours.thick) * k.body.scale ** 2, power = (all_ * top * 9) / (1 + all_ * 0.5); return { kind: 'lamp', round: 0, up: 0, pos: space.out([(x / w) * H - s.size[0] / 2, (y / w) * H * 2.2 + size * 0.5, (z / w) * H - s.size[2] / 2]), aim: [0, 0, 0], cone: 40, edge: 0.3, colour: c.map((q) => q / top) as V3, power, wide: Math.max(0.03, size * 0.5), flames: true } as Lamp;
    };
    if (!wait && this.store?.sync) { const st = g.clientWaitSync(this.store.sync, 0, 0); if (st === g.TIMEOUT_EXPIRED) return this.glow; g.deleteSync(this.store.sync); this.store.sync = undefined; if (this.store.n === n) { g.bindBuffer(g.PIXEL_PACK_BUFFER, this.store.b); g.getBufferSubData(g.PIXEL_PACK_BUFFER, 0, this.sums); g.bindBuffer(g.PIXEL_PACK_BUFFER, null); this.glow = count(); } }
    card.frame([calm ? this.calm[0] : this.now]); this.toldAt = s.steps; if (wait) { g.readPixels(0, 0, n, rows, g.RGBA, g.FLOAT, this.sums); return (this.glow = count()); }
    this.store ??= { b: g.createBuffer()!, n }; this.store.n = n; g.bindBuffer(g.PIXEL_PACK_BUFFER, this.store.b); g.bufferData(g.PIXEL_PACK_BUFFER, n * 16 * rows, g.STREAM_READ); g.readPixels(0, 0, n, rows, g.RGBA, g.FLOAT, 0); g.bindBuffer(g.PIXEL_PACK_BUFFER, null); this.store.sync = g.fenceSync(g.SYNC_GPU_COMMANDS_COMPLETE, 0) ?? undefined; g.flush(); return this.glow;
  }
  private rings?: Tex; private held = '';
  /** What its light adds in a drawn look: the picture gets this much brighter, and that twice. */
  pool(lamp: Lamp, view: View, far: Tex, w: number, h: number): Tex {
    const { card } = this, W = view.tall * (w / h); if (this.rings?.w !== w || this.rings.h !== h) { card.free(this.rings); this.rings = card.tex(w, h, 'rgba8'); } const top = Math.max(...lamp.colour), col = lamp.colour.map((c) => Math.min(1, (c / top) * 0.9 + 0.06)) as V3;
    card.run(POOL, [this.rings], { FAR: far, EYE: view.eye, AX: view.x.map((c) => c * W), AY: view.y.map((c) => c * view.tall), AZ: view.z, AT: lamp.pos, COL: col, POW: lamp.power, BEAT: this.beat }); return this.rings;
  }
  private veils?: Tex;
  /** The shadow of its smoke. Light of its own flames knows nothing of it: that is held back by the smoke already. */
  veil(l: ColourNode[], id: string, scene: Scene, all: Float32Array): Veil | undefined {
    const { solver: s, card } = this; if (!s || !scene.lamps.length) return undefined; const look = this.look(l, id, scene, all), dense = look.colours.dense; if (!(dense > 0)) return undefined; const h = s.h / s.box.fine, side = small_ ? 192 : 384;
    return { is: `${s.life}/${s.steps}/${dense}/${JSON.stringify(look.body)}`, draw: (lamps) => {
      this.veils ??= card.tex(side, side); const space = spaceOf(look.body, s.size), at = (p: V3): V3 => { const q = space.into(p); return [(q[0] + s.size[0] / 2) / h, q[1] / h, (q[2] + s.size[2] / 2) / h]; }, o = at([0, 0, 0]), into = new Float32Array(16); for (let c = 0; c < 3; c++) { const p: V3 = [0, 0, 0]; p[c] = 1; at(p).forEach((x, r) => { into[c * 4 + r] = x - o[r]; }); } into.set([...o, 1], 12);
      const back = new Float32Array(64), VM = new Float32Array(64), mid = space.out([0, s.size[1] / 2, 0]), R = (Math.hypot(...s.size) / 2) * look.body.scale; lamps.forEach((x, i) => { const m = shone(x, mid, R); VM.set(m, i * 16); back.set(opposite(m), i * 16); }); const on = [0, 1, 2, 3].map((i) => (lamps[i] && !lamps[i].flames ? 1 : 0));
      card.run(VEILS, [this.veils], { D: s.smoke, M: s.m, BACK: back, INTO: into, ON: on, DENSE: dense * h }); return { VEIL: { ...this.veils, form: 'rgba16' }, VM, VEILS: on };
    } };
  }
  private void_?: Tex; private mirrored?: { at: string; is: NonNullable<Scene['flames']> };
  /** The fire as the things see it that mirror it, from beside it: a small picture that stands where it burns. */
  mirror(l: ColourNode[], id: string, scene: Scene, all: Float32Array, live: boolean): Scene['flames'] {
    const { solver: s, painter: p, card } = this; if (!s || !p) return undefined; const { scale, turn } = bodyOf(l, id), space = spaceOf({ place: [all[9], all[10], all[11]], turn, scale, foot: true }, s.size), mid = space.out([0, s.size[1] / 2, 0]), half: [number, number] = [(Math.hypot(s.size[0], s.size[2]) / 2) * scale, (s.size[1] / 2) * scale];
    // From where the closest shiny thing is.
    let near = 1e9, z: V3 = [0, 0, -1]; for (const t of scene.things) { if (!shiny(t) || t.catch || t.flat) continue; const m = placed(t), d = [m[12] - mid[0], m[14] - mid[2]], far = Math.hypot(...d); if (far < near && far > 1e-3) { near = far; z = [-d[0] / far, 0, -d[1] / far]; } }
    const far = Math.max(...half) * 6, tall = half[1] / far, h = small_ ? 128 : 224, w = Math.max(16, Math.round((h * half[0]) / half[1] / 8) * 8), at = JSON.stringify([s.steps, z.map((x) => x.toFixed(2)), mid, half, scene.lamps, l.find((x) => x.id === id)?.v]); if (this.mirrored?.at === at || (live && this.mirrored && s.steps % 2)) return this.mirrored!.is;
    this.void_ ??= card.tex(1, 1); this.seen ??= card.tex(w, h, 'rgba8'); if (this.seen.w !== w || this.seen.h !== h) { card.free(this.seen); this.seen = card.tex(w, h, 'rgba8'); } const look = this.look(l, id, scene, all); p.paint({ ...look, bloom: 0 }, w, h, 'picture', false, live, { view: { eye: mid.map((x, i) => x - z[i] * far) as V3, x: [-z[2], 0, z[0]], y: [0, 1, 0], z, tall }, far: this.void_, to: this.seen });
    const is = { tex: { ...p.bare, form: 'rgba16' as const }, mid, half, gain: look.exposure / Math.max(scene.exposure, 1e-3) }; this.mirrored = { at, is }; return is;
  }
  private seen?: Tex;
  /** The fire alone, with see-through parts. `far` says how far away the closest thing is at each point. */
  paint(l: ColourNode[], q: Ask, id: string, scene: Scene, all: Float32Array, view: View, far: Tex, w: number, h: number, /** Flat colours with firm borders, or `bare`: without the light that spills over. */ drawn: boolean | 'bare', /** The drawing this is, where one is held for more than one picture. */ n?: number): Tex | undefined {
    const { solver: s, painter: p, card } = this; if (!s || !p) return undefined; const held = n === undefined ? '' : `${n}/${w}x${h}/${q.how}${q.how === 'still' ? s.steps : ''}/${JSON.stringify([view, l.find((x) => x.id === id)?.v])}`; if (held && held === this.held && this.flat) return this.flat; this.held = held; if (this.to?.w !== w || this.to.h !== h) { card.free(this.to, this.flat); this.flat = undefined; this.to = card.tex(w, h, 'rgba8'); } const me = l.find((x) => x.id === id), sim = me?.ins?.fire ? l.find((x) => x.id === me.ins!.fire.split(':')[0]) : undefined; if (sim) for (const [k, glow] of glowsOf(l, sim)) { const x = s.sparks.get(k); if (x) x.glow = glow; }
    const look = this.look(l, id, scene, all); p.paint(drawn ? { ...look, bloom: 0 } : look, w, h, 'picture', false, q.how === 'live', { view, far, to: this.to }); if (drawn !== true) return this.to; this.flat ??= card.tex(w, h, 'rgba8'); card.run(DRAWN, [this.flat], { S: this.to }); return this.flat;
  }
}
