import { T } from '../strings';
import type { SceneGraph, SceneNode, Fill } from '@open-pencil/scene-graph';
import { decodeImageToCanvas } from '../../utils/imageCodecs';
import { addCanvas } from '../assets';
import { bend, blendOf, cutAll, cutTo, docOf, mirror, nearest, notes, pack, rounded, turn, weight } from './kit';
import { FORMATS, make, outline, pathFrom, shift, uid, unionBox, type Blend, type Doc, type Field, type Gradient, type Node, type Page, type Pt, type Sub } from '../model';
import { importBbcJson, type ItemDecoration, type SheetNode, type SheetTextNode } from './bbcModel';

const h2 = (v: number) => Math.round(Math.min(1, Math.max(0, v)) * 255).toString(16).padStart(2, '0');
const hex = (c: { r: number; g: number; b: number; a?: number }, o = 1) => { const a = (c.a ?? 1) * o; return `#${h2(c.r)}${h2(c.g)}${h2(c.b)}${a < 1 ? h2(a) : ''}`; };
const blend = (b?: string): Blend => (!b || b === 'PASS_THROUGH' ? 'normal' : blendOf(b));

/** Shapes as they are kept in the file, outlines already worked out. */
function geometry(g: { commandsBlob: Uint8Array }[]): Sub[] {
  const out: Sub[] = []; for (const { commandsBlob: b } of g) { const v = new DataView(b.buffer, b.byteOffset, b.byteLength); let i = 0, s: Sub | null = null; const f = () => { const r = v.getFloat32(i, true); i += 4; return r; };
    while (i < b.length) { const c = b[i++]; if (c === 0) { if (s) { s.closed = true; const a = s.pts[0], z = s.pts[s.pts.length - 1]; if (s.pts.length > 1 && Math.hypot(a.x - z.x, a.y - z.y) < 0.01) { s.pts.pop(); if (z.ix !== undefined) { a.ix = z.ix; a.iy = z.iy; } } s = null; } } else if (c === 1) { s = { closed: false, pts: [{ x: f(), y: f() }] }; out.push(s); } else if (c === 2) { const p = { x: f(), y: f() }; s?.pts.push(p); } else if (c === 3 || c === 4) { const q = Array.from({ length: c === 3 ? 4 : 6 }, f), l = s?.pts[s.pts.length - 1]; if (!s || !l) continue; if (c === 3) { l.ox = l.x + ((q[0] - l.x) * 2) / 3; l.oy = l.y + ((q[1] - l.y) * 2) / 3; s.pts.push({ x: q[2], y: q[3], ix: q[2] + ((q[0] - q[2]) * 2) / 3, iy: q[3] + ((q[1] - q[3]) * 2) / 3 }); } else { l.ox = q[0]; l.oy = q[1]; s.pts.push({ x: q[4], y: q[5], ix: q[2], iy: q[3] }); } } else break; } }
  return out.filter((s) => s.pts.length > 1);
}
const FRAME = /^(FRAME|COMPONENT|COMPONENT_SET|SECTION|SLIDE|INSTANCE)$/;
const long = (v: unknown, size: number): number | null => { if (typeof v === 'number') return v; const o = v as { value?: number; unit?: string } | null; return o && typeof o.value === 'number' ? (o.unit === 'PERCENT' ? (o.value / 100) * size : o.value) : null; };

/** Figma, Pencil and Sketch files, read by OpenPencil's engine. Every page of theirs becomes a canvas, every frame on it a page. */
export async function readDesign(file: File): Promise<Doc> {
  const io = await import('@open-pencil/core/io'); const fmt = /\.fig$/i.test(file.name) ? io.figFormat : /\.pen$/i.test(file.name) ? io.penFormat : io.sketchFormat;
  const { graph } = (await fmt.readDocument!({ name: file.name, data: new Uint8Array(await file.arrayBuffer()) } as never)) as { graph: SceneGraph }; return fromGraph(graph, file.name);
}
/** What was copied in Figma, as layers. */
export async function readFigmaClip(html: string): Promise<Node[] | null> {
  const { parseFigmaClipboard, importClipboardNodes } = (await import('@open-pencil/core/clipboard')) as unknown as { parseFigmaClipboard: (h: string) => Promise<{ nodes: unknown[]; blobs: unknown[] } | null>; importClipboardNodes: (n: unknown[], g: SceneGraph, to: string, x?: number, y?: number, b?: unknown[]) => string[] };
  const got = await parseFigmaClipboard(html); if (!got) return null; const { SceneGraph: G } = await import('@open-pencil/scene-graph'), g = new G(), pg = g.getPages()[0] ?? g.addPage('Page'); importClipboardNodes(got.nodes, g, pg.id, 0, 0, got.blobs); const d = await fromGraph(g, 'clip', true); return d.pages.flatMap((p) => p.nodes);
}
async function fromGraph(graph: SceneGraph, name: string, flat = false): Promise<Doc> {
  const imgs = new Map<string, Promise<{ id: string; w: number; h: number } | null>>();
  const image = (hash: string) => { let p = imgs.get(hash); if (!p) { p = (async () => { const b = graph.images.get(hash); if (!b) { notes.add('Some pictures are not in the file.'); return null; } try { const a = addCanvas(await decodeImageToCanvas(new File([b.slice().buffer as ArrayBuffer], 'image')), 'Image'); return { id: a.id, w: a.w, h: a.h }; } catch { return null; } })(); imgs.set(hash, p); } return p; };
  const grad = (f: Fill): Gradient => { const t = f.gradientTransform as unknown as { m00?: number; m01?: number } | undefined; return { kind: f.type === 'GRADIENT_LINEAR' ? 'linear' : 'radial', angle: t ? Math.round((Math.atan2(t.m01 ?? 0, t.m00 ?? 1) * 180) / Math.PI) : 90, stops: (f.gradientStops ?? []).map((s) => ({ at: s.position, color: hex(s.color, f.opacity) })) }; };
  const network = (n: SceneNode): { subs: Sub[]; evenodd: boolean } => {
    const v = n.vectorNetwork!; const seg = (i: number, rev: boolean): [Pt, Pt] => { const s = v.segments[i], a = v.vertices[s.start], b = v.vertices[s.end]; const A: Pt = { x: a.x, y: a.y, ox: a.x + s.tangentStart.x, oy: a.y + s.tangentStart.y }, B: Pt = { x: b.x, y: b.y, ix: b.x + s.tangentEnd.x, iy: b.y + s.tangentEnd.y }; return rev ? [{ x: B.x, y: B.y, ox: B.ix, oy: B.iy }, { x: A.x, y: A.y, ix: A.ox, iy: A.oy }] : [A, B]; };
    const chain = (ids: number[], closed: boolean): Sub => { const pts: Pt[] = []; let at = -1; ids.forEach((i, k) => { const s = v.segments[i]; if (k === 0) { const nx = v.segments[ids[1]]; at = nx && (nx.start === s.start || nx.end === s.start) ? s.end : s.start; } const rev = s.start !== at, [a, b] = seg(i, rev); at = rev ? s.start : s.end; if (!pts.length) pts.push(a); else Object.assign(pts[pts.length - 1], { ox: a.ox, oy: a.oy }); pts.push(b); }); if (closed && pts.length > 1) { const l = pts.pop()!; pts[0].ix = l.ix; pts[0].iy = l.iy; } return { pts, closed }; };
    const used = new Set<number>(); const subs = v.regions.flatMap((r) => r.loops.map((l) => { l.forEach((i) => used.add(i)); return chain(l, true); })); const rest = v.segments.map((_, i) => i).filter((i) => !used.has(i)); while (rest.length) { const run = [rest.shift()!]; for (;;) { const end = v.segments[run[run.length - 1]].end; const k = rest.findIndex((i) => v.segments[i].start === end); if (k < 0) break; run.push(rest.splice(k, 1)[0]); } const loop = run.length > 1 && v.segments[run[0]].start === v.segments[run[run.length - 1]].end; subs.push(chain(run, loop)); }
    return { subs, evenodd: v.regions.some((r) => r.windingRule === 'EVENODD') };
  };
  const corners = (n: SceneNode) => (n.independentCorners ? [n.topLeftRadius, n.topRightRadius, n.bottomRightRadius, n.bottomLeftRadius].map((v) => v || 0) : null);
  /** The bare shape of a layer in the space of the page, before it is turned. */
  const shapeOf = (n: SceneNode, x: number, y: number): Sub[] => { if (n.type === 'ELLIPSE') return shift(outline(make.ellipse({ x: 0, y: 0, w: n.width, h: n.height })), x, y); if (n.vectorNetwork?.vertices.length) return shift(network(n).subs, x, y); const g = n.fillGeometry?.length ? geometry(n.fillGeometry) : []; if (/VECTOR|BOOLEAN|STAR|POLYGON/.test(n.type) && g.length) return shift(g, x, y); return rounded(x, y, n.width, n.height, corners(n) ?? Array(4).fill(n.cornerRadius || 0)); };
  /** One paint of a layer on its shape. */
  const painted = async (n: SceneNode, box: { x: number; y: number; w: number; h: number }, f: Fill | undefined, sk: SceneNode['strokes'][number] | undefined, more: Partial<Node>): Promise<Node | null> => {
    const joins = { MITER: 'miter', ROUND: 'round', BEVEL: 'bevel' } as const, caps = { ROUND: 'round', SQUARE: 'square' } as Record<string, CanvasLineCap>, S = sk as (typeof sk & { cap?: string; join?: string }) | undefined;
    const look = { name: n.name, fill: f?.type === 'SOLID' ? hex(f.color, f.opacity) : null, grad: f?.type.startsWith('GRADIENT') ? grad(f) : undefined, stroke: S ? hex(S.color, S.opacity) : null, strokeW: S ? S.weight : 0, dash: S?.dashPattern?.length ? S.dashPattern : undefined, edge: S ? { side: S.align === 'INSIDE' ? 'in' : S.align === 'OUTSIDE' ? 'out' : 'mid', join: joins[(S.join ?? n.strokeJoin) as 'MITER'] ?? 'miter', cap: caps[String(S.cap ?? n.strokeCap)] ?? 'butt' } : undefined, ...more } as Partial<Node>;
    if (f?.type === 'IMAGE' && f.imageHash) {
      const a = await image(f.imageHash); if (!a) return make.rect(box, { ...look, fill: '#d0d0d0' } as object); let b = box, crop: { x: number; y: number; w: number; h: number } | undefined; const m = f.imageTransform as unknown as Record<string, number> | undefined, mode = f.imageScaleMode as string;
      if (mode === 'CROP' && m && Math.abs(m.m01 ?? 0) < 0.001 && m.m00 > 0 && m.m11 > 0) crop = { x: m.m02, y: m.m12, w: m.m00, h: m.m11 }; else if (mode === 'FIT') { const k = Math.min(box.w / a.w, box.h / a.h); b = { x: box.x + (box.w - a.w * k) / 2, y: box.y + (box.h - a.h * k) / 2, w: a.w * k, h: a.h * k }; } else if (mode !== 'STRETCH' && mode !== 'CROP') { const k = Math.max(box.w / a.w, box.h / a.h), w = box.w / (a.w * k), h = box.h / (a.h * k); if (w < 0.999 || h < 0.999) crop = { x: (1 - w) / 2, y: (1 - h) / 2, w, h }; if (mode === 'TILE') notes.add('Repeating pictures are shown once.'); }
      if (crop && (crop.x < 0 || crop.y < 0 || crop.x + crop.w > 1 || crop.y + crop.h > 1)) { const q = { w: box.w / crop.w, h: box.h / crop.h }; b = { x: box.x - crop.x * q.w, y: box.y - crop.y * q.h, ...q }; crop = undefined; return cutTo(make.image(b, a.id, { ...look, fill: null, opacity: f.opacity } as object), shapeOf(n, box.x, box.y)); }
      const p = make.image(b, a.id, { ...look, fill: null, opacity: f.opacity, crop, radius: n.cornerRadius || 0 } as object); return /^(RECTANGLE|FRAME|COMPONENT|INSTANCE|SECTION|SLIDE|ROUNDED_RECTANGLE)$/.test(n.type) && !corners(n) ? p : cutTo(p, shapeOf(n, box.x, box.y));
    }
    if (n.vectorNetwork?.vertices.length) { const v = network(n); return v.subs.length ? pathFrom(shift(v.subs, box.x, box.y), { ...look, evenodd: v.evenodd } as object) : null; }
    if (n.type === 'ELLIPSE') { const arc = n.arcData as { startingAngle: number; endingAngle: number; innerRadius: number } | null; if (arc && (arc.innerRadius > 0 || Math.abs(Math.abs(arc.endingAngle - arc.startingAngle) - Math.PI * 2) > 0.01) && n.fillGeometry?.length) return pathFrom(shift(geometry(n.fillGeometry), box.x, box.y), look as object); return make.ellipse(box, look as object); }
    if ((n.type === 'STAR' || n.type === 'POLYGON')) return make.poly(n.type === 'STAR' ? 'star' : 'polygon', box, { ...look, sides: n.pointCount || 5, inner: n.starInnerRadius || 0.4, round: n.cornerRadius || undefined } as object);
    if (n.type === 'LINE') return make.path({ ...box, h: 0.01 }, [{ closed: false, pts: [{ x: 0, y: 0 }, { x: n.width, y: 0 }] }], look as object);
    if (/VECTOR|BOOLEAN/.test(n.type)) { const g = n.fillGeometry?.length ? geometry(n.fillGeometry) : []; return g.length ? pathFrom(shift(g, box.x, box.y), { ...look, evenodd: n.fillGeometry.some((x) => x.windingRule === 'EVENODD') } as object) : null; }
    const c = corners(n); return c && new Set(c).size > 1 ? pathFrom(rounded(box.x, box.y, box.w, box.h, c), look as object) : make.rect(box, { ...look, radius: c ? c[0] : n.cornerRadius || 0 } as object);
  };
  const words = (n: SceneNode, box: { x: number; y: number; w: number; h: number }, f: Fill | undefined, sk: SceneNode['strokes'][number] | undefined): Node => {
    const r = n.styleRuns?.length ? [...n.styleRuns].sort((a, b) => b.length - a.length)[0] : undefined, big = r && r.length > n.text.length / 2 ? r.style : {}, st = { ...n, ...Object.fromEntries(Object.entries(big).filter(([, v]) => v !== undefined && v !== null)) } as SceneNode; if (n.styleRuns?.some((x) => x.length < n.text.length)) notes.add('Text with several looks in one box takes its main look.');
    const own = (big as { fills?: Fill[] }).fills?.find((x) => x.visible) ?? f, lh = long(st.lineHeight, st.fontSize), cased = String(st.textCase), text = cased === 'UPPER' ? n.text.toUpperCase() : cased === 'LOWER' ? n.text.toLowerCase() : cased === 'TITLE' ? n.text.replace(/(^|\s)\S/g, (c) => c.toUpperCase()) : n.text;
    return make.text(box, text, { name: n.name, fill: own?.type === 'SOLID' ? hex(own.color, own.opacity) : own?.gradientStops?.length ? hex(own.gradientStops[0].color) : null, grad: own?.type.startsWith('GRADIENT') ? grad(own) : undefined, stroke: sk ? hex(sk.color, sk.opacity) : null, strokeW: sk?.weight ?? 0, font: nearest(st.fontFamily), size: st.fontSize, weight: weight(st.fontWeight), italic: st.italic, underline: st.textDecoration === 'UNDERLINE', strike: st.textDecoration === 'STRIKETHROUGH', align: ({ LEFT: 'left', CENTER: 'center', RIGHT: 'right', JUSTIFIED: 'justify' } as const)[n.textAlignHorizontal as 'LEFT'] ?? 'left', valign: ({ TOP: 'top', CENTER: 'middle', BOTTOM: 'bottom' } as const)[n.textAlignVertical] ?? 'top', letter: long(st.letterSpacing, st.fontSize) ?? 0, line: lh && lh > 0 ? lh / st.fontSize : 1.21, auto: n.textAutoResize === 'WIDTH_AND_HEIGHT' });
  };
  const list = async (ids: string[], x: number, y: number): Promise<Node[]> => {
    let out: Node[] = [], held: { subs: Sub[]; name: string; from: Node[] } | null = null; const shut = () => { if (held) { out = out.length ? [...held.from, cutAll(out, held.subs, held.name)] : held.from; held = null; } };
    for (const id of ids) { const k = graph.getNode(id); if (!k) continue; if (k.isMask && k.visible) { shut(); const s = k.type === 'TEXT' || k.childIds.length ? null : shapeOf(k, x + k.x, y + k.y); if (s) { const c = { x: x + k.x + k.width / 2, y: y + k.y + k.height / 2 }, a = (k.rotation * Math.PI) / 180; held = { subs: k.rotation ? bend(s, [Math.cos(a), Math.sin(a), -Math.sin(a), Math.cos(a), c.x - Math.cos(a) * c.x + Math.sin(a) * c.y, c.y - Math.sin(a) * c.x - Math.cos(a) * c.y]) : s, name: k.name || 'Mask', from: out }; out = []; continue; } notes.add('A mask made of text or a group is shown as a plain layer.'); } const c = await conv(k, x, y); if (c) out.push(c); }
    shut(); return out;
  };
  const conv = async (n: SceneNode, ox: number, oy: number, asPage = false): Promise<Node | null> => {
    const x = asPage ? 0 : ox + n.x, y = asPage ? 0 : oy + n.y, box = { x, y, w: Math.max(0.01, n.width), h: Math.max(0.01, n.height) }, fs = n.fills.filter((f) => f.visible), ss = n.strokes.filter((s) => s.visible && s.weight > 0), on = n.effects.filter((e) => e.visible);
    const sh = on.find((e) => e.type === 'DROP_SHADOW'), ins = on.find((e) => e.type === 'INNER_SHADOW'), bl = on.find((e) => /^(LAYER|FOREGROUND)_BLUR$/.test(e.type)); if (on.some((e) => /BACKGROUND|GLASS|NOISE|TEXTURE|SHADER/.test(e.type))) notes.add('Background blur and similar effects are left out.');
    const around = { shadow: sh ? { x: sh.offset.x, y: sh.offset.y, blur: sh.radius, color: hex(sh.color) } : undefined, adjust: bl ? { blur: bl.radius / 2 } : undefined, styles: ins ? { inner: { color: hex(ins.color), x: ins.offset.x, y: ins.offset.y, blur: ins.radius } } : undefined };
    const joined = n.type === 'BOOLEAN_OPERATION' && !!n.fillGeometry?.length, box0 = FRAME.test(n.type) || n.type === 'GROUP'; let own: Node[] = [];
    if (n.type === 'TEXT') own = [words(n, box, fs[fs.length - 1], ss[0])];
    else if (n.type !== 'GROUP' && (joined || n.type !== 'BOOLEAN_OPERATION') && (fs.length || ss.length)) { const many = Math.max(1, fs.length); for (let i = 0; i < many; i++) { const last = i === many - 1, p = await painted(n, box, fs[i], last ? ss[0] : undefined, {}); if (p) own.push(p); } for (const s of ss.slice(1)) { const p = await painted(n, box, undefined, s, {}); if (p) own.push(p); } }
    let kids = joined ? [] : await list(n.childIds, x, y); if (kids.length && box0 && n.clipsContent) { const b = unionBox(kids); if (b.x < x - 0.5 || b.y < y - 0.5 || b.x + b.w > x + n.width + 0.5 || b.y + b.h > y + n.height + 0.5) { if (!asPage) kids = [cutAll(kids, shapeOf(n, x, y), 'Contents')]; } }
    const outer = { name: n.name, opacity: n.opacity, blend: blend(n.blendMode), hidden: !n.visible || undefined, locked: n.locked || undefined }; let r: Node | null;
    if (kids.length || asPage) { if (own.length) own = own.map((o, i) => ({ ...o, name: own.length > 1 ? `${T.background} ${i + 1}` : T.background, ...(i === 0 ? { shadow: around.shadow, styles: around.styles } : {}) }) as Node); r = pack([...own, ...kids], n.name, { ...outer, adjust: around.adjust, ...(own.length ? {} : { shadow: around.shadow }) } as object); }
    else if (own.length > 1) r = pack(own, n.name, { ...outer, ...around } as object); else r = own[0] ? ({ ...own[0], ...outer, opacity: (own[0].opacity ?? 1) * n.opacity, ...around } as Node) : null;
    if (r && !asPage) { const cx = x + n.width / 2, cy = y + n.height / 2; if (n.flipX) r = mirror(r, true, cx); if (n.flipY) r = mirror(r, false, cy); if (n.rotation) r = turn(r, n.rotation, cx, cy); } return r;
  };
  const canvases: Parameters<typeof docOf>[1] = [];
  for (const pg of graph.getPages()) {
    const tops = pg.childIds.map((id) => graph.getNode(id)).filter((n): n is SceneNode => !!n), pages: Page[] = [], over: string[] = [];
    for (const n of tops) {
      if (flat || !FRAME.test(n.type) || n.width < 40 || n.height < 40 || n.rotation || !n.visible) { over.push(n.id); continue; } const c = await conv(n, 0, 0, true); if (!c || c.type !== 'group') continue; const first = c.kids[0], plain = first?.name === T.background && first.type === 'rect' && !first.grad && !first.stroke && first.fill?.length === 7 && !first.radius;
      const gs = (n.guides ?? []) as unknown as { axis: string; offset?: number; position?: number }[], line = (a: string) => gs.filter((g) => g.axis === a).map((g) => g.offset ?? g.position ?? 0);
      pages.push(make.page(n.width, n.height, n.name, { bg: plain ? first.fill : null, margin: 0, at: { x: n.x, y: n.y }, nodes: plain ? c.kids.slice(1) : c.kids, ...(gs.length ? { guides: { x: line('X'), y: line('Y') } } : {}) }));
    }
    const loose = await list(over, 0, 0); if (pages.length || loose.length) canvases.push({ name: pg.name, pages, loose });
  }
  if (!canvases.length) { if (flat) return docOf(name, []); throw new Error(T.noVisible); } return docOf(name, canvases);
}

/** Billblaze layouts. Its nested rows and columns are laid out once and become free, positioned layers. */
export function readBbc(json: string): Doc {
  const l = importBbcJson(json); const argb = (c: string | null | undefined): string | null => { if (!c) return null; const h = c.replace('#', ''); return h.length === 8 ? (h.slice(0, 2) === '00' ? null : `#${h.slice(2)}${h.slice(0, 2).toUpperCase() === 'FF' ? '' : h.slice(0, 2)}`) : `#${h}`; };
  const text = (n: SheetTextNode) => (n.formula || n.deltaOps.map((o) => o.insert).join('')).replace(/\n$/, '');
  const deco = (id: string): ItemDecoration[] => { const s = l.superDecorationMap[id]; return s ? s.itemDecorationList.flatMap(deco) : l.sheetDecorationMap[id] ? [l.sheetDecorationMap[id]] : []; };
  const place = (n: SheetNode, x: number, y: number, w: number): { nodes: Node[]; h: number } => {
    const ds = deco(n.decorationId), out: Node[] = []; const ins = ds.reduce((a, d) => [a[0] + d.margin[0] + d.padding[0], a[1] + d.margin[1] + d.padding[1], a[2] + d.margin[2] + d.padding[2], a[3] + d.margin[3] + d.padding[3]], [0, 0, 0, 0]); const ix = x + ins[2], iy = y + ins[0], iw = Math.max(10, w - ins[2] - ins[3]); let h = 0;
    if (n.kind === 'sized') return { nodes: [], h: n.height };
    if (n.kind === 'text') { if (n.hide) return { nodes: [], h: 0 }; const a = n.deltaOps.find((o) => o.attributes)?.attributes ?? {}, d = n.inlineDecoration; const size = Number(a.size) || d.fontSize || 12; const t = text(n); const rows = t.split('\n').reduce((s, r) => s + Math.max(1, Math.ceil((r.length * size * 0.56) / iw)), 0); h = rows * size * 1.3; out.push(make.text({ x: ix, y: iy, w: iw, h }, t, { name: n.name, auto: false, font: nearest(a.font || d.fontFamily), size, weight: a.bold || d.fontWeight === 'bold' ? 700 : 400, italic: !!(a.italic || d.italic), underline: !!a.underline, strike: !!a.strike, align: a.align || d.textAlign, fill: (a.color?.startsWith('#') ? argb(a.color) : null) ?? argb(d.textColor) ?? '#293132', list: a.list === 'bullet' ? 'bullet' : a.list === 'ordered' ? 'number' : 'none' })); }
    else if (n.kind === 'table') { const sum = n.colWidths.reduce((p, q) => p + q, 0) || 1; const t = make.table(ix, iy, iw, n.rowHeights.length, n.colWidths.length); h = n.rowHeights.reduce((p, q) => p + q, 0); out.push({ ...t, name: n.name, h, cols: n.colWidths.map((c) => (c / sum) * iw), rows: n.rowHeights, head: n.pinnedRows > 0, cells: n.cellData.map((r) => r.map((c) => ({ t: text(c.item) }))) }); }
    else if (n.direction === 'vertical') { let at = iy; for (const k of n.children) { const r = place(k, ix, at, iw); out.push(...r.nodes); at += r.h; } h = at - iy; }
    else { const free = n.children.filter((k) => k.kind !== 'sized'), used = n.children.reduce((s, k) => s + (k.kind === 'sized' ? k.width : 0), 0), each = (iw - used) / Math.max(1, free.length); let at = ix; for (const k of n.children) { const kw = k.kind === 'sized' ? k.width : each, r = place(k, at, iy, kw); out.push(...r.nodes); at += kw; if (k.kind !== 'sized') h = Math.max(h, r.h); } }
    const boxes = ds.flatMap((d) => { const b = d.decoration, f = argb(b.color), s = b.border.top.width || b.border.left.width; return f || s ? [make.rect({ x: x + d.margin[2], y: y + d.margin[0], w: w - d.margin[2] - d.margin[3], h: h + ins[0] + ins[1] - d.margin[0] - d.margin[1] }, { name: d.name, fill: f, radius: b.borderRadius.tl, stroke: s ? argb(b.border.top.color) : null, strokeW: s })] : []; });
    const all = [...boxes, ...out]; return { nodes: n.kind === 'list' && all.length > 1 ? [{ ...make.group(all, n.name || 'Group'), open: false }] : all, h: h + ins[0] + ins[1] };
  };
  const pages = l.docPropsList.map((p, i) => { const land = p.orientation === 'landscape', w = land ? Math.max(p.width, p.height) : p.width, h = land ? Math.min(p.width, p.height) : p.height, f = FORMATS.find((q) => q.k === 'A4')!; const m = p.useIndividualMargins ? [p.marginLeft, p.marginTop, p.marginRight] : [p.marginAll, p.marginAll, p.marginAll]; const root = l.spreadSheetList[i]; return make.page(w || f.w, h || f.h, `${T.page} ${i + 1}`, { bg: argb(p.pageColor) ?? '#ffffff', margin: m[0], nodes: root ? place(root, m[0], m[1], (w || f.w) - m[0] - m[2]).nodes : [] }); });
  const type = { string: 'text', integer: 'number', number: 'number', bool: 'text', date: 'date', time: 'time', phone: 'tel' } as const; const fields: Field[] = l.labelList.map((f) => ({ name: f.name, type: type[f.sheetTextType] ?? 'text', value: '', optional: f.isOptional })); return { id: uid('d'), name: l.name.replace(/\.bbc$/i, ''), pages, fields };
}
