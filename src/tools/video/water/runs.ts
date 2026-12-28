import type { ColourNode } from '../nodes';
import type { Ask, Baked, Shot } from '../fire/fires';
import { Card, type Tex } from '../fire/grid';
import type { Show } from '../fire/look';
import type { Timing } from '../fire/nodes';

/** Keeps simulations of one kind going. A simulation has no picture for a moment by itself: it has to run up to there. So each one remembers how far it is, goes on from there while the film plays, and starts anew when
 *  someone jumps back. What is simulated is not known here: a `Kind` says how to make one, how to step it, and how to draw it. */
<<<<<<< HEAD
export interface Work { /** Steps since its start. */ readonly steps: number; reset(): void; drop(): void; /** One step. `time` counts from when it starts, also before the film does. */ step(l: ColourNode[], q: Ask, time: number, dt: number): void; /** Draws onto the canvas of the card. `false` says that it is the same as before. */ paint(l: ColourNode[], q: Ask, w: number, h: number): void | boolean;
  /** For what is worked out beside the page, ahead of the film: which moment of it is there now, in a word that changes with the picture and is empty while there is nothing, and whether that is all it needs. Then no steps are taken here while somebody watches. */ film?(l: ColourNode[], q: Ask, sig: string): { mark: string; all: boolean } | undefined; /** The last picture came from there. */ readonly away?: boolean; /** What the user has to know. */ readonly said?: string; /** Its picture still gets better while nothing else changes. */ readonly open?: boolean; /** Somebody pulls at it in the player, so it moves on although the film stands still. */ readonly held?: boolean; /** The last picture was only a quick one: standing still, or in an export, it has to be made again. */ readonly rough?: boolean }
export interface Kind { /** It is worked out on the processor, so it gets only so many milliseconds for each picture. */ slow?: number; /** Said when the device cannot do it. */ sorry: string; sim(l: ColourNode[], id: string): ColourNode | undefined; timing(l: ColourNode[], sim: ColourNode): Timing;
  /** What decides how it runs, and what only decides how it looks. */ words(q: Pick<Ask, 'at' | 'moving' | 'from' | 'step' | 'stuff'>, now: ColourNode[]): { run: string; look: string; /** What it is made of. */ stuff: string }; /** What it cannot change while it runs. */ frame(l: ColourNode[], sim: ColourNode, card: Card): string; make(card: Card, l: ColourNode[], sim: ColourNode, q: Ask): Work | undefined; /** What it has to fetch before it can start. Nothing once that is there. */ wait?(l: ColourNode[], sim: ColourNode): Promise<unknown> | undefined; /** How many points wide or high its picture may be in the player. 1280 where it does not say. */ most?(q: Ask, now: ColourNode[]): number }
interface Out { canvas: HTMLCanvasElement; g: CanvasRenderingContext2D; stamp: string; /** Only a quick picture, as while a film plays. */ rough?: boolean }
interface Run { work: Work; frame: string; sig: string; /** Steps left out because there was no time, or made extra while the film stood still. */ skip: number; /** Whether it came here in the way an export would. */ clean: boolean; outs: Map<string, Out>; used: number; /** When it last moved on by itself. */ beat?: number }
=======
export interface Work { /** Steps since its start. */ readonly steps: number; reset(): void; drop(): void; /** One step. `time` counts from when it starts, also before the film does. */ step(l: ColourNode[], q: Ask, time: number, dt: number): void; /** Draws onto the canvas of the card. */ paint(l: ColourNode[], q: Ask, w: number, h: number): void }
export interface Kind { /** Said when the device cannot do it. */ sorry: string; sim(l: ColourNode[], id: string): ColourNode | undefined; timing(l: ColourNode[], sim: ColourNode): Timing;
  /** What decides how it runs, and what only decides how it looks. */ words(q: Pick<Ask, 'at' | 'moving' | 'from' | 'step' | 'stuff'>, now: ColourNode[]): { run: string; look: string; /** What it is made of. */ stuff: string }; /** What it cannot change while it runs. */ frame(l: ColourNode[], sim: ColourNode, card: Card, q?: Ask): string; make(card: Card, l: ColourNode[], sim: ColourNode, q: Ask): Work | undefined }
interface Out { canvas: HTMLCanvasElement; g: CanvasRenderingContext2D; stamp: string }
interface Run { work: Work; frame: string; sig: string; /** Steps left out because there was no time, or made extra while the film stood still. */ skip: number; /** Whether it came here in the way an export would. */ clean: boolean; outs: Map<string, Out>; used: number }
>>>>>>> water
/** Steps in one go while the film plays. When it needs more, it runs slower than the film. */
const MOST_LIVE = 4, MOST_RUNS = 3, MOST_BATCH = 32;

export class Runs {
  private canvas = document.createElement('canvas'); private card?: Card; private runs = new Map<string, Run>(); private turn = 0; private lost = false; private fence?: WebGLSync; private since = 0; private batch = 2; private waiting = false; private pics = 0;
  /** Pictures made ahead that were opened again. */ private open = new Map<string, ImageBitmap | null>(); private opening = 0; private shown = new Map<string, Out>();
  constructor(private kind: Kind, private touch: (c: HTMLCanvasElement) => void = () => {}) { this.canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.lost = true; }); this.canvas.addEventListener('webglcontextrestored', () => { this.runs.clear(); this.card = undefined; this.fence = undefined; this.lost = false; }); }
  get trouble() { return this.lost ? 'The graphics card stopped for a moment' : this.card && !this.card.ok ? this.kind.sorry : this.card?.said || [...this.runs.values()].map((b) => b.work.said).find((x) => x) || ''; }
  get finding() { return this.opening > 0; }
  private start(): Card | undefined { if (this.lost) return undefined; if (!this.card) { const g = this.canvas.getContext('webgl2', { premultipliedAlpha: true, preserveDrawingBuffer: true, antialias: false, depth: false, alpha: true }); if (!g) return undefined; this.card = new Card(g); } return this.card.ok ? this.card : undefined; }
  /** Whether the graphics card has caught up with what it was given. Also finds out how much it can take at once. */
  private idle(): boolean {
    const g = this.card!.g; if (!this.fence) return true; const s = g.clientWaitSync(this.fence, g.SYNC_FLUSH_COMMANDS_BIT, 0); if (s === g.TIMEOUT_EXPIRED) return false;
    const ms = performance.now() - this.since; this.batch = Math.max(1, Math.min(MOST_BATCH, Math.round(this.batch * Math.min(2, Math.max(0.4, 60 / Math.max(ms, 8)))))); g.deleteSync(this.fence); this.fence = undefined; return true;
  }
  private mark() { const g = this.card!.g; if (this.fence) return; this.fence = g.fenceSync(g.SYNC_GPU_COMMANDS_COMPLETE, 0) ?? undefined; this.since = performance.now(); g.flush(); }
  private later(again: () => void) { if (this.waiting) return; this.waiting = true; requestAnimationFrame(() => { this.waiting = false; again(); }); }

  /** What runs under a name, made of the layer and the simulation. */
  hold(key: string): Work | undefined { return this.runs.get(key)?.work; }
  ask(q: Ask): HTMLCanvasElement | undefined {
    const { kind } = this, now = q.at(q.t), node = now.find((n) => n.id === q.step.id), sim = kind.sim(now, q.step.id); if (!node || !sim) return undefined;
    const name = `${node.id}/${q.step.show}`, key = `${q.layer}/${sim.id}`, baked = node.baked, l = baked?.shows[q.step.show]; if (baked && l && this.anew !== node.id && q.t > baked.from - 0.5 / baked.fps && q.t < baked.from + (l.length + 0.5) / baked.fps && this.fits(q, baked)) return this.kept(q, baked);
<<<<<<< HEAD
    let b = this.runs.get(key); const had = b?.outs.get(name); if (q.how === 'look') return had?.canvas; const wait = kind.wait?.(now, sim); if (wait) { this.opening++; void wait.catch(() => {}).finally(() => { this.opening--; this.later(q.again); }); return had?.canvas; } const card = this.start(); if (!card) return undefined;
    const time = kind.timing(now, sim), pre = Math.round(time.before * time.rate), want = Math.max(0, Math.floor((q.t - q.from) * time.rate + 1e-3)) + pre + 1, frame = kind.frame(now, sim, card), sig = kind.words(q, now).run;
=======
    let b = this.runs.get(key); const had = b?.outs.get(name); if (q.how === 'look') return had?.canvas; const card = this.start(); if (!card) return undefined;
    const time = kind.timing(now, sim), pre = Math.round(time.before * time.rate), want = Math.max(0, Math.floor((q.t - q.from) * time.rate + 1e-3)) + pre + 1, frame = kind.frame(now, sim, card, q), sig = kind.words(q, now).run;
>>>>>>> water
    if (b && b.frame !== frame) { this.drop(key); b = undefined; }
    if (!b) { const work = kind.make(card, now, sim, q); if (!work) return undefined; b = { work, frame, sig, skip: 0, clean: true, outs: new Map(had ? [[name, had]] : []), used: 0 }; this.runs.set(key, b); this.few(); }
    b.used = ++this.turn; const run = b, { work } = b, live = q.how === 'live', over = () => { work.reset(); run.skip = 0; run.clean = true; run.sig = sig; };
    const step = () => { const i = work.steps + run.skip - pre, m = q.at(q.from + Math.max(0, i) / time.rate), s = kind.sim(m, q.step.id); if (s) work.step(m, q, i / time.rate + time.before, kind.timing(m, s).speed / time.rate); };
    if (b.sig !== sig) { if (live) { b.sig = sig; b.clean = false; } else over(); }
    const film = q.how === 'exact' ? undefined : work.film?.(now, q, sig); if (film?.all && (!live || !work.held)) { b.skip = want - work.steps; b.clean = false; }
    let left = want - work.steps - b.skip;
    if (q.how === 'exact') { if (left < 0 || !b.clean || work.away) { over(); left = want; } for (let i = 0; i < left; i++) { step(); if (i % 6 === 5) card.g.finish(); } left = 0; }
    else if (live) {
      if (left < 0) { if (left < -time.rate / 2) { over(); left = want; } else { b.skip += left; left = 0; b.clean = false; } }
      // What is owed is made up only while the card keeps pace. A film that waits for its water is worse than water that runs a little slow.
      if (left > MOST_LIVE) { const most = film?.all || this.idle() ? MOST_LIVE : 0; b.skip += left - most; left = most; b.clean = false; } const t0 = performance.now(); for (let i = 0; i < left; i++) { if ((i && kind.slow && performance.now() - t0 > kind.slow)) { b.skip += left - i; b.clean = false; break; } step(); } this.mark(); left = 0;
    } else {
      const idle = time.idle || !!work.held; if ((left < 0 || !b.clean) && !idle && !film?.all) { over(); left = want; } if (idle && left <= 0) { if (film?.all || this.idle()) { const now_ = performance.now(), n = work.held && b.beat ? Math.max(1, Math.min(MOST_LIVE, Math.round(((now_ - b.beat) * time.rate) / 1000))) : 1; b.beat = now_; for (let i = 0; i < n; i++) { step(); b.skip--; } b.clean = false; this.mark(); } this.later(q.again); left = 0; }
      if (left > 0 && this.idle()) { const n = Math.min(left, kind.slow ? 32 : this.batch), t0 = performance.now(); let i = 0; for (; i < n && (!i || !kind.slow || performance.now() - t0 < kind.slow * 2); i++) step(); left -= i; this.mark(); }
      if (left > 0) this.later(q.again);
    }
    return this.draw(b, q, now, name, left > 0, film && `${film.mark}@${want}`, film && !film.mark);
  }
  private draw(b: Run, q: Ask, now: ColourNode[], name: string, busy: boolean, mark = '', empty = false): HTMLCanvasElement {
    const k = Math.min(1, (q.how === 'exact' ? 4096 : this.kind.most?.(q, now) ?? 1280) / Math.max(q.w, q.h)), w = Math.max(2, Math.round(q.w * k)), h = Math.max(2, Math.round(q.h * k)), stamp = q.under ? `${++this.pics}` : `${b.sig}#${b.work.steps}/${mark}/${w}x${h}/${this.kind.words(q, now).look}/${[q.behind, ...(q.prints ?? [])].map((s) => this.nameOf(s))}`; let o = b.outs.get(name); if (empty && o?.stamp) return o.canvas;
    if (o && ((o.stamp === stamp && !(o.rough && q.how !== 'live') && !(b.work.open && q.how === 'exact')) || (busy && o.stamp))) return o.canvas; if (!o) { const canvas = document.createElement('canvas'); o = { canvas, g: canvas.getContext('2d')!, stamp: '' }; b.outs.set(name, o); }
    if (this.canvas.width !== w || this.canvas.height !== h) { this.canvas.width = w; this.canvas.height = h; } if (o.canvas.width !== w || o.canvas.height !== h) { o.canvas.width = w; o.canvas.height = h; }
    const out = o, copy = () => { out.g.globalCompositeOperation = 'copy'; out.g.drawImage(this.canvas, 0, 0); this.touch(out.canvas); }; b.work.paint(now, q, w, h); copy(); o.stamp = busy ? '' : stamp; o.rough = b.work.rough;
    // A picture that gets better by itself goes on by itself. The film is only drawn again when there is something new to see.
    if (b.work.open && !busy && q.how !== 'live') { const on = () => { if (this.lost || out.stamp !== stamp || !b.work.open || b.outs.get(name) !== out || ![...this.runs.values()].includes(b)) return; if (this.canvas.width !== w || this.canvas.height !== h) { this.canvas.width = w; this.canvas.height = h; } if (b.work.paint(now, q, w, h) !== false) { copy(); q.again(); } requestAnimationFrame(on); }; requestAnimationFrame(on); } return o.canvas;
  }
  private names = new WeakMap<Shot, number>(); private nameOf(s?: Shot) { if (!s) return 0; let n = this.names.get(s); if (!n) this.names.set(s, (n = ++this.pics)); return n; }
  private drop(key: string) { this.runs.get(key)?.work.drop(); this.runs.delete(key); }
  private few() { if (this.runs.size <= MOST_RUNS) return; const [k] = [...this.runs].sort((a, b) => a[1].used - b[1].used)[0]; this.drop(k); }
  /** Lets go of everything, when the studio is left. */
  quit() { for (const k of [...this.runs.keys()]) this.drop(k); this.open.forEach((x) => x?.close()); this.open.clear(); this.shown.clear(); }

  /** A picture that was made ahead. The next ones are opened before their turn. */
  private kept(q: Ask, b: Baked): HTMLCanvasElement | undefined {
    const l = b.shows[q.step.show]!, i = Math.max(0, Math.min(l.length - 1, Math.floor((q.t - b.from) * b.fps + 1e-3))), name = (n: number) => `${tagOf(b)}/${q.step.show}/${n}`, tag = name(i);
    for (let n = i; n < Math.min(l.length, i + (q.how === 'live' ? 8 : 2)); n++) { const k = name(n); if (this.open.has(k)) continue; this.open.set(k, null); this.opening++; void createImageBitmap(new Blob([l[n] as Uint8Array<ArrayBuffer>], { type: b.kind })).then((x) => { if (this.open.has(k)) this.open.set(k, x); else x.close(); }, () => this.open.delete(k)).finally(() => { this.opening--; if (n === i) this.later(q.again); }); }
    while (this.open.size > 40) { const [k, x] = this.open.entries().next().value!; if (k === tag) break; x?.close(); this.open.delete(k); } const x = this.open.get(tag), at = `${q.layer}/${q.step.id}/${q.step.show}`; let o = this.shown.get(at); if (!x) return o?.canvas;
    if (!o) { const canvas = document.createElement('canvas'); this.shown.set(at, (o = { canvas, g: canvas.getContext('2d')!, stamp: '' })); } if (o.stamp !== tag) { o.canvas.width = x.width; o.canvas.height = x.height; o.g.drawImage(x, 0, 0); o.stamp = tag; this.touch(o.canvas); } return o.canvas;
  }
  /** The node whose pictures are being made ahead. It runs, whatever it has already. */ anew = '';
  /** Whether pictures made ahead still show what the nodes say. */
  fits(q: Parameters<Kind['words']>[0], b: Baked) { return b.sig === this.sign(q); }
  sign(q: Parameters<Kind['words']>[0]) { const w = this.kind.words(q, q.at(q.from)); return `${w.run}|${w.look}|${w.stuff}`; }
  /** The picture that a simulation has just made. */
  made(layer: string, id: string, show: Show): HTMLCanvasElement | undefined { for (const [k, b] of this.runs) if (k.startsWith(`${layer}/`)) { const o = b.outs.get(`${id}/${show}`); if (o) return o.canvas; } return undefined; }
}
let count = 0; const tags = new WeakMap<Baked, number>(), tagOf = (b: Baked) => { let n = tags.get(b); if (!n) tags.set(b, (n = ++count)); return n; };

/** Brings a picture from outside onto a graphics context. With `small`, smaller copies of it come along, for blurred looks at it. */
export const bringIn = (card: Card, had: Tex | undefined, p: Shot | HTMLCanvasElement, small = false): Tex => {
  const g = card.g, canvas = !('d' in p), [w, h] = canvas ? [p.width, p.height] : [p.w, p.h], form = !canvas && p.d instanceof Float32Array ? 'rgba16' : 'rgba8'; let t = had; if (!t || t.w !== w || t.h !== h || t.form !== form) { card.free(t); t = card.tex(w, h, form); if (small) { g.bindTexture(g.TEXTURE_2D, t.t); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR); } } g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, t.t);
  if (canvas) { g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, true); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); g.texSubImage2D(g.TEXTURE_2D, 0, 0, 0, g.RGBA, g.UNSIGNED_BYTE, p); g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, false); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); } else g.texSubImage2D(g.TEXTURE_2D, 0, 0, 0, w, h, g.RGBA, p.d instanceof Float32Array ? g.FLOAT : g.UNSIGNED_BYTE, p.d); if (small) g.generateMipmap(g.TEXTURE_2D); return t;
};
