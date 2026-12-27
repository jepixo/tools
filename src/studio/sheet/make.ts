import { make, uid, type Cell, type Page, type TableNode } from '../model';

/** Spreadsheets: a page that is one endless table. */
export const COL = 48, ROW = 15, LINE = '#d9dce0';
/** An empty cell. All that have never been touched are this one. */
export const NONE: Cell = Object.freeze({ t: '' });
const sum = (l: number[]) => l.reduce((a, b) => a + b, 0);
export function sheetNode(name: string, cells: Cell[][] = [], p: Partial<TableNode> = {}): TableNode {
  const rows = p.rows ?? Array<number>(Math.max(100, cells.length + 50)).fill(ROW), cols = p.cols ?? Array<number>(Math.max(26, (cells[0]?.length ?? 0) + 5)).fill(COL), blank = Object.freeze(cols.map(() => NONE)) as Cell[];
  return { ...make.table(0, 0, sum(cols), 1, 1), name, sheet: true, head: false, font: 'Helvetica', size: 11, line: 1.15, pad: 2.25, stroke: LINE, strokeW: 0.5, ...p, cols, rows, cells: rows.map((_, r) => (cells[r] ? (cells[r].length === cols.length ? cells[r] : cols.map((_x, c) => cells[r][c] ?? NONE)) : blank)), w: sum(cols), h: sum(rows) };
}
/** A page of a spreadsheet, as large as what it holds. */
export const sheetPage = (n: TableNode, p: Partial<Page> = {}): Page => make.page(n.w, n.h, n.name, { margin: 0, nodes: [n], ...p });
export const newSheet = (name: string): Page => sheetPage(sheetNode(name));
/** The table that a page of a spreadsheet is. */
export const sheetIn = (p?: Page): TableNode | undefined => p?.nodes.find((n): n is TableNode => n.type === 'table' && !!n.sheet);
/** A name for one more sheet. */
export const freeName = (had: string[], base = 'Sheet', i = 1) => { const l = new Set(had.map((x) => x.toLowerCase())); while (l.has(`${base}${i}`.toLowerCase())) i++; return `${base}${i}`; };
export const ruleId = () => uid('r');
