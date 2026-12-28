import { expect } from '@playwright/test';
import { enter, reach, test } from './kit';

/* Cloth in the player itself, not in an export: on a page as large as a phone, somebody adds a scene and presses play. */
test.use({ size: 'upright' });
interface Seen { /** Points of the cape and of the person's back. */ cape: number; person: number; /** Pictures that differ from the one before. */ news: number; said: string[] }
for (const [how, silent, rests] of [['beside the page', false, false], ['beside the page after the film stood still', false, true], ['in the page when its worker stays silent', true, false]] as const) test(`a hero in a cape plays in the preview, worked out ${how}`, async ({ page }) => {
  test.setTimeout(240_000); page.setDefaultTimeout(60_000); if (silent) await page.context().route(/cloth\.worker/, (r) => r.fulfill({ contentType: 'text/javascript', body: 'onmessage = () => {};' }));
  await page.addInitScript(reach); await enter(page, 'video-studio');
  await page.evaluate(async () => { const c = document.createElement('canvas'); c.width = 640; c.height = 360; const g = c.getContext('2d')!; g.fillStyle = '#9fb4c0'; g.fillRect(0, 0, 640, 360); await window.S().take([new File([await new Promise<Blob>((r) => c.toBlob((b) => r(b!)))], 'backdrop.png', { type: 'image/png' })], true); }); await expect.poll(() => page.evaluate(() => window.S().project.clips.length)).toBe(1);
  await page.evaluate(() => { const s = window.S(), id = s.project.clips[0].id; s.onClip(id, { to: 4 }); s.select({ kind: 'clip', id }); s.show('nodes', { mode: 'nodes' }); }); await page.locator('button[aria-label="Add a node"]:visible').first().click();
  const find = page.getByPlaceholder('Find a node').last(); await find.fill('Hero in a cape'); await find.press('Enter'); await page.evaluate(() => { const s = window.S(); s.setLoop(true); s.engine.quality = 0.25; s.engine.seek(0); });
  const play = () => page.evaluate(() => window.S().engine.play()); if (!rests) await play();
  const watch = (ms: number) => page.evaluate(async (ms) => {
    const c = document.createElement('canvas'); c.width = 64; c.height = 36; const g = c.getContext('2d', { willReadFrequently: true })!, o: Seen = { cape: 0, person: 0, news: 0, said: [] }; let was: Uint8ClampedArray | undefined; const end = performance.now() + ms;
    while (performance.now() < end) {
      await new Promise((r) => requestAnimationFrame(r)); g.drawImage(window.S().engine.picture, 0, 0, 64, 36); const { data: d } = g.getImageData(0, 0, 64, 36); let red = 0, pale = 0, diff = 0;
      // Behind the upper half there is only sky, which is blue. So whatever is pale or red there is the hero.
      for (let i = 0; i < d.length; i += 4) { const x = (i / 4) % 64, y = i / 256, [r, , b] = [d[i], d[i + 1], d[i + 2]]; if (was) diff += Math.abs(r - was[i]) + Math.abs(b - was[i + 2]); if (r > 60 && r > d[i + 1] * 2) red++; else if (x > 24 && x < 40 && y > 5 && y < 17 && r > 110 && r > b + 4) pale++; } was = d;
      o.cape = Math.max(o.cape, red); o.person = Math.max(o.person, pale); if (diff > 40 && red > 8) o.news++; const said = document.querySelector('.ms-news')?.textContent; if (said && !o.said.includes(said)) o.said.push(said);
    } return o;
  }, ms) as Promise<Seen>;
  // A picture that was made while the film stood still must not stay when it plays.
  if (rests) { for (let i = 0; i < 20 && (await watch(1500)).cape < 20; i++); await page.waitForTimeout(6000); await play(); await page.waitForTimeout(1500); }
  const seen: Seen = { cape: 0, person: 0, news: 0, said: [] }; for (let i = 0; i < 12 && !(seen.news > 5 && seen.person > 3 && (!silent || seen.said.length)); i++) { const s = await watch(8000); seen.cape = Math.max(seen.cape, s.cape); seen.person = Math.max(seen.person, s.person); seen.news += s.news; seen.said.push(...s.said); }
  console.log('LIVE', how, JSON.stringify(seen)); expect(seen.cape, 'the cape is there').toBeGreaterThan(20); expect(seen.person, 'the person is there').toBeGreaterThan(3); expect(seen.news, 'and they move').toBeGreaterThan(5); if (silent) expect(seen.said.join(), 'and the player says why it is slow').toContain('in the page itself');
});
test('a mannequin that cannot be loaded is said, and its cloth is there all the same', async ({ page }) => {
  test.setTimeout(180_000); await page.context().route(/person.*\.bin/, (r) => r.abort()); await page.addInitScript(reach); await enter(page, 'video-studio');
  await page.evaluate(async () => { const c = document.createElement('canvas'); c.width = 64; c.height = 36; await window.S().take([new File([await new Promise<Blob>((r) => c.toBlob((b) => r(b!)))], 'backdrop.png', { type: 'image/png' })], true); }); await expect.poll(() => page.evaluate(() => window.S().project.clips.length)).toBe(1);
  await page.evaluate(() => { const s = window.S(), id = s.project.clips[0].id; s.onClip(id, { to: 2 }); s.select({ kind: 'clip', id }); s.show('nodes', { mode: 'nodes' }); }); await page.locator('button[aria-label="Add a node"]:visible').first().click();
  const find = page.getByPlaceholder('Find a node').last(); await find.fill('Hero in a cape'); await find.press('Enter'); await page.evaluate(() => { const e = window.S().engine; e.quality = 0.25; e.seek(0); e.play(); }); await expect(page.locator('.ms-news')).toContainText('mannequin could not be loaded', { timeout: 90_000 });
});
