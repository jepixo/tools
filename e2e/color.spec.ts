import type { Page } from '@playwright/test';
import { NARROW, readColor, writeColor, type Format } from '../src/tools/color/spaces';
import { body, expect, open, test, warn } from './kit';

const box = (page: Page) => body(page).locator('.colr-in input.input'), card = (page: Page, f: Format) => body(page).locator(`.colr-card[data-format=${f}]`), says = (page: Page, f: Format) => card(page, f).locator('.stat-val');
const type = async (page: Page, s: string) => { await box(page).fill(s); }, all = async (page: Page, want: Partial<Record<Format, string>>) => { for (const [f, v] of Object.entries(want)) await expect(says(page, f as Format), f).toHaveText(v); };

/* What others say these colours are: the examples of the CSS Color 4 standard and its tests, and the sRGB standard itself for XYZ. */
const KNOWN: [string, Partial<Record<Format, string>>][] = [
  ['red', { hex: '#FF0000', rgb: 'rgb(255, 0, 0)', hsl: 'hsl(0, 100%, 50%)', hwb: 'hwb(0 0% 0%)', name: 'red', hsv: 'hsv(0, 100%, 100%)', cmyk: 'cmyk(0%, 100%, 100%, 0%)', oklch: 'oklch(62.8% 0.25768 29.23)', oklab: 'oklab(62.8% 0.22486 0.12585)', lab: 'lab(54.29% 80.8 69.89)', lch: 'lch(54.29% 106.84 40.86)', xyz: 'color(xyz-d65 0.41239 0.21264 0.01933)' }],
  ['#663399', { rgb: 'rgb(102, 51, 153)', hsl: 'hsl(270, 50%, 40%)', hwb: 'hwb(270 20% 40%)', name: 'rebeccapurple', cmyk: 'cmyk(33.3%, 66.7%, 0%, 40%)', lab: 'lab(32.39% 38.42 -47.69)', oklch: 'oklch(44.03% 0.1603 303.37)' }],
  ['white', { hex: '#FFFFFF', hsl: 'hsl(0, 0%, 100%)', lab: 'lab(100% 0 0)', oklch: 'oklch(100% 0 none)', xyz: 'color(xyz-d65 0.95046 1 1.08906)' }],
  ['black', { hex: '#000000', cmyk: 'cmyk(0%, 0%, 0%, 100%)', lab: 'lab(0% 0 0)', oklab: 'oklab(0% 0 0)', xyz: 'color(xyz-d65 0 0 0)' }],
];
for (const [s, want] of KNOWN) test(`${s} in every format`, async ({ page }) => { await open(page, 'color-converter'); await type(page, s); await all(page, want); });

test('one colour, written in every way people write it', async ({ page }) => {
  await open(page, 'color-converter');
  for (const s of ['#ff8000', 'FF8000', 'rgb(255, 128, 0)', 'rgb(255 128 0)', 'RGB(100%, 50.2%, 0%)', '255, 128, 0', 'rgb 255 128 0', 'hsl(30.12deg 100% 50%)', 'hsl(30.12, 100, 50)', 'hsl(0.0836667turn 100% 50%)', 'hwb(30.12 0% 0%)', 'hsv(30.12°, 100%, 100%)', 'hsb(30.12, 100, 100)', 'cmyk(0%, 49.8%, 100%, 0%)', 'cmyk(0, 49.8, 100, 0)', 'device-cmyk(0 0.498 1 0)', 'color(srgb 1 0.502 0)', 'oklch(73.19% 0.1858 52.98)', 'oklch(0.7319 0.1858 52.98)', 'oklab(73.19% 0.1119 0.1484)', 'lab(67.82% 45.49 74.84)', 'lch(67.82 87.58 58.71)', 'color(xyz-d65 0.48958 0.36702 0.04506)', 'xyz(48.958, 36.702, 4.506)', '  #FF8000;  ']) {
    await type(page, s); await expect(says(page, 'hex'), s).toHaveText(/^#(FF8000|FF8100|FF7F00|FE8000)$/); await expect(box(page)).toHaveValue(s);
  }
});
test('short, long and see-through hex', async ({ page }) => {
  await open(page, 'color-converter');
  await type(page, '#0f8'); await all(page, { hex: '#00FF88', rgb: 'rgb(0, 255, 136)' }); await type(page, '#0f88'); await all(page, { hex: '#00FF8888', rgb: 'rgba(0, 255, 136, 0.533)' }); await type(page, '#11223380'); await all(page, { hex: '#11223380', rgb: 'rgba(17, 34, 51, 0.502)', hsl: 'hsla(210, 50%, 13.3%, 0.502)', hwb: 'hwb(210 6.7% 80% / 0.502)', oklch: 'oklch(24.62% 0.03985 249.73 / 0.502)' });
  await type(page, 'transparent'); await all(page, { hex: '#00000000', name: 'transparent', rgb: 'rgba(0, 0, 0, 0)' }); await type(page, 'rgb(1 2 3 / 50%)'); await all(page, { rgb: 'rgba(1, 2, 3, 0.5)', hex: '#01020380' });
});
test('grey has no hue', async ({ page }) => { await open(page, 'color-converter'); for (const s of ['#808080', 'hsl(200 0% 50.2%)', 'lch(53.59% 0 90)']) { await type(page, s); await all(page, { hex: '#808080', hsl: 'hsl(0, 0%, 50.2%)', hsv: 'hsv(0, 0%, 50.2%)', oklch: /none/ as unknown as string, lch: 'lch(53.59% 0 none)', name: 'gray' }); } });
test('what a screen cannot show is said, not hidden', async ({ page }) => {
  await open(page, 'color-converter'); await type(page, 'oklch(70% 0.4 150)'); await expect(body(page).getByText(/Normal screens \(sRGB\) cannot show this color/)).toBeVisible(); await expect(body(page).locator('.is-cut')).toHaveCount(NARROW.length);
  await all(page, { hex: '#00D600', oklch: 'oklch(70% 0.4 150)', lab: 'lab(69.76% -130.77 123.4)' }); for (const f of ['oklch', 'lab', 'xyz'] as Format[]) await expect(card(page, f).locator('.is-cut')).toHaveCount(0);
  await type(page, 'color(display-p3 1 0 0)'); await all(page, { hex: '#FF0000' }); await expect(body(page).locator('.colr-clip')).toBeVisible(); await type(page, 'rgb(300 0 0)'); await expect(body(page).locator('.colr-clip')).toBeVisible(); await type(page, 'rgb(255 0 0)'); await expect(body(page).locator('.colr-clip')).toHaveCount(0);
});
test('something that is no colour says so, and nothing stands there', async ({ page }) => {
  await open(page, 'color-converter');
  for (const s of ['nope', '#12', '#12345', '#ggg', 'rgb(1,2)', 'rgb(1,2,3,4,5)', 'rgb(a,b,c)', 'hsl(10% 5% 5%)', 'rgb(1 2 3 / 4 / 5)', 'constructor', 'hsl(1e999 1% 1%)', '€', 'rgb()']) { await type(page, s); await expect(warn(page), s).toHaveText(/This is not a color/); await expect(body(page).locator('.colr-card')).toHaveCount(0); }
  await type(page, ''); await expect(warn(page)).toHaveCount(0); await expect(body(page).locator('.colr-card')).toHaveCount(0); await type(page, 'teal'); await all(page, { hex: '#008080' });
});
test('names: the exact one, or the nearest and marked as such', async ({ page }) => { await open(page, 'color-converter'); await type(page, '#ff6347'); await all(page, { name: 'tomato' }); await expect(card(page, 'name').locator('small')).toHaveCount(0); await type(page, '#ff6448'); await all(page, { name: 'tomato' }); await expect(card(page, 'name')).toContainText('nearest'); await expect(card(page, 'cmyk')).toContainText('estimate'); });
test('every copy button copies its own line', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']); await open(page, 'color-converter'); await type(page, 'hsl(200 60% 40% / 0.5)'); const cards = body(page).locator('.colr-card'); await expect(cards).toHaveCount(12);
  for (let i = 0; i < 12; i++) { const c = cards.nth(i); await c.getByRole('button').click(); await expect(c.getByRole('button')).toHaveAttribute('data-done', 'true'); expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(await c.locator('.stat-val').textContent()); }
});
test('opacity and the picker, without a step lost', async ({ page }) => {
  await open(page, 'color-converter'); const fade = body(page).locator('input[type=range]').first(); await type(page, 'oklch(61.234% 0.12345 123.45)'); const was = await says(page, 'xyz').textContent(); for (const v of ['50', '10', '73', '100']) await fade.fill(v); await expect(says(page, 'xyz')).toHaveText(was!); await expect(box(page)).toHaveValue(/^oklch\(/);
  await type(page, 'rgb(10, 20, 30)'); await fade.fill('50'); await expect(box(page)).toHaveValue('rgba(10, 20, 30, 0.5)'); await body(page).locator('.colr-in .tint').click(); await page.locator('.tint-pop').getByRole('button', { name: '#3fc557' }).click(); await expect(box(page)).toHaveValue('#3FC55780'); await all(page, { rgb: 'rgba(63, 197, 87, 0.5)' });
});
test('a colour typed on the home page comes along', async ({ page }) => { for (const s of ['#ff8800', 'cmyk(0%, 47%, 100%, 0%)']) { await page.goto('/#/'); await expect(page.locator('#splash')).toHaveCount(0); await page.locator('.ask-box input:not([type=file])').fill(s); await page.keyboard.press('Enter'); await expect(box(page).or(page.locator('.colr-in input.input')).first()).toHaveValue(s); await page.goto('about:blank'); } });
test('on a phone, in seven languages, nothing sticks out', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 });
  for (const l of ['en', 'hi', 'mr', 'ta', 'de', 'es', 'ml']) { await page.goto('/#/'); await page.evaluate((l) => localStorage.setItem('jpxo_locale', l), l); await page.reload(); await open(page, 'color-converter'); await type(page, 'oklch(70.12% 0.39999 150.33 / 0.333)'); await expect(says(page, 'hex')).toBeVisible(); await expect(body(page)).not.toContainText('col.'); expect(await page.evaluate(() => [...document.querySelectorAll('.colr *')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 2 && (r.right > innerWidth + 1 || r.left < -1); }).length), l).toBe(0); }
});
test('every format of 4,096 colours leads back to the same one', () => {
  const lost: string[] = []; for (let i = 0; i < 4096; i++) { const hex = `#${[i >> 8, (i >> 4) & 15, i & 15].map((x) => (x * 17).toString(16).padStart(2, '0')).join('')}`, { all } = writeColor(readColor(hex)!); for (const [f, s] of Object.entries(all)) if (f !== 'name' && writeColor(readColor(s)!).solid !== hex) lost.push(`${hex} ${s}`); } expect(lost).toEqual([]);
});
test('@stress a thousand colours typed one after the other, and a book pasted in', async ({ page }) => {
  test.setTimeout(240_000); await open(page, 'color-converter'); for (let i = 0; i < 1000; i++) await type(page, `hsl(${(i * 37) % 360} ${i % 101}% ${(i * 7) % 101}%)`); await all(page, { hsl: /^hsl\(/ as unknown as string }); await box(page).evaluate((e: HTMLInputElement) => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(e, 'rgb(1,2,'.repeat(150_000)); e.dispatchEvent(new Event('input', { bubbles: true })); }); await expect(warn(page)).toBeVisible(); await type(page, 'navy'); await all(page, { hex: '#000080' });
});
