import { expect, test, type Page } from '@playwright/test';
import { wav } from './fixtures';
import { google, LINK, MAIL } from './google';

/* Cloud save in a studio, against a stand-in for the server that keeps everything in memory. The real one has its own
   tests: npm run test:worker. */
type Cloud = { files: Map<string, Buffer>; projects: Map<string, { kind: string; name: string; version: number; data: Buffer }> };
async function server(page: Page, { files, projects }: Cloud = { files: new Map(), projects: new Map() }) {
  await page.route('**/api/**', async (route) => {
    const asked = route.request(), [, , what, raw] = new URL(asked.url()).pathname.split('/'), id = raw && decodeURIComponent(raw), how = asked.method();
    if (!asked.headers().authorization?.startsWith('Bearer ')) return route.fulfill({ status: 401, json: { error: 'sign-in' } });
    if (what === 'payments') return route.fulfill({ json: [{ txnid: 'jx9', item: 'basic-month', rupees: 30, status: 'paid', created: Date.now() }] });
    if (what === 'me') return route.fulfill({ json: { plan: 'free', paidUntil: 0, used: 0, room: 0 } });
    if (what === 'pay') return route.fulfill({ json: { action: 'https://test.payu.in/_payment', fields: { key: 'k', txnid: 'jx1', hash: 'signed', asked: asked.postData() } } });
    if (what === 'files' && !id) return route.fulfill({ json: [...files].map(([k, v]) => ({ id: k, size: v.length })) });
    if (what === 'files') {
      if (how === 'PUT') { files.set(id, asked.postDataBuffer()!); return route.fulfill({ status: 201, json: { stored: true } }); }
      return route.fulfill({ body: files.get(id)!, contentType: 'application/octet-stream' });
    }
    if (!id) return route.fulfill({ json: [...projects].map(([k, p]) => ({ id: k, kind: p.kind, name: p.name, version: p.version, size: p.data.length, updated: Date.now() })) });
    const was = projects.get(id);
    if (how === 'DELETE') { projects.delete(id); return route.fulfill({ json: { deleted: true } }); }
    if (how === 'GET') return route.fulfill({ body: was!.data, contentType: 'application/octet-stream', headers: { 'x-version': String(was!.version) } });
    const form = await new Response(new Uint8Array(asked.postDataBuffer()!), { headers: { 'content-type': asked.headers()['content-type'] } }).formData();
    const meta = JSON.parse(String(form.get('meta'))) as { kind: string; name: string; base: number; files: string[] };
    if (meta.base !== (was?.version ?? 0)) return route.fulfill({ status: 409, json: { error: 'changed' } });
    expect(meta.files.filter((f) => !files.has(f))).toEqual([]);
    projects.set(id, { kind: meta.kind, name: meta.name, version: meta.base + 1, data: Buffer.from(await (form.get('data') as Blob).arrayBuffer()) });
    return route.fulfill({ json: { version: meta.base + 1 } });
  });
  return { files, projects };
}

const studio = async (page: Page) => { await page.goto('/#/audio-studio'); await page.locator('input[type=file][multiple]').first().setInputFiles({ name: 'tone.wav', mimeType: 'audio/wav', buffer: wav(1) }); await expect(page.getByRole('button', { name: 'Projects. Saved' }).first()).toBeAttached(); };
const picker = async (page: Page) => { await page.locator('.pj-open').first().evaluate((b) => (b as HTMLElement).click()); await expect(page.locator('.pj')).toBeVisible(); };
const choose = async (page: Page, more: RegExp, what: string) => { await page.locator('.pj').getByRole('button', { name: more }).first().click(); await page.getByText(what, { exact: true }).click(); };

test('a project goes up, and comes back after it is deleted here', async ({ page }) => {
  await google(page); const cloud = await server(page);
  await page.goto('/'); await page.evaluate((m) => localStorage.setItem('jpxo_signin_email', m), MAIL);
  await page.goto(LINK); await expect(page.getByRole('button', { name: 'Sign out' })).toBeVisible();
  await studio(page); await picker(page);
  await choose(page, /^More for (?!.*in the cloud)/, 'Save to cloud');
  await expect(page.getByText('Saved to the cloud')).toBeVisible();
  expect(cloud.projects.size).toBe(1); expect(cloud.files.size).toBeGreaterThan(0);
  await expect(page.locator('.pj-card.is-cloud')).toContainText('Also on this device');

  await choose(page, /^More for (?!.*in the cloud)/, 'Delete'); await page.getByText('Delete it for good').click();
  await picker(page); await expect(page.locator('.pj-card.is-cloud')).toContainText('Only in the cloud');
  await page.locator('.pj-card.is-cloud .pj-pic').click();
  await expect(page.locator('.pj')).toHaveCount(0); await expect(page.getByRole('button', { name: 'Projects. Saved' }).first()).toBeAttached();
  await picker(page); await expect(page.locator('.pj-card.is-cloud')).toContainText('Also on this device');
});

test('signed out, saving to the cloud asks to sign in and sends nothing', async ({ page }) => {
  const sent: string[] = []; page.on('request', (r) => { if (r.url().includes('/api/')) sent.push(r.url()); });
  await studio(page); await picker(page);
  await choose(page, /^More for /, 'Save to cloud');
  await expect(page.getByText('Sign in on the home page to use cloud storage.')).toBeVisible();
  await expect(page.locator('.pj-card.is-cloud')).toHaveCount(0); expect(sent).toEqual([]);
});

const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhWpq2wAAAABJRU5ErkJggg==', 'base64');
const add = (page: Page, ...names: string[]) => page.locator('input[type=file][multiple]').first().setInputFiles(names.map((name) => ({ name, mimeType: 'image/png', buffer: PNG })));
const shelf = (page: Page) => page.locator('aside.shelf');
const card = (page: Page, name: string) => shelf(page).locator('.file-card:not(.is-folder):not([hidden])', { has: page.getByTitle(name) });
async function group(page: Page, folder: string, ...names: string[]) {
  await shelf(page).getByRole('button', { name: 'Select' }).click();
  for (const n of names) await shelf(page).getByRole('checkbox', { name: n }).click();
  await shelf(page).getByRole('button', { name: 'Group into a folder' }).click();
  await shelf(page).getByRole('textbox', { name: 'Rename' }).fill(folder); await page.keyboard.press('Enter');
}

test('files can be picked out and grouped into a folder, and stay there after a reload', async ({ page }) => {
  await page.goto('/'); await add(page, 'a.png', 'b.png', 'c.png'); await expect(card(page, 'a.png')).toBeVisible();
  await group(page, 'Trip', 'a.png', 'b.png');
  const folder = shelf(page).locator('.file-card.is-folder');
  await expect(folder).toContainText('Trip'); await expect(folder).toContainText('2');
  await expect(card(page, 'a.png')).toHaveCount(0); await expect(card(page, 'c.png')).toBeVisible();
  await page.reload(); await expect(folder).toContainText('Trip');
  await folder.getByRole('button', { name: 'Trip', exact: true }).click();
  await expect(card(page, 'a.png')).toBeVisible(); await expect(card(page, 'c.png')).toHaveCount(0);
  await shelf(page).locator('.shelf-back').click(); await expect(card(page, 'c.png')).toBeVisible();
});

test('signed in, files and folders reach another device and leave with the sign-out', async ({ page, browser }) => {
  const store: Cloud = { files: new Map(), projects: new Map() };
  const enter = async (p: Page) => {
    await google(p); await server(p, store);
    await p.goto('/'); await p.evaluate((m) => localStorage.setItem('jpxo_signin_email', m), MAIL);
    await p.goto(LINK); await expect(p.getByRole('button', { name: 'Sign out' })).toBeVisible();
    await p.locator('.sheet-account .sheet-x').click();
  };
  await enter(page); await add(page, 'a.png', 'b.png');
  await expect(shelf(page).getByRole('status', { name: 'Synced to the cloud' })).toBeVisible();
  await group(page, 'Trip', 'a.png');
  await expect.poll(() => store.projects.get('workspace')?.data.toString() ?? '').toContain('Trip');
  expect(store.files.size).toBe(2);

  const other = await browser.newContext(), second = await other.newPage(); await enter(second);
  await expect(second).toHaveURL(/\/files$/);
  await expect(card(second, 'b.png')).toBeVisible(); await expect(shelf(second).locator('.file-card.is-folder')).toContainText('Trip');

  await card(second, 'b.png').getByRole('button', { name: 'Remove b.png' }).click();
  await expect.poll(() => store.projects.get('workspace')!.data.toString()).not.toContain('b.png');
  await page.evaluate(() => { window.dispatchEvent(new Event('focus')); });
  await expect(card(page, 'b.png')).toHaveCount(0);

  await shelf(second).locator('.shelf-face').click(); await second.getByRole('button', { name: 'Sign out' }).click();
  await expect(shelf(second).locator('.file-card')).toHaveCount(0);
  await other.close();
});

test('a studio’s library shows the same files and folders, and takes them in', async ({ page }) => {
  await page.goto('/'); await add(page, 'a.png', 'b.png'); await group(page, 'Trip', 'a.png');
  await page.goto('/#/video-studio'); await page.getByRole('tab', { name: 'Your files' }).click();
  const mine = page.locator('.yf');
  await expect(mine.getByRole('button', { name: 'Open Trip' })).toBeVisible();
  await mine.getByRole('button', { name: 'Add b.png to the project' }).click();
  await page.getByRole('tab', { name: 'This project' }).click();
  await expect(page.locator('.mb').getByText('b', { exact: true }).first()).toBeVisible();
});

test('a price goes to PayU with what the server signed, and the way back says how it went', async ({ page }) => {
  await google(page); await server(page);
  let posted = ''; await page.route('https://test.payu.in/_payment', (r) => { posted = r.request().postData() ?? ''; return r.fulfill({ contentType: 'text/html', body: 'PayU' }); });
  await page.goto('/'); await page.evaluate((m) => localStorage.setItem('jpxo_signin_email', m), MAIL);
  await page.goto(LINK); await page.locator('.sheet-account').getByRole('button', { name: 'Plan and billing' }).click();
  const sheet = page.locator('.account-page');
  await sheet.getByRole('button', { name: '₹30 a month' }).click();
  await expect(sheet.getByRole('alert')).toContainText('mobile number');
  await sheet.getByRole('textbox', { name: 'Mobile number' }).fill('99999 99999');
  await expect(sheet.locator('.plan-past')).toContainText('jx9');
  if (process.env.SHOTS) await page.screenshot({ path: process.env.SHOTS });
  await sheet.getByRole('button', { name: '₹30 a month' }).click();
  await expect.poll(() => posted).toContain('hash=signed');
  expect(new URLSearchParams(posted).get('asked')).toBe(JSON.stringify({ item: 'basic-month', phone: '9999999999' }));
  await page.goto('/?paid=yes'); await expect(sheet.getByRole('status')).toContainText('Payment received');
  expect(new URL(page.url()).search).toBe('');
});
