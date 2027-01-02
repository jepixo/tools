import { expect, test } from '@playwright/test';
import type { ColourNode } from '../../src/tools/video/nodes';
import { Clock, hash } from '../../src/tools/video/keep/clock';
import { Shelf, type Kept } from '../../src/tools/video/keep/shelf';
import { Tape } from '../../src/tools/video/keep/tape';
import { groupsOf, isSim } from '../../src/tools/video/keep/wires';

/* What is kept while a film plays, and what is made again after a change. No page is needed for any of this. */
type V = Record<string, number>;
const node = (id: string, op: string, ins: Record<string, string> = {}, v: V = {}): ColourNode => ({ id, kind: 'shade', op, v, from: [], ins }) as ColourNode;
/** Small simulations made for this: each is a number that moves on with its own push, and with what the others in its wires are. They stand in for real ones that push each other, which nothing in the studio does yet. */
class World {
  shelf = new Shelf(1e6); tapes = new Map<string, Tape<number[], number[]>>(); /** Steps that each simulation took. */ steps: V = {}; private x: V = {};
  constructor(public at: (n: number) => ColourNode[]) {}
  /** Everything that a group is made of at a picture, in one word. */
  private made(sims: string[], n: number) { const l = this.at(n), by = new Map(l.map((k) => [k.id, k])), had = new Set<string>(), go = [...sims]; while (go.length) { const k = by.get(go.pop()!); if (!k || had.has(k.id)) continue; had.add(k.id); go.push(...Object.values(k.ins ?? {})); } return JSON.stringify([...had].sort().map((id) => [id, by.get(id)!.v, by.get(id)!.ins])); }
  play(to: number, sig: string): V {
    const groups = groupsOf(this.at(0)); for (const g of groups) {
      let t = this.tapes.get(g.id); if (!t) {
        const up = (n: number, id: string, k: ColourNode, l: ColourNode[]) => Object.values(k.ins ?? {}).reduce((a, x) => { const o = l.find((y) => y.id === x)!; if (!isSim(o)) return a + (o.v.push ?? 0); if (g.sims.includes(x)) return a + this.x[x] * 0.1; const og = groups.find((q) => q.sims.includes(x))!; return a + this.tapes.get(og.id)!.read(n)[og.sims.indexOf(x)] * 0.1; }, 0);
        t = new Tape(g.id, { reset: () => g.sims.forEach((id) => { this.x[id] = 0; }), step: (n) => { const l = this.at(n); for (const id of g.sims) { const k = l.find((y) => y.id === id)!; this.x[id] = this.x[id] * 0.97 + (k.v.push ?? 0) + up(n, id, k, l); this.steps[id] = (this.steps[id] ?? 0) + 1; } }, save: () => ({ state: g.sims.map((id) => this.x[id]), bytes: 100 }), load: (s) => g.sims.forEach((id, i) => { this.x[id] = s[i]; }), result: () => ({ result: g.sims.map((id) => this.x[id]), bytes: 8 }) }, this.shelf, 10); this.tapes.set(g.id, t);
      } t.set(sig, (n) => this.made(g.sims, n));
    }
    this.steps = {}; for (const g of groups) this.tapes.get(g.id)!.read(to); return { ...this.steps };
  }
  values(to: number): number[][] { return groupsOf(this.at(0)).map((g) => this.tapes.get(g.id)!.read(to)); }
}
const same = (w: World, to: number) => { const fresh = new World(w.at); fresh.play(to, 'fresh'); expect(w.values(to)).toEqual(fresh.values(to)); };
/** Two that share a wind. `b` stands on `a`, if there is a wire. `far` is on its own. */
const graph = (v: { a?: number; b?: number; wind?: number; ball?: number; look?: number } = {}, wires: { ab?: boolean; ba?: boolean } = {}) => [node('wind', 'fireforce', {}, { push: v.wind ?? 1 }), node('ball', 'firesolid', {}, { push: v.ball ?? 2 }), node('a', 'firesim', { o1: 'wind', ...(wires.ba ? { x1: 'b' } : {}) }, { push: v.a ?? 1 }), node('b', 'clothsim', { x1: 'ball', ...(wires.ab ? { x2: 'a' } : {}) }, { push: v.b ?? 1 }), node('far', 'watersim', {}, { push: 3 }), node('pic', 'scene3d', { cloth: 'b', fire: 'a', water: 'far' }, { look: v.look ?? 0 })];

test('simulations are put in order by their wires, and those that push each other are one', () => {
  const ids = (l: ColourNode[]) => groupsOf(l).map((g) => g.id); expect(ids(graph())).toEqual(['a', 'b', 'far']); expect(ids(graph({}, { ab: true }))).toEqual(['a', 'far', 'b']); expect(ids(graph({}, { ba: true }))).toEqual(['b', 'far', 'a']); expect(ids(graph({}, { ab: true, ba: true }))).toEqual(['a+b', 'far']);
  // In a circle through something else than a simulation.
  const l = graph({}, { ab: true }); l.find((n) => n.id === 'wind')!.ins = { shape: 'b' }; expect(ids(l)).toEqual(['a+b', 'far']);
});
test('one way: a change goes down the wires and never up', () => {
  const g = { ab: true }, w = new World(() => graph({}, g)); expect(w.play(99, '1')).toEqual({ a: 100, b: 100, far: 100 }); expect(w.play(99, '1')).toEqual({});
  w.at = () => graph({ b: 5 }, g); expect(w.play(99, '2')).toEqual({ b: 100 }); same(w, 99); w.at = () => graph({ a: 5, b: 5 }, g); expect(w.play(99, '3')).toEqual({ a: 100, b: 100 }); same(w, 99);
  w.at = () => graph({ a: 5, b: 5, ball: 7 }, g); expect(w.play(99, '4')).toEqual({ b: 100 }); same(w, 99); w.at = () => graph({ a: 5, b: 5, ball: 7, wind: 2 }, g); expect(w.play(99, '5')).toEqual({ a: 100, b: 100 }); same(w, 99);
});
test('both ways: a change on either side makes both again, and nobody else', () => {
  const g = { ab: true, ba: true }, w = new World(() => graph({}, g)); expect(w.play(99, '1')).toEqual({ a: 100, b: 100, far: 100 });
  w.at = () => graph({ b: 5 }, g); expect(w.play(99, '2')).toEqual({ a: 100, b: 100 }); same(w, 99); w.at = () => graph({ a: 4, b: 5 }, g); expect(w.play(99, '3')).toEqual({ a: 100, b: 100 }); same(w, 99);
});
test('two that only share a wind: the wind changes both, one of them does not change the other', () => {
  const l = (v: Parameters<typeof graph>[0]) => { const g = graph(v); g.find((n) => n.id === 'b')!.ins!.o1 = 'wind'; return g; }, w = new World(() => l({})); w.play(99, '1'); w.at = () => l({ a: 2 }); expect(w.play(99, '2')).toEqual({ a: 100 }); w.at = () => l({ a: 2, wind: 3 }); expect(w.play(99, '3')).toEqual({ a: 100, b: 100 }); same(w, 99);
});
test('a change of look takes no step', () => { const w = new World(() => graph()); w.play(99, '1'); w.at = () => graph({ look: 3 }); expect(w.play(99, '2')).toEqual({}); same(w, 99); });
test('what lies before a change stays, and it goes on from the nearest state', () => {
  const from = (at: number, b: number) => (n: number) => graph({ b: n >= at ? b : 1 }, { ab: true }), w = new World(from(1e9, 1)); w.play(99, '1'); w.at = from(57, 4); expect(w.play(99, '2')).toEqual({ b: 50 }); same(w, 99); expect(w.play(40, '2')).toEqual({}); w.at = from(57, 6); expect(w.play(56, '3')).toEqual({}); expect(w.play(99, '3')).toEqual({ b: 50 }); same(w, 99);
});
test('a jump back goes on from a state, and a rough run is never gone on from', () => {
  let steps = 0, x = 0; const s = new Shelf(1e6), t = new Tape('x', { reset: () => { x = 0; }, step: (n) => { steps++; x = x * 0.9 + n; }, save: () => ({ state: x, bytes: 8 }), load: (y: number) => { x = y; } }, s, 10); t.set('1', () => 'same'); t.go(95); const at = x; expect(steps).toBe(96); t.go(42); expect(steps).toBe(99); t.go(95); expect(steps).toBe(105); expect(x).toBe(at); t.rough(); x = 1e9; t.go(95); expect(steps).toBe(111); expect(x).toBe(at); expect(t.go(99, 2)).toBe(false); expect(t.go(99, 2)).toBe(true);
});
test('the clock says up to where a film holds, bit by bit if there is no time', () => {
  const c = new Clock(); c.set('1', (n) => `${n}`); for (let n = 0; n < 50; n++) expect(c.made(n)).toBe(true); expect(c.made(60)).toBe(false); expect(c.holds(50)).toEqual({ many: 50, over: true }); c.set('2', (n) => (n < 20 ? `${n}` : 'x')); expect(c.holds(50, -1).many).toBe(4); expect(c.holds(50)).toEqual({ many: 20, over: true }); expect(c.length).toBe(20); expect(hash('a')).not.toBe(hash('b'));
});
test('the shelf keeps to its room, and what is seen last goes first', () => {
  const s = new Shelf(1000), gone: number[] = [], pic = (n: number, of = 'p'): Kept => ({ of, kind: 'picture', n, t: n, bytes: 100, cost: 1, drop: () => gone.push(n) }); s.at(5, 20, true); for (let n = 0; n < 10; n++) expect(s.add(pic(n))).toBe(true); expect(s.bytes).toBe(1000); expect(s.add(pic(10))).toBe(true); expect(gone).toEqual([4]); expect(s.add(pic(4))).toBe(false); expect(s.bytes).toBe(1000);
  // States stay as long as there are pictures, and then stay spread out.
  const state = (n: number): Kept => ({ ...pic(n), kind: 'state', bytes: 200 }); for (const n of [10, 20, 30]) s.add(state(n)); expect([...s.of('p', 'state')].length).toBe(2); s.clear(); expect(s.bytes).toBe(0);
});
