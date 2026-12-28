import { cellStyle, joinAt, noRoom, shownOf, usedOf } from '../cells';
import { followed } from '../grid';
import { flow } from '../text';
import { mapNodes, uid, type Cell, type Field, type Mark, type Rule, type Span, type TableNode, type TextStyle } from '../model';
import { asOne, edit, endGesture, get, set, setPage, type Draft } from '../store';
import { toast } from '../../ui';
import { isDate, write, fromSerial, toSerial } from './format';
import { carried, colName } from './formula';
import { COLS, frame, goSheet, leftOf, reveal, ROWS, sheetNow, tallOf, topOf, wideOf } from './look';
import { COL, NONE, ROW } from './make';
import { inSpan, sifted } from './rules';
import { forTyping, typed } from './typed';

type Join = NonNullable<TableNode['joins']>[number];
/** What is chosen in a spreadsheet, and everything that is done to it. */
const fieldsNow = (): Field[] => get().doc.fields;
export const at = (n: TableNode, r: number, c: number): Cell => n.cells[r]?.[c] ?? NONE;
const one = (r: number, c: number): Span => [r, c, 1, 1];
/** Stretches over every joined cell it touches. */
export function whole(n: TableNode, s: Span): Span { let [r, c, h, w] = s; if (!n.joins?.length) return s; for (let go = true; go; ) { go = false; for (const j of n.joins) { if (j[0] >= r + h || j[1] >= c + w || j[0] + j[2] <= r || j[1] + j[3] <= c) continue; const R = Math.min(r, j[0]), C = Math.min(c, j[1]), B = Math.max(r + h, j[0] + j[2]), E = Math.max(c + w, j[1] + j[3]); if (R !== r || C !== c || B !== r + h || E !== c + w) { r = R; c = C; h = B - R; w = E - C; go = true; } } } return [r, c, h, w]; }
/** The stretches chosen, the last one being worked on. */
export function picks(s = get()): Span[] { const n = sheetNow(s); if (!n) return []; const c = s.cell ?? { r: 0, c: 0 }, p = s.picks; return p?.id === n.id && p.at.some((x) => inSpan(x, c.r, c.c)) ? p.at : [whole(n, one(c.r, c.c))]; }
export const active = (s = get()) => s.cell ?? { r: 0, c: 0 };
export const last = () => { const l = picks(); return l[l.length - 1]; };
export function pick(l: Span[], cell?: { r: number; c: number }, see = true) { const n = sheetNow(); if (!n || !l.length) return; const w = l.map((x) => whole(n, x)), z = w[w.length - 1], at0 = cell ?? { r: z[0], c: z[1] }; endGesture(); set({ sel: [n.id], editing: null, cell: at0, picks: { id: n.id, at: w } }); if (see) reveal(at0.r, at0.c); }
export const pickCell = (r: number, c: number, see = true) => pick([one(Math.max(0, Math.min(ROWS - 1, r)), Math.max(0, Math.min(COLS - 1, c)))], undefined, see);
/** From one corner to the other. */
export const between = (a: { r: number; c: number }, b: { r: number; c: number }): Span => [Math.min(a.r, b.r), Math.min(a.c, b.c), Math.abs(a.r - b.r) + 1, Math.abs(a.c - b.c) + 1];
export const allRows = (s: Span) => s[2] >= ROWS, allCols = (s: Span) => s[3] >= COLS;
/** What there is of a stretch that may run to the end of the sheet. */
export const clip = (n: TableNode, s: Span): Span => { const r = Math.min(s[0], n.rows.length), c = Math.min(s[1], n.cols.length); return [r, c, Math.min(n.rows.length, s[0] + s[2]) - r, Math.min(n.cols.length, s[1] + s[3]) - c]; };

/* ---------- changing cells ---------- */
const sum = (l: number[]) => l.reduce((a, b) => a + b, 0);
const sized = (n: TableNode): TableNode => ({ ...n, w: sum(n.cols), h: sum(n.rows) });
/** Makes the table reach as far as a cell, and a little beyond. What a whole column or row looks like goes on. */
export function grown(n: TableNode, r: number, c: number): TableNode {
  let m = n; const like = (x?: Cell): Cell => (!x || x === NONE || x.t ? NONE : x);
  if (c >= m.cols.length) { const k = Math.min(COLS, c + 6) - m.cols.length, seen = new Map<Cell[], Cell[]>(); m = { ...m, cols: [...m.cols, ...Array<number>(k).fill(COL)], cells: m.cells.map((row) => { let x = seen.get(row); if (!x) seen.set(row, (x = [...row, ...Array<Cell>(k).fill(like(row[row.length - 1]))])); return x; }) }; }
  if (r >= m.rows.length) { const k = Math.min(ROWS, r + 21) - m.rows.length, row = Object.freeze(m.cells[m.cells.length - 1].map(like)) as Cell[]; m = { ...m, rows: [...m.rows, ...Array<number>(k).fill(ROW)], ...(m.tall && { tall: [...m.tall, ...Array<number>(k).fill(ROW)] }), cells: [...m.cells, ...Array<Cell[]>(k).fill(row)] }; }
  return m === n ? n : sized(m);
}
/** Changes the sheet in view; its page is always as large as it is. */
export function change(f: (n: TableNode) => TableNode, key = '', extra: Parameters<typeof edit>[2] = {}) { const s = get(), id = sheetNow(s)?.id; if (!id) return; edit((d) => setPage(d, s.page, (p) => { let made: TableNode | undefined; const nodes = mapNodes(p.nodes, (x) => { if (x.id !== id || x.type !== 'table') return x; const y = f(x); if (y !== x) made = y; return y; }); return made ? { ...p, nodes, w: Math.max(1, made.w), h: Math.max(1, made.h) } : p; }), key, extra); }
/** Goes through the cells of some stretches. */
export function over(n: TableNode, l: Span[], f: (x: Cell, r: number, c: number) => Cell, grow = true): TableNode {
  let m = n; if (grow) for (const s of l) m = grown(m, allRows(s) ? 0 : s[0] + s[2] - 1, allCols(s) ? 0 : s[1] + s[3] - 1);
  let cells: Cell[][] | null = null; for (const q of l) { const [r, c, h, w] = clip(m, q); for (let i = r; i < r + h; i++) { const was = (cells ?? m.cells)[i]; let row: Cell[] | null = null; for (let j = c; j < c + w; j++) { const x = was[j], y = f(x, i, j); if (y !== x) (row ??= [...was])[j] = y; } if (row) (cells ??= [...m.cells])[i] = row; } }
  return cells ? { ...m, cells } : m;
}
const marked = (s: TextStyle, x: Cell): TextStyle => (x.marks ? Object.assign({}, s, { marks: x.marks }) : s);
/** The height that what stands in a row needs. */
function needs(n: TableNode, r: number): number { let h = 0; n.cells[r].forEach((x, c) => { if (!x.t || (joinAt(n, r, c)?.[2] ?? 1) > 1) return; const j = joinAt(n, r, c), s = cellStyle(n, r, c), w = j ? sum(n.cols.slice(c, c + j[3])) : n.cols[c], t = shownOf(n, r, c, fieldsNow()).t; h = Math.max(h, flow(t, marked(s, x), x.wrap ? Math.max(4, w - n.pad * 2) : 1e6).h); }); return h ? Math.ceil((h + 1.5) * 4) / 4 : 0; }
export function fitRows(n: TableNode, l: number[], shrink = false): TableNode { let rows: number[] | null = null; for (const r of l) { if (r >= n.rows.length || (!n.rows[r] && !shrink)) continue; const h = Math.max(ROW, needs(n, r)); if (shrink ? h !== n.rows[r] : h > n.rows[r] + 0.01) (rows ??= [...n.rows])[r] = Math.min(409, h); } return rows ? sized({ ...n, rows, ...(n.tall && { tall: n.tall.map((x, i) => (rows![i] !== n.rows[i] ? rows![i] : x)) }) }) : n; }
/** The width of the widest thing in a column. */
export function fitCols(n: TableNode, l: number[]): TableNode { const cols = [...n.cols]; for (const c of l) { if (c >= cols.length) continue; let w = 0; n.cells.forEach((row, r) => { if (!row[c]?.t || !n.rows[r] || joinAt(n, r, c)) return; const s = cellStyle(n, r, c); w = Math.max(w, flow(shownOf({ ...n, cols: n.cols.map((x, i) => (i === c ? 1e4 : x)) }, r, c, fieldsNow()).t, marked(s, row[c]), 1e6).w + (row[c].indent ?? 0) * 7); }); cols[c] = w ? Math.min(1500, w + n.pad * 2 + 1.5) : COL; } return sized({ ...n, cols }); }
const rowsOf = (n: TableNode, l: Span[]) => { const out = new Set<number>(); for (const s of l) { const [r, , h] = clip(n, s); if (h > 2000) continue; for (let i = r; i < r + h; i++) out.add(i); } return [...out]; };
/** Gives the chosen cells a look. */
export function dress(p: Partial<Cell> | ((x: Cell, r: number, c: number) => Partial<Cell>), key = '') {
  const l = picks(), high = typeof p === 'function' || 'size' in p || 'wrap' in p || 'font' in p;
  change((n) => { const m = over(n, l, (x, r, c) => { const q = typeof p === 'function' ? p(x, r, c) : p, y = { ...x, ...q }; if (x.marks) { const marks = x.marks.map((k) => { const o = { ...k } as Record<string, unknown>; if ('bold' in q) delete o.weight; for (const a of ['italic', 'underline', 'strike', 'font', 'size'] as const) if (a in q) delete o[a]; if ('color' in q) delete o.fill; return o as unknown as Mark; }); y.marks = marks; } for (const k in q) if (y[k as keyof Cell] === undefined) delete y[k as keyof Cell]; return y; }); return high ? fitRows(m, rowsOf(m, l)) : m; }, key);
}
export const styleAt = (n: TableNode, r: number, c: number) => cellStyle(grown(n, r, c), r, c);
export const now = () => { const n = sheetNow(), a = active(); return n ? { n, ...a, cell: at(n, a.r, a.c), style: styleAt(n, a.r, a.c) } : undefined; };
export const toggle = (k: 'bold' | 'italic' | 'underline' | 'strike' | 'wrap') => { const q = now(); if (!q) return; const on = k === 'bold' ? q.cell.bold ?? q.style.weight >= 600 : !!q.cell[k]; dress({ [k]: !on || undefined }); };
export const wipe = (what: 'words' | 'look' | 'all' = 'words') => { const l = picks(); change((n) => over(n, l, (x) => (x === NONE ? x : what === 'all' ? NONE : what === 'look' ? { t: x.t } : x.t || x.marks ? (({ marks: _, ...y }) => ({ ...y, t: '' }))(x) : x), false)); };
/** Lines round the chosen cells. */
export function rim(which: 'all' | 'out' | 'in' | 'top' | 'right' | 'bottom' | 'left' | 'none', line = '0.75 #000000') {
  const l = picks(); change((n) => { let m = n; for (const s of l) { m = grown(m, allRows(s) ? 0 : s[0] + s[2] - 1, allCols(s) ? 0 : s[1] + s[3] - 1); const [r, c, h, w] = clip(m, s); if (!h || !w) continue;
    const near: Span = [Math.max(0, r - 1), Math.max(0, c - 1), Math.min(m.rows.length, r + h + 1) - Math.max(0, r - 1), Math.min(m.cols.length, c + w + 1) - Math.max(0, c - 1)];
    m = over(m, [near], (x, i, j) => { const mine = i >= r && j >= c && i < r + h && j < c + w, e = [...(x.edge ?? [null, null, null, null])]; const lines = [i === r, j === c + w - 1, i === r + h - 1, j === c], names = ['top', 'right', 'bottom', 'left'];
      if (mine) lines.forEach((outer, k) => { if (which === 'none') e[k] = null; else if (which === 'all' || (which === 'out' && outer) || (which === 'in' && !outer) || (which === names[k] && outer)) e[k] = line; });
      // The line between two cells belongs to both, so the neighbour's is taken away.
      else { const k = i === r - 1 && j >= c && j < c + w ? 2 : i === r + h && j >= c && j < c + w ? 0 : j === c - 1 && i >= r && i < r + h ? 1 : j === c + w && i >= r && i < r + h ? 3 : -1; if (k < 0 || !e[k] || which === 'in' || (which !== 'none' && which !== 'all' && which !== 'out' && names[(k + 2) % 4] !== which)) return x; e[k] = null; }
      const { edge: was, ...rest } = x; return e.some(Boolean) ? { ...rest, edge: e } : was ? rest : x; }, false); } return m; });
}
export function join(how: 'all' | 'rows' | 'none' = 'all') {
  const l = picks(); change((n) => { let m = n; for (const s of l) { m = grown(m, allRows(s) ? 0 : s[0] + s[2] - 1, allCols(s) ? 0 : s[1] + s[3] - 1); const [r, c, h, w] = clip(m, s), rest = (m.joins ?? []).filter((j) => !(j[0] >= r && j[1] >= c && j[0] < r + h && j[1] < c + w)); if (how === 'none') { m = { ...m, joins: rest }; continue; }
    const made: Join[] = how === 'rows' ? (w > 1 ? Array.from({ length: h }, (_, i): Join => [r + i, c, 1, w]) : []) : h * w > 1 ? [[r, c, h, w]] : []; let kept: Cell | undefined;
    if (how === 'all') for (let i = r; i < r + h && !kept; i++) for (let j = c; j < c + w; j++) if (m.cells[i][j].t) { kept = m.cells[i][j]; break; }
    m = over({ ...m, joins: [...rest, ...made] }, [[r, c, h, w]], (x, i, j) => (how === 'all' ? (i === r && j === c ? { ...(kept ?? x), align: 'center', valign: (kept ?? x).valign ?? 'middle' } : x.t ? { ...x, t: '', marks: undefined } : x) : j === c ? x : x.t ? { ...x, t: '', marks: undefined } : x), false); } return m; });
}
export const joinedHere = () => { const n = sheetNow(), a = active(); return !!n && !!joinAt(n, a.r, a.c); };

/* ---------- typing ---------- */
export function startDraft(how: Draft['how'], t?: string, at0?: number) { const n = sheetNow(); if (!n) return; const a = active(), j = joinAt(n, a.r, a.c), r = j?.[0] ?? a.r, c = j?.[1] ?? a.c, was = forTyping(at(n, r, c), (v, f) => write(v, f).t), text = t ?? was; reveal(r, c); set({ sel: [n.id], draft: { r, c, home: get().page, how, was, t: text, at: at0 ?? text.length } }); }
/** Small letters in a formula become what they stand for, and brackets left open are closed. */
function tidy(t: string): string { if (!t.startsWith('=')) return t; const bits = t.split('"').map((x, i) => (i % 2 ? x : x.replace(/(?<![\p{L}\p{N}_.'])([a-z][a-z0-9.]*)(?=\()/giu, (w) => w.toUpperCase()).replace(/(?<![\p{L}\p{N}_.'$!])(\$?[a-z]{1,3}\$?\d+)(?![\p{L}\p{N}_.(!])/giu, (w) => w.toUpperCase()))); const out = bits.join('"'), bare = bits.filter((_, i) => !(i % 2)).join(''), open = bare.split('(').length - bare.split(')').length; return bits.length % 2 && open > 0 ? out + ')'.repeat(open) : out; }
/** A number that would not fit makes its column wider, as long as nobody has set the width. */
export const makeRoom = (r: number, c: number, key = '') => change((m) => { const x = m.cells[r]?.[c]; return x && !x.wrap && !joinAt(m, r, c) && m.cols[c] === COL && noRoom(m, r, c, fieldsNow()) ? fitCols(m, [c]) : m; }, key);
/** Puts what was typed into the cell. With `fill` it goes into all that are chosen. */
export function commit(fill = false): boolean {
  const h = get().draft?.home; if (h && h !== get().page) goSheet(h, true);
  const d = get().draft, n = sheetNow(); if (!d || !n) return false; if (!fill && d.t === d.was) { set({ draft: null }); return true; }
  const l: Span[] = fill ? picks() : [one(d.r, d.c)], text = tidy(/^[+-][A-Za-z(]/.test(d.t) ? `=${d.t.replace(/^\+/, '')}` : d.t); asOne(() => {
    change((m) => { const q = over(m, l, (x, r, c) => { const { marks: _, num: _n, ...bare } = x, y = typed(text.startsWith('=') && (r !== d.r || c !== d.c) ? carried(text, r - d.r, c - d.c) : text, x); return { ...bare, t: y.t, ...(y.num && { num: y.num }) }; }); return fitRows(q, rowsOf(q, l)); }, '', { draft: null });
    makeRoom(d.r, d.c);
  }); endGesture(); return true;
}
export const drop = () => { const d = get().draft; if (!d) return; if (d.home && d.home !== get().page) goSheet(d.home); set({ draft: null }); };

/* ---------- getting about ---------- */
const has = (n: TableNode, r: number, c: number) => !!n.cells[r]?.[c]?.t;
const shut = (n: TableNode, r: number, c: number) => !wideOf(n, c) || !tallOf(n, r);
/** The next cell that way, past what is hidden and out of a joined one. */
export function next(n: TableNode, r: number, c: number, dr: number, dc: number): { r: number; c: number } { const j = joinAt(n, r, c); let R = j && dr > 0 ? j[0] + j[2] - 1 : r, C = j && dc > 0 ? j[1] + j[3] - 1 : c; do { R += dr; C += dc; } while (R >= 0 && C >= 0 && R < ROWS && C < COLS && shut(n, R, C)); if (R < 0 || C < 0 || R >= ROWS || C >= COLS) return { r, c }; const k = joinAt(n, R, C); return k ? { r: k[0], c: k[1] } : { r: R, c: C }; }
/** To the end of what is filled, or on to where it begins again. */
export function leap(n: TableNode, r: number, c: number, dr: number, dc: number): { r: number; c: number } { const R = dr ? n.rows.length : ROWS, C = dc ? n.cols.length : COLS, ok = (a: number, b: number) => a >= 0 && b >= 0 && a < R && b < C; let a = r + dr, b = c + dc; if (has(n, r, c) && has(n, a, b)) { while (ok(a + dr, b + dc) && has(n, a + dr, b + dc)) { a += dr; b += dc; } return { r: a, c: b }; } while (ok(a, b) && !has(n, a, b)) { a += dr; b += dc; } if (ok(a, b)) return { r: a, c: b }; return { r: dr < 0 ? 0 : dr > 0 ? ROWS - 1 : r, c: dc < 0 ? 0 : dc > 0 ? COLS - 1 : c }; }
/** The corner across from where the choice began. */
const far = () => { const a = active(), [r, c, h, w] = last(); return { r: a.r <= r ? r + h - 1 : r, c: a.c <= c ? c + w - 1 : c }; };
export function stretch(to: { r: number; c: number }, see = true) { const l = picks(), a = active(); pick([...l.slice(0, -1), between(a, to)], a, false); if (see) reveal(Math.min(to.r, ROWS - 1), Math.min(to.c, COLS - 1)); }
export function go(dr: number, dc: number, o: { on?: boolean; jump?: boolean } = {}) { const n = sheetNow(); if (!n) return; const from = o.on ? far() : active(), to = o.jump ? leap(n, from.r, from.c, dr, dc) : next(n, from.r, from.c, dr, dc); if (o.on) stretch(to); else pickCell(to.r, to.c); }
/** Enter and Tab go round inside what is chosen, or on to the next cell. */
let began = -1; let beganR = -1;
export function pass(dr: number, dc: number) {
  const n = sheetNow(); if (!n) return; const l = picks(), a = active(), j = joinAt(n, a.r, a.c), size = l.reduce((t, s) => t + s[2] * s[3], 0);
  if (size === 1 || (j && l.length === 1 && l[0][2] === j[2] && l[0][3] === j[3])) { if (dc) { if (beganR !== a.r) began = a.c; const q = next(n, a.r, a.c, 0, dc); pickCell(q.r, q.c); beganR = q.r; } else { const q = next(n, a.r, a.c, dr, 0); pickCell(q.r, beganR === a.r && began >= 0 ? began : q.c); beganR = -1; } return; }
  let i = l.findIndex((s) => inSpan(s, a.r, a.c)), [r, c] = [a.r, a.c]; for (let k = 0; k < 4000; k++) { const s = clip(grown(n, a.r, a.c), l[i]), back = dr + dc < 0; if (dr) { r += dr; if (r >= s[0] + s[2]) { r = s[0]; c++; } else if (r < s[0]) { r = s[0] + s[2] - 1; c--; } } else { c += dc; if (c >= s[1] + s[3]) { c = s[1]; r++; } else if (c < s[1]) { c = s[1] + s[3] - 1; r--; } } if (!inSpan(s, r, c)) { i = (i + (back ? -1 : 1) + l.length) % l.length; const t = clip(n, l[i]); r = back ? t[0] + t[2] - 1 : t[0]; c = back ? t[1] + t[3] - 1 : t[1]; } const h = joinAt(n, r, c); if (!shut(n, r, c) && (!h || (h[0] === r && h[1] === c))) break; } set({ cell: { r, c } }); reveal(r, c);
}
/** The filled cells that hang together round one. */
export function region(n: TableNode, r: number, c: number): Span { let [a, b, y, x] = [r, c, r, c]; const row = (i: number, l: number, h: number) => { for (let j = Math.max(0, l); j <= Math.min(n.cols.length - 1, h); j++) if (has(n, i, j)) return true; return false; }, col = (j: number, l: number, h: number) => { for (let i = Math.max(0, l); i <= Math.min(n.rows.length - 1, h); i++) if (has(n, i, j)) return true; return false; }; for (let going = true; going; ) { going = false; if (a > 0 && row(a - 1, b - 1, x + 1)) { a--; going = true; } if (y < n.rows.length - 1 && row(y + 1, b - 1, x + 1)) { y++; going = true; } if (b > 0 && col(b - 1, a - 1, y + 1)) { b--; going = true; } if (x < n.cols.length - 1 && col(x + 1, a - 1, y + 1)) { x++; going = true; } } return [a, b, y - a + 1, x - b + 1]; }
export function pickAll() { const n = sheetNow(); if (!n) return; const a = active(), s = region(n, a.r, a.c), l = last(); if (s[2] * s[3] > 1 && !(l[0] === s[0] && l[1] === s[1] && l[2] === s[2] && l[3] === s[3])) pick([s], a, false); else pick([[0, 0, ROWS, COLS]], a, false); }

/* ---------- copying ---------- */
interface Clip { cells: Cell[][]; from: Span; cols: number[]; joins: Join[]; id: string; cut: boolean; text: string }
let clipped: Clip | null = null;
export const marching = () => (clipped && clipped.id === sheetNow()?.id ? clipped.from : null);
export const letGo = () => { if (!clipped) return false; clipped = null; set({}); return true; };
const esc = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\n/g, '<br>');
/** What is chosen, as plain text and as a table for other programs. */
export function copyCells(cut: boolean): { text: string; html: string } | null {
  const n = sheetNow(), l = picks(); if (!n) return null; if (l.length > 1) { toast('Only one stretch of cells can be copied at a time.'); return null; } const [r, c, h, w] = clip(grown(n, active().r, active().c), l[0]), u = usedOf(n), H = Math.max(1, allRows(l[0]) ? Math.min(h, u.rows - r) : h), W = Math.max(1, allCols(l[0]) ? Math.min(w, u.cols - c) : w), g = grown(n, r + H - 1, c + W - 1);
  const rows: string[] = [], html: string[] = [], cells: Cell[][] = []; for (let i = r; i < r + H; i++) { if (!g.rows[i] && g.tall && !cut) continue; const a: string[] = [], b: string[] = []; cells.push(g.cells[i].slice(c, c + W)); for (let j = c; j < c + W; j++) { const k = joinAt(g, i, j), t = k && (k[0] !== i || k[1] !== j) ? '' : shownWide(g, i, j); a.push(/[\t\n"]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t); if (k && (k[0] !== i || k[1] !== j)) continue; const s = cellStyle(g, i, j), x = g.cells[i][j]; b.push(`<td${k ? ` colspan="${k[3]}" rowspan="${k[2]}"` : ''} style="font:${s.italic ? 'italic ' : ''}${s.weight} ${s.size}pt '${s.font}';color:${s.color};text-align:${s.align}${x.fill ? `;background:${x.fill}` : ''}${x.underline || x.strike ? `;text-decoration:${x.underline ? 'underline ' : ''}${x.strike ? 'line-through' : ''}` : ''}">${esc(t)}</td>`); } rows.push(a.join('\t')); html.push(`<tr>${b.join('')}</tr>`); }
  const text = rows.join('\r\n'); clipped = { cells, from: [r, c, H, W], cols: g.cols.slice(c, c + W), joins: (g.joins ?? []).filter((k) => k[0] >= r && k[1] >= c && k[0] + k[2] <= r + H && k[1] + k[3] <= c + W).map((k): Join => [k[0] - r, k[1] - c, k[2], k[3]]), id: n.id, cut, text }; set({}); return { text, html: `<table>${html.join('')}</table>` };
}
/** What a cell says, however narrow it is. */
export const shownWide = (n: TableNode, r: number, c: number) => { const s = shownOf(n, r, c, fieldsNow()); if (!/^#+$/.test(s.t)) return s.t; return shownOf({ ...n, cols: n.cols.map((x, i) => (i === c ? 1e4 : x)) }, r, c, fieldsNow()).t; };
/** Lays cells down where the choice begins, as often as they go into it. */
function lay(cells: Cell[][], joins: Join[], f: (x: Cell, was: Cell, dr: number, dc: number) => Cell) {
  const s = last(), h = cells.length, w = Math.max(...cells.map((x) => x.length)), H = !allRows(s) && s[2] % h === 0 ? s[2] : h, W = !allCols(s) && s[3] % w === 0 ? s[3] : w, [r, c] = s, to: Span = [r, c, H, W];
  change((n) => { const g = over(n, [to], (x, i, j) => { const a = (i - r) % h, b = (j - c) % w; return cells[a][b] ? f(cells[a][b], x, i - a, j - b) : x; }), rest = (g.joins ?? []).filter((k) => k[0] + k[2] <= r || k[1] + k[3] <= c || k[0] >= r + H || k[1] >= c + W), more: Join[] = []; if (joins.length) for (let i = 0; i < H; i += h) for (let j = 0; j < W; j += w) joins.forEach((k) => more.push([k[0] + r + i, k[1] + c + j, k[2], k[3]])); return fitRows(g.joins || more.length ? { ...g, joins: [...rest, ...more] } : g, rowsOf(g, [to])); }); pick([to], { r, c }, false);
}
export function pasteCells(text: string, how: 'all' | 'values' | 'look' | 'turned' = 'all'): boolean {
  const k = clipped, same = k && k.text.replace(/\r/g, '') === text.replace(/\r/g, '').replace(/\n$/, ''); if (!sheetNow()) return false;
  if (same && k.cut && how === 'all') { const n = sheetNow()!, [r, c] = last(), [a, b, h, w] = k.from; if (n.id === k.id) asOne(() => { const block = k.cells, dr = r - a, dc = c - b; if (!dr && !dc) return; change((m) => over(m, [k.from], () => NONE, false)); change((m) => { const g = over(m, [[r, c, h, w]], (_x, i, j) => block[i - r][j - c]); return { ...g, joins: [...(g.joins ?? []).filter((q) => !inSpan(k.from, q[0], q[1]) && !inSpan([r, c, h, w], q[0], q[1])), ...k.joins.map((q): Join => [q[0] + r, q[1] + c, q[2], q[3]])] }; }); edit((d) => followed(d, n.id, k.from, dr, dc)); pick([[r, c, h, w]], { r, c }, false); }); else { asOne(() => { lay(k.cells, k.joins, (x) => x); const s = get(); edit((d) => ({ ...d, pages: d.pages.map((p) => { const nodes = mapNodes(p.nodes, (x) => (x.id === k.id && x.type === 'table' ? over(x, [k.from], () => NONE, false) : x)); return nodes === p.nodes ? p : { ...p, nodes }; }) }), '', { page: s.page }); }); } clipped = null; return true; }
  if (same) { const [a, b] = k.from, src = sheetNow()!; const cells = how === 'values' ? k.cells.map((row, i) => row.map((x, j) => { if (!x.t.startsWith('=')) return x; const v = src.id === k.id ? shownOf(src, a + i, b + j, fieldsNow()).v : k.text.split('\n')[i]?.split('\t')[j] ?? ''; return { ...x, t: typeof v === 'boolean' ? String(v).toUpperCase() : String(v) }; })) : k.cells;
    if (how === 'turned') lay(cells[0].map((_, j) => cells.map((row) => row[j])), [], (x) => (x.t.startsWith('=') ? { ...x, t: x.t } : x)); else lay(cells, how === 'values' ? [] : k.joins, (x, was, r, c) => (how === 'look' ? { ...x, t: was.t, marks: undefined } : how === 'values' ? { ...was, t: x.t } : x.t.startsWith('=') ? { ...x, t: carried(x.t, r - a, c - b) } : x)); return true; }
  const told = parted(text.replace(/\r\n?/g, '\n').replace(/\n$/, '')), rows = how === 'turned' ? Array.from({ length: Math.max(...told.map((l) => l.length)) }, (_, j) => told.map((l) => l[j] ?? '')) : told; lay(rows.map((row) => row.map((t) => ({ t }))), [], (x, was) => { const { marks: _, ...y } = was; return { ...y, ...typed(x.t, was) }; }); return true;
}
/** Cells from another program, with their look. */
export function pasteTable(n: TableNode) { lay(n.cells.map((r) => r.map((x) => (x.t || x.fill || x.bold ? { ...x, ...typed(x.t), size: x.size } : NONE))), n.joins ?? [], (x) => { const y = { ...x }; if (y.num === undefined) delete y.num; return y; }); }
/** Lines and tabs, with what stands in quotes kept together. */
function parted(t: string): string[][] { const out: string[][] = [[]]; let x = '', q = false; for (let i = 0; i < t.length; i++) { const c = t[i]; if (q) { if (c === '"') { if (t[i + 1] === '"') { x += '"'; i++; } else q = false; } else x += c; } else if (c === '"' && !x) q = true; else if (c === '\t') { out[out.length - 1].push(x); x = ''; } else if (c === '\n') { out[out.length - 1].push(x); x = ''; out.push([]); } else x += c; } if (q) return t.split('\n').map((l) => l.split('\t')); out[out.length - 1].push(x); return out; }

/* ---------- filling ---------- */
const LISTS = ['January February March April May June July August September October November December', 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec', 'Monday Tuesday Wednesday Thursday Friday Saturday Sunday', 'Mon Tue Wed Thu Fri Sat Sun', 'Januar Februar März April Mai Juni Juli August September Oktober November Dezember', 'Montag Dienstag Mittwoch Donnerstag Freitag Samstag Sonntag', 'Q1 Q2 Q3 Q4'].map((x) => x.split(' '));
/** How a row of cells goes on: what stands `k` places after the first. */
function series(l: Cell[], copy: boolean): (k: number) => Cell {
  const m = l.length, same = (k: number) => l[((k % m) + m) % m], v = l.map((x) => (x.t.trim() && !x.t.startsWith('=') && x.num !== '@' ? Number(x.t) : NaN)); if (copy || l.some((x) => x.t.startsWith('=') || !x.t)) return same; const round = (x: number) => String(+x.toPrecision(14));
  if (v.every(Number.isFinite)) { const day = l.every((x) => isDate(x.num)); if (m === 1) return day ? (k) => ({ ...l[0], t: round(v[0] + k) }) : same; if (day) { const p = v.map(fromSerial), step = (p[1].getUTCFullYear() - p[0].getUTCFullYear()) * 12 + p[1].getUTCMonth() - p[0].getUTCMonth(); if (step && p.every((x, i) => x.getUTCDate() === p[0].getUTCDate() && (x.getUTCFullYear() - p[0].getUTCFullYear()) * 12 + x.getUTCMonth() - p[0].getUTCMonth() === step * i)) return (k) => { const at0 = p[0].getUTCMonth() + step * k, y = p[0].getUTCFullYear() + Math.floor(at0 / 12), mo = ((at0 % 12) + 12) % 12, d = Math.min(p[0].getUTCDate(), new Date(Date.UTC(y, mo + 1, 0)).getUTCDate()); return { ...same(k), t: String(toSerial(y, mo + 1, d) + (v[0] % 1)) }; }; }
    const mx = (m - 1) / 2, my = sum(v) / m, b = sum(v.map((y, i) => (i - mx) * (y - my))) / sum(v.map((_, i) => (i - mx) ** 2)); return (k) => ({ ...same(k), t: round(my + b * (k - mx)) }); }
  const list = LISTS.find((q) => l.every((x) => q.some((w) => w.toLowerCase() === x.t.toLowerCase()))); if (list) { const i = l.map((x) => list.findIndex((w) => w.toLowerCase() === x.t.toLowerCase())), step = m > 1 ? i[1] - i[0] : 1, up = l[0].t === l[0].t.toUpperCase() && l[0].t.length > 2; return (k) => { const w = list[(((i[0] + step * k) % list.length) + list.length) % list.length]; return { ...same(k), t: up ? w.toUpperCase() : w }; }; }
  const p = l.map((x) => /^(.*?)(\d+)$/s.exec(x.t)); if (p.every((x) => x && x[1] === p[0]![1])) { const a = +p[0]![2], step = m > 1 ? +p[1]![2] - a : 1, long = p[0]![2].startsWith('0') ? p[0]![2].length : 0; return (k) => ({ ...same(k), t: `${p[0]![1]}${String(Math.abs(a + step * k)).padStart(long, '0')}` }); } return same;
}
/** Goes on with the chosen cells into a longer stretch, down, up or to the side. */
export function fill(from: Span, to: Span, copy = false) {
  const [r, c, h, w] = from, down = to[2] !== h; change((n) => { const g = grown(n, to[0] + to[2] - 1, to[1] + to[3] - 1), made = new Map<number, (k: number) => Cell>(); const of = (line: number) => { let f = made.get(line); if (!f) made.set(line, (f = series(Array.from({ length: down ? h : w }, (_, i) => (down ? g.cells[r + i][line] : g.cells[line][c + i])), copy))); return f; };
    const m = over(g, [to], (x, i, j) => { if (inSpan(from, i, j)) return x; const k = down ? i - r : j - c, y = of(down ? j : i)(k), q = down ? h : w, src = ((k % q) + q) % q; return y.t.startsWith('=') ? { ...y, t: carried(y.t, down ? i - (r + src) : 0, down ? 0 : j - (c + src)) } : y; }, false); return fitRows(m, rowsOf(m, [to])); }); pick([to], { r, c }, false);
}
/** Ctrl+D and Ctrl+R: the first row or column goes into the rest. */
export function fillIn(down: boolean) { const s = last(), n = sheetNow(); if (!n) return; const [r, c, h, w] = clip(grown(n, s[0] + (allRows(s) ? 0 : s[2] - 1), s[1] + (allCols(s) ? 0 : s[3] - 1)), s); if (down ? h > 1 : w > 1) fill(down ? [r, c, 1, w] : [r, c, h, 1], [r, c, h, w], true); else if (down ? r > 0 : c > 0) { fill(down ? [r - 1, c, 1, w] : [r, c - 1, h, 1], down ? [r - 1, c, 2, w] : [r, c - 1, h, 2], true); pick([[r, c, h, w]], { r, c }, false); } }

/* ---------- sorting and filtering ---------- */
/** Whether a first row names what stands below it. */
export const headed = (n: TableNode, s: Span) => { if (s[2] < 2) return false; const a = n.cells[s[0]], b = n.cells[s[0] + 1], l = Array.from({ length: s[3] }, (_, i) => s[1] + i); const word = (x: Cell) => !!x.t && !x.t.startsWith('=') && !Number.isFinite(Number(x.t)); return l.every((c) => !a[c].t || word(a[c])) && l.some((c) => a[c].t) && (l.some((c) => b[c].t && !word(b[c])) || l.some((c) => (a[c].bold && !b[c].bold) || (a[c].fill ?? '') !== (b[c].fill ?? ''))); };
/** The rows a sort or filter is about: those chosen, or all that hang together round the cell. */
export function band(n: TableNode): { all: Span; head: boolean } { const s = last(), a = active(); if (n.band && inSpan(n.band, a.r, a.c)) return { all: n.band, head: true }; const all = s[2] > 1 && !allRows(s) ? clip(n, s) : region(n, Math.min(a.r, n.rows.length - 1), Math.min(a.c, n.cols.length - 1)); return { all, head: headed(n, all) }; }
export function sortBy(up: boolean, col = active().c) {
  const n = sheetNow(); if (!n) return; const { all, head } = band(n), top = all[0] + (head ? 1 : 0), long = all[2] - (head ? 1 : 0); if (long < 2) { toast('There is nothing here to sort.'); return; } if (n.joins?.some((j) => j[0] < top + long && j[0] + j[2] > top && j[1] < all[1] + all[3] && j[1] + j[3] > all[1])) { toast('Joined cells are in the way. Split them first.'); return; }
  const rank = (v: string | number | boolean) => (v === '' ? 3 : typeof v === 'number' ? 0 : typeof v === 'string' ? 1 : 2), seen = Array.from({ length: long }, (_, i) => top + i).filter((r) => n.rows[r] > 0), key = seen.map((r) => ({ r, v: shownOf(n, r, col, fieldsNow()).v })); key.sort((a, b) => { const x = rank(a.v), y = rank(b.v); if (x === 3 || y === 3) return x - y || a.r - b.r; const d = x !== y ? x - y : typeof a.v === 'string' ? a.v.localeCompare(String(b.v), undefined, { sensitivity: 'base' }) : Number(a.v) - Number(b.v); return (up ? d : -d) || a.r - b.r; });
  const from = new Map(seen.map((r, i) => [r, key[i].r])); change((m) => ({ ...over(m, [[top, all[1], long, all[3]]], (x, r, c) => { const q = from.get(r); if (q === undefined || q === r) return x; const y = m.cells[q][c]; return y.t.startsWith('=') ? { ...y, t: carried(y.t, r - q, 0) } : y; }, false) }));
}
/** Hides the rows a filter does not let through, and shows those it does. */
export function sieved(n: TableNode, sift: TableNode['sift'], b = n.band): TableNode { const base = n.tall ?? n.rows, off = sifted({ ...n, rows: base, sift, band: b }, fieldsNow()), { tall: _t, sift: _s, band: _b, ...rest } = n; return sized({ ...rest, ...(b && { band: b }), ...(sift?.length && { sift }), rows: off.size ? base.map((h, i) => (off.has(i) ? 0 : h)) : base, ...(off.size && { tall: base }) } as TableNode); }
export function filterOn() { const n = sheetNow(); if (!n) return; if (n.band) filterOff(); else { const { all } = band(n); if (all[2] < 2) { toast('Choose a cell in a list with a heading first.'); return; } change((m) => ({ ...m, band: all })); } }
/** `sieved` with no band has to forget the old one, which a default would bring back. */
export const filterOff = () => change((m) => { const { band: _, ...x } = sieved(m, undefined); return x as TableNode; });
export const siftBy = (c: number, q?: Omit<NonNullable<TableNode['sift']>[number], 'c'>) => change((n) => sieved(n, [...(n.sift ?? []).filter((x) => x.c !== c), ...(q ? [{ ...q, c }] : [])]));

/* ---------- rows, columns and panes ---------- */
export type Way = 'rows' | 'cols';
/** The rows or columns that the choice touches. */
export const linesOf = (way: Way, n = sheetNow()!): [number, number][] => { const l = picks().map((s): [number, number] => (way === 'rows' ? [s[0], s[2]] : [s[1], s[3]])).sort((a, b) => a[0] - b[0]), out: [number, number][] = []; for (const [a, k] of l) { const z = out[out.length - 1]; if (z && a <= z[0] + z[1]) z[1] = Math.max(z[1], a + k - z[0]); else out.push([a, k]); } const most = way === 'rows' ? n.rows.length : n.cols.length; return out.map(([a, k]) => [a, k >= (way === 'rows' ? ROWS : COLS) ? most : k]); };
export function resize(way: Way, l: [number, number][], size: number, key = '') { change((n) => { const end = Math.max(...l.map(([a, k]) => a + k)) - 1, g = way === 'rows' ? grown(n, end, 0) : grown(n, 0, end), v = Math.max(0, Math.min(way === 'rows' ? 409 : 1500, size)), hit = (i: number) => l.some(([a, k]) => i >= a && i < a + k); return sized(way === 'rows' ? { ...g, rows: g.rows.map((x, i) => (hit(i) ? v : x)), ...(g.tall && { tall: g.tall.map((x, i) => (hit(i) ? v : x)) }) } : { ...g, cols: g.cols.map((x, i) => (hit(i) ? v : x)) }); }, key); }
export const hide = (way: Way) => resize(way, linesOf(way), 0);
/** Brings back what is hidden inside the choice, and right next to it. */
export const unhide = (way: Way) => { const l = linesOf(way); change((n) => { const g = way === 'rows' ? n.tall ?? n.rows : n.cols, base = way === 'rows' ? ROW : COL, hit = (i: number) => l.some(([a, k]) => i >= a - 1 && i <= a + k), more = g.map((x, i) => (!x && hit(i) ? base : x)); return way === 'rows' ? n.tall ? sieved({ ...n, tall: more }, n.sift) : sized({ ...n, rows: more }) : sized({ ...n, cols: more }); }); };
export const fitLines = (way: Way, l = linesOf(way)) => change((n) => { const all = l.flatMap(([a, k]) => Array.from({ length: Math.min(k, 5000) }, (_, i) => a + i)); return way === 'rows' ? fitRows(n, all, true) : fitCols(n, all); });
export const freeze = (how: 'here' | 'row' | 'col' | 'off') => { const a = active(), hold = how === 'off' ? undefined : how === 'row' ? { r: 1, c: 0 } : how === 'col' ? { r: 0, c: 1 } : { r: a.r, c: a.c }; change((n) => ({ ...n, hold: hold && hold.r + hold.c ? hold : undefined })); const f = frame(); if (f) set({ view: { z: f.z, x: f.room.x, y: f.room.y } }); };

/* ---------- sums and rules ---------- */
export const ref = (s: Span) => `${colName(s[1])}${s[0] + 1}${s[2] * s[3] > 1 ? `:${colName(Math.min(COLS, s[1] + s[3]) - 1)}${Math.min(ROWS, s[0] + s[2])}` : ''}`;
/** A sum of the numbers above or to the left, or one below each chosen column. */
export function autoSum(name = 'SUM') {
  const n = sheetNow(); if (!n) return; const s = last(), a = active(), num = (r: number, c: number) => r >= 0 && c >= 0 && has(n, r, c) && typeof shownOf(n, r, c, fieldsNow()).v === 'number';
  if (s[2] * s[3] > 1 && !joinedHere()) { const [r, c, h, w] = clip(n, s), lastFree = h > 1 && Array.from({ length: w }, (_, i) => !has(n, r + h - 1, c + i)).every(Boolean), wide = h === 1, to = lastFree ? r + h - 1 : r + h, end = lastFree ? h - 1 : h; change((m) => (wide ? over(m, [[r, c + w, 1, 1]], (x) => ({ ...x, t: `=${name}(${ref([r, c, 1, w])})` })) : over(m, [[to, c, 1, w]], (x, _r, j) => ({ ...x, num: x.num ?? m.cells[r + end - 1]?.[j]?.num, t: `=${name}(${ref([r, j, end, 1])})` })))); return; }
  let k = a.r - 1; while (num(k, a.c)) k--; let from: Span | null = k < a.r - 1 ? [k + 1, a.c, a.r - 1 - k, 1] : null; if (!from) { k = a.c - 1; while (num(a.r, k)) k--; if (k < a.c - 1) from = [a.r, k + 1, 1, a.c - 1 - k]; } const t = `=${name}(${from ? ref(from) : ''})`; startDraft('type', t, t.length - 1); const d = get().draft; if (d && from) set({ draft: { ...d, slot: { a: name.length + 2, b: t.length - 1 } } });
}
export const addRule = (r: Omit<Rule, 'id' | 'at'>) => { const l = picks(); change((n) => ({ ...n, rules: [{ ...r, id: uid('r'), at: l.map((s) => clip(grown(n, s[0], s[1]), s)) }, ...(n.rules ?? [])] })); };
export const dropRules = (all = false) => { const l = picks(); change((n) => ({ ...n, rules: all ? [] : (n.rules ?? []).filter((x) => !x.at.some((s) => l.some((q) => s[0] < q[0] + q[2] && q[0] < s[0] + s[2] && s[1] < q[1] + q[3] && q[1] < s[1] + s[3]))) })); };
/** Sum, mean and count of what is chosen. */
let told: { cells: unknown; picks: unknown; fields: unknown; cell: unknown; out: { n: number; nums: number; sum: number; min: number; max: number; num?: string } } | null = null;
export function tally() { const s = get(), n = sheetNow(s); if (!n) return null; if (told && told.cells === n.cells && told.picks === s.picks && told.fields === s.doc && told.cell === s.cell) return told.out; const out = { n: 0, nums: 0, sum: 0, min: Infinity, max: -Infinity, num: undefined as string | undefined }, seen = new Set<number>(), l = picks(), many = l.length > 1; for (const q of l) { const [r, c, h, w] = clip(n, q); for (let i = r; i < r + h; i++) { if (!n.rows[i]) continue; for (let j = c; j < c + w; j++) { if (!n.cells[i][j].t) continue; if (many) { const k = i * COLS + j; if (seen.has(k)) continue; seen.add(k); } const v = shownOf(n, i, j, fieldsNow()).v; if (v === '') continue; out.n++; if (typeof v === 'number') { out.nums++; out.sum += v; out.min = Math.min(out.min, v); out.max = Math.max(out.max, v); const f = n.cells[i][j].num ?? ''; out.num = out.nums === 1 || out.num === f ? f : ''; } } } } told = { cells: n.cells, picks: s.picks, fields: s.doc, cell: s.cell, out }; return out; }
export { leftOf, topOf };
