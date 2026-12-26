import { retold } from '../tools/media/names';
import { tablesIn } from './book';
import { indexAt, joinAt } from './cells';
import { mapNodes, spin, walk, type Cell, type Node, type Page, type TableNode } from './model';
import { relined } from './sheet/formula';
import { edit, get, patch, set } from './store';

/** What can be done to the rows and columns of a table. */
const cut = <X,>(a: X[], i: number) => a.filter((_, j) => j !== i), ins = <X,>(a: X[], i: number, v: X) => [...a.slice(0, i), v, ...a.slice(i)];
const swap = <X,>(a: X[], i: number, j: number) => a.map((x, k) => (k === i ? a[j] : k === j ? a[i] : x));
const on = (id: string, f: (t: TableNode) => TableNode) => patch([id], (n) => (n.type === 'table' ? f(n) : n));
export const cellAt = (n: TableNode, p: { x: number; y: number }) => { const [x, y] = spin(p.x, p.y, n.x + n.w / 2, n.y + n.h / 2, -n.rot), a = x - n.x, b = y - n.y; if (a < 0 || b < 0 || a > n.w || b > n.h) return null; const r = indexAt(n.rows, b), c = indexAt(n.cols, a), j = joinAt(n, r, c); return j ? { r: j[0], c: j[1] } : { r, c }; };
/** Changes the rows or columns of a table. `to` says where each one is afterwards, and every formula of the file that points there follows. */
function lines(id: string, down: boolean, to: (i: number) => number | null, f: (t: TableNode) => TableNode, trade = false) {
  edit((d) => {
    let was: TableNode | undefined, made: TableNode | undefined; for (const p of d.pages) walk(p.nodes, (n) => { if (n.id === id && n.type === 'table') was = n; }); if (!was || (made = f(was)) === was) return d;
    const own = was.cells, joins = was.joins?.flatMap((j): typeof j[] => { const [i, n] = down ? [j[0], j[2]] : [j[1], j[3]], l = Array.from({ length: n }, (_, k) => to(i + k)).filter((x) => x !== null), lo = Math.min(...l), long = Math.max(...l) - lo + 1; if (!l.length || (trade && long !== n)) return trade ? [j] : []; const q: typeof j = down ? [lo, j[1], long, j[3]] : [j[0], lo, j[2], long]; return q[2] * q[3] > 1 ? [q] : []; });
    if (joins) made = { ...made, joins }; if (!down && was.sift) made = { ...made, sift: was.sift.flatMap((x) => { const c = to(x.c); return c === null ? [] : [{ ...x, c }]; }) };
    const next = made, sized = (p: Page): Page => (next.sheet && p.nodes.some((n) => n.id === id) ? { ...p, w: Math.max(1, p.w + next.w - was!.w), h: Math.max(1, p.h + next.h - was!.h) } : p);
    const tell = (here: string | undefined, inside: boolean) => { const at = tablesIn(d, here), mine = (s?: string) => (s === undefined ? inside : at(s)?.cells === own); return (t: string) => (inside || t.includes('!') ? relined(t, down, to, mine, trade) : t); };
    /** Without going into what lies inside, which has its turn. */
    const shell = <T extends object>(x: T, k: keyof T, t: (s: string) => string): T => { const bare = { ...x, [k]: [] }, y = retold(bare, t); return y === bare ? x : { ...y, [k]: x[k] }; };
    const pages = d.pages.map((p) => { const t = tell(p.id, false), q = sized(shell(p, 'nodes', t)), nodes = mapNodes(p.nodes, (n) => (n.id === id ? retold(next, tell(p.id, true)) : n.type === 'group' ? shell(n, 'kids', t) : retold(n, t))); return nodes === p.nodes ? q : { ...q, nodes }; });
    return { ...retold({ ...d, pages: [] }, tell(undefined, false)), pages };
  });
}
const put = (at: number) => (i: number) => (i >= at ? i + 1 : i), take = (at: number) => (i: number) => (i === at ? null : i > at ? i - 1 : i), trade = (a: number, b: number) => (i: number) => (i === a ? b : i === b ? a : i);
/** An empty cell. In a spreadsheet it looks like the one before it. */
const blank = (t: TableNode, like?: Cell): Cell => (t.sheet && like ? { ...like, t: '' } : { t: '' });
const hop = (p: { r?: number; c?: number }) => { const c = get().cell; if (c) set({ cell: { ...c, ...p } }); };
export const addRow = (id: string, at: number) => { lines(id, true, put(at), (t) => { const h = t.rows[Math.min(Math.max(0, at - (t.sheet ? 1 : 0)), t.rows.length - 1)]; return { ...t, rows: ins(t.rows, at, h), ...(t.tall && { tall: ins(t.tall, at, h) }), h: t.h + h, cells: ins(t.cells, at, t.cols.map((_, j) => blank(t, t.cells[at - 1]?.[j]))) }; }); hop({ r: at }); };
export const addCol = (id: string, at: number) => { lines(id, false, put(at), (t) => { const wide = t.sheet ? t.cols[Math.max(0, at - 1)] : t.w / (t.cols.length + 1), z = t.sheet ? 1 : (t.w - wide) / t.w; return { ...t, w: t.sheet ? t.w + wide : t.w, cols: ins(t.cols.map((x) => x * z), at, wide), cells: t.cells.map((row) => ins(row, at, blank(t, row[at - 1]))) }; }); hop({ c: at }); };
export const dropRow = (id: string, r: number) => { lines(id, true, take(r), (t) => (t.rows.length < 2 ? t : { ...t, h: t.h - t.rows[r], rows: cut(t.rows, r), ...(t.tall && { tall: cut(t.tall, r) }), cells: cut(t.cells, r) })); set({ cell: null }); };
export const dropCol = (id: string, c: number) => { lines(id, false, take(c), (t) => { if (t.cols.length < 2) return t; const z = t.sheet ? 1 : t.w / (t.w - t.cols[c]); return { ...t, w: t.sheet ? t.w - t.cols[c] : t.w, cols: cut(t.cols, c).map((x) => x * z), cells: t.cells.map((row) => cut(row, c)) }; }); set({ cell: null }); };
export const moveRow = (id: string, r: number, to: number) => { lines(id, true, trade(r, to), (t) => (to < 0 || to >= t.rows.length ? t : { ...t, rows: swap(t.rows, r, to), ...(t.tall && { tall: swap(t.tall, r, to) }), cells: swap(t.cells, r, to) }), true); hop({ r: to }); };
export const moveCol = (id: string, c: number, to: number) => { lines(id, false, trade(c, to), (t) => (to < 0 || to >= t.cols.length ? t : { ...t, cols: swap(t.cols, c, to), cells: t.cells.map((row) => swap(row, c, to)) }), true); hop({ c: to }); };
export const even = (id: string, what: 'rows' | 'cols') => on(id, (t) => ({ ...t, [what]: t[what].map(() => (what === 'rows' ? t.h : t.w) / t[what].length) }) as TableNode);
export const setCell = (id: string, r: number, c: number, p: Partial<Cell>) => on(id, (t) => ({ ...t, cells: t.cells.map((row, i) => (i === r ? row.map((x, j) => (j === c ? { ...x, ...p } : x)) : row)) }));
export const isTable = (n?: Node): n is TableNode => n?.type === 'table';
