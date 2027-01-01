import { brushOf, type Brush } from './brushes';
import { Form, type Core, type Plain } from './engine';
import { LOOK, type Look } from './draw';
import type { Coats } from './layers';
import type { Bead, Hair } from './makes';

/** What lies on the table: the things that are sculpted, the brush in the hand, and what was done to them. Nothing in here knows about the page. */
export type V = [number, number, number];
export interface Lazy { on: boolean; /** How far the brush trails, in points of the screen. */ radius: number; /** Evens out the line as it goes. */ smooth: number }
export interface Sym { on: boolean; x: boolean; y: boolean; z: boolean; /** Copies round each axis. */ rx: number; ry: number; rz: number }
export interface Auto { back: number; cavity: number; colour: number; group: number; topo: boolean; /** Only near the surface it began on. */ depth: number }
export interface Tool {
  /** Drawing with a brush, or the handles that move, turn and size. */ mode: 'draw' | 'move' | 'turn' | 'size'; /** Which keys: the sculptor's or the modeller's. */ keys: 'zb' | 'bl';
  brush: string; /** The brush for Shift and the one for Ctrl. */ smooth: string; mask: string; /** Radius in points of the screen. */ size: number; /** The size belongs to the thing and not to the screen. */ fixed: boolean; /** Radius in the world when it does. */ world: number;
  /** What was changed about each brush. */ own: Record<string, Partial<Brush>>; rgb: number; z: boolean; /** Paints with it: colour, material, both. */ paint: 'off' | 'rgb' | 'mrgb' | 'm'; sub: boolean; colour: V; back: V; mat: string;
  lazy: Lazy; sym: Sym; auto: Auto; /** Cuts triangles finer or coarser where one works. */ live: boolean; /** How fine, in points of the screen. */ detail: number; /** A pen's pressure through a curve. */ firm: number; /** Which of the shapes Ctrl and Ctrl+Shift draw. */ maskShape: string; showShape: string; /** Voxel remeshing when one drags on nothing with Ctrl. */ remesh: { on: boolean; res: number; smooth: number; project: boolean; groups: boolean }; /** Remeshing into even faces with four corners. */ quads: { want: number; mirror: boolean; groups: boolean; sharp: boolean; project: boolean };
  /** The part that is set on the clay. */ part: string; /** Whether the ends of a tube run thin: none, the last, both. */ thin: 0 | 1 | 2; /** How far a tube stands above the clay, in its own radius. */ rise: number; /** New parts belong to the thing in hand and are not things of their own. */ into: boolean;
}
export const TOOL: Tool = { mode: 'draw', keys: 'zb', brush: 'standard', smooth: 'smooth', mask: 'maskpen', size: 46, fixed: false, world: 0.1, own: {}, rgb: 100, z: true, paint: 'off', sub: false, colour: [214, 96, 60], back: [255, 255, 255], mat: 'redwax', lazy: { on: true, radius: 4, smooth: 3 }, sym: { on: true, x: true, y: false, z: false, rx: 1, ry: 1, rz: 1 }, auto: { back: 0, cavity: 0, colour: 0, group: 0, topo: false, depth: 0 }, live: false, detail: 7, firm: 50, maskShape: 'mask-rect', showShape: 'show-rect', remesh: { on: true, res: 128, smooth: 0, project: false, groups: false }, quads: { want: 8000, mirror: true, groups: false, sharp: false, project: true }, part: 'rivet', thin: 1, rise: 0.4, into: false };
/** A thing with its levels of detail. The one in use is `form`. */
export interface Level { form: Form }
export class Thing {
  levels: Form[]; at = 0; look: Partial<Look> = {}; seen = true; locked = false; /** What it does when things are joined as one skin: 0 adds, 1 cuts out, 2 keeps only what both have. */ joins: 0 | 1 | 2 = 0; /** Layers of sculpting. */ coats?: Coats; /** The thing of the 3D Studio it came from, to put it back there. */ home?: { project: string; clip: string; node: string }; /** A figure out of balls, as long as it is not a skin yet. */ beads?: Bead[]; /** What hair this is, and what it grows on. */ hair?: { of: string; set: Hair }; /** Whether dividing also rounds, for each level. */ round: boolean[] = []; /** The form that was stored to go back to. */ stored?: Float32Array; matrix = Float32Array.from([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
  /** Counts what was done to it, and for each level how much of that was done when one came up to it. A level that nothing was done on since goes back down without a trace. */ turns = 0; came = new WeakMap<Form, number>();
  constructor(readonly id: string, public name: string, form: Form) { this.levels = [form]; }
  get form() { return this.levels[this.at]; }
  free() { this.levels.forEach((f) => f.free()); }
}
/** One thing that was done and can be taken back. Doing it again is the same call. */
export interface Step { name: string; swap: () => void; bytes: number; /** What it was done to. */ id?: string; free?: () => void }
export class Desk {
  things: Thing[] = []; active = ''; tool: Tool = structuredClone(TOOL); look: Look = structuredClone(LOOK); private subs = new Set<() => void>(); version = 0; past: Step[] = []; next: Step[] = []; /** Bytes that taking back may use: less where there is little memory. */ most = Math.min(400e6, ((globalThis.navigator as { deviceMemory?: number } | undefined)?.deviceMemory ?? 8) * 50e6); /** Goes up with each change to a form. */ forms = 0; onForm = (_id: string) => {}; note = ''; busy = '';
  constructor(readonly core: Core) {}
  get thing() { return this.things.find((t) => t.id === this.active); }
  sub = (f: () => void) => { this.subs.add(f); return () => { this.subs.delete(f); }; }; get = () => this.version; tell() { this.version++; this.subs.forEach((f) => f()); }
  set(fn: (t: Tool) => void) { this.tool = structuredClone(this.tool); fn(this.tool); this.tell(); }
  see(fn: (l: Look) => void) { this.look = { ...this.look }; fn(this.look); this.tell(); }
  say(note: string) { this.note = note; this.tell(); }
  /** A brush with everything that was changed about it. */
  brush(id = this.tool.brush): Brush { const b = brushOf(id); return { ...b, ...this.tool.own[b.id] }; }
  tune(p: Partial<Brush>, id = this.tool.brush) { this.set((t) => { t.own[id] = { ...t.own[id], ...p }; }); }
  add(t: Thing, at = this.things.length) { this.things.splice(at, 0, t); this.active = t.id; this.tell(); return t; }
  private turn(id?: string) { const t = id && this.things.find((q) => q.id === id); if (t) t.turns++; }
  done(s: Step) { this.turn(s.id); this.next.forEach((x) => x.free?.()); this.next = []; this.past.push(s); let sum = 0; for (let i = this.past.length - 1; i >= 0; i--) { sum += this.past[i].bytes; if (sum > this.most && i < this.past.length - 1) { this.past.splice(0, i + 1).forEach((x) => x.free?.()); break; } } this.forms++; if (s.id) this.onForm(s.id); this.tell(); }
  undo() { const s = this.past.pop(); if (!s) return false; s.swap(); this.next.push(s); this.after(s); return true; }
  redo() { const s = this.next.pop(); if (!s) return false; s.swap(); this.past.push(s); this.after(s); return true; }
  private after(s: Step) { this.turn(s.id); this.forms++; if (s.id) { if (this.things.some((t) => t.id === s.id)) this.active = s.id; this.onForm(s.id); } this.tell(); }

  /* ---------- ways to remember ---------- */
  private worked?: Form; /** A stroke needs room beside the form. Only the last one that was worked on keeps it. */ begun(f: Form) { if (this.worked && this.worked !== f && !this.worked.gone) this.core.x.mesh_rest(this.worked.m); this.worked = f; }
  /** What the last stroke touched, as a step. Nothing if it touched nothing. */
  stroke(t: Thing, name: string): boolean {
    const f = t.form, c = this.core, n = c.x.stroke_many(f.m); if (!n) return false; let idx!: Uint32Array, pos!: Float32Array, col!: Uint32Array; c.lend(n * 20, (p) => { c.x.stroke_take(f.m, p, p + n * 4, p + n * 16); idx = c.u(p, n).slice(); pos = c.f(p + n * 4, n * 3).slice(); col = c.u(p + n * 16, n).slice(); }); const level = t.at;
    this.done({ name, id: t.id, bytes: n * 20, swap: () => { this.go(t, level); c.lend(n * 20, (p) => { c.u(p, n).set(idx); c.f(p + n * 4, n * 3).set(pos); c.u(p + n * 16, n).set(col); c.x.stroke_swap(t.form.m, p, p + n * 4, p + n * 16, n); pos = c.f(p + n * 4, n * 3).slice(); col = c.u(p + n * 16, n).slice(); }); } }); return true;
  }
  /** Runs something that only moves or colours points. */
  touch(t: Thing, name: string, fn: (m: number) => void) { this.core.x.stroke_begin(t.form.m); fn(t.form.m); this.core.x.commit(t.form.m); if (!this.stroke(t, name)) this.tell(); }
  private static weigh = (x: Plain) => Object.values(x).reduce((a, b) => a + (b as Uint8Array).byteLength, 0);
  /** Runs something that can change anything about the levels, and keeps how all of them were. */
  whole(t: Thing, name: string, fn: () => void | false): boolean {
    let was = { all: t.levels.map((f) => f.plain()), at: t.at, stored: t.stored, round: [...t.round], coats: t.coats, beads: t.beads, hair: t.hair }; if (fn() === false) return false;
    this.done({ name, id: t.id, bytes: was.all.reduce((a, x) => a + Desk.weigh(x), 0), swap: () => { const now = { all: t.levels.map((f) => f.plain()), at: t.at, stored: t.stored, round: [...t.round], coats: t.coats, beads: t.beads, hair: t.hair }; t.levels.forEach((f) => f.free()); t.levels = was.all.map((x) => this.core.form(x, false)); t.at = was.at; t.stored = was.stored; t.round = was.round; t.coats = was.coats; t.beads = was.beads; t.hair = was.hair; was = now; } }); return true;
  }
  /** Runs something that only changes groups or what is hidden. */
  faces(t: Thing, name: string, fn: (m: number) => void) { const f = t.form, level = t.at; let g = f.g.slice(), h = f.fl.slice(); fn(f.m); this.done({ name, id: t.id, bytes: g.length * 3, swap: () => { this.go(t, level); const q = t.form, a = q.g.slice(), b = q.fl.slice(); q.g.set(g); q.fl.set(h); this.core.x.mesh_all(q.m, 96); g = a; h = b; } }); }
  /** Runs something that changes masks. */
  masks(t: Thing, name: string, fn: (m: number) => void) { const f = t.form, level = t.at, take = (q: Form) => { const c = q.c, o = new Uint8Array(q.many); for (let i = 0; i < o.length; i++) o[i] = c[i * 4 + 3]; return o; }; let was = take(f); fn(f.m); this.done({ name, id: t.id, bytes: was.length, swap: () => { this.go(t, level); const q = t.form, now = take(q), c = q.c; for (let i = 0; i < was.length; i++) c[i * 4 + 3] = was[i]; this.core.x.mesh_all(q.m, 2); was = now; } }); }
  /** Things came, went or changed places. */
  list(name: string, fn: () => void) { let was = { l: [...this.things], a: this.active }; fn(); this.done({ name, bytes: 1000, swap: () => { const now = { l: [...this.things], a: this.active }; this.things = was.l; this.active = was.a; was = now; } }); }
  /** Puts another form in the place of the one in use, with its levels gone. */
  become(t: Thing, f: Form) { t.levels.forEach((x) => x.free()); t.levels = [f]; t.at = 0; t.round = []; t.coats = undefined; t.stored = undefined; t.beads = undefined; t.hair = undefined; }
  /** Where the masks are: how many points hold on. */
  masked(t: Thing) { const c = t.form.c; let n = 0; for (let i = 3; i < c.length; i += 4) if (c[i]) n++; return n; }

  /* ---------- levels of detail ---------- */
  /** Goes to another level. What was done on one shows on all the others. */
  go(t: Thing, n: number) { n = Math.max(0, Math.min(t.levels.length - 1, n)); if (n === t.at) return; const x = this.core.x; while (t.at > n) { if (t.came.get(t.form) !== t.turns) x.level_down(t.levels[t.at - 1].m, t.levels[t.at].m, t.round[t.at - 1] === false ? 0 : 1); t.at--; } while (t.at < n) { x.level_up(t.levels[t.at].m, t.levels[t.at + 1].m, t.round[t.at] === false ? 0 : 1); t.at++; t.came.set(t.form, t.turns); } for (const f of t.levels) if (f !== t.form) x.mesh_rest(f.m); }
  level(n: number) { const t = this.thing; if (!t || n === t.at) return; this.go(t, n); this.forms++; this.tell(); }
  divide(round = true) { const t = this.thing; if (!t) return; if (t.coats?.list.length && t.at === t.levels.length - 1) { this.say('Bake the layers first. They belong to this level.'); return; } if (t.at < t.levels.length - 1) return this.level(t.levels.length - 1); const m = this.core.x.divide(t.form.m, round ? 1 : 0); t.levels.push(new Form(this.core, m)); t.round[t.at] = round; t.at++; const all = t.levels.length;
    this.done({ name: 'Divide', id: t.id, bytes: 0, swap: () => { if (t.levels.length === all) { this.go(t, all - 2); t.levels.pop()!.free(); } else { this.go(t, all - 2); t.levels.push(new Form(this.core, this.core.x.divide(t.form.m, round ? 1 : 0))); t.at++; } } }); }
  /** Forgets the levels below or above this one. */
  dropLevels(which: 'lower' | 'higher') { const t = this.thing; if (!t || (which === 'lower' ? !t.at : t.at === t.levels.length - 1)) return; this.whole(t, which === 'lower' ? 'Delete lower levels' : 'Delete higher levels', () => { const cut = which === 'lower' ? t.levels.splice(0, t.at) : t.levels.splice(t.at + 1); if (which === 'lower') { t.round.splice(0, t.at); t.at = 0; } else t.round.splice(t.at); cut.forEach((f) => f.free()); }); }
  /** Finds a level below the lowest one, if there can be one. */
  rebuild() { const t = this.thing; if (!t) return false; const at = t.at; this.go(t, 0); const ok = this.whole(t, 'Rebuild a lower level', () => { const m = this.core.x.undivide(t.levels[0].m); if (!m) return false; t.levels[0].made++; t.levels.unshift(new Form(this.core, m)); t.round.unshift(true); t.at = 1; this.go(t, 1); return undefined; }); if (!ok) { this.go(t, at); this.say('There is no lower level to find in this form'); } else this.level(t.at); return ok; }
}
