// The sums behind the calculators and the citations, without a browser.
import { expect, test } from '@playwright/test';
import { deposit, emiOf, loan, recurring, sip, sipFor } from '../src/tools/calc/money';
import { asked, convert, KINDS, tidy, UNITS } from '../src/tools/calc/units';
import { asHtml, cite, inText, NOTHING, ordinal, people, plain, sorted, type Entry, type Style } from '../src/tools/student/cite';
import { average, cgpaFor, own, percentOf, RULES, says } from '../src/tools/student/marks';

test.describe('money', () => {
  test('a loan', () => {
    expect(emiOf(500000, 8.5, 60)).toBeCloseTo(10258.27, 2); expect(emiOf(1200, 0, 12)).toBe(100); const l = loan(500000, 8.5, 60); expect(l).toHaveLength(60); expect(l.at(-1)!.left).toBe(0); expect(l.reduce((s, x) => s + x.paid, 0)).toBeCloseTo(500000, 4); expect(l.reduce((s, x) => s + x.interest, 0)).toBeCloseTo(115495.94, 1);
    const more = loan(500000, 8.5, 60, { monthly: 2000 }), once = loan(500000, 8.5, 60, { once: 100000, at: 12 }), all = loan(500000, 8.5, 60, { once: 1e9, at: 3 }); expect(more.length).toBeLessThan(60); expect(once.length).toBeLessThan(60); expect(all).toHaveLength(3); for (const x of [more, once, all]) { expect(x.reduce((s, m) => s + m.paid, 0)).toBeCloseTo(500000, 4); expect(x.every((m) => m.left >= 0 && m.paid >= 0)).toBe(true); }
    expect(loan(0, 8, 12)).toEqual([]); expect(loan(1000, 0, 3).map((m) => Math.round(m.left))).toEqual([667, 333, 0]); expect(loan(1e9, 12, 600).at(-1)!.left).toBe(0);
  });
  test('deposits', () => {
    expect(deposit(100000, 7, 60, 4).at(-1)!.total).toBeCloseTo(141477.82, 1); expect(deposit(100000, 7, 60, 1).at(-1)!.total).toBeCloseTo(140255.17, 1); expect(deposit(100000, 7, 18, 4).map((y) => y.year)).toEqual([1, 2]); expect(deposit(100, 0, 60, 4).at(-1)).toEqual({ year: 5, put: 100, gain: 0, total: 100 }); expect(deposit(100, 7, 0, 4)).toEqual([]);
    // The formula Indian banks print for a recurring deposit, for whole quarters.
    const i = 0.065 / 4; expect(recurring(5000, 6.5, 12, 4)[0].total).toBeCloseTo((5000 * ((1 + i) ** 4 - 1)) / (1 - (1 + i) ** (-1 / 3)), 4); expect(recurring(5000, 6.5, 12, 4)[0].put).toBe(60000);
  });
  test('a monthly plan', () => {
    expect(sip(5000, 12, 120).at(-1)!.total).toBeCloseTo(1161695, 0); expect(sip(100, 0, 12)[0]).toEqual({ year: 1, put: 1200, gain: 0, total: 1200 }); expect(sip(1000, 0, 24, 10).at(-1)!.put).toBeCloseTo(12000 + 13200, 6); expect(sip(0, 12, 12, 0, 1000)[0].total).toBeCloseTo(1000 * 1.01 ** 12, 6);
    for (const [step, first] of [[0, 0], [10, 0], [10, 50000]]) expect(sip(sipFor(1e7, 12, 180, step, first), 12, 180, step, first).at(-1)!.total).toBeCloseTo(1e7, 2); expect(sipFor(1000, 12, 120, 0, 1e6)).toBe(0);
  });
});

test.describe('units', () => {
  const is = (n: number, kind: (typeof KINDS)[number], a: string, b: string) => convert(n, UNITS[kind].find((u) => u.id === a)!, UNITS[kind].find((u) => u.id === b)!);
  test('known pairs', () => {
    for (const [n, k, a, b, want] of [[100, 'heat', 'C', 'F', 212], [98.6, 'heat', 'F', 'C', 37], [0, 'heat', 'C', 'K', 273.15], [-40, 'heat', 'F', 'C', -40], [1, 'area', 'acre', 'gunta', 40], [1, 'area', 'acre', 'cent', 100], [1, 'area', 'acre', 'ft2', 43560], [1, 'area', 'ha', 'acre', 2.4710538], [1, 'length', 'mi', 'km', 1.609344], [1, 'length', 'ft', 'in', 12], [1, 'weight', 'kg', 'lb', 2.2046226], [1, 'weight', 'q', 'kg', 100], [1, 'weight', 'tola', 'g', 11.6638038], [1, 'volume', 'gal', 'cup', 16], [1, 'volume', 'cup', 'mL', 236.5882365], [1, 'volume', 'L', 'mL', 1000], [100, 'speed', 'kmh', 'mph', 62.137119], [1, 'data', 'GB', 'MB', 1024], [100, 'data', 'Mbit', 'MB', 11.920929], [1, 'energy', 'kWh', 'kJ', 3600], [1, 'pressure', 'bar', 'psi', 14.5037738], [1, 'time', 'week', 'day', 7]] as const) expect(is(n, k, a, b), `${n} ${a} to ${b}`).toBeCloseTo(want, 5);
    const gb = UNITS.data.find((u) => u.id === 'GB')!, mb = UNITS.data.find((u) => u.id === 'MB')!; expect(convert(1, gb, mb, true)).toBe(1000);
    for (const k of KINDS) for (const a of UNITS[k]) for (const b of UNITS[k]) expect(convert(convert(3.7, a, b), b, a), `${a.id} ${b.id}`).toBeCloseTo(3.7, 8);
  });
  test('as it is written and as it is asked', () => {
    expect([tidy(0.1 + 0.2, 'en'), tidy(0, 'en'), tidy(1e-12, 'en'), tidy(1e30, 'en'), tidy(NaN), tidy(1234567.891, 'en'), tidy(-40, 'en')]).toEqual(['0.3', '0', '1e-12', '1e+30', '—', '1,234,567.891', '-40']);
    expect(asked('5 acres to sq ft')).toEqual({ n: '5', kind: 'area', from: 'acre', to: 'ft2' }); expect(asked('convert 72 f to c')).toEqual({ n: '72', kind: 'heat', from: 'F', to: 'C' }); expect(asked('kg to lb')).toEqual({ n: undefined, kind: 'weight', from: 'kg', to: 'lb' }); expect(asked('10 km')).toEqual({ n: '10', kind: 'length', from: 'km', to: undefined }); expect(asked('100 kmph in mph?')?.to).toBe('mph');
    for (const odd of ['', 'unit converter', 'kg to km', 'length', '5 apples to pears', 'merge pdf']) expect(asked(odd), odd).toBeNull();
  });
});

test.describe('marks', () => {
  const r = (id: string) => RULES.find((x) => x.id === id)!;
  test('there and back', () => {
    expect([percentOf(r('cbse'), 8.5), percentOf(r('ten'), 8.5), percentOf(r('aicte'), 8.5), percentOf(r('half'), 8.5), percentOf(own(9), 8.5)]).toEqual([80.75, 85, 77.5, 80, 76.5]); expect(percentOf(r('mumbai'), 8)).toBeCloseTo(67.8, 9);
    for (const [c, want] of [[10, 100], [9.5, 90], [8.5, 77], [7, 62.5], [6, 56.25], [5, 47.5], [4, 40]]) expect(percentOf(r('sppu'), c), String(c)).toBeCloseTo(want, 9); expect(says(r('sppu'), 8.5)).toBe('CGPA × 12 − 25'); expect(says(r('mumbai'), 1)).toBe('CGPA × 7.1 + 11');
    for (const x of RULES) for (let p = 45; p <= 80; p += 2.5) { const c = cgpaFor(x, p); expect(x.of(c), `${x.id} ${p}`).toBeGreaterThanOrEqual(p - 1e-6); expect(x.of(c - 0.001) < p, `${x.id} ${p} least`).toBe(true); }
    expect(cgpaFor(r('mumbai'), 99)).toBeNaN(); expect(percentOf(r('aicte'), 0)).toBe(0); expect(average([{ credits: 4, points: 9 }, { credits: 2, points: 6 }, { credits: NaN, points: 1 }, { credits: 3, points: NaN }])).toBe(8); expect(average([])).toBeNaN();
  });
});

test.describe('citations', () => {
  const site: Entry = { ...NOTHING, authors: 'Asha Rao', title: 'How bridges fail', inside: 'BBC News', date: '2024-03-05', url: 'https://www.bbc.com/news/1', seen: '2025-01-03' };
  const paper: Entry = { ...NOTHING, kind: 'article', authors: 'Rao, Asha B.\nJohn Smith\nLudwig van Beethoven', title: 'Deep learning for bridges', inside: 'Nature', year: '2021', volume: '12', issue: '3', pages: '45-67', url: '10.1000/xyz' };
  const book: Entry = { ...NOTHING, kind: 'book', authors: 'Asha Rao and John Smith', title: 'Bridges', inside: 'Penguin', year: '2019', edition: '2' };
  const film: Entry = { ...NOTHING, kind: 'video', authors: 'Practical Engineering', title: 'Why bridges move', date: '2023-09-07', url: 'https://youtu.be/abc', seen: '2025-05-01' };
  const all: [Entry, Partial<Record<Style, string>>][] = [
    [site, { 'APA 7': 'Rao, A. (2024, March 5). How bridges fail. BBC News. https://www.bbc.com/news/1', 'MLA 9': 'Rao, Asha. “How bridges fail.” BBC News, 5 Mar. 2024, www.bbc.com/news/1. Accessed 3 Jan. 2025.', Chicago: 'Rao, Asha. “How bridges fail.” BBC News. March 5, 2024. https://www.bbc.com/news/1.', Harvard: 'Rao, A. (2024) How bridges fail, BBC News. Available at: https://www.bbc.com/news/1 (Accessed: 3 January 2025).', IEEE: '[1] A. Rao, “How bridges fail,” BBC News. Mar. 5, 2024. Accessed: Jan. 3, 2025. [Online]. Available: https://www.bbc.com/news/1' }],
    [paper, { 'APA 7': 'Rao, A. B., Smith, J., & van Beethoven, L. (2021). Deep learning for bridges. Nature, 12(3), 45–67. https://doi.org/10.1000/xyz', 'MLA 9': 'Rao, Asha B., et al. “Deep learning for bridges.” Nature, vol. 12, no. 3, 2021, pp. 45–67, https://doi.org/10.1000/xyz.', Chicago: 'Rao, Asha B., John Smith, and Ludwig van Beethoven. “Deep learning for bridges.” Nature 12, no. 3 (2021): 45–67. https://doi.org/10.1000/xyz.', Harvard: 'Rao, A. B., Smith, J. and van Beethoven, L. (2021) ‘Deep learning for bridges’, Nature, 12(3), pp. 45–67. Available at: https://doi.org/10.1000/xyz.', IEEE: '[1] A. B. Rao, J. Smith, and L. van Beethoven, “Deep learning for bridges,” Nature, vol. 12, no. 3, pp. 45–67, 2021, doi: 10.1000/xyz.' }],
    [book, { 'APA 7': 'Rao, A., & Smith, J. (2019). Bridges (2nd ed.). Penguin.', 'MLA 9': 'Rao, Asha, and John Smith. Bridges. 2nd ed., Penguin, 2019.', Chicago: 'Rao, Asha, and John Smith. Bridges. 2nd ed. Penguin, 2019.', Harvard: 'Rao, A. and Smith, J. (2019) Bridges. 2nd edn. Penguin.', IEEE: '[1] A. Rao and J. Smith, Bridges, 2nd ed. Penguin, 2019.' }],
    [film, { 'APA 7': 'Practical Engineering. (2023, September 7). Why bridges move [Video]. YouTube. https://youtu.be/abc', 'MLA 9': '“Why bridges move.” YouTube, uploaded by Practical Engineering, 7 Sept. 2023, youtu.be/abc. Accessed 1 May 2025.', IEEE: '[1] Practical Engineering. Why bridges move. (Sep. 7, 2023). Accessed: May 1, 2025. [Online Video]. Available: https://youtu.be/abc' }],
  ];
  test('every kind in every style', () => { for (const [e, want] of all) for (const [s, line] of Object.entries(want)) expect(plain(cite(e, s as Style)), `${e.kind} ${s}`).toBe(line); });
  test('whatever is missing, nothing is left hanging', () => {
    for (const [e] of all) for (const k of Object.keys(NOTHING) as (keyof Entry)[]) if (k !== 'kind') for (const s of ['APA 7', 'MLA 9', 'Chicago', 'Harvard', 'IEEE'] as Style[]) { const line = plain(cite({ ...e, [k]: '' }, s)); expect(line, `${e.kind} ${s} without ${k}: ${line}`).not.toMatch(/ {2}|, ,|,\.|\.\.(?! \.)|\( |\(\)|undefined|^ | $| \.(?! \.)|“”|‘’/); }
    expect(plain(cite({ ...site, authors: '', date: '' }, 'APA 7'))).toBe('How bridges fail. (n.d.). BBC News. https://www.bbc.com/news/1'); expect(plain(cite({ ...site, title: 'Why do bridges fail?' }, 'MLA 9'))).toContain('“Why do bridges fail?” BBC');
  });
  test('names, brackets, order and italics', () => {
    expect(people('Asha Rao; World Health Organization\nVoltaire & J. K. Rowling').map((p) => `${p.last}|${p.first}`)).toEqual(['Rao|Asha', 'World Health Organization|', 'Voltaire|', 'Rowling|J. K.']); expect(['1', '2', '3', '11', '21', '112', 'Revised'].map(ordinal)).toEqual(['1st', '2nd', '3rd', '11th', '21st', '112th', 'Revised']);
    expect([inText(paper, 'APA 7'), inText(book, 'APA 7'), inText(book, 'Harvard'), inText(book, 'MLA 9'), inText(site, 'IEEE', 4), inText(site, 'Chicago')]).toEqual(['(Rao et al., 2021)', '(Rao & Smith, 2019)', '(Rao and Smith, 2019)', '(Rao and Smith)', '[4]', '']);
    expect(sorted([site, { ...site, authors: 'Zed Bee' }, { ...site, authors: '', title: 'The apple' }], 'APA 7').map((e) => e.authors || e.title)).toEqual(['The apple', 'Zed Bee', 'Asha Rao']); expect(asHtml(cite({ ...book, title: 'A < B & C' }, 'APA 7'))).toContain('<i>A &lt; B &amp; C</i>');
  });
});
