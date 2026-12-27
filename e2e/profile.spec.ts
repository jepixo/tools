import fs from 'node:fs'; import { body, open, test } from './kit'; import { clip, DETAIL } from './clips';
/* Scratch: where the time of an export goes, by size of the picture and by function. */
fs.mkdirSync('shots', { recursive: true }); const put = (s: string) => fs.appendFileSync('shots/profile.txt', s + '\n');
if (process.env.LOOK) test.describe.configure({ mode: 'serial' });
if (process.env.LOOK) test('machine', async ({ page }) => { await page.goto('/'); put(await page.evaluate(() => { const g = document.createElement('canvas').getContext('webgl2')!, x = g?.getExtension('WEBGL_debug_renderer_info'); return `${navigator.hardwareConcurrency} cores, ${g && x ? g.getParameter(x.UNMASKED_RENDERER_WEBGL) : 'no webgl'}`; })); });
if (process.env.LOOK) for (const [w, h] of [[320, 180], [1280, 720]]) for (const slug of ['mute-video', 'black-and-white-video', 'glitch-video', 'video-glow-and-light-leaks']) test(`${w} ${slug}`, async ({ page, browser }) => {
  test.setTimeout(150_000); const f = await clip(browser, `p-${w}`, { seconds: 2, w, h, fps: 10, draw: DETAIL });
  await open(page, slug); await page.locator('.dropzone input[type=file]').first().setInputFiles(f); await page.locator('.vid-stage canvas').first().waitFor(); await page.waitForTimeout(1500); const c = await page.context().newCDPSession(page); await c.send('Profiler.enable'); await c.send('Profiler.start'); const t = Date.now();
  await body(page).getByRole('button', { name: 'Export', exact: true }).click(); await page.locator('.dl-link').first().waitFor({ timeout: 120_000 }); const ms = Date.now() - t, { profile } = await c.send('Profiler.stop') as any; await c.detach();
  const self = new Map<string, number>(), by = new Map(profile.nodes.map((n: any) => [n.id, n])); profile.samples.forEach((id: number, i: number) => { const n: any = by.get(id), k = `${n.callFrame.functionName || '(anonymous)'}@${n.callFrame.url.split('/').pop()}:${n.callFrame.columnNumber}`; self.set(k, (self.get(k) ?? 0) + profile.timeDeltas[i] / 1000); });
  put(`${w}x${h} ${slug}: ${(ms / 20).toFixed(0)} ms a picture | ` + [...self].sort((a, b) => b[1] - a[1]).slice(0, 7).map(([k, v]) => `${k} ${(v / 20).toFixed(1)}`).join(', '));
});
