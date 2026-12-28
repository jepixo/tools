import { drawAt } from './at';
import { boardOf, pagesOf } from './boards';
import { arrived, startOf } from './clips';
import { begin, Clips, endsAt, held, lineOf, posAt, shift, shut, ticket, type Rested, type Ticket } from './cliprun';
import { type Way } from './fx';
import { make, mapNodes, walk, type Cue, type Doc, type Node, type Page, type Play, type Show, type Tap } from './model';
import { drawShow, onTimeline, type Acting } from './show';
import { curPage, edit, endGesture, get, redraw, set, setPage } from './store';
import { driven, moment, restless } from './time';

/* ---------- the order of a page ---------- */
/** One movement of one layer, or of one paragraph of it. */
export interface Item { id: string; kind: keyof Show; play: Play; on: Cue; /** The paragraph, where a text comes in parts. */ par?: number }
/** The same with its place inside its step, in seconds. */
export interface Timed extends Item { at: number; end: number }
export interface Step { items: Timed[]; len: number }
/** What a click on a layer, or pointing at it, sets off. */
export interface Tie extends Step { of: string; cue: 'layer' | 'over' }
export interface Plan { /** What runs by itself as the page comes in, then one entry for every click. */ steps: Step[]; ties: Tie[]; /** Whether a layer is there from the start. */ first: Map<string, 'in' | 'out'> }
/** How deep each paragraph of a text lies, and nothing for an empty one. */
export const depths = (n: Node): (number | null)[] => { if (n.type !== 'text') return []; let a = 0; return n.text.split('\n').map((l) => { const b = a + l.length + 1, m = n.marks?.find((q) => q.par && q.a < b && q.b > a); a = b; return l.trim() ? m?.par?.deep ?? 0 : null; }); };
/** All movements of a page in the order they are played, whatever sets them off. */
export function movesOf(p: Page): Item[] {
  const l: { id: string; kind: keyof Show; play: Play; n: Node; i: number }[] = []; let i = 0; walk(p.nodes, (n) => { for (const kind of ['in', 'loop', 'out'] as const) { const play = n.show?.[kind]; if (play && (play.on || (kind === 'in' && !p.time))) l.push({ id: n.id, kind, play, n, i: i++ }); } });
  l.sort((a, b) => (a.play.turn ?? (a.play.on ? 1e6 : -1)) - (b.play.turn ?? (b.play.on ? 1e6 : -1)) || a.i - b.i);
  return l.flatMap(({ id, kind, play, n }): Item[] => {
    const on = play.on ?? 'with'; if (play.apart === undefined || kind === 'loop' || n.type !== 'text') return [{ id, kind, play, on }];
    let some = false; return depths(n).flatMap((d, par): Item[] => { if (d === null) return []; const lead = !some || d < play.apart!; const cue: Cue = !some ? on : !lead ? 'with' : on === 'click' ? 'click' : 'after'; const wait = some && !lead ? undefined : play.wait; some = true; return [{ id, kind, play: { ...play, wait }, on: cue, par }]; });
  });
}
const lasts = (x: Item) => (x.kind === 'loop' ? x.play.long * (x.play.times ?? 1) : x.play.long);
/** Works out the steps of a page. */
export function planOf(p: Page): Plan {
  const steps: Step[] = [{ items: [], len: 0 }], ties: Tie[] = [], first = new Map<string, 'in' | 'out'>(); let now: Step = steps[0], base = 0;
  for (const x of movesOf(p)) {
    if (x.kind !== 'loop' && !first.has(keyOf(x.id, x.par))) first.set(keyOf(x.id, x.par), x.kind);
    if (x.on === 'click') { now = { items: [], len: 0 }; steps.push(now); base = 0; } else if (x.on === 'layer' || x.on === 'over') { const t: Tie = { items: [], len: 0, of: x.play.of ?? x.id, cue: x.on }; ties.push(t); now = t; base = 0; } else if (x.on === 'after') base = now.len;
    const at = base + (x.play.wait ?? 0), end = at + lasts(x); now.items.push({ ...x, at, end }); now.len = Math.max(now.len, end);
  } return { steps, ties, first };
}
const keyOf = (id: string, par?: number) => (par === undefined ? id : `${id}/${par}`);

/* ---------- running it ---------- */
const PAST = -1e9;
interface Going { x: Timed; from: number }
/** How a page stood, so that one can come back to it. */
export interface Stood { at: number; open: boolean; clips: Rested }
/** One page being shown: which movements have been set off, and when. */
export class Run {
  readonly page: Page; readonly clips: Clips; readonly plan: Plan; /** The step that was started last. */ at = 0; readonly parts = new Map<string, number[]>(); private going = new Map<string, Going>(); private round = new Map<string, number>(); private alive: boolean; /** The page's own timeline. */ own?: Ticket; private runs: Ticket[] = [];
  constructor(given: Page, public from: number, /** Everything done already, or everything up to a step. */ ended: boolean | number = false, doc: Doc = get().doc, /** The page's own movements wait until something starts them. */ readonly idle = false) {
    const page = (this.page = arrived(doc, given)), k = page.time; this.clips = new Clips(page, doc, (now) => this.time(now), -Infinity); if (k) { this.own = ticket(page.arrive ?? `${page.id}~`, k, from); if (!idle) { begin(this.own, from); this.clips.until = k.loop ? Infinity : from + k.len - startOf(k); } }
    this.plan = planOf(page); for (const s of [...this.plan.steps, ...this.plan.ties]) for (const x of s.items) if (x.par !== undefined) { const l = this.parts.get(x.id) ?? []; if (!l.includes(x.par)) l.push(x.par); this.parts.set(x.id, l); }
    let alive = !!page.time; walk(page.nodes, (n) => { if (restless(n) || driven(n) || (n.show?.loop && !n.show.loop.on)) alive = true; }); this.alive = alive;
    if (idle) return; if (ended === false) this.start(this.plan.steps[0], from); else this.jump(ended === true ? this.plan.steps.length - 1 : Math.min(ended, this.plan.steps.length - 1));
  }
  private start(s: Step, now: number) { for (const x of s.items) this.going.set(`${keyOf(x.id, x.par)}|${x.kind}`, { x, from: now + x.at }); }
  /** Everything up to a step has been played. */
  private jump(to: number) { this.clips.clear(); this.going.clear(); this.round.clear(); this.at = to; for (let i = 0; i <= to; i++) this.start(this.plan.steps[i], PAST + i * 1e4); }
  /** Brings what still runs to its end. What repeats without end goes on. */
  private settle(now: number) { this.clips.skip(now); for (const g of this.going.values()) if (g.from + lasts(g.x) > now && !(g.x.kind === 'loop' && !g.x.play.times)) g.from = PAST + this.at * 1e4 + g.x.at; else if (g.from > now) g.from = now; }
  /** Starts the page's own timeline, and all that comes with it. */
  open(now: number, rate = 1): Ticket[] { const o = this.own; if (o) { if (o.began !== undefined) { this.clips.forget(); this.own = ticket(this.page.arrive ?? `${this.page.id}~`, o.clip, now); } this.own!.rate = rate; begin(this.own!, now); this.clips.until = endsAt(this.own!); } return [...(o ? [this.own!] : []), this.step(0, now)]; }
  /** Starts one step, whatever came before, and says how long it takes. */
  step(i: number, now: number): Ticket { const s = this.plan.steps[i], t = ticket(`step${i}`, { len: s?.len ?? 0, fps: 24 }, now); begin(t, now); if (!s?.len) shut(t, now); else this.runs.push(t); if (s) { this.at = i; this.start(s, now); } return t; }
  /** Makes a step stand there as already played. */
  place(i: number, now: number) { const s = this.plan.steps[i], o = this.own; if (s) { this.at = Math.max(this.at, i); this.start(s, PAST + i * 1e4); } if (!i && o && o.began === undefined) { begin(o, now); if (o.clip.loop) this.clips.until = Infinity; else { shut(o, now, true); this.clips.until = -Infinity; } } }
  private ownRuns(now: number) { return !!this.own && !this.own.clip.loop && this.own.began !== undefined && !held(this.own) && endsAt(this.own) > now; }
  /** Whether something runs that a press on Next would bring to its end. */
  runsOn(now: number) { if (this.clips.busy(now) || this.ownRuns(now)) return true; for (const g of this.going.values()) if (!(g.x.kind === 'loop' && !g.x.play.times) && now < g.from + lasts(g.x)) return true; return false; }
  /** Brings what runs to its end, and lets what waited for it begin. */
  skip(now: number): boolean {
    if (!this.runsOn(now)) return false; const own = this.ownRuns(now); if (own) shut(this.own!, now, true); this.clips.skip(now, true); if (own) { this.clips.until = -Infinity; this.clips.wake(now); }
    for (const t of this.runs) shut(t, now, true); this.runs = []; for (const g of this.going.values()) if (!(g.x.kind === 'loop' && !g.x.play.times) && g.from + lasts(g.x) > now) g.from = PAST + this.at * 1e4 + g.x.at; else if (g.from > now) g.from = now; return true;
  }
  tick(now: number) { this.clips.tick(now); if (this.own && endsAt(this.own) <= now) shut(this.own, endsAt(this.own)); this.runs = this.runs.filter((t) => { const e = endsAt(t); if (e > now) return true; shut(t, e); return false; }); }
  /** Pauses a clip, lets it go on, halts it or moves it to another place. */
  hand(what: 'pause' | 'go' | 'stop' | 'jump', id: string, now: number, t = 0) {
    this.tick(now); const o = this.own; if (o && o.id.startsWith(`${id}#`) && o.began !== undefined && o.over === undefined) { if (what === 'jump') shift(o, now, held(o) ? 0 : o.rate, Math.max(startOf(o.clip), Math.min(o.clip.len, t))); else if (what === 'go') { if (held(o)) shift(o, now, o.rate); } else if (!held(o)) shift(o, now, 0); if (what === 'stop') o.over = now; this.clips.until = what === 'stop' ? -Infinity : endsAt(o); this.clips.wake(now); }
    if (what === 'jump') this.clips.jump(id, now, t); else this.clips[what](id, now);
  }
  save(): Stood { return { at: this.at, open: this.own?.began !== undefined, clips: this.clips.save() }; }
  restore(s: Stood, now: number) { const open = s.open || !this.own; this.jump(s.at); if (this.idle && !open) { this.going.clear(); } this.runs = []; if (this.idle && this.own) { this.own = ticket(this.page.arrive ?? `${this.page.id}~`, this.own.clip, now); this.clips.until = -Infinity; if (s.open) this.place(0, now); this.at = s.at; } else if (this.own && this.ownRuns(now)) { shut(this.own, now, true); this.clips.until = -Infinity; } this.clips.restore(s.clips); }
  get steps() { return this.plan.steps.length - 1; }
  /** Clips that run are brought to their end first, and those that waited for them begin. Then the next step, or `false` where there is none left. */
  next(now: number): boolean { if (this.clips.skip(now, true)) return true; this.settle(now); if (this.at >= this.steps) return false; this.start(this.plan.steps[++this.at], now); return true; }
  back(): boolean { if (!this.at) return false; this.jump(this.at - 1); return true; }
  /** A click on a layer, or the pointer coming onto it. */
  press(id: string, now: number, cue: 'layer' | 'over' = 'layer'): boolean {
    const l = this.plan.ties.filter((t) => t.of === id && t.cue === cue); if (!l.length) return false; const key = `${cue}${id}`; let k = this.round.get(key) ?? 0; if (cue === 'over' && l.some((t) => t.items.some((x) => { const g = this.going.get(`${keyOf(x.id, x.par)}|${x.kind}`); return g && g.from + lasts(x) > now; }))) return true;
    if (k >= l.length) { k = 0; for (const t of l) for (const x of t.items) this.going.delete(`${keyOf(x.id, x.par)}|${x.kind}`); } this.start(l[k], now); this.round.set(key, k + 1); return true;
  }
  waits(id: string, cue: 'layer' | 'over' = 'layer') { return this.plan.ties.some((t) => t.of === id && t.cue === cue); }
  /** Whether the picture changes by itself. */
  moving(now: number) { if (this.alive || this.clips.moving(now)) return true; for (const g of this.going.values()) if (now <= g.from + (g.x.kind === 'loop' && !g.x.play.times ? Infinity : lasts(g.x)) + 0.05) return true; return false; }
  /** Whether something still runs that has an end. */
  busy(now: number) { if (this.clips.busy(now)) return true; for (const g of this.going.values()) if (!(g.x.kind === 'loop' && !g.x.play.times) && now < g.from + lasts(g.x)) return true; return false; }
  /** Where a layer, or a paragraph of it, stands between being away and being there. */
  private stand(key: string, now: number) { const a = this.going.get(`${key}|in`), b = this.going.get(`${key}|out`), i = a && a.from <= now ? a : undefined, o = b && b.from <= now ? b : undefined, g = i && o ? (o.from >= i.from ? o : i) : i ?? o; if (!g) return { in: 1, out: 1, at: now - this.from, gone: this.plan.first.get(key) === 'in' }; const u = Math.max(0, Math.min(1, (now - g.from) / Math.max(0.001, g.x.play.long))); return g === i ? { in: u, out: 1, at: now - g.from, gone: false } : { in: 1, out: 1 - u, at: now - g.from, gone: u >= 1 }; }
  /** What a layer is doing, told to the painter. */
  cue(n: Node, now: number): Acting | null {
    const s = n.show; if (!s) return null; const show: Show = {}, line = onTimeline(n, this.own ? lineOf(this.own, now) : now - this.from, this.page.time?.len ?? 0), g = this.going.get(`${n.id}|loop`); let at = now - this.from;
    if (s.loop && (!s.loop.on || (g && g.from <= now && (!s.loop.times || now - g.from < s.loop.times * s.loop.long)))) { show.loop = s.loop; if (s.loop.on) at = now - g!.from; }
    const tied = !!(s.in?.on || s.out?.on || (s.in && !this.page.time)), l = this.parts.get(n.id); let r = { in: 1, out: 1, gone: false };
    if (l) { const all = new Map(l.map((k) => [k, this.stand(keyOf(n.id, k), now)])), v = [...all.values()]; if (v.every((x) => x.gone)) return { in: 0, out: 1, at, show, gone: true }; if (v.every((x) => !x.gone && x.in >= 1 && x.out >= 1)) return show.loop ? { in: 1, out: 1, at, show } : null; const full = { in: 1, out: 1, at, gone: false }; return { in: Math.min(...v.map((x) => x.in)), out: Math.min(...v.map((x) => x.out)), at, show: { ...show, ...(s.in && { in: s.in }), ...(s.out && { out: s.out }) }, parts: (k) => all.get(k) ?? full }; }
    if (tied) { const q = this.stand(n.id, now); r = q; if (!show.loop) at = q.at; } else if (line) { r = { ...line, gone: false }; }
    if (r.gone) return { in: 0, out: 1, at, show, gone: true }; if (r.in < 1) show.in = s.in; if (r.out < 1) show.out = s.out; return show.in || show.out || show.loop ? { in: r.in, out: r.out, at, show } : null;
  }
  /** The moment of the page's own timeline. */
  time(now: number) { const k = this.page.time; if (!k || !this.own) return Math.max(0, now - this.from); const t = posAt(this.own, now); return !k.loop && k.back && t >= k.len ? startOf(k) : t; }
  /** A click asks for a clip. */
  clip(t: Tap, now: number, by?: string) { return this.clips.ask(t, now, by); }
}
/** Lets a function draw with the movements of a run, and puts everything back. */
export function withRun<T>(r: Run | null, now: number, f: () => T): T { const was = moment.cues, over = moment.over; moment.cues = r ? (n) => r.cue(n, now) : null; moment.over = r?.clips.moved ? (n) => r.clips.over(n, now) : null; try { return f(); } finally { moment.cues = was; moment.over = over; } }
/** Paints a page as it stands. The canvas is as large as the page is to be. */
export function paintRun(c: HTMLCanvasElement, r: Run, now: number, doc: Doc, ready: () => void) { const g = c.getContext('2d')!, p = r.page; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); if (!p.bg) { g.fillStyle = '#ffffff'; g.fillRect(0, 0, c.width, c.height); } g.setTransform(c.width / p.w, 0, 0, c.height / p.h, 0, 0); withRun(r, now, () => drawAt(g, p, { fields: doc.fields, scale: c.width / p.w, ready }, r.time(now), true, doc)); }

/* ---------- from page to page ---------- */
const SIDES: Record<string, [number, number]> = { left: [-1, 0], right: [1, 0], rise: [0, 1], up: [0, 1], sink: [0, -1], down: [0, -1] };
/** The new page comes in over the old one, `q` from 0 to 1. */
export function paintEnter(c: HTMLCanvasElement, was: HTMLCanvasElement | null, next: HTMLCanvasElement, play: Play, q: number) {
  const g = c.getContext('2d')!, W = c.width, H = c.height; g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.filter = 'none'; g.fillStyle = '#000000'; g.fillRect(0, 0, W, H); const fit = (o: HTMLCanvasElement, x = 0, y = 0) => { const k = Math.min(W / o.width, H / o.height); g.drawImage(o, x + (W - o.width * k) / 2, y + (H - o.height * k) / 2, o.width * k, o.height * k); }; if (was) fit(was);
  const s = SIDES[play.id]; if (s) { const e = (1 - q) ** 3; if (was) { g.fillStyle = '#000000'; g.globalAlpha = 0.25 * (1 - e); g.fillRect(0, 0, W, H); g.globalAlpha = 1; } fit(next, s[0] * W * e, s[1] * H * e); return; }
  const n = make.image({ x: 0, y: 0, w: W, h: H }, ''); g.save(); drawShow(g, n, { scale: 1, extra: [], draw: () => {}, grad: () => g.createLinearGradient(0, 0, 1, 1) } as Way, { in: q, out: 1, at: q * play.long, show: { in: play } }, '', { canvas: next, x: 0, y: 0, w: W, h: H }); g.restore();
}
/** The pages that are shown one after another, beginning with those around the one in hand. */
export function reel(d: Doc, page: string): Page[] { const b = boardOf(d, page), l = pagesOf(d, b?.id).filter((p) => !p.loose), on = l.filter((p) => !p.skip || p.id === page); return on.length ? on : l; }
/** A layer and all that it lies in, from the inside out. */
export const tapsOf = (nodes: Node[], id: string): Node[] => { const go = (l: Node[], up: Node[]): Node[] | null => { for (const n of l) { if (n.id === id) return [n, ...up]; if (n.type === 'group') { const k = go(n.kids, [n, ...up]); if (k) return k; } } return null; }; return go(nodes, []) ?? []; };

/* ---------- trying it while working ---------- */
let raf = 0;
const look = (f: ((n: Node, now: number) => Acting | null) | null, over: (now: number) => boolean) => { cancelAnimationFrame(raf); if (!f) { if (moment.peek) { moment.peek = null; redraw(); } return; } const step = () => { const now = performance.now() / 1000; if (over(now)) { moment.peek = null; redraw(); return; } moment.peek = (n) => f(n, performance.now() / 1000); redraw(); raf = requestAnimationFrame(step); }; step(); };
/** Shows one movement of some layers once, whatever sets it off. */
export function peek(ids: string[], kind: keyof Show) { const from = performance.now() / 1000, s = new Set(ids); let len = 0; walk(curPage().nodes, (n) => { const p = n.show?.[kind]; if (p && s.has(n.id)) len = Math.max(len, kind === 'loop' ? Math.max(2, p.long * Math.min(3, p.times ?? 2)) : p.long + 0.35); }); if (!len) return look(null, () => true); look((n, now) => { const p = s.has(n.id) ? n.show?.[kind] : undefined; if (!p) return null; const at = now - from, q = Math.min(1, at / Math.max(0.001, p.long)); return kind === 'loop' ? { in: 1, out: 1, at, show: { loop: p } } : kind === 'in' ? { in: q, out: 1, at, show: { in: p } } : { in: 1, out: 1 - q, at, show: { out: p } }; }, (now) => now - from > len); }
/** Runs through all steps of the page in hand, one after another. */
export function rehearse() { const r = new Run(curPage(), performance.now() / 1000); let rest = 0; look((n, now) => r.cue(n, now), (now) => { if (r.busy(now)) { rest = now; return false; } rest ||= now; if (now - rest < 0.45) return false; rest = now; return !r.next(now); }); }
export const hush = () => look(null, () => true);

/* ---------- writing the order down ---------- */
export interface Build { id: string; name: string; kind: keyof Show; play: Play; /** Which click sets it off: 0 is by itself, and nothing where a layer does. */ click?: number }
/** The movements of a page as a list one can put in order. */
export function buildsOf(p: Page): Build[] { let k = 0, tied = false; const names = new Map<string, string>(), seen = new Set<string>(), l: Build[] = []; walk(p.nodes, (n) => names.set(n.id, n.name || (n.type === 'text' ? n.text.split('\n')[0].slice(0, 40) : n.type))); for (const x of movesOf(p)) { if (x.on === 'click') { k++; tied = false; } else if (x.on === 'layer' || x.on === 'over') tied = true; const key = x.id + x.kind; if (seen.has(key)) continue; seen.add(key); l.push({ id: x.id, name: names.get(x.id) ?? '', kind: x.kind, play: p.nodes.length ? playIn(p, x) : x.play, ...(!tied && { click: k }) }); } return l; }
const playIn = (p: Page, x: Item): Play => { let v = x.play; walk(p.nodes, (n) => { if (n.id === x.id && n.show?.[x.kind]) v = n.show[x.kind]!; }); return v; };
/** The number that puts a new movement behind all others. */
export const lastTurn = (p: Page) => { let k = -1; walk(p.nodes, (n) => { for (const x of Object.values(n.show ?? {}) as (Play | undefined)[]) if (x?.on) k = Math.max(k, x.turn ?? -1); }); return k + 1; };
/** Puts one movement before another, or at the end. */
export function reorder(page: string, l: Build[], from: number, to: number) { const o = [...l], [x] = o.splice(from, 1); o.splice(to, 0, x); const at = new Map(o.map((b, i) => [b.id + b.kind, i])); edit((d) => setPage(d, page, (p) => ({ ...p, nodes: mapNodes(p.nodes, (n) => { if (!n.show) return n; const show: Show = { ...n.show }; for (const k of ['in', 'out', 'loop'] as const) { const i = at.get(n.id + k); if (show[k] && i !== undefined) show[k] = { ...show[k]!, turn: i }; } return { ...n, show }; }) }))); }

/* ---------- the show itself ---------- */
export interface Showing { page: string }
let on: Showing | null = null; const ears = new Set<() => void>();
export const showing = () => on;
export const onShowing = (f: () => void) => { ears.add(f); return () => { ears.delete(f); }; };
/** Begins showing the pages, from the first one or from the one in hand. */
export function present(here = false) { const s = get(), l = reel(s.doc, s.page), at = here ? s.page : l.find((p) => !p.skip)?.id ?? l[0]?.id; if (!at || !l.length) return; hush(); endGesture(); set({ editing: null, sel: [], mask: null }); on = { page: l.some((p) => p.id === at) ? at : l[0].id }; void document.documentElement.requestFullscreen?.().catch(() => undefined); ears.forEach((f) => f()); }
export function endShow(page?: string) { if (!on) return; on = null; if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined); if (page && get().doc.pages.some((p) => p.id === page)) set({ page }); ears.forEach((f) => f()); }
