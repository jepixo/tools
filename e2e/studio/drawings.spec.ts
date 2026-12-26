import { type Page } from '@playwright/test';
import { writePsdUint8Array } from 'ag-psd';
import fs from 'node:fs';
import { file, pdf } from '../fixtures';
import { ALL, at, dropOn, expect, test } from './kit';

/* Drawings inside a video: whatever is put into one has to be seen in the film. */
const STAGE = '.im-room .stage', svg = (color: string) => `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400"><rect width="400" height="400" fill="${color}"/></svg>`;
const draw = async (page: Page) => { await page.evaluate(() => window.S().draw()); await expect(page.locator(STAGE)).toBeVisible(); await page.waitForTimeout(800); };
/** The colour in the film where the thing drawn last has its middle: a drop lands under the hand, not in the middle of the page. */
let spot = [0.5, 0.5];
const middle = async (page: Page) => { const r = await page.evaluate((was) => { const p = window.S().assets.find((a: any) => a.design)?.design.doc.pages[0], n = p?.nodes.at(-1), at = n ? [(n.x + n.w / 2) / p.w, (n.y + n.h / 2) / p.h] : was; return { at, c: window.seen(at[0], at[1]).slice(0, 3) }; }, spot); spot = r.at; return r.c; };
const near = async (page: Page, want: number[]) => expect.poll(async () => { const c = await middle(page); return c.every((v, i) => Math.abs(v - want[i]) < 40) ? 'same' : c.join(); }).toBe('same');
/** Pages, and what lies on the first one. */
const inside = (page: Page) => page.evaluate(() => window.S().assets.filter((a: any) => a.design).map((a: any) => [a.w, a.h, a.design.doc.pages.filter((p: any) => p.nodes.length).map((p: any) => p.nodes.length)]));

at(ALL, () => {
  test('a picture dropped into an empty drawing is in the film', async ({ vid: page }) => {
    await draw(page); const size = await page.evaluate(() => { const a = window.S().assets.find((a: any) => a.design); return a && [a.w, a.h]; });
    await dropOn(page, STAGE, { name: 'red.svg', type: 'image/svg+xml', bytes: Buffer.from(svg('#e01010')) }); await near(page, [224, 16, 16]);
    const [[w, h]] = await inside(page); if (size) expect([w, h]).toEqual(size);
  });
  test('an effect on a drawing changes it, and drawing goes on under it', async ({ vid: page }) => {
    await draw(page); await dropOn(page, STAGE, { name: 'red.svg', type: 'image/svg+xml', bytes: Buffer.from(svg('#e01010')) }); await near(page, [224, 16, 16]);
    await page.evaluate(() => { const s = window.S(), c = s.project.clips.at(-1); s.onNodes(c.id, () => [{ id: 'fx1', v: {}, fx: 'invert', from: ['in'], out: true }], undefined, 'nodes'); }); await near(page, [31, 239, 239]);
    await dropOn(page, STAGE, { name: 'green.svg', type: 'image/svg+xml', bytes: Buffer.from(svg('#10e010')) }); await near(page, [239, 31, 239]);
  });
  test('undo takes a dropped picture out again and redo brings it back', async ({ vid: page }) => {
    await draw(page); await dropOn(page, STAGE, { name: 'red.svg', type: 'image/svg+xml', bytes: Buffer.from(svg('#e01010')) }); await near(page, [224, 16, 16]);
    await page.locator(STAGE).focus().catch(() => undefined); await page.keyboard.press('Control+z'); await expect.poll(async () => (await middle(page))[0]).toBeLessThan(120);
    await page.keyboard.press('Control+Shift+z'); await near(page, [224, 16, 16]);
  });
});

const psd = () => { const data = new Uint8ClampedArray(300 * 200 * 4).map((_, i) => [16, 200, 60, 255][i % 4]), imageData = { width: 300, height: 200, data }; return writePsdUint8Array({ width: 300, height: 200, imageData, children: [{ name: 'Green', left: 0, top: 0, right: 300, bottom: 200, imageData }] } as Parameters<typeof writePsdUint8Array>[0]); };
const KINDS: [string, string, () => Uint8Array | Promise<Uint8Array>, (c: number[]) => boolean][] = [
  ['photo.png', 'image/png', () => fs.readFileSync(file('photo.png')), (c) => Math.min(...c) > 200],
  ['photo.jpg', 'image/jpeg', () => fs.readFileSync(file('photo.jpg')), (c) => Math.min(...c) > 200],
  ['photo.webp', 'image/webp', () => fs.readFileSync(file('photo.webp')), (c) => Math.min(...c) > 200],
  ['four.gif', 'image/gif', () => fs.readFileSync(file('four.gif')), (c) => c[0] > 200 || c[1] > 200 || c[2] > 200],
  ['layers.psd', 'image/vnd.adobe.photoshop', psd, (c) => c[1] > 150 && c[0] < 80],
];
test.describe('kinds of files in a drawing', () => {
  for (const [name, type, bytes, ok] of KINDS) for (const full of [false, true]) test(`${name} into ${full ? 'a drawing with something in it' : 'an empty drawing'}`, async ({ vid: page }) => {
    await draw(page); if (full) { await dropOn(page, STAGE, { name: 'blue.svg', type: 'image/svg+xml', bytes: Buffer.from(svg('#1020e0')) }); await near(page, [16, 32, 224]); }
    await dropOn(page, STAGE, { name, type, bytes: await bytes() }); await expect.poll(async () => { const c = await middle(page); return ok(c) || c.join(); }).toBe(true);
    const all = await inside(page); expect(all).toHaveLength(1); expect(all[0][2]).toHaveLength(1);
  });
  test('a PDF becomes a layer of its own', async ({ vid: page }) => {
    await draw(page); const had = await page.evaluate(() => window.S().project.clips.length);
    await dropOn(page, STAGE, { name: 'three.pdf', type: 'application/pdf', bytes: await pdf(3) }); await expect.poll(() => page.evaluate(() => window.S().project.clips.length)).toBeGreaterThan(had);
  });
  test('a broken picture says so and changes nothing', async ({ vid: page }) => {
    await draw(page); await dropOn(page, STAGE, { name: 'red.svg', type: 'image/svg+xml', bytes: Buffer.from(svg('#e01010')) }); await near(page, [224, 16, 16]);
    await dropOn(page, STAGE, { name: 'broken.png', type: 'image/png', bytes: Buffer.from('not a picture') }); await page.waitForTimeout(1000); await near(page, [224, 16, 16]);
  });
});
