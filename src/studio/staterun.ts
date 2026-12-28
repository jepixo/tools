import { valueAt } from '../tools/media/keys';
import { within, type Thing } from '../tools/media/links';
import { docBook, enliven, type Live } from './book';
import { startOf } from './clips';
import { begin, endsAt, held, passed, shift, shut, ticket, type Mix, type Ticket } from './cliprun';
import type { Clip, Doc, Field, Page, Tap } from './model';
import { Run, withRun, type Stood } from './present';
import { value } from './sheet/formula';
import { actsOf, clipsIn, firstIn, firstOf, framesOf, graphsOn, isBox, partsOf, pieceOf, takesOver, type Act, type Arrow, type Frame, type Part, type Piece, type Random, type Repeat, type Router, type Rule, type SetTo, type Split, type State, type States, type Trigger, type When } from './states';

/* Runs the state graphs while pages are shown. One `Deck` lasts for the whole showing: it keeps the variables, and what has happened
   so far. Each graph on the page that is up has a `Walker`, which knows where in it one is. Everything goes by the time it is asked
   for, and what happened between two pictures is worked through in its order. */

/** What the viewer does, or what happens to a page. */
export type Happens = { is: 'tap'; of: string; n: number } | { is: 'hold' | 'down' | 'up' | 'out'; of: string } | { is: 'over'; of: string; touch?: boolean } | { is: 'key'; key: string } | { is: 'next' | 'back' | 'arrive' } | { is: 'leave'; of?: string };
/** Something only the one who shows the pages can do. `out` leaves the page: to another one, or to the next. */
export type Order = { tap: Tap } | { rest: () => void } | Out;
export interface Out { out: true; to?: string; /** Nothing on the page is asked any more. */ sure?: boolean; /** The graph of the page has let go already. */ exit?: boolean }
export type Came = 'start' | 'next' | 'back' | 'link' | 'jump';

/* ---------- what has happened ---------- */
/** One time that a clip played, or that a state was the one. */
interface Rec { visit: number; t?: Ticket; began?: number; over?: number; kids?: Ticket[]; /** The page was left before this was over. */ cut?: number }
const PAGE = 'page', STEP = 1 / 60;
const lasting = (l: Ticket[]) => l.filter((t) => !t.clip.loop);
const lastEnd = (l: Ticket[]) => lasting(l).reduce((m, t) => Math.max(m, endsAt(t)), -Infinity);
const beganAt = (r: Rec) => (r.t ? r.t.began : r.began);
const endOf = (r: Rec) => (r.t ? endsAt(r.t) : r.over ?? (r.kids && lasting(r.kids).length ? lastEnd(r.kids) : Infinity));

/** A number on its way to another. */
interface Count { name: string; from: number; to: number; set: SetTo; t: Ticket }
/** A part of a split clip that begins later. */
interface Later { at: number; /** Seconds that were left when it was paused. */ left?: number; clip: Clip; id: string; over: boolean; mix?: Mix; t: Ticket; speed: number }
interface Path { land?: Piece; kids: Ticket[]; into?: string; past: Piece[]; anew: string[]; mix?: Mix; over: boolean; viewer: boolean; by?: string }
interface Stand { at: { of: string; cur?: string }[]; run: Stood }

export class Walker {
  cur?: Piece; phase: 'in' | 'there' | 'out' = 'there'; entered = 0; since = 0; kids: Ticket[] = []; ended = 0; path?: Path; /** What repeats while one is here. */ loops: string[] = []; rec?: Rec; stuck = false;
  frames = new Map<string, { rec: Rec; at: number; round: number }>(); marks = new Map<string, number>(); armed = new Set<string>(); ready = new Set<string>(); done = new Set<string>(); turns = new Map<string, number>(); waits: { a: Arrow; at: number; viewer: boolean; by?: string }[] = [];
  constructor(readonly g: States, /** The page or layer it belongs to. */ readonly of: string, readonly node?: string) {}
  /** The arrows that could be taken from here, the topmost first. */
  arrows(): Arrow[] { const on = new Set([this.cur?.id, ...this.frames.keys()]); return this.g.arrows.filter((a) => { if (a.off) return false; if (on.has(a.from)) return true; const p = pieceOf(this.g, a.from); return p?.kind === 'any' && (!p.in || this.frames.has(p.in)); }); }
  /** Since when one is at the place an arrow starts from. */
  from(a: Arrow): number { if (a.from === this.cur?.id) return this.entered; const f = this.frames.get(a.from) ?? this.frames.get(pieceOf(this.g, a.from)?.in ?? ''); return f?.at ?? this.since; }
}

export class Deck {
  run!: Run; page!: Page; walkers: Walker[] = []; /** The document as it is right now, with the values the showing gave it. The file is never touched. */ doc: Doc;
  /** What has to be done from outside, in this order. */ orders: Order[] = []; /** The picture is another one than before. */ changed = true; /** Where nothing would ever have come to rest. */ circle: string[] = []; /** The arrow taken last in each graph. */ taken = new Map<string, string>();
  private vals = new Map<string, string>(); private counts: Count[] = []; private later: Later[] = []; private whole: Ticket[] = []; private log = new Map<string, Rec[]>(); private visit = 0; private last = 0; private rolled = new Map<string, string[]>(); private marks = new Map<string, { clip: string; t: number }>(); private here = new Set<string>(); private ways = new Map<string, { next: number; back: number; link: number }>();
  private past: Stand[] = []; private steps = 0; private stepsAt = NaN; private leaving: { order: Out; on: Set<Walker> } | null = null; private from = ''; private taps: { l: string[]; n: number; at: number; old: (id: string) => boolean; rest: () => void } | null = null; readonly live: Live = { next: 0, back: 0, link: 0, from: '', came: 'start', state: '', visits: new Map(), taps: new Map(), page: '' };
  constructor(readonly given: Doc, private rnd: () => number = Math.random) {
    const used = new Set<string>(); for (const p of given.pages) { for (const { g } of graphsOn(p)) { for (const a of actsOf(g)) if (a.do === 'set') used.add(a.name); for (const q of g.pieces) if (q.kind === 'set') used.add(q.field); else if (q.kind === 'router') q.rows?.forEach((r) => { if (r.what === 'variable' && r.name) used.add(r.name); }); } p.time?.marks?.forEach((m) => this.marks.set(m.id, { clip: p.arrive ?? `${p.id}~`, t: m.t })); }
    given.clips?.forEach((c) => c.marks?.forEach((m) => this.marks.set(m.id, { clip: c.id, t: m.t }))); for (const f of given.fields) if (f.type === 'number' && !f.value && used.has(f.name)) this.vals.set(f.name, '0'); this.doc = given; this.remake();
  }

  /* ---------- values ---------- */
  private remake() { const l: Field[] = this.given.fields.map((f) => { const v = this.vals.get(f.name); return v === undefined || v === f.value ? f : { ...f, value: v }; }); for (const [name, v] of this.vals) if (!l.some((f) => f.name === name)) l.push({ name, type: v !== '' && Number.isFinite(+v) ? 'number' : 'text', value: v }); this.doc = enliven({ ...this.given, fields: l }, { ...this.live }); this.changed = true; }
  /** Works something out as things stand, for one graph. */
  private ask<T>(w: Walker | undefined, now: number, f: () => T): T {
    const b = docBook(this.doc, this.run.time(now)), state: Thing = { id: '~state', name: 'state', kind: 'show', main: 'it', props: () => [{ id: 'it', name: 'it' }], read: () => w?.cur?.name ?? '' }; return withRun(this.run, now, () => within(w ? { ...b, time: now - w.entered, also: (n) => (n.toLowerCase() === 'state' ? state : b.also?.(n)) } : b, f, this.page.id));
  }
  private works(w: Walker | undefined, src: string, now: number): string | number | boolean { try { return this.ask(w, now, () => value(src, this.doc.fields)); } catch { return ''; } }
  private true(w: Walker, src: string, now: number) { const v = this.works(w, src.startsWith('=') ? src : `=${src}`, now); return typeof v === 'string' ? !!v && !v.startsWith('#') && !/^(no|false|0)$/i.test(v) : !!v; }
  /** What a variable is worth right now. */
  read(name: string): string | number | boolean { const f = this.doc.fields.find((x) => x.name === name); if (!f) return ''; const v = this.works(undefined, f.value, this.last); return f.type === 'number' && typeof v === 'string' && v.trim() !== '' && Number.isFinite(+v) ? +v : v; }
  private set(s: SetTo, now: number, w?: Walker): Ticket | null {
    const v = this.works(w, s.to, now), num = (x: unknown) => (typeof x === 'number' ? x : typeof x === 'string' && x.trim() !== '' ? +x : NaN), was = num(this.read(s.name) || 0), to = num(v); this.counts = this.counts.filter((c) => { if (c.name !== s.name) return true; shut(c.t, now); return false; });
    if (s.long && s.long > 0 && Number.isFinite(was) && Number.isFinite(to)) { const t = begin(ticket(`set ${s.name}`, { len: s.long, fps: 24 }, now), now); this.counts.push({ name: s.name, from: was, to, set: s, t }); this.changed = true; return t; }
    this.put(s.name, v); return null;
  }
  private put(name: string, v: string | number | boolean) { const s = typeof v === 'boolean' ? (v ? 'yes' : '') : typeof v === 'number' ? String(+v.toPrecision(12)) : v; if (this.vals.get(name) === s) return; this.vals.set(name, s); this.remake(); }
  private counting(now: number) { for (const c of this.counts) { const q = Math.max(0, Math.min(1, (now - c.t.began!) / c.set.long!)), { into, ...e } = c.set.ease ?? { into: undefined }, v = q >= 1 ? c.to : valueAt([{ t: 0, v: c.from, how: 'smooth', ...e }, { t: 1, v: c.to, ...(into && { into }) }], q, { min: -1e15, max: 1e15 }), whole = c.set.whole ?? (Number.isInteger(c.from) && Number.isInteger(c.to)); this.put(c.name, whole && q < 1 ? Math.round(v) : v); if (q >= 1) shut(c.t, Math.min(now, endsAt(c.t))); } this.counts = this.counts.filter((c) => c.t.over === undefined); }

  /* ---------- moments ---------- */
  private note(id: string, r: Omit<Rec, 'visit'>): Rec { const l = this.log.get(id) ?? [], x = { ...r, visit: this.visit }; l.push(x); if (l.length > 400) l.splice(0, 100); this.log.set(id, l); return x; }
  /** How often a moment has come by now, when last, and when it will come next as far as anybody knows. */
  private when(w: When, now: number): { n: number; last: number; next: number } {
    const s = w.s ?? 0, m = this.marks.get(w.of), l = this.log.get(m?.clip ?? w.of) ?? [], out = { n: 0, last: -Infinity, next: Infinity }, hit = (t: number | undefined, q: number, cut: number) => { if (t === undefined || t > cut) return; if (t <= q + 1e-9) { out.n++; out.last = Math.max(out.last, t); } else out.next = Math.min(out.next, t); };
    for (const r of l) {
      if (r.visit !== this.visit && this.here.has(w.of)) continue; const cut = r.cut ?? Infinity, q = Math.min(now - s, cut), pass = (t: Ticket, x: number) => { const p = passed(t, x, q + 1e-9); out.n += p.n; out.last = Math.max(out.last, p.last); if (p.next <= cut) out.next = Math.min(out.next, p.next); };
      if (m) { if (r.t) pass(r.t, m.t); } else if (w.part !== undefined) { const t = r.t ?? lasting(r.kids ?? []).reduce<Ticket | undefined>((a, b) => (!a || endsAt(b) > endsAt(a) ? b : a), undefined); if (t) { const a = startOf(t.clip), u = (Math.max(0, Math.min(100, w.part)) / 100) * (t.clip.len - a); pass(t, t.rate < 0 ? t.clip.len - u : a + u); } }
      else if (w.is === 'begins') hit(beganAt(r), q, cut); else if (w.is === 'first') { if (r.kids?.length) { const e = Math.min(...r.kids.map(endsAt)); if (e < Infinity) hit(e, q, cut); } } else { const e = endOf(r); if (e < Infinity) hit(e, q, cut); }
    } return { n: out.n, last: out.last + s, next: out.next + s };
  }
  private open(a: Arrow, now: number) { let from = -Infinity; if (a.after) { const o = this.when(a.after, now); if (!o.n) return false; from = o.last; } if (a.before) { const o = this.when(a.before, now); if (o.n && (!a.after || o.last >= from - 1e-9)) return false; } return true; }

  /* ---------- a page ---------- */
  /** A page comes up. `at` is when it begins, which may be a little later. */
  arrive(p: Page, at: number, came: Came = 'start', ended: boolean | number = false, left = at) {
    if (this.page) this.leave(left); const was = this.page?.id ?? ''; this.visit++; this.last = at; this.page = p; this.from = was; this.past = []; this.leaving = null; this.taps = null; this.orders = []; this.taken.clear(); this.circle = [];
    const all = graphsOn(p), mine = new Set(all.flatMap((x) => clipsIn(x.g))), own = p.arrive ?? `${p.id}~`, held0 = all.some(({ g }) => g.pieces.some((q) => q.kind === 'state' && q.step === 0)) || mine.has(own); this.run = new Run(p, at, all.some((x) => !x.node) ? false : ended, this.given, held0); this.page = this.run.page;
    this.here = new Set([own, ...mine]); for (const { g } of all) for (const q of g.pieces) { this.here.add(q.id); if (q.kind === 'split') partsOf(q.parts).forEach((x) => this.here.add(x.id)); } for (const [id, m] of this.marks) if (this.here.has(m.clip)) this.here.add(id);
    const by = this.ways.get(p.id) ?? { next: 0, back: 0, link: 0 }; if (came === 'next' || came === 'back' || came === 'link') by[came]++; this.ways.set(p.id, by); this.live.visits.set(p.id, (this.live.visits.get(p.id) ?? 0) + 1); Object.assign(this.live, by, { from: this.given.pages.find((x) => x.id === was)?.name ?? '', came, page: p.id }); this.remake(); if (this.run.own?.began !== undefined) this.note(own, { t: this.run.own });
    this.walkers = all.map((x) => new Walker(x.g, x.of, x.node?.id)); for (const w of this.walkers) this.set1(w, at); this.fire({ is: 'arrive' }, at); this.settle(at);
  }
  private set1(w: Walker, at: number) {
    w.since = w.entered = at; const path = this.route(false, false); this.arm(w, at, (a) => pieceOf(w.g, a.from)?.kind === 'any'); const entry = w.node ? undefined : w.g.pieces.find((q) => q.kind === 'entry');
    if (entry) { const l = w.g.arrows.filter((a) => a.from === entry.id && !a.off), key = this.from || 'start', a = l.find((x) => x.out === key) ?? l.find((x) => x.out === 'else') ?? l.find((x) => !x.out); if (a) { this.act(w, a.do, at, path); this.walk(w, a, at, path); } } else { const f = firstOf(w.g); if (f) this.walk(w, { id: '', from: '', to: f.id }, at, path); } if (path.land) this.enter(w, path, at);
  }
  /** The page is gone. What was still going on has not ended. */
  private leave(now: number) { for (const l of this.log.values()) for (const r of l) if (r.visit === this.visit && !(endOf(r) <= now)) r.cut ??= now; this.later = []; this.whole = []; for (const c of this.counts) this.put(c.name, c.to); this.counts = []; }
  /** Whether the page may be left now. If something still wants to happen first, the order comes again when that is done. */
  release(order: Out, now: number): boolean {
    if (order.sure || this.leaving) return true; const on = new Set<Walker>(); for (const w of this.walkers) { if (order.exit && !w.node) continue; w.stuck = false; if (this.offer(w, { is: 'leave', of: order.to }, now)) on.add(w); } if (!on.size) return true; this.leaving = { order: { ...order, sure: true }, on }; this.settle(now); return false;
  }

  /* ---------- time ---------- */
  private due(): number {
    let t = Math.min(this.run.clips.due, this.run.own ? endsAt(this.run.own) : Infinity, this.taps?.at ?? Infinity); const put = (x: number) => { if (x > this.last + 1e-9 && x < t) t = x; }; if (t <= this.last + 1e-9) t = Infinity; for (const x of this.whole) put(endsAt(x)); for (const x of this.later) put(x.at); for (const c of this.counts) put(endsAt(c.t));
    for (const w of this.walkers) { if (w.stuck) continue; for (const x of w.waits) put(x.at); for (const k of lasting(w.kids)) put(endsAt(k)); for (const a of w.arrows()) { a.on?.forEach((o) => { if (o.is === 'after') put(w.from(a) + o.s); else if (o.is === 'when') put(this.when(o.at, this.last).next); }); if (!a.on?.length) { if (a.after) put(this.when(a.after, this.last).next); if (a.before) put(this.when(a.before, this.last).next); if ((a.wait ?? 0) < 0 && a.from === w.cur?.id && w.phase === 'in') put(lastEnd(w.kids) + a.wait!); } } } return t;
  }
  private watched() { return this.counts.length > 0 || this.walkers.some((w) => !w.stuck && w.arrows().some((a) => a.if && !a.on?.length)); }
  /** Works through everything that has happened by now. */
  tick(now: number) {
    if (now < this.last) return; const step = Math.max(STEP, (now - this.last) / 400), fine = this.watched();
    for (let i = 0; i < 3000; i++) { const t = Math.min(this.due(), fine || this.counts.length ? this.last + step : Infinity); if (t >= now) break; this.pass(t); } this.pass(now);
  }
  private pass(now: number) {
    if (now < this.last) return; this.last = now; this.run.tick(now); for (const l of this.later.filter((x) => x.at <= now)) { this.later = this.later.filter((x) => x !== l); this.begins(l, now); } for (const t of this.whole) if (endsAt(t) <= now) shut(t, endsAt(t)); this.whole = this.whole.filter((t) => t.over === undefined); this.counting(now);
    const p = this.taps; if (p && p.at <= now) { this.taps = null; this.tapped(p.l, p.n, now, p.old, p.rest); } this.settle(now);
  }
  private settle(now: number) {
    if (now < this.last) return; for (let i = 0; i < 1000; i++) if (!this.walkers.some((w) => !w.stuck && this.advance(w, now))) break; const l = this.leaving; if (l && [...l.on].every((w) => w.stuck || (w.phase === 'there' && !w.path && !w.waits.length))) { this.leaving = null; this.orders.push(l.order); }
  }
  /** Whether anything moves that is not over yet. */
  moving(now: number) { return this.run.moving(now) || this.counts.length > 0; }
  busy(now: number) { return this.run.runsOn(now) || this.counts.length > 0 || this.later.length > 0 || this.whole.some((t) => !held(t)); }
  /** What only waits for a moment in time, without anything to be seen. */
  get waiting() { return this.walkers.some((w) => w.waits.length > 0) || !!this.taps || !!this.leaving || this.due() < Infinity || this.watched(); }

  /* ---------- where one is ---------- */
  private arm(w: Walker, now: number, which: (a: Arrow) => boolean) { for (const a of w.g.arrows) if (which(a)) { w.armed.add(a.id); w.ready.delete(a.id); a.on?.forEach((o, i) => { w.marks.set(`${a.id}/${i}`, o.is === 'when' ? this.when(o.at, now).n : 0); }); } }
  /** Everything a graph does by itself. True if something happened. */
  private advance(w: Walker, now: number): boolean {
    if (w.phase === 'in' && lastEnd(w.kids) <= now + 1e-9) { w.phase = 'there'; w.ended = Math.max(w.entered, lastEnd(w.kids)); if (w.rec) w.rec.over = w.ended; const c = w.cur; if (c?.kind === 'state' && c.during?.length) { const was = w.loops, l = c.during.filter((a) => !(a.do === 'clip' && was.includes(a.to ?? '') && this.run.clips.playing(a.to ?? ''))); w.loops = c.during.flatMap((a) => (a.do === 'clip' && a.to ? [a.to] : [])); this.act(w, l, now, { over: false, by: w.node, viewer: false }, c.speed); } return true; }
    if (w.phase === 'out') { if (lastEnd(w.kids) <= now + 1e-9) { this.enter(w, w.path!, now); return true; } } else if (w.phase === 'there' && w.path) { const p = w.path; w.path = undefined; this.go(w, p, now); return true; }
    const wait = w.waits.find((x) => x.at <= now + 1e-9); if (wait) { w.waits = w.waits.filter((x) => x !== wait); this.take(w, wait.a, now, wait.viewer, wait.by, true); return true; }
    const l = w.arrows(), hits: Arrow[] = [];
    for (const a of l) a.on?.forEach((o, i) => { const k = `${a.id}/${i}`; if (o.is === 'after') { if (!w.marks.get(k) && w.from(a) + o.s <= now + 1e-9) { w.marks.set(k, 1); hits.push(a); } } else if (o.is === 'when') { const n = this.when(o.at, now).n; if (n > (w.marks.get(k) ?? 0)) { w.marks.set(k, n); hits.push(a); } } });
    const h = hits.filter((a) => this.fits(w, a, now)); if (h.length) { this.take(w, this.turn(w, h, 'time'), now, false); return true; }
    for (const a of l) if (!a.on?.length) { const v = this.open(a, now) && (!a.if || this.true(w, a.if, now)); if (!v) w.armed.add(a.id); else if (w.armed.has(a.id)) { w.armed.delete(a.id); w.ready.add(a.id); } }
    const box = (a: Arrow) => a.from !== w.cur?.id, yes = (a: Arrow) => !a.on?.length && w.ready.has(a.id) && !(a.often === 'once' && w.done.has(a.id)) && !(w.phase === 'out' && !takesOver(a)), end = w.phase === 'in' ? lastEnd(w.kids) : w.ended;
    const now1 = l.find((a) => yes(a) && (box(a) ? !!(a.if || a.after) : a.busy === 'over' || (w.phase === 'in' && (a.wait ?? 0) < 0 && end + a.wait! <= now + 1e-9))); if (now1) { w.ready.delete(now1.id); this.later1(w, now1, now, now1.busy !== 'over'); return true; } if (w.phase !== 'there' || !w.cur) return false;
    const on = (from: string) => l.filter((a) => a.from === from), mine = on(w.cur.id), a = mine.find(yes); if (w.waits.some((x) => x.a.from === w.cur!.id)) return false; if (a) { w.ready.delete(a.id); this.later1(w, a, now); return true; } if (mine.some((x) => x.to)) return false;
    /* Nothing leads on from here: the frame around it has ended. */
    for (const f of framesOf(w.g, w.cur.id)) {
      const x = w.frames.get(f.id); if (!x) return false; if (w.waits.some((q) => q.a.from === f.id)) return false;
      if (f.kind === 'repeat' && x.rec.over === undefined) { const times = f.times ?? (f.until ? Infinity : 1); x.round++; if (x.round < times && !(f.until && this.true(w, f.until, now))) { const p = this.route(false, false), first = firstIn(w.g, f); if (first) this.walk(w, { id: '', from: f.id, to: first.id }, now, p); if (w.stuck) return false; if (p.land) { this.go(w, p, now); return true; } } }
      if (x.rec.over === undefined) { x.rec.over = now; return true; } const o = on(f.id), b = o.find((q) => yes(q) && !q.if && !q.after); if (b) { w.ready.delete(b.id); this.later1(w, b, now); return true; } if (o.some((q) => q.to)) return false;
    } return false;
  }
  private later1(w: Walker, a: Arrow, now: number, early = false) { if ((a.wait ?? 0) > 0) w.waits.push({ a, at: now + a.wait!, viewer: false }); else this.take(w, a, now, false, undefined, true, early && (a.wait ?? 0) < 0); }

  /* ---------- taking an arrow ---------- */
  private route(over: boolean, viewer: boolean, by?: string): Path { return { kids: [], past: [], anew: [], over, viewer, by }; }
  private safe(w: Walker, id: string, now: number) { if (now !== this.stepsAt) { this.stepsAt = now; this.steps = 0; } if (!this.steps) this.lately = []; if (this.steps >= 60) this.lately.push(id); if (++this.steps <= 100) return true; w.stuck = true; this.circle = [...new Set([...this.circle, ...this.lately])]; return false; }
  /** Where one went last in the same moment: a circle goes round here often enough to be seen whole. */ private lately: string[] = [];
  private skips(w: Walker, a: Arrow) { const p = pieceOf(w.g, a.to); return !!a.do?.some((x) => x.do === 'skip') || (p?.kind === 'do' && p.acts.some((x) => x.do === 'skip')); }
  private fits(w: Walker, a: Arrow, now: number, ev?: Happens): boolean {
    if (w.stuck || (a.often === 'once' && w.done.has(a.id)) || (w.phase === 'out' && !takesOver(a) && !!a.to)) return false; if (a.busy === 'ignore' && (w.phase !== 'there' || !!a.do?.some((x) => x.do === 'clip' && !!this.run.clips.playing(x.to ?? '')))) return false;
    if (ev && (ev.is === 'next' || (ev.is === 'tap' && ev.of === PAGE)) && this.skips(w, a) && !this.busy(now)) return false; return this.open(a, now) && (!a.if || this.true(w, a.if, now));
  }
  private turn(w: Walker, l: Arrow[], key: string): Arrow { if (l[0].often !== 'turns') return l[0]; const same = l.filter((a) => a.often === 'turns'), k = `${key} ${same[0].from}`, i = w.turns.get(k) ?? 0; w.turns.set(k, i + 1); return same[i % same.length]; }
  private hears(w: Walker, t: Trigger, ev: Happens): boolean {
    if (t.is !== ev.is) return false; const me = w.node ?? PAGE; if (t.is === 'tap' && ev.is === 'tap') return (t.of ?? me) === ev.of && (t.n ?? 1) === ev.n; if (t.is === 'over' && ev.is === 'over') return (t.of ?? me) === ev.of && !(t.strict && ev.touch); if (t.is === 'key' && ev.is === 'key') return t.key.toLowerCase() === ev.key.toLowerCase(); if (t.is === 'leave' && ev.is === 'leave') return !t.of || t.of === ev.of; if ((t.is === 'hold' || t.is === 'down' || t.is === 'up' || t.is === 'out') && 'of' in ev) return (t.of ?? me) === ev.of; return true;
  }
  private wants(w: Walker, ev: Happens, now: number) { return w.arrows().filter((a) => a.on?.some((t) => this.hears(w, t, ev)) && this.fits(w, a, now, ev)); }
  private offer(w: Walker, ev: Happens, now: number): Arrow | null { const l = this.wants(w, ev, now); if (!l.length) return null; const a = this.turn(w, l, JSON.stringify(ev)), viewer = ev.is !== 'arrive' && ev.is !== 'leave', by = 'of' in ev && ev.is !== 'leave' && ev.of !== PAGE ? ev.of : undefined; if ((a.wait ?? 0) > 0) { w.waits = [...w.waits.filter((x) => x.a !== a), { a, at: now + a.wait!, viewer, by }]; } else this.take(w, a, now, viewer, by); return a; }
  /** Something happens. Every graph may answer with one arrow. */
  private fire(ev: Happens, now: number): Arrow[] { const out: Arrow[] = []; for (const w of this.walkers) { const a = this.offer(w, ev, now); if (!a) continue; out.push(a); if (ev.is === 'next' && this.skips(w, a)) break; } return out; }
  private take(w: Walker, a: Arrow, now: number, viewer: boolean, by?: string, _asked = false, early = false) {
    if (!this.safe(w, a.id, now)) return; this.changed = true; w.done.add(a.id); this.taken.set(w.of, a.id); const path = this.route(takesOver(a) || early, viewer, by ?? w.node); this.act(w, a.do, now, path); if (!a.to) return; this.walk(w, a, now, path); if (path.land && !w.stuck) this.go(w, path, now);
  }
  /** Follows an arrow through everything that takes no time, up to the place where one stays. */
  private walk(w: Walker, first: Arrow, now: number, path: Path) {
    const g = w.g, forks: { p: Piece; not: string }[] = []; let a: Arrow | undefined = first;
    while (a) {
      if (a.long && !path.mix) path.mix = { long: a.long, ease: a.ease }; let p = pieceOf(g, a.to); while (isBox(p)) { path.anew.push(p.id); p = firstIn(g, p); if (path.anew.length > 100) return; } if (!p || !this.safe(w, p.id, now)) return; const me = p.id; let out: string | undefined, stay = false;
      if (p.kind === 'any' || p.kind === 'entry') return; if (p.kind === 'exit') { path.land = p; path.into = a.into; break; } if (p.kind === 'state' || p.kind === 'split') { path.land = p; break; }
      if (p.kind === 'router') { const yes = this.goes(w, p, now); out = yes ? 'true' : 'false'; forks.push({ p, not: yes ? 'false' : 'true' }); } else if (p.kind === 'random') out = this.roll(p); else if (p.kind === 'do') this.act(w, p.acts, now, path); else if (p.kind === 'set') { const t = this.set({ ...p, name: p.field }, now, w); if (t) { path.kids = [t]; stay = true; } }
      const l: Arrow[] = g.arrows.filter((x) => x.from === me && !x.off && (out === undefined || x.out === out)); if (stay) { if (!l.length) { path.kids = []; return; } path.land = p; break; } const n = l.find((x) => !x.on?.length && !((x.wait ?? 0) > 0) && this.open(x, now) && (!x.if || this.true(w, x.if, now))); if (!n) { if (l.length) { path.land = p; break; } return; } this.act(w, n.do, now, path); a = n;
    }
    for (const f of forks) if (path.land) for (const s of this.straight(g, f.p.id, f.not, path.land.id)) if (!path.past.includes(s)) path.past.push(s);
  }
  /** What lies between the way that was not taken and the place where one lands, if it leads straight there. */
  private straight(g: States, from: string, out: string, to: string): Piece[] {
    const go = (id: string, sock: string | undefined, seen: string[]): Piece[] | null => { for (const a of g.arrows) { if (a.from !== id || a.off || a.on?.length || !a.to || (sock && a.out !== sock)) continue; let p = pieceOf(g, a.to); while (isBox(p)) p = firstIn(g, p); if (!p) continue; if (p.id === to) return []; if (seen.includes(p.id) || p.kind === 'random' || p.kind === 'exit') continue; const r = go(p.id, undefined, [...seen, p.id]); if (r) return p.kind === 'state' || p.kind === 'split' ? [p, ...r] : r; } return null; }; return go(from, out, [from]) ?? [];
  }
  private goes(w: Walker, r: Router, now: number): boolean {
    if (r.if) return this.true(w, r.if, now); const l = r.rows ?? []; if (!l.length) return true; const row = (x: Rule) => {
      const v = x.what === 'from' ? this.from : x.what === 'visits' ? this.live.visits.get(this.page.id)! : x.what === 'came' ? this.live.came : x.what === 'time' ? now - this.run.from : x.what === 'state' ? w.cur?.name ?? '' : x.what === 'variable' ? this.read(x.name ?? '') : this.works(w, `=${x.name}`, now), all = [x.to].flat(), num = (y: unknown) => (typeof y === 'number' ? y : typeof y === 'string' && y.trim() !== '' ? +y : NaN), text = (y: unknown) => (typeof y === 'boolean' ? (y ? 'yes' : '') : String(y)).toLowerCase(), alike = (y: string) => { const a = num(v), b = num(y); return Number.isFinite(a) && Number.isFinite(b) ? Math.abs(a - b) < 1e-9 : text(v) === text(y) || (x.what === 'state' && w.cur?.id === y) || (typeof v === 'boolean' && !v && /^(no|false)$/i.test(y)); };
      return x.is === 'more' ? num(v) > num(all[0]) : x.is === 'less' ? num(v) < num(all[0]) : x.is === 'not' ? !all.some(alike) : all.some(alike);
    }; return r.any ? l.some(row) : l.every(row);
  }
  private roll(p: Random): string | undefined {
    const had = this.rolled.get(p.id) ?? []; let l = p.ways.filter((x) => x.w > 0); if (p.fresh === 'again' && l.length > 1) l = l.filter((x) => x.id !== had[had.length - 1]); else if (p.fresh === 'each') { const left = l.filter((x) => !had.includes(x.id)); if (left.length) l = left; else { const end = had[had.length - 1]; had.length = 0; if (l.length > 1) l = l.filter((x) => x.id !== end); } }
    let r = this.rnd() * l.reduce((s, x) => s + x.w, 0); const hit = l.find((x) => (r -= x.w) < 0) ?? l[l.length - 1]; if (hit) this.rolled.set(p.id, [...had, hit.id].slice(-200)); return hit?.id;
  }
  private go(w: Walker, path: Path, now: number) {
    if (w.phase === 'in' && !path.over) { w.path = path; return; } if (w.phase === 'out') { this.enter(w, path, now); return; }
    if (path.viewer && !w.node && path.land?.kind !== 'exit') { this.past.push(this.stand()); if (this.past.length > 200) this.past.shift(); } if (w.phase === 'in' && w.rec) w.rec.over ??= now; const c = w.cur, next = path.land; w.path = path; w.phase = 'out'; w.waits = w.waits.filter((x) => x.a.from !== c?.id); w.kids = c?.kind === 'state' ? this.act(w, c.leave, now, { ...path, mix: undefined }, c.speed) : [];
    const keep = next?.kind === 'state' ? (next.during ?? []).flatMap((a) => (a.do === 'clip' && a.to ? [a.to] : [])) : []; if (next?.kind !== 'exit') for (const id of w.loops) if (!keep.includes(id)) this.run.clips.stop(id, now, path.mix); if (!lasting(w.kids).length) this.enter(w, path, now);
  }
  private enter(w: Walker, path: Path, now: number) {
    const p = path.land!; w.path = undefined; this.changed = true; if (p.kind === 'exit') { w.phase = 'there'; w.kids = []; const l = this.leaving; this.leaving = null; this.orders.push(path.into ? { out: true, to: path.into, exit: true, ...(l && { sure: true }) } : l ? l.order : { out: true, exit: true }); return; }
    for (const s of path.past) this.placed(w, s, now); const boxes = framesOf(w.g, p.id), ids = new Set(boxes.map((f) => f.id)), fresh = new Set<string>([p.id]); for (const [id, f] of w.frames) if (!ids.has(id) || path.anew.includes(id)) { f.rec.over ??= now; w.frames.delete(id); w.waits = w.waits.filter((x) => x.a.from !== id && pieceOf(w.g, x.a.from)?.in !== id); }
    w.cur = p; w.entered = now; for (const f of [...boxes].reverse()) if (!w.frames.has(f.id)) { w.frames.set(f.id, { rec: this.note(f.id, { began: now }), at: now, round: 0 }); fresh.add(f.id); }
    this.arm(w, now, (a) => fresh.has(a.from) || (pieceOf(w.g, a.from)?.kind === 'any' && fresh.has(pieceOf(w.g, a.from)?.in ?? ''))); if (!w.node && this.live.state !== p.name) { this.live.state = p.name; this.remake(); }
    w.phase = 'in'; w.kids = path.kids; const r = (w.rec = this.note(p.id, { began: now, kids: w.kids })); if (p.kind === 'state') r.kids = w.kids = [...(p.step === undefined ? [] : this.step(p.step, now)), ...this.act(w, p.arrive, now, path, p.speed)]; else if (p.kind === 'split') { const l = this.split(p, now, path); w.kids = l.all; r.kids = l.parts; r.t = l.all[0]; } w.ended = now;
  }
  private step(i: number, now: number): Ticket[] { if (i) return [this.run.step(i, now)]; const l = this.run.open(now); if (this.run.own) this.note(this.page.arrive ?? `${this.page.id}~`, { t: this.run.own }); return l; }
  /** Went straight past: it counts as played, and things stand where it would have left them. */
  private placed(w: Walker, p: Piece, now: number) {
    const kids: Ticket[] = [], one = (a: Tap) => { const t = a.to === this.page.arrive && this.run.idle ? (this.run.place(0, now), this.run.own) : this.run.clips.put({ ...a, over: true }, now, w.node, { done: true }); if (t) { kids.push(t); this.note(a.to!, { t }); } };
    if (p.kind === 'split') { one({ do: 'clip', to: p.clip }); for (const k of partsOf(p.parts)) this.note(k.id, { began: now, over: now }); } else if (p.kind === 'state') { if (p.step !== undefined) { this.run.place(p.step, now); if (!p.step && this.run.own) { kids.push(this.run.own); this.note(this.page.arrive ?? `${this.page.id}~`, { t: this.run.own }); } } for (const a of [...(p.arrive ?? []), ...(p.leave ?? [])]) if (a.do === 'clip' && a.to && !this.given.clips?.find((c) => c.id === a.to)?.loop) one(a); } this.note(p.id, { began: now, over: now, kids });
  }

  /* ---------- doing things ---------- */
  /** Asks for a clip, as a click on a layer does as well. */
  play(t: Tap, now: number, by?: string, x: { over?: boolean; mix?: Mix; speed?: number } = {}): Ticket | null {
    if (t.to === this.page.arrive && this.run.idle) { const l = this.run.open(now, (t.rev ? -1 : 1) * (x.speed || 1)); if (this.run.own) this.note(t.to!, { t: this.run.own }); return l[0] ?? null; }
    const k = this.run.clips.put(x.over ? { ...t, over: true } : t, now, by, { mix: x.mix, speed: x.speed }); if (k) { this.changed = true; this.note(t.to!, { t: k }); } return k;
  }
  private act(w: Walker, l: Act[] | undefined, now: number, path: Pick<Path, 'over' | 'mix' | 'by' | 'viewer'>, speed?: number): Ticket[] {
    const out: Ticket[] = []; for (const a of l ?? []) {
      this.changed = true; if (a.do === 'clip') { const t = this.play(a, now, path.by, { over: path.over, mix: path.mix, speed }); if (t) out.push(t); } else if (a.do === 'set') { const t = this.set(a, now, w); if (t) out.push(t); } else if (a.do === 'skip') this.skip(now); else if (a.do === 'pause' || a.do === 'go' || a.do === 'stop' || a.do === 'jump') this.hand(a.do, a.to, now, a.t);
      else if (a.do === 'event') { for (const v of this.walkers) { const b = v.arrows().find((x) => x.id === a.to); if (b && this.fits(v, b, now)) this.take(v, b, now, path.viewer, path.by); } } else this.orders.push({ tap: a as Tap });
    } return out;
  }
  private hand(what: 'pause' | 'go' | 'stop' | 'jump', id: string, now: number, t = 0) {
    this.run.hand(what, id, now, t); for (const w of this.whole) if (w.id.startsWith(`${id}#`)) { if (what === 'stop') shut(w, now); else if (what === 'jump') shift(w, now, held(w) ? 0 : w.rate, Math.max(startOf(w.clip), Math.min(w.clip.len, t))); else if ((what === 'go') === held(w)) shift(w, now, what === 'go' ? w.rate : 0); }
    this.later = this.later.filter((l) => { if (!l.clip.id.startsWith(`${id}/`)) return true; if (what === 'stop') { shut(l.t, now); return false; } if (what === 'pause' && l.left === undefined) { l.left = l.at - now; l.at = Infinity; l.t.plan = undefined; } else if (what === 'go' && l.left !== undefined) { l.at = now + l.left; l.left = undefined; l.t.plan = l.at; } else if (what === 'jump') { const d = Math.max(0, (l.speed < 0 ? t - l.clip.len : startOf(l.clip) - t) / Math.abs(l.speed)); if (l.left !== undefined) l.left = d; else l.t.plan = l.at = now + d; } return true; });
  }
  private begins(l: Later, now: number, done = false) { const t = this.run.clips.put({ do: 'clip', to: l.clip.id, ...(l.over && { over: true }) }, now, undefined, { clip: l.clip, ticket: l.t, mix: l.mix, speed: l.speed, done }); if (!t) { if (l.t.began === undefined) begin(l.t, now); shut(l.t, now); } this.changed = true; }
  /** Plays a clip in parts. Each begins with its own first point, and takes its layers from where they are then. */
  private split(p: Split, now: number, path: Path): { all: Ticket[]; parts: Ticket[] } {
    const c = this.given.clips?.find((x) => x.id === p.clip); if (!c) return { all: [], parts: [] }; const speed = p.speed || 1, over = !!p.over || path.over, whole = begin(ticket(c.id, c, now, speed), now), s = startOf(c); this.note(c.id, { t: whole }); if (!c.loop) this.whole.push(whole);
    const make = (id: string, on: string[]): Ticket | null => {
      const tracks = c.tracks.filter((t) => on.includes(t.id)); if (!tracks.length) return null; const ts = tracks.flatMap((t) => [...Object.values(t.keys).flatMap((k) => k.map((x) => x.t)), ...(t.span ?? [])]), a = Math.max(s, Math.min(c.len - 0.001, ts.length ? Math.min(...ts) : s)), z = Math.max(a + 0.001, Math.min(c.len, ts.length ? Math.max(...ts) : c.len)), clip: Clip = c.loop ? { ...c, id: `${c.id}/${id}`, tracks } : { ...c, id: `${c.id}/${id}`, tracks, start: a, len: z };
      const at = c.loop ? now : now + (speed < 0 ? c.len - z : a - s) / Math.abs(speed), t = ticket(clip.id, clip, now, speed); t.plan = at; const l: Later = { at, clip, id, over, mix: path.mix, t, speed }; if (at <= now + 1e-9) this.begins(l, now); else this.later.push(l); return t;
    }, go = (q: Part): Ticket[] => { const sub = (q.parts ?? []).flatMap(go), inner = partsOf(q.parts ?? []).flatMap((x) => x.on), t = make(q.id, q.on.filter((x) => !inner.includes(x))), all = [...(t ? [t] : []), ...sub]; if (all.length === 1) this.note(q.id, { t: all[0] }); else if (all.length) this.note(q.id, { began: Math.min(...all.map((x) => x.began ?? x.plan ?? now)), kids: all }); return all; };
    const parts = p.parts.map(go), used = partsOf(p.parts).flatMap((x) => x.on), rest = make('rest', c.tracks.map((t) => t.id).filter((t) => !used.includes(t))), ends = parts.flatMap((l) => (l.length ? [l.reduce((a, b) => (endsAt(b) > endsAt(a) ? b : a))] : [])); return { all: [whole, ...parts.flat(), ...(rest ? [rest] : [])], parts: ends };
  }
  /** Brings what runs to its end, as if it had played. What waited for it begins. */
  skip(now: number): boolean {
    if (!this.busy(now)) return false; this.changed = true; const parts = this.later; this.later = []; this.run.skip(now); for (const l of parts) this.begins(l, now, true); for (const t of this.whole) shut(t, now, true); this.whole = []; for (const c of this.counts) { shut(c.t, now, true); this.put(c.name, c.to); } this.counts = []; return true;
  }

  /* ---------- what the viewer does ---------- */
  private wake() { for (const w of this.walkers) w.stuck = false; this.stepsAt = NaN; }
  /** `true` if a graph has answered, and `false` where the page is to go on by itself. */
  next(now: number): boolean {
    this.tick(now); this.wake(); if (this.leaving) { if (this.skip(now)) { this.settle(now); return true; } this.orders.push(this.leaving.order); this.leaving = null; return true; } const hit = this.fire({ is: 'next' }, now).length > 0; this.settle(now); if (hit) return true; const w = this.walkers.find((x) => !x.node); if (!w) return this.run.next(now); if (w.phase !== 'there') return true;
    const i = this.run.at + 1; if (i <= this.run.steps && (i > 1 || !this.run.idle || this.run.at || this.run.own?.began !== undefined || !this.run.own) && !w.g.pieces.some((p) => p.kind === 'state' && p.step === i)) { this.past.push(this.stand()); this.run.step(i, now); this.changed = true; return true; } return false;
  }
  private stand(): Stand { return { at: this.walkers.map((w) => ({ of: w.of, cur: w.cur?.id })), run: this.run.save() }; }
  /** One step back along the way one came. `false` where the page itself is to be left. */
  back(now: number): boolean {
    this.tick(now); this.wake(); if (this.fire({ is: 'back' }, now).length) { this.settle(now); return true; } const s = this.past.pop(); if (!s) return this.walkers.some((w) => !w.node) ? false : this.run.back(); this.changed = true; this.leaving = null; this.later = []; this.whole = []; this.run.restore(s.run, now);
    for (const w of this.walkers) {
      const c = pieceOf(w.g, s.at.find((x) => x.of === w.of)?.cur); w.path = undefined; w.waits = []; w.loops = []; w.phase = 'in'; w.kids = []; w.cur = c; w.entered = w.ended = now; const boxes = framesOf(w.g, c?.id); for (const [id, f] of w.frames) if (!boxes.some((b) => b.id === id)) { f.rec.over ??= now; w.frames.delete(id); } for (const b of boxes) if (!w.frames.has(b.id)) w.frames.set(b.id, { rec: this.note(b.id, { began: now }), at: now, round: 0 });
      if (c) w.rec = this.note(c.id, { began: now, kids: [] }); this.arm(w, now, () => true); for (const a of w.g.arrows) if (a.if || a.after) w.armed.delete(a.id); if (!w.node && c) this.live.state = c.name;
    } this.remake(); this.settle(now); return true;
  }
  key(key: string, now: number): boolean { this.tick(now); this.wake(); const hit = this.fire({ is: 'key', key }, now).length > 0; this.settle(now); return hit; }
  /** Pressed down, held, let go, or the pointer came or went. The innermost layer that has something for it answers. */
  touch(is: 'hold' | 'down' | 'up', l: string[], now: number): boolean { this.tick(now); this.wake(); let hit = false; for (const of of [...l, PAGE]) { const a = this.fire({ is, of }, now); if (!a.length) continue; hit = true; if (!a.every((x) => x.pass)) break; } this.settle(now); return hit; }
  point(now: number, on: string[], off: string[], touch = false): boolean { this.tick(now); this.wake(); let hit = false; for (const of of off) if (this.fire({ is: 'out', of }, now).length) hit = true; for (const of of on) if (this.fire({ is: 'over', of, touch }, now).length) hit = true; this.settle(now); return hit; }
  /** A tap on some layers, from the inside out. `old` is what a layer does without a graph, and `rest` what follows if nobody answers. */
  tap(l: string[], now: number, old: (id: string) => boolean, rest: () => void) {
    this.tick(now); this.wake(); for (const id of l) this.live.taps.set(id, (this.live.taps.get(id) ?? 0) + 1); if (l.length) this.remake(); const n = this.taps && this.taps.l.join() === l.join() ? this.taps.n + 1 : 1; if (this.taps && n === 1) { const p = this.taps; this.taps = null; this.tapped(p.l, p.n, now, p.old, p.rest); }
    if ([...l, PAGE].some((of) => [2, 3].some((k) => k > n && this.walkers.some((w) => this.wants(w, { is: 'tap', of, n: k }, now).length)))) this.taps = { l, n, at: now + 0.25, old, rest }; else { this.taps = null; this.tapped(l, n, now, old, rest); } this.settle(now);
  }
  private tapped(l: string[], n: number, now: number, old: (id: string) => boolean, rest: () => void) {
    for (const k of n > 1 ? [n, 1] : [1]) { for (const of of l) { const a = this.fire({ is: 'tap', of, n: k }, now); if (a.length && !a.every((x) => x.pass)) return; if (k === 1 && old(of) && !a.length) return; } if (this.fire({ is: 'tap', of: PAGE, n: k }, now).length) return; } this.orders.push({ rest });
  }
  /** Whether the page itself has a graph. */
  get ruled() { return this.walkers.some((w) => !w.node); }
  /** Where one is, in all of them. */
  get stands() { return this.walkers.map((w) => w.cur?.id).join(); }
  /** Whether a layer answers to being tapped, right now. */
  listens(of: string, now: number, is: ('tap' | 'hold' | 'down' | 'up' | 'over')[] = ['tap', 'hold', 'down', 'up']) { return this.walkers.some((w) => is.some((k) => (k === 'tap' ? [1, 2, 3] : [1]).some((n) => this.wants(w, k === 'tap' ? { is: k, of, n } : { is: k, of }, now).length))); }
}
export type { Frame, Repeat, State };
