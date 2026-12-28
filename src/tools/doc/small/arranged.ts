import type { TableNode } from '../../../studio/model';

export interface Sort { c: number; down: boolean }
/** A number however it is written: 1,234.50, 1.234,50, ₹ 1,00,000, (12) or 5 %. NaN for anything else. */
export function amount(s: string): number {
  let t = s.trim().replace(/\s|\u00a0|\u202f/g, ''); const minus = /^\(.*\)$/.test(t) || /^[^\d]*-/.test(t); t = t.replace(/^\(|\)$/g, '').replace(/^[-+]?(\p{Sc}|Rs\.?|USD|EUR|INR)?[-+]?|(\p{Sc}|%)$/gu, ''); if (!/^\d[\d.,]*$|^\.\d+$/.test(t)) return NaN;
  const dot = t.lastIndexOf('.'), comma = t.lastIndexOf(','), many = (c: string) => t.split(c).length > 2;
  // The mark further right divides the whole from the part. One mark alone does so unless three digits follow a comma, or it comes twice.
  const point = dot >= 0 && comma >= 0 ? (dot > comma ? '.' : ',') : dot >= 0 ? (many('.') ? '' : '.') : comma >= 0 && !many(',') && t.length - comma - 1 !== 3 ? ',' : '';
  const n = Number(t.replace(/[.,]/g, (m, i: number) => (m === point && i === t.lastIndexOf(point) ? '.' : ''))); return minus ? -n : n;
}
/** What the words of a column are sorted by: a number, a day, or the words themselves. */
export function scale(col: string[]): (s: string) => number | null {
  const l = col.filter((s) => s.trim()).slice(0, 2000), most = (f: (s: string) => boolean) => l.length > 0 && l.filter(f).length >= l.length * 0.8, day = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4}|\d{2})(?:[ T,].*)?$/;
  if (most((s) => day.test(s.trim()))) { const parts = l.flatMap((s) => { const m = day.exec(s.trim()); return m ? [[+m[1], +m[2]]] : []; }), us = !parts.some(([a]) => a > 12) && parts.some(([, b]) => b > 12); return (s) => { const m = day.exec(s.trim()); return m ? Date.UTC(+m[3] < 100 ? 2000 + +m[3] : +m[3], +m[us ? 1 : 2] - 1, +m[us ? 2 : 1]) : null; }; }
  if (most((s) => Number.isFinite(amount(s)))) return (s) => { const n = amount(s); return Number.isFinite(n) ? n : null; };
  return () => null;
}
/** Whether the first row names the columns: all words, none twice, and something else beneath. */
export function headed(rows: string[][]): boolean {
  const [first, ...rest] = rows; if (!first || !rest.length) return false; const names = first.map((s) => s.trim()).filter(Boolean); if (!names.length || new Set(names).size < names.length || names.some((s) => Number.isFinite(amount(s)) || /^\d/.test(s))) return false;
  return names.length >= Math.max(...rest.slice(0, 20).map((r) => r.filter((s) => s.trim()).length)) * 0.6;
}
/** The rows that stay, in their new order. Null when nothing changes. Empty cells come last either way, and rows that are alike keep their order. */
export function orderOf(rows: string[][], sort: Sort | null, only: string, head: boolean, lang?: string): number[] | null {
  const want = only.trim().toLocaleLowerCase(); if (!sort && !want) return null; const top = head ? [0] : [], all = rows.map((_, i) => i).slice(top.length); let l = want ? all.filter((i) => rows[i].some((s) => s.toLocaleLowerCase().includes(want))) : all;
  if (sort) { const c = sort.c, of = (i: number) => (rows[i][c] ?? '').trim(), num = scale(all.map(of)), words = new Intl.Collator(lang, { numeric: true, sensitivity: 'base' }), key = new Map(l.map((i) => [i, num(of(i))])), k = sort.down ? -1 : 1;
    l = [...l].sort((a, b) => { const A = of(a), B = of(b); if (!A || !B) return A ? -1 : B ? 1 : a - b; const x = key.get(a)!, y = key.get(b)!; return (x !== null && y !== null ? (x - y) * k : x !== null ? -1 : y !== null ? 1 : words.compare(A, B) * k) || a - b; }); }
  return [...top, ...l];
}
export const wordsOf = (n: TableNode, u: { rows: number; cols: number }): string[][] => Array.from({ length: u.rows }, (_, r) => Array.from({ length: u.cols }, (_, c) => n.cells[r]?.[c]?.t ?? ''));
/** The sheet with its rows in that order. The empty ones beneath stay. */
export function arranged(n: TableNode, order: number[], used: number): TableNode { return { ...n, cells: [...order.map((i) => n.cells[i] ?? []), ...n.cells.slice(used)], rows: [...order.map((i) => n.rows[i]), ...n.rows.slice(used)], joins: undefined }; }
