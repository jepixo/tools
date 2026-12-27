import { expect, test } from '@playwright/test';
import { createServer, type ViteDevServer } from 'vite';
import type { Clip, Doc, Node, Page, Tap } from '../../src/studio/model';
import type { Key } from '../../src/tools/media/keys';

// The studio asks its builder for the address it lives at, so it is loaded through the builder here as well.
type M = typeof import('../../src/studio/clips') & typeof import('../../src/studio/cliprun') & typeof import('../../src/studio/model') & typeof import('../../src/studio/time');
let { arrived, clipOf, clipped, loaded, loose, matched, resumed, settled, Clips, make, moment, poseDoc, posePage } = {} as M, vite: ViteDevServer;
test.beforeAll(async () => {
  const nothing: any = new Proxy(function () {}, { get: (_, k) => (k === Symbol.toPrimitive ? () => 0 : k === 'then' ? undefined : nothing), apply: () => nothing, construct: () => nothing, set: () => true }), g = globalThis as any; g.document ??= nothing; g.window ??= g; g.FontFace ??= nothing; // a screen that is not there
  vite = await createServer({ server: { middlewareMode: true, hmr: false, ws: false, watch: null }, optimizeDeps: { noDiscovery: true, include: [] }, appType: 'custom', logLevel: 'error' });
  const l = await Promise.all(['time', 'model', 'clips', 'cliprun'].map((m) => vite.ssrLoadModule(`/src/studio/${m}.ts`))); ({ arrived, clipOf, clipped, loaded, loose, matched, resumed, settled, Clips, make, moment, poseDoc, posePage } = Object.assign({}, ...l) as M);
});
test.afterAll(() => vite?.close());

/* The rules of clips, without a page around them: how they find layers, begin where those are, wait for one another and take over. */
const k = (t: number, v: number, x: Partial<Key> = {}): Key => ({ t, v, how: 'line', ...x });
const box = (id: string, x: number, more: Partial<Node> = {}): Node => ({ ...make.rect({ x, y: 0, w: 100, h: 100 }), id, name: id.toUpperCase(), ...more }) as Node;
const page = (id: string, nodes: Node[], more: Partial<Page> = {}): Page => ({ id, name: id, w: 1000, h: 600, bg: '#ffffff', nodes, ...more }) as Page;
const doc = (pages: Page[], clips?: Clip[]): Doc => ({ id: 'd', name: 'Test', pages, fields: [], ...(clips && { clips }) }) as unknown as Doc;
const clip = (id: string, layer: string, dial: string, keys: Key[], more: Partial<Clip> = {}): Clip => ({ id, name: id, len: 1, fps: 24, tracks: [{ id: layer, name: layer.toUpperCase(), keys: { [dial]: keys } }], ...more });
const at = (p: Page, id: string): any => p.nodes.find((n) => n.id === id);
const right = clip('right', 'a', 'x', [k(0, 0, { live: true }), k(1, 100, { by: true })]), up = clip('up', 'a', 'y', [k(0, 0), k(1, -50)]), far = clip('far', 'a', 'x', [k(0, 0, { live: true }), k(1, 900)]), round = clip('round', 'a', 'x', [k(0, 0), k(0.5, 20), k(1, 0)], { loop: true });
/** A run of one page, and what it says about the first layer. */
const running = (clips: Clip[], p = page('p', [box('a', 10)]), until = -Infinity) => { const d = doc([p], clips), r = new Clips(p, d, (now) => Math.min(now, p.time?.len ?? 0), until); return { r, tap: (to: string, now: number, more: Partial<Tap> = {}, by?: string) => r.ask({ do: 'clip', to, ...more }, now, by), x: (now: number, dial = 'x') => r.over(p.nodes[0], now)?.[dial] }; };

test('a clip begins where the layer is, and what it moves by adds up', () => {
  const { tap, x, r } = running([right]); expect(r.moved).toBe(false); tap('right', 0); expect(x(0)).toBeCloseTo(10); expect(x(0.5)).toBeCloseTo(60); expect(x(1)).toBeCloseTo(110); expect(r.busy(1.01)).toBe(false);
  tap('right', 2); expect(x(2)).toBeCloseTo(110); expect(x(3)).toBeCloseTo(210); expect(x(9)).toBeCloseTo(210);
});
test('two clips on different values run side by side, on the same value they wait', () => {
  const { tap, x, r } = running([right, up, far]); tap('right', 0); tap('up', 0.5); expect(x(1, 'y')).toBeCloseTo(-25); expect(x(1)).toBeCloseTo(110);
  tap('right', 2); tap('far', 2.5); expect(x(2.5)).toBeCloseTo(160); expect(r.busy(2.9)).toBe(true); expect(x(3.5)).toBeCloseTo((210 + 900) / 2); expect(x(4)).toBeCloseTo(900);
});
test('of those that wait for the same layer only the last one counts', () => { const { tap, x } = running([right, far]); tap('right', 0); tap('right', 0.2); tap('far', 0.4); expect(x(1.5)).toBeCloseTo((110 + 900) / 2); expect(x(5)).toBeCloseTo(900); });
test('waiting begins at the very end, however late anybody looks', () => { const a = running([right, far]), b = running([right, far]); for (const r of [a, b]) { r.tap('right', 0); r.tap('far', 0.4); } for (let t = 0.4; t < 1.7; t += 0.01) a.x(t); expect(a.x(1.7)).toBeCloseTo(b.x(1.7)!, 6); });
test('Override takes over at once, from where the layer is', () => { const { tap, x } = running([right, far]); tap('right', 0); tap('far', 0.5, { over: true }); expect(x(0.5)).toBeCloseTo(60); expect(x(1)).toBeCloseTo(480); expect(x(1.5)).toBeCloseTo(900); expect(x(5)).toBeCloseTo(900); });
test('Override takes only the layers it moves', () => {
  const both: Clip = { ...clip('both', 'a', 'x', [k(0, 0), k(1, 100)]), tracks: [{ id: 'a', name: 'A', keys: { x: [k(0, 0), k(1, 100)] } }, { id: 'b', name: 'B', keys: { x: [k(0, 0), k(1, 100)] } }] }, p = page('p', [box('a', 0), box('b', 0)]), { tap, x, r } = running([both, far], p);
  tap('both', 0); tap('far', 0.5, { over: true }); expect(x(1)).toBeCloseTo(475); expect(r.over(p.nodes[1], 1)?.x).toBeCloseTo(100);
});
test('backwards goes to where it first began, also from the middle', () => {
  const { tap, x, r } = running([right]); tap('right', 0, { rev: true }); expect(r.moved).toBe(false); tap('right', 0); tap('right', 2, { rev: true }); expect(x(2.5)).toBeCloseTo(60); expect(x(3)).toBeCloseTo(10);
  tap('right', 4); tap('right', 4.5, { rev: true, over: true }); expect(x(4.5)).toBeCloseTo(60); expect(x(4.75)).toBeCloseTo(35); expect(x(5)).toBeCloseTo(10); expect(r.busy(5.01)).toBe(false);
});
test('from the beginning goes back first', () => { const { tap, x } = running([right]); tap('right', 0); tap('right', 2, { again: 1 }); expect(x(2)).toBeCloseTo(110); expect(x(2.5)).toBeCloseTo(60); expect(x(3)).toBeCloseTo(10); expect(x(4)).toBeCloseTo(110); });
test('one that starts over never keeps others waiting, and comes on top', () => { const { tap, x, r } = running([right, round]); tap('round', 0); expect(r.busy(3)).toBe(false); expect(r.moving(3)).toBe(true); expect(x(3.5)).toBeCloseTo(30); tap('right', 4); expect(x(4.5)).toBeCloseTo(80); expect(x(5)).toBeCloseTo(110); tap('round', 6.5, { rev: true }); expect(x(6.5)).toBeCloseTo(110); });
test('at its end a clip stays, or goes back', () => { const b = { ...right, back: true }, { tap, x } = running([b]); tap('right', 0); expect(x(0.99)).toBeCloseTo(109); expect(x(1)).toBeCloseTo(10); });
test('only the stretch between start and end is played', () => { const c = clip('c', 'a', 'x', [k(0, 0), k(4, 400)], { len: 3, start: 1 }), { tap, x, r } = running([c]); tap('c', 0); expect(x(0)).toBeCloseTo(100); expect(x(1)).toBeCloseTo(200); expect(x(2)).toBeCloseTo(300); expect(r.busy(2.01)).toBe(false); });
test('the clip of the page is waited for as well, or taken over', () => {
  const own = clip('own', 'a', 'x', [k(0, 0), k(2, 200)], { len: 2 }), d = doc([page('p', [box('a', 10)], { arrive: 'own' })], [own, far]), p = arrived(d, d.pages[0]); expect(p.time?.len).toBe(2);
  const one = new Clips(p, d, (now) => Math.min(now, 2), 2); one.ask({ do: 'clip', to: 'far' }, 1); expect(one.over(p.nodes[0], 1.5)?.x).toBeUndefined(); expect(one.over(p.nodes[0], 2.5)?.x).toBeCloseTo(550); expect(one.over(p.nodes[0], 4)?.x).toBeCloseTo(900);
  const two = new Clips(p, d, (now) => Math.min(now, 2), 2); two.ask({ do: 'clip', to: 'far', over: true }, 1); expect(two.over(p.nodes[0], 1.5)?.x).toBeCloseTo(500); expect(two.over(p.nodes[0], 4)?.x).toBeCloseTo(900);
});
test('Next can take them one after another', () => { const { tap, x, r } = running([right, far]); tap('right', 0); tap('far', 0.1); expect(r.skip(0.3, true)).toBe(true); expect(x(0.3)).toBeCloseTo(110); expect(r.busy(0.3)).toBe(true); expect(r.skip(0.5, true)).toBe(true); expect(x(0.5)).toBeCloseTo(900); expect(r.skip(0.6, true)).toBe(false); });
test('Next brings everything to its end, also what waits', () => { const { tap, x, r } = running([right, far, up]); tap('right', 0); tap('far', 0.1); tap('up', 0.2); r.skip(0.3); expect(x(0.3)).toBeCloseTo(900); expect(x(0.3, 'y')).toBeCloseTo(-50); expect(r.busy(0.3)).toBe(false); });
test('a clip with one track moves whatever is tapped, one with more keeps to its own', () => {
  const p = page('p', [box('q', 5)]), one = running([right], p); expect(one.tap('right', 0, {}, 'q')).toBe(true); expect(one.x(1)).toBeCloseTo(105); const two = running([{ ...right, tracks: [...right.tracks, { id: 'b', name: 'B', keys: { x: [k(0, 0)] } }] }], p); expect(two.tap('right', 0, {}, 'q')).toBe(false);
});
test('a turn takes the short way from where the layer stands', () => { const t = clip('t', 'a', 'rot', [k(0, 0, { live: true }), k(1, 10)]), { tap, x } = running([t], page('p', [box('a', 0, { rot: 350 })])); tap('t', 0); expect(x(0.5, 'rot')).toBeCloseTo(0); });
test('a layer that leaves for a while is gone, and back after it', () => { const s: Clip = { id: 's', name: 's', len: 1, fps: 24, tracks: [{ id: 'a', name: 'A', keys: {}, span: [0.5, 1] }] }, { tap, x } = running([s]); tap('s', 0); expect(x(0.2, 'hidden')).toBe(1); expect(x(0.7, 'hidden')).toBe(0); expect(x(5, 'hidden')).toBe(0); });

test('tracks find their layer by hand, by itself, by name; the rest is listed', () => {
  const c: Clip = { id: 'c', name: 'c', len: 1, fps: 24, tracks: ['a', 'z', 'y'].map((id) => ({ id, name: id.toUpperCase(), keys: { x: [k(0, 1)] } })) }, p = page('p', [box('a', 0), { ...box('n', 0), name: 'Z' } as Node, box('o', 0)]);
  expect([...matched(c, p)].map(([t, n]) => [t, n.id])).toEqual([['a', 'a'], ['z', 'n']]); expect(loose(c, p).map((t) => t.id)).toEqual(['y']); const q = { ...p, fit: { c: { y: 'o', a: '' } } }; expect([...matched(c, q)].map(([t, n]) => [t, n.id])).toEqual([['y', 'o'], ['z', 'n']]); expect(loose(c, q).map((t) => t.id)).toEqual(['a']);
});
test('an old file gets a clip for its timeline and looks the same at every moment', () => {
  const n = [box('a', 40, { keys: { x: [k(0, 40), k(2, 240)], opacity: [k(1, 1), k(2, 0)] } } as Partial<Node>), box('b', 3, { span: [1, 2] } as Partial<Node>), box('c', 7)], d = doc([page('p', n, { time: { len: 3, fps: 24, loop: true } }), page('q', [box('e', 1)])]), o = clipped(d); expect(o.clips).toHaveLength(1); expect(o.clips![0]).toMatchObject({ name: 'Timeline', len: 3, loop: true }); expect(o.pages[0].arrive).toBe(o.pages[0].open); expect(o.pages[1]).toBe(d.pages[1]);
  for (const t of [0, 0.5, 1.3, 2, 2.9]) expect((posePage(o.pages[0], t, []) as Page).nodes).toEqual((posePage(d.pages[0], t, []) as Page).nodes);
  const none = doc([page('p', [box('a', 1)])]); expect(clipped(none)).toBe(none);
});
test('opening another clip and coming back changes nothing', () => {
  moment.t = 0; const d = poseDoc(clipped(doc([page('p', [box('a', 40, { keys: { x: [k(0, 40), k(2, 240)] } } as Partial<Node>), box('b', 3)], { time: { len: 2, fps: 24 } })]))), e = { ...d, clips: [...d.clips!, right, up] }, own = d.pages[0].arrive!;
  const tapped = poseDoc({ ...e, pages: [loaded(e, e.pages[0], 'right')] }); expect(at(tapped.pages[0], 'a').x).toBe(240); expect(at(tapped.pages[0], 'a').keys.x[0].v).toBe(240); expect(at(tapped.pages[0], 'a').keys.x[1].v).toBe(340); expect(clipped(tapped, e).clips).toBe(e.clips);
  const back = poseDoc({ ...tapped, pages: [loaded(tapped, tapped.pages[0], own)] }); expect(back.pages[0].nodes).toEqual(e.pages[0].nodes); expect(poseDoc(settled(tapped), 0).pages[0].nodes).toEqual(e.pages[0].nodes); expect(resumed(settled(tapped), tapped).pages[0].open).toBe('right');
});
test('points made while a clip is open go into that clip only, the first one from where the layer is', () => {
  const d = doc([page('p', [box('a', 40)])], [{ ...right, tracks: [] }]), o = { ...d, pages: [loaded(d, d.pages[0], 'right')] }; const put = (e: Doc, keys: Key[]) => clipped({ ...e, pages: e.pages.map((p) => ({ ...p, nodes: p.nodes.map((n) => ({ ...n, keys: { x: keys } }) as Node) })) }, e);
  const one = put(o, [k(0, 40)]); expect(at(one.pages[0], 'a').keys.x[0].live).toBe(true); expect(clipOf(one, 'right')!.tracks[0].keys.x).toHaveLength(1); const two = put(one, [...at(one.pages[0], 'a').keys.x, k(1, 90)]); expect(clipOf(two, 'right')!.tracks[0].keys.x.map((x) => x.v)).toEqual([40, 90]);
  expect(at(settled(two).pages[0], 'a')).toMatchObject({ x: 40 }); expect(at(settled(two).pages[0], 'a').keys).toBeUndefined();
});
test('a clip on two pages changes on both, and a copied page has its own', () => {
  const d = doc([page('p', [box('a', 40)]), page('q', [box('a2', 70, { name: 'A' })])], [right]), o = { ...d, pages: d.pages.map((p) => loaded(d, p, 'right')) }; expect(at(o.pages[1], 'a2').keys.x.map((x: Key) => x.v)).toEqual([70, 170]);
  const e = clipped({ ...o, pages: [{ ...o.pages[0], nodes: o.pages[0].nodes.map((n) => ({ ...n, keys: { x: [n.keys!.x[0], { ...n.keys!.x[1], v: 60 }] } }) as Node) }, o.pages[1]] }, o); expect(at(e.pages[1], 'a2').keys.x.map((x: Key) => x.v)).toEqual([70, 90]);
  const copy: Page = { ...e.pages[0], id: 'r', nodes: e.pages[0].nodes.map((n) => ({ ...n, id: 'a3' }) as Node) }, f = clipped({ ...e, pages: [...e.pages, copy] }, e); expect(f.clips).toHaveLength(2); expect(f.pages[2].open).toBe(f.clips![1].id); expect(f.clips![1].tracks[0].id).toBe('a3'); expect(new Set(f.clips!.map((c) => c.name)).size).toBe(2);
});
test('deleting a layer takes its track along, unless another page needs it', () => {
  const two: Clip = { ...right, tracks: [...right.tracks, { id: 'b', name: 'B', keys: { x: [k(0, 0), k(1, 5)] } }] }, d = doc([page('p', [box('a', 40), box('b', 1)])], [two]), o = { ...d, pages: [loaded(d, d.pages[0], 'right')] }, drop = (e: Doc) => clipped({ ...e, pages: e.pages.map((p, i) => (i ? p : { ...p, nodes: p.nodes.filter((n) => n.id !== 'b') })) }, e); expect(drop(o).clips![0].tracks.map((t) => t.id)).toEqual(['a']);
  const both = { ...o, pages: [...o.pages, loaded(d, page('q', [box('b9', 1, { name: 'B' })]), 'right')] }; expect(drop(both).clips![0].tracks.map((t) => t.id)).toEqual(['a', 'b']);
});
