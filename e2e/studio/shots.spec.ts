import fs from 'node:fs';
import { type Page } from '@playwright/test';
import { ALL, at, expect, still, test } from './kit';
fs.mkdirSync('out', { recursive: true });
const snap = (page: Page, name: string) => page.screenshot({ path: `out/${name}.png` });
const exact = (page: Page, t: number) => page.evaluate(async (t) => { const e = window.S().engine; e.seek(t); await e.photo(); }, t);
const picture = async (page: Page, name: string) => { const b64 = await page.evaluate(() => (window.S().engine.picture as HTMLCanvasElement).toDataURL('image/png').split(',')[1]); fs.writeFileSync(`out/${name}.png`, Buffer.from(b64, 'base64')); };
const scale = (page: Page, detail: number) => page.evaluate((detail) => { const s = window.S(), c = s.project.clips.at(-1); s.onNodes(c.id, (l: any[]) => l.map((n) => (n.op === 'firesim' ? { ...n, v: { ...n.v, 's.firesim.detail': detail } } : n)), 'x', 'nodes'); }, detail);
at(ALL, () => {
  test('shots: New fire', async ({ vid: page, size }) => {
    test.setTimeout(240_000); page.setDefaultTimeout(20_000); await still(page, '#10131c', 1280, 720); await snap(page, `${size}-0-library`);
    const tile = page.getByRole('button', { name: 'New fire' }).first(); console.log(size, 'tile', await tile.count(), await tile.isVisible().catch(() => false)); await page.evaluate(() => { window.S().engine.seek(0); window.S().fire(); }); console.log(size, 'made'); await page.waitForTimeout(1500); await scale(page, 48); await exact(page, 1.2); await page.waitForTimeout(500); await snap(page, `${size}-1-fire`);
    await page.locator('button[aria-label="Show all nodes"]:visible').first().evaluate((b) => (b as HTMLElement).click()).catch(() => console.log('no show all')); await page.waitForTimeout(800); await exact(page, 1.2); await snap(page, `${size}-2-nodes`);
    if (size !== 'desktop') return; await picture(page, 'picture-camp');
    await page.locator('button[aria-label="Add a node"]:visible').first().click(); const find = page.getByPlaceholder('Find a node').last(); await find.fill('fire'); await page.waitForTimeout(400); await snap(page, 'desktop-3-menu'); await page.keyboard.press('Escape');
  });
});
test('shots: words on fire, and a film of it', async ({ vid: page }) => {
  test.setTimeout(600_000); page.setDefaultTimeout(20_000); await still(page, '#0b0c12', 1280, 720);
  await page.evaluate(() => { const s = window.S(); s.engine.seek(0); s.addText({ text: 'FIRE', font: 'Lexend', color: '#ffffff', box: '', outline: '', align: 'center', motion: 'none', x: 0, y: 0.22, rotation: 0, size: 210 }); }); await page.waitForTimeout(600);
  await page.evaluate(() => { const s = window.S(), x = s.project.texts[0]; s.select({ kind: 'text', id: x.id }); s.show('nodes', { mode: 'nodes' }); }); await page.waitForTimeout(800);
  await page.locator('button[aria-label="Add a node"]:visible').first().click(); const find = page.getByPlaceholder('Find a node').last(); await find.fill('Set this layer'); await find.press('Enter'); await page.waitForTimeout(800); console.log(await page.evaluate(() => window.S().project.texts[0].nodes?.map((n: any) => n.op ?? n.kind)));
  await page.evaluate(() => { const s = window.S(), x = s.project.texts[0]; s.onNodes(x.id, (l: any[]) => l.map((n) => (n.op === 'firesim' ? { ...n, v: { ...n.v, 's.firesim.detail': 96 } } : n)), 'x', 'nodes'); }); console.log('burns'); await page.locator('button[aria-label="Show all nodes"]:visible').first().evaluate((b) => (b as HTMLElement).click()); await exact(page, 1); console.log('exact'); await snap(page, 'text-studio'); await picture(page, 'text-picture');
  const b64 = await page.evaluate(async () => { const t = performance.now(), b = await window.S().engine.film({ what: 'video', ext: 'mp4', short: 540, fps: 24, bits: 6e6, from: 0.3, to: 2.3, silent: true }); console.log('film ms', performance.now() - t); const u = new Uint8Array(await b.arrayBuffer()); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s); }); fs.writeFileSync('out/words-on-fire.mp4', Buffer.from(b64, 'base64')); expect(b64.length).toBeGreaterThan(20_000);
});
