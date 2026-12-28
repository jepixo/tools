import { newCanvas } from './assets';
import { unionBox, type Page, type Rect } from './model';
import { drawPage } from './render';
import { curPage, get, set, type Area } from './store';
import { segment, WIDE, type Mark } from '../tools/video/magic';

const g2 = (c: HTMLCanvasElement) => c.getContext('2d', { willReadFrequently: true })!;
/** Selected pixels per unit of the page. */
export const fine = (p: { w: number; h: number }) => Math.min(2, 4096 / Math.max(p.w, p.h));
const empty = (b: Rect) => { const k = fine(b); return newCanvas(b.w * k, b.h * k); };
const both = (a: Rect, b: Rect): Rect => { const x = Math.min(a.x, b.x), y = Math.min(a.y, b.y); return { x, y, w: Math.max(a.x + a.w, b.x + b.w) - x, h: Math.max(a.y + a.h, b.y + b.h) - y }; };
/** What of the canvas is on the screen. */
export function inView(): Rect { const v = get().view, b = document.querySelector('.stage')?.getBoundingClientRect(), w = b?.width ?? 1200, h = b?.height ?? 800; return { x: -v.x / v.z, y: -v.y / v.z, w: w / v.z, h: h / v.z }; }
/** Where an area can lie: on the page, or out on the canvas on whatever is in view or selected already. */
export function roomOf(p = curPage(), more?: Rect): Rect { if (!p.loose) return { x: 0, y: 0, w: p.w, h: p.h }; let r = more ? both(inView(), more) : inView(); const a = get().area; if (a?.page === p.id) r = both(r, a.box); return r; }
const wider = (p: Page, b: Rect, by: number): Rect => (p.loose ? { x: b.x - by, y: b.y - by, w: b.w + 2 * by, h: b.h + 2 * by } : b);
/** Draws a canvas that covers one box into one that covers another. */
const onto = (g: CanvasRenderingContext2D, c: HTMLCanvasElement, from: Rect, to: Rect) => { const kx = g.canvas.width / to.w, ky = g.canvas.height / to.h; g.drawImage(c, (from.x - to.x) * kx, (from.y - to.y) * ky, from.w * kx, from.h * ky); };

/** Walks around what is selected and gives its outline in page units, or null if nothing is. */
export function trace(c: HTMLCanvasElement, p: Rect): Path2D | null {
  const k = Math.min(1, 1500 / Math.max(c.width, c.height)), w = Math.max(1, Math.round(c.width * k)), h = Math.max(1, Math.round(c.height * k)), s = newCanvas(w, h), g = g2(s); g.drawImage(c, 0, 0, w, h); const d = g.getImageData(0, 0, w, h).data, on = (x: number, y: number) => x >= 0 && y >= 0 && x < w && y < h && d[(y * w + x) * 4 + 3] > 127;
  // Every edge between a selected and an unselected pixel, by where it starts. The inside is on its right.
  const W = w + 1, next = new Map<number, number[]>(), put = (x1: number, y1: number, x2: number, y2: number) => { const a = y1 * W + x1, b = y2 * W + x2, l = next.get(a); if (l) l.push(b); else next.set(a, [b]); };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (on(x, y)) { if (!on(x, y - 1)) put(x, y, x + 1, y); if (!on(x + 1, y)) put(x + 1, y, x + 1, y + 1); if (!on(x, y + 1)) put(x + 1, y + 1, x, y + 1); if (!on(x - 1, y)) put(x, y + 1, x, y); }
  if (!next.size) return null; const out = new Path2D(), sx = p.w / w, sy = p.h / h;
  for (const from of [...next.keys()]) while (next.get(from)?.length) {
    const loop: number[] = [from]; let at = from; for (;;) { const l = next.get(at); if (!l?.length) break; const to = l.pop()!; if (!l.length) next.delete(at); if (to === from) break; loop.push(to); at = to; }
    const P = loop.map((v) => [v % W, Math.floor(v / W)]), n = P.length; let first = true, ldx = 9, ldy = 9; const q: [number, number][] = P.map((a, i) => { const b = P[(i + 1) % n]; return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; });
    q.forEach((a, i) => { const b = q[(i + 1) % n], dx = b[0] - a[0], dy = b[1] - a[1]; if (dx === ldx && dy === ldy) return; ldx = dx; ldy = dy; if (first) { out.moveTo(p.x + a[0] * sx, p.y + a[1] * sy); first = false; } else out.lineTo(p.x + a[0] * sx, p.y + a[1] * sy); }); out.closePath();
  }
  return out;
}
/** Makes a canvas the selection, together with the one there is as `how` says. */
export function choose(c: HTMLCanvasElement | null, how = get().how, p = curPage(), box = roomOf(p)) {
  const was = get().area?.page === p.id ? get().area! : null; let out = c;
  if (c && was && how !== 'new') { out = newCanvas(c.width, c.height); const g = g2(out); onto(g, was.canvas, was.box, box); g.globalCompositeOperation = how === 'add' ? 'source-over' : how === 'cut' ? 'destination-out' : 'destination-in'; g.drawImage(c, 0, 0); } else if (c && !was && how === 'cut') return;
  const edge = out && trace(out, box); set({ area: out && edge ? ({ page: p.id, canvas: out, edge, box } satisfies Area) : null });
}
export const areaOf = (p = curPage()) => (get().area?.page === p.id ? get().area! : null);
/** Selects what is drawn in page units. */
export function chooseShape(draw: (g: CanvasRenderingContext2D) => void, how = get().how, more?: Rect) { const p = curPage(), b = roomOf(p, more), c = empty(b), g = g2(c); g.scale(c.width / b.w, c.height / b.h); g.translate(-b.x, -b.y); g.fillStyle = '#fff'; draw(g); choose(c, how, p, b); }
export const none = () => set({ area: null });
export function all() { const p = curPage(); if (p.loose && !p.nodes.length) return; const b = p.loose ? unionBox(p.nodes) : roomOf(p); chooseShape((g) => g.fillRect(b.x, b.y, b.w, b.h), 'new', b); }
export function invert() { const a = areaOf(), p = curPage(); if (!a) return all(); const c = newCanvas(a.canvas.width, a.canvas.height), g = g2(c); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.globalCompositeOperation = 'destination-out'; g.drawImage(a.canvas, 0, 0); choose(c, 'new', p, a.box); }
/** Softens the edge by so many units. */
export function feather(r: number) { const a = areaOf(), p = curPage(); if (!a || r <= 0) return; const b = wider(p, a.box, r * 1.5), c = empty(b), g = g2(c); g.filter = `blur(${(r * fine(b)) / 2}px)`; onto(g, a.canvas, a.box, b); choose(c, 'new', p, b); }
/** Makes the selection larger, or with a negative number smaller. */
export function grow(by: number) {
  const a = areaOf(), p = curPage(); if (!a || !by) return; const b = wider(p, a.box, Math.abs(by)), r = Math.abs(by) * fine(b), c = empty(b), g = g2(c), had = empty(b); onto(g2(had), a.canvas, a.box, b); const src = by > 0 ? had : (() => { const i = newCanvas(c.width, c.height), x = g2(i); x.fillStyle = '#fff'; x.fillRect(0, 0, i.width, i.height); x.globalCompositeOperation = 'destination-out'; x.drawImage(had, 0, 0); return i; })();
  if (by < 0) g.drawImage(had, 0, 0); g.globalCompositeOperation = by > 0 ? 'source-over' : 'destination-out'; g.drawImage(src, 0, 0); for (let q = r; q > 0.3; q -= Math.max(1, r / 4)) { const m = Math.min(64, Math.max(12, Math.ceil(q * 2))); for (let i = 0; i < m; i++) g.drawImage(src, Math.cos((i / m) * Math.PI * 2) * q, Math.sin((i / m) * Math.PI * 2) * q); } choose(c, 'new', p, b);
}
/** The smallest box around the selection, in page units. */
export function areaBox(a: Area): Rect | null { const p = a.box;
  const w = Math.min(1200, a.canvas.width), h = Math.max(1, Math.round((a.canvas.height * w) / a.canvas.width)), s = newCanvas(w, h), g = g2(s); g.drawImage(a.canvas, 0, 0, w, h); const d = g.getImageData(0, 0, w, h).data; let x0 = w, y0 = h, x1 = -1, y1 = -1; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 12) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  return x1 < 0 ? null : { x: p.x + (x0 / w) * p.w, y: p.y + (y0 / h) * p.h, w: ((x1 + 1 - x0) / w) * p.w, h: ((y1 + 1 - y0) / h) * p.h };
}

/* ---------- by colour and content ---------- */
const flats = new WeakMap<Page, Map<number, HTMLCanvasElement>>();
/** Told when a page's source has loaded, so small views draw again. */
export const onFlat = new Set<(p: Page) => void>();
/** The finished page as one picture. Out on the canvas, what lies in a box. */
export function flat(p: Page, max: number, b?: Rect): HTMLCanvasElement {
  if (b && p.loose) { const k = Math.min(fine(b), max / Math.max(b.w, b.h)), c = newCanvas(b.w * k, b.h * k), g = g2(c); g.scale(c.width / b.w, c.height / b.h); g.translate(-b.x, -b.y); drawPage(g, p, { fields: get().doc.fields, scale: k, ready: () => {} }, false); return c; }
  let m = flats.get(p); if (!m) flats.set(p, (m = new Map())); let c = m.get(max); if (!c) { const k = Math.min(fine(p), max / Math.max(p.w, p.h)); c = newCanvas(p.w * k, p.h * k); const g = g2(c); g.scale(c.width / p.w, c.height / p.h); drawPage(g, p, { fields: get().doc.fields, scale: k, ready: () => { flats.delete(p); onFlat.forEach((f) => f(p)); } }, false); m.set(max, c); } return c;
}
const fromBits = (bits: Uint8Array | Uint8ClampedArray, w: number, h: number, p: Rect) => { const s = newCanvas(w, h), g = g2(s), im = g.createImageData(w, h); for (let i = 0; i < w * h; i++) { im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = 255; im.data[i * 4 + 3] = bits[i]; } g.putImageData(im, 0, 0); const c = empty(p), o = g2(c); o.imageSmoothingQuality = 'high'; o.drawImage(s, 0, 0, c.width, c.height); return c; };
/** Selects pixels like the one at a point: those joined to it, or everywhere. */
export function wand(x: number, y: number, tolerance: number, joined: boolean, how = get().how) {
  const p = curPage(), R = roomOf(p), c = flat(p, 1800, R), w = c.width, h = c.height, d = g2(c).getImageData(0, 0, w, h).data, sx = Math.floor(((x - R.x) / R.w) * w), sy = Math.floor(((y - R.y) / R.h) * h); if (sx < 0 || sy < 0 || sx >= w || sy >= h) return; const i0 = (sy * w + sx) * 4, S = [d[i0], d[i0 + 1], d[i0 + 2], d[i0 + 3]], t = (tolerance * 1.8) ** 2 + 1, like = (q: number) => (d[q] - S[0]) ** 2 + (d[q + 1] - S[1]) ** 2 + (d[q + 2] - S[2]) ** 2 + (d[q + 3] - S[3]) ** 2 <= t, bits = new Uint8Array(w * h);
  if (!joined) { for (let i = 0; i < w * h; i++) if (like(i * 4)) bits[i] = 255; } else { const st = new Int32Array(w * h), seen = new Uint8Array(w * h); let n = 0; const push = (q: number) => { if (!seen[q]) { seen[q] = 1; st[n++] = q; } }; push(sy * w + sx); while (n) { const q = st[--n]; if (!like(q * 4)) continue; bits[q] = 255; const cx = q % w; if (cx) push(q - 1); if (cx + 1 < w) push(q + 1); if (q >= w) push(q - w); if (q + w < w * h) push(q + w); } }
  choose(fromBits(bits, w, h, R), how, p, R);
}
/** Mean over a square around each pixel. */
function box(a: Float32Array, w: number, h: number, r: number): Float32Array {
  const t = new Float32Array(a.length), o = new Float32Array(a.length); for (let y = 0; y < h; y++) { let s = 0, n = 0; for (let x = -r; x < w; x++) { if (x + r < w) { s += a[y * w + x + r]; n++; } if (x - r - 1 >= 0) { s -= a[y * w + x - r - 1]; n--; } if (x >= 0) t[y * w + x] = s / n; } }
  for (let x = 0; x < w; x++) { let s = 0, n = 0; for (let y = -r; y < h; y++) { if (y + r < h) { s += t[(y + r) * w + x]; n++; } if (y - r - 1 >= 0) { s -= t[(y - r - 1) * w + x]; n--; } if (y >= 0) o[y * w + x] = s / n; } } return o;
}
/** Finds a thing from marks on it and beside it, and lays its edge along that in the picture. Marks are in page units. */
export function things(marks: Mark[], how = get().how, p = curPage(), Q = roomOf(p)) {
  const c = flat(p, 1000, Q), w = c.width, h = c.height, k = Math.min(1, WIDE / w), sw = Math.max(1, Math.round(w * k)), sh = Math.max(1, Math.round(h * k)), s = newCanvas(sw, sh), g = g2(s); g.drawImage(c, 0, 0, sw, sh); const low = segment(g.getImageData(0, 0, sw, sh).data, sw, sh, marks.map((m) => ({ ...m, x: (m.x - Q.x) / Q.w, y: (m.y - Q.y) / Q.h })));
  const one = newCanvas(sw, sh), o = g2(one), im = o.createImageData(sw, sh); for (let i = 0; i < sw * sh; i++) im.data[i * 4 + 3] = low[i] > 1 ? low[i] : low[i] * 255; o.putImageData(im, 0, 0); const up = newCanvas(w, h), u = g2(up); u.imageSmoothingQuality = 'high'; u.drawImage(one, 0, 0, w, h);
  const px = g2(c).getImageData(0, 0, w, h).data, mk = u.getImageData(0, 0, w, h).data, N = w * h, I = new Float32Array(N), P = new Float32Array(N), IP = new Float32Array(N), II = new Float32Array(N); for (let i = 0; i < N; i++) { I[i] = (px[i * 4] * 0.3 + px[i * 4 + 1] * 0.59 + px[i * 4 + 2] * 0.11) / 255; P[i] = mk[i * 4 + 3] / 255; IP[i] = I[i] * P[i]; II[i] = I[i] * I[i]; }
  const r = Math.max(2, Math.round(1.6 / k)), mI = box(I, w, h, r), mP = box(P, w, h, r), mIP = box(IP, w, h, r), mII = box(II, w, h, r), A = new Float32Array(N), B = new Float32Array(N); for (let i = 0; i < N; i++) { A[i] = (mIP[i] - mI[i] * mP[i]) / (mII[i] - mI[i] * mI[i] + 1e-4); B[i] = mP[i] - A[i] * mI[i]; } const mA = box(A, w, h, r), mB = box(B, w, h, r), bits = new Uint8Array(N); for (let i = 0; i < N; i++) { const v = mA[i] * I[i] + mB[i]; bits[i] = Math.max(0, Math.min(255, (v - 0.35) * 850)); }
  choose(fromBits(bits, w, h, Q), how, p, Q);
}
/** Marks on what is near the middle of a box, and beside it along the edges. */
export function middle(b: Rect): Mark[] {
  const m: Mark[] = []; for (let i = 0; i <= 14; i++) { const t = i / 14; m.push({ x: b.x + b.w * t, y: b.y + b.h * 0.015, out: true }, { x: b.x + b.w * 0.015, y: b.y + b.h * t * 0.8, out: true }, { x: b.x + b.w * 0.985, y: b.y + b.h * t * 0.8, out: true }); }
  for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2, q = i % 2 ? 0.1 : 0.2; m.push({ x: b.x + b.w * (0.5 + Math.cos(a) * q), y: b.y + b.h * (0.55 + Math.sin(a) * q) }); } return m;
}
/** Guesses the main thing: what is near the middle of a box and unlike its edges. */
export function subject(r?: Rect) { const p = curPage(), b = r ?? (p.loose && p.nodes.length ? unionBox(p.nodes) : roomOf(p)); things(middle(b), 'new', p, p.loose ? b : undefined); }
/** Selects by brightness, softly: the lights, the darks, or what lies between two values from 0 to 1. */
export function tones(lo: number, hi: number, soft: number, how = get().how) {
  const p = curPage(), b = roomOf(p), c = flat(p, 1800, b), w = c.width, h = c.height, d = g2(c).getImageData(0, 0, w, h).data, bits = new Uint8ClampedArray(w * h); for (let i = 0; i < w * h; i++) { const q = i * 4, y = (d[q] * 0.3 + d[q + 1] * 0.59 + d[q + 2] * 0.11) / 255; bits[i] = 255 * Math.min(lo <= 0 ? 1 : (y - lo) / soft + 0.5, hi >= 1 ? 1 : (hi - y) / soft + 0.5, d[q + 3] / 255); } choose(fromBits(bits, w, h, b), how, p, b);
}
/** Selects everything near a colour, less so the further away it is. */
export function nearColour(hex: string, reach: number, how = get().how) {
  const p = curPage(), rm = roomOf(p), c = flat(p, 1800, rm), w = c.width, h = c.height, d = g2(c).getImageData(0, 0, w, h).data, bits = new Uint8ClampedArray(w * h), v = parseInt(hex.slice(1, 7), 16), R = v >> 16, G = (v >> 8) & 255, B = v & 255, t = Math.max(1, reach * 2.2); for (let i = 0; i < w * h; i++) { const q = i * 4; bits[i] = 255 * Math.min(1, 1.5 - Math.hypot(d[q] - R, d[q + 1] - G, d[q + 2] - B) / t) * (d[q + 3] / 255); } choose(fromBits(bits, w, h, rm), how, p, rm);
}
