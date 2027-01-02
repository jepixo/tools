import type { ColourNode } from '../nodes';
import type { V3 } from './grid';
import { spaceOf, towards, turned, viewOf, type Body, type View } from './look';
import { isScenePicture, objectsOf } from '../render/nodes';
import { LAMPS, bodyOf, cameraOf, kinOf, opt, plain, reader, simOf } from './nodes';

/** What of a fire can be grabbed in the player. Every grip stands for sliders of a node, so the graph, the player and keyframes always say the same. */
export type GripKind = 'sun' | 'lamp' | 'spot' | 'aim' | 'shape' | 'force';
export interface Grip { /** The node it belongs to. */ id: string; kind: GripKind; name: string; /** The sliders it moves: a place, or round and up. */ dial: string; /** In metres, where it is in space. */ at: V3; /** It belongs to the box and moves along with it. */ inside?: boolean; /** A thing in a scene. */ thing?: boolean; /** For a sun. */ round?: number; up?: number; colour?: V3; /** A wire decides it, so it cannot be pulled. */ held: boolean }
export interface Line { id: string; p: V3[]; soft?: boolean }
export interface Handles { view: View; size: V3; body: Body; space: ReturnType<typeof spaceOf>; /** The middle of the box in space. */ mid: V3; /** The outline of the box for a finger, as places in space. */ corners: V3[]; ball: Ball; grips: Grip[]; lines: Line[] }
/** Suns are far away. In the player they stand on a ball around the box. */
export interface Ball { at: V3; r: number }

const add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], less = (a: V3, b: V3) => add(a, b, -1), dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], far = (a: V3) => Math.hypot(...a);
export const sunAt = (b: Ball, round: number, up: number): V3 => add(b.at, towards(round, up), b.r);

/** Pictures of simulations that have a box, lights and shapes to grab. */
export const BOXED = ['fire', 'water', 'cloth', 'scene3d'];
/** The Fire, Water or Cloth Picture that a node belongs to. */
export const pictureOf = (l: ColourNode[], id: string, ops = BOXED): ColourNode | undefined => l.find((n) => n.kind === 'shade' && ops.includes(n.op!) && !n.off && kinOf(l, n.id).some((x) => x.id === id));
const SHAPES = ['Box', 'Ball', 'Tube', 'Cone', 'Ring', 'Plane', 'Round plane', 'Prism'];
export function handlesOf(l: ColourNode[], pic: ColourNode): Handles | undefined {
  const by = new Map(l.map((n) => [n.id, n])), r = reader(by), sim = simOf(l, pic.id) ?? r.at(pic, 'sim', 'watersim') ?? r.at(pic, 'sim', 'clothsim') ?? (isScenePicture(pic) ? pic : undefined); if (!sim) return undefined;
  const size = r.v(sim, 'size').map((x) => Math.max(0.1, x)) as V3, view = viewOf(cameraOf(l, pic.id), size), body = bodyOf(l, pic.id), space = spaceOf(body, size), mid = space.out([0, size[1] / 2, 0]), ball: Ball = { at: mid, r: far(size) * 0.42 * Math.min(1.5, Math.max(0.5, body.scale)) }, { out } = space, grips: Grip[] = [], lines: Line[] = [], held = (n: ColourNode, ...ids: string[]) => ids.some((x) => !!n.ins?.[x]), called = (n: ColourNode, or: string) => n.name ?? or, once = new Set<string>();
  const [x, y, z] = [size[0] / 2, size[1], size[2] / 2], corner = (a: number, b: number, c: number): V3 => out([a * x, b * y, c * z]);
  for (const h of [0, 1]) lines.push({ id: 'box', soft: true, p: [corner(-1, h, -1), corner(1, h, -1), corner(1, h, 1), corner(-1, h, 1), corner(-1, h, -1)] }); for (const [a, c] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) lines.push({ id: 'box', soft: true, p: [corner(a, 0, c), corner(a, 1, c)] });
  LAMPS.forEach((k, i) => {
    const n = r.at(pic, k, 'firelamp'); if (!n || once.has(n.id)) return; once.add(n.id); const kind = (['sun', 'lamp', 'spot'] as const)[opt(n, 'kind')], colour = r.c(n, 'col'), name = called(n, `Light ${i + 1}`);
    if (kind === 'sun') { const round = r.f(n, 'round'), up = r.f(n, 'up'), at = sunAt(ball, round, up); grips.push({ id: n.id, kind, name, dial: '', at, round, up, colour, held: held(n, 'round', 'up') }); lines.push({ id: n.id, p: [at, ball.at] }); return; }
    const pos = r.v(n, 'pos'); grips.push({ id: n.id, kind, name, dial: 'pos', at: pos, colour, held: held(n, 'pos') }); lines.push({ id: n.id, soft: true, p: [pos, [pos[0], 0, pos[2]]] });
    if (kind === 'spot') { const aim = r.v(n, 'aim'), way = less(aim, pos), long = Math.max(1e-3, far(way)), w = Math.tan((Math.min(170, r.f(n, 'cone')) * Math.PI) / 360) * long, d = way.map((q) => q / long) as V3, a = Math.abs(d[1]) > 0.9 ? [1, 0, 0] as V3 : [0, 1, 0] as V3, u0: V3 = [d[1] * a[2] - d[2] * a[1], d[2] * a[0] - d[0] * a[2], d[0] * a[1] - d[1] * a[0]], u = u0.map((q) => q / far(u0)) as V3, v: V3 = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]], ring = Array.from({ length: 33 }, (_, q) => add(add(aim, u, Math.cos((q * Math.PI) / 16) * w), v, Math.sin((q * Math.PI) / 16) * w)); grips.push({ id: n.id, kind: 'aim', name: `${name}, what it shines at`, dial: 'aim', at: aim, colour, held: held(n, 'aim') }); lines.push({ id: n.id, p: ring }, ...[0, 8, 16, 24].map((q) => ({ id: n.id, p: [pos, ring[q]] }))); }
  });
  const shape = (n: ColourNode, or: string) => {
    const s = r.at(n, 'shape', 'fireshape'); if (!s || once.has(s.id)) return; once.add(s.id); const kind = opt(s, 'kind'); if (kind === 5 && opt(s, 'fit') === 1) return; const pos = r.v(s, 'pos'), z = r.v(s, 'size').map(Math.abs) as V3, m = turned(r.v(s, 'turn')), put = (q: V3): V3 => out(add(add(add(pos, m[0] as V3, q[0] * z[0]), m[1] as V3, q[1] * z[1]), m[2] as V3, q[2] * z[2]));
    const ring = (fn: (c: number, d: number) => V3) => lines.push({ id: s.id, p: Array.from({ length: 33 }, (_, q) => put(fn(Math.cos((q * Math.PI) / 16), Math.sin((q * Math.PI) / 16)))) }), way = (...p: V3[]) => lines.push({ id: s.id, p: p.map(put) });
    if (kind === 1 || kind === 5) { for (const h of [-1, 1]) way([-1, h, -1], [1, h, -1], [1, h, 1], [-1, h, 1], [-1, h, -1]); for (const [a, c] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) way([a, -1, c], [a, 1, c]); }
    else if (kind === 0) { ring((c, d) => [c, 0, d]); ring((c, d) => [c, d, 0]); ring((c, d) => [0, c, d]); } else if (kind === 3) ring((c, d) => [c, 0, d]); else { ring((c, d) => [c, -1, d]); if (kind === 2) ring((c, d) => [c, 1, d]); for (const [a, c] of [[-1, 0], [1, 0], [0, 1], [0, -1]]) way([a, -1, c], kind === 2 ? [a, 1, c] : [0, 1, 0]); }
    grips.push({ id: s.id, kind: 'shape', name: called(s, or), dial: 'pos', at: out(pos), inside: true, held: held(s, 'pos') });
  };
  for (let i = 1; i <= 4; i++) { const n = r.at(sim, `e${i}`, 'fireemit') ?? r.at(sim, `e${i}`, 'wateremit'); if (n) shape(n, n.op === 'fireemit' ? `Fire ${i}` : `Water ${i}`); } for (let i = 1; i <= 2; i++) { const n = r.at(sim, `x${i}`, 'firesolid'), k = r.at(sim, `k${i}`, 'firespark'); if (n) shape(n, `Solid ${i}`); if (k) shape(k, `Sparks ${i}`); }
  for (let i = 1; i <= 4; i++) { const n = r.at(sim, `o${i}`, 'fireforce'); if (n && !once.has(n.id) && [1, 2].includes(opt(n, 'kind'))) { once.add(n.id); grips.push({ id: n.id, kind: 'force', name: called(n, `Force ${i}`), dial: 'pos', at: out(r.v(n, 'pos')), inside: true, held: held(n, 'pos') }); } }
  if (isScenePicture(pic)) for (const n of objectsOf(l, pic.id)) {
    if (once.has(n.id)) continue; once.add(n.id); const kind = opt(n, 'kind'), pos = r.v(n, 'pos'), s = r.v(n, 'size').map(Math.abs) as V3, high = kind === 5 || kind === 6 ? 0 : s[1] / 2, m = turned(r.v(n, 'turn')), put = (a: number, b: number, c: number): V3 => { const q = [(a * s[0]) / 2, b * high, (c * s[2]) / 2]; return out([0, 1, 2].map((i) => pos[i] + (i === 1 ? high : 0) + m[0][i] * q[0] + m[1][i] * q[1] + m[2][i] * q[2]) as V3); }, turn_ = (fn: (c: number, d: number) => V3) => lines.push({ id: n.id, p: Array.from({ length: 33 }, (_, q) => fn(Math.cos((q * Math.PI) / 16), Math.sin((q * Math.PI) / 16))) });
    if (kind === 0 || kind === 5) { for (const h of kind ? [0] : [-1, 1]) lines.push({ id: n.id, p: [put(-1, h, -1), put(1, h, -1), put(1, h, 1), put(-1, h, 1), put(-1, h, -1)] }); if (!kind) for (const [a, c] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) lines.push({ id: n.id, p: [put(a, -1, c), put(a, 1, c)] }); }
    else if (kind === 1) { turn_((c, d) => put(c, 0, d)); turn_((c, d) => put(c, d, 0)); turn_((c, d) => put(0, c, d)); } else { if (kind !== 6) turn_((c, d) => put(c, kind === 4 ? 0 : -1, d)); if (kind === 2 || kind === 6) turn_((c, d) => put(c, 1, d)); if (kind === 2 || kind === 3) for (const [a, c] of [[-1, 0], [1, 0], [0, 1], [0, -1]]) lines.push({ id: n.id, p: [put(a, -1, c), kind === 2 ? put(a, 1, c) : put(0, 1, 0)] }); }
    grips.push({ id: n.id, kind: 'shape', thing: true, name: called(n, SHAPES[kind]), dial: 'pos', at: out(pos), inside: true, held: held(n, 'pos') });
  }
  return { view, size, body, space, mid, corners: [0, 1].flatMap((h) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, c]) => corner(a, h, c))), ball, grips, lines };
}

/** Where a place is on the picture, as shares of its width and height, and how far from the camera. */
export const seen = (v: View, p: V3, wide: number): { x: number; y: number; far: number } => { const d = less(p, v.eye), z = dot(d, v.z), k = v.tall * Math.max(1e-3, z); return { x: 0.5 + dot(d, v.x) / (k * wide) / 2, y: 0.5 - dot(d, v.y) / k / 2, far: z }; };
/** The place under a point of the picture that is as far away as before. */
export const under = (v: View, x: number, y: number, z: number, wide: number): V3 => add(add(add(v.eye, v.z, z), v.x, (x - 0.5) * 2 * v.tall * z * wide), v.y, (0.5 - y) * 2 * v.tall * z);
/** Moves a place over the floor: across, and away from the camera or closer. */
export const along = (v: View, p: V3, dx: number, dy: number, wide: number): V3 => { const z = Math.max(0.1, dot(less(p, v.eye), v.z)), k = 2 * v.tall * z, flat = Math.hypot(v.z[0], v.z[2]) || 1, q = (-dy * k) / Math.max(0.3, Math.abs(v.z[1])); return [p[0] + v.x[0] * dx * k * wide + (v.z[0] / flat) * q, p[1], p[2] + v.x[2] * dx * k * wide + (v.z[2] / flat) * q]; };
/** The round and up that bring a sun under a point of the picture, starting from where it is. */
export const sunTo = (v: View, ball: Ball, round: number, up: number, x: number, y: number, wide: number): [number, number] => {
  let a = round, b = up; const err = (p: number, q: number) => { const s = seen(v, sunAt(ball, p, q), wide); return [(s.x - x) * wide, s.y - y]; };
  for (let i = 0; i < 12; i++) { const e = err(a, b), p = err(a + 0.5, b), q = err(a, b + 0.5), J = [(p[0] - e[0]) * 2, (q[0] - e[0]) * 2, (p[1] - e[1]) * 2, (q[1] - e[1]) * 2], l = 2e-6, m = J[0] * J[0] + J[2] * J[2] + l, n = J[1] * J[1] + J[3] * J[3] + l, o = J[0] * J[1] + J[2] * J[3], g = J[0] * e[0] + J[2] * e[1], h = J[1] * e[0] + J[3] * e[1], d = m * n - o * o, lim = (z: number) => Math.max(-15, Math.min(15, z)); a -= lim((g * n - h * o) / d); b = Math.max(-89, Math.min(89, b - lim((h * m - g * o) / d))); }
  a = ((((a + 180) % 360) + 360) % 360) - 180; return [a, b];
};

/** Turns directions round a line, by degrees. */
const about = (d: V3, a: V3, deg: number): V3 => { const t = (deg * Math.PI) / 180, c = Math.cos(t), s = Math.sin(t), k = dot(a, d) * (1 - c); return [0, 1, 2].map((i) => d[i] * c + (a[(i + 1) % 3] * d[(i + 2) % 3] - a[(i + 2) % 3] * d[(i + 1) % 3]) * s + a[i] * k) as V3; };
/** A turn, turned further round a line in space. Of all the ways to write it down it takes the one that is closest to before, so that keyframes do not spin. */
export const spun = (was: V3, axis: V3, deg: number): V3 => {
  const m = turned(was).map((r) => about(r as V3, axis, deg)), D = 180 / Math.PI, b = Math.asin(Math.max(-1, Math.min(1, -m[0][2]))) * D, flat = Math.abs(m[0][2]) > 0.99999, c = flat ? was[2] : Math.atan2(m[0][1], m[0][0]) * D, a = flat ? (Math.atan2(m[1][0], m[1][1]) * D + c) * Math.sign(-m[0][2]) : Math.atan2(m[1][2], m[2][2]) * D;
  const close = (x: number, y: number) => x + 360 * Math.round((y - x) / 360), l = ([[a, b, c], [a + 180, 180 - b, c + 180]] as V3[]).map((v) => v.map((x, i) => close(x, was[i])) as V3), off = (v: V3) => v.reduce((s, x, i) => s + Math.abs(x - was[i]), 0); return off(l[0]) <= off(l[1]) + 1e-6 ? l[0] : l[1];
};
/** The outline of some points on the picture. */
export const hull = (p: { x: number; y: number }[]) => { const s = [...p].sort((a, b) => a.x - b.x || a.y - b.y), half = (l: typeof s) => { const o: typeof s = []; for (const q of l) { while (o.length > 1 && (o.at(-1)!.x - o.at(-2)!.x) * (q.y - o.at(-2)!.y) - (o.at(-1)!.y - o.at(-2)!.y) * (q.x - o.at(-2)!.x) <= 0) o.pop(); o.push(q); } o.pop(); return o; }; return [...half(s), ...half(s.reverse())]; };
