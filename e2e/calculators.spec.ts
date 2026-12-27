import type { Page } from '@playwright/test';
import { body, expect, open, run, stat, test } from './kit';

const field = (page: Page, n: number) => body(page).locator('input:not([role=combobox])').nth(n);
const pick = async (page: Page, n: number, option: string | RegExp) => { const p = body(page).locator('.pick').nth(n); await p.locator('input[role=combobox]').click(); await p.locator('[role=option]').filter({ hasText: option }).first().click(); };
/** Whatever is typed, a calculator never answers with a word from the programming language. */
const sane = async (page: Page) => { for (const bad of ['NaN', 'Infinity', '∞', 'undefined', 'Invalid Date']) await expect(body(page)).not.toContainText(bad); };

type Case = [inputs: string[], want: Record<string, string>];
const sheets: Record<string, Case[]> = {
  'emi-calculator': [[['500000', '8.5', '60'], { 'Monthly EMI': '10258.27', 'Total Payment': '615495.94' }], [['1200', '0', '12'], { 'Monthly EMI': '100.00', 'Total Interest': '0.00' }], [['1000', '10', '1'], { 'Monthly EMI': '1008.33' }]],
  'gst-calculator': [[['1000'], { 'GST \\(18%\\)': '180.00', Total: '1,180.00' }], [['0'], { Total: '0.00' }], [['99.99'], { Total: '117.99' }]],
  'sip-calculator': [[['5000', '12', '10'], { Invested: '600,000', 'Future Value': '1,161,695' }], [['100', '0', '1'], { Invested: '1,200', 'Future Value': '1,200' }]],
  'compound-interest': [[['10000', '12', '10'], { 'Future Value': '31,058' }], [['100', '0', '5'], { 'Future Value': '100' }]],
  'discount-calculator': [[['120', '25'], { 'Final Price': '90.00', 'You Save': '30.00' }], [['50', '100'], { 'Final Price': '0.00' }]],
  'bmi-calculator': [[['70', '175'], { BMI: '22.9', Category: 'Normal' }], [['45', '175'], { Category: 'Underweight' }], [['120', '170'], { Category: 'Obese' }]],
  'cgpa-to-percentage': [[['8.5', '9.5'], { 'Equivalent Percentage': '80.75%' }]],
  'attendance-calculator': [[['42', '55', '75'], { 'Current Attendance': '76.4%', 'Can Safely Skip': '1 class' }], [['60', '80', '75'], { 'Current Attendance': '75.0%' }]],
};
for (const [slug, cases] of Object.entries(sheets)) {
  test(slug, async ({ page }) => {
    await open(page, slug);
    for (const [inputs, want] of cases) { for (const [n, v] of inputs.entries()) await field(page, n).fill(v); for (const [k, v] of Object.entries(want)) await expect(stat(page, k), `${slug} ${inputs}: ${k}`).toHaveText(v); }
    // Nothing, zero, below zero and far too much, in each field in turn.
    const usual = cases[0][0];
    for (const n of usual.keys()) { for (const odd of ['', '0', '-5', '1e15']) { await field(page, n).fill(odd); await sane(page); } await field(page, n).fill(usual[n]); }
  });
}

test('attendance at a target of 0 or 100', async ({ page }) => {
  await open(page, 'attendance-calculator');
  for (const t of ['0', '100', '150']) { await field(page, 2).fill(t); await sane(page); }
});

test('percentages', async ({ page }) => {
  await open(page, 'percentage-calculator'); const card = (n: number) => body(page).locator('.stat-card .stat-val').nth(n);
  await expect(card(0)).toHaveText('30.00'); await expect(card(1)).toHaveText('25.00%');
  await field(page, 0).fill('12.5'); await field(page, 1).fill('80'); await expect(card(0)).toHaveText('10.00');
  await field(page, 3).fill('0'); await sane(page); await field(page, 3).fill(''); await sane(page);
});

test('units', async ({ page }) => {
  await open(page, 'unit-converter');
  const cases: [string, string, string][] = [['1', 'm', '0.001 km']];
  for (const [n, , want] of cases) { await field(page, 0).fill(n); await expect(stat(page, 'Result')).toHaveText(want); }
  await pick(page, 1, /^km$/); await pick(page, 2, /^m$/);
  for (const [n, want] of [['100', /^100[,.]?000 m$/], ['123.45', /^123[,.]?450 m$/], ['0', /^0 m$/], ['1.5', /^1[,.]?500 m$/], ['-2', /^-2[,.]?000 m$/]] as const) { await field(page, 0).fill(n); await expect(stat(page, 'Result'), n).toHaveText(want); }
  await field(page, 0).fill(''); await sane(page); await field(page, 0).fill('1e30'); await sane(page);
  await pick(page, 0, 'Weight'); await sane(page); await expect(stat(page, 'Result')).not.toHaveText('');
});

test('number bases', async ({ page }) => {
  await open(page, 'number-base-converter'); const hex = stat(page, 'Hexadecimal \\(16\\)');
  await expect(hex).toHaveText('FF'); await field(page, 0).fill('-10'); await expect(hex).toHaveText('-A');
  await field(page, 0).fill('18446744073709551615'); await expect(hex).toHaveText('FFFFFFFFFFFFFFFF');
  await field(page, 0).fill('0'); await expect(hex).toHaveText('0'); await field(page, 0).fill(''); await sane(page);
  await pick(page, 0, 'Binary'); await field(page, 0).fill('1010'); await expect(hex).toHaveText('A');
  await field(page, 0).fill('12'); await expect(hex).toHaveCount(0); await expect(body(page).locator('.notice.warn')).toBeVisible();
});

test('citations', async ({ page }) => {
  await open(page, 'citation-generator'); const out = body(page).locator('.notice');
  await expect(out).toContainText('Doe, J. (2025). Modern Offline Web Tools'); await pick(page, 0, 'MLA'); await expect(out).toContainText('Modern Offline Web Tools');
  for (let n = 0; n < 4; n++) await field(page, n).fill(''); await sane(page);
});

test('qr code', async ({ page }) => {
  await open(page, 'qr-code'); const read = () => body(page).locator('img').first().getAttribute('src');
  await expect(body(page).locator('img').first()).toBeVisible(); const first = await read();
  await field(page, 0).fill('नमस्ते 👋'); await expect.poll(read).not.toBe(first);
  await field(page, 0).fill('x'.repeat(4000)); await sane(page); await field(page, 0).fill('');
});

test('passwords', async ({ page }) => {
  await open(page, 'password-generator'); const out = body(page).locator('.stat-card .stat-val, .stat-card > *').first(); const seen = new Set<string>();
  for (let n = 0; n < 20; n++) { await run(page, 'Regenerate'); seen.add((await out.textContent())!); } expect(seen.size).toBeGreaterThan(18);
  await field(page, 0).fill('48'); await expect.poll(async () => (await out.textContent())!.length).toBe(48);
  await field(page, 1).uncheck({ force: true }); await expect(out).toHaveText(/^[A-Za-z0-9]{48}$/);
});

test('colours', async ({ page }) => {
  await open(page, 'color-converter'); const input = field(page, 0);
  await input.fill('#ff0000'); await expect(stat(page, 'RGB')).toHaveText('rgb(255, 0, 0)');
  await input.fill('#0f0'); await expect(stat(page, 'RGB')).toHaveText('rgb(0, 255, 0)'); await input.fill('nope'); await sane(page);
});

test('picker and teams', async ({ page }) => {
  await open(page, 'random-picker-and-teams'); const names = body(page).locator('textarea').first();
  await names.fill('Ann\nBen\nCat\nDan\nEve'); await run(page, 'Pick 1 Random'); await expect(body(page).locator('.reel [role=status]')).toHaveText(/Ann|Ben|Cat|Dan|Eve/);
  await run(page, 'Split into Teams'); const teams = body(page).getByText(/^Team \d/); await expect(teams.first()).toBeVisible();
  await names.fill(''); await sane(page); await names.fill('Solo'); await run(page, 'Split into Teams'); await sane(page);
});
