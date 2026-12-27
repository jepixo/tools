import { assets, newCanvas, pageShot } from './assets';
import { NO_ADJUST, boxOf, unionBox, outline, rad, scaleSubs, toD, turned, type Adjust, type Field, type Gradient, type Node, type Page, type Rect, type TableNode, type TextNode } from './model';
import { cutMask, cutOn, cutShape, drop, fancy, finish, grab, graphOf, maskOn, plain, preview, runGraph } from './fx';
import { acting, drawShow } from './show';
import { colName, formed, show } from './sheet/formula';
import { moment } from './time';
import { mix, odd, reach as soFar, touches } from './mix';
import { lineOf, reach, walkOn } from './line';
import { cellsOf, edgesOf, gridOf } from './cells';
import { behind, flow, setType, type Line, type Piece } from './text';
import { drawInk } from './strokes';
import { touched } from '../tools/video/grader';
import { onPage } from '../tools/media/links';

export interface Env { fields: Field[]; scale: number; ready: () => void; hide?: string | null; live?: Map<string, HTMLCanvasElement>; noSource?: boolean; edit?: boolean; /** The part of the picture that is wanted, in its own pixels. */ area?: Rect }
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
/** A stretch with a look of its own. */
export function drawPiece(c: CanvasRenderingContext2D, w: Piece, x: number, y: number) { const s = w.s!, by = y - s.up, W = w.w ?? 0, t = Math.max(0.6, s.size / 16); c.save(); if (s.back) { const f = c.fillStyle; c.fillStyle = s.back; c.fillRect(x + w.x, by - s.size * 0.92, W, s.size * 1.2); c.fillStyle = f; } setType(c, s); if (s.fill) c.fillStyle = s.fill; c.fillText(w.text, x + w.x, by); if (s.underline) c.fillRect(x + w.x, by + s.size * 0.12, W, t); if (s.strike) c.fillRect(x + w.x, by - s.size * 0.27, W, t); c.restore(); }
export function drawLines(c: CanvasRenderingContext2D, lines: Line[], s: { size: number; underline: boolean; strike: boolean }, x: number, y: number) {
  for (const l of lines) {
    if (l.words?.[0]?.s) { l.words.forEach((w) => drawPiece(c, w, x, y + l.y)); continue; }
    if (l.words) l.words.forEach((w) => c.fillText(w.text, x + w.x, y + l.y)); else c.fillText(l.text, x + l.x, y + l.y);
    const t = Math.max(0.6, s.size / 16); if (l.w && s.underline) c.fillRect(x + l.x, y + l.y + s.size * 0.12, l.w, t); if (l.w && s.strike) c.fillRect(x + l.x, y + l.y - s.size * 0.27, l.w, t);
  }
}
export { cellBox, cellStyle } from './cells';
function table(c: CanvasRenderingContext2D, n: TableNode, env: Env) {
  if (n.fill) { c.fillStyle = n.fill; c.fillRect(0, 0, n.w, n.h); }
  const m = c.getTransform(), view = env.edit && !m.b && !m.c && m.a > 0 ? { x: ((env.area?.x ?? 0) - m.e) / m.a, y: ((env.area?.y ?? 0) - m.f) / m.d, w: (env.area?.w ?? c.canvas.width) / m.a, h: (env.area?.h ?? c.canvas.height) / m.d } : undefined; if (view && (view.x > n.w || view.y > n.h || view.x + view.w < 0 || view.y + view.h < 0)) return;
  const grid = () => { if (!n.stroke || !n.strokeW) return; c.strokeStyle = n.stroke; c.lineWidth = n.strokeW; c.beginPath(); for (const [a, b, x, y] of gridOf(n, view)) { c.moveTo(a, b); c.lineTo(x, y); } c.stroke(); }; if (n.sheet) grid();
  const all = [...cellsOf(n, env.fields, view)]; for (const p of all) if (p.s.bg) { c.fillStyle = p.s.bg; c.fillRect(p.box.x, p.box.y, p.box.w, p.box.h); }
  for (const p of all) if (p.bar) { c.fillStyle = p.bar.color; c.fillRect(p.bar.x, p.bar.y, p.bar.w, p.bar.h); }
  for (const p of all) { if (!p.t) continue; c.save(); c.beginPath(); c.rect(p.clip.x, p.clip.y, p.clip.w, p.clip.h); c.clip(); setType(c, p.s); c.fillStyle = p.s.color; drawLines(c, p.lines, p.s, p.x, p.y); c.restore(); }
  if (!n.sheet) grid(); for (const p of all) for (const e of edgesOf(p)) { c.save(); c.strokeStyle = e.color; c.lineWidth = e.w; if (e.dash) c.setLineDash(e.dash); c.beginPath(); c.moveTo(e.l[0], e.l[1]); c.lineTo(e.l[2], e.l[3]); c.stroke(); c.restore(); }
}
/** Draws in the node's own box, origin at its top left. */
/** Letters that stand on a line. */
function onLine(c: CanvasRenderingContext2D, n: TextNode, t: string) {
  const a = n.along!, kx = n.w / a.w, ky = n.h / a.h, sub = scaleSubs(a.subs, kx, ky)[0]; if (!sub) return; const way = walkOn(a.flip ? turned(sub) : sub), text = t.replace(/\n/g, ' '), chars = [...text], upTo = (i: number) => c.measureText(chars.slice(0, i).join('')).width, all = upTo(chars.length), room = way.long - all;
  let at = (a.from ?? 0) * way.long + (n.align === 'center' ? room / 2 : n.align === 'right' ? room : 0); c.fillStyle = n.fill ?? 'transparent'; if (n.grad) c.fillStyle = gradient(c, n.grad, n.w, n.h); const wide = n.align === 'justify' && chars.length > 1 ? room / (chars.length - 1) : 0;
  chars.forEach((ch, i) => { const x = upTo(i), w = upTo(i + 1) - x; let m = at + x + wide * i + w / 2; if (sub.closed) m = ((m % way.long) + way.long) % way.long; else if (m < -0.5 || m > way.long + 0.5) return; const p = way.at(m); c.save(); c.translate(p.x, p.y); c.rotate(p.a); c.fillText(ch, -w / 2, -(a.lift ?? 0)); if (n.stroke && n.strokeW) { c.strokeStyle = n.stroke; c.lineWidth = n.strokeW; c.lineJoin = 'round'; c.strokeText(ch, -w / 2, -(a.lift ?? 0)); } c.restore(); }); at = 0;
}
function body(c: CanvasRenderingContext2D, n: Node, env: Env) {
  switch (n.type) {
    case 'text': {
      const ask = n.hint && env.edit && !n.text ? n.hint : '', t = ask || show(n.text, env.fields); setType(c, n); if (ask) c.globalAlpha *= 0.45; if (n.along) return onLine(c, n, t); for (const b of behind(n)) { c.fillStyle = b.fill; c.fillRect(b.x, b.y, b.w, b.h); } const f = flow(t, n, n.w, n.list); c.fillStyle = n.grad ? gradient(c, n.grad, n.w, n.h) : n.fill ?? 'transparent';
      const y = n.valign === 'middle' ? (n.h - f.h) / 2 : n.valign === 'bottom' ? n.h - f.h : 0; drawLines(c, f.lines, n, 0, y);
      if (n.stroke && n.strokeW) { c.strokeStyle = n.stroke; c.lineWidth = n.strokeW; c.lineJoin = 'round'; f.lines.forEach((l) => (l.words ?? [l as Piece]).forEach((w) => { if (w.s) setType(c, w.s); c.strokeText(w.text, w.x, y + l.y - (w.s?.up ?? 0)); })); } return;
    }
    case 'image': {
      const src = env.live?.get(n.id) ?? assets.get(n.asset)?.canvas; if (!src) { if (n.hint && !env.edit) return; c.fillStyle = '#eaeaea'; c.fillRect(0, 0, n.w, n.h); return; }
      c.save(); if (n.radius) c.clip(pathOf(n)); if (n.flipX || n.flipY) { c.translate(n.flipX ? n.w : 0, n.flipY ? n.h : 0); c.scale(n.flipX ? -1 : 1, n.flipY ? -1 : 1); }
      const k = n.crop ?? { x: 0, y: 0, w: 1, h: 1 }; const px = (n.w * env.scale) / (src.width * k.w); c.imageSmoothingEnabled = px < 4; c.imageSmoothingQuality = 'high';
      c.drawImage(src, k.x * src.width, k.y * src.height, k.w * src.width, k.h * src.height, 0, 0, n.w, n.h); c.restore();
      if (n.stroke && n.strokeW) { ink(c, n, env.scale); } return;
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
    case 'group': case 'adjust': return;
    default: {
      const p = pathOf(n); if (n.fill || n.grad) { c.fillStyle = n.grad ? gradient(c, n.grad, n.w, n.h) : n.fill!; c.fill(p, n.type === 'path' && n.evenodd ? 'evenodd' : 'nonzero'); }
      if (n.stroke && n.strokeW) {
        if (n.fill || n.grad) c.shadowColor = 'transparent'; ink(c, n, env.scale);
      }
    }
  }
}
const fills = new WeakMap<object, Path2D>();
/** The outline of a shape. */
function ink(c: CanvasRenderingContext2D, n: Node, scale: number) {
  if (n.ink) { drawInk(c, n, scale); return; }
  const l = lineOf(n); if (!l) return; c.save(); if (l.keep) { if (l.keep === 'in') c.clip(pathOf(n), n.type === 'path' && n.evenodd ? 'evenodd' : 'nonzero'); else { const p = new Path2D(), m = n.strokeW * 12 + 10; p.rect(-m, -m, n.w + m * 2, n.h + m * 2); p.addPath(pathOf(n)); c.clip(p, 'evenodd'); } }
  if (l.width) { c.strokeStyle = n.stroke!; c.lineWidth = l.width; c.lineCap = l.cap; c.lineJoin = l.join; if (l.dash) { c.setLineDash(l.dash); c.lineDashOffset = l.shift; } c.stroke(pathOf(n)); }
  if (l.fill) { let p = fills.get(l); if (!p) { p = new Path2D(toD(l.fill)); fills.set(l, p); } c.fillStyle = n.stroke!; c.fill(p); } c.restore();
}
export function arrowHead(p: { x: number; y: number; ix?: number; iy?: number; ox?: number; oy?: number }[], sw: number): [number, number][] | null {
  if (p.length < 2) return null; const b = p[p.length - 1], q = p[p.length - 2]; const a = Math.atan2(b.y - (b.iy ?? q.oy ?? q.y), b.x - (b.ix ?? q.ox ?? q.x)), L = 6 + sw * 3.2;
  return [[b.x + Math.cos(a) * L * 0.35, b.y + Math.sin(a) * L * 0.35], [b.x - Math.cos(a - 0.5) * L, b.y - Math.sin(a - 0.5) * L], [b.x - Math.cos(a + 0.5) * L, b.y - Math.sin(a + 0.5) * L]];
}
export const op = (b: Node['blend']): GlobalCompositeOperation => (b === 'normal' ? 'source-over' : (b as GlobalCompositeOperation));
/** A paragraph that is being written in keeps its sign, its bar and what lies behind it. */
const blank = (n: TextNode): TextNode => ({ ...n, text: ' ', marks: undefined, underline: false, strike: false });
export function drawNode(c: CanvasRenderingContext2D, n: Node, env: Env) {
  if (n.hidden) return; if (env.hide === n.id) { if (n.type !== 'text' || !n.block) return; n = blank(n); env = { ...env, hide: null }; }
  if (n.type === 'adjust') return tune(c, n, env);
  if (odd(n)) { const o = grab(c.canvas.width, c.canvas.height); o.setTransform(c.getTransform()); drawNode(o, { ...n, opacity: 1, blend: 'normal', fade: undefined } as Node, env); mix(c, o, n, touches(c, n)); drop(o); return; }
  const rich = fancy(n, env.edit, env.live), moves = env.edit && moment.peek ? moment.peek(n) : env.edit && !moment.cues && !moment.playing && !moment.live ? null : acting(n);
  if (n.type === 'group' && !rich && !moves) {
    if (n.reel && env.edit && moment.onion && !moment.playing) through(c, n, env);
    if (n.opacity >= 1 && n.blend === 'normal' && !n.shadow && !n.kids.some((k) => k.type === 'adjust')) { drawNodes(c, n.kids, env); return; }
    const oc = grab(c.canvas.width, c.canvas.height); oc.setTransform(c.getTransform()); drawNodes(oc, n.kids, env); lay(c, oc, n, env); return;
  }
  c.save(); c.globalAlpha *= n.opacity; c.globalCompositeOperation = op(n.blend); if (n.rot) { c.translate(n.x + n.w / 2, n.y + n.h / 2); c.rotate(rad(n.rot)); c.translate(-n.w / 2, -n.h / 2); } else c.translate(n.x, n.y);
  if (n.adjust) c.filter = filterCss(n.adjust, env.scale); if (n.shadow) shade(c, n, env.scale);
  if (moves?.gone) { c.restore(); return; } if (moves) drawShow(c, n, way(n, env), moves, n.adjust ? filterCss(n.adjust, env.scale) : ''); else if (rich) { const s = finish(n, way(n, env)); c.imageSmoothingEnabled = (s.w * env.scale) / s.canvas.width < 4; c.imageSmoothingQuality = 'high'; c.drawImage(s.canvas, s.x, s.y, s.w, s.h); } else body(c, n, env); c.restore();
}
/** Puts what was drawn on another canvas of the same size down as one layer. */
function lay(c: CanvasRenderingContext2D, o: CanvasRenderingContext2D, n: Node, env: Env) { if (odd(n)) { let q = o; if (n.shadow) { q = grab(o.canvas.width, o.canvas.height); shade(q, n, env.scale); q.drawImage(o.canvas, 0, 0); drop(o); } mix(c, q, n, touches(c, n)); drop(q); return; } c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = n.opacity; c.globalCompositeOperation = op(n.blend); if (n.shadow) shade(c, n, env.scale); c.drawImage(o.canvas, 0, 0); c.restore(); drop(o); }
const inside = (n: Node, env: Env) => (g: CanvasRenderingContext2D, k: number) => { if (n.type !== 'group') return body(g, n, { ...env, scale: k }); g.translate(-n.x, -n.y); drawNodes(g, n.kids, { ...env, scale: k }); };
/** What the formulas in a layer say right now, so that its picture is drawn anew when they say something else. */
const told = (n: Node, fields: Field[]): string => (n.type === 'text' ? (formed(n.text) ? show(n.text, fields) : '') : n.type === 'group' ? n.kids.map((k) => told(k, fields)).join('') : n.type === 'table' && n.cells.some((r) => r.some((c) => formed(c.t))) ? n.cells.map((r, y) => r.map((c, x) => (formed(c.t) ? show(c.t, fields, n.cells, colName(x) + (y + 1)) : '')).join('\t')).join('\n') : '');
const way = (n: Node, env: Env) => ({ scale: env.scale, edit: env.edit, live: env.live, extra: n.type === 'group' ? [env.fields, told(n, env.fields), env.hide, env.edit && JSON.stringify(preview)] : n.type === 'text' || n.type === 'table' ? [env.fields, told(n, env.fields)] : [], draw: inside(n, env), ...(n.type === 'text' && !n.along && { words: { lines: () => { const f = flow(show(n.text, env.fields), n, n.w, n.list); return { lines: f.lines, y: n.valign === 'middle' ? (n.h - f.h) / 2 : n.valign === 'bottom' ? n.h - f.h : 0 }; }, write: (g: CanvasRenderingContext2D, text: string, s?: Piece['s']) => { setType(g, s ?? n); g.fillStyle = n.grad ? gradient(g, n.grad, n.w, n.h) : n.fill ?? 'transparent'; const w = g.measureText(text).width; drawLines(g, [{ text, x: 0, y: 0, w, ...(s && { words: [{ text, x: 0, w, s }] }) }], n, 0, 0); if (n.stroke && n.strokeW) { g.strokeStyle = n.stroke; g.lineWidth = n.strokeW; g.lineJoin = 'round'; g.strokeText(text, 0, 0); } } } }), grad: (g: CanvasRenderingContext2D, s: { grad: Gradient }) => gradient(g, s.grad, n.w, n.h) });
/** A layer without its effects, at most `max` pixels large. */
export function bare(n: Node, fields: Field[], max: number) { const k = Math.min(max / Math.max(1, n.w, n.h), n.type === 'image' ? (assets.get(n.asset)?.w ?? n.w) / n.w : 4), env: Env = { fields, scale: k, ready: () => {} }; return plain(n, k, way(n, env)); }
/** Layers from bottom to top. One marked `clip` shows only on the layer beneath, and those stay together. */
export function drawNodes(c: CanvasRenderingContext2D, nodes: Node[], env: Env) {
  for (let i = 0; i < nodes.length; i++) {
    const n = nodes[i]; let j = i + 1; if (n.type !== 'adjust') while (nodes[j]?.clip) j++; const on = nodes.slice(i + 1, j).filter((k) => !k.hidden); i = j - 1; if (n.hidden || (env.hide === n.id && !on.length && !n.block)) continue; if (!on.length) { drawNode(c, n, env); continue; }
    const t = c.getTransform(), W = c.canvas.width, H = c.canvas.height, a = grab(W, H), shape = grab(W, H); a.setTransform(t); drawNode(a, { ...n, opacity: 1, blend: 'normal', fade: undefined, shadow: undefined } as Node, env); shape.drawImage(a.canvas, 0, 0);
    for (const k of on) { if (k.type === 'adjust') { tune(a, k, env); continue; } const f = grab(W, H); f.setTransform(t); drawNode(f, { ...k, opacity: 1, blend: 'normal', fade: undefined } as Node, env); f.setTransform(1, 0, 0, 1, 0, 0); f.globalCompositeOperation = 'destination-in'; f.drawImage(shape.canvas, 0, 0); if (odd(k)) { mix(a, f, k, touches(a, k)); drop(f); continue; } a.save(); a.setTransform(1, 0, 0, 1, 0, 0); a.globalAlpha = k.opacity; a.globalCompositeOperation = op(k.blend); a.drawImage(f.canvas, 0, 0); a.restore(); drop(f); }
    drop(shape); lay(c, a, n, env);
  }
}
/** Changes everything drawn so far on this canvas, which holds nothing but the layers beneath. */
function tune(c: CanvasRenderingContext2D, n: Node, env: Env) {
  const g = graphOf(n, env.edit), css = n.adjust && !(env.edit && preview.before) ? filterCss(n.adjust, env.scale) : 'none'; if (!g && css === 'none') return; const t = c.getTransform(), x = Math.round(t.a * n.x + t.e), y = Math.round(t.d * n.y + t.f), w = Math.max(1, Math.round(t.a * n.w)), h = Math.max(1, Math.round(t.d * n.h));
  const was = grab(w, h); was.drawImage(c.canvas, -x, -y); const now = grab(w, h); now.filter = css; now.drawImage(g ? fresh(was.canvas, w, h, g) : was.canvas, 0, 0, w, h); now.filter = 'none'; const m = maskOn(n, env.live); if (m || cutOn(n)) { now.scale(w / n.w, h / n.h); if (m) cutMask(now, n, m); cutShape(now, n); }
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.shadowColor = 'transparent';
  if (odd(n)) { const q = grab(c.canvas.width, c.canvas.height); q.drawImage(now.canvas, x, y); mix(c, q, n, { x: Math.max(0, x), y: Math.max(0, y), w: Math.min(c.canvas.width, x + w) - Math.max(0, x), h: Math.min(c.canvas.height, y + h) - Math.max(0, y) }); drop(q); c.globalCompositeOperation = 'destination-in'; c.drawImage(was.canvas, x, y); }
  else if (!m && !cutOn(n) && n.opacity >= 1 && n.blend === 'normal') { c.clearRect(x, y, w, h); c.globalAlpha = 1; c.drawImage(now.canvas, x, y); }
  else { c.globalAlpha = n.opacity; c.globalCompositeOperation = n.blend === 'normal' ? 'source-atop' : op(n.blend); c.drawImage(now.canvas, x, y); if (n.blend !== 'normal') { c.globalAlpha = 1; c.globalCompositeOperation = 'destination-in'; c.drawImage(was.canvas, x, y); } }
  c.restore(); drop(was); drop(now);
}
const fresh = (src: HTMLCanvasElement, w: number, h: number, g: NonNullable<ReturnType<typeof graphOf>>) => { touched(src); return runGraph(src, w, h, g); };
/** Whether something on the page needs to see all of it at once. */
const heavies = new WeakMap<Node[], boolean>(); const heavy = (l: Node[]): boolean => { let r = heavies.get(l); if (r === undefined) { r = l.some((n) => !n.hidden && (n.type === 'adjust' || odd(n) || (n.type === 'group' && heavy(n.kids)))); heavies.set(l, r); } return r; };
let whole: { deps: unknown[]; canvas: HTMLCanvasElement } | undefined;
/** The layers beneath one, as they look together. */
export function beneath(p: Page, id: string, fields: Field[], max: number): HTMLCanvasElement {
  const k = Math.min(1, max / Math.max(p.w, p.h)), o = newCanvas(p.w * k, p.h * k), c = o.getContext('2d')!, env: Env = { fields, scale: k, ready: () => {} }; c.scale(o.width / p.w, o.height / p.h); const at = (l: Node[]): Node[] | null => { for (let i = 0; i < l.length; i++) { const n = l[i]; if (n.id === id) return l.slice(0, i); if (n.type === 'group') { const r = at(n.kids); if (r) return r; } } return null; };
  const list = at(p.nodes) ?? p.nodes; if (p.bg) { c.fillStyle = p.bg; c.fillRect(0, 0, p.w, p.h); } drawNodes(c, list, env); return o;
}
function shade(c: CanvasRenderingContext2D, n: Node, k: number) { const s = n.shadow!; c.shadowColor = s.color; c.shadowBlur = s.blur * k; c.shadowOffsetX = s.x * k; c.shadowOffsetY = s.y * k; }
/** Page background, opened PDF page, then layers. The context is already in page units. */
/** The frames before and after the one on show, faint and tinted. */
function through(c: CanvasRenderingContext2D, g: Extract<Node, { type: 'group' }>, env: Env) {
  const at = g.kids.findIndex((k) => !k.hidden); if (at < 0) return; for (let i = moment.onion; i > 0; i--) for (const d of [-i, i]) { const k = g.kids[at + d]; if (!k) continue; const o = grab(c.canvas.width, c.canvas.height); o.setTransform(c.getTransform()); drawNode(o, { ...k, hidden: undefined } as Node, env); o.setTransform(1, 0, 0, 1, 0, 0); o.globalCompositeOperation = 'source-atop'; o.globalAlpha = 0.7; o.fillStyle = d < 0 ? '#e03131' : '#3fa0ff'; o.fillRect(0, 0, o.canvas.width, o.canvas.height); c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 0.34 / i; c.drawImage(o.canvas, 0, 0); c.restore(); drop(o); }
}
export function drawPage(c: CanvasRenderingContext2D, p: Page, env: Env, clip = true) { onPage(p.id, () => paintPage(c, p, env, clip)); }
function paintPage(c: CanvasRenderingContext2D, p: Page, env: Env, clip: boolean) {
  moment.onion = env.edit ? p.time?.onion ?? 0 : 0; moment.len = p.time?.len ?? 0;
  c.save(); if (clip) { c.beginPath(); c.rect(0, 0, p.w, p.h); c.clip(); }
  if (p.bg) { c.fillStyle = p.bg; c.fillRect(0, 0, p.w, p.h); }
  if (p.src && !env.noSource) { const s = pageShot(p.src.asset, p.src.index, p.src.rot, env.scale, env.ready); if (s) c.drawImage(s, 0, 0, p.w, p.h); }
  if (heavy(p.nodes)) {
    // Beside the pages there is no edge: the picture is as large as what lies there.
    const r = p.loose ? unionBox(p.nodes) : { x: 0, y: 0, w: p.w, h: p.h }; if (p.loose) { const m = 60 + 0.1 * Math.max(r.w, r.h); r.x -= m; r.y -= m; r.w += m * 2; r.h += m * 2; }
    // Of a spreadsheet only what shows is made, however far it goes on.
    const a = env.area, m0 = c.getTransform(); if (a) { r.x = (a.x - m0.e) / m0.a; r.y = (a.y - m0.f) / m0.d; r.w = a.w / m0.a; r.h = a.h / m0.d; }
    const k = a ? env.scale : Math.min(2 ** (Math.ceil(Math.log2(Math.max(0.01, env.scale)) * 2 - 0.02) / 2), Math.max(p.loose ? 0 : 1, 4096 / Math.max(r.w, r.h))), deps = [p, k, (p.time || moment.cues) && moment.live, !!moment.cues, env.edit && moment.peek && performance.now(), env.fields, env.hide, env.edit && JSON.stringify(preview), !!env.noSource, ...(a ? [r.x, r.y, r.w, r.h] : [])]; let o = whole;
    if (!o || env.live?.size || o.deps.length !== deps.length || o.deps.some((d, i) => d !== deps[i])) { const canvas = newCanvas(r.w * k, r.h * k), g = canvas.getContext('2d')!; g.scale(canvas.width / r.w, canvas.height / r.h); g.translate(-r.x, -r.y); if (p.bg) { g.fillStyle = p.bg; g.fillRect(0, 0, p.w, p.h); } if (p.src && !env.noSource) { const s = pageShot(p.src.asset, p.src.index, p.src.rot, k, () => { whole = undefined; env.ready(); }); if (s) g.drawImage(s, 0, 0, p.w, p.h); } drawNodes(g, p.nodes, { ...env, scale: k, area: undefined }); o = { deps, canvas }; if (!env.live?.size) whole = o; }
    c.imageSmoothingQuality = 'high'; c.imageSmoothingEnabled = env.scale / k < 4; c.drawImage(o.canvas, r.x, r.y, r.w, r.h); c.restore(); return;
  }
  drawNodes(c, p.nodes, env); c.restore();
}
/** Final-quality raster of a page, waiting for its PDF page to be drawn. */
export async function rasterPage(p: Page, fields: Field[], scale: number, transparent = false, /** Part of a film: what moves by itself is shown on its way, not at rest. */ film = false): Promise<HTMLCanvasElement> {
  const o = newCanvas(p.w * scale, p.h * scale), c = o.getContext('2d', { willReadFrequently: true })!; c.scale(o.width / p.w, o.height / p.h);
  if (p.bg && !transparent) { c.fillStyle = p.bg; c.fillRect(0, 0, p.w, p.h); }
  if (p.src) { const { shootPage } = await import('./assets'); const s = await shootPage(p.src.asset, p.src.index, p.src.rot, scale); if (s) c.drawImage(s.canvas, 0, 0, p.w, p.h); }
  const len = moment.len; moment.len = film ? p.time?.len ?? 0 : 0; drawNodes(c, p.nodes, { fields, scale, ready: () => {} }); moment.len = len; return o;
}
/** The box all of these layers paint in: their own boxes, and as much more as brushes, shadows and outlines really cover. */
export function paintedBox(nodes: Node[], fields: Field[]): Rect {
  let pad = 2, sum = 0; const far = (l: Node[], more: number) => { for (const n of l) { const r = more + soFar(n); sum = Math.max(sum, r); if (n.type === 'group') far(n.kids, r); } }; far(nodes, 0); pad += Math.min(4000, sum);
  const box = unionBox(nodes), k = Math.min(1, 1400 / (Math.max(box.w, box.h) + pad * 2)), r = rasterNodes(nodes, fields, k, pad), { width: W, height: H } = r.canvas, d = r.canvas.getContext('2d')!.getImageData(0, 0, W, H).data; let l = W, t = H, e = -1, b = -1;
  for (let y = 0, i = 3; y < H; y++) for (let x = 0; x < W; x++, i += 4) if (d[i] > 2) { if (x < l) l = x; if (x > e) e = x; if (y < t) t = y; b = y; }
  if (e < 0) return box; const u = r.w / W, v = r.h / H, x0 = Math.min(box.x, r.x + l * u - (l * u + r.x < box.x ? 1 : 0)), y0 = Math.min(box.y, r.y + t * v - (t * v + r.y < box.y ? 1 : 0)), x1 = Math.max(box.x + box.w, r.x + (e + 1) * u), y1 = Math.max(box.y + box.h, r.y + (b + 1) * v);
  return { x: Math.floor(x0), y: Math.floor(y0), w: Math.ceil(x1) - Math.floor(x0), h: Math.ceil(y1) - Math.floor(y0) };
}
export function rasterNodes(nodes: Node[], fields: Field[], scale: number, pad = 0): { canvas: HTMLCanvasElement; x: number; y: number; w: number; h: number } {
  const bs = nodes.map(boxOf); const x = Math.min(...bs.map((b) => b.x)) - pad, y = Math.min(...bs.map((b) => b.y)) - pad, w = Math.max(...bs.map((b) => b.x + b.w)) + pad - x, h = Math.max(...bs.map((b) => b.y + b.h)) + pad - y;
  const canvas = newCanvas(w * scale, h * scale), c = canvas.getContext('2d', { willReadFrequently: true })!; c.scale(canvas.width / w, canvas.height / h); c.translate(-x, -y); const len = moment.len; moment.len = 0; drawNodes(c, nodes, { fields, scale, ready: () => {} }); moment.len = len; return { canvas, x, y, w, h };
}
