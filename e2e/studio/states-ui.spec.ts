import { type Page } from '@playwright/test';
import { design, inside, keep } from './designs';
import { enter, expect, test } from './kit';

/* The state graph in a real slideshow: with the mouse, the finger, the keys. The rules themselves are in states.spec.ts. */
const box = (id: string, name: string, x: number, fill: string, more = {}) => ({ id, name, type: 'rect', x, y: 220, w: 100, h: 100, rot: 0, opacity: 1, blend: 'normal', stroke: null, strokeW: 1, radius: 0, fill, ...more });
const clip = (id: string, layer: string, to: number, len = 1, more = {}) => ({ id, name: id, len, fps: 24, tracks: [{ id: layer, name: layer, keys: { x: [{ t: 0, v: 0, how: 'line', live: true }, { t: len, v: to, how: 'line' }] } }], ...more });
const pc = (kind: string, id: string, more = {}) => ({ id, name: id, kind, x: 0, y: 0, ...more }), st = (id: string, ...c: string[]) => pc('state', id, c.length ? { arrive: c.map((to) => ({ do: 'clip', to })) } : {});
let nr = 0; const ar = (from: string, to?: string, more = {}) => ({ id: `w${nr++}`, from, ...(to && { to }), ...more });
const E = pc('entry', 'E'), N = pc('any', 'N'), NEXT = { on: [{ is: 'next' }] }, SKIP = ar('N', undefined, { on: [{ is: 'next' }, { is: 'tap', of: 'page' }], do: [{ do: 'skip' }] });
const set = (to: string) => ({ do: 'set', name: 'n', to });
const pack = (b: Buffer, fn: (d: any) => void) => { const n = b.readUInt32BE(15), h = JSON.parse(b.subarray(19, 19 + n).toString('utf8')), body = JSON.parse(h.body); fn(body.designs[0]); h.body = JSON.stringify(body); const t = Buffer.from(JSON.stringify(h)), len = Buffer.alloc(4); len.writeUInt32BE(t.length); return Buffer.concat([b.subarray(0, 15), len, t, b.subarray(19 + n)]); };
let blank: Buffer | undefined; // an empty design, saved once for all
interface Made { states?: object; red?: object; blue?: object; clips?: object[]; second?: object }
/** Opens a design whose first page has a red and a blue box and whose second one has only a blue box, and shows it. */
async function show(page: Page, m: Made) {
  await enter(page, 'slides-studio'); blank ??= (await keep(page)).b;
  await design(page, { name: 'graph.jpxo', b: pack(blank, (d) => { const p = d.doc ?? d, one = p.pages[0], base = { ...one, w: 960, h: 540, bg: '#ffffff', transition: undefined }; p.name = 'Graph'; p.clips = m.clips ?? []; p.fields = [{ name: 'n', type: 'number', value: '0' }]; p.pages = [{ ...base, nodes: [box('red', 'Red', 50, '#ff0000', m.red), box('blue', 'Blue', 700, '#0000ff', m.blue)], states: m.states }, { ...base, id: 'two', name: 'Two', nodes: [box('blue2', 'Second', 400, '#0000ff')], ...m.second }]; }) });
  await page.waitForTimeout(1200); await expect(page.locator('.ms')).toBeVisible(); await page.keyboard.press('F5'); await expect(page.locator('.pr-room canvas').first()).toBeVisible(); await page.waitForTimeout(700);
}
/** What the running slideshow says: where it is, the state, a value. The built app has no door for tests, so it is taken from what React keeps with the element. */
const now = (page: Page) => page.evaluate(() => { const e = document.querySelector('.pr-room') as any; let f = e[Object.keys(e).find((k) => k.startsWith('__reactFiber'))!], s: any; for (; f && !s; f = f.return) for (let h = f.memoizedState; h && typeof h === 'object' && 'next' in h && !s; h = h.next) if (h.memoizedState?.current?.deck) s = h.memoizedState.current; const k = s.deck; return { page: s.at as number, state: k.walkers.find((w: any) => !w.node)?.cur?.id as string | undefined, red: k.walkers.find((w: any) => w.node === 'red')?.cur?.id as string | undefined, n: k.read('n') as number }; });
const is = (page: Page, w: object) => expect.poll(() => now(page), { timeout: 4000 }).toMatchObject(w);
const red = async (page: Page) => { const b64 = (await page.screenshot()).toString('base64'); return page.evaluate(async (b) => { const i = new Image(); i.src = `data:image/png;base64,${b}`; await i.decode(); const c = document.querySelector('.pr-room canvas')!.getBoundingClientRect(), k = document.createElement('canvas'); k.width = i.width; k.height = i.height; const g = k.getContext('2d')!; g.drawImage(i, 0, 0); const q = i.width / innerWidth, d = g.getImageData(0, 0, i.width, i.height).data; let n = 0, x = 0; for (let j = 0; j < i.width * i.height; j++) if (d[j * 4] > 200 && d[j * 4 + 1] < 60 && d[j * 4 + 2] < 60) { n++; x += j % i.width; } return n > 30 ? Math.round(((x / n / q - c.x) / c.width) * 960) - 50 : null; }, b64); };
/** The red box stands there, to one pixel of the screen. */
const stands = async (page: Page, x: number) => { const w = (await page.locator('.pr-room canvas').first().boundingBox())!.width; await expect.poll(async () => Math.abs(((await red(page)) ?? -999) - x)).toBeLessThanOrEqual(Math.ceil(960 / w)); };
const spot = async (page: Page, x: number, y = 270) => { const b = (await page.locator('.pr-room canvas').first().boundingBox())!; return [b.x + (x / 960) * b.width, b.y + (y / 540) * b.height] as const; };
const click = async (page: Page, x: number, y = 270) => page.mouse.click(...(await spot(page, x, y)));
const RED = 100, BLUE = 750;

for (const size of ['desktop', 'upright', 'sideways'] as const) test.describe(size, () => {
  test.use({ size });
  test('one press skips what runs, the next one goes on, and in the end to the next page', async ({ page }) => {
    await show(page, { clips: [clip('far', 'red', 300, 6), clip('more', 'red', 500, 0.3)], states: { pieces: [E, N, st('A', 'far'), st('B', 'more')], arrows: [SKIP, ar('E', 'A'), ar('A', 'B', NEXT)] } });
    await is(page, { page: 0, state: 'A' }); expect(await red(page)).toBeLessThan(200); await page.keyboard.press('ArrowRight'); await stands(page, 300); await is(page, { state: 'A' }); await page.keyboard.press('ArrowRight'); await is(page, { state: 'B' }); await stands(page, 500); await page.keyboard.press('ArrowRight'); await is(page, { page: 1 });
    await page.keyboard.press('ArrowLeft'); await is(page, { page: 0 });
  });
});
test('a tap waits for what runs, with Override it takes over at once', async ({ page }) => {
  const g = (busy?: string) => ({ clips: [clip('far', 'red', 300, 2.5), clip('back', 'red', 50, 0.3)], states: { pieces: [E, st('A', 'far'), st('B', 'back')], arrows: [ar('E', 'A'), ar('A', 'B', { on: [{ is: 'tap', of: 'blue' }], busy })] } });
  await show(page, g()); await click(page, BLUE); await page.waitForTimeout(300); expect((await now(page)).state).toBe('A'); await is(page, { state: 'B', page: 0 }); await page.keyboard.press('Escape');
});
test('Override by tapping takes over from where the layer is', async ({ page }) => {
  await show(page, { clips: [clip('far', 'red', 600, 20), clip('back', 'red', 50, 0.3)], states: { pieces: [E, st('A', 'far'), st('B', 'back')], arrows: [ar('E', 'A'), ar('A', 'B', { on: [{ is: 'tap', of: 'blue' }], busy: 'over' })] } }); await click(page, BLUE); await is(page, { state: 'B' }); await stands(page, 50);
});
test('tapping a counter three times counts three, and the file keeps its own value', async ({ page }) => {
  await show(page, { clips: [clip('far', 'red', 300, 5)], states: { pieces: [E, N, st('A', 'far')], arrows: [ar('E', 'A'), ar('N', undefined, { on: [{ is: 'tap', of: 'blue' }], do: [set('=@n+1')] })] } }); for (let i = 0; i < 3; i++) await click(page, BLUE); await is(page, { n: 3, page: 0 }); await page.keyboard.press('Escape'); await expect(page.locator('.ms')).toBeVisible(); const d = inside((await keep(page)).b).design.doc as any; expect(d.fields.find((f: any) => f.name === 'n').value).toBe('0'); expect(d.pages[0].states.pieces).toHaveLength(3);
});
test('the pointer over a layer, off it, pressed and held', async ({ page }) => {
  const on = (is: string) => ({ on: [{ is }] }); await show(page, { red: { states: { pieces: [st('U'), st('O'), st('D'), st('H')], arrows: [ar('U', 'O', on('over')), ar('O', 'D', on('down')), ar('D', 'H', on('hold')), ar('D', 'O', on('up')), ar('H', 'O', on('up')), ar('O', 'U', on('out'))] } } });
  await is(page, { red: 'U' }); await page.mouse.move(...(await spot(page, RED))); await is(page, { red: 'O' }); await page.mouse.down(); await is(page, { red: 'D' }); await is(page, { red: 'H' }); await page.mouse.up(); await is(page, { red: 'O' }); await page.mouse.move(...(await spot(page, 480, 60))); await is(page, { red: 'U', page: 0 });
});
test('a layer that listens can be reached and pressed with the keyboard', async ({ page }) => {
  await show(page, { red: { states: { pieces: [st('U'), st('V')], arrows: [ar('U', 'V', { on: [{ is: 'tap' }] })] } } }); const b = page.locator('.pr-taps button'); await expect(b).toHaveCount(1); await expect(b).toHaveAccessibleName('Red'); for (let i = 0; i < 20 && !(await b.evaluate((e) => e === document.activeElement)); i++) await page.keyboard.press('Tab'); await expect(b).toBeFocused(); await page.keyboard.press('Enter'); await is(page, { red: 'V', page: 0 });
});
test('a key of the graph comes before the keys of the slideshow', async ({ page }) => {
  await show(page, { states: { pieces: [E, N, st('A'), st('B')], arrows: [ar('E', 'A'), ar('N', 'B', { on: [{ is: 'key', key: 'b' }] })] } }); await page.keyboard.press('b'); await is(page, { state: 'B', page: 0 }); await page.keyboard.press('Escape'); await expect(page.locator('.ms')).toBeVisible();
});
test('the empty page skips, an exit chooses the page, and Back returns', async ({ page }) => {
  await show(page, { clips: [clip('far', 'red', 300, 9)], states: { pieces: [E, N, st('A', 'far'), pc('exit', 'X')], arrows: [SKIP, ar('E', 'A'), ar('A', 'X', { on: [{ is: 'tap', of: 'blue' }], into: 'two' })] } }); await click(page, 480, 60); await stands(page, 300); await is(page, { page: 0 }); await click(page, BLUE); await is(page, { page: 1 }); await page.keyboard.press('ArrowLeft'); await is(page, { page: 0 });
});
test('with the pen in hand nothing of the graph happens', async ({ page }) => {
  await show(page, { states: { pieces: [E, N, st('A')], arrows: [ar('E', 'A'), ar('N', undefined, { on: [{ is: 'tap', of: 'blue' }], do: [set('=@n+1')] })] } }); await page.keyboard.press('p'); await click(page, BLUE); await page.waitForTimeout(400); expect(await now(page)).toMatchObject({ n: 0 });
});
