import { cellBox } from './render';
import { spin, type Cell, type Node, type TableNode } from './model';
import { get, patch, set } from './store';

/** What can be done to the rows and columns of a table. */
const cut = <X,>(a: X[], i: number) => a.filter((_, j) => j !== i), ins = <X,>(a: X[], i: number, v: X) => [...a.slice(0, i), v, ...a.slice(i)];
const swap = <X,>(a: X[], i: number, j: number) => a.map((x, k) => (k === i ? a[j] : k === j ? a[i] : x));
const on = (id: string, f: (t: TableNode) => TableNode) => patch([id], (n) => (n.type === 'table' ? f(n) : n));
export const cellAt = (n: TableNode, p: { x: number; y: number }) => { const [x, y] = spin(p.x, p.y, n.x + n.w / 2, n.y + n.h / 2, -n.rot); for (let r = 0; r < n.rows.length; r++) for (let c = 0; c < n.cols.length; c++) { const b = cellBox(n, r, c); if (x - n.x >= b.x && x - n.x <= b.x + b.w && y - n.y >= b.y && y - n.y <= b.y + b.h) return { r, c }; } return null; };
export const addRow = (id: string, at: number) => { on(id, (t) => { const h = t.rows[Math.min(at, t.rows.length - 1)]; return { ...t, rows: ins(t.rows, at, h), h: t.h + h, cells: ins(t.cells, at, t.cols.map((): Cell => ({ t: '' }))) }; }); const c = get().cell; if (c) set({ cell: { ...c, r: at } }); };
export const addCol = (id: string, at: number) => { on(id, (t) => { const w = t.w / (t.cols.length + 1), z = (t.w - w) / t.w; return { ...t, cols: ins(t.cols.map((x) => x * z), at, w), cells: t.cells.map((row) => ins(row, at, { t: '' } as Cell)) }; }); const c = get().cell; if (c) set({ cell: { ...c, c: at } }); };
export const dropRow = (id: string, r: number) => { on(id, (t) => (t.rows.length < 2 ? t : { ...t, h: t.h - t.rows[r], rows: cut(t.rows, r), cells: cut(t.cells, r) })); set({ cell: null }); };
export const dropCol = (id: string, c: number) => { on(id, (t) => { if (t.cols.length < 2) return t; const z = t.w / (t.w - t.cols[c]); return { ...t, cols: cut(t.cols, c).map((x) => x * z), cells: t.cells.map((row) => cut(row, c)) }; }); set({ cell: null }); };
export const moveRow = (id: string, r: number, to: number) => { on(id, (t) => (to < 0 || to >= t.rows.length ? t : { ...t, rows: swap(t.rows, r, to), cells: swap(t.cells, r, to) })); const c = get().cell; if (c) set({ cell: { ...c, r: to } }); };
export const moveCol = (id: string, c: number, to: number) => { on(id, (t) => (to < 0 || to >= t.cols.length ? t : { ...t, cols: swap(t.cols, c, to), cells: t.cells.map((row) => swap(row, c, to)) })); const k = get().cell; if (k) set({ cell: { ...k, c: to } }); };
export const even = (id: string, what: 'rows' | 'cols') => on(id, (t) => ({ ...t, [what]: t[what].map(() => (what === 'rows' ? t.h : t.w) / t[what].length) }) as TableNode);
export const setCell = (id: string, r: number, c: number, p: Partial<Cell>) => on(id, (t) => ({ ...t, cells: t.cells.map((row, i) => (i === r ? row.map((x, j) => (j === c ? { ...x, ...p } : x)) : row)) }));
export const isTable = (n?: Node): n is TableNode => n?.type === 'table';
