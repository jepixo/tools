import type { ColourNode } from '../nodes';
import type { Ask, Shot } from '../fire/fires';
import type { Card, Tex } from '../fire/grid';
import { isFire, kinOf, opt } from '../fire/nodes';
import { bringIn, type Kind, type Work } from '../water/runs';
import { Tailor, type Moment, type Print, type Show } from './look';
import { clothAt, clothLook, clothOf, clothTiming, clothWait, fitsOf, piecesOf } from './nodes';
import { Solver, type Hand } from './solver';
import type { Order, Reply } from './cloth.worker';

const SHOWN: Partial<Record<Ask['step']['show'], Show>> = { shade: 'shadow', light: 'light', taut: 'taut' };
/** Steps that may wait beside the page. More would only make the picture late. */
const AHEAD = 4;
/** Cloth as a simulation that `Runs` can keep going. While somebody watches it is stepped in a worker, and right here where every picture has to be exact. */
export class ClothWork implements Work {
  steps = 0; away = false; due = 0; private crew?: Worker; private alone = typeof Worker === 'undefined'; private turn = 0; private last?: { m: Moment; time: number }; private again?: () => void; private cloth?: Solver; private tailor?: Tailor; private prints: { shot: Shot; tex: Tex }[] = []; private seen = 0; private now = 0;
  constructor(private card: Card) {}
  /** What fingers in the player hold. It moves on for a while after they let go, also while the film stands still. */ private fingers: Hand[] = []; private until = 0;
  pull(l: Hand[]) { this.fingers = l; if (!l.length) this.until = performance.now() + 2500; }
  get held() { return this.fingers.length > 0 || performance.now() < this.until; }
  reset() { this.cloth = undefined; this.steps = 0; this.away = false; this.due = 0; this.turn++; }
  get full() { return this.away && this.due >= AHEAD; }
  private hire(): Worker | undefined {
    if (this.alone || this.crew) return this.crew; try { this.crew = new Worker(new URL('./cloth.worker.ts', import.meta.url), { type: 'module' }); } catch { this.alone = true; return undefined; } const w = this.crew;
    w.onmessage = ({ data: o }: MessageEvent<Reply>) => { if (o.turn !== this.turn) return; this.due--; const mesh = o.mesh ?? this.last?.m.mesh; if (mesh) this.last = { m: { mesh, x: o.x, taut: o.taut, sewn: o.sewn }, time: o.time }; this.again?.(); };
    w.onerror = () => { w.terminate(); this.crew = undefined; this.alone = true; if (this.away) { this.reset(); this.last = undefined; } this.again?.(); }; return w;
  }
  drop() { this.crew?.terminate(); this.crew = undefined; this.turn++; this.tailor?.drop(); this.card.free(...this.prints.map((p) => p?.tex)); this.cloth = undefined; }
  step(l: ColourNode[], q: Ask, time: number, dt: number) {
    const sim = clothOf(l, q.step.id)!, first = !this.cloth && !this.away; if (first) this.sheets = piecesOf(l, sim, q.prints); this.now = time; const s = clothAt(l, sim, time, this.sheets); if (this.fingers.length && q.how !== 'exact') s.hands = [...(s.hands ?? []), ...this.fingers]; if (!s.pieces.length) { this.steps++; return; }
    // A film that runs fast takes several steps, so that none gets too long.
    const all = dt * 60, n = Math.max(1, Math.ceil(all / 1.3)), crew = q.how === 'exact' || this.cloth ? undefined : this.hire(); this.steps++;
    if (crew) { if (first) this.last = undefined; this.away = true; this.due++; this.again = q.again; crew.postMessage({ turn: this.turn, anew: first, scene: first ? s : { ...s, pieces: s.pieces.map((p) => ({ ...p, piece: { ...p.piece, mask: undefined } })) }, paces: Array.from({ length: n }, () => all / n), time } satisfies Order); return; }
    this.cloth ??= new Solver(s); for (let i = 0; i < n; i++) this.cloth.step({ ...s, pace: all / n });
  }
  private sheets: ReturnType<typeof piecesOf> = [];
  /** The cloth as it is now. */ get moment(): Moment | undefined { return this.now_()?.m; }
  /** Where the cloth is now, and at which moment that was. */
  now_(): { m: Moment; time: number } | undefined { const { cloth } = this; return this.away ? this.last : cloth && { m: { mesh: cloth.m, x: cloth.x, taut: cloth.taut, sewn: cloth.sewn() }, time: this.now }; }
  paint(l: ColourNode[], q: Ask, w: number, h: number) {
    const { card } = this, g = card.g, at = this.now_(), m = at?.m, now = at?.time ?? 0, tailor = (this.tailor ??= new Tailor(card.g, typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches, true)); if (!m) { g.bindFramebuffer(g.FRAMEBUFFER, null); g.viewport(0, 0, w, h); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT); return; }
    const fits = fitsOf(l, q.step.id), prints = fits.map((f, i): Print | undefined => { const shot = q.prints?.[i]; if (!shot) return undefined; const had = this.prints[i]; if (had?.shot !== shot) { this.prints[i] = { shot, tex: bringIn(card, had?.tex, shot, true) }; this.seen++; } return { t: this.prints[i].tex.t, wide: shot.w / shot.h, ...f }; });
    tailor.paint('cloth', m, { ...clothLook(l, q.step.id, now), prints, time: this.seen }, null, w, h, SHOWN[q.step.show] ?? 'picture'); if (tailor.said) card.said ||= tailor.said;
  }
}
/** Settings of a fabric that decide how it falls. The others only decide how it looks. */
const FEEL = ['weight', 'stiff', 'give', 'slant', 'calm', 'thick', 'grip', 'tear', 'uneven', 'crook', 'tears'].map((k) => `s.clothfabric.${k}`), PRINTED = ['many', 'fit'].map((k) => `s.clothpiece.${k}`);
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
