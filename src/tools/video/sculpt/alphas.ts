/** Shapes for brushes, all worked out here: a square of numbers from 0 to 1 that says how much each place under the brush counts. */
export interface Alpha { id: string; name: string; group: 'Shapes' | 'Lines' | 'Skin' | 'Stone and wood' | 'Woven' | 'Made'; /** Its middle grey does nothing, darker digs in and lighter raises. */ signed?: boolean; /** Goes on without a seam. */ tiles?: boolean; make: (u: number, v: number) => number }
export const SIDE = 256;
const clamp = (x: number, a = 0, b = 1) => (x < a ? a : x > b ? b : x), step = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, frac = (x: number) => x - Math.floor(x), T = Math.PI * 2;
const rnd = (x: number, y: number, s = 0) => { let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s | 0, 2147483647); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const wrap = (i: number, n: number) => ((i % n) + n) % n;
/** Noise that repeats after `n`. */
const noise = (x: number, y: number, n: number, s = 0) => { const X = Math.floor(x), Y = Math.floor(y), a = step(0, 1, x - X), b = step(0, 1, y - Y), q = (i: number, j: number) => rnd(wrap(X + i, n), wrap(Y + j, n), s); return (q(0, 0) * (1 - a) + q(1, 0) * a) * (1 - b) + (q(0, 1) * (1 - a) + q(1, 1) * a) * b; };
const cloud = (u: number, v: number, n: number, o = 4, s = 0) => { let a = 0, k = 1, t = 0; for (let i = 0; i < o; i++) { a += noise(u * n, v * n, n, s + i) * k; t += k; k /= 2; n *= 2; } return a / t; };
/** How far the nearest and the second nearest seed are, and which one it is. */
const cells = (u: number, v: number, n: number, s = 0, loose = 0.8): [number, number, number] => { const x = u * n, y = v * n, X = Math.floor(x), Y = Math.floor(y); let a = 9, b = 9, id = 0; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const p = wrap(X + i, n), q = wrap(Y + j, n), d = Math.hypot(X + i + 0.5 + (rnd(p, q, s) - 0.5) * loose - x, Y + j + 0.5 + (rnd(p, q, s + 9) - 0.5) * loose - y); if (d < a) { b = a; a = d; id = rnd(p, q, s + 3); } else if (d < b) b = d; } return [a, b, id]; };
const r = (u: number, v: number) => Math.hypot(u - 0.5, v - 0.5) * 2, edge = (u: number, v: number, w = 0.12) => step(0, w, u) * step(0, w, v) * step(0, w, 1 - u) * step(0, w, 1 - v), fade = (u: number, v: number) => step(1, 0.7, r(u, v));
const line = (d: number, w: number) => step(w, w * 0.35, Math.abs(d));
export const ALPHAS: Alpha[] = [
  { id: 'soft', name: 'Soft round', group: 'Shapes', make: (u, v) => step(1, 0, r(u, v)) },
  { id: 'disc', name: 'Hard round', group: 'Shapes', make: (u, v) => step(1, 0.88, r(u, v)) },
  { id: 'dome', name: 'Dome', group: 'Shapes', make: (u, v) => Math.sqrt(Math.max(0, 1 - r(u, v) ** 2)) },
  { id: 'dot', name: 'Point', group: 'Shapes', make: (u, v) => step(0.3, 0, r(u, v)) },
  { id: 'square', name: 'Square', group: 'Shapes', make: (u, v) => edge(u, v, 0.06) },
  { id: 'pad', name: 'Soft square', group: 'Shapes', make: (u, v) => edge(u, v, 0.3) },
  { id: 'pyramid', name: 'Pyramid', group: 'Shapes', make: (u, v) => clamp(1 - Math.max(Math.abs(u - 0.5), Math.abs(v - 0.5)) * 2) },
  { id: 'ring', name: 'Ring', group: 'Shapes', make: (u, v) => line(r(u, v) - 0.72, 0.26) },
  { id: 'star', name: 'Star', group: 'Shapes', make: (u, v) => { const a = Math.atan2(v - 0.5, u - 0.5), k = 0.52 + 0.42 * Math.abs(((((a / T) * 5 + 5.25) % 1) - 0.5) * 2); return step(k, k * 0.8, r(u, v)); } },
  { id: 'hex', name: 'Hexagon', group: 'Shapes', make: (u, v) => { const x = Math.abs(u - 0.5) * 2, y = Math.abs(v - 0.5) * 2; return step(0.9, 0.8, Math.max(x * 0.866 + y * 0.5, y)); } },
  { id: 'heart', name: 'Heart', group: 'Shapes', make: (u, v) => { const x = (u - 0.5) * 2.6, y = (0.56 - v) * 2.6, q = x * x + y * y - 1; return step(0.12, -0.2, Math.cbrt(q ** 3 - x * x * y ** 3)); } },
  { id: 'line', name: 'Line', group: 'Lines', make: (u, v) => line(v - 0.5, 0.14) * step(0, 0.1, u) * step(0, 0.1, 1 - u) },
  { id: 'blade', name: 'Blade', group: 'Lines', make: (u, v) => step(0.5, 0, Math.abs(v - 0.5)) ** 3 * edge(u, v, 0.1) },
  { id: 'rake', name: 'Rake', group: 'Lines', make: (u, v) => (0.5 + 0.5 * Math.cos(v * T * 5)) ** 2 * edge(u, v, 0.12) },
  { id: 'comb', name: 'Fine comb', group: 'Lines', make: (u, v) => (0.5 + 0.5 * Math.cos(v * T * 12 + noise(u * 3, v * 3, 3) * 2)) * edge(u, v, 0.12) },
  { id: 'bristle', name: 'Bristles', group: 'Lines', make: (u, v) => step(0.35, 0.85, noise(u * 2, v * 40, 40, 4)) * fade(u, v) },
  { id: 'cross', name: 'Hatching', group: 'Lines', make: (u, v) => Math.max(line(frac((u + v) * 5) - 0.5, 0.2), line(frac((u - v) * 5) - 0.5, 0.2)) * fade(u, v) },
  { id: 'stitch', name: 'Stitch', group: 'Lines', tiles: true, make: (u, v) => { const x = frac(u * 2) - 0.5, y = v - 0.5; return step(1, 0.6, Math.hypot(x / 0.36, y / 0.16)); } },
  { id: 'chevron', name: 'Zigzag', group: 'Lines', tiles: true, make: (u, v) => line(v - 0.5 - (Math.abs(frac(u * 2) - 0.5) - 0.25) * 0.9, 0.16) },
  { id: 'pores', name: 'Pores', group: 'Skin', signed: true, tiles: true, make: (u, v) => { const [a, , id] = cells(u, v, 16, 2, 0.9); return 0.5 - 0.42 * step(0.42, 0.05, a) * (0.5 + id / 2) + (cloud(u, v, 8, 3, 7) - 0.5) * 0.16; } },
  { id: 'skin', name: 'Skin creases', group: 'Skin', signed: true, tiles: true, make: (u, v) => { const [a, b, id] = cells(u + (cloud(u, v, 4, 2) - 0.5) * 0.06, v, 14, 5, 0.9); return 0.5 + (step(0, 0.3, b - a) - 0.7) * 0.5 + (id - 0.5) * 0.14; } },
  { id: 'wrinkle', name: 'Wrinkles', group: 'Skin', signed: true, tiles: true, make: (u, v) => { const n = cloud(u, v * 1, 6, 4, 1); return 0.5 + (Math.abs(frac(v * 7 + n * 1.6) - 0.5) * 2 - 0.5) * 0.7; } },
  { id: 'scales', name: 'Scales', group: 'Skin', tiles: true, make: (u, v) => { const y = v * 8, j = Math.floor(y), x = frac(u * 8 + (j % 2) * 0.5) - 0.5, w = frac(y), d = Math.hypot(x * 1.15, w - 0.08); return d < 0.62 ? 0.25 + 0.75 * (1 - w) * step(0.62, 0.5, d) : 0.2 * (1 - w); } },
  { id: 'reptile', name: 'Reptile', group: 'Skin', tiles: true, make: (u, v) => { const [a, b, id] = cells(u, v, 9, 11, 0.7); return step(0.02, 0.28, b - a) * (0.7 + id * 0.3) * (1 - a * 0.3); } },
  { id: 'warts', name: 'Bumps', group: 'Skin', tiles: true, make: (u, v) => { const [a, , id] = cells(u, v, 9, 21, 1); return Math.sqrt(Math.max(0, 1 - (a / (0.2 + id * 0.3)) ** 2)); } },
  { id: 'rock', name: 'Rock', group: 'Stone and wood', signed: true, tiles: true, make: (u, v) => { const [a, , id] = cells(u, v, 5, 31, 1); return clamp(0.25 + id * 0.4 + (0.5 - a) * 0.3 + (cloud(u, v, 8, 5, 3) - 0.5) * 0.5); } },
  { id: 'cracks', name: 'Cracks', group: 'Stone and wood', tiles: true, make: (u, v) => { const w = (cloud(u, v, 6, 4, 8) - 0.5) * 0.12, [a, b] = cells(u + w, v - w, 4, 41, 1); return step(0.09, 0, b - a); } },
  { id: 'chips', name: 'Chips', group: 'Stone and wood', signed: true, tiles: true, make: (u, v) => { const [a, b, id] = cells(u, v, 10, 51, 1), x = frac(id * 7.3) - 0.5; return clamp(0.5 + x * 0.8 * step(0, 0.2, b - a) - a * x * 0.6); } },
  { id: 'bark', name: 'Bark', group: 'Stone and wood', signed: true, tiles: true, make: (u, v) => { const n = cloud(u, v, 4, 4, 13), a = Math.abs(frac(u * 6 + n * 2.4) - 0.5) * 2; return clamp(0.15 + step(0.1, 0.8, a) * 0.6 + (cloud(u, v, 16, 3, 17) - 0.5) * 0.5); } },
  { id: 'grain', name: 'Wood grain', group: 'Stone and wood', signed: true, tiles: true, make: (u, v) => 0.5 + Math.sin((v * 12 + cloud(u, v, 3, 3, 19) * 3) * T) * 0.3 + (noise(u * 6, v * 96, 96, 5) - 0.5) * 0.3 },
  { id: 'noise', name: 'Noise', group: 'Stone and wood', signed: true, tiles: true, make: (u, v) => clamp((cloud(u, v, 8, 5, 23) - 0.5) * 1.7 + 0.5) },
  { id: 'grit', name: 'Grit', group: 'Stone and wood', signed: true, tiles: true, make: (u, v) => noise(u * 64, v * 64, 64, 27) * 0.7 + noise(u * 128, v * 128, 128, 28) * 0.3 },
  { id: 'spatter', name: 'Spatter', group: 'Stone and wood', make: (u, v) => { const [a, , id] = cells(u, v, 11, 61, 1); return step(0.05 + id * id * 0.4, 0, a) * fade(u, v); } },
  { id: 'weave', name: 'Weave', group: 'Woven', tiles: true, make: (u, v) => { const x = u * 8, y = v * 8, o = (Math.floor(x) + Math.floor(y)) % 2, a = Math.sin(frac(x) * Math.PI), b = Math.sin(frac(y) * Math.PI); return o ? 0.35 + 0.65 * a * b ** 0.4 : 0.35 + 0.65 * b * a ** 0.4 - 0.12; } },
  { id: 'knit', name: 'Knit', group: 'Woven', tiles: true, make: (u, v) => { const x = frac(u * 6) - 0.5, y = v * 8 + Math.abs(x) * 1.4; return Math.sqrt(Math.max(0, 1 - ((frac(y) - 0.5) * 2) ** 2)) * step(0.5, 0.36, Math.abs(x)) * step(0, 0.1, Math.abs(x)); } },
  { id: 'rope', name: 'Rope', group: 'Woven', tiles: true, make: (u, v) => { const y = (v - 0.5) * 2, b = Math.sqrt(Math.max(0, 1 - y * y)); return b * (0.45 + 0.55 * Math.sqrt(Math.max(0, 1 - ((frac(u * 3 + y * 0.55) - 0.5) * 2) ** 2))); } },
  { id: 'braid', name: 'Braid', group: 'Woven', tiles: true, make: (u, v) => { let m = 0; for (let i = 0; i < 3; i++) { const p = u * T * 2 + (i * T) / 3, d = v - 0.5 - Math.sin(p) * 0.26, h = Math.sqrt(Math.max(0, 1 - (d / 0.17) ** 2)); if (h > 0) m = Math.max(m, h * (0.6 + 0.4 * Math.cos(2 * p + i))); } return m; } },
  { id: 'mail', name: 'Chain mail', group: 'Woven', tiles: true, make: (u, v) => { let m = 0; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const x = u * 5, y = v * 5, X = Math.floor(x) + i, Y = Math.floor(y) + j; m = Math.max(m, line(Math.hypot(x - X - 0.5 - (Y & 1 ? 0.5 : 0), y - Y - 0.5) - 0.48, 0.2)); } return m; } },
  { id: 'panel', name: 'Panel lines', group: 'Made', tiles: true, make: (u, v) => { const x = frac(u * 2), y = frac(v * 3 + (Math.floor(u * 2) ? 0.5 : 0)); return Math.max(line(Math.min(x, 1 - x), 0.05), line(Math.min(y, 1 - y), 0.075)); } },
  { id: 'rivet', name: 'Rivets', group: 'Made', tiles: true, make: (u, v) => Math.sqrt(Math.max(0, 1 - (Math.hypot(frac(u * 3) - 0.5, frac(v * 3) - 0.5) / 0.26) ** 2)) },
  { id: 'screw', name: 'Screw head', group: 'Made', make: (u, v) => step(0.9, 0.8, r(u, v)) * (1 - 0.8 * line(u - 0.5 + (v - 0.5) * 0.3, 0.09) * step(0.75, 0.7, r(u, v))) },
  { id: 'gear', name: 'Gear', group: 'Made', make: (u, v) => { const q = r(u, v), a = Math.atan2(v - 0.5, u - 0.5), k = 0.78 + 0.14 * step(-0.25, 0.25, Math.cos(a * 12)); return step(k, k - 0.05, q) * step(0.24, 0.3, q); } },
  { id: 'vent', name: 'Vents', group: 'Made', make: (u, v) => { const y = frac(v * 6); return step(0.75, 0.6, y) * step(0, 0.15, y) * step(0.06, 0.12, u) * step(0.06, 0.12, 1 - u) * edge(u, v, 0.04); } },
  { id: 'circuit', name: 'Greebles', group: 'Made', tiles: true, make: (u, v) => { let h = 0; for (const [n, k] of [[4, 0.5], [8, 0.3], [16, 0.2]] as const) { const X = Math.floor(u * n), Y = Math.floor(v * n), a = frac(u * n), b = frac(v * n); h += rnd(X, Y, n) * k * step(0, 0.08, a) * step(0, 0.08, b); } return h; } },
  { id: 'knurl', name: 'Knurling', group: 'Made', tiles: true, make: (u, v) => { const a = Math.abs(frac((u + v) * 8) - 0.5) * 2, b = Math.abs(frac((u - v) * 8) - 0.5) * 2; return a * b; } },
];
const made = new Map<string, Float32Array>(), own = new Map<string, { name: string; w: number; h: number; d: Float32Array }>();
export const alphaOf = (id?: string) => ALPHAS.find((a) => a.id === id);
/** The numbers of a shape, with its size. */
export const alphaData = (id: string): { d: Float32Array; w: number; h: number } | undefined => { const o = own.get(id); if (o) return o; let d = made.get(id); if (!d) { const a = alphaOf(id); if (!a) return undefined; d = new Float32Array(SIDE * SIDE); for (let y = 0; y < SIDE; y++) for (let x = 0; x < SIDE; x++) d[y * SIDE + x] = clamp(a.make((x + 0.5) / SIDE, (y + 0.5) / SIDE)); made.set(id, d); } return { d, w: SIDE, h: SIDE }; };
export const ownAlphas = () => [...own].map(([id, x]) => ({ id, name: x.name }));
/** Takes a picture as a shape: light counts, dark does not. */
export async function bringAlpha(file: Blob & { name?: string }): Promise<string> { const b = await createImageBitmap(file), k = Math.min(1, 1024 / Math.max(b.width, b.height)), w = Math.max(2, Math.round(b.width * k)), h = Math.max(2, Math.round(b.height * k)), c = new OffscreenCanvas(w, h), g = c.getContext('2d')!; g.drawImage(b, 0, 0, w, h); const p = g.getImageData(0, 0, w, h).data, d = new Float32Array(w * h); for (let i = 0; i < d.length; i++) d[i] = ((p[i * 4] * 0.3 + p[i * 4 + 1] * 0.59 + p[i * 4 + 2] * 0.11) / 255) * (p[i * 4 + 3] / 255); const id = `own${own.size + 1}-${Date.now().toString(36)}`; own.set(id, { name: (file.name ?? 'Picture').replace(/\.\w+$/, ''), w, h, d }); return id; }
/** A small picture of it. */
export const alphaPic = (id: string, size = 48): ImageData => { const a = alphaData(id)!, o = new ImageData(size, size); for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const q = a.d[Math.floor(((y + 0.5) / size) * a.h) * a.w + Math.floor(((x + 0.5) / size) * a.w)] * 255, i = (y * size + x) * 4; o.data[i] = o.data[i + 1] = o.data[i + 2] = q; o.data[i + 3] = 255; } return o; };
