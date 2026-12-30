import fs from 'node:fs';
import type { Page } from '@playwright/test';
import { enter, reach, test } from './kit';
import { cameras, live } from './cameras';
// A real recording of the page while it is pressed on: the browser films its own tab.
test.use({ launchOptions: { args: ['--auto-accept-this-tab-capture', '--use-fake-ui-for-media-stream', '--autoplay-policy=no-user-gesture-required'] } });
const L = (page: Page, code: string) => page.evaluate(`((l)=>{${code}})(window.L())`);
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const film = async (page: Page, name: string, act: () => Promise<void>, rate: number) => {
  await page.mouse.click(700, 5);
  console.log('FILM', await page.evaluate(async (rate) => {
    const s: MediaStream = await MediaDevices.prototype.getDisplayMedia.call(navigator.mediaDevices, { video: { frameRate: 30 }, audio: false, preferCurrentTab: true } as any), type = ['video/mp4;codecs=avc1.640028', 'video/mp4;codecs=avc1.42E01F', 'video/mp4'].find((t) => MediaRecorder.isTypeSupported(t)) ?? '', r = new MediaRecorder(s, { mimeType: type, videoBitsPerSecond: rate }), parts: Blob[] = [];
    r.ondataavailable = (e) => parts.push(e.data); r.start(); (window as any).filmed = () => new Promise<string>((ok) => { r.onstop = () => { const f = new FileReader(); f.onload = () => ok((f.result as string).split(',')[1]); f.readAsDataURL(new Blob(parts)); }; r.stop(); }); return [type, JSON.stringify(s.getVideoTracks()[0].getSettings())].join(' ');
  }, rate));
  const from = Date.now(); await act(); const b = Buffer.from(await page.evaluate(() => (window as any).filmed()) as string, 'base64'); fs.writeFileSync(`out/${name}.mp4`, b); console.log('FILM', name, b.length, (Date.now() - from) / 1000);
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
    await wait(700); await way('Cube'); await wait(500); await go(); await wait(2200); await shot(2); await wait(500); await way('Swap').catch(() => undefined); await wait(400); await go(); await wait(2400); await shot(0); await wait(400); await way('Move'); await wait(400); await go(); await wait(2400);
    await press(page.locator('.lv-title .lv-flip')); await wait(1300); const box = page.locator('.lv-title input:not([role=switch])').filter({ visible: true }), words = page.locator('.lv-title').first().locator('input, textarea').filter({ hasNot: page.locator('[aria-label^="Name of"]') }); void box; const n = await words.count(); for (let i = 0; i < n; i++) { const w = words.nth(i); if ((await w.inputValue()) === 'Your name') { await w.click(); await w.press('ControlOrMeta+a'); await w.pressSequentially('Asha, live now', { delay: 90 }); break; } } await wait(1200);
    await press(page.locator('.lv-title').nth(1).locator('.lv-flip')); await wait(2500); await press(page.locator('.lv-title').nth(1).locator('.lv-flip')); await wait(900); await shot(1); await wait(300); await way('Burn through'); await wait(300); await go(); await wait(2200);
  }, 4_500_000); await page.screenshot({ path: 'out/film-end.png' });
}); });
test.describe('phone', () => { test.use({ size: 'upright' }); test('film phone', async ({ page }) => {
  test.setTimeout(240_000); await begin(page); const key = (n: string) => page.evaluate((n) => { [...document.querySelectorAll<HTMLElement>('.ms-keys button')].find((x) => x.textContent!.trim() === n)!.click(); }, n), tap = (s: string, t?: RegExp) => page.locator(s).filter(t ? { hasText: t } : {}).first().evaluate((b: HTMLElement) => { b.scrollIntoView({ block: 'nearest' }); b.click(); });
  await key('Titles'); await wait(500); await tap('.lv-add button', /^Name$/); await wait(500); await key('Shots'); await wait(500); await L(page, 'l.edit(l.shots[1].id)'); await wait(600);
  await film(page, 'live-studio-phone', async () => {
    await wait(500); await key('Switch'); await wait(700); await tap('.lv-ways button', /^Cube$/); await wait(500); await tap('.lv-go .is-main'); await wait(2300); await key('Shots'); await wait(700); await page.locator('.lv-shot .lv-pic').nth(2).evaluate((b: HTMLElement) => b.click()); await wait(600); await key('Switch'); await wait(500); await tap('.lv-ways button', /^Move$/); await wait(300); await tap('.lv-go .is-main'); await wait(2300);
    await key('Titles'); await wait(700); await tap('.lv-title .lv-flip'); await wait(1300); const w = page.locator('.lv-title input'); for (let i = 0; i < await w.count(); i++) if ((await w.nth(i).inputValue()) === 'Your name') { await w.nth(i).fill(''); await w.nth(i).pressSequentially('Asha, live now', { delay: 90 }); break; } await wait(1500);
  }, 2_500_000); await page.screenshot({ path: 'out/film-phone-end.png' });
}); });
