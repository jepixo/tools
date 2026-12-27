import type { ColourNode } from '../nodes';
import type { Ask, Shot } from '../fire/fires';
import type { Card, Tex } from '../fire/grid';
import { isFire, kinOf, opt } from '../fire/nodes';
import { bringIn, type Kind, type Work } from '../water/runs';
import { Tailor, type Print, type Show } from './look';
import { clothAt, clothLook, clothOf, clothTiming, clothWait, fitsOf, piecesOf } from './nodes';
import { Solver } from './solver';

const SHOWN: Partial<Record<Ask['step']['show'], Show>> = { shade: 'shadow', light: 'light', taut: 'taut' };
/** Cloth as a simulation that `Runs` can keep going. */
class ClothWork implements Work {
  steps = 0; private cloth?: Solver; private tailor: Tailor; private prints: { shot: Shot; tex: Tex }[] = []; private seen = 0; private now = 0;
  constructor(private card: Card) { this.tailor = new Tailor(card.g, typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches, true); }
  reset() { this.cloth = undefined; this.steps = 0; }
  drop() { this.tailor.drop(); this.card.free(...this.prints.map((p) => p?.tex)); this.cloth = undefined; }
  step(l: ColourNode[], q: Ask, time: number, dt: number) {
    const sim = clothOf(l, q.step.id)!; if (!this.cloth) this.sheets = piecesOf(l, sim, q.prints); this.now = time; const s = clothAt(l, sim, time, this.sheets); if (!s.pieces.length) { this.steps++; return; } this.cloth ??= new Solver(s);
    // A film that runs fast takes several steps, so that none gets too long.
    const all = dt * 60, n = Math.max(1, Math.ceil(all / 1.3)); for (let i = 0; i < n; i++) this.cloth.step({ ...s, pace: all / n }); this.steps++;
  }
  private sheets: ReturnType<typeof piecesOf> = [];
  paint(l: ColourNode[], q: Ask, w: number, h: number) {
    const { card, cloth } = this, g = card.g; if (!cloth) { g.bindFramebuffer(g.FRAMEBUFFER, null); g.viewport(0, 0, w, h); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT); return; }
    const fits = fitsOf(l, q.step.id), prints = fits.map((f, i): Print | undefined => { const shot = q.prints?.[i]; if (!shot) return undefined; const had = this.prints[i]; if (had?.shot !== shot) { this.prints[i] = { shot, tex: bringIn(card, had?.tex, shot, true) }; this.seen++; } return { t: this.prints[i].tex.t, wide: shot.w / shot.h, ...f }; });
    this.tailor.paint('cloth', { mesh: cloth.m, x: cloth.x, taut: cloth.taut, sewn: cloth.sewn() }, { ...clothLook(l, q.step.id, this.now), prints, time: this.seen }, null, w, h, SHOWN[q.step.show] ?? 'picture'); if (this.tailor.said) card.said ||= this.tailor.said;
  }
}
/** Settings of a fabric that decide how it falls. The others only decide how it looks. */
const FEEL = ['weight', 'stiff', 'give', 'slant', 'calm', 'thick', 'grip', 'tear', 'uneven', 'tears'].map((k) => `s.clothfabric.${k}`), PRINTED = ['many', 'fit'].map((k) => `s.clothpiece.${k}`);
const some = (v: Record<string, number>, on: (k: string) => boolean) => Object.fromEntries(Object.entries(v).filter(([k]) => on(k)));
/** What decides how cloth moves. What is printed on it does so only where it is cut like its print. */
const moves = (l: ColourNode[], sim: ColourNode) => { const cut = (n: ColourNode) => opt(n, 'kind') === 3, plain = l.map((n) => (n.op === 'clothpiece' && !cut(n) && n.ins?.print ? { ...n, ins: Object.fromEntries(Object.entries(n.ins).filter(([k]) => k !== 'print')) } : n)); return kinOf(plain, sim.id).map((n) => (n.op === 'clothfabric' ? { ...n, v: some(n.v, (k) => FEEL.includes(k)) } : n.op === 'clothpiece' ? { ...n, v: some(n.v, (k) => !PRINTED.includes(k)) } : n)); };
const word = (l: ColourNode[], moving: unknown) => JSON.stringify([l.map((n) => [n.id, n.op, n.off ? 1 : 0, n.v, n.ins, ...(isFire(n) ? [] : [n.kind, n.asset, n.from, n.curves, n.say])]), moving ?? 0]);

export const CLOTH: Kind = {
  slow: 13, sorry: 'This device cannot show cloth: its graphics card has no fine enough numbers', sim: clothOf, timing: clothTiming,
  words: (q, now) => { const l = q.moving ? q.at(q.from) : now, sim = clothOf(l, q.step.id); return { run: word(sim ? moves(l, sim) : [], q.moving), look: word(kinOf(l, q.step.id), q.moving), stuff: q.stuff }; },
  // Pieces and seams cannot change under way.
  frame: (l, sim) => JSON.stringify([piecesOf(l, sim), clothAt(l, sim, 0, []).seams.map((s) => [s.a, s.aSide, s.b, s.bSide, s.flip, s.part])]), make: (card) => new ClothWork(card), wait: clothWait,
};
