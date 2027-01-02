// A track has no instrument until one is picked for it.
import type { Page } from '@playwright/test';
import fs from 'node:fs';
import { wav } from '../fixtures';
import { at, expect, lay, test, undo } from './kit';

const tracks = (page: Page) => page.evaluate(() => window.A().project.tracks.map((k: any) => ({ name: k.name, inst: k.inst?.map((d: any) => d.own.from), notes: [...k.clips, ...Object.values(k.cells ?? {})].flatMap((c: any) => c.notes ?? []).length, sounds: k.clips.filter((c: any) => !c.notes).length })));
const heard = async (page: Page) => page.evaluate(async () => { const a = window.A(), p = a.player; p.seek(0); await p.play(0); let m = 0; const end = performance.now() + 900; while (performance.now() < end) { m = Math.max(m, ...(p.rig?.tap?.peaks() ?? [0])); await new Promise((r) => setTimeout(r, 15)); } p.stop(); return m; });
const fresh = async (page: Page) => { await page.getByRole('button', { name: /^An empty track/ }).click(); await expect.poll(async () => (await tracks(page)).length).toBe(1); };
const show = async (page: Page, id: string) => { await page.evaluate((id) => window.A().band.show(id), id); await page.waitForTimeout(450); };
const choose = async (page: Page, name: string) => { await page.locator('.pn-pop:popover-open input').fill(name); await page.locator('.pn-pop:popover-open .nt-list button').first().click(); };
const tag = (page: Page, i = 0) => page.locator('.ms-row .tk-inst').nth(i);

at(['desktop', 'upright', 'sideways'], () => {
  test('a new track is empty, its notes ask for a sound, and one that is picked can be taken off again', async ({ aud: page, size }) => {
    await fresh(page); expect(await tracks(page)).toEqual([{ name: 'Track 1', inst: undefined, notes: 0, sounds: 0 }]); await expect(tag(page)).toHaveText('Instrument');
    await show(page, 'notes'); await page.getByRole('button', { name: 'Write some' }).click(); const c = page.locator('canvas[aria-label^="Notes of"]').first(); await expect(c).toBeVisible(); await page.waitForTimeout(300); const b = (await c.boundingBox())!; if (size === 'desktop') await page.mouse.click(b.x + 70, b.y + 60); else await page.touchscreen.tap(b.x + 55, b.y + 60); await expect.poll(async () => (await tracks(page))[0].notes).toBe(1);
    expect((await tracks(page))[0].inst).toEqual([]); expect(await heard(page), 'nothing plays the note').toBeLessThan(1e-4); await expect(tag(page)).toHaveText('Pick a sound'); await expect(page.locator('.nt-mute')).toContainText('No sound on this track yet');
    await page.locator('.nt-mute').getByRole('button').first().click(); await choose(page, 'Rubber floor'); await expect(page.locator('.nt-mute')).toHaveCount(0); expect((await tracks(page))[0]).toMatchObject({ inst: ['Rubber floor'], notes: 1 }); await expect(tag(page)).toHaveText('Rubber floor'); expect(await heard(page), 'now it does').toBeGreaterThan(0.005);
    await tag(page).click(); await page.waitForTimeout(400); await page.locator('.in-dev').getByRole('button', { name: 'More' }).click(); await page.locator('.pn-pop:popover-open').getByRole('button', { name: 'Take it off the track' }).click(); await expect.poll(async () => (await tracks(page))[0].inst).toEqual([]); expect((await tracks(page))[0].notes).toBe(1); await expect(page.locator('.au-add.is-inst')).toBeVisible();
    await undo(page); expect((await tracks(page))[0].inst).toEqual(['Rubber floor']);
  });
  test('the keyboard and the plugins offer an instrument, for the track that is picked', async ({ aud: page }) => {
    await fresh(page); await show(page, 'keys'); await expect(page.locator('.nt-none')).toContainText('Track 1 has no sound yet'); await page.locator('.nt-none button').first().click(); await choose(page, 'Suitcase glow'); await expect(page.locator('.ky-keys')).toBeVisible(); expect(await tracks(page)).toMatchObject([{ inst: ['Suitcase glow'] }]);
    await undo(page); expect((await tracks(page))[0].inst).toBeUndefined(); await show(page, 'rack'); await page.locator('.au-add.is-inst').click(); await choose(page, 'Soft poly'); expect(await tracks(page)).toMatchObject([{ inst: ['Soft poly'] }]); await expect(page.locator('.wr-n').first()).toBeVisible();
  });
  test('recordings never get an instrument, and one fills an empty track', async ({ aud: page }, info) => {
    const p = info.outputPath('hum.wav'), q = info.outputPath('more.wav'); fs.writeFileSync(p, wav(0.5, { hz: 200 })); fs.writeFileSync(q, wav(0.5, { hz: 300 })); await fresh(page); await lay(page, p); expect(await tracks(page)).toEqual([{ name: 'Track 1', inst: undefined, notes: 0, sounds: 1 }]); await expect(tag(page)).toHaveCount(0);
    await lay(page, q); expect(await tracks(page)).toHaveLength(2); await page.evaluate(() => window.A().band.newTrack()); await expect(page.locator('.ms-row .tk-inst')).toHaveCount(1); await expect(tag(page)).toHaveText('Instrument'); await page.evaluate(() => { const a = window.A(); a.pick(a.project.tracks[0].id, ''); }); await show(page, 'rack'); await expect(page.locator('.au-add.is-inst')).toHaveCount(0);
  });
});
at(['desktop'], () => {
  test('in every way of working a new track is empty, also in steps and in the clip grid', async ({ aud: page }) => {
    await fresh(page); for (const m of ['Patterns', 'Clips', 'Tracks', 'Editor', '^(?!Patterns|Clips|Tracks|Editor)']) {
      await page.locator('.wy-b').first().click(); await page.locator('.pn-pop:popover-open button').filter({ hasText: new RegExp(m) }).first().click(); await page.waitForTimeout(500); const n = (await tracks(page)).length; await page.evaluate(() => window.A().band.show('tracks')); await page.waitForTimeout(300); await page.locator('.ms-inst-b').first().click(); await page.locator('.pn-pop:popover-open').getByRole('button', { name: 'An empty track' }).click(); await expect.poll(async () => (await tracks(page)).length, { message: m }).toBe(n + 1); expect((await tracks(page)).every((k: any) => !k.inst), m).toBe(true);
    }
    await page.evaluate(() => { const a = window.A(); a.band.setCell(a.project.tracks[0].id, 'first', { id: 'c', name: 'x', notes: [], span: 4 }); }); await show(page, 'launch'); await expect(page.locator('.lp-name .tk-inst.is-new').first()).toBeVisible();
    await page.evaluate(() => { const a = window.A(); a.pick(a.project.tracks[1].id, ''); }); await page.evaluate(() => { const a = window.A(); a.band.idea('Hook', a.project.tracks[1].id); }); await expect.poll(async () => (await tracks(page))[1].inst?.length, 'an idea brings the sound it was made for').toBe(1); await expect(page.getByText(/^Hook is played by/)).toBeVisible(); expect((await tracks(page)).filter((k: any) => k.inst?.length)).toHaveLength(1);
  });
});
