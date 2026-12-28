import { wholePage } from './pattern/pieces';
import { boxOf, find, make, mapNodes, moveBy, reId, uid, unionBox, walk, type Board, type Doc, type Edge, type Node, type Page, type Rect } from './model';
import { curPage, edit, get, set } from './store';
import { freshPage } from './write';
import { copied } from './written';
import { addSlide } from './deck';
import { freeName, newSheet, sheetIn } from './sheet/make';
import { cellsOf } from './cells';

/** A file can hold several canvases. Each has pages lying where one likes, and room around them for anything loose. */
const GAP = 64;
/** What a page is called where it stands. */
export const pageWord = (d: Doc, page: string) => { const k = boardOf(d, page)?.kind; return k === 'sheet' ? 'sheet' : k === 'slides' ? 'slide' : 'page'; };
export const boardOf = (d: Doc, page: string): Board | undefined => { if (!d.boards) return undefined; const p = d.pages.find((q) => q.id === page); return d.boards.find((b) => b.id === p?.board) ?? d.boards[0]; };
const memo = new WeakMap<Page[], Map<string, Page[]>>();
/** The pages of one canvas, the loose layer first so that it lies underneath. */
export function pagesOf(d: Doc, board?: string): Page[] { if (!d.boards) return d.pages; const id = board ?? d.boards[0].id; let m = memo.get(d.pages); if (!m) memo.set(d.pages, (m = new Map())); let l = m.get(id); if (!l) { l = d.pages.filter((p) => (p.board ?? d.boards![0].id) === id).sort((a, b) => Number(!!b.loose) - Number(!!a.loose)); m.set(id, l); } return l; }
const alone = new WeakMap<Page, Page[]>();
/** The pages in view. Of a spreadsheet that is one sheet at a time. */
export const shown = (s = get()): Page[] => { const b = boardOf(s.doc, s.page), l = pagesOf(s.doc, b?.id); if (b?.kind !== 'sheet') return l; const p = l.find((q) => q.id === s.page && !q.loose) ?? l.find((q) => !q.loose); if (!p) return l; let r = alone.get(p); if (!r) alone.set(p, (r = [p])); return r; };
export type Spot = Rect & { id: string };
export function layout(pages: Page[], flow = boardOf(get().doc, pages[0]?.id ?? '')?.flow ?? 'column'): Spot[] {
  const at = (p: Page, x: number, y: number): Spot => ({ x, y, w: p.w, h: p.h, id: p.id }); let y = 0; if (pages[0] && boardOf(get().doc, pages[0].id)?.kind === 'sheet') return pages.map((p) => at(p, 0, 0));
  if (flow === 'free') { let right = -Infinity; const known = pages.filter((p) => p.at && !p.loose); known.forEach((p) => { right = Math.max(right, p.at!.x + p.w); }); return pages.map((p) => { if (p.loose) return at(p, 0, 0); if (p.at) return at(p, p.at.x, p.at.y); const x = right === -Infinity ? 0 : right + GAP; right = x + p.w; return at(p, x, 0); }); }
  if (flow === 'row') { let x = 0; return pages.map((p) => { if (p.loose) return at(p, 0, 0); const r = at(p, x, 0); x += p.w + GAP; return r; }); }
  // The first page stands alone on the right, as in a book, and then two lie side by side.
  if (flow === 'spread') { let high = 0, i = -1; return pages.map((p) => { if (p.loose) return at(p, 0, 0); i++; const left = i % 2 === 1, r = at(p, left ? -p.w : 0, y); high = Math.max(high, p.h); if (!left) { y += high + GAP; high = 0; } return r; }); }
  return pages.map((p) => { if (p.loose) return at(p, 0, 0); const r = at(p, -p.w / 2, y); y += p.h + GAP; return r; });
}
export const spotOf = (id: string, d = get().doc) => layout(pagesOf(d, boardOf(d, id)?.id)).find((r) => r.id === id);
/** Everything there is on a canvas, pages and loose things. */
export function extent(pages: Page[]): Rect { const l: Rect[] = layout(pages).flatMap((r, i) => (pages[i].loose ? (pages[i].nodes.length ? [unionBox(wholePage(pages[i]).nodes)] : []) : [r])); if (!l.length) return boardOf(get().doc, pages[0]?.id)?.kind === 'pattern' ? { x: 0, y: 0, w: 1100, h: 1000 } : { x: 0, y: 0, w: 1600, h: 1000 }; const x = Math.min(...l.map((r) => r.x)), y = Math.min(...l.map((r) => r.y)); return { x, y, w: Math.max(...l.map((r) => r.x + r.w)) - x, h: Math.max(...l.map((r) => r.y + r.h)) - y }; }

export const loosePage = (board: string) => make.page(1600, 1000, 'Canvas', { board, loose: true, bg: null, margin: 0 });
/** Gives a document made elsewhere its first canvas. */
export function withBoards(d: Doc, mode = get().mode): Doc { if (d.boards?.length) return d; const id = uid('b'), many = d.pages.length > 1; return { ...d, boards: [{ id, name: 'Canvas 1', flow: many || mode === 'pdf' ? 'column' : 'free' }], pages: [...d.pages.map((p) => ({ ...p, board: id })), loosePage(id)] }; }
const views = new Map<string, { x: number; y: number; z: number }>();
/** Shows another canvas, just as it was left. */
export function goBoard(id: string, keep = false) { const s = get(), was = boardOf(s.doc, s.page); if (was?.id === id) return; if (was) views.set(was.id, s.view); const l = pagesOf(s.doc, id), to = l.find((p) => !p.loose) ?? l[0]; if (!to) return; const v = views.get(id); set({ page: to.id, ...(keep ? {} : { sel: [], mask: null }), cell: null, editing: null, ...(v && { view: v }) }); return !v; }
export function addBoard(kind: 'pages' | 'sketch', size: { w: number; h: number; n?: number } = { w: 1600, h: 1000 }) {
  const id = uid('b'), d0 = get().doc, name = `${kind === 'sketch' ? 'Sketchboard' : 'Canvas'} ${(d0.boards?.length ?? 0) + 1}`, l = kind === 'sketch' ? [] : Array.from({ length: size.n ?? 1 }, (_, i) => make.page(size.w, size.h, `Page ${i + 1}`, { board: id, margin: size.n && size.n > 1 ? 36 : 0 })), loose = loosePage(id), was = boardOf(d0, get().page); if (was) views.set(was.id, get().view);
  edit((d) => ({ ...d, boards: [...(d.boards ?? []), { id, name, flow: (size.n ?? 1) > 1 ? 'spread' : 'free' }], pages: [...d.pages, ...l, loose] }), '', { page: (l[0] ?? loose).id, sel: [], mask: null }); return id;
}
/** An empty spreadsheet: its canvas, one sheet and the room around it. */
export function bookOf(name = 'Spreadsheet'): { board: Board; pages: Page[] } { const id = uid('b'); return { board: { id, name, flow: 'free', kind: 'sheet' }, pages: [{ ...newSheet('Sheet1'), board: id }, loosePage(id)] }; }
/** A new spreadsheet, with one empty sheet. */
export function newBook() { const no = (get().doc.boards ?? []).filter((b) => b.kind === 'sheet').length + 1, { board, pages } = bookOf(`Spreadsheet${no > 1 ? ` ${no}` : ''}`), id = board.id, p = pages[0], was = boardOf(get().doc, get().page); if (was) views.set(was.id, get().view); edit((d) => ({ ...d, boards: [...(d.boards ?? []), board], pages: [...d.pages, ...pages] }), '', { page: p.id, sel: [], mask: null, cell: { r: 0, c: 0 }, picks: undefined }); return id; }
/** A sewing pattern: a canvas without edges that counts in real centimetres, one unit of it being a millimetre. */
export const patternOf = (name: string): { board: Board; page: Page } => { const id = uid('b'); return { board: { id, name, flow: 'free', kind: 'pattern', unit: 'cm', dpi: 25.4 }, page: { ...loosePage(id), draw: { kind: 'square', size: 100, parts: 10, angle: 0, color: '#8a9299', alpha: 0.3, pts: [{ x: 0, y: 0 }] } } }; };
export function newPattern() {
  const no = (get().doc.boards ?? []).filter((b) => b.kind === 'pattern').length + 1, { board, page } = patternOf(`Pattern${no > 1 ? ` ${no}` : ''}`), was = boardOf(get().doc, get().page); if (was) views.set(was.id, get().view);
  edit((d) => ({ ...d, boards: [...(d.boards ?? []), board], pages: [...d.pages, page] }), '', { page: page.id, sel: [], mask: null }); return board.id;
}
/** The same seams between copies of the pieces. */
const sewnAgain = (p: Page, nodes: Node[]) => { if (!p.seams) return undefined; const a: string[] = [], b: string[] = []; walk(p.nodes, (n) => { a.push(n.id); }); walk(nodes, (n) => { b.push(n.id); }); const to = (e: Edge): Edge => ({ ...e, n: b[a.indexOf(e.n)] ?? e.n }); return { seams: p.seams.map((s) => ({ ...s, id: uid('s'), a: to(s.a), b: to(s.b) })) }; };
export const patchBoard = (id: string, p: Partial<Board>) => edit((d) => ({ ...d, boards: d.boards?.map((b) => (b.id === id ? { ...b, ...p } : b)) }), `board${id}`);
export function removeBoard(id: string) { const d = get().doc; if (!d.boards || d.boards.length < 2) return; const boards = d.boards.filter((b) => b.id !== id), pages = d.pages.filter((p) => (p.board ?? d.boards![0].id) !== id), here = pages.find((p) => p.id === get().page) ?? pages[0]; edit((o) => ({ ...o, boards, pages }), '', { page: here.id, sel: [], mask: null }); }
export function copyBoard(id: string) { const d = get().doc, b = d.boards?.find((x) => x.id === id); if (!b) return; const to = uid('b'), l = pagesOf(d, id).map((p) => { const nodes = copied(p.nodes); return { ...p, id: uid('p'), board: to, nodes, ...sewnAgain(p, nodes) }; }); edit((o) => ({ ...o, boards: [...o.boards!, { ...b, id: to, name: `${b.name} copy` }], pages: [...o.pages, ...l] }), '', { page: l[l.length - 1].id, sel: [] }); }
/** Lets every page lie freely, where it is now. */
export const loosen = (d: Doc, board: string): Doc => { const b = d.boards?.find((x) => x.id === board); if (!b || b.flow === 'free' && pagesOf(d, board).every((p) => p.at || p.loose)) return d; const l = layout(pagesOf(d, board), b.flow), m = new Map(l.map((r) => [r.id, { x: r.x, y: r.y }])); return { ...d, boards: d.boards!.map((x) => (x.id === board ? { ...x, flow: 'free' as const } : x)), pages: d.pages.map((p) => (m.has(p.id) && !p.loose ? { ...p, at: m.get(p.id) } : p)) }; };
/** Lays pages where they are dragged to. */
export function placePages(at: Map<string, { x: number; y: number }>, key: string) { edit((d) => { const b = boardOf(d, [...at.keys()][0]); if (!b) return d; const o = loosen(d, b.id); return { ...o, pages: o.pages.map((p) => (at.has(p.id) ? { ...p, at: at.get(p.id) } : p)) }; }, key); }
/** Adds a page on the canvas in view: at a place, or next to the page worked on. */
export function newPage(w: number, h: number, at?: { x: number; y: number }, more: Partial<Page> = {}) {
  const s = get(), b = boardOf(s.doc, s.page); if (b?.kind === 'text' && !at && !more.nodes) return freshPage(); if (b?.kind === 'slides' && !at && !more.nodes) return addSlide('content', more); if (b?.kind === 'sheet' && !more.nodes) more = newSheet(freeName(pagesOf(s.doc, b.id).map((p) => p.name))); const all = pagesOf(s.doc, b?.id), real = all.filter((p) => !p.loose), cur = curPage(); const p = make.page(w, h, `Page ${real.length + 1}`, { margin: cur.loose ? 0 : cur.margin, ...more, board: b?.id, ...(b?.kind === 'sheet' && more.nodes && { id: uid('p'), margin: 0, w: more.w ?? w, h: more.h ?? h }) });
  edit((d) => { let o = d, place = at; if (b && (at || b.flow === 'free')) { o = loosen(d, b.id); if (!place) { const l = layout(pagesOf(o, b.id)).filter((r) => pagesOf(o, b.id).some((q) => q.id === r.id && !q.loose)), c = l.find((r) => r.id === cur.id) ?? l[l.length - 1]; let x = c ? c.x + c.w + GAP : 0; const y = c?.y ?? 0; for (let i = 0; i < 200; i++) { const hit = l.find((r) => x < r.x + r.w + 1 && x + w > r.x - 1 && y < r.y + r.h + 1 && y + h > r.y - 1); if (!hit) break; x = hit.x + hit.w + GAP; } place = { x, y }; } } const i = o.pages.findIndex((q) => q.id === cur.id), n = place ? { ...p, at: place } : p; return { ...o, pages: [...o.pages.slice(0, i + 1), n, ...o.pages.slice(i + 1)] }; }, '', { page: p.id, sel: [], ...(b?.kind === 'sheet' && { cell: { r: 0, c: 0 }, picks: null, draft: null }) }); return p.id;
}
export function copyPage(id: string) { const p = get().doc.pages.find((q) => q.id === id); if (!p || p.loose) return; set({ page: id }); return newPage(p.w, p.h, undefined, { ...p, id: uid('p'), at: undefined, name: sheetIn(p) ? freeName(pagesOf(get().doc, p.board).map((q) => q.name), `${p.name} `, 2) : `${p.name} copy`, nodes: copied(p.nodes) }); }
export function dropPage(id: string) { const s = get(), p = s.doc.pages.find((q) => q.id === id), mates = shown(); if (!p || p.loose || s.doc.pages.length < 2) return; const i = mates.indexOf(p), next = mates[i + 1] ?? mates[i - 1] ?? s.doc.pages.find((q) => q.id !== id)!; edit((d) => ({ ...d, pages: d.pages.filter((q) => q.id !== id) }), '', { sel: [], mask: null, page: s.page === id ? next.id : s.page }); }
/** Moves a page to another canvas, or to another place among its own. */
export function pageTo(id: string, board: string, before?: string) { edit((d) => { const p = d.pages.find((q) => q.id === id); if (!p || p.loose || before === id) return d; const rest = d.pages.filter((q) => q !== p), same = (p.board ?? d.boards?.[0].id) === board, n = same ? p : { ...p, board, at: undefined }, i = before ? rest.findIndex((q) => q.id === before) : rest.findIndex((q) => q.board === board && q.loose); return { ...d, pages: i < 0 ? [...rest, n] : [...rest.slice(0, i), n, ...rest.slice(i)] }; }, '', get().page === id ? { sel: [] } : {}); }

/** Moves layers anywhere: to another place, page or canvas. They keep their place on the page, or land in its middle if that is out of reach. */
export function moveLayers(ids: string[], page: string, parent: string | null, index: number, copy = false) {
  const d0 = get().doc, S = new Set(ids), from = d0.pages.find((p) => ids.some((i) => find(p.nodes, i))); const to = d0.pages.find((p) => p.id === page); if (!from || !to) return; const mv: Node[] = []; for (const p of d0.pages) walk(p.nodes, (n, par) => { if (S.has(n.id) && !(par && S.has(par.id))) mv.push(n); }); if (!mv.length || (parent && mv.some((n) => n.id === parent || (n.type === 'group' && find(n.kids, parent))))) return;
  let put = copy ? mv.map(reId) : mv; if (from.id !== to.id && !to.loose) { const b = unionBox(put); if (b.x > to.w - 4 || b.y > to.h - 4 || b.x + b.w < 4 || b.y + b.h < 4) put = put.map((n) => moveBy(n, to.w / 2 - b.x - b.w / 2, to.h / 2 - b.y - b.h / 2)); } else if (from.id !== to.id && !from.loose) { const r = spotOf(from.id); if (r && boardOf(d0, from.id)?.id === boardOf(d0, to.id)?.id) put = put.map((n) => moveBy(n, r.x, r.y)); }
  // First everything moved is taken out (a group left empty goes too), then it is put in once at the place asked for.
  const old = parent ? (find(to.nodes, parent) as Extract<Node, { type: 'group' }> | undefined)?.kids : to.nodes; if (!old) return; const at = old.slice(0, index).filter((n) => copy || !S.has(n.id)).length;
  const again = <T extends Extract<Node, { type: 'group' }>>(n: T, kids: Node[]): T => ({ ...n, kids, ...unionBox(kids) });
  const out = (l: Node[]): Node[] => { if (copy) return l; let hit = false; const r = l.flatMap((n): Node[] => { if (S.has(n.id)) { hit = true; return []; } if (n.type !== 'group') return [n]; const kids = out(n.kids); if (kids === n.kids) return [n]; hit = true; return kids.length ? [again(n, kids)] : n.id === parent ? [{ ...n, kids }] : []; }); return hit ? r : l; };
  const put1 = (l: Node[]): Node[] => l.map((n) => { if (n.type !== 'group') return n; if (n.id === parent) return again(n, [...n.kids.slice(0, at), ...put, ...n.kids.slice(at)]); const kids = put1(n.kids); return kids.some((q, i) => q !== n.kids[i]) ? again(n, kids) : n; });
  edit((d) => ({ ...d, pages: d.pages.map((p) => { let nodes = out(p.nodes); if (p.id === to.id) nodes = parent ? put1(nodes) : [...nodes.slice(0, at), ...put, ...nodes.slice(at)]; return nodes === p.nodes ? p : { ...p, nodes }; }) }), '', { page: to.id, sel: put.map((n) => n.id), mask: null });
}
/** A sheet reaches as far as there is something on it; the empty rows and columns after that are only there to type into. */
function used(p: Page): Page {
  const n = sheetIn(p); if (!n) return p; let w = 0, h = 0; for (const c of cellsOf(n, get().doc.fields)) if (c.t || c.s.bg || c.bar || c.edge?.some(Boolean)) { w = Math.max(w, c.box.x + c.box.w, c.t ? c.clip.x + c.clip.w : 0); h = Math.max(h, c.box.y + c.box.h); }
  w += n.x; h += n.y; for (const q of p.nodes) if (q !== n && !q.hidden && q.type !== 'adjust') { const b = boxOf(q); w = Math.max(w, b.x + b.w + q.strokeW); h = Math.max(h, b.y + b.h + q.strokeW); }
  return { ...p, w: Math.min(p.w, Math.max(48, w + 1)), h: Math.min(p.h, Math.max(15, h + 1)) };
}
/** A loose layer as a page just large enough for what is on it. */
export function bounded(p: Page): Page { if (!p.loose) return used(p); const m = 20, bs = p.nodes.filter((n) => !n.hidden && n.type !== 'adjust').map((n) => { const b = boxOf(n), e = (n.shadow?.blur ?? 0) + n.strokeW; return { x: b.x - e, y: b.y - e, w: b.w + e * 2, h: b.h + e * 2 }; }), x = Math.min(...bs.map((b) => b.x)) - m, y = Math.min(...bs.map((b) => b.y)) - m; return { ...p, loose: undefined, w: Math.max(1, Math.max(...bs.map((b) => b.x + b.w)) + m - x), h: Math.max(1, Math.max(...bs.map((b) => b.y + b.h)) + m - y), nodes: p.nodes.map((n) => moveBy(n, -x, -y)) }; }
/** What an export of the whole file covers. */
export const printable = (d: Doc): Page[] => (d.boards ? d.boards.flatMap((b) => pagesOf(d, b.id).filter((p) => !p.loose || p.nodes.length).map((p) => bounded(p.loose ? { ...p, name: b.name } : p))) : d.pages);
/** The file for a studio that knows only pages: what lay on the canvas becomes a page of its own. */
export const plain = (d: Doc): Doc => { if (!d.boards) return d; const pages = printable(d).map((p) => ({ ...p, board: undefined, at: undefined })); return { ...d, boards: undefined, pages: pages.length ? pages : [make.page(1600, 1000, 'Page 1', { margin: 0 })] }; };
