import type { Key } from '../tools/media/keys';
import { uid, walk, type Clip, type Doc, type Node, type Page, type Tap } from './model';

/* The state graph of a page or a layer: where one can be, and what leads from one place to the next. This file knows what a graph
   is made of, how a new one looks, and what is wrong with one. `staterun.ts` runs it. */

/** How a number or a change of state goes from one end to the other. */
export type Ease = Pick<Key, 'how' | 'bend' | 'out' | 'into'>;
/** Gives a variable a new value. `to` is a value, or a formula that begins with `=`. */
export interface SetTo { name: string; to: string; /** Seconds it takes to get there. */ long?: number; ease?: Ease; /** Passes only whole numbers on the way. Without it, when both ends are whole. */ whole?: boolean }
/** Something that is done: all that a click on a layer could do already, and what only a graph can. */
export type Act = Tap | ({ do: 'set' } & SetTo) | { do: 'skip' } | { do: 'pause' | 'go' | 'stop' | 'jump'; /** The clip. */ to: string; /** Where in it, in seconds. */ t?: number } | { do: 'event'; /** The arrow. */ to: string };
/** A moment something else has: a clip, a state, a frame, a part or a marker, by its id. */
export interface When { of: string; is: 'begins' | 'ends' | /** The first part of a split timeline has ended. */ 'first'; /** Seconds later, or earlier below zero. */ s?: number; /** How far it has to have played, in per cent, instead of its beginning or end. */ part?: number }
export type Trigger =
  | { is: 'tap'; /** The layer, or `page` for the empty page. Without one, the layer whose graph it is. */ of?: string; n?: 1 | 2 | 3 }
  | { is: 'hold' | 'down' | 'up' | 'out'; of?: string } | { is: 'over'; of?: string; /** Where there is no pointer to come on, a tap does not count as one. */ strict?: boolean }
  | { is: 'key'; key: string } | { is: 'next' | 'back' | 'arrive' } | { is: 'leave'; /** Only on the way to this page. */ of?: string }
  | { is: 'after'; s: number } | ({ is: 'when' } & { at: When });
/** One row of a router. */
export interface Rule { what: 'from' | 'visits' | 'came' | 'time' | 'state' | 'variable' | 'value'; /** The variable, or a path such as `Red.x`. */ name?: string; is: 'is' | 'not' | 'more' | 'less' | 'of'; /** Pages by their id. */ to: string | string[] }
export interface Part { id: string; name: string; /** The tracks of the clip that are in it. */ on: string[]; /** Split once more. */ parts?: Part[] }
export interface Way { id: string; name: string; /** How likely it is, next to the others. */ w: number }
interface Base { id: string; name: string; x: number; y: number; /** The frame it lies in. */ in?: string }
export interface State extends Base { kind: 'state'; arrive?: Act[]; during?: Act[]; leave?: Act[]; /** 1 as made. Below zero it runs backwards. */ speed?: number; /** Plays this step of the page's own movements: 0 as it opens, then one for every click. */ step?: number }
export interface Router extends Base { kind: 'router'; rows?: Rule[]; /** One row is enough. */ any?: boolean; /** Instead of rows. */ if?: string }
export interface Random extends Base { kind: 'random'; ways: Way[]; /** Not the same twice in a row, or each once before any comes again. */ fresh?: 'again' | 'each' }
export interface Setter extends Base, Omit<SetTo, 'name'> { kind: 'set'; /** What the piece is called. The variable is `field`. */ field: string }
export interface Frame extends Base { kind: 'frame'; /** Where one arrives. */ first?: string; w?: number; h?: number }
export interface Repeat extends Base { kind: 'repeat'; first?: string; times?: number; /** Or until this is so. */ until?: string; w?: number; h?: number }
export interface Split extends Base { kind: 'split'; clip: string; parts: Part[]; over?: boolean; speed?: number }
export interface Do extends Base { kind: 'do'; acts: Act[] }
export interface Plain extends Base { kind: 'entry' | 'exit' | 'any' }
export type Piece = State | Router | Random | Setter | Frame | Repeat | Split | Do | Plain;
export interface Arrow {
  id: string; name?: string; from: string; /** The socket it leaves by: `true` or `false`, a way of Random, a row of Entry (`start`, a page, or `else`). */ out?: string; /** Without one, it only does something and one stays. */ to?: string; /** The page behind the exit. Without one, the next. */ into?: string;
  /** Any of these sets it off. With none, the end of the state does, or the moment its condition comes true. */ on?: Trigger[]; after?: When; before?: When; if?: string; /** Seconds. Below zero, that much before an end that is known. */ wait?: number;
  /** How long the old state blends into the new one. */ long?: number; ease?: Ease; /** While something still plays: wait for it, take over, or let it be. */ busy?: 'wait' | 'over' | 'ignore'; often?: 'once' | 'turns'; /** The tap goes on to what lies around. */ pass?: boolean; do?: Act[]; off?: boolean;
}
/** Arrows higher up win. */
export interface States { pieces: Piece[]; arrows: Arrow[]; /** Where a layer's graph begins. */ first?: string }

export const isBox = (p?: Piece): p is Frame | Repeat => p?.kind === 'frame' || p?.kind === 'repeat';
/** Pointing at something and pressing it answer at once. */
export const takesOver = (a: Arrow) => (a.busy ? a.busy === 'over' : !!a.on?.length && a.on.every((t) => t.is === 'over' || t.is === 'out' || t.is === 'down' || t.is === 'up'));
export const pieceOf = (g: States, id?: string) => (id ? g.pieces.find((p) => p.id === id) : undefined);
/** The frames around a piece, from the inside out. */
export function framesOf(g: States, id?: string): (Frame | Repeat)[] { const l: (Frame | Repeat)[] = []; let p = pieceOf(g, id); while (p?.in) { const f = pieceOf(g, p.in); if (!isBox(f) || l.includes(f)) break; l.push(f); p = f; } return l; }
/** Where one is, once inside a frame. */
export function firstIn(g: States, f: Frame | Repeat): Piece | undefined { const l = g.pieces.filter((p) => p.in === f.id && p.kind !== 'any'), ids = new Set(l.map((p) => p.id)); return l.find((p) => p.id === f.first) ?? l.find((p) => !g.arrows.some((a) => a.to === p.id && ids.has(a.from))) ?? l[0]; }
/** Where the graph of a layer begins. */
export function firstOf(g: States): Piece | undefined { const l = g.pieces.filter((p) => !p.in && p.kind !== 'any' && p.kind !== 'entry' && p.kind !== 'exit'); return l.find((p) => p.id === g.first) ?? l.find((p) => p.kind === 'state' && !g.arrows.some((a) => a.to === p.id)) ?? l.find((p) => p.kind === 'state') ?? l[0]; }

/* ---------- making one ---------- */
const at = (x: number, y: number) => ({ x, y });
export const freeAs = (l: { name: string }[], name: string) => { let s = name, i = 2; while (l.some((x) => x.name === s)) s = `${name} ${i++}`; return s; };
/** Next, or a tap on the empty page, brings what runs to its end. Every new page begins with this. */
export function skipping(): States { const any: Piece = { id: uid('g'), name: 'From anywhere', kind: 'any', ...at(0, 260) }, skip: Piece = { id: uid('g'), name: 'Skip', kind: 'do', acts: [{ do: 'skip' }], ...at(260, 260) }; return { pieces: [any, skip], arrows: [{ id: uid('a'), from: any.id, to: skip.id, on: [{ is: 'next' }, { is: 'tap', of: 'page' }] }] }; }
/** The graph of a page. What it has already becomes states: how it opens, then one for every click, joined by Next. */
export function graphOf(steps = 0): States {
  const g = skipping(), put = (p: Piece) => { g.pieces.push(p); return p.id; }, go = (a: Omit<Arrow, 'id'>) => { g.arrows.push({ id: uid('a'), ...a }); };
  const entry = put({ id: uid('g'), name: 'Entry', kind: 'entry', ...at(0, 0) }), router = put({ id: uid('g'), name: 'Router', kind: 'router', rows: [], ...at(220, 0) }), open = put({ id: uid('g'), name: 'In', kind: 'state', step: 0, ...at(440, 0) }), rest = put({ id: uid('g'), name: 'Content', kind: 'state', ...at(660, 0) });
  go({ from: entry, to: router }); go({ from: router, out: 'true', to: open }); go({ from: router, out: 'false', to: rest }); go({ from: open, to: rest });
  let last = rest; for (let i = 1; i <= steps; i++) { const s = put({ id: uid('g'), name: `Click ${i}`, kind: 'state', step: i, ...at(660 + i * 220, 0) }); go({ from: last, to: s, on: [{ is: 'next' }] }); last = s; }
  const exit = put({ id: uid('g'), name: 'Exit', kind: 'exit', ...at(880 + steps * 220, 0) }); go({ from: last, to: exit, on: [{ is: 'next' }] }); return g;
}

/* ---------- who points at what ---------- */
/** Everything on a page that has a graph, the page first. */
export function graphsOn(p: Page): { of: string; g: States; node?: Node }[] { const l: { of: string; g: States; node?: Node }[] = p.states ? [{ of: p.id, g: p.states }] : []; walk(p.nodes, (n) => { if (n.states) l.push({ of: n.id, g: n.states, node: n }); }); return l; }
export const hasGraph = (p: Page) => { let hit = !!p.states; if (!hit) walk(p.nodes, (n) => { if (n.states) hit = true; }); return hit; };
export const partsOf = (l: Part[]): Part[] => l.flatMap((p) => [p, ...partsOf(p.parts ?? [])]);
export const actsOf = (g: States): Act[] => [...g.pieces.flatMap((p) => (p.kind === 'state' ? [...(p.arrive ?? []), ...(p.during ?? []), ...(p.leave ?? [])] : p.kind === 'do' ? p.acts : [])), ...g.arrows.flatMap((a) => a.do ?? [])];
/** The clips a graph plays. */
export const clipsIn = (g?: States): string[] => (g ? [...actsOf(g).flatMap((a) => (a.do === 'clip' && a.to ? [a.to] : [])), ...g.pieces.flatMap((p) => (p.kind === 'split' ? [p.clip] : []))] : []);
/** What a graph refers to outside of itself and inside, each with the piece or arrow that does. */
export function refsIn(g: States): { by: string; to: string; as: 'clip' | 'page' | 'layer' | 'moment' | 'arrow' | 'variable' }[] {
  const l: ReturnType<typeof refsIn> = [], put = (by: string, as: (typeof l)[number]['as'], to?: string) => { if (to) l.push({ by, as, to }); };
  const acts = (by: string, a: Act[] = []) => { for (const x of a) if (x.do === 'set') put(by, 'variable', x.name); else if (x.do === 'event') put(by, 'arrow', x.to); else if (x.do === 'page') put(by, 'page', x.to); else if (x.do === 'clip') { put(by, 'clip', x.to); put(by, 'layer', x.on); } else if (x.do === 'pause' || x.do === 'go' || x.do === 'stop' || x.do === 'jump') put(by, 'clip', x.to); };
  for (const p of g.pieces) { if (p.kind === 'state') { acts(p.id, p.arrive); acts(p.id, p.during); acts(p.id, p.leave); } else if (p.kind === 'do') acts(p.id, p.acts); else if (p.kind === 'set') put(p.id, 'variable', p.field); else if (p.kind === 'split') put(p.id, 'clip', p.clip); else if (p.kind === 'router' && !p.if) for (const r of p.rows ?? []) if (r.what === 'from') for (const t of [r.to].flat()) put(p.id, 'page', t); else if (r.what === 'variable') put(p.id, 'variable', r.name); }
  for (const a of g.arrows) { acts(a.id, a.do); put(a.id, 'page', a.into); put(a.id, 'moment', a.after?.of); put(a.id, 'moment', a.before?.of); if (a.out && a.out !== 'start' && a.out !== 'else' && pieceOf(g, a.from)?.kind === 'entry') put(a.id, 'page', a.out); for (const t of a.on ?? []) if (t.is === 'when') put(a.id, 'moment', t.at.of); else if (t.is === 'leave') put(a.id, 'page', t.of); else if ('of' in t && t.of !== 'page') put(a.id, 'layer', t.of); }
  return l;
}
const PAGE = 'page';
/** What a graph refers to that is no longer there. */
export function broken(d: Doc, g: States) {
  const layers = new Set<string>([PAGE]), pages = new Set(d.pages.map((p) => p.id)), clips = new Set(d.clips?.map((c) => c.id)), moments = new Set(clips), arrows = new Set<string>(), names = new Set(d.fields.map((f) => f.name)); d.clips?.forEach((c) => c.marks?.forEach((m) => moments.add(m.id)));
  for (const p of d.pages) { walk(p.nodes, (n) => { layers.add(n.id); }); p.time?.marks?.forEach((m) => moments.add(m.id)); for (const { g: x } of graphsOn(p)) { x.arrows.forEach((a) => arrows.add(a.id)); x.pieces.forEach((q) => { moments.add(q.id); if (q.kind === 'split') partsOf(q.parts).forEach((k) => moments.add(k.id)); }); } }
  const has = { layer: layers, page: pages, clip: clips, moment: moments, arrow: arrows, variable: names }; return refsIn(g).filter((r) => !has[r.as].has(r.to));
}
const swap = <T,>(x: T, to: (id: string) => string | undefined): T => { if (typeof x === 'string') return (to(x) ?? x) as T; if (Array.isArray(x)) { const l = x.map((v) => swap(v, to)); return (l.some((v, i) => v !== x[i]) ? l : x) as T; } if (!x || typeof x !== 'object') return x; let o = x as Record<string, unknown>; for (const [k, v] of Object.entries(o)) { if (k === 'name') continue; const w = swap(v, to); if (w !== v) { if (o === (x as unknown)) o = { ...o }; o[k] = w; } } return o as T; };
/** Points a graph at other layers, clips or pages. What stays the same stays the very same object. */
export const repointed = (g: States, to: (id: string) => string | undefined): States => swap(g, to);
/** The same graph with ids of its own, for something that was copied. `to` takes them down, so that others can follow. */
export function renewed(g: States, to: Map<string, string>): States { for (const p of g.pieces) { to.set(p.id, uid('g')); if (p.kind === 'split') partsOf(p.parts).forEach((k) => to.set(k.id, uid('g'))); if (p.kind === 'random') p.ways.forEach((w) => to.set(w.id, uid('g'))); } for (const a of g.arrows) to.set(a.id, uid('a')); return repointed(g, (id) => to.get(id)); }
/** The graphs of layers that were just copied, with ids of their own. `to` knows the new ids of the layers. */
export function graphsAlong(nodes: Node[], to: Map<string, string>): Node[] {
  let any = false; walk(nodes, (n) => { if (n.states) { any = true; renewed(n.states, to); } }); if (!any) return nodes;
  const go = (l: Node[]): Node[] => l.map((n) => { const m = n.type === 'group' ? { ...n, kids: go(n.kids) } : n; return m.states ? { ...m, states: repointed(m.states, (id) => to.get(id)) } : m; }); return go(nodes);
}
/** A variable got another name. Formulas are looked after elsewhere. */
export function renamedIn(d: Doc, was: string, name: string): Doc {
  const acts = (l?: Act[]) => (l?.some((a) => a.do === 'set' && a.name === was) ? l.map((a) => (a.do === 'set' && a.name === was ? { ...a, name } : a)) : l), one = (g?: States): States | undefined => { if (!g || !refsIn(g).some((r) => r.as === 'variable' && r.to === was)) return g; return { ...g, arrows: g.arrows.map((a) => (a.do ? { ...a, do: acts(a.do) } : a)), pieces: g.pieces.map((p): Piece => (p.kind === 'state' ? { ...p, ...(p.arrive && { arrive: acts(p.arrive) }), ...(p.during && { during: acts(p.during) }), ...(p.leave && { leave: acts(p.leave) }) } : p.kind === 'do' ? { ...p, acts: acts(p.acts)! } : p.kind === 'set' && p.field === was ? { ...p, field: name } : p.kind === 'router' && p.rows ? { ...p, rows: p.rows.map((r) => (r.what === 'variable' && r.name === was ? { ...r, name } : r)) } : p)) }; };
  const nodes = (l: Node[]): Node[] => { let hit = false; const o = l.map((n) => { let m = n; const g = one(n.states); if (g !== n.states) m = { ...m, states: g } as Node; if (m.type === 'group') { const kids = nodes(m.kids); if (kids !== m.kids) m = { ...m, kids }; } if (m !== n) hit = true; return m; }); return hit ? o : l; };
  let hit = false; const pages = d.pages.map((p) => { const g = one(p.states), l = nodes(p.nodes); if (g === p.states && l === p.nodes) return p; hit = true; return { ...p, nodes: l, ...(g && { states: g }) }; }); return hit ? { ...d, pages } : d;
}

/* ---------- the way in and out of a page ---------- */
/** The pages that lead to each other: by order, and by what is clicked. */
export function waysOf(d: Doc, order: Page[]): { from: string; to: string }[] {
  const l: { from: string; to: string }[] = [], put = (from: string, to?: string) => { if (to && from !== to && d.pages.some((p) => p.id === to) && !l.some((w) => w.from === from && w.to === to)) l.push({ from, to }); };
  order.forEach((p, i) => { put(p.id, order[i + 1]?.id); const act = (a?: Act) => { if (a?.do === 'page') put(p.id, a.to); else if (a?.do === 'first') put(p.id, order[0]?.id); else if (a?.do === 'last') put(p.id, order[order.length - 1]?.id); }; walk(p.nodes, (n) => act(n.tap)); for (const { g } of graphsOn(p)) { actsOf(g).forEach(act); g.arrows.forEach((a) => put(p.id, a.into)); } }); return l;
}
/** The rows of Entry: the first page begins with `start`, and `else` is everything that has no row. */
export const entryRows = (d: Doc, order: Page[], page: string): string[] => [...(order[0]?.id === page ? ['start'] : []), ...waysOf(d, order).filter((w) => w.to === page).map((w) => w.from), 'else'];
export const exitRows = (d: Doc, order: Page[], page: string): string[] => waysOf(d, order).filter((w) => w.from === page).map((w) => w.to);

/* ---------- what is wrong ---------- */
const clipLong = (d: Doc, id?: string) => { const c: Clip | undefined = d.clips?.find((x) => x.id === id); return !c ? 0 : c.loop ? 0 : Math.max(0, c.len - Math.max(0, c.start ?? 0)); };
/** Whether being in a piece takes any time by itself. */
export function takesTime(d: Doc, p: Piece, page?: Page): boolean {
  if (p.kind === 'state') return (p.arrive ?? []).some((a) => a.do === 'clip' && clipLong(d, a.to) > 0) || (p.leave ?? []).some((a) => a.do === 'clip' && clipLong(d, a.to) > 0) || (p.step !== undefined && (p.step > 0 || !page || !!page.time || page.nodes.some((n) => !!n.show?.in)));
  if (p.kind === 'split') return clipLong(d, p.clip) > 0; return p.kind === 'set' ? !!p.long : false;
}
const waitsAt = (a: Arrow) => !!a.on?.length || (a.wait ?? 0) > 0 || (a.long ?? 0) > 0;
/** Where an arrow without a trigger can lead at once, and whether that hangs on a condition. */
function onward(g: States, p: Piece): { a?: Arrow; to: string; maybe: boolean }[] {
  const l: { a?: Arrow; to: string; maybe: boolean }[] = []; if (isBox(p)) { const f = firstIn(g, p); if (f) l.push({ to: f.id, maybe: false }); return l; }
  for (const from of [p, ...framesOf(g, p.id)]) { for (const a of g.arrows) if (a.from === from.id && a.to && !a.off && !waitsAt(a)) l.push({ a, to: a.to, maybe: !!a.if || !!a.after || p.kind === 'router' || p.kind === 'random' }); if (from !== p && from.kind === 'repeat') { const f = firstIn(g, from); if (f) l.push({ to: f.id, maybe: true }); } } return l;
}
/** A circle in which nothing waits, neither for the viewer nor for time. `never`: it cannot end. `maybe`: a condition decides. */
export function circleWith(d: Doc, g: States, a: Pick<Arrow, 'from' | 'to'> & Partial<Arrow>, page?: Page): { ends: 'never' | 'maybe'; over: string[] } | null {
  if (!a.to || waitsAt(a as Arrow) || a.off) return null; const now: States = { ...g, arrows: [...g.arrows.filter((x) => x.id !== a.id), { id: a.id ?? '', ...a } as Arrow] }, start = pieceOf(now, a.from); if (!start || start.kind === 'any' || start.kind === 'entry') return null;
  let best: { ends: 'never' | 'maybe'; over: string[] } | null = null; const goal = isBox(start) ? new Set(now.pieces.filter((p) => framesOf(now, p.id).includes(start)).map((p) => p.id).concat(start.id)) : new Set([start.id]);
  const go = (id: string, maybe: boolean, way: string[]) => { if (best?.ends === 'never') return; const p = pieceOf(now, id); if (!p || way.includes(id)) return; if (goal.has(id) && (!isBox(start) || !isBox(p))) { if (!takesTime(d, p, page)) best = maybe && best ? best : { ends: maybe ? 'maybe' : 'never', over: [...way, id] }; return; } if (takesTime(d, p, page)) return; for (const o of onward(now, p)) go(o.to, maybe || o.maybe, [...way, id]); };
  go(a.to, !!a.if || !!a.after || start.kind === 'router' || start.kind === 'random', []); return best;
}
/** All circles a graph has already. */
export const circlesIn = (d: Doc, g: States, page?: Page) => g.arrows.flatMap((a) => { const c = circleWith(d, g, a, page); return c ? [{ arrow: a.id, ...c }] : []; });
/** The names a formula speaks of, in small letters. */
const names = (d: Doc, t?: string) => { if (!t?.startsWith('=')) return []; const s = t.replace(/"[^"]*"/g, ' ').toLowerCase(); return d.fields.map((f) => f.name).filter((n) => { const k = n.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); return new RegExp(`(?<![\\p{L}\\p{N}_.])(?:@?'?${k}'?)(?![\\p{L}\\p{N}_(])`, 'u').test(s); }); };
/** Arrows that wait for a value, set another, and so set each other off in a circle. They belong to different graphs or to one. */
export function valueCircles(d: Doc): string[][] {
  const l: { id: string; reads: string[]; writes: string[] }[] = [];
  for (const p of d.pages) for (const { g } of graphsOn(p)) for (const a of g.arrows) {
    if (a.off || a.on?.length || !a.if) continue; const writes = new Set<string>(), seen = new Set<string>(), acts = (x: Act[] = []) => x.forEach((k) => { if (k.do === 'set') writes.add(k.name); }); acts(a.do);
    const go = (id?: string) => { const q = pieceOf(g, id); if (!q || seen.has(q.id)) return; seen.add(q.id); if (q.kind === 'set') writes.add(q.field); else if (q.kind === 'do') acts(q.acts); else if (q.kind === 'state') acts(q.arrive); if (!takesTime(d, q, p)) for (const o of onward(g, q)) if (!o.a?.if) { acts(o.a?.do); go(o.to); } }; go(a.to); if (writes.size) l.push({ id: a.id, reads: names(d, a.if), writes: [...writes] });
  }
  const out: string[][] = [], done = new Set<string>(); const go = (a: (typeof l)[number], way: string[]) => { const i = way.indexOf(a.id); if (i >= 0) { const c = way.slice(i), key = [...c].sort().join(); if (!done.has(key)) { done.add(key); out.push(c); } return; } for (const b of l) if (a.writes.some((w) => b.reads.includes(w))) go(b, [...way, a.id]); }; if (l.length < 60) l.forEach((a) => go(a, [])); return out;
}
/** Pieces nothing leads to. `layer` says that it is the graph of one, which has no entry. */
export function strayIn(g: States, layer = false): string[] {
  const seen = new Set<string>(), go = (id?: string) => { const p = pieceOf(g, id); if (!p || seen.has(p.id)) return; seen.add(p.id); for (const f of framesOf(g, p.id)) if (!seen.has(f.id)) { seen.add(f.id); g.arrows.forEach((a) => { if (a.from === f.id) go(a.to); }); g.pieces.forEach((q) => { if (q.kind === 'any' && q.in === f.id) go(q.id); }); } if (isBox(p)) go(firstIn(g, p)?.id); for (const a of g.arrows) if (a.from === p.id && !a.off) go(a.to); };
  for (const p of g.pieces) if ((p.kind === 'any' && !p.in) || p.kind === 'entry') go(p.id); if (layer) go(firstOf(g)?.id); return g.pieces.filter((p) => !seen.has(p.id) && p.kind !== 'exit' && p.kind !== 'any').map((p) => p.id);
}
/** Moments that wait for each other and so never come: A opens after B, and B after A. */
export function deadlocks(g: States): string[][] {
  const by = new Map<string, Arrow[]>(); for (const a of g.arrows) if (a.to) by.set(a.to, [...(by.get(a.to) ?? []), a]); const needs = (id: string) => { const l = by.get(id) ?? []; if (!l.length) return []; const each = l.map((a) => [a.after?.of, ...(a.on?.length === 1 && a.on[0].is === 'when' ? [a.on[0].at.of] : [])].filter((x): x is string => !!x && !!pieceOf(g, x))); return each.some((x) => !x.length) ? [] : [...new Set(each.flat())]; };
  const out: string[][] = [], done = new Set<string>(), go = (id: string, way: string[]) => { const i = way.indexOf(id); if (i >= 0) { const c = way.slice(i), key = [...c].sort().join(); if (!done.has(key)) { done.add(key); out.push(c); } return; } for (const n of needs(id)) go(n, [...way, id]); }; g.pieces.forEach((p) => go(p.id, [])); return out;
}
