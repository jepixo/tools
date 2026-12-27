import { type Page } from '@playwright/test';
import { expect, seek, test } from './kit';
/** A picture with every colour, light and dark, edges, fine lines, a green wall and a hole. */
const scene = async (page: Page) => {
  await page.evaluate(async () => {
    const c = document.createElement('canvas'); c.width = 320; c.height = 180; const g = c.getContext('2d')!, h = g.createLinearGradient(0, 0, 320, 0); for (let i = 0; i <= 12; i++) h.addColorStop(i / 12, `hsl(${i * 30} 75% 50%)`); g.fillStyle = h; g.fillRect(0, 0, 320, 120);
    const v = g.createLinearGradient(0, 0, 0, 120); v.addColorStop(0, '#fff'); v.addColorStop(0.5, '#fff0'); v.addColorStop(0.5, '#0000'); v.addColorStop(1, '#000'); g.fillStyle = v; g.fillRect(0, 0, 320, 120); const w = g.createLinearGradient(0, 0, 320, 0); w.addColorStop(0, '#000'); w.addColorStop(1, '#fff'); g.fillStyle = w; g.fillRect(0, 120, 320, 30);
    g.fillStyle = '#18b030'; g.fillRect(0, 150, 320, 30); g.fillStyle = '#d8a080'; g.beginPath(); g.arc(160, 90, 34, 0, 7); g.fill(); g.fillStyle = '#111'; for (let x = 20; x < 90; x += 6) g.fillRect(x, 60, 3, 40);
    // A hole with a soft edge, for all that works on what is see-through.
    g.globalCompositeOperation = 'destination-out'; const o = g.createRadialGradient(255, 70, 14, 255, 70, 26); o.addColorStop(0, '#000'); o.addColorStop(1, '#0000'); g.fillStyle = o; g.fillRect(225, 40, 60, 60);
    await window.S().take([new File([await new Promise<Blob>((r) => c.toBlob((b) => r(b!)))], 'scene.png', { type: 'image/png' })], true);
  });
  await expect.poll(() => page.evaluate(() => window.S().project.clips.length)).toBe(1); await page.waitForTimeout(400);
};


test('files', async ({ vid: page }) => {
  test.slow(); await scene(page); await seek(page, 1); await page.waitForTimeout(500);
  const got = await page.evaluate(async () => { const b64 = async (b: Blob) => { const u = new Uint8Array(await b.arrayBuffer()); let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s); }; const e = window.S().engine, o: Record<string, string> = {}; for (const ext of ['webm', 'mp4']) o[ext] = await b64(await e.film({ what: 'video', ext, short: 360, fps: 10, bits: 8e6, from: 0, to: 2 })); const p = e.picture as HTMLCanvasElement; o.png = p.toDataURL('image/png').split(',')[1]; return o; });
  for (const [k, v] of Object.entries(got)) for (let i = 0; i < v.length; i += 4000) console.log(`B64 ${k} ${v.slice(i, i + 4000)}`);
  expect(1).toBe(1);
});
