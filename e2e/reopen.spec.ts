import fs from 'node:fs';
import { expect, test as base, type BrowserContext, type Page } from '@playwright/test';
import { file } from './fixtures';
import { reach } from './studio/kit';

/* How work in the Audio Studio can get lost. Every case runs once, on a phone's window, and only says what happened. */
const test = base; test.use({ actionTimeout: 20_000, viewport: { width: 412, height: 860 }, hasTouch: true, isMobile: true }); test.describe.configure({ timeout: 150_000 }); const WAIT = 25_000;
const mic = () => { navigator.mediaDevices.getUserMedia = async () => { const x = new AudioContext(), o = x.createOscillator(), g = x.createGain(), d = x.createMediaStreamDestination(); g.gain.value = 0.4; o.connect(g).connect(d); o.start(); await x.resume(); return d.stream; }; (window as any).said = []; setInterval(() => document.querySelectorAll('.toast').forEach((t) => { const s = (window as any).said, x = t.textContent; if (!s.includes(x)) s.push(x); }), 150); };
const prime = async (ctx: BrowserContext) => { await ctx.addInitScript(reach); await ctx.addInitScript(mic); };
const cold = async (page: Page, slug: string) => { await page.goto(`/#/${slug}`); await expect(page.locator('#splash')).toHaveCount(0, { timeout: WAIT }); await page.locator('.ms').first().waitFor({ timeout: WAIT }); await page.waitForTimeout(2500); };
const tap = async (page: Page, name: string) => { await page.goto('/#/'); await expect(page.locator('#splash')).toHaveCount(0, { timeout: WAIT }); await page.waitForTimeout(800); await page.locator('.ask-box input:not([type=file])').fill(name); await page.waitForTimeout(700); await page.keyboard.press('Enter'); await page.locator('.ms').first().waitFor({ timeout: WAIT }); await page.waitForTimeout(4000); };
const close = async (page: Page) => { const b = page.locator('[role=dialog]').getByRole('button', { name: 'Close' }); if (await b.count()) await b.first().click(); };
/** What the person sees. */
const seen = (page: Page, of: 'A' | 'S' = 'A') => page.evaluate((of) => { const a = of === 'A' ? window.A() : window.S(), p = a?.project; return JSON.stringify({ label: document.querySelector('.pj-open')?.getAttribute('aria-label'), listOfProjects: !!document.querySelector('.pj-list'), clips: of === 'A' ? p?.tracks.flatMap((t: any) => t.clips).length : p?.clips.length, muted: of === 'A' ? p?.tracks.some((t: any) => t.muted) : undefined, texts: of === 'S' ? p?.texts.length : undefined, said: (window as any).said }); }, of);
/** What is stored. */
const kept = (page: Page) => page.evaluate(async () => { const d = await new Promise<IDBDatabase>((ok, no) => { const r = indexedDB.open('jpxo-projects', 1); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }), t = d.transaction(['list', 'body', 'files']), all = <T,>(r: IDBRequest<T>) => new Promise<T>((ok) => { r.onsuccess = () => ok(r.result); }), l = (await all(t.objectStore('list').getAll())) as any[], out = []; for (const m of l) { const b = (await all(t.objectStore('body').get(m.id))) as any; out.push(`${m.kind} "${m.name}" clips ${m.kind === 'audio' ? b.project.tracks.flatMap((k: any) => k.clips).length : b.project.clips.length} muted ${m.kind === 'audio' ? b.project.tracks.some((k: any) => k.muted) : '-'} texts ${b.project.texts?.length ?? '-'} earlier versions ${m.backs?.length ?? 0}`); } d.close(); return out; });
const saved = (page: Page) => expect(page.locator('.pj-open').first()).toHaveClass(/is-saved/, { timeout: WAIT });
const bring = async (page: Page, f: string) => { await page.locator('.ms input[type=file][multiple]').first().setInputFiles(f); await expect.poll(() => page.evaluate(() => window.A().project.tracks.flatMap((t: any) => t.clips).length), { timeout: 40_000 }).toBeGreaterThan(0); };
const mute = (page: Page) => page.evaluate(() => { const a = window.A(); a.patchTrack(a.project.tracks[0].id, { muted: true }); });
const kill = async (page: Page) => { const c = await page.context().newCDPSession(page); await Promise.race([c.send('Page.crash').catch(() => undefined), new Promise((r) => setTimeout(r, 1500))]); await Promise.race([page.close().catch(() => undefined), new Promise((r) => setTimeout(r, 2000))]); };
const say = (id: string, ...l: unknown[]) => console.log(`CASE ${id} | ${l.map((x) => (typeof x === 'string' ? x : JSON.stringify(x))).join(' | ')}`);
test.beforeEach(({ context }) => prime(context));
const rec = (page: Page) => page.locator('.ms-rec').first();

test('a sound left in the workspace, studio opened again from the home page', async ({ page, context }) => {
  await page.goto('/#/'); await expect(page.locator('#splash')).toHaveCount(0, { timeout: WAIT }); await page.waitForTimeout(800); await page.locator('input[type=file]').first().setInputFiles(file('tone.wav')); await page.waitForTimeout(1500);
  await tap(page, 'audio studio'); await close(page); await expect.poll(() => page.evaluate(() => window.A()?.project.tracks.length), { timeout: WAIT }).toBeGreaterThan(0);
  await page.evaluate(() => { const a = window.A(), k = a.project.tracks[0]; a.setFx(k.id, () => [{ id: 'gg', kind: 'gain', on: true, p: { gain: -4, width: 1, flip: 0 } }]); a.putKeys([{ at: { home: k.id, dev: 'gg' }, id: 'gain', keys: [{ t: 0, v: -12, how: 'line' }, { t: 1, v: 0, how: 'line' }] }]); }).catch((e) => say('keys', String(e)));
  await page.waitForTimeout(500); await mute(page); await page.waitForTimeout(3000); await saved(page); const fx = (p: Page) => p.evaluate(() => { const l = window.A()?.project.tracks ?? []; return { fx: l.flatMap((t: any) => t.fx).length, curves: l.flatMap((t: any) => t.fx).filter((d: any) => d.keys?.gain?.length === 2).length, tracks: l.length }; });
  const worked = [await seen(page), await fx(page), await kept(page)]; const two = await context.newPage(); await page.close(); await tap(two, 'audio studio'); await two.waitForTimeout(3000); fs.mkdirSync('shots', { recursive: true }); await two.screenshot({ path: 'shots/again.png' }); say('REOPEN', 'worked', worked, 'opened again from home', await seen(two), await fx(two), 'stored', await kept(two));
});
