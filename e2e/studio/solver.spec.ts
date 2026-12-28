import { expect, test } from '@playwright/test';
import { valueAt } from '../../src/tools/media/keys';
import { again, groundOf, moved, onPicture, sheet, warped, weak, cleared, held, project, solve, times, turned, type M3, type Path, type Shot, type V3 } from '../../src/tools/video/camera';
import { layoutOf } from '../../src/tools/video/planes';
import { around, pairs } from '../../src/tools/video/leap';

/* The camera is found again from made-up scenes where the right answer is known. */
let seed = 3; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, noise = () => Math.sqrt(-2 * Math.log(rnd() + 1e-9)) * Math.cos(6.283 * rnd());
const spin = (a: number): M3 => [Math.cos(a), 0, Math.sin(a), 0, 1, 0, -Math.sin(a), 0, Math.cos(a)], shot = (r: M3, c: V3): Shot => ({ r, t: turned(r, [-c[0], -c[1], -c[2]]) }), box = (): V3 => [(rnd() - 0.5) * 8, (rnd() - 0.5) * 5, 4 + rnd() * 6], wall = (): V3 => [(rnd() - 0.5) * 8, (rnd() - 0.5) * 5, 6], floor = (): V3 => (rnd() < 0.5 ? [(rnd() - 0.5) * 10, 1.5, 2 + rnd() * 9] : [(rnd() - 0.5) * 10, 1.5 - rnd() * 4, 11]);
const SCENES: [string, number, (k: number) => Shot, () => V3, number, boolean][] = [
  ['a slide', 1.1, (k) => shot(spin(0), [k * 2 - 1, 0, 0]), box, 0, false], ['around the subject', 1.3, (k) => { const a = (k - 0.5) * 0.9; return shot(spin(a), [7 * Math.sin(a), 0, 7 - 7 * Math.cos(a)]); }, box, 0, false], ['walking forward', 0.9, (k) => shot(spin(0.05 * k), [0.2 * k, 0, 3 * k]), floor, 0, false],
  ['along a flat wall', 1.2, (k) => shot(spin(-0.3 * k), [k * 2, 0.2 * k, k]), wall, 0, false], ['only turning', 1.2, (k) => shot(spin(0.6 * k), [0, 0, 0]), box, 0, true], ['with things that move by themselves', 1.1, (k) => shot(spin(0.1 * k), [k * 2 - 1, 0.3 * k, 0]), box, 40, false],
];
for (const [name, f, cam, make, movers, turns] of SCENES) test(`camera: ${name}`, async () => {
  seed = 3; const n = 75, paths: Path[] = [], pts = Array.from({ length: 260 }, make);
  pts.forEach((p, i) => { let cur: Path | null = null; for (let k = 0; k < n; k++) { const [u, v, z] = project(cam(k / (n - 1)), i < movers ? [p[0] + k * 0.006, p[1] + Math.sin(k * 0.2) * 0.1, p[2]] : p, f); if (!(z > 0.1 && Math.abs(u) < 0.48 && Math.abs(v) < 0.27)) { cur = null; continue; } if (!cur) paths.push((cur = { from: k, at: [] })); cur.at.push(u + noise() * 0.0003, v + noise() * 0.0003); } });
  const r = (await solve(paths, n, () => true))!; expect(r).not.toBeNull(); expect(r.shots).toHaveLength(n); expect(!!r.turns).toBe(turns); expect(r.error).toBeLessThan(2);
  const first = cam(0).r; let worst = 0; for (let k = 0; k < n; k += 6) { const now = cam(k / (n - 1)).r, q = r.shots[k].r; let tr = 0; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) tr += (now[i * 3] * first[j * 3] + now[i * 3 + 1] * first[j * 3 + 1] + now[i * 3 + 2] * first[j * 3 + 2]) * q[i * 3 + j]; worst = Math.max(worst, Math.acos(Math.min(1, (tr - 1) / 2)) * 57.3); } expect(worst).toBeLessThan(name === 'along a flat wall' ? 4 : 3); // a flat wall does not tell the lens, and a guessed lens turns a little too much or too little
});

/* A drive: road, trees and hills go by, the bonnet of the car that films stays in the picture, and another car overtakes. */
const road = (): V3 => { const q = rnd(); return q < 0.3 ? [(rnd() - 0.5) * 14, 1.4, 3 + rnd() * 60] : q < 0.75 ? [(rnd() < 0.5 ? -1 : 1) * (5 + rnd() * 5), 1.4 - rnd() * 4, 5 + rnd() * 70] : [(rnd() - 0.5) * 160, -rnd() * 14, 150 + rnd() * 100]; };
const drive = (k: number) => shot(spin(0.12 * k * k), [2 * k * k, 0, 30 * k]), pan = (k: number) => shot(spin(0.6 * k), [0, 0, 0]);
const fixed = (x: number, y: number, w: number, h: number) => (): ((k: number) => V3) => { const u = x + rnd() * w, v = y + rnd() * h; return () => [u, v, 1]; };
const HARD: [string, number, (k: number) => Shot, () => V3, boolean, [number, () => (k: number) => V3][]][] = [
  ['a drive with a bonnet and a car that overtakes', 0.9, drive, road, false, [[14, fixed(-0.45, 0.24, 0.9, 0.03)], [45, () => { const a = 3.4 + rnd() * 1.8, b = 1.2 - rnd() * 1.2, c = rnd() * 0.3; return (k) => project(drive(k), [a + 2 * k * k, b, 7 + 39 * k + c], 0.9); }]]],
  ['a turn with a logo and somebody who walks', 1.2, pan, box, true, [[10, fixed(0.36, -0.24, 0.08, 0.04)], [50, () => { const a = (rnd() - 0.5) * 1.2, b = (rnd() - 0.5) * 2; return (k) => project(pan(k), [a - 1 + k * 4, b + 0.05 * Math.sin(k * 37), 8], 1.2); }]]],
];
for (const [name, f, cam, make, turns, extra] of HARD) test(`camera: ${name}`, async () => {
  test.setTimeout(90_000); seed = 3; const n = 75, paths: Path[] = [], run = (at: (k: number) => V3) => { let cur: Path | null = null; for (let k = 0; k < n; k++) { const [u, v, z] = at(k / (n - 1)); if (!(z > 0.1 && Math.abs(u) < 0.48 && Math.abs(v) < 0.275)) { cur = null; continue; } if (!cur) paths.push((cur = { from: k, at: [] })); cur.at.push(u + noise() * 0.0003, v + noise() * 0.0003); } };
  Array.from({ length: 330 }, make).forEach((p) => run((k) => project(cam(k), p, f))); const scene = paths.length; for (const [count, one] of extra) for (let i = 0; i < count; i++) run(one()); const stay = held(paths, n); expect(stay.size).toBeGreaterThan(5);
  const r = (await solve(paths, n, () => true))!; expect(r).not.toBeNull(); expect(r.shots).toHaveLength(n); expect(!!r.turns).toBe(turns); expect(r.error).toBeLessThan(1); expect(Math.abs(Math.log(r.focal / f))).toBeLessThan(0.15); expect(r.points.filter((q) => q.id >= scene).length).toBeLessThan(r.points.length * 0.1);
  const first = cam(0).r; let worst = 0; for (let k = 0; k < n; k += 6) { const now = cam(k / (n - 1)).r, q = r.shots[k].r; let tr = 0; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) tr += (now[i * 3] * first[j * 3] + now[i * 3 + 1] * first[j * 3 + 1] + now[i * 3 + 2] * first[j * 3 + 2]) * q[i * 3 + j]; worst = Math.max(worst, Math.acos(Math.min(1, (tr - 1) / 2)) * 57.3); } expect(worst).toBeLessThan(1);
});
test('camera: an area that is left out cuts the paths that go through it', () => {
  const p: Path = { from: 3, at: [-0.4, 0, -0.2, 0, 0, 0, 0.2, 0, 0.4, 0] }, q: Path = { from: 0, at: [0.3, 0.2, 0.3, 0.2] }; expect(cleared([p, q], [], 0.5)).toEqual([p, q]); expect(cleared([p, q], [[0.45, 0.2, 0.1, 0.6]], 0.5)).toEqual([{ from: 3, at: [-0.4, 0, -0.2, 0] }, { from: 6, at: [0.2, 0, 0.4, 0] }, q]); expect(cleared([p, q], [[0, 0, 1, 1]], 0.5)).toEqual([]);
});

/** Spots in the middle of a flat thing, a little off as they are in a film. */
for (const [name, m, most] of [['a plain one keeps its shape', [0.9, -0.1, 0.05, 0.1, 0.9, 0.02, 0, 0, 1], 3], ['one that leans away leans', [0.8, 0.05, 0.05, -0.03, 0.95, 0.02, -0.6, 0.4, 1], 9]] as [string, number[], number][]) test(`surface: with only fourteen spots, ${name}`, () => {
  let s = 5; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, g = () => (r() + r() + r() + r() - 2) * 0.001, c: [number, number][] = [[-0.1, -0.08], [0.1, -0.08], [0.1, 0.08], [-0.1, 0.08]]; let all = 0;
  for (let k = 0; k < 20; k++) { const l = Array.from({ length: 14 }, (): [number, number, number, number] => { const x = (r() - 0.5) * 0.17, y = (r() - 0.5) * 0.13, [u, v] = warped(m, x, y); return [x, y, u + g(), v + g()]; }), q = moved(l, c)!; all += Math.max(...c.map(([x, y]) => { const a = warped(m, x, y), b = warped(q, x, y); return Math.hypot(a[0] - b[0], a[1] - b[1]) * 1920; })) / 20; }
  expect(all).toBeLessThan(most);
});

test('keyframes on something that was followed stand still as long as a picture of the film does', () => {
  const r = { min: -10, max: 10 } as never, d = 1 / 25, keys = [{ t: 0.08, v: 0, how: 'line' as const, beat: d }, { t: 1.08, v: 1, how: 'line' as const, beat: d }];
  // A film of 30 pictures a second shows each picture of one with 25 until the next one comes.
  for (let i = 3; i < 32; i++) { const t = i / 30, shown = Math.floor(t * 25 + 0.05) / 25; expect(valueAt(keys, t, r)).toBeCloseTo(Math.max(0, Math.min(1, shown - 0.08)), 6); }
});

/* The same drive with everything at hand that the tracker offers for it. */
test('camera: a known lens, spots by hand, weak places and the ground', async () => {
  test.setTimeout(90_000); seed = 5; const n = 60, f = 0.9, bump = (k: number) => 0.012 * Math.sin(k * 190), cam = (k: number): Shot => shot(spin(0.12 * k * k), [2 * k * k, bump(k), 24 * k]), paths: Path[] = []; const follow = (p: V3, off = (_: number) => 0) => { let cur: Path | null = null; for (let k = 0; k < n; k++) { const [u, v, z] = project(cam(k / (n - 1)), p, f); if (!(z > 0.1 && Math.abs(u) < 0.48 && Math.abs(v) < 0.275)) { cur = null; continue; } if (!cur) paths.push((cur = { from: k, at: [] })); cur.at.push(u + off(k) + noise() * 0.0003, v + noise() * 0.0003); } };
  Array.from({ length: 300 }, road).forEach((p) => follow(p)); const r = (await solve(paths, n, () => true, 0.5625, f))!; expect(r.focal).toBeCloseTo(f, 2); const s = { ...r, times: Array.from({ length: n }, (_, i) => i / 25), every: 1 / 25, high: 0.5625, paths };
  // Every picture is about as good as the next, and one that is not stands out.
  const w = weak(s); expect(w.shots).toHaveLength(n); expect(Math.max(...w.shots.map((x) => x.off))).toBeLessThan(1.5); const t = s.shots[30].t, bent = weak({ ...s, shots: s.shots.map((x, i) => (i === 30 ? { r: x.r, t: [t[0] + 0.02 * Math.hypot(...t), t[1], t[2]] } : x)) }); expect(bent.shots[30].off).toBeGreaterThan(4 * bent.shots[10].off);
  // Without the worst dozen it is still the same camera, and a spot that is added counts.
  const worst = [...w.spots].sort((a, b) => b[1] - a[1]).slice(0, 12).map(([id]) => id), more: Path = { from: 4, at: [] }; for (let k = 4; k < 40; k++) { const [u, v] = project(cam(k / (n - 1)), [4, 1.4, 34], f); more.at.push(u, v); } const b = (await again(s, { gone: new Set(worst), more: [more], lens: f }))!; expect(b.points.some((x) => worst.includes(x.id))).toBe(false); expect(b.points.some((x) => x.id === paths.length)).toBe(true); expect(b.error).toBeLessThan(1);
  // The ground is found from one place on the road, and holds as far as one can see: heights over it are right against the height of the camera.
  const on = project(cam(0.2), [0.5, 1.4, 14], f), quad = sheet(b, 12 / 25, [on[0] + 0.5, on[1] / 0.5625 + 0.5], [], 'on', 0.1, 0, 1)!; expect(quad).not.toBeNull(); const g = groundOf(b, 12 / 25, [on[0] + 0.5, on[1] / 0.5625 + 0.5])!, over = (p: V3) => (p[0] - g.o[0]) * g.n[0] + (p[1] - g.o[1]) * g.n[1] + (p[2] - g.o[2]) * g.n[2], x = b.shots[0], eye = over([0, 1, 2].map((i) => -(x.r[i] * x.t[0] + x.r[3 + i] * x.t[1] + x.r[6 + i] * x.t[2])) as V3);
  for (const [at, z] of [[0.1, 12], [0.5, 24], [0.9, 36]] as const) { const k = Math.round(at * (n - 1)), p: V3 = [1 + 2 * at * at, 1.4, z], [u, v] = project(cam(k / (n - 1)), p, f), q = sheet(b, k / 25, [u + 0.5, v / 0.5625 + 0.5], [], 'on', 0.1, 0, 1, g)!, mid = [0, 1, 2].map((j) => (q[0][j] + q[2][j]) / 2) as V3; expect(Math.abs(over(mid) / eye)).toBeLessThan(0.01); const later = Math.min(n - 1, k + 5), [u2, v2] = project(cam(later / (n - 1)), p, f), seen2 = onPicture(b, b.shots[later], mid); expect(Math.hypot(seen2[0] - 0.5 - u2, (seen2[1] - 0.5) * 0.5625 - v2) * 1920).toBeLessThan(6); }
});

test('the ground and the walls are found without pointing at them', async () => {
  test.setTimeout(90_000); seed = 3; const n = 75, f = 1, cam = (k: number) => shot(spin(0.25 * k - 0.1), [0.6 * k, 0, 7 * k]), paths: Path[] = [], kinds: string[] = [];
  // A street: the road, a house to the left, one across the end, and trees and people in between that lie on nothing.
  const make = (): [string, V3] => { const q = rnd(); return q < 0.3 ? ['road', [(rnd() - 0.5) * 7, 1.6, 2 + rnd() * 18]] : q < 0.55 ? ['left', [-4, 1.6 - rnd() * 5, 4 + rnd() * 16]] : q < 0.75 ? ['end', [-3 + rnd() * 9, 1.6 - rnd() * 6, 21]] : ['none', [(rnd() - 0.2) * 7, 1.4 - rnd() * 4, 5 + rnd() * 15]]; };
  for (let i = 0; i < 520; i++) { const [kind, p] = make(); let cur: Path | null = null; for (let k = 0; k < n; k++) { const [u, v, z] = project(cam(k / (n - 1)), p, f); if (!(z > 0.1 && Math.abs(u) < 0.48 && Math.abs(v) < 0.275)) { cur = null; continue; } if (!cur) { paths.push((cur = { from: k, at: [] })); kinds.push(kind); } cur.at.push(u + noise() * 0.0003, v + noise() * 0.0003); } }
  const r = (await solve(paths, n, () => true))!, s = { ...r, times: r.shots.map((_, i) => i / 25), every: 1 / 25, paths, high: 0.5625 }, l = layoutOf(s), true_ = (d: V3) => { const c = turned(cam(0).r, d); const q = s.shots[0].r; return [0, 1, 2].map((i) => q[i] * c[0] + q[3 + i] * c[1] + q[6 + i] * c[2]) as V3; }, angle = (a: V3, b: V3) => Math.acos(Math.min(1, Math.abs(a[0] * b[0] + a[1] * b[1] + a[2] * b[2]))) * 57.3, share = (ids: number[], kind: string) => ids.filter((i) => kinds[i] === kind).length / ids.length;
  expect(l.ground).toBeTruthy(); expect(angle(l.ground!.n, true_([0, 1, 0]))).toBeLessThan(1.5); expect(share(l.ground!.ids, 'road')).toBeGreaterThan(0.8); console.log(l.walls.map((w) => [w.ids.length, share(w.ids, 'left').toFixed(2), share(w.ids, 'end').toFixed(2), angle(w.n, true_([1, 0, 0])).toFixed(1), angle(w.n, true_([0, 0, 1])).toFixed(1)].join(' ')));
  const left = l.walls.find((w) => share(w.ids, 'left') > 0.8)!, end = l.walls.find((w) => share(w.ids, 'end') > 0.8)!; expect(left).toBeTruthy(); expect(end).toBeTruthy(); expect(angle(left.n, true_([1, 0, 0]))).toBeLessThan(3); expect(angle(end.n, true_([0, 0, 1]))).toBeLessThan(3); expect(l.walls.length).toBeLessThan(4);
});

test('a long film: every picture gets its own place, bumps between two of the pictures that are solved together included', async () => {
  test.setTimeout(90_000); seed = 8; const n = 330, f = 0.9, cam = (k: number): Shot => shot(times(spin(0.004 * Math.sin(k * 2.7), 0, 0), spin(0.0006 * k)), [0.0002 * k * k, 0.03 * Math.sin(k * 2.1), 0.25 * k]), paths: Path[] = [], where: V3[] = [];
  for (let i = 0; i < 700; i++) { const z = 3 + rnd() * 110, side = rnd() < 0.5 ? -1 : 1, p: V3 = rnd() < 0.45 ? [0.0002 * (z * 4) ** 2 + (rnd() - 0.5) * 10, 1.4, z] : [0.0002 * (z * 4) ** 2 + side * (3 + rnd() * 6), 1.2 - rnd() * 5, z]; let cur: Path | null = null; for (let k = 0; k < n; k++) { const [u, v, d] = project(cam(k), p, f); if (!(d > 1 && d < 40 && Math.abs(u) < 0.48 && Math.abs(v) < 0.275)) { cur = null; continue; } if (!cur) { paths.push((cur = { from: k, at: [] })); where.push(p); } cur.at.push(u + noise() * 0.0002, v + noise() * 0.0002); } }
  const r = (await solve(paths, n, () => true, 0.5625, f))!; expect(r).not.toBeNull(); expect(r.shots).toHaveLength(n); const s = { ...r, times: r.shots.map((_, i) => i / 25), every: 1 / 25, paths, high: 0.5625 }, w = weak(s).shots.map((x) => x.off), odd = w.filter((_, k) => k % 2), even = w.filter((_, k) => !(k % 2)), most = (l: number[]) => Math.max(...l); expect(most(odd)).toBeLessThan(1.2);
  const b = (await again(s, { lens: f }))!; expect(b.shots).toHaveLength(n); expect(most(weak(b).shots.map((x) => x.off))).toBeLessThan(1.2);
});

test('a film with a piece missing: the camera after it is where it was, not where an even way would put it', async () => {
  test.setTimeout(90_000); seed = 12; const f = 0.9, gone = 14, at = Array.from({ length: 70 }, (_, i) => (i < 35 ? i : i + gone)), cam = (k: number): Shot => shot(spin(0.003 * k), [0.0006 * k * k, 0.02 * Math.sin(k * 1.7), 0.12 * k]), paths: Path[] = [];
  for (let i = 0; i < 420; i++) { const p: V3 = rnd() < 0.4 ? [(rnd() - 0.4) * 12, 1.5, 3 + rnd() * 25] : [(rnd() - 0.4) * 22, 1.4 - rnd() * 6, 7 + rnd() * 25]; let cur: Path | null = null; at.forEach((k, j) => { const [u, v, d] = project(cam(k), p, f); if (!(d > 0.5 && Math.abs(u) < 0.48 && Math.abs(v) < 0.275)) { cur = null; return; } if (!cur) paths.push((cur = { from: j, at: [] })); cur.at.push(u + noise() * 0.0002, v + noise() * 0.0002); }); }
  const r = (await solve(paths, at.length, () => true, 0.5625, f))!; expect(r).not.toBeNull(); const eye = (s: Shot) => [0, 1, 2].map((i) => -(s.r[i] * s.t[0] + s.r[3 + i] * s.t[1] + s.r[6 + i] * s.t[2])), far = (a: number[], b: number[]) => Math.hypot(...a.map((v, i) => v - b[i])), mine = r.shots.map(eye), real = at.map((k) => eye(cam(k))), size = far(real[0], real[34]) / far(mine[0], mine[34]);
  // The step over the gap is as long as it really was, and nobody pulled the pictures next to it into it.
  expect((far(mine[34], mine[35]) * size) / far(real[34], real[35])).toBeCloseTo(1, 1); expect((far(mine[33], mine[34]) * size) / far(real[33], real[34])).toBeGreaterThan(0.9); expect((far(mine[33], mine[34]) * size) / far(real[33], real[34])).toBeLessThan(1.1); expect(r.error).toBeLessThan(1);
});

test('the same places are found again after a jump, nearer and turned', () => {
  seed = 4; const w = 320, h = 200, big = 520, wall = new Float32Array(big * big); for (let n = 0; n < 900; n++) { const x = rnd() * big, y = rnd() * big, r = 3 + rnd() * 14, v = rnd() * 120 - 60; for (let j = Math.max(0, (y - r) | 0); j < Math.min(big, y + r); j++) for (let i = Math.max(0, (x - r) | 0); i < Math.min(big, x + r); i++) if ((i - x) ** 2 + (j - y) ** 2 < r * r || (n % 3 === 0)) wall[j * big + i] += v; }
  const spotOf = (k: number, x: number, y: number) => (k ? [250 + ((x - 160) * Math.cos(0.12) - (y - 100) * Math.sin(0.12)) / 1.3, 240 + ((x - 160) * Math.sin(0.12) + (y - 100) * Math.cos(0.12)) / 1.3] : [180 + x - 160 + 40, 230 + y - 100]), see = (k: number) => { const o = new Float32Array(w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const [X, Y] = spotOf(k, x, y), i = X | 0, j = Y | 0, a = X - i, b = Y - j; o[y * w + x] = 120 + (wall[j * big + i] * (1 - a) + wall[j * big + i + 1] * a) * (1 - b) + (wall[(j + 1) * big + i] * (1 - a) + wall[(j + 1) * big + i + 1] * a) * b; } return o; };
  const l = pairs(see(0), see(1), w, h), off = l.map(([a, b, c, d]) => { const p = spotOf(0, a, b), q = spotOf(1, c, d); return Math.hypot(p[0] - q[0], p[1] - q[1]); }); expect(l.length).toBeGreaterThan(40); expect(off.filter((x) => x < 2.5).length / off.length).toBeGreaterThan(0.95);
  const g = around(l, 170, 100)!, p = spotOf(0, 170, 100), q = spotOf(1, g.x, g.y); expect(Math.hypot(p[0] - q[0], p[1] - q[1])).toBeLessThan(2); expect(Math.hypot(g.m[0], g.m[2])).toBeCloseTo(1.3, 0);
});

for (const [name, zoom] of [['a zoom while the camera drives on', 1.7], ['a drive that gets faster for a moment is no zoom', 1]] as const) test(`camera: ${name}`, async () => {
  test.setTimeout(150_000); seed = 6; const n = 64, f = 0.9, soft = (x: number) => { const q = Math.min(1, Math.max(0, x)); return q * q * (3 - 2 * q); }, long = (k: number) => zoom ** soft((k / n - 0.3) / 0.4), go = (k: number) => 0.28 * k + (zoom > 1 ? 0 : 5 * soft((k / n - 0.4) / 0.2)), cam = (k: number): Shot => shot(spin(0.0015 * k), [0.0003 * k * k, 0, go(k)]), paths: Path[] = [];
  for (let i = 0; i < 330; i++) { const p: V3 = rnd() < 0.3 ? [(rnd() - 0.5) * 14, 1.5, 3 + rnd() * 50] : [(rnd() - 0.5) * 34, 1.4 - rnd() * 8, 7 + rnd() * 60]; let cur: Path | null = null; for (let k = 0; k < n; k++) { const [u, v, d] = project(cam(k), p, f * long(k)); if (!(d > 0.5 && Math.abs(u) < 0.48 && Math.abs(v) < 0.275)) { cur = null; continue; } if (!cur) paths.push((cur = { from: k, at: [] })); cur.at.push(u + noise() * 0.0002, v + noise() * 0.0002); } }
  const r = (await solve(paths, n, () => true))!; expect(r).not.toBeNull(); expect(r.turns).toBe(false); expect(r.error).toBeLessThan(1); const eye = (s: Shot) => [0, 1, 2].map((i) => -(s.r[i] * s.t[0] + s.r[3 + i] * s.t[1] + s.r[6 + i] * s.t[2])), way = (l: Shot[]) => { const e = l.map(eye), d = Math.hypot(...e.at(-1)!.map((x, i) => x - e[0][i])); return e.map((x) => Math.hypot(...x.map((v, i) => v - e[0][i])) / d); }, a = way(r.shots), b = way(r.shots.map((_, k) => cam(k)));
  if (zoom > 1) r.shots.forEach((s, k) => expect(Math.abs((s.z ?? 1) / long(k) - 1)).toBeLessThan(0.06)); else expect(r.shots.every((s) => !s.z)).toBe(true); expect(Math.max(...a.map((x, k) => Math.abs(x - b[k])))).toBeLessThan(0.05);
});
for (const way of [1, -1]) test(`camera: a slow zoom ${way > 0 ? 'in' : 'out'} from a tripod is not a camera that moves`, async () => {
  test.setTimeout(150_000); seed = 9; const n = 72, long = (k: number) => 1.5 ** (way * k / (n - 1)), paths: Path[] = [];
  for (let i = 0; i < 90; i++) { const at: number[] = [], x = (rnd() - 0.5) * 0.9, y = (rnd() - 0.5) * 0.5; for (let k = 0; k < n; k++) { const u = (x + 0.003 * Math.sin(k / 9)) * long(k) + noise() * 1e-4, v = (y + 0.003 * Math.cos(k / 11)) * long(k) + noise() * 1e-4; if (Math.abs(u) > 0.49 || Math.abs(v) > 0.27) break; at.push(u, v); } if (at.length > 20) paths.push({ from: 0, at }); }
  const r = (await solve(paths, n, () => true))!; expect(r).toBeTruthy(); expect(r.turns).toBe(true); r.shots.forEach((s, k) => expect(Math.abs((s.z ?? 1) / long(k) - 1)).toBeLessThan(0.02));
});
