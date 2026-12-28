import fs from 'node:fs';
import type { Page } from '@playwright/test';
import { ACTS, draw, ODDS, ON_ASKING } from '../src/app/pixels/cast';
import { FPS, Grid, H, letterAt, W } from '../src/app/pixels/grid';
import { SCORES, TAKES } from '../src/app/pixels/scores';
import { seasonsAt } from '../src/app/pixels/season';
import { expect, test } from './kit';

type Pixels = typeof import('../src/app/pixels/play');
const canvas = '.t-tools > canvas.px';

/** Opens the landing page and waits for everything that enters to have entered. `dice` is what Math.random gives. Unless `opening`, the animation of the splash screen is cut short. */
async function home(page: Page, dice = .9, opening = false) {
  await page.addInitScript((v) => { Math.random = () => v; }, dice);
  await page.goto('/'); await expect(page.locator('#splash')).toHaveCount(0);
  if (!opening) { await page.waitForLoadState('networkidle'); await page.evaluate(async (url) => { const { play } = (await import(url)) as Pixels; play(document.querySelector<HTMLElement>('.t-tools')!, 'moon')!.stop(); }, await file(page)); await expect(page.locator(canvas)).toHaveCount(0); }
  await expect.poll(() => page.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running' && a.effect!.getComputedTiming().endTime !== Infinity).length)).toBe(0);
}
/** The same file the page uses, so it is the same one that is playing. */
const file = async (page: Page) => (await (await page.request.get('/')).text()).match(/\.(\/assets\/pixels-[^']+\.js)/)![1];

test('every animation begins and ends as the plain word, and draws nothing but colours', () => {
  test.setTimeout(180_000); const word = Array.from({ length: W * H }, (_, i) => (letterAt(i % W, Math.floor(i / W)) >= 0 ? 0x1f1f1f : -1));
  expect(new Set(ACTS.map((a) => a.id)).size).toBe(ACTS.length);
  for (const act of ACTS) for (const seed of [0, 654321]) {
    const g = new Grid(), paint = act.start(seed); g.theme(0x1f1f1f, false);
    const at = (t: number) => { g.wipe(); paint(g, t); return g.px; }, wrong: number[] = [];
    for (const t of [0, act.seconds]) if (!at(t).every((c, i) => c === word[i])) wrong.push(t); expect(wrong, `${act.id} is not the plain word at`).toEqual([]);
    for (let f = 0; f < act.seconds * FPS; f += 3) if (!at(f / FPS).every((c) => Number.isInteger(c) && c >= -1 && c <= 0xffffff)) wrong.push(f);
    expect(wrong, `${act.id} draws something else at frame`).toEqual([]);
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
  for (const [tool, least] of [['video-studio', 18], ['audio-studio', 9], ['image-studio', 15], ['studio', 15], ['vector-studio', 8], ['document-studio', 4], ['sheet-studio', 5], ['slides-studio', 4]] as const) {
    const own = ACTS.filter((a) => a.tools?.includes(tool)).map((a) => a.id); expect(own.length, tool).toBeGreaterThanOrEqual(least);
    let recent: string[] = []; const seen = new Set<string>(); for (let k = 0; k < 40; k++) { const a = draw({ tool, recent, dice, date: new Date(2027, 6, 1) }); seen.add(a.id); recent = [a.id, ...recent].slice(0, 10); }
    expect(own.filter((id) => seen.has(id)).length, `${tool}, different ones in 40 plays`).toBeGreaterThanOrEqual(Math.min(7, least));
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
      test.setTimeout(240_000); // There is one for every tool, and each is started and stopped.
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

/** The light stays on one tool after the other. The page's own light is held still meanwhile. */
const lights = (page: Page, tools: string[]) => page.evaluate(async (list) => { const w = document.querySelector<HTMLElement>('.t-tools')!; for (const s of list) { w.dataset.for = s; await new Promise((ok) => setTimeout(ok, 700)); } }, tools);

test('every third tool the light stays on, the word plays one of that tool', async ({ page }) => {
  await home(page); await page.waitForTimeout(3500); // by then the page listens
  await page.evaluate(() => { const w = document.querySelector<HTMLElement>('.t-tools')!; Object.defineProperty(w, 'dataset', { value: new Proxy(w.dataset, {}) }); });
  await lights(page, ['merge-pdfs', 'crop-image']); const early = await page.locator(canvas).count();
  await lights(page, ['gst-calculator', 'trim-audio', 'merge-pdfs']);
  await expect(page.locator(canvas)).toHaveCount(1); expect(early).toBeLessThanOrEqual(1);
  const act = await page.locator(canvas).getAttribute('data-act'); expect(ACTS.find((a) => a.id === act)?.tools?.length, act!).toBeTruthy();
});

test('a tap on the word plays another one', async ({ page }) => {
  await page.addInitScript(() => { let n = 7; Math.random = () => { n = (n * 48271) % 2147483647; return n / 2147483647; }; });
  await page.goto('/'); await expect(page.locator('#splash')).toHaveCount(0); await expect(page.locator('.landing[data-opening]')).toHaveCount(0);
  const word = page.locator('.t-tools'), seen: string[] = [];
  for (let k = 0; k < 4; k++) { await word.click(); await expect.poll(() => page.locator(canvas).getAttribute('data-act').catch(() => null)).not.toBe(seen.at(-1) ?? null); seen.push((await page.locator(canvas).getAttribute('data-act'))!); }
  expect(new Set(seen).size).toBe(4); await expect(page.locator(canvas)).toHaveCount(1);
});

test('in a season, one that was asked for is often of that season', () => {
  let n = 11; const dice = () => { n = (n * 48271) % 2147483647; return n / 2147483647; }, share = (festival?: number) => Array.from({ length: 4000 }, () => draw({ date: new Date(2026, 11, 26), dice, ...(festival && { festival }) })).filter((a) => a.season).length / 4000;
  expect(share(ON_ASKING)).toBeGreaterThan(share() * 2); expect(share(ON_ASKING)).toBeGreaterThan(.4);
  expect(Array.from({ length: 4000 }, () => draw({ date: new Date(2027, 6, 1), dice, festival: ON_ASKING })).some((a) => a.season)).toBe(false);
});

test('reduced motion: none at all', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' }); await page.clock.install();
  await page.addInitScript(() => { Math.random = () => .1; });
  await page.goto('/'); await page.clock.runFor(8000); await page.waitForLoadState('networkidle'); await page.clock.runFor(90_000);
  await expect(page.locator('.t-tools')).toBeVisible(); await expect(page.locator('canvas.px')).toHaveCount(0);
});

test('the splash screen plays one from the start, on a first visit too, and it goes on in the page', async ({ page }) => {
  await page.addInitScript(() => {
    const seen: string[] = []; (window as unknown as { seen: string[] }).seen = seen; const looks = new Set<string>(); (window as unknown as { looks: Set<string> }).looks = looks;
    const look = () => { const c = document.querySelector<HTMLCanvasElement>('canvas.px'), at = c && `${c.closest('#splash') ? 'splash' : 'page'} ${c.dataset.act}`; if (at && seen.at(-1) !== at) seen.push(at); if (at?.startsWith('splash')) looks.add(c!.toDataURL()); requestAnimationFrame(look); }; look();
  });
  await page.goto('/'); await expect(page.locator('#splash')).toHaveCount(0); await expect(page.locator(canvas)).toHaveCount(1);
  const [seen, looks] = await page.evaluate(() => { const w = window as unknown as { seen: string[]; looks: Set<string> }; return [w.seen, w.looks.size] as const; });
  expect(seen, 'on the splash screen, then in the page').toHaveLength(2); expect(seen[0]).toMatch(/^splash /); expect(seen[1]).toBe(seen[0].replace('splash', 'page')); expect(looks, 'pictures on the splash screen').toBeGreaterThan(8);
});

test('the splash screen does not wait for them, and one that comes late plays in the page', async ({ page }) => {
  let let_go = () => {}; const held = new Promise<void>((ok) => { let_go = ok; });
  await page.route(/\/assets\/pixels-/, async (r) => { await held; await r.continue(); });
  await page.goto('/', { waitUntil: 'commit' }); await expect(page.locator('#splash')).toHaveCount(0); await expect(page.locator('.t-tools')).toBeVisible(); await expect(page.locator(canvas)).toHaveCount(0);
  let_go(); await expect(page.locator(canvas)).toHaveCount(1);
});

test('a loading screen that stays gets them too', async ({ page }) => {
  await home(page, .5); let let_go = () => {}; const held = new Promise<void>((ok) => { let_go = ok; });
  await page.route(/\/assets\/AudioStudioTool-.*\.js/, async (r) => { await held; await r.continue(); });
  await page.evaluate(() => { location.hash = '#/audio-studio'; });
  await expect(page.locator('.ld-logo canvas.px')).toHaveCount(1); let_go(); await expect(page.locator('.loader.is-full')).toHaveCount(0);
});

test('sound is silent and not even loaded until someone asks for it, and never plays over a tool', async ({ page }) => {
  const asked: string[] = []; page.on('request', (r) => { if (r.url().includes('/pixel-sounds/')) asked.push(r.url()); });
  await page.addInitScript(() => { const w = window as unknown as { heard: number }; w.heard = 0; const s = AudioBufferSourceNode.prototype.start; AudioBufferSourceNode.prototype.start = function (...a: [number?]) { w.heard++; return s.apply(this, a); }; });
  const heard = () => page.evaluate(() => (window as unknown as { heard: number }).heard);
  await home(page, .1); const button = page.locator('.t-sound'); await expect(button).toHaveAttribute('aria-pressed', 'false');
  await page.locator('.t-tools').click(); await expect(page.locator(canvas)).toHaveCount(1); await page.waitForTimeout(800); expect(asked).toEqual([]); expect(await heard()).toBe(0);

  await button.click(); await expect(button).toHaveAttribute('aria-pressed', 'true'); await expect(page.locator(canvas)).toHaveAttribute('data-act', 'cassette');
  await expect.poll(heard).toBeGreaterThan(0); expect(asked.length).toBeGreaterThan(0);

  await page.reload(); await expect(button).toHaveAttribute('aria-pressed', 'true');
  await page.goto('/#/merge-pdfs'); await expect(page.locator('.landing[data-phase=files]')).toHaveCount(1); await expect(button).toBeHidden(); const before = await heard();
  await page.evaluate(async (url) => { const { play } = (await import(url)) as Pixels; play(document.querySelector<HTMLElement>('.t-tools')!, 'cassette'); }, await file(page)); await page.waitForTimeout(1500); expect(await heard()).toBe(before);
});

test('every sound an animation asks for is there', () => {
  const files = new Set(fs.readdirSync('public/pixel-sounds')), ids = new Set(ACTS.map((a) => a.id));
  for (const [name, n] of Object.entries(TAKES)) for (let k = 1; k <= n; k++) expect(files.has(`${name}${k}.mp3`), `${name}${k}`).toBe(true);
  for (const [id, cues] of Object.entries(SCORES)) { expect(ids.has(id), id).toBe(true); for (const c of cues()) { expect(c.name in TAKES, `${id}: ${c.name}`).toBe(true); expect(c.at, id).toBeLessThan(ACTS.find((a) => a.id === id)!.seconds); } }
});
