import { chromium, test } from '@playwright/test';
import path from 'node:path';
/** Says every few seconds where the page is, and what the chip complains about. */
const base = ['--disable-gpu-watchdog', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-unsafe-webgpu', '--use-webgpu-adapter=swiftshader', '--enable-logging=stderr'];
const ways: Record<string, string[]> = { asis: [...base, '--enable-features=Vulkan'], novulkan: base, vkangle: [...base, '--enable-features=Vulkan', '--use-vulkan=swiftshader', '--use-angle=swiftshader'], inproc: [...base, '--in-process-gpu'] };
for (const [which, args] of Object.entries(ways)) test(`why ${which}`, async () => {
  const browser = await chromium.launch({ channel: 'chrome', args });
  test.setTimeout(200_000); const c = await browser.newContext({ viewport: { width: 390, height: 780 }, deviceScaleFactor: 1 }), page = await c.newPage(), t0 = Date.now(), say = (x: string) => console.log(which, ((Date.now() - t0) / 1000).toFixed(0), x.replace(/\n/g, ' | ').slice(0, 700)); page.on('pageerror', (e) => say('PAGE ' + e.message + ' ' + e.stack)); page.on('console', (m) => { if (!/ReadPixels/.test(m.text())) say(`${m.type()} "${m.text()}" ${JSON.stringify(m.location())}`); });
  await page.addInitScript(() => {
    const own = console.error.bind(console); console.error = (...a: unknown[]) => own('E ' + a.map((x) => (x instanceof Error ? x.stack : typeof x === 'object' ? `${(x as any)?.constructor?.name} ${(x as any)?.message}` : String(x))).join(' '));
    if (!('GPUAdapter' in window)) { console.error('no GPUAdapter'); return; } const ask = GPUAdapter.prototype.requestDevice; GPUAdapter.prototype.requestDevice = async function (this: GPUAdapter, x?: GPUDeviceDescriptor) { const d = await ask.call(this, x); console.log('device', d.limits.maxBufferSize, d.limits.maxStorageBuffersPerShaderStage); void d.lost.then((i) => console.error('LOST', i.reason, i.message)); d.addEventListener('uncapturederror', (e) => console.error('GPU', (e as GPUUncapturedErrorEvent).error.message)); return d; };
  });
  await page.goto(`file://${path.resolve(`checks/page/tap.html`)}?limits=128,256`);
  for (let i = 0; i < 24; i++) { const s = await Promise.race([page.evaluate(() => { const t = (window as any).tapPage; return `busy ${t.busy} ${t.where} ${t.said ?? ''} ${document.getElementById('slow')?.textContent} ${document.getElementById('about')?.textContent}`; }), new Promise<string>((r) => setTimeout(() => r('no answer'), 9000))]).catch((e) => String(e)); say(s); if (s.startsWith('busy false') || /Stopped/.test(s)) break; await page.waitForTimeout(6000); }
  await browser.close();
});
