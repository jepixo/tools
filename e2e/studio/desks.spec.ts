import fs from 'node:fs/promises';
import type { Page } from '@playwright/test';
import { file } from '../fixtures';
import { open } from '../kit';
import { design, drawn, forget, inside, keep } from './designs';
import { ALL, at, dropOn, enter, expect, test, undo } from './kit';

/* The design studios keep their work as projects, and one design can be open in several tabs. */

const saved = (page: Page) => expect(page.locator('.pj-open').first()).toHaveClass(/is-saved/, { timeout: 15_000 });
const read = async (page: Page) => inside((await keep(page)).b);
/** The pictures on the first page, and where each is. */
const on = async (page: Page) => { const { design: d } = await read(page); return d.doc.pages.find((p: any) => !p.loose).nodes.filter((n: any) => n.type === 'image').map((n: any) => [n.id, Math.round(n.x), Math.round(n.y)]) as [string, number, number][]; };
const add = async (page: Page, name = 'photo.png') => { const n = (await on(page)).length; await design(page, { name, b: await fs.readFile(file(name)) }); await expect.poll(async () => (await on(page)).length).toBe(n + 1); };
const cards = async (page: Page) => { await page.locator('.pj-open').first().click(); await expect(page.locator('.pj')).toBeVisible(); return page.locator('.pj-card'); };
/** The same design in another tab. */
const guest = async (page: Page, slug = 'image-studio') => { await saved(page); const other = await page.context().newPage(); await open(other, slug); await other.locator('.pj-card .pj-pic').first().click(); await expect(other.locator('.pj')).toHaveCount(0); await expect(other.locator('.pj-crowd')).toBeVisible(); await expect(page.locator('.pj-crowd')).toBeAttached(); return other; };
const alike = (a: Page, b: Page) => expect.poll(async () => { const [x, y] = [await read(a), await read(b)]; return JSON.stringify([x.design.doc, [...x.files.keys()].sort()]) === JSON.stringify([y.design.doc, [...y.files.keys()].sort()]); }, { timeout: 20_000 }).toBe(true);

at(ALL, () => {
  test('a design is saved by itself and is there after a reload', async ({ page }) => {
    await enter(page, 'image-studio'); await add(page); await saved(page); const was = await on(page); await page.reload(); await expect(page.locator('.ms')).toBeVisible(); await expect.poll(() => on(page)).toEqual(was); await saved(page);
  });
  test('two tabs change one design, and each undoes only their own', async ({ page }) => {
    await enter(page, 'image-studio'); await add(page); const other = await guest(page); await alike(page, other);
    await add(page); await expect.poll(async () => (await on(other)).length).toBe(2); await add(other); await expect.poll(async () => (await on(page)).length).toBe(3); await alike(page, other);
    const mine = (await on(page))[1][0], yours = (await on(page))[2][0];
    await undo(page); await expect.poll(async () => (await on(other)).map((n) => n[0])).not.toContain(mine); expect((await on(other)).map((n) => n[0])).toContain(yours);
    await undo(other); await expect.poll(async () => (await on(page)).length).toBe(1); await alike(page, other);
  });
});
test('a new design leaves the one before in the list, and an empty one is not kept', async ({ page }) => {
  await enter(page, 'image-studio'); await add(page); await saved(page); const was = await on(page); await expect(await cards(page)).toHaveCount(1); await page.keyboard.press('Escape');
  const fresh = async () => { await page.locator('.im-menu').click(); await page.locator('.im-filemenu button').first().click(); await expect.poll(async () => (await on(page)).length).toBe(0); };
  await fresh(); await fresh(); await expect(await cards(page)).toHaveCount(1); await page.locator('.pj-card .pj-pic').first().click(); await expect.poll(() => on(page)).toEqual(was);
});
test('a file from the home page gets a project of its own', async ({ page }) => {
  await enter(page, 'image-studio'); await add(page); await saved(page); const first = await on(page); await page.goto('/#/');
  await dropOn(page, 'body', { name: 'photo.png', type: 'image/png', bytes: await fs.readFile(file('photo.png')) });
  await page.getByRole('button', { name: 'Edit the image' }).first().click(); await expect(page.locator('.ms')).toBeVisible();
  await expect.poll(async () => (await on(page)).length).toBe(1); expect((await on(page))[0][0]).not.toBe(first[0][0]); await saved(page); await expect(await cards(page)).toHaveCount(2);
});
test('each studio has projects of its own', async ({ page }) => {
  for (const slug of ['image-studio', 'pdf-studio', 'vector-studio', 'slides-studio']) { await enter(page, slug); await add(page); await saved(page); await expect(await cards(page)).toHaveCount(1); await page.keyboard.press('Escape'); }
});
test('what was kept before there were projects is brought over, both files of it', async ({ page }) => {
  const f = await drawn(page), a = inside(f.b); await forget(page, ''); const pics = a.design.pictures.map((p: any) => ({ ...p, b: [...a.files.get(`~pic/${p.id}`)!] }));
  await page.evaluate(({ doc, pics }) => new Promise<void>((ok, no) => {
    const r = indexedDB.open('jpxo-studio', 1); r.onupgradeneeded = () => { r.result.createObjectStore('docs'); r.result.createObjectStore('assets'); }; r.onerror = () => no(r.error);
    r.onsuccess = () => { const t = r.result.transaction(['docs', 'assets'], 'readwrite'), assets = pics.map(({ id, name, kind }: any) => ({ id, name, kind })); t.objectStore('docs').put({ doc: { ...doc, name: 'Now' }, mode: 'image', assets }, 'canvas'); t.objectStore('docs').put({ doc: { ...doc, id: 'other', name: 'Before' }, mode: 'image', assets }, 'canvas-before'); pics.forEach((p: any) => t.objectStore('assets').put(new Blob([new Uint8Array(p.b)], { type: 'image/png' }), p.id)); t.oncomplete = () => { r.result.close(); ok(); }; t.onerror = () => no(t.error); };
  }), { doc: a.design.doc, pics });
  await enter(page, 'image-studio'); await expect.poll(async () => (await read(page)).design.doc.name).toBe('Now'); const b = await read(page); expect(b.design.doc.pages).toEqual(a.design.doc.pages); expect([...b.files]).toEqual([...a.files]);
  await expect(await cards(page)).toHaveCount(2); await expect(page.locator('.pj')).toContainText('Before'); await page.keyboard.press('Escape'); await page.reload(); await expect(page.locator('.ms')).toBeVisible(); await expect.poll(async () => (await read(page)).design.doc.name).toBe('Now'); await expect(await cards(page)).toHaveCount(2);
});
test('one tab closes and the other goes on, and nothing is lost', async ({ page }) => {
  await enter(page, 'image-studio'); await add(page); const other = await guest(page); await add(other); await expect.poll(async () => (await on(page)).length).toBe(2);
  await page.close(); await expect(other.locator('.pj-crowd')).toHaveCount(0); await add(other); await saved(other); const was = await on(other); expect(was).toHaveLength(3); await other.reload(); await expect(other.locator('.ms')).toBeVisible(); await expect.poll(() => on(other)).toEqual(was);
});
test('both add pictures at the same moment, and both see all of them', async ({ page }) => {
  await enter(page, 'image-studio'); await add(page); const other = await guest(page), b = await fs.readFile(file('photo.png'));
  for (let i = 0; i < 3; i++) await Promise.all([design(page, { name: 'photo.png', b }), design(other, { name: 'photo.png', b })]); await expect.poll(async () => (await on(page)).length, { timeout: 20_000 }).toBe(7); await alike(page, other);
});
test('what one has selected gets a line around it for the other', async ({ page }) => {
  await enter(page, 'image-studio'); await add(page); const other = await guest(page); await add(other); await expect(page.locator('.im-other')).toHaveCount(1); expect(await page.locator('.im-other').evaluate((e) => getComputedStyle(e).stroke), 'and it can be seen').toMatch(/^rgb/); const box = await page.locator('.im-other').boundingBox(); expect(box!.width, 'and it has a size on screen').toBeGreaterThan(20); await other.close(); await expect(page.locator('.im-other')).toHaveCount(0);
});
for (const slug of ['pdf-studio', 'vector-studio', 'slides-studio']) test(`two tabs share a design in the ${slug.replace('-', ' ')}`, async ({ page }) => { await enter(page, slug); await add(page); const other = await guest(page, slug); await add(other); await expect.poll(async () => (await on(page)).length).toBe(2); await alike(page, other); });
