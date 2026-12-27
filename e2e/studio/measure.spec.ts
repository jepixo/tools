import type { Page } from '@playwright/test';
import fs from 'node:fs';
import { clip } from '../clips';
import { wav } from '../fixtures';
import { expect, give, lay, seek, test } from './kit';

/* The parts of the studios that small tools share: the scopes, the spectrum, steadying, following a window and the microphone. With KEEP set, what they give is also written to that folder, so that two versions of the code can be laid side by side. */
const keep = (name: string, what: string) => { const to = process.env.KEEP; if (to) { fs.mkdirSync(to, { recursive: true }); fs.writeFileSync(`${to}/${name}`, what); } };
const pick = async (page: Page, label: string, value: string) => { await page.getByRole('combobox', { name: label, exact: true }).first().click(); await page.locator(`.ms-options:popover-open [role=option][data-value="${value}"]`).click(); await page.waitForTimeout(300); };
/** A canvas as it is: its picture, and the bright dots from top to bottom and from left to right. */
const canvas = (page: Page, sel: string) => page.locator(sel).first().evaluate((c: HTMLCanvasElement) => { const { data: d } = c.getContext('2d')!.getImageData(0, 0, c.width, c.height); let n = 0, x = 0, y = 0; for (let i = 0; i < d.length; i += 4) { const px = (i / 4) % c.width; if (px < 60 || Math.max(d[i], d[i + 1], d[i + 2]) < 110) continue; n++; x += px / c.width; y += Math.floor(i / 4 / c.width) / c.height; } return { n, x: x / n, y: y / n, w: c.width, h: c.height, url: c.toDataURL() }; });
const WALL = (by: string) => `const J = ${by}; g.fillStyle = 'rgb(70,90,130)'; g.fillRect(0, 0, w, h); for (let i = 0; i < 90; i++) { const q = Math.sin(i * 12.9898) * 43758.5453, r = Math.sin(i * 78.233) * 12543.123; g.fillStyle = ['#d8c090', '#304860', '#88a070', '#c0c8d0'][i % 4]; g.fillRect(Math.round((q - Math.floor(q)) * 400) - 40 + Math.round(J[0]), Math.round((r - Math.floor(r)) * 260) - 40 + Math.round(J[1]), 9 + (i % 5) * 4, 8 + (i % 7) * 3); }`;
/** The keyframes of the newest clip, by the name of their dial. */
const keys = (page: Page) => page.evaluate(() => Object.fromEntries(Object.entries(window.S().project.clips.at(-1).keys ?? {}).map(([k, v]) => [k.replace(/^.*?(?=(f\.|w\.))/, ''), v])) as Record<string, { t: number; v: number; how: string }[]>);
const chosen = (page: Page) => page.evaluate(() => { const s = window.S(); s.select({ kind: 'clip', id: s.project.clips.at(-1).id }); });

test('the four scopes of a picture', async ({ vid: page }) => {
  await page.evaluate(async () => { const c = document.createElement('canvas'); c.width = 640; c.height = 360; const g = c.getContext('2d')!; for (let x = 0; x < 640; x += 4) for (let y = 0; y < 360; y += 4) { g.fillStyle = `rgb(${Math.round((x / 640) * 200 + 40)},${Math.round((y / 360) * 120 + 60)},60)`; g.fillRect(x, y, 4, 4); } await window.S().take([new File([await new Promise<Blob>((r) => c.toBlob((b) => r(b!)))], 'ramp.png', { type: 'image/png' })], true); });
  await expect.poll(() => page.evaluate(() => window.S().project.clips.length)).toBe(1); await seek(page, 0.5); const seen: string[] = [];
  for (const look of ['wave', 'parade', 'hist', 'vector']) { await page.evaluate((look) => window.S().show('scopes', { look }), look); await expect(page.locator('.ms-scope').first()).toBeVisible(); await page.waitForTimeout(900); const c = await canvas(page, '.ms-scope'); expect(c.n, look).toBeGreaterThan(100); if (look === 'vector') expect(c.x).toBeLessThan(0.5); keep(`scope-${look}.txt`, c.url); seen.push(c.url); }
  expect(new Set(seen).size).toBe(4);
});
test('the spectrum of a sound', async ({ vid: page }, info) => {
  fs.mkdirSync(info.outputDir, { recursive: true }); const f = `${info.outputDir}/tone.wav`; fs.writeFileSync(f, wav(3, { hz: 1000, level: 0.3 })); await page.evaluate(async (b64) => { await window.S().take([new File([Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))], 'tone.wav', { type: 'audio/wav' })], true); }, fs.readFileSync(f).toString('base64'));
  await expect.poll(() => page.evaluate(() => window.S().project.audios.length)).toBe(1); await page.evaluate(() => { const s = window.S(); s.select({ kind: 'audio', id: s.project.audios[0].id }); s.show('au.wave', { look: 'spectrum' }); });
  await expect(page.locator('.au-heat').first()).toBeVisible({ timeout: 20_000 }); await page.waitForTimeout(3000); const c = await canvas(page, '.au-heat'); expect(c.n).toBeGreaterThan(100); keep('spectrum.txt', c.url);
});
for (const [name, how] of [['calm', '1'], ['smooth', '2'], ['still', '3']]) test(`held steady: ${name}`, async ({ vid: page, browser }) => {
  await give(page, await clip(browser, 'studio-shaky', { seconds: 2, fps: 10, bits: 4e6, draw: WALL('[Math.sin(n * 2.1) * 7, Math.cos(n * 1.7) * 6]') })); await chosen(page); await page.evaluate(() => window.S().show('track')); await pick(page, 'What to track', 'calm'); await pick(page, 'How much', how);
  await page.getByRole('button', { name: 'Hold the picture steady' }).click(); await expect.poll(async () => Object.keys(await keys(page)).sort(), { timeout: 90_000 }).toEqual(['f.xform.angle', 'f.xform.x', 'f.xform.y', 'f.xform.zoom']);
  const k = await keys(page); expect(Math.max(...k['f.xform.zoom'].map((p) => p.v))).toBeGreaterThan(1.02); expect(k['f.xform.x'].length).toBeGreaterThan(8); keep(`steady-${name}.json`, JSON.stringify(k));
});
test('a window goes along with what is in it', async ({ vid: page, browser }) => {
  await give(page, await clip(browser, 'studio-patch', { seconds: 2, fps: 15, draw: `g.fillStyle = 'rgb(120,130,140)'; g.fillRect(0, 0, w, h); const X = 60 + t * 100; for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) { g.fillStyle = (i * 7 + j * 3 + i * j) % 3 ? '#e8d020' : '#401808'; g.fillRect(X - 30 + i * 12, h / 2 - 30 + j * 12, 12, 12); }` })); await chosen(page);
  await page.evaluate(() => { const s = window.S(), c = s.project.clips.at(-1); s.onNodes(c.id, () => [{ id: 'patch', v: { 'w.x': 60 / 320 - 0.5, 'w.y': 0, 'w.w': 0.36, 'w.h': 0.36 }, window: 'box' }], undefined, 'nodes'); }); await seek(page, 0); await page.evaluate(() => window.S().show('window')); await page.getByRole('button', { name: 'Follow forward' }).click();
  await expect.poll(async () => (await keys(page))['w.x']?.length ?? 0, { timeout: 60_000 }).toBeGreaterThan(1); const k = await keys(page); expect(k['w.x'].at(-1)!.v - k['w.x'][0].v).toBeCloseTo(190 / 320, 1); keep('window.json', JSON.stringify(k));
});
test('the microphone lands on a track of its own', async ({ aud: page }, info) => {
  fs.mkdirSync(info.outputDir, { recursive: true }); fs.writeFileSync(`${info.outputDir}/a.wav`, wav(2, { hz: 440, level: 0.2 })); await lay(page, `${info.outputDir}/a.wav`);
  await page.evaluate(() => { navigator.mediaDevices.getUserMedia = async () => { const x = new AudioContext(), o = x.createOscillator(), d = x.createMediaStreamDestination(); o.connect(d); o.start(); await x.resume(); (window as any).heard = d.stream.getTracks(); return d.stream; }; });
  const rec = page.locator('.ms-rec').first(), clips = () => page.evaluate(() => window.A().project.tracks.flatMap((t: any) => t.clips).length); await rec.click(); await expect(rec).toHaveClass(/is-on/); await page.waitForTimeout(1500); await rec.click(); await expect.poll(clips, { timeout: 20_000 }).toBe(2); expect(await page.evaluate(() => (window as any).heard.every((t: MediaStreamTrack) => t.readyState === 'ended'))).toBe(true); await expect(rec).not.toHaveClass(/is-on/);
});
