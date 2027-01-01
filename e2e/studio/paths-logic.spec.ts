// Finding the way, worked out without a browser.
import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { fetchPaths, groundOf, type V3 } from '../../src/tools/video/paths/paths';

/** Boxes as triangles: middle and size. */
const boxes = (l: [V3, V3][]) => { const p: number[] = [], t: number[] = []; for (const [m, s] of l) { const o = p.length / 3; for (let i = 0; i < 8; i++) p.push(m[0] + (i & 1 ? 0.5 : -0.5) * s[0], m[1] + (i & 2 ? 0.5 : -0.5) * s[1], m[2] + (i & 4 ? 0.5 : -0.5) * s[2]); for (const q of [[0, 2, 1], [1, 2, 3], [4, 5, 6], [5, 7, 6], [0, 1, 4], [1, 5, 4], [2, 6, 3], [3, 6, 7], [0, 4, 2], [2, 4, 6], [1, 3, 5], [3, 7, 5]]) t.push(...q.map((i) => i + o)); } return [p, t] as const; };
const FEET = { high: 1.6, wide: 0.3, climb: 0.3, steep: 45 }, long = (a: V3, l: V3[]) => l.reduce((q, p, i) => q + Math.hypot(p[0] - (l[i - 1] ?? a)[0], p[2] - (l[i - 1] ?? a)[2]), 0);
test.beforeAll(() => fetchPaths(readFileSync('src/tools/video/paths/paths.wasm')));

test('goes round a wall the short way, and straight where nothing is in between', () => {
  const g = groundOf(...boxes([[[0, -0.5, 0], [20, 1, 20]], [[2, 1, 0], [12, 2, 0.5]]]), FEET)!; expect(g.polys.length).toBeGreaterThan(2);
  const s = g.way([-8, 0, 5], [8, 0, 5]); expect(s.whole).toBe(true); expect(long([-8, 0, 5], s.l)).toBeCloseTo(16, 0); expect(s.l.every((p) => Math.abs(p[2] - 5) < 0.4)).toBe(true);
  const w = g.way([0, 0, 4], [0, 0, -4]); expect(w.whole).toBe(true); /* The near end is at -4 and the far one at 8. */ expect(long([0, 0, 4], w.l)).toBeLessThan(13); expect(long([0, 0, 4], w.l)).toBeGreaterThan(11.3); expect(Math.min(...w.l.map((p) => p[0]))).toBeLessThan(-4.2); for (const [x, , z] of w.l) expect(x > -4 && x < 8 && Math.abs(z) < 0.45).toBe(false);
});
test('climbs steps and ramps, and comes as near as it can to what it cannot reach', () => {
  const steps: [V3, V3][] = Array.from({ length: 6 }, (_, i) => [[3 + i * 0.6, (i + 1) * 0.125, 0], [0.6, (i + 1) * 0.25, 3]]), g = groundOf(...boxes([[[0, -0.5, 0], [12, 1, 6]], ...steps, [[9, 0.75, 0], [5.4, 1.5, 3]], [[-20, -0.5, 0], [4, 1, 4]]]), FEET)!;
  const up = g.way([-4, 0, 0], [10, 1.5, 0]); expect(up.whole).toBe(true); expect(up.l.at(-1)![1]).toBeGreaterThan(1.2); const no = g.way([-4, 0, 0], [-20, 0, 0]); expect(no.whole).toBe(false); expect(no.l.at(-1)![0]).toBeLessThan(-5); expect(no.l.at(-1)![0]).toBeGreaterThan(-6.1);
});
test('a maze of many rooms takes little time', () => {
  const l: [V3, V3][] = [[[0, -0.5, 0], [60, 1, 60]]]; for (let i = -7; i < 7; i++) l.push([[i % 2 ? 3 : -3, 1, i * 4 + 2], [54, 2, 0.4]]); const [p, t] = boxes(l), t0 = performance.now(), g = groundOf(p, t, FEET)!, t1 = performance.now(); let w = g.way([0, 0, -29], [0, 0, 29]); for (let i = 0; i < 99; i++) w = g.way([0, 0, -29], [0, 0, 29]); const t2 = performance.now(); console.log(`ground ${(t1 - t0).toFixed(1)} ms, ${g.polys.length} pieces, a way ${((t2 - t1) / 100).toFixed(2)} ms`); expect(w.whole).toBe(true); expect(long([0, 0, -29], w.l)).toBeGreaterThan(600); expect((t2 - t1) / 100).toBeLessThan(5);
});
