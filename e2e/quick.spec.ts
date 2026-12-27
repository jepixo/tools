// The quick tools for text, numbers and dates, as someone uses them. What they work out is checked in quick-logic.spec.ts.
import fs from 'node:fs/promises';
import type { Page } from '@playwright/test';
import { body, expect, got, open, run, stat, test, warn } from './kit';

const box = (page: Page, n = 0) => body(page).locator('textarea').nth(n), field = (page: Page, n: number) => body(page).locator('input:not([role=combobox], .hide)').nth(n);
const pick = async (page: Page, label: string | RegExp, option: string | RegExp) => { const p = body(page).getByRole('combobox', { name: label }); await p.click(); await body(page).locator('.pick[data-open] [role=option]').filter({ hasText: option }).first().click(); };
const give = (page: Page, name: string, text: string | Buffer, n = 0) => body(page).locator('input[type=file]').nth(n).setInputFiles({ name, mimeType: 'text/plain', buffer: Buffer.from(text as string) });
const pasted = (page: Page) => page.evaluate(() => navigator.clipboard.readText());
const saved = async (page: Page, name: string | RegExp) => { const [d] = await Promise.all([page.waitForEvent('download'), body(page).getByRole('button', { name }).click()]); const f = await got(d); return { name: f.name, text: f.bytes.toString('utf8') }; };
const sane = async (page: Page) => { for (const bad of ['NaN', 'Infinity', 'undefined', 'Invalid Date']) await expect(body(page)).not.toContainText(bad); };
test.beforeEach(({ context }) => context.grantPermissions(['clipboard-read', 'clipboard-write']));

test.describe('json formatter', () => {
  test('long numbers and names that stand twice survive', async ({ page }) => {
    await open(page, 'json-formatter'); await box(page).fill('{"id":12345678901234567891,"price":1.50,"id":2}'); await run(page, 'Format');
    await expect(box(page)).toHaveValue('{\n  "id": 12345678901234567891,\n  "price": 1.50,\n  "id": 2\n}'); await expect(warn(page)).toContainText('“id”');
    await run(page, 'Minify'); await expect(box(page)).toHaveValue('{"id":12345678901234567891,"price":1.50,"id":2}'); await run(page, 'Copy'); await expect(body(page).getByRole('button', { name: 'Copied' })).toBeVisible(); expect(await pasted(page)).toBe('{"id":12345678901234567891,"price":1.50,"id":2}');
  });
  test('says where it is wrong, and leaves the text alone', async ({ page }) => {
    await open(page, 'json-formatter'); const bad = '{\n  "a": 1\n  "b": 2\n}'; await box(page).fill(bad); await run(page, 'Format'); await expect(warn(page)).toContainText('Line 3, column 3: a comma is missing'); await expect(warn(page).locator('pre')).toContainText('"b": 2'); await expect(box(page)).toHaveValue(bad);
    await box(page).fill('{"a":1}'); await expect(warn(page)).toHaveCount(0);
  });
  test('tabs, sorting, opening and saving', async ({ page }) => {
    await open(page, 'json-formatter'); await give(page, 'x.json', '\ufeff{"b":1,"a":{"d":1,"c":2}}'); await run(page, 'More settings'); await pick(page, 'Indent with', 'Tab'); await body(page).getByRole('checkbox').check(); await run(page, 'Format');
    await expect(box(page)).toHaveValue('{\n\t"a": {\n\t\t"c": 2,\n\t\t"d": 1\n\t},\n\t"b": 1\n}'); expect(await saved(page, 'Download')).toEqual({ name: 'formatted.json', text: await box(page).inputValue() });
  });
});

test.describe('json and csv', () => {
  test('which way round it goes shows in the text', async ({ page }) => {
    await open(page, 'json-and-csv-converter'); await box(page).fill('[{"a":1,"phone":919876543210,"b":"x, \\"y\\"\\nz"},{"a":2,"c":true}]'); await expect(box(page, 1)).toHaveValue('a,phone,b,c\n1,919876543210,"x, ""y""\nz",\n2,,,true');
    const csv = await box(page, 1).inputValue(); await box(page).fill(csv); await expect.poll(async () => { try { return JSON.parse(await box(page, 1).inputValue()); } catch { return null; } }).toEqual([{ a: 1, phone: 919876543210, b: 'x, "y"\nz', c: '' }, { a: 2, phone: '', b: '', c: true }]);
    await box(page).fill('[{"a":1,}]'); await expect(warn(page)).toContainText('a comma too many'); await expect(box(page, 1)).toHaveCount(0); await box(page).fill(''); await expect(warn(page)).toHaveCount(0);
  });
  test('other separators, a file, and a file for Excel', async ({ page }) => {
    await open(page, 'json-and-csv-converter'); await give(page, 'preise.csv', 'artikel;preis\nBrot;1,50\n'); await expect(box(page, 1)).toHaveValue('[\n  {\n    "artikel": "Brot",\n    "preis": "1,50"\n  }\n]'); expect((await saved(page, /Download/)).name).toBe('preise.json');
    await give(page, 'old.csv', Buffer.from('name\ncaf\xe9', 'latin1')); await expect(box(page, 1)).toHaveValue(/café/);
    await box(page).fill('[{"a":1,"b":2}]'); await pick(page, 'Separator', 'Semicolon'); await expect(box(page, 1)).toHaveValue('a;b\n1;2'); expect((await saved(page, /Download/)).text).toBe('\ufeffa;b\r\n1;2');
  });
});

test.describe('text diff', () => {
  test('marks the words that changed, and nothing else', async ({ page }) => {
    await open(page, 'text-diff'); await expect(body(page).locator('.notice')).toHaveCount(0); await box(page).fill('Line 1\nLine 2\nLine 3'); await box(page, 1).fill('Line 1\nLine 2 edited\nLine 3\nLine 4');
    await expect(body(page).locator('.notice')).toHaveText('1 removed, 2 added'); await expect(body(page).locator('.is-same')).toHaveCount(2); await expect(body(page).locator('.is-add')).toHaveCount(2); await expect(body(page).locator('.is-add mark')).toHaveText([/edited/]);
  });
  test('spaces and capitals, swapping, and texts that are the same', async ({ page }) => {
    await open(page, 'text-diff'); await box(page).fill('Hello  World\nsame'); await box(page, 1).fill(' hello world\nsame'); const said = body(page).locator('.notice'); await expect(said).toHaveText('1 removed, 1 added'); await body(page).getByLabel('Ignore spaces').check(); await expect(said).toHaveText('1 removed, 1 added'); await body(page).getByLabel('Ignore capitals').check(); await expect(said).toHaveText('Both texts are the same.'); await expect(body(page).locator('.diff')).toHaveCount(0);
    await run(page, 'Swap'); await expect(box(page)).toHaveValue(' hello world\nsame');
  });
  test('files, and long runs that fold away', async ({ page }) => {
    await open(page, 'text-diff'); const lines = Array.from({ length: 200 }, (_, n) => `row ${n}`); await give(page, 'a.txt', lines.join('\r\n')); await give(page, 'b.txt', lines.map((l, n) => (n === 100 ? 'other' : l)).join('\n'), 1);
    await expect(body(page).locator('.notice')).toHaveText('1 removed, 1 added'); await expect(body(page).locator('.diff-line')).toHaveCount(8); await body(page).locator('.diff-fold').first().click(); await expect(body(page).locator('.diff-line')).toHaveCount(105);
  });
});

test.describe('word counter and case converter', () => {
  test('sentences, paragraphs and times', async ({ page }) => {
    await open(page, 'word-counter'); await box(page).fill('It costs 3.5 lakh, e.g. at Dr. Rao’s shop. Visit www.jepixo.com now!\n\nSecond part.'); for (const [k, v] of [['Words', '14'], ['Sentences', '3'], ['Paragraphs', '2'], ['Read Time', '4 sec'], ['Speaking time', '6 sec']]) await expect(stat(page, k), k).toHaveText(v);
    await give(page, 'essay.txt', 'tools '.repeat(476)); await expect(stat(page, 'Read Time')).toHaveText('2 min'); await expect(body(page)).toContainText('Used most: tools (476)'); await run(page, 'Clear'); await expect(stat(page, 'Words')).toHaveText('0');
  });
  test('names for code line by line, and undo', async ({ page }) => {
    await open(page, 'case-converter'); await box(page).fill('Price (USD)\nItem Name'); await run(page, 'snake_case'); await expect(box(page)).toHaveValue('price_usd\nitem_name'); await run(page, 'PascalCase'); await expect(box(page)).toHaveValue('PriceUsd\nItemName'); await run(page, 'CONSTANT_CASE'); await expect(box(page)).toHaveValue('PRICE_USD\nITEM_NAME');
    for (const back of ['PriceUsd\nItemName', 'price_usd\nitem_name', 'Price (USD)\nItem Name']) { await run(page, 'Undo'); await expect(box(page)).toHaveValue(back); } await expect(body(page).getByRole('button', { name: 'Undo' })).toBeDisabled(); await run(page, 'Copy'); await expect.poll(() => pasted(page)).toBe('Price (USD)\nItem Name');
  });
});

test.describe('gst and numbers in words', () => {
  test('every rate, both ways, and the split', async ({ page }) => {
    await open(page, 'gst-calculator'); const split = body(page).locator('.gst-split'); await field(page, 0).fill('₹1,00,000'); await expect(stat(page, 'Total')).toHaveText('1,18,000.00'); await expect(split).toContainText('CGST 9%: 9,000.00'); await expect(split).toContainText('IGST 18%: 18,000.00');
    for (const [r, total] of [['5%', '1,05,000.00'], ['40%', '1,40,000.00'], ['3% (gold', '1,03,000.00'], ['0.25%', '1,00,250.00']]) { await pick(page, 'GST Rate (%)', r); await expect(stat(page, 'Total'), r).toHaveText(total); } await expect(split).toContainText('CGST 0.125%');
    await pick(page, 'GST Rate (%)', 'Own rate'); await field(page, 1).fill('12'); await expect(stat(page, 'Total')).toHaveText('1,12,000.00'); await pick(page, 'Mode', 'Remove'); await field(page, 0).fill('1120'); await expect(stat(page, 'Net Amount')).toHaveText('1,000.00');
    for (const odd of ['', '-', 'abc', '1e9', '9'.repeat(400)]) { await field(page, 1).fill(odd); await sane(page); await field(page, 0).fill(odd); await sane(page); }
  });
  test('an amount in words', async ({ page }) => {
    await open(page, 'number-to-words'); const said = (n: number) => body(page).locator('.with-copy .stat-val').nth(n); await field(page, 0).fill('2,50,000.75');
    await expect(said(0)).toHaveText('Rupees Two Lakh Fifty Thousand and Seventy-Five Paise Only'); await expect(said(1)).toHaveText('two lakh fifty thousand point seven five'); await expect(said(2)).toHaveText('two hundred fifty thousand point seven five');
    await body(page).locator('.quick-copy').first().click(); await expect.poll(() => pasted(page)).toBe('Rupees Two Lakh Fifty Thousand and Seventy-Five Paise Only'); await pick(page, 'Money', 'Dollars'); await expect(said(0)).toHaveText('Two Hundred Fifty Thousand Dollars and Seventy-Five Cents Only');
    for (const bad of ['abc', '1e21', '1.2.3']) { await field(page, 0).fill(bad); await expect(warn(page)).toBeVisible(); await expect(said(0)).toHaveCount(0); } await field(page, 0).fill(''); await expect(warn(page)).toHaveCount(0);
  });
});

test.describe('dates', () => {
  test.use({ timezoneId: 'Asia/Kolkata' });
  test('just after midnight in India it is already today', async ({ page }) => { await page.clock.install({ time: new Date('2026-12-27T00:30:00+05:30') }); for (const [slug, n] of [['age-and-date-difference', 1], ['date-calculator', 0]] as const) { await open(page, slug); await expect(field(page, n)).toHaveValue('2026-12-27'); await page.goto('about:blank'); } });
  test('an age, and the next birthday', async ({ page }) => {
    await open(page, 'age-and-date-difference'); await field(page, 0).fill('2000-06-15'); await field(page, 1).fill('2026-12-27'); await expect(stat(page, 'Age, or time between')).toHaveText('26 years, 6 months, 12 days'); await expect(stat(page, 'Total Days')).toHaveText('9,691'); await expect(stat(page, 'Total Weeks')).toHaveText('1,384 weeks, 3 days'); await expect(stat(page, 'Next birthday')).toContainText('Jun 15, 2027'); await expect(stat(page, 'Next birthday')).toContainText('(in 170 days)');
    await field(page, 1).fill('2026-06-15'); await expect(stat(page, 'Next birthday')).toHaveText('Today, turning 26'); await field(page, 1).fill('1999-06-15'); await expect(stat(page, 'Age, or time between')).toHaveText('1 year'); await expect(stat(page, 'Next birthday')).toHaveCount(0); await field(page, 0).fill(''); await sane(page); await expect(body(page).locator('.stat-card')).toHaveCount(0);
  });
  test('adding and taking away', async ({ page }) => {
    await open(page, 'date-calculator'); const out = stat(page, 'Result Date'); await field(page, 0).fill('2026-01-31');
    for (const [n, way, unit, want] of [['1', 'Later', 'Months', 'Sat, Feb 28, 2026'], ['30', 'Later', 'Days', 'Mon, Mar 2, 2026'], ['2', 'Earlier', 'Weeks', 'Sat, Jan 17, 2026'], ['1', 'Later', 'Working days', 'Mon, Feb 2, 2026'], ['2', 'Earlier', 'Years', 'Wed, Jan 31, 2024']]) { await field(page, 1).fill(n); await pick(page, 'Direction', way); await pick(page, 'Of what', unit); await expect(out, `${n} ${unit}`).toHaveText(want); }
    for (const odd of ['', '1e12', 'abc', '99999999999']) { await field(page, 1).fill(odd); await sane(page); } await field(page, 0).fill(''); await expect(out).toHaveText('Invalid');
  });
});

test.describe('world time zones', () => {
  test.use({ timezoneId: 'Asia/Kolkata' });
  const card = (page: Page, city: string) => body(page).locator('.zone-card', { hasText: city });
  test('the clocks run', async ({ page }) => {
    await page.clock.install({ time: new Date('2026-12-27T14:59:30Z') }); await open(page, 'time-zone-converter'); await expect(body(page).locator('.zone-card')).toHaveCount(8); await expect(card(page, 'Here (Kolkata)')).toContainText(/8:29\sPM/); await expect(card(page, 'New York')).toContainText(/9:59\sAM/); await expect(card(page, 'New York')).toContainText('−10:30 h'); await expect(card(page, 'Tokyo')).toContainText('11:59'); await page.clock.runFor(40_000); await expect(card(page, 'New York')).toContainText(/10:00\sAM/); await expect(card(page, 'Tokyo')).toContainText('Mon, Dec 28');
  });
  test('a time in another city, and back to now', async ({ page }) => {
    await open(page, 'time-zone-converter'); await pick(page, 'In', 'New York'); await body(page).locator('input[type=date]').fill('2026-07-01'); await body(page).locator('input[type=time]').fill('09:00'); await expect(card(page, 'New York')).toContainText(/9:00\sAM/); await expect(card(page, 'Here (Kolkata)')).toContainText(/6:30\sPM/); await expect(card(page, 'London')).toContainText(/2:00\sPM/);
    await body(page).locator('input[type=time]').fill(''); await sane(page); await run(page, 'Now'); await expect(body(page).getByRole('button', { name: 'Now' })).toHaveCount(0); await sane(page);
  });
  test('cities come, go and stay after a reload; the hours that suit everyone', async ({ page }) => {
    await open(page, 'time-zone-converter'); const all = body(page).locator('.zone-card'); await expect(all).toHaveCount(8); while ((await all.count()) > 1) await body(page).locator('.zone-off').first().click(); await expect(body(page).locator('.notice')).toHaveCount(0);
    const add = async (q: string, city: string) => { const f = body(page).getByRole('combobox', { name: 'Add a city' }); await f.click(); await f.fill(q); await body(page).locator('.pick[data-open] [role=option]', { hasText: city }).first().click(); await expect(card(page, city)).toBeVisible(); };
    await add('limerick', 'Limerick'); await body(page).locator('input[type=date]').fill('2026-01-15'); await expect(body(page).locator('.notice')).toContainText(/2:30\sPM – 6:00\sPM \(Kolkata time\)/); await add('pst', 'Los Angeles'); await expect(body(page).locator('.notice')).toContainText('No office hour suits everyone'); await add('auckland', 'Auckland'); await expect(body(page).locator('.notice')).toContainText('No hour is between 7 AM and 11 PM');
    await page.reload(); await expect(all).toHaveCount(4); await expect(card(page, 'Limerick')).toBeVisible();
  });
});

test.describe('pomodoro', () => {
  const says = (page: Page, s: string | RegExp) => expect(body(page).locator('.dial-time')).toHaveText(s);
  test('goes by the clock, not by how often the page may look', async ({ page }) => {
    await page.clock.install({ time: new Date('2026-12-27T10:00:00Z') }); await open(page, 'pomodoro-timer'); await says(page, '25:00'); await run(page, 'Start'); await page.clock.runFor(61_000); await says(page, /23:5\d/); await expect(page).toHaveTitle(/^23:5\d · Focus/);
    // A hidden tab: ten minutes go by with one look at the end of them.
    await page.clock.fastForward(600_000); await says(page, /13:5\d/); await run(page, 'Pause'); await expect(page).toHaveTitle(/^Pomodoro/); await page.clock.fastForward(300_000); await says(page, /13:5\d/); await run(page, 'Start'); await page.clock.fastForward(14 * 60_000);
    await expect(body(page).locator('.pom-round')).toHaveText('Focus is over.'); await says(page, '05:00'); await run(page, 'Start'); await page.clock.fastForward(301_000); await expect(body(page).locator('.pom-round')).toHaveText('Break is over.'); await says(page, '25:00');
  });
  test('the long break, own lengths, and going on by itself', async ({ page }) => {
    await page.clock.install({ time: new Date('2026-12-27T10:00:00Z') }); await open(page, 'pomodoro-timer'); await run(page, 'Lengths and sound'); for (const [n, v] of ['50', '10', '20', '2'].entries()) await body(page).locator('input[type=number]').nth(n).fill(v); await says(page, '50:00'); await body(page).getByLabel('Go on by itself').check(); await expect(body(page)).toContainText('Round 1 of 2');
    await run(page, 'Start'); await page.clock.fastForward(50 * 60_000 + 500); await says(page, /^(10:00|09:5\d)$/); await expect(body(page).getByRole('button', { name: 'Pause' })).toBeVisible(); await page.clock.fastForward(10 * 60_000); await says(page, /^(50:00|49:5\d)$/); await expect(body(page)).toContainText('Round 2 of 2'); await page.clock.fastForward(50 * 60_000); await says(page, /^(20:00|19:5\d)$/);
    await page.reload(); await says(page, '50:00'); await run(page, 'Skip'); await says(page, '10:00'); await run(page, 'Break'); await says(page, '10:00');
  });
  test('the bell is set in the sound clock when it starts, and taken back on a pause', async ({ page }) => {
    await page.addInitScript(() => { const w = window as unknown as { bells: number[]; quiet: number }; w.bells = []; w.quiet = 0; const start = OscillatorNode.prototype.start, stop = OscillatorNode.prototype.stop; OscillatorNode.prototype.start = function (t) { w.bells.push((t ?? 0) - this.context.currentTime); return start.call(this, t); }; OscillatorNode.prototype.stop = function (t) { if (t === undefined) w.quiet++; return stop.call(this, t); }; });
    await open(page, 'pomodoro-timer'); await run(page, 'Start'); const bells = () => page.evaluate(() => (window as unknown as { bells: number[] }).bells); await expect.poll(async () => (await bells()).length).toBe(6); expect((await bells())[0]).toBeGreaterThan(1498); expect((await bells())[0]).toBeLessThan(1501); await run(page, 'Pause'); expect(await page.evaluate(() => (window as unknown as { quiet: number }).quiet)).toBe(6);
  });
});

const SLUGS = ['json-formatter', 'json-and-csv-converter', 'gst-calculator', 'number-to-words', 'text-diff', 'word-counter', 'case-converter', 'time-zone-converter', 'pomodoro-timer', 'age-and-date-difference', 'date-calculator'];
/** Fills a tool with something wide, so that anything too narrow for it shows. */
export const wide: Record<string, (page: Page) => Promise<void>> = {
  'json-formatter': async (page) => { await box(page).fill(`{"${'long'.repeat(30)}":1 "b":2}`); await body(page).locator('button.btn').first().click(); await expect(warn(page)).toBeVisible(); await body(page).locator('.quick-more > button').click(); },
  'text-diff': async (page) => { await box(page).fill(`${'word'.repeat(40)} a\nx`); await box(page, 1).fill(`${'word'.repeat(40)} b\nx`); await expect(body(page).locator('.diff')).toBeVisible(); },
  'word-counter': async (page) => { await box(page).fill('A fairly long text about tools. '.repeat(300)); },
  'number-to-words': async (page) => { await field(page, 0).fill('99,99,99,99,99,999.99'); },
  'gst-calculator': async (page) => { await field(page, 0).fill('9999999999999'); },
  'pomodoro-timer': async (page) => { await body(page).locator('.quick-more > button').click(); },
};
for (const l of ['en', 'hi', 'mr', 'ta', 'de', 'es', 'ml']) test(`on a phone in ${l}, nothing sticks out and no word is missing`, async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 }); await page.addInitScript((v) => { if (location.protocol.startsWith('http')) localStorage.setItem('jpxo_locale', v); }, l);
  for (const slug of SLUGS) {
    await open(page, slug); await wide[slug]?.(page); await expect(body(page)).not.toContainText(/\bq\.[a-z]/);
    expect(await body(page).evaluate((b) => [...b.querySelectorAll('*')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 2 && !e.closest('.diff, pre, .hide, .pick-fold') && (r.right > innerWidth + 1 || r.left < -1); }).map((e) => `${e.tagName}.${e.className}`)), slug).toEqual([]);
    if (process.env.SHOTS && l === 'en') { await fs.mkdir('shots', { recursive: true }); await page.waitForTimeout(900); await page.screenshot({ path: `shots/phone-${slug}.png` }); }
    await page.goto('about:blank');
  }
});
