// Making music in the Audio Studio: which track plays what, and changing it while it plays.
import type { Page } from '@playwright/test';
import { at, expect, test } from './kit';

const begin = async (page: Page, song: string) => { await page.getByRole('button', { name: new RegExp(`^${song}`) }).click(); await expect.poll(() => page.evaluate(() => window.A().project.tracks.length)).toBeGreaterThan(2); /* These listen to the instruments themselves, also on a phone. */ await page.evaluate(() => { window.A().player.slow = false; }); };
const name = (page: Page, i: number) => page.evaluate((i) => window.A().project.tracks[i].inst?.[0]?.own?.from, i);
const play = async (page: Page) => { await page.getByRole('button', { name: 'Play', exact: true }).first().click(); await expect.poll(() => page.evaluate(() => window.A().playing)).toBe(true); };
/** What comes out of one track for a while: how loud, and how many decibels of it lie low, in the middle, high and very high. Voices that drift against each other change these by a decibel or two, another sound by far more. */
const listen = (page: Page, i: number, long = 900) => page.evaluate(async ([i, long]) => {
  const a = window.A(), f = a.player.rig.strips.get(a.project.tracks[i].id).tap.f as AnalyserNode, d = new Float32Array(f.frequencyBinCount), hz = f.context.sampleRate / f.fftSize, edge = [180, 700, 2500, 20000], sum = [0, 0, 0, 0]; let gap = 0, longest = 0, was = performance.now(); const end = was + long, wave = new Float32Array(f.fftSize);
  while (performance.now() < end) { await new Promise((r) => setTimeout(r, 25)); f.getFloatFrequencyData(d); for (let q = 1; q < d.length; q++) { const k = edge.findIndex((e) => q * hz < e); if (k >= 0) sum[k] += 10 ** (Math.max(-120, d[q]) / 10); } f.getFloatTimeDomainData(wave); const now = performance.now(); if (wave.some((x) => Math.abs(x) > 1e-4)) gap = 0; else gap += now - was; was = now; longest = Math.max(longest, gap); }
  const all = sum.reduce((x, y) => x + y, 0); return { all, shape: sum.map((x) => Math.max(-22, 10 * Math.log10(x / (all || 1) + 1e-9))), gap: longest };
}, [i, long] as const);
const far = (a: { shape: number[] }, b: { shape: number[] }) => Math.max(...a.shape.map((x, i) => Math.abs(x - b.shape[i])));
const show = async (page: Page, what: string) => { const b = page.locator('.ms-keys').getByRole('button', { name: what, exact: true }); if (await b.count() && await b.getAttribute('class').then((c) => !c?.includes('is-on'))) await b.click(); };

at(['desktop', 'upright'], () => {
  for (const pattern of [false, true]) test(`another preset is heard at once while ${pattern ? 'a pattern' : 'the song'} plays, and undo brings the first one back`, async ({ aud: page, size }) => {
    await begin(page, 'House'); // One chord on every beat, so that what is heard does not hang on where in the song it is.
    await page.evaluate(() => { const a = window.A(), same = (n: any) => ({ ...n, notes: Array.from({ length: n.span * 3 }, (_, i) => ({ id: `s${i}`, p: [60, 64, 67][i % 3], t: Math.floor(i / 3), d: 0.9, v: 0.8 })) }); a.edit((l: any[]) => l.map((k, i) => (i !== 1 ? k : { ...k, clips: k.clips.map((c: any) => same(c)), cells: Object.fromEntries(Object.entries(k.cells).map(([id, c]: any) => [id, same(c)])) }))); });
    await page.locator('.tk-inst').nth(1).click(); await play(page); if (pattern) await page.evaluate(() => { const a = window.A(); a.band.player.launch([{ track: a.project.tracks[1].id, scene: a.project.scenes[0].id }]); });
    await page.waitForTimeout(700); const one = await listen(page, 1); expect(one.all).toBeGreaterThan(1e-7); const n = await page.evaluate(() => window.A().project.tracks.length);
    // From the list on the instrument.
    await page.locator('.in-dev .in-now').first().click(); await page.locator('.pn-pop:popover-open .au-find input').fill('Church'); await page.locator('.pn-pop:popover-open .nt-list button').first().click(); await page.waitForTimeout(120); const two = await listen(page, 1); expect(await name(page, 1)).not.toBe('Soft poly'); expect(two.all).toBeGreaterThan(1e-8); expect(far(one, two)).toBeGreaterThan(3.5); expect(two.gap).toBeLessThan(260);
    expect(await page.evaluate(() => window.A().project.tracks.length)).toBe(n); await page.keyboard.press('Escape');
    // From the browser: the track that is picked gets it.
    await show(page, 'Browser'); if (size !== 'desktop') { await page.locator('.is-open .pn-phonebar .pn-pop-b, .is-open .pn-phonebar button').filter({ hasText: /Sound library|Instruments/ }).first().click(); await page.locator('.pn-pop:popover-open button').filter({ hasText: 'Instruments' }).click(); }
    await expect(page.locator('.lb-goes [aria-pressed=true]')).toHaveText('Chords'); await page.locator('.lb-item').filter({ hasText: 'Rubber floor' }).locator('.lb-name, button').nth(1).click(); await expect.poll(() => name(page, 1)).toBe('Rubber floor'); await page.waitForTimeout(120); const three = await listen(page, 1); expect(far(two, three)).toBeGreaterThan(3.5); expect(three.gap).toBeLessThan(400); expect(await page.evaluate(() => window.A().project.tracks.length)).toBe(n); await expect(page.locator('.tk-inst').nth(1)).toHaveText('Rubber floor');
    await page.getByRole('button', { name: /^Undo/ }).first().click(); await page.getByRole('button', { name: /^Undo/ }).first().click(); await expect.poll(() => name(page, 1)).toBe('Soft poly'); await page.waitForTimeout(900); const four = await listen(page, 1); expect(far(one, four)).toBeLessThan(Math.min(far(two, four), far(three, four)));
  });
  test('nothing picked shows no instrument, and a track opens its own', async ({ aud: page, size }) => {
    await begin(page, 'Lo-fi'); await page.evaluate(() => window.A().pick('', '')); await show(page, 'Plugins'); await expect(page.locator('.pk button').first()).toBeVisible(); await expect(page.locator('.wr')).toHaveCount(0);
    const l = await page.evaluate(() => window.A().project.tracks.map((k: any) => [k.name, k.inst[0].own.from])); for (const [i, [track, inst]] of l.entries()) { await page.locator('.tk-inst').nth(i).click(); await expect(page.locator('.tk-inst').nth(i)).toHaveText(inst); await expect(page.locator('.in-dev .in-now').first()).toHaveText(inst); await expect(page.locator('button.au-aim, .au-aim button').first()).toContainText(track); }
    expect(await page.getByRole('button', { name: 'Nodes', exact: true }).count()).toBe(0); void size;
  });
  test('a part is changed in its bar, switched off, taken out and put back', async ({ aud: page }) => {
    await begin(page, 'House'); await page.locator('.tk-inst').nth(1).click(); const node = (id: string) => page.locator(`.wr-n[data-node=${id}]`), inst = () => page.evaluate(() => window.A().project.tracks[1].inst[0]); await node('f1').click(); const bar = page.locator('.wr-dock[aria-label^="Filter 1"]'); await expect(bar).toBeVisible(); const was = (await inst()).p.f1_res;
    await bar.getByRole('slider', { name: 'Resonance' }).press('ArrowUp'); expect((await inst()).p.f1_res).toBeGreaterThan(was); await bar.getByRole('button', { name: 'Turn it off' }).click(); await expect(node('f1')).toContainText('Off'); expect((await inst()).own.off).toEqual(['f1']); await bar.getByRole('button', { name: 'Turn it on' }).click(); await expect(node('f1')).not.toContainText('Off');
    await bar.getByRole('button', { name: 'Take it out' }).click(); await expect(node('f1')).toHaveCount(0); await page.locator('.wr-add').click(); await page.locator('.pn-pop:popover-open button').filter({ hasText: 'Filter 1' }).click(); await expect(node('f1')).toBeVisible(); await page.getByRole('button', { name: 'Done with this part' }).click();
    // A movement is laid by pressing the part and then the knob.
    await page.locator('.wr-add').click(); await page.locator('.pn-pop:popover-open button').filter({ hasText: 'Swing 2' }).click(); await page.getByRole('button', { name: 'Move a knob' }).click(); await node('f1').click(); await page.locator('.wr-dock .is-goal').filter({ hasText: 'Resonance' }).click(); expect((await inst()).own.mods.some((m: any) => m.from === 'l2' && m.to === 'f1_res')).toBe(true);
  });
});
