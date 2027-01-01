import type { Moment } from './look';
import { untouched } from './mesh';
import type { Mover } from './nodes';
import { pose, skin, type Body } from './person';
import { Solver, type Scene, type Skinned, type Torn } from './solver';

/** One step of a cloth: what is there, how long it is, and whether where the cloth is after it is wanted. */
export interface Step { /** Counts from the first one. */ i: number; scene: Omit<Scene, 'bodies'> & { movers?: Mover[]; /** Modelled things that cloth lies on. */ skins?: Skinned[] }; /** Seconds, as the scene counts them. */ time: number; pace: number; keep: boolean }
/** There can be three cloths: the one that is kept for the film, a quick one with fewer points, and one that moves on while the film stands still. */
export type Lane = 'full' | 'quick' | 'hand';
export interface Order { lane: Lane; /** Counts up with every new start. */ turn: number; /** Begins anew with this. */ anew?: Step; /** Goes on from here: places now and one step before, four numbers a point, what is sewn, and which of its nets it was. */ from?: { x: Float32Array; was: Float32Array; sewn: Int32Array; net: number }; steps: Step[]; person?: Body }
export type Net = Moment['mesh'];
/** Where a cloth is, small enough that a whole film of it can be kept: shares of a box around it. The net and what is sewn come along only when they are new. */
export interface Frame { i: number; time: number; q: Uint16Array; low: [number, number, number]; size: number; taut: Uint8Array; sewn?: Int32Array; mesh?: Net }
export interface Reply { /** It is there and listens. */ ready?: boolean; lane: Lane; turn: number; /** What went wrong. */ bad?: string; frame?: Frame; /** The last step that is done, how many were, and how long they took. */ done: number; many: number; ms: number }

interface Cloth { turn: number; s: Solver; /** The net and the seams that were sent last. */ net: number; sewn: string; worn: Skinned[] }
/** Torn nets that are remembered, so that a hand can take hold of a torn cloth. */
const NETS = 160;
/** Works cloth out, step by step. It sits beside the page, or on it where a browser allows nothing else. */
export class Desk {
  private cloths = new Map<Lane, Cloth>(); private person?: Body; private torn = new Map<number, Torn>();
  constructor(private post: (r: Reply, move: Transferable[]) => void) {}
  private scene(at: Step, worn: Skinned[]): Scene {
    const { movers, skins, ...rest } = at.scene, b = this.person; if (!movers?.length || !b) return skins?.length ? { ...rest, bodies: skins } : rest;
    movers.forEach((m, k) => { const w = (worn[k] ??= { x: new Float32Array(b.n * 3), n: new Float32Array(b.n * 3), firm: b.firm, arms: b.arms, rough: m.rough }); skin(b, pose(at.time, m.moves), w.x, w.n); }); worn.length = movers.length; return { ...rest, bodies: skins?.length ? [...worn, ...skins] : worn };
  }
  do({ lane, turn, anew, from, steps, person }: Order) {
    if (person) this.person = person;
    try {
      if (anew) {
        const worn: Skinned[] = [], s = new Solver(this.scene(anew, worn)); this.cloths.set(lane, { turn, s, net: -1, sewn: '', worn });
        // The first step finds out what the pins hold. Then every point goes to where it was.
        if (from) { s.step({ ...this.scene(anew, worn), pace: 0.01 }); s.goOn(from.x, from.was, from.sewn, anew.time, this.torn.get(from.net)); }
      }
      const c = this.cloths.get(lane); if (!c || c.turn !== turn) return; let t = performance.now(), many = 0;
      if (anew && !from) { this.send(lane, c, { ...anew, i: anew.i - 1 }, 0, 0); t = performance.now(); }
      steps.forEach((q, k) => { c.s.step({ ...this.scene(q, c.worn), pace: q.pace }); if (steps[k + 1]?.i === q.i) return; many++; if (!q.keep && k < steps.length - 1) return; const now = performance.now(); if (q.keep) this.send(lane, c, q, many, now - t); else this.post({ lane, turn, done: q.i, many, ms: now - t }, []); t = performance.now(); many = 0; });
    } catch (e) { this.cloths.delete(lane); this.post({ lane, turn, bad: e instanceof Error ? e.message : String(e), done: -1, many: 0, ms: 0 }, []); }
  }
  private send(lane: Lane, c: Cloth, at: Step, many: number, ms: number) {
    const { m, x, taut } = c.s, { n } = m, low: [number, number, number] = [1e9, 1e9, 1e9], high = [-1e9, -1e9, -1e9]; for (let i = 0; i < n; i++) for (let a = 0; a < 3; a++) { const v = x[i * 4 + a]; if (v < low[a]) low[a] = v; if (v > high[a]) high[a] = v; }
    const size = Math.max(1e-3, high[0] - low[0], high[1] - low[1], high[2] - low[2]), k = 65535 / size, q = new Uint16Array(n * 3), t = new Uint8Array(n); for (let i = 0; i < n; i++) { for (let a = 0; a < 3; a++) q[i * 3 + a] = Math.round((x[i * 4 + a] - low[a]) * k); t[i] = Math.round(Math.min(1, Math.max(0, taut[i])) * 255); }
    const move: Transferable[] = [q.buffer, t.buffer], frame: Frame = { i: at.i, time: at.time, q, low, size, taut: t }, sewn = Int32Array.from(c.s.sewn().flat()), word = sewn.join(); if (word !== c.sewn || c.net < 0) { c.sewn = word; frame.sewn = sewn; move.push(sewn.buffer); }
    if (c.net !== m.version) {
      c.net = m.version; const quads = m.quads.slice(0, m.count * 4), nb = m.nb.slice(0, n * 4), uv = m.uv.slice(0, n * 2), of = m.of.slice(0, n); frame.mesh = { n, count: m.count, quads, nb, uv, of, version: m.version, size: m.size, ...(m.quilts ? { quilts: m.quilts } : {}), ...(m.folds ? { folds: m.folds } : {}), gap: m.gap, torn: m.torn.slice(), ...(m.laid.some((q) => q) ? { strands: m.strands.slice(), girths: m.girths.slice(), boards: m.boards, closed: m.closed, hems: m.hems, meets: m.meets, ...(m.ties ? { ties: m.ties } : {}), ...(m.thirds ? { thirds: m.thirds } : {}), ...(m.drawn ? { drawn: m.drawn } : {}) } : {}) }; move.push(quads.buffer, nb.buffer, uv.buffer, of.buffer);
      if (!untouched(m)) { this.torn.set(m.version, { n, count: m.count, version: 1, uv: m.uv.slice(), at: m.at.slice(), of: m.of.slice(), quads: m.quads.slice(), nb: m.nb.slice(), tip: m.tip.slice(), worn: m.worn.slice(), strands: m.strands, girths: m.girths }); if (this.torn.size > NETS) this.torn.delete(this.torn.keys().next().value!); }
    }
    this.post({ lane, turn: c.turn, frame, done: at.i, many, ms }, move);
  }
}
