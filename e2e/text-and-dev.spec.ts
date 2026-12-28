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
    ['hello big world', 'camelCase', 'helloBigWorld'], ['Hello Big World', 'snake_case', 'hello_big_world'], ['Hello Big World', 'kebab-case', 'hello-big-world'], ['café olé', 'snake_case', 'café_olé'],
  ]) expect(await press(page, text, button), `${button}: ${text}`).toBe(want);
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

test('uuids', async ({ page }) => {
  await open(page, 'uuid-generator'); const list = async () => (await box(page).inputValue()).split('\n').filter(Boolean);
  for (const [n, want] of [['3', 3], ['100', 100], ['5000', 100], ['0', 1], ['-4', 1], ['', 1]] as const) {
    await body(page).locator('input').fill(n); await run(page, 'Generate UUIDs');
    await expect.poll(async () => (await list()).length, `count ${n}`).toBe(want);
    const ids = await list(); expect(new Set(ids).size).toBe(want); for (const id of ids) expect(id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  }
});

test('diff', async ({ page }) => {
  await open(page, 'text-diff'); await box(page).fill('one\ntwo\nthree'); await box(page, 1).fill('one\n2\nthree');
  await expect(body(page)).toContainText('two'); await expect(body(page)).toContainText('2');
  await box(page).fill(''); await box(page, 1).fill('');
});

/** Puts a long text in at once. Simulated typing takes minutes for many lines, on an empty page too; a visitor pastes. */
const put = (page: Page, text: string, n = 0) => box(page, n).evaluate((el, v) => { Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')!.set!.call(el, v); el.dispatchEvent(new Event('input', { bubbles: true })); }, text);
const LONG = 'The quick brown fox jumps. '.repeat(40_000), ROWS = JSON.stringify(Array.from({ length: 50_000 }, (_, id) => ({ id, name: `n${id}` })));
const million: Record<string, (page: Page) => Promise<void>> = {
  'word-counter': async (page) => { await put(page, LONG); await expect(stat(page, 'Words')).toHaveText(/^200[,.]?000$/); },
  'case-converter': async (page) => { await put(page, LONG); await run(page, 'UPPERCASE'); await expect(box(page)).toHaveValue(LONG.toUpperCase()); },
  'base64-encode-and-decode': async (page) => { await put(page, LONG); await expect(box(page, 1)).toHaveValue(`${Buffer.from(LONG).toString('base64').slice(0, 300_000)}…`); },
  'hash-generator': async (page) => { await put(page, LONG); await expect(body(page).locator('.list-item').nth(2)).toContainText(createHash('sha256').update(LONG).digest('hex')); },
  'line-tools': async (page) => { await put(page, Array.from({ length: 100_000 }, (_, n) => `line ${n % 5000}`).join('\n')); await run(page, 'Deduplicate'); await expect.poll(async () => (await box(page).inputValue()).split('\n').length).toBe(5000); },
  'json-formatter': async (page) => { await put(page, ROWS); await run(page, 'Minify'); await expect(box(page)).toHaveValue(ROWS); },
  'json-and-csv-converter': async (page) => { await put(page, ROWS); await expect.poll(async () => (await box(page, 1).inputValue()).trim().split('\n').length).toBe(50_001); },
};
for (const [slug, check] of Object.entries(million)) test(`a million characters in ${slug} @stress`, async ({ page }) => { await open(page, slug); await check(page); });
test('comparing 3,000 changed lines @stress', async ({ page }) => {
  await open(page, 'text-diff'); const l = (p: string) => Array.from({ length: 3000 }, (_, n) => (n % 3 ? `same ${n}` : `${p} ${n}`)).join('\n');
  await put(page, l('old')); await put(page, l('new'), 1); await expect(body(page).locator('.diff-line').first()).toBeVisible({ timeout: 60_000 });
  for (let n = 0; n < 5 && !(await body(page).getByText('new 2997').count()); n++) await run(page, 'Show more');
  await expect(body(page)).toContainText('new 2997'); await expect(body(page).locator('.notice')).toContainText('1,000 removed, 1,000 added');
});
