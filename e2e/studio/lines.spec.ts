import type { Page } from '@playwright/test';
import { save } from './files';
import { ALL, at, enter, expect, give, seek, still, test, undo } from './kit';
/* Timelines inside the timeline: made, opened, left, taken apart, and never different from what they hold. */

const S = <T,>(page: Page, fn: (s: any) => T) => page.evaluate(`(${fn.toString()})(window.S())`) as Promise<T>;
const pixel = (page: Page, x: number, y: number) => page.evaluate(([x, y]) => window.seen(x, y), [x, y]);
const red = async (page: Page, x = 0.5, y = 0.5) => { await expect.poll(async () => { const p = await pixel(page, x, y); return p[0] > 180 && p[1] < 70; }).toBe(true); };
/** Turns what is picked into a timeline and gives its id. */
const fold = async (page: Page) => { await S(page, (s) => s.fold('sel')); await expect.poll(() => S(page, (s) => s.root.lines?.length ?? 0)).toBeGreaterThan(0); return S(page, (s) => s.root.lines.at(-1).id as string); };

at(ALL, () => {
  test('a strip becomes a timeline, looks the same, opens, and goes back', async ({ vid: page, size }) => {
    await still(page); await red(page); const id = await fold(page); await seek(page, 1); await red(page);
    expect(await S(page, (s) => [s.project.clips.length, !!s.byId.get(s.project.clips[0].asset).line])).toEqual([1, true]);
    if (size === 'desktop') await page.locator('.ms-item.is-clip').first().dblclick({ position: { x: 40, y: 14 } });
    else { await S(page, (s) => s.select({ kind: 'clip', id: s.project.clips[0].id })); await page.locator('.ms-keys button:visible').filter({ hasText: /^Open$/ }).click(); }
    await expect.poll(() => S(page, (s) => s.trail.length)).toBe(1); await red(page);
    expect(await S(page, (s) => !s.byId.get(s.project.clips[0].asset).line)).toBe(true);
    await page.locator(size === 'desktop' ? '.pn-crumb' : 'button[aria-label^="Back to"]').first().click(); await expect.poll(() => S(page, (s) => s.trail.length)).toBe(0); await red(page);
    expect(await S(page, (s) => s.root.lines[0].id)).toBe(id);
  });
  test('what changes inside shows outside, and undo goes to where it happened', async ({ vid: page }) => {
    await still(page); const id = await fold(page); await S(page, (s) => s.openLine(s.root.lines[0].id)); await page.waitForTimeout(300);
    await S(page, (s) => { s.onClip(s.project.clips[0].id, { x: 0.5 }); }); await page.waitForTimeout(300); await S(page, (s) => s.closeLine()); await page.waitForTimeout(300);
    await seek(page, 1); await expect.poll(async () => (await pixel(page, 0.1, 0.5))[0]).toBeLessThan(60); await red(page, 0.9);
    await undo(page); await expect.poll(() => S(page, (s) => s.trail.at(-1)?.id)).toBe(id); expect(await S(page, (s) => s.project.clips[0].x ?? 0)).toBe(0); await seek(page, 1); await red(page, 0.1);
  });
  test('a new timeline starts from the library', async ({ vid: page, size }) => {
    await still(page); if (size !== 'desktop') { const k = page.locator('.ms-keys button:visible').filter({ hasText: /^(Media|Library)$/ }).first(); await S(page, (s) => s.select(null)); if (await k.count()) await k.click(); else await S(page, (s) => s.show('media')); }
    await page.locator('.is-tile:visible').filter({ hasText: 'New timeline' }).first().click(); await expect.poll(() => S(page, (s) => [s.trail.length, s.project.clips.length])).toEqual([1, 0]);
  });
});

test.describe('the rules', () => {
  test('timelines in timelines, and never in themselves', async ({ vid: page }) => {
    await still(page); await fold(page); await S(page, (s) => s.select({ kind: 'clip', id: s.project.clips[0].id })); await page.waitForTimeout(200); await S(page, (s) => s.fold('sel')); await expect.poll(() => S(page, (s) => s.root.lines.length)).toBe(2);
    await seek(page, 1); await red(page); const [inner, outer] = await S(page, (s) => { const top = s.root.clips[0].asset; return [s.root.lines.find((l: any) => l.id !== top).id, top]; });
    await page.evaluate((id) => window.S().openLine(id), inner); await expect.poll(() => S(page, (s) => s.trail.at(-1)?.id)).toBe(inner);
    const offered = await S(page, (s) => s.assets.filter((a: any) => a.line && !a.hidden).map((a: any) => a.id)); expect(offered).not.toContain(inner); expect(offered).not.toContain(outer);
  });
  test('taken apart, everything is back in its place', async ({ vid: page }) => {
    await still(page); await S(page, (s) => { s.onClip(s.project.clips[0].id, { x: 0.25 }); }); await page.waitForTimeout(200); await fold(page); await S(page, (s) => s.unfold(s.project.clips[0].id)); await page.waitForTimeout(300);
    expect(await S(page, (s) => [s.project.clips.length, !!s.byId.get(s.project.clips[0].asset).line, s.project.clips[0].x])).toEqual([1, false, 0.25]);
  });
  test('a timeline in use is not deleted, a free one is', async ({ vid: page }) => {
    await still(page); const id = await fold(page); await page.evaluate((id) => window.S().dropLine(id), id); await page.waitForTimeout(200); expect(await S(page, (s) => s.root.lines.length)).toBe(1);
    await S(page, (s) => s.copyLine(s.root.lines[0].id)); await expect.poll(() => S(page, (s) => s.root.lines.length)).toBe(2); const free = await S(page, (s) => s.root.lines.find((l: any) => l.id !== s.root.clips[0].asset).id);
    await page.evaluate((id) => window.S().dropLine(id), free); await expect.poll(() => S(page, (s) => s.root.lines?.length)).toBe(1); await undo(page); await expect.poll(() => S(page, (s) => s.root.lines.length)).toBe(2);
  });
  test('it gets small pictures for the library and its strip', async ({ vid: page }) => {
    await still(page); await fold(page); await expect.poll(() => S(page, (s) => { const a = s.byId.get(s.project.clips[0].asset); return [!!a.thumb, (a.strip?.count ?? 0) > 1]; }), { timeout: 20_000 }).toEqual([true, true]);
  });
  test('a film shows the same second in and out, also cut and at double speed', async ({ vid: page, film }) => {
    await give(page, await film('short', { seconds: 12 })); await S(page, (s) => s.select({ kind: 'clip', id: s.project.clips[0].id })); await fold(page);
    await seek(page, 5.5); await expect.poll(() => page.evaluate(() => window.second())).toBe(5); await seek(page, 9.5); await expect.poll(() => page.evaluate(() => window.second())).toBe(9);
    await S(page, (s) => { s.onClip(s.project.clips[0].id, { from: 2, to: 10, speed: 2 }); }); await page.waitForTimeout(300); await seek(page, 1.25); await expect.poll(() => page.evaluate(() => window.second())).toBe(4);
    await S(page, (s) => s.engine.play()); await page.waitForTimeout(900); await S(page, (s) => s.engine.pause()); const [t, sec] = await page.evaluate(() => [window.S().engine.clock.t, window.second()]); expect(Math.abs(sec - (2 + t * 2))).toBeLessThan(1.6);
  });
  test('it is still there after a reload, and in the exported film', async ({ vid: page, film }) => {
    test.setTimeout(120_000); await give(page, await film('short', { seconds: 12 })); await S(page, (s) => s.select({ kind: 'clip', id: s.project.clips[0].id })); await fold(page); await page.waitForTimeout(2500);
    await enter(page, 'video-studio'); await page.reload(); await enter(page, 'video-studio'); await expect.poll(() => S(page, (s) => s?.root.lines?.length)).toBe(1); await seek(page, 7.5); await expect.poll(() => page.evaluate(() => window.second())).toBe(7);
    const [size, sound, shown] = await page.evaluate(async () => {
      const b: Blob = await window.S().engine.film({ what: 'video', ext: 'webm', short: 180, fps: 10, bits: 8e5, from: 4, to: 6 }), d = (await new OfflineAudioContext(1, 48000, 48000).decodeAudioData(await b.arrayBuffer())).getChannelData(0); let top = 0; for (const v of d) top = Math.max(top, Math.abs(v));
      const v = document.createElement('video'); v.muted = true; v.src = URL.createObjectURL(b); await new Promise((r) => { v.onloadeddata = r; }); v.currentTime = 0.5; await new Promise((r) => { v.onseeked = r; }); const c = document.createElement('canvas'); c.width = 320; c.height = 180; const g = c.getContext('2d')!; g.drawImage(v, 0, 0, 320, 180); let n = 0; for (let i = 0; i < 16; i++) if (g.getImageData(i * 20 + 10, 21, 1, 1).data[1] > 128) n |= 1 << i; return [b.size, top, n];
    }); expect(size).toBeGreaterThan(1000); expect(sound).toBeGreaterThan(0.02); expect(shown).toBe(4);
  });
  test('the audio studio hears it', async ({ vid: page, film }) => {
    test.setTimeout(120_000); await give(page, await film('short', { seconds: 12 })); await S(page, (s) => s.select({ kind: 'clip', id: s.project.clips[0].id })); await fold(page); await page.waitForTimeout(2500);
    const f = await save(page);
    await enter(page, 'audio-studio'); await page.reload(); await enter(page, 'audio-studio'); await page.locator('.ms input[type=file][multiple]').first().setInputFiles({ name: f.name, mimeType: '', buffer: f.b });
    await expect.poll(() => page.evaluate(() => window.A()?.project.tracks.flatMap((t: any) => t.clips).length ?? 0), { timeout: 30_000 }).toBeGreaterThan(0);
  });
  test('it feeds a node of another strip', async ({ vid: page }) => {
    await still(page, '#e01010'); const id = await fold(page); await still(page, '#1010e0');
    await page.evaluate((line) => { const s = window.S(), c = s.project.clips.at(-1); s.onClip(c.id, { nodes: [{ id: 's', v: {}, kind: 'source', asset: line }, { id: 'm', v: {}, kind: 'merge', how: 'over', from: ['in', 's'], out: true }] }); s.engine.seek(6); }, id); await page.waitForTimeout(500);
    const t = await S(page, (s) => s.project.clips[0].to - s.project.clips[0].from + 1); await seek(page, t); await red(page);
  });
  test('the marked part of the timeline becomes one, with all that is in it', async ({ vid: page }) => {
    await still(page); await still(page, '#10c010'); const all = await S(page, (s) => s.engine.total); await S(page, (s) => { s.setRange({ a: 2, b: s.engine.total - 2 }); }); await page.waitForTimeout(200); await S(page, (s) => s.fold('range')); await page.waitForTimeout(500);
    expect(await S(page, (s) => [s.project.clips.length, s.root.lines[0].project.clips.length])).toEqual([3, 2]); expect(await S(page, (s) => s.engine.total)).toBeCloseTo(all, 2); await seek(page, all / 2 + 0.5); await red(page); await seek(page, all / 2 - 0.5); await expect.poll(async () => (await pixel(page, 0.5, 0.5))[1]).toBeGreaterThan(160);
  });
  test('a new name shows everywhere', async ({ vid: page }) => {
    await still(page); await fold(page); await page.locator('.ms-asset-name').first().fill('Intro'); await page.keyboard.press('Enter'); await expect.poll(() => S(page, (s) => [s.root.lines[0].name, s.byId.get(s.project.clips[0].asset).name])).toEqual(['Intro', 'Intro']); await page.locator('.ms-item.is-clip').first().dblclick({ position: { x: 40, y: 14 } }); await expect(page.locator('.pn-crumb')).toContainText('Intro');
  });
  test('fourteen deep, wide, and undone all the way @stress', async ({ vid: page }) => {
    test.setTimeout(240_000); await still(page);
    for (let i = 0; i < 14; i++) { await S(page, (s) => s.select({ kind: 'clip', id: s.project.clips[0].id })); await page.waitForTimeout(150); await S(page, (s) => s.fold('sel')); await expect.poll(() => S(page, (s) => s.root.lines.length)).toBe(i + 1); }
    await seek(page, 1); await red(page); await page.evaluate(() => { const s = window.S(), a = s.byId.get(s.project.clips[0].asset); for (let i = 0; i < 6; i++) s.place([a], 0, true); }); await page.waitForTimeout(800); await seek(page, 2); await red(page);
    const slow = await page.evaluate(async () => { const e = window.S().engine; const t = performance.now(); for (let i = 0; i < 20; i++) e.draw(); return (performance.now() - t) / 20; }); expect(slow).toBeLessThan(250);
    for (let i = 0; i < 60 && (await S(page, (s) => s.root.lines?.length ?? 0)); i++) await undo(page); expect(await S(page, (s) => [s.root.lines?.length ?? 0, s.project.clips.length])).toEqual([0, 1]); await seek(page, 1); await red(page);
  });
});
