import { assets, newCanvas } from './assets';
import type { Node, Rect, Styles } from './model';
import { rad, styleReach, toD } from './model';
import { reach } from './line';
import { Grader, active, touched } from '../tools/video/grader';
import { before, upTo } from '../tools/video/graph';
import { fullOf, still } from '../tools/video/model';
import type { ColourNode } from '../tools/video/nodes';
import { flickers } from './alive';
import { moment, restless } from './time';
import type { Line, Piece } from './text';

/** What the editor shows in place of the finished look: the original, the graph up to one node, or what a node picks out. */
export const preview: { before: boolean; view?: { clip: string; id: string; into?: boolean }; peek?: { clip: string; id: string; how: 1 | 2 } } = { before: false };
const stateOf = (id: string) => `${preview.before ? 1 : 0}|${preview.view?.clip === id ? `${preview.view.id}${preview.view.into ? '<' : ''}` : ''}|${preview.peek?.clip === id ? `${preview.peek.id}${preview.peek.how}` : ''}`;

/* ---------- graphs ---------- */
let own: Grader | undefined; const known = new WeakSet<HTMLCanvasElement>();
/** Pixels of a file never change, so the graphics card may keep them. */
export const kept = (c?: HTMLCanvasElement) => { if (c && !known.has(c)) { known.add(c); touched(c); } return c; };
export interface Graph { list: ColourNode[]; peek?: { id: string; how: 1 | 2 } }
export function graphOf(n: Node, edit?: boolean): Graph | null {
  const peek = edit && preview.peek?.clip === n.id ? preview.peek : undefined; if (!n.nodes && !n.comp && !peek) return null;
  const x = still({ ...n, keys: undefined, fns: undefined } as unknown as Parameters<typeof still>[0], moment.live) as unknown as Node; let l = edit && preview.before ? [] : fullOf(x); const v = edit && preview.view?.clip === n.id ? preview.view : undefined;
  if (v && l.some((k) => k.id === v.id)) l = v.into ? before(l, v.id) : upTo(l, v.id); return peek || active(l) ? { list: l, peek } : null;
}
/** Runs a graph over a picture. The result is only good until the next call. */
export function runGraph(src: HTMLCanvasElement, w: number, h: number, g: Graph): HTMLCanvasElement {
  own ??= new Grader(); own.feed = (n) => kept(assets.get(n.asset ?? '')?.canvas); const k = Math.min(1, 8192 / Math.max(w, h)); return own.run(kept(src)!, w * k, h * k, g.list, moment.live, g.peek) ?? src;
}

/* ---------- helpers ---------- */
const free: HTMLCanvasElement[] = [];
/** An empty canvas for a moment. Give it back with `drop`. */
export function grab(w: number, h: number): CanvasRenderingContext2D {
  w = Math.max(1, Math.round(w)); h = Math.max(1, Math.round(h)); const i = free.findIndex((c) => c.width === w && c.height === h), c = i >= 0 ? free.splice(i, 1)[0] : newCanvas(w, h), g = c.getContext('2d')!; g.reset?.(); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, h); return g;
}
export function drop(g: CanvasRenderingContext2D) { free.push(g.canvas); while (free.length > 5) free.shift(); }
/** The part of its own space a layer's mask lies over. */
export function maskRect(n: Node): Rect {
  if (n.type === 'image') { const k = n.crop ?? { x: 0, y: 0, w: 1, h: 1 }, w = n.w / k.w, h = n.h / k.h; return { x: -k.x * w, y: -k.y * h, w, h }; }
  if (n.type === 'adjust') return { x: 0, y: 0, w: n.w, h: n.h }; const m = Math.max(n.strokeW, reach(n)) + 0.1 * Math.max(n.w, n.h); return { x: -m, y: -m, w: n.w + m * 2, h: n.h + m * 2 };
}
export const maskOn = (n: Node, live?: Map<string, HTMLCanvasElement>) => (n.mask && !n.mask.off ? (live?.get(`${n.id}:mask`) ?? assets.get(n.mask.asset)?.canvas) : undefined);
const soft = new WeakMap<HTMLCanvasElement, { key: string; c: HTMLCanvasElement }>();
/** A mask as it is used: turned around, softened and made less strong. `k` is its pixels per unit. */
export function ready(m: HTMLCanvasElement, n: Node, k: number): HTMLCanvasElement {
  const { invert, feather = 0, density = 1 } = n.mask!; if (!invert && !feather && density >= 1) return m; const fixed = assets.get(n.mask!.asset)?.canvas === m, key = `${invert ? 1 : 0}|${feather}|${density}|${k.toFixed(4)}`, old = soft.get(m); if (fixed && old?.key === key) return old.c;
  let c = m; const W = m.width, H = m.height; if (invert) { c = newCanvas(W, H); const g = c.getContext('2d')!; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'destination-out'; g.drawImage(m, 0, 0); }
  // The edge pixels go on beyond the edge, so that softening does not fade it.
  if (feather > 0) { const b = (feather * k) / 2, p = Math.ceil(b * 3), w = grab(W + p * 2, H + p * 2), o = newCanvas(W, H), g = o.getContext('2d')!; w.drawImage(c, 0, 0, W, 1, p, 0, W, p); w.drawImage(c, 0, H - 1, W, 1, p, H + p, W, p); w.drawImage(c, p, p, W, H); w.drawImage(c, 0, 0, 1, H, 0, p, p, H); w.drawImage(c, W - 1, 0, 1, H, W + p, p, p, H); for (const [x, y] of [[0, 0], [1, 0], [0, 1], [1, 1]]) w.drawImage(c, x * (W - 1), y * (H - 1), 1, 1, x * (W + p), y * (H + p), p, p); g.filter = `blur(${b}px)`; g.drawImage(w.canvas, -p, -p); drop(w); c = o; }
  if (density < 1) { const o = newCanvas(W, H), g = o.getContext('2d')!; g.globalAlpha = 1 - density; g.fillRect(0, 0, W, H); g.globalAlpha = density; g.globalCompositeOperation = 'lighter'; g.drawImage(c, 0, 0); c = o; }
  if (fixed) soft.set(m, { key, c }); return c;
}
export const cutOn = (n: Node) => (n.cut && !n.cut.off ? n.cut : undefined);
/** Cuts what is drawn so far down to the layer's shape. */
export function cutShape(g: CanvasRenderingContext2D, n: Node) {
  const s = cutOn(n); if (!s) return; const k = Math.abs(g.getTransform().a) || 1; g.save(); g.globalAlpha = 1; g.shadowColor = 'transparent'; g.filter = s.feather ? `blur(${(s.feather * k) / 2}px)` : 'none'; g.globalCompositeOperation = s.invert ? 'destination-out' : 'destination-in'; g.scale(n.w / s.w, n.h / s.h); g.fillStyle = '#000'; g.fill(new Path2D(toD(s.subs)), s.evenodd ? 'evenodd' : 'nonzero'); g.restore();
}
/** Cuts what is drawn so far down to the layer's mask. The context is in the layer's own space. */
export function cutMask(g: CanvasRenderingContext2D, n: Node, m: HTMLCanvasElement) {
  const r = maskRect(n), p = ready(m, n, m.width / r.w); g.save(); if (n.type === 'image' && (n.flipX || n.flipY)) { g.translate(n.flipX ? n.w : 0, n.flipY ? n.h : 0); g.scale(n.flipX ? -1 : 1, n.flipY ? -1 : 1); }
  g.globalAlpha = 1; g.filter = 'none'; g.globalCompositeOperation = 'destination-in'; g.imageSmoothingQuality = 'high'; g.drawImage(p, r.x, r.y, r.w, r.h); g.restore();
}

/* ---------- styles ---------- */
export const hasStyles = (s?: Styles) => !!s && Object.values(s).some(Boolean);
/** Where the plate goes: a box in units, from the corner of the picture. */
export type Seat = { x: number; y: number; w: number; h: number };
export function drawPlate(g: CanvasRenderingContext2D, p: NonNullable<Styles['plate']>, b: Seat, wide = 1) {
  const w = (b.w + p.x * 2) * wide, h = b.h + p.y * 2, x = b.x - p.x, y = b.y - p.y, k = p.skew ?? 0; if (w <= 0) return; g.save(); if (p.to) { const l = g.createLinearGradient(x, 0, x + w, 0); l.addColorStop(0, p.color); l.addColorStop(1, p.to); g.fillStyle = l; } else g.fillStyle = p.color;
  g.beginPath(); if (k) { g.moveTo(x + k, y); g.lineTo(x + w + k, y); g.lineTo(x + w - k, y + h); g.lineTo(x - k, y + h); g.closePath(); } else g.roundRect(x, y, w, h, Math.min(p.round, w / 2, h / 2)); g.fill(); if (p.line && p.lineW) { g.strokeStyle = p.line; g.lineWidth = p.lineW; g.stroke(); } g.restore();
}
/** Puts looks around and onto a drawn layer. `k` is pixels per unit. With `part` only what lies behind the shape, or the shape itself. */
export function dress(src: HTMLCanvasElement, s: Styles, k: number, toGrad: (g: CanvasRenderingContext2D) => CanvasGradient | null, seat?: Seat, part?: 'back' | 'front'): { canvas: HTMLCanvasElement; pad: number } {
  const pad = Math.ceil((styleReach(s) + 1) * k), W = src.width + pad * 2, H = src.height + pad * 2, out = newCanvas(W, H), o = out.getContext('2d')!;
  const flat = (color: string) => { const g = grab(W, H); g.drawImage(src, pad, pad); g.globalCompositeOperation = 'source-in'; g.fillStyle = color; g.fillRect(0, 0, W, H); return g; };
  const ring = (to: CanvasRenderingContext2D, color: string, r: number) => { const f = flat(color); for (let q = r; q > 0.3; q -= Math.max(1.5, r / 3)) { const m = Math.min(72, Math.max(12, Math.ceil(q * 2.2))); for (let i = 0; i < m; i++) to.drawImage(f.canvas, Math.cos((i / m) * Math.PI * 2) * q, Math.sin((i / m) * Math.PI * 2) * q); } to.drawImage(f.canvas, 0, 0); drop(f); };
  if (part !== 'front') {
  if (s.plate && seat) { o.save(); o.translate(pad, pad); o.scale(k, k); drawPlate(o, s.plate, seat); o.restore(); }
  if (s.glow) { const f = flat(s.glow.color); o.filter = `blur(${s.glow.size * k * 0.6}px)`; for (let a = s.glow.strength; a > 0.01; a--) { o.globalAlpha = Math.min(1, a); o.drawImage(f.canvas, 0, 0); } o.filter = 'none'; o.globalAlpha = 1; drop(f); }
  const line = s.outline && s.outline.size > 0 ? s.outline.size * k : 0, both = line + (s.outer ? s.outer.size * k : 0), rims = (to: CanvasRenderingContext2D) => { if (s.outer) ring(to, s.outer.color, both); if (line) ring(to, s.outline!.color, line); };
  if (s.deep) { const g = grab(W, H), x = s.deep.x * k, y = s.deep.y * k, m = Math.max(1, Math.ceil(Math.max(Math.abs(x), Math.abs(y)))); if (both) rims(g); else g.drawImage(src, pad, pad); g.globalCompositeOperation = 'source-in'; g.fillStyle = s.deep.color; g.fillRect(0, 0, W, H); for (let i = m; i > 0; i--) o.drawImage(g.canvas, (x * i) / m, (y * i) / m); drop(g); }
  rims(o); if (s.split) { const x = s.split.x * k, y = s.split.y * k; for (const [color, d] of [[s.split.a, -1], [s.split.b, 1]] as const) { const f = flat(color); o.globalCompositeOperation = both || s.plate || s.deep ? 'source-over' : 'lighter'; o.drawImage(f.canvas, x * d, y * d); drop(f); } o.globalCompositeOperation = 'source-over'; }
  }
  if (s.hollow) { o.globalCompositeOperation = 'destination-out'; o.drawImage(src, pad, pad); o.globalCompositeOperation = 'source-over'; return { canvas: out, pad }; } if (part === 'back') return { canvas: out, pad };
  const top = grab(W, H); top.drawImage(src, pad, pad);
  const on = (paint: (g: CanvasRenderingContext2D) => void, how: GlobalCompositeOperation = 'source-over', alpha = 1) => { const g = grab(W, H); paint(g); g.filter = 'none'; g.globalAlpha = 1; g.globalCompositeOperation = 'destination-in'; g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(src, pad, pad); top.globalCompositeOperation = how; top.globalAlpha = alpha; top.drawImage(g.canvas, 0, 0); top.globalCompositeOperation = 'source-over'; top.globalAlpha = 1; drop(g); };
  /** A soft edge inside the outline, on the side it is moved away from. */
  const edge = (color: string, x: number, y: number, blur: number) => (g: CanvasRenderingContext2D) => { g.fillStyle = color; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'destination-out'; g.filter = blur > 0 ? `blur(${blur * k * 0.5}px)` : 'none'; g.drawImage(src, pad + x * k, pad + y * k); };
  if (s.tint) on((g) => { g.fillStyle = s.tint!.color; g.fillRect(0, 0, W, H); }, 'source-over', s.tint.amount);
  if (s.blendGrad) on((g) => { g.translate(pad, pad); const p = toGrad(g); g.setTransform(1, 0, 0, 1, 0, 0); if (!p) return; g.translate(pad, pad); g.fillStyle = p; g.fillRect(-pad, -pad, W, H); }, 'source-over', s.blendGrad.amount);
  if (s.pattern) { const q = s.pattern, d = Math.max(2, q.size * k); on((g) => { g.fillStyle = q.color; const R = Math.hypot(W, H) / 2; g.translate(W / 2, H / 2); g.rotate(rad(q.angle)); if (q.kind === 'half') g.fillRect(-R, 0, R * 2, R); else if (q.kind === 'stripes') for (let y = -R; y < R; y += d * 2) g.fillRect(-R, y, R * 2, d); else if (q.kind === 'squares') { for (let y = -R, j = 0; y < R; y += d, j++) for (let x = -R + (j % 2) * d; x < R; x += d * 2) g.fillRect(x, y, d, d); } else { g.beginPath(); for (let y = -R, j = 0; y < R; y += d, j++) for (let x = -R + (j % 2) * d; x < R; x += d * 2) { g.moveTo(x + d * 0.42, y); g.arc(x, y, d * 0.42, 0, 7); } g.fill(); } }, 'source-over', q.amount); }
  if (s.inner) on(edge(s.inner.color, s.inner.x, s.inner.y, s.inner.blur));
  if (s.bevel) { const a = rad(s.bevel.angle), d = s.bevel.size * 0.5, x = Math.cos(a) * d, y = Math.sin(a) * d; on(edge('#ffffff', x, y, s.bevel.size), 'screen', s.bevel.amount); on(edge('#000000', -x, -y, s.bevel.size), 'multiply', s.bevel.amount); }
  o.drawImage(top.canvas, 0, 0); drop(top); return { canvas: out, pad };
}

/* ---------- finished layers ---------- */
/** A layer drawn on its own, with the place it takes in the layer's box. */
export interface Sprite { canvas: HTMLCanvasElement; x: number; y: number; w: number; h: number }
interface Step { deps: unknown[]; sprite: Sprite }
const steps = new Map<string, Step>(); let size = 0; const MOST = 110e6; const area = (s: Step) => s.sprite.canvas.width * s.sprite.canvas.height;
const same = (a: unknown[], b: unknown[]) => a.length === b.length && a.every((x, i) => x === b[i]);
export function forget() { steps.clear(); size = 0; }
if (typeof document !== 'undefined') document.fonts?.addEventListener?.('loadingdone', forget);
/** Works a step out once and keeps it while nothing it depends on changes. */
export function once(key: string, deps: unknown[], keep: boolean, make: () => Sprite): Sprite {
  const old = steps.get(key); if (old && same(old.deps, deps)) { steps.delete(key); steps.set(key, old); return old.sprite; }
  const sprite = make(); if (!keep) return sprite; if (old) { size -= area(old); steps.delete(key); } const s = { deps, sprite }; steps.set(key, s); size += area(s);
  for (const [k, x] of steps) { if (size <= MOST || k === key) break; steps.delete(k); size -= area(x); } return sprite;
}
const REST = new Set(['x', 'y', 'rot', 'opacity', 'blend', 'name', 'hidden', 'locked', 'shadow', 'mask', 'cut', 'fade', 'styles', 'clip', 'nodes', 'comp', 'nums', 'drives', 'fns', 'rest', 'adjust', 'open', 'show']);
export const looks = (n: Node) => Object.entries(n).filter(([k]) => !REST.has(k)).map(([, v]) => v);
export const fancy = (n: Node, edit?: boolean, live?: Map<string, HTMLCanvasElement>) => !!graphOf(n, edit) || !!maskOn(n, live) || !!cutOn(n) || hasStyles(n.styles);
export interface Way { scale: number; edit?: boolean; live?: Map<string, HTMLCanvasElement>; extra: unknown[]; draw: (g: CanvasRenderingContext2D, k: number) => void; grad: (g: CanvasRenderingContext2D, s: NonNullable<Styles['blendGrad']>) => CanvasGradient; /** For layers with words: where each line goes, and how to write a piece of one. */ words?: { lines: () => { lines: Line[]; y: number }; write: (g: CanvasRenderingContext2D, text: string, s?: Piece['s']) => void } }
/** How finely a layer is drawn. In the editor in steps, so that zooming does not start all over each time. */
export function grain(n: Node, scale: number, edit?: boolean): number {
  let k = edit ? 2 ** (Math.ceil(Math.log2(Math.max(0.01, scale)) * 2 - 0.02) / 2) : scale; if (n.type === 'image') { const a = assets.get(n.asset); if (a?.w) k = Math.min(k, Math.max((a.w * (n.crop?.w ?? 1)) / n.w, (a.h * (n.crop?.h ?? 1)) / n.h)); } return Math.min(k, (edit ? 4096 : 8192) / Math.max(1, n.w, n.h));
}
/** The layer before its effects. */
export function plain(n: Node, k: number, e: Pick<Way, 'live' | 'extra' | 'draw'>): Sprite {
  const pad = n.type === 'image' ? 0 : Math.min(n.ink ? 4000 : 400, 0.15 * Math.max(n.w, n.h) + Math.max(n.strokeW * 1.5, reach(n)) + 2), live = !!e.live?.size && (n.type === 'group' || e.live.has(n.id));
  return once(`${n.id}@${k.toFixed(3)}:0`, [...looks(n), ...e.extra, ...(n.type === 'group' ? [n.x, n.y] : [])], !live, () => { const w = n.w + pad * 2, h = n.h + pad * 2, c = newCanvas(w * k, h * k), g = c.getContext('2d')!; g.scale(c.width / w, c.height / h); g.translate(pad, pad); e.draw(g, k); return { canvas: c, x: -pad, y: -pad, w, h }; });
}
export function finish(n: Node, e: Way): Sprite {
  const k = grain(n, e.scale, e.edit), id = `${n.id}@${k.toFixed(3)}`; let s = plain(n, k, e); const live = !!e.live?.size && (n.type === 'group' || e.live.has(n.id)), graph = graphOf(n, e.edit);
  if (graph) { const src = s; s = once(`${id}:1`, [src, n.nodes, n.comp, n.nums, n.drives, (restless(n) || (moment.len > 0 && flickers(n))) && moment.live, e.edit ? stateOf(n.id) : ''], !live, () => { const c = newCanvas(src.canvas.width, src.canvas.height); c.getContext('2d')!.drawImage(runGraph(src.canvas, c.width, c.height, graph), 0, 0, c.width, c.height); return { ...src, canvas: c }; }); }
  const m = maskOn(n, e.live), shape = cutOn(n), dressed = hasStyles(n.styles) && !(e.edit && preview.before); if (!m && !shape && !dressed) return s; const from = s;
  return once(`${id}:2`, [from, m, n.mask?.invert, n.mask?.density, n.mask?.feather, shape, shape && n.w, shape && n.h, dressed && n.styles, n.type === 'image' && n.crop], !live && !e.live?.has(`${n.id}:mask`), () => {
    let c = from.canvas; const kx = c.width / from.w; if (m || shape) { const d = newCanvas(c.width, c.height), g = d.getContext('2d')!; g.drawImage(c, 0, 0); g.scale(d.width / from.w, d.height / from.h); g.translate(-from.x, -from.y); if (m) cutMask(g, n, m); cutShape(g, n); c = d; }
    if (!dressed) return { ...from, canvas: c }; const r = dress(c, n.styles!, kx, (g) => { g.scale(kx, kx); g.translate(-from.x, -from.y); return n.styles!.blendGrad ? e.grad(g, n.styles!.blendGrad) : null; }, { x: -from.x, y: -from.y, w: n.w, h: n.h }), p = r.pad / kx; return { canvas: r.canvas, x: from.x - p, y: from.y - p, w: from.w + p * 2, h: from.h + p * 2 };
  });
}
