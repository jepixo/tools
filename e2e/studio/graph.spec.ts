import { expect, test } from '@playwright/test';
import { IN, after, ahead, apart, before, beside, connect, cut, firm, into, outOf, outside, pin, places, relay, remove, renew, replace, room, shift, sourceOf, upTo } from '../../src/tools/video/graph';
import { bagOf, merged, unbag, type Clip } from '../../src/tools/video/model';
import { OPS, joins, nodeValue, putShape, readCube, shapeAt, smooth, writeCube, type ColourNode, type Join, type Pt } from '../../src/tools/video/nodes';
import { NUMBERS, counted, leans } from '../../src/tools/video/numbers';

/* The graph on paper: whatever is done to it, it has to stay a graph that can be drawn. No page is needed for this. */
const dice = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
let made = 0; const node = (more: Partial<ColourNode> = {}): ColourNode => ({ id: `t${made++}`, v: {}, ...more });
const row = (...ids: string[]): ColourNode[] => ids.map((id) => ({ id, v: {} }));
/** What is wrong with a graph, in words. */
const wrong = (l: ColourNode[]): string => {
  const w = firm(l), ids = w.map((n) => n.id), at = new Map(ids.map((id, i) => [id, i])), bad: string[] = [];
  if (new Set(ids).size !== ids.length) bad.push('two of one name'); if (w.length !== l.length) bad.push('a node got lost');
  for (const n of w) for (const id of [...n.from, ...(n.mask ? [n.mask] : [])]) { if (id === IN) continue; if (!at.has(id)) bad.push(`${n.id} hangs on nothing`); else if (at.get(id)! >= at.get(n.id)!) bad.push(`${n.id} comes before what it needs`); }
  const outs = w.filter((n) => n.out); if (w.some((n) => n.kind !== 'masks') && outs.length !== 1) bad.push(`${outs.length} ways out`); if (outs[0]?.kind === 'masks') bad.push('a mask as the picture');
  if (w.filter((n) => !n.kind).some((n) => n.from.length !== 1)) bad.push('a colour node without its one picture'); if (w.some((n) => n.kind === 'source' && n.from.length)) bad.push('a file with an input'); return bad.join('; ');
};
const wires = (l: ColourNode[]) => Object.fromEntries(firm(l).map((n) => [n.id, n.from.join()]));

test.describe('wires', () => {
  test('a list without wires is a row', () => { const l = firm(row('a', 'b', 'c')); expect(l.map((n) => n.from)).toEqual([[IN], ['a'], ['b']]); expect(outOf(l)).toBe('c'); expect(outOf([])).toBe(IN); });
  test('sorting twice changes nothing', () => { const l = beside(row('a', 'b', 'c'), 'b', node(), 'layers'); expect(firm(firm(l))).toEqual(firm(l)); });
  test('nodes in any order come out in the order they work', () => { const l = [node({ id: 'c', from: ['b'], out: true }), node({ id: 'a', from: [IN] }), node({ id: 'b', from: ['a'] })]; expect(firm(l).map((n) => n.id)).toEqual(['a', 'b', 'c']); expect(wrong(l)).toBe(''); });
  const BROKEN: [string, ColourNode[]][] = [
    ['a wire to a node that is gone', [node({ id: 'a', from: ['nobody'] })]], ['a node wired to itself', [node({ id: 'a', from: ['a'] })]], ['a mask of itself', [node({ id: 'a', mask: 'a' })]], ['a mask that is gone', [node({ id: 'a', mask: 'x' })]],
    ['two nodes in a circle', [node({ id: 'a', from: ['b'] }), node({ id: 'b', from: ['a'] })]], ['three in a circle, one a merge', [node({ id: 'a', from: ['c'] }), node({ id: 'b', from: ['a'] }), node({ id: 'c', kind: 'merge', how: 'over', from: ['a', 'b'], out: true })]],
    ['a circle through a mask', [node({ id: 'a', mask: 'b', from: [IN] }), node({ id: 'b', from: ['a'], out: true })]], ['two ways out', [node({ id: 'a', out: true }), node({ id: 'b', out: true })]], ['a file with a wire going in', [node({ id: 'a' }), node({ id: 's', kind: 'source', from: ['a'] })]],
    ['a merge with nothing in it', [node({ id: 'm', kind: 'merge', how: 'add', from: [], out: true })]], ['the way out is a mask', [node({ id: 'a' }), node({ id: 'm', kind: 'masks', from: ['a'], out: true })]], ['a colour node with three pictures', [node({ id: 'a' }), node({ id: 'b' }), node({ id: 'c', from: ['a', 'b', IN], out: true })]],
  ];
  for (const [name, l] of BROKEN) test(`${name} is put right`, () => { expect(wrong(l)).toBe(''); expect([...places(firm(l)).values()].flat().every(Number.isFinite)).toBe(true); });
  test('a wire cannot go round in a circle', () => { const l = row('a', 'b', 'c'); expect(connect(l, 'c', 'a', 'from')).toBeNull(); expect(connect(l, 'c', 'a', 'mask')).toBeNull(); expect(connect(l, 'a', 'a', 'from')).toBeNull(); expect(connect(l, 'a', 'c', 'from')).not.toBeNull(); });
  test('what has no picture cannot be wired as one', () => {
    const l = [...row('a', 'b'), node({ id: 'm', kind: 'masks', from: ['a'] }), node({ id: 's', kind: 'source' })]; expect(connect(l, 'm', 'b', 'from')).toBeNull(); expect(connect(l, 'm', 'out', 'from')).toBeNull(); expect(connect(l, IN, 'out', 'from')).toBeNull(); expect(connect(l, IN, 'm', 'from')).toBeNull(); expect(connect(l, IN, 'b', 'mask')).toBeNull(); expect(connect(l, 'a', 's', 'from')).toBeNull(); expect(connect(l, 'm', 'b', 'mask')).not.toBeNull();
  });
  test('a merge takes eight pictures and no more, channels three', () => {
    for (const [how, most] of [['over', 8], ['channels', 3]] as [Join, number][]) { let l: ColourNode[] = [...Array.from({ length: 12 }, (_, i) => node({ id: `s${i}`, kind: 'source' as const })), node({ id: 'm', kind: 'merge', how, from: [], out: true })]; for (let i = 0; i < 12; i++) l = connect(l, `s${i}`, 'm', 'from', 99) ?? l; expect(firm(l).find((n) => n.id === 'm')!.from.length).toBe(most); expect(wrong(l)).toBe(''); }
  });
  test('taking wires off leaves the nodes', () => { const l = beside(row('a', 'b'), 'b', node({ id: 'x' }), 'over'), m = firm(l).find((n) => n.kind === 'merge')!; expect(firm(cut(l, m.id, 'from', 0)).find((n) => n.id === m.id)!.from).toEqual(['x']); expect(cut(l, 'b', 'from').length).toBe(l.length); expect(wires(cut(l, 'b', 'from')).b).toBe(IN); });
  test('the mask for the way out can be put on and taken off', () => { const l = connect(row('a', 'b'), 'a', 'alpha', 'mask')!; expect(l.find((n) => n.alpha)?.id).toBe('a'); expect(cut(l, 'alpha', 'mask').some((n) => n.alpha)).toBe(false); });
});

test.describe('changing a graph', () => {
  test('a node goes behind, before and beside another', () => {
    expect(wires(after(row('a', 'b'), 'a', node({ id: 'x' })))).toEqual({ a: IN, x: 'a', b: 'x' }); expect(outOf(after(row('a', 'b'), 'b', node({ id: 'x' })))).toBe('x'); expect(wires(ahead(row('a', 'b'), 'b', node({ id: 'x' })))).toEqual({ a: IN, x: 'a', b: 'x' }); expect(outOf(ahead(row('a'), 'a', node({ id: 'x' })))).toBe('a');
    const l = beside(row('a', 'b', 'c'), 'b', node({ id: 'x' }), 'parallel'), m = firm(l).find((n) => n.kind === 'merge')!; expect(wires(l)).toEqual({ a: IN, b: 'a', x: 'a', [m.id]: 'b,x', c: m.id }); const more = beside(l, 'b', node({ id: 'y' }), 'parallel'); expect(more.filter((n) => n.kind === 'merge').length).toBe(1); expect(wires(more)[m.id]).toBe('b,y,x'); expect(sourceOf(firm(more), firm(more).find((n) => n.id === m.id)!)).toBe('a');
  });
  test('red, green and blue come apart and together again', () => { const l = apart(row('a', 'b'), 'a'), m = firm(l).find((n) => n.how === 'channels')!; expect(m.from.length).toBe(3); expect(wires(l).b).toBe(m.id); expect(l.length).toBe(6); expect(wrong(l)).toBe(''); });
  test('taking a node out joins its neighbours', () => { expect(wires(remove(row('a', 'b', 'c'), 'b'))).toEqual({ a: IN, c: 'a' }); expect(outOf(remove(row('a', 'b'), 'b'))).toBe('a'); });
  test('a merge with one branch left goes too', () => { const l = remove(beside(row('a', 'b', 'c'), 'b', node({ id: 'x' }), 'layers'), 'x'); expect(wires(l)).toEqual({ a: IN, b: 'a', c: 'b' }); });
  test('the last node leaves a new empty one, and a name nobody has changes nothing', () => { const l = remove(row('a'), 'a'); expect(l.length).toBe(1); expect(l[0].id).not.toBe('a'); expect(l[0].v).toEqual({}); const q = row('a', 'b'); expect(remove(q, 'zz')).toBe(q); });
  test('a node that is a mask for others lets go of them', () => { const l = remove([...row('a', 'b'), node({ id: 'c', from: ['b'], mask: 'a', maskOut: true })], 'a'); const c = firm(l).find((n) => n.id === 'c')!; expect([c.mask, c.maskOut]).toEqual([undefined, undefined]); });
  test('two nodes change places and back', () => { const l = shift(row('a', 'b', 'c'), 'b', 1)!; expect(wires(l)).toEqual({ a: IN, c: 'a', b: 'c' }); expect(outOf(l)).toBe('b'); expect(wires(shift(l, 'b', -1)!)).toEqual(wires(row('a', 'b', 'c'))); expect(shift(row('a'), 'a', -1)).toBeNull(); expect(shift(row('a'), 'a', 1)).toBeNull(); });
  test('a node moves to another wire', () => { const l = relay(row('a', 'b', 'c'), 'a', 'b', 'c', 0)!; expect(wires(l)).toEqual({ b: IN, a: 'b', c: 'a' }); expect(relay(row('a', 'b'), 'a', 'a', 'b', 0)).toBeNull(); expect(outOf(relay(row('a', 'b', 'c'), 'a', 'c', 'out', 0)!)).toBe('a'); });
  test('a node in a wire, and one for what a mask leaves out', () => { expect(wires(into(row('a', 'b'), 'a', 'b', 'from', 0, node({ id: 'x' }))!)).toEqual({ a: IN, x: 'a', b: 'x' }); expect(into(row('a', 'b'), 'a', 'b', 'mask', 0, node())).toBeNull(); const o = firm(outside(row('a'), 'a', node({ id: 'x' }))).find((n) => n.id === 'x')!; expect([o.mask, o.maskOut, o.out]).toEqual(['a', true, true]); });
  test('one node takes the place of another, with all its wires', () => { const l = replace(connect(beside(row('a', 'b'), 'a', node({ id: 'x' }), 'over'), 'a', 'b', 'mask')!, 'a', node({ id: 'z', fx: 'gauss' })); expect(l.some((n) => n.id === 'a')).toBe(false); expect(firm(l).find((n) => n.id === 'b')!.mask).toBe('z'); expect(wrong(l)).toBe(''); });
  test('a copy has new names and the same wires', () => { const l = beside(apart(row('a', 'b'), 'a'), 'b', node({ mask: 'a' }), 'over'), ids = new Map<string, string>(), c = renew(l, ids); expect(c.some((n) => l.some((x) => x.id === n.id))).toBe(false); const back = new Map([...ids].map(([a, b]) => [b, a])), of = (x: string) => back.get(x) ?? x; expect(Object.fromEntries(firm(c).map((n) => [of(n.id), n.from.map(of).join()]))).toEqual(wires(l)); });
  test('the way to a node leaves out what it does not need', () => { const l = beside(row('a', 'b', 'c'), 'b', node({ id: 'x' }), 'over'); expect(upTo(l, 'b').map((n) => n.id)).toEqual(['a', 'b']); expect(before(l, 'b').map((n) => n.id)).toEqual(['a']); expect(before(l, 'a')).toEqual([]); expect(before(l, 'nobody')).toEqual([]); expect(upTo(l, 'x').at(-1)!.out).toBe(true); });
});

test.describe('by chance', () => {
  for (let run = 0; run < 12; run++) test(`three hundred changes in a row, number ${run + 1}`, () => {
    const r = dice(run * 977 + 5), pick = <T,>(l: readonly T[]) => l[Math.floor(r() * l.length)], hows = OPS.flatMap(([, l]) => l.map(([id]) => id as Join)); let l: ColourNode[] = row('a'), log = '';
    for (let i = 0; i < 300; i++) {
      const id = () => pick(l).id, a = id(), b = id(), n = node(r() < 0.15 ? { kind: 'source' } : {}), port = r() < 0.7 ? 'from' as const : 'mask' as const, acts: [string, () => ColourNode[] | null][] = [
        ['after', () => after(l, a, n)], ['ahead', () => ahead(l, a, node())], ['beside', () => beside(l, a, node(), pick(hows))], ['apart', () => apart(l, a)], ['remove', () => remove(l, a)], ['remove', () => remove(l, b)], ['connect', () => connect(l, a, b, port, Math.floor(r() * 4))], ['connect', () => connect(l, b, a, port)], ['cut', () => cut(l, a, port)],
        ['into', () => { const w = firm(l).find((x) => x.id === b)!; return w.from.length ? into(l, w.from[0], b, 'from', 0, node()) : null; }], ['relay', () => { const w = firm(l).find((x) => x.id === b)!; return w.from.length ? relay(l, a, w.from[0], b, 0) : null; }], ['shift', () => shift(l, a, r() < 0.5 ? 1 : -1)], ['outside', () => outside(l, a, node())], ['renew', () => renew(l)], ['replace', () => replace(l, a, node())], ['pin', () => pin(l)], ['room', () => room(l)], ['out', () => connect(l, a, 'out', 'from')], ['masks', () => firm([...l, node({ kind: 'masks', how: 'add', from: [a].filter((x) => l.find((y) => y.id === x)?.kind !== 'merge') })])],
      ];
      const [name, act] = pick(l.length > 60 ? acts.filter(([x]) => x === 'remove') : acts); log = `${i} ${name} ${a} ${b}`; l = act() ?? l; expect(wrong(l), log).toBe('');
    }
    const at = places(firm(l)); expect([...at.keys()].filter((k) => k !== IN && k !== 'out' && k !== 'alpha').length).toBe(l.length); expect([...at.values()].flat().every(Number.isFinite)).toBe(true);
  });
  test('nodes that were never moved do not lie on each other', () => { let l: ColourNode[] = row('a'); const r = dice(9); for (let i = 0; i < 40; i++) l = r() < 0.5 ? after(l, l[Math.floor(r() * l.length)].id, node()) : beside(l, l[Math.floor(r() * l.length)].id, node(), 'over'); const p = [...places(firm(l))].filter(([k]) => l.some((n) => n.id === k)).map(([, q]) => q); for (let i = 0; i < p.length; i++) for (let k = 0; k < i; k++) expect(Math.abs(p[i][0] - p[k][0]) >= 100 || Math.abs(p[i][1] - p[k][1]) >= 80, `${p[i]} on ${p[k]}`).toBe(true); });
});

test.describe('an old project', () => {
  const clip = (more: object) => ({ id: 'c', asset: 'a', from: 0, to: 5, speed: 1, ...more }) as unknown as Clip;
  test('has one graph once it is opened, and opening it again changes nothing', () => {
    const c = merged(clip({ comp: [node({ id: 'k', fx: 'invert', from: [IN], out: true })], nodes: [node({ id: 'k', v: { sat: 0 }, from: [IN], out: true })], keys: { 'n:k:gain.y': [{ t: 0, v: 1 }] } })); expect('comp' in c).toBe(false); expect(c.nodes!.length).toBe(2); expect(wrong(c.nodes!)).toBe(''); expect(firm(c.nodes!).map((n) => n.fx)).toEqual(['invert', undefined]); expect(merged(c)).toBe(c);
  });
  test('with empty lists, or only one of the two, keeps what it has', () => { expect(merged(clip({ comp: [] })).nodes).toBeUndefined(); expect(merged(clip({ comp: [], nodes: row('n') })).nodes!.map((n) => n.id)).toEqual(['n']); expect(merged(clip({ comp: row('e') })).nodes!.map((n) => n.id)).toEqual(['e']); const c = clip({ nodes: row('n') }); expect(merged(c)).toBe(c); });
});

test.describe('numbers', () => {
  const v0 = (n: ColourNode, id: string) => nodeValue(n, id);
  for (const m of NUMBERS) test(`${m.name} always gives a number`, () => {
    const ends = [{}, Object.fromEntries(m.dials.map((d) => [d.id, d.min])), Object.fromEntries(m.dials.map((d) => [d.id, d.max])), Object.fromEntries(m.dials.map((d) => [d.id, 0])), ...m.dials.flatMap((d) => [{ [d.id]: d.min }, { [d.id]: d.max }])];
    for (const v of ends) for (const t of [0, -5, 0.04, 1, 59.99, 3600, 30000]) expect(Number.isFinite(counted([node({ id: 'n', num: m.id, v })], {}, t, v0)('n')), `${JSON.stringify(v)} at ${t}`).toBe(true);
    const at = (t: number) => counted([node({ id: 'n', num: m.id })], {}, t, v0)('n'); expect(at(2.5)).toBe(at(2.5));
  });
  test('a number feeds another, in the unit of its slider', () => { const l = [node({ id: 'a', num: 'time' }), node({ id: 'b', num: 'number' })]; expect(counted(l, { 'n:b:u.number.v': 'a' }, 7, v0)('b')).toBeCloseTo(7); });
  test('numbers in a circle, off or gone fall back to the slider', () => { const l = [node({ id: 'a', num: 'number', v: { 'u.number.v': 3 } }), node({ id: 'b', num: 'number', v: { 'u.number.v': 4 } })], round = { 'n:a:u.number.v': 'b', 'n:b:u.number.v': 'a' }; expect(Number.isFinite(counted(l, round, 0, v0)('a'))).toBe(true); expect(counted(l, { 'n:a:u.number.v': 'zz' }, 0, v0)('a')).toBe(3); expect(counted([l[0], { ...l[1], off: true }], { 'n:a:u.number.v': 'b' }, 0, v0)('a')).toBe(3); expect(counted(l, {}, 0, v0)('zz')).toBeUndefined(); expect(leans(round, 'a', 'b')).toBe(true); expect(leans({}, 'a', 'b')).toBe(false); });
  test('a chain of a hundred numbers', () => { const l = Array.from({ length: 100 }, (_, i) => node({ id: `q${i}`, num: 'number', v: { 'u.number.v': i } })), d = Object.fromEntries(l.slice(1).map((n, i) => [`n:${n.id}:u.number.v`, `q${i}`])); expect(counted(l, d, 0, v0)('q99')).toBe(0); expect(leans(d, 'q99', 'q0')).toBe(true); expect(leans(d, 'q0', 'q99')).toBe(false); });
});

test.describe('curves, shapes and tables', () => {
  test('a curve goes through its points and stays between them', () => {
    const r = dice(4); for (let k = 0; k < 60; k++) { const p: Pt[] = Array.from({ length: 2 + Math.floor(r() * 9) }, () => [r(), r()]), f = smooth(p, k % 2 === 0), lo = Math.min(...p.map((q) => q[1])), hi = Math.max(...p.map((q) => q[1])); for (let i = 0; i <= 50; i++) { const y = f(i / 50); expect(y).toBeGreaterThanOrEqual(lo - 1e-6); expect(y).toBeLessThanOrEqual(hi + 1e-6); } for (const [x, y] of p) if (k % 2) expect(f(x)).toBeCloseTo(y, 3); }
    expect(Number.isFinite(smooth([[0.5, 0], [0.5, 1]], false)(0.5))).toBe(true); expect(smooth([], false)(0.3)).toBe(0.5);
  });
  test('a shape between two moments lies between them', () => { let l = putShape(undefined, 2, [[1, 1], [1, 1], [1, 1]]); l = putShape(l, 0, [[0, 0], [0, 0], [0, 0]]); expect(l.map((x) => x.t)).toEqual([0, 2]); const mid = shapeAt(l, 1, 'pen')[0][0]; expect(mid).toBeGreaterThan(0); expect(mid).toBeLessThan(1); expect(shapeAt(l, -9, 'pen')[0]).toEqual([0, 0]); expect(shapeAt(l, 99, 'pen')[0]).toEqual([1, 1]); expect(putShape(l, 2.001, [[5, 5]]).length).toBe(2); });
  test('a table of colours is written and read back', () => { const n = 5, at = (i: number): [number, number, number] => [(i % n) / 4, (Math.floor(i / n) % n) / 4, Math.floor(i / n / n) / 4], l = readCube(writeCube('My "look"', n, at), 'x'); expect(l.size).toBe(n); expect(l.data.length).toBe(n ** 3 * 3); for (let i = 0; i < n ** 3; i++) expect(l.data[i * 3 + 1]).toBeCloseTo(at(i)[1], 4); });
  for (const [name, text] of [['empty', ''], ['words', 'hello'], ['too short', 'LUT_3D_SIZE 2\n0 0 0'], ['huge', 'LUT_3D_SIZE 9999'], ['size of one', 'LUT_3D_SIZE 1\n0 0 0'], ['a hole in it', `LUT_3D_SIZE 2\n${'0 0\n'.repeat(8)}`], ['a short curve', 'LUT_1D_SIZE 4\n0 0 0']]) test(`a bad table is refused: ${name}`, () => { expect(() => readCube(text, 'x')).toThrow(); });
});

test('copied nodes bring their numbers, keys and functions, under their new names', () => {
  const c = { id: 'c', asset: 'a', from: 2, to: 9, speed: 1, nodes: [node({ id: 'a' }), node({ id: 'b' })], nums: [node({ id: 'n', num: 'number' }), node({ id: 'm', num: 'time' })], drives: { 'n:a:gain.y': 'n', 'n:n:u.number.v': 'm', 'n:b:sat': 'm' }, keys: { 'n:a:sat': [{ t: 3, v: 1 }], scale: [{ t: 0, v: 1 }] } } as unknown as Clip, b = bagOf(c, ['a']);
  expect(b.nums.map((n) => n.id).sort()).toEqual(['m', 'n']); expect(Object.keys(b.drives).sort()).toEqual(['n:a:gain.y', 'n:n:u.number.v']); expect(Object.keys(b.keys)).toEqual(['n:a:sat']);
  const out = unbag({ ...c, id: 'd', nums: [], drives: {}, keys: {} } as Clip, b, new Map([['a', 'z']])); expect(Object.keys(out.keys!)).toContain('n:z:sat'); expect(out.nums!.length).toBe(2); const wire = out.drives!['n:z:gain.y']; expect(out.nums!.some((n) => n.id === wire)).toBe(true); expect(joins(c.nodes![0])).toBe(false);
});
