import { expect, test } from './kit';

const micro = () => document.fonts.check("40px 'Micro 5'", 'TOOLs') && [...document.fonts].filter((f) => /Micro 5/.test(f.family)).map((f) => f.status).join();

for (const [name, use] of [['desktop light', {}], ['desktop dark', { colorScheme: 'dark' }], ['phone', { viewport: { width: 390, height: 844 } }]] as const) {
  test.describe(name, () => {
    test.use(use as object);
    test('the splash hands over to the page, with TOOLs in its own font', async ({ page }) => {
      await page.goto('/', { waitUntil: 'commit' });
      await expect(page.locator('#splash')).toBeVisible();
      // The first moment the page's own title can be seen, its font is there.
      await page.waitForFunction(() => !document.getElementById('splash') && document.querySelector('.t-tools'), null, { polling: 'raf' });
      expect(await page.evaluate(micro)).toBe('loaded');
      expect(await page.locator('.t-tools').evaluate((e) => getComputedStyle(e).fontFamily)).toMatch(/^"?Micro 5/);
      await expect.poll(() => page.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running' && a.effect!.getComputedTiming().endTime !== Infinity).length)).toBe(0);
      await expect(page.locator('.landing-mark')).toBeInViewport(); await expect(page.locator('.t-tools')).toBeInViewport();
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    });
  });
}

test('the logo and TOOLs start out where the splash had them', async ({ page }) => {
  await page.addInitScript(() => {
    const seen: Record<string, number[]> = {}; (window as any).seen = seen;
    const at = (sel: string) => { const r = document.querySelector(sel)?.getBoundingClientRect(); return r?.width ? [r.left, r.top, r.width, r.height] : null; };
    const look = () => {
      const from = at('#splash .sp-word'), mark = at('#splash .sp-mark');
      if (from) { seen.word = from; seen.mark = mark!; }
      else if (seen.word && at('.t-tools')) { seen.word2 = at('.t-tools')!; seen.mark2 = at('.landing-mark')!; return; }
      requestAnimationFrame(look);
    };
    requestAnimationFrame(look);
  });
  await page.goto('/');
  await page.waitForFunction(() => (window as any).seen.word2);
  const s = await page.evaluate(() => (window as any).seen as Record<string, number[]>);
  // One frame into an eased move, both are still nearly where they were.
  for (const k of ['word', 'mark']) for (let i = 0; i < 4; i++) expect(Math.abs(s[`${k}2`][i] - s[k][i]), `${k}[${i}]`).toBeLessThan(6);
});

test('reduced motion: no moving splash', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(page.locator('.t-tools')).toBeVisible(); await expect(page.locator('#splash')).toHaveCount(0);
});

test('a font that never comes does not hold the page up', async ({ page }) => {
  await page.route('**/*.woff2', () => {});
  await page.goto('/', { waitUntil: 'commit' });
  await expect(page.locator('#splash')).toHaveCount(0, { timeout: 8000 });
  await expect(page.locator('.landing')).toBeVisible();
});

for (const [slug, about] of [['', 'home'], ['merge-pdfs', 'pdf'], ['crop-image', 'image'], ['trim-audio', 'audio'], ['video-studio', 'video'], ['vector-studio', 'vector'], ['case-converter', 'text'], ['gst-calculator', 'number']]) {
  test(`splash animations for ${about}: random, and never the same twice running`, async ({ page }) => {
    await page.addInitScript(() => document.addEventListener('DOMContentLoaded', () => { const d = document.getElementById('splash')?.dataset; (window as any).play = d && [d.about, `${d.logo} ${d.play}`]; }));
    await page.route(/assets\/.*\.js/, (r) => r.abort()); // only the splash matters here
    const seen: string[] = [];
    for (let n = 0; n < 8; n++) {
      await page.goto('about:blank'); await page.goto(`/#/${slug}`);
      const [topic, play] = await page.evaluate(() => (window as any).play); expect(topic).toBe(about); expect(play).not.toBe(seen.at(-1)); seen.push(play);
    }
    expect(new Set(seen).size).toBeGreaterThan(1);
  });
}
