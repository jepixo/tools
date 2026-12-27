import type { ColourNode } from '../nodes';
import { Card, type Tex, type V3 } from './grid';
import { Painter, type Show } from './look';
import { cameraOf, kinOf, lookOf, sceneOf, simOf, timingOf, type FireStep } from './nodes';
import { Solver, cubesOf } from './solver';

/** Keeps the fires of a project burning. Fire has no picture for a moment by itself: it has to burn up to there. So each one remembers how far it is,
 *  goes on from there while the film plays, and starts anew when someone jumps back. All of them share one graphics context. */
export interface Shot { w: number; h: number; /** Four bytes a point, the lowest row first. */ d: Uint8Array }
/** The pictures of a fire that were made ahead. Kept in the node, so they are saved along with it. */
export interface Baked { sig: string; from: number; fps: number; w: number; h: number; kind: string; shows: Partial<Record<Show, Uint8Array[]>> }
export interface Ask {
  /** The layer it is in. */ layer: string; step: FireStep; /** The nodes of the layer at a moment of it. */ at: (t: number) => ColourNode[]; /** What of the layer changes over time. */ moving: unknown;
  /** The moment, and the one it starts at. */ t: number; from: number; w: number; h: number;
  /** `look` only wants what is there, `live` keeps up with the film, `still` gets there bit by bit, `exact` at once. */ how: 'look' | 'live' | 'still' | 'exact';
  /** What is in the picture that a shape is made of. */ picture?: Shot; /** Draws again soon. */ again: () => void;
}
/** Steps in one go while the film plays. When it needs more, the fire runs slower than the film. */
const MOST_LIVE = 4, MOST_FIRES = 4, MOST_BATCH = 48;
interface Out { canvas: HTMLCanvasElement; g: CanvasRenderingContext2D; stamp: string }
interface Burn { solver: Solver; painter: Painter; boxSig: string; sig: string; /** Steps left out because there was no time, or made extra while the film stood still. */ skip: number; /** Whether it came here in the way an export would. */ clean: boolean; outs: Map<string, Out>; used: number; picture?: Tex; shot?: Shot; changed: number }
/** Which things decide how it burns, and not only how it looks. */
const LOOKS = new Set(['fire', 'firedye', 'firelamp', 'firecam']);
/** Pushes a canvas to be read again by whoever has it. */
type Touch = (c: HTMLCanvasElement) => void;

export class Fires {
  private canvas = document.createElement('canvas'); private card?: Card; private burns = new Map<string, Burn>(); private turn = 0; private lost = false; private fence?: WebGLSync; private since = 0; private batch = 4; private waiting = false;
  /** Pictures made ahead that were opened again. */ private open = new Map<string, ImageBitmap | null>(); private opening = 0; private shown = new Map<string, Out>();
  constructor(private touch: Touch = () => {}) { this.canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.lost = true; }); this.canvas.addEventListener('webglcontextrestored', () => { this.burns.clear(); this.card = undefined; this.fence = undefined; this.lost = false; }); }
  /** Why there is no fire, if there is none. */
  get trouble() { return this.lost ? 'The graphics card stopped for a moment' : this.card && !this.card.ok ? 'This device cannot work out fire: its graphics card has no fine enough numbers' : this.card?.said ?? ''; }
  /** Whether a picture made ahead is still being opened. */
  get finding() { return this.opening > 0; }
  private start(): Card | undefined { if (this.lost) return undefined; if (!this.card) { const g = this.canvas.getContext('webgl2', { premultipliedAlpha: true, preserveDrawingBuffer: true, antialias: false, depth: false, alpha: true }); if (!g) return undefined; this.card = new Card(g); } return this.card.ok ? this.card : undefined; }
  /** Whether the graphics card has caught up with what it was given. Also finds out how much it can take at once. */
  private idle(): boolean {
    const g = this.card!.g; if (!this.fence) return true; const s = g.clientWaitSync(this.fence, g.SYNC_FLUSH_COMMANDS_BIT, 0); if (s === g.TIMEOUT_EXPIRED) return false;
    const ms = performance.now() - this.since; this.batch = Math.max(1, Math.min(MOST_BATCH, Math.round(this.batch * Math.min(2, Math.max(0.4, 60 / Math.max(ms, 8)))))); g.deleteSync(this.fence); this.fence = undefined; return true;
  }
  private mark() { const g = this.card!.g; if (this.fence) return; this.fence = g.fenceSync(g.SYNC_GPU_COMMANDS_COMPLETE, 0) ?? undefined; this.since = performance.now(); g.flush(); }
  private later(again: () => void) { if (this.waiting) return; this.waiting = true; requestAnimationFrame(() => { this.waiting = false; again(); }); }

  ask(q: Ask): HTMLCanvasElement | undefined {
    const now = q.at(q.t), node = now.find((n) => n.id === q.step.id), sim = simOf(now, q.step.id); if (!node || !sim) return undefined;
    const kin = kinOf(now, q.step.id), sig = sigOf(q, kin, true), key = `${q.layer}/${sim.id}`, baked = node.baked; if (baked && baked.sig === `${sig}|${sigOf(q, kin, false)}` && baked.shows[q.step.show]) return this.kept(q, baked);
    let b = this.burns.get(key); const name = `${node.id}/${q.step.show}`, had = b?.outs.get(name); if (q.how === 'look') return had?.canvas; const card = this.start(); if (!card) return undefined;
    const time = timingOf(now, sim), pre = Math.round(time.before * time.rate), want = Math.max(0, Math.floor((q.t - q.from) * time.rate + 1e-3)) + pre + 1, eye = cameraOf(now, q.step.id), scene0 = this.scene(now, sim, 0, eye, q.w / q.h), boxSig = JSON.stringify([scene0.box, card.most]);
    if (cubesOf(scene0.box).some((x) => !(x > 0))) return undefined;
    if (b && b.boxSig !== boxSig) { this.drop(key); b = undefined; }
    if (!b) { const box = { ...scene0.box }; for (let s = 0; s < 6; s++) { const n = cubesOf(box), all = n[0] * n[1] * n[2] * box.fine ** 3; if (all < (card.most * 0.9) ** 2 && all < 34e6) break; if (box.fine === 2) box.fine = 1; else box.detail = Math.max(32, box.detail * 0.75); } const solver = new Solver(card, box); b = { solver, painter: new Painter(card, solver), boxSig, sig, skip: 0, clean: true, outs: new Map(had ? [[name, had]] : []), used: 0, changed: 0 }; this.burns.set(key, b); this.few(); }
    b.used = ++this.turn; this.catch_(b, card, q.picture); const s = b.solver, live = q.how === 'live', over = () => { s.reset(); b.skip = 0; b.clean = true; b.sig = sig; };
    if (b.sig !== sig) { if (live) { b.sig = sig; b.clean = false; } else { over(); b.changed = performance.now(); } }
    let left = want - s.steps - b.skip;
    if (q.how === 'exact') { if (left < 0 || !b.clean) { over(); left = want; } for (let i = 0; i < left; i++) { this.step(b, q, time, pre); if (i % 12 === 11) card.g.finish(); } left = 0; }
    else if (live) { if (left < 0) { if (left < -time.rate / 2) { over(); left = want; } else { b.skip += left; left = 0; b.clean = false; } } if (left > MOST_LIVE) { const lost = left - MOST_LIVE; if (this.idle()) { b.skip += lost; left = MOST_LIVE; } else { b.skip += left; left = 0; } b.clean = false; } for (let i = 0; i < left; i++) this.step(b, q, time, pre); this.mark(); left = 0; }
    else {
      if (left < 0 || !b.clean) { if (!time.idle) { over(); left = want; } } if (time.idle && left <= 0) { if (this.idle()) { this.step(b, q, time, pre); b.skip--; b.clean = false; this.mark(); } this.later(q.again); left = 0; }
      // Someone who drags a slider sees the last picture until the fire is there again.
      if (left > 0 && this.idle()) { const n = Math.min(left, this.batch); for (let i = 0; i < n; i++) this.step(b, q, time, pre); left -= n; this.mark(); }
      if (left > 0) this.later(q.again);
    }
    return this.draw(b, q, now, name, left > 0);
  }
  /** Half of what the camera sees in the middle of the box, for shapes that fill the view. */
  private scene(l: ColourNode[], sim: ColourNode, time: number, eye: ReturnType<typeof cameraOf>, wide: number) {
    const s0 = sceneOf(l, sim, time, { half: [1, 1], at: [0, 1, 0] }), z = s0.box.size, tall = Math.max(z[1], Math.max(z[0], z[2]) * 0.8) * 0.5 * eye.far, at: V3 = [eye.aim[0] * z[0], (0.5 + eye.aim[1]) * z[1], 0]; return sceneOf(l, sim, time, { half: [tall * wide, tall], at });
  }
  private step(b: Burn, q: Ask, time: { rate: number; speed: number }, pre: number) {
    const i = b.solver.steps + b.skip - pre, t = q.from + Math.max(0, i) / time.rate, l = q.at(t), sim = simOf(l, q.step.id); if (!sim) return; const s = this.scene(l, sim, i / time.rate, cameraOf(l, q.step.id), q.w / q.h); s.box = b.solver.box; s.picture = b.picture; const now = timingOf(l, sim); b.solver.step(s, now.speed / time.rate);
  }
  /** Brings the picture that a shape is made of onto this graphics context. */
  private catch_(b: Burn, card: Card, p?: Shot) { if (!p || p === b.shot) return; b.shot = p; const g = card.g; if (!b.picture || b.picture.w !== p.w || b.picture.h !== p.h) { card.free(b.picture); b.picture = card.tex(p.w, p.h, 'rgba8'); } g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, b.picture.t); g.texSubImage2D(g.TEXTURE_2D, 0, 0, 0, p.w, p.h, g.RGBA, g.UNSIGNED_BYTE, p.d); }
  private draw(b: Burn, q: Ask, now: ColourNode[], name: string, busy: boolean): HTMLCanvasElement {
    const k = Math.min(1, (q.how === 'exact' ? 4096 : 1280) / Math.max(q.w, q.h)), w = Math.max(2, Math.round(q.w * k)), h = Math.max(2, Math.round(q.h * k)), look = lookOf(now, q.step.id), stamp = `${b.sig}#${b.solver.steps}/${w}x${h}/${JSON.stringify(look)}`; let o = b.outs.get(name);
    if (o && (o.stamp === stamp || (busy && o.stamp))) return o.canvas; if (!o) { const canvas = document.createElement('canvas'); o = { canvas, g: canvas.getContext('2d')!, stamp: '' }; b.outs.set(name, o); }
    if (this.canvas.width !== w || this.canvas.height !== h) { this.canvas.width = w; this.canvas.height = h; } if (o.canvas.width !== w || o.canvas.height !== h) { o.canvas.width = w; o.canvas.height = h; }
    b.painter.paint(look, w, h, q.step.show); o.g.globalCompositeOperation = 'copy'; o.g.drawImage(this.canvas, 0, 0); o.stamp = busy ? '' : stamp; this.touch(o.canvas); return o.canvas;
  }
  private drop(key: string) { const b = this.burns.get(key); if (!b) return; b.painter.drop(); b.solver.drop(); this.card?.free(b.picture); this.burns.delete(key); }
  private few() { if (this.burns.size <= MOST_FIRES) return; const [k] = [...this.burns].sort((a, b) => a[1].used - b[1].used)[0]; this.drop(k); }
  /** Lets go of everything, when the studio is left. */
  quit() { for (const k of [...this.burns.keys()]) this.drop(k); this.open.forEach((x) => x?.close()); this.open.clear(); this.shown.clear(); }

  /** A picture that was made ahead. The next ones are opened before their turn. */
  private kept(q: Ask, b: Baked): HTMLCanvasElement | undefined {
    const l = b.shows[q.step.show]!, i = Math.max(0, Math.min(l.length - 1, Math.floor((q.t - b.from) * b.fps + 1e-3))), name = (n: number) => `${tagOf(b)}/${q.step.show}/${n}`, tag = name(i);
    for (let n = i; n < Math.min(l.length, i + (q.how === 'live' ? 8 : 2)); n++) { const k = name(n); if (this.open.has(k)) continue; this.open.set(k, null); this.opening++; void createImageBitmap(new Blob([l[n] as Uint8Array<ArrayBuffer>], { type: b.kind })).then((x) => { if (this.open.has(k)) this.open.set(k, x); else x.close(); }, () => this.open.delete(k)).finally(() => { this.opening--; if (n === i) this.later(q.again); }); }
    while (this.open.size > 40) { const [k, x] = this.open.entries().next().value!; if (k === tag) break; x?.close(); this.open.delete(k); } const x = this.open.get(tag), at = `${q.layer}/${q.step.id}/${q.step.show}`; let o = this.shown.get(at); if (!x) return o?.canvas;
    if (!o) { const canvas = document.createElement('canvas'); this.shown.set(at, (o = { canvas, g: canvas.getContext('2d')!, stamp: '' })); } if (o.stamp !== tag) { o.canvas.width = x.width; o.canvas.height = x.height; o.g.drawImage(x, 0, 0); o.stamp = tag; this.touch(o.canvas); } return o.canvas;
  }
  /** Makes the pictures of a fire ahead. It burns once from the start, picture after picture. */
  async bake(q: Omit<Ask, 'how' | 't' | 'again' | 'step'>, id: string, shows: Show[], to: number, fps: number, on: (share: number) => boolean): Promise<Baked | undefined> {
    const all = Math.max(1, Math.ceil((to - q.from) * fps - 1e-6)), out: Partial<Record<Show, Uint8Array[]>> = {}; let kind = 'image/webp', sig = ''; for (const s of shows) out[s] = [];
    for (let i = 0; i < all; i++) {
      for (const show of shows) {
        const ask: Ask = { ...q, how: 'exact', t: q.from + i / fps, again: () => {}, step: { id, show, pics: [] }, at: (t) => q.at(t).map((n) => (n.id === id && n.baked ? { ...n, baked: undefined } : n)) }; if (!i) sig = whole(ask);
        const c = this.ask(ask) as HTMLCanvasElement | undefined; if (!c) return undefined; const f = await new Promise<Blob | null>((ok) => c.toBlob(ok, kind, 0.9)); if (!f) return undefined; kind = f.type; out[show]!.push(new Uint8Array(await f.arrayBuffer()));
      }
      if (!on((i + 1) / all)) return undefined; await new Promise((ok) => setTimeout(ok));
    }
    return { sig, from: q.from, fps, w: q.w, h: q.h, kind, shows: out };
  }
}
let count = 0; const tags = new WeakMap<Baked, number>(), tagOf = (b: Baked) => { let n = tags.get(b); if (!n) tags.set(b, (n = ++count)); return n; };
/** Everything that decides how a fire burns, or how it looks, as one word. */
const sigOf = (q: Pick<Ask, 'moving' | 'from' | 'step' | 'at'>, kin: ColourNode[], burns: boolean) => { const l = q.moving ? q.at(q.from) : undefined, kept = l ? kinOf(l, q.step.id) : kin; return JSON.stringify([kept.filter((n) => LOOKS.has(n.op!) !== burns).map((n) => [n.id, n.op, n.off ? 1 : 0, n.v, n.ins]), q.moving ?? 0]); };
const whole = (q: Ask) => { const kin = kinOf(q.at(q.t), q.step.id); return `${sigOf(q, kin, true)}|${sigOf(q, kin, false)}`; };
