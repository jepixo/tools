import { areaOf, feather, grow, middle, things, wand } from '../../../studio/area';
import { addCanvas, assets, newCanvas } from '../../../studio/assets';
import { patchUp } from '../../../studio/brush';
import { make, type Node, type Page, type Rect } from '../../../studio/model';
import { rasterPage } from '../../../studio/render';
import { get, newDoc, set } from '../../../studio/store';
import type { Mark } from '../../video/magic';

/** Puts a photo on the studio's page for a moment, does something there, and leaves the studio as it was. */
export function onBench<R>(photo: HTMLCanvasElement, run: (page: Page) => R): R {
  const { doc, page, sel, area, how } = get(), a = addCanvas(photo, 'photo'), p = make.page(photo.width, photo.height, 'Photo', { margin: 0, bg: null, nodes: [make.image({ x: 0, y: 0, w: photo.width, h: photo.height }, a.id)] });
  try { set({ doc: newDoc('photo', [p]), page: p.id, sel: [p.nodes[0].id], area: null, how: 'new' }); return run(p); } finally { set({ doc, page, sel, area, how }); assets.delete(a.id); }
}

export interface Spot { x: number; y: number }
/** One thing the person did, with places in shares of the photo and sizes in shares of its longer side. */
export type Move = { kind: 'smart'; out: boolean; size: number; at: Spot[] } | { kind: 'exact'; out: boolean; size: number; at: Spot[] } | { kind: 'colour'; at: Spot[]; reach: number } | { kind: 'box'; at: Spot[] } | { kind: 'oval'; at: Spot[] } | { kind: 'around' };
const g2 = (c: HTMLCanvasElement) => c.getContext('2d', { willReadFrequently: true })!;
/** Draws one move as a filled shape. */
export function drawMove(g: CanvasRenderingContext2D, m: Move) {
  if (m.kind === 'colour' || m.kind === 'around') return; const { width: w, height: h } = g.canvas, l = m.at.map((p) => [p.x * w, p.y * h]); g.fillStyle = g.strokeStyle = '#fff';
  if (m.kind === 'box' || m.kind === 'oval') { const [a, b] = [l[0], l[l.length - 1]], x = Math.min(a[0], b[0]), y = Math.min(a[1], b[1]), W = Math.abs(a[0] - b[0]), H = Math.abs(a[1] - b[1]); g.beginPath(); if (m.kind === 'box') g.rect(x, y, W, H); else g.ellipse(x + W / 2, y + H / 2, W / 2, H / 2, 0, 0, Math.PI * 2); g.fill(); return; }
  g.lineCap = g.lineJoin = 'round'; g.lineWidth = Math.max(1, m.size * Math.max(w, h)); g.beginPath(); l.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); if (l.length === 1) g.lineTo(l[0][0] + 0.01, l[0][1]); g.stroke();
}
const shotOf = () => { const a = areaOf(); return a?.canvas ?? null; }, fitted = (c: HTMLCanvasElement | null, w: number, h: number) => { const o = newCanvas(w, h), g = g2(o); if (c) { g.imageSmoothingQuality = 'high'; g.drawImage(c, 0, 0, w, h); } return o; };
const flip = (c: HTMLCanvasElement) => { const o = newCanvas(c.width, c.height), g = g2(o); g.fillStyle = '#fff'; g.fillRect(0, 0, o.width, o.height); g.globalCompositeOperation = 'destination-out'; g.drawImage(c, 0, 0); return o; };

/** What stays of a photo: found by the studio, then put right by hand. `whole` begins with all of it. */
export function kept(photo: HTMLCanvasElement, moves: Move[], o: { whole: boolean; soft: number; wide: number }): HTMLCanvasElement {
  const { width: w, height: h } = photo, side = Math.max(w, h);
  return onBench(photo, (page) => {
    let c: HTMLCanvasElement; if (o.whole) { c = newCanvas(w, h); const g = g2(c); g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); } else {
      const marks: Mark[] = middle({ x: 0, y: 0, w, h }); for (const m of moves) if (m.kind === 'smart') for (const p of thin(m.at)) { const r = m.size * side * 0.3; /* A guess that the person has corrected gives way. */ for (let i = marks.length - 1; i >= 0; i--) if (!!marks[i].out !== m.out && Math.hypot(marks[i].x - p.x * w, marks[i].y - p.y * h) < Math.max(r * 2, side * 0.06)) marks.splice(i, 1); marks.push({ x: p.x * w, y: p.y * h, ...(m.out && { out: true }) }); }
      things(marks, 'new', page); c = fitted(shotOf(), w, h);
    }
    for (const m of moves) {
      const g = g2(c); if (m.kind === 'colour') { for (const p of m.at) { wand(p.x * w, p.y * h, m.reach, true, 'new'); const a = shotOf(); if (a) { g.globalCompositeOperation = 'destination-out'; g.drawImage(a, 0, 0, w, h); /* The rim, where colour and thing are mixed. */ g.filter = `blur(${Math.max(0.6, side / 1600)}px)`; g.drawImage(a, 0, 0, w, h); g.filter = 'none'; } } }
      else if (m.kind === 'exact') { g.globalCompositeOperation = m.out ? 'destination-out' : 'source-over'; drawMove(g, m); } g.globalCompositeOperation = 'source-over';
    }
    if (o.wide || o.soft) { set({ area: { page: page.id, canvas: c, edge: new Path2D(), box: { x: 0, y: 0, w, h } } }); if (o.wide) grow((o.wide / 100) * side * 0.04); if (o.soft && areaOf()) feather((o.soft / 100) * side * 0.04); c = fitted(shotOf(), w, h); }
    return c;
  });
}
/** A stroke has far more points than are needed to know what it is on. */
const thin = (l: Spot[]) => { const s = Math.max(1, Math.ceil(l.length / 14)); return l.filter((_, i) => i % s === 0 || i === l.length - 1); };

/** The part of a photo that boxes, ovals and strokes cover, or all around the main thing. */
export function covered(photo: HTMLCanvasElement, moves: Move[], soft: number): HTMLCanvasElement {
  const { width: w, height: h } = photo, c = newCanvas(w, h), g = g2(c); for (const m of moves) { if (m.kind === 'around') { g.drawImage(flip(kept(photo, [], { whole: false, soft: 0, wide: 0 })), 0, 0); continue; } g.globalCompositeOperation = m.kind === 'exact' && m.out ? 'destination-out' : 'source-over'; drawMove(g, m); g.globalCompositeOperation = 'source-over'; }
  if (!soft) return c; const o = newCanvas(w, h), q = g2(o); q.filter = `blur(${(soft / 100) * Math.max(w, h) * 0.03}px)`; q.drawImage(c, 0, 0); return o;
}
/** Only what a mask covers. */
export function through(c: HTMLCanvasElement, mask: HTMLCanvasElement): HTMLCanvasElement { const o = newCanvas(c.width, c.height), g = g2(o); g.drawImage(c, 0, 0); g.globalCompositeOperation = 'destination-in'; g.drawImage(mask, 0, 0, o.width, o.height); return o; }
/** Covers what was painted over with what is around it. */
export function mended(c: HTMLCanvasElement, moves: Move[]): HTMLCanvasElement { const m = newCanvas(c.width, c.height), g = g2(m); moves.forEach((x) => drawMove(g, x)); return patchUp(c, m) ?? c; }

/* ---------- a frame around a photo ---------- */
export interface Frame { /** 0 to 50, in hundredths of the shorter side, as are the rest. */ round: number; edge: number; foot: number; edgeColour: string; shade: number; room: number; ground: string | null; square: boolean }
export async function framed(photo: HTMLCanvasElement, f: Frame): Promise<HTMLCanvasElement> {
  const s = Math.min(photo.width, photo.height), w = f.square ? s : photo.width, h = f.square ? s : photo.height, k = s / 100, e = f.edge * k, foot = f.foot * k, m = f.room * k, a = addCanvas(photo, 'photo'), r = f.round * k, crop = f.square ? { x: (photo.width - s) / 2 / photo.width, y: (photo.height - s) / 2 / photo.height, w: s / photo.width, h: s / photo.height } : undefined;
  const shadow = f.shade ? { x: 0, y: f.shade * k * 0.12, blur: f.shade * k * 0.3, color: '#00000080' } : undefined, out: Rect = { x: m, y: m, w: w + e * 2, h: h + e * 2 + foot }, outer = f.round >= 50 && !foot ? Math.min(out.w, out.h) / 2 : r ? r + e : 0, nodes: Node[] = [];
  if (e || foot) nodes.push({ ...make.rect(out, { fill: f.edgeColour, radius: outer }), shadow }); const own = make.image({ x: m + e, y: m + e, w, h }, a.id, { radius: r, crop });
  // The rounding of a photo would cut its shadow off, so the shadow belongs to a group around it.
  nodes.push(shadow && !nodes.length ? { ...make.group([own]), shadow } : own);
  try { return await rasterPage(make.page(out.w + m * 2, out.h + m * 2, 'Frame', { margin: 0, bg: f.ground, nodes }), [], 1); } finally { assets.delete(a.id); }
}
