import { type Page } from '@playwright/test';
import { expect, open, test as base } from '../kit';
import { filmFile, type Kind } from './films';

export { expect };
export const SIZES = { desktop: { width: 1440, height: 860 }, upright: { width: 375, height: 740 }, sideways: { width: 740, height: 375 } } as const;
export type Size = keyof typeof SIZES;

/** The studio as the page itself knows it: `S()` the video, `A()` the sound. Read it anew after every change. */
declare global { interface Window { S: () => any; A: () => any; seen: (x: number, y: number) => number[]; second: () => number; paint: (color: string, w: number, h: number, name: string) => Promise<File> } }
export const reach = () => {
  // React keeps two trees, and an element can point into the older one. So the way up is noted, and walked down again from the top of the one on the screen.
  const find = (key: string) => {
    const el = document.querySelector('.ms') as any, way: any[] = [], now: any[] = []; for (let f = el?.[Object.keys(el).find((k) => k.startsWith('__reactFiber'))!]; f; f = f.return) way.unshift(f); if (!way.length) return undefined;
    let at = way[0].stateNode.current; now.push(at); for (const w of way.slice(1)) { let c = at.child; while (c && c !== w && c !== w.alternate) c = c.sibling; if (!c) break; now.push(at = c); }
    return now.reverse().map((f) => f.memoizedProps?.value).find((v) => v && key.split(' ').every((k) => v[k]));
  };
  window.S = () => find('engine project'); window.A = () => find('patchTrack');
  /** A colour in the picture, by its place from 0 to 1. */
  window.seen = (x, y) => { const c = window.S().engine.picture as HTMLCanvasElement; return [...c.getContext('2d')!.getImageData(Math.round(x * (c.width - 1)), Math.round(y * (c.height - 1)), 1, 1).data]; };
  /** The second a test film shows. */
  window.second = () => Array.from({ length: 16 }, (_, i) => (window.seen((i + 0.5) / 16, 0.12)[1] > 128 ? 1 << i : 0)).reduce((a, b) => a + b, 0);
  window.paint = async (color, w, h, name) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d')!; g.fillStyle = color; g.fillRect(0, 0, w, h); return new File([await new Promise<Blob>((r) => c.toBlob((b) => r(b!)))], name, { type: 'image/png' }); };
};

export const test = base.extend<{ size: Size; film: (name: string, k: Kind) => Promise<string>; vid: Page; aud: Page; /** Either of the two, by its name. */ into: (tool: 'video' | 'audio') => Promise<Page> }>({
  size: ['desktop', { option: true }],
  viewport: async ({ size }, use) => use(SIZES[size]),
  hasTouch: async ({ size }, use) => use(size !== 'desktop'),
  isMobile: async ({ size }, use) => use(size !== 'desktop'),
  film: async ({ browser }, use) => use((name, k) => filmFile(browser, name, k)),
  vid: async ({ page }, use) => { await page.addInitScript(reach); await enter(page, 'video-studio'); await use(page); },
  into: async ({ page }, use) => use(async (tool) => { await page.addInitScript(reach); await enter(page, `${tool}-studio`); return page; }),
  aud: async ({ page }, use) => { await page.addInitScript(reach); await enter(page, 'audio-studio'); await use(page); },
});

/** Opens a studio and closes the project picker. */
export async function enter(page: Page, slug: string) {
  await open(page, slug); await expect(page.locator('.ms')).toBeVisible();
  await page.waitForTimeout(400); const close = page.locator('[role=dialog]').getByRole('button', { name: 'Close' }); if (await close.count()) await close.first().click();
}
/** Runs a test at each size. */
export const at = (sizes: readonly Size[], fn: () => void) => sizes.forEach((size) => test.describe(size, () => { test.use({ size }); fn(); }));
export const ALL = ['desktop', 'upright', 'sideways'] as const;

const picks = (page: Page) => page.locator('.ms input[type=file][multiple][accept*=video]').first();
/** Puts files at the end of the video. */
export async function give(page: Page, ...paths: string[]) {
  const had = await page.evaluate(() => window.S().assets.length); await picks(page).setInputFiles(paths);
  await expect.poll(() => page.evaluate(() => window.S().assets.length), { timeout: 60_000 }).toBe(had + paths.length);
  await page.evaluate((had) => { const s = window.S(), l = s.assets.slice(had).filter((a: any) => ![...s.project.clips, ...s.project.audios].some((c: any) => c.asset === a.id)); if (l.length) s.place(l); }, had);
}
/** Drops files on something, the way a hand does. */
export async function dropOn(page: Page, on: string, ...files: { name: string; type: string; bytes: Uint8Array | string }[]) {
  await page.evaluate(async ({ on, l }) => {
    const el = document.querySelector(on)!, r = el.getBoundingClientRect(), d = new DataTransfer(); l.forEach((f) => d.items.add(new File([Uint8Array.from(atob(f.b64), (c) => c.charCodeAt(0))], f.name, { type: f.type })));
    for (const k of ['dragover', 'drop']) el.dispatchEvent(new DragEvent(k, { bubbles: true, cancelable: true, dataTransfer: d, clientX: r.x + r.width / 2, clientY: r.y + r.height / 2 }));
  }, { on, l: files.map((f) => ({ name: f.name, type: f.type, b64: Buffer.from(f.bytes as Uint8Array).toString('base64') })) });
}
export const seek = async (page: Page, t: number) => { await page.evaluate((t) => window.S().engine.seek(t), t); };
export const second = (page: Page) => page.evaluate(() => window.second());

/** Puts a plain picture on the timeline and picks it. */
export async function still(page: Page, color = '#e01010', w = 640, h = 360) {
  await page.evaluate(async ({ color, w, h }) => { await window.S().take([await window.paint(color, w, h, 'still.png')], true); }, { color, w, h });
  await expect.poll(() => page.evaluate(() => window.S().project.clips.length)).toBeGreaterThan(0);
  await page.evaluate(() => { const s = window.S(); s.select({ kind: 'clip', id: s.project.clips.at(-1).id }); }); await page.waitForTimeout(300);
}
/** Lays sounds on tracks of their own in the audio studio. */
export async function lay(page: Page, ...paths: string[]) {
  const had = await page.evaluate(() => window.A().project.tracks.length); await page.locator('input[type=file][multiple]').first().setInputFiles(paths);
  await expect.poll(() => page.evaluate(() => window.A().project.tracks.flatMap((t: any) => t.clips).length), { timeout: 20_000 }).toBeGreaterThanOrEqual(paths.length); await page.waitForTimeout(300); return had;
}
/** The keys that bring up a panel: the row at the bottom of a phone, or the tabs of the desktop. */
export const KEYS = { phone: '.ms-keys button', desk: '[role=tab], .ms-spaces button, .pn-spaces button' };
export const keysOf = (page: Page, phone: boolean) => page.locator(phone ? KEYS.phone : KEYS.desk).evaluateAll((l) => [...new Set(l.filter((b) => (b as HTMLElement).offsetWidth).map((b) => b.textContent!.trim()).filter(Boolean))]);
/** Presses one from inside the page: whether a finger can reach it is a test of its own. On a phone lying down an open editor takes the place of the keys, so it is closed first. */
export async function press(page: Page, name: string, phone: boolean) {
  const go = () => page.locator(phone ? KEYS.phone : KEYS.desk).evaluateAll((l, name) => { const b = l.find((b) => b.textContent!.trim() === name && (b as HTMLElement).offsetWidth) as HTMLElement | undefined; b?.click(); return !!b; }, name);
  let ok = await go(); if (!ok && phone) { await shut(page); ok = await go(); } await page.waitForTimeout(400); return ok;
}
/** Closes the editor that is open on a phone. */
export const shut = async (page: Page) => { await page.evaluate(() => document.querySelector<HTMLElement>('.sw-side .pn-phonebar button[aria-label="Close"], .pn-slot.is-open .pn-phonebar button[aria-label="Close"]')?.click()); await page.waitForTimeout(300); };
/** Opens the menu of something and goes down it by the names of its items. */
export async function menu(page: Page, on: import('@playwright/test').Locator, ...names: string[]) {
  await on.dispatchEvent('contextmenu', await on.evaluate((el) => { const r = el.getBoundingClientRect(); return { bubbles: true, cancelable: true, clientX: r.x + Math.min(20, r.width / 2), clientY: r.y + 8 }; })); await choose(page, ...names);
}
export async function choose(page: Page, ...names: string[]) { for (const n of names) { await page.locator('[role^=menuitem]').filter({ hasText: new RegExp(`^\\s*${n}`) }).last().click(); await page.waitForTimeout(200); } }
/** A finger on the glass. */
export async function finger(page: Page) {
  const c = await page.context().newCDPSession(page), send = (type: 'touchStart' | 'touchMove' | 'touchEnd', x = 0, y = 0) => c.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
  const swipe = async (x: number, y: number, dx: number, dy: number, hold = 0) => { await send('touchStart', x, y); if (hold) await page.waitForTimeout(hold); for (let i = 1; i <= 9; i++) { await send('touchMove', x + (dx * i) / 9, y + (dy * i) / 9); await page.waitForTimeout(14); } await send('touchEnd'); await page.waitForTimeout(120); };
  return { swipe, tap: async (x: number, y: number) => { await send('touchStart', x, y); await send('touchEnd'); } };
}
export const undo = async (page: Page) => { await page.locator('button[aria-label^="Undo"]:visible').first().click(); await page.waitForTimeout(300); };
