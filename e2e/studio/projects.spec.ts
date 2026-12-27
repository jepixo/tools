import fs from 'node:fs/promises';
import JSZip from 'jszip';
import { type Page } from '@playwright/test';
import { got, save } from './files';
import { design, drawn, forget, inside, keep, type File } from './designs';
import { file } from '../fixtures';
import { ALL, at, dropOn, enter, expect, give, lay, still, test } from './kit';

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

/* Designs: the same kind of file, whichever studio made it. */
type File = { name: string; b: Buffer };
/** What a project file holds, read from its bytes. */
/** The same design the way it was saved before: a zip, with lists of numbers written as text. */
const older = async (f: File, name = 'old.jpxo'): Promise<File> => {
  const { meta, design: d, files } = inside(f.b), z = new JSZip(); z.file('project.json', JSON.stringify({ doc: { ...d.doc, name: 'From before', list: { $: 'f32', d: Buffer.from(new Float32Array([0.5, 2, -3]).buffer).toString('base64') } }, mode: meta.mode, assets: d.pictures }));
  for (const p of d.pictures) z.file(`assets/${p.id}`, files.get(`~pic/${p.id}`)!); return { name, b: await z.generateAsync({ type: 'nodebuffer' }) };
};
at(ALL, () => {
  test('a design comes back whole from its file', async ({ page }) => {
    const one = await drawn(page), a = inside(one.b); expect(one.name).toMatch(/\.jpxo$/); expect(a.meta).toMatchObject({ kind: 'image', mode: 'image' }); await forget(page, 'image-studio');
    await design(page, one); await expect.poll(async () => inside((await keep(page)).b).design.doc.id).toBe(a.design.doc.id); const b = inside((await keep(page)).b); expect(b.design.doc.pages).toEqual(a.design.doc.pages); expect([...b.files]).toEqual([...a.files]);
  });
});
test('a design saved the old way still opens, and is saved the new way', async ({ page }) => {
  const one = await drawn(page), a = inside(one.b), old = await older(one); await forget(page, 'image-studio'); await design(page, old);
  await expect.poll(async () => inside((await keep(page)).b).design.doc.name).toBe('From before'); const b = inside((await keep(page)).b), { $list, at: i } = b.design.doc.list; expect(b.design.doc.pages).toEqual(a.design.doc.pages); expect([...b.files]).toEqual([...a.files]);
  expect($list).toBe('Float32Array'); expect([0, 4, 8].map((o) => b.parts[i].readFloatLE(o))).toEqual([0.5, 2, -3]);
});
test('a design dropped on the home page opens in the studio it was made in', async ({ page }) => {
  for (const [slug, mode] of [['image-studio', 'image'], ['pdf-studio', 'pdf']]) { const f = await drawn(page, slug); expect(inside(f.b).meta.mode).toBe(mode); for (const g of [f, await older(f)]) { await forget(page, ''); await dropOn(page, 'body', { name: g.name, type: '', bytes: g.b }); await expect(page).toHaveURL(new RegExp(`#/${slug}`)); await expect(page.locator('.ms')).toBeVisible(); await expect.poll(async () => [...inside((await keep(page)).b).files]).toEqual([...inside(f.b).files]); } }
});
test('a design from the image studio opens in a video, and has no sound for the audio studio', async ({ page, into }) => {
  const f = await drawn(page), old = await older(f); await into('video'); await page.reload(); await enter(page, 'video-studio');
  for (const [i, g] of [f, old].entries()) { await open(page, 'S', g); await expect.poll(() => page.evaluate(() => window.S().assets.filter((a: any) => a.design).length)).toBe(i + 1); }
  await enter(page, 'audio-studio'); await page.reload(); await enter(page, 'audio-studio'); await open(page, 'A', f); await expect(page.getByText('is a design and has no sound in it')).toBeVisible();
});
test('a design cut short is turned away with words', async ({ page }) => {
  const f = await drawn(page), n = inside(f.b).design.doc.id; await design(page, { name: 'cut.jpxo', b: f.b.subarray(0, f.b.length - 50) }); await expect(page.getByText(/cut\.jpxo.*not complete/)).toBeVisible(); expect(inside((await keep(page)).b).design.doc.id).toBe(n);
});
