import { statSync } from 'node:fs';
import { chromium } from '@playwright/test';
import { enter, expect, give, reach, second, seek, test } from './kit';

/* Films as people bring them: long ones, and very large ones. Nothing is recorded for the report, that alone would take minutes. */
test.use({ trace: 'off' });
const lands = async (page: Parameters<typeof second>[0], t: number) => { await seek(page, t); await expect.poll(() => second(page), { message: `second ${t}`, timeout: 20_000 }).toBe(Math.floor(t)); };
/** Exports a stretch and says how long the file is, how loud each half second of it is, and the second its first picture shows. */
const stretch = (page: Parameters<typeof second>[0], from: number, to: number) => page.evaluate(async ({ from, to }) => {
  const blob: Blob = await window.S().engine.film({ what: 'video', ext: 'webm', short: 360, fps: 10, bits: 1e6, from, to }), ctx = new OfflineAudioContext(1, 48000, 48000), b = await ctx.decodeAudioData(await blob.arrayBuffer()), d = b.getChannelData(0);
  const loud = Array.from({ length: Math.round(b.duration * 2) }, (_, i) => Math.max(...d.subarray(i * 24000, (i + 1) * 24000).filter((_, k) => k % 7 === 0)));
  const v = document.createElement('video'); v.muted = true; v.src = URL.createObjectURL(blob); await new Promise((r) => { v.onloadeddata = r; }); v.currentTime = 0.05; await new Promise((r) => { v.onseeked = r; });
  const c = document.createElement('canvas'); c.width = v.videoWidth; c.height = v.videoHeight; const g = c.getContext('2d')!; g.drawImage(v, 0, 0);
  const shows = Array.from({ length: 16 }, (_, i) => (g.getImageData(((i + 0.5) / 16) * c.width, c.height * 0.12, 1, 1).data[1] > 128 ? 1 << i : 0)).reduce((a, b) => a + b, 0); return { long: b.duration, loud, shows };
}, { from, to });

test('a short film shows the right second wherever one goes', async ({ vid: page, film }) => {
  await give(page, await film('short', { seconds: 12 })); for (const t of [0.5, 7.5, 3.5, 11.5]) await lands(page, t);
});
const LONG: [string, number, number[]][] = [['20 minutes', 1200, [1, 1190.5, 601.5, 899.5, 901.5]], ['3 hours', 10800, [10790.5, 5.5, 5400.5, 7201.5]]];
for (const [name, seconds, spots] of LONG) test(`${name}: seek, play, cut, save and open again @stress`, async ({ vid: page, film }) => {
  test.setTimeout(600_000); const path = await film(name.replace(' ', '-'), { seconds }); await give(page, path);
  expect(await page.evaluate(() => window.S().total)).toBeCloseTo(seconds, 0); for (const t of spots) await lands(page, t);
  await seek(page, spots[1] > 100 ? 1000.5 : 9000.5); await page.evaluate(() => window.S().engine.play()); await page.waitForTimeout(4000);
  const [t, shows] = await page.evaluate(() => [window.S().engine.clock.t, window.second()]); expect(Math.abs(shows - t)).toBeLessThan(1.6); await page.evaluate(() => window.S().engine.pause());
  // Cut out the middle: what follows moves up.
  await seek(page, 100); await page.evaluate(() => window.S().split()); await seek(page, seconds - 100); await page.evaluate(() => window.S().split());
  await expect.poll(() => page.evaluate(() => window.S().project.clips.length)).toBe(3); await page.evaluate(() => { const s = window.S(); s.setProject({ ...s.project, clips: s.project.clips.filter((_: unknown, i: number) => i !== 1) }); });
  await expect.poll(() => page.evaluate(() => window.S().total)).toBeCloseTo(200, 0); const after = async () => { await seek(page, 150.5); await expect.poll(() => second(page), { timeout: 20_000 }).toBe(seconds - 50); await lands(page, 50.5); }; await after();
  await page.waitForTimeout(2500); await page.reload(); await page.waitForTimeout(1500); await expect.poll(() => page.evaluate(() => window.S().project.clips.length), { timeout: 30_000 }).toBe(2); await after();
});
for (const [name, seconds] of LONG) test(`${name}: export of six seconds near the end has its picture and its sound @stress`, async ({ vid: page, film }) => {
  test.setTimeout(600_000); await give(page, await film(name.replace(' ', '-'), { seconds })); await page.waitForTimeout(1000);
  const x = await stretch(page, seconds - 20, seconds - 14); expect(x.long).toBeCloseTo(6, 0); expect(x.shows).toBe(seconds - 20); expect(x.loud.slice(0, 11).filter((_, i) => i % 2 === 0).every((v) => v > 0.05), x.loud.map((v) => v.toFixed(2)).join()).toBe(true);
});
test('20 minutes: the whole film exported, with every beep where it belongs @stress', async ({ vid: page, film }) => {
  test.setTimeout(900_000); await give(page, await film('20-minutes', { seconds: 1200 })); await page.waitForTimeout(1000);
  const x = await page.evaluate(async () => {
    const t0 = performance.now(), blob: Blob = await window.S().engine.film({ what: 'video', ext: 'webm', short: 180, fps: 10, bits: 3e5 }), took = (performance.now() - t0) / 1000, v = document.createElement('video'); v.muted = true; v.src = URL.createObjectURL(blob); await new Promise((r) => { v.onloadeddata = r; });
    const c = document.createElement('canvas'); c.width = v.videoWidth; c.height = v.videoHeight; const g = c.getContext('2d')!, shows: number[] = [];
    for (const t of [299.5, 300.5, 899.5, 1199.5]) { v.currentTime = t; await new Promise((r) => { v.onseeked = r; }); g.drawImage(v, 0, 0); shows.push(Array.from({ length: 16 }, (_, i) => (g.getImageData(((i + 0.5) / 16) * c.width, c.height * 0.12, 1, 1).data[1] > 128 ? 1 << i : 0)).reduce((a, b) => a + b, 0)); }
    const b = await new OfflineAudioContext(1, 1, 48000).decodeAudioData(await blob.arrayBuffer()), d = b.getChannelData(0), late: number[] = [], peak = (a: number, z: number) => { let m = 0; for (let i = Math.round(a * 48000); i < z * 48000; i++) m = Math.max(m, Math.abs(d[i])); return m; };
    for (let s = 1; s < 1199; s++) if (peak(s + 0.01, s + 0.09) < 0.2 || peak(s + 0.15, s + 0.95) > 0.12) late.push(s);
    return { took, long: v.duration, shows, late };
  });
  console.log(`exported in ${x.took.toFixed(0)} s`); expect(x.long).toBeCloseTo(1200, 0); expect(x.shows).toEqual([299, 300, 899, 1199]); expect(x.late).toEqual([]);
});
// Two gigabytes only fit into a browser that may use the disk, which a private window may not.
test('3 hours: the sound of the whole film as WAV @stress', async ({ film, baseURL, channel }, info) => {
  test.setTimeout(900_000); const own = await chromium.launchPersistentContext(info.outputPath('profile'), { baseURL, channel }), page = own.pages()[0]; await page.addInitScript(reach); await enter(page, 'video-studio'); await give(page, await film('3-hours', { seconds: 10800 })); await page.waitForTimeout(1000);
  const x = await page.evaluate(async () => {
    const t0 = performance.now(), blob: Blob = await window.S().engine.film({ what: 'sound', ext: 'wav', short: 180, fps: 10, bits: 3e5, depth: 16 }), took = (performance.now() - t0) / 1000, late: number[] = [];
    for (let s = 1; s < 10799; s += s % 300 > 297 || s % 300 < 3 ? 1 : 37) { const d = new Int16Array(await blob.slice(44 + s * 192000, 44 + (s + 1) * 192000).arrayBuffer()), peak = (a: number, z: number) => { let m = 0; for (let i = Math.round(a * 48000) * 2; i < z * 96000; i++) m = Math.max(m, Math.abs(d[i])); return m / 32768; }; if (peak(0.01, 0.09) < 0.2 || peak(0.15, 0.95) > 0.12) late.push(s); }
    return { took, size: blob.size, late };
  });
  await own.close(); console.log(`mixed in ${x.took.toFixed(0)} s`); expect(x.size).toBe(44 + 10800 * 192000); expect(x.late).toEqual([]);
});
test('a file of 800 MB @stress', async ({ vid: page, film }) => {
  test.setTimeout(900_000); const path = await film('heavy', { seconds: 60, w: 1920, h: 1080, fps: 30, heavy: 240, loop: 10 }); expect(statSync(path).size).toBeGreaterThan(7e8);
  await give(page, path); await seek(page, 35.5); await expect.poll(() => second(page), { timeout: 20_000 }).toBe(5); await seek(page, 2.5); await expect.poll(() => second(page), { timeout: 20_000 }).toBe(2);
  const x = await stretch(page, 30, 36); expect(x.long).toBeCloseTo(6, 0); expect(x.shows).toBe(0); expect(Math.max(...x.loud), x.loud.map((v) => v.toFixed(2)).join()).toBeGreaterThan(0.05);
});
