// A sculpt without a page: the engine, a desk, a hand and an eye that looks at the middle.
import { readFileSync } from 'node:fs';
import { HOME, rayAt, sightOf, type Cam } from '../../src/tools/video/mesh/cam';
import { Core, type Form, type Plain } from '../../src/tools/video/sculpt/engine';
import { Desk, Thing } from '../../src/tools/video/sculpt/desk';
import { Hand, type Host } from '../../src/tools/video/sculpt/hand';
import { startOf } from '../../src/tools/video/sculpt/start';

export const S = 500, NONE = 0xffffffff;
export async function table(start = 'ball', fine = 0.6, cam: Partial<Cam> = {}) {
  const core = await Core.from(readFileSync('src/tools/video/sculpt/core/sculpt.wasm')), desk = new Desk(core), hand = new Hand(desk); desk.add(new Thing('a', 'Clay', core.form(startOf(start).make(fine, core)))); desk.set((t) => { t.lazy.on = false; });
  const eye: Cam = { ...HOME, round: 0, up: 0, far: 4, ...cam }, host: Host = { sight: sightOf(eye, S, S), cam: eye, look: (c) => { Object.assign(eye, c); host.sight = sightOf(eye, S, S); }, redraw() {} };
  const at = (x: number, y: number, press: number) => ({ x, y, press, lean: [0, 0] as [number, number], twist: 0, time: 0, kind: 'pen' as const, ...rayAt(host.sight, x, y) }), keys = (k: { shift?: boolean; ctrl?: boolean; alt?: boolean }) => ({ shift: false, ctrl: false, alt: false, button: 0, buttons: 1, ...k });
  const drag = (pts: number[][], k = {}, n = 16) => { hand.down(at(pts[0][0], pts[0][1], pts[0][2] ?? 1), keys(k), host); for (let i = 1; i < pts.length; i++) for (let j = 1; j <= n; j++) { const a = pts[i - 1], b = pts[i], t = j / n; hand.move([at(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, (a[2] ?? 1) + ((b[2] ?? 1) - (a[2] ?? 1)) * t)], keys(k), host); while (hand.work(1e9)); } hand.up(keys(k), host); };
  return { core, desk, hand, host, drag, get form() { return desk.thing!.form; } };
}
/** Lines with only one face, lines with more than two, the volume inside, and how many corners have four lines. */
export function net(x: Pick<Plain, 'p' | 'f'>) {
  const e = new Map<number, number>(), n = x.p.length / 3, deg = new Map<number, number>(); let faces = 0, quads = 0, volume = 0; for (let i = 0; i < x.f.length; i += 4) { if (x.f[i] === NONE) continue; faces++; const l = [x.f[i], x.f[i + 1], x.f[i + 2]]; if (x.f[i + 3] !== NONE) { l.push(x.f[i + 3]); quads++; } l.forEach((a, k) => { const b = l[(k + 1) % l.length], id = a < b ? a * n + b : b * n + a; e.set(id, (e.get(id) ?? 0) + 1); deg.set(a, (deg.get(a) ?? 0) + 1); }); for (let k = 1; k + 1 < l.length; k++) { const [a, b, c] = [l[0], l[k], l[k + 1]].map((q) => [x.p[q * 3], x.p[q * 3 + 1], x.p[q * 3 + 2]]); volume += (a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0])) / 6; } }
  let open = 0, bad = 0, even = 0; e.forEach((c) => { if (c === 1) open++; else if (c > 2) bad++; }); deg.forEach((c) => { if (c === 4) even++; }); return { faces, quads, open, bad, volume, even: even / deg.size };
}
export const far = (a: ArrayLike<number>, b: ArrayLike<number>) => { let m = a.length === b.length ? 0 : Infinity; for (let i = 0; i < a.length; i++) m = Math.max(m, Math.abs(a[i] - b[i])); return m; };
export const whole = (f: Form) => f.p.every(Number.isFinite) && f.n.every(Number.isFinite);
