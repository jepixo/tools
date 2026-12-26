import { boardOf, pagesOf } from '../boards';
import { indexAt, startsOf } from '../cells';
import type { Page, Rect, Span, TableNode } from '../model';
import { get, set, setSteady, type State } from '../store';
import { COL, ROW, sheetIn } from './make';

/** How a spreadsheet lies on the screen: the part that stays, the part that scrolls, and the empty cells that go on behind the last one. */
export const HEAD = { w: 46, h: 24, bar: 38, foot: 49, side: 13 }, ROWS = 1048576, COLS = 16384, ONE = 4 / 3;
let clear: Rect = { x: 0, y: 0, w: 800, h: 600 };
/** Told by the canvas how much of it the panels leave free. */
export const seat = (r: Rect) => { clear = r; };
export const seated = () => clear;
/** Where the cells are, inside the headings. */
export const room = (): Rect => ({ x: clear.x + HEAD.w, y: clear.y + HEAD.bar + HEAD.h, w: Math.max(40, clear.w - HEAD.w - HEAD.side), h: Math.max(40, clear.h - HEAD.bar - HEAD.h - HEAD.foot) });
/** The page of a spreadsheet that is in view, if the canvas is one. */
export const sheetPageNow = (s: State = get()): Page | undefined => { if (boardOf(s.doc, s.page)?.kind !== 'sheet') return undefined; return s.doc.pages.find((p) => p.id === s.page && !p.loose); };
export const sheetNow = (s: State = get()): TableNode | undefined => sheetIn(sheetPageNow(s));
/** Where a column or row begins, also one that is not there yet. */
export const leftOf = (n: TableNode, c: number) => (c <= n.cols.length ? startsOf(n.cols)[c] : n.w + (c - n.cols.length) * COL);
export const topOf = (n: TableNode, r: number) => (r <= n.rows.length ? startsOf(n.rows)[r] : n.h + (r - n.rows.length) * ROW);
export const wideOf = (n: TableNode, c: number) => n.cols[c] ?? COL;
export const tallOf = (n: TableNode, r: number) => n.rows[r] ?? ROW;
export const colAt = (n: TableNode, x: number) => Math.max(0, Math.min(COLS - 1, x < n.w ? indexAt(n.cols, x) : n.cols.length + Math.floor((x - n.w) / COL)));
export const rowAt = (n: TableNode, y: number) => Math.max(0, Math.min(ROWS - 1, y < n.h ? indexAt(n.rows, y) : n.rows.length + Math.floor((y - n.h) / ROW)));

export interface Frame { n: TableNode; room: Rect; z: number; /** How much stays put, in units of the page. */ fx: number; fy: number; vx: number; vy: number }
/** Panes only stay put while enough is left to scroll. */
const held = (n: TableNode, z: number, r: Rect) => { const w = n.hold ? leftOf(n, n.hold.c) : 0, h = n.hold ? topOf(n, n.hold.r) : 0; return { fx: w * z < r.w * 0.8 ? w : 0, fy: h * z < r.h * 0.8 ? h : 0 }; };
export function frame(s: State = get()): Frame | undefined { const n = sheetNow(s); if (!n) return undefined; const r = room(); return { n, room: r, z: s.view.z, ...held(n, s.view.z, r), vx: s.view.x, vy: s.view.y }; }
export const sx = (f: Frame, x: number) => (x < f.fx ? f.room.x + x * f.z : x * f.z + f.vx), sy = (f: Frame, y: number) => (y < f.fy ? f.room.y + y * f.z : y * f.z + f.vy);
export const px = (f: Frame, X: number) => { const k = (X - f.room.x) / f.z; return k < f.fx ? k : (X - f.vx) / f.z; }, py = (f: Frame, Y: number) => { const k = (Y - f.room.y) / f.z; return k < f.fy ? k : (Y - f.vy) / f.z; };
/** From one line to another on the screen, without what has gone under the part that stays. */
const reach = (a: number, b: number, hold: number, at: number, v: number, z: number): [number, number] => { const edge = at + hold * z, lo = a < hold ? at + a * z : Math.max(edge, a * z + v), hi = b <= hold ? at + b * z : Math.max(edge, b * z + v); return [lo, hi]; };
export const spanX = (f: Frame, a: number, b: number) => reach(leftOf(f.n, a), leftOf(f.n, b), f.fx, f.room.x, f.vx, f.z), spanY = (f: Frame, a: number, b: number) => reach(topOf(f.n, a), topOf(f.n, b), f.fy, f.room.y, f.vy, f.z);
export function spanRect(f: Frame, s: Span): Rect { const [x, X] = spanX(f, s[1], Math.min(COLS, s[1] + s[3])), [y, Y] = spanY(f, s[0], Math.min(ROWS, s[0] + s[2])); return { x, y, w: X - x, h: Y - y }; }
/** The rows and columns to be seen: those that stay and those that scroll. */
export const inSight = (f: Frame) => { const n = f.n, c0 = f.fx ? n.hold!.c : 0, r0 = f.fy ? n.hold!.r : 0, x = f.room.x + f.fx * f.z, y = f.room.y + f.fy * f.z; return { c0, r0, c1: Math.max(c0, colAt(n, (x - f.vx) / f.z)), c2: colAt(n, (f.room.x + f.room.w - f.vx) / f.z), r1: Math.max(r0, rowAt(n, (y - f.vy) / f.z)), r2: rowAt(n, (f.room.y + f.room.h - f.vy) / f.z) }; };

/** A sheet always fills its window: it cannot be pushed away from the headings. */
setSteady((v, s) => { const n = sheetNow(s); if (!n) return v; const r = room(), z = Math.min(ONE * 5, Math.max(ONE * 0.1, v.z)), k = z / v.z, x = k === 1 ? v.x : r.x + (v.x - r.x) * k, y = k === 1 ? v.y : r.y + (v.y - r.y) * k; const w = leftOf(n, COLS) * z, h = topOf(n, ROWS) * z; const q = { z, x: Math.min(r.x, Math.max(r.x + r.w - w, x)), y: Math.min(r.y, Math.max(r.y + r.h - h, y)) }; return q.x === v.x && q.y === v.y && q.z === v.z ? v : q; });

const kept = new Map<string, { view: State['view']; cell: State['cell']; picks: State['picks'] }>();
/** Shows a sheet the way it was left. */
export function goSheet(id: string, typing = false) {
  const s = get(), p = s.doc.pages.find((q) => q.id === id), n = sheetIn(p); if (!p || !n) return; if (s.page !== id && sheetNow(s)) kept.set(s.page, { view: s.view, cell: s.cell, picks: s.picks });
  const was = s.page === id ? undefined : kept.get(id), r = room(), here = s.page === id && s.cell; set({ page: id, sel: [n.id], editing: null, draft: typing ? s.draft : null, mask: null, cell: was?.cell ?? (here || { r: 0, c: 0 }), picks: was?.picks ?? (here ? s.picks : null), view: was?.view ?? { z: ONE, x: r.x, y: r.y } });
}
/** Scrolls no further than it takes to see a cell. */
export function reveal(r: number, c: number) {
  const f = frame(); if (!f) return; const { n, z } = f, x0 = leftOf(n, c), y0 = topOf(n, r), x1 = x0 + wideOf(n, c), y1 = y0 + tallOf(n, r), L = f.room.x + f.fx * z, T = f.room.y + f.fy * z, R = f.room.x + f.room.w, B = f.room.y + f.room.h; let { x, y } = get().view;
  if (x0 >= f.fx) { if (x1 * z + x > R) x = R - x1 * z; if (x0 * z + x < L) x = L - x0 * z; } if (y0 >= f.fy) { if (y1 * z + y > B) y = B - y1 * z; if (y0 * z + y < T) y = T - y0 * z; } if (x !== f.vx || y !== f.vy) set({ view: { x, y, z } });
}
/** The sheets of the workbook in view. */
export const sheetsNow = (s: State = get()) => { const b = boardOf(s.doc, s.page); return b?.kind === 'sheet' ? pagesOf(s.doc, b.id).filter((p) => !p.loose) : []; };
