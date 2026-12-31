import fs from 'node:fs';
import type { Page } from '@playwright/test';
import { enter, reach, test } from './kit';
import { cameras, live } from './cameras';
// A real recording of the page while it is pressed on: Chrome films its own tab.
const L = (page: Page, code: string) => page.evaluate(`((l)=>{${code}})(window.L())`);
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const film = async (page: Page, name: string, act: () => Promise<void>, rate: number) => {
  // Chrome hands over every picture of the page as it shows it, with its time.
  const cdp = await page.context().newCDPSession(page), got: { at: number; data: string }[] = []; cdp.on('Page.screencastFrame', (f: any) => { got.push({ at: f.metadata.timestamp, data: f.data }); void cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => undefined); });
  const from = Date.now(); await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 88, everyNthFrame: 1 }); await act(); await cdp.send('Page.stopScreencast'); const took = (Date.now() - from) / 1000; await page.screenshot({ path: `out/${name}-end.png` }); console.log('FILM', name, 'pictures', got.length, 'in', took, 'a second', (got.length / took).toFixed(1));
  // Then they run by once more at their own pace and are made into a film. Nothing is sped up.
  const p = await page.context().newPage(); await p.goto('/robots.txt'); await p.evaluate(() => { (window as any).pics = []; }); for (let i = 0; i < got.length; i += 25) await p.evaluate(async (l) => { for (const f of l) (window as any).pics.push({ at: f.at, b: await createImageBitmap(await (await fetch('data:image/jpeg;base64,' + f.data)).blob()) }); }, got.slice(i, i + 25));
  const b = Buffer.from(await p.evaluate(async (rate) => {
    const l = (window as any).pics as { at: number; b: ImageBitmap }[], c = document.createElement('canvas'), w = (c.width = l[0].b.width & ~1), h = (c.height = l[0].b.height & ~1); document.body.append(c); const g = c.getContext('2d', { alpha: false })!, type = ['video/mp4;codecs=avc1.640028', 'video/mp4;codecs=avc1.42E01F', 'video/webm'].find((t) => MediaRecorder.isTypeSupported(t))!; g.drawImage(l[0].b, 0, 0); console.log(type, w, h);
    const r = new MediaRecorder(c.captureStream(30), { mimeType: type, videoBitsPerSecond: rate }), parts: Blob[] = []; r.ondataavailable = (e) => parts.push(e.data); r.start(); const t0 = performance.now(); let i = 0; const end = l.at(-1)!.at - l[0].at + 0.4;
    await new Promise<void>((ok) => { const go = () => { const t = (performance.now() - t0) / 1000; while (i + 1 < l.length && l[i + 1].at - l[0].at <= t) i++; g.drawImage(l[i].b, 0, 0, w, h); if (t < end) setTimeout(go, 12); else ok(); }; go(); });
    await new Promise((ok) => { r.onstop = ok; r.stop(); }); const f = new FileReader(); f.readAsDataURL(new Blob(parts)); await new Promise((ok) => (f.onload = ok)); return (f.result as string).split(',')[1];
  }, rate), 'base64'); fs.writeFileSync(`out/${name}.mp4`, b); console.log('FILM', name, 'bytes', b.length, b.subarray(4, 12).toString());
};
const begin = async (page: Page) => {
  fs.mkdirSync('out', { recursive: true }); page.on('pageerror', (e) => console.log('PAGE', e.message)); await cameras(page); await page.addInitScript(reach); await page.addInitScript(`window.L=${live.toString()}`); await enter(page, 'live-studio');
  for (const k of ['camera', 'camera', 'screen']) { await L(page, `return l.${k}()`); await wait(300); }
  await L(page, 'l.edit(l.shots[2].id)'); await wait(200); await L(page, "l.put([...l.director.assets.values()].find((x) => x.live === 'camera'))"); await wait(200); await L(page, 'l.write(l.shots[2].id, (p) => ({ ...p, stage: { x: 0, y: 0, near: 0.25, sway: 0.3, pace: 0.25, shade: 0.7 } }))'); await L(page, 'l.goLive(l.shots[0].id, true); l.edit(l.shots[1].id)'); await wait(1500);
};
test.describe('desktop', () => { test.use({ size: 'desktop' }); test('film desktop', async ({ page }) => {
  test.setTimeout(240_000); await begin(page); const press = (at: ReturnType<Page['locator']>) => at.first().click(), way = (n: string) => press(page.locator('.lv-ways button').filter({ hasText: new RegExp(`^${n}$`) })), go = () => press(page.locator('.lv-go .is-main')), shot = (i: number) => press(page.locator('.lv-shot .lv-pic').nth(i));
  await press(page.locator('.lv-add button').filter({ hasText: /^Name$/ })); await wait(300); await press(page.locator('.lv-add button').filter({ hasText: /^3D title$/ })); await wait(300); await shot(1); await wait(800);
  await film(page, 'live-studio-desktop', async () => {
    await wait(700); await way('Cube'); await wait(500); await go(); await wait(2200); await shot(2); await wait(500); await way('Swap cards'); await wait(400); await go(); await wait(2400); await shot(0); await wait(400); await way('Move'); await wait(400); await go(); await wait(2400);
    await press(page.locator('.lv-title .lv-flip')); await wait(1300); const box = page.locator('.lv-title input:not([role=switch])').filter({ visible: true }), words = page.locator('.lv-title').first().locator('input, textarea').filter({ hasNot: page.locator('[aria-label^="Name of"]') }); void box; const n = await words.count(); for (let i = 0; i < n; i++) { const w = words.nth(i); if ((await w.inputValue()) === 'Your name') { await w.click(); await w.press('ControlOrMeta+a'); await w.pressSequentially('Asha, live now', { delay: 90 }); break; } } await wait(1200);
    await press(page.locator('.lv-title').nth(1).locator('.lv-flip')); await wait(2500); await press(page.locator('.lv-title').nth(1).locator('.lv-flip')); await wait(900); await shot(1); await wait(300); await way('Burn through'); await wait(300); await go(); await wait(2200);
  }, 4_500_000); 
}); });
test.describe('phone', () => { test.use({ size: 'upright', deviceScaleFactor: 2 }); test('film phone', async ({ page }) => {
  test.setTimeout(240_000); await begin(page); const key = (n: string) => page.evaluate((n) => { [...document.querySelectorAll<HTMLElement>('.ms-keys button')].find((x) => x.textContent!.trim() === n)!.click(); }, n), tap = (s: string, t?: RegExp) => page.locator(s).filter(t ? { hasText: t } : {}).first().evaluate((b: HTMLElement) => { b.scrollIntoView({ block: 'nearest' }); b.click(); });
  await key('Titles'); await wait(500); await tap('.lv-add button', /^Name$/); await wait(500); await key('Shots'); await wait(500); await L(page, 'l.edit(l.shots[1].id)'); await wait(600);
  await film(page, 'live-studio-phone', async () => {
    await wait(500); await key('Switch'); await wait(700); await tap('.lv-ways button', /^Cube$/); await wait(500); await tap('.lv-go .is-main'); await wait(2300); await key('Shots'); await wait(700); await page.locator('.lv-shot .lv-pic').nth(2).evaluate((b: HTMLElement) => b.click()); await wait(600); await key('Switch'); await wait(500); await tap('.lv-ways button', /^Move$/); await wait(300); await tap('.lv-go .is-main'); await wait(2300);
    await key('Titles'); await wait(700); await tap('.lv-title .lv-flip'); await wait(1300); const w = page.locator('.lv-title input'); for (let i = 0; i < await w.count(); i++) if ((await w.nth(i).inputValue()) === 'Your name') { await w.nth(i).fill(''); await w.nth(i).pressSequentially('Asha, live now', { delay: 90 }); break; } await wait(1500);
  }, 2_500_000); 
}); });
test.describe('stage', () => { test.use({ size: 'desktop' }); test('film stage', async ({ page }) => {
  test.setTimeout(240_000); await begin(page); await L(page, 'return l.camera()'); await wait(400); await L(page, 'l.edit(l.shots.at(-1).id)'); await wait(200); await L(page, "l.green([...l.director.assets.values()].find((a) => a.id === l.shots.at(-1).project.clips[0].asset), true)"); await wait(300);
  for (let i = 0; i < 4; i++) { await L(page, "return l.addPlace('stage')"); await wait(500); } await L(page, "l.setLive({ way: { kind: 'move', long: 2 } }); l.goLive(l.shots.at(-4).id, true); l.edit(l.shots.at(-3).id)"); await wait(5000);
  await film(page, 'live-studio-3d-stage', async () => { const go = () => page.locator('.lv-go .is-main').click(), pic = (i: number) => page.locator('.lv-shot .lv-pic').nth(i).click(), n = await page.locator('.lv-shot .lv-pic').count(); await wait(800); await go(); await wait(3000); await pic(n - 2); await wait(500); await go(); await wait(3000); await pic(n - 1); await wait(500); await go(); await wait(3000); await pic(n - 4); await wait(500); await go(); await wait(3200); }, 4_500_000);
}); });
