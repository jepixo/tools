import type { Ask } from '../fire/fires';
import type { ColourNode } from '../nodes';
import { Desk, type Frame, type Lane, type Net, type Order, type Reply, type Step } from './desk';
import type { Moment } from './look';
import { clothNews } from './news';
import { clothAt, clothOf, clothTiming, piecesOf } from './nodes';
import { ready } from './person';
import type { Hand } from './solver';

const small = () => typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
/** Milliseconds that a worker has to say that it is there. */
const PATIENCE = 1500, /** Milliseconds that a step may take, so that cloth keeps up with the film: a second has sixty of them, and other things need time too. */ KEEPS_UP = 11, /** Steps that it is ahead of the film at most, and that the quick one has to be. */ AHEAD = 720, LEAD = 150, /** Milliseconds of work that are handed over in one go. */ LOT = 45;

/** Has somebody work out cloth: a worker beside the page, or the page itself where none answers. */
class Crew {
  private worker?: Worker; private here?: Desk; private line: Order[] = []; private busy = false; private told = false; private clock?: ReturnType<typeof setTimeout>; /** Why it is not beside the page. */ why = '';
  constructor(private on: (r: Reply) => void, /** Somebody else has taken over, who knows nothing yet. */ private anew: () => void) {
    if (typeof Worker === 'undefined') { this.stay('This browser has no workers'); return; }
    try { this.worker = new Worker(new URL('./cloth.worker.ts', import.meta.url), { type: 'module' }); } catch (e) { this.stay(e instanceof Error ? e.message : String(e)); return; } const w = this.worker;
    w.onmessage = ({ data }: MessageEvent<Reply>) => { clearTimeout(this.clock); if (!this.told) { this.told = true; if (this.here) { this.here = undefined; this.line = []; this.why = ''; this.anew(); return; } } if (!this.here && !data.ready) this.on(data); };
    w.onerror = (e) => { clearTimeout(this.clock); w.terminate(); this.worker = undefined; if (!this.here) { this.stay(e.message || 'Its worker did not load'); this.anew(); } };
    // In small bits: while the page is held up by its own picture, an answer may lie there unread, and that is no reason to give up on the worker.
    let left = 10; const wait = () => { this.clock = setTimeout(() => { if (this.told || this.here) return; if (--left) { wait(); return; } this.stay('Its worker does not answer'); this.anew(); }, PATIENCE / 10); }; wait();
  }
  private stay(why: string) { this.why = why; console.warn(`Cloth is worked out in the page itself. ${why}`); this.here = new Desk((r) => this.on(r)); }
  send(o: Order) { if (!this.here) { this.worker!.postMessage(o); return; } this.line.push(o); if (!this.busy) this.work(); }
  /** The film plays, so the page needs time for its picture. */ playing = false; private took = 4;
  /** One lot after the other, and the page may breathe between them: as long as the last one took, while the film plays. */
  private work() { this.busy = true; setTimeout(() => { const o = this.line.shift(), t = performance.now(); if (o) this.here?.do(o); this.took = performance.now() - t; this.busy = false; if (this.line.length) this.work(); }, this.playing ? Math.min(60, Math.max(4, this.took)) : 4); }
  /** How much of a lot fits. The page has to draw the picture in between. */ get share() { return this.here ? 0.25 : 1; }
  drop() { clearTimeout(this.clock); this.worker?.terminate(); this.worker = undefined; this.here = undefined; this.line = []; }
}

/** One run of the cloth, from a step on. */
interface Take {
  lane: Lane; turn: number; /** Its share of the points of a side. */ detail: number; first: number; /** The first step that is kept. */ base: number; /** The next step to hand over, and the last one that is done. */ next: number; done: number; /** Steps that are handed over and not done yet. */ due: number; sheets: ReturnType<typeof piecesOf>;
  /** How it is before anything has moved, and then every second step: those that films of 30 pictures a second show. */ kept: (Kept | undefined)[]; low: number; bytes: number; /** Milliseconds that a step takes. */ ms: number; seen: number; net?: Net; sewn: Int32Array; /** Where it begins, if not at the start. */ from?: Order['from'];
}
interface Kept extends Frame { net: Net; sewn: Int32Array; /** What the worker calls this net. */ own: number }
export interface Now { m: Moment; time: number }
const pairs = new WeakMap<Int32Array, [number, number][]>(), pairsOf = (a: Int32Array) => { let l = pairs.get(a); if (!l) { l = []; for (let i = 0; i < a.length; i += 2) l.push([a[i], a[i + 1]]); pairs.set(a, l); } return l; };
let nets = 5e8, turns = 0;
/** Works cloth out from the start of its film and keeps where it is, so that it can be played, run back and played again as it will be exported. It goes on by itself while nobody watches, some seconds ahead.
 *  Where a step takes longer than there is time for, a quick cloth with fewer points runs in front of it. */
export class Reel {
  private crew?: Crew; private full?: Take; private quick?: Take; private hand?: Take; private old?: Take; private showing?: Take; private key = ''; private q?: Ask; private sim = ''; private at = 0; private playing = false; private slow = 0; private last?: { a: Kept; b?: Kept; k: number; now: Now }; private person = false; private end = Infinity; private said = ''; private stuck = 0;
  /** What it shows is the fine cloth, at the moment that was asked for. */ get sure() { return !!this.full && this.showing === this.full && !this.full.first && this.full.done >= Math.min(this.at, this.end); }
  /** The fine cloth is on its way to there. Not so after somebody turned a knob while the film plays: then it goes on from where it was, and all of it is made anew once the film comes round. */ get waits() { return !this.sure && !this.said && !(this.full?.first); }
  /** What went wrong. */ get bad() { return this.said; }
  private take(lane: Lane, detail: number, first = 0, from?: Order['from']): Take { return { lane, turn: ++turns, detail, first, base: first + ((first + this.pre) & 1), next: first, done: first - 1, due: 0, sheets: [], kept: [], low: 0, bytes: 0, ms: 0, seen: 0, sewn: new Int32Array(0), from }; }
  private pre = 0;
  private rate(q: Ask) { const l = q.at(q.t), sim = clothOf(l, q.step.id)!, t = clothTiming(l, sim); return { ...t, pre: Math.round(t.before * t.rate) }; }

  /** Tells it which moment is seen, and by which nodes. Says which picture that is: the same words mean the same one, and none that there is nothing to see yet. */
  look(q: Ask, key: string): string {
    const time = this.rate(q); this.pre = time.pre; const step = (t: number) => Math.max(0, Math.floor((t - q.from) * time.rate + 1e-3)) + time.pre, at = step(q.t), live = q.how === 'live', back = at < this.at - 30; this.q = q; this.at = at; this.playing = live; this.end = q.till === undefined ? Infinity : Math.max(at, step(q.till)); key = `${key}|${q.from}|${ready() ? 1 : 0}|${this.masked(q)}`;
    if (key !== this.key) { const had = this.showing, k = had && this.near(had, at); this.said = ''; const same = this.key.split('|').slice(-3).join() === key.split('|').slice(-3).join(); this.key = key; if (live && !back && same && had && k && Math.abs(k.i - at) < 40) this.turnTo(had, at, k); else this.anew(); }
    const { full } = this, now = full ?? this.quick; if (!now || (now.first > 0 && (!live || at < now.first)) || [full, this.quick].some((t) => t && t.low > 0 && at < t.base + (t.low - 1) * 2)) this.anew();
    if (at !== this.stood.at || this.sure) this.stood = { at, since: performance.now() }; const asks = !(q.every && live) || performance.now() - this.stood.since > 900;
    if (asks && !this.quick && this.full && !this.full.first && this.slow > KEEPS_UP && this.full.done < this.end) this.quick = this.take('quick', Math.min(0.8, Math.max(0.45, Math.sqrt(KEEPS_UP / this.slow))));
    this.choose(live, back); this.feed(); this.tell(); const m = this.now(); return m ? `${this.hand ? 'h' : ''}${this.last?.a.i ?? 0}/${this.last?.k ?? 0}/${this.hand?.turn ?? this.showing?.turn ?? 0}/${m.m.mesh.version}` : '';
  }
  /** Pieces that are cut like their print have to wait for it. */
  private masked(q: Ask) { return (q.prints ?? []).map((p) => (p ? 1 : 0)).join(''); }
  private anew() { if (this.showing?.kept.length) this.old = this.showing; this.full = this.take('full', 1); this.quick = undefined; if (this.crew && this.old) this.showing = this.old; else this.showing = undefined; }
  /** Somebody turns a knob while the film plays. The cloth goes on from where it is, with what the nodes say now. */
  private turnTo(had: Take, at: number, k: Kept) { const t = this.take(had.lane === 'quick' ? 'quick' : 'full', had.detail, at + 1, this.origin(had, k)); t.kept = []; this.old = had; this.full = t.lane === 'full' ? t : undefined; this.quick = t.lane === 'quick' ? t : undefined; }
  /** A moment as something to go on from. Speeds come from the one before it. */
  private origin(t: Take, k: Kept): Order['from'] { const x = open(k), p = t.kept[t.kept.indexOf(k) - 1], y = p ? open(p) : x, was = x.slice(), n = Math.min(x.length, y.length); if (p) for (let i = 0; i < n; i++) was[i] = x[i] - (x[i] - y[i]) / Math.max(1, k.i - p.i); return { x, was, sewn: k.sewn, net: k.own }; }
  /** The last moment that it has up to a step. */
  private near(t: Take, at: number): Kept | undefined { for (let k = Math.min(t.kept.length - 1, Math.floor((at - t.base) / 2) + 1); k >= t.low; k--) if (t.kept[k]) return t.kept[k]; return undefined; }
  private has(t: Take | undefined, at: number) { return !!t && at >= t.first && (t.done >= at || t.done >= this.end); }
  /** Since when the film waits at the same moment. After a second it gets to see a quick cloth meanwhile. */ private stood = { at: -1, since: 0 };
  private choose(live: boolean, back: boolean) {
    const { full, quick, at } = this, all = [full, quick, this.old], fresh = [full, quick].some((t) => t && t.first > 0 && t.kept.length), l = all.filter((t): t is Take => !!t?.kept.length && !(fresh && t === this.old)), it = this.showing, there = (t?: Take) => this.has(t, at); if (!l.length) { this.showing = undefined; return; }
    // While the film plays it stays with one of them for as long as that has something to show. A change could be seen.
    if (live && !back && !(this.q?.every && there(full)) && it && it !== this.old && l.includes(it) && there(it)) return;
    const left = Math.max(0, Math.min(this.end, at + AHEAD) - at), stays = full && (full.done >= Math.min(this.end, at + AHEAD - 1) || (full.done - at) * (1 + 16 / Math.max(1, full.ms)) > left);
    this.showing = there(full) && (!live || !quick || stays) ? full : there(quick) ? quick : there(full) ? full : !fresh && this.old?.kept.length && !(live && !this.has(this.old, at)) && (this.old.done >= at) ? this.old : l.filter((t) => t !== this.old || l.length === 1).reduce((a, b) => (b.done > a.done ? b : a), l.find((t) => t !== this.old) ?? l[0]); if (this.showing !== this.old && this.old) this.old = undefined;
  }

  /** Hands over more work, as long as there is some and not much is waiting. */
  private feed() {
    const { q } = this; if (!q || this.said) return; this.crew ??= new Crew((r) => this.back(r), () => this.restart()); this.crew.playing = this.playing; const lot = LOT * this.crew.share;
    for (let turn = 0; turn < 6; turn++) {
      const { full, quick, at } = this, due = [full, quick].reduce((a, t) => a + (t ? t.due * (t.ms || 12) : 0), 0); if (due > lot * 1.5 || ([full, quick, this.hand].some((t) => t && !t.seen && t.due))) return; const most = Math.min(this.end, at + AHEAD), room = [full, quick].reduce((a, t) => a + (t?.bytes ?? 0), 0) < (small() ? 48e6 : 220e6), wants = (t: Take | undefined, to: number) => !!t && t.next <= to && (room || t.next < at + 60);
      const t = quick && full && full.done < this.end && wants(quick, Math.min(most, at + LEAD)) ? quick : wants(full, most) ? full : full && full.done < this.end && wants(quick, most) ? quick : !full && wants(quick, most) ? quick : undefined; if (!t) return; if (!room) this.thin(t);
      this.give(q, t, Math.min(most - t.next + 1, Math.max(1, Math.min(t.seen ? 16 : 1, Math.round(lot / (t.ms || lot))))));
    }
  }
  private give(q: Ask, t: Take, many: number) {
    const steps: Step[] = [], time = this.rate(q); let made: Step | undefined; const on = t.next;
    for (let k = 0; k < many; k++) { const i = t.next++; for (const s of this.steps(q, t, i, time.pre, time.rate, time.before)) { if (!made && on === t.first && !steps.length) made = s; steps.push(s); } }
    t.due += many; const body = ready(), person = body && !this.person ? body : undefined; if (person) this.person = true;
    this.crew!.send({ lane: t.lane, turn: t.turn, anew: made, from: made ? t.from : undefined, steps: steps.map((s) => (s === made ? s : { ...s, scene: bare(s.scene) })), person }); if (made) t.from = undefined;
  }
  /** What happens in a step. A film that runs fast takes several, so that none gets too long. */
  private steps(q: Ask, t: Take, i: number, pre: number, rate: number, before: number): Step[] {
    const l = q.at(q.from + Math.max(0, i - pre) / rate), sim = clothOf(l, q.step.id); if (!sim) return []; if (!t.sheets.length) t.sheets = piecesOf(l, sim, q.prints, t.detail).map((p) => (t.detail < 1 && !p.laid ? { ...p, detail: Math.max(8, Math.round(p.detail * t.detail)) } : p));
    const time = (i - pre) / rate + before, scene = clothAt(l, sim, time, t.sheets, true), all = (clothTiming(l, sim).speed / rate) * 60, n = Math.max(1, Math.ceil(all / 1.3)); delete scene.bodies; return Array.from({ length: n }, (_, k) => ({ i, scene, time, pace: all / n, keep: k === n - 1 && (t.lane === 'hand' || (i - t.base) % 2 === 0) }));
  }
  private back(r: Reply) {
    const t = [this.full, this.quick, this.hand].find((x) => x?.turn === r.turn); if (!t) return; if (r.bad) { this.said = `This cloth could not be worked out: ${r.bad}`; console.error(this.said); this.q?.again(); return; }
    const f = r.frame, was = t.done; t.due -= r.many; if (r.done > t.done) t.done = r.done; if (r.many) { const ms = r.ms / r.many; t.ms = t.seen ? t.ms * 0.8 + ms * 0.2 : ms; t.seen += r.many; if (t === this.full && t.seen > 3) this.slow = t.ms; }
    if (f) { const own = f.mesh?.version; if (f.mesh) { t.net = { ...f.mesh, version: ++nets }; this.own.set(t.net, own!); } if (f.sewn) t.sewn = f.sewn; const kept: Kept = { ...f, net: t.net!, sewn: t.sewn, own: this.own.get(t.net!)! }; if (t.lane === 'hand') t.kept = [kept]; else { t.kept[f.i < t.base ? 0 : (f.i - t.base) / 2 + 1] = kept; t.bytes += f.q.byteLength + f.taut.byteLength + (f.mesh ? f.mesh.n * 28 + f.mesh.count * 16 : 0); } }
    this.feed(); this.tell(); if (!this.playing && (t.lane === 'hand' || was <= this.at || !this.showing) && !this.stuck) this.stuck = requestAnimationFrame(() => { this.stuck = 0; this.q?.again(); });
  }
  private own = new WeakMap<Net, number>();
  /** Lets go of moments that have been seen, if there is no room for more. */
  private thin(t: Take) { const past = Math.floor((this.at - 60 - t.base) / 2); while (t.low < past) { const k = t.kept[t.low]; if (k) t.bytes -= k.q.byteLength + k.taut.byteLength; t.kept[t.low++] = undefined; } }
  /** Somebody else works it out from now on. What there is already stays. */
  private restart() { this.person = false; this.hand = undefined; const t = this.showing; if (t?.kept.length) this.old = t; this.full = this.take('full', 1); this.quick = undefined; this.q?.again(); }

  /** Goes on from what is seen, while the film stands still or somebody pulls at it. */
  move(l: ColourNode[], q: Ask, time: number, dt: number, hands: Hand[]) {
    if (this.said || !this.crew) return; let t = this.hand; const { showing: s } = this;
    if (t && Math.abs(time - this.handAt) > 0.6) t = this.hand = undefined; if (!t) { const k = s && this.near(s, this.at); if (!s || !k) return; t = this.hand = this.take('hand', s.detail, 0, this.origin(s, k)); t.sheets = s.sheets; } if (t.due > 5) return; this.handAt = time;
    const sim = clothOf(l, q.step.id); if (!sim) return; const scene = clothAt(l, sim, time, t.sheets, true); delete scene.bodies; scene.hands = [...(scene.hands ?? []), ...hands]; const all = dt * 60, n = Math.max(1, Math.ceil(all / 1.3)), i = t.next++, first = i === 0, steps = Array.from({ length: n }, (_, k): Step => ({ i, scene: first ? scene : bare(scene), time, pace: all / n, keep: k === n - 1 })); t.due++;
    this.crew.send({ lane: 'hand', turn: t.turn, anew: first ? steps[0] : undefined, from: first ? t.from : undefined, steps });
  }
  private handAt = 0;
  /** Nobody pulls any more. */
  rest() { this.hand = undefined; }

  /** The cloth as it is seen, between the two moments that are kept around it. */
  now(): Now | undefined {
    const h = this.hand?.kept[0]; if (h) return this.between(h); const t = this.showing; if (!t) return undefined; const a = this.near(t, this.at); if (!a) { const k = t.kept.find((x) => x); return k && this.between(k); } /* Cloth that has fallen for a while before the film starts goes through things at first, and nobody should see that. */ if (!t.first && a.i < Math.min(this.pre, 24) - 1) return undefined; const b = t.kept[t.kept.indexOf(a, Math.max(0, Math.floor((this.at - t.base) / 2))) + 1]; return b && a.i < this.at && b.i > this.at && b.net === a.net ? this.between(a, b, (this.at - a.i) / (b.i - a.i)) : this.between(a);
  }
  private between(a: Kept, b?: Kept, k = 0): Now {
    if (this.last?.a === a && this.last.b === b && this.last.k === k) return this.last.now; const n = a.net.n, x = open(a), taut = new Float32Array(n); if (b) { const y = open(b); for (let i = 0; i < n * 4; i++) x[i] += (y[i] - x[i]) * k; } for (let i = 0; i < n; i++) taut[i] = (a.taut[i] + ((b?.taut[i] ?? a.taut[i]) - a.taut[i]) * k) / 255;
    const now = { m: { mesh: a.net, x, taut, sewn: pairsOf(a.sewn) }, time: b ? a.time + (b.time - a.time) * k : a.time }; this.last = { a, b, k, now }; return now;
  }
  /** Says how far it is, for the player. */
  private tell() {
    const t = this.full, s = this.showing; if (this.said) { clothNews.set(this, { text: this.said, at: Infinity }); return; } const last = Math.min(this.end, this.at + AHEAD), first = t?.first ?? 0, share = t && last > first ? Math.max(0, Math.min(1, (t.done - first + 1) / (last - first + 1))) : 1, late = !s || (s.done < this.at && s.done < this.end), best = this.quick && this.quick.done > (t?.done ?? -1) ? this.quick : t, part = late && best ? Math.max(0, Math.min(1, (best.done - best.first + 1) / Math.max(1, last - best.first + 1))) : share, much = `${Math.floor(part * 100)}%`, here = this.crew?.why ? '. This browser does it in the page itself, which is slower' : '';
    if (share >= 1 || (t && !late && s === t && t.ms < KEEPS_UP)) clothNews.delete(this); else clothNews.set(this, { text: late ? `Working out the cloth, ${much}${here}` : s !== t ? `${this.q?.every && this.playing ? 'Draft' : 'Quick cloth'} for now, the fine one is at ${much}${here}` : `Working ahead, ${much}${here}`, at: performance.now() });
  }
  drop() { this.crew?.drop(); this.crew = undefined; this.full = this.quick = this.hand = this.old = this.showing = undefined; this.key = ''; this.person = false; clothNews.delete(this); if (this.stuck) cancelAnimationFrame(this.stuck); this.stuck = 0; }
}
/** Without the pictures that sheets are cut from. They are only needed at the start. */
const bare = (s: Step['scene']): Step['scene'] => ({ ...s, pieces: s.pieces.map((p) => (p.piece.mask ? { ...p, piece: { ...p.piece, mask: undefined } } : p)) });
const open = (k: Kept) => { const n = k.net.n, x = new Float32Array(n * 4), z = k.size / 65535; for (let i = 0; i < n; i++) for (let a = 0; a < 3; a++) x[i * 4 + a] = k.low[a] + k.q[i * 3 + a] * z; return x; };
