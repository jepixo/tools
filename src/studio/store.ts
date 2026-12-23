import { T } from './strings';
import { useSyncExternalStore } from 'react';
import { assets } from './assets';
import { find, make, mapNodes, uid, walk, type Doc, type Mode, type Node, type Page } from './model';
import { setSheets } from './sheet/formula';

export type Tool = 'select' | 'hand' | 'text' | 'rect' | 'ellipse' | 'polygon' | 'star' | 'line' | 'arrow' | 'pen' | 'pencil' | 'highlight' | 'whiteout' | 'redact' | 'table' | 'field' | 'check' | 'brush' | 'eraser' | 'blur' | 'bucket' | 'wand' | 'gradient' | 'pick' | 'crop' | 'nodes';
export interface Brush { size: number; hard: number; flow: number; tolerance: number }
export interface State {
  doc: Doc; page: string; sel: string[]; tool: Tool; mode: Mode; view: { x: number; y: number; z: number }; color: string; color2: string; brush: Brush;
  cell: { r: number; c: number } | null; editing: string | null; left: 'pages' | 'layers' | 'fields'; card: string; past: number; future: number; saved: boolean; rev: number;
}
export const newDoc = (name: string = T.untitled, pages: Page[] = [make.page()]): Doc => ({ id: uid('d'), name, pages, fields: [] });
const first = newDoc();
let s: State = { doc: first, page: first.pages[0].id, sel: [], tool: 'select', mode: 'pdf', view: { x: 0, y: 0, z: 1 }, color: '#293132', color2: '#f9dc5c', brush: { size: 24, hard: 0.8, flow: 1, tolerance: 32 }, cell: null, editing: null, left: 'layers', card: '', past: 0, future: 0, saved: true, rev: 0 };
type Snap = { doc: Doc; sel: string[]; page: string };
let past: Snap[] = [], future: Snap[] = [], lastKey = '', lastAt = 0;
const subs = new Set<() => void>();
export const get = () => s;
export const subscribe = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };
export function set(p: Partial<State>) { s = { ...s, ...p, rev: s.rev + 1 }; subs.forEach((f) => f()); }
export const redraw = () => set({});
export const useStudio = <T,>(pick: (s: State) => T): T => useSyncExternalStore(subscribe, () => pick(s));

const weigh = (docs: Doc[]) => { const ids = new Set<string>(); for (const d of docs) for (const p of d.pages) { if (p.src) ids.add(p.src.asset); walk(p.nodes, (n) => { if (n.type === 'image') ids.add(n.asset); }); } return ids; };
/** Undo depth is bounded by steps and by pixel memory, since every paint stroke keeps a bitmap. */
setSheets((name) => { let hit: Extract<Node, { type: 'table' }> | undefined; s.doc.pages.forEach((p) => walk(p.nodes, (n) => { if (!hit && n.type === 'table' && n.name === name) hit = n; })); return hit?.cells; });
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
/** Apply an edit. Calls sharing a `key` within a second (or one gesture) fold into one undo step. */
export function edit(fn: (d: Doc) => Doc, key = '', extra: Partial<State> = {}) {
  const doc = fn(s.doc); if (doc === s.doc) { if (Object.keys(extra).length) set(extra); return; }
  const now = performance.now(); const fold = key && key === lastKey && (now - lastAt < 1000 || key.startsWith('g:'));
  if (!fold) { past.push({ doc: s.doc, sel: s.sel, page: s.page }); future = []; if (past.length % 10 === 0 || !key) queueMicrotask(trim); }
  lastKey = key; lastAt = now; set({ doc, saved: false, past: past.length, future: 0, ...extra });
}
export const endGesture = () => { lastKey = ''; };
function step(from: Snap[], to: Snap[]) { const n = from.pop(); if (!n) return; to.push({ doc: s.doc, sel: s.sel, page: s.page }); lastKey = ''; set({ ...n, editing: null, cell: null, saved: false, past: past.length, future: future.length }); }
export const undo = () => step(past, future);
export const redo = () => step(future, past);
export function open(doc: Doc, mode: Mode = s.mode, extra: Partial<State> = {}) { past = []; future = []; lastKey = ''; set({ doc, mode, page: doc.pages[0].id, sel: [], editing: null, cell: null, tool: 'select', past: 0, future: 0, saved: true, ...extra }); trim(); }

/* ---------- document edits ---------- */
export const curPage = (st: State = s): Page => st.doc.pages.find((p) => p.id === st.page) ?? st.doc.pages[0];
export const setPage = (d: Doc, id: string, fn: (p: Page) => Page): Doc => { let hit = false; const pages = d.pages.map((p) => { if (p.id !== id) return p; const q = fn(p); if (q !== p) hit = true; return q; }); return hit ? { ...d, pages } : d; };
export const setNodes = (d: Doc, id: string, fn: (n: Node[]) => Node[]): Doc => setPage(d, id, (p) => { const nodes = fn(p.nodes); return nodes === p.nodes ? p : { ...p, nodes }; });
export function selected(st: State = s): Node[] { const p = curPage(st); return st.sel.map((id) => find(p.nodes, id)).filter((n): n is Node => !!n); }
export function patch(ids: string[], fn: Partial<Node> | ((n: Node) => Node), key = '') { const set1 = new Set(ids); edit((d) => setNodes(d, s.page, (ns) => mapNodes(ns, (n) => (set1.has(n.id) ? (typeof fn === 'function' ? fn(n) : ({ ...n, ...fn } as Node)) : n))), key); }
/** Patch the selection, reaching into groups so colour and type changes hit every layer inside. */
export function patchDeep(p: (n: Node) => Partial<Node>, key = '') { const deep = (n: Node): Node => (n.type === 'group' ? { ...n, kids: n.kids.map(deep) } : ({ ...n, ...p(n) } as Node)); patch(s.sel, deep, key); }
export function add(nodes: Node[], select = true, key = '') { edit((d) => setNodes(d, s.page, (ns) => [...ns, ...nodes]), key, select ? { sel: nodes.map((n) => n.id), cell: null } : {}); }
export function remove(ids = s.sel) { const x = new Set(ids); if (x.size) edit((d) => setNodes(d, s.page, (ns) => mapNodes(ns, (n) => (x.has(n.id) && !n.locked ? null : n))), '', { sel: [], cell: null, editing: null }); }
