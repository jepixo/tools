import { createHash } from 'node:crypto';
import type { Page } from '@playwright/test';
import { body, expect, open, run, stat, test, warn } from './kit';

const box = (page: Page, n = 0) => body(page).locator('textarea').nth(n);
/** Fills the box, presses the button, and reads the box. */
const press = async (page: Page, text: string, button: string) => { await box(page).fill(text); await run(page, button); return box(page).inputValue(); };

test('word counter', async ({ page }) => {
  await open(page, 'word-counter');
  for (const [text, words, chars, lines] of [['Hello world. How are you?', '5', '25', '1'], ['', '0', '0', '0'], ['   \n  ', '0', '6', '2'], ['one\ntwo\n\nthree', '3', '14', '4'], ['नमस्ते दुनिया', '2', '', '1']]) {
    await box(page).fill(text);
    await expect(stat(page, 'Words')).toHaveText(words); if (chars) await expect(stat(page, 'Characters')).toHaveText(chars); await expect(stat(page, 'Lines')).toHaveText(lines);
  }
});

test('case converter', async ({ page }) => {
  await open(page, 'case-converter');
  for (const [text, button, want] of [
    ['hello World', 'UPPERCASE', 'HELLO WORLD'], ['HeLLo', 'lowercase', 'hello'], ['the quick fox', 'Title Case', 'The Quick Fox'], ["don't stop", 'Title Case', "Don't Stop"],
    ['élan ñandú straße', 'Title Case', 'Élan Ñandú Straße'], ['HELLO THERE. bye now', 'Sentence case', 'Hello there. Bye now'], ['élan. über', 'Sentence case', 'Élan. Über'],
    ['hello big world', 'camelCase', 'helloBigWorld'], ['Hello Big World', 'snake_case', 'hello_big_world'], ['Hello Big World', 'kebab-case', 'hello-big-world'], ['café olé', 'snake_case', 'café_olé'], ['', 'Title Case', ''],
  ]) expect(await press(page, text, button), `${button}: ${text}`).toBe(want);
});

test('clean text', async ({ page }) => {
  await open(page, 'clean-text');
  expect(await press(page, '  a   b \t c  ', 'Collapse Extra Spaces')).toBe('a b c');
  expect(await press(page, 'a\nb\r\nc', 'Remove Line Breaks')).toBe('a b c');
  expect(await press(page, '<p>Hi <b>you</b></p>', 'Strip HTML Tags')).toBe('Hi you');
  expect(await press(page, 'aéb日', 'Strip Non-ASCII')).toBe('ab');
});

test('line tools', async ({ page }) => {
  await open(page, 'line-tools');
  for (const [text, button, want] of [['b\na\nb', 'Deduplicate', 'b\na'], ['a\n\n \nb', 'Remove Empty', 'a\nb'], ['b\na\nc', 'Sort A→Z', 'a\nb\nc'], ['b\na\nc', 'Sort Z→A', 'c\nb\na'], ['1\n2\n3', 'Reverse', '3\n2\n1'], ['x\ny', 'Number Lines', '1. x\n2. y']])
    expect(await press(page, text, button), button).toBe(want);
});

test('json formatter', async ({ page }) => {
  await open(page, 'json-formatter');
  expect(JSON.parse(await press(page, '{"a":[1,2,{"b":null}],"é":"日"}', 'Format'))).toEqual({ a: [1, 2, { b: null }], é: '日' });
  expect(await press(page, '{ "a" : 1 }', 'Minify')).toBe('{"a":1}');
  expect(await press(page, '{"a":', 'Format')).toBe('{"a":'); await expect(warn(page)).toBeVisible();
  await press(page, '[]', 'Format'); await expect(warn(page)).toHaveCount(0);
});

test('base64', async ({ page }) => {
  await open(page, 'base64-encode-and-decode');
  for (const text of ['hello', 'नमस्ते 👋 é', '\u0000\u0001', '']) {
    await box(page).fill(text); await run(page, 'Encode'); const enc = Buffer.from(text).toString('base64');
    if (text) await expect(box(page, 1)).toHaveValue(enc);
    if (text) { await box(page).fill(enc); await run(page, 'Decode'); await expect(box(page, 1)).toHaveValue(text); }
  }
  await box(page).fill('***'); await run(page, 'Decode'); await expect(warn(page)).toBeVisible();
});

test('url encoding', async ({ page }) => {
  await open(page, 'url-encode-and-decode');
  await box(page).fill('a b&c=é/👋'); await run(page, 'Encode'); await expect(box(page, 1)).toHaveValue(encodeURIComponent('a b&c=é/👋'));
  await box(page).fill('a%20b%C3%A9'); await run(page, 'Decode'); await expect(box(page, 1)).toHaveValue('a bé');
  await box(page).fill('100%'); await run(page, 'Decode'); await expect(warn(page)).toBeVisible();
  // Half of an emoji cannot be encoded.
  await box(page).evaluate((e: HTMLTextAreaElement) => { Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')!.set!.call(e, '\ud83d'); e.dispatchEvent(new Event('input', { bubbles: true })); });
  await run(page, 'Encode'); await expect(warn(page)).toBeVisible();
});

test('hashes', async ({ page }) => {
  await open(page, 'hash-generator');
  for (const text of ['hello world', '', 'é👋']) {
    await box(page).fill(text);
    for (const [n, algo] of ['sha1', 'sha256', 'sha384', 'sha512'].entries()) await expect(body(page).locator('.list-item').nth(n)).toContainText(createHash(algo).update(text).digest('hex'));
  }
});

test('uuids', async ({ page }) => {
  await open(page, 'uuid-generator'); const list = async () => (await box(page).inputValue()).split('\n').filter(Boolean);
  for (const [n, want] of [['3', 3], ['100', 100], ['5000', 100], ['0', 1], ['-4', 1], ['', 1]] as const) {
    await body(page).locator('input').fill(n); await run(page, 'Generate UUIDs');
    await expect.poll(async () => (await list()).length, `count ${n}`).toBe(want);
    const ids = await list(); expect(new Set(ids).size).toBe(want); for (const id of ids) expect(id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  }
});

test('jwt', async ({ page }) => {
  await open(page, 'jwt-decoder'); const part = (o: object) => Buffer.from(JSON.stringify(o)).toString('base64url');
  await box(page).fill(`${part({ alg: 'HS256' })}.${part({ name: 'Zoë 日本', sub: '1?>~' })}.sig`);
  await expect(box(page, 1)).toHaveValue(/HS256/); await expect(box(page, 2)).toHaveValue(/Zoë 日本/);
  for (const bad of ['not a token', 'a.b', 'e30.%%%.x']) { await box(page).fill(bad); await expect(warn(page), bad).toBeVisible(); }
});

test('timestamps', async ({ page }) => {
  await open(page, 'timestamp-converter'); const input = body(page).locator('input').first();
  for (const [text, iso] of [['0', '1970-01-01T00:00:00.000Z'], ['1700000000', '2023-11-14T22:13:20.000Z'], ['1700000000000', '2023-11-14T22:13:20.000Z'], ['-86400', '1969-12-31T00:00:00.000Z']]) { await input.fill(text); await expect(stat(page, 'UTC / ISO'), text).toHaveText(iso); }
  for (const bad of ['', 'banana', '99999999999999999999']) { await input.fill(bad); await expect(body(page), bad).not.toContainText('1970'); await expect(body(page)).not.toContainText('NaN'); }
});

test('regex', async ({ page }) => {
  await open(page, 'regex-tester'); const [pattern, flags] = [body(page).locator('input').nth(0), body(page).locator('input').nth(1)]; const notice = body(page).locator('.notice').first();
  await pattern.fill('\\d+'); await flags.fill('g'); await box(page).fill('a1 b22 c333'); await expect(notice).toContainText('(3)'); await expect(notice).toContainText('1, 22, 333');
  await flags.fill(''); await expect(notice).toContainText('(3)'); // always lists them all
  await pattern.fill('('); await expect(notice).toBeVisible(); await expect(notice).not.toContainText('Matches (');
  await pattern.fill('x*'); await flags.fill('g'); await expect(notice).toBeVisible(); // matches nothing, everywhere: must not hang
  await flags.fill('zz'); await expect(notice).toBeVisible();
});

test('diff', async ({ page }) => {
  await open(page, 'text-diff'); await box(page).fill('one\ntwo\nthree'); await box(page, 1).fill('one\n2\nthree');
  await expect(body(page)).toContainText('two'); await expect(body(page)).toContainText('2');
  await box(page).fill(''); await box(page, 1).fill('');
});

test('json and csv', async ({ page }) => {
  await open(page, 'json-and-csv-converter'); const out = () => box(page, 1).inputValue();
  const go = async (text: string, button: string) => { await box(page).fill(text); await run(page, button); };
  await go('[{"a":1,"b":"x, \\"y\\"\\nz"},{"a":2,"c":true}]', 'JSON → CSV');
  const csv = (await out()).trim(); expect(csv.split('\n')[0].trim()).toBe('a,b,c'); expect(csv).toContain('"x, ""y""\nz"');
  await go(csv, 'CSV → JSON'); const back = JSON.parse(await out()); expect(back).toHaveLength(2); expect(back[0].b).toBe('x, "y"\nz'); expect(String(back[1].a)).toBe('2');
  await go('nope', 'JSON → CSV'); await expect(warn(page)).toBeVisible();
  await go('id,phone\n1,0123', 'CSV → JSON'); expect(String(JSON.parse(await out())[0].phone)).toBe('0123');
});

test('contrast', async ({ page }) => {
  await open(page, 'color-contrast-checker'); const [fg, bg] = [body(page).locator('input.mono').nth(0), body(page).locator('input.mono').nth(1)];
  await fg.fill('#000000'); await bg.fill('#ffffff'); await expect(stat(page, 'Ratio')).toHaveText('21.00:1');
  await fg.fill('#777'); await bg.fill('fff'); await expect(stat(page, 'Ratio')).toHaveText('4.48:1'); await expect(stat(page, 'WCAG AA \\(Normal\\)')).toHaveText('FAIL');
  await fg.fill('#zz'); await expect(body(page)).not.toContainText('NaN');
});

/** Puts a long text in at once. Simulated typing takes minutes for many lines, on an empty page too; a visitor pastes. */
const put = (page: Page, text: string, n = 0) => box(page, n).evaluate((el, v) => { Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')!.set!.call(el, v); el.dispatchEvent(new Event('input', { bubbles: true })); }, text);
const LONG = 'The quick brown fox jumps. '.repeat(40_000), ROWS = JSON.stringify(Array.from({ length: 50_000 }, (_, id) => ({ id, name: `n${id}` })));
const million: Record<string, (page: Page) => Promise<void>> = {
  'word-counter': async (page) => { await put(page, LONG); await expect(stat(page, 'Words')).toHaveText(/^200[,.]?000$/); },
  'case-converter': async (page) => { await put(page, LONG); await run(page, 'UPPERCASE'); await expect(box(page)).toHaveValue(LONG.toUpperCase()); },
  'base64-encode-and-decode': async (page) => { await put(page, LONG); await run(page, 'Encode'); await expect(box(page, 1)).toHaveValue(Buffer.from(LONG).toString('base64')); },
  'hash-generator': async (page) => { await put(page, LONG); await expect(body(page).locator('.list-item').nth(1)).toContainText(createHash('sha256').update(LONG).digest('hex')); },
  'line-tools': async (page) => { await put(page, Array.from({ length: 100_000 }, (_, n) => `line ${n % 5000}`).join('\n')); await run(page, 'Deduplicate'); await expect.poll(async () => (await box(page).inputValue()).split('\n').length).toBe(5000); },
  'json-formatter': async (page) => { await put(page, ROWS); await run(page, 'Minify'); await expect(box(page)).toHaveValue(ROWS); },
  'json-and-csv-converter': async (page) => { await put(page, ROWS); await run(page, 'JSON → CSV'); await expect.poll(async () => (await box(page, 1).inputValue()).trim().split('\n').length).toBe(50_001); },
};
for (const [slug, check] of Object.entries(million)) test(`a million characters in ${slug} @stress`, async ({ page }) => { await open(page, slug); await check(page); });
test('comparing 3,000 changed lines @stress', async ({ page }) => {
  await open(page, 'text-diff'); const l = (p: string) => Array.from({ length: 3000 }, (_, n) => (n % 3 ? `same ${n}` : `${p} ${n}`)).join('\n');
  await put(page, l('old')); await put(page, l('new'), 1); await expect(body(page)).toContainText('new 2997', { timeout: 60_000 });
});
