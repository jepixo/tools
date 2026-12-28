/** Finds a sheet of paper in a photo and lays it flat. */
export interface Dot { x: number; y: number }
/** Corners in the order top left, top right, bottom right, bottom left. */
export type Quad = [Dot, Dot, Dot, Dot];
const cross = (a: Dot, b: Dot, c: Dot) => (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
export const areaOf = (p: Dot[]) => Math.abs(p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a.x * b.y - b.x * a.y; }, 0)) / 2;
export const wholeOf = (w: number, h: number): Quad => [{ x: 0, y: 0 }, { x: w, y: 0 }, { x: w, y: h }, { x: 0, y: h }];
function hull(pts: Dot[]): Dot[] { const p = [...pts].sort((a, b) => a.x - b.x || a.y - b.y); if (p.length < 4) return p; const half = (l: Dot[]) => { const o: Dot[] = []; for (const q of l) { while (o.length > 1 && cross(o[o.length - 2], o[o.length - 1], q) <= 0) o.pop(); o.push(q); } o.pop(); return o; }; return [...half(p), ...half([...p].reverse())]; }
/** Four straight sides around a shape: again and again the side goes whose neighbours, made longer, add the least. */
function foursided(h: Dot[]): Dot[] | null {
  const p = [...h]; while (p.length > 4) {
    let best = -1, least = Infinity, to: Dot = p[0]; const n = p.length;
    for (let i = 0; i < n; i++) { const a = p[(i + n - 1) % n], b = p[i], c = p[(i + 1) % n], d = p[(i + 2) % n], r = { x: b.x - a.x, y: b.y - a.y }, s = { x: c.x - d.x, y: c.y - d.y }, den = r.x * s.y - r.y * s.x; if (Math.abs(den) < 1e-9) continue; const t = ((d.x - a.x) * s.y - (d.y - a.y) * s.x) / den, u = ((d.x - a.x) * r.y - (d.y - a.y) * r.x) / den; if (t < 1 || u < 1) continue; const x = { x: a.x + r.x * t, y: a.y + r.y * t }, more = Math.abs(cross(b, x, c)) / 2; if (more < least) { least = more; best = i; to = x; } }
    if (best < 0) return null; const next = (best + 1) % n; p[best] = to; p.splice(next, 1);
  }
  return p.length === 4 ? p : null;
}
export function ordered(p: Dot[]): Quad { const cx = p.reduce((s, q) => s + q.x, 0) / 4, cy = p.reduce((s, q) => s + q.y, 0) / 4, l = [...p].sort((a, b) => Math.atan2(a.y - cy, a.x - cx) - Math.atan2(b.y - cy, b.x - cx)); let first = 0; l.forEach((q, i) => { if (q.x + q.y < l[first].x + l[first].y) first = i; }); return [0, 1, 2, 3].map((i) => l[(first + i) % 4]) as Quad; }

/** The corners of the paper in a small picture, or null where none stands out. */
export function corners(px: Uint8ClampedArray, w: number, h: number): Quad | null {
  const n = w * h, raw = new Float32Array(n), v = new Uint8Array(n); for (let i = 0; i < n; i++) { const r = px[i * 4], g = px[i * 4 + 1], b = px[i * 4 + 2], most = Math.max(r, g, b), sat = most ? (most - Math.min(r, g, b)) / most : 0; raw[i] = (r * 0.3 + g * 0.59 + b * 0.11) * (1 - sat * 0.55); }
  // Writing is thin: the brightest of what is near takes it away, so the sheet is one piece.
  const wide = new Float32Array(n), R = Math.max(1, Math.round(Math.max(w, h) / 90)); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let m = 0; for (let k = Math.max(0, x - R); k <= Math.min(w - 1, x + R); k++) m = Math.max(m, raw[y * w + k]); wide[y * w + x] = m; } const open = new Float32Array(n); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let m = 0; for (let k = Math.max(0, y - R); k <= Math.min(h - 1, y + R); k++) m = Math.max(m, wide[k * w + x]); open[y * w + x] = m; }
  // And back again, so that the sheet does not grow by it.
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let m = 255; for (let k = Math.max(0, x - R); k <= Math.min(w - 1, x + R); k++) m = Math.min(m, open[y * w + k]); wide[y * w + x] = m; } for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let m = 255; for (let k = Math.max(0, y - R); k <= Math.min(h - 1, y + R); k++) m = Math.min(m, wide[k * w + x]); v[y * w + x] = m; }
  const many = new Uint32Array(256); let all = 0; for (const x of v) { many[x]++; all += x; } let low = 0, sum = 0, most = 0, cut = 128; for (let t = 0; t < 256; t++) { low += many[t]; if (!low) continue; const up = n - low; if (!up) break; sum += t * many[t]; const d = sum / low - (all - sum) / up, s = low * up * d * d; if (s > most) { most = s; cut = t; } }
  const lit = v.reduce((s, x) => s + (x > cut ? x : 0), 0) / Math.max(1, v.reduce((s, x) => s + (x > cut ? 1 : 0), 0)), dim = v.reduce((s, x) => s + (x > cut ? 0 : x), 0) / Math.max(1, v.reduce((s, x) => s + (x > cut ? 0 : 1), 0)); if (lit - dim < 28) return null;
  const seen = new Uint8Array(n), stack = new Int32Array(n); let best: number[] = [], size = 0;
  for (let s = 0; s < n; s++) { if (seen[s] || v[s] <= cut) continue; let top = 0, count = 0; stack[top++] = s; seen[s] = 1; const edge: number[] = []; while (top) { const i = stack[--top], x = i % w, y = (i / w) | 0; count++; let rim = x === 0 || y === 0 || x === w - 1 || y === h - 1; for (const j of [x ? i - 1 : -1, x < w - 1 ? i + 1 : -1, y ? i - w : -1, y < h - 1 ? i + w : -1]) { if (j < 0) continue; if (v[j] <= cut) { rim = true; continue; } if (!seen[j]) { seen[j] = 1; stack[top++] = j; } } if (rim) edge.push(i); } if (count > size) { size = count; best = edge; } }
  if (size < n * 0.1) return null; const around = hull(best.flatMap((i) => { const x = i % w, y = (i / w) | 0; return [{ x, y }, { x: x + 1, y }, { x, y: y + 1 }, { x: x + 1, y: y + 1 }]; })), skin = areaOf(around); if (size < skin * 0.72) return null;
  const four = foursided(around); if (!four) return null; const area = areaOf(four); if (skin < area * 0.86 || area > n * 0.985 || area < n * 0.1) return null;
  const q = ordered(four).map((p) => ({ x: Math.min(w, Math.max(0, p.x)), y: Math.min(h, Math.max(0, p.y)) })) as Quad, sides = q.map((p, i) => Math.hypot(p.x - q[(i + 1) % 4].x, p.y - q[(i + 1) % 4].y)); if (Math.min(...sides) < Math.min(w, h) * 0.12) return null;
  // A shadow that lies across a sheet has no edge; the end of a sheet has one.
  const far = R * 2 + 2, cx = (q[0].x + q[1].x + q[2].x + q[3].x) / 4, cy = (q[0].y + q[1].y + q[2].y + q[3].y) / 4, at = (x: number, y: number) => (x < 0 || y < 0 || x >= w || y >= h ? -1 : v[(y | 0) * w + (x | 0)]);
  const sharp = q.every((a, i) => { const b = q[(i + 1) % 4], l = sides[i], nx = (b.y - a.y) / l, ny = -(b.x - a.x) / l, way = nx * (cx - a.x) + ny * (cy - a.y) > 0 ? 1 : -1; let sum = 0, n = 0; for (let k = 1; k < 20; k++) { const x = a.x + ((b.x - a.x) * k) / 20, y = a.y + ((b.y - a.y) * k) / 20, i1 = at(x + nx * way * far, y + ny * way * far), o1 = at(x - nx * way * far, y - ny * way * far); if (i1 >= 0 && o1 >= 0) { sum += i1 - o1; n++; } } return n < 8 || sum / n > 16; });
  return sharp ? q : null;
}

/** Eight numbers that take a point of the flat sheet to its place in the photo. */
export function lens(q: Quad, w: number, h: number): number[] {
  const m: number[][] = []; ([[0, 0], [w, 0], [w, h], [0, h]] as const).forEach(([x, y], i) => { m.push([x, y, 1, 0, 0, 0, -x * q[i].x, -y * q[i].x, q[i].x], [0, 0, 0, x, y, 1, -x * q[i].y, -y * q[i].y, q[i].y]); });
  for (let c = 0; c < 8; c++) { let p = c; for (let r = c + 1; r < 8; r++) if (Math.abs(m[r][c]) > Math.abs(m[p][c])) p = r; [m[c], m[p]] = [m[p], m[c]]; const d = m[c][c] || 1e-12; for (let k = c; k < 9; k++) m[c][k] /= d; for (let r = 0; r < 8; r++) if (r !== c) { const f = m[r][c]; if (f) for (let k = c; k < 9; k++) m[r][k] -= f * m[c][k]; } }
  return m.map((r) => r[8]);
}
/** How large the sheet comes out: as large as its longer sides, and in the shape of real paper where it is close to that. */
export function flatSize(q: Quad, most: number): { w: number; h: number } {
  const d = (a: Dot, b: Dot) => Math.hypot(a.x - b.x, a.y - b.y); let w = Math.max(1, d(q[0], q[1]), d(q[3], q[2])), h = Math.max(1, d(q[0], q[3]), d(q[1], q[2])); const tall = Math.max(w, h) / Math.min(w, h), near = [Math.SQRT2, 11 / 8.5].find((r) => Math.abs(tall / r - 1) < 0.07); if (near) { if (h > w) w = h / near; else h = w / near; } const k = Math.min(1, most / Math.max(w, h)); return { w: Math.max(1, Math.round(w * k)), h: Math.max(1, Math.round(h * k)) };
}
/** The sheet seen from straight above. */
export function flattened(src: { data: Uint8ClampedArray; width: number; height: number }, q: Quad, w: number, h: number): Uint8ClampedArray {
  const [a, b, c, d, e, f, g, i] = lens(q, w, h), out = new Uint8ClampedArray(w * h * 4), s = src.data, W = src.width, H = src.height;
  for (let y = 0, o = 0; y < h; y++) for (let x = 0; x < w; x++, o += 4) { const px = x + 0.5, py = y + 0.5, z = g * px + i * py + 1, sx = Math.min(W - 1.001, Math.max(0, (a * px + b * py + c) / z - 0.5)), sy = Math.min(H - 1.001, Math.max(0, (d * px + e * py + f) / z - 0.5)), x0 = sx | 0, y0 = sy | 0, fx = sx - x0, fy = sy - y0, p = (y0 * W + x0) * 4, r = W > 1 ? 4 : 0, n = H > 1 ? W * 4 : 0; for (let k = 0; k < 3; k++) out[o + k] = (s[p + k] * (1 - fx) + s[p + r + k] * fx) * (1 - fy) + (s[p + n + k] * (1 - fx) + s[p + n + r + k] * fx) * fy; out[o + 3] = 255; }
  return out;
}
