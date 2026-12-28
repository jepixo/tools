import { type Page } from '@playwright/test';
import { scaleSubs, shift, turned, type Sub } from '../../src/studio/model';
import { inside, keep } from './designs';
import { dropOn, enter, expect, reach, test } from './kit';
import { OLD, oldFile, openOld } from './older';

const now = async (page: Page) => JSON.stringify(inside((await keep(page)).b).design.doc);

/* A file from before canvases had sewing patterns is read, changed back and saved without a letter of difference. */
for (const mode of ['image', 'pdf', 'vector']) test(`an older file is opened and saved in the ${mode} studio without a change`, async ({ page }) => {
  await openOld(page, mode); expect(await now(page)).toBe(OLD);
  // Moved, turned, mirrored, and all of it taken back.
  await page.locator('.stage > canvas').first().click({ position: { x: 5, y: 5 }, force: true }); const key = (k: string) => page.keyboard.press(k); await key('v'); await key('Control+a'); await key('ArrowRight'); await key('Shift+ArrowDown'); expect(await now(page)).not.toBe(OLD); await key('Control+z'); await key('Control+z'); expect(await now(page)).toBe(OLD);
});
test('an older drawing in a video stays as it was', async ({ page }) => {
  await page.addInitScript(reach); await enter(page, 'video-studio'); const f = oldFile('image'); await dropOn(page, '.ms', { name: f.name, type: '', bytes: f.b });
  await expect.poll(() => page.evaluate(() => window.S().assets.filter((a: any) => a.design).length), { timeout: 30_000 }).toBeGreaterThan(0);
  // Texts are measured with the letters at hand, so only what is not text can be the same everywhere.
  const plain = (d: any) => JSON.stringify(d.pages.map((p: any) => ({ ...p, nodes: p.nodes.filter((n: any) => !/"type":"text"/.test(JSON.stringify(n))) }))); expect(plain(await page.evaluate(() => window.S().assets.find((a: any) => a.design).design.doc))).toBe(plain(JSON.parse(OLD)));
});
test('lines are moved, scaled and turned round to the same numbers as before', () => {
  const l: Sub[] = [{ closed: true, pts: [{ x: 0, y: 40, ox: 20, oy: -30 }, { x: 60, y: 20, ix: 40, iy: 60, ox: 80, oy: -20 }, { x: 120, y: 50 }] }];
  expect(JSON.stringify(shift(l, 5, -2))).toBe('[{"closed":true,"pts":[{"x":5,"y":38,"ox":25,"oy":-32},{"x":65,"y":18,"ix":45,"iy":58,"ox":85,"oy":-22},{"x":125,"y":48}]}]');
  expect(JSON.stringify(scaleSubs(l, 2, 0.5))).toBe('[{"closed":true,"pts":[{"x":0,"y":20,"ox":40,"oy":-15},{"x":120,"y":10,"ix":80,"iy":30,"ox":160,"oy":-10},{"x":240,"y":25}]}]');
  expect(JSON.stringify(turned(l[0]))).toBe('{"closed":true,"pts":[{"x":120,"y":50},{"x":60,"y":20,"ix":80,"iy":-20,"ox":40,"oy":60},{"x":0,"y":40,"ix":20,"iy":-30}]}');
});
