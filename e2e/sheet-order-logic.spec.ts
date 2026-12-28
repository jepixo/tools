import { expect, test } from '@playwright/test';
import { amount, headed, orderOf } from '../src/tools/doc/small/arranged';

test('numbers however they are written', () => {
  for (const [s, n] of [['1,234.50', 1234.5], ['1.234,50', 1234.5], ['₹ 1,00,000', 100000], ['$-5', -5], ['-$5', -5], ['(12)', -12], ['5 %', 5], ['12,5', 12.5], ['1,234', 1234], ['1.5', 1.5], ['.5', 0.5], ['1 234', 1234], ['1.234.567', 1234567], ['007', 7], ['0', 0], ['€ 3,20', 3.2]] as const) expect(amount(s), s).toBe(n);
  for (const s of ['', 'abc', '12 kg', '2026-12-27', '1-2', 'A1', '-', '1.2.3a']) expect(amount(s), s).toBeNaN();
});
const rows = (s: string) => s.split('\n').map((l) => l.split('|')), by = (s: string, c: number, down = false, head = true) => orderOf(rows(s), { c, down }, '', head)!.map((i) => rows(s)[i][c]);
test('numbers by size, empty cells last both ways, words after numbers', () => {
  expect(by('n\n10\n9\n\n100\n-1', 0)).toEqual(['n', '-1', '9', '10', '100', '']); expect(by('n\n10\n9\n\n100\n-1', 0, true)).toEqual(['n', '100', '10', '9', '-1', '']);
  expect(by('n\n10\n9\n8\n7\n6\nnone\n5', 0)).toEqual(['n', '5', '6', '7', '8', '9', '10', 'none']);
});
test('days, whichever comes first', () => { expect(by('d\n03/02/2026\n25/01/2026\n01/03/2025', 0)).toEqual(['d', '01/03/2025', '25/01/2026', '03/02/2026']); expect(by('d\n02/25/2026\n12/01/2025\n03/01/2026', 0)).toEqual(['d', '12/01/2025', '02/25/2026', '03/01/2026']); expect(by('d\n2026-02-01\n2025-12-31', 0)).toEqual(['d', '2025-12-31', '2026-02-01']); });
test('words as people sort them', () => { expect(by('w\nitem 10\nItem 2\nÄpfel\nzebra\napple', 0)).toEqual(['w', 'Äpfel', 'apple', 'Item 2', 'item 10', 'zebra']); });
test('rows that are alike keep their order, and nothing changed is null', () => { expect(orderOf(rows('a|b\nx|1\nx|2\nx|3'), { c: 0, down: true }, '', true)).toEqual([0, 1, 2, 3]); expect(orderOf(rows('a'), null, '  ', false)).toBeNull(); });
test('only rows with a word, in any case', () => { expect(orderOf(rows('name|city\nAsha|Pune\nBen|Berlin\nPuneeth|Goa'), null, 'pune', true)).toEqual([0, 1, 3]); expect(orderOf(rows('Asha|Pune\nBen|Berlin'), null, 'zzz', false)).toEqual([]); });
test('whether the first row names the columns', () => { for (const [s, yes] of [['name|age\nAsha|3', true], ['1|2\n3|4', false], ['a|a\n1|2', false], ['Asha|3\nBen|4', false], ['name', false], ['only|\n1|2', false], ['name|2026\nx|3', false]] as const) expect(headed(rows(s)), s).toBe(yes); });
