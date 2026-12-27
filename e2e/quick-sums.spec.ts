// The calculators and the citations on the page: what they show, keep and copy.
import fs from 'node:fs/promises';
import type { Page } from '@playwright/test';
import { body, expect, got, open, run, stat, test, warn } from './kit';

const field = (page: Page, n: number) => body(page).locator('input:not([role=combobox])').nth(n);
const pick = async (page: Page, label: string, option: string | RegExp) => { const f = body(page).getByRole('combobox', { name: label, exact: true }); await f.click(); await body(page).locator('.pick[data-open] [role=option]').filter({ hasText: option }).first().click(); };
const sane = async (page: Page) => { for (const bad of ['NaN', 'Infinity', '∞', 'undefined']) await expect(body(page)).not.toContainText(bad); };
/** Opens a tool the way someone does who typed what they want. */
const askFor = async (page: Page, words: string, name: string) => { await page.goto('/#/'); await expect(page.locator('#splash')).toHaveCount(0); await page.getByLabel('Find a tool or describe a task').fill(words); await expect(page.locator('.ask-name')).toHaveText(name); await page.keyboard.press('Enter'); };

test.describe('units', () => {
  test('every kind, both ways, and all the others below', async ({ page }) => {
    await open(page, 'unit-converter'); await expect(stat(page, 'Result')).toHaveText('0.3937007874 in'); await pick(page, 'Category', 'Temperature'); await field(page, 0).fill('100'); await expect(stat(page, 'Result')).toHaveText('212 °F'); await field(page, 0).fill('-40'); await expect(stat(page, 'Result')).toHaveText('-40 °F'); await body(page).getByRole('button', { name: 'Swap' }).click(); await expect(stat(page, 'Result')).toHaveText('-40 °C'); await expect(body(page).locator('.unit-all')).toContainText('233.15 K');
    await pick(page, 'Category', 'Area'); await field(page, 0).fill('1'); await pick(page, 'From', 'acre'); await pick(page, 'To', 'gunta'); await expect(stat(page, 'Result')).toHaveText('40 gunta'); await body(page).locator('.unit-all button', { hasText: 'ft²' }).click(); await expect(stat(page, 'Result')).toHaveText('43,560 ft²'); await pick(page, 'To', 'acre'); await expect(stat(page, 'Result')).toHaveText(/0\.0000229\d* ac/);
    await pick(page, 'Category', 'Data'); await pick(page, 'From', 'GB'); await pick(page, 'To', 'MB'); await expect(stat(page, 'Result')).toHaveText('1,024 MB'); await body(page).getByLabel(/Count 1,000/).check(); await expect(stat(page, 'Result')).toHaveText('1,000 MB');
    for (const odd of ['', 'x', '1'.repeat(40), '-']) { await field(page, 0).fill(odd); await sane(page); }
  });
  test('asked for in the search', async ({ page }) => { await askFor(page, '5 acres to sq ft', 'Unit Converter'); await expect(stat(page, 'Result')).toHaveText('217,800 ft²'); });
});

test.describe('money', () => {
  test('a loan paid off sooner, and its table', async ({ page }) => {
    await open(page, 'emi-calculator'); await pick(page, 'For how long', 'Months'); await field(page, 2).fill('60'); await expect(stat(page, 'Monthly EMI')).toHaveText('10,258.27'); await run(page, 'Paying extra'); await body(page).getByLabel('Extra every month').fill('2,000'); await expect(body(page).locator('.notice.ok')).toHaveText(/^Done 11 months sooner, with [\d,]+ less interest\.$/); await body(page).getByLabel('Extra every month').fill(''); await expect(body(page).locator('.notice.ok')).toHaveCount(0); await body(page).getByLabel('One extra payment').fill('1,00,000'); await expect(body(page).locator('.notice.ok')).toContainText('sooner');
    await body(page).getByLabel('One extra payment').fill(''); await run(page, 'Year by year'); await expect(body(page).locator('.money-table tbody tr')).toHaveCount(5); await expect(body(page).locator('.money-table tbody tr').last().locator('td').last()).toHaveText('0'); await pick(page, 'Year by year', 'By month'); await expect(body(page).locator('.money-table tbody tr')).toHaveCount(60);
    const [d] = await Promise.all([page.waitForEvent('download'), run(page, 'CSV')]), f = await got(d); expect(f.name).toBe('loan.csv'); expect(f.bytes.toString().trim().split('\n')).toHaveLength(61); expect(f.bytes.toString()).toContain('1,6716.60,3541.67,493283.40');
  });
  test('a deposit as a bank reckons it', async ({ page }) => { await askFor(page, 'fd calculator', 'Compound Interest'); await field(page, 0).fill('1,00,000'); await expect(stat(page, 'Future Value')).toHaveText('1,41,478'); await pick(page, 'What you put in', 'RD'); await field(page, 0).fill('5,000'); await field(page, 1).fill('6.5'); await field(page, 2).fill('12'); await body(page).getByRole('combobox', { name: 'For how long' }).click(); await body(page).locator('.pick[data-open] [role=option]', { hasText: 'Months' }).click(); await expect(stat(page, 'Invested')).toHaveText('60,000'); await expect(stat(page, 'Future Value')).toHaveText('62,143'); });
  test('a goal, a yearly raise and rising prices', async ({ page }) => {
    await open(page, 'sip-calculator'); await pick(page, 'What do you want to know?', 'reach a goal'); await expect(stat(page, 'You need every month')).toHaveText('43,041'); await expect(stat(page, 'Future Value')).toHaveText('1,00,00,000'); await run(page, 'More'); await body(page).getByLabel('Raise it every year').fill('10'); await expect(stat(page, 'You need every month')).not.toHaveText('43,041'); await expect(stat(page, 'Future Value')).toHaveText('1,00,00,000'); await body(page).getByLabel('Prices rise by').fill('6'); await expect(body(page).locator('.notice')).toContainText('55,83,948'); for (const odd of ['', '0', '-1', 'x']) { await body(page).getByLabel('Years', { exact: true }).fill(odd); await sane(page); }
  });
});

test.describe('body and marks', () => {
  test('pounds and feet, and the lower limits', async ({ page }) => { await open(page, 'bmi-calculator'); await pick(page, 'Limits for', 'Indian'); await field(page, 0).fill('72'); await expect(stat(page, 'Category')).toHaveText('Overweight'); await pick(page, 'Units', 'Pounds'); await expect(field(page, 0)).toHaveValue('158.7'); await expect(field(page, 1)).toHaveValue('5'); await expect(field(page, 2)).toHaveValue('9'); await expect(stat(page, 'BMI')).toHaveText('23.4'); await pick(page, 'Units', 'kg'); await expect(field(page, 0)).toHaveValue('72'); for (const n of [0, 1]) for (const odd of ['', '0', '-1', 'x']) { await field(page, n).fill(odd); await sane(page); } });
  test('CGPA there, back and from grades', async ({ page }) => {
    await open(page, 'cgpa-to-percentage'); await pick(page, 'University or rule', 'SPPU'); await expect(stat(page, 'Equivalent Percentage')).toHaveText('77.00%'); await expect(body(page)).toContainText('CGPA × 12 − 25'); await field(page, 0).fill('11'); await expect(warn(page)).toContainText('up to 10'); await pick(page, 'Direction', 'Percentage to CGPA'); await expect(stat(page, 'CGPA')).toHaveText('8.34'); await field(page, 0).fill('99.9'); await expect(stat(page, 'CGPA')).toHaveText('10.00');
    await pick(page, 'University or rule', 'CBSE'); await pick(page, 'Direction', 'from my grades'); await expect(stat(page, 'CGPA')).toHaveText('8.85'); await run(page, 'Add a subject'); await body(page).getByLabel('Credits 5').fill('3'); await sane(page); await body(page).getByLabel('Grade points (out of 10) 5').fill('6'); await expect(stat(page, 'CGPA')).toHaveText('8.31'); while (await body(page).getByRole('button', { name: 'Remove subject 1' }).isEnabled()) await body(page).getByRole('button', { name: 'Remove subject 1' }).click(); await expect(stat(page, 'CGPA')).toHaveText('6.00');
  });
});

test('citations: each kind, a list that stays, italics when copied', async ({ page, context, browserName }) => {
  if (browserName === 'chromium') await context.grantPermissions(['clipboard-read', 'clipboard-write']); await open(page, 'citation-generator'); await expect(body(page)).toContainText('Fill in what you know'); await body(page).getByLabel('Title').fill('How bridges fail'); await body(page).getByLabel('Authors').fill('Asha Rao'); await body(page).getByLabel('Name of the site').fill('BBC News'); await body(page).getByLabel('Published on').fill('2024-03-05'); await expect(body(page).locator('.cite-out p')).toHaveText('Rao, A. (2024, March 5). How bridges fail. BBC News.'); await expect(body(page).locator('.cite-out i')).toHaveText('How bridges fail'); await run(page, 'Add to my list');
  await pick(page, 'What are you citing?', 'Book'); await body(page).getByLabel('Title').fill('Arches <b>'); await body(page).getByLabel('Authors').fill('Zed Bee\nAnn Lee'); await run(page, 'Add to my list'); await pick(page, 'Style', 'Harvard'); await expect(body(page).locator('.cite-list li')).toHaveText([/^Bee, Z\. and Lee, A\. \(no date\) Arches <b>\.$/, /^Rao, A\. \(2024\) How bridges fail, BBC News\.$/]); await run(page, 'Copy the list'); await expect(body(page).locator('.btn[data-done]')).toBeVisible();
  const html = await page.evaluate(async () => (await (await navigator.clipboard.read())[0].getType('text/html')).text()); expect(html).toContain('<i>How bridges fail</i>'); expect(html).toContain('Arches &lt;b'); await page.reload(); await expect(body(page).locator('.cite-list li')).toHaveCount(2); await body(page).getByRole('button', { name: 'Remove source 1' }).click(); await expect(body(page).locator('.cite-list li')).toHaveCount(1);
});

const SLUGS: Record<string, (page: Page) => Promise<void>> = {
  'unit-converter': async (page) => { await field(page, 0).fill('123456789.123456'); }, 'percentage-calculator': async () => {},
  'emi-calculator': async (page) => { await field(page, 0).fill('99,99,99,999'); await body(page).locator('.quick-more > button').last().click(); }, 'compound-interest': async (page) => { await body(page).locator('.quick-more > button').first().click(); }, 'sip-calculator': async (page) => { await body(page).locator('.quick-more > button').last().click(); },
  'bmi-calculator': async () => {}, 'cgpa-to-percentage': async (page) => { await body(page).getByRole('combobox').first().click(); await body(page).locator('.pick[data-open] [role=option]').nth(2).click(); },
  'citation-generator': async (page) => { await body(page).locator('input.input').first().fill('A long title about bridges and how they fail'); await body(page).locator('textarea').fill('Asha Rao'); await body(page).locator('.btn-ghost').first().click(); await body(page).locator('input.input').first().fill('The next one'); },
};
for (const l of ['en', 'hi', 'mr', 'ta', 'de', 'es', 'ml']) test(`on a phone in ${l}, nothing sticks out and no word is missing`, async ({ page }) => {
  test.slow(); await page.setViewportSize({ width: 360, height: 780 }); await page.addInitScript((v) => { if (location.protocol.startsWith('http')) localStorage.setItem('jpxo_locale', v); }, l);
  for (const [slug, go] of Object.entries(SLUGS)) {
    await open(page, slug); await go(page); await expect(body(page)).not.toContainText(/\bq\.[a-z]/);
    expect(await body(page).evaluate((b) => [...b.querySelectorAll('*')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 2 && !e.closest('.money-table, .hide, .pick-fold') && (r.right > innerWidth + 1 || r.left < -1); }).map((e) => `${e.tagName}.${e.className}`)), slug).toEqual([]);
    if (process.env.SHOTS && l === 'en') { await fs.mkdir('shots', { recursive: true }); await page.waitForTimeout(900); await page.screenshot({ path: `shots/phone-${slug}.png` }); } await page.goto('about:blank');
  }
});
