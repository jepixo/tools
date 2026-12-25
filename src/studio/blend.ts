import { assets, newCanvas } from './assets';
import { areaOf } from './area';
import { areaOn, put, toBits, type Target } from './brush';
import { find, moveBy, unionBox, type Node, type Page } from './model';
import { drawPage } from './render';
import { curPage, endGesture, get, selected } from './store';
import { toast } from '../ui';

/** Draws nodes of a page into the pixels of one layer, so that both lie on each other. */
function onto(n: Node, p: Page, nodes: Node[], bg: string | null, W: number, H: number): HTMLCanvasElement {
  const b = unionBox([n]), k = Math.min(2400 / Math.max(b.w, b.h), Math.max(W, H) / Math.max(n.w, n.h)), s = newCanvas(b.w * k, b.h * k), g = s.getContext('2d')!; g.scale(s.width / b.w, s.height / b.h); drawPage(g, { ...p, id: `${p.id}:part`, loose: undefined, w: b.w, h: b.h, bg, src: undefined, nodes: nodes.map((q) => moveBy(q, -b.x, -b.y)) }, { fields: get().doc.fields, scale: k, ready: () => {} });
  const c = newCanvas(W, H), o = c.getContext('2d')!; o.imageSmoothingQuality = 'high'; o.setTransform(toBits(n, W, H)); o.drawImage(s, b.x, b.y, b.w, b.h); return c;
}
/** What lies behind a layer, in the layer's own pixels. */
export function behind(n: Node, W: number, H: number, p = curPage()): HTMLCanvasElement {
  let below: Node[] = []; const look = (l: Node[]): boolean => { for (const q of l) { if (q.id === n.id) return true; if (q.type === 'group') { const all = below; below = []; if (look(q.kids)) { below = [...all, ...below]; return true; } below = [...all, q]; } else below.push(q); } return false; }; look(p.nodes); return onto(n, p, below, p.bg, W, H);
}
/** Every layer together, without the paper beneath them. */
export const everything = (n: Node, W: number, H: number, p = curPage()) => onto(n, p, p.nodes, null, W, H);

const bits = (c: HTMLCanvasElement, w: number, h: number, soft = 0) => { const s = document.createElement('canvas'); s.width = w; s.height = h; const g = s.getContext('2d', { willReadFrequently: true })!; g.imageSmoothingQuality = 'high'; if (soft) g.filter = `blur(${soft}px)`; g.drawImage(c, 0, 0, w, h); return g.getImageData(0, 0, w, h).data; };
export type How = 'both' | 'edge' | 'tone';
/** A layer that flows into what is behind it: its colours lean towards the ones there and its edge runs out. Worked out piece by piece. */
export class Melt {
  readonly out: HTMLCanvasElement; private g: CanvasRenderingContext2D; private w: number; private h: number; private near: Uint8ClampedArray; private far: Uint8ClampedArray; private seen = new Set<number>();
  constructor(private src: HTMLCanvasElement, back: HTMLCanvasElement, r: number, private how: How) { const W = src.width, H = src.height, k = Math.min(1, 900 / Math.max(W, H), Math.max(0.02, 12 / r)); this.w = Math.max(2, Math.round(W * k)); this.h = Math.max(2, Math.round(H * k)); const q = Math.max(1, r * k * 0.5); this.near = bits(src, this.w, this.h, q); this.far = bits(back, this.w, this.h, q); this.out = newCanvas(W, H); this.g = this.out.getContext('2d')!; }
  /** Makes sure this part is ready. */
  need(x: number, y: number, w: number, h: number) { const T = 256, a = Math.floor(x / T), b = Math.floor(y / T); for (let j = b; j * T < y + h; j++) for (let i = a; i * T < x + w; i++) { const id = j * 4096 + i; if (this.seen.has(id)) continue; this.seen.add(id); this.tile(i * T, j * T, Math.min(T, this.src.width - i * T), Math.min(T, this.src.height - j * T)); } }
  whole() { this.need(0, 0, this.src.width, this.src.height); return this.out; }
  private tile(x0: number, y0: number, w: number, h: number) {
    if (w < 1 || h < 1) return; const s = document.createElement('canvas'); s.width = w; s.height = h; const g = s.getContext('2d', { willReadFrequently: true })!; g.drawImage(this.src, -x0, -y0); const im = g.getImageData(0, 0, w, h), d = im.data, N = this.near, F = this.far, cw = this.w, ch = this.h, sx = cw / this.src.width, sy = ch / this.src.height, edge = this.how !== 'tone', tone = this.how !== 'edge', n = [0, 0, 0, 0], f = [0, 0, 0, 0];
    for (let y = 0; y < h; y++) { const v = Math.min(ch - 1.001, Math.max(0, (y0 + y + 0.5) * sy - 0.5)), b = Math.floor(v), t = v - b; for (let x = 0; x < w; x++) { const i = (y * w + x) * 4; if (!d[i + 3]) continue; const u = Math.min(cw - 1.001, Math.max(0, (x0 + x + 0.5) * sx - 0.5)), a = Math.floor(u), q = u - a, o = (b * cw + a) * 4, k0 = (1 - q) * (1 - t), k1 = q * (1 - t), k2 = (1 - q) * t, k3 = q * t, down = cw * 4;
      for (const [l, r] of [[N, n], [F, f]] as const) { const a0 = l[o + 3] * k0, a1 = l[o + 7] * k1, a2 = l[o + down + 3] * k2, a3 = l[o + down + 7] * k3, A = a0 + a1 + a2 + a3; r[3] = A / 255; for (let c = 0; c < 3; c++) r[c] = A ? (l[o + c] * a0 + l[o + 4 + c] * a1 + l[o + down + c] * a2 + l[o + down + 4 + c] * a3) / A : 0; }
      if (tone) for (let c = 0; c < 3; c++) d[i + c] += (f[c] - n[c]) * f[3]; if (edge) { const e = Math.min(1, Math.max(0, (n[3] - 0.5) * 2.1)); d[i + 3] *= e * e * (3 - 2 * e); } } }
    g.putImageData(im, 0, 0); this.g.drawImage(s, x0, y0);
  }
}

/* ---------- for a whole layer, or the selected part of it ---------- */
function onLayers(what: (t: Target, area: HTMLCanvasElement | null) => HTMLCanvasElement | string) {
  const l = selected().filter((n) => n.type === 'image' && n.asset && !n.locked); if (!l.length) { toast('Select a picture. Other layers can be turned into pixels first.'); return; } const key = `melt${performance.now()}`; let said = '';
  for (const n of l) { const c = n.type === 'image' ? assets.get(n.asset)?.canvas : undefined; if (!c) continue; const t: Target = { node: find(curPage().nodes, n.id) ?? n, canvas: c, mask: false }, area = areaOf(curPage()) ? areaOn(n, c.width, c.height) : null, o = what(t, area); if (typeof o === 'string') { said = o; continue; } put(t, area ? inside(c, o, area) : o, key); }
  endGesture(); if (said) toast(said);
}
/** The new pixels where the area is, the old ones elsewhere. */
function inside(old: HTMLCanvasElement, now: HTMLCanvasElement, area: HTMLCanvasElement) { const o = newCanvas(old.width, old.height), g = o.getContext('2d')!, m = newCanvas(old.width, old.height), q = m.getContext('2d')!; g.drawImage(old, 0, 0); g.globalCompositeOperation = 'destination-out'; g.drawImage(area, 0, 0); q.drawImage(now, 0, 0); q.globalCompositeOperation = 'destination-in'; q.drawImage(area, 0, 0); g.globalCompositeOperation = 'lighter'; g.drawImage(m, 0, 0); return o; }
/** Lets the edge run out, `k` as a part of the layer's shorter side. */
export const softEdge = (k = 0.12) => onLayers((t) => new Melt(t.canvas, newCanvas(4, 4), Math.max(3, Math.min(t.canvas.width, t.canvas.height) * k), 'edge').whole());
/** Gives a layer the light and the colours of what is behind it. */
export const matchBehind = (much = 0.75) => onLayers((t, area) => {
  const { width: W, height: H } = t.canvas, k = Math.min(1, 256 / Math.max(W, H)), w = Math.max(1, Math.round(W * k)), h = Math.max(1, Math.round(H * k)), S = bits(t.canvas, w, h), B = bits(behind(t.node, W, H), w, h), M = area && bits(area, w, h); const tell = (d: Uint8ClampedArray) => { const s = [0, 0, 0], q = [0, 0, 0]; let n = 0; for (let i = 0; i < d.length; i += 4) { const a = (d[i + 3] / 255) * (M ? M[i + 3] / 255 : 1); if (!a) continue; const r = d[i], g = d[i + 1], b = d[i + 2], y = 0.299 * r + 0.587 * g + 0.114 * b, v = [y, b - y, r - y]; n += a; for (let c = 0; c < 3; c++) { s[c] += v[c] * a; q[c] += v[c] * v[c] * a; } } return n < 4 ? null : { m: s.map((v) => v / n), d: q.map((v, c) => Math.sqrt(Math.max(0, v / n - (s[c] / n) ** 2))) }; }, a = tell(S), b = tell(B); if (!a) return 'There is nothing to blend there.'; if (!b) return 'There is nothing behind this layer.';
  const o = newCanvas(W, H), g = o.getContext('2d')!; g.drawImage(t.canvas, 0, 0); const im = g.getImageData(0, 0, W, H), d = im.data, z = [0, 1, 2].map((c) => 1 + (Math.min(1.8, Math.max(0.5, (b.d[c] + 4) / (a.d[c] + 4))) - 1) * much), mid = [0, 1, 2].map((c) => a.m[c] + (b.m[c] - a.m[c]) * much);
  for (let i = 0; i < d.length; i += 4) { if (!d[i + 3]) continue; const y0 = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2], y = (y0 - a.m[0]) * z[0] + mid[0], u = (d[i + 2] - y0 - a.m[1]) * z[1] + mid[1], v = (d[i] - y0 - a.m[2]) * z[2] + mid[2]; d[i] = y + v; d[i + 1] = y - (0.299 * v + 0.114 * u) / 0.587; d[i + 2] = y + u; } g.putImageData(im, 0, 0); return o;
});
/** Shifts the colours so that they agree with what is behind along the whole edge, and fades that shift towards the middle. */
export const seamless = () => onLayers((t, area) => {
  const { width: W, height: H } = t.canvas, z = Math.min(1, 200 / Math.max(W, H)), w = Math.max(4, Math.round(W * z)), h = Math.max(4, Math.round(H * z)), S = bits(t.canvas, w, h), E = bits(t.canvas, w, h, 4), B = bits(behind(t.node, W, H), w, h, 4), M = area && bits(area, w, h), on = (x: number, y: number) => x >= 0 && y >= 0 && x < w && y < h && S[(y * w + x) * 4 + 3] > 127 && (!M || M[(y * w + x) * 4 + 3] > 127); const D = new Float32Array(w * h * 3), kind = new Uint8Array(w * h), mean = [0, 0, 0]; let rim = 0, all = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { if (!on(x, y)) continue; all++; const i = y * w + x; kind[i] = 1; if (on(x - 1, y) && on(x + 1, y) && on(x, y - 1) && on(x, y + 1)) continue; if (B[i * 4 + 3] < 64) continue; kind[i] = 2; rim++; for (let c = 0; c < 3; c++) { D[i * 3 + c] = B[i * 4 + c] - E[i * 4 + c]; mean[c] += D[i * 3 + c]; } } if (!all) return 'There is nothing to blend there.'; if (!rim) return 'There is nothing behind its edge.';
  for (let i = 0; i < w * h; i++) if (kind[i] !== 2) for (let c = 0; c < 3; c++) D[i * 3 + c] = mean[c] / rim; for (let q = 0; q < 420; q++) for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (kind[i] !== 1) continue; for (let c = 0; c < 3; c++) { let s = 0, n = 0; if (x && kind[i - 1]) { s += D[(i - 1) * 3 + c]; n++; } if (x < w - 1 && kind[i + 1]) { s += D[(i + 1) * 3 + c]; n++; } if (y && kind[i - w]) { s += D[(i - w) * 3 + c]; n++; } if (y < h - 1 && kind[i + w]) { s += D[(i + w) * 3 + c]; n++; } if (n) D[i * 3 + c] += 1.85 * (s / n - D[i * 3 + c]); } }
  // Pixels just outside take the shift of their neighbours, so that the smooth enlargement does not bleed.
  for (let q = 0; q < 2; q++) for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (kind[i]) continue; const n = [x && i - 1, x < w - 1 && i + 1, y && i - w, y < h - 1 && i + w].filter((j): j is number => !!j && kind[j] > 0); if (n.length) { for (let c = 0; c < 3; c++) D[i * 3 + c] = n.reduce((s, j) => s + D[j * 3 + c], 0) / n.length; kind[i] = 3; } }
  const o = newCanvas(W, H), g = o.getContext('2d')!; g.drawImage(t.canvas, 0, 0); const im = g.getImageData(0, 0, W, H), d = im.data; for (let y = 0; y < H; y++) { const v = Math.min(h - 1.001, Math.max(0, ((y + 0.5) / H) * h - 0.5)), b = Math.floor(v), q = v - b; for (let x = 0; x < W; x++) { const i = (y * W + x) * 4; if (!d[i + 3]) continue; const u = Math.min(w - 1.001, Math.max(0, ((x + 0.5) / W) * w - 0.5)), a = Math.floor(u), s = u - a, j = (b * w + a) * 3; for (let c = 0; c < 3; c++) d[i + c] += (D[j + c] * (1 - s) + D[j + 3 + c] * s) * (1 - q) + (D[j + w * 3 + c] * (1 - s) + D[j + w * 3 + 3 + c] * s) * q; } } g.putImageData(im, 0, 0); if (area) return o; return new Melt(o, newCanvas(4, 4), Math.max(2, Math.min(W, H) * 0.015), 'edge').whole();
});
