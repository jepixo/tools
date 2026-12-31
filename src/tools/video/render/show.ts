import { LIT_FOAM } from './froth';
import type { View } from '../fire/look';
import { Anime } from './anime';
import { Gpu, type Tex, type Val } from './gpu';
import { Painted } from './paint';
import { bare } from './bounce';
import { earthOf, Real, shiny } from './real';
import { roomOf, type Around } from './room';
import { type LookKind, type Scene, wordOf } from './scene';
import { Stage } from './stage';
import { Traced } from './trace';
import { DENSE, fineOf } from './fine';
import { Forest } from './tree';

/** Draws a scene in one of its looks. Keeps what it made, so nothing is drawn again that has not changed. */
export interface Ask { look: LookKind; w: number; h: number; /** How long the graphics card may be busy with one piece of a ray traced picture. 0 does all `passes` at once, for an export. */ ms?: number; passes?: number; /** While a film plays a traced picture has no time to get clean: then this many passes make a picture. 0 shows the realistic one until it stands still. */ live?: number; clean?: number; /** For a film that plays: what mirrors show may be a little behind. */ easy?: boolean; /** For an export: what is seen through glass and water, or in a mirror, is drawn at twice the size and made smaller, so its edges are smooth. */ fine?: boolean; /** Toon and Anime: how large the picture is that light is worked out in, against the whole one. Lines and edges are always as sharp as the picture. */ part?: number; /** Of the anime look: which drawing this is. Its lines are a little different in each. */ drawing?: number; /** Of the painted look: how freely the brush moves, and how thick the paint lies. */ loose?: number; relief?: number }
const COPY = 'in vec2 u;uniform sampler2D S;out vec4 o;void main(){o=texture(S,u);}';
/** Everything but the nets, in words, to see whether something has changed. */
const words = (s: Scene) => JSON.stringify([s.veil?.is, s.bounce, s.caustics, s.rainbow, s.lamps, { ...s.room, picture: 0 }, s.ground, s.eye, s.stage, s.exposure, s.punch, s.behind, s.bounces, s.toon, s.things.map((t) => [t.id, t.stuff.print ? { ...t.stuff, print: { ...t.stuff.print, tex: 0 } } : t.stuff, t.at && [...t.at], t.thin, t.seen, t.catch, t.flat, wordOf(t.net), !!t.fine])]);
export class Renderer {
  readonly gpu: Gpu; readonly stage: Stage; readonly forest: Forest; private real: Real; private traced: Traced; private anime: Anime; private painted: Painted; private lit?: Tex; private all?: Around; private out?: Tex; private made = ''; /** Counts up with every new picture, so that whoever goes on with it knows when to. */ version = 0;
  constructor(g: WebGL2RenderingContext, readonly small = false) { this.gpu = new Gpu(g); this.stage = new Stage(this.gpu, small); this.forest = new Forest(this.gpu, this.stage); this.real = new Real(this.gpu, this.stage, this.forest); this.traced = new Traced(this.gpu, this.stage, this.forest); this.anime = new Anime(this.gpu, this.stage); this.painted = new Painted(this.gpu, this.stage); }
  drop() { this.real.drop(); this.forest.drop(); this.traced.drop(); this.anime.drop(); this.painted.drop(); this.stage.drop(); this.gpu.drop(); this.all = this.out = this.lit = undefined; this.made = ''; }
  get said() { return this.gpu.said; } /** Passes of a traced picture that are done. */ get passes() { return this.traced.passes; } get pace() { return this.traced.pace; } get tris() { return this.forest.tris; } get fitting() { return this.forest.took; }
  /** Gives the picture as a texture, see-through where nothing is, and whether it is as good as was asked for. */
  paint(s: Scene, q: Ask): { tex: Tex; done: boolean } {
    if (s.things.some((t) => t.net.tris.length >= DENSE * 3 && !t.liquid)) { const now = performance.now(); s = { ...s, things: s.things.map((t) => { const f = t.liquid || t.stuff.torn ? undefined : fineOf(t.net, now); return f ? { ...t, fine: f, low: t.low ?? f.low } : t; }) }; }
    /* Drawn glass throws a plain shadow. */ if (q.look === 'toon' || q.look === 'anime') s = { ...s, caustics: 1, rainbow: 0, drawn: true }; const { gpu } = this, { w, h } = q; if (this.out && (this.out.w !== w || this.out.h !== h)) { gpu.free(this.out); this.out = undefined; } this.out ??= gpu.tex(w, h, 'rgba8'); const out = this.out, sig = `${w}x${h}${q.look === 'toon' || q.look === 'anime' ? '' : q.easy ? 'e' : q.fine && q.look === 'real' ? 'f' : ''}/${q.look === 'toon' || q.look === 'anime' ? q.part ?? 1 : ''}/${words(s)}/${q.look === 'anime' ? q.drawing ?? 0 : q.look === 'painted' ? `${q.loose ?? 1},${q.relief ?? 1}` : ''}`, most = q.passes ?? 256;
    if (this.made === `${q.look}/${sig}/done`) return { tex: out, done: true }; this.all = roomOf(gpu, s.room, this.all, earthOf(s)); this.stage.sweep(); const bounced = (s.bounce ?? 0) > 0 && q.look !== 'toon' && q.look !== 'anime', all = bounced ? bare(this.all, s) : this.all; gpu.with([...(s.veil ? ['VEILED'] : []), ...(bounced ? ['BOUNCED'] : [])].join('\n#define ')); const at = this.stage.see(s, w, h, all.from); if (s.veil) { Object.assign(at.vals, s.veil.draw(s.lamps.slice(0, 4))); gpu.tidy(); } const end = (tag: string) => { this.made = tag; this.version++; };
    /* What only catches shadows lies below these two. */ const caught = () => { if (!s.things.some((t) => t.catch && t.seen !== false)) return; spare(); this.real.paint({ ...s, things: s.things.map((t) => (t.catch ? t : { ...t, seen: false })), behind: false, toon: { ...s.toon, ink: 0 } }, at, all, this.lit!, q.look === 'anime'); const g = gpu.g; gpu.into([out]); g.enable(g.BLEND); g.blendFunc(g.ONE_MINUS_DST_ALPHA, g.ONE); gpu.pass(COPY, { S: this.lit }); g.disable(g.BLEND); gpu.tidy(); }, spare = () => { if (this.lit?.w === w && this.lit.h === h) return; gpu.free(this.lit); this.lit = gpu.tex(w, h, 'rgba8'); };
    if (q.look === 'anime') { this.anime.paint(s, at, this.all, out, q.drawing, q.part); caught(); end(`anime/${sig}/done`); return { tex: out, done: true }; }
    if (q.look === 'painted') { spare(); this.real.paint(s, at, all, this.lit!, false, true, 1, q.easy); this.painted.paint(s, at, this.lit!, out, q.loose, q.relief); caught(); end(`painted/${sig}/done`); return { tex: out, done: true }; }
    this.real.exact = !!q.fine; if (q.look === 'real' && q.fine && w * h < 9e6 && 2 * Math.max(w, h) <= gpu.most && s.things.some((t) => t.seen !== false && !t.catch && shiny(t))) { if (this.large?.w !== w * 2 || this.large.h !== h * 2) { gpu.free(this.large); this.large = gpu.tex(w * 2, h * 2, 'rgba8'); } this.real.samples = this.small ? 2 : 4; this.real.paint(s, at, all, this.large, false, true, 1, false, true); this.real.samples = 4; gpu.run(COPY, [out], { S: this.large }); end(`real/${sig}/done`); return { tex: out, done: true }; }
    if (q.look !== 'traced') { this.real.paint(s, at, all, out, q.look === 'toon', true, q.part, q.easy); end(`${q.look}/${sig}/done`); return { tex: out, done: true }; }
    if (q.live) { for (let i = 0; i < q.live; i++) this.traced.go(s, at, this.all, w, h, sig); this.traced.show(s, out, q.clean ?? 1); end(`live/${sig}`); return { tex: out, done: false }; }
    // All at once, but still in pieces: a graphics card that is busy for seconds is taken away from the page.
    if (!q.ms) { do { this.traced.go(s, at, this.all, w, h, sig, 60); this.traced.settle(60, h); } while (this.traced.passes < most); this.traced.show(s, out, q.clean ?? 1); end(`traced/${sig}/done`); return { tex: out, done: true }; }
    // The realistic picture stands in until the first pass is there.
    const before = this.made.startsWith('traced/') && this.made.includes(sig); if (!before) { this.real.paint(s, at, all, out); end(`traced/${sig}/0`); } if (this.traced.go(s, at, this.all, w, h, sig, q.ms)) { const n = this.traced.passes, done = n >= most; if (done || n < 8 || (n < 40 ? n % 4 : n % 12) === 0) { this.traced.show(s, out, q.clean ?? 1); end(`traced/${sig}/${done ? 'done' : n}`); } if (done) return { tex: out, done }; } return { tex: out, done: false };
  }
  /** How far the lamps see among the things, and how, for smoke. */
  hides(s: Scene, w: number, h: number) { this.gpu.with(''); this.all = roomOf(this.gpu, s.room, this.all, earthOf(s)); const at = this.stage.see(s, w, h, this.all.from), x = this.stage.hides(); this.gpu.tidy(); return x && { ...x, LM: at.vals.LM as Float32Array }; }
  /** What the camera sees and how far away it is, for fire that stands among the things. */
  far(s: Scene, w: number, h: number, /** Also water, that can be seen through. */ wet = false, /** Marks these. */ even?: (t: Scene['things'][number]) => boolean): { view: View; far: Tex } { this.gpu.with(''); const at = this.stage.see(s, w, h, this.all!.from); return { view: at.view, far: this.real.far(s, at, w, h, wet, even) }; }
  /** White water, lit as the things are. */
  froth(s: Scene, w: number, h: number, vals: Record<string, Val>, lined: boolean, /** Where it is in the picture, as shares. */ part?: number[]): Tex | undefined { const { gpu } = this; gpu.with(s.veil ? 'VEILED' : ''); const at = this.stage.see(s, w, h, this.all!.from); if (s.veil) { Object.assign(at.vals, s.veil.draw(s.lamps.slice(0, 4))); gpu.tidy(); } if (this.foam?.w !== w || this.foam.h !== h) { gpu.free(this.foam); this.foam = gpu.tex(w, h, 'rgba8'); } if (part) { const { g } = gpu; gpu.into([this.foam]); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT); gpu.part = part; } const ok = gpu.run(LIT_FOAM(lined), [this.foam], { PUNCH: s.punch, ...at.vals, SOFT: this.all!.soft, ROOM: this.all!.blur, ...vals }); gpu.tidy(); return ok ? this.foam : undefined; }
  /** What is needed to draw something of one's own among the things: where it is seen from, how far away they are, and the light. */
  among(s: Scene, w: number, h: number): { view: View; far: Tex; vals: Record<string, Val> } { const { gpu } = this; gpu.with(''); const at = this.stage.see(s, w, h, this.all!.from), far = this.real.far(s, at, w, h, false); return { view: at.view, far, vals: { ...at.vals, SOFT: this.all!.soft, ROOM: this.all!.blur } }; }
  private large?: Tex; private foam?: Tex; private laid?: Tex;
  /** A layer over the picture, painted. */
  brushed(layer: Tex, w: number, h: number, turn: number, relief: number): Tex { const { gpu } = this; gpu.with(''); if (this.laid?.w !== w || this.laid.h !== h) { gpu.free(this.laid); this.laid = gpu.tex(w, h, 'rgba8'); } this.painted.over(layer, this.laid, turn, relief); return this.laid; }
  /** Puts a picture onto the canvas of the context, or `over` what is there, or as `light` that falls on it. */
  /** What stands for the canvas. */ screen: WebGLFramebuffer | null = null;
  onto(t: Tex, w: number, h: number, over: boolean | 'light' = false) { const { g } = this.gpu; g.bindFramebuffer(g.FRAMEBUFFER, this.screen); g.viewport(0, 0, w, h); if (over) { g.enable(g.BLEND); g.blendFunc(over === 'light' ? g.DST_COLOR : g.ONE, over === 'light' ? g.SRC_ALPHA : g.ONE_MINUS_SRC_ALPHA); } this.gpu.pass(COPY, { S: t }); g.disable(g.BLEND); this.gpu.tidy(); }
}
