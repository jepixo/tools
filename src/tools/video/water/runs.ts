import type { ColourNode } from '../nodes';
import { clothNews } from '../cloth/news';
import { Clock } from '../keep/clock';
import { shelf } from '../keep/films';
import type { Pack } from '../keep/pictures';
import { beatOf, Rolls } from '../keep/rolls';
import type { Kept, Moment } from '../keep/shelf';
import type { Ask, Baked, Shot } from '../fire/fires';
import { Card, type Tex } from '../fire/grid';
import { give, read, room, type Host, type Out } from '../fire/outs';
import type { Show } from '../fire/look';
import type { Timing } from '../fire/nodes';

/** Keeps simulations of one kind going. A simulation has no picture for a moment by itself: it has to run up to there. So each one remembers how far it is, goes on from there while the film plays, and starts anew when
 *  someone jumps back. What is simulated is not known here: a `Kind` says how to make one, how to step it, and how to draw it. */
export interface Work { /** Steps since its start. */ readonly steps: number; /** Back to the start. With `now` it may keep what the change does not touch, if that is not past `want` steps yet, and leaves it alone until the rest has caught up. */ reset(now?: { l: ColourNode[]; q: Ask; want: number }): void; drop(): void; /** Keeps where it is now, if that takes no more than so many bytes. */ save?(most: number): Moment | undefined; /** One step. `time` counts from when it starts, also before the film does. */ step(l: ColourNode[], q: Ask, time: number, dt: number): void; /** Draws onto the canvas of the card. `false` says that it is the same as before. */ paint(l: ColourNode[], q: Ask, w: number, h: number): void | boolean;
  /** For what is worked out beside the page, ahead of the film: which moment of it is there now, in a word that changes with the picture and is empty while there is nothing, and whether that is all it needs. Then no steps are taken here while somebody watches. */ film?(l: ColourNode[], q: Ask, sig: string): { mark: string; all: boolean; /** It is the cloth that an export would have, not a quicker one. */ sure?: boolean; /** That one is on its way. */ waits?: boolean } | undefined; /** The last picture came from there. */ readonly away?: boolean; /** What the user has to know. */ readonly said?: string; /** Its picture still gets better while nothing else changes. */ readonly open?: boolean; /** Somebody pulls at it in the player, so it moves on although the film stands still. */ readonly held?: boolean; /** The last picture was only a quick one: standing still, or in an export, it has to be made again. */ readonly rough?: boolean }
export interface Kind { /** It is worked out on the processor, so it gets only so many milliseconds for each picture. */ slow?: number; /** Said when the device cannot do it. */ sorry: string; sim(l: ColourNode[], id: string): ColourNode | undefined; timing(l: ColourNode[], sim: ColourNode): Timing;
  /** What decides how it runs, and what only decides how it looks. */ words(q: Pick<Ask, 'at' | 'moving' | 'from' | 'step' | 'stuff'>, now: ColourNode[]): { run: string; look: string; /** What it is made of. */ stuff: string }; /** What it cannot change while it runs. */ frame(l: ColourNode[], sim: ColourNode, card: Card, q?: Ask): string; make(card: Card, l: ColourNode[], sim: ColourNode, q: Ask): Work | undefined; /** What it has to fetch before it can start. Nothing once that is there. */ wait?(l: ColourNode[], sim: ColourNode): Promise<unknown> | undefined; /** How many points wide or high its picture may be in the player. 1280 where it does not say. */ most?(q: Ask, now: ColourNode[]): number }
interface Run { work: Work; frame: string; sig: string; /** Steps left out because there was no time, or made extra while the film stood still. */ skip: number; /** Whether it came here in the way an export would. */ clean: boolean; /** Any moment of it can be had without the ones before. */ jumps?: boolean; outs: Map<string, Out>; used: number; /** When it last moved on by itself. */ beat?: number; /** What each step was made of, and where it was after some of them. */ clock: Clock; states: Map<number, { m: Moment; k: Kept }> }
/** Steps in one go while the film plays. When it needs more, it runs slower than the film. */
const MOST_LIVE = 4, MOST_RUNS = 3, MOST_BATCH = 32;

/** When somebody last touched anything. Nothing is made ahead right after that. */
let touched_ = -1e9; if (typeof addEventListener === 'function') for (const k of ['pointerdown', 'pointermove', 'wheel', 'keydown', 'touchmove'] as const) addEventListener(k, () => { touched_ = performance.now(); }, { capture: true, passive: true }); const touching = () => performance.now() - touched_ < 700;
export class Runs {
  private canvas = document.createElement('canvas'); private card?: Card; private host?: Host; private spare: Out = { canvas: document.createElement('canvas'), stamp: '' }; private runs = new Map<string, Run>(); private turn = 0; private lost = false; private fence?: WebGLSync; private since = 0; private batch = 2; private waiting = false; private pics = 0;
  /** Pictures made ahead that were opened again. */ private open = new Map<string, ImageBitmap | null>(); private opening = 0; private shown = new Map<string, Out & { g: CanvasRenderingContext2D }>();
  /** How the last picture came about: 0 it was kept, 1 it was made, 2 it is still being made and the film has to wait for it. */ pace: 0 | 1 | 2 = 0;
  /** Finished pictures of what plays. */ private rolls = new Rolls(() => this.card!); /** What is waiting to be made while the film stands still. */ private took = 0; private filling?: { q: Ask; key: string; name: string; at: number; todo: number; turn: number }; private clock_?: ReturnType<typeof setTimeout>;
  constructor(private kind: Kind, private touch: (c: HTMLCanvasElement) => void = () => {}, private share?: () => Host | undefined) {}
  private guarded = false; private guard(c: HTMLCanvasElement) { c.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.lost = true; }); c.addEventListener('webglcontextrestored', () => { this.rolls.lost(); for (const b of this.runs.values()) for (const x of [...b.states.values()]) shelf().let(x.k); this.runs.clear(); this.spare.tex = undefined; this.card = undefined; this.fence = undefined; this.lost = false; }); }
  get trouble() { return this.lost ? 'The graphics card stopped for a moment' : this.card && !this.card.ok ? this.kind.sorry : this.card?.said || [...this.runs.values()].map((b) => b.work.said).find((x) => x) || ''; }
  get finding() { return this.opening > 0; }
  private start(): Card | undefined {
    if (this.lost) return undefined; if (!this.card) { this.host = this.share?.(); const g = this.host?.g ?? this.canvas.getContext('webgl2', { premultipliedAlpha: true, preserveDrawingBuffer: true, antialias: false, depth: false, alpha: true }); if (!g) return undefined; if (!this.guarded) { this.guarded = true; this.guard(this.host?.canvas ?? this.canvas); } this.card = new Card(g); } if (!this.card.ok) { this.card.leave(); return undefined; } this.card.enter(); return this.card;
  }
  /** Room for a picture, and handing it over. */
  private room(o: Out, w: number, h: number) { room(this.canvas, this.card!, !!this.host, o, w, h); }
  private give(o: Out) { give(this.canvas, this.card!, this.host, o); this.touch(o.canvas); }
  /** Whether the graphics card has caught up with what it was given. Also finds out how much it can take at once. */
  private idle(): boolean {
    const g = this.card!.g; if (!this.fence) return true; const s = g.clientWaitSync(this.fence, g.SYNC_FLUSH_COMMANDS_BIT, 0); if (s === g.TIMEOUT_EXPIRED) return false;
    const ms = performance.now() - this.since; this.took = ms; this.batch = Math.max(1, Math.min(MOST_BATCH, Math.round(this.batch * Math.min(2, Math.max(0.4, 60 / Math.max(ms, 8)))))); g.deleteSync(this.fence); this.fence = undefined; return true;
  }
  private mark() { const g = this.card!.g; if (this.fence) return; this.fence = g.fenceSync(g.SYNC_GPU_COMMANDS_COMPLETE, 0) ?? undefined; this.since = performance.now(); g.flush(); }
  private later(again: () => void) { if (this.waiting) return; this.waiting = true; requestAnimationFrame(() => { this.waiting = false; again(); }); }

  /** The last moment before step `want` that was kept and still holds, or 0. */
  private near(b: Run, want: number): number { const h = b.clock.holds(want, 8); if (h.over) for (const [n, x] of [...b.states]) if (n > h.many && n <= want) shelf().let(x.k); let best = 0; for (const n of b.states.keys()) if (n <= h.many && n < want && n > best) best = n; return best; }
  /** Keeps where it is, once a second at most, and only if several would fit. */
  private save(b: Run, q: Ask, t: number) { const n = b.work.steps, room = shelf(), had = b.states.get(n); if (had) room.let(had.k); const m = b.work.save!(room.room / 6); if (!m) return; const k: Kept = { of: `${q.layer}/${q.step.id}/states`, kind: 'state', n, t, bytes: m.bytes, cost: 1000, drop: () => { m.drop(); if (b.states.get(n)?.k === k) b.states.delete(n); } }; b.states.set(n, { m, k }); room.add(k); }
  /** What runs under a name, made of the layer and the simulation. */
  hold(key: string): Work | undefined { return this.runs.get(key)?.work; }
  ask(q: Ask): HTMLCanvasElement | undefined { try { return this.run(q); } finally { this.card?.leave(); } }
  private run(q: Ask): HTMLCanvasElement | undefined {
    // While a film plays it shows the pictures that an export has, and nothing between them. So each one is made once.
    const beat = beatOf(q); if (beat >= 0) q = { ...q, t: Math.max(q.from, beat / q.fps!) };
    const { kind } = this, now = q.at(q.t), node = now.find((n) => n.id === q.step.id), sim = kind.sim(now, q.step.id); if (!node || !sim) return undefined;
    const name = `${node.id}/${q.step.show}`, key = `${q.layer}/${sim.id}`, baked = node.baked, l = baked?.shows[q.step.show]; if (baked && l && this.anew !== node.id && q.t > baked.from - 0.5 / baked.fps && q.t < baked.from + (l.length + 0.5) / baked.fps && this.fits(q, baked)) return this.kept(q, baked);
    let b = this.runs.get(key); const had = b?.outs.get(name); if (q.how === 'look') return had?.canvas; const wait = kind.wait?.(now, sim); if (wait) { this.opening++; void wait.catch(() => {}).finally(() => { this.opening--; this.later(q.again); }); return had?.canvas; } const card = this.start(); if (!card) return undefined;
    const time = kind.timing(now, sim), pre = Math.round(time.before * time.rate), want = Math.max(0, Math.floor((q.t - q.from) * time.rate + 1e-3)) + pre + 1, frame = kind.frame(now, sim, card, q), sig = kind.words(q, now).run;
    if (b && b.frame !== frame) { this.drop(key, had); b = undefined; }
    if (!b) { console.log('RUN make', key, [...this.runs.keys()].join(' '), q.w, q.h, q.how); const work = kind.make(card, now, sim, q); if (!work) return undefined; b = { work, frame, sig, skip: 0, clean: true, outs: new Map(had ? [[name, had]] : []), /* The newest one, or it would be the first to be let go. */ used: ++this.turn, clock: new Clock(), states: new Map() }; this.runs.set(key, b); this.few(); }
    b.used = ++this.turn; const run = b, { work } = b, live = q.how === 'live', saves = !!work.save && q.how !== 'exact' && !q.picture, over = (part = false) => { /* An export always begins at the start. */ const n = saves ? this.near(run, want) : 0; work.reset(part && !run.skip && !n ? { l: now, q, want } : undefined); if (n) run.states.get(n)!.m.load(); run.skip = 0; run.clean = true; run.sig = sig; };
    const step = () => { const i = work.steps + run.skip - pre, m = q.at(q.from + Math.max(0, i) / time.rate), s = kind.sim(m, q.step.id); if (!s) return; work.step(m, q, i / time.rate + time.before, kind.timing(m, s).speed / time.rate); if (saves && run.clean && !run.skip) { run.clock.made(work.steps - 1); if (work.steps % time.rate === 0) this.save(run, q, (work.steps - pre) / time.rate); } };
    if (saves) { const still = { ...q, moving: undefined }; run.clock.set(`${sig}|${q.from}|${time.rate}|${pre}`, q.moving ? (i) => { const t = q.from + Math.max(0, i - pre) / time.rate; return kind.words({ ...still, t } as Ask, q.at(t)).run; } : () => sig); }
    const keep = beat >= 0 && !q.under && !q.picture && !work.held && (time.rate < 1e-3 || b.jumps || q.every) ? this.filmOf(q, now, name, beat, sig, frame) : undefined, had_ = keep?.film.find(keep.n, keep.word); if (had_) return this.replay(b, name, had_, `kept/${keep!.n}/${keep!.word}`);
    // Standing still it draws the full one, but what is kept has to know of a change right away.
    if (q.how === 'still' && q.fps && this.rolls.has(q.layer, name)) this.filmOf({ ...q, how: 'live' }, now, name, Math.floor(q.t * q.fps + 1e-3), sig, frame)?.film.check();
    if (b.sig !== sig) { if (live) { b.sig = sig; b.clean = false; } else over(true); }
    const film = q.how === 'exact' ? undefined : work.film?.(now, q, sig); if (film?.all && (!live || !work.held)) { b.skip = want - work.steps; b.clean = false; } b.jumps = !!film?.all;
    // The film waits for its cloth. Meanwhile it shows what there is.
    if (live) this.pace = q.every && film?.waits && !work.held && !work.said ? 2 : this.pace === 2 ? 2 : 1;
    let left = want - work.steps - b.skip;
    if (q.how === 'exact') { if (left < 0 || !b.clean || work.away) { over(); left = want; } for (let i = 0; i < left; i++) { step(); if (i % 6 === 5) card.g.finish(); } left = 0; }
    else if (live) {
      if (left < 0) { if (left < -time.rate / 2 || (q.every && !film?.all)) { over(); left = want; } else { b.skip += left; left = 0; b.clean = false; } }
      // What is owed is made up only while the card keeps pace. A film that waits for its water is worse than water that runs a little slow.
      // With every picture in it the film waits, and what is kept may have carried it far ahead of the simulation.
      if (q.every && !film?.all && left > MOST_LIVE) { this.pace = 2; const all = left; if (this.idle()) { const n = Math.min(left, Math.max(MOST_LIVE, this.batch)), t0 = performance.now(); let i = 0; for (; i < n && (!i || performance.now() - t0 < 24); i++) step(); left -= i; this.mark(); } if (left > 0) { if (all > time.rate / 4) clothNews.set(run, { text: `Working out the simulation, ${Math.floor((100 * work.steps) / want)}%`, at: performance.now() }); return had?.stamp ? had.canvas : this.draw(b, q, now, name, true); } clothNews.delete(run); }
      if (left > MOST_LIVE) { const most = film?.all || this.idle() ? MOST_LIVE : 0; b.skip += left - most; left = most; b.clean = false; } const t0 = performance.now(); for (let i = 0; i < left; i++) { if ((i && kind.slow && performance.now() - t0 > kind.slow)) { b.skip += left - i; b.clean = false; break; } step(); } this.mark(); left = 0;
    } else {
      const idle = time.idle || !!work.held; if ((left < 0 || !b.clean) && !idle && !film?.all) { over(true); left = want; } if (idle && left <= 0) { if (film?.all || this.idle()) { const now_ = performance.now(), n = work.held && b.beat ? Math.max(1, Math.min(MOST_LIVE, Math.round(((now_ - b.beat) * time.rate) / 1000))) : 1; b.beat = now_; for (let i = 0; i < n; i++) { step(); b.skip--; } b.clean = false; this.mark(); } this.later(q.again); left = 0; }
      if (left > 0 && this.idle()) { const n = Math.min(left, kind.slow ? 32 : this.batch), t0 = performance.now(); let i = 0; for (; i < n && (!i || !kind.slow || performance.now() - t0 < kind.slow * 2); i++) step(); left -= i; this.mark(); }
      if (left > 0) this.later(q.again);
    }
    if (q.how === 'still' && q.fps && (time.rate < 1e-3 || film?.all) && left <= 0 && !work.held && !q.under && !q.picture) this.fillSoon(q, key, name); else this.filling = undefined;
    return this.draw(b, q, now, name, left > 0, film && `${film.mark}@${want}`, film && !film.mark, keep && (!film || film.sure) && (b.jumps || time.rate < 1e-3 || (b.clean && work.steps === want)) ? (w, h) => keep.film.put(keep.n, keep.word, w, h, 1) : undefined);
  }
  private draw(b: Run, q: Ask, now: ColourNode[], name: string, busy: boolean, mark = '', empty = false, keep?: (w: number, h: number) => void): HTMLCanvasElement {
    const [w, h] = this.sizeOf(q, now), stamp = q.under ? `${++this.pics}` : `${b.sig}#${b.work.steps}/${mark}/${w}x${h}/${this.kind.words(q, now).look}/${[q.behind, ...(q.prints ?? [])].map((s) => this.rolls.nameOf(s))}`; let o = b.outs.get(name); if (empty && o?.stamp) return o.canvas;
    if (o && ((o.stamp === stamp && !(o.rough && q.how !== 'live') && !((b.work.open || !o.whole) && q.how === 'exact')) || (busy && o.stamp))) return o.canvas; if (!o) b.outs.set(name, (o = { canvas: document.createElement('canvas'), stamp: '' }));
    const out = o; this.room(o, w, h); b.work.paint(now, q, w, h); this.give(o); if (keep && !busy) keep(w, h); o.stamp = busy ? '' : stamp; o.rough = b.work.rough; o.whole = q.how === 'exact';
    // A picture that gets better by itself goes on by itself. The film is only drawn again when there is something new to see.
    if (b.work.open && !busy && q.how !== 'live') { const on = () => { if (this.lost || out.stamp !== stamp || !b.work.open || b.outs.get(name) !== out || ![...this.runs.values()].includes(b)) return; this.card!.enter(); this.room(out, w, h); try { if (b.work.paint(now, q, w, h) !== false) { this.give(out); q.again(); } } finally { this.card!.leave(); } requestAnimationFrame(on); }; requestAnimationFrame(on); } return o.canvas;
  }
  private sizeOf(q: Ask, now: ColourNode[]): [number, number] { const k = Math.min(1, (q.how === 'exact' ? 4096 : this.kind.most?.(q, now) ?? 1280) / Math.max(q.w, q.h)); return [Math.max(2, Math.round(q.w * k)), Math.max(2, Math.round(q.h * k))]; }
  private filmOf(q: Ask, now: ColourNode[], name: string, beat: number, sig: string, frame: string) { return this.rolls.place(q, now, name, beat, sig, frame, this.sizeOf(q, now).join(), (q, l) => this.kind.words(q, l)); }
  /** While nobody plays or turns anything, the pictures that are still missing are made, from the playhead on and then from the start. */
  private fillSoon(q: Ask, key: string, name: string) { const at = Math.floor(q.t * q.fps! + 1e-3), first = Math.ceil(q.from * q.fps! - 1e-3), end = Math.ceil((q.till ?? 0) * q.fps! - 1e-3); if (end <= first) return; this.filling = { q, key, name, at, todo: Math.min(end - first, 18000), turn: this.turn }; clearTimeout(this.clock_); this.clock_ = setTimeout(() => this.fill(), 500); }
  private fill() { try { this.more(); } finally { this.card?.leave(); } }
  private more() {
    const f = this.filling, b = f && this.runs.get(f.key); if (!f || !b || this.lost || f.turn !== this.turn || (typeof document !== 'undefined' && document.hidden)) return; const next = (rest = 0) => { this.clock_ = setTimeout(() => requestAnimationFrame(() => this.fill()), rest); }; if (touching()) { next(400); return; } if (b.work.open || !this.idle()) { next(); return; } this.card!.enter();
    const { q } = f, fps = q.fps!, first = Math.ceil(q.from * fps - 1e-3), end = Math.ceil(q.till! * fps - 1e-3), t0 = performance.now();
    while (f.todo > 0 && performance.now() - t0 < 6) {
      const beat = first + ((f.at - first) % (end - first)), ask: Ask = { ...q, t: Math.max(q.from, beat / fps), how: 'live' }, now = q.at(ask.t), sim = this.kind.sim(now, q.step.id); if (!sim) return; const sig = this.kind.words(ask, now).run, frame = this.kind.frame(now, sim, this.card!, ask), keep = this.filmOf(ask, now, f.name, beat, sig, frame); if (!keep) return;
      if (keep.film.find(keep.n, keep.word)) { f.at++; f.todo--; continue; } const film = b.work.film?.(now, ask, sig); if (film && !film.sure) { next(); return; } const [w, h] = this.sizeOf(ask, now); this.room(this.spare, w, h);
      b.work.paint(now, ask, w, h); if (!keep.film.put(keep.n, keep.word, w, h, 1)) return; f.at++; f.todo--; this.mark(); break;
    }
    /* It works half of the time, so that a phone does not get warm from a film that stands still. */ if (f.todo > 0) next(Math.min(250, this.took + performance.now() - t0));
  }
  /** Shows a picture that is kept. */
  private replay(b: Run, name: string, p: Pack, stamp: string): HTMLCanvasElement {
    let o = b.outs.get(name); if (o?.stamp === stamp) return o.canvas; if (!o) b.outs.set(name, (o = { canvas: document.createElement('canvas'), stamp: '' })); this.room(o, p.w, p.h); this.rolls.show(p); this.give(o); o.stamp = stamp; o.rough = true; return o.canvas;
  }
  /** What is ready to be played without any work, for a layer: rows of film time, in seconds from where it begins. */
  rows(layer: string) { return this.rolls.rows(layer); }
  private drop(key: string, but?: Out) { console.log('RUN drop', key, new Error().stack?.split('\n').slice(2, 5).join('|')); const b = this.runs.get(key); if (b) { clothNews.delete(b); for (const x of [...b.states.values()]) shelf().let(x.k); } b?.work.drop(); this.card?.free(...[...(b?.outs.values() ?? [])].map((x) => (x === but ? undefined : x.tex))); this.runs.delete(key); }
  private few() { if (this.runs.size <= MOST_RUNS) return; const [k] = [...this.runs].sort((a, b) => a[1].used - b[1].used)[0]; this.drop(k); }
  /** Lets go of everything, when the studio is left. */
  quit() { this.filling = undefined; clearTimeout(this.clock_); this.rolls.drop(); for (const k of [...this.runs.keys()]) this.drop(k); this.open.forEach((x) => x?.close()); this.open.clear(); this.shown.clear(); }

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
  made(layer: string, id: string, show: Show): HTMLCanvasElement | undefined { for (const [k, b] of this.runs) if (k.startsWith(`${layer}/`)) { const o = b.outs.get(`${id}/${show}`); if (o) { try { return read(this.card!, o); } finally { this.card?.leave(); } } } return undefined; }
}
let count = 0; const tags = new WeakMap<Baked, number>(), tagOf = (b: Baked) => { let n = tags.get(b); if (!n) tags.set(b, (n = ++count)); return n; };

/** Brings a picture from outside onto a graphics context. With `small`, smaller copies of it come along, for blurred looks at it. */
export const bringIn = (card: Card, had: Tex | undefined, p: Shot | HTMLCanvasElement, small = false): Tex => {
  const g = card.g, canvas = !('d' in p), [w, h] = canvas ? [p.width, p.height] : [p.w, p.h], form = !canvas && p.d instanceof Float32Array ? 'rgba16' : 'rgba8'; let t = had; if (!t || t.w !== w || t.h !== h || t.form !== form) { card.free(t); t = card.tex(w, h, form); if (small) { g.bindTexture(g.TEXTURE_2D, t.t); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR); } } g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, t.t);
  if (canvas) { g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, true); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); g.texSubImage2D(g.TEXTURE_2D, 0, 0, 0, g.RGBA, g.UNSIGNED_BYTE, p); g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, false); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); } else g.texSubImage2D(g.TEXTURE_2D, 0, 0, 0, w, h, g.RGBA, p.d instanceof Float32Array ? g.FLOAT : g.UNSIGNED_BYTE, p.d); if (small) g.generateMipmap(g.TEXTURE_2D); return t;
};
