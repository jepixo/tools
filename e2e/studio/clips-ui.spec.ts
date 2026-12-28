import { type Page } from '@playwright/test';
import { design, inside, keep } from './designs';
import { enter, expect, test, SIZES } from './kit';

/* Clips as somebody uses them: in the Timeline, in the settings of a layer, while presenting, and in the file. */
const box = (id: string, name: string, x: number, y: number, fill: string, more = {}) => ({ id, name, type: 'rect', x, y, w: 100, h: 100, rot: 0, opacity: 1, blend: 'normal', stroke: null, strokeW: 1, radius: 0, fill, ...more });
/** A project as it was saved before there were clips: one timeline on the first page. */
const OLD = () => ({ time: { len: 2, fps: 24 }, nodes: [box('blue', 'Blue', 500, 50, '#0000ff', { keys: { x: [{ t: 0, v: 500, how: 'line' }, { t: 1, v: 750, how: 'line' }] } }), box('red', 'Red', 50, 350, '#ff0000')] });
const pack = (b: Buffer, fn: (d: any) => void) => { const n = b.readUInt32BE(15), h = JSON.parse(b.subarray(19, 19 + n).toString('utf8')), body = JSON.parse(h.body); fn(body.designs[0]); h.body = JSON.stringify(body); const t = Buffer.from(JSON.stringify(h)), len = Buffer.alloc(4); len.writeUInt32BE(t.length); return Buffer.concat([b.subarray(0, 15), len, t, b.subarray(19 + n)]); };
async function start(page: Page, change?: (d: any) => void) {
  await enter(page, 'slides-studio'); const f = await keep(page);
  await design(page, { name: 'old.jpxo', b: pack(f.b, (d) => { const p = d.doc ?? d; Object.assign(p.pages[0], OLD()); p.name = 'Old one'; change?.(p); }) }); await page.waitForTimeout(1200);
}
const docOf = async (page: Page) => inside((await keep(page)).b).design.doc as any;
const panel = (page: Page) => page.locator('.tl').first();
const which = (page: Page) => panel(page).locator('.tl-which');
const chooser = async (page: Page) => { await which(page).click(); await expect(page.locator('.tl-clips')).toBeVisible(); };
const shut = (page: Page) => page.keyboard.press('Escape');
/** Where a colour lies on the screen, from 0 to 1, or nothing. */
const spot = async (page: Page, c: 'red' | 'blue') => { const b64 = (await page.screenshot()).toString('base64'); return page.evaluate(async ([b, c]) => { const i = new Image(); i.src = `data:image/png;base64,${b}`; await i.decode(); const w = 480, h = Math.round((480 * i.height) / i.width), k = document.createElement('canvas'); k.width = w; k.height = h; const g = k.getContext('2d')!; g.drawImage(i, 0, 0, w, h); const d = g.getImageData(0, 0, w, h).data; let n = 0, x = 0; for (let j = 0; j < w * h; j++) { const [r, gr, bl] = [d[j * 4], d[j * 4 + 1], d[j * 4 + 2]]; if (c === 'red' ? r > 200 && gr < 60 && bl < 60 : bl > 200 && r < 60 && gr < 60) { n++; x += j % w; } } return n > 50 ? x / n / w : null; }, [b64, c] as const); };
const clipOne = (id: string, dx: number, more = {}) => ({ id, name: id, len: 1, fps: 24, tracks: [{ id: 'red', name: 'Red', keys: { x: [{ t: 0, v: 0, how: 'line', live: true }, { t: 1, v: dx, how: 'line', by: true }] } }], ...more });
const tapped = (tap: any, clips: any[]) => (d: any) => { d.clips = clips; d.pages[0].nodes[1].tap = tap; };

test('an old project opens with its timeline as the clip of the page, and is kept as one', async ({ page }) => {
  await start(page); await expect(which(page)).toHaveText('Timeline'); const d = await docOf(page), p = d.pages[0]; expect(d.clips).toHaveLength(1); expect(d.clips[0]).toMatchObject({ name: 'Timeline', len: 2, fps: 24 }); expect(d.clips[0].tracks.map((t: any) => t.name)).toEqual(['Blue']); expect(p.arrive).toBe(d.clips[0].id);
  expect(p.nodes[0]).toMatchObject({ x: 500, y: 50 }); expect(p.nodes[1]).toMatchObject({ x: 50, y: 350 });
});
test('a new clip is made, named, given points, and does not touch the clip of the page', async ({ page }) => {
  await start(page); await chooser(page); await page.getByRole('button', { name: 'New clip' }).click(); await expect(which(page)).toHaveText('Clip 1');
  await chooser(page); await page.getByLabel('Name of the clip').fill('Jump'); await page.keyboard.press('Enter'); await shut(page); await expect(which(page)).toHaveText('Jump');
  await panel(page).getByRole('button', { name: 'Red', exact: true }).click(); await panel(page).locator('.tl-b', { hasText: 'Point' }).click(); await page.getByRole('button', { name: 'Place, size, turn, opacity' }).click(); await expect(panel(page).locator('.tl-dot.is-live').first()).toBeVisible();
  let d = await docOf(page); const c = d.clips.find((x: any) => x.name === 'Jump'); expect(c.tracks).toHaveLength(1); expect(c.tracks[0].name).toBe('Red'); expect(Object.values(c.tracks[0].keys as object).every((l: any) => l[0].live)).toBe(true); expect(d.clips[0].tracks.map((t: any) => t.name)).toEqual(['Blue']); expect(d.pages[0].nodes[1].keys).toBeUndefined();
  await panel(page).locator('.tl-dot.is-live').first().click({ button: 'right' }); await expect(page.getByRole('menuitemcheckbox', { name: 'From where it is' }).or(page.getByRole('menuitem', { name: 'From where it is' }))).toBeVisible(); await shut(page);
  await page.keyboard.press('Control+z'); await page.waitForTimeout(300); d = await docOf(page); expect(d.clips.find((x: any) => x.name === 'Jump').tracks).toHaveLength(0);
});
test('own copy, delete and undo of clips', async ({ page }) => {
  await start(page); await chooser(page); await page.getByRole('button', { name: 'Make its own copy' }).click(); await shut(page); await expect(which(page)).toHaveText('Timeline 2'); let d = await docOf(page); expect(d.clips).toHaveLength(2); expect(d.pages[0].arrive).toBe(d.clips[1].id);
  await chooser(page); await page.getByRole('button', { name: 'Delete the clip' }).click(); await page.waitForTimeout(300); d = await docOf(page); expect(d.clips.map((c: any) => c.name)).toEqual(['Timeline']); expect(d.pages[0].arrive).toBeUndefined(); expect(d.pages[0].nodes[0].x).toBe(750);
  await page.keyboard.press('Control+z'); await page.waitForTimeout(300); d = await docOf(page); expect(d.clips).toHaveLength(2); expect(d.pages[0].nodes[0].x).toBe(500);
});
test('start, end and length are set in seconds or frames', async ({ page }) => {
  await start(page); await panel(page).locator('[data-tip=Time], [aria-label=Time]').first().click(); const nr = (n: string) => page.getByLabel(n, { exact: true }).first();
  await nr('Starts at').fill('0.5'); await page.keyboard.press('Enter'); await page.getByRole('radio', { name: 'Frames' }).click(); await nr('Length').fill('24'); await page.keyboard.press('Enter'); await shut(page); await expect(panel(page).locator('.tl-before')).toBeVisible(); const d = await docOf(page); expect(d.clips[0]).toMatchObject({ start: 0.5, len: 1.5 });
});
test('markers are set, renamed, dragged and deleted on the ruler', async ({ page }) => {
  await start(page); const ruler = panel(page).locator('.tl-ruler'), b = (await ruler.boundingBox())!; await ruler.click({ button: 'right', position: { x: b.width / 2, y: 6 } }); await page.getByRole('menuitem', { name: 'Marker here' }).click(); const m = panel(page).locator('button.tl-mark'); await expect(m).toHaveText('Marker 1');
  await m.dblclick(); await page.getByLabel('Name of the marker').fill('Beat'); await page.keyboard.press('Enter'); await expect(m).toHaveText('Beat'); const was = (await docOf(page)).clips[0].marks[0].t, at = (await m.boundingBox())!;
  await page.mouse.move(at.x + 5, at.y + 6); await page.mouse.down(); await page.mouse.move(at.x + 30, at.y + 6, { steps: 4 }); await page.mouse.move(at.x + 60, at.y + 6, { steps: 4 }); await page.mouse.up(); const now = (await docOf(page)).clips[0].marks[0]; expect(now.name).toBe('Beat'); expect(now.t).toBeGreaterThan(was);
  await m.click({ button: 'right' }); await page.getByRole('menuitem', { name: 'Delete the marker' }).click(); await expect(m).toHaveCount(0);
});
test('a track that finds no layer is listed and can be given one', async ({ page }) => {
  await start(page, (d) => { d.clips = [{ ...clipOne('Lost', 200), tracks: [{ ...clipOne('Lost', 200).tracks[0], id: 'zz', name: 'Star' }] }]; d.pages[0].nodes[1].tap = { do: 'clip', to: 'Lost' }; }); await chooser(page); await page.locator('.tl-clip', { hasText: 'Lost' }).click(); await expect(panel(page).locator('.is-loose')).toContainText('Star');
  await page.getByRole('button', { name: 'Star: choose a layer' }).click(); await page.getByRole('menuitem', { name: 'Red', exact: true }).click(); await expect(panel(page).locator('.is-loose')).toHaveCount(0); const d = await docOf(page); expect(d.pages[0].fit).toEqual({ Lost: { zz: 'red' } });
});
test('a click on a layer is told to play a clip, with all it can do', async ({ page }) => {
  await start(page, (d) => { d.clips = [clipOne('Hop', 300)]; }); await panel(page).getByRole('button', { name: 'Red', exact: true }).click(); const sect = page.locator('.im-sect').filter({ has: page.getByRole('button', { name: 'When clicked' }) }); if (!(await sect.evaluate((e) => e.classList.contains('is-open')))) await sect.getByRole('button', { name: 'When clicked' }).click();
  await sect.getByRole('combobox', { name: 'Does' }).click(); await page.getByRole('option', { name: 'Plays a clip' }).or(page.getByRole('button', { name: 'Plays a clip' })).first().click();
  await page.getByLabel('Override').check(); await page.getByLabel('Backwards').check(); await page.getByLabel('From the beginning').check(); await expect(page.getByLabel('Backwards')).not.toBeChecked(); const d = await docOf(page); expect(d.pages[0].nodes[1].tap).toEqual({ do: 'clip', to: 'Hop', over: true, again: 0.3 });
});
for (const size of ['desktop', 'upright', 'sideways'] as const) test.describe(size, () => {
  test.use({ size });
  test('a tapped clip moves its layer by a step each time, and Next finishes it', async ({ page }) => {
    await start(page, tapped({ do: 'clip', to: 'Hop' }, [clipOne('Hop', 200)])); await expect(page.locator('.ms')).toBeVisible(); await page.keyboard.press('F5'); await page.waitForTimeout(2600); const from = (await spot(page, 'red'))!; expect(from).not.toBeNull();
    const hit = async () => { const x = (await spot(page, 'red'))!, v = SIZES[size], b = await page.locator('.pr canvas, [aria-label=Slides] canvas').first().boundingBox(); await page.mouse.click(x * v.width, b!.y + b!.height * ((350 + 50) / 540)); };
    await hit(); await page.waitForTimeout(1500); const one = (await spot(page, 'red'))!; expect(one).toBeGreaterThan(from + 0.1); await hit(); await page.waitForTimeout(150); await page.keyboard.press('ArrowRight'); await page.waitForTimeout(300); const two = (await spot(page, 'red'))!; expect(two - one).toBeCloseTo(one - from, 1);
    await page.keyboard.press('Escape'); await expect(page.locator('.ms')).toBeVisible();
  });
  test('the clips of the Timeline fit on the screen', async ({ page }) => {
await start(page); if (size !== 'desktop') await page.getByRole('button', { name: 'Timeline', exact: true }).last().click(); await expect(which(page)).toBeVisible();
    await chooser(page); const b = (await page.locator('.tl-clips').boundingBox())!, v = SIZES[size]; expect(b.x).toBeGreaterThanOrEqual(0); expect(b.x + b.width).toBeLessThanOrEqual(v.width); expect(b.y).toBeGreaterThanOrEqual(0); await page.screenshot({ path: test.info().outputPath('clips.png') });
  });
});
test('leaving the clip open does not change what is exported, and it opens as it was', async ({ page }) => {
  await start(page, tapped({ do: 'clip', to: 'Hop' }, [clipOne('Hop', 200)])); const first = await docOf(page); await chooser(page); await page.locator('.tl-clip', { hasText: 'Hop' }).click(); await expect(which(page)).toHaveText('Hop'); const then = await docOf(page); expect(then.pages[0].nodes).toEqual(first.pages[0].nodes); expect(then.clips).toEqual(first.clips);
});
test('a saved clip is there again when the file is opened, and plays the same', async ({ page }) => {
  await start(page, tapped({ do: 'clip', to: 'Hop' }, [clipOne('Hop', 200, { marks: [{ id: 'm', t: 0.5, name: 'Beat' }], start: 0.25 })])); await chooser(page); await page.locator('.tl-clip', { hasText: 'Hop' }).click(); await expect(which(page)).toHaveText('Hop'); const f = await keep(page), was = inside(f.b).design.doc as any;
  await page.reload(); await enter(page, 'slides-studio'); await design(page, { name: 'again.jpxo', b: f.b }); await page.waitForTimeout(1200); const now = await docOf(page); expect(now.clips).toEqual(was.clips); expect(now.pages).toEqual(was.pages); await expect(which(page)).toHaveText('Timeline'); await chooser(page); await page.locator('.tl-clip', { hasText: 'Hop' }).click(); await expect(panel(page).locator('button.tl-mark')).toHaveText('Beat');
});
