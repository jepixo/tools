import { type Page } from '@playwright/test';
import { ALL, KEYS, at, expect, finger, press, shut, still, test, undo } from './kit';

/* What all studios share: the way out, the dropdowns, the desktop's workspaces, and how nodes are added and worked on. */
type Node = { id: string; [k: string]: unknown };
const THREE: Node[] = [{ id: 'a', v: { 'gain.y': 1.2 }, tool: 'wheels', from: ['in'] }, { id: 'b', v: {}, fx: 'invert', from: ['a'] }, { id: 'c', v: { sat: 0.4 }, tool: 'curves', from: ['b'], out: true }];
const lay = (page: Page, l: Node[]) => page.evaluate((l) => { const s = window.S(); s.onNodes(s.project.clips.at(-1).id, () => l, `l${Math.random()}`, 'nodes'); }, l);
const nodes = (page: Page): Promise<any[]> => page.evaluate(() => window.S().project.clips.at(-1).nodes ?? []);
const start = async (page: Page, l = THREE) => { page.setDefaultTimeout(12_000); await still(page); await lay(page, l); await page.evaluate(() => window.S().show('nodes', { mode: 'nodes' })); await page.locator('.ng-view:visible').first().waitFor(); await page.waitForTimeout(500); };
const view = (page: Page) => page.locator('.ng-view:visible').first(), box = (page: Page, id: string) => page.locator(`.ng-node[data-node="${id}"]:visible`).first();
const area = async (page: Page) => (await view(page).boundingBox())!;
/** A spot of the canvas with nothing on it. */
const empty = (page: Page) => view(page).evaluate((v) => { const r = v.getBoundingClientRect(); for (let y = r.bottom - 14; y > r.top + 10; y -= 12) for (let x = r.right - 60; x > r.left + 10; x -= 12) { const hit = document.elementFromPoint(x, y); if (hit && (hit === v || (v.contains(hit) && !hit.closest('.ng-node, button, .ng-port, g[data-wire], [data-node]')))) return { x, y }; } throw new Error('no empty spot'); });
const pick = (page: Page, id: string) => page.evaluate((id) => window.S().setColour({ board: 'nodes', node: id }), id);
const chosen = (page: Page) => page.locator('.ng-view:visible .ng-node.is-on').count();
const add = (page: Page) => page.getByRole('dialog', { name: 'Add a node' });
const inside = async (page: Page, sel: string) => { await page.waitForTimeout(200); const r = (await page.locator(sel).last().boundingBox())!, s = page.viewportSize()!; expect(r.x).toBeGreaterThanOrEqual(0); expect(r.y).toBeGreaterThanOrEqual(0); expect(r.x + r.width).toBeLessThanOrEqual(s.width + 1); expect(r.y + r.height).toBeLessThanOrEqual(s.height + 1); };
const home = (page: Page) => page.getByRole('button', { name: 'Go to', exact: true }).first();

at(ALL, () => {
  for (const tool of ['video', 'audio'] as const) test(`the logo leads out of the ${tool} studio`, async ({ into }) => {
    const page = await into(tool), other = tool === 'video' ? 'Audio Studio' : 'Video Studio'; await home(page).click(); const nav = page.getByRole('navigation', { name: 'Go to' }); await expect(nav).toBeVisible(); await inside(page, '.pn-pop:popover-open');
    for (const name of ['Home', 'All tools', 'Image Studio', 'Video Studio', 'Audio Studio', 'PDF Studio', 'Vector Studio']) await expect(nav.getByRole('button', { name, exact: true }).first()).toBeAttached();
    await nav.getByRole('button', { name: other, exact: true }).last().click(); await expect(page).toHaveURL(new RegExp(other.split(' ')[0].toLowerCase())); await expect(nav).toBeHidden(); await page.waitForTimeout(600); const close = page.locator('[role=dialog]').getByRole('button', { name: 'Close' }); if (await close.count()) await close.first().click();
    // What you left it for stands under Recents when you come back.
    await home(page).click(); await nav.getByRole('button', { name: tool === 'video' ? 'Video Studio' : 'Audio Studio', exact: true }).last().click(); await page.waitForTimeout(600); if (await close.count()) await close.first().click();
    await home(page).click(); await expect(nav.getByRole('heading', { name: 'Recents' })).toBeVisible(); await expect(nav.getByRole('button', { name: other, exact: true })).toHaveCount(2); await nav.getByRole('button', { name: 'All tools' }).click(); await expect(page).toHaveURL(/tools$/);
  });
  // Browsers differ: some give the real thing, some never answer (a pane inside another app), some refuse, and iPhones have none at all.
  for (const how of ['real', 'silent', 'refused', 'none'] as const) test(`the picture fills the screen, there and back (${how})`, async ({ vid: page }) => {
    page.setDefaultTimeout(12_000); await still(page); await page.evaluate((how) => { if (how === 'real') return; Object.defineProperty(Element.prototype, 'requestFullscreen', { configurable: true, value: how === 'none' ? undefined : how === 'silent' ? () => new Promise(() => undefined) : () => Promise.reject(new TypeError('no')) }); }, how);
    const player = page.locator('.ms-player:visible').first(), room = () => player.evaluate((p) => { const r = p.getBoundingClientRect(), f = p.querySelector('.ms-frame')!.getBoundingClientRect(); return { all: Math.abs(r.width - innerWidth) < 2 && Math.abs(r.height - innerHeight) < 2, frame: f.width * f.height, on: p.contains(document.elementFromPoint(innerWidth / 2, innerHeight / 2)), in: f.left >= -1 && f.top >= -1 && f.right <= innerWidth + 1 && f.bottom <= innerHeight + 1 }; });
    const was = await room(), go = player.getByRole('button', { name: 'Full screen', exact: true }), back = player.getByRole('button', { name: 'Leave full screen' }); expect(was.all).toBe(false);
    await go.click(); await expect(back).toBeVisible(); await expect.poll(async () => (await room()).all).toBe(true); await page.waitForTimeout(500); const full = await room(); expect(full.on).toBe(true); expect(full.in).toBe(true); if (page.viewportSize()!.width > 400) expect(full.frame).toBeGreaterThan(was.frame); else expect(full.frame).toBeGreaterThanOrEqual(was.frame - 1);
    // It still plays, and every button can be reached.
    await player.locator('.ms-play').click(); await expect.poll(() => page.evaluate(() => window.S().engine.clock.t)).toBeGreaterThan(0.1); await player.locator('.ms-play').click();
    await back.click(); await expect(go).toBeVisible(); await expect.poll(async () => Math.round((await room()).frame / 100)).toBe(Math.round(was.frame / 100)); expect(await player.getAttribute('popover')).toBeNull();
    if (how === 'real') return; await go.click(); await expect(back).toBeVisible(); await page.keyboard.press('Escape'); await expect(go).toBeVisible(); expect((await room()).all).toBe(false);
  });
  test('the menu to add a node fits the screen, searches and adds', async ({ vid: page }) => {
    await start(page); const p = await empty(page); await view(page).dispatchEvent('contextmenu', { bubbles: true, cancelable: true, clientX: p.x, clientY: p.y }); await page.locator('[role=menu]:popover-open').first().waitFor(); await page.keyboard.press('Escape');
    await page.locator('button[aria-label="Add a node"]:visible, button[data-tip^="Add a node"]:visible').first().click(); await expect(add(page)).toBeVisible(); await inside(page, '.ng-add');
    await add(page).getByRole('textbox').fill('wheels'); await add(page).getByRole('option').first().click(); await expect(add(page)).toHaveCount(0); await expect.poll(async () => (await nodes(page)).length).toBe(4); await undo(page); await expect.poll(async () => (await nodes(page)).length).toBe(3);
  });
  test('moving around the canvas changes nothing, a tap beside the nodes lets go of them', async ({ vid: page }) => {
    await start(page); await pick(page, 'a'); await expect.poll(() => chosen(page)).toBeGreaterThan(0); const was = JSON.stringify(await nodes(page)), p = await empty(page);
    const touch = await page.evaluate(() => matchMedia('(pointer: coarse)').matches); if (touch) await (await finger(page)).swipe(p.x, p.y, -60, -15); else { await page.mouse.move(p.x, p.y); await page.mouse.down({ button: 'middle' }); await page.mouse.move(p.x - 60, p.y - 15, { steps: 5 }); await page.mouse.up({ button: 'middle' }); await page.mouse.wheel(0, -120); await page.waitForTimeout(300); }
    expect(await chosen(page)).toBeGreaterThan(0); expect(JSON.stringify(await nodes(page))).toBe(was);
    const q = await empty(page); if (touch) await page.touchscreen.tap(q.x, q.y); else await page.mouse.click(q.x, q.y); await expect.poll(() => chosen(page)).toBe(0); expect(JSON.stringify(await nodes(page))).toBe(was);
  });
  test('no list of the browser is left, and every dropdown opens in line', async ({ vid: page }) => {
    await start(page); await shut(page); await page.evaluate(() => window.S().select(null)); await page.waitForTimeout(300); const phone = page.viewportSize()!.width < 1000; await press(page, phone ? 'Project' : 'Animate', phone); expect(await page.locator('.ms select').count()).toBe(0);
    const l = page.locator('.ms-select:visible'), n = Math.min(4, await l.count()); expect(n).toBeGreaterThan(0);
    for (let i = 0; i < n; i++) { await l.nth(i).evaluate((b) => (b as HTMLElement).click()); await page.waitForTimeout(200); await inside(page, '.ms-options:popover-open'); const o = await page.locator('.ms-options:popover-open').evaluate((el) => { const b = document.querySelector(`[aria-controls="${el.id}"]`)!.getBoundingClientRect(), r = el.getBoundingClientRect(), x = el.querySelector('[role=option] span')!.getBoundingClientRect(); return { edge: Math.min(Math.abs(b.left - r.left), Math.abs(b.right - r.right)), clear: r.left <= 9 || r.right >= innerWidth - 9, pad: x.left - r.left, wide: r.width - b.width }; }); if (!o.clear) expect(o.edge).toBeLessThan(2); expect(o.pad).toBeGreaterThan(8); expect(o.pad).toBeLessThan(28); expect(o.wide).toBeGreaterThan(-2); await page.keyboard.press('Escape'); }
  });
});

at(['upright', 'sideways'], () => {
  test('the tools follow the chosen node, and the way back names it', async ({ vid: page }) => {
    await start(page); const tools = async () => (await page.locator(KEYS.phone).allTextContents()).map((x) => x.trim()); await pick(page, 'c'); await expect.poll(tools).toContain('Curves'); await pick(page, 'b'); await expect.poll(tools).toContain('Effects'); expect(await tools()).not.toContain('Curves');
    await pick(page, 'c'); await expect.poll(tools).toContain('Curves'); await press(page, 'Curves', true); const back = page.locator('.pn-crumb:visible'); await expect(back).toHaveAccessibleName(/Back to the nodes, /); expect(await tools()).toContain('Window'); await back.click(); await expect(view(page)).toBeVisible(); await expect(page.locator('.pn-crumb:visible')).toHaveCount(0);
  });
});

test.describe('on a desktop', () => {
  const hover = async (page: Page) => { const p = await empty(page); await page.mouse.move(p.x, p.y); return p; };
  test('Shift A, the arrows and Enter add a node; Escape adds none', async ({ vid: page }) => {
    await start(page); await hover(page); await page.keyboard.press('Shift+A'); await expect(add(page)).toBeVisible(); await page.keyboard.press('Escape'); await expect(add(page)).toHaveCount(0); expect(await nodes(page)).toHaveLength(3);
    await page.keyboard.press('Shift+A'); await page.keyboard.type('curves'); await page.keyboard.press('Enter'); await expect.poll(async () => (await nodes(page)).length).toBe(4);
  });
  test('the keys of DaVinci', async ({ vid: page }) => {
    await start(page); for (const key of ['Alt+S', 'Shift+S', 'Alt+C', 'Alt+Q', 'Alt+G', 'Alt+B', 'Alt+P', 'Alt+L', 'Alt+K']) { await lay(page, THREE); await pick(page, 'a'); await hover(page); await page.keyboard.press(key); await expect.poll(async () => (await nodes(page)).length, { message: key }).toBeGreaterThan(3); }
    await lay(page, THREE); await pick(page, 'a'); await hover(page); await page.keyboard.press('Alt+D'); await expect.poll(async () => (await nodes(page)).every((n) => n.off)).toBe(true); await page.keyboard.press('Alt+D'); await expect.poll(async () => (await nodes(page)).some((n) => n.off)).toBe(false);
  });
  test('Alt S goes after the node and Shift S before it', async ({ vid: page }) => {
    await start(page); const from = async (id: string) => (await nodes(page)).find((n) => n.id === id).from; await pick(page, 'b'); await hover(page); await page.keyboard.press('Alt+S'); await expect.poll(async () => (await nodes(page)).length).toBe(4); const one = (await nodes(page)).find((n) => !'abc'.includes(n.id)).id; expect(await from(one)).toEqual(['b']); expect(await from('c')).toEqual([one]);
    await lay(page, THREE); await pick(page, 'b'); await hover(page); await page.keyboard.press('Shift+S'); await expect.poll(async () => (await nodes(page)).length).toBe(4); const two = (await nodes(page)).find((n) => !'abc'.includes(n.id)).id; expect(await from(two)).toEqual(['a']); expect(await from('b')).toEqual([two]);
  });
  test('a wire let go over nothing offers what fits, and joins it', async ({ vid: page }) => {
    await start(page); const port = box(page, 'a').locator('.ng-port.is-end').first(), r = (await port.boundingBox())!, p = await empty(page); await page.mouse.move(r.x + r.width / 2, r.y + r.height / 2); await page.mouse.down(); await page.mouse.move(p.x, p.y, { steps: 8 }); await page.mouse.up(); await expect(add(page)).toBeVisible(); await expect(add(page).getByRole('textbox')).toHaveAttribute('placeholder', 'What fits this wire');
    expect(await add(page).locator('h4').allTextContents()).not.toContain('Numbers'); await page.keyboard.type('wheels'); await page.keyboard.press('Enter'); await expect.poll(async () => (await nodes(page)).length).toBe(4); const its = (await nodes(page)).find((n) => !'abc'.includes(n.id)); expect(its.from).toContain('a');
  });
  test('the list of nodes numbers them, searches and switches the panels', async ({ vid: page }) => {
    await start(page, [...Array.from({ length: 40 }, (_, i) => ({ id: `n${i}`, v: {}, from: [i ? `n${i - 1}` : 'in'], ...(i === 20 ? { tool: 'curves', name: 'Curves' } : { tool: 'wheels', name: 'Wheels' }) })), { id: 'z', v: {}, from: ['n39'], fx: 'invert', out: true }]); await press(page, 'Colour', false); await pick(page, 'n0');
    const which = page.getByRole('combobox', { name: 'Node', exact: true }).first(); await expect(which).toHaveText('1. Wheels'); await which.click(); const list = page.locator('.ms-options:popover-open'); await expect(list.getByRole('option')).toHaveCount(41); expect(await list.evaluate((el) => [el, ...el.querySelectorAll('*')].some((x) => x.scrollHeight > x.clientHeight + 4))).toBe(true); await inside(page, '.ms-options:popover-open');
    await list.getByRole('searchbox').fill('curv'); await expect(list.getByRole('option')).toHaveText(['21. Curves']); await page.keyboard.press('Enter'); await expect(which).toHaveText('21. Curves'); await expect(page.getByRole('combobox', { name: 'Tool', exact: true }).first()).toHaveText('Curves');
    await pick(page, 'z'); await expect(page.getByRole('combobox', { name: 'Tool', exact: true }).first()).toHaveText('Effects'); await expect(which).toHaveText('41. Invert');
  });
  test('every workspace opens with one graph at most, and the two tool panels differ', async ({ vid: page }) => {
    await start(page); for (const name of ['Landscape', 'Portrait', 'Animate', 'Nodes', 'Colour', 'Draw', 'Audio', 'Export']) { expect(await press(page, name, false), name).toBe(true); await page.waitForTimeout(300); expect(await page.locator('.ng-view:visible').count(), name).toBeLessThanOrEqual(1); expect(await page.locator('.pn-err, .ms-error').count(), name).toBe(0); }
    await press(page, 'Colour', false); await pick(page, 'a'); const tools = page.getByRole('combobox', { name: 'Tool', exact: true }); await expect(tools).toHaveCount(2); const l = await tools.allTextContents(); expect(l[0]).not.toBe(l[1]);
  });
  test('a workspace saved with two graphs comes back with one', async ({ vid: page }) => {
    await press(page, 'Colour', false); await page.waitForTimeout(600); const kinds = (page: Page) => page.evaluate(() => { const out: string[] = [], go = (n: any): void => { if (!n || typeof n !== 'object') return; if (n.kind && n.id) out.push(n.kind); Object.values(n).forEach((x) => typeof x === 'object' && go(x)); }; const s = JSON.parse(localStorage.getItem('jpxo_video_panels8') ?? '{}'); go(s); return out; });
    const changed = await page.evaluate(() => { const key = 'jpxo_video_panels8', s = JSON.parse(localStorage.getItem(key) ?? 'null'); if (!s) return 0; let n = 0; const go = (x: any): void => { if (!x || typeof x !== 'object') return; if (x.kind === 'tools' && !n) { x.kind = 'comp'; x.opt = {}; n++; } Object.values(x).forEach(go); }; go(s); addEventListener('pagehide', () => localStorage.setItem(key, JSON.stringify(s))); localStorage.setItem(key, JSON.stringify(s)); return n; });
    expect(changed).toBe(1); await page.reload(); await expect(page.locator('.ms')).toBeVisible(); await page.waitForTimeout(800); const c = page.locator('[role=dialog]').getByRole('button', { name: 'Close' }); if (await c.count()) await c.first().click(); await press(page, 'Colour', false); await page.waitForTimeout(500); expect(await page.locator('.ng-view').count()).toBeLessThanOrEqual(1); expect(await kinds(page)).not.toContain('comp');
  });
});
