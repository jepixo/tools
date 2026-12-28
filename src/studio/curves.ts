import type { Pt, Sub } from './model';

type P = [number, number];

/* ---------- curves out of points ---------- */
/** One cubic after another through points, as few as keep within `tol` (after Schneider). */
function fit(pts: P[], tol: number): Pt[] {
  const out: Pt[] = [{ x: pts[0][0], y: pts[0][1] }], unit = (x: number, y: number): P => { const l = Math.hypot(x, y) || 1; return [x / l, y / l]; }, near = Math.max(1, Math.min(3, Math.floor(pts.length / 6)));
  const go = (a: number, b: number, t1: P, t2: P, deep: number) => {
    const p = pts[a], q = pts[b], far = Math.hypot(q[0] - p[0], q[1] - p[1]); const put = (l1: number, l2: number) => { const e = out[out.length - 1]; e.ox = p[0] + t1[0] * l1; e.oy = p[1] + t1[1] * l1; out.push({ x: q[0], y: q[1], ix: q[0] + t2[0] * l2, iy: q[1] + t2[1] * l2 }); }; if (b - a < 2) { put(far / 3, far / 3); return; }
    const u = [0]; for (let i = a + 1; i <= b; i++) u.push(u[u.length - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); const all = u[u.length - 1] || 1; for (let i = 0; i < u.length; i++) u[i] /= all; let l1 = 0, l2 = 0, worst = 0, at = a + 1;
    for (let turn = 0; turn < 5; turn++) {
      let c00 = 0, c01 = 0, c11 = 0, x0 = 0, x1 = 0; for (let i = 0; i < u.length; i++) { const t = u[i], s = 1 - t, b0 = s * s * s, b1 = 3 * s * s * t, b2 = 3 * s * t * t, b3 = t * t * t, d = pts[a + i], ax = t1[0] * b1, ay = t1[1] * b1, bx = t2[0] * b2, by = t2[1] * b2, rx = d[0] - p[0] * (b0 + b1) - q[0] * (b2 + b3), ry = d[1] - p[1] * (b0 + b1) - q[1] * (b2 + b3); c00 += ax * ax + ay * ay; c01 += ax * bx + ay * by; c11 += bx * bx + by * by; x0 += ax * rx + ay * ry; x1 += bx * rx + by * ry; }
      const det = c00 * c11 - c01 * c01; l1 = det ? (x0 * c11 - x1 * c01) / det : 0; l2 = det ? (c00 * x1 - c01 * x0) / det : 0; if (l1 < far * 0.01 || l2 < far * 0.01 || l1 > all * 2 || l2 > all * 2) l1 = l2 = far / 3; worst = 0; const c1: P = [p[0] + t1[0] * l1, p[1] + t1[1] * l1], c2: P = [q[0] + t2[0] * l2, q[1] + t2[1] * l2];
      for (let i = 1; i < u.length - 1; i++) { const t = u[i], s = 1 - t, d = pts[a + i], ex = s * s * s * p[0] + 3 * s * s * t * c1[0] + 3 * s * t * t * c2[0] + t * t * t * q[0] - d[0], ey = s * s * s * p[1] + 3 * s * s * t * c1[1] + 3 * s * t * t * c2[1] + t * t * t * q[1] - d[1], e = ex * ex + ey * ey; if (e > worst) { worst = e; at = a + i; } const vx = 3 * (s * s * (c1[0] - p[0]) + 2 * s * t * (c2[0] - c1[0]) + t * t * (q[0] - c2[0])), vy = 3 * (s * s * (c1[1] - p[1]) + 2 * s * t * (c2[1] - c1[1]) + t * t * (q[1] - c2[1])), g = vx * vx + vy * vy; if (g) u[i] = Math.min(1, Math.max(0, t - (ex * vx + ey * vy) / g)); }
      if (worst <= tol * tol || worst > tol * tol * 40) break;
    }
    if (worst <= tol * tol || deep > 40) { put(l1, l2); return; } const c = unit(pts[at - 1][0] - pts[at + 1][0], pts[at - 1][1] - pts[at + 1][1]); go(a, at, t1, c, deep + 1); go(at, b, [-c[0], -c[1]], t2, deep + 1);
  };
  const n = pts.length - 1; go(0, n, unit(pts[near][0] - pts[0][0], pts[near][1] - pts[0][1]), unit(pts[n - near][0] - pts[n][0], pts[n - near][1] - pts[n][1]), 0); return out;
}
/** A line through many points as few curves, sharp where it turns sharply. */
export function trace(pts: P[], closed: boolean, tol: number, sharp = 28): Sub {
  const p = pts.filter(([x, y], i) => !i || Math.hypot(x - pts[i - 1][0], y - pts[i - 1][1]) > tol * 0.02), n = p.length; if (n < 3) return { closed, pts: p.map(([x, y]) => ({ x, y })) };
  const step = (i: number) => Math.hypot(p[(i + 1) % n][0] - p[i % n][0], p[(i + 1) % n][1] - p[i % n][1]), near = tol * 3, turn = (a: P, b: P, c: P) => { const d = Math.atan2(c[1] - b[1], c[0] - b[0]) - Math.atan2(b[1] - a[1], b[0] - a[0]); return Math.abs(Math.atan2(Math.sin(d), Math.cos(d))); };
  // A corner turns sharply between two long pieces, or sharply when seen from a little way off, where the small wiggles vanish.
  const off = (i: number, way: 1 | -1): P => { let far = 0, j = i; for (let k = 0; k < n; k++) { const q = j + way; if (!closed && (q < 0 || q >= n)) break; const w = (q + n) % n; far += Math.hypot(p[w][0] - p[j][0], p[w][1] - p[j][1]); j = w; if (far >= near) break; } return p[j]; };
  const raw = (i: number) => (step((i + n - 1) % n) > tol * 4 && step(i) > tol * 4 ? turn(p[(i + n - 1) % n], p[i], p[(i + 1) % n]) : 0), wide2 = p.map((q, i) => (!closed && (i === 0 || i === n - 1) ? 0 : turn(off(i, -1), q, off(i, 1)))); let cuts: number[] = [];
  for (let i = closed ? 0 : 1; i < (closed ? n : n - 1); i++) { if (raw(i) > (sharp * Math.PI) / 180) { cuts.push(i); continue; } if (wide2[i] < 0.95) continue; let top = true, far = 0; for (let j = i, k = 0; k < n && far < near; k++) { const q = (j + 1) % n; far += step(j); j = q; if (wide2[j] > wide2[i]) { top = false; break; } } far = 0; for (let j = i, k = 0; top && k < n && far < near; k++) { const q = (j + n - 1) % n; far += step(q); j = q; if (wide2[j] >= wide2[i]) top = false; } if (top) cuts.push(i); }
  if (!closed) cuts = [0, ...cuts, n - 1]; else if (cuts.length < 2) { const a = cuts[0] ?? 0; cuts = [a, (a + Math.floor(n / 2)) % n].sort((x, y) => x - y); }
  const out: Pt[] = [], runs = closed ? cuts.length : cuts.length - 1; for (let r = 0; r < runs; r++) {
    const a = cuts[r], b = closed ? cuts[(r + 1) % cuts.length] : cuts[r + 1], part: P[] = []; for (let i = a; ; i = (i + 1) % n) { part.push(p[i]); if (i === b && part.length > 1) break; } const [ax, ay] = part[0], [bx, by] = part[part.length - 1], L = Math.hypot(bx - ax, by - ay) || 1, flat = part.every(([x, y]) => Math.abs((by - ay) * (x - ax) - (bx - ax) * (y - ay)) / L <= tol), f: Pt[] = flat ? [{ x: ax, y: ay }, { x: bx, y: by }] : fit(part, tol);
    const last = out[out.length - 1]; if (last) { if (f[0].ox !== undefined) { last.ox = f[0].ox; last.oy = f[0].oy; } out.push(...f.slice(1)); } else out.push(...f);
  }
  if (closed && out.length > 1) { const e = out.pop()!; if (e.ix !== undefined) { out[0].ix = e.ix; out[0].iy = e.iy; } } return { closed, pts: out };
}
