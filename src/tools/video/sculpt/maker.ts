import type { Keys, Touch } from '../mesh/guests';
import { rayAt, scaleAt, seenAt } from '../mesh/cam';
import type { Brush } from './brushes';
import { Thing, type Desk, type V } from './desk';
import { ring, type Ink } from './draw';
import type { Form, Plain } from './engine';
import { copies, invert, place, times4, turnBy, type Host } from './hand';
import { PARTS, evened, figure, hanging, seat, swept, together, without, type Bead, type Knot } from './makes';

/** The hand when it makes something new: a part that is set on the clay, something that runs along a line, or a figure out of balls. */
const id = () => Math.random().toString(36).slice(2, 10), add = (a: V, b: V, k = 1): V => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a: V, b: V) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = (a: V) => Math.hypot(...a), unit = (a: V): V => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, named = (d: Desk, base: string) => { const has = new Set(d.things.map((t) => t.name)); if (!has.has(base)) return base; for (let i = 2; ; i++) if (!has.has(`${base} ${i}`)) return `${base} ${i}`; };
/** The part that is set: one of ours, or a thing that lies on the table. */
export const partOf = (d: Desk, which: string): { name: string; x: Plain } => { if (which.startsWith('thing:')) { const t = d.things.find((q) => q.id === which.slice(6)); if (t) { const b = t.form.bounds(), size = Math.max(b.b[0] - b.a[0], b.b[2] - b.a[2], 1e-6) / 2, k = 1 / size, x = t.form.plain(); return { name: t.name, x: together([{ x: { p: x.p, f: x.f, g: x.g, c: x.c }, m: [k, 0, 0, 0, 0, k, 0, 0, 0, 0, k, 0, (-(b.a[0] + b.b[0]) / 2) * k, -b.a[1] * k - 0.1, (-(b.a[2] + b.b[2]) / 2) * k, 1] }]) }; } } const p = PARTS.find((q) => q.id === which) ?? PARTS[0]; return { name: p.name, x: p.make(d.core) }; };
/** Where all copies stand, in the world, for the symmetry of a thing. */
const around = (d: Desk, t: Thing) => { const inv = invert(t.matrix); return copies(d.tool.sym).map(({ m }) => times4(times4(t.matrix, Float32Array.from([m[0][0], m[1][0], m[2][0], 0, m[0][1], m[1][1], m[2][1], 0, m[0][2], m[1][2], m[2][2], 0, 0, 0, 0, 1])), inv)); };

export class Maker {
  /** What is not on the table yet, but shown. */ ghosts: Thing[] = []; private b!: Brush; private t!: Thing; private from!: { x: number; y: number; at: V; way: V }; private x?: { name: string; x: Plain }; private form?: Form; private knots: Knot[] = []; private raw: Knot[] = []; private made?: Plain; private cut = false; private all: Float32Array[] = [];
  constructor(readonly desk: Desk) {}
  private hit(x: number, y: number, h: Host) { let best: { far: number; at: V; way: V } | undefined; const r = rayAt(h.sight, x, y); for (const t of this.desk.things) { if (!t.seen) continue; const inv = invert(t.matrix), q = t.form.ray(place(inv, r.o as V), turnBy(inv, r.d as V)); if (q && (!best || q.far < best.far)) best = { far: q.far, at: place(t.matrix, q.at), way: unit(turnBy(t.matrix, q.way)) }; } return best; }
  private clear() { this.ghosts = []; this.form?.free(); this.form = undefined; }
  down(t: Touch, k: Keys, h: Host, b: Brush, press: number): boolean {
    const d = this.desk, thing = d.thing, q = thing && this.hit(t.x, t.y, h); if (!q || !thing) return false; this.b = b; this.t = thing; this.cut = k.alt; this.from = { x: t.x, y: t.y, at: q.at, way: q.way }; this.made = undefined; this.all = around(d, thing); this.x = b.makes === 'insert' || b.makes === 'beads' ? partOf(d, d.tool.part) : undefined; this.raw = [{ at: q.at, up: q.way, r: this.wide(q.at, h, press) }]; if (b.makes === 'insert') this.form = d.core.form(this.x!.x); return true;
  }
  private wide(at: V, h: Host, press: number) { const t = this.desk.tool, k = 1 - (this.b.press?.size ?? 0) * (1 - press); return (t.fixed ? t.world : t.size * scaleAt(h.sight, at)) * k; }
  move(l: { x: number; y: number; press: number }[], h: Host, turn: boolean) {
    const s = h.sight, p = l[l.length - 1], f = this.from; if (!p) return; const look = { ...this.t.look, joins: 0 };
    if (this.b.makes === 'insert') { const dx = p.x - f.x, dy = p.y - f.y, d = Math.hypot(dx, dy); if (d < 3) return; let a = Math.atan2(dy, dx); if (turn) a = Math.round(a / (Math.PI / 12)) * (Math.PI / 12); const side = add([s.x[0] * Math.cos(a), s.x[1] * Math.cos(a), s.x[2] * Math.cos(a)], s.y as V, -Math.sin(a)), m = seat(f.at, f.way, side, d * scaleAt(s, f.at)); this.ghosts = this.all.map((c) => { const t = new Thing('ghost', 'ghost', this.form!); t.matrix = times4(c, m); t.look = look; return t; }); return; }
    for (const q of l) { const last = this.raw[this.raw.length - 1], g = this.hit(q.x, q.y, h); let at: V, up = last.up; if (g) { at = g.at; up = g.way; } else { /* Beside the clay it goes on at the same depth. */ const r = rayAt(s, q.x, q.y), n = s.z as V, k = dot(sub(last.at, r.o as V), n) / (dot(r.d as V, n) || 1e-9); at = add(r.o as V, r.d as V, k); } const r = this.wide(at, h, q.press); if (len(sub(at, last.at)) > r * 0.12) this.raw.push({ at: add(at, up, this.desk.tool.rise * r), up, r }); }
    if (this.raw.length < 3) return; const size = this.raw.reduce((a, k) => a + k.r, 0) / this.raw.length; this.knots = evened(this.raw, Math.max(size * 0.35, 1e-5), 4); const one = swept(this.knots, { kind: this.b.makes as 'tube', thin: this.desk.tool.thin, part: this.x?.x }); if (!one) return; this.made = together(this.all.map((m) => ({ x: one, m, g: 1 }))); this.form?.free(); this.form = this.desk.core.form(this.made, false); const t = new Thing('ghost', 'ghost', this.form); t.look = look; this.ghosts = [t];
  }
  up(gone: boolean) {
    const d = this.desk, ghosts = this.ghosts, x = this.b.makes === 'insert' ? ghosts.length && together(ghosts.map((g) => ({ x: this.x!.x, m: g.matrix }))) : this.made; this.clear(); this.made = undefined; if (gone || !x) return; const base = this.t, word = this.b.makes === 'insert' || this.b.makes === 'beads' ? this.x!.name : this.b.name;
    if (d.tool.into && base.levels.length === 1) { const inv = invert(base.matrix), near = together([{ x: base.form.plain() }, { x, m: inv, g: 1 + (Math.max(0, ...base.form.g) % 60000) }]); d.whole(base, `Add ${word.toLowerCase()}`, () => { d.become(base, d.core.form(near)); }); return; }
    d.list(`Add ${word.toLowerCase()}`, () => { const t = new Thing(id(), named(d, word), d.core.form(x)); t.look = { ...base.look }; t.joins = this.cut ? 1 : 0; d.add(t, d.things.indexOf(base) + 1); d.active = base.id; d.tell(); });
  }
}

/* ---------- a figure out of balls ---------- */
let ball: Plain | undefined; const mirrored = (a: V, b: V, far: number) => Math.abs(a[0] + b[0]) < far && Math.abs(a[1] - b[1]) < far && Math.abs(a[2] - b[2]) < far;
export const showFigure = (d: Desk, t: Thing) => { ball ??= PARTS[0].make(d.core); const f = d.core.form(figure(t.beads!, ball)); t.levels.forEach((x) => x.free()); t.levels = [f]; t.at = 0; d.forms++; d.tell(); };
/** Changes the figure as one step. */
export const changeFigure = (d: Desk, t: Thing, name: string, was: Bead[]) => { let other = was; showFigure(d, t); d.done({ name, id: t.id, bytes: 500, swap: () => { const now = t.beads!; t.beads = other; other = now; showFigure(d, t); } }); };
export const newFigure = (d: Desk) => { ball ??= PARTS[0].make(d.core); const b: Bead[] = [{ at: [0, 0, 0], r: 0.35, up: -1 }]; d.list('Add a figure', () => { const t = new Thing(id(), named(d, 'Figure'), d.core.form(figure(b, ball!))); t.beads = b; d.add(t); }); d.set((t) => { t.mode = 'draw'; }); };
export class Poser {
  private from?: { x: number; y: number; i: number; j: number; was: Bead[]; at: V; what: 'pull' | 'move' | 'size' | 'turn'; moved: boolean; alt: boolean }; private t?: Thing;
  constructor(readonly desk: Desk) {}
  /** The ball that is met first, or the place on a limb. */
  find(t: Thing, x: number, y: number, h: Host): { i: number; limb: boolean; at: V } | undefined {
    const inv = invert(t.matrix), r = rayAt(h.sight, x, y), o = place(inv, r.o as V), d = unit(turnBy(inv, r.d as V)); let best = Infinity, got: { i: number; limb: boolean; at: V } | undefined; t.beads!.forEach((b, i) => { const m = sub(b.at, o), k = dot(m, d), q = dot(m, m) - k * k, z = b.r * b.r - q; if (z < 0) return; const far = k - Math.sqrt(z); if (far < best) { best = far; got = { i, limb: false, at: b.at }; } }); if (got) return got;
    t.beads!.forEach((b, i) => { const u = t.beads![b.up]; if (!u) return; for (let e = 1; e < 20; e++) { const s = e / 20, c = add(u.at, sub(b.at, u.at), s), w = (u.r + (b.r - u.r) * s) * 0.9, m = sub(c, o), k = dot(m, d), z = w * w - (dot(m, m) - k * k); if (z >= 0 && k < best) { best = k; got = { i, limb: true, at: c }; } } }); return got;
  }
  private twin(l: Bead[], i: number) { if (!this.desk.tool.sym.on || !this.desk.tool.sym.x) return -1; const b = l[i]; if (Math.abs(b.at[0]) < b.r * 0.05) return -1; return l.findIndex((q, k) => k !== i && mirrored(q.at, b.at, b.r * 0.1)); }
  down(t: Thing, p: Touch, k: Keys, h: Host): boolean {
    const g = this.find(t, p.x, p.y, h); if (!g) return false; const d = this.desk, was = t.beads!.map((b) => ({ ...b, at: [...b.at] as V })), sym = d.tool.sym.on && d.tool.sym.x; this.t = t; let l = was.map((b) => ({ ...b })), mode = d.tool.mode, i = g.i, j = this.twin(l, i);
    if (g.limb && mode === 'draw' && !k.alt) { /* A new joint in the limb. */ const put = (c: number, at: V) => { const u = l[c].up; l.push({ at, r: (l[c].r + (l[u]?.r ?? l[c].r)) / 2, up: u }); l[c] = { ...l[c], up: l.length - 1 }; return l.length - 1; }; const c = put(g.i, g.at); j = j >= 0 && l[j].up !== c && j !== g.i ? put(j, [-g.at[0], g.at[1], g.at[2]]) : -1; i = c; t.beads = l; showFigure(d, t); this.from = { x: p.x, y: p.y, i, j, was, at: l[i].at, what: 'move', moved: true, alt: true }; return true; }
    if (k.alt && mode === 'draw') { if (!i) { d.say('The first ball always stays'); return true; } const o = j; l = without(l, Math.max(i, o)); if (o >= 0) l = without(l, Math.min(i, o)); t.beads = l; changeFigure(d, t, 'Take a ball out', was); return true; }
    let what: 'pull' | 'move' | 'size' | 'turn' = mode === 'move' ? 'move' : mode === 'size' ? 'size' : mode === 'turn' ? 'turn' : 'pull'; if (what === 'turn' && l[i].up < 0) what = 'move'; void sym; this.from = { x: p.x, y: p.y, i, j, was, at: l[i].at, what, moved: false, alt: k.alt }; return true;
  }
  move(x: number, y: number, h: Host) {
    const f = this.from, t = this.t; if (!f || !t) return; const dx = x - f.x, dy = y - f.y; if (!f.moved && Math.hypot(dx, dy) < 5) return; const d = this.desk, inv = invert(t.matrix), s = h.sight, k = scaleAt(s, place(t.matrix, f.at)), by = turnBy(inv, add(add([0, 0, 0], s.x as V, dx * k), s.y as V, -dy * k)), sym = d.tool.sym.on && d.tool.sym.x, flip = (a: V): V => [-a[0], a[1], a[2]];
    if (f.what === 'pull' && !f.moved) { /* A new ball comes out of the one that was pressed. */ const b = f.was[f.i], l = f.was.map((q) => ({ ...q })); l.push({ at: b.at, r: b.r * 0.72, up: f.i }); f.was.length; t.beads = l; f.i = l.length - 1; f.j = -1; }
    f.moved = true; const l = (t.beads = t.beads!.map((q) => ({ ...q }))), old = f.what === 'pull' || f.was.length !== l.length ? undefined : f.was;
    if (f.what === 'pull') { let at = add(f.at, by); const b = l[f.i], up = l[b.up], middle = Math.abs(f.at[0]) < up.r * 0.05; const lone = !sym || (middle && Math.abs(at[0]) < b.r * 0.6); if (sym && middle && lone) at = [0, at[1], at[2]]; l[f.i] = { ...b, at }; if (!lone) { const u = middle ? b.up : this.twin(l, b.up); if (u >= 0) { if (f.j < 0) { l.push({ at: flip(at), r: b.r, up: u }); f.j = l.length - 1; } else l[f.j] = { ...l[f.j], at: flip(at) }; } } else if (f.j >= 0) { l.splice(f.j, 1); f.j = -1; } }
    else if (f.what === 'move') { const from = old ?? l, go = (i: number, v: V) => { const set = f.alt && !old ? new Set([i]) : hanging(from, i); if (old) for (const q of set) l[q] = { ...l[q], at: add(old[q].at, v) }; else l[i] = { ...l[i], at: add(f.at, v) }; }; const v: V = f.j < 0 && sym && Math.abs(f.at[0]) < l[f.i].r * 0.05 ? [0, by[1], by[2]] : by; if (old) { go(f.i, v); if (f.j >= 0) go(f.j, flip(v)); } else { l[f.i] = { ...l[f.i], at: add(f.at, v) }; if (f.j >= 0) l[f.j] = { ...l[f.j], at: flip(add(f.at, v)) }; } }
    else if (f.what === 'size') { const z = Math.max(0.1, 1 + (dx - dy) / 120), r = f.was[f.i].r * z; l[f.i] = { ...l[f.i], r }; if (f.j >= 0) l[f.j] = { ...l[f.j], r }; }
    else { const u = f.was[f.was[f.i].up], c = seenAt(s, place(t.matrix, u.at)); if (!c) return; const a = Math.atan2(y - c[1], x - c[0]) - Math.atan2(f.y - c[1], f.x - c[0]), n = unit(turnBy(inv, s.z as V)), spin = (i: number, n: V, a: number, o: V) => { const C = Math.cos(-a), S = Math.sin(-a); for (const q of hanging(f.was, i)) { const v = sub(f.was[q].at, o), w: V = [n[1] * v[2] - n[2] * v[1], n[2] * v[0] - n[0] * v[2], n[0] * v[1] - n[1] * v[0]], e = dot(n, v) * (1 - C); l[q] = { ...l[q], at: add(o, [v[0] * C + w[0] * S + n[0] * e, v[1] * C + w[1] * S + n[1] * e, v[2] * C + w[2] * S + n[2] * e]) }; } }; spin(f.i, n, a, u.at); if (f.j >= 0) spin(f.j, flip(n), -a, f.was[f.was[f.j].up].at); }
    showFigure(d, t);
  }
  up(gone: boolean) { const f = this.from, t = this.t; this.from = undefined; if (!f || !t || !f.moved) return; if (gone) { t.beads = f.was; showFigure(this.desk, t); return; } changeFigure(this.desk, t, f.what === 'pull' ? 'Add a ball' : f.what === 'move' ? 'Move' : f.what === 'size' ? 'Scale' : 'Rotate', f.was); }
  ink(t: Thing, at: { x: number; y: number } | undefined, h: Host): Ink[] { const l: Ink[] = [], g = this.from ? { i: this.from.i } : at && this.find(t, at.x, at.y, h), l2 = t.beads!, w = (i: number) => { const b = l2[i]; if (!b) return; const c = place(t.matrix, b.at), p = seenAt(h.sight, c); if (p) l.push(...ring(p[0], p[1], b.r / scaleAt(h.sight, c), [1, 0.62, 0.2, 0.95], 2)); }; if (g) { w(g.i); const j = this.from ? this.from.j : this.twin(l2, g.i); if (j >= 0) w(j); } return l; }
}
