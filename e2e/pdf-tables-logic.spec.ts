// Rows and columns found in text that only knows where it stands.
import { expect, test } from '@playwright/test';
import { tableOf, valueOf, type Piece } from '../src/tools/pdf/tables';

const W = 5; /** A line of text at some height: [where it starts, what it says]; a minus in front of the place means it ends there. */
const line = (y: number, ...cells: [number, string][]): Piece[] => cells.map(([x, text]) => ({ text, x: x < 0 ? -x - text.length * W : x, y, w: text.length * W, h: 10 }));
const statement = (rows: number, from = 0): Piece[] => [...line(40, [50, 'Statement of account']), ...line(80, [50, 'Date'], [120, 'Details'], [-400, 'Debit'], [-480, 'Credit'], [-560, 'Balance']), ...Array.from({ length: rows }, (_, i) => line(100 + i * 14, [50, `0${1 + (i % 9)}/12/26`], [120, i % 3 ? 'UPI/ASHA' : 'NEFT TRANSFER TO SOMEONE LONG'], i % 2 ? [-400, '1,250.00'] : [-480, '99,00,000.50'], [-560, `${from + i},000.00`])).flat()];

test('a bank statement has its five columns, over all its pages', () => {
  const { all, pages } = tableOf([statement(30), statement(25, 30)]); expect(pages).toHaveLength(2); const rows = all.filter((r) => r.length); expect(rows).toHaveLength(59); expect(new Set(rows.map((r) => r.length))).toEqual(new Set([5]));
  expect(rows[1]).toEqual(['Date', 'Details', 'Debit', 'Credit', 'Balance']); expect(rows[2]).toEqual(['01/12/26', 'NEFT TRANSFER TO SOMEONE LONG', '', '99,00,000.50', '0,000.00']); expect(rows[3]).toEqual(['02/12/26', 'UPI/ASHA', '1,250.00', '', '1,000.00']);
});
test('two tables with other columns do not get mixed', () => { const a = Array.from({ length: 6 }, (_, i) => line(20 + i * 14, [50, `a${i}`], [200, `b${i}`], [350, `c${i}`])).flat(), b = Array.from({ length: 6 }, (_, i) => line(140 + i * 14, [50, 'one long text that runs right across'], [300, 'x']), 0).flat(); const { all } = tableOf([[...a, ...line(110, [50, 'Second']), ...b]]); expect(all[0]).toEqual(['a0', 'b0', 'c0']); expect(all.at(-1)).toEqual(['one long text that runs right across', 'x']); expect(all.some((r) => !r.length)).toBe(true); });
test('pieces of one word, spaces that hold columns apart, and plain text', () => {
  expect(tableOf([[...line(10, [50, 'Hel']), ...line(10.4, [65, 'lo']), ...line(10, [80, 'you'])]]).all).toEqual([['Hello you']]); expect(tableOf([line(10, [0, 'Item      Price'])]).all).toEqual([['Item', 'Price']]);
  expect(tableOf([[...line(10, [50, 'A line of plain text.']), ...line(30, [50, 'And one more.'])]]).all).toEqual([['A line of plain text.'], ['And one more.']]); expect(tableOf([[], []]).all).toEqual([]);
});
test('numbers are numbers, and codes stay codes', () => {
  for (const [s, v, z] of [['1,23,456.78', 123456.78, '#,##0.00'], ['(1,250.00)', -1250, '#,##0.00'], ['-5', -5, undefined], ['₹ 500.50', 500.5, '"₹"0.50'.replace('0.50', '0.00')], ['12.5%', 0.125, '0.0%'], ['250.00-', -250, '0.00'], ['.5', 0.5, '0.0'], ['2026', 2026, undefined], ['0', 0, undefined], ['0.10', 0.1, '0.00']] as const) expect(valueOf(s), s).toEqual({ v, z });
  for (const s of ['0123', '919876543210', '01/12/2026', '1,2,3', 'A12', '', '(5', '12345678901234567.89', '1.2.3', '5 Cr', '-']) expect(valueOf(s), s).toEqual({ v: s });
});
test('two hundred pages in good time', () => { const t = performance.now(), { all } = tableOf(Array.from({ length: 200 }, (_, i) => statement(45, i))); expect(all.filter((r) => r.length)).toHaveLength(200 * 47); expect(performance.now() - t).toBeLessThan(20_000); });
