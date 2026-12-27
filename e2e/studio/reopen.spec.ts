import { type Page } from '@playwright/test';
import { file, wav } from '../fixtures';
import { expect, reach, test } from './kit';

/* A file that stays in the workspace is handed to a studio again after every refresh. What was made of it goes on then, and nothing begins anew behind anyone's back. */
test.describe.configure({ timeout: 150_000 }); const LONG = { timeout: 30_000 };
type Which = 'audio' | 'video'; const key = { audio: 'A', video: 'S' } as const;
const sound = (name: string, hz: number) => ({ name, mimeType: 'audio/wav', buffer: wav(1.5, { hz }) });
/** The front page after a refresh, as on another day. */
const home = async (page: Page, at = '') => { await page.goto(`/#/${at}`); await page.waitForTimeout(500); await page.reload(); await expect(page.locator('#splash')).toHaveCount(0, LONG); await page.waitForTimeout(600); };
const attach = async (page: Page, ...f: Parameters<ReturnType<Page['locator']>['setInputFiles']>[0][]) => { for (const x of f) await page.locator('input[type=file]').first().setInputFiles(x); await page.waitForTimeout(800); };
const tap = async (page: Page, name: string) => { await page.goto('/#/'); await page.waitForTimeout(500); await page.locator('.ask-box input:not([type=file])').fill(name); await page.waitForTimeout(700); await page.keyboard.press('Enter'); await expect(page).toHaveURL(new RegExp(`${name.replace(' ', '-')}$`)); await expect(page.locator('.ms').first()).toBeVisible(LONG); };
const saved = (page: Page) => expect(page.locator('.pj-open').first()).toHaveClass(/is-saved/, LONG);
/** How many clips are on the desk, and the name of the first track or text, which stands for the work done. */
const desk = (page: Page) => page.evaluate(() => { /* The video studio has a sound desk as well. */ const s = window.S?.()?.project, a = s ? null : window.A?.()?.project; return a ? [a.tracks.flatMap((t: any) => t.clips).length, a.tracks.flatMap((t: any) => t.fx.map((d: any) => d.p.gain))[0] ?? 0] : s ? [s.clips.length, s.texts[0]?.text ?? 0] : null; });
const has = (page: Page, ...v: unknown[]) => expect.poll(() => desk(page), LONG).toEqual(v);
const work = async (page: Page, of: Which, mark: number | string) => {
  await page.evaluate(([of, mark]) => { if (of === 'A') { const a = window.A(), k = a.project.tracks[0]; a.setFx(k.id, () => [{ id: 'gg', kind: 'gain', on: true, p: { gain: mark, width: 1, flip: 0 } }]); a.putKeys([{ at: { home: k.id, dev: 'gg' }, id: 'gain', keys: [{ t: 0, v: -12, how: 'line' }, { t: 1, v: 0, how: 'line' }] }]); } else window.S().addText({ text: mark, size: 80, font: 'Lexend', color: '#ffffff', box: '', outline: '', align: 'center', motion: 'none', x: 0, y: 0, rotation: 0 }); }, [key[of], mark] as const);
  await page.waitForTimeout(1200); await saved(page);
};
/** The projects as they are stored, the newest first. */
const list = (page: Page, change?: 'old') => page.evaluate(async (change) => {
  const d = await new Promise<IDBDatabase>((ok, no) => { const r = indexedDB.open('jpxo-projects', 1); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }), t = d.transaction(['list'], 'readwrite'), s = t.objectStore('list'), l = await new Promise<any[]>((ok) => { const r = s.getAll(); r.onsuccess = () => ok(r.result); }), done = new Promise<void>((ok) => { t.oncomplete = () => ok(); });
  if (change) l.forEach(({ from: _, ...m }) => s.put(m, m.id)); await done; d.close(); return l.sort((a, b) => b.changed - a.changed).map((m) => ({ name: m.name as string, from: m.from as number[] | undefined }));
}, change);
const projects = (page: Page, n: number) => expect.poll(async () => (await list(page)).length, LONG).toBe(n);
const picker = async (page: Page) => { await page.locator('.pj-open').first().click(); await expect(page.locator('.pj-list')).toBeVisible(LONG); };
/** Opens the project that is not open, and waits until it is there. */
const swap = async (page: Page) => { await page.locator('.pj-card:not(.is-open) .pj-pic').click(); await expect(page.locator('.pj-list')).toHaveCount(0, LONG); };
const MARK = { audio: [-4, -7], video: ['one', 'two'] } as const;

test.beforeEach(async ({ page }) => { await page.addInitScript(reach); await page.goto('/#/'); await expect(page.locator('#splash')).toHaveCount(0, LONG); });

for (const of of ['audio', 'video'] as const) {
  const first = of === 'audio' ? file('tone.wav') : file('photo.png'), [one, two] = MARK[of], go = (page: Page) => tap(page, `${of} studio`);
  test(`${of}: what was made of a file goes on after a refresh, again and again`, async ({ page }) => {
    await attach(page, first); await go(page); await has(page, 1, 0); await work(page, of, one);
    for (let i = 0; i < 3; i++) { await home(page); await go(page); await has(page, 1, one); await saved(page); await projects(page, 1); }
    if (of === 'audio') expect(await page.evaluate(() => window.A().project.tracks[0].fx[0].keys.gain.length)).toBe(2);
    // A refresh inside the studio, then out and in again.
    await page.reload(); await has(page, 1, one); await go(page); await has(page, 1, one); await projects(page, 1);
  });
  test(`${of}: a project from before says nothing about its file and is still found by it`, async ({ page }) => {
    await attach(page, first); await go(page); await has(page, 1, 0); await work(page, of, one); await page.goto('/#/'); await page.waitForTimeout(1500); expect((await list(page))[0].from).toHaveLength(1); await list(page, 'old'); expect((await list(page))[0].from).toBeUndefined();
    await home(page); await go(page); await has(page, 1, one); await projects(page, 1);
  });
  test(`${of}: a deleted project stays deleted, and the file begins a new one`, async ({ page }) => {
    await attach(page, first); await go(page); await has(page, 1, 0); await work(page, of, one); await picker(page); await page.locator('.pj-card').getByRole('button', { name: /^More for/ }).click(); await page.locator('[role^=menuitem]').filter({ hasText: /^\s*Delete/ }).last().click(); await page.locator('[role^=menuitem]').filter({ hasText: 'Delete it for good' }).click(); await projects(page, 0);
    await home(page); await go(page); await has(page, 1, 0); await projects(page, 1);
  });
  test(`${of}: of several projects made from one file the last one worked on opens`, async ({ page }) => {
    await attach(page, first); await go(page); await has(page, 1, 0); await work(page, of, one); await picker(page); await page.locator('.pj-card').getByRole('button', { name: /^More for/ }).click(); await page.locator('[role^=menuitem]').filter({ hasText: /^\s*Duplicate/ }).click(); await projects(page, 2);
    await swap(page); await has(page, 1, one); if (of === 'audio') await work(page, of, two); else { await page.evaluate(() => { const s = window.S(); s.onText(s.project.texts[0].id, { text: 'two' }); }); await page.waitForTimeout(1200); await saved(page); }
    await home(page); await go(page); await has(page, 1, two);
    // Working on the first one again makes that the one to go on with.
    await picker(page); await swap(page); await has(page, 1, one); if (of === 'audio') await page.evaluate(() => { const a = window.A(); a.patchTrack(a.project.tracks[0].id, { muted: true }); }); else await page.evaluate(() => { const s = window.S(); s.onText(s.project.texts[0].id, { size: 90 }); }); await page.waitForTimeout(1200); await saved(page);
    await home(page); await go(page); await has(page, 1, one); await projects(page, 2);
  });
  test(`${of}: a new project from the folder button is empty and is left alone`, async ({ page }) => {
    await attach(page, first); await go(page); await has(page, 1, 0); await work(page, of, one); await home(page); await go(page); await has(page, 1, one);
    await picker(page); await page.locator('.pj-new').click(); await has(page, 0, 0); await page.waitForTimeout(1000); await projects(page, 1);
    // The same file taken into it by hand makes it the last one made from that file.
    await page.locator('.ms input[type=file][multiple]').first().setInputFiles(first); if (of === 'video') { await expect.poll(() => page.evaluate(() => window.S().assets.length), LONG).toBe(1); await page.evaluate(() => { const s = window.S(); if (!s.project.clips.length) s.place(s.assets); }); }
    await has(page, 1, 0); await page.waitForTimeout(1200); await saved(page); await projects(page, 2);
  });
}

test('another file of the same name and length is not mistaken for the first', async ({ page }) => {
  await attach(page, sound('song.wav', 440)); await tap(page, 'audio studio'); await has(page, 1, 0); await work(page, 'audio', -4);
  await home(page, 'files'); await page.getByRole('button', { name: 'Remove song.wav' }).click(); await page.waitForTimeout(800); await attach(page, sound('song.wav', 880)); await tap(page, 'audio studio'); await has(page, 1, 0); await projects(page, 2);
  // And from here on it is the new one that goes on.
  await work(page, 'audio', -7); await home(page); await tap(page, 'audio studio'); await has(page, 1, -7); await projects(page, 2);
});
test('a file under a new name is still the same one', async ({ page }) => {
  await attach(page, sound('song.wav', 440)); await tap(page, 'audio studio'); await has(page, 1, 0); await work(page, 'audio', -4); await page.goto('/#/'); await page.waitForTimeout(800);
  await page.evaluate(async () => { const d = await new Promise<IDBDatabase>((ok) => { const r = indexedDB.open('jpxo-files', 1); r.onsuccess = () => ok(r.result); }), t = d.transaction(['files'], 'readwrite'), s = t.objectStore('files'); await new Promise<void>((ok) => { const c = s.openCursor(); c.onsuccess = () => { const f = c.result!.value as File; c.result!.update(new File([f], 'other name.wav', { type: f.type })); }; t.oncomplete = () => ok(); }); d.close(); });
  await home(page); await tap(page, 'audio studio'); await has(page, 1, -4); await projects(page, 1);
});
test('a new sound beside it begins a project with both, and that one goes on next time', async ({ page }) => {
  await attach(page, sound('one.wav', 440)); await tap(page, 'audio studio'); await has(page, 1, 0); await work(page, 'audio', -4);
  await home(page); await attach(page, sound('two.wav', 660)); await tap(page, 'audio studio'); await has(page, 2, 0); await work(page, 'audio', -7); await projects(page, 2);
  await home(page); await tap(page, 'audio studio'); await has(page, 2, -7); await projects(page, 2);
  // The first project has not changed.
  await picker(page); await swap(page); await has(page, 1, -4);
});
test('a picture beside a sound does not count in the audio studio', async ({ page }) => {
  await attach(page, sound('one.wav', 440)); await tap(page, 'audio studio'); await has(page, 1, 0); await work(page, 'audio', -4); await home(page); await attach(page, file('photo.png')); await tap(page, 'audio studio'); await has(page, 1, -4); await projects(page, 1);
  // With the sound gone and only the picture there, the projects are shown instead of an empty desk.
  await home(page, 'files'); await page.getByRole('button', { name: 'Remove one.wav' }).click(); await page.waitForTimeout(800); await home(page); await page.locator('.toolbox').click(); await page.locator('.sheet').getByRole('button', { name: /^Audio Studio/ }).first().click(); await expect(page).toHaveURL(/audio-studio$/); await expect(page.locator('.pj-card')).toHaveCount(1, LONG);
});
test('a renamed project keeps its name and is found', async ({ page }) => {
  await attach(page, sound('one.wav', 440)); await tap(page, 'audio studio'); await has(page, 1, 0); await work(page, 'audio', -4); await home(page); await tap(page, 'audio studio'); await has(page, 1, -4);
  await picker(page); await page.locator('.pj-new').click(); await has(page, 0, 0); await picker(page); await page.locator('.pj-card h3').dblclick(); await page.locator('.pj-card input').fill('My mix'); await page.keyboard.press('Enter'); await expect(page.locator('.pj-card h3')).toHaveText('My mix');
  await home(page); await tap(page, 'audio studio'); await has(page, 1, -4); expect((await list(page)).map((m) => m.name)).toEqual(['My mix']);
});
test('a project file in the workspace is brought in once, not after every refresh', async ({ page }) => {
  await attach(page, sound('one.wav', 440)); await tap(page, 'audio studio'); await has(page, 1, 0); await work(page, 'audio', -4); await picker(page); await page.locator('.pj-card').getByRole('button', { name: /^More for/ }).click();
  const [d] = await Promise.all([page.waitForEvent('download'), page.locator('[role^=menuitem]').filter({ hasText: 'Save as a file' }).click()]), at = await d.path(), { readFile } = await import('node:fs/promises'), b = await readFile(at); expect(b.toString('latin1')).not.toContain('"from":[');
  await home(page, 'files'); await page.getByRole('button', { name: 'Remove one.wav' }).click(); await page.waitForTimeout(800); await attach(page, { name: 'one.jpxo', mimeType: '', buffer: b }); await expect(page.locator('.ms').first()).toBeVisible(LONG); await has(page, 1, -4); await projects(page, 2); await work(page, 'audio', -7);
  await home(page); await tap(page, 'audio studio'); await has(page, 1, -7); await projects(page, 2);
});
test('the same sound goes on in each studio on its own', async ({ page }) => {
  await attach(page, sound('one.wav', 440)); await tap(page, 'audio studio'); await has(page, 1, 0); await work(page, 'audio', -4); await home(page); await tap(page, 'video studio'); await has(page, 0, 0); await expect.poll(() => page.evaluate(() => window.S().project.audios.length), LONG).toBe(1); await work(page, 'video', 'one');
  await home(page); await tap(page, 'audio studio'); await has(page, 1, -4); await home(page); await tap(page, 'video studio'); await has(page, 0, 'one'); await projects(page, 2);
});
test('two tabs from the same workspace go on together in the one project', async ({ page, context }) => {
  await attach(page, sound('one.wav', 440)); await tap(page, 'audio studio'); await has(page, 1, 0); await work(page, 'audio', -4);
  const other = await context.newPage(); await other.addInitScript(reach); await other.goto('/#/'); await expect(other.locator('#splash')).toHaveCount(0, LONG); await tap(other, 'audio studio'); await has(other, 1, -4); await projects(other, 1); await other.close();
});
test('a picture in the image studio leaves the workspace, and the design stays in the list', async ({ page }) => {
  await attach(page, file('photo.png')); await tap(page, 'image studio'); await projects(page, 1); await saved(page); await home(page, 'files'); await expect(page.getByRole('button', { name: 'Remove photo.png' })).toHaveCount(0); await tap(page, 'image studio'); await expect(page.locator('.pj-card')).toHaveCount(1, LONG);
  // Handed over once more it is a new design, as before.
  await home(page); await attach(page, file('photo.png')); await tap(page, 'image studio'); await projects(page, 2);
});
for (const slug of ['pdf', 'document', 'sheet', 'slides', 'vector']) test(`${slug} studio: goes on with what was open after a refresh`, async ({ page }) => {
  await page.goto(`/#/${slug}-studio`); await expect(page.locator('.ms').first()).toBeVisible(LONG); await page.waitForTimeout(1500); await page.locator('.ms input[type=file]').first().setInputFiles(file('photo.png')); await projects(page, 1); await saved(page); await page.waitForTimeout(800);
  await page.reload(); await expect(page.locator('.ms').first()).toBeVisible(LONG); await saved(page); await projects(page, 1); await expect(page.locator('.pj-list')).toHaveCount(0);
});
test('@stress forty projects from before and a long sound: the right one opens', async ({ page }) => {
  await attach(page, sound('one.wav', 440), { name: 'long.wav', mimeType: 'audio/wav', buffer: wav(40) }); await home(page, 'files'); await page.getByRole('button', { name: 'Remove one.wav' }).click(); await page.waitForTimeout(800); await tap(page, 'audio studio'); await has(page, 1, 0); await work(page, 'audio', -4); await page.goto('/#/'); await page.waitForTimeout(1500);
  await page.evaluate(async () => { const d = await new Promise<IDBDatabase>((ok) => { const r = indexedDB.open('jpxo-projects', 1); r.onsuccess = () => ok(r.result); }), t = d.transaction(['list', 'body', 'files'], 'readwrite'), all = <T,>(r: IDBRequest<T>) => new Promise<T>((ok) => { r.onsuccess = () => ok(r.result); }), [m] = (await all(t.objectStore('list').getAll())) as any[], b = await all(t.objectStore('body').get(m.id)), id = Object.keys(m.files)[0], f = (await all(t.objectStore('files').get(id))) as any;
    // As large as the first, under another name or of another day, and begun later.
    for (let i = 0; i < 40; i++) { const k = `f${i}`; t.objectStore('files').put({ at: Date.now(), file: new File([f.file], i % 2 ? 'long.wav' : `n${i}.wav`, { type: 'audio/wav', lastModified: 1000 + i }) }, k); t.objectStore('list').put({ ...m, from: undefined, id: `p${i}`, name: `p${i}`, made: m.made + 1000 + i, changed: m.changed + 1000 + i, files: { [k]: m.files[id] } }, `p${i}`); t.objectStore('body').put(b, `p${i}`); }
    const { from: _, ...bare } = m; t.objectStore('list').put(bare, m.id); await new Promise<void>((ok) => { t.oncomplete = () => ok(); }); d.close(); });
  await projects(page, 41); await home(page); await tap(page, 'audio studio'); await has(page, 1, -4); await projects(page, 41); expect(await page.locator('.pj-open').first().getAttribute('aria-label')).toContain('Saved');
});
