import { expect, test } from '@playwright/test';
import { flowOf, heads, usual, type Bit, type Flow } from '../src/tools/pdf/flow';
const b = (text: string, x: number, y: number, o: Partial<Bit> = {}): Bit => { const size = o.size ?? 11; return { text, x, y, w: text.length * size * 0.5, h: size, size, ...o }; };
const flow = (bits: Bit[], w = 595) => flowOf(bits, { w }, usual([bits]), heads([bits])), said = (f: Flow) => (f.is === 'text' ? f.runs.map((r) => r.text).join('') : f.is === 'table' ? f.rows.map((r) => r.map((c) => c.map((x) => x.text).join('')).join('|')).join('/') : 'picture');
const LONG = 'The quick brown fox jumps over the lazy dog and then runs far away from it all';
test('a heading, then lines that make one paragraph', () => {
  const l = flow([b('A big title', 60, 60, { size: 24 }), b(LONG, 60, 100), b(LONG, 60, 114), b('and it ends here.', 60, 128), b('A new one begins after a gap', 60, 160)]);
  expect(l.map((f) => f.is === 'text' && f.level)).toEqual([1, 0, 0]); expect(said(l[1])).toBe(`${LONG} ${LONG} and it ends here.`);
});
test('a line that stops early ends its paragraph', () => { const l = flow([b(LONG, 60, 100), b('Short.', 60, 114), b(LONG, 60, 128)]); expect(l.map(said)).toEqual([`${LONG} Short.`, LONG]); });
test('a word cut at the end of a line is whole again', () => { const l = flow([b(`${LONG} for-`, 60, 100), b('ever and ever', 60, 114)]); expect(said(l[0])).toBe(`${LONG} forever and ever`); });
test('bold and italic words stay so', () => { const l = flow([b('This is ', 60, 100), b('very bold', 104, 100, { bold: true }), b(' and calm', 153.5, 100)]); expect(l[0].is === 'text' && l[0].runs.map((r) => [r.text, !!r.bold])).toEqual([['This is ', false], ['very bold', true], [' and calm', false]]); });
test('lists', () => { const l = flow([b('•', 60, 100), b('First thing', 78, 100), b('•', 60, 114), b('Second thing', 78, 114), b('1. One', 60, 150), b('2. Two', 60, 164)]); expect(l.map((f) => f.is === 'text' && [f.list, f.no, said(f)])).toEqual([['bullet', undefined, 'First thing'], ['bullet', undefined, 'Second thing'], ['number', 1, 'One'], ['number', 2, 'Two']]); });
test('a table with a heading row, among text', () => { const l = flow([b(LONG, 60, 60), b('Item', 60, 100, { bold: true }), b('Price', 300, 100, { bold: true }), b('Tea', 60, 116), b('10.00', 300, 116), b('Coffee', 60, 132), b('25.50', 300, 132), b(LONG, 60, 180)]); expect(l.map((f) => f.is)).toEqual(['text', 'table', 'text']); expect(said(l[1])).toBe('Item|Price/Tea|10.00/Coffee|25.50'); });
test('two columns are read one after the other', () => {
  const words = 'some words that fill the whole column well', left = Array.from({ length: 8 }, (_, i) => b(`L${i} ${words}`, 50, 100 + i * 14)), right = Array.from({ length: 6 }, (_, i) => b(`R${i} ${words}`, 320, 100 + i * 14)), l = flow([b('Title over both', 50, 60, { size: 20 }), ...left, ...right]).map(said).join(' ');
  expect(l.indexOf('L7')).toBeLessThan(l.indexOf('R0')); expect(l.match(/[LR]\d/g)).toEqual(['L0', 'L1', 'L2', 'L3', 'L4', 'L5', 'L6', 'L7', 'R0', 'R1', 'R2', 'R3', 'R4', 'R5']);
});
test('a name on the left and a date on the right are one line', () => { const l = flow([b('Acme Ltd', 60, 60), b('12 May 2026', 450, 60), b(LONG, 60, 120)]); expect(l.map((f) => f.is)).toEqual(['text', 'text']); expect(said(l[0])).toContain('12 May 2026'); });
test('centred and right', () => { const c = b('In the middle', 0, 60), l = flow([{ ...c, x: 60 + (LONG.length * 5.5 - c.w) / 2 }, b(LONG, 60, 90), { ...b('at the end', 0, 130), x: 60 + LONG.length * 5.5 - 55 }]); expect(l.map((f) => f.is === 'text' && f.align)).toEqual(['center', 'left', 'right']); });
test('nothing on the page, one letter, and ten thousand pieces', () => { expect(flow([])).toEqual([]); expect(flow([b('x', 5, 5)]).map(said)).toEqual(['x']); const t = Date.now(); expect(flow(Array.from({ length: 10000 }, (_, i) => b(`w${i}`, 40 + (i % 10) * 50, 40 + Math.floor(i / 10) * 14))).length).toBeGreaterThan(0); expect(Date.now() - t).toBeLessThan(9000); });
