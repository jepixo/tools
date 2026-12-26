import { save } from './files';
import { file } from '../fixtures';
import { ALL, at, enter, expect, give, lay, still, test } from './kit';

/* One kind of project file for all studios, and work that is still there after a reload. */
const open = async (page: import('@playwright/test').Page, tool: 'S' | 'A', f: { name: string; b: Buffer }) => { await page.locator('.ms input[type=file][multiple]').first().setInputFiles({ name: f.name, mimeType: '', buffer: f.b }); await page.waitForTimeout(1500); void tool; };
at(ALL, () => {
  test('a video is still there after a reload', async ({ vid: page }) => {
    await still(page); await page.evaluate(() => window.S().addText({ text: 'Hello', size: 80, font: 'Lexend', color: '#ffffff', box: '', outline: '', align: 'center', motion: 'none', x: 0, y: 0, rotation: 0 })); await page.evaluate(() => window.S().select(null)); await expect(page.locator('.pj-open').first()).toHaveClass(/is-saved/, { timeout: 15_000 });
    await enter(page, 'video-studio'); await page.reload(); await enter(page, 'video-studio'); await expect.poll(() => page.evaluate(() => [window.S()?.project.clips.length, window.S()?.project.texts[0]?.text])).toEqual([1, 'Hello']); await page.evaluate(() => window.S().engine.seek(1)); await expect.poll(() => page.evaluate(() => window.seen(0.05, 0.05)[0])).toBeGreaterThan(200);
  });
});
test('a video comes back whole from its file', async ({ vid: page, film }) => {
  await give(page, await film('short', { seconds: 12 })); await page.evaluate(() => { const s = window.S(); s.onClip(s.project.clips[0].id, { from: 3, to: 9 }); }); await page.waitForTimeout(300); const f = await save(page); expect(f.name).toMatch(/\.jpxo$/);
  await page.locator('.pj-open').first().click(); await page.locator('.pj-new').click(); await expect.poll(() => page.evaluate(() => window.S()?.project.clips.length)).toBe(0); await page.locator('.pj-open').first().click(); await page.locator('.pj input[type=file]').setInputFiles({ name: f.name, mimeType: '', buffer: f.b });
  await expect.poll(() => page.evaluate(() => window.S()?.project.clips.map((c: any) => [c.from, c.to]))).toEqual([[3, 9]]); await page.evaluate(() => window.S().engine.seek(1.5)); await expect.poll(() => page.evaluate(() => window.second())).toBe(4);
});
test('sound goes from the audio studio to the video studio and back, mix and all', async ({ aud: page }) => {
  await lay(page, file('tone.wav'), file('short.wav')); await page.evaluate(() => { const a = window.A(), k = a.project.tracks.find((k: any) => k.clips.length); a.setFx(k.id, () => [{ id: 'gg', kind: 'gain', on: true, p: { gain: -4, width: 1, flip: 0 } }]); a.setMaster(0.6); }); await page.waitForTimeout(300); const one = await save(page);
  await enter(page, 'video-studio'); await page.reload(); await enter(page, 'video-studio'); await open(page, 'S', one); await expect.poll(() => page.evaluate(() => [window.S().project.audios.length, window.S().project.sound?.master.gain, window.S().project.sound?.tracks.some((k: any) => k.fx.length)])).toEqual([2, 0.6, true]); const two = await save(page);
  await enter(page, 'audio-studio'); await page.reload(); await enter(page, 'audio-studio'); await page.locator('.pj-open').first().click(); await page.locator('.pj-new').click(); await page.waitForTimeout(500); await open(page, 'A', two);
  await expect.poll(() => page.evaluate(() => { const p = window.A().project; return [p.tracks.flatMap((k: any) => k.clips).length, p.tracks.some((k: any) => k.fx.some((d: any) => d.p.gain === -4))]; })).toEqual([2, true]);
});
test('a design becomes clips, one for each page', async ({ page, into }) => {
  await into('video'); await page.evaluate(() => window.S().draw()); await expect(page.locator('.im-room .stage')).toBeVisible(); await page.waitForTimeout(600); const f = await save(page); await page.locator('.pj-open').first().evaluate((b) => (b as HTMLElement).click()); await page.locator('.pj-new').click(); await page.waitForTimeout(500);
  await open(page, 'S', f); await expect.poll(() => page.evaluate(() => window.S().assets.some((a: any) => a.design))).toBe(true);
});
test('what is no project is turned away with words, and nothing is lost', async ({ vid: page }) => {
  await still(page); await page.locator('.pj-open').first().click(); await page.locator('.pj input[type=file]').setInputFiles({ name: 'no.jpxo', mimeType: '', buffer: Buffer.from('this is not a project') }); await expect(page.getByText('no.jpxo is not a project file')).toBeVisible(); await page.locator('.pj').getByRole('button', { name: 'Close' }).click(); expect(await page.evaluate(() => window.S().project.clips.length)).toBe(1);
});
