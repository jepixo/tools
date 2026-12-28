// Making music in the Audio Studio: which track plays what, and changing it while it plays.
import type { Page } from '@playwright/test';
import { at, expect, test } from './kit';

const begin = async (page: Page, song: string) => { await page.getByRole('button', { name: new RegExp(`^${song}`) }).click(); await expect.poll(() => page.evaluate(() => window.A().project.tracks.length)).toBeGreaterThan(2); };
const name = (page: Page, i: number) => page.evaluate((i) => window.A().project.tracks[i].inst?.[0]?.own?.from, i);
const play = async (page: Page) => { await page.getByRole('button', { name: 'Play', exact: true }).first().click(); await expect.poll(() => page.evaluate(() => window.A().playing)).toBe(true); };
/** What comes out of one track for a while: how loud, and how much of it at each height. */
const listen = (page: Page, i: number, long = 700) => page.evaluate(async ([i, long]) => {
  const a = window.A(), f = a.player.rig.strips.get(a.project.tracks[i].id).tap.f as AnalyserNode, d = new Float32Array(f.frequencyBinCount), sum = new Array(24).fill(0); let gap = 0, longest = 0, was = performance.now(); const end = was + long, wave = new Float32Array(f.fftSize);
  while (performance.now() < end) { await new Promise((r) => setTimeout(r, 25)); f.getFloatFrequencyData(d); for (let k = 0; k < 24; k++) { const lo = Math.floor(2 * 1.27 ** k), hi = Math.min(d.length, Math.ceil(2 * 1.27 ** (k + 1))); for (let q = lo; q < hi; q++) sum[k] += 10 ** (Math.max(-120, d[q]) / 10); } f.getFloatTimeDomainData(wave); const now = performance.now(); if (wave.some((x) => Math.abs(x) > 1e-4)) gap = 0; else gap += now - was; was = now; longest = Math.max(longest, gap); }
  const all = sum.reduce((x, y) => x + y, 0); return { all, shape: sum.map((x) => x / (all || 1)), gap: longest };
}, [i, long] as const);
const far = (a: { shape: number[] }, b: { shape: number[] }) => a.shape.reduce((s, x, i) => s + Math.abs(x - b.shape[i]), 0);
const show = async (page: Page, what: string) => { const b = page.locator('.ms-keys').getByRole('button', { name: what, exact: true }); if (await b.count() && await b.getAttribute('class').then((c) => !c?.includes('is-on'))) await b.click(); };

at(['desktop', 'upright'], () => {
  for (const pattern of [false, true]) test(`another preset is heard at once while ${pattern ? 'a pattern' : 'the song'} plays, and undo brings the first one back`, async ({ aud: page, size }) => {
    await begin(page, 'House'); await page.locator('.tk-inst').nth(1).click(); await play(page); if (pattern) await page.evaluate(() => { const a = window.A(); a.band.player.launch([{ track: a.project.tracks[1].id, scene: a.project.scenes[0].id }]); });
    await page.waitForTimeout(700); const one = await listen(page, 1); expect(one.all).toBeGreaterThan(1e-7); const n = await page.evaluate(() => window.A().project.tracks.length);
    // From the list on the instrument.
    await page.locator('.in-dev .in-now').first().click(); await page.locator('.pn-pop:popover-open .au-find input').fill('Church'); await page.locator('.pn-pop:popover-open .nt-list button').first().click(); await page.waitForTimeout(120); const two = await listen(page, 1); expect(await name(page, 1)).not.toBe('Soft poly'); expect(two.all).toBeGreaterThan(1e-8); expect(far(one, two)).toBeGreaterThan(0.12); expect(two.gap).toBeLessThan(260);
    expect(await page.evaluate(() => window.A().project.tracks.length)).toBe(n); await page.keyboard.press('Escape');
    // From the browser: the track that is picked gets it.
    await show(page, 'Browser'); if (size !== 'desktop') { await page.locator('.is-open .pn-phonebar .pn-pop-b, .is-open .pn-phonebar button').filter({ hasText: /Sound library|Instruments/ }).first().click(); await page.locator('.pn-pop:popover-open button').filter({ hasText: 'Instruments' }).click(); }
    await expect(page.locator('.lb-goes [aria-pressed=true]')).toHaveText('Chords'); await page.locator('.lb-item').filter({ hasText: 'Rubber floor' }).locator('.lb-name, button').nth(1).click(); await expect.poll(() => name(page, 1)).toBe('Rubber floor'); await page.waitForTimeout(120); const three = await listen(page, 1); expect(far(two, three)).toBeGreaterThan(0.12); expect(three.gap).toBeLessThan(400); expect(await page.evaluate(() => window.A().project.tracks.length)).toBe(n); await expect(page.locator('.tk-inst').nth(1)).toHaveText('Rubber floor');
    await page.getByRole('button', { name: /^Undo/ }).first().click(); await page.getByRole('button', { name: /^Undo/ }).first().click(); await expect.poll(() => name(page, 1)).toBe('Soft poly'); await page.waitForTimeout(900); expect(far(one, await listen(page, 1, 1500))).toBeLessThan(far(one, two));
  });
  test('nothing picked shows no instrument, and a track opens its own', async ({ aud: page, size }) => {
    await begin(page, 'Lo-fi'); await page.evaluate(() => window.A().pick('', '')); await show(page, 'Plugins'); await expect(page.locator('.pk button').first()).toBeVisible(); await expect(page.locator('.wr')).toHaveCount(0);
    const l = await page.evaluate(() => window.A().project.tracks.map((k: any) => [k.name, k.inst[0].own.from])); for (const [i, [track, inst]] of l.entries()) { await page.locator('.tk-inst').nth(i).click(); await expect(page.locator('.tk-inst').nth(i)).toHaveText(inst); await expect(page.locator('.in-dev .in-now').first()).toHaveText(inst); await expect(page.locator('button.au-aim, .au-aim button').first()).toContainText(track); }
    expect(await page.getByRole('button', { name: 'Nodes', exact: true }).count()).toBe(0); void size;
  });
  test('a part is changed in its bar, switched off, taken out and put back', async ({ aud: page }) => {
    await begin(page, 'House'); await page.locator('.tk-inst').nth(1).click(); const node = (id: string) => page.locator(`.wr-n[data-node=${id}]`), inst = () => page.evaluate(() => window.A().project.tracks[1].inst[0]); await node('f1').click(); const bar = page.locator('.wr-dock[aria-label^="Filter 1"]'); await expect(bar).toBeVisible(); const was = (await inst()).p.f1_res;
    await bar.getByRole('slider', { name: 'Resonance' }).press('ArrowUp'); expect((await inst()).p.f1_res).toBeGreaterThan(was); await bar.getByRole('button', { name: 'Turn it off' }).click(); await expect(node('f1')).toContainText('Off'); expect((await inst()).own.off).toEqual(['f1']); await bar.getByRole('button', { name: 'Turn it on' }).click(); await expect(node('f1')).not.toContainText('Off');
    await bar.getByRole('button', { name: 'Take it out' }).click(); await expect(node('f1')).toHaveCount(0); await page.locator('.wr-add').click(); await page.locator('.pn-pop:popover-open button').filter({ hasText: 'Filter 1' }).click(); await expect(node('f1')).toBeVisible();
    // A movement is laid by pressing the part and then the knob.
    await page.locator('.wr-add').click(); await page.locator('.pn-pop:popover-open button').filter({ hasText: 'Swing 2' }).click(); await page.getByRole('button', { name: 'Move a knob' }).click(); await node('f1').click(); await page.locator('.wr-dock .is-goal').filter({ hasText: 'Resonance' }).click(); expect((await inst()).own.mods.some((m: any) => m.from === 'l2' && m.to === 'f1_res')).toBe(true);
  });
});
