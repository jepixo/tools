import { usedOf } from '../../../studio/cells';
import { boxOf, moveBy, type Cell, type Span, type TableNode } from '../../../studio/model';
import { colName } from '../../../studio/sheet/formula';
import { COL, NONE, ROW, sheetIn, sheetNode } from '../../../studio/sheet/make';
import type { Doc, Page } from './from';

/** As many columns as Excel has. */
const MOST = 16384;
const place = (s: string) => [...s.toUpperCase()].reduce((n, c) => n * 26 + c.charCodeAt(0) - 64, 0) - 1;
/** Cells a formula points at, but not words in quotes, names that look like cells, or functions such as LOG10(. */
const AT = /"(?:[^"]|"")*"|(?<![\p{L}\p{N}_.$])(\$?)([A-Za-z]{1,3})(\$?)(\d+)(?![\p{L}\p{N}_.(!])/gu;
/** A formula that points at the same things once rows are columns. A dollar sign goes along with its part. */
export const turnedFormula = (f: string) => f.replace(AT, (all, a: string, col: string, b: string, row: string) => (!col ? all : +row < 1 || +row > MOST ? '#REF' : `${b}${colName(+row - 1)}${a}${place(col) + 1}`));
const formula = (t: string | undefined) => (t?.startsWith('=') ? turnedFormula(t) : t), other = (s: Span): Span => [s[1], s[0], s[3], s[2]];

/** One sheet with its rows as columns. Null when it is too long to fit across. */
export function turnedSheet(n: TableNode): TableNode | null {
  const u = usedOf(n), R = Math.max(1, u.rows), C = Math.max(1, u.cols); if (R > MOST) return null;
  const cells: Cell[][] = Array.from({ length: C }, (_, c) => Array.from({ length: R }, (_, r) => { const k = n.cells[r]?.[c]; if (!k || k === NONE) return NONE; const [t, r1, b, l] = k.edge ?? []; return { ...k, t: formula(k.t)!, ...(k.edge && { edge: [l ?? null, b ?? null, r1 ?? null, t ?? null] }) }; }));
  const long = (r: number) => { let m = 0; for (let c = 0; c < C; c++) { const k = cells[c][r]; if (!k.wrap && !k.t.startsWith('=')) m = Math.max(m, ...k.t.split('\n').map((x) => x.length)); } return Math.min(240, Math.max(COL, m * 5.8 + 10)); }, rest = Math.max(0, 26 - R), more = Math.max(0, 60 - C), full = (row: Cell[]) => (rest ? [...row, ...Array<Cell>(rest).fill(NONE)] : row);
  const high = (c: number) => Math.max(ROW, ...cells[c].map((k) => (k.t.includes('\n') ? k.t.split('\n').length * ROW : (k.size ?? 11) * 1.36)));
  const { id, name, x, y, font, size, pad, stroke, strokeW, line } = n;
  return sheetNode(name, cells.map(full), { id, x, y, font, size, pad, stroke, strokeW, line, cols: [...Array.from({ length: R }, (_, r) => long(r)), ...Array<number>(rest).fill(COL)], rows: [...Array.from({ length: C }, (_, c) => Math.min(400, high(c))), ...Array<number>(more).fill(ROW)], joins: n.joins?.map(other), hold: n.hold && { r: n.hold.c, c: n.hold.r }, rules: n.rules?.map((q) => ({ ...q, at: q.at.map(other), a: formula(q.a), b: formula(q.b) })) });
}
/** Every sheet of a file turned, so that formulas from one to another still meet. */
export function turned(d: Doc): Doc | null {
  const pages: Page[] = []; for (const p of d.pages) {
    const n = sheetIn(p); if (!n) { pages.push(p); continue; } const t = turnedSheet(n); if (!t) return null; const u = usedOf(t), low = t.rows.slice(0, u.rows + 1).reduce((a, b) => a + b, 0); let y = low;
    pages.push({ ...p, w: t.w, h: t.h, nodes: p.nodes.map((k) => { if (k === n) return t; const b = boxOf(k), m = moveBy(k, 4 - b.x, y - b.y); y += b.h + ROW; return m; }) });
  } return { ...d, pages };
}
