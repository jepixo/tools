/** Finds the thing someone pointed at and keeps finding it in the pictures that follow. No trained model: it looks at how far every spot is from the marks, where a step over an edge or into an unlike colour counts as a long way, and learns the colours of the thing and of what is around it as it goes. */
import { goTo } from './track';
export const WIDE = 320;
export interface Mark { x: number; y: number; out?: boolean }
type Pix = Uint8ClampedArray;
const BINS = 14, clampB = (v: number) => (v < 0 ? 0 : v > BINS - 1 ? BINS - 1 : v | 0);
/** Light, red against green, yellow against blue. */
const feature = (px: Pix) => { const n = px.length / 4, f = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const r = px[i * 4], g = px[i * 4 + 1], b = px[i * 4 + 2]; f[i * 3] = 0.3 * r + 0.59 * g + 0.11 * b; f[i * 3 + 1] = (r - g) * 0.9; f[i * 3 + 2] = ((r + g) / 2 - b) * 0.75; } return f; };
const bin = (f: Float32Array, i: number) => clampB((f[i * 3] / 256) * BINS) * BINS * BINS + clampB(((f[i * 3 + 1] + 128) / 256) * BINS) * BINS + clampB(((f[i * 3 + 2] + 128) / 256) * BINS);
const table = () => new Float32Array(BINS ** 3);
const spread = (h: Float32Array) => { let a = h; for (const s of [1, BINS, BINS * BINS]) { const b = table(); for (let i = 0; i < a.length; i++) { const c = Math.floor(i / s) % BINS; b[i] = a[i] * 0.6 + (c ? a[i - s] * 0.2 : 0) + (c < BINS - 1 ? a[i + s] * 0.2 : 0); } a = b; } let sum = 0; for (const v of a) sum += v; if (sum) for (let i = 0; i < a.length; i++) a[i] /= sum; return a; };
/** How far every place is from the seeds, going around whatever is hard to cross. */
function reachFrom(seed: Uint8Array, want: number, cost: Float32Array, w: number, h: number) {
  const d = new Float32Array(w * h).fill(1e6); for (let i = 0; i < d.length; i++) if (seed[i] === want) d[i] = 0;
  const from = (i: number, j: number, k: number) => { const v = d[j] + (0.02 + Math.abs(cost[i] - cost[j]) * 6 + (cost[w * h + i] + cost[w * h + j]) * 0.5) * k; if (v < d[i]) d[i] = v; };
  for (let r = 0; r < 3; r++) {
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (x) from(i, i - 1, 1); if (y) { from(i, i - w, 1); if (x) from(i, i - w - 1, 1.41); if (x < w - 1) from(i, i - w + 1, 1.41); } }
    for (let y = h - 1; y >= 0; y--) for (let x = w - 1; x >= 0; x--) { const i = y * w + x; if (x < w - 1) from(i, i + 1, 1); if (y < h - 1) { from(i, i + w, 1); if (x < w - 1) from(i, i + w + 1, 1.41); if (x) from(i, i + w - 1, 1.41); } }
  }
  return d;
}
/** Averages over a square around every place. */
const boxed = (a: Float32Array, w: number, h: number, r: number) => { const t = new Float32Array(a.length), o = new Float32Array(a.length); for (let y = 0; y < h; y++) { let s = 0; for (let x = -r; x < w; x++) { if (x + r < w) s += a[y * w + x + r]; if (x - r - 1 >= 0) s -= a[y * w + x - r - 1]; if (x >= 0) t[y * w + x] = s / (Math.min(w - 1, x + r) - Math.max(0, x - r) + 1); } } for (let x = 0; x < w; x++) { let s = 0; for (let y = -r; y < h; y++) { if (y + r < h) s += t[(y + r) * w + x]; if (y - r - 1 >= 0) s -= t[(y - r - 1) * w + x]; if (y >= 0) o[y * w + x] = s / (Math.min(h - 1, y + r) - Math.max(0, y - r) + 1); } } return o; };
/** Lets the mask's edge lie on the picture's edge. */
function guided(m: Float32Array, f: Float32Array, w: number, h: number, r = 3) {
  const n = w * h, g = new Float32Array(n), gm = new Float32Array(n), gg = new Float32Array(n); for (let i = 0; i < n; i++) { g[i] = f[i * 3] / 255; gm[i] = g[i] * m[i]; gg[i] = g[i] * g[i]; }
  const a = boxed(g, w, h, r), b = boxed(m, w, h, r), c = boxed(gm, w, h, r), d = boxed(gg, w, h, r), k = new Float32Array(n), o = new Float32Array(n); for (let i = 0; i < n; i++) { k[i] = (c[i] - a[i] * b[i]) / (d[i] - a[i] * a[i] + 4e-4); o[i] = b[i] - k[i] * a[i]; } const K = boxed(k, w, h, r), O = boxed(o, w, h, r); return m.map((_, i) => K[i] * g[i] + O[i]);
}
const disc = (seed: Uint8Array, w: number, h: number, X: number, Y: number, r: number, v: number, only?: number) => { for (let y = Math.max(0, Math.floor(Y - r)); y <= Math.min(h - 1, Y + r); y++) for (let x = Math.max(0, Math.floor(X - r)); x <= Math.min(w - 1, X + r); x++) if ((x - X) ** 2 + (y - Y) ** 2 <= r * r && (only === undefined || seed[y * w + x] === only)) seed[y * w + x] = v; };

/** The mask of one picture. `prior` is the mask of the picture before, already moved along, or the one that is being put right. */
export function segment(px: Pix, w: number, h: number, marks: Mark[], prior?: Uint8Array): Uint8Array {
  const n = w * h, f = feature(px), seed = new Uint8Array(n), unit = w / WIDE; let P: Float32Array | undefined;
  if (prior) { const m = new Float32Array(n); for (let i = 0; i < n; i++) m[i] = prior[i] / 255; P = m; const near = boxed(m, w, h, Math.max(2, Math.round(3 * unit))), wide = boxed(m, w, h, Math.max(3, Math.round(6 * unit))); for (let i = 0; i < n; i++) seed[i] = near[i] > 0.97 ? 1 : wide[i] < 0.02 ? 2 : 0; for (const q of marks) disc(seed, w, h, q.x * w, q.y * h, 34 * unit, 0, q.out ? 1 : 2); }
  for (const q of marks) disc(seed, w, h, q.x * w, q.y * h, 4 * unit, q.out ? 2 : 1);
  if (!prior && !marks.some((q) => q.out)) { // nothing was ruled out: the picture's rim is taken for the background where it looks different
    const mine: number[][] = marks.map((q) => { const i = Math.min(h - 1, Math.round(q.y * h)) * w + Math.min(w - 1, Math.round(q.x * w)); return [f[i * 3], f[i * 3 + 1], f[i * 3 + 2]]; });
    for (let i = 0; i < n; i++) { const x = i % w, y = (i / w) | 0; if ((x < 3 || x > w - 4 || y < 3) && !seed[i] && mine.every((c) => Math.hypot((c[0] - f[i * 3]) * 0.6, c[1] - f[i * 3 + 1], c[2] - f[i * 3 + 2]) > 22)) seed[i] = 2; }
  }
  const edge = new Float32Array(n); for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x; let e = 0; for (let c = 0; c < 3; c++) e += Math.hypot(f[(i + 1) * 3 + c] - f[(i - 1) * 3 + c], f[(i + w) * 3 + c] - f[(i - w) * 3 + c]); edge[i] = Math.min(1.5, e / 90); }
  let m = new Float32Array(n), sure = new Float32Array(n); for (let i = 0; i < n; i++) sure[i] = seed[i] === 1 ? 1 : seed[i] === 2 ? 0 : -1; const cost = new Float32Array(n * 2); cost.set(edge, n);
  for (let round = 0; round < (prior ? 2 : 4); round++) {
    const A = table(), B = table(); let a = 0, b = 0; for (let i = 0; i < n; i++) if (sure[i] > 0.9) { A[bin(f, i)]++; a++; } else if (sure[i] >= 0 && sure[i] < 0.1) { B[bin(f, i)]++; b++; }
    const F = spread(A), G = spread(B), p = new Float32Array(n); for (let i = 0; i < n; i++) { const k = bin(f, i), q = F[k] + 1e-6, r = (b ? G[k] : 2e-4) + 1e-6; p[i] = q / (q + r); } const soft = boxed(p, w, h, 1); cost.set(soft);
    const near = reachFrom(seed, 1, cost, w, h), far = b ? reachFrom(seed, 2, cost, w, h) : new Float32Array(n).fill(3); m = new Float32Array(n);
    for (let i = 0; i < n; i++) { const x = (soft[i] + 0.03) / (near[i] + 0.05), y = (1.03 - soft[i]) / (far[i] + 0.05); let v = x / (x + y); if (P && !seed[i]) v = v * 0.8 + P[i] * 0.2; m[i] = seed[i] === 1 ? 1 : seed[i] === 2 ? 0 : v; } sure = m.map((v) => (v > 0.8 ? 1 : v < 0.2 ? 0 : -1));
  }
  // Only what hangs together with a place that is sure belongs to it.
  const keep = new Uint8Array(n), stack: number[] = []; for (let i = 0; i < n; i++) if (seed[i] === 1) { keep[i] = 1; stack.push(i); } while (stack.length) { const i = stack.pop()!, x = i % w; for (const j of [x ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) if (j >= 0 && j < n && !keep[j] && m[j] > 0.45) { keep[j] = 1; stack.push(j); } }
  const hard = m.map((v, i) => (keep[i] ? Math.min(1, Math.max(0, (v - 0.5) * 5 + 0.5)) : 0)), fine = guided(hard, f, w, h, Math.max(2, Math.round(3 * unit))), out = new Uint8Array(n); for (let i = 0; i < n; i++) out[i] = Math.min(255, Math.max(0, ((fine[i] - 0.12) / 0.76) * 255)); return out;
}

/** Moves a mask along with the picture: every small square looks for where it went. */
export function carry(was: Pix, now: Pix, mask: Uint8Array, w: number, h: number): Uint8Array {
  const n = w * h, lum = (p: Pix) => { const o = new Float32Array(n); for (let i = 0; i < n; i++) o[i] = 0.3 * p[i * 4] + 0.59 * p[i * 4 + 1] + 0.11 * p[i * 4 + 2]; return o; }, A = lum(was), B = lum(now), S = 12, R = 14, cols = Math.ceil(w / S), rows = Math.ceil(h / S), fx = new Float32Array(cols * rows), fy = new Float32Array(cols * rows), on = new Uint8Array(cols * rows);
  // For a square in the new picture: where it came from.
  const cost = (X: number, Y: number, dx: number, dy: number, best: number) => { let s = (Math.abs(dx) + Math.abs(dy)) * 3; for (let y = -4; y < S + 4; y += 2) { const q = Y + y, r = q + dy; if (q < 0 || q >= h) continue; for (let x = -4; x < S + 4; x += 2) { const p = X + x; if (p < 0 || p >= w) continue; const u = p + dx; s += u < 0 || u >= w || r < 0 || r >= h ? 30 : Math.abs(B[q * w + p] - A[r * w + u]); } if (s >= best) return s; } return s; };
  const wide = boxed(Float32Array.from(mask, (v) => v / 255), w, h, R); let px = 0, py = 0;
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const X = i * S, Y = j * S, k = j * cols + i, c = Math.min(h - 1, Y + S / 2) * w + Math.min(w - 1, X + S / 2); if (wide[c] < 0.004) continue; on[k] = 1; let best = cost(X, Y, 0, 0, 1e9), bx = 0, by = 0; const look = (dx: number, dy: number) => { if (Math.abs(dx) > R || Math.abs(dy) > R) return; const s = cost(X, Y, dx, dy, best); if (s < best) { best = s; bx = dx; by = dy; } }; look(px, py); if (j) look(fx[k - cols], fy[k - cols]); for (let dy = -R; dy <= R; dy += 3) for (let dx = -R; dx <= R; dx += 3) look(dx, dy); const [mx, my] = [bx, by]; for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) look(mx + dx, my + dy); fx[k] = px = bx; fy[k] = py = by; }
  const mid = (a: Float32Array) => a.map((v, k) => { if (!on[k]) return 0; const x = k % cols, y = (k / cols) | 0, l: number[] = []; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const X = x + i, Y = y + j; if (X >= 0 && Y >= 0 && X < cols && Y < rows && on[Y * cols + X]) l.push(a[Y * cols + X]); } l.sort((p, q) => p - q); return l[l.length >> 1] ?? v; }), gx = mid(fx), gy = mid(fy), out = new Uint8Array(n);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const u = Math.min(cols - 1.001, Math.max(0, (x - S / 2) / S)), v = Math.min(rows - 1.001, Math.max(0, (y - S / 2) / S)), i = u | 0, j = v | 0, a = u - i, b = v - j, at = (q: Float32Array) => (q[j * cols + i] * (1 - a) + (q[j * cols + Math.min(cols - 1, i + 1)] ?? 0) * a) * (1 - b) + ((q[Math.min(rows - 1, j + 1) * cols + i] ?? 0) * (1 - a) + (q[Math.min(rows - 1, j + 1) * cols + Math.min(cols - 1, i + 1)] ?? 0) * a) * b, X = Math.round(x + at(gx)), Y = Math.round(y + at(gy)); out[y * w + x] = X >= 0 && Y >= 0 && X < w && Y < h ? mask[Y * w + X] : 0; }
  return out;
}
/** Goes through a video from a mask and works out the next ones. */
export async function trace(url: string, from: number, to: number, first: Uint8Array, w: number, h: number, step: number, on: (share: number, t: number, mask: Uint8Array) => boolean) {
  const el = document.createElement('video'); el.muted = true; el.playsInline = true; el.preload = 'auto'; el.src = url;
  const wait = (name: string) => new Promise<void>((ok, no) => { const stop = setTimeout(() => no(new Error('The video did not answer')), 8000); el.addEventListener(name, () => { clearTimeout(stop); ok(); }, { once: true }); el.addEventListener('error', () => { clearTimeout(stop); no(new Error('The video could not be read')); }, { once: true }); });
  try {
    await wait('loadeddata'); let at = from, last = from; const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true })!, grab = async (t: number) => { at = await goTo(el, t, wait); g.drawImage(el, 0, 0, w, h); return g.getImageData(0, 0, w, h).data; };
    let was = await grab(from), mask = first; last = at; const dir = Math.sign(to - from), all = Math.abs(to - from), size = (m: Uint8Array) => { let s = 0; for (const v of m) s += v; return s / 255; }, start = size(first);
    for (let k = step; k <= all + 1e-6; k += step) { const now = await grab(from + dir * k); if (Math.abs(at - last) < 1e-3) continue; last = at; mask = segment(now, w, h, [], carry(was, now, mask, w, h)); was = now; if (size(mask) < start * 0.04) return false; if (!on(k / all, at, mask)) return true; } return true;
  } finally { el.removeAttribute('src'); el.load(); }
}
