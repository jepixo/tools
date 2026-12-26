import { expect, test } from '@playwright/test';
import { project, solve, turned, type M3, type Path, type Shot, type V3 } from '../../src/tools/video/camera';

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
  const first = cam(0).r; let worst = 0; for (let k = 0; k < n; k += 6) { const now = cam(k / (n - 1)).r, q = r.shots[k].r; let tr = 0; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) tr += (now[i * 3] * first[j * 3] + now[i * 3 + 1] * first[j * 3 + 1] + now[i * 3 + 2] * first[j * 3 + 2]) * q[i * 3 + j]; worst = Math.max(worst, Math.acos(Math.min(1, (tr - 1) / 2)) * 57.3); } expect(worst).toBeLessThan(3);
});
