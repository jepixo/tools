import { rmSync } from 'node:fs';
import { chromium, type Page } from '@playwright/test';
import { enter, expect, give, reach, second, seek, SIZES, test, type Size } from './kit';
import { cameraFile, filmFile, roomLeft } from './films';

/* Films of five and eight hours, plain and with everything on top of them. The one of eight hours weighs as much as one from a camera: 17 GB.
   A project with such a file only fits into a browser that may use the disk, so each test gets one of its own, and leaves nothing behind. */
test.use({ trace: 'off' }); test.describe.configure({ timeout: 900_000 });
const H = 3600, GB = 2 ** 30;
type Film = { name: string; seconds: number; path: string };
const with_ = (which: '5 hours' | '8 hours', size: Size, body: (page: Page, f: Film) => Promise<void>) => async ({ browser, baseURL, channel }: { browser: import('@playwright/test').Browser; baseURL?: string; channel?: string }, info: import('@playwright/test').TestInfo) => {
  const eight = which === '8 hours', seconds = (eight ? 8 : 5) * H; test.skip(eight && roomLeft() < 60 * GB, 'Not enough room on the disk');
  const path = eight ? await cameraFile(browser, '8-hours', { seconds, weight: 640_000 }) : await filmFile(browser, '5-hours', { seconds }); test.skip(!path, 'This browser cannot write H.264');
  const dir = info.outputPath('profile'), own = await chromium.launchPersistentContext(dir, { baseURL, channel, viewport: SIZES[size], hasTouch: size !== 'desktop', isMobile: size !== 'desktop' });
  try { const page = own.pages()[0]; await page.addInitScript(reach); await enter(page, 'video-studio'); await give(page, path!); await body(page, { name: which, seconds, path: path! }); } finally { await own.close(); rmSync(dir, { recursive: true, force: true, maxRetries: 5 }); }
};
const lands = async (page: Page, t: number) => { await seek(page, t); await expect.poll(() => second(page), { message: `second ${t}`, timeout: 20_000 }).toBe(Math.floor(t)); };
const saved = (page: Page) => expect.poll(() => page.evaluate(() => new Promise((ok) => { const r = indexedDB.open('jpxo-projects'); r.onsuccess = () => { const d = r.result, q = d.transaction('list').objectStore('list').getAll(); q.onsuccess = () => { ok(q.result.at(-1)?.length ?? 0); d.close(); }; }; r.onerror = () => ok(-1); })), { timeout: 240_000, intervals: [1000] });

/* ---------- Everything at once ---------- */
/** Where the film that lies on top is, at a second of its own file. */
const across = (own: number) => { const k = (own / 600) % 2; return -0.2 + 0.4 * (k < 1 ? k : 2 - k); };
/** Rows of the picture from the top: the film's own number, texts, a disc cut out of green with small films beside it, and a second copy of the film that wanders. */
const pile = (page: Page, seconds: number) => page.evaluate(async ({ seconds }) => {
  const s = window.S(), c = document.createElement('canvas'); c.width = 320; c.height = 320; const g = c.getContext('2d')!; g.fillStyle = '#00ff00'; g.fillRect(0, 0, 320, 320); g.fillStyle = '#ffffff'; g.beginPath(); g.arc(160, 160, 80, 0, 7); g.fill();
  const film = s.project.clips[0], had = s.assets.length; await s.take([new File([await new Promise<Blob>((r) => c.toBlob((b) => r(b!)))], 'green.png', { type: 'image/png' })], false); const until = Date.now() + 9000; while (window.S().assets.length === had && Date.now() < until) await new Promise((r) => setTimeout(r, 50));
  const disc = window.S().assets.at(-1), base = { ...film, muted: true }, over = (id: string, x: object) => ({ ...base, id, ...x }), way = (a: number, b: number) => Array.from({ length: Math.floor((b - a) / 600) + 1 }, (_, i) => ({ t: a + i * 600, v: ((a / 600 + i) % 2 ? 0.2 : -0.2) }));
  const box = { 'w.x': 0, 'w.y': 0.4, 'w.w': 2, 'w.h': 0.5, 'w.soft': 0 };
  const main = { ...film, id: 'main',
    comp: [{ id: 'c1', v: { ...box }, window: 'box', fx: 'invert', from: ['in'] }, { id: 'c2', v: { ...box }, window: 'box', fx: 'blur', from: ['in'] }, { id: 'c3', v: { ...box, 'gain.y': 0.7 }, window: 'box', from: ['c2'] }, { id: 'c4', v: {}, kind: 'merge', how: 'mean', from: ['c1', 'c3'] }, { id: 'c5', v: { ...box, 'f.glow.size': 0.3 }, window: 'box', fx: 'glow', from: ['c4'], out: true }],
    nodes: [{ id: 'g1', v: {}, from: ['in'] }, { id: 'g2', v: { ...box, sat: 1.4, 'lift.b': 0.05 }, window: 'box', from: ['g1'] }, { id: 'g3', v: { ...box, sat: 0.4 }, window: 'box', from: ['g1'] }, { id: 'g4', v: {}, kind: 'merge', how: 'layers', from: ['g2', 'g3'], out: true }],
    nums: [{ id: 'm1', num: 'wave', v: { 'u.wave.rate': 0.2, 'u.wave.low': 0.5, 'u.wave.high': 0.9 }, home: 'nodes' }], drives: { 'n:g3:sat': 'm1' }, keys: { 'n:g1:gain.y': Array.from({ length: Math.floor(seconds / 900) + 1 }, (_, i) => ({ t: i * 900, v: i % 2 ? 0.7 : 1, how: 'smooth' })) } };
  const big = { scale: 0.3, y: 0.3 }, clips = [main, over('far', { ...big, over: 0, from: 3600, to: seconds, keys: { x: way(3600, seconds) } }), over('near', { ...big, over: seconds - 3600, from: 0, to: 3600, keys: { x: way(0, 3600) } }),
    { ...over('disc', { asset: disc.id, over: 0, from: 0, to: seconds, scale: 0.2, x: -0.35, y: -0.02 }), comp: [{ id: 'k1', v: {}, fx: 'green', from: ['in'], out: true }] },
    ...['screen', 'multiply', 'overlay', 'difference', 'lighter'].map((mix, i) => over(`mix${i}`, { mix, over: (seconds / 5) * i, from: 100 * i, to: 100 * i + seconds / 5, scale: 0.18, x: 0.35, y: -0.02, opacity: 0.8, comp: [{ id: 'q', v: {}, fx: ['swirl', 'kaleido', 'bulge', 'tiles', 'mirror'][i], from: ['in'], out: true }], keys: { rotation: [{ t: 100 * i, v: -20 }, { t: 100 * i + seconds / 5, v: 20 }] } }))];
  // A text every minute for half a minute, in all the ways they can come in.
  const texts = Array.from({ length: seconds / 60 }, (_, i) => ({ id: `t${i}`, text: `Minute ${i}`, start: i * 60, duration: 30, x: 0, y: -0.18, size: 40, rotation: 0, font: 'Lexend', color: '#ffffff', box: '#ff00ff', outline: '', align: 'center', motion: ['none', 'fade', 'pop', 'rise', 'type'][i % 5], keys: { x: [{ t: 0, v: -0.1 }, { t: 30, v: 0.1 }] } }));
  const now = window.S(); now.setProject({ ...now.project, clips, texts, whole: { id: 'whole', comp: [{ id: 'w1', v: { ...box, 'f.glow.size': 0.15 }, window: 'box', fx: 'glow', from: ['in'], out: true }] } });
}, { seconds });
type Sight = { main: number; over: number; disc: number[]; around: number[]; under: number[]; text: number };
/** Reads the pile out of a picture. */
const sight = `(c, x) => { const g = c.getContext('2d'), at = (x, y) => [...g.getImageData(Math.round(x * (c.width - 1)), Math.round(y * (c.height - 1)), 1, 1).data].slice(0, 3), num = (x0, y0, w, h) => Array.from({ length: 16 }, (_, i) => (at(x0 + ((i + 0.5) / 16) * w, y0 + 0.12 * h)[1] > 110 ? 1 << i : 0)).reduce((a, b) => a + b, 0);
  const row = g.getImageData(0, Math.round(c.height * 0.32), c.width, 1).data; let text = 0; for (let i = 0; i < row.length; i += 4) if (row[i] > 180 && row[i + 1] < 90 && row[i + 2] > 180) text++; const shape = 0.2 * c.height / c.width;
  return { main: num(0, 0, 1, 1), over: num(0.5 + x - 0.15, 0.65, 0.3, 0.3), disc: at(0.15, 0.48), around: at(0.15 - shape * 0.46, 0.48 - 0.092), under: at(0.02, 0.48 - 0.092), text: text / c.width }; }`;
const own = (t: number, seconds: number) => (t < seconds - H ? t + H : t - (seconds - H));
const right = (v: Sight, t: number, seconds: number, slack = 0) => {
  const near = (a: number, b: number) => Math.abs(a - b) <= slack; const bad: string[] = [];
  if (!near(v.main, Math.floor(t))) bad.push(`film ${v.main}`); if (!near(v.over, Math.floor(own(t, seconds)))) bad.push(`on top ${v.over}, not ${Math.floor(own(t, seconds))}`); if (Math.min(...v.disc) < 200) bad.push(`disc ${v.disc}`);
  if (v.around.some((x, i) => Math.abs(x - v.under[i]) > 40)) bad.push(`green left: ${v.around} on ${v.under}`); const k = t % 60; if (k > 3 && k < 29 && v.text < 0.02) bad.push('no text'); if (k > 31 && v.text > 0) bad.push('text too long'); return bad.join('; ');
};
const seen = async (page: Page, t: number, seconds: number) => page.evaluate(`(${sight})(window.S().engine.picture, ${across(own(t, seconds))})`) as Promise<Sight>;

for (const which of ['5 hours', '8 hours'] as const) {
  test(`${which}: jump anywhere, play, cut, save and open again @stress`, with_(which, 'desktop', async (page, { seconds }) => {
    await page.getByRole('button', { name: 'Fit the whole video' }).click(); await expect.poll(() => page.evaluate(() => { const c = document.querySelector('.ms-ruler')!.getBoundingClientRect(), pane = document.querySelector('.ms-time-line')!.getBoundingClientRect(); return c.width / pane.width; }), { message: 'the whole film fits' }).toBeLessThan(1.6); await expect(page.locator('.ms-time').first()).toContainText(`/ ${seconds / 3600}:00:0`);
    const t0 = Date.now(); expect(await page.evaluate(() => window.S().total)).toBeCloseTo(seconds, 0); for (const t of [seconds - 9.5, 1.5, seconds / 2 + 0.5, seconds - 3600.5, 899.5]) await lands(page, t); console.log(`${which}: five jumps in ${Date.now() - t0} ms`);
    await seek(page, seconds - 1000.5); await page.evaluate(() => window.S().engine.play()); await page.waitForTimeout(4000); const [t, shows] = await page.evaluate(() => [window.S().engine.clock.t, window.second()]); expect(t).toBeGreaterThan(seconds - 998); expect(Math.abs(shows - t)).toBeLessThan(1.6); await page.evaluate(() => window.S().engine.pause());
    await seek(page, 100); await page.evaluate(() => window.S().split()); await seek(page, seconds - 100); await page.evaluate(() => window.S().split()); await expect.poll(() => page.evaluate(() => window.S().project.clips.length)).toBe(3);
    await page.evaluate(() => { const s = window.S(); s.setProject({ ...s.project, clips: s.project.clips.filter((_: unknown, i: number) => i !== 1) }); }); await expect.poll(() => page.evaluate(() => window.S().total)).toBeCloseTo(200, 0);
    const after = async () => { await seek(page, 150.5); await expect.poll(() => second(page), { timeout: 20_000 }).toBe(seconds - 50); await lands(page, 50.5); }; await after();
    const t1 = Date.now(); await saved(page).toBeCloseTo(200, 0); console.log(`${which}: saved after ${Date.now() - t1} ms`); await page.reload(); await expect.poll(() => page.evaluate(() => window.S()?.project.clips.length), { timeout: 60_000 }).toBe(2); await after();
  }));
  test(`${which}: with films, texts, keys and graphs on top @stress`, with_(which, 'desktop', async (page, { seconds }) => {
    await pile(page, seconds); await expect.poll(() => page.evaluate(() => window.S().project.texts.length)).toBe(seconds / 60);
    const spots = [10.5, seconds - 45.5, seconds / 2 + 20.5, 7215.5, seconds - H + 100.5, 5000.5, seconds - 9.5, 45.5], look = async () => { for (const t of spots) { await seek(page, t); await expect.poll(async () => right(await seen(page, t, seconds), t, seconds), { message: `at ${t}`, timeout: 30_000 }).toBe(''); } };
    const t0 = Date.now(); await look(); console.log(`${which}: ${spots.length} jumps through the pile in ${Date.now() - t0} ms`);
    await seek(page, seconds / 2 + 5); await page.evaluate(() => window.S().engine.play()); await page.waitForTimeout(2500); const views: string[] = []; for (let i = 0; i < 8; i++) { await page.waitForTimeout(500); const t = await page.evaluate(() => window.S().engine.clock.t); views.push(right(await seen(page, t, seconds), t, seconds, 1)); } const end = await page.evaluate(() => window.S().engine.clock.t); await page.evaluate(() => window.S().engine.pause()); console.log(`${which}: played ${(end - seconds / 2 - 5).toFixed(1)} s`, views.filter(Boolean)); expect(views.filter(Boolean).length).toBeLessThan(3);
    for (const from of [seconds / 2 + 20, seconds - 40]) {
      const x = await page.evaluate(async ({ from, sight, spots }) => {
        const t0 = performance.now(), blob: Blob = await window.S().engine.film({ what: 'video', ext: 'webm', short: 360, fps: 10, bits: 3e6, from, to: from + 6 }), took = performance.now() - t0, b = await new OfflineAudioContext(1, 1, 48000).decodeAudioData(await blob.arrayBuffer()), d = b.getChannelData(0), peak = (a: number, z: number) => { let m = 0; for (let i = Math.round(a * 48000); i < z * 48000; i++) m = Math.max(m, Math.abs(d[i])); return m; };
        const v = document.createElement('video'); v.muted = true; v.src = URL.createObjectURL(blob); await new Promise((r) => { v.onloadeddata = r; }); const c = document.createElement('canvas'); c.width = v.videoWidth; c.height = v.videoHeight; const views = [];
        for (const [t, x] of spots) { v.currentTime = t; await new Promise((r) => { v.onseeked = r; }); c.getContext('2d')!.drawImage(v, 0, 0); views.push(eval(sight)(c, x)); }
        return { took, long: b.duration, views, beeps: [1, 2, 3, 4, 5].map((s) => [peak(s + 0.01, s + 0.09), peak(s + 0.2, s + 0.9)]) };
      }, { from, sight, spots: [0.5, 2.5, 5.5].map((t) => [t, across(own(from + t, seconds))]) }) as { took: number; long: number; views: Sight[]; beeps: number[][] };
      console.log(`${which}: six seconds exported in ${x.took.toFixed(0)} ms`); expect([0.5, 2.5, 5.5].map((t, i) => right(x.views[i], from + t, seconds))).toEqual(['', '', '']); expect(x.beeps.every(([a, b]) => a > 0.1 && b < a / 2), JSON.stringify(x.beeps)).toBe(true); expect(x.long).toBeCloseTo(6, 0);
    }
    await saved(page).toBeCloseTo(seconds, 0); await page.reload(); await expect.poll(() => page.evaluate(() => window.S()?.project.clips.length), { timeout: 60_000 }).toBe(9); await look();
  }));
}
for (const size of ['upright', 'sideways'] as const) test(`5 hours: the same pile on a phone, ${size} @stress`, with_('5 hours', size, async (page, { seconds }) => {
  await pile(page, seconds); for (const t of [10.5, seconds - 45.5, seconds / 2 + 20.5, seconds - 9.5]) { await seek(page, t); await expect.poll(async () => right(await seen(page, t, seconds), t, seconds), { message: `at ${t}`, timeout: 30_000 }).toBe(''); }
}));
test('5 hours at double speed end in the right place, with sound @stress', with_('5 hours', 'desktop', async (page, { seconds }) => {
  await page.evaluate(() => { const s = window.S(); s.setProject({ ...s.project, clips: s.project.clips.map((c: object) => ({ ...c, speed: 2 })) }); }); await expect.poll(() => page.evaluate(() => window.S().total)).toBeCloseTo(seconds / 2, 0);
  await seek(page, seconds / 2 - 20.25); await expect.poll(() => second(page), { timeout: 20_000 }).toBe(seconds - 41);
  const beeps = await page.evaluate(async (from) => { const blob: Blob = await window.S().engine.film({ what: 'sound', ext: 'wav', short: 180, fps: 10, bits: 3e5, depth: 16, from, to: from + 4 }), d = (await new OfflineAudioContext(1, 1, 48000).decodeAudioData(await blob.arrayBuffer())).getChannelData(0); return Array.from({ length: 7 }, (_, i) => { let m = 0; for (let k = (i * 0.5 + 0.005) * 48000; k < (i * 0.5 + 0.05) * 48000; k++) m = Math.max(m, Math.abs(d[Math.round(k)])); return m; }); }, seconds / 2 - 20);
  expect(beeps.every((x) => x > 0.1), beeps.join()).toBe(true);
}));
