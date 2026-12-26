import fs from 'node:fs';
import type { Page } from '@playwright/test';
import { ACTS, draw, ODDS } from '../src/app/pixels/cast';
import { FPS, Grid, H, letterAt, W } from '../src/app/pixels/grid';
import { seasonsAt } from '../src/app/pixels/season';
import { expect, test } from './kit';

type Pixels = typeof import('../src/app/pixels/play');
const canvas = '.t-tools > canvas.px';

/** Opens the landing page and waits for everything that enters to have entered. `dice` is what Math.random gives: .9 leaves the splash screen to its own animations. */
async function home(page: Page, dice = .9) {
  await page.addInitScript((v) => { Math.random = () => v; }, dice);
  await page.goto('/'); await expect(page.locator('#splash')).toHaveCount(0);
  await expect.poll(() => page.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running' && a.effect!.getComputedTiming().endTime !== Infinity).length)).toBe(0);
}
/** The same file the page uses, so it is the same one that is playing. */
const file = async (page: Page) => (await (await page.request.get('/')).text()).match(/\.(\/assets\/pixels-[^']+\.js)/)![1];

test('every animation begins and ends as the plain word, and draws nothing but colours', () => {
  const word = Array.from({ length: W * H }, (_, i) => (letterAt(i % W, Math.floor(i / W)) >= 0 ? 0x1f1f1f : -1));
  expect(new Set(ACTS.map((a) => a.id)).size).toBe(ACTS.length);
  for (const act of ACTS) for (const seed of [0, 654321]) {
    const g = new Grid(), paint = act.start(seed); g.theme(0x1f1f1f, false);
    const at = (t: number) => { g.wipe(); paint(g, t); return [...g.px]; };
    expect(at(0), `${act.id} begins`).toEqual(word); expect(at(act.seconds), `${act.id} ends`).toEqual(word);
    for (let f = 0; f < act.seconds * FPS; f += 3) expect(at(f / FPS).every((c) => Number.isInteger(c) && c >= -1 && c <= 0xffffff), `${act.id} at frame ${f}`).toBe(true);
  }
});

test('every tool has one of its own, and plays it more than anything else', () => {
  const have = new Set(ACTS.flatMap((a) => a.tools ?? [])), slugs = [...fs.readFileSync('src/registry/tools.tsx', 'utf8').matchAll(/slug:\s*'([^']+)'/g)].map((m) => m[1]);
  expect(slugs.filter((s) => !have.has(s)), 'without one').toEqual([]); expect([...have].filter((s) => !slugs.includes(s)), 'no such tool').toEqual([]);
  for (const a of ACTS) if (a.tier === 'common' && !a.season) expect(a.tools?.length, a.id).toBeTruthy();
  let n = 5; const dice = () => { n = (n * 48271) % 2147483647; return n / 2147483647; };
  for (const tool of ['merge-pdfs', 'crop-image', 'gst-calculator']) {
    let recent: string[] = []; const plays = Array.from({ length: 4000 }, () => { const a = draw({ tool, recent, dice, date: new Date(2027, 6, 1) }); expect(a.id, 'never twice running').not.toBe(recent[0]); recent = [a.id, ...recent].slice(0, 10); return a; });
    expect(plays.filter((a) => a.tools?.includes(tool)).length / plays.length, tool).toBeGreaterThan(.25);
  }
});

test('an open studio goes round what is inside it', () => {
  let n = 9; const dice = () => { n = (n * 48271) % 2147483647; return n / 2147483647; };
  for (const [tool, least] of [['video-studio', 14], ['audio-studio', 9], ['image-studio', 15], ['studio', 15], ['vector-studio', 8]] as const) {
    const own = ACTS.filter((a) => a.tools?.includes(tool)).map((a) => a.id); expect(own.length, tool).toBeGreaterThanOrEqual(least);
    let recent: string[] = []; const seen = new Set<string>(); for (let k = 0; k < 40; k++) { const a = draw({ tool, recent, dice, date: new Date(2027, 6, 1) }); seen.add(a.id); recent = [a.id, ...recent].slice(0, 10); }
    expect(own.filter((id) => seen.has(id)).length, `${tool}, different ones in 40 plays`).toBeGreaterThan(6);
  }
});

test('a joke ends on its day', () => {
  let n = 3; const dice = () => { n = (n * 48271) % 2147483647; return n / 2147483647; }, dated = ACTS.filter((a) => a.until);
  expect(dated.length).toBeGreaterThan(5); for (const a of dated) expect(a.until, a.id).toMatch(/^20\d\d-[01]\d-[0-3]\d$/);
  const seen = (d: Date) => new Set(Array.from({ length: 30000 }, () => draw({ date: d, dice }).id));
  const before = seen(new Date(2027, 0, 20)), after = seen(new Date(2028, 5, 20)); expect(dated.every((a) => before.has(a.id))).toBe(true); expect(dated.some((a) => after.has(a.id))).toBe(false);
});

test('the rare ones are rare, and seasonal ones keep to their season', () => {
  let n = 1; const dice = () => { n = (n * 48271) % 2147483647; return n / 2147483647; };
  const plays = (date: Date) => Array.from({ length: 20000 }, () => draw({ date, dice }));
  const summer = plays(new Date(2027, 6, 1)), winter = plays(new Date(2026, 11, 26));
  for (const [tier, odds] of Object.entries(ODDS)) expect(Math.abs(summer.filter((a) => a.tier === tier).length / 200 - odds), tier).toBeLessThan(1.5);
  expect(summer.some((a) => a.season)).toBe(false); expect(winter.some((a) => a.season === 'christmas')).toBe(true); expect(winter.some((a) => a.season === 'halloween')).toBe(false);
  for (const [day, season] of [['2026-11-08', 'diwali'], ['2027-10-29', 'diwali'], ['2028-10-17', 'diwali'], ['2030-10-26', 'diwali'], ['2027-03-22', 'holi'], ['2028-03-11', 'holi'], ['2029-03-01', 'holi']] as const) expect(seasonsAt(new Date(`${day}T12:00:00`)), day).toContain(season);
});

for (const [name, use] of [['desktop light', { colorScheme: 'light' }], ['desktop dark', { colorScheme: 'dark' }], ['phone light', { colorScheme: 'light', viewport: { width: 390, height: 844 }, deviceScaleFactor: 3 }], ['phone dark', { colorScheme: 'dark', viewport: { width: 390, height: 844 }, deviceScaleFactor: 3 }]] as const) {
  test.describe(name, () => {
    test.use(use as object);
    test('each one plays exactly over the word, and nothing on the page moves', async ({ page }) => {
      await home(page); const from = await file(page);
      const moved = await page.evaluate(async ([url, ids]) => {
        const { play } = (await import(url as string)) as Pixels, word = document.querySelector<HTMLElement>('.t-tools')!, wrong: string[] = [];
        const at = () => ['.t-tools', '.t-lead', '.t-rest', '.ask-box', '.landing-mark'].map((q) => { const r = document.querySelector(q)?.getBoundingClientRect(); return r && [r.x, r.y, r.width, r.height].map((n) => n.toFixed(2)).join(); }).join(' | ') + ` ${document.documentElement.scrollWidth} ${document.documentElement.scrollHeight}`;
        const before = at(), em = parseFloat(getComputedStyle(word).fontSize), box = word.getBoundingClientRect();
        for (const id of ids as string[]) {
          const run = play(word, id)!, c = word.querySelector('canvas')!, r = c.getBoundingClientRect(); await new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok)));
          if (at() !== before) wrong.push(`${id} moved the page`);
          if (Math.abs(r.left - box.left) > .5 || Math.abs(r.width - em * 14.48 / 11) > .5 || r.top < box.top - 1.5 || r.bottom > box.bottom + 1.5) wrong.push(`${id} is not on the word`);
          const px = [...new Uint32Array(c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data.buffer)], [red, green, blue] = getComputedStyle(word).color.match(/\d+/g)!.map(Number);
          if (!px.includes((255 << 24 | blue << 16 | green << 8 | red) >>> 0)) wrong.push(`${id} does not begin in the colour of the word`);
          run.stop(); if (word.querySelector('canvas') || word.className !== 't-tools') wrong.push(`${id} left something behind`);
        }
        return wrong;
      }, [from, ACTS.map((a) => a.id)] as const);
      expect(moved).toEqual([]);
      await expect(page.locator('.t-tools')).toHaveText('TOOLs');
    });
    test('the first frame looks like the word itself', async ({ page }) => {
      await home(page); const from = await file(page), word = page.locator('.t-tools');
      // Only where the letters are, as the lights go on moving behind them.
      const ink = () => page.evaluate(() => getComputedStyle(document.querySelector('.t-tools')!).color);
      const colour = await ink(), clip = (await word.boundingBox())!, shot = () => page.screenshot({ clip, scale: 'css' });
      await page.addStyleTag({ content: '.belt-stage, .landing-mark { visibility: hidden !important; }' });
      const plain = await shot(); await page.evaluate(async (url) => { const { play } = (await import(url)) as Pixels; window.requestAnimationFrame = () => 0; play(document.querySelector<HTMLElement>('.t-tools')!, 'moon'); }, from);
      const first = await shot(); expect(await ink()).toBe(colour);
      const off = await page.evaluate(async ([a, b]) => {
        const read = async (s: string) => { const i = new Image(); i.src = `data:image/png;base64,${s}`; await i.decode(); const c = new OffscreenCanvas(i.width, i.height).getContext('2d')!; c.drawImage(i, 0, 0); return c.getImageData(0, 0, i.width, i.height).data; };
        const [p, q] = [await read(a), await read(b)]; let n = 0; for (let i = 0; i < p.length; i += 4) if (Math.abs(p[i] - q[i]) > 60) n++; return n / (p.length / 4);
      }, [plain.toString('base64'), first.toString('base64')]);
      expect(off).toBeLessThan(.04);
    });
  });
}

test('it is static until the page has been left alone for a while, plays one, and is static again', async ({ page }) => {
  await page.clock.install({ time: new Date('2027-07-01T10:00:00') });
  await page.addInitScript(() => { Math.random = () => .9; });
  await page.goto('/'); await page.clock.runFor(8000); await expect(page.locator('#splash')).toHaveCount(0); await expect(page.locator(canvas)).toHaveCount(0);
  await page.waitForLoadState('networkidle'); await page.clock.runFor(4000); await expect(page.locator(canvas)).toHaveCount(0);
  await page.clock.runFor(12_000); await expect(page.locator(canvas)).toHaveCount(1);
  const played = await page.locator(canvas).getAttribute('data-act'); expect(ACTS.map((a) => a.id)).toContain(played);
  await page.clock.runFor(11_000); await expect(page.locator(canvas)).toHaveCount(0); await expect(page.locator('.t-tools')).toHaveClass('t-tools');
  await page.clock.runFor(20_000); await expect(page.locator(canvas)).toHaveCount(0);
});

test('reduced motion: none at all', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' }); await page.clock.install();
  await page.addInitScript(() => { Math.random = () => .1; });
  await page.goto('/'); await page.clock.runFor(8000); await page.waitForLoadState('networkidle'); await page.clock.runFor(90_000);
  await expect(page.locator('.t-tools')).toBeVisible(); await expect(page.locator('canvas.px')).toHaveCount(0);
});

test('one that begins on the splash screen goes on in the page', async ({ page }) => {
  // The file is already there on a second visit, as it is for most people.
  await home(page, .1); await expect.poll(() => page.evaluate(() => localStorage.getItem('jpxo_pixels_file')), { timeout: 15_000 }).toMatch(/^pixels-/); await page.addInitScript(() => {
    const seen: string[] = []; (window as unknown as { seen: string[] }).seen = seen;
    const look = () => { const c = document.querySelector<HTMLCanvasElement>('canvas.px'), at = c && `${c.closest('#splash') ? 'splash' : 'page'} ${c.dataset.act}`; if (at && seen.at(-1) !== at) seen.push(at); requestAnimationFrame(look); }; look();
  });
  await page.reload(); await expect(page.locator('#splash')).toHaveCount(0);
  const seen = await page.evaluate(() => (window as unknown as { seen: string[] }).seen);
  expect(seen, 'on the splash screen, then in the page').toHaveLength(2); expect(seen[0]).toMatch(/^splash /); expect(seen[1]).toBe(seen[0].replace('splash', 'page'));
});

test('on a first visit nothing is loaded for them until the page has long been there', async ({ page }) => {
  await page.addInitScript(() => { Math.random = () => .1; }); let asked = false; page.on('request', (r) => { if (/\/assets\/pixels-/.test(r.url())) asked = true; });
  await page.goto('/'); await expect(page.locator('#splash')).toHaveCount(0); await expect(page.locator('.t-tools')).toBeVisible(); expect(asked).toBe(false);
});

test('the splash screen does not wait for them', async ({ page }) => {
  const name = (await file(page)).split('/').pop()!; await page.addInitScript((f) => { Math.random = () => .1; localStorage.setItem('jpxo_pixels_file', f); }, name);
  let let_go = () => {}; const held = new Promise<void>((ok) => { let_go = ok; });
  await page.route(/\/assets\/pixels-/, async (r) => { await held; await r.continue(); });
  await page.goto('/', { waitUntil: 'commit' }); await expect(page.locator('#splash')).toHaveCount(0); await expect(page.locator('.t-tools')).toBeVisible(); let_go();
});

test('a loading screen that stays gets them too', async ({ page }) => {
  await home(page, .5); let let_go = () => {}; const held = new Promise<void>((ok) => { let_go = ok; });
  await page.route(/\/assets\/AudioStudioTool-.*\.js/, async (r) => { await held; await r.continue(); });
  await page.evaluate(() => { location.hash = '#/audio-studio'; });
  await expect(page.locator('.ld-logo canvas.px')).toHaveCount(1); let_go(); await expect(page.locator('.loader.is-full')).toHaveCount(0);
});
