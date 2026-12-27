import { valueAt, type Key } from '../tools/media/keys';
import { away, based, clipOf, matched, raw, startOf } from './clips';
import { walk, type Clip, type Doc, type Node, type Page, type Tap } from './model';
import type { Time } from './time';
import type { Ease } from './states';
import { channel } from './time';

/* Clips while pages are shown: what plays, what waits for it, and where it leaves the layers. Everything is worked out from the
   time it is asked for, so skipped frames change nothing. */

/* ---------- the time of one that plays ---------- */
/** A stretch of steady time: from this moment on it goes on from `pos`, at this rate. 0 stands still. */
interface Seg { at: number; pos: number; rate: number; /** Being at `pos` counts as reaching it. */ on?: boolean; /** What lies between the last place and this one counts as passed. */ pass?: boolean }
/** One time that a clip was asked for: when it began, how far it is and when it ends. */
export interface Ticket { id: string; clip: Time; asked: number; /** When it will begin, where that is known before. */ plan?: number; began?: number; /** The moment it was over, however that came about. */ over?: number; rate: number; segs: Seg[] }
let count = 0;
export const ticket = (id: string, clip: Time, asked: number, rate = 1): Ticket => ({ id: `${id}#${count++}`, clip, asked, rate, segs: [] });
const span = (c: Time) => Math.max(1e-6, c.len - startOf(c));
const goal = (t: Ticket) => (t.rate < 0 ? startOf(t.clip) : t.clip.len);
/** Sets a ticket going. */
export function begin(t: Ticket, now: number, lead = 0, pos = t.rate < 0 ? t.clip.len : startOf(t.clip)) { t.began = now; t.segs = [...(lead > 0 ? [{ at: now, pos, rate: 0 }] : []), { at: now + lead, pos, rate: t.rate, on: true }]; return t; }
/** How far it is, in the seconds of the clip. */
export function posAt(t: Ticket, now: number): number {
  const s = startOf(t.clip); let g = t.segs[0]; if (!g) return t.over !== undefined ? goal(t) : t.rate < 0 && t.plan === undefined ? t.clip.len : s; for (const x of t.segs) if (x.at <= now) g = x;
  const u = g.pos - s + (g.rate ? g.rate * Math.max(0, now - g.at) : 0); if (!t.clip.loop) return Math.max(s, Math.min(t.clip.len, s + u)); const l = span(t.clip); return s + (((u % l) + l) % l);
}
/** The same without an end, for what counts on from there. */
export const lineOf = (t: Ticket, now: number) => { let g = t.segs[0]; if (!g) return startOf(t.clip); for (const x of t.segs) if (x.at <= now) g = x; return g.pos + (g.rate ? g.rate * (now - g.at) : 0); };
/** When it is over, or will be. */
export function endsAt(t: Ticket): number { if (t.over !== undefined) return t.over; if (t.clip.loop) return Infinity; const g = t.segs[t.segs.length - 1]; if (!g) return t.plan === undefined ? Infinity : t.plan + span(t.clip) / Math.abs(t.rate); return g.rate ? g.at + (goal(t) - g.pos) / g.rate : Infinity; }
export const held = (t: Ticket) => t.over === undefined && t.segs.length > 0 && !t.segs[t.segs.length - 1].rate;
/** Ends it now. `done` counts all that was still to come as passed. */
export function shut(t: Ticket, now: number, done = false) { if (t.over !== undefined) return; if (done) { if (t.began === undefined) begin(t, now); t.segs = [...t.segs.filter((s) => s.at <= now), { at: now, pos: goal(t), rate: 0, pass: true }]; } t.over = now; }
/** Moves on from another place, or at another rate. */
export function shift(t: Ticket, now: number, rate: number, pos?: number) { if (t.began === undefined || t.over !== undefined) return; const was = posAt(t, now); t.segs = [...t.segs.filter((s) => s.at <= now), { at: now, pos: pos ?? was, rate, ...(pos !== undefined && { on: true, pass: (pos - was) * t.rate > 0 }) }]; }
/** How often a place in the clip was passed by now, when that was last, and when it will be next. */
export function passed(t: Ticket, x: number, now: number): { n: number; last: number; next: number } {
  let n = 0, last = -Infinity, next = Infinity; const loop = t.clip.loop, l = span(t.clip), hit = (at: number) => { if (at <= now) { n++; last = Math.max(last, at); } else next = Math.min(next, at); };
  t.segs.forEach((g, i) => {
    const end = Math.min(t.segs[i + 1]?.at ?? Infinity, t.over ?? Infinity); if (g.pass) { const was = posAt({ ...t, segs: t.segs.slice(0, i), over: undefined }, g.at); if ((x - was) * t.rate > 1e-9 && ((g.pos - x) * t.rate > 1e-9 || (!g.on && x === g.pos))) hit(g.at); }
    if (!g.rate) return; let d = (x - g.pos) / g.rate; if (loop) { const r = l / Math.abs(g.rate); d = ((d % r) + r) % r; if (!d && !g.on) d = r; const from = g.at + d, z = Math.min(end, now), k = z < from - 1e-9 ? 0 : Math.floor((z - from) / r + 1e-9) + 1; if (k) { n += k; last = Math.max(last, from + (k - 1) * r); } const on = from + k * r; if (on <= end) next = Math.min(next, on); return; }
    if ((d > 0 || (d === 0 && g.on)) && g.at + d <= end + 1e-9) hit(g.at + d);
  }); return { n, last, next };
}
/** How far something has come after a share of its time. */
export const ramp = (q: number, e?: Ease): number => { const { into, ...a } = e ?? { into: undefined }; return q <= 0 ? 0 : q >= 1 ? 1 : valueAt([{ t: 0, v: 0, how: 'smooth', ...a }, { t: 1, v: 1, ...(into && { into }) }], q, { min: -10, max: 10 }); };

/* ---------- what they do to the layers ---------- */
type Vals = Record<string, number>;
interface Part { keys: Record<string, Key[]>; span?: [number, number]; /** Where the layer goes back to. */ was: Vals; /** Where it was when this began. */ cur: Vals }
export interface Mix { long: number; ease?: Ease }
interface Going { clip: Clip; t: Ticket; parts: Map<string, Part>; /** The way back to the beginning first, in seconds. */ lead: number; /** The place in the clip where it set out. */ pos: number; /** Set out in the middle: what is left between there and the clip dies away. */ soft?: boolean; mix?: Mix; /** Repeats, and is on its way out. */ fade?: Mix & { at: number } }
/** What else can be said about how a clip is to be played. */
export interface Extra { /** 1 as made, below zero backwards. */ speed?: number; /** Blends in from where the layers are. */ mix?: Mix; /** Something made from a clip, instead of the one it names. */ clip?: Clip; /** Stands there as already played. */ done?: boolean; /** One that was handed out before. */ ticket?: Ticket }
interface Asked { clip: Clip; tap: Tap; by?: string; on: Map<string, string[]>; t: Ticket; rev: boolean; x?: Extra }
/** Where all layers rest. */
export interface Rested { rest: Map<string, Vals>; began: Map<string, Map<string, Vals>> }
const range = (id: string) => channel(id) ?? { min: -1e9, max: 1e9 };
const ease = (u: number) => u * u * (3 - 2 * u);
const dials = (keys: Record<string, Key[]>, span?: [number, number]) => [...Object.keys(keys).filter((k) => keys[k].length), ...(span ? ['hidden'] : [])];
const share = (a: Map<string, string[]>, b: Map<string, string[]>) => { for (const [n, l] of a) { const m = b.get(n); if (m && l.some((k) => m.includes(k))) return true; } return false; };
const reach = (g: Going) => new Map([...g.parts].map(([n, p]) => [n, dials(p.keys, p.span)]));
const runs = (g: Going) => !g.clip.loop && !held(g.t);

export class Clips {
  private nodes = new Map<string, Node>(); private rest = new Map<string, Vals>(); private going: Going[] = []; /** They have lost all their layers to others. Their time goes on. */ private bare: Going[] = []; private waiting: Asked[] = []; private began = new Map<string, Map<string, Vals>>(); private last = -Infinity; private seen: { now: number; v: Map<string, Vals> } | null = null;
  /** `line` is the moment of the page's own clip, `until` when that has run. */
  constructor(readonly page: Page, private doc: Doc, private line: (now: number) => number, public until: number) { walk(page.nodes, (n) => { this.nodes.set(n.id, n); }); }
  private own(n: Node, id: string, t: number): number | undefined { const time = this.page.time; if (!time) return undefined; if (id === 'hidden') return n.span && +away(n.span, Math.min(t, time.len - 0.5 / time.fps)); const l = n.keys?.[id]; return l?.length ? valueAt(l, t, range(id)) : undefined; }
  /** Where a layer rests, or is right now, without what repeats without end. */
  private at(id: string, k: string, now: number): number | undefined { for (const g of this.going) { const p = g.parts.get(id); if (!g.clip.loop && p && (k === 'hidden' ? p.span : p.keys[k]?.length)) return this.value(g, p, k, now); } return this.under(id, k, now); }
  private under(id: string, k: string, now: number): number | undefined { const n = this.nodes.get(id); return n && (this.rest.get(id)?.[k] ?? this.own(n, k, this.page.time?.loop ? startOf(this.page.time) : this.line(now)) ?? raw(n, k)); }
  private place(g: Going, p: Part, k: string, t: number) { return k === 'hidden' ? +away(p.span!, Math.min(t, g.clip.len - 0.5 / g.clip.fps)) : valueAt(p.keys[k], t, range(k)); }
  private value(g: Going, p: Part, k: string, now: number): number {
    const u = Math.max(0, now - g.t.began!); if (u < g.lead) return k === 'hidden' ? p.cur[k] : p.cur[k] + (p.was[k] - p.cur[k]) * ease(u / g.lead);
    const t = posAt(g.t, now), v = this.place(g, p, k, t); if (k === 'hidden' || g.clip.loop || (!g.soft && !g.mix)) return v; const end = goal(g.t), left = g.soft ? Math.max(0, Math.abs(end - t) / Math.max(1e-6, Math.abs(end - g.pos))) : 1 - ramp((u - g.lead) / Math.max(1e-6, g.mix!.long), g.mix!.ease); if (!left) return v;
    let d = p.cur[k] - this.place(g, p, k, g.pos); if (k === 'rot') d -= 360 * Math.round(d / 360); return v + d * left;
  }
  private keep(id: string, v: Vals) { this.rest.set(id, { ...this.rest.get(id), ...v }); }
  /** What the page's own clip still has to do with these. */
  private busyOwn(on: Map<string, string[]>, now: number) { if (!this.page.time || this.page.time.loop || now >= this.until) return false; for (const [id, l] of on) { const n = this.nodes.get(id)!, r = this.rest.get(id); if (l.some((k) => r?.[k] === undefined && this.own(n, k, 0) !== undefined)) return true; } return false; }
  private meets = (on: Map<string, string[]>, now: number) => this.busyOwn(on, now) || this.going.some((g) => runs(g) && share(on, reach(g)));
  /** Takes layers out of what they are doing. They stay as they are, and the rest goes on without them. */
  private free(on: Map<string, string[]>, now: number, which?: (g: Going) => boolean) {
    for (const [id, l] of on) {
      for (const g of this.going) { const p = g.parts.get(id); if (g.clip.loop || !p || (which && !which(g))) continue; const all = dials(p.keys, p.span); if (!all.some((k) => l.includes(k))) continue; const v = Object.fromEntries(all.map((k) => [k, this.value(g, p, k, now)])); g.parts.delete(id); this.keep(id, v); }
      if (!which && this.busyOwn(new Map([[id, l]]), now)) { const n = this.nodes.get(id)!, r = this.rest.get(id); this.keep(id, Object.fromEntries(dials(n.keys ?? {}, n.span).filter((k) => r?.[k] === undefined).map((k) => [k, this.under(id, k, now)!]))); }
    } this.bare.push(...this.going.filter((g) => !g.parts.size)); this.going = this.going.filter((g) => g.parts.size);
  }
  private launch(a: Asked, now: number) {
    this.start(a, now); if (a.t.began === undefined) { begin(a.t, now); shut(a.t, now); return; } if (!a.x?.done) return; const g = this.going.find((x) => x.t === a.t); shut(a.t, now, true); if (g && !g.clip.loop) { this.going = this.going.filter((x) => x !== g); this.finish(g); }
  }
  private start(a: Asked, now: number) {
    const { clip: c, tap, t, rev } = a, s = startOf(c), old = this.began.get(c.id), cur = (id: string, l: string[]): Vals => Object.fromEntries(l.flatMap((k) => { const v = this.at(id, k, now); return v === undefined ? [] : [[k, v]]; })), parts = new Map<string, Part>();
    if (c.loop) { this.going = this.going.filter((g) => { if (g.clip.id === c.id) shut(g.t, now); return g.clip.id !== c.id; }); if (tap.rev) return; }
    const run = this.going.find((g) => !g.clip.loop && g.clip.id === c.id && g.t.rate < 0 !== rev);
    /* The same clip on its way in the other direction turns round where it is. */
    if (run && tap.over && tap.again === undefined && now - run.t.began! >= run.lead) {
      const pos = posAt(run.t, now); for (const [id, p] of run.parts) parts.set(id, { ...p, cur: cur(id, dials(p.keys, p.span)) }); this.going = this.going.filter((g) => g !== run); shut(run.t, now); this.free(a.on, now); this.going.push({ clip: c, t: begin(t, now, 0, pos), parts, lead: 0, pos, soft: true }); return;
    }
    if (tap.over) this.free(a.on, now); else if (!c.loop) this.free(a.on, now, (g) => held(g.t)); if (tap.rev && !old) return; const names = new Map(this.pairs(c, a).map(([q, n]) => [n.id, q])), back = rev && !c.loop;
    for (const [id, l] of a.on) {
      const q = names.get(id), c0 = cur(id, l), was = { ...c0, ...((back || tap.again !== undefined) && old?.get(id)) }; if (!q) continue; if (tap.rev && back && !old!.has(id)) continue; const set = () => Object.fromEntries(Object.entries(q.keys).filter(([k, x]) => x.length && was[k] !== undefined).map(([k, x]) => [k, based(x, was[k], k)]));
      let keys = set(); /* Backwards without having been forwards: steps lead up to where the layer is now. */ if (back && !old?.has(id)) { for (const [k, x] of Object.entries(q.keys)) if (x[x.length - 1]?.by && keys[k]) was[k] -= valueAt(keys[k], c.len, range(k)) - was[k]; keys = set(); }
      parts.set(id, { keys, span: q.span, was, cur: c0 });
    }
    if (!parts.size) return; if (!back && !c.loop) this.began.set(c.id, new Map([...(old ?? []), ...[...parts].map(([id, p]) => [id, p.was] as const)]));
    const lead = back || c.loop ? 0 : Math.max(0, tap.again ?? 0), m = a.x?.mix, mix = m && m.long > 0 && !(back && old) ? { ...m, long: c.loop ? m.long : Math.min(m.long, span(c) / Math.abs(t.rate)) } : undefined; begin(t, now, lead); this.going.push({ clip: c, t, parts, lead, pos: t.rate < 0 ? c.len : s, soft: back && !!old, mix });
  }
  private pairs(c: Clip, a: { tap: Tap; by?: string }) { const one = c.tracks.length === 1 ? c.tracks[0] : undefined, to = one && a.tap.on ? this.nodes.get(a.tap.on) : undefined; if (one && to) return [[one, to] as const]; const m = matched(c, this.page), l = c.tracks.flatMap((t) => { const n = m.get(t.id); return n ? [[t, n] as const] : []; }), me = a.by ? this.nodes.get(a.by) : undefined; return !l.length && one && me ? [[one, me] as const] : l; }
  private finish(g: Going) { const back = g.t.rate < 0; for (const [id, p] of g.parts) this.keep(id, back || g.clip.back ? p.was : Object.fromEntries(dials(p.keys, p.span).map((k) => [k, this.place(g, p, k, g.clip.len)]))); if (back) this.began.delete(g.clip.id); }
  /** Something asks for a clip. `by` is the layer that was clicked. */
  ask(tap: Tap, now: number, by?: string): boolean { return !!this.put(tap, now, by); }
  put(tap: Tap, now: number, by?: string, x?: Extra): Ticket | null {
    const clip = x?.clip ?? clipOf(this.doc, tap.to); if (!clip) return null; this.tick(now); this.seen = null; const on = new Map(this.pairs(clip, { tap, by }).map(([t, n]) => [n.id, dials(t.keys, t.span)])); if (!on.size) return null;
    const speed = x?.speed || 1, rev = !!tap.rev && !clip.loop ? speed > 0 : speed < 0, t = x?.ticket ?? ticket(clip.id, clip, now); t.clip = clip; t.rate = rev ? -Math.abs(speed) : Math.abs(speed); const a: Asked = { clip, tap, by, on, t, rev, x }, drop = (w: Asked) => { shut(w.t, now); };
    if (clip.loop || tap.over || !this.meets(on, now)) { if (!clip.loop) this.waiting = this.waiting.filter((w) => { if (!tap.over || !share(w.on, on)) return true; drop(w); return false; }); this.launch(a, now); } else this.waiting = [...this.waiting.filter((w) => { if (!share(w.on, on)) return true; drop(w); return false; }), a]; return t;
  }
  /** Starts what no longer has to wait. */
  wake(now: number) { this.seen = null; for (const w of [...this.waiting]) if (!this.meets(w.on, now)) { this.waiting = this.waiting.filter((x) => x !== w); this.launch(w, now); } }
  /** The next moment at which something ends by itself. */
  get due() { let t = this.until > this.last ? this.until : Infinity; for (const g of [...this.going, ...this.bare]) t = Math.min(t, g.fade ? g.fade.at + g.fade.long : endsAt(g.t)); return t; }
  /** Ends what has run by now, and starts what waited for it at that very moment. */
  tick(now: number) {
    if (now < this.last) return; for (let i = 0; i < 1000; i++) {
      const t = this.due; if (t > now || t === Infinity) break; this.last = Math.max(this.last, t); this.seen = null;
      for (const g of this.bare) if (endsAt(g.t) <= t) shut(g.t, endsAt(g.t)); this.bare = this.bare.filter((g) => g.t.over === undefined); this.going = this.going.filter((g) => { if (!g.fade || g.fade.at + g.fade.long > t) return true; shut(g.t, t); return false; });
      for (const g of this.going.filter((x) => endsAt(x.t) <= t)) { this.going = this.going.filter((x) => x !== g); shut(g.t, endsAt(g.t)); this.finish(g); }
      this.wake(t);
    } this.last = Math.max(this.last, now);
  }
  /** Brings everything that has an end to it, what waits included. */
  skip(now: number, once = false): boolean { this.tick(now); this.seen = null; let done = false; for (const g of this.bare) shut(g.t, now, true); this.bare = []; for (let i = 0; i < (once ? 1 : 100) && this.going.some(runs); i++) { done = true; for (const g of this.going.filter(runs)) { this.going = this.going.filter((x) => x !== g); shut(g.t, now, true); this.finish(g); } this.wake(now); } return done; }
  private of(id: string) { return [...this.going, ...this.bare].filter((g) => g.clip.id === id || g.clip.id.startsWith(`${id}/`)); }
  /** The one that plays right now. */
  playing(id: string): Ticket | undefined { return this.going.find((g) => g.clip.id === id && !g.fade)?.t; }
  pause(id: string, now: number) { this.tick(now); this.seen = null; for (const g of this.of(id)) if (!held(g.t)) { g.lead = Math.min(g.lead, now - g.t.began!); shift(g.t, now, 0); } this.wake(now); }
  go(id: string, now: number) { this.tick(now); this.seen = null; for (const g of this.of(id)) if (held(g.t)) shift(g.t, now, g.t.rate); }
  jump(id: string, now: number, to: number) { this.tick(now); this.seen = null; for (const g of this.of(id)) { g.lead = Math.min(g.lead, now - g.t.began!); shift(g.t, now, held(g.t) ? 0 : g.t.rate, Math.max(startOf(g.clip), Math.min(g.clip.len, to))); } this.tick(now); }
  /** Halts where it is, for good. What repeats goes back to where it lies, over some time. */
  stop(id: string, now: number, mix?: Mix) {
    this.tick(now); this.seen = null; this.waiting = this.waiting.filter((w) => { if (w.clip.id !== id && !w.clip.id.startsWith(`${id}/`)) return true; shut(w.t, now); return false; });
    for (const g of this.of(id)) if (g.clip.loop && mix && mix.long > 0) g.fade ??= { ...mix, at: now }; else { if (!g.clip.loop) for (const [n, p] of g.parts) this.keep(n, Object.fromEntries(dials(p.keys, p.span).map((k) => [k, this.value(g, p, k, now)]))); shut(g.t, now); this.going = this.going.filter((x) => x !== g); this.bare = this.bare.filter((x) => x !== g); } this.wake(now);
  }
  /** Where everything will rest once it has run. */
  save(): Rested { const c = new Clips(this.page, this.doc, this.line, this.until); c.rest = new Map(this.rest); c.began = new Map(this.began); for (const g of this.going) if (!g.clip.loop) c.finish(g); return { rest: c.rest, began: c.began }; }
  restore(r: Rested) { this.clear(); this.rest = new Map(r.rest); this.began = new Map(r.began); }
  /** The page's own clip moves these again. */
  forget() { if (!this.page.time) return; for (const [id, v] of this.rest) { const n = this.nodes.get(id), l = n ? dials(n.keys ?? {}, n.span) : []; if (l.some((k) => k in v)) { const w = Object.fromEntries(Object.entries(v).filter(([k]) => !l.includes(k))); if (Object.keys(w).length) this.rest.set(id, w); else this.rest.delete(id); } } this.seen = null; }
  /** Whether a clip has done anything yet. */
  get moved() { return this.rest.size > 0 || this.going.length > 0 || this.waiting.length > 0; }
  clear() { this.rest.clear(); this.going = []; this.bare = []; this.waiting = []; this.began.clear(); this.seen = null; }
  busy(now: number) { this.tick(now); return this.waiting.length > 0 || this.going.some(runs); }
  moving(now: number) { this.tick(now); return this.waiting.length > 0 || this.going.some((g) => !held(g.t)); }
  /** What clips say about a layer. */
  over(n: Node, now: number): Vals | null {
    if (this.seen?.now !== now) { this.tick(now); this.seen = { now, v: this.all(now) }; } return this.seen.v.get(n.id) ?? null;
  }
  private all(now: number): Map<string, Vals> {
    const out = new Map([...this.rest].map(([id, v]) => [id, { ...v }])), of = (id: string) => { let v = out.get(id); if (!v) out.set(id, (v = {})); return v; }, time = this.page.time;
    for (const g of this.going) if (!g.clip.loop) for (const [id, p] of g.parts) { const v = of(id); for (const k of dials(p.keys, p.span)) v[k] = this.value(g, p, k, now); }
    for (const g of this.going) if (g.clip.loop) { const w = (g.mix ? ramp((now - g.t.began!) / g.mix.long, g.mix.ease) : 1) * (g.fade ? 1 - ramp((now - g.fade.at) / g.fade.long, g.fade.ease) : 1); for (const [id, p] of g.parts) { const v = of(id); for (const k of dials(p.keys, p.span)) { const x = this.value(g, p, k, now); if (k === 'hidden') { v[k] = x; continue; } const b = v[k] ?? this.under(id, k, now); if (b !== undefined) v[k] = b + (x - valueAt(p.keys[k], startOf(g.clip), range(k))) * w; } } }
    if (time?.loop) for (const [id, v] of out) { const n = this.nodes.get(id); if (n) for (const k of Object.keys(v)) if (k !== 'hidden') { const a = this.own(n, k, this.line(now)), b = this.own(n, k, startOf(time)); if (a !== undefined && b !== undefined) v[k] += a - b; } }
    for (const v of out.values()) for (const k of Object.keys(v)) { const r = range(k); v[k] = Math.max(r.min, Math.min(r.max, v[k])); } return out;
  }
}
