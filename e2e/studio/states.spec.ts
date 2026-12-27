import { expect, test } from '@playwright/test';
import { createServer, type ViteDevServer } from 'vite';
import type { Clip, Doc, Field, Node, Page } from '../../src/studio/model';
import type { Arrow, Piece, States } from '../../src/studio/states';
import type { Deck as DeckOf } from '../../src/studio/staterun';
import type { Key } from '../../src/tools/media/keys';

type M = typeof import('../../src/studio/staterun') & typeof import('../../src/studio/model') & typeof import('../../src/studio/states') & typeof import('../../src/studio/present');
let { Deck, make, graphOf, circlesIn, valueCircles, deadlocks, broken, renewed, renamedIn, Run } = {} as M, vite: ViteDevServer;
test.beforeAll(async () => {
  const nothing: any = new Proxy(function () {}, { get: (_, k) => (k === Symbol.toPrimitive ? () => 0 : k === 'then' ? undefined : nothing), apply: () => nothing, construct: () => nothing, set: () => true }), g = globalThis as any; g.document ??= nothing; g.window ??= g; g.FontFace ??= nothing; // a screen that is not there
  vite = await createServer({ server: { middlewareMode: true, hmr: false, ws: false, watch: null }, optimizeDeps: { noDiscovery: true, include: [] }, appType: 'custom', logLevel: 'error' });
  const l = await Promise.all(['model', 'states', 'staterun', 'present'].map((m) => vite.ssrLoadModule(`/src/studio/${m}.ts`))); ({ Deck, make, graphOf, circlesIn, valueCircles, deadlocks, broken, renewed, renamedIn, Run } = Object.assign({}, ...l) as M);
});
test.afterAll(() => vite?.close());

/* The rules of the state graph, without a screen: the time is given by hand, so every one of them can be checked to the moment. */
const k = (t: number, v: number, x: Partial<Key> = {}): Key => ({ t, v, how: 'line', ...x });
const box = (id: string, x = 0, more: Partial<Node> = {}): Node => ({ ...make.rect({ x, y: 0, w: 100, h: 100 }), id, name: id.toUpperCase(), ...more }) as Node;
const clip = (id: string, layer: string, to: number, more: Partial<Clip> = {}, dial = 'x'): Clip => ({ id, name: id, len: 1, fps: 24, tracks: [{ id: layer, name: layer.toUpperCase(), keys: { [dial]: [k(0, 0, { live: true }), k(more.len ?? 1, to)] } }], ...more });
const play = (...l: string[]) => l.map((to) => ({ do: 'clip' as const, to }));
const st = (id: string, clips: string[] = [], more: object = {}): Piece => ({ id, name: id, kind: 'state', x: 0, y: 0, ...(clips.length && { arrive: play(...clips) }), ...more }) as Piece;
const pc = (kind: Piece['kind'], id: string, more: object = {}): Piece => ({ id, name: id, kind, x: 0, y: 0, ...more }) as unknown as Piece;
let nr = 0;
const ar = (from: string, to: string | undefined, more: Partial<Arrow> = {}): Arrow => ({ id: `${from}>${to ?? ''}${nr++}`, from, ...(to && { to }), ...more });
const NEXT = { on: [{ is: 'next' as const }] }, tapOn = (of: string, n?: 1 | 2 | 3) => ({ on: [{ is: 'tap' as const, of, ...(n && { n }) }] }), set = (name: string, to: string, more = {}) => ({ do: 'set' as const, name, to, ...more });
const pg = (id: string, states?: States, nodes: Node[] = [box('a')], more: Partial<Page> = {}): Page => ({ id, name: id, w: 1000, h: 600, bg: '#ffffff', nodes, ...(states && { states }), ...more }) as Page;
const num = (name: string, value = ''): Field => ({ name, type: 'number', value }) as Field;
/** A showing whose first page is up. Orders to leave are followed as the show does it. */
const show = (pages: Page[], clips: Clip[] = [], fields: Field[] = [], rnd?: () => number) => {
  const d: DeckOf = new Deck({ id: 'd', name: 'Test', pages, fields, clips } as unknown as Doc, rnd); d.arrive(pages[0], 0);
  const w = (of?: string) => d.walkers.find((x) => (of ? x.node === of : !x.node))!, left: any[] = []; const flush = () => { for (const o of d.orders.splice(0)) { if ('rest' in o) o.rest(); else left.push('tap' in o ? o.tap.do : o.to ?? 'next'); } };
  return { d, left, at: (now: number, of?: string) => { d.tick(now); flush(); return w(of)?.cur?.id; }, x: (now: number, id = 'a', dial = 'x') => { d.tick(now); const n = d.run.page.nodes.find((q) => q.id === id)!; return (d.run.clips.over(n, now) as any)?.[dial] ?? (n as any)[dial]; }, next: (now: number) => { const r = d.next(now); flush(); return r; }, back: (now: number) => d.back(now),
    tap: (now: number, ...l: string[]) => { let rest = 0; d.tap(l, now, () => false, () => { rest++; }); flush(); return () => rest; }, val: (n: string) => d.read(n), go: (i: number, now: number, came: any = 'next') => d.arrive(pages[i], now, came) };
};
const G = (pieces: Piece[], arrows: Arrow[], more: Partial<States> = {}): States => ({ pieces, arrows, ...more });
const E = pc('entry', 'E'), X = pc('exit', 'X'), ANY = pc('any', 'N');
const L = (id = 'a', to = 100, more: Partial<Clip> = {}) => clip(`${id}${to}`, id, to, more);

test.describe('states and arrows', () => {
  test('a graph begins at its entry, and an arrow without a trigger waits for the state to end', () => {
    const s = show([pg('p', G([E, st('A', ['a100']), st('B', ['a500'])], [ar('E', 'A'), ar('A', 'B')]))], [L(), L('a', 500)]); expect(s.at(0)).toBe('A'); expect(s.x(0.5)).toBeCloseTo(50); expect(s.at(0.99)).toBe('A'); expect(s.at(1.01)).toBe('B'); expect(s.x(1.5)).toBeCloseTo(300); expect(s.x(9)).toBeCloseTo(500);
  });
  test('however late anybody looks, everything has happened in its time', () => {
    const f = () => show([pg('p', G([E, st('A', ['a100']), st('B', ['a500']), st('C', ['a0'])], [ar('E', 'A'), ar('A', 'B'), ar('B', 'C', { wait: 0.5 })]))], [L(), L('a', 500), L('a', 0)]), a = f(), b = f(); for (let t = 0; t < 3; t += 0.013) a.d.tick(t); expect(a.x(3)).toBeCloseTo(b.x(3), 5); expect(b.x(3)).toBeCloseTo(250); expect(b.at(3)).toBe('C');
  });
  test('a tap waits until the timeline has ended, with Override it takes over from where things are', () => {
    const f = (busy?: 'over') => show([pg('p', G([E, st('A', ['a100']), st('B', ['a500'])], [ar('E', 'A'), ar('A', 'B', { ...tapOn('a'), busy })]))], [L(), L('a', 500)]);
    const w = f(); w.tap(0.5, 'a'); expect(w.at(0.6)).toBe('A'); expect(w.x(0.9)).toBeCloseTo(90); expect(w.at(1)).toBe('B'); expect(w.x(1.5)).toBeCloseTo(300);
    const o = f('over'); o.tap(0.5, 'a'); expect(o.at(0.5)).toBe('B'); expect(o.x(0.5)).toBeCloseTo(50); expect(o.x(1)).toBeCloseTo(275); expect(o.x(1.5)).toBeCloseTo(500);
  });
  test('of two taps while something runs only the last one counts', () => { const s = show([pg('p', G([E, st('A', ['a100']), st('B'), st('C')], [ar('E', 'A'), ar('A', 'B', tapOn('a')), ar('A', 'C', tapOn('b'))]), [box('a'), box('b')])], [L()]); s.tap(0.2, 'a'); s.tap(0.4, 'b'); expect(s.at(1.1)).toBe('C'); });
  test('the topmost arrow that fits is taken', () => {
    const g = (w: string) => G([E, st('A'), st('B'), st('C')], [ar('E', 'A'), ar('A', 'B', { ...NEXT, if: `=@go=${w}` }), ar('A', 'C', NEXT)]), a = show([pg('p', g('1'))], [], [num('go', '1')]), b = show([pg('p', g('2'))], [], [num('go', '1')]); a.next(1); b.next(1); expect(a.at(1)).toBe('B'); expect(b.at(1)).toBe('C');
  });
  test('an arrow that is off does not exist', () => { const s = show([pg('p', G([E, st('A'), st('B')], [ar('E', 'A'), ar('A', 'B', { off: true })]))]); expect(s.at(5)).toBe('A'); });
  test('wait, after some seconds, and seconds before the end', () => {
    const f = (x: Partial<Arrow>) => show([pg('p', G([E, st('A', ['a100']), st('B')], [ar('E', 'A'), ar('A', 'B', x)]))], [L('a', 100, { len: 2 })].map((c) => ({ ...c, id: 'a100' })));
    const a = f({ wait: 1 }); expect(a.at(2.9)).toBe('A'); expect(a.at(3.1)).toBe('B'); const b = f({ on: [{ is: 'after', s: 3 }] }); expect(b.at(2.9)).toBe('A'); expect(b.at(3.05)).toBe('B'); const c = f({ wait: -0.5 }); expect(c.at(1.4)).toBe('A'); expect(c.at(1.55)).toBe('B');
  });
  test('a window opens and closes with another clip', () => {
    const f = (x: Partial<Arrow>) => show([pg('p', G([E, st('A', ['a100']), st('B')], [ar('E', 'A'), ar('A', 'B', { ...NEXT, busy: 'over', ...x })]))], [L()]), take = (x: Partial<Arrow>, t: number) => { const s = f(x); s.next(t); return s.at(t); };
    const after = { after: { of: 'a100', is: 'begins' as const, s: 0.5 } }, before = { before: { of: 'a100', is: 'ends' as const } }; expect(take(after, 0.3)).toBe('A'); expect(take(after, 0.6)).toBe('B'); expect(take(before, 0.6)).toBe('B'); expect(take(before, 1.2)).toBe('A'); expect(take({ after: { of: 'a100', is: 'begins', part: 50 } }, 0.4)).toBe('A'); expect(take({ after: { of: 'a100', is: 'begins', part: 50 } }, 0.6)).toBe('B');
  });
  test('what happens on the way out plays before the next state begins', () => { const s = show([pg('p', G([E, st('A', [], { leave: play('a100') }), st('B', ['a500'])], [ar('E', 'A'), ar('A', 'B', NEXT)]))], [L(), L('a', 500)]); s.next(1); expect(s.at(1.5)).toBe('A'); expect(s.x(1.5)).toBeCloseTo(50); expect(s.at(2.05)).toBe('B'); expect(s.x(3)).toBeCloseTo(500); });
  test('what repeats while one is there comes on top, and stops when one leaves', () => {
    const wob = { ...clip('wob', 'a', 0, { loop: true }, 'x'), tracks: [{ id: 'a', name: 'A', keys: { x: [k(0, 0), k(0.5, 20), k(1, 0)] } }] }, s = show([pg('p', G([E, st('A', ['a100'], { during: play('wob') }), st('B')], [ar('E', 'A'), ar('A', 'B', NEXT)]))], [L(), wob]); expect(s.x(1.5)).toBeCloseTo(120); expect(s.at(2)).toBe('A'); s.next(2.5); expect(s.at(2.5)).toBe('B'); expect(s.x(3.5)).toBeCloseTo(100);
  });
  test('a state plays at its own speed, and duration on the arrow blends into it', () => {
    const s = show([pg('p', G([E, st('A', ['a100'], { speed: 2 })], [ar('E', 'A')]))], [L()]); expect(s.x(0.25)).toBeCloseTo(50); expect(s.x(0.5)).toBeCloseTo(100);
    const c = { ...L(), tracks: [{ id: 'a', name: 'A', keys: { x: [k(0, 400), k(1, 400)] } }] }, m = show([pg('p', G([E, st('A'), st('B', ['a100'])], [ar('E', 'A'), ar('A', 'B', { ...NEXT, long: 0.5, ease: { how: 'line' } })]))], [c]); m.next(1); expect(m.x(1)).toBeCloseTo(0); expect(m.x(1.25)).toBeCloseTo(200); expect(m.x(1.6)).toBeCloseTo(400);
  });
  test('an arrow without an end does something and stays', () => { const s = show([pg('p', G([E, st('A')], [ar('E', 'A'), ar('A', undefined, { ...tapOn('a'), do: [set('n', '=@n+1')] })]))], [], [num('n')]); s.tap(1, 'a'); s.tap(2, 'a'); expect(s.val('n')).toBe(2); expect(s.at(2)).toBe('A'); });
  test('once, and in turns', () => {
    const s = show([pg('p', G([E, st('A')], [ar('E', 'A'), ar('A', undefined, { ...tapOn('a'), often: 'once', do: [set('n', '=@n+1')] })]))], [], [num('n')]); s.tap(1, 'a'); s.tap(2, 'a'); expect(s.val('n')).toBe(1);
    const t = show([pg('p', G([E, st('A')], [ar('E', 'A'), ...['1', '2', '3'].map((v) => ar('A', undefined, { ...tapOn('a'), often: 'turns' as const, do: [set('n', `=@n*10+${v}`)] }))]))], [], [num('n')]); for (let i = 1; i < 6; i++) t.tap(i, 'a'); expect(t.val('n')).toBe(12312);
  });
  test('an arrow from anywhere works in every state', () => { const s = show([pg('p', G([E, ANY, st('A'), st('B'), st('H')], [ar('E', 'A'), ar('A', 'B', NEXT), ar('N', 'H', { on: [{ is: 'key', key: 'h' }] })]))]); s.next(1); expect(s.d.key('H', 2)).toBe(true); expect(s.at(2)).toBe('H'); expect(s.d.key('j', 3)).toBe(false); });
  test('ignored while something runs, if it says so', () => { const s = show([pg('p', G([E, st('A', ['a100']), st('B')], [ar('E', 'A'), ar('A', 'B', { ...tapOn('a'), busy: 'ignore' })]))], [L()]); s.tap(0.5, 'a'); expect(s.at(2)).toBe('A'); s.tap(2.5, 'a'); expect(s.at(2.5)).toBe('B'); });
});

test.describe('conditions, routers, random', () => {
  test('a condition is taken the moment it becomes true, once', () => {
    const s = show([pg('p', G([E, ANY, st('A')], [ar('E', 'A'), ar('N', undefined, { if: '=@n>2', do: [set('m', '=@m+1')] }), ar('A', undefined, { ...tapOn('a'), do: [set('n', '=@n+1')] })]))], [], [num('n'), num('m')]); s.tap(1, 'a'); s.tap(2, 'a'); expect(s.val('m')).toBe(0); s.tap(3, 'a'); expect(s.val('m')).toBe(1); s.tap(4, 'a'); s.at(9); expect(s.val('m')).toBe(1);
  });
  test('a condition on the time in the state', () => { const s = show([pg('p', G([E, st('A'), st('B')], [ar('E', 'A'), ar('A', 'B', { if: '=TIME>1.5' })]))]); expect(s.at(1.4)).toBe('A'); expect(s.at(1.6)).toBe('B'); });
  test('a router asks its rows, all of them or any', () => {
    const f = (rows: any[], any = false) => show([pg('p', G([E, pc('router', 'R', { rows, any }), st('Y'), st('Z')], [ar('E', 'R'), ar('R', 'Y', { out: 'true' }), ar('R', 'Z', { out: 'false' })]))], [], [num('n', '5'), { name: 'who', type: 'text', value: 'Ann' } as Field]).at(0), n = (is: string, to: any) => ({ what: 'variable', name: 'n', is, to });
    expect(f([])).toBe('Y'); expect(f([n('is', '5')])).toBe('Y'); expect(f([n('not', '5')])).toBe('Z'); expect(f([n('more', '4')])).toBe('Y'); expect(f([n('less', '5')])).toBe('Z'); expect(f([n('of', ['1', '5'])])).toBe('Y'); expect(f([n('is', '5'), n('is', '6')])).toBe('Z'); expect(f([n('is', '5'), n('is', '6')], true)).toBe('Y'); expect(f([{ what: 'variable', name: 'who', is: 'is', to: 'ann' }])).toBe('Y'); expect(f([{ what: 'visits', is: 'is', to: '1' }])).toBe('Y'); expect(f([{ what: 'came', is: 'is', to: 'start' }])).toBe('Y'); expect(f([{ what: 'value', name: '@n*2', is: 'is', to: '10' }])).toBe('Y');
  });
  test('a router with a formula knows how one came here and how often', () => {
    const r = (f: string) => G([E, pc('router', 'R', { if: f }), st('Y'), st('Z')], [ar('E', 'R'), ar('R', 'Y', { out: 'true' }), ar('R', 'Z', { out: 'false' })]), s = show([pg('p', r('=visits>1')), pg('q', r('=from="p"')), pg('r', r('=visits.back>0'))]); expect(s.at(0)).toBe('Z'); s.go(1, 1); expect(s.at(1)).toBe('Y'); s.go(0, 2, 'back'); expect(s.at(2)).toBe('Y'); s.go(2, 3); expect(s.at(3)).toBe('Z'); s.go(2, 4, 'back'); expect(s.at(4)).toBe('Y');
  });
  test('entry has a row for each page that leads here', () => {
    const g = G([E, st('S'), st('Q'), st('O')], [ar('E', 'O', { out: 'else' }), ar('E', 'S', { out: 'start' }), ar('E', 'Q', { out: 'q' })]), s = show([pg('p', g), pg('q'), pg('r')]); expect(s.at(0)).toBe('S'); s.go(1, 1); s.go(0, 2); expect(s.at(2)).toBe('Q'); s.go(2, 3); s.go(0, 4); expect(s.at(4)).toBe('O');
  });
  test('random goes by weight, never the same twice, or each once', () => {
    const rn = (fresh: any, w = [1, 1, 1]) => G([E, st('H'), pc('random', 'R', { fresh, ways: w.map((x, i) => ({ id: `w${i}`, name: '', w: x })) }), ...w.map((_, i) => st(`S${i}`))], [ar('E', 'H'), ar('H', 'R', NEXT), ...w.flatMap((_, i) => [ar('R', `S${i}`, { out: `w${i}` }), ar(`S${i}`, 'H')])]);
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, run = (g: States, n: number) => { const s = show([pg('p', g)], [], [], rnd), out: string[] = []; for (let i = 1; i <= n; i++) { s.d.next(i); out.push([0, 1, 2].map((q) => `S${q}`).find((q) => (s.d as any).log.get(q)?.some((r: any) => r.began === i))!); } return out; };
    const a = run(rn('again'), 60); a.forEach((x, i) => i && expect(x).not.toBe(a[i - 1])); const e = run(rn('each'), 30); for (let i = 0; i < 30; i += 3) expect(new Set(e.slice(i, i + 3)).size).toBe(3); const w = run(rn(undefined, [8, 1, 1]), 300).filter((x) => x === 'S0').length; expect(w).toBeGreaterThan(205); expect(w).toBeLessThan(275); expect(run(rn(undefined, [0, 1, 0]), 10)).toEqual(Array(10).fill('S1'));
  });
  test('going straight past a state counts as if it had played', () => {
    const g = (to = 'C', c: string[] = []) => G([E, pc('router', 'R', { rows: [{ what: 'variable', name: 'n', is: 'is', to: '1' }] }), st('I', ['a100']), st('C', c), ANY], [ar('E', 'R'), ar('R', 'I', { out: 'true' }), ar('R', to, { out: 'false' }), ar('I', 'C'), ar('N', undefined, { on: [{ is: 'key', key: 'k' }], after: { of: 'a100', is: 'ends' }, do: [set('m', '1')] })]);
    const s = show([pg('p', g())], [L()], [num('n'), num('m')]); expect(s.at(0)).toBe('C'); expect(s.x(0)).toBeCloseTo(100); s.d.key('k', 0.1); expect(s.val('m')).toBe(1);
    const t = show([pg('p', g('C', ['a500']))], [L(), L('a', 500)], [num('n'), num('m')]); expect(t.x(0)).toBeCloseTo(100); expect(t.x(1)).toBeCloseTo(500);
  });
});

test.describe('variables', () => {
  const tapSet = (a: any, fields: Field[]) => show([pg('p', G([E, st('A')], [ar('E', 'A'), ar('A', undefined, { ...tapOn('a'), do: [a] })]))], [], fields);
  test('they change at once, also while something runs, and the file stays as it is', () => { const s = show([pg('p', G([E, st('A', ['a100']), ANY], [ar('E', 'A'), ar('N', undefined, { ...tapOn('a'), do: [set('n', '=@n+1')] })]))], [L()], [num('n', '4')]); s.tap(0.1, 'a'); s.tap(0.2, 'a'); s.tap(0.3, 'a'); expect(s.val('n')).toBe(7); expect(s.d.given.fields[0].value).toBe('4'); expect(s.d.doc.fields[0].value).toBe('7'); });
  test('one counts up over time, in whole numbers, and is there at the end', () => { const s = tapSet(set('n', '100', { long: 2, ease: { how: 'line' } }), [num('n')]); s.tap(1, 'a'); s.at(1.505); expect(s.val('n')).toBe(25); s.at(2); expect(Number.isInteger(s.val('n'))).toBe(true); s.at(3); expect(s.val('n')).toBe(100); const d = tapSet(set('n', '1', { long: 2, whole: false, ease: { how: 'line' } }), [num('n')]); d.tap(1, 'a'); d.at(2); expect(d.val('n') as number).toBeCloseTo(0.5, 1); });
  test('started again it goes on from where it is', () => { const s = tapSet(set('n', '100', { long: 2, ease: { how: 'line' } }), [num('n')]); s.tap(0, 'a'); s.at(1); s.tap(1, 'a'); s.at(1.01); expect(s.val('n') as number).toBeGreaterThan(48); s.at(2); expect(s.val('n') as number).toBeGreaterThan(70); expect(s.val('n') as number).toBeLessThan(80); });
  test('conditions are watched while it counts', () => { const s = show([pg('p', G([E, st('A'), st('B'), ANY], [ar('E', 'A'), ar('A', undefined, { ...NEXT, do: [set('n', '100', { long: 1, ease: { how: 'line' } })] }), ar('A', 'B', { if: '=@n>=50' })]))], [], [num('n')]); s.next(1); expect(s.at(1.45)).toBe('A'); expect(s.at(1.6)).toBe('B'); });
  test('text and yes or no change at once', () => { const s = tapSet(set('t', '="Hi "&@t', { long: 1 }), [{ name: 't', type: 'text', value: 'Ann' } as Field]); s.tap(1, 'a'); expect(s.val('t')).toBe('Hi Ann'); const b = tapSet(set('b', '=NOT(@b)'), [{ name: 'b', type: 'bool', value: '' } as Field]); b.tap(1, 'a'); expect(b.d.doc.fields[0].value).toBe('yes'); b.tap(2, 'a'); expect(b.d.doc.fields[0].value).toBe(''); });
  test('a Set piece that takes time is waited for', () => { const s = show([pg('p', G([E, pc('set', 'S', { field: 'n', to: '10', long: 1 }), st('B')], [ar('E', 'S'), ar('S', 'B')]))], [], [num('n')]); expect(s.at(0.5)).toBe('S'); expect(s.at(1.01)).toBe('B'); expect(s.val('n')).toBe(10); });
  test('they are kept from page to page', () => { const g = G([E, st('A')], [ar('E', 'A', { do: [set('n', '=@n+1')] })]), s = show([pg('p', g), pg('q')], [], [num('n')]); expect(s.val('n')).toBe(1); s.go(1, 1); s.go(0, 2); expect(s.val('n')).toBe(2); });
  test('taps on a layer are counted', () => { const s = show([pg('p', G([E, st('A'), st('B')], [ar('E', 'A'), ar('A', 'B', { if: '=A.taps>=3' })]))]); s.tap(1, 'a'); s.tap(2, 'a'); expect(s.at(2)).toBe('A'); s.tap(3, 'a'); expect(s.at(3)).toBe('B'); });
});

test.describe('Next, skip and Back', () => {
  const skip = ar('N', undefined, { on: [{ is: 'next' }, { is: 'tap', of: 'page' }], do: [{ do: 'skip' }] }), g = () => G([E, st('A', ['a100']), st('B', ['a500']), X, ANY], [skip, ar('E', 'A'), ar('A', 'B', NEXT), ar('B', 'X', NEXT)]);
  test('one press skips what runs, the next one goes on, the last one leaves', () => { const s = show([pg('p', g())], [L(), L('a', 500)]); expect(s.next(0.3)).toBe(true); expect(s.at(0.3)).toBe('A'); expect(s.x(0.3)).toBeCloseTo(100); s.next(0.4); expect(s.at(0.4)).toBe('B'); expect(s.x(0.9)).toBeCloseTo(300); s.next(1); expect(s.x(1)).toBeCloseTo(500); s.next(1.1); expect(s.left).toEqual(['next']); });
  test('what waits begins after a skip, and needs its own press', () => { const s = show([pg('p', G([E, ANY, st('A', ['a100']), st('B', ['a500'])], [skip, ar('E', 'A'), ar('A', 'B')]))], [L(), L('a', 500)]); s.next(0.2); expect(s.at(0.2)).toBe('B'); expect(s.x(0.7)).toBeCloseTo(300); s.next(0.8); expect(s.x(0.8)).toBeCloseTo(500); });
  test('a skipped number is at its last value', () => { const s = show([pg('p', G([E, ANY, st('A')], [skip, ar('E', 'A', { do: [set('n', '9', { long: 5 })] })]))], [], [num('n')]); s.next(1); expect(s.val('n')).toBe(9); });
  test('loops do not count as running', () => { const s = show([pg('p', G([E, ANY, st('A', [], { during: play('lo') }), st('B')], [skip, ar('E', 'A'), ar('A', 'B', NEXT)]))], [clip('lo', 'a', 5, { loop: true })]); s.next(1); expect(s.at(1)).toBe('B'); });
  test('a tap on the empty page skips as well, a tap on a button belongs to it', () => { const h = g(); h.arrows.push(ar('N', undefined, { ...tapOn('b'), do: [set('n', '=@n+1')] })); const s = show([pg('p', h, [box('a'), box('b')])], [L(), L('a', 500)], [num('n')]); const r = s.tap(0.2, 'b'); expect(r()).toBe(0); expect(s.val('n')).toBe(1); expect(s.x(0.25)).toBeCloseTo(25); s.tap(0.3); expect(s.x(0.3)).toBeCloseTo(100); });
  test('nothing for Next means the page is left', () => { const s = show([pg('p', G([E, st('A')], [ar('E', 'A')]))]); expect(s.next(1)).toBe(false); });
  test('Back goes the way one came and keeps the variables', () => { const h = g(); h.arrows[2].do = [set('n', '7')]; const s = show([pg('p', h)], [L(), L('a', 500)], [num('n')]); s.next(2); s.at(4); expect(s.x(4)).toBeCloseTo(500); expect(s.back(5)).toBe(true); expect(s.at(5)).toBe('A'); expect(s.x(5)).toBeCloseTo(100); expect(s.val('n')).toBe(7); s.next(6); expect(s.at(6)).toBe('B'); s.back(8); expect(s.back(9)).toBe(false); });
  test('the way out plays before the page is left', () => { const s = show([pg('p', G([E, st('A'), st('O', ['a100']), X], [ar('E', 'A'), ar('A', 'O', { on: [{ is: 'leave' }] }), ar('O', 'X')]))], [L()]); expect(s.next(1)).toBe(false); expect(s.d.release({ out: true, to: 'z' }, 1)).toBe(false); expect(s.at(1.5)).toBe('O'); expect(s.left).toEqual([]); s.at(2.1); expect(s.left).toEqual(['z']); });
  test('an Exit can say where to', () => { const s = show([pg('p', G([E, st('A'), X], [ar('E', 'A'), ar('A', 'X', { ...tapOn('a'), into: 'r' })])), pg('q'), pg('r')]); s.tap(1, 'a'); expect(s.left).toEqual(['r']); });
});

test.describe('frames, Repeat and splits', () => {
  test('an arrow from a frame works in every state in it', () => { const s = show([pg('p', G([E, pc('frame', 'F', { first: 'A' }), st('A', [], { in: 'F' }), st('B', [], { in: 'F' }), st('H')], [ar('E', 'F'), ar('A', 'B', NEXT), ar('F', 'H', { on: [{ is: 'key', key: 'h' }] })]))]); s.next(1); expect(s.at(1)).toBe('B'); s.d.key('h', 2); expect(s.at(2)).toBe('H'); expect(s.d.key('h', 3)).toBe(false); });
  test('a frame has ended when nothing leads on in it', () => { const s = show([pg('p', G([E, pc('frame', 'F', { first: 'A' }), st('A', ['a100'], { in: 'F' }), st('B', ['a500'], { in: 'F' }), st('C')], [ar('E', 'F'), ar('A', 'B'), ar('F', 'C')]))], [L(), L('a', 500)]); expect(s.at(1.9)).toBe('B'); expect(s.at(2.1)).toBe('C'); });
  test('Repeat goes round a number of times, or until something is true', () => {
    const f = (x: object) => show([pg('p', G([E, pc('repeat', 'F', { first: 'A', ...x }), st('A', ['a100'], { in: 'F' }), st('C')], [ar('E', 'F', { do: [set('n', '0')] }), ar('A', undefined, { on: [{ is: 'when', at: { of: 'a100', is: 'ends' } }], do: [set('n', '=@n+1')] }), ar('F', 'C')]))], [L()], [num('n')]);
    const a = f({ times: 3 }); expect(a.at(2.9)).toBe('A'); expect(a.at(3.1)).toBe('C'); expect(a.val('n')).toBe(3); const b = f({ until: '=@n>=2' }); expect(b.at(1.9)).toBe('A'); expect(b.at(2.1)).toBe('C');
  });
  test('the parts of a split begin with their own first point, from where the layers are then', () => {
    const c: Clip = { id: 'c', name: 'c', len: 2, fps: 24, tracks: [{ id: 'a', name: 'A', keys: { x: [k(0, 0), k(1, 100)] } }, { id: 'b', name: 'B', keys: { x: [k(1, 0, { live: true }), k(2, 100)] } }] }, parts = [{ id: 'p1', name: '1', on: ['a'] }, { id: 'p2', name: '2', on: ['b'] }];
    const s = show([pg('p', G([E, pc('split', 'S', { clip: 'c', parts }), st('C')], [ar('E', 'S'), ar('S', 'C')]), [box('a'), box('b', 40)])], [c]); expect(s.x(0.5)).toBeCloseTo(50); expect(s.x(0.5, 'b')).toBeCloseTo(40); expect(s.x(1.5, 'b')).toBeCloseTo(70); expect(s.at(1.9)).toBe('S'); expect(s.at(2.05)).toBe('C');
    const f = show([pg('p', G([E, ANY, pc('split', 'S', { clip: 'c', parts }), st('C')], [ar('E', 'S'), ar('N', undefined, { on: [{ is: 'when', at: { of: 'S', is: 'first' } }], do: [set('n', '1')] }), ar('N', undefined, { on: [{ is: 'when', at: { of: 'p2', is: 'begins', s: 0.5 } }], do: [set('m', '1')] })]), [box('a'), box('b', 40)])], [c], [num('n'), num('m')]); f.at(0.95); expect(f.val('n')).toBe(0); f.at(1.1); expect(f.val('n')).toBe(1); f.at(1.4); expect(f.val('m')).toBe(0); f.at(1.55); expect(f.val('m')).toBe(1);
  });
  test('a split is skipped as a whole', () => { const c: Clip = { id: 'c', name: 'c', len: 2, fps: 24, tracks: [{ id: 'a', name: 'A', keys: { x: [k(0, 0), k(1, 100)] } }, { id: 'b', name: 'B', keys: { x: [k(1, 0), k(2, 100)] } }] }, s = show([pg('p', G([E, ANY, pc('split', 'S', { clip: 'c', parts: [{ id: 'p1', name: '', on: ['a'] }, { id: 'p2', name: '', on: ['b'] }] }), st('C')], [ar('N', undefined, { ...NEXT, do: [{ do: 'skip' }] }), ar('E', 'S'), ar('S', 'C')]), [box('a'), box('b')])], [c]); s.next(0.2); expect(s.at(0.2)).toBe('C'); expect(s.x(0.2)).toBeCloseTo(100); expect(s.x(0.2, 'b')).toBeCloseTo(100); });
});

test.describe('several graphs, markers, events', () => {
  test('page and layers each have their own, side by side', () => { const own = G([st('U'), st('V', ['a100'])], [ar('U', 'V', { on: [{ is: 'tap' }] })]), s = show([pg('p', G([E, st('A'), st('B')], [ar('E', 'A'), ar('A', 'B', NEXT)]), [box('a', 0, { states: own } as any)])], [L()]); expect(s.at(0, 'a')).toBe('U'); s.next(1); expect(s.at(1)).toBe('B'); expect(s.at(1, 'a')).toBe('U'); s.tap(2, 'a'); expect(s.at(2, 'a')).toBe('V'); expect(s.x(2.5)).toBeCloseTo(50); });
  test('a marker can start something, and another page remembers it', () => {
    const c = { ...L(), marks: [{ id: 'm', t: 0.6, name: 'M' }] } as Clip, when = { on: [{ is: 'when' as const, at: { of: 'm', is: 'begins' as const } }] }, g = G([E, st('A', ['a100']), ANY], [ar('E', 'A'), ar('N', undefined, { ...when, do: [set('n', '=@n+1')] })]), q = G([E, st('Q'), st('Z')], [ar('E', 'Q'), ar('Q', 'Z', { ...NEXT, after: { of: 'm', is: 'begins' } })]);
    const s = show([pg('p', g), pg('q', q)], [c], [num('n')]); s.at(0.5); expect(s.val('n')).toBe(0); s.at(0.65); expect(s.val('n')).toBe(1); s.go(1, 1); s.next(2); expect(s.at(2)).toBe('Z'); const t = show([pg('p', g), pg('q', q)], [c], [num('n')]); t.at(0.3); t.go(1, 0.4); t.next(2); expect(t.at(2)).toBe('Q');
  });
  test('a single tap waits only where a double one is listened for', () => {
    const g = G([E, st('A'), st('B'), st('C')], [ar('E', 'A'), ar('A', 'B', tapOn('a')), ar('A', 'C', tapOn('a', 2))]), s = show([pg('p', g)]); s.tap(1, 'a'); expect(s.at(1.1)).toBe('A'); expect(s.at(1.3)).toBe('B'); const d = show([pg('p', g)]); d.tap(1, 'a'); d.tap(1.1, 'a'); expect(d.at(1.1)).toBe('C');
  });
  test('the innermost layer answers, unless it passes the tap on', () => { const f = (pass: boolean) => { const s = show([pg('p', G([E, st('A')], [ar('E', 'A')]), [box('a', 0, { states: G([st('U')], [ar('U', undefined, { on: [{ is: 'tap' }], do: [set('n', '1')], pass })]) } as any), box('b', 0, { states: G([st('U')], [ar('U', undefined, { on: [{ is: 'tap' }], do: [set('m', '1')] })]) } as any)])], [], [num('n'), num('m')]); s.tap(1, 'a', 'b'); return [s.val('n'), s.val('m')]; }; expect(f(false)).toEqual([1, 0]); expect(f(true)).toEqual([1, 1]); });
  test('pointer on and off, pressed and let go take over at once', () => { const c = [L(), L('a', 0)], s = show([pg('p', undefined, [box('a', 0, { states: G([st('U', ['a0']), st('O', ['a100'])], [ar('U', 'O', { on: [{ is: 'over' }] }), ar('O', 'U', { on: [{ is: 'out' }] })]) } as any)])], c); s.at(2, 'a'); s.d.point(2, ['a'], []); expect(s.at(2, 'a')).toBe('O'); s.d.point(2.5, [], ['a']); expect(s.at(2.5, 'a')).toBe('U'); expect(s.x(2.5)).toBeCloseTo(50); expect(s.x(3.5)).toBeCloseTo(0); });
  test('an event can set off another one, and a clip can be paused, moved and stopped', () => {
    const b = ar('N', undefined, { do: [set('n', '1')], on: [{ is: 'key', key: 'z' }] }), key = (q: string, a: any) => ar('N', undefined, { on: [{ is: 'key', key: q }], do: [a] }), s = show([pg('p', G([E, ANY, st('A', ['a100'])], [ar('E', 'A'), b, key('e', { do: 'event', to: b.id }), key('p', { do: 'pause', to: 'a100' }), key('g', { do: 'go', to: 'a100' }), key('j', { do: 'jump', to: 'a100', t: 0.9 })]))], [L()], [num('n')]);
    s.d.key('e', 0.1); expect(s.val('n')).toBe(1); s.d.key('p', 0.5); expect(s.x(3)).toBeCloseTo(50); s.d.key('g', 3); expect(s.x(3.2)).toBeCloseTo(70); s.d.key('j', 3.2); expect(s.x(3.25)).toBeCloseTo(95);
  });
  test('a circle without an end is stopped, and the graph stays where it is', () => { const g = G([E, st('A'), st('B'), st('C')], [ar('E', 'A'), ar('A', 'B', NEXT), ar('B', 'C'), ar('C', 'B')]), s = show([pg('p', g)]); s.next(1); expect(['B', 'C']).toContain(s.at(1)); expect(s.d.circle.length).toBeGreaterThan(1); expect(s.at(9)).toBeTruthy(); });
});

test.describe('graphs in the file', () => {
  test('a page without a graph runs exactly as it did, click for click, and its graph does the same', () => {
    let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, pick = <T,>(...l: T[]) => l[Math.floor(rnd() * l.length)];
    for (let round = 0; round < 150; round++) {
      const nodes = Array.from({ length: 1 + Math.floor(rnd() * 6) }, (_, i) => box(`n${i}`, i * 110, { show: Object.fromEntries((['in', 'out', 'loop'] as const).filter(() => rnd() < 0.5).map((q, u) => [q, { id: 'fade', long: pick(0.2, 0.5, 1), by: 'whole', gap: 0, on: pick('click', 'click', 'with', 'after'), wait: pick(0, 0.3), turn: i * 3 + u, ...(q === 'loop' && { times: pick(1, 2, undefined) }) }])) } as any)), page = pg('p', undefined, nodes);
      const plain = new Run(page, 0, false, { id: 'd', name: '', pages: [page], fields: [] } as unknown as Doc), a = show([page]), n = plain.steps, g = show([{ ...page, states: graphOf(n) }]); let t = 0;
      const same = (d: ReturnType<typeof show>, what: string) => { d.at(t); expect(d.d.run.at, what).toBe(plain.at); for (const q of nodes) expect(d.d.run.cue(q, t), `${what} ${q.id}`).toEqual(plain.cue(q, t)); };
      for (let i = 0; i <= n; i++) { same(a, `plain, round ${round}, click ${i}`); same(g, `graph, round ${round}, click ${i}`); t += 0.1; same(a, `plain, round ${round}, click ${i}, a moment later`); same(g, `graph, round ${round}, click ${i}, a moment later`); t += 12; a.at(t); g.at(t); if (i < n) { plain.step(i + 1, t); expect(a.next(t)).toBe(true); expect(g.next(t)).toBe(true); expect(g.left).toEqual([]); } }
      expect(a.next(t)).toBe(false); expect(!g.next(t) || g.left[0] === 'next').toBe(true);
    }
  });
  test('a copy gets a graph of its own, with everything in it still connected', () => { const g = G([E, st('A'), st('B')], [ar('E', 'A'), ar('A', 'B', { on: [{ is: 'when', at: { of: 'A', is: 'ends' } }] })]), c = renewed(g, new Map()), id = new Map(c.pieces.map((p) => [p.name, p.id])); expect(c.pieces.some((p) => g.pieces.some((q) => q.id === p.id))).toBe(false); expect(c.arrows[1]).toMatchObject({ from: id.get('A'), to: id.get('B') }); expect((c.arrows[1].on![0] as any).at.of).toBe(id.get('A')); });
  test('a circle is found while one draws it', () => { const d = { pages: [], fields: [], clips: [L()] } as unknown as Doc; expect(circlesIn(d, G([st('A'), st('B')], [ar('A', 'B'), ar('B', 'A')])).length).toBeGreaterThan(0); expect(circlesIn(d, G([st('A', ['a100']), st('B')], [ar('A', 'B', NEXT), ar('B', 'A', NEXT)])).length).toBe(0); });
  test('formulas and Set follow a variable that gets another name', () => { const g = G([E, st('A', [], { arrive: [set('n', '1')] }), pc('set', 'S', { field: 'n', to: '2' })], [ar('E', 'A', { do: [set('n', '3')] }), ar('A', 'S')]), d = renamedIn({ pages: [pg('p', g, [box('a', 0, { states: G([st('U', [], { arrive: [set('n', '4')] })], []) } as any)])], fields: [] } as unknown as Doc, 'n', 'score'), t = JSON.stringify(d); expect(t).not.toContain('"n"'); expect(t.match(/"score"/g)).toHaveLength(4); });
  test('values that set each other off, and moments that wait for each other, are found', () => {
    const v = (a: string, b: string) => ar('N', undefined, { if: `=@${a}>1`, do: [set(b, `=@${a}+1`)] }), d = (...l: Arrow[]) => ({ pages: [pg('p', G([E, ANY, st('A')], l))], fields: [num('x'), num('y')], clips: [] }) as unknown as Doc; expect(valueCircles(d(v('x', 'y'), v('y', 'x')))).toHaveLength(1); expect(valueCircles(d(v('x', 'y')))).toHaveLength(0);
    expect(deadlocks(G([E, st('A'), st('B')], [ar('E', 'A', { after: { of: 'B', is: 'begins' } }), ar('E', 'B', { after: { of: 'A', is: 'begins' } })]))).toHaveLength(1); expect(deadlocks(G([E, st('A'), st('B')], [ar('E', 'A'), ar('E', 'B', { after: { of: 'A', is: 'begins' } })]))).toHaveLength(0);
  });
  test('what is gone from the file is found, and does not stop a slideshow', () => { const g = G([E, st('A', ['nowhere'], {}), st('B')], [ar('E', 'A', { do: [set('gone', '1')] }), ar('A', 'B')]), p = pg('p', g); expect(broken({ pages: [p], fields: [], clips: [] } as unknown as Doc, g).length).toBeGreaterThan(0); expect(show([p]).at(0.1)).toBe('B'); });
});

test.describe('who goes first', () => {
  const side = (busy?: 'over') => show([pg('p', G([E, st('A', ['a100'])], [ar('E', 'A')]), [box('a', 0, { states: G([st('U'), st('V', ['a500'])], [ar('U', 'V', { on: [{ is: 'tap' }], busy })]) } as any), box('b', 0, { states: G([st('U'), st('V', ['b500'])], [ar('U', 'V', { on: [{ is: 'tap' }] })]) } as any)])], [L('a', 100, { len: 1 }), L('a', 500), L('b', 500)]);
  test('only what moves the same layer waits, everything else goes on at once', () => { const s = side(); s.tap(0.5, 'b'); s.tap(0.5, 'a'); expect(s.x(0.75, 'b')).toBeCloseTo(125); expect(s.x(0.75)).toBeCloseTo(75); expect(s.x(1.5)).toBeCloseTo(300); });
  test('a layer that was taken over stays out of the first animation', () => { const s = side('over'); s.tap(0.5, 'a'); expect(s.x(0.5)).toBeCloseTo(50); expect(s.x(1)).toBeCloseTo(275); expect(s.x(3)).toBeCloseTo(500); });
  test('variables on the way do not wait with the movement', () => { const s = show([pg('p', G([E, ANY, st('A', ['a100']), st('B', ['a500'])], [ar('E', 'A'), ar('A', 'B', { ...tapOn('a') }), ar('N', undefined, { ...tapOn('b'), do: [set('n', '=@n+1')] })]), [box('a'), box('b')])], [L(), L('a', 500)], [num('n')]); s.tap(0.1, 'a'); for (const t of [0.2, 0.3, 0.4]) s.tap(t, 'b'); expect(s.val('n')).toBe(3); expect(s.at(0.5)).toBe('A'); expect(s.at(1.01)).toBe('B'); });
  test('a page begins anew when one comes back, and everything does when one starts again', () => { const p = [pg('p', G([E, st('A', ['a100']), st('B')], [ar('E', 'A', { do: [set('n', '=@n+1')] }), ar('A', 'B', NEXT)])), pg('q')], s = show(p, [L()], [num('n', '5')]); s.next(2); expect(s.at(2)).toBe('B'); s.go(1, 3); s.go(0, 4); expect(s.at(4)).toBe('A'); expect(s.x(4.5)).toBeCloseTo(50); expect(s.val('n')).toBe(7); expect(show(p, [L()], [num('n', '5')]).val('n')).toBe(6); });
  test('a clip that is stopped does not go on', () => { const s = show([pg('p', G([E, ANY, st('A', [], { during: play('lo') })], [ar('E', 'A'), ar('N', undefined, { on: [{ is: 'key', key: 's' }], do: [{ do: 'stop', to: 'lo' }] })]))], [clip('lo', 'a', 100, { loop: true })]); expect(s.x(0.5)).toBeCloseTo(50); s.d.key('s', 0.6); const was = s.x(0.7); expect(s.x(1.2)).toBeCloseTo(was); });
  test('a finger points at nothing: what is listened for with the pointer answers its tap, unless it is strict', () => { const f = (strict: boolean) => { const s = show([pg('p', undefined, [box('a', 0, { states: G([st('U'), st('O')], [ar('U', 'O', { on: [{ is: 'over', strict }] })]) } as any)])]); s.d.point(1, ['a'], [], true); return s.at(1.5, 'a'); }; expect(f(false)).toBe('O'); expect(f(true)).toBe('U'); });
});
