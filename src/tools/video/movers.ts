import { agreed, dense, held, seen, warped, type Solved } from './camera';

/* Things that go their own way, like a car or somebody who walks past. Their spots were left out of the camera, because they do not move like the scene. Those that agree with each other are one thing. */
export interface Mover { /** The picture in which most of it is seen, and a box around it there, as shares of the picture: x, y, width, height. */ at: number; box: [number, number, number, number]; /** Its spots. */ ids: number[]; /** For how many pictures it is in view. */ long: number }
const found = new WeakMap<Solved, Mover[]>();
export function movers(s: Solved): Mover[] {
  const had = found.get(s); if (had) return had; const n = s.shots.length, scene = new Set(dense(s).map((q) => q.id)), stay = held(s.paths, n), out: Mover[] = []; found.set(s, out); if (s.turns) return out;
  let rest = s.paths.flatMap((p, id) => (scene.has(id) || stay.has(id) || p.at.length < Math.min(48, n) ? [] : [{ id, p }])); const at = (id: number, k: number) => seen(s.paths[id], k), step = Math.max(6, Math.round(Math.min(20, n / 5)));
  for (let w = 0; w < 4 && rest.length > 6; w++) {
    let best: number[] = []; for (let k = 0; k + step < n; k += Math.max(3, step >> 1)) {
      // How each spot goes over a while, and the largest group next to each other that goes the same way.
      const l = rest.flatMap(({ id }) => { const a = at(id, k), b = at(id, k + step); return a && b ? [{ id, v: [a[0], a[1], b[0], b[1]] as [number, number, number, number] }] : []; }); if (l.length < 6) continue; const m = agreed(l.map((x) => x.v), true); if (!m) continue; let inn = l.filter(({ v }) => { const [x, y] = warped(m, v[0], v[1]); return Math.hypot(x - v[2], y - v[3]) < 0.0035; });
      const x0 = middle(inn.map((q) => q.v[0])), y0 = middle(inn.map((q) => q.v[1])), far = middle(inn.map((q) => Math.hypot(q.v[0] - x0, q.v[1] - y0))) * 3 + 0.02; inn = inn.filter((q) => Math.hypot(q.v[0] - x0, q.v[1] - y0) < far); if (inn.length > best.length) best = inn.map((q) => q.id);
    }
    if (best.length < 6) break; const mine = new Set(best); let k = 0, most = 0; for (let i = 0; i < n; i++) { const c = best.filter((id) => at(id, i)).length; if (c > most) { most = c; k = i; } } const all = best.flatMap((id) => { const q = at(id, k); return q ? [[q[0] + 0.5, q[1] / s.high + 0.5]] : []; }), mx = middle(all.map((q) => q[0])), my = middle(all.map((q) => q[1])), off = (q: number[]) => Math.hypot(q[0] - mx, (q[1] - my) * s.high), much = middle(all.map(off)) * 2.6 + 0.004, /* One spot of the hill behind it would make the box twice as high. */ near = all.filter((q) => off(q) < much), xs = near.map((q) => q[0]).sort((a, b) => a - b), ys = near.map((q) => q[1]).sort((a, b) => a - b), wide = xs[xs.length - 1] - xs[0], tall = ys[ys.length - 1] - ys[0]; rest = rest.filter((x) => !mine.has(x.id));
    // Spots of leaves or of water agree by chance now and then. In the middle of a real thing hardly any spot belongs to the scene.
    if (near.length < Math.max(6, all.length * 0.75)) continue; const ax = all.map((q) => q[0]).sort((p, q) => p - q), ay = all.map((q) => q[1]).sort((p, q) => p - q), lo = Math.floor(all.length * 0.1), hi = Math.ceil(all.length * 0.9) - 1, a = ax[lo], b = ax[hi], c = ay[lo], d = ay[hi]; let own = 0, others = 0; s.paths.forEach((_, id) => { const q = at(id, k); if (!q || q[0] + 0.5 < a || q[0] + 0.5 > b || q[1] / s.high + 0.5 < c || q[1] / s.high + 0.5 > d) return; if (mine.has(id)) own++; else others++; });
    if (wide < 0.02 || tall < 0.02 || wide > 0.8 || own < (own + others) * 0.5) continue; const pad = 0.12, x = Math.max(0.005, xs[0] - wide * pad), y = Math.max(0.005, ys[0] - tall * pad); out.push({ at: k, box: [x, y, Math.min(0.995 - x, wide * (1 + 2 * pad)), Math.min(0.995 - y, tall * (1 + 2 * pad))], ids: best, long: Array.from({ length: n }, (_, i) => best.filter((id) => at(id, i)).length > 2).filter(Boolean).length });
  }
  return out;
}
const middle = (l: number[]) => [...l].sort((a, b) => a - b)[l.length >> 1];
