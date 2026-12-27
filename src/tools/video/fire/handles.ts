import type { ColourNode } from '../nodes';
import type { V3 } from './grid';
import { towards, viewOf, type View } from './look';
import { LAMPS, cameraOf, kinOf, opt, plain, reader, simOf } from './nodes';
import { turned } from './solver';

/** What of a fire can be grabbed in the player. Every grip stands for sliders of a node, so the graph, the player and keyframes always say the same. */
export type GripKind = 'sun' | 'lamp' | 'spot' | 'aim' | 'shape' | 'force';
export interface Grip { /** The node it belongs to. */ id: string; kind: GripKind; name: string; /** The sliders it moves: a place, or round and up. */ dial: string; /** In metres. */ at: V3; /** For a sun. */ round?: number; up?: number; colour?: V3; /** A wire decides it, so it cannot be pulled. */ held: boolean }
export interface Line { id: string; p: V3[]; soft?: boolean }
export interface Handles { view: View; size: V3; camera?: ColourNode; grips: Grip[]; lines: Line[] }

const add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], less = (a: V3, b: V3) => add(a, b, -1), dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], far = (a: V3) => Math.hypot(...a);
/** Suns are far away. In the player they stand on a ball around the box. */
export const sunBall = (size: V3): { at: V3; r: number } => ({ at: [0, size[1] / 2, 0], r: far(size) * 0.42 });
export const sunAt = (size: V3, round: number, up: number): V3 => { const b = sunBall(size); return add(b.at, towards(round, up), b.r); };

/** The Fire Picture that a fire node belongs to. */
export const pictureOf = (l: ColourNode[], id: string): ColourNode | undefined => l.find((n) => n.kind === 'shade' && n.op === 'fire' && !n.off && kinOf(l, n.id).some((x) => x.id === id));
export function handlesOf(l: ColourNode[], pic: ColourNode): Handles | undefined {
  const by = new Map(l.map((n) => [n.id, n])), r = reader(by), sim = simOf(l, pic.id); if (!sim) return undefined;
  const size = r.v(sim, 'size').map((x) => Math.max(0.1, x)) as V3, camera = r.at(pic, 'eye', 'firecam'), view = viewOf(cameraOf(l, pic.id), size), grips: Grip[] = [], lines: Line[] = [], held = (n: ColourNode, ...ids: string[]) => ids.some((x) => !!n.ins?.[x]), called = (n: ColourNode, or: string) => n.name ?? or, once = new Set<string>();
  const [x, y, z] = [size[0] / 2, size[1], size[2] / 2], corner = (a: number, b: number, c: number): V3 => [a * x, b * y, c * z];
  for (const h of [0, 1]) lines.push({ id: 'box', soft: true, p: [corner(-1, h, -1), corner(1, h, -1), corner(1, h, 1), corner(-1, h, 1), corner(-1, h, -1)] }); for (const [a, c] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) lines.push({ id: 'box', soft: true, p: [corner(a, 0, c), corner(a, 1, c)] });
  LAMPS.forEach((k, i) => {
    const n = r.at(pic, k, 'firelamp'); if (!n || once.has(n.id)) return; once.add(n.id); const kind = (['sun', 'lamp', 'spot'] as const)[opt(n, 'kind')], colour = r.c(n, 'col'), name = called(n, `Light ${i + 1}`);
    if (kind === 'sun') { const round = r.f(n, 'round'), up = r.f(n, 'up'), at = sunAt(size, round, up); grips.push({ id: n.id, kind, name, dial: '', at, round, up, colour, held: held(n, 'round', 'up') }); lines.push({ id: n.id, p: [at, sunBall(size).at] }); return; }
    const pos = r.v(n, 'pos'); grips.push({ id: n.id, kind, name, dial: 'pos', at: pos, colour, held: held(n, 'pos') }); lines.push({ id: n.id, soft: true, p: [pos, [pos[0], 0, pos[2]]] });
    if (kind === 'spot') { const aim = r.v(n, 'aim'), way = less(aim, pos), long = Math.max(1e-3, far(way)), w = Math.tan((Math.min(170, r.f(n, 'cone')) * Math.PI) / 360) * long, d = way.map((q) => q / long) as V3, a = Math.abs(d[1]) > 0.9 ? [1, 0, 0] as V3 : [0, 1, 0] as V3, u0: V3 = [d[1] * a[2] - d[2] * a[1], d[2] * a[0] - d[0] * a[2], d[0] * a[1] - d[1] * a[0]], u = u0.map((q) => q / far(u0)) as V3, v: V3 = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]], ring = Array.from({ length: 33 }, (_, q) => add(add(aim, u, Math.cos((q * Math.PI) / 16) * w), v, Math.sin((q * Math.PI) / 16) * w)); grips.push({ id: n.id, kind: 'aim', name: `${name}, what it shines at`, dial: 'aim', at: aim, colour, held: held(n, 'aim') }); lines.push({ id: n.id, p: ring }, ...[0, 8, 16, 24].map((q) => ({ id: n.id, p: [pos, ring[q]] }))); }
  });
  const shape = (n: ColourNode, or: string) => {
    const s = r.at(n, 'shape', 'fireshape'); if (!s || once.has(s.id)) return; once.add(s.id); const kind = opt(s, 'kind'); if (kind === 5 && opt(s, 'fit') === 1) return; const pos = r.v(s, 'pos'), z = r.v(s, 'size').map(Math.abs) as V3, m = turned(r.v(s, 'turn')), put = (q: V3): V3 => add(add(add(pos, m[0] as V3, q[0] * z[0]), m[1] as V3, q[1] * z[1]), m[2] as V3, q[2] * z[2]);
    const ring = (fn: (c: number, d: number) => V3) => lines.push({ id: s.id, p: Array.from({ length: 33 }, (_, q) => put(fn(Math.cos((q * Math.PI) / 16), Math.sin((q * Math.PI) / 16)))) }), way = (...p: V3[]) => lines.push({ id: s.id, p: p.map(put) });
    if (kind === 1 || kind === 5) { for (const h of [-1, 1]) way([-1, h, -1], [1, h, -1], [1, h, 1], [-1, h, 1], [-1, h, -1]); for (const [a, c] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) way([a, -1, c], [a, 1, c]); }
    else if (kind === 0) { ring((c, d) => [c, 0, d]); ring((c, d) => [c, d, 0]); ring((c, d) => [0, c, d]); } else if (kind === 3) ring((c, d) => [c, 0, d]); else { ring((c, d) => [c, -1, d]); if (kind === 2) ring((c, d) => [c, 1, d]); for (const [a, c] of [[-1, 0], [1, 0], [0, 1], [0, -1]]) way([a, -1, c], kind === 2 ? [a, 1, c] : [0, 1, 0]); }
    grips.push({ id: s.id, kind: 'shape', name: called(s, or), dial: 'pos', at: pos, held: held(s, 'pos') });
  };
  for (let i = 1; i <= 4; i++) { const n = r.at(sim, `e${i}`, 'fireemit'); if (n) shape(n, `Fire ${i}`); } for (let i = 1; i <= 2; i++) { const n = r.at(sim, `x${i}`, 'firesolid'); if (n) shape(n, `Solid ${i}`); }
  for (let i = 1; i <= 4; i++) { const n = r.at(sim, `o${i}`, 'fireforce'); if (n && !once.has(n.id) && [1, 2].includes(opt(n, 'kind'))) { once.add(n.id); grips.push({ id: n.id, kind: 'force', name: called(n, `Force ${i}`), dial: 'pos', at: r.v(n, 'pos'), held: held(n, 'pos') }); } }
  return { view, size, camera, grips, lines };
}

/** Where a place is on the picture, as shares of its width and height, and how far from the camera. */
export const seen = (v: View, p: V3, wide: number): { x: number; y: number; far: number } => { const d = less(p, v.eye), z = dot(d, v.z), k = v.tall * Math.max(1e-3, z); return { x: 0.5 + dot(d, v.x) / (k * wide) / 2, y: 0.5 - dot(d, v.y) / k / 2, far: z }; };
/** The place under a point of the picture that is as far away as before. */
export const under = (v: View, x: number, y: number, z: number, wide: number): V3 => add(add(add(v.eye, v.z, z), v.x, (x - 0.5) * 2 * v.tall * z * wide), v.y, (0.5 - y) * 2 * v.tall * z);
/** Moves a place over the floor: across, and away from the camera or closer. */
export const along = (v: View, p: V3, dx: number, dy: number, wide: number): V3 => { const z = Math.max(0.1, dot(less(p, v.eye), v.z)), k = 2 * v.tall * z, flat = Math.hypot(v.z[0], v.z[2]) || 1, q = (-dy * k) / Math.max(0.3, Math.abs(v.z[1])); return [p[0] + v.x[0] * dx * k * wide + (v.z[0] / flat) * q, p[1], p[2] + v.x[2] * dx * k * wide + (v.z[2] / flat) * q]; };
/** The round and up that bring a sun under a point of the picture, starting from where it is. */
export const sunTo = (v: View, size: V3, round: number, up: number, x: number, y: number, wide: number): [number, number] => {
  let a = round, b = up; const err = (p: number, q: number) => { const s = seen(v, sunAt(size, p, q), wide); return [(s.x - x) * wide, s.y - y]; };
  for (let i = 0; i < 12; i++) { const e = err(a, b), p = err(a + 0.5, b), q = err(a, b + 0.5), J = [(p[0] - e[0]) * 2, (q[0] - e[0]) * 2, (p[1] - e[1]) * 2, (q[1] - e[1]) * 2], l = 2e-6, m = J[0] * J[0] + J[2] * J[2] + l, n = J[1] * J[1] + J[3] * J[3] + l, o = J[0] * J[1] + J[2] * J[3], g = J[0] * e[0] + J[2] * e[1], h = J[1] * e[0] + J[3] * e[1], d = m * n - o * o, lim = (z: number) => Math.max(-15, Math.min(15, z)); a -= lim((g * n - h * o) / d); b = Math.max(-89, Math.min(89, b - lim((h * m - g * o) / d))); }
  a = ((((a + 180) % 360) + 360) % 360) - 180; return [a, b];
};
