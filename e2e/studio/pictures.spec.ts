import { type Page } from '@playwright/test';
import { EFFECTS, GROUPS } from '../../src/tools/video/effects';
import { DETAIL, HDR, KEYER, MIXER, NODE_DIALS, OPS, PRIMARY, RANGES, WARP, WINDOW, type Join } from '../../src/tools/video/nodes';
import { NUMBERS } from '../../src/tools/video/numbers';
import { expect, seek, still, test } from './kit';

/* What each node does to the picture. Every effect, every slider and every way to merge is tried on a real picture. */
type Node = { id: string; [k: string]: unknown };
/** A picture with every colour, light and dark, edges, fine lines, a green wall and a hole. */
const scene = async (page: Page) => {
  await page.evaluate(async () => {
    const c = document.createElement('canvas'); c.width = 320; c.height = 180; const g = c.getContext('2d')!, h = g.createLinearGradient(0, 0, 320, 0); for (let i = 0; i <= 12; i++) h.addColorStop(i / 12, `hsl(${i * 30} 75% 50%)`); g.fillStyle = h; g.fillRect(0, 0, 320, 120);
    const v = g.createLinearGradient(0, 0, 0, 120); v.addColorStop(0, '#fff'); v.addColorStop(0.5, '#fff0'); v.addColorStop(0.5, '#0000'); v.addColorStop(1, '#000'); g.fillStyle = v; g.fillRect(0, 0, 320, 120); const w = g.createLinearGradient(0, 0, 320, 0); w.addColorStop(0, '#000'); w.addColorStop(1, '#fff'); g.fillStyle = w; g.fillRect(0, 120, 320, 30);
    g.fillStyle = '#18b030'; g.fillRect(0, 150, 320, 30); g.fillStyle = '#d8a080'; g.beginPath(); g.arc(160, 90, 34, 0, 7); g.fill(); g.fillStyle = '#111'; for (let x = 20; x < 90; x += 6) g.fillRect(x, 60, 3, 40);
    // A hole with a soft edge, for all that works on what is see-through.
    g.globalCompositeOperation = 'destination-out'; const o = g.createRadialGradient(255, 70, 14, 255, 70, 26); o.addColorStop(0, '#000'); o.addColorStop(1, '#0000'); g.fillStyle = o; g.fillRect(225, 40, 60, 60);
    await window.S().take([new File([await new Promise<Blob>((r) => c.toBlob((b) => r(b!)))], 'scene.png', { type: 'image/png' })], true);
  });
  await expect.poll(() => page.evaluate(() => window.S().project.clips.length)).toBe(1); await page.waitForTimeout(400);
};
const complaints = (page: Page) => { const l: string[] = []; page.on('console', (m) => { if (m.type() === 'error') l.push(m.text().slice(0, 200)); }); return l; };
/** Shows graph after graph, and tells how much of the picture each one changed, from 0 to 1. */
const tries = (page: Page, list: { name: string; nodes: Node[] }[]) => page.evaluate(async (list) => {
  const s = () => window.S(), id = s().project.clips[0].id, p = s().engine.picture as HTMLCanvasElement, c = Object.assign(document.createElement('canvas'), { width: 640, height: 360 }), g = c.getContext('2d', { willReadFrequently: true })!, frame = () => new Promise((r) => requestAnimationFrame(r));
  const read = () => { g.clearRect(0, 0, 640, 360); g.drawImage(p, 0, 0, 640, 360); return g.getImageData(0, 0, 640, 360).data; }, unlike = (a: Uint8ClampedArray, b: Uint8ClampedArray, by: number) => { let n = 0, all = 0; for (let i = 0; i < a.length; i += 4) { all++; if (Math.abs(a[i] - b[i]) > by || Math.abs(a[i + 1] - b[i + 1]) > by || Math.abs(a[i + 2] - b[i + 2]) > by) n++; } return n / all; };
  // A picture counts once it stays the same for some frames.
  const put = async (nodes: unknown[]) => { s().onNodes(id, () => nodes, `try${Math.random()}`, 'nodes'); await frame(); await frame(); let was = read(), same = 0; for (let i = 0; i < 60 && same < 3; i++) { await frame(); const now = read(); same = unlike(was, now, 0) ? 0 : same + 1; was = now; } return was; };
  const plain = await put([{ id: 'p', v: {}, from: ['in'], out: true }]), out: Record<string, number> = {}; for (const x of list) out[x.name] = unlike(plain, await put(x.nodes), 2); const again = await put([{ id: 'p', v: {}, from: ['in'], out: true }]); out[''] = unlike(plain, again, 2); return out;
}, list);

for (const group of GROUPS) {
  const l = EFFECTS.filter((e) => e.group === group), size = 8; for (let k = 0; k < l.length; k += size) {
    const some = l.slice(k, k + size); test(`${group}: ${some.map((e) => e.name).join(', ')}`, async ({ vid: page }) => {
      const bad = complaints(page); await scene(page); const at = (e: (typeof l)[number], how: string, v: Record<string, number>) => ({ name: `${e.id} ${how}`, nodes: e.name === 'Cut out with its mask' ? [{ id: 'w', v: {}, window: 'circle', from: ['in'] }, { id: 'x', v, fx: e.id, from: ['in'], mask: 'w', out: true }] : [{ id: 'x', v, fx: e.id, from: ['in'], out: true }] });
      const seen = await tries(page, some.flatMap((e) => [at(e, 'rest', {}), at(e, 'least', Object.fromEntries(e.dials.map((d) => [d.id, d.min]))), at(e, 'most', Object.fromEntries(e.dials.map((d) => [d.id, d.max])))]));
      expect(bad, 'the graphics card takes every program').toEqual([]); expect(seen[''], 'nothing stays behind').toBe(0); for (const e of some) expect(Math.max(seen[`${e.id} rest`], seen[`${e.id} least`], seen[`${e.id} most`]), `${e.name} does something`).toBeGreaterThan(0.001);
    });
  }
}

const NAMES: [string, { id: string; min: number; max: number; reset: number }[], object][] = [
  ['wheels and curves', NODE_DIALS.filter((d) => /^(lift|gamma|gain|offset)\./.test(d.id)), {}], ['log wheels', NODE_DIALS.filter((d) => /^(low|mid|high)\./.test(d.id)), {}], ['primaries', PRIMARY.filter((d) => d.id !== 'pivot'), {}], ['blur and grain', DETAIL, {}], ['mixer', MIXER, {}], ['HDR wheels', HDR.filter((d) => !/\.(at|fall)$/.test(d.id)), {}], ['colour warper', WARP, {}],
  ['HDR edges', HDR.filter((d) => /\.(at|fall)$/.test(d.id)), { hdr: true }], ['log ranges', RANGES, { v: { 'low.y': 0.4, 'mid.y': -0.3 } }], ['pivot', PRIMARY.filter((d) => d.id === 'pivot'), { v: { con: 1.7 } }], ['colour mask', KEYER, { v: { 'gain.y': 1.8, 'q.hue': 120, 'q.wide': 90, 'q.s0': 0.2, 'q.l0': 0.3 }, key: true }], ['window', WINDOW.filter((d) => d.id !== 'w.turn'), { v: { 'gain.y': 1.8 }, window: 'circle' }], ['window turned', WINDOW.filter((d) => d.id === 'w.turn'), { v: { 'gain.y': 1.8, 'w.w': 1.2, 'w.h': 0.2 }, window: 'box' }],
];
for (const [name, dials, more] of NAMES) for (let k = 0; k < dials.length; k += 36) test(`every slider of the ${name} changes the picture${dials.length > 36 ? `, part ${k / 36 + 1}` : ''}`, async ({ vid: page }) => {
  const some = dials.slice(k, k + 36), bad = complaints(page), { v = {}, hdr, ...rest } = more as { v?: Record<string, number>; hdr?: boolean }; await scene(page);
  // Compared with the same node before that slider is touched, by the difference of the two to the plain picture.
  const base = (id: string) => (hdr ? { ...v, [`${id.replace(/\.\w+$/, '')}.y`]: 2 } : v), seen = await page.evaluate(async (l) => {
    const s = () => window.S(), id = s().project.clips[0].id, p = s().engine.picture as HTMLCanvasElement, c = Object.assign(document.createElement('canvas'), { width: 640, height: 360 }), g = c.getContext('2d', { willReadFrequently: true })!, frame = () => new Promise((r) => requestAnimationFrame(r)), read = () => { g.clearRect(0, 0, 640, 360); g.drawImage(p, 0, 0, 640, 360); return g.getImageData(0, 0, 640, 360).data; }, far = (a: Uint8ClampedArray, b: Uint8ClampedArray) => { let n = 0; for (let i = 0; i < a.length; i++) if (Math.abs(a[i] - b[i]) > 1) n++; return n; };
    const put = async (n: object) => { s().onNodes(id, () => [n], `t${Math.random()}`, 'nodes'); await frame(); await frame(); let was = read(), same = 0; for (let i = 0; i < 60 && same < 2; i++) { await frame(); const now = read(); same = far(was, now) ? 0 : same + 1; was = now; } return was; };
    const out: Record<string, number> = {}; let key = '', from = read(); for (const x of l) { const k = JSON.stringify(x.base); if (k !== key) { from = await put(x.base); key = k; } out[x.id] = Math.max(far(from, await put(x.low)), far(from, await put(x.high))); } return out;
  }, some.map((d) => { const n = (add: object) => ({ id: 'x', ...rest, v: { ...base(d.id), ...add }, from: ['in'], out: true }); return { id: d.id, base: n({}), low: n({ [d.id]: d.min }), high: n({ [d.id]: d.id === 'w.turn' ? 60 : d.max }) }; }));
  expect(Object.entries(seen).filter(([, n]) => n < 4).map(([id]) => id), 'sliders that do nothing').toEqual([]); expect(bad).toEqual([]);
});

/* Two plain colours, so the right answer can be worked out. */
const A = [128, 64, 32], B = [32, 96, 160], hex = (c: number[]) => `#${c.map((x) => x.toString(16).padStart(2, '0')).join('')}`, cap = (x: number) => Math.round(Math.min(255, Math.max(0, x)));
const SUM: Partial<Record<Join, (a: number, b: number) => number>> = {
  over: (_, b) => b, under: (a) => a, atop: (_, b) => b, in: (_, b) => b, outof: () => 0, xor: () => 0, plus: (a, b) => a + b, minus: (a, b) => a - b, times: (a, b) => (a * b) / 255, screen: (a, b) => a + b - (a * b) / 255, lighten: Math.max, darken: Math.min, differ: (a, b) => Math.abs(a - b), exclude: (a, b) => a + b - (2 * a * b) / 255, mean: (a, b) => (a + b) / 2, matte: (a) => a, stencil: () => 0, copyalpha: (a) => a,
};
const pair = async (page: Page) => { await still(page, hex(A)); return page.evaluate(async (color) => { const l = await window.S().take([await window.paint(color, 640, 360, 'b.png')], false); return l[0].id as string; }, hex(B)); };
const lay = (page: Page, l: Node[]) => page.evaluate((l) => { const s = window.S(); s.onNodes(s.project.clips[0].id, () => l, `k${Math.random()}`, 'nodes'); }, l);
const mid = (page: Page) => page.evaluate(() => window.seen(0.5, 0.5).slice(0, 3));
const near = (page: Page, want: number[], name: string, by = 4) => expect.poll(async () => { const c = await mid(page); return c.every((x, i) => Math.abs(x - want[i]) <= by) ? 'right' : `${c} instead of ${want}`; }, { message: name }).toBe('right');
test('two pictures merge the way their kind says', async ({ vid: page }) => {
  test.slow(); const asset = await pair(page); await lay(page, [{ id: 's', v: {}, kind: 'source', asset, from: [], out: true }]); await near(page, B, 'the other picture by itself');
  for (const [how, f] of Object.entries(SUM)) { await lay(page, [{ id: 'a', v: {}, from: ['in'] }, { id: 's', v: {}, kind: 'source', asset, from: [] }, { id: 'm', v: {}, kind: 'merge', how, from: ['a', 's'], out: true }]); await near(page, A.map((a, i) => cap(f!(a, B[i]))), how); }
});
test('no kind of merge breaks, with one picture, eight, or none', async ({ vid: page }) => {
  test.slow(); const bad = complaints(page), asset = await pair(page), hows = ['parallel', 'layers', 'channels', 'add', ...OPS.flatMap(([, l]) => l.map(([id]) => id))];
  for (const how of hows) for (const n of [0, 1, 8]) await lay(page, [...Array.from({ length: n }, (_, i) => (i % 2 ? { id: `s${i}`, v: {}, kind: 'source', asset, from: [] } : { id: `s${i}`, v: { 'gain.y': 1 - i / 20 }, from: ['in'] })), { id: 'm', v: {}, kind: 'merge', how, from: Array.from({ length: n }, (_, i) => `s${i}`), out: true }]).then(() => page.waitForTimeout(30));
  await lay(page, [{ id: 'a', v: {}, from: ['in'], out: true }]); await near(page, A, 'the picture is back'); expect(bad).toEqual([]);
});
test('red, green and blue are put together from three nodes', async ({ vid: page }) => {
  await still(page, hex(A)); await lay(page, [{ id: 'a', v: {}, from: ['in'] }, { id: 'n', v: {}, fx: 'invert', from: ['in'] }, { id: 'm', v: {}, kind: 'merge', how: 'channels', from: ['n', 'a', 'a'], out: true }]); await near(page, [127, 64, 32], 'red turned round, the rest as it was');
});
test('a node that is off lets the picture through, wherever it stands', async ({ vid: page }) => {
  await still(page, hex(A)); await lay(page, [{ id: 'a', v: { 'gain.y': 1.5 }, off: true, from: ['in'] }, { id: 'b', v: {}, fx: 'invert', off: true, from: ['a'] }, { id: 'c', v: { sat: 0 }, off: true, from: ['b'], out: true }]); await near(page, A, 'all of them off');
  await lay(page, [{ id: 'a', v: {}, fx: 'invert', from: ['in'] }, { id: 'b', v: { sat: 0 }, off: true, from: ['a'], out: true }]); await near(page, A.map((x) => 255 - x), 'only the last one off');
});
test('mix goes from nothing to all of a node', async ({ vid: page }) => { await still(page, hex(A)); for (const [mix, k] of [[0, 0], [0.5, 0.5], [1, 1]]) { await lay(page, [{ id: 'a', v: { mix }, fx: 'invert', from: ['in'], out: true }]); await near(page, A.map((x) => Math.round(x + (255 - 2 * x) * k)), `at ${mix}`, 6); } });
test('a file that is gone leaves the rest of the graph working', async ({ vid: page }) => { const bad = complaints(page); await still(page, hex(A)); await lay(page, [{ id: 'a', v: {}, from: ['in'] }, { id: 's', v: {}, kind: 'source', asset: 'gone', from: [] }, { id: 'm', v: {}, kind: 'merge', how: 'over', from: ['a', 's'], out: true }]); await near(page, A, 'the picture under the missing one'); await lay(page, [{ id: 'a', v: {}, fx: 'nosucheffect', from: ['in'], out: true }]); await near(page, A, 'an effect nobody knows does nothing'); expect(bad).toEqual([]); });

for (const m of NUMBERS) test(`the number node "${m.name}" drives a slider, and the picture follows`, async ({ vid: page }) => {
  await still(page, '#808080'); await lay(page, [{ id: 'g', v: {}, from: ['in'], out: true }]);
  // Lift counts from 0 to 1 here, so each kind is set to swing about in there.
  const V: Record<string, Record<string, number>> = { number: { v: 1.6 }, time: { speed: 0.4, from: 0.4 }, wave: { low: 0.4, high: 1.7, rate: 0.4 }, wiggle: { low: 0.2, high: 1.9, rate: 3 }, random: { low: 0.2, high: 1.9 }, math: { a: 0.7, b: 0.8 }, range: {}, blend: {}, choose: {}, steps: {} };
  await page.evaluate(({ num, v }) => { const s = window.S(), id = s.project.clips[0].id; s.onNodes(id, () => [{ id: 'n', num, v }], 'k', 'nums'); }, { num: m.id, v: Object.fromEntries(Object.entries(V[m.id] ?? {}).filter(([k]) => m.dials.some((d) => d.id === `u.${m.id}.${k}`)).map(([k, x]) => [`u.${m.id}.${k}`, x])) });
  await page.evaluate(() => { const s = window.S(); s.feed(s.project.clips[0].id, 'n:g:gain.y', 'n'); }); expect(await page.evaluate(() => window.S().project.clips[0].drives)).toEqual({ 'n:g:gain.y': 'n' });
  const greys: number[] = []; for (const t of [0.1, 0.9, 1.7, 2.5, 3.3]) { await seek(page, t); await page.waitForTimeout(200); greys.push((await mid(page))[0]); } expect(greys.some((x) => Math.abs(x - 128) > 5), `${greys}`).toBe(true); if (['time', 'wave', 'wiggle'].includes(m.id)) expect(new Set(greys).size).toBeGreaterThan(2);
  await page.evaluate(() => { const s = window.S(); s.feed(s.project.clips[0].id, 'n:g:gain.y'); }); await near(page, [128, 128, 128], 'the wire is off again');
});

test('the exported picture is the one in the player', async ({ vid: page }) => {
  test.slow(); await scene(page); const graphs: Node[][] = [[{ id: 'a', v: { sat: 1.6, 'lift.y': 0.1 }, from: ['in'], out: true }], [{ id: 'a', v: {}, fx: 'gauss', from: ['in'] }, { id: 'b', v: { 'gain.y': 1.4 }, from: ['in'], window: 'circle' }, { id: 'm', v: {}, kind: 'merge', how: 'screen', from: ['a', 'b'], out: true }], [{ id: 'k', v: { 'q.hue': 128, 'q.wide': 60, 'q.s0': 0.3 }, key: true, keyOut: true, from: ['in'], alpha: true, out: true }]];
  // At full size and over black, as the film has no holes: browsers shrink a video and a canvas in different ways. A seek can be over before its picture is there.
  for (const g of graphs) {
    await lay(page, g); await seek(page, 1); await page.waitForTimeout(500); const far = await page.evaluate(async () => {
      const at = (c: CanvasImageSource) => { const k = document.createElement('canvas'); k.width = 640; k.height = 360; const q = k.getContext('2d')!; q.fillRect(0, 0, 640, 360); q.drawImage(c, 0, 0, 640, 360); return q.getImageData(0, 0, 640, 360).data; }, a = at(window.S().engine.picture), blob: Blob = await window.S().engine.film({ what: 'video', ext: 'webm', short: 360, fps: 10, bits: 8e6, from: 0, to: 2 });
      const v = document.createElement('video'); v.muted = true; v.src = URL.createObjectURL(blob); await new Promise((r) => { v.onloadeddata = r; }); await new Promise<void>((r) => { const see: VideoFrameRequestCallback = (_, f) => { if (Math.abs(f.mediaTime - 1) < 0.06) r(); else v.requestVideoFrameCallback(see); }; v.requestVideoFrameCallback(see); v.currentTime = 1; }); const b = at(v); let sum = 0; for (let i = 0; i < a.length; i++) if (i % 4 < 3) sum += Math.abs(a[i] - b[i]); return sum / (a.length * 0.75);
    }); expect(far, 'the difference, of 255').toBeLessThan(8);
  }
});
