import { T } from './strings';
import { useSyncExternalStore } from 'react';
import { assets } from './assets';
import { follow, type Names } from '../tools/media/names';
import { assetsOf, find, make, mapNodes, uid, walk, type Doc, type Mark, type Mode, type Node, type Page, type Rect, type Span } from './model';
import { carried, twinned } from './twins';
import { lively } from './alive';
import { clipped } from './clips';
import { keyed, moment, poseDoc } from './time';
import { relay, whereNow } from './written';
import { merged } from '../tools/video/model';

export type Tool = 'select' | 'hand' | 'text' | 'rect' | 'ellipse' | 'polygon' | 'star' | 'line' | 'arrow' | 'pen' | 'pencil' | 'highlight' | 'whiteout' | 'redact' | 'table' | 'field' | 'check' | 'brush' | 'eraser' | 'blur' | 'bucket' | 'wand' | 'gradient' | 'pick' | 'crop' | 'nodes' | More;
/** Tools of the full image studio. */
export type More = 'marquee' | 'oval' | 'lasso' | 'quick' | 'magic' | 'clone' | 'heal' | 'smudge' | 'mixer' | 'melt' | 'dodge' | 'burn' | 'sponge' | 'sharpen' | 'zoom' | 'frame' | 'page' | 'measure' | /** On sewing patterns. */ 'sew' | 'dart';
/** Everything a brush can do. Whatever is left out keeps its plain value. */
export interface Brush {
  size: number; hard: number; /** How strong the whole stroke is. */ flow: number; tolerance: number; name?: string;
  /** Distance between two marks, as a part of the size. */ space?: number; /** The magic wand takes that colour everywhere. */ apart?: boolean; saturate?: boolean;
  tip?: string; round?: number; angle?: number; turn?: 'fixed' | 'stroke' | 'pen' | 'random';
  scatter?: number; count?: number; sizeJit?: number; angleJit?: number; roundJit?: number; flowJit?: number;
  /** How much paint each mark leaves. */ build?: number; /** Keeps spraying while the pointer rests. */ air?: boolean;
  /** Pen pressure changes the size, and the paint. */ pressure?: boolean; penFlow?: boolean; least?: number; speed?: number; taperIn?: number; taperOut?: number; /** Steadies the hand. */ smooth?: number;
  hueJit?: number; satJit?: number; lightJit?: number; second?: number; wet?: number; edge?: number;
  /** Which tool it belongs to, if not the plain brush. */ as?: 'mixer' | 'melt' | 'smudge'; /** How much fresh paint the mixing brush takes. */ load?: number; /** It runs dry after so many brush sizes. */ dry?: number; /** Picks up from all layers together. */ every?: boolean; /** Keeps its dirt for the next stroke. */ dirty?: boolean; /** What the blending brush blends. */ melt?: 'both' | 'edge' | 'tone';
  paper?: string; grain?: number; paperSize?: number; mode?: string; /** Paints only where there is paint already. */ lock?: boolean; /** A second tip that takes turns with the first. */ next?: string; /** Glows round a bright middle. */ halo?: number; /** Colours of its own, and what picks among them: how far along, how hard, how high, or chance. */ colors?: string[]; pick?: 'way' | 'press' | 'rise' | 'random'; cycle?: number; /** How far marks fly up, shrinking, in brush sizes. */ rise?: number; /** Which way marks scatter. */ axis?: 'all' | 'across' | 'x' | 'y'; /** Threads to earlier parts of the stroke, in brush sizes, and how they run. */ web?: number; threads?: 'web' | 'fur'; /** Winds round the stroke: how far out, how long a turn is, and how many strands. */ orbit?: number; wave?: number; strands?: number; /** A pen held flat paints wider and lighter. */ tilt?: number; /** Pressing hard scatters further. */ penScatter?: boolean; /** Holding still at the end turns the stroke into a clean shape. */ neat?: boolean;
}
/** Selected pixels, drawn over the whole page: opaque is selected. */
export interface Area { page: string; canvas: HTMLCanvasElement; edge: Path2D; /** What the canvas covers, in units of the page. */ box: Rect }
/** `type` writes over what was there and arrows go on to the next cell, `edit` changes it and arrows move among the letters. */
export interface Draft { r: number; c: number; t: string; was: string; how: 'type' | 'edit'; /** Where the caret goes next. */ at?: number; /** The place in the text that a click among the cells fills. */ home?: string; slot?: { a: number; b: number } }
export interface State {
  doc: Doc; page: string; sel: string[]; tool: Tool; mode: Mode; view: { x: number; y: number; z: number }; color: string; color2: string; brush: Brush;
  cell: { r: number; c: number } | null; editing: string | null; /** The letters chosen while a text is edited, and the look the next ones get. */ range?: { a: number; b: number; next?: Partial<Mark> } | null; left: 'pages' | 'layers' | 'fields'; card: string; past: number; future: number; saved: boolean; rev: number;
  /** Layer whose mask is painted on instead of its pixels. */ mask: string | null; area: Area | null; how: 'new' | 'add' | 'cut' | 'cross'; /** The brush paints the selected area instead of a layer. */ quick?: boolean; /** How a mask is shown while it is painted. */ seen?: 'off' | 'red' | 'grey'; /** The brush leaves lines that can be bent later, instead of pixels. */ asLines?: boolean;
  /** The cells chosen in a spreadsheet, the last stretch being the one worked on. `cell` is where it began. */ picks?: { id: string; at: Span[] } | null; /** What is being typed into a cell, before it counts. */ draft?: Draft | null;
}
export const newDoc = (name: string = T.untitled, pages: Page[] = [make.page()]): Doc => ({ id: uid('d'), name, pages, fields: [] });
const first = newDoc();
let s: State = { doc: first, page: first.pages[0].id, sel: [], tool: 'select', mode: 'pdf', view: { x: 0, y: 0, z: 1 }, color: '#293132', color2: '#f9dc5c', brush: { size: 24, hard: 0.8, flow: 1, tolerance: 32 }, cell: null, editing: null, left: 'layers', card: '', past: 0, future: 0, saved: true, rev: 0, mask: null, area: null, how: 'new', asLines: (() => { try { return localStorage.getItem('jpxo_image_lines') === '1'; } catch { return false; } })() };
type Snap = { doc: Doc; sel: string[]; page: string };
let past: Snap[] = [], future: Snap[] = [], lastKey = '', lastAt = 0;
const subs = new Set<() => void>();
export const get = () => s;
export const subscribe = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };
let steady: ((v: State['view'], s: State) => State['view']) | undefined;
/** Lets a kind of canvas say how far it may be moved. */
export const setSteady = (f: typeof steady) => { steady = f; };
export function set(p: Partial<State>) { if ('editing' in p && !('range' in p)) p = { ...p, range: null }; if (s.draft && p.page && p.page !== s.page && !('draft' in p)) p = { ...p, draft: null }; s = { ...s, ...p, rev: s.rev + 1 }; if (steady && (p.view || p.page || p.doc)) { const view = steady(s.view, s); if (view !== s.view) s.view = view; } subs.forEach((f) => f()); }
export const redraw = () => set({});
export const useStudio = <T,>(pick: (s: State) => T): T => useSyncExternalStore(subscribe, () => pick(s));

const weigh = (docs: Doc[]) => { const ids = new Set<string>(); for (const d of docs) for (const p of d.pages) { if (p.src) ids.add(p.src.asset); walk(p.nodes, (n) => assetsOf(n).forEach((id) => ids.add(id))); } return ids; };
/** Undo depth is bounded by steps and by pixel memory, since every paint stroke keeps a bitmap. */
function trim() {
  while (past.length > 200) past.shift();
  for (;;) {
    const keep = weigh([s.doc, ...past.map((p) => p.doc), ...future.map((p) => p.doc)]); let bytes = 0;
    for (const id of keep) { const a = assets.get(id); if (a?.canvas) bytes += a.w * a.h * 4; }
    if (bytes > 700e6 && past.length > 3) { past.splice(0, Math.ceil(past.length / 4)); continue; }
    for (const id of assets.keys()) if (!keep.has(id) && !fresh.has(id)) assets.delete(id);
    return;
  }
}
/** Assets created but not yet placed in the document. */
export const fresh = new Set<string>();
const namesOf = (pages: Page[]) => { const m: Names = new Map(); for (const p of pages) { m.set(p.id, p.name); walk(p.nodes, (n) => { m.set(n.id, n.name); }); } return m; };
/** Formulas follow a layer or a page that got another name. */
function calledAnew(made: Doc, was: Doc): Doc {
  if (made.pages === was.pages) return made; const old = new Set(was.pages), now = made.pages.filter((p) => !old.has(p)), then = new Set(made.pages), a = namesOf(was.pages.filter((p) => !then.has(p))), b = namesOf(now); let any = false; for (const [id, n] of b) if (a.has(id) && a.get(id) !== n) { any = true; break; }
  if (!any) return made; const fields = new Set(made.fields.map((f) => f.name)); return follow(made, a, namesOf(made.pages), (k) => fields.has(k));
}
/** What is selected may have gone to another page, or into the part of a paragraph that it now belongs to. */
function followed(doc: Doc, was: Doc, extra: Partial<State>): Partial<State> {
  if (!doc.boards?.some((b) => b.kind === 'text')) return {}; const page = extra.page ?? s.page, sel = extra.sel ?? s.sel, p = doc.pages.find((q) => q.id === page); if (p && sel.every((i) => find(p.nodes, i))) return {};
  const to = sel.flatMap((i) => whereNow(doc, was, i) ?? []), on = to[0]?.page ?? p?.id ?? doc.pages[Math.min(doc.pages.length - 1, Math.max(0, was.pages.findIndex((q) => q.id === page)))].id; return { page: on, sel: [...new Set(to.filter((t) => t.page === on).map((t) => t.id))] };
}
/** Apply an edit. Calls sharing a `key` within a second (or one gesture) fold into one undo step. */
export function edit(fn: (d: Doc) => Doc, key = '', extra: Partial<State> = {}) {
  const made = carried(twinned(fn(s.doc), s.doc), s.doc), doc = made === s.doc ? made : poseDoc(relay(clipped(keyed(lively(calledAnew(made, s.doc), s.doc), s.doc), s.doc), s.doc)); if (doc === s.doc) { if (Object.keys(extra).length) set(extra); return; }
  const now = performance.now(); const fold = key && key === lastKey && (now - lastAt < 1000 || key.startsWith('g:'));
  if (!fold) { past.push({ doc: s.doc, sel: s.sel, page: s.page }); future = []; if (past.length % 10 === 0 || !key) queueMicrotask(trim); }
  lastKey = key; lastAt = now; set({ doc, saved: false, past: past.length, future: 0, ...extra, ...followed(doc, s.doc, extra) });
}
/** Remembers this moment. What it gives back makes one undo of everything changed since. */
export const mark = () => { const was = past[past.length - 1]; return () => { const i = was ? past.indexOf(was) : -1; if ((!was || i >= 0) && past.length > i + 2) { past.splice(i + 2); set({ past: past.length }); } lastKey = ''; }; };
/** Several changes that one undo takes back. */
export function asOne<R>(run: () => R): R { const join = mark(), out = run(); join(); return out; }
export const endGesture = () => { lastKey = ''; };
function step(from: Snap[], to: Snap[]) { const n = from.pop(); if (!n) return; to.push({ doc: s.doc, sel: s.sel, page: s.page }); lastKey = ''; set({ ...n, doc: poseDoc(n.doc), editing: null, draft: null, cell: s.picks && n.page === s.page ? s.cell : null, saved: false, past: past.length, future: future.length }); }
export const undo = () => step(past, future);
export const redo = () => step(future, past);
/** Takes the last step back for good, as when a drag is called off. */
export const forget = () => { undo(); future.pop(); set({ future: future.length }); };
/** Every state that can be gone back to, the present one included, oldest first. */
export const timeline = () => ({ docs: [...past.map((p) => p.doc), s.doc, ...future.map((p) => p.doc).reverse()], now: past.length });
export function goTo(i: number) { while (past.length > i) undo(); while (past.length < i && future.length) redo(); }
/** Older files kept two graphs on a layer. */
const oneGraph = (d: Doc): Doc => { let any = false; d.pages.forEach((p) => walk(p.nodes, (n) => { any ||= !!n.comp; })); return any ? { ...d, pages: d.pages.map((p) => ({ ...p, nodes: mapNodes(p.nodes, merged) })) } : d; };
export function open(doc: Doc, mode: Mode = s.mode, extra: Partial<State> = {}) { past = []; future = []; lastKey = ''; moment.t = moment.live = 0; moment.playing = false; set({ doc: poseDoc(clipped(oneGraph(doc))), mode, page: doc.pages[0].id, sel: [], editing: null, cell: null, mask: null, area: null, quick: false, tool: 'select', past: 0, future: 0, saved: true, ...extra }); trim(); }

/** Makes a change that came from somewhere else to every step of undo as well, so that undoing leaves it alone. */
export function rebase(fn: (d: Doc) => Doc) {
  const on = (p: Snap) => ({ ...p, doc: fn(p.doc) }); past = past.map(on); future = future.map(on); const doc = fn(s.doc), page = doc.pages.find((p) => p.id === s.page) ?? doc.pages[0], gone = page.id !== s.page;
  set({ doc, ...(gone ? { page: page.id, sel: [], editing: null, cell: null, mask: null, area: null } : { sel: s.sel.every((i) => find(page.nodes, i)) ? s.sel : s.sel.filter((i) => find(page.nodes, i)), ...(s.editing && !find(page.nodes, s.editing) && { editing: null, cell: null }), ...(s.mask && !find(page.nodes, s.mask) && { mask: null }) }) });
}

/* ---------- document edits ---------- */
export const curPage = (st: State = s): Page => st.doc.pages.find((p) => p.id === st.page) ?? st.doc.pages[0];
export const setPage = (d: Doc, id: string, fn: (p: Page) => Page): Doc => { let hit = false; const pages = d.pages.map((p) => { if (p.id !== id) return p; const q = fn(p); if (q !== p) hit = true; return q; }); return hit ? { ...d, pages } : d; };
export const setNodes = (d: Doc, id: string, fn: (n: Node[]) => Node[]): Doc => setPage(d, id, (p) => { const nodes = fn(p.nodes); return nodes === p.nodes ? p : { ...p, nodes }; });
export function selected(st: State = s): Node[] { const p = curPage(st); return st.sel.map((id) => find(p.nodes, id)).filter((n): n is Node => !!n); }
export function patch(ids: string[], fn: Partial<Node> | ((n: Node) => Node), key = '') { const set1 = new Set(ids); edit((d) => setNodes(d, s.page, (ns) => mapNodes(ns, (n) => (set1.has(n.id) ? (typeof fn === 'function' ? fn(n) : ({ ...n, ...fn } as Node)) : n))), key); }
/** Patch the selection, reaching into groups so colour and type changes hit every layer inside. */
export function patchDeep(p: (n: Node) => Partial<Node>, key = '') { const deep = (n: Node): Node => (n.type === 'group' ? { ...n, kids: n.kids.map(deep) } : ({ ...n, ...p(n) } as Node)); patch(s.sel, deep, key); }
export function add(nodes: Node[], select = true, key = '') { edit((d) => setNodes(d, s.page, (ns) => [...ns, ...nodes]), key, select ? { sel: nodes.map((n) => n.id), cell: null } : {}); }
export function remove(ids = s.sel) { const x = new Set(ids), p = s.doc.pages.find((q) => q.id === s.page), own = s.doc.boards?.find((b) => b.id === p?.board)?.kind === 'sheet'; /* A sheet is its cells, so those stay. */ if (own) p!.nodes.forEach((n) => { if (n.type === 'table' && n.sheet) x.delete(n.id); }); if (x.size) edit((d) => setNodes(d, s.page, (ns) => mapNodes(ns, (n) => (x.has(n.id) && !n.locked ? null : n))), '', { sel: [], cell: null, editing: null }); }
