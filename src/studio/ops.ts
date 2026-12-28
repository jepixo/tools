import { addCanvas, assets, newCanvas } from './assets';
import { areaBox, areaOf, none, subject } from './area';
import type { Area } from './store';
import { addMask, areaOn, layerPixels, patchUp, put, type Target } from './brush';
import { newNode } from '../tools/video/nodes';
import { canPath, rebox, toPath } from './commands';
import { across, mirroredSubs } from './twins';
import { maskRect } from './fx';
import { styleReach, boxOf, find, make, mapNodes, moveBy, outline, rad, scaleIn, uid, unionBox, walk, type ImageNode, type Node, type Page, type PathNode, type Rect } from './model';
import { rasterNodes } from './render';
import { asOne, add, curPage, edit, endGesture, fresh, get, patch, selected, set, setNodes, setPage } from './store';
import { toast } from '../ui';

const env = () => ({ fields: get().doc.fields });
/** The one picture that is selected, with its pixels. */
export function picture(): Target | null { const n = selected()[0], c = n?.type === 'image' && assets.get(n.asset)?.canvas; return c && !n.locked ? { node: n, canvas: c, mask: false } : null; }
/** Puts new pixels down as a layer of their own, right above what is selected. */
export function above(node: Node, key = '') { const p = curPage(), last = get().sel[get().sel.length - 1]; edit((d) => setNodes(d, p.id, (l) => { const i = l.findIndex((n) => n.id === last); return i < 0 ? [...l, node] : [...l.slice(0, i + 1), node, ...l.slice(i + 1)]; }), key, { sel: [node.id], mask: null }); if (node.type === 'image') fresh.delete(node.asset); }
const asLayer = (c: HTMLCanvasElement, r: Rect, name: string, more: Partial<ImageNode> = {}) => { const a = addCanvas(c, name); fresh.add(a.id); return make.image(r, a.id, { name, ...more }); };

/* ---------- with the selection ---------- */
const need = () => { const a = areaOf(); if (!a) toast('Select an area first, for example with the lasso.'); return a; };
/** Lets a plain picture grow to where the area reaches, so that a fill does not stop at its edge. */
function widen(t: Target, a: Area, color: string): boolean {
  const n = t.node, p = curPage(), b = areaBox(a); if (!b || n.type !== 'image' || n.rot || n.flipX || n.flipY || n.crop || n.mask || n.radius) return false;
  const l = p.loose ? { x: b.x, y: b.y, r: b.x + b.w, b: b.y + b.h } : { x: Math.max(0, b.x), y: Math.max(0, b.y), r: Math.min(p.w, b.x + b.w), b: Math.min(p.h, b.y + b.h) }; if (l.r <= l.x || l.b <= l.y) return false; const x0 = Math.min(n.x, l.x), y0 = Math.min(n.y, l.y), x1 = Math.max(n.x + n.w, l.r), y1 = Math.max(n.y + n.h, l.b); if (x0 > n.x - 0.5 && y0 > n.y - 0.5 && x1 < n.x + n.w + 0.5 && y1 < n.y + n.h + 0.5) return false;
  const kx = t.canvas.width / n.w, ky = t.canvas.height / n.h, k = Math.min(1, 8000 / Math.max((x1 - x0) * kx, (y1 - y0) * ky)), W = Math.max(1, Math.round((x1 - x0) * kx * k)), H = Math.max(1, Math.round((y1 - y0) * ky * k)), r = { x: x0, y: y0, w: x1 - x0, h: y1 - y0 }, on = areaOn(make.image(r, ''), W, H, p); if (!on) return false;
  const o = on.getContext('2d')!, c = newCanvas(W, H), g = c.getContext('2d')!; o.setTransform(1, 0, 0, 1, 0, 0); o.globalCompositeOperation = 'source-in'; o.fillStyle = color; o.fillRect(0, 0, W, H); g.drawImage(t.canvas, Math.round((n.x - x0) * kx * k), Math.round((n.y - y0) * ky * k), t.canvas.width * k, t.canvas.height * k); g.drawImage(on, 0, 0); const as = addCanvas(c, n.name); patch([n.id], { ...r, asset: as.id } as Partial<Node>); return true;
}
/** Fills the selected area with a colour, on the selected picture or on a new layer. */
export function fillArea(color = get().color) {
  const a = need(), p = curPage(); if (!a) return; const box = p.loose ? areaBox(a) ?? a.box : a.box, t = picture(); if (t && widen(t, a, color)) return; const k = t ? 1 : layerPixels(box), W = t?.canvas.width ?? box.w * k, H = t?.canvas.height ?? box.h * k; const node = t?.node ?? make.image(box, ''), on = areaOn(node, W, H, p)!, c = newCanvas(W, H), g = c.getContext('2d')!, o = on.getContext('2d')!; o.setTransform(1, 0, 0, 1, 0, 0); o.globalCompositeOperation = 'source-in'; o.fillStyle = color; o.fillRect(0, 0, on.width, on.height); if (t) g.drawImage(t.canvas, 0, 0); g.drawImage(on, 0, 0); if (t) put(t, c); else above(asLayer(c, box, 'Fill'));
}
/** Takes the selected pixels out of the picture. */
export function clearArea() { const a = areaOf(), t = picture(); if (!a || !t) return false; const c = newCanvas(t.canvas.width, t.canvas.height), g = c.getContext('2d')!; g.drawImage(t.canvas, 0, 0); g.globalCompositeOperation = 'destination-out'; g.drawImage(areaOn(t.node, c.width, c.height)!, 0, 0); put(t, c); return true; }
/** The selected area as a new layer: of the selected layers, or of everything there is. */
export function liftArea(cut = false) {
  const a = need(), p = curPage(); if (!a) return; const b = areaBox(a); if (!b) return; const from = selected(), t = picture(), k = Math.min(4, 6000 / Math.max(b.w, b.h), t ? Math.max(1, t.canvas.width / t.node.w) : 2), c = newCanvas(b.w * k, b.h * k), g = c.getContext('2d')!, r = rasterNodes(from.length ? from : p.nodes, env().fields, k, 0); g.scale(c.width / b.w, c.height / b.h); g.translate(-b.x, -b.y); g.drawImage(r.canvas, r.x, r.y, r.w, r.h); g.globalCompositeOperation = 'destination-in'; g.drawImage(a.canvas, a.box.x, a.box.y, a.box.w, a.box.h);
  const node = asLayer(c, b, cut ? 'Cut out' : 'Copy'), key = `g:lift${performance.now()}`; if (cut && t) { const x = newCanvas(t.canvas.width, t.canvas.height), q = x.getContext('2d')!; q.drawImage(t.canvas, 0, 0); q.globalCompositeOperation = 'destination-out'; q.drawImage(areaOn(t.node, x.width, x.height)!, 0, 0); put(t, x, key); } above(node, key); none();
}
/** Covers the selected area with what is around it. */
export function mendArea() { const a = need(), t = picture(); if (!a) return; if (!t) { toast('Select the picture to repair.'); return; } const c = patchUp(t.canvas, areaOn(t.node, t.canvas.width, t.canvas.height)!); if (c) put(t, c); }
export function areaToMask() { if (!need()) return; const s = selected(); if (!s.length) { toast('Select the layer that gets the mask.'); return; } patch(s.map((n) => n.id), { mask: undefined }, 'g:mask'); addMask(); none(); }
/** Hides everything but the main thing in the picture. */
export function cutOut() { const n = selected()[0]; if (n?.type !== 'image' || !assets.get(n.asset)?.canvas) { toast('Select a picture first.'); return; } const keep = get().how; set({ how: 'new' }); subject(boxOf(n)); if (areaOf()) areaToMask(); set({ how: keep }); }

/* ---------- layers ---------- */
/** An adjustment that changes everything beneath it, or with `clip` only the layer it lies on. */
export const addAdjust = (v: Record<string, number> = {}, name = 'Adjustment', more: Partial<ReturnType<typeof newNode>> = {}, clip = false) => asOne(() => {
  const p = curPage(), s = selected(), b = p.loose ? (p.nodes.length ? unionBox(p.nodes) : { x: 0, y: 0, w: p.w, h: p.h }) : { x: 0, y: 0, w: p.w, h: p.h }; const n = make.adjust(b, { name, nodes: [{ ...newNode(), ...more, v }], clip: clip && s.length ? true : undefined }); above(n); if (areaOf()) { addMask([n.id]); none(); } return n.id;
});
/** Joins layers into one picture. */
export function merge(ids = get().sel) { const p = curPage(), l = p.nodes.filter((n) => ids.includes(n.id)); if (l.length < 2) return; const b = unionBox(l), k = Math.min(4, 6000 / Math.max(b.w, b.h), Math.max(1, ...l.map((n) => (n.type === 'image' ? (assets.get(n.asset)?.w ?? n.w) / n.w : 2)))), r = rasterNodes(l, env().fields, k, 2 + Math.max(0, ...l.map((n) => (n.shadow?.blur ?? 0) * 1.5 + n.strokeW + styleReach(n.styles)))), node = asLayer(r.canvas, { x: r.x, y: r.y, w: r.w, h: r.h }, l[l.length - 1].name), S = new Set(ids), top = l[l.length - 1].id; edit((d) => setNodes(d, p.id, (ns) => ns.flatMap((n) => (n.id === top ? [node] : S.has(n.id) ? [] : [n]))), '', { sel: [node.id], mask: null }); fresh.delete((node as ImageNode).asset); }
export function mergeDown() { const p = curPage(), i = p.nodes.findIndex((n) => n.id === get().sel[0]); if (i > 0) merge([p.nodes[i - 1].id, p.nodes[i].id]); }
export const mergeAll = () => merge(curPage().nodes.filter((n) => !n.hidden).map((n) => n.id));
/** Cuts off the empty rim of a picture. */
function snug(r: { canvas: HTMLCanvasElement; x: number; y: number; w: number; h: number }) { const { width: W, height: H } = r.canvas, d = r.canvas.getContext('2d', { willReadFrequently: true })!.getImageData(0, 0, W, H).data; let a = W, b = H, c = -1, e = -1; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (d[(y * W + x) * 4 + 3]) { if (x < a) a = x; if (x > c) c = x; if (y < b) b = y; if (y > e) e = y; } if (c < 0 || (!a && !b && c === W - 1 && e === H - 1)) return; const o = newCanvas(c + 1 - a, e + 1 - b), kx = r.w / W, ky = r.h / H; o.getContext('2d')!.drawImage(r.canvas, -a, -b); r.canvas = o; r.x += a * kx; r.y += b * ky; r.w = o.width * kx; r.h = o.height * ky; }
/** What a layer looks like, with its effects made part of its pixels. */
export function bakeIn(id: string, key = '') { const p = curPage(), n = find(p.nodes, id); if (!n || n.type === 'adjust') return; const flat = { ...n, opacity: 1, blend: 'normal', clip: undefined, shadow: undefined } as Node, k = Math.min(4, 6000 / Math.max(n.w, n.h), n.type === 'image' ? Math.max(0.1, (assets.get(n.asset)?.w ?? n.w) / n.w) : 3), r = rasterNodes([flat], env().fields, k, n.type === 'image' && !n.styles ? 0 : 4 + 0.15 * Math.max(n.w, n.h) + styleReach(n.styles)); if (n.type !== 'image') snug(r); const node = { ...asLayer(r.canvas, { x: r.x, y: r.y, w: r.w, h: r.h }, n.name, { opacity: n.opacity, blend: n.blend, clip: n.clip, shadow: n.shadow }), id: n.id }; edit((d) => setNodes(d, p.id, (l) => mapNodes(l, (x) => (x.id === id ? node : x))), key); fresh.delete(node.asset); }
/** Fills a frame, cutting off what does not fit. */
export function intoFrame(id: string, asset: string) { const a = assets.get(asset); if (!a?.w) return; patch([id], (n) => { if (n.type !== 'image') return n; const want = n.w / n.h, has = a.w / a.h, crop = has > want ? { w: want / has, h: 1, x: (1 - want / has) / 2, y: 0 } : { w: 1, h: has / want, x: 0, y: (1 - has / want) / 2 }; return { ...n, asset, crop, name: n.asset ? n.name : a.name }; }); fresh.delete(asset); }
export const flip = (axis: 'x' | 'y') => { const s = selected(); if (!s.length) return; const b = unionBox(s), turn = (n: Node): Node => { const c = boxOf(n), m = axis === 'x' ? moveBy(n, 2 * (b.x + b.w / 2) - 2 * (c.x + c.w / 2), 0) : moveBy(n, 0, 2 * (b.y + b.h / 2) - 2 * (c.y + c.h / 2)); if (m.type === 'group') return { ...m, kids: n.type === 'group' ? n.kids.map(turn) : m.kids }; const o = { ...m, rot: -m.rot } as Node; if (o.type === 'image') return axis === 'x' ? { ...o, flipX: !o.flipX } : { ...o, flipY: !o.flipY }; if (o.type === 'path') return { ...o, subs: o.subs.map((q) => ({ ...q, pts: q.pts.map((t) => (axis === 'x' ? { ...t, x: o.w - t.x, ...(t.ix !== undefined && { ix: o.w - t.ix }), ...(t.ox !== undefined && { ox: o.w - t.ox }) } : { ...t, y: o.h - t.y, ...(t.iy !== undefined && { iy: o.h - t.iy }), ...(t.oy !== undefined && { oy: o.h - t.oy }) })) })) }; return o; }; patch(get().sel, turn); };

/* ---------- the page ---------- */
const shiftPage = (p: Page, r: Rect): Page => ({ ...p, w: Math.max(1, r.w), h: Math.max(1, r.h), at: p.at && { x: p.at.x + r.x, y: p.at.y + r.y }, guides: p.guides && { x: p.guides.x.map((v) => v - r.x), y: p.guides.y.map((v) => v - r.y) }, nodes: p.nodes.map((n) => (n.type === 'adjust' && !n.mask ? { ...n, x: 0, y: 0, w: r.w, h: r.h } : moveBy(n, -r.x, -r.y))) });
/** Pulls the edges of a page, from how it was at the start. */
export const pullPage = (p: Page, r: Rect, key: string) => edit((d) => setPage(d, p.id, () => shiftPage(p, r)), key, { area: null });
export function cropPage(r: Rect) { const p = curPage(); if (p.loose || r.w < 1 || r.h < 1) return; edit((d) => setPage(d, p.id, (q) => shiftPage(q, r)), '', { area: null }); }
export function cropToArea() { const a = need(), b = a && areaBox(a); if (b) cropPage(b); }
/** Makes the page just as large as what is on it. */
export function trimPage() { const p = curPage(), l = p.nodes.filter((n) => !n.hidden && n.type !== 'adjust'); if (l.length) cropPage(unionBox(l)); }
/** Changes the size of the page and of everything on it. */
export function scalePage(w: number, h: number) { const p = curPage(); if (p.loose || w < 1 || h < 1) return; const from = { x: 0, y: 0, w: p.w, h: p.h }, to = { x: 0, y: 0, w, h }; edit((d) => setPage(d, p.id, (q) => ({ ...q, w, h, nodes: q.nodes.map((n) => scaleIn(n, from, to, w / p.w, h / p.h)), guides: q.guides && { x: q.guides.x.map((v) => (v * w) / p.w), y: q.guides.y.map((v) => (v * h) / p.h) } })), '', { area: null }); }
/** Changes the size of the page alone. `ax` and `ay` say which part stays put. */
export function sizePage(w: number, h: number, ax = 0.5, ay = 0.5) { const p = curPage(); cropPage({ x: (p.w - w) * ax, y: (p.h - h) * ay, w, h }); }
export function turnPage(deg: 90 | -90) { const p = curPage(); if (p.loose) return; edit((d) => setPage(d, p.id, (q) => { const turn = (n: Node): Node => { if (n.type === 'group') { const kids = n.kids.map(turn); return { ...n, kids, ...unionBox(kids) }; } const cx = n.x + n.w / 2, cy = n.y + n.h / 2, x = deg === 90 ? q.h - cy : cy, y = deg === 90 ? cx : q.w - cx; if (n.type === 'adjust') return { ...n, x: 0, y: 0, w: q.h, h: q.w }; return { ...n, x: x - n.w / 2, y: y - n.h / 2, rot: (n.rot + deg + 360) % 360 }; }; return { ...q, w: q.h, h: q.w, nodes: q.nodes.map(turn) }; }), '', { area: null }); }
export const setGuides = (g: { x: number[]; y: number[] }, key = '') => edit((d) => setPage(d, get().page, (p) => ({ ...p, guides: g })), key);
export { add, rad };

/* ---------- masks from other things ---------- */
const spin = (n: Node, x: number, y: number, back = false) => { const a = rad(back ? -n.rot : n.rot), cx = n.w / 2, cy = n.h / 2, dx = x - cx, dy = y - cy; return { x: cx + dx * Math.cos(a) - dy * Math.sin(a), y: cy + dx * Math.sin(a) + dy * Math.cos(a) }; };
/** Cuts layers to the outline of the shape that lies highest among them. */
export function cutWith(ids = get().sel) {
  const p = curPage(), all: Node[] = []; walk(p.nodes, (n) => { if (ids.includes(n.id)) all.push(n); }); const s = [...all].reverse().find(canPath), rest = all.filter((n) => n !== s); if (!s || !rest.length) { toast('Select a layer and a shape that lies over it.'); return; }
  const path = outline(s), key = `g:cut${performance.now()}`, into = (n: Node) => { const at = (x?: number, y?: number) => { if (x === undefined || y === undefined) return undefined; const q = spin(s, x, y), o = spin(n, q.x + s.x - n.x, q.y + s.y - n.y, true); return o; }; return path.map((b) => ({ ...b, pts: b.pts.map((t) => { const m = at(t.x, t.y)!, i = at(t.ix, t.iy), o = at(t.ox, t.oy); return { ...m, ...(i && { ix: i.x, iy: i.y }), ...(o && { ox: o.x, oy: o.y }) }; }) })); };
  patch(rest.map((n) => n.id), (n) => ({ ...n, cut: { subs: into(n), w: n.w, h: n.h, evenodd: (s.type === 'path' && s.evenodd) || undefined } }), key); edit((d) => setNodes(d, p.id, (l) => { const rid = (x: Node[]): Node[] => x.filter((n) => n.id !== s.id).map((n) => (n.type === 'group' ? { ...n, kids: rid(n.kids) } : n)); return rid(l); }), key, { sel: rest.map((n) => n.id) }); endGesture();
}
/** Turns the shape that cuts a layer back into a layer, to be changed and used again. */
export function uncut(id: string) {
  const n = find(curPage().nodes, id), c = n?.cut; if (!n || !c) return; const kx = n.w / c.w, ky = n.h / c.h, at = (x?: number, y?: number) => (x === undefined || y === undefined ? undefined : (() => { const q = spin(n, x * kx, y * ky); return { x: q.x + n.x, y: q.y + n.y }; })()), subs = c.subs.map((b) => ({ ...b, pts: b.pts.map((t) => { const m = at(t.x, t.y)!, i = at(t.ix, t.iy), o = at(t.ox, t.oy); return { ...m, ...(i && { ix: i.x, iy: i.y }), ...(o && { ox: o.x, oy: o.y }) }; }) })), key = `g:uncut${performance.now()}`;
  patch([id], { cut: undefined }, key); set({ sel: [id] }); above(rebox(make.path({ x: 0, y: 0, w: 1, h: 1 }, [], { name: 'Shape of the mask', evenodd: c.evenodd, fill: '#ffffff66', stroke: '#e03131', strokeW: 2 }), subs), key); endGesture();
}
/** A mask that shows a layer where it is light, or where it is dark. */
export function maskFrom(id: string, how: 'light' | 'dark') {
  const n = find(curPage().nodes, id); if (!n || n.type === 'adjust') return; const r = maskRect(n), k = Math.min(3, 2400 / Math.max(r.w, r.h)), c = newCanvas(r.w * k, r.h * k), g = c.getContext('2d', { willReadFrequently: true })!, b = rasterNodes([{ ...n, x: 0, y: 0, rot: 0, opacity: 1, blend: 'normal', fade: undefined, mask: undefined, cut: undefined, shadow: undefined, styles: undefined, clip: undefined, ...(n.type === 'image' && { flipX: false, flipY: false }), ...(n.type === 'group' && { kids: n.kids.map((x) => moveBy(x, -n.x, -n.y)) }) } as Node], env().fields, k, 0);
  g.drawImage(b.canvas, (b.x - r.x) * k, (b.y - r.y) * k, b.w * k, b.h * k); const im = g.getImageData(0, 0, c.width, c.height), d = im.data; for (let i = 0; i < d.length; i += 4) { const y = (d[i] * 77 + d[i + 1] * 151 + d[i + 2] * 28) >> 8, a = d[i + 3]; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = ((how === 'light' ? y : 255 - y) * a) / 255; } g.putImageData(im, 0, 0);
  const a = addCanvas(c, `${n.name} mask`); fresh.add(a.id); patch([id], { mask: { asset: a.id } }); fresh.delete(a.id);
}

/* ---- Two that mirror each other ---- */
const otherSide = (name: string) => { const to = name.replace(/\b(left|right)\b/gi, (w) => { const o = /left/i.test(w) ? 'right' : 'left'; return w[0] === w[0].toUpperCase() ? o[0].toUpperCase() + o.slice(1) : o; }); return to === name ? `${name}, mirrored` : to; };
/** Puts a mirrored copy beside each selected shape. From then on a change to one is made to both. */
export function mirrorTwin() {
  const l = selected().filter(canPath), all = unionBox(l), gap = Math.max(20, all.w / 10); if (!l.length) return; const made = l.map((n) => { const q = toPath(n) as PathNode, id = uid(), b = boxOf(q), c = 2 * (all.x + all.w + gap / 2) - (b.x + b.w / 2); return { q: { ...q, twin: id } as PathNode, t: { ...q, id, twin: q.id, name: otherSide(q.name), subs: mirroredSubs(q.subs, q.w), x: c - q.w / 2, rot: -q.rot, ...(q.cloth?.fold && { cloth: { ...q.cloth, fold: q.cloth.fold.map(across) } }) } as PathNode }; });
  edit((d) => setNodes(d, get().page, (ns) => [...mapNodes(ns, (n) => made.find((m) => m.q.id === n.id)?.q ?? n), ...made.map((m) => m.t)]), '', { sel: made.map((m) => m.t.id), cell: null });
}
/** Each of the two goes its own way again. */
export const untwin = () => { const ids = new Set(selected().flatMap((n) => (n.type === 'path' && n.twin ? [n.id, n.twin] : []))); if (ids.size) edit((d) => setNodes(d, get().page, (ns) => mapNodes(ns, (n) => (ids.has(n.id) && n.type === 'path' && n.twin ? { ...n, twin: undefined } : n)))); };
