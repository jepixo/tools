import { body, drop, expect, open, run, save, test, warn } from './kit';
import { feed, heard, slide } from './media-read';
import { wav } from './fixtures';

const ready = (page: import('@playwright/test').Page) => expect(body(page).locator('button.btn').last()).toBeEnabled({ timeout: 20_000 });
const made = async (page: import('@playwright/test').Page, name: string | RegExp) => { await run(page, name); const f = await save(page); const h = heard(f.bytes); expect(h.honest).toBe(true); return { ...h, name: f.name }; };

test.describe('trim', () => {
  test('whole, then a part with fades', async ({ page }) => {
    await open(page, 'trim-audio'); await drop(page, 'tone.wav'); let h = await made(page, /trim/i); expect(h.name).toBe('tone-trimmed.wav'); expect(h.seconds).toBeCloseTo(2, 1); expect(h.hz(0.2, 1.8)).toBeCloseTo(440, -1);
    await slide(page, 'end', 1.5); await slide(page, 'start', 0.5); await slide(page, 'fade in', 0.5); await slide(page, 'fade out', 0.3);
    h = await made(page, /trim/i); await expect.poll(async () => (h = await made(page, /trim/i)).seconds).toBeCloseTo(1, 1); expect(h.peak(0, 0.03)).toBeLessThan(0.1); expect(h.peak(0.97, 1)).toBeLessThan(0.1); expect(h.peak(0.55, 0.65)).toBeGreaterThan(0.45);
  });
  test('a hundredth of a second', async ({ page }) => { await open(page, 'trim-audio'); await drop(page, 'blip.wav'); const h = await made(page, /trim/i); expect(h.seconds).toBeCloseTo(0.01, 2); expect(h.peak()).toBeGreaterThan(0.2); });
  test('fades longer than the sound', async ({ page }) => { await open(page, 'trim-audio'); await drop(page, 'short.wav'); await slide(page, 'fade in', 5); await slide(page, 'fade out', 5); expect((await made(page, /trim/i)).seconds).toBeCloseTo(0.5, 1); });
});

test.describe('merge', () => {
  const both = (page: import('@playwright/test').Page) => expect(body(page).locator('button.btn').first()).toBeEnabled();
  test('no crossfade: end to end', async ({ page }) => { await open(page, 'merge-audio'); await drop(page, 'tone.wav', 'short.wav'); await both(page); await slide(page, 'crossfade', 0); const h = await made(page, /merge/i); expect(h.seconds).toBeCloseTo(2.5, 1); expect(h.hz(0.5, 1.5)).toBeCloseTo(440, -1); expect(h.hz(2.1, 2.4)).toBeCloseTo(880, -1.3); });
  test('one second of crossfade', async ({ page }) => { await open(page, 'merge-audio'); await feed(page, { name: 'a.wav', bytes: wav(3) }, { name: 'b.wav', bytes: wav(3, { hz: 880 }) }); await both(page); const h = await made(page, /merge/i); expect(h.seconds).toBeCloseTo(5, 1); expect(h.peak(4.8, 5)).toBeGreaterThan(0.4); });
  test('a crossfade longer than the sounds leaves no silence', async ({ page }) => { await open(page, 'merge-audio'); await feed(page, { name: 'a.wav', bytes: wav(0.5) }, { name: 'b.wav', bytes: wav(4, { hz: 880 }) }, { name: 'c.wav', bytes: wav(1) }); await both(page); await slide(page, 'crossfade', 5); const h = await made(page, /merge/i); for (let t = 0; t < h.seconds - 0.05; t += 0.1) expect(h.peak(t, Math.min(h.seconds, t + 0.1)), `at ${t.toFixed(1)} of ${h.seconds}`).toBeGreaterThan(0.2); });
  test('mono with stereo of another rate', async ({ page }) => { await open(page, 'merge-audio'); await drop(page, 'tone.wav', 'stereo.wav'); await both(page); await slide(page, 'crossfade', 0); const h = await made(page, /merge/i); expect(h.channels).toBe(2); expect(h.seconds).toBeCloseTo(3, 1); expect(h.hz(2.1, 2.9)).toBeCloseTo(440, -1); });
  test('says which one is broken', async ({ page }) => { await open(page, 'merge-audio'); await drop(page, 'tone.wav', 'broken.wav'); await expect(warn(page)).toContainText('broken.wav'); });
});

test.describe('effects', () => {
  const none = async (page: import('@playwright/test').Page) => { await page.locator('.pick').first().click(); await page.getByRole('option', { name: /^none/i }).click(); };
  test('speed raises the pitch and shortens', async ({ page }) => { await open(page, 'audio-effects'); await drop(page, 'tone.wav'); await ready(page); await none(page); await slide(page, 'speed', 2); const h = await made(page, /render|export/i); expect(h.name).toBe('tone-fx.wav'); expect(h.seconds).toBeLessThan(1.2); expect(h.hz(0.2, 0.8)).toBeCloseTo(880, -1.3); });
  test('normalise', async ({ page }) => { await open(page, 'audio-effects'); await feed(page, { name: 'q.wav', bytes: wav(1, { level: 0.1 }) }); await ready(page); await none(page); await page.getByLabel(/normali/i).check(); expect((await made(page, /render|export/i)).peak()).toBeCloseTo(0.96, 1); });
  test('reverse', async ({ page }) => { await open(page, 'audio-effects'); const a = wav(2, { hz: 440 }), b = wav(2, { hz: 880 }); b.copy(a, 44 + 88200, 44 + 88200); await feed(page, { name: 'r.wav', bytes: a }); await ready(page); await none(page); await page.getByLabel(/reverse/i).check(); const h = await made(page, /render|export/i); expect(h.hz(0.3, 0.8)).toBeCloseTo(880, -1.3); });
  test('a cathedral fades out instead of being cut off', async ({ page }) => { await open(page, 'audio-effects'); await feed(page, { name: 'r.wav', bytes: wav(1, { level: 0.9 }) }); await ready(page); await page.locator('.pick').first().click(); await page.getByRole('option', { name: /cathedral/i }).click(); const h = await made(page, /render|export/i); expect(h.peak(h.seconds - 0.02)).toBeLessThan(0.02); });
  test('an echo dies away instead of being cut off', async ({ page }) => { await open(page, 'audio-effects'); await feed(page, { name: 'r.wav', bytes: wav(1, { level: 0.9 }) }); await ready(page); await none(page); await slide(page, 'echo', 0.8); const h = await made(page, /render|export/i); expect(h.peak(1.05, 1.7)).toBeGreaterThan(0.1); expect(h.peak(h.seconds - 0.02)).toBeLessThan(0.02); });
  test('silence stays silence', async ({ page }) => { await open(page, 'audio-effects'); await feed(page, { name: 'n.wav', bytes: wav(1, { level: 0 }) }); await ready(page); await page.getByLabel(/normali/i).check(); expect((await made(page, /render|export/i)).peak()).toBeLessThan(0.01); });
});

test.describe('voices', () => {
  for (const [button, id] of [['Chipmunk', 'chipmunk'], ['Deep', 'deep'], ['Robot', 'robot'], ['Walkie-Talkie', 'radio'], ['Megaphone', 'megaphone'], ['Cathedral', 'cathedral'], ['Stadium', 'stadium'], ['Underwater', 'underwater']]) test(button, async ({ page }) => {
    await open(page, 'voice-changer'); await drop(page, 'tone.wav'); await ready(page); await body(page).locator('.tool-card', { hasText: button }).first().click(); const h = await made(page, /apply/i); expect(h.name).toBe(`tone-${id}.wav`); expect(h.peak()).toBeGreaterThan(0.05);
  });
  test('says so when there is no microphone to use', async ({ page }) => { await open(page, 'voice-changer'); await page.evaluate(() => { navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException('no', 'NotAllowedError')); }); await page.getByRole('button', { name: /microphone/i }).click(); await expect(warn(page)).toBeVisible(); });
});

test.describe('convert', () => {
  test('to stereo WAV, and down to mono', async ({ page }) => { await open(page, 'convert-audio'); await drop(page, 'stereo.wav'); let h = await made(page, /convert/i); expect([h.name, h.channels]).toEqual(['stereo.wav', 2]); expect(h.peak()).toBeCloseTo(0.96, 1); await page.getByLabel(/mono/i).check(); await expect.poll(async () => (h = await made(page, /convert/i)).channels).toBe(1); });
  test('six channels keep the voice in the middle one', async ({ page }) => {
    // Sound only in the third channel, where films keep speech.
    const six = wav(1, { channels: 6 }); for (let i = 0; i < 44100; i++) for (const c of [0, 1, 3, 4, 5]) six.writeInt16LE(0, 44 + (i * 6 + c) * 2);
    await open(page, 'convert-audio'); await feed(page, { name: 'film.wav', bytes: six }); expect((await made(page, /convert/i)).peak()).toBeGreaterThan(0.1);
  });
  for (const slug of ['trim-audio', 'audio-effects', 'voice-changer', 'convert-audio']) for (const bad of ['broken.wav', 'empty.wav']) test(`${slug} says so for ${bad}`, async ({ page }) => { await open(page, slug); await drop(page, bad); if (slug === 'convert-audio') await run(page); await expect(warn(page)).toContainText(bad); });
});

test.describe('stress @stress', () => {
  for (const [slug, name] of [['trim-audio', /trim/i], ['audio-effects', /render|export/i], ['voice-changer', /apply/i], ['convert-audio', /convert/i]] as const) test(`ten minutes through ${slug}`, async ({ page }) => { await open(page, slug); await drop(page, 'long.wav'); await expect(body(page).getByRole('button', { name }).first()).toBeEnabled({ timeout: 60_000 }); await run(page, name); await expect(page.locator('.dl-link')).toBeVisible({ timeout: 240_000 }); const h = heard((await save(page)).bytes); expect(h.honest).toBe(true); expect(h.seconds).toBeGreaterThan(390); });
  test('forty sounds in one', async ({ page }) => { await open(page, 'merge-audio'); await feed(page, ...Array.from({ length: 40 }, (_, i) => ({ name: `s${i}.wav`, bytes: wav(2, { hz: 200 + i * 20 }) }))); await expect(body(page).locator('button.btn').first()).toBeEnabled({ timeout: 60_000 }); const h = await made(page, /merge/i); expect(h.seconds).toBeCloseTo(41, 0); });
});
