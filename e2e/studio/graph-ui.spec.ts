import { type Page } from '@playwright/test';
import { save } from './files';
import { ALL, at, choose, dropOn, expect, finger, menu, shut, still, test, undo } from './kit';

/* The graph as a hand meets it: on a desktop, on a phone held upright, and on one lying down. */
type Node = { id: string; [k: string]: unknown };
const THREE: Node[] = [{ id: 'a', v: { 'gain.y': 1.2 }, from: ['in'] }, { id: 'b', v: {}, fx: 'invert', from: ['a'] }, { id: 'c', v: { sat: 0.4 }, from: ['b'], out: true }];
const lay = (page: Page, l: Node[], board = 'nodes', id?: string) => page.evaluate(({ l, board, id }) => { const s = window.S(); s.onNodes(id ?? s.project.clips.at(-1).id, () => l, `l${Math.random()}`, board); }, { l, board, id });
const show = async (page: Page, mode: 'nodes' | 'whole' = 'nodes') => { await page.evaluate((mode) => window.S().show('nodes', { mode }), mode); await page.locator('.ng-view:visible').first().waitFor(); await page.waitForTimeout(500); };
const nodes = (page: Page) => page.evaluate(() => (window.S().project.clips.at(-1).nodes ?? []).map((n: any) => ({ id: n.id, from: n.from ?? null, fx: n.fx, num: n.num, kind: n.kind, off: !!n.off, out: !!n.out, v: n.v })));
const ids = async (page: Page) => (await nodes(page)).map((n: any) => n.id);
const count = (page: Page, n: number) => expect.poll(async () => (await ids(page)).length).toBe(n);
const box = (page: Page, id: string) => page.locator(`.ng-node[data-node="${id}"]`).first();
const blank = async (page: Page) => { const v = page.locator('.ng-view:visible').first(), r = (await v.boundingBox())!; await v.dispatchEvent('contextmenu', { bubbles: true, cancelable: true, clientX: r.x + r.width - 24, clientY: r.y + r.height - 24 }); };
const start = async (page: Page, l = THREE) => { page.setDefaultTimeout(12_000); await still(page); await lay(page, l); await show(page); };
/** Closes the menu, and nothing but the menu: on a phone the same key closes the editor. */
const away = async (page: Page) => { for (let i = 0; i < 4 && (await page.locator('[role=menu]:popover-open').count()); i++) { await page.keyboard.press('Escape'); await page.waitForTimeout(250); } };
const seen = (page: Page) => page.evaluate(() => window.seen(0.5, 0.5).slice(0, 3));
const redo = async (page: Page) => { await page.locator('button[aria-label^="Redo"]:visible').first().click(); await page.waitForTimeout(300); };
/** Every open menu lies within the screen. */
const onScreen = async (page: Page, what: string) => { await page.locator('[role=menu]').first().waitFor(); await page.waitForTimeout(250); const bad = await page.locator('[role=menu]').evaluateAll((l) => l.map((m) => m.getBoundingClientRect()).filter((r) => r.left < -1 || r.top < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1).map((r) => `${r.left},${r.top} to ${r.right},${r.bottom}`)); expect(bad, what).toEqual([]); };

at(ALL, () => {
  test('menus of a node, a wire and the empty space stay on the screen', async ({ vid: page }) => {
    await start(page); await menu(page, box(page, 'a')); await onScreen(page, 'a node'); await choose(page, 'Add a node'); await onScreen(page, 'things to add'); await away(page);
    await page.locator('g[data-wire]').nth(1).evaluate((g) => { const r = g.getBoundingClientRect(); g.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: r.x + r.width / 2, clientY: r.y + r.height / 2 })); }); await onScreen(page, 'a wire'); await away(page); await blank(page); await onScreen(page, 'empty space');
  });
  test('undo goes all the way back, and redo all the way forward', async ({ vid: page }) => {
    await start(page); const steps: string[] = [JSON.stringify(await nodes(page))], step = async (...names: string[]) => { await menu(page, box(page, 'a'), ...names); await expect.poll(async () => JSON.stringify(await nodes(page))).not.toBe(steps.at(-1)); steps.push(JSON.stringify(await nodes(page))); await page.waitForTimeout(700); };
    await step('Duplicate'); await step('On'); await step('Add a node', 'Next to the chosen one', 'Serial, after this one'); await step('Delete');
    for (let i = steps.length - 2; i >= 0; i--) { await undo(page); await expect.poll(async () => JSON.stringify(await nodes(page)), { message: `back to ${i}` }).toBe(steps[i]); } for (let i = 1; i < steps.length; i++) { await redo(page); await expect.poll(async () => JSON.stringify(await nodes(page)), { message: `forward to ${i}` }).toBe(steps[i]); }
  });
  test('taking a node out joins its two sides', async ({ vid: page }) => { await start(page); await menu(page, box(page, 'b'), 'Delete'); await count(page, 2); await expect.poll(async () => (await nodes(page)).find((n: any) => n.id === 'c').from).toEqual(['a']); });
  test('a wire is taken off, and the picture follows', async ({ vid: page }) => { await start(page); const was = await seen(page); await page.locator('g[data-wire^="b>c"]').first().evaluate((g) => { const r = g.getBoundingClientRect(); g.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: r.x + r.width / 2, clientY: r.y + r.height / 2 })); }); await choose(page, 'Remove this wire'); await expect.poll(async () => (await nodes(page)).find((n: any) => n.id === 'c').from).not.toEqual(['b']); await expect.poll(() => seen(page)).not.toEqual(was); await undo(page); await expect.poll(() => seen(page)).toEqual(was); });
  test('"Show all nodes" brings a big graph into view', async ({ vid: page }) => {
    await start(page, Array.from({ length: 30 }, (_, i) => ({ id: `n${i}`, v: {}, from: [i ? `n${i - 1}` : 'in'], ...(i === 29 && { out: true }) }))); await page.locator('button[aria-label="Show all nodes"]:visible').first().evaluate((b) => (b as HTMLElement).click()); await page.waitForTimeout(700);
    const out = await page.evaluate(() => { const v = [...document.querySelectorAll('.ng-view')].find((x) => (x as HTMLElement).offsetWidth)!.getBoundingClientRect(); return [...document.querySelectorAll('.ng-node[data-node^=n]')].map((n) => n.getBoundingClientRect()).filter((r) => r.left < v.left - 2 || r.right > v.right + 2 || r.top < v.top - 2 || r.bottom > v.bottom + 2).length; }); expect(out).toBe(0);
  });
  test('a graph is saved in the file and comes back the same', async ({ vid: page }) => {
    await start(page); await lay(page, [{ id: 'n1', num: 'wave', v: { 'u.wave.rate': 2 } }], 'nums'); await page.evaluate(() => { const s = window.S(); s.feed(s.project.clips[0].id, 'n:a:sat', 'n1'); }); const was = await page.evaluate(() => { const c = window.S().project.clips[0]; return JSON.stringify([c.nodes, c.nums, c.drives]); }); await shut(page); await page.evaluate(() => window.S().select(null)); await page.waitForTimeout(300); const f = await save(page); expect(f.name).toMatch(/\.jpxo$/);
    await lay(page, [{ id: 'z', v: {}, from: ['in'], out: true }]); await page.waitForTimeout(300); await page.locator('input[type=file]').first().waitFor({ state: 'attached' }); await dropOn(page, '.ms', { name: f.name, type: '', bytes: f.b }); await expect.poll(() => page.evaluate(() => { const c = window.S().project.clips[0]; return JSON.stringify([c?.nodes, c?.nums, c?.drives]); }), { timeout: 15_000 }).toBe(was);
  });
  test('a new wheels node opens large enough to use', async ({ vid: page }) => {
    await start(page); await menu(page, box(page, 'c'), 'Add a node', 'Colour tool', 'Wheels'); await count(page, 4); await page.waitForTimeout(600); const its = await page.evaluate(() => window.S().project.clips.at(-1).nodes.find((n: any) => n.tool === 'wheels')); expect(its.open).toBe(true);
    const z = await box(page, its.id).evaluate((n) => n.getBoundingClientRect().width / (n as HTMLElement).offsetWidth); expect(z).toBeGreaterThan(0.5); const b = (await box(page, its.id).boundingBox())!, v = (await page.locator('.ng-view:visible').first().boundingBox())!; expect(b.x).toBeGreaterThanOrEqual(v.x - 1); expect(b.x + b.width).toBeLessThanOrEqual(v.x + v.width + 1);
  });
  test('the buttons of the graph can be reached', async ({ vid: page }) => {
    await start(page); for (const name of ['Show all nodes', 'Zoom in', 'Zoom out']) { const b = page.locator(`button[aria-label="${name}"]:visible`).first(); if (!(await b.count())) continue; expect(await b.evaluate((b) => { const r = b.getBoundingClientRect(), hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return b === hit || b.contains(hit); }), name).toBe(true); }
  });
});

at(['upright', 'sideways'], () => {
  test('a finger moves the graph without changing it', async ({ vid: page }) => {
    await start(page); const was = JSON.stringify(await nodes(page)), f = await finger(page), r = (await page.locator('.ng-view:visible').first().boundingBox())!, place = () => page.locator('.ng-world').first().evaluate((w) => w.getBoundingClientRect().x), x = await place(); await f.swipe(r.x + r.width - 24, r.y + 24, -90, 20); await expect.poll(place).not.toBe(x); expect(JSON.stringify(await nodes(page))).toBe(was);
  });
  test('a finger held on a node opens its menu', async ({ vid: page }) => { await start(page); const b = (await box(page, 'b').boundingBox())!, v = (await page.locator('.ng-view:visible').first().boundingBox())!, f = await finger(page); const x = Math.min(v.x + v.width - 12, Math.max(v.x + 12, b.x + b.width / 2)), y = Math.min(v.y + v.height - 12, Math.max(v.y + 12, b.y + 10)); await f.swipe(x, y, 0, 0, 800); await onScreen(page, 'the menu under a finger'); });
});

test('keys: remove, off, copy, paste and double', async ({ vid: page }) => {
  await start(page); const pick = async (id: string) => { await box(page, id).locator('.ng-b').first().click({ position: { x: 30, y: 8 } }); await page.waitForTimeout(150); };
  await pick('b'); await page.keyboard.press('d'); await expect.poll(async () => (await nodes(page))[1].off).toBe(true); await page.keyboard.press('d'); await expect.poll(async () => (await nodes(page))[1].off).toBe(false); await page.keyboard.press('Control+d'); await count(page, 4); await undo(page); await count(page, 3); await pick('b'); await page.keyboard.press('Control+c'); await page.keyboard.press('Control+v'); await count(page, 4); expect(new Set(await ids(page)).size).toBe(4); await undo(page); await count(page, 3); await pick('b'); await page.keyboard.press('Delete'); await count(page, 2); expect((await nodes(page)).find((n: any) => n.id === 'c').from).toEqual(['a']);
});
test('both halves of a cut clip keep the graph, and go their own ways', async ({ vid: page }) => {
  await start(page); await page.evaluate(() => { const s = window.S(); s.setKeys({ kind: 'clip', id: s.project.clips[0].id }, 'n:a:sat', [{ t: 0, v: 0 }, { t: 4, v: 2 }]); window.S().engine.seek(2); }); await page.waitForTimeout(300); await page.evaluate(() => window.S().split()); await expect.poll(() => page.evaluate(() => window.S().project.clips.length)).toBe(2); const two = () => page.evaluate(() => window.S().project.clips.map((c: any) => c.nodes.length)); expect(await two()).toEqual([3, 3]); await lay(page, [{ id: 'z', v: {}, from: ['in'], out: true }], 'nodes', await page.evaluate(() => window.S().project.clips[0].id)); await expect.poll(two).toEqual([1, 3]);
  expect(await page.evaluate(() => window.S().project.clips.every((c: any) => Object.values(c.keys ?? {}).flat().every((k: any) => Number.isFinite(k.t) && Number.isFinite(k.v))))).toBe(true);
});
test('the same graph does the same on a clip and on the whole video', async ({ vid: page }) => {
  await still(page, '#4080c0'); const plain = await seen(page); await lay(page, THREE); await expect.poll(() => seen(page)).not.toEqual(plain); await page.waitForTimeout(300); const clip = await seen(page); await lay(page, [{ id: 'q', v: {}, from: ['in'], out: true }]); await lay(page, THREE, 'nodes', 'whole'); await page.waitForTimeout(500); const whole = await seen(page); whole.forEach((x, i) => expect(Math.abs(x - clip[i])).toBeLessThanOrEqual(3)); await show(page, 'whole'); await expect(box(page, 'b')).toBeVisible();
});
test('a text has a graph of its own', async ({ vid: page }) => {
  await still(page); await page.evaluate(() => window.S().addText({ text: 'Hello', font: 'Lexend', size: 80, color: '#ffffff', x: 0, y: 0 })); await expect.poll(() => page.evaluate(() => window.S().project.texts.length)).toBe(1); const id = await page.evaluate(() => window.S().project.texts[0].id); await lay(page, THREE, 'nodes', id); await page.evaluate((id) => window.S().select({ kind: 'text', id }), id); await show(page); await expect(box(page, 'b')).toBeVisible(); expect(await page.evaluate(() => [window.S().project.texts[0].nodes.length, window.S().project.clips[0].nodes?.length ?? 0])).toEqual([3, 0]);
});
test('a picture dropped into the graph is a node in it', async ({ vid: page }) => {
  await start(page); const b = await page.evaluate(async () => [...new Uint8Array(await (await window.paint('#00ff00', 64, 36, 'x.png')).arrayBuffer())]); await dropOn(page, '.ng-view', { name: 'green.png', type: 'image/png', bytes: Uint8Array.from(b) }); await expect.poll(async () => (await nodes(page)).filter((n: any) => n.kind === 'source').length).toBe(1); expect(await page.evaluate(() => { const s = window.S(), n = s.project.clips[0].nodes.find((x: any) => x.kind === 'source'); return [s.project.clips.length, s.byId.has(n.asset)]; })).toEqual([1, true]);
});
test('a graph is full at 128 nodes, and says so instead of breaking', async ({ vid: page }) => {
  await start(page, Array.from({ length: 128 }, (_, i) => ({ id: `n${i}`, v: {}, from: [i ? `n${i - 1}` : 'in'], ...(i === 127 && { out: true }) }))); await menu(page, box(page, 'n0')); const add = page.locator('[role^=menuitem]').filter({ hasText: /^\s*Duplicate/ }).last(); if (await add.isEnabled()) await add.click(); await page.waitForTimeout(400); expect((await ids(page)).length).toBe(128); await away(page); await menu(page, box(page, 'n0'), 'Delete'); await count(page, 127);
});
test('a clip that is copied takes its graph along', async ({ vid: page }) => { await start(page); await page.evaluate(() => { const s = window.S(); s.select({ kind: 'clip', id: s.project.clips[0].id }); }); await page.waitForTimeout(100); await page.evaluate(() => window.S().copy()); await expect.poll(() => page.evaluate(() => window.S().project.clips.map((c: any) => c.nodes?.length))).toEqual([3, 3]); });
test('the graph is still there when the page is loaded again', async ({ vid: page }) => { await start(page); await page.waitForTimeout(2500); await page.reload(); await expect.poll(() => page.evaluate(() => window.S?.()?.project?.clips?.[0]?.nodes?.length ?? 0), { timeout: 20_000 }).toBe(3); });
