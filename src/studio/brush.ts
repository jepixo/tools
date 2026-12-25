import { addCanvas, assets, newCanvas } from './assets';
import { areaOf, choose, fine, inView, roomOf } from './area';
import { maskRect, ready } from './fx';
import { find, mapNodes, spin, type ImageNode, type Node, type Page } from './model';
import { KERNELS } from './paint';
import { curPage, edit, fresh, get, patch, set, setNodes, type Brush } from './store';
import { mirrors } from './guide';
import { TIPS, TIP_MOST, TUMBLES, dice, makeTip, paperOf } from './tips';
import { make } from './model';
import { parseColor } from '../ui/ColorPicker';
import { Melt, behind, everything } from './blend';

export type Kind = 'brush' | 'eraser' | 'blur' | 'sharpen' | 'smudge' | 'mixer' | 'melt' | 'dodge' | 'burn' | 'sponge' | 'clone' | 'heal';
export const KINDS: Kind[] = ['brush', 'eraser', 'blur', 'sharpen', 'smudge', 'mixer', 'melt', 'dodge', 'burn', 'sponge', 'clone', 'heal'];
export const isPaint = (t: string): t is Kind => (KINDS as string[]).includes(t);

/** From page units to pixels of a bitmap that lies on a layer. */
export function toBits(n: Node, w: number, h: number): DOMMatrix {
  const r = maskRect(n), f = (x: number, y: number) => { let [a, b] = n.rot ? spin(x, y, n.x + n.w / 2, n.y + n.h / 2, -n.rot) : [x, y]; a -= n.x; b -= n.y; if (n.type === 'image') { if (n.flipX) a = n.w - a; if (n.flipY) b = n.h - b; } return [((a - r.x) / r.w) * w, ((b - r.y) / r.h) * h]; };
  const o = f(0, 0), u = f(1, 0), v = f(0, 1); return new DOMMatrix([u[0] - o[0], u[1] - o[1], v[0] - o[0], v[1] - o[1], o[0], o[1]]);
}
/** The selection, laid over a layer's own pixels. */
export function areaOn(n: Node, w: number, h: number, p: Page = curPage()): HTMLCanvasElement | null { const a = areaOf(p); if (!a) return null; const c = newCanvas(w, h), g = c.getContext('2d')!; g.setTransform(toBits(n, w, h)); g.imageSmoothingQuality = 'high'; g.drawImage(a.canvas, a.box.x, a.box.y, a.box.w, a.box.h); return c; }

export interface Target { node: Node; canvas: HTMLCanvasElement; mask: boolean; /** Takes the pixels instead of the layer. */ keep?: (c: HTMLCanvasElement) => void }
/** What a stroke lands on: the mask that is open, the selected picture, or for the brush a new empty layer. */
export function target(kind: Kind, key: string): Target | string {
  const p = curPage(), { sel, mask } = get(); if (get().quick) { if (kind !== 'brush' && kind !== 'eraser') return 'An area takes the brush and the eraser.'; const now = areaOf(p), b = roomOf(p), k = Math.min(1, 1600 / Math.max(b.w, b.h), fine(b)), same = now && now.box.w === b.w && now.box.h === b.h; const c = same ? now.canvas : newCanvas(b.w * k, b.h * k); if (now && !same) { const g = c.getContext('2d')!; g.scale(c.width / b.w, c.height / b.h); g.drawImage(now.canvas, now.box.x - b.x, now.box.y - b.y, now.box.w, now.box.h); } return { node: make.image(b, ''), canvas: c, mask: true, keep: (o) => { choose(o, 'new', p, b); set({}); } }; } const m = mask ? find(p.nodes, mask) : undefined; if (m?.mask && sel.includes(m.id)) { const c = assets.get(m.mask.asset)?.canvas; if (!c) return 'The mask is missing.'; return kind === 'brush' || kind === 'eraser' ? { node: m, canvas: c, mask: true } : 'A mask takes the brush and the eraser.'; }
  const n = sel.length === 1 ? find(p.nodes, sel[0]) : undefined; if (n?.type === 'image' && !n.locked) { const c = assets.get(n.asset)?.canvas; return c ? { node: n, canvas: c, mask: false } : 'This picture frame is still empty.'; }
  if (n?.locked) return 'This layer is locked.'; if (kind !== 'brush' && kind !== 'mixer' && !(kind === 'smudge' && get().brush.every)) return n ? 'This tool works on pictures. Turn the layer into pixels first.' : 'Select a picture first.';
  return blankLayer(key);
}
export const layerPixels = (p: { w: number; h: number }) => Math.min(3, 4000 / Math.max(p.w, p.h), Math.max(1, 1400 / Math.max(p.w, p.h)));
export function blankLayer(key = '', name = 'Paint'): Target {
  const p = curPage(), r = p.loose ? inView() : { x: 0, y: 0, w: p.w, h: p.h }, k = layerPixels({ ...p, w: r.w, h: r.h }), a = addCanvas(newCanvas(r.w * k, r.h * k), name); fresh.add(a.id); const node = make.image(r, a.id, { name }), at = get().sel.length === 1 ? p.nodes.findIndex((n) => n.id === get().sel[0]) + 1 : 0; edit((d) => setNodes(d, p.id, (l) => (at > 0 ? [...l.slice(0, at), node, ...l.slice(at)] : [...l, node])), key, { sel: [node.id] }); return { node, canvas: a.canvas!, mask: false };
}
/** Puts changed pixels in the place of the old ones. */
export function put(t: Target, canvas: HTMLCanvasElement, key = '') {
  const a = addCanvas(canvas, t.node.name); fresh.add(a.id); edit((d) => setNodes(d, get().page, (l) => mapNodes(l, (n) => (n.id !== t.node.id ? n : t.mask ? ({ ...n, mask: { ...n.mask!, asset: a.id } } as Node) : ({ ...(n as ImageNode), asset: a.id })))), key); fresh.delete(a.id); if (t.node.type === 'image') fresh.delete(t.node.asset);
}

/** The mask that is being painted right now, for whoever shows it. */
export const livePaint: { now: HTMLCanvasElement | null } = { now: null };
/** Where the clone brush copies from, in page units, and how far that is from the brush. */
export const source: { at: { x: number; y: number } | null; by: { x: number; y: number } | null } = { at: null, by: null };
export interface XY { x: number; y: number; pressure: number; /** Which way the pen leans or is turned, in radians. */ lean?: number; /** How flat it is held, 0 to 1. */ tilt?: number }
const FEEL = 'jpxo_pen_feel';
/** How hard one has to press: below 1 a light hand is enough. */
export const pen = { feel: 1, set(v: number) { this.feel = v; try { localStorage.setItem(FEEL, String(v)); } catch { /* only for now */ } } }; try { pen.feel = Math.min(3, Math.max(0.3, Number(localStorage.getItem(FEEL)) || 1)); } catch { /* as it is */ }
const mixing = (t: { r: number; g: number; b: number }) => [t.r, t.g, t.b] as [number, number, number];
/** Moves a colour round the wheel and up or down, all from -1 to 1. */
function vary([r, g, b]: number[], h: number, s: number, l: number): [number, number, number] {
  const R = r / 255, G = g / 255, B = b / 255, x = Math.max(R, G, B), n = Math.min(R, G, B), d = x - n; let H = d ? (x === R ? ((G - B) / d) % 6 : x === G ? (B - R) / d + 2 : (R - G) / d + 4) : 0; let L = (x + n) / 2, S = d ? d / (1 - Math.abs(2 * L - 1)) : 0; H = (((H / 6 + h) % 1) + 1) % 1; S = Math.min(1, Math.max(0, S + s)); L = Math.min(1, Math.max(0, L + l)); const c = (1 - Math.abs(2 * L - 1)) * S, f = (k: number) => { const q = (((k / 6 + H) % 1) + 1) % 1; return (L - c / 2 + c * Math.min(1, Math.max(0, Math.abs(q * 6 - 3) - 1))) * 255; }; return [f(0), f(4), f(2)];
}
export interface Own { brush: Brush; color: string; color2?: string; ways?: DOMMatrix[]; /** The same number gives the same stroke again. */ seed?: number }
/** The paint that stayed in a mixing brush that is not cleaned. */
let dirt: HTMLCanvasElement | null = null;
export class Painter {
  private back?: CanvasRenderingContext2D; private pool?: CanvasRenderingContext2D; private melt?: Melt; private mixes = false;
  readonly work: HTMLCanvasElement; readonly points: XY[] = []; /** The way the brush took, once the hand was steadied. */ readonly way: XY[] = [];
  private g: CanvasRenderingContext2D; private layer: CanvasRenderingContext2D; private mix: CanvasRenderingContext2D; private r: number; private m: DOMMatrix; private sel: HTMLCanvasElement | null; private from: HTMLCanvasElement; private smear?: CanvasRenderingContext2D; private lum = 1; private b: Brush; private all = [1e9, 1e9, -1e9, -1e9]; private box = [1e9, 1e9, -1e9, -1e9];
  private white: HTMLCanvasElement; private stamps: HTMLCanvasElement[]; private hues: [number, number, number][]; private heart?: CanvasRenderingContext2D; private trail: number[] = []; private tilt = 0; private tints = new Map<number, HTMLCanvasElement>(); private paint: [number, number, number]; private paint2: [number, number, number]; private load: [number, number, number]; private alpha: number; private ways: DOMMatrix[]; private low?: { d: Uint8ClampedArray; w: number; h: number; k: number };
  private last: { x: number; y: number; p: number; lean: number } | null = null; private left = 0; private gone = 0; private total = 0; private marks = 0; private roll = dice(1); private seed = (performance.now() * 7) | 0; private pace = 0; private soft: XY | null = null; private spot: { x: number; y: number } | null = null; private slow = 0;
  constructor(readonly t: Target, private kind: Kind, start: { x: number; y: number }, private key: string, own?: Own) {
    const src = t.canvas, W = src.width, H = src.height, c1 = parseColor(own?.color ?? get().color), c2 = parseColor(own?.color2 ?? get().color2); this.b = own?.brush ?? get().brush; const b = this.b; this.work = newCanvas(W, H); this.g = this.work.getContext('2d')!; this.g.drawImage(src, 0, 0); this.layer = newCanvas(W, H).getContext('2d')!; this.mix = newCanvas(W, H).getContext('2d')!; this.m = toBits(t.node, W, H); this.r = Math.max(0.5, (b.size / 2) * Math.sqrt(Math.abs(this.m.a * this.m.d - this.m.b * this.m.c))); this.sel = own ? null : areaOn(t.node, W, H); if (own?.seed) this.seed = own.seed;
    if (t.mask) this.lum = kind === 'eraser' ? 0 : (c1.r * 0.3 + c1.g * 0.59 + c1.b * 0.11) / 255; this.paint = mixing(c1); this.paint2 = mixing(c2); this.load = [...this.paint]; this.alpha = c1.a; this.white = makeTip(b.tip ?? 'round', Math.min(TIP_MOST, this.r), b.hard); this.stamps = b.next ? [this.white, makeTip(b.next, Math.min(TIP_MOST, this.r), b.hard)] : [this.white]; this.hues = (b.colors ?? []).map((c) => mixing(parseColor(c))); if (b.halo && kind === 'brush' && !t.mask) this.heart = newCanvas(W, H).getContext('2d')!; this.from = src; this.roll = dice(this.seed);
    const back = this.m.inverse(); this.ways = kind === 'smudge' || kind === 'mixer' || kind === 'clone' ? [new DOMMatrix()] : (own?.ways ?? (own ? [new DOMMatrix()] : mirrors(curPage().mirror))).map((w) => this.m.multiply(w).multiply(back));
    if (b.wet && kind === 'brush' && !t.mask) { const k = Math.min(1, 640 / Math.max(W, H)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(W * k)); c.height = Math.max(1, Math.round(H * k)); const g = c.getContext('2d', { willReadFrequently: true })!; g.drawImage(src, 0, 0, c.width, c.height); this.low = { d: g.getImageData(0, 0, c.width, c.height).data, w: c.width, h: c.height, k }; }
    const other = (f: (g: CanvasRenderingContext2D) => void) => { const c = newCanvas(W, H), g = c.getContext('2d')!; f(g); this.from = c; }, css = (f: string) => other((g) => { g.filter = f; g.drawImage(src, 0, 0); });
    if (kind === 'blur') css(`blur(${Math.max(1.5, this.r / 5)}px)`); if (kind === 'dodge') css('brightness(1.45)'); if (kind === 'burn') css('brightness(.6)'); if (kind === 'sponge') css(b.saturate === false ? 'saturate(0)' : 'saturate(2.2)');
    this.mixes = kind === 'mixer' || (kind === 'smudge' && !!b.every); if (this.mixes && b.every && !own) this.back = everything(t.node, W, H).getContext('2d')!; if (kind === 'melt' && !own) { this.melt = new Melt(src, behind(t.node, W, H), Math.max(3, this.r), b.melt ?? 'both'); this.from = this.melt.out; }
    if (kind === 'sharpen') other((g) => { sharp(src, g); });
    if (kind === 'clone') { if (source.at) { source.by = { x: source.at.x - start.x, y: source.at.y - start.y }; source.at = null; } const by = source.by ?? { x: 0, y: 0 }, a = this.m.transformPoint({ x: 0, y: 0 }), z = this.m.transformPoint(by); other((g) => g.drawImage(src, a.x - z.x, a.y - z.y)); }
  }
  move(points: XY[]) { for (const p of points) { this.points.push(p); this.lay(p); } this.show(); }
  /** One more mark on the spot, for a brush that keeps spraying. */
  again() { const l = this.last; if (!l) return; this.mark(l.x, l.y, l.p, this.pace, l.lean); this.show(); }
  /** Draws the stroke anew along other points. */
  redo(points: XY[], total = 0) {
    const [x0, y0, x1, y1] = this.all; this.layer.setTransform(1, 0, 0, 1, 0, 0); this.layer.clearRect(0, 0, this.work.width, this.work.height); this.heart?.clearRect(0, 0, this.work.width, this.work.height); this.trail = []; this.last = this.soft = this.spot = null; this.left = this.gone = this.marks = this.slow = 0; this.total = total; this.roll = dice(this.seed); this.load = [...this.paint]; this.points.length = this.way.length = 0; this.box = [x0, y0, x1, y1]; this.move(points);
  }
  /** Paints many lines at once, each as a stroke of its own. */
  lines(list: XY[][]): HTMLCanvasElement {
    const k = Math.sqrt(Math.abs(this.m.a * this.m.d - this.m.b * this.m.c)); list.forEach((l, i) => { this.last = this.soft = null; this.left = this.gone = this.marks = this.slow = this.total = 0; this.trail = []; this.now = 1; this.roll = dice(this.seed + i * 7919); if (this.b.taperOut) for (let j = 1; j < l.length; j++) this.total += Math.hypot(l[j].x - l[j - 1].x, l[j].y - l[j - 1].y) * k; for (const p of l) this.run(p); const e = this.last as { x: number; y: number; p: number; lean: number } | null; if (!this.marks && e) this.mark(e.x, e.y, e.p, 0, e.lean); }); this.show(); return this.work;
  }
  /** The stroke with its end run out thin, once its length is known. */
  private close() { const l = this.points.at(-1); if (l && this.soft && (this.b.smooth ?? 0) > 0) { this.soft = { ...l }; this.run(l); } if (!this.marks && this.last) { if (this.kind === 'mixer') { this.dab(this.last.x, this.last.y, this.last.p, 0); this.dab(this.last.x, this.last.y, this.last.p, 0); } else if (this.kind !== 'smudge') this.mark(this.last.x, this.last.y, this.last.p, 0, this.last.lean); } if (this.b.taperOut && this.gone && !this.total) { const pts = [...this.points], t = this.gone; this.redo(pts, t); const e = this.points.at(-1); if (e && this.soft && (this.b.smooth ?? 0) > 0) this.run(e); } this.show(); }
  private lay(p: XY) { const s = this.b.smooth ?? 0; if (!s) { this.run(p); return; } if (!this.soft) this.soft = { ...p }; else { const k = 1 - s * 0.94, o = this.soft; this.soft = { ...p, x: o.x + (p.x - o.x) * k, y: o.y + (p.y - o.y) * k, pressure: o.pressure + (p.pressure - o.pressure) * k }; } this.run(this.soft); }
  private run(q: XY) { this.way.push(q);
    const p = this.m.transformPoint(q), b = this.b, lean = q.lean ?? 0; this.tilt = q.tilt ?? 0; if (!this.last) { this.last = { x: p.x, y: p.y, p: q.pressure, lean }; if (this.kind === 'smudge' || this.kind === 'mixer') { if (this.mixes) this.dab(p.x, p.y, q.pressure, 0); else this.drag(p.x, p.y); return; } if (b.turn !== 'stroke' && !b.taperIn) this.mark(p.x, p.y, q.pressure, 0, lean); return; }
    const f = this.last, far = Math.hypot(p.x - f.x, p.y - f.y); if (far < 0.01) { f.p = q.pressure; return; } const dir = Math.atan2(p.y - f.y, p.x - f.x); this.pace = dir; this.slow = this.slow * 0.8 + (far / this.r) * 0.2; let at = Math.max(0, this.gap() - this.left);
    if (this.kind === 'smudge' || this.kind === 'mixer') { const step = this.gap(); for (; at <= far; at += step) { const k = at / far, x = f.x + (p.x - f.x) * k, y = f.y + (p.y - f.y) * k; if (this.mixes) this.dab(x, y, f.p + (q.pressure - f.p) * k, dir, this.gone + at); else this.drag(x, y); } this.left = far - (at - step); }
    else { let n = 0; while (at <= far && n++ < 6000) { const k = at / far; this.gone += 0; this.mark(f.x + (p.x - f.x) * k, f.y + (p.y - f.y) * k, f.p + (q.pressure - f.p) * k, dir, lean, this.gone + at); at += this.gap(); } this.left = far - (at - this.gap()); }
    if (this.left < 0 || !Number.isFinite(this.left)) this.left = 0; this.gone += far; this.last = { x: p.x, y: p.y, p: q.pressure, lean };
  }
  private now = 1;
  private gap() { const b = this.b; return Math.max(0.6, this.r * 2 * (b.space ?? 0.1) * (b.scatter ? 1 : Math.max(0.08, this.now * (b.turn === 'stroke' ? 1 : Math.max(0.3, b.round ?? 1))))); }
  private mark(x: number, y: number, press: number, dir: number, lean: number, gone = this.gone) {
    const b = this.b, R = this.roll, least = b.least ?? 0.2; let size = b.pressure === false ? 1 : least + (1 - least) * press; if (b.speed) size *= Math.min(1.6, Math.max(0.15, b.speed > 0 ? 1 - b.speed * Math.min(1, this.slow * 1.6) : 1 + b.speed * (1 - Math.min(1, this.slow * 1.6)))); if (b.taperIn) size *= Math.min(1, gone / (b.taperIn * this.r * 2) + 0.02); if (b.taperOut && this.total) size *= Math.min(1, Math.max(0.02, (this.total - gone) / (b.taperOut * this.r * 2))); if (b.tilt) size *= 1 + this.tilt * b.tilt * 2.5; this.now = size; const N = Math.max(1, Math.round(b.strands ?? 1)), across = dir + Math.PI / 2;
    for (let i = 0; i < Math.max(1, Math.round(b.count ?? 1)) * N; i++) {
      const up = b.rise ? R() ** 1.6 : 0, k = size * (1 - (b.sizeJit ?? 0) * R()) * (1 - up * 0.75), far = (b.scatter ?? 0) * this.r * 2 * (b.penScatter ? press : 1), s1 = far ? (R() - 0.5) * 2 * far : 0, s2 = far ? (R() - 0.5) * 2 * far : 0, on = b.axis ?? 'all'; let px = x, py = y, bend = 0; if (on === 'across') { px += Math.cos(across) * s1; py += Math.sin(across) * s1; } else { if (on !== 'y') px += s1; if (on !== 'x') py += s2; } if (b.rise) { py -= up * b.rise * this.r * 2; px += (R() - 0.5) * up * this.r * 1.6; }
      if (b.orbit) { const t = (gone / ((b.wave ?? 4) * this.r * 2) + (i % N) / N) * Math.PI * 2, o = Math.sin(t) * b.orbit * this.r * 2; px += Math.cos(across) * o; py += Math.sin(across) * o; bend = Math.atan((Math.cos(t) * b.orbit * Math.PI * 2) / (b.wave ?? 4)); }
      const tip = b.tip ?? 'round', turn = b.turn ?? (TUMBLES.has(tip) ? 'random' : 'fixed');
      const a = ((b.angle ?? 0) * Math.PI) / 180 + (turn === 'stroke' ? dir + bend : turn === 'pen' ? lean : turn === 'random' ? R() * 7 : 0) + (b.angleJit ?? 0) * (R() - 0.5) * Math.PI * 2, flat = Math.max(0.03, (b.round ?? 1) * (1 - (b.roundJit ?? 0) * R())), full = Math.max(0.35, k * this.r), rr = full * (this.white.width / (2 * Math.min(TIP_MOST, this.r))), img = this.colour(px, py, this.marks % this.stamps.length, gone, press, up); const G = this.layer; G.globalAlpha = Math.min(1, (b.build ?? 1) * (b.penFlow ? press : 1) * (1 - (b.flowJit ?? 0) * R()) * (1 - this.tilt * (b.tilt ?? 0) * 0.55) * (b.rise ? 1 - up * 0.6 : 1));
      for (const w of this.ways) { G.setTransform(w); G.translate(px, py); if (a) G.rotate(a); if (flat < 1) G.scale(1, flat); G.drawImage(img, -rr, -rr, rr * 2, rr * 2); if (this.heart) { const H = this.heart; H.setTransform(G.getTransform()); H.globalAlpha = G.globalAlpha; H.drawImage(this.stamps[this.marks % this.stamps.length], -rr * 0.5, -rr * 0.5, rr, rr); } const u = w.a * px + w.c * py + w.e, v = w.b * px + w.d * py + w.f, e = rr * 1.45 + 2, B = this.box; if (u - e < B[0]) B[0] = u - e; if (v - e < B[1]) B[1] = v - e; if (u + e > B[2]) B[2] = u + e; if (v + e > B[3]) B[3] = v + e; } this.marks++;
    }
    if (b.web) this.thread(x, y, gone, press);
    this.layer.setTransform(1, 0, 0, 1, 0, 0); this.layer.globalAlpha = 1;
  }
  /** Threads from here to what was drawn nearby, as in a spider's web or in fur. */
  private thread(x: number, y: number, gone: number, press: number) {
    const b = this.b, R = this.roll, T = this.trail, reach = b.web! * this.r * 2, G = this.layer, n = T.length / 2, step = Math.max(1, Math.floor(n / 420)); T.push(x, y); if (reach < 1) return; const c = this.t.mask || this.kind !== 'brush' ? [255, 255, 255] : this.hue(gone, press, 0) ?? this.paint; G.strokeStyle = `rgb(${c.map(Math.round).join(',')})`; G.lineWidth = Math.max(0.6, this.r * 0.12); G.globalAlpha = Math.min(1, 0.34 * (b.build ?? 1) * (b.penFlow ? press : 1));
    const lines: number[] = []; for (let i = 0; i < n; i += step) { const u = T[i * 2] - x, v = T[i * 2 + 1] - y, d = Math.hypot(u, v); if (d < this.r * 0.6 || d > reach || R() > (1 - d / reach) * 0.22) continue; if (b.threads === 'fur') lines.push(x + u * 0.5, y + v * 0.5, x - u * 0.5, y - v * 0.5); else lines.push(x + u * 0.12, y + v * 0.12, x + u * 0.88, y + v * 0.88); } if (!lines.length) return;
    for (const w of this.ways) { G.setTransform(w); G.beginPath(); for (let i = 0; i < lines.length; i += 4) { G.moveTo(lines[i], lines[i + 1]); G.lineTo(lines[i + 2], lines[i + 3]); } G.stroke(); const u = w.a * x + w.c * y + w.e, v = w.b * x + w.d * y + w.f, B = this.box, e = reach + 2; this.box = [Math.min(B[0], u - e), Math.min(B[1], v - e), Math.max(B[2], u + e), Math.max(B[3], v + e)]; } G.setTransform(1, 0, 0, 1, 0, 0); G.globalAlpha = 1;
  }
  /** Which of the brush's own colours a mark has. */
  private hue(gone: number, press: number, up: number): [number, number, number] | null {
    const l = this.hues, b = this.b; if (!l.length) return null; const how = b.pick ?? 'way'; if (how === 'random') return l[Math.floor(this.roll() * l.length)]; let t = how === 'press' ? Math.min(1, press) * (l.length - 1) : how === 'rise' ? up * (l.length - 1) : ((gone / ((b.cycle ?? 8) * this.r * 2)) % 1) * l.length; if (!Number.isFinite(t)) t = 0; const i = Math.floor(t) % l.length, n = how === 'way' ? (i + 1) % l.length : Math.min(l.length - 1, i + 1), f = t - Math.floor(t); return [0, 1, 2].map((j) => l[i][j] + (l[n][j] - l[i][j]) * f) as [number, number, number];
  }
  /** The stamp in the colour this mark has. */
  private colour(x: number, y: number, which = 0, gone = 0, press = 1, up = 0): HTMLCanvasElement {
    const white = this.stamps[which]; if (this.kind !== 'brush' || this.t.mask) return white; const b = this.b, R = this.roll; let c = this.hue(gone, press, up) ?? this.paint;
    if (b.wet && this.low) { const { d, w, h, k } = this.low, i = (Math.min(h - 1, Math.max(0, Math.round(y * k))) * w + Math.min(w - 1, Math.max(0, Math.round(x * k)))) * 4, a = d[i + 3] / 255, L = this.load, up = b.wet * 0.22 * a, own = (1 - b.wet) * 0.12; for (let j = 0; j < 3; j++) L[j] += (d[i + j] - L[j]) * up + (this.paint[j] - L[j]) * own; c = L; }
    if (b.second) { const t = R() * b.second; c = [0, 1, 2].map((j) => c[j] + (this.paint2[j] - c[j]) * t) as typeof c; } if (b.hueJit || b.satJit || b.lightJit) c = vary(c, (R() - 0.5) * (b.hueJit ?? 0), (R() - 0.5) * 2 * (b.satJit ?? 0), (R() - 0.5) * (b.lightJit ?? 0));
    const own = c === this.paint, q = own ? -1 - which : which * 1048576 + ((Math.round(c[0] / 6) << 12) | (Math.round(c[1] / 6) << 6) | Math.round(c[2] / 6)); let t = this.tints.get(q); if (!t) { t = newCanvas(white.width, white.height); const g = t.getContext('2d')!; g.drawImage(white, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = `rgb(${c.map(Math.round).join(',')})`; g.fillRect(0, 0, t.width, t.height); if (this.tints.size > 90) this.tints.clear(); this.tints.set(q, t); } return t;
  }
  private show() {
    const b = this.box, pad = Math.max(this.b.edge ? this.r * 0.8 : 0, this.heart ? this.r * 4.5 * this.b.halo! : 0); this.box = [1e9, 1e9, -1e9, -1e9]; if (b[2] < b[0]) return; const x = Math.max(0, Math.floor(b[0] - pad)), y = Math.max(0, Math.floor(b[1] - pad)), w = Math.min(this.work.width, Math.ceil(b[2] + pad)) - x, h = Math.min(this.work.height, Math.ceil(b[3] + pad)) - y; if (w > 0 && h > 0) { this.join(x, y, w, h); this.all = [Math.min(this.all[0], x), Math.min(this.all[1], y), Math.max(this.all[2], x + w), Math.max(this.all[3], y + h)]; }
  }
  /** Picks the paint up and lays it down a little further on. */
  private drag(x: number, y: number) {
    const L = this.layer; if (!this.spot) { L.drawImage(this.from, 0, 0); this.spot = { x, y }; return; } const d = Math.max(3, Math.ceil(this.r * 2) + 2), s = (this.smear ??= newCanvas(d, d).getContext('2d')!), p = this.spot; s.globalCompositeOperation = 'copy'; s.drawImage(L.canvas, -(p.x - d / 2), -(p.y - d / 2)); s.globalCompositeOperation = 'destination-in'; s.drawImage(this.white, 0, 0, d, d); L.globalAlpha = Math.min(0.97, this.b.flow); L.drawImage(s.canvas, x - d / 2, y - d / 2); L.globalAlpha = 1; this.spot = { x, y }; const e = d / 2 + 2, B = this.box; this.box = [Math.min(B[0], x - e), Math.min(B[1], y - e), Math.max(B[2], x + e), Math.max(B[3], y + e)]; this.marks++;
  }
  /** One touch of a brush that carries paint: it lays some down, takes some up, and gets a little fresh paint. */
  private dab(x: number, y: number, press: number, dir: number, gone = 0) {
    const b = this.b, L = this.layer, B = this.back ?? L, q = Math.max(4, Math.min(56, Math.ceil(this.r * 2))), smudge = this.kind === 'smudge', load = smudge ? 0 : (b.load ?? 0.5), wet = smudge ? 1 : (b.wet ?? 0.5), size = b.pressure === false ? 1 : (b.least ?? 0.2) + (1 - (b.least ?? 0.2)) * press, d = Math.max(3, Math.ceil(this.r * 2 * size) + 2), part = Math.min(1, this.gap() / this.r); const ink = (P: CanvasRenderingContext2D, a: number) => { P.globalAlpha = a; P.fillStyle = `rgb(${this.paint.map(Math.round).join(',')})`; P.fillRect(0, 0, q, q); P.globalAlpha = 1; };
    if (!this.pool) { L.drawImage(this.t.canvas, 0, 0); this.pool = newCanvas(q, q).getContext('2d')!; const P = this.pool; if (b.dirty && dirt && !smudge) P.drawImage(dirt, 0, 0, q, q); else if (load) ink(P, 1); }
    const P = this.pool, take = (a: number) => { P.globalAlpha = a; P.imageSmoothingQuality = 'high'; P.drawImage(B.canvas, x - d / 2, y - d / 2, d, d, 0, 0, q, q); P.globalAlpha = 1; }; if (!this.marks && wet) take(load ? wet * 0.5 : 1);
    const s = (this.smear ??= newCanvas(8, 8).getContext('2d')!), S = s.canvas; if (S.width < d) { S.width = S.height = d + 8; } s.setTransform(1, 0, 0, 1, 0, 0); s.globalCompositeOperation = 'copy'; s.imageSmoothingQuality = 'high'; s.drawImage(P.canvas, 0, 0, q, q, 0, 0, d, d); s.globalCompositeOperation = 'destination-in'; const tip = this.stamps[this.marks % this.stamps.length], a = ((b.angle ?? 0) * Math.PI) / 180 + (b.turn === 'stroke' ? dir : b.turn === 'random' ? this.roll() * 7 : 0); const m = newCanvas(d, d).getContext('2d')!; m.translate(d / 2, d / 2); if (a) m.rotate(a); m.scale(1, b.round ?? 1); m.drawImage(tip, -d / 2, -d / 2, d, d); s.drawImage(m.canvas, 0, 0);
    const lay = Math.min(0.97, b.flow * (b.build ?? 1) * (b.penFlow ? press : 1) * (b.dry ? Math.max(0, 1 - gone / (b.dry * this.r * 2)) ** 1.5 : 1)); for (const g of this.back ? [L, this.back] : [L]) { g.globalAlpha = lay; g.globalCompositeOperation = b.lock ? 'source-atop' : 'source-over'; g.drawImage(S, 0, 0, d, d, x - d / 2, y - d / 2, d, d); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
    if (wet) take(1 - (1 - wet * 0.9) ** (part * 1.6)); if (load) ink(P, 1 - (1 - load * 0.85) ** (part * 1.6)); const e = d / 2 + 2, X = this.box; this.box = [Math.min(X[0], x - e), Math.min(X[1], y - e), Math.max(X[2], x + e), Math.max(X[3], y + e)]; this.marks++;
  }
  /** Lays the stroke over the untouched pixels, only where something changed. */
  private join(x: number, y: number, w: number, h: number) {
    const g = this.g, m = this.mix, L = this.layer.canvas, src = this.t.canvas, b = this.b, bit = (c: CanvasRenderingContext2D, i: CanvasImageSource, how: GlobalCompositeOperation, a = 1) => { c.globalCompositeOperation = how; c.globalAlpha = a; c.drawImage(i, x, y, w, h, x, y, w, h); }; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); m.save(); m.beginPath(); m.rect(x, y, w, h); m.clip(); m.clearRect(x, y, w, h); g.clearRect(x, y, w, h); bit(g, src, 'source-over'); bit(m, L, 'source-over'); const flow = b.flow, M = m.canvas;
    if (this.kind !== 'smudge' && this.kind !== 'mixer') {
      if (b.edge) { const q = Math.max(1, this.r * 0.22), X = Math.max(0, x - q * 3), Y = Math.max(0, y - q * 3), W = Math.min(L.width - X, w + q * 6), H = Math.min(L.height - Y, h + q * 6); m.filter = `blur(${q}px)`; m.globalCompositeOperation = 'destination-out'; m.globalAlpha = b.edge * 0.72; m.drawImage(L, X, Y, W, H, X, Y, W, H); m.filter = 'none'; }
      if (this.heart) { const far = this.r * 4.5 * b.halo! + 2, X = Math.max(0, x - far), Y = Math.max(0, y - far), W = Math.min(L.width - X, w + far * 2), H = Math.min(L.height - Y, h + far * 2), lay = (c: HTMLCanvasElement, q: number, a: number) => { m.filter = q > 0.4 ? `blur(${q}px)` : 'none'; m.globalAlpha = a; m.drawImage(c, X, Y, W, H, X, Y, W, H); }; m.clearRect(x, y, w, h); m.globalCompositeOperation = 'source-over'; lay(L, this.r * 1.5 * b.halo!, 0.75); lay(L, this.r * 0.6 * b.halo!, 0.7); lay(L, 0, 0.85); lay(this.heart.canvas, this.r * 0.12, 0.95); m.filter = 'none'; m.globalAlpha = 1; }
      if (b.paper && b.grain) { const p = m.createPattern(paperOf(b.paper, b.grain), 'repeat')!, k = (b.paperSize ?? 1) * Math.max(0.25, Math.sqrt(Math.abs(this.m.a * this.m.d - this.m.b * this.m.c))); p.setTransform(new DOMMatrix([k, 0, 0, k, 0, 0])); m.globalAlpha = 1; m.globalCompositeOperation = 'destination-in'; m.fillStyle = p; m.fillRect(x, y, w, h); }
    }
    if (this.sel) bit(m, this.sel, 'destination-in');
    if (this.t.mask) { bit(g, M, 'destination-out', flow); if (this.lum > 0.004) { bit(g, M, 'lighter', flow * this.lum); } }
    else if (this.kind === 'eraser') bit(g, M, 'destination-out', flow); else if (this.kind === 'brush') bit(g, M, b.lock ? 'source-atop' : b.mode === 'behind' ? 'destination-over' : b.mode && b.mode !== 'normal' ? (b.mode as GlobalCompositeOperation) : 'source-over', flow * this.alpha);
    else if (this.kind === 'smudge' || this.kind === 'mixer') { if (this.sel) { bit(g, this.sel, 'destination-out'); bit(g, M, 'lighter'); } else { g.clearRect(x, y, w, h); bit(g, M, 'source-over'); } }
    else if (this.kind === 'heal') { m.globalCompositeOperation = 'source-in'; m.globalAlpha = 1; m.fillStyle = '#1d6fe0'; m.fillRect(x, y, w, h); bit(g, M, 'source-over', 0.45); }
    else if (this.melt) { this.melt.need(x, y, w, h); bit(g, M, 'destination-out', flow); bit(m, this.from, 'source-in'); bit(g, M, 'lighter', flow); }
    else { bit(m, this.from, 'source-in'); bit(g, M, this.kind === 'clone' ? 'source-over' : 'source-atop', flow * (this.kind === 'dodge' || this.kind === 'burn' ? 0.5 : 1)); }
    g.restore(); m.restore();
  }
  /** The finished pixels, without putting them anywhere. */
  done(): HTMLCanvasElement {
    this.close(); let out = this.work; if (this.kind === 'heal' && this.all[2] > this.all[0]) { const m = newCanvas(out.width, out.height), g = m.getContext('2d')!; g.drawImage(this.layer.canvas, 0, 0); if (this.sel) { g.globalCompositeOperation = 'destination-in'; g.drawImage(this.sel, 0, 0); } out = patchUp(this.t.canvas, m) ?? this.t.canvas; } return out;
  }
  end() { if (this.pool && this.kind === 'mixer') dirt = this.b.dirty ? this.pool.canvas : null; const out = this.done(); if (this.t.keep) this.t.keep(out); else put(this.t, out, this.key); }
}
/** A straight line, a circle or a box in place of a stroke drawn by hand, whichever it is closest to. */
export function neat(p: XY[]): { kind: 'line' | 'oval' | 'box'; points: XY[] } | null {
  if (p.length < 3) return null; const a = p[0], z = p[p.length - 1]; let len = 0; for (let i = 1; i < p.length; i++) len += Math.hypot(p[i].x - p[i - 1].x, p[i].y - p[i - 1].y); if (!len) return null; const x0 = Math.min(...p.map((q) => q.x)), x1 = Math.max(...p.map((q) => q.x)), y0 = Math.min(...p.map((q) => q.y)), y1 = Math.max(...p.map((q) => q.y)), w = x1 - x0, h = y1 - y0, press = p.reduce((s, q) => s + q.pressure, 0) / p.length;
  if (Math.hypot(z.x - a.x, z.y - a.y) > len * 0.22 || Math.min(w, h) < len * 0.03) return { kind: 'line', points: between([a, z], press) };
  let oval = 0, box = 0; const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2; for (const q of p) { const u = (q.x - cx) / (w / 2), v = (q.y - cy) / (h / 2); oval += Math.abs(Math.hypot(u, v) - 1); box += Math.abs(Math.max(Math.abs(u), Math.abs(v)) - 1); } let W = w, H = h; if (Math.abs(w - h) < Math.max(w, h) * 0.14) W = H = (w + h) / 2; const at = (u: number, v: number): XY => ({ x: cx + (u * W) / 2, y: cy + (v * H) / 2, pressure: press });
  return box < oval ? { kind: 'box', points: between([at(-1, -1), at(1, -1), at(1, 1), at(-1, 1), at(-1, -1), at(-0.9, -1)], press) } : { kind: 'oval', points: Array.from({ length: 122 }, (_, i) => { const t = (i / 120) * Math.PI * 2 - Math.PI / 2; return at(Math.cos(t), Math.sin(t)); }) };
}
export const between = (c: { x: number; y: number }[], pressure = 1): XY[] => c.flatMap((q, i) => { const n = c[i + 1]; if (!n) return [{ x: q.x, y: q.y, pressure }]; return Array.from({ length: 24 }, (_, k) => ({ x: q.x + ((n.x - q.x) * k) / 24, y: q.y + ((n.y - q.y) * k) / 24, pressure })); });
/** What a brush looks like: one wavy stroke. */
export function sample(brush: Brush, w: number, h: number, color = '#ffffff', color2 = '#8c8c8c'): HTMLCanvasElement {
  const as = brush.as, k = 2, node = { ...make.image({ x: 0, y: 0, w, h }, '') } as Node, t: Target = { node, canvas: newCanvas(w * k, h * k), mask: false }, size = Math.min(brush.size, h * (brush.web ? 0.06 : brush.scatter || brush.orbit || brush.rise || brush.halo ? 0.26 : 0.5)), p = (as && (() => { const g = t.canvas.getContext('2d')!, H = h * k, W = w * k; g.fillStyle = color2; for (let i = 0; i < W; i += 28) g.fillRect(i, H * 0.12, 14, H * 0.76); })(), new Painter(t, as ? (as === 'melt' ? 'eraser' : as) : 'brush', { x: 0, y: 0 }, '', { brush: { ...brush, size: Math.max(2, size), smooth: 0, wet: as ? brush.wet : 0, lock: false, mode: 'normal', every: false, dirty: false }, color, color2 })); const n = 46, pad = Math.max(size * 0.7, 8);
  p.move(Array.from({ length: n + 1 }, (_, i) => { const u = i / n; return { x: pad + (w - pad * 2) * u, y: h / 2 + Math.sin(u * Math.PI * 2) * (h * 0.2), pressure: 0.15 + 0.85 * Math.sin(u * Math.PI), lean: 0.6 }; })); return p.done();
}
function sharp(src: HTMLCanvasElement, g: CanvasRenderingContext2D) { const W = src.width, H = src.height, a = document.createElement('canvas'); a.width = W; a.height = H; const x = a.getContext('2d', { willReadFrequently: true })!; x.drawImage(src, 0, 0); const s = x.getImageData(0, 0, W, H).data, o = g.createImageData(W, H), d = o.data, K = KERNELS.sharpen; for (let y = 0; y < H; y++) for (let q = 0; q < W; q++) { const i = (y * W + q) * 4, u = y ? -W * 4 : 0, v = y < H - 1 ? W * 4 : 0, l = q ? -4 : 0, r = q < W - 1 ? 4 : 0; for (let k = 0; k < 3; k++) d[i + k] = s[i + k] * K[4] - s[i + k + u] - s[i + k + v] - s[i + k + l] - s[i + k + r]; d[i + 3] = s[i + 3]; } g.putImageData(o, 0, 0); }

/** Covers what the mask marks with a fitting piece from nearby, shaded so that its edge disappears. */
export function patchUp(src: HTMLCanvasElement, mask: HTMLCanvasElement): HTMLCanvasElement | null {
  const W = src.width, H = src.height, k = Math.min(1, 1100 / Math.max(W, H)), w = Math.max(1, Math.round(W * k)), h = Math.max(1, Math.round(H * k)); const read = (c: HTMLCanvasElement) => { const s = document.createElement('canvas'); s.width = w; s.height = h; const g = s.getContext('2d', { willReadFrequently: true })!; g.drawImage(c, 0, 0, w, h); return g.getImageData(0, 0, w, h).data; }, S = read(src), M = read(mask);
  let x0 = w, y0 = h, x1 = -1, y1 = -1; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (M[(y * w + x) * 4 + 3] > 8) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } if (x1 < 0) return null;
  const inM = (x: number, y: number) => x >= 0 && y >= 0 && x < w && y < h && M[(y * w + x) * 4 + 3] > 8, bw = x1 - x0 + 1, bh = y1 - y0 + 1, pad = Math.max(2, Math.round(Math.min(bw, bh) * 0.12)); const ring: number[] = [], hole: number[] = [];
  for (let y = Math.max(0, y0 - pad); y <= Math.min(h - 1, y1 + pad); y++) for (let x = Math.max(0, x0 - pad); x <= Math.min(w - 1, x1 + pad); x++) { if (inM(x, y)) hole.push(x, y); else if (S[(y * w + x) * 4 + 3] > 20 && (inM(x + pad, y) || inM(x - pad, y) || inM(x, y + pad) || inM(x, y - pad))) ring.push(x, y); }
  const pickOf = (l: number[], most: number) => { const s = Math.max(1, Math.ceil(l.length / 2 / most)), o: number[] = []; for (let i = 0; i < l.length; i += s * 2) o.push(l[i], l[i + 1]); return o; }, R = pickOf(ring, 260), Q = pickOf(hole, 120); let best = Infinity, dx = 0, dy = 0;
  const score = (ox: number, oy: number) => { for (let i = 0; i < Q.length; i += 2) { const x = Q[i] + ox, y = Q[i + 1] + oy; if (x < 0 || y < 0 || x >= w || y >= h || inM(x, y) || S[(y * w + x) * 4 + 3] < 200) return Infinity; } let s = 0; for (let i = 0; i < R.length; i += 2) { const x = R[i] + ox, y = R[i + 1] + oy; if (x < 0 || y < 0 || x >= w || y >= h || inM(x, y)) { s += 9000; continue; } const a = (R[i + 1] * w + R[i]) * 4, b = (y * w + x) * 4; s += (S[a] - S[b]) ** 2 + (S[a + 1] - S[b + 1]) ** 2 + (S[a + 2] - S[b + 2]) ** 2; if (s >= best) return Infinity; } return s + Math.hypot(ox, oy) * 0.05 * R.length; };
  const attempt = (ox: number, oy: number) => { const s = score(ox, oy); if (s < best) { best = s; dx = ox; dy = oy; } }; for (let q = 1; q < 9; q++) for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2; attempt(Math.round(Math.cos(a) * (bw * 0.5 + 3) * q * 0.9), Math.round(Math.sin(a) * (bh * 0.5 + 3) * q * 0.9)); } for (let i = 0; i < 900; i++) attempt(Math.round((Math.random() - 0.5) * 2 * w), Math.round((Math.random() - 0.5) * 2 * h)); for (let i = 0; i < 300 && best < Infinity; i++) attempt(dx + Math.round((Math.random() - 0.5) * 16), dy + Math.round((Math.random() - 0.5) * 16));
  const found = best < Infinity;
  // How far the colours at the rim are off, spread smoothly across the hole.
  const X0 = Math.max(0, x0 - pad), Y0 = Math.max(0, y0 - pad), gw = Math.min(w - 1, x1 + pad) - X0 + 1, gh = Math.min(h - 1, y1 + pad) - Y0 + 1, z = Math.min(1, 150 / Math.max(gw, gh)), cw = Math.max(2, Math.round(gw * z)), ch = Math.max(2, Math.round(gh * z)), D = new Float32Array(cw * ch * 3), fix = new Uint8Array(cw * ch); let mean = [0, 0, 0], count = 0;
  for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) { const px = Math.min(w - 1, X0 + Math.floor((x + 0.5) / z)), py = Math.min(h - 1, Y0 + Math.floor((y + 0.5) / z)); if (inM(px, py)) continue; const a = (py * w + px) * 4, sx = Math.min(w - 1, Math.max(0, px + dx)), sy = Math.min(h - 1, Math.max(0, py + dy)), b = (sy * w + sx) * 4, i = y * cw + x; if (S[a + 3] < 20) continue; fix[i] = 1; count++; for (let c = 0; c < 3; c++) { D[i * 3 + c] = found && !inM(sx, sy) ? S[a + c] - S[b + c] : found ? 0 : S[a + c]; mean[c] += D[i * 3 + c]; } }
  mean = mean.map((v) => v / Math.max(1, count)); for (let i = 0; i < cw * ch; i++) if (!fix[i]) for (let c = 0; c < 3; c++) D[i * 3 + c] = mean[c]; for (let t = 0; t < 260; t++) for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) { const i = y * cw + x; if (fix[i]) continue; const l = x ? i - 1 : i, r = x < cw - 1 ? i + 1 : i, u = y ? i - cw : i, d = y < ch - 1 ? i + cw : i; for (let c = 0; c < 3; c++) D[i * 3 + c] += 1.75 * ((D[l * 3 + c] + D[r * 3 + c] + D[u * 3 + c] + D[d * 3 + c]) / 4 - D[i * 3 + c]); }
  const fx0 = Math.max(0, Math.floor(X0 / k)), fy0 = Math.max(0, Math.floor(Y0 / k)), fw = Math.min(W - fx0, Math.ceil(gw / k)), fh = Math.min(H - fy0, Math.ceil(gh / k)), piece = document.createElement('canvas'); piece.width = fw; piece.height = fh; const g = piece.getContext('2d', { willReadFrequently: true })!; if (found) g.drawImage(src, -(fx0 + Math.round(dx / k)), -(fy0 + Math.round(dy / k))); const im = g.getImageData(0, 0, fw, fh), d = im.data;
  for (let y = 0; y < fh; y++) for (let x = 0; x < fw; x++) { const i = (y * fw + x) * 4, u = Math.min(cw - 1.001, Math.max(0, ((x + 0.5) / fw) * cw - 0.5)), v = Math.min(ch - 1.001, Math.max(0, ((y + 0.5) / fh) * ch - 0.5)), a = Math.floor(u), b = Math.floor(v), s = u - a, t = v - b, q = (b * cw + a) * 3; for (let c = 0; c < 3; c++) { const e = (D[q + c] * (1 - s) + D[q + 3 + c] * s) * (1 - t) + (D[q + cw * 3 + c] * (1 - s) + D[q + cw * 3 + 3 + c] * s) * t; d[i + c] = found ? d[i + c] + e : e; } d[i + 3] = 255; }
  g.putImageData(im, 0, 0); g.globalCompositeOperation = 'destination-in'; g.drawImage(mask, -fx0, -fy0); const out = newCanvas(W, H), o = out.getContext('2d')!; o.drawImage(src, 0, 0); o.drawImage(piece, fx0, fy0); return out;
}

/* ---------- masks and selected pixels ---------- */
/** Gives a layer a mask: from the selection, or one that shows or hides everything. */
export function addMask(ids = get().sel, how: 'show' | 'hide' = 'show') {
  const p = curPage(), made = new Map<string, string>(); for (const id of ids) { const n = find(p.nodes, id); if (!n || n.mask) continue; const r = maskRect(n), own = n.type === 'image' ? assets.get(n.asset) : undefined, k = own?.w ? own.w / r.w : Math.min(2, 1600 / Math.max(r.w, r.h)), c = newCanvas(Math.min(8000, r.w * k), Math.min(8000, r.h * k)), on = areaOn(n, c.width, c.height, p), g = c.getContext('2d')!; if (on) g.drawImage(on, 0, 0); else if (how === 'show') { g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); } const a = addCanvas(c, `${n.name} mask`); fresh.add(a.id); made.set(id, a.id); }
  if (!made.size) return; patch([...made.keys()], (n) => ({ ...n, mask: { asset: made.get(n.id)! } })); made.forEach((a) => fresh.delete(a));
}
/** Makes a mask part of the pixels of its picture. */
export function applyMask(n: ImageNode) { const c = assets.get(n.asset)?.canvas, m = n.mask && assets.get(n.mask.asset)?.canvas; if (!c || !m) return; const o = newCanvas(c.width, c.height), g = o.getContext('2d')!; g.drawImage(c, 0, 0); g.globalCompositeOperation = 'destination-in'; g.drawImage(ready(m, n, m.width / maskRect(n).w), 0, 0, c.width, c.height); const a = addCanvas(o, n.name); fresh.add(a.id); patch([n.id], (x) => ({ ...(x as ImageNode), asset: a.id, mask: undefined })); fresh.delete(a.id); }

export { TIPS };
