import type { ColourNode } from '../nodes';
import type { Ask, Shot } from '../fire/fires';
import type { Card, Tex } from '../fire/grid';
import { isFire, kinOf, markOf, opt } from '../fire/nodes';
import { bringIn, type Kind, type Work } from '../water/runs';
import { Tailor, type Moment, type Print, type Show } from './look';
import { clothAt, clothLook, clothOf, clothTiming, clothWait, fitsOf, nobody, piecesOf } from './nodes';
import { clothNews } from './news';
import { stampOf } from './own';
import { Reel } from './reel';
import { Solver, type Hand } from './solver';

const SHOWN: Partial<Record<Ask['step']['show'], Show>> = { shade: 'shadow', light: 'light', taut: 'taut' };
/** Cloth as a simulation that `Runs` can keep going. For the player it is worked out ahead and kept (see `Reel`), and right here, step by step, where every picture has to be exact. */
export class ClothWork implements Work {
  steps = 0; private reel?: Reel; /** Whether it is seen as the reel has it. */ private filmed = false; /** It moves on by itself, without the film. */ private loose = false; private cloth?: Solver; private tailor?: Tailor; private prints: { shot: Shot; tex: Tex }[] = []; private seen = 0; private now = 0;
  constructor(private card: Card) {}
  /** What fingers in the player hold. It moves on for a while after they let go, also while the film stands still. */ private fingers: Hand[] = []; private until = 0;
  pull(l: Hand[]) { this.fingers = l; if (!l.length) this.until = performance.now() + 2500; }
  get held() { return this.fingers.length > 0 || performance.now() < this.until; }
  get away() { return this.filmed; }
  reset() { this.cloth = undefined; this.steps = 0; }
  drop() { clothNews.delete(this); this.reel?.drop(); this.reel = undefined; this.tailor?.drop(); this.card.free(...this.prints.map((p) => p?.tex)); this.cloth = undefined; }
  film(l: ColourNode[], q: Ask, sig: string) {
    this.filmed = true; this.cloth = undefined; const reel = (this.reel ??= new Reel()), sim = clothOf(l, q.step.id); this.loose = this.held || (!!sim && q.how === 'still' && clothTiming(l, sim).idle); if (!this.loose) reel.rest(); const mark = reel.look(q, sig); this.said = reel.bad || (sim && nobody(l, sim) ? 'The mannequin could not be loaded. It is tried again every ten seconds' : ''); if (this.said) clothNews.set(this, { text: this.said, at: Infinity }); else clothNews.delete(this); return { mark, all: true, sure: reel.sure && !this.loose, waits: reel.waits && !this.loose };
  }
  /** What the user has to know. */ said = '';
  step(l: ColourNode[], q: Ask, time: number, dt: number) {
    this.steps++; if (q.how !== 'exact') { if (this.loose) this.reel?.move(l, q, time, dt, this.fingers); return; }
    this.filmed = false; const sim = clothOf(l, q.step.id)!; if (!this.cloth) this.sheets = piecesOf(l, sim, q.prints); this.now = time; const s = clothAt(l, sim, time, this.sheets); if (!s.pieces.length) return;
    // A film that runs fast takes several steps, so that none gets too long.
    const all = dt * 60, n = Math.max(1, Math.ceil(all / 1.3)); this.cloth ??= new Solver(s); for (let i = 0; i < n; i++) this.cloth.step({ ...s, pace: all / n });
  }
  private sheets: ReturnType<typeof piecesOf> = [];
  /** The cloth as it is now. */ get moment(): Moment | undefined { return this.now_()?.m; }
  /** Where the cloth is now, and at which moment that was. */
  now_(): { m: Moment; time: number } | undefined { const { cloth } = this; return this.filmed ? this.reel?.now() : cloth && { m: { mesh: cloth.m, x: cloth.x, taut: cloth.taut, sewn: cloth.sewn() }, time: this.now }; }
  paint(l: ColourNode[], q: Ask, w: number, h: number) {
    const { card } = this, g = card.g, at = this.now_(), m = at?.m, now = at?.time ?? 0, tailor = (this.tailor ??= new Tailor(card.g, typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches, true)); if (!m) { g.bindFramebuffer(g.FRAMEBUFFER, card.screen); g.viewport(0, 0, w, h); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT); return; }
    const fits = fitsOf(l, q.step.id), prints = fits.map((f, i): Print | undefined => { const shot = q.prints?.[i]; if (!shot) return undefined; const had = this.prints[i]; if (had?.shot !== shot) { this.prints[i] = { shot, tex: bringIn(card, had?.tex, shot, true) }; this.seen++; } return { t: this.prints[i].tex.t, wide: shot.w / shot.h, ...f }; });
    tailor.paint('cloth', m, { ...clothLook(l, q.step.id, now), prints, time: this.seen }, card.screen, w, h, SHOWN[q.step.show] ?? 'picture'); if (tailor.said) card.said ||= tailor.said;
  }
}
/** Settings of a fabric that decide how it falls. The others only decide how it looks. */
const FEEL = ['weight', 'stiff', 'give', 'slant', 'calm', 'thick', 'grip', 'tear', 'uneven', 'crook', 'tears'].map((k) => `s.clothfabric.${k}`), PRINTED = ['many', 'fit'].map((k) => `s.clothpiece.${k}`);
const some = (v: Record<string, number>, on: (k: string) => boolean) => Object.fromEntries(Object.entries(v).filter(([k]) => on(k)));
/** What decides how cloth moves. What is printed on it does so only where it is cut like its print. */
const moves = (l: ColourNode[], sim: ColourNode) => { const cut = (n: ColourNode) => opt(n, 'kind') === 3, plain = l.map((n) => (n.op === 'clothpiece' && !cut(n) && n.ins?.print ? { ...n, ins: Object.fromEntries(Object.entries(n.ins).filter(([k]) => k !== 'print')) } : n)); return kinOf(plain, sim.id).map((n) => (n.op === 'clothfabric' ? { ...n, v: some(n.v, (k) => FEEL.includes(k)) } : n.op === 'clothpiece' ? { ...n, v: some(n.v, (k) => !PRINTED.includes(k)) } : n)).filter((n) => n.op !== 'stuff3d'); };
const word = (l: ColourNode[], moving: unknown) => JSON.stringify([l.map((n) => [n.id, n.op, n.off ? 1 : 0, n.v, n.ins, ...(n.mesh || n.bones ? [markOf(n.mesh), n.bones] : []), ...(n.op === 'geocode' ? [n.say] : []), ...(isFire(n) ? [] : [n.kind, n.asset, n.from, n.curves, n.say, ...(n.op === 'clothcut' && n.asset ? [stampOf(n)] : [])])]), moving ?? 0]);

export const CLOTH: Kind = {
  slow: 13, sorry: 'This device cannot show cloth: its graphics card has no fine enough numbers', sim: clothOf, timing: clothTiming,
  words: (q, now) => { const l = q.moving ? q.at(q.from) : now, sim = clothOf(l, q.step.id); return { run: word(sim ? moves(l, sim) : [], q.moving), look: word(kinOf(l, q.step.id), q.moving), stuff: q.stuff }; },
  // Pieces and seams cannot change under way.
  frame: (l, sim) => JSON.stringify([piecesOf(l, sim), clothAt(l, sim, 0, []).seams.map((s) => [s.a, s.aSide, s.b, s.bSide, s.flip, s.part])]), make: (card) => new ClothWork(card), wait: clothWait,
};
