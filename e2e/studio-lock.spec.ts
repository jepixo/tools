import { expect, test, type Page } from '@playwright/test';
import { google, LINK, MAIL } from './google';

/* The lock on the studios. The rest of the tests are built with it off; here it is turned back on. The server's side,
   which keeps the code back, is in npm run test:worker. */
test.beforeEach(async ({ page }) => { await page.addInitScript(() => { (window as { __jpxoLock?: boolean }).__jpxoLock = true; }); });

async function signedIn(page: Page, paid: boolean) {
  await google(page);
  await page.route('**/api/**', (r) => {
    const what = new URL(r.request().url()).pathname.split('/')[2];
    if (what === 'session') return paid ? r.fulfill({ json: { until: Date.now() + 1e9 } }) : r.fulfill({ status: 402, json: { error: 'plan' } });
    return r.fulfill({ json: what === 'me' ? { plan: 'free', paidUntil: 0, used: 0, room: 0 } : [] });
  });
  await page.goto('/'); await page.evaluate((m) => localStorage.setItem('jpxo_signin_email', m), MAIL);
  await page.goto(LINK); await expect(page.getByRole('button', { name: 'Sign out' })).toBeVisible();
}
const locked = async (page: Page, name: string) => {
  await expect(page.locator('.account-page')).toContainText(`${name} is part of a paid plan.`);
  await expect(page).toHaveURL(/\/account$/); await expect(page.locator('.app-studio')).toHaveCount(0);
};

test('signed out, a studio asks you to sign in and never fetches its code', async ({ page }) => {
  const code: string[] = []; page.on('request', (r) => { if (/\/assets\/pro\//.test(r.url())) code.push(r.url()); });
  await page.goto('/#/video-studio');
  await locked(page, 'Jepixo Kinora');
  await expect(page.getByRole('button', { name: 'Continue with Google' })).toBeVisible();
  expect(code).toEqual([]);
});

test('without a plan the studio stays shut and the prices show', async ({ page }) => {
  await signedIn(page, false);
  await page.goto('/#/audio-studio');
  await locked(page, 'Jepixo Spectrum');
  await expect(page.getByRole('button', { name: '₹30 a month' })).toBeVisible();
});

test('with a plan the studio opens', async ({ page }) => {
  await signedIn(page, true);
  await page.goto('/#/video-studio');
  await expect(page.locator('.app-studio')).toBeVisible();
  expect(page.url()).toContain('video-studio');
});

test('the single-purpose tools on the same engine stay free', async ({ page }) => {
  await page.goto('/#/online-drawing-board');
  await expect(page.locator('.app-studio')).toBeVisible();
});

test('the mark in the ask box leads to the account page, and back', async ({ page }) => {
  await page.goto('/'); await expect(page.locator('#splash')).toHaveCount(0);
  await page.locator('.ask-go').click();
  await expect(page).toHaveURL(/\/account$/); await expect(page.locator('.plan-card')).toHaveCount(5);
  if (process.env.SHOTS) { await page.waitForTimeout(1600); await page.screenshot({ path: process.env.SHOTS }); await page.setViewportSize({ width: 390, height: 844 }); await page.waitForTimeout(600); await page.screenshot({ path: process.env.SHOTS.replace('.png', '-phone.png') }); }
  await page.getByRole('button', { name: 'Home' }).click();
  await expect(page.locator('.account-page')).toHaveCount(0); await expect(page.locator('.ask-box')).toBeVisible();
});

test('addresses are plain paths, and links with a # still work', async ({ page }) => {
  await page.goto('/#/merge-pdfs'); await expect(page).toHaveURL(/\/merge-pdfs$/); await expect(page.locator('.tool-body').first()).toBeVisible();
  await page.reload(); await expect(page.locator('.tool-body').first()).toBeVisible();
  await page.evaluate(() => { location.hash = '#/case-converter'; }); await expect(page).toHaveURL(/\/case-converter$/);
});

test('a free tool keeps to its own workspace; a studio can switch', async ({ page }) => {
  const other = page.locator('.im-topmid').getByText('Photoshop', { exact: true });
  await page.goto('/online-drawing-board'); await expect(page.locator('.app-studio .im-top')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Export' })).toBeVisible(); await expect(other).toHaveCount(0);
  await signedIn(page, true);
  await page.goto('/image-studio'); await expect(other).toBeVisible();
});

test('the policy pages are open to anyone, from the foot of the account page', async ({ page }) => {
  await page.goto('/account');
  await page.getByRole('link', { name: 'Refunds and cancellation' }).click(); await expect(page).toHaveURL(/\/refunds$/);
  await expect(page.locator('.account-legal')).toContainText('within 7 days');
  for (const [path, title] of [['terms', 'Terms of service'], ['privacy', 'Privacy policy'], ['contact', 'Contact us']]) { await page.goto(`/${path}`); await expect(page.getByRole('heading', { level: 1 })).toHaveText(title); }
});
