import type { ColourNode } from '../nodes';
import { clothNews } from '../cloth/news';
import { Clock } from '../keep/clock';
import { shelf } from '../keep/films';
import { beatOf, Rolls } from '../keep/rolls';
import type { Kept } from '../keep/shelf';
import { Card, type Tex, type V3 } from './grid';
import { give, read, room, type Host, type Out } from './outs';
import { valuesOf } from '../shade';
import { Painter, partOf, type Show, type Skin } from './look';
import { cameraOf, finerOf, glowsOf, isFire, kinOf, lookOf, markOf, pictured, skinned, sceneOf, simOf, streamOf, timingOf, type FireStep } from './nodes';
import { Solver, cubesOf, type State } from './solver';

/** Keeps the fires of a project burning. Fire has no picture for a moment by itself: it has to burn up to there. So each one remembers how far it is,
 *  goes on from there while the film plays, and starts anew when someone jumps back. All of them share one graphics context. */
export interface Shot { w: number; h: number; /** Four bytes a point, the lowest row first. */ d: Uint8Array | Float32Array }
/** The pictures of a fire that were made ahead. Kept in the node, so they are saved along with it. */
export interface Baked { sig: string; from: number; fps: number; w: number; h: number; kind: string; shows: Partial<Record<Show, Uint8Array[]>> }
export interface Ask {
  /** The layer it is in. */ layer: string; step: FireStep; /** The nodes of the layer at a moment of it. */ at: (t: number) => ColourNode[]; /** What of the layer changes over time. */ moving: unknown; /** Where the layer is, across and down, counted in its own height. */ goes?: (t: number) => V3; /** What the layer shows, for shapes that are made of it. */ stuff: string;
  /** Nobody looks at it yet: it is made for later. */ ahead?: boolean;
  /** The moment, and the one it starts at. */ t: number; from: number; /** The one it ends at. */ till?: number; /** How long what the layer shows is, for looking ahead. */ long?: number; /** Pictures a second of the film. */ fps?: number; /** The film waits for every picture instead of leaving some out. */ every?: boolean; w: number; h: number;
  /** `look` only wants what is there, `live` keeps up with the film, `still` gets there bit by bit, `exact` at once. */ how: 'look' | 'live' | 'still' | 'exact';
  /** What is in the picture that a shape is made of. */ picture?: Shot; /** Pictures and curves that the nodes take which colour it. */ looks?: Shot[]; /** What is seen through it, and what the film shows under its layer. */ behind?: Shot; under?: HTMLCanvasElement; /** What is printed on each piece of cloth. */ prints?: (Shot | undefined)[]; /** Draws again soon. */ again: () => void;
}
/** What decides how a fire looks from its start to its end. */
type Same = Pick<Ask, 'at' | 'moving' | 'stuff' | 'from' | 'step'>;
/** Cubes that are wider than this on the picture, in points of it, make flames look soft. */
const SHOWS_AT = 6.5, /** So much finer a fire may get by itself. Finer than that it begins to burn in another way than in the preview. */ FINER = 1.6;
/** Steps in one go while the film plays. When it needs more, the fire runs slower than the film. */
const MOST_LIVE = 4, MOST_FIRES = 4, MOST_AT_ONCE = 12, MOST_BATCH = 48;
interface Burn { solver: Solver; painter: Painter; boxSig: string; sig: string; /** Steps left out because there was no time, or made extra while the film stood still. */ skip: number; /** Whether it came here in the way an export would. */ clean: boolean; outs: Map<string, Out>; used: number; picture?: Tex; shot?: Shot; looks: { shot: Shot; tex: Tex }[]; looked: number; changed: number; /** What each step was made of, and where the fire was after some of them. */ clock: Clock; states: Map<number, { s: State; k: Kept }> }
/** Pushes a canvas to be read again by whoever has it. */
type Touch = (c: HTMLCanvasElement) => void;

export class Fires {
  private canvas = document.createElement('canvas'); private card?: Card; private host?: Host; private burns = new Map<string, Burn>(); private turn = 0; private lost = false; private fence?: WebGLSync; private since = 0; private batch = 4; private waiting = false;
  /** Finished pictures of what plays. */ private rolls = new Rolls(() => this.card!); /** How the last picture came about: 0 it was kept, 1 it was made, 2 it is still being made and the film has to wait for it. */ pace: 0 | 1 | 2 = 0; /** Nothing to see. */ private blank?: HTMLCanvasElement; /** Pictures made ahead that were opened again. */ private open = new Map<string, ImageBitmap | null>(); private opening = 0; private shown = new Map<string, Out & { g: CanvasRenderingContext2D }>();
  constructor(private touch: Touch = () => {}, private share?: () => Host | undefined) {}
  private guarded = false; private guard(c: HTMLCanvasElement) { c.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.lost = true; }); c.addEventListener('webglcontextrestored', () => { this.rolls.lost(); this.burns.clear(); this.card = undefined; this.fence = undefined; this.lost = false; }); }
  /** Why there is no fire, if there is none. */
  get trouble() { return this.lost ? 'The graphics card stopped for a moment' : this.card && !this.card.ok ? 'This device cannot work out fire: its graphics card has no fine enough numbers' : this.card?.said ?? ''; }
  /** Whether a picture made ahead is still being opened. */
  get finding() { return this.opening > 0; }
  private start(): Card | undefined { if (this.lost) return undefined; if (!this.card) { this.host = this.share?.(); const g = this.host?.g ?? this.canvas.getContext('webgl2', { premultipliedAlpha: true, preserveDrawingBuffer: true, antialias: false, depth: false, alpha: true }); if (!g) return undefined; if (!this.guarded) { this.guarded = true; this.guard(this.host?.canvas ?? this.canvas); } this.card = new Card(g); } if (!this.card.ok) { this.card.leave(); return undefined; } this.card.enter(); return this.card; }
  /** Whether the graphics card has caught up with what it was given. Also finds out how much it can take at once. */
  private idle(): boolean {
    const g = this.card!.g; if (!this.fence) return true; const s = g.clientWaitSync(this.fence, g.SYNC_FLUSH_COMMANDS_BIT, 0); if (s === g.TIMEOUT_EXPIRED) return false;
    const ms = performance.now() - this.since; this.batch = Math.max(1, Math.min(MOST_BATCH, Math.round(this.batch * Math.min(2, Math.max(0.4, 60 / Math.max(ms, 8)))))); g.deleteSync(this.fence); this.fence = undefined; return true;
  }
  private mark() { const g = this.card!.g; if (this.fence) return; this.fence = g.fenceSync(g.SYNC_GPU_COMMANDS_COMPLETE, 0) ?? undefined; this.since = performance.now(); g.flush(); }
  private later(again: () => void) { if (this.waiting) return; this.waiting = true; requestAnimationFrame(() => { this.waiting = false; again(); }); }

  ask(q: Ask): HTMLCanvasElement | undefined { try { return this.burn(q); } finally { this.card?.leave(); } }
  private burn(q: Ask): HTMLCanvasElement | undefined {
    const beat = q.every ? beatOf(q) : -1; if (beat >= 0) q = { ...q, t: Math.max(q.from, beat / q.fps!) };
    const now = q.at(q.t), node = now.find((n) => n.id === q.step.id), sim = simOf(now, q.step.id); if (!node || !sim) return undefined; const more = q.how === 'exact' ? this.closer(q, sim) : 1;
    const sig = sigOf(q, now, true) + (pictured(now, q.step.id) ? JSON.stringify(cameraOf(now, q.step.id)) : ''), key = `${q.layer}/${sim.id}${more > 1 ? '+' : ''}`, baked = node.baked; if (baked && baked.shows[q.step.show] && this.anew !== node.id && q.t > baked.from - 0.5 / baked.fps && q.t < baked.from + (baked.shows[q.step.show]!.length + 0.5) / baked.fps && this.fits(q, baked)) return this.kept(q, baked);
    let b = this.burns.get(key); const name = `${node.id}/${q.step.show}`, had = b?.outs.get(name); if (q.how === 'look') return had?.canvas; const card = this.start(); if (!card) return undefined;
    const time = timingOf(now, sim), pre = Math.round(time.before * time.rate), want = Math.max(0, Math.floor((q.t - q.from) * time.rate + 1e-3)) + pre + 1, eye = cameraOf(now, q.step.id), scene0 = this.scene(now, sim, 0, eye, q.w / q.h); scene0.box.detail = Math.round((scene0.box.detail * more) / 8) * 8; const boxSig = JSON.stringify([scene0.box, card.most]);
    if (cubesOf(scene0.box).some((x) => !(x > 0))) return undefined;
    if (b && b.boxSig !== boxSig) { this.drop(key, had); b = undefined; }
    if (!b) { const box = { ...scene0.box }; for (let s = 0; s < 6; s++) { const n = cubesOf(box), all = n[0] * n[1] * n[2] * box.fine ** 3; if (all < (card.most * 0.9) ** 2 && all < 34e6) break; if (box.fine === 2) box.fine = 1; else box.detail = Math.max(32, box.detail * 0.75); } const solver = new Solver(card, box); b = { solver, painter: new Painter(card, solver), boxSig, sig, skip: 0, clean: true, outs: new Map(had ? [[name, had]] : []), used: ++this.turn, looks: [], looked: 0, changed: 0, clock: new Clock(), states: new Map() }; this.burns.set(key, b); this.few(); }
    b.used = ++this.turn; if (q.picture && q.picture !== b.shot) { b.shot = q.picture; b.picture = this.catch_(card, b.picture, q.picture); } const s = b.solver, live = q.how === 'live', made = b, [w, h] = this.sizeOf(q), over = () => { s.reset(); b.skip = 0; b.clean = true; b.sig = sig; };
    this.timed(b, q, now, sig, time, pre); /** Goes back, or far ahead, to the nearest moment that was saved and still holds, and to the start if there is none. An export always begins at the start. */ const near = () => { const h = b.clock.holds(want, 8), good = h.many; let best = 0; if (h.over) for (const [n, x] of [...b.states]) if (n > good && n <= want) shelf().let(x.k); for (const n of b.states.keys()) if (n <= Math.min(good, want) && n > best) best = n; return best; }, back = () => { const n = near(); over(); if (n) s.load(b.states.get(n)!.s); };
    if (b.sig !== sig) { if (live) { b.sig = sig; b.clean = false; } else { over(); b.changed = performance.now(); } }
    const keep = beat >= 0 && !q.under && !q.picture ? this.rolls.place(q, now, name, beat, sig, boxSig, `${w},${h}`, (q, l) => wordsOf(q, l)) : undefined, pack = keep?.film.find(keep.n, keep.word);
    if (pack) { const o = this.outOf(b, name, w, h), stamp = `kept/${keep!.n}/${keep!.word}`; if (o.stamp !== stamp) { this.rolls.show(pack); this.give(o); o.stamp = stamp; } return o.canvas; }
    if (live && this.pace < 2) this.pace = 1; let left = want - s.steps - b.skip;
    // Out of the picture, as after the camera went past it, it costs nothing. Should it come back, it goes on from there.
    { const k = lookOf(now, q.step.id), p = partOf(k.eye, k.body, s.size, q.w / q.h); if (p && (p[0] > 1.3 || p[1] > 1.3 || p[2] < -0.3 || p[3] < -0.3)) { if (!this.blank) { this.blank = document.createElement('canvas'); this.blank.width = this.blank.height = 2; this.touch(this.blank); } return this.blank; } }
    if (q.how === 'exact') { if (left < 0 || !b.clean) { over(); left = want; } for (let i = 0; i < left; i++) { this.step(b, q, time, pre); if (i % 12 === 11) card.g.finish(); } left = 0; }
    else if (live && q.every) {
      // Every step is made, and the film waits for them. What is kept may have carried it far ahead of the fire.
      if (left < 0) { back(); left = want - s.steps; } if (left > MOST_LIVE) { this.pace = 2; const all = left; if (this.idle()) { const n = Math.min(left, Math.max(MOST_LIVE, this.batch)); for (let i = 0; i < n; i++) this.step(b, q, time, pre); left -= n; this.mark(); } if (left > 0) { if (all > time.rate / 4) clothNews.set(made, { text: `Working out the simulation, ${Math.floor((100 * s.steps) / want)}%`, at: performance.now() }); return had?.stamp ? had.canvas : this.draw(b, q, now, name, true); } } clothNews.delete(made);
      for (let i = 0; i < left; i++) this.step(b, q, time, pre); this.mark(); left = 0;
    } else if (live) { if (left < 0) { if (left < -time.rate / 2) { over(); left = want; } else { b.skip += left; left = 0; b.clean = false; } } if (left > MOST_LIVE) { const lost = left - MOST_LIVE; if (this.idle()) { b.skip += lost; left = MOST_LIVE; } else { b.skip += left; left = 0; } b.clean = false; } for (let i = 0; i < left; i++) this.step(b, q, time, pre); this.mark(); left = 0; }
    else {
      if (left < 0 || !b.clean) { if (!time.idle) { back(); left = want - s.steps; } } else if (left > time.rate && near() > s.steps) { back(); left = want - s.steps; } if (time.idle && left <= 0) { if (this.idle()) { this.step(b, q, time, pre); b.skip--; b.clean = false; this.mark(); } this.later(q.again); left = 0; }
      // Someone who drags a slider sees the last picture until the fire is there again.
      if (left > 0 && this.idle()) { const n = Math.min(left, this.batch); for (let i = 0; i < n; i++) this.step(b, q, time, pre); left -= n; this.mark(); }
      if (left > 0) this.later(q.again);
    }
    return this.draw(b, q, now, name, left > 0, keep && b.clean && !b.skip && s.steps === want ? () => keep.film.put(keep.n, keep.word, w, h, 1) : undefined);
  }
  private near = new Map<string, number>();
  /** How many times as fine a fire is worked out when nobody waits for it. Where it comes so close that its cubes would show, they are made smaller, for the whole film alike. */
  private closer(q: Ask, sim: ColourNode): number {
    if (!finerOf(sim)) return 1; const key = `${q.layer}/${q.step.id}/${q.w}x${q.h}/${sigOf(q, q.at(q.from), true)}`, had = this.near.get(key); if (had) return had; const many = q.moving && q.long ? 48 : 1; let most = 0;
    for (let i = 0; i < many; i++) { const l = q.at(many > 1 ? (q.long! * (i + 0.5)) / many : q.t), s = simOf(l, q.step.id); if (!s) continue; const { box } = this.scene(l, s, 0, cameraOf(l, q.step.id), q.w / q.h), k = lookOf(l, q.step.id), p = partOf(k.eye, k.body, box.size, q.w / q.h); if (!p || (p[0] < 1 && p[1] < 1 && p[2] > 0 && p[3] > 0)) most = Math.max(most, p ? ((p[3] - p[1]) * q.h) / cubesOf(box)[1] : 99); }
    const k = Math.min(FINER, Math.max(1, most / SHOWS_AT)); if (this.near.size > 40) this.near.clear(); this.near.set(key, k); return k;
  }
  /** Half of what the camera sees in the middle of the box, for shapes that fill the view. */
  private scene(l: ColourNode[], sim: ColourNode, time: number, eye: ReturnType<typeof cameraOf>, wide: number) {
    const s0 = sceneOf(l, sim, time, { half: [1, 1], at: [0, 1, 0] }), z = s0.box.size, tall = Math.max(z[1], Math.max(z[0], z[2]) * 0.8) * 0.5 * eye.far, at: V3 = [eye.aim[0] * z[0], (0.5 + eye.aim[1]) * z[1], 0]; return sceneOf(l, sim, time, { half: [tall * wide, tall], at });
  }
  private step(b: Burn, q: Ask, time: { rate: number; speed: number }, pre: number) {
    const i = b.solver.steps + b.skip - pre, t = q.from + Math.max(0, i) / time.rate, l = q.at(t), sim = simOf(l, q.step.id); if (!sim) return; const s = this.scene(l, sim, i / time.rate, cameraOf(l, q.step.id), q.w / q.h); s.box = b.solver.box; s.picture = b.picture; const t0 = Math.max(q.from, t - 0.05), t1 = t + 0.05, own = streamOf(q.step.id, sim, q.at(t0), q.at(t1), t1 - t0, q.goes && [q.goes(t0), q.goes(t1)]); if (own) s.forces = [own, ...s.forces]; const now = timingOf(l, sim); b.solver.step(s, now.speed / time.rate); if (b.clean && !b.skip && !q.picture && q.how !== 'exact') { b.clock.made(b.solver.steps - 1); if (b.solver.steps % time.rate === 0) this.save(b, q, (b.solver.steps - pre) / time.rate); }
  }
  /** Tells what each step is made of, so that after a change it is known up to where the saved moments hold. */
  private timed(b: Burn, q: Ask, now: ColourNode[], sig: string, time: { rate: number }, pre: number) {
    const still = { ...q, moving: undefined }, one = q.moving ? '' : wordsOf(still, now).run; b.clock.set(`${sig}|${q.from}|${time.rate}|${pre}`, q.moving ? (i) => { const t = q.from + Math.max(0, i - pre) / time.rate; return wordsOf({ ...still, t }, q.at(t)).run; } : () => one);
  }
  /** Keeps where the fire is now. One a second at most, and none of a fire so fine that only a few would fit. */
  private save(b: Burn, q: Ask, t: number) {
    const n = b.solver.steps, bytes = b.solver.weight, room = shelf(); if (bytes > room.room / 6) return; const had = b.states.get(n); if (had) room.let(had.k); const s = b.solver.save(), k: Kept = { of: `${q.layer}/${q.step.id}/states`, kind: 'state', n, t, bytes, cost: 1000, drop: () => { b.solver.free(s); if (b.states.get(n)?.k === k) b.states.delete(n); } }; b.states.set(n, { s, k }); room.add(k);
  }
  /** Brings the picture that a shape is made of onto this graphics context. */
  private catch_(card: Card, had: Tex | undefined, p: Shot): Tex { const g = card.g, form = p.d instanceof Float32Array ? 'rgba16' : 'rgba8'; let t = had; if (!t || t.w !== p.w || t.h !== p.h || t.form !== form) { card.free(t); t = card.tex(p.w, p.h, form); } g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, t.t); g.texSubImage2D(g.TEXTURE_2D, 0, 0, 0, p.w, p.h, g.RGBA, p.d instanceof Float32Array ? g.FLOAT : g.UNSIGNED_BYTE, p.d); return t; }
  /** The program of the nodes that colour a fire, with their sliders and pictures as they are now. */
  private skin(b: Burn, q: Ask, card: Card, w: number, h: number): Skin | undefined {
    const k = q.step.skin; if (!k) return undefined; const built = k.built, U = valuesOf({ nodes: k.nodes, built }), vals: Skin['vals'] = { U, W: [w, h, q.t, 1] };
    built.pics.forEach((p, i) => { const shot = q.looks?.[i], was = b.looks[i]; if (shot && was?.shot !== shot) { b.looks[i] = { shot, tex: this.catch_(card, was?.tex, shot) }; b.looked++; } if (b.looks[i]) vals['ref' in p && p.ref === 'in' ? 'uIN' : `uT${i}`] = b.looks[i].tex; });
    return { code: built.code, ids: k.ids, vals, sig: `${U.join()}/${b.looked}/${built.moves ? q.t : ''}/${built.code}` };
  }
  private sizeOf(q: Ask): [number, number] { const k = Math.min(1, (q.how === 'exact' ? 4096 : 1280) / Math.max(q.w, q.h)); return [Math.max(2, Math.round(q.w * k)), Math.max(2, Math.round(q.h * k))]; }
  /** The canvas that a picture of this node goes to, and the one it is drawn on, both of the right size. */
  private outOf(b: Burn, name: string, w: number, h: number): Out { let o = b.outs.get(name); if (!o) b.outs.set(name, (o = { canvas: document.createElement('canvas'), stamp: '' })); room(this.canvas, this.card!, !!this.host, o, w, h); return o; }
  private give(o: Out) { give(this.canvas, this.card!, this.host, o); this.touch(o.canvas); }
  private draw(b: Burn, q: Ask, now: ColourNode[], name: string, busy: boolean, keep?: () => void): HTMLCanvasElement {
    const [w, h] = this.sizeOf(q), skin = this.skin(b, q, this.card!, w, h), sim = simOf(now, q.step.id), glows = sim ? glowsOf(now, sim) : [], look = { ...lookOf(now, q.step.id), skin }, stamp = `${b.sig}#${b.solver.steps}/${w}x${h}${q.how === 'live' ? '' : '+'}/${JSON.stringify([{ ...look, skin: skin?.sig }, glows])}`; const was = b.outs.get(name); if (was && (was.stamp === stamp || (busy && was.stamp))) return was.canvas; const o = this.outOf(b, name, w, h);
    for (const [id, glow] of glows) { const x = b.solver.sparks.get(id); if (x) x.glow = glow; }
    b.painter.paint(look, w, h, q.step.show, false, q.how === 'live'); this.give(o); if (!busy) keep?.(); o.stamp = busy ? '' : stamp; return o.canvas;
  }
  /** What is ready to be played without any work, for a layer. */ rows(layer: string) { return this.rolls.rows(layer); }
  private drop(key: string, but?: Out) { const b = this.burns.get(key); if (!b) return; clothNews.delete(b); for (const x of [...b.states.values()]) shelf().let(x.k); b.painter.drop(); b.solver.drop(); this.card?.free(b.picture, ...b.looks.map((x) => x?.tex), ...[...b.outs.values()].map((x) => (x === but ? undefined : x.tex))); this.burns.delete(key); }
  /** Lets go of the fire that was not looked at for the longest time. One that is in the picture right now stays, even when there are many, or they would all be begun anew for every picture. */
  private few() { const n = this.burns.size; if (n <= MOST_FIRES) return; const [k, b] = [...this.burns].sort((a, b) => a[1].used - b[1].used)[0]; if (b.used < this.turn - 2 * n || n > MOST_AT_ONCE) this.drop(k); }
  /** Lets go of everything, when the studio is left. */
  quit() { this.rolls.drop(); for (const k of [...this.burns.keys()]) this.drop(k); this.open.forEach((x) => x?.close()); this.open.clear(); this.shown.clear(); }

  /** A picture that was made ahead. The next ones are opened before their turn. */
  private kept(q: Ask, b: Baked): HTMLCanvasElement | undefined {
    const l = b.shows[q.step.show]!, i = Math.max(0, Math.min(l.length - 1, Math.floor((q.t - b.from) * b.fps + 1e-3))), name = (n: number) => `${tagOf(b)}/${q.step.show}/${n}`, tag = name(i);
    for (let n = i; n < Math.min(l.length, i + (q.how === 'live' ? 8 : 2)); n++) { const k = name(n); if (this.open.has(k)) continue; this.open.set(k, null); this.opening++; void createImageBitmap(new Blob([l[n] as Uint8Array<ArrayBuffer>], { type: b.kind })).then((x) => { if (this.open.has(k)) this.open.set(k, x); else x.close(); }, () => this.open.delete(k)).finally(() => { this.opening--; if (n === i) this.later(q.again); }); }
    while (this.open.size > 40) { const [k, x] = this.open.entries().next().value!; if (k === tag) break; x?.close(); this.open.delete(k); } const x = this.open.get(tag), at = `${q.layer}/${q.step.id}/${q.step.show}`; let o = this.shown.get(at); if (!x) return o?.canvas;
    if (!o) { const canvas = document.createElement('canvas'); this.shown.set(at, (o = { canvas, g: canvas.getContext('2d')!, stamp: '' })); } if (o.stamp !== tag) { o.canvas.width = x.width; o.canvas.height = x.height; o.g.drawImage(x, 0, 0); o.stamp = tag; this.touch(o.canvas); } return o.canvas;
  }
  /** The node whose pictures are being made ahead. It burns, whatever it has already. */ anew = '';
  /** Whether pictures made ahead still show what the nodes say. */
  fits(q: Same, b: Baked) { return b.sig === whole(q); }
  sign(q: Same) { return whole(q); }
  /** The picture that a fire has just made. */
  made(layer: string, id: string, show: Show): HTMLCanvasElement | undefined { for (const [k, b] of this.burns) if (k.startsWith(`${layer}/`)) { const o = b.outs.get(`${id}/${show}`); if (o) { try { return read(this.card!, o); } finally { this.card?.leave(); } } } return undefined; }
}
let count = 0; const tags = new WeakMap<Baked, number>(), tagOf = (b: Baked) => { let n = tags.get(b); if (!n) tags.set(b, (n = ++count)); return n; };
/** Everything that decides how a fire burns, or how it looks, as one word. */
/** Sliders of sparks that only change how they look. */
const SHINE = ['kelvin', 'bright', 'size', 'streak', 'cool', 'blink'].map((k) => `s.firespark.${k}`), shine = (n: ColourNode, looks: boolean) => (n.op === 'firespark' ? Object.fromEntries(Object.entries(n.v).filter(([k]) => SHINE.includes(k) === looks)) : n.v);
const sigOf = (q: Pick<Ask, 'moving' | 'from' | 'step' | 'at'>, now: ColourNode[], burns: boolean) => { const l = q.moving ? q.at(q.from) : now, sim = simOf(l, q.step.id), fire = new Set(sim ? kinOf(l, sim.id).map((n) => n.id) : []); return JSON.stringify([kinOf(l, q.step.id).filter((n) => fire.has(n.id) === burns || (!burns && n.op === 'firespark')).map((n) => [n.id, n.op, n.off ? 1 : 0, shine(n, !burns), n.ins, ...(n.mesh ? [markOf(n.mesh)] : []), ...(isFire(n) ? [] : [n.kind, n.asset, n.from, n.curves, n.say])]), q.moving ?? 0]); };
const stuffOf = (q: Pick<Ask, 'step' | 'stuff'>, l: ColourNode[]) => { const looks = skinned(l, q.step.id); return pictured(l, q.step.id) || (looks && kinOf(l, looks.dye.id).some((n) => Object.values(n.ins ?? {}).includes('in') || n.from?.includes('in'))) ? q.stuff : ''; };
const whole = (q: Same) => { const l = q.at(q.from); return `${sigOf(q, l, true)}|${sigOf(q, l, false)}|${stuffOf(q, l)}`; };
/** It is moved by the way its layer and its box go. */ const feels = (l: ColourNode[], id: string) => { const sim = simOf(l, id); return !!sim && (!!sim.ins?.feel || Number(sim.v['s.firesim.feel'] ?? 0) > 0); };
/** The same in parts, for pictures that are kept while the film plays. */
const wordsOf = (q: Ask, l: ColourNode[]) => ({ run: sigOf(q, l, true) + (pictured(l, q.step.id) ? JSON.stringify(cameraOf(l, q.step.id)) : '') + (feels(l, q.step.id) ? sigOf(q, l, false) + JSON.stringify(q.goes?.(q.t) ?? 0) : ''), look: sigOf(q, l, false), stuff: stuffOf(q, l) });
