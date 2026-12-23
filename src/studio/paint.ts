import { T } from './strings';
import { addCanvas, assets, cloneCanvas, ctx2d, newCanvas } from './assets';
import { make, mapNodes, spin, type ImageNode, type Page } from './model';
import { curPage, edit, fresh, get, setNodes } from './store';
import { parseColor } from '../ui/ColorPicker';

/** The selected picture, or a new transparent layer covering the page when there is none. */
export function paintTarget(): { node: ImageNode; isNew: boolean } {
  const { sel } = get(), p: Page = curPage(); const hit = p.nodes.find((n) => n.id === sel[0]) ; let found: ImageNode | undefined = hit?.type === 'image' && !hit.locked ? hit : undefined; if (!found && sel.length === 1) mapNodes(p.nodes, (n) => { if (n.id === sel[0] && n.type === 'image') found = n; return n; });
  if (found) return { node: found, isNew: false }; const k = Math.min(3, 4000 / Math.max(p.w, p.h), Math.max(1, 1400 / Math.max(p.w, p.h))); const a = addCanvas(newCanvas(p.w * k, p.h * k), T.paintLayer); fresh.add(a.id); return { node: make.image({ x: 0, y: 0, w: p.w, h: p.h }, a.id, { name: T.paintLayer }), isNew: true };
}
export function toPixel(n: ImageNode, x: number, y: number): [number, number] {
  const c = assets.get(n.asset)!.canvas!; const [a, b] = n.rot ? spin(x, y, n.x + n.w / 2, n.y + n.h / 2, -n.rot) : [x, y]; let u = (a - n.x) / n.w, v = (b - n.y) / n.h; if (n.flipX) u = 1 - u; if (n.flipY) v = 1 - v; const k = n.crop ?? { x: 0, y: 0, w: 1, h: 1 }; return [(k.x + u * k.w) * c.width, (k.y + v * k.h) * c.height];
}
export function commitPixels(t: { node: ImageNode; isNew: boolean }, canvas: HTMLCanvasElement) {
  const a = addCanvas(canvas, t.node.name); const id = get().page; const next = { ...t.node, asset: a.id }; edit((d) => setNodes(d, id, (ns) => (t.isNew ? [...ns, next] : mapNodes(ns, (n) => (n.id === t.node.id ? { ...(n as ImageNode), asset: a.id } : n)))), '', { sel: [next.id] }); fresh.delete(t.node.asset);
}
/** A soft round tip stamped along the stroke. */
export class Stroke {
  work: HTMLCanvasElement; private last: [number, number] | null = null; private tip: HTMLCanvasElement; private r: number; private src: HTMLCanvasElement; private layer: HTMLCanvasElement;
  constructor(public t: { node: ImageNode; isNew: boolean }, private kind: 'brush' | 'eraser' | 'blur') {
    const { brush, color } = get(), c = assets.get(t.node.asset)!.canvas!; this.src = c; this.work = cloneCanvas(c); this.layer = newCanvas(c.width, c.height); this.r = Math.max(0.5, (brush.size / 2) * ((c.width * (t.node.crop?.w ?? 1)) / t.node.w)); const d = Math.ceil(this.r * 2) + 2; this.tip = newCanvas(d, d); const x = ctx2d(this.tip), k = parseColor(kind === 'brush' ? color : '#000000'); const g = x.createRadialGradient(d / 2, d / 2, 0, d / 2, d / 2, this.r); const f = `${k.r},${k.g},${k.b}`; g.addColorStop(0, `rgba(${f},1)`); g.addColorStop(Math.min(0.99, brush.hard), `rgba(${f},1)`); g.addColorStop(1, `rgba(${f},0)`); x.fillStyle = g; x.fillRect(0, 0, d, d);
    if (kind === 'blur') { const b = newCanvas(c.width, c.height), bx = ctx2d(b); bx.filter = `blur(${Math.max(2, this.r / 4)}px)`; bx.drawImage(c, 0, 0); this.src = b; }
  }
  move(x: number, y: number, pressure = 1) {
    const [px, py] = toPixel(this.t.node, x, y), l = ctx2d(this.layer), step = Math.max(1, this.r * 0.2), from = this.last ?? [px, py], n = Math.max(1, Math.ceil(Math.hypot(px - from[0], py - from[1]) / step)), s = this.tip.width * (0.35 + 0.65 * pressure);
    for (let i = this.last ? 1 : 0; i <= n; i++) l.drawImage(this.tip, from[0] + ((px - from[0]) * i) / n - s / 2, from[1] + ((py - from[1]) * i) / n - s / 2, s, s); this.last = [px, py];
    const { brush, color } = get(), w = ctx2d(this.work); w.globalCompositeOperation = 'copy'; w.globalAlpha = 1; w.drawImage(assets.get(this.t.node.asset)!.canvas!, 0, 0); w.globalAlpha = brush.flow * (this.kind === 'brush' ? parseColor(color).a : 1);
    if (this.kind === 'eraser') { w.globalCompositeOperation = 'destination-out'; w.drawImage(this.layer, 0, 0); } else if (this.kind === 'brush') { w.globalCompositeOperation = 'source-over'; w.drawImage(this.layer, 0, 0); }
    else { const m = newCanvas(this.work.width, this.work.height), mx = ctx2d(m); mx.drawImage(this.layer, 0, 0); mx.globalCompositeOperation = 'source-in'; mx.drawImage(this.src, 0, 0); w.globalCompositeOperation = 'source-atop'; w.drawImage(m, 0, 0); }
    w.globalCompositeOperation = 'source-over'; w.globalAlpha = 1;
  }
  end() { commitPixels(this.t, this.work); }
}
/** Bucket fill, or with a null colour the magic wand's erase. */
export function flood(x: number, y: number, color: string | null) {
  const t = paintTarget(), c = cloneCanvas(assets.get(t.node.asset)!.canvas!), [fx, fy] = toPixel(t.node, x, y), w = c.width, h = c.height, sx = Math.floor(fx), sy = Math.floor(fy); if (sx < 0 || sy < 0 || sx >= w || sy >= h) return false;
  const g = ctx2d(c), im = g.getImageData(0, 0, w, h), d = im.data, i0 = (sy * w + sx) * 4, S = [d[i0], d[i0 + 1], d[i0 + 2], d[i0 + 3]], k = color ? parseColor(color) : { r: 0, g: 0, b: 0, a: 0 }, F = [k.r, k.g, k.b, k.a * 255], tol = (get().brush.tolerance * 2) ** 2, seen = new Uint8Array(w * h), st = new Int32Array(w * h); let sp = 0; st[sp++] = sy * w + sx; seen[st[0]] = 1;
  while (sp) { const p = st[--sp], q = p * 4; if ((d[q] - S[0]) ** 2 + (d[q + 1] - S[1]) ** 2 + (d[q + 2] - S[2]) ** 2 + (d[q + 3] - S[3]) ** 2 > tol) continue; d[q] = F[0]; d[q + 1] = F[1]; d[q + 2] = F[2]; d[q + 3] = F[3]; const px = p % w; if (px && !seen[p - 1]) { seen[p - 1] = 1; st[sp++] = p - 1; } if (px + 1 < w && !seen[p + 1]) { seen[p + 1] = 1; st[sp++] = p + 1; } if (p >= w && !seen[p - w]) { seen[p - w] = 1; st[sp++] = p - w; } if (p + w < w * h && !seen[p + w]) { seen[p + w] = 1; st[sp++] = p + w; } }
  g.putImageData(im, 0, 0); commitPixels(t, c); return true;
}
export const KERNELS = { sharpen: [0, -1, 0, -1, 5, -1, 0, -1, 0], emboss: [-2, -1, 0, -1, 1, 1, 0, 1, 2], edges: [-1, -1, -1, -1, 8, -1, -1, -1, -1], soften: [1 / 9, 1 / 9, 1 / 9, 1 / 9, 1 / 9, 1 / 9, 1 / 9, 1 / 9, 1 / 9] };
export type Effect = keyof typeof KERNELS | 'vignette' | 'levels';
export function effect(n: ImageNode, kind: Effect) {
  const c = cloneCanvas(assets.get(n.asset)!.canvas!), g = ctx2d(c), w = c.width, h = c.height;
  if (kind === 'vignette') { const v = g.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.35, w / 2, h / 2, Math.hypot(w, h) / 2); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.6)'); g.globalCompositeOperation = 'source-atop'; g.fillStyle = v; g.fillRect(0, 0, w, h); }
  else if (kind === 'levels') { const im = g.getImageData(0, 0, w, h), d = im.data; for (let k = 0; k < 3; k++) { const H = new Uint32Array(256); let total = 0; for (let i = k; i < d.length; i += 4) if (d[i - k + 3]) { H[d[i]]++; total++; } let lo = 0, hi = 255, a = 0; while (lo < 255 && (a += H[lo]) < total * 0.005) lo++; a = 0; while (hi > lo + 1 && (a += H[hi]) < total * 0.005) hi--; const s = 255 / Math.max(1, hi - lo); for (let i = k; i < d.length; i += 4) d[i] = (d[i] - lo) * s; } g.putImageData(im, 0, 0); }
  else { const K = KERNELS[kind], a = g.getImageData(0, 0, w, h), b = g.createImageData(w, h), s = a.data, o = b.data; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let R = 0, G = 0, B = 0; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const q = (Math.min(h - 1, Math.max(0, y + j)) * w + Math.min(w - 1, Math.max(0, x + i))) * 4, m = K[(j + 1) * 3 + i + 1]; R += s[q] * m; G += s[q + 1] * m; B += s[q + 2] * m; } const q = (y * w + x) * 4; o[q] = R; o[q + 1] = G; o[q + 2] = B; o[q + 3] = s[q + 3]; } g.putImageData(b, 0, 0); }
  commitPixels({ node: n, isNew: false }, c);
}
