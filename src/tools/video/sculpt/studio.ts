import React, { useContext, useSyncExternalStore } from 'react';
import type { Cam } from '../mesh/cam';
import { framed } from '../mesh/cam';
import * as acts from './acts';
import { boot } from './boot';
import { Desk, type V } from './desk';
import { Hand, place, type Host } from './hand';
import type { Keeper } from './keep';
import type { Slide } from './picture';
import { makePics } from './pics';

/** A desk and a hand together with what the page needs of them: what is open, and what a button can ask for. */
export type Sheet = '' | 'brushes' | 'quick' | 'keys';
export class Sculpt {
  /** Everything that can be done to things, for programs and agents as well: `window.sculpt.acts`. */ readonly acts = acts; readonly hand: Hand; /** Keeps it in this browser. */ keeper!: Keeper; host?: Host; /** Turns the view, if there is one. */ look?: (fn: (c: Cam) => Partial<Cam>) => void; /** Width against height of the view. */ ratio = 1; sheet: Sheet = ''; /** A picture over the clay. */ slide?: Slide; at?: [number, number]; /** Told when something has to be drawn. */ redraw = () => {}; /** What the last picture cost. */ stats = { ms: 0, tris: 0, work: 0, sent: 0 };
  constructor(readonly desk: Desk) { this.hand = new Hand(desk); }
  setSlide(p?: Partial<Slide>) { const was = this.slide; this.slide = p && ({ ...was, ...p } as Slide); if (was && was.url !== this.slide?.url) URL.revokeObjectURL(was.url); this.desk.tell(); }
  show(sheet: Sheet) { this.sheet = this.sheet === sheet ? '' : sheet; this.at = this.hand.at && [this.hand.at.x, this.hand.at.y]; this.desk.tell(); }
  brush(id: string) { this.sheet = ''; this.desk.set((t) => { t.brush = id; t.mode = 'draw'; const g = this.desk.brush(id).group; if (g === 'Paint' && id !== 'maskpen' && t.paint === 'off') t.paint = 'rgb'; }); }
  undo() { if (!this.hand.doing && !this.desk.busy) this.desk.undo(); this.redraw(); } redo() { if (!this.hand.doing && !this.desk.busy) this.desk.redo(); this.redraw(); }
  /** The engine says so when it has no room left; then the page goes on. */
  safely(fn: () => void) { try { fn(); } catch (e) { this.desk.say(e instanceof Error ? e.message : String(e)); } this.redraw(); }
  /** The view as a picture, no wider or higher than that many dots. */ picture = (_most?: number): HTMLCanvasElement => document.createElement('canvas');
  pickColour() { const h = this.hand, a = h.at; if (!a || !this.host) return; const q = h.pick(a.x, a.y, this.host); if (q) this.desk.set((t) => { t.colour = q.colour.map(Math.round) as V; }); }
  fit(all = false) { const l = all ? this.desk.things.filter((t) => t.seen) : this.desk.thing ? [this.desk.thing] : [], lo: V = [1e30, 1e30, 1e30], hi: V = [-1e30, -1e30, -1e30]; for (const t of l) { const b = t.form.bounds(true); for (let i = 0; i < 8; i++) { const p = place(t.matrix, [i & 1 ? b.b[0] : b.a[0], i & 2 ? b.b[1] : b.a[1], i & 4 ? b.b[2] : b.a[2]]); for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], p[k]); hi[k] = Math.max(hi[k], p[k]); } } } if (lo[0] < hi[0]) this.look?.((c) => { const f = framed(c, lo, hi, this.ratio); return { at: f.at, far: f.far * 0.92, through: false }; }); }
}
/** Everything that is needed to begin: the engine, one ball of clay, and pictures of the brushes. */
export const begin = async () => { const core = await boot(), desk = new Desk(core), s = new Sculpt(desk); if (typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches) { desk.most = 120e6; desk.tool = { ...desk.tool, size: 34 }; } acts.addThing(desk, 'ball', 1.35); desk.past = []; makePics(core); return s; };
export const SculptContext = React.createContext<Sculpt | null>(null);
export const useSculpt = () => { const s = useContext(SculptContext)!; useSyncExternalStore(s.desk.sub, s.desk.get); return s; };
