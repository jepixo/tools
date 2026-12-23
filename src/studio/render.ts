import { assets, newCanvas, pageShot } from './assets';
import { NO_ADJUST, boxOf, outline, rad, toD, type Adjust, type Field, type Gradient, type Node, type Page, type TableNode } from './model';
import { colName, show } from './sheet/formula';
import { flow, setType, type Line } from './text';

export interface Env { fields: Field[]; scale: number; ready: () => void; hide?: string | null; live?: Map<string, HTMLCanvasElement>; noSource?: boolean; edit?: boolean }
const paths = new WeakMap<object, Path2D>();
export function pathOf(n: Node): Path2D { let p = paths.get(n); if (!p) { p = new Path2D(toD(outline(n))); paths.set(n, p); } return p; }
export function gradient(c: CanvasRenderingContext2D, g: Gradient, w: number, h: number): CanvasGradient {
  const a = rad(g.angle), L = (Math.abs(Math.cos(a)) * w + Math.abs(Math.sin(a)) * h) / 2, x = w / 2, y = h / 2;
  const r = g.kind === 'radial' ? c.createRadialGradient(x, y, 0, x, y, Math.hypot(w, h) / 2) : c.createLinearGradient(x - Math.cos(a) * L, y - Math.sin(a) * L, x + Math.cos(a) * L, y + Math.sin(a) * L);
  g.stops.forEach((s) => r.addColorStop(Math.min(1, Math.max(0, s.at)), s.color)); return r;
}
export function filterCss(a: Partial<Adjust> | undefined, scale = 1): string {
  if (!a) return 'none'; const v = { ...NO_ADJUST, ...a }; const o: string[] = [];
  if (v.brightness !== 100) o.push(`brightness(${v.brightness}%)`); if (v.contrast !== 100) o.push(`contrast(${v.contrast}%)`); if (v.saturate !== 100) o.push(`saturate(${v.saturate}%)`); if (v.hue) o.push(`hue-rotate(${v.hue}deg)`);
  if (v.grayscale) o.push(`grayscale(${v.grayscale}%)`); if (v.sepia) o.push(`sepia(${v.sepia}%)`); if (v.invert) o.push(`invert(${v.invert}%)`); if (v.blur) o.push(`blur(${v.blur * scale}px)`); return o.join(' ') || 'none';
}
export function drawLines(c: CanvasRenderingContext2D, lines: Line[], s: { size: number; underline: boolean; strike: boolean }, x: number, y: number) {
  for (const l of lines) {
    if (l.words) l.words.forEach((w) => c.fillText(w.text, x + w.x, y + l.y)); else c.fillText(l.text, x + l.x, y + l.y);
    const t = Math.max(0.6, s.size / 16); if (l.w && s.underline) c.fillRect(x + l.x, y + l.y + s.size * 0.12, l.w, t); if (l.w && s.strike) c.fillRect(x + l.x, y + l.y - s.size * 0.27, l.w, t);
  }
}
export function cellBox(n: TableNode, r: number, c: number) { return { x: n.cols.slice(0, c).reduce((a, b) => a + b, 0), y: n.rows.slice(0, r).reduce((a, b) => a + b, 0), w: n.cols[c], h: n.rows[r] }; }
export function cellStyle(n: TableNode, r: number, c: number) { const k = n.cells[r][c]; const head = n.head && r === 0; return { ...n, weight: (k.bold ?? head ? 700 : n.weight) as 700, italic: k.italic ?? n.italic, align: k.align ?? n.align, color: k.color ?? (head ? n.headColor : '#293132'), bg: k.fill ?? (head ? n.headFill : null) }; }
function table(c: CanvasRenderingContext2D, n: TableNode, env: Env) {
  if (n.fill) { c.fillStyle = n.fill; c.fillRect(0, 0, n.w, n.h); }
  n.cells.forEach((row, r) => row.forEach((k, i) => {
    const b = cellBox(n, r, i), s = cellStyle(n, r, i); if (s.bg) { c.fillStyle = s.bg; c.fillRect(b.x, b.y, b.w, b.h); }
    const t = show(k.t, env.fields, n.cells, colName(i) + (r + 1)); if (!t) return;
    c.save(); c.beginPath(); c.rect(b.x, b.y, b.w, b.h); c.clip(); setType(c, s); const f = flow(t, s, b.w - n.pad * 2); c.fillStyle = s.color; drawLines(c, f.lines, s, b.x + n.pad, b.y + Math.max(1, (b.h - f.h) / 2)); c.restore();
  }));
  if (n.stroke && n.strokeW) { c.strokeStyle = n.stroke; c.lineWidth = n.strokeW; c.beginPath(); let x = 0, y = 0; [0, ...n.cols].forEach((w) => { x += w; c.moveTo(x, 0); c.lineTo(x, n.h); }); [0, ...n.rows].forEach((h) => { y += h; c.moveTo(0, y); c.lineTo(n.w, y); }); c.stroke(); }
}
/** Draws in the node's own box, origin at its top left. */
function body(c: CanvasRenderingContext2D, n: Node, env: Env) {
  switch (n.type) {
    case 'text': {
      const t = show(n.text, env.fields); setType(c, n); const f = flow(t, n, n.w, n.list); c.fillStyle = n.grad ? gradient(c, n.grad, n.w, n.h) : n.fill ?? 'transparent';
      const y = n.valign === 'middle' ? (n.h - f.h) / 2 : n.valign === 'bottom' ? n.h - f.h : 0; drawLines(c, f.lines, n, 0, y);
      if (n.stroke && n.strokeW) { c.strokeStyle = n.stroke; c.lineWidth = n.strokeW; c.lineJoin = 'round'; f.lines.forEach((l) => c.strokeText(l.text, l.x, y + l.y)); } return;
    }
    case 'image': {
      const src = env.live?.get(n.id) ?? assets.get(n.asset)?.canvas; if (!src) { c.fillStyle = '#eaeaea'; c.fillRect(0, 0, n.w, n.h); return; }
      c.save(); if (n.radius) c.clip(pathOf(n)); if (n.flipX || n.flipY) { c.translate(n.flipX ? n.w : 0, n.flipY ? n.h : 0); c.scale(n.flipX ? -1 : 1, n.flipY ? -1 : 1); }
      const k = n.crop ?? { x: 0, y: 0, w: 1, h: 1 }; const px = (n.w * env.scale) / (src.width * k.w); c.imageSmoothingEnabled = px < 4; c.imageSmoothingQuality = 'high';
      c.drawImage(src, k.x * src.width, k.y * src.height, k.w * src.width, k.h * src.height, 0, 0, n.w, n.h); c.restore();
      if (n.stroke && n.strokeW) { c.strokeStyle = n.stroke; c.lineWidth = n.strokeW; c.stroke(pathOf(n)); } return;
    }
    case 'table': return table(c, n, env);
    case 'field': {
      if (n.origin && !env.edit && !n.value) return;
      if (n.kind === 'check' || n.kind === 'radio') {
        if (!n.origin || env.edit) { c.fillStyle = n.origin ? 'rgba(33,150,243,.13)' : n.fill ?? '#fff'; c.strokeStyle = n.stroke ?? '#293132'; c.beginPath(); if (n.kind === 'radio') c.ellipse(n.w / 2, n.h / 2, n.w / 2, n.h / 2, 0, 0, 7); else c.rect(0, 0, n.w, n.h); c.fill(); if (!n.origin) c.stroke(); }
        if (n.value) { c.strokeStyle = c.fillStyle = '#293132'; c.beginPath(); if (n.kind === 'radio') { c.ellipse(n.w / 2, n.h / 2, n.w / 4, n.h / 4, 0, 0, 7); c.fill(); } else { c.lineWidth = Math.max(1, n.w / 9); c.lineCap = 'round'; c.moveTo(n.w * 0.22, n.h * 0.52); c.lineTo(n.w * 0.43, n.h * 0.74); c.lineTo(n.w * 0.8, n.h * 0.26); c.stroke(); } } return;
      }
      if (!n.origin) { c.fillStyle = n.fill ?? 'transparent'; c.fillRect(0, 0, n.w, n.h); if (n.stroke) { c.strokeStyle = n.stroke; c.lineWidth = n.strokeW; c.strokeRect(0, 0, n.w, n.h); } } else if (env.edit) { c.fillStyle = 'rgba(33,150,243,.13)'; c.fillRect(0, 0, n.w, n.h); }
      const st = { font: 'Helvetica', size: n.size, weight: 400 as const, italic: false, underline: false, strike: false, align: 'left' as const, line: 1.2, letter: 0, word: 0 }; const t = n.value || (env.edit && !n.origin ? n.key : ''); if (!t) return;
      setType(c, st); c.fillStyle = n.value ? '#000' : '#8b9394'; c.save(); c.beginPath(); c.rect(0, 0, n.w, n.h); c.clip(); const f = flow(t, st, n.multiline ? n.w - 4 : null); drawLines(c, f.lines, st, 2, n.multiline ? 2 : (n.h - f.h) / 2); c.restore(); return;
    }
    case 'redact': c.fillStyle = '#000'; c.fillRect(0, 0, n.w, n.h); return;
    case 'group': return;
    default: {
      const p = pathOf(n); if (n.fill || n.grad) { c.fillStyle = n.grad ? gradient(c, n.grad, n.w, n.h) : n.fill!; c.fill(p, n.type === 'path' && n.evenodd ? 'evenodd' : 'nonzero'); }
      if (n.stroke && n.strokeW) {
        if (n.fill || n.grad) c.shadowColor = 'transparent'; c.strokeStyle = n.stroke; c.lineWidth = n.strokeW; c.lineCap = n.type === 'path' ? 'round' : 'butt'; c.lineJoin = n.type === 'path' ? 'round' : 'miter'; if (n.dash?.length) c.setLineDash(n.dash); c.stroke(p); c.setLineDash([]);
        if (n.type === 'path' && n.arrow) { const h = arrowHead(n.subs[0].pts, n.strokeW); if (h) { c.fillStyle = n.stroke; c.beginPath(); h.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fill(); } }
      }
    }
  }
}
export function arrowHead(p: { x: number; y: number; ix?: number; iy?: number; ox?: number; oy?: number }[], sw: number): [number, number][] | null {
  if (p.length < 2) return null; const b = p[p.length - 1], q = p[p.length - 2]; const a = Math.atan2(b.y - (b.iy ?? q.oy ?? q.y), b.x - (b.ix ?? q.ox ?? q.x)), L = 6 + sw * 3.2;
  return [[b.x + Math.cos(a) * L * 0.35, b.y + Math.sin(a) * L * 0.35], [b.x - Math.cos(a - 0.5) * L, b.y - Math.sin(a - 0.5) * L], [b.x - Math.cos(a + 0.5) * L, b.y - Math.sin(a + 0.5) * L]];
}
export const op = (b: Node['blend']): GlobalCompositeOperation => (b === 'normal' ? 'source-over' : b);
export function drawNode(c: CanvasRenderingContext2D, n: Node, env: Env) {
  if (n.hidden || env.hide === n.id) return;
  if (n.type === 'group') {
    if (n.opacity >= 1 && n.blend === 'normal' && !n.shadow) { n.kids.forEach((k) => drawNode(c, k, env)); return; }
    const o = newCanvas(c.canvas.width, c.canvas.height), oc = o.getContext('2d')!; oc.setTransform(c.getTransform()); n.kids.forEach((k) => drawNode(oc, k, env));
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = n.opacity; c.globalCompositeOperation = op(n.blend); if (n.shadow) shade(c, n, env.scale); c.drawImage(o, 0, 0); c.restore(); return;
  }
  c.save(); c.globalAlpha *= n.opacity; c.globalCompositeOperation = op(n.blend); if (n.rot) { c.translate(n.x + n.w / 2, n.y + n.h / 2); c.rotate(rad(n.rot)); c.translate(-n.w / 2, -n.h / 2); } else c.translate(n.x, n.y);
  if (n.adjust) c.filter = filterCss(n.adjust, env.scale); if (n.shadow) shade(c, n, env.scale); body(c, n, env); c.restore();
}
function shade(c: CanvasRenderingContext2D, n: Node, k: number) { const s = n.shadow!; c.shadowColor = s.color; c.shadowBlur = s.blur * k; c.shadowOffsetX = s.x * k; c.shadowOffsetY = s.y * k; }
/** Page background, opened PDF page, then layers. The context is already in page units. */
export function drawPage(c: CanvasRenderingContext2D, p: Page, env: Env, clip = true) {
  c.save(); if (clip) { c.beginPath(); c.rect(0, 0, p.w, p.h); c.clip(); }
  if (p.bg) { c.fillStyle = p.bg; c.fillRect(0, 0, p.w, p.h); }
  if (p.src && !env.noSource) { const s = pageShot(p.src.asset, p.src.index, p.src.rot, env.scale, env.ready); if (s) c.drawImage(s, 0, 0, p.w, p.h); }
  p.nodes.forEach((n) => drawNode(c, n, env)); c.restore();
}
/** Final-quality raster of a page, waiting for its PDF page to be drawn. */
export async function rasterPage(p: Page, fields: Field[], scale: number, transparent = false): Promise<HTMLCanvasElement> {
  const o = newCanvas(p.w * scale, p.h * scale), c = o.getContext('2d', { willReadFrequently: true })!; c.scale(o.width / p.w, o.height / p.h);
  if (p.bg && !transparent) { c.fillStyle = p.bg; c.fillRect(0, 0, p.w, p.h); }
  if (p.src) { const { shootPage } = await import('./assets'); const s = await shootPage(p.src.asset, p.src.index, p.src.rot, scale); if (s) c.drawImage(s.canvas, 0, 0, p.w, p.h); }
  p.nodes.forEach((n) => drawNode(c, n, { fields, scale, ready: () => {} })); return o;
}
export function rasterNodes(nodes: Node[], fields: Field[], scale: number, pad = 0): { canvas: HTMLCanvasElement; x: number; y: number; w: number; h: number } {
  const bs = nodes.map(boxOf); const x = Math.min(...bs.map((b) => b.x)) - pad, y = Math.min(...bs.map((b) => b.y)) - pad, w = Math.max(...bs.map((b) => b.x + b.w)) + pad - x, h = Math.max(...bs.map((b) => b.y + b.h)) + pad - y;
  const canvas = newCanvas(w * scale, h * scale), c = canvas.getContext('2d', { willReadFrequently: true })!; c.scale(canvas.width / w, canvas.height / h); c.translate(-x, -y); nodes.forEach((n) => drawNode(c, n, { fields, scale, ready: () => {} })); return { canvas, x, y, w, h };
}
