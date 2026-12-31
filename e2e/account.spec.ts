import { expect, test as base, type Page } from '@playwright/test';
import { test as strict } from './kit';
import { google, LINK, MAIL, PHOTO } from './google';

const home = async (page: Page, at = '/') => { await page.goto(at); await expect(page.locator('#splash')).toHaveCount(0); };
const sheet = (page: Page) => page.locator('.sheet-account');

strict('a visitor who does not sign in never loads it and nothing leaves the site', async ({ page }) => {
  const loaded: string[] = []; page.on('request', (r) => loaded.push(r.url()));
  await home(page);
  await expect(page.locator('.ask-account')).toBeVisible();
  expect(loaded.filter((u) => /\/firebase-[^/]*\.js$/.test(u))).toEqual([]);
});

base('a sign-in link is asked for, and comes back to the front page', async ({ page }) => {
  const asked = await google(page);
  await home(page);
  await page.locator('.ask-account').click();
  await expect(sheet(page).getByRole('button', { name: 'Continue with Google' })).toBeEnabled();
  await sheet(page).getByRole('textbox', { name: 'Email address' }).fill(MAIL);
  await sheet(page).getByRole('button', { name: 'Email me a sign-in link' }).click();
  await expect(sheet(page).getByRole('status')).toContainText(MAIL);
  expect(asked.find((a) => a.call === 'sendOobCode')!.body).toMatchObject({ requestType: 'EMAIL_SIGNIN', email: MAIL, continueUrl: 'http://localhost:4173/' });
});

base('opening the link signs in, stays signed in, and signs out again', async ({ page }) => {
  await google(page);
  await home(page);
  await page.evaluate((m) => localStorage.setItem('jpxo_signin_email', m), MAIL);
  await home(page, LINK);
  await expect(sheet(page)).toContainText(MAIL);
  await expect(sheet(page).getByRole('button', { name: 'Sign out' })).toBeVisible();
  expect(new URL(page.url()).search).toBe('');
  await home(page);
  await expect(page.locator('.ask-account .face img')).toHaveAttribute('src', PHOTO);
  await page.locator('.ask-account[aria-label="Account"]').click();
  await sheet(page).getByRole('button', { name: 'Sign out' }).click();
  await expect(sheet(page).getByRole('button', { name: 'Continue with Google' })).toBeVisible();
});

base('a link opened in another browser asks for the address first', async ({ page }) => {
  const asked = await google(page);
  await home(page, LINK);
  await sheet(page).getByRole('textbox', { name: 'Email address' }).fill(MAIL);
  await sheet(page).getByRole('button', { name: 'Finish signing in' }).click();
  await expect(sheet(page).getByRole('button', { name: 'Sign out' })).toBeVisible();
  expect(asked.find((a) => a.call === 'signInWithEmailLink')!.body).toMatchObject({ email: MAIL, oobCode: 'abc' });
});

base('a used link says so and is taken out of the address', async ({ page }) => {
  await google(page, { spent: true });
  await home(page);
  await page.evaluate((m) => localStorage.setItem('jpxo_signin_email', m), MAIL);
  await home(page, LINK);
  await expect(sheet(page).getByRole('alert')).toContainText('used or has run out');
  expect(new URL(page.url()).search).toBe('');
});

base.describe('on a phone', () => {
  base.use({ viewport: { width: 390, height: 844 } });
  base('it is at the foot of the menu, with the language in a drop-down', async ({ page }) => {
    await google(page);
    await home(page);
    await expect(page.locator('.ask-account')).toBeHidden();
    await page.locator('.landing-links').getByRole('button', { name: 'All tools' }).click();
    const foot = page.locator('.sheet-tools footer');
    expect((await foot.boundingBox())!.height).toBeLessThan(70);
    await foot.getByRole('button', { name: 'Language: English' }).click();
    await page.locator('.lang-menu').getByRole('button', { name: 'Deutsch' }).click();
    await expect(page.locator('.lang-menu')).toBeHidden();
    await foot.getByRole('button', { name: 'Anmelden' }).click();
    await expect(sheet(page).getByRole('button', { name: 'Weiter mit Google' })).toBeInViewport();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  });
});
