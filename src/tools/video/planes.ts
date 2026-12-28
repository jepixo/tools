import { away, back, cross, dense, dot, groundOf, minus, onPicture, shotAt, unit, type Ground, type Solved, type V3 } from './camera';

/* The ground and the walls of a scene, found without anybody pointing at them. */
/** A flat part of the scene, where its spots are: its middle, which way it faces, which way is right along it, and how far it goes to both sides, up and down. */
export interface Plane extends Ground { ids: number[]; right: V3; wide: number; tall: number }
export interface Layout { ground?: Plane; walls: Plane[] }
const middle = (l: number[]) => [...l].sort((a, b) => a - b)[l.length >> 1];
/** The plane as large as the spots on it reach, leaving out the furthest few. */
function sized(g: Ground, up: V3, l: { id: number; p: V3 }[]): Plane { const right = unit(cross(up, g.n)), high = cross(g.n, right), side = (d: V3) => { const v = l.map((x) => dot(minus(x.p, g.o), d)).sort((a, b) => a - b), k = Math.floor(v.length * 0.04); return [v[k], v[v.length - 1 - k]]; }, [a, b] = side(right), [c, d] = side(high), o = [0, 1, 2].map((i) => g.o[i] + (right[i] * (a + b)) / 2 + (high[i] * (c + d)) / 2) as V3; return { o, n: g.n, right, ids: l.map((x) => x.id), wide: b - a, tall: d - c }; }
/** Asks for the ground from many places at different moments. The real one is what most of them agree on, so a place on a car or a hill does no harm. Then walls: upright planes that many spots close to each other lie on. */
export function layoutOf(s: Solved): Layout {
  const none: Layout = { walls: [] }; if (s.turns || s.points.length < 20) return none; const T = s.times, eyes = s.shots.map((x) => back(x.r, [-x.t[0], -x.t[1], -x.t[2]])), all = dense(s).map((q) => ({ ...q, d: Math.max(1e-6, Math.min(...eyes.map((e) => Math.hypot(...minus(q.p, e))))) })), loose = 0.012, h = (g: Ground, p: V3) => dot(minus(p, g.o), g.n), eye = eyes[eyes.length >> 1], far = away(s.shots);
  const asked = [0.15, 0.5, 0.85].flatMap((k) => [[0.25, 0.7], [0.5, 0.7], [0.75, 0.7], [0.35, 0.9], [0.65, 0.9]].flatMap(([x, y]) => { const g = groundOf(s, T[0] + (T[T.length - 1] - T[0]) * k, [x, y]); return g ? [g] : []; })), tall = asked.length ? middle(asked.map((g) => h(g, eye))) : 0;
  const same = (a: Ground, b: Ground) => dot(a.n, b.n) > 0.99 && Math.abs(h(a, eye) - h(b, eye)) < Math.abs(tall) * 0.12, on = (g: Ground) => all.filter((x) => Math.abs(h(g, x.p)) < x.d * loose), rated = asked.map((g) => ({ g, votes: asked.filter((q) => same(g, q)).length, n: on(g).length })).sort((a, b) => b.votes - a.votes || b.n - a.n), top = rated[0];
  const best = top && rated.filter((x) => x.votes >= top.votes - 1 && same(x.g, top.g)).sort((a, b) => b.n - a.n)[0], shot = shotAt(s, T[T.length >> 1]), up: V3 = best ? best.g.n : back(shot.r, [0, -1, 0]), ground = best && best.votes >= Math.max(4, asked.length * 0.35) && best.n >= 12 ? sized(best.g, back(shot.r, [0, 0, -1]), on(best.g)) : undefined;
  let rest = all.filter((x) => x.d < far * 0.02 + 1e9 && (!ground || h(ground, x.p) > Math.max(x.d * loose * 2, Math.abs(tall) * 0.1))); const walls: Plane[] = []; let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  // Where each spot is in a picture in which it is seen, to take pairs that are next to each other.
  const seen = new Map(all.map((x) => { const p = s.paths[x.id], k = p.from + (p.at.length >> 2), q = onPicture(s, s.shots[Math.min(k, s.shots.length - 1)], x.p); return [x.id, q]; }));
  for (let w = 0; w < 4 && rest.length > 20; w++) {
    let most = 0, wall: { g: Ground; l: typeof rest } | undefined; for (let k = 0; k < 900; k++) {
      const a = rest[Math.floor(rnd() * rest.length)], b = rest[Math.floor(rnd() * rest.length)], qa = seen.get(a.id)!, qb = seen.get(b.id)!; if (a === b || Math.hypot(qa[0] - qb[0], qa[1] - qb[1]) > 0.3) continue; const n = cross(minus(b.p, a.p), up); if (Math.hypot(...n) < a.d * 0.02) continue; const g = { o: a.p, n: unit(n) }; let l = rest.filter((x) => Math.abs(h(g, x.p)) < x.d * loose); if (l.length <= most) continue;
      // Only one piece of it: a line through two far trees is no wall.
      const right = unit(cross(up, g.n)), v = l.map((x) => ({ x, r: dot(minus(x.p, a.p), right) })).sort((p, q) => p.r - q.r), gap = Math.max(a.d * 0.12, (v[v.length - 1].r - v[0].r) * 0.12), runs: typeof rest[] = [[]]; v.forEach((p, i) => { if (i && p.r - v[i - 1].r > gap) runs.push([]); runs[runs.length - 1].push(p.x); }); l = runs.sort((p, q) => q.length - p.length)[0]; if (l.length <= most) continue;
      const high = l.map((x) => dot(minus(x.p, a.p), up)).sort((p, q) => p - q), tallness = high[Math.floor(high.length * 0.9)] - high[Math.floor(high.length * 0.1)], long = dot(minus(l[l.length - 1].p, l[0].p), right); if (tallness < a.d * 0.04 || Math.abs(long) < a.d * 0.08) continue; most = l.length; wall = { g, l };
    }
    if (!wall || most < Math.max(16, all.length * 0.05)) break; const mine = new Set(wall.l.map((x) => x.id)), xs = wall.l.map((x) => seen.get(x.id)![0]).sort((a, b) => a - b), ys = wall.l.map((x) => seen.get(x.id)![1]).sort((a, b) => a - b), k = Math.floor(xs.length * 0.08), inside = rest.filter((x) => { const q = seen.get(x.id)!; return q[0] >= xs[k] && q[0] <= xs[xs.length - 1 - k] && q[1] >= ys[k] && q[1] <= ys[ys.length - 1 - k]; });
    rest = rest.filter((x) => !mine.has(x.id)); if (inside.filter((x) => mine.has(x.id)).length < inside.length * 0.55) continue; const g = dot(minus(eye, wall.g.o), wall.g.n) < 0 ? { o: wall.g.o, n: wall.g.n.map((x) => -x) as V3 } : wall.g; walls.push(sized(g, up, wall.l));
  }
  return { ground, walls };
}
const known = new WeakMap<Solved, Layout>();
export const layout = (s: Solved): Layout => { let l = known.get(s); if (!l) known.set(s, (l = layoutOf(s))); return l; };
/** Which of them is at a place in the picture: the one that most of the spots around that place lie on. Nothing when they lie on something else. */
export function under(s: Solved, now: number, at: [number, number]): { name: string; plane: Plane } | undefined {
  const l = layout(s), all = [...(l.ground ? [{ name: 'the ground', plane: l.ground }] : []), ...l.walls.map((plane, i) => ({ name: l.walls.length > 1 ? `wall ${i + 1}` : 'the wall', plane }))]; if (!all.length) return undefined; const shot = shotAt(s, now), near = dense(s).flatMap((q) => { const [x, y, z] = onPicture(s, shot, q.p); return z > 0 && x > -0.1 && x < 1.1 ? [{ id: q.id, d: Math.hypot(x - at[0], (y - at[1]) * s.high) }] : []; }).sort((a, b) => a.d - b.d).slice(0, 9);
  const votes = all.map((x) => { const ids = new Set(x.plane.ids); return near.reduce((n, q, i) => n + (ids.has(q.id) ? 1 / (2 + i) : 0), 0); }), most = Math.max(...votes), sum = near.reduce((n, _, i) => n + 1 / (2 + i), 0); return most > sum * 0.4 ? all[votes.indexOf(most)] : undefined;
}
