import type { Cell, Field, TableNode, TextStyle } from './model';
import { colName, value } from './sheet/formula';
import { write } from './sheet/format';
import { flow, setType, type Line } from './text';

/** Everything that draws a table asks here where its cells lie and what stands in them: the canvas, PDF, SVG and shapes. */
const starts = new WeakMap<number[], number[]>(); /** Where each row or column begins, and where the last one ends. */
export const startsOf = (l: number[]) => { let o = starts.get(l); if (!o) { o = [0]; for (const x of l) o.push(o[o.length - 1] + x); starts.set(l, o); } return o; };
/** Which row or column lies at a distance. */
export const indexAt = (l: number[], x: number) => { const s = startsOf(l); let a = 0, b = l.length - 1; while (a < b) { const m = (a + b + 1) >> 1; if (s[m] <= x) a = m; else b = m - 1; } return Math.max(0, a); };
type Join = NonNullable<TableNode['joins']>[number]; const joined = new WeakMap<Join[], Map<string, Join>>();
export const joinAt = (n: TableNode, r: number, c: number): Join | undefined => { if (!n.joins?.length) return; let m = joined.get(n.joins); if (!m) { m = new Map(); for (const j of n.joins) for (let y = 0; y < j[2]; y++) for (let x = 0; x < j[3]; x++) m.set(`${j[0] + y},${j[1] + x}`, j); joined.set(n.joins, m); } return m.get(`${r},${c}`); };
export function cellBox(n: TableNode, r: number, c: number) {
  const j = joinAt(n, r, c), X = startsOf(n.cols), Y = startsOf(n.rows); if (j) [r, c] = j; const r2 = Math.min(n.rows.length, r + (j?.[2] ?? 1)), c2 = Math.min(n.cols.length, c + (j?.[3] ?? 1)); return { x: X[c], y: Y[r], w: X[c2] - X[c], h: Y[r2] - Y[r] };
}
export type CellStyle = TextStyle & { color: string; bg: string | null; valign: NonNullable<Cell['valign']> };
export function cellStyle(n: TableNode, r: number, c: number): TableNode & CellStyle {
  const k = n.cells[r]?.[c] ?? { t: '' }, head = n.head && r === 0;
  return { ...n, font: k.font ?? n.font, size: k.size ?? n.size, underline: k.underline ?? n.underline, strike: k.strike ?? n.strike, weight: (k.bold ?? head ? 700 : n.weight) as 700, ...(k.marks && { marks: k.marks, text: k.t }), italic: k.italic ?? n.italic, align: k.align ?? n.align, valign: k.valign ?? (n.sheet ? 'bottom' : 'middle'), color: k.color ?? (head ? n.headColor : '#293132'), bg: k.fill ?? (head ? n.headFill : null) };
}
export interface Shown { t: string; color?: string; /** What it comes to, before it is written out. */ v: string | number | boolean }
const plainNumber = (t: string) => t.trim() !== '' && /^-?(?:\d+|\d{1,3}(?:,\d{3})+)?(?:\.\d+)?(?:e[-+]?\d+)?%?$/i.test(t.trim());
export const asNumber = (t: string) => { const s = t.trim(); return !plainNumber(s) || (/^-?0\d/.test(s)) ? null : s.endsWith('%') ? Number(s.slice(0, -1).replace(/,/g, '')) / 100 : Number(s.replace(/,/g, '')); };
/** What a cell shows, worked out and written as its format asks. */
export function shownOf(n: TableNode, r: number, c: number, fields: Field[]): Shown {
  const k = n.cells[r]?.[c]; if (!k?.t) return { t: '', v: '' }; let v = value(k.t, fields, n.cells, colName(c) + (r + 1), n.sheet); if (n.sheet && typeof v === 'string' && !k.t.startsWith('=') && k.num !== '@') v = asNumber(v) ?? v;
  if (typeof v === 'boolean') return { t: v ? 'TRUE' : 'FALSE', v }; if (typeof v === 'number') { if (k.num && k.num !== 'General') return { ...write(v, k.num), v }; return { t: k.t.startsWith('=') || !n.sheet ? String(+v.toPrecision(n.sheet ? 10 : 15)) : k.t, v }; } return { ...(k.num ? write(v, k.num) : { t: v }), v };
}
export interface Placed { r: number; c: number; box: { x: number; y: number; w: number; h: number }; s: TableNode & CellStyle; t: string; lines: Line[]; /** Where the words begin. */ x: number; y: number; /** What the words may cover, wider than the cell where they run over empty ones. */ clip: { x: number; y: number; w: number; h: number }; edge?: Cell['edge'] }
let pen: CanvasRenderingContext2D | null = null; const measure = (s: CellStyle, t: string) => { pen ??= document.createElement('canvas').getContext('2d')!; setType(pen, s); return pen.measureText(t).width; };
/** The cells that have something to draw, in view or all of them. */
export function* cellsOf(n: TableNode, fields: Field[], view?: { x: number; y: number; w: number; h: number }): Generator<Placed> {
  const X = startsOf(n.cols), r0 = view ? indexAt(n.rows, view.y) : 0, r1 = view ? indexAt(n.rows, view.y + view.h) : n.rows.length - 1, c0 = view ? indexAt(n.cols, view.x) : 0, c1 = view ? indexAt(n.cols, view.x + view.w) : n.cols.length - 1, seen = new Set<Join>();
  const one = (r: number, c: number): Placed | null => {
    const j = joinAt(n, r, c); if (j) { if (seen.has(j)) return null; seen.add(j); [r, c] = j; } const k = n.cells[r]?.[c]; if (!k || (!k.t && !k.fill && !k.edge && !(n.head && r === 0))) return null; const box = cellBox(n, r, c); if (!box.w || !box.h) return null; const s = cellStyle(n, r, c), got = shownOf(n, r, c, fields); let t = got.t; if (got.color && !k.color) s.color = got.color;
    if (n.sheet && !k.align) s.align = typeof got.v === 'number' ? 'right' : typeof got.v === 'boolean' || /^#(REF|N\/A|NAME|DIV|VALUE|NUM|LOOP|SYNTAX|ERROR)/.test(t) ? 'center' : 'left';
    const pad = n.pad; let clip = box, x = box.x + pad, w = Math.max(1, box.w - pad * 2); if (!t) return { r, c, box, s, t, lines: [], x, y: box.y, clip, edge: k.edge };
    if (n.sheet && !k.wrap && !t.includes('\n')) {
      const wide = measure(s, t); if (wide > w) {
        if (typeof got.v === 'number') t = '#'.repeat(Math.max(1, Math.floor(w / Math.max(1, measure(s, '#')))));
        else if (!j) { const need = wide + pad * 2; let a = c, b = c; const free = (q: number) => q >= 0 && q < n.cols.length && !n.cells[r]?.[q]?.t && !joinAt(n, r, q); if (s.align !== 'right') while (X[b + 1] - box.x < need && free(b + 1)) b++; if (s.align !== 'left') while (box.x + box.w - X[a] < need && free(a - 1)) a--; clip = { ...box, x: X[a], w: X[b + 1] - X[a] }; }
        if (typeof got.v !== 'number') { x = s.align === 'right' ? box.x + box.w - pad - wide : s.align === 'center' ? box.x + (box.w - wide) / 2 : x; w = wide + 1; }
      }
    }
    const f = flow(t, s, w), y = s.valign === 'top' ? box.y + 1 : s.valign === 'bottom' ? box.y + box.h - f.h - 1 : box.y + Math.max(1, (box.h - f.h) / 2); return { r, c, box, s, t, lines: f.lines, x, y: s.valign === 'bottom' && f.h > box.h && k.wrap ? box.y + 1 : y, clip, edge: k.edge };
  };
  for (let r = r0; r <= r1; r++) { if (!n.rows[r]) continue; if (n.sheet) for (let c = c0 - 1, i = 0; c >= 0 && i < 40; c--, i++) if (n.cells[r]?.[c]?.t || joinAt(n, r, c)) { const p = one(r, c); if (p) yield { ...p, ...(p.clip.x + p.clip.w <= view!.x && { t: '', lines: [] }) }; break; } for (let c = c0; c <= c1; c++) { const p = one(r, c); if (p) yield p; } }
}
/** The lines between cells, without those a joined cell covers. Each is x1, y1, x2, y2. */
export function* gridOf(n: TableNode, view?: { x: number; y: number; w: number; h: number }): Generator<[number, number, number, number]> {
  const X = startsOf(n.cols), Y = startsOf(n.rows), R = n.rows.length, C = n.cols.length, r0 = view ? indexAt(n.rows, view.y) : 0, r1 = view ? indexAt(n.rows, view.y + view.h) + 1 : R, c0 = view ? indexAt(n.cols, view.x) : 0, c1 = view ? indexAt(n.cols, view.x + view.w) + 1 : C;
  if (!n.joins?.length) { for (let c = c0; c <= c1; c++) yield [X[c], Y[r0], X[c], Y[r1]]; for (let r = r0; r <= r1; r++) yield [X[c0], Y[r], X[c1], Y[r]]; return; }
  const same = (a: Join | undefined, b: Join | undefined) => !!a && a === b;
  for (let c = c0; c <= c1; c++) { let from = r0; for (let r = r0; r <= r1; r++) if (r === r1 || same(joinAt(n, r, c - 1), joinAt(n, r, c))) { if (r > from) yield [X[c], Y[from], X[c], Y[r]]; from = r + 1; } }
  for (let r = r0; r <= r1; r++) { let from = c0; for (let c = c0; c <= c1; c++) if (c === c1 || same(joinAt(n, r - 1, c), joinAt(n, r, c))) { if (c > from) yield [X[from], Y[r], X[c], Y[r]]; from = c + 1; } }
}
/** An edge reads "1.5 #293132", or "1 dash #000". */
export const edgeOf = (e: string) => { const p = e.split(' '); return { w: +p[0] || 1, color: p[p.length - 1], dash: p[1] === 'dash' ? [3, 2] : p[1] === 'dot' ? [1, 1] : undefined }; };
export const edgesOf = (p: Placed) => (p.edge ?? []).flatMap((e, i) => { if (!e) return []; const { x, y, w, h } = p.box; return [{ ...edgeOf(e), l: ([[x, y, x + w, y], [x + w, y, x + w, y + h], [x, y + h, x + w, y + h], [x, y, x, y + h]] as [number, number, number, number][])[i] }]; });
/** The part of a sheet that has something in it. */
export const usedOf = (n: TableNode) => { let r = 0, c = 0; n.cells.forEach((row, i) => row.forEach((k, j) => { if (k.t || k.fill || k.edge) { r = Math.max(r, i + 1); c = Math.max(c, j + 1); } })); for (const j of n.joins ?? []) if (n.cells[j[0]]?.[j[1]]?.t) { r = Math.max(r, j[0] + j[2]); c = Math.max(c, j[1] + j[3]); } return { rows: Math.min(n.rows.length, r), cols: Math.min(n.cols.length, c) }; };
