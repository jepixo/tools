import { T } from '../strings';
import { BlendMode as BM, PDFArray, PDFDocument, PDFName, PDFDict, PDFString, PDFHexString, StandardFonts, appendBezierCurve, beginText, clip, clipEvenOdd, closePath, concatTransformationMatrix, drawObject, endPath, endText, fill, fillAndStroke, lineTo, moveTo, popGraphicsState, pushGraphicsState, rectangle, setCharacterSpacing, setDashPattern, setFillingRgbColor, setFontAndSize, setGraphicsState, setLineCap, setLineJoin, setLineWidth, setStrokingRgbColor, setTextMatrix, setTextRenderingMode, showText, stroke, PDFOperator, type PDFFont, type PDFImage, type PDFPage } from 'pdf-lib';
import fontkit from '@pdf-lib/fontkit';
import { runQpdf } from '../../utils/pdfCore';
import { parseColor } from '../../ui/ColorPicker';
import { addPdf, assets, newCanvas } from '../assets';
import { family } from '../fonts';
import { standOn } from '../../tools/media/links';
import { cellsOf, edgesOf, gridOf } from '../cells';
import { rasterNodes, rasterPage } from '../render';
import { make, outline, rad, uid, walk, type Doc, type FieldNode, type Node, type Page, type Sub } from '../model';
import { colName, show } from '../sheet/formula';
import { behind, flow, type Line } from '../text';
import { lineOf, reach, type Drawn } from '../line';

/* ---------- open ---------- */
export async function openPdf(file: File, askPassword: (retry: boolean) => Promise<string | null>): Promise<Page[]> {
  let bytes: Uint8Array = new Uint8Array(await file.arrayBuffer()); let locked = false;
  try { await PDFDocument.load(bytes, { updateMetadata: false }); } catch (e) { locked = /encrypt/i.test(String(e)); }
  if (locked) for (let pw: string | null = '', tries = 0; ; tries++) {
    try { const k = pw; bytes = (await runQpdf(bytes, (i, o) => [`--password=${k}`, '--decrypt', i, o])).slice(); break; } catch { pw = await askPassword(tries > 0); if (pw === null) throw new Error(T.pdfLocked); }
  }
  const a = await addPdf(bytes, file.name); const pages: Page[] = [];
  for (let i = 0; i < a.pdf!.numPages; i++) {
    const p = await a.pdf!.getPage(i + 1), vp = p.getViewport({ scale: 1 }); const nodes: Node[] = [];
    for (const w of (await p.getAnnotations()) as Record<string, any>[]) {
      if (w.subtype !== 'Widget' || !w.fieldName || w.hidden || w.pushButton || w.fieldType === 'Sig') continue;
      const [x1, y1] = vp.convertToViewportPoint(w.rect[0], w.rect[1]), [x2, y2] = vp.convertToViewportPoint(w.rect[2], w.rect[3]); const r = { x: Math.min(x1, x2), y: Math.min(y1, y2), w: Math.abs(x2 - x1), h: Math.abs(y2 - y1) };
      const kind: FieldNode['kind'] = w.fieldType === 'Ch' ? 'select' : w.fieldType === 'Tx' ? 'text' : w.radioButton ? 'radio' : 'check'; const v = Array.isArray(w.fieldValue) ? w.fieldValue[0] : w.fieldValue; const opt = w.radioButton ? w.buttonValue : w.exportValue;
      nodes.push(make.field(r, kind, w.fieldName, { origin: true, locked: true, option: opt, multiline: !!w.multiLine, options: w.options?.map((o: { displayValue: string }) => o.displayValue), size: w.defaultAppearanceData?.fontSize || Math.min(12, Math.max(6, r.h * 0.62)), value: kind === 'text' || kind === 'select' ? String(v ?? '') : v && v !== 'Off' && v === opt ? 'on' : '' }));
    }
    pages.push(make.page(vp.width, vp.height, `${T.page} ${i + 1}`, { bg: '#ffffff', src: { asset: a.id, index: i, rot: 0 }, nodes }));
  }
  return pages;
}

/* ---------- write ---------- */
const fillEvenOdd = () => PDFOperator.of('f*' as never);
const BLEND: Record<string, BM> = { multiply: BM.Multiply, screen: BM.Screen, overlay: BM.Overlay, darken: BM.Darken, lighten: BM.Lighten, 'color-dodge': BM.ColorDodge, 'color-burn': BM.ColorBurn, 'hard-light': BM.HardLight, 'soft-light': BM.SoftLight, difference: BM.Difference, exclusion: BM.Exclusion };
type M = [number, number, number, number, number, number];
const toBytes = (c: HTMLCanvasElement, type: string, q?: number) => new Promise<ArrayBuffer>((ok, no) => c.toBlob((b) => (b ? b.arrayBuffer().then(ok, no) : no(new Error(T.encodeFail))), type, q));
const opaque = (c: HTMLCanvasElement) => { const d = c.getContext('2d', { willReadFrequently: true })!.getImageData(0, 0, c.width, c.height).data; for (let i = 3; i < d.length; i += 4) if (d[i] < 255) return false; return true; };

class Painter {
  fonts = new Map<string, Promise<PDFFont>>(); images = new Map<string, Promise<PDFImage>>(); page!: PDFPage; ops: PDFOperator[] = [];
  constructor(public doc: PDFDocument, public d: Doc) {}
  image(key: string, c: HTMLCanvasElement) { let p = this.images.get(key); if (!p) { p = (async () => (opaque(c) && c.width * c.height > 40000 ? this.doc.embedJpg(await toBytes(c, 'image/jpeg', 0.93)) : this.doc.embedPng(await toBytes(c, 'image/png'))))(); this.images.set(key, p); } return p; }
  font(name: string, weight: number, italic: boolean) {
    const fam = family(name); let key: string, make1: () => Promise<PDFFont>;
    if (fam.std) { const b = weight >= 600; const std = fam.std === 'Times' ? (b && italic ? StandardFonts.TimesRomanBoldItalic : b ? StandardFonts.TimesRomanBold : italic ? StandardFonts.TimesRomanItalic : StandardFonts.TimesRoman) : StandardFonts[`${fam.std}${b && italic ? 'BoldOblique' : b ? 'Bold' : italic ? 'Oblique' : ''}` as 'Helvetica']; key = std; make1 = () => this.doc.embedFont(std); }
    else { const ws = Object.keys(fam.ttf!).map(Number); const w = ws.reduce((a, b) => (Math.abs(b - weight) < Math.abs(a - weight) ? b : a)), url = (italic && fam.lean?.[w]) || fam.ttf![w]!; key = url; make1 = async () => { const r = await fetch(url); if (!r.ok) throw new Error(`The font ${name} could not be loaded.`); return this.doc.embedFont(await r.arrayBuffer(), { subset: true }); }; }
    let p = this.fonts.get(key); if (!p) this.fonts.set(key, (p = make1())); return p;
  }
  /** Can this font draw every letter? If not the layer is embedded as an image, so no script is ever dropped. */
  async covers(t: string, s: { font: string; weight: number; italic: boolean }) {
    const fam = family(s.font); if (!fam.std && !Object.keys(fam.ttf ?? {}).length) return false; let fn: PDFFont; try { fn = await this.font(s.font, s.weight, s.italic); } catch (x) { if (!fam.weights) throw x; console.warn(x); return false; } const e = (fn as unknown as { embedder: { font: { hasGlyphForCodePoint?: (n: number) => boolean } } }).embedder.font;
    if (e.hasGlyphForCodePoint) return [...t].every((c) => c === '\n' || e.hasGlyphForCodePoint!(c.codePointAt(0)!)); try { fn.encodeText(t.replace(/\n/g, '')); return true; } catch { return false; }
  }
  gs(o: number, blend: string) { const s: Record<string, unknown> = { Type: 'ExtGState', ca: o, CA: o }; if (blend !== 'normal') s.BM = BLEND[blend] ?? PDFName.of(blend[0].toUpperCase() + blend.slice(1)); this.ops.push(setGraphicsState(this.page.node.newExtGState('GS', this.doc.context.obj(s as never) as unknown as PDFDict))); }
  fillC(h: string) { const c = parseColor(h); this.ops.push(setFillingRgbColor(c.r / 255, c.g / 255, c.b / 255)); return c.a; }
  lineC(h: string) { const c = parseColor(h); this.ops.push(setStrokingRgbColor(c.r / 255, c.g / 255, c.b / 255)); return c.a; }
  pen(l: Drawn) { this.ops.push(setLineWidth(l.width ?? 1), setLineCap(l.cap === 'round' ? 1 : l.cap === 'square' ? 2 : 0), setLineJoin(l.join === 'round' ? 1 : l.join === 'bevel' ? 2 : 0)); if (l.dash) this.ops.push(setDashPattern(l.dash, l.shift)); }
  /** An outline that lies inside or outside of its shape, or changes its width. */
  around(n: Node, l: Drawn) { const O = this.ops; O.push(pushGraphicsState()); if (l.keep) { const m = n.strokeW * 12 + 10; if (l.keep === 'out') O.push(rectangle(-m, -m, n.w + m * 2, n.h + m * 2)); this.trace(outline(n)); O.push(l.keep === 'out' || (n.type === 'path' && n.evenodd) ? clipEvenOdd() : clip(), endPath()); } if (l.width) { this.pen(l); this.trace(outline(n)); O.push(stroke()); } if (l.fill) { this.fillC(n.stroke!); this.trace(l.fill); O.push(fill()); } O.push(popGraphicsState()); }
  trace(subs: Sub[]) {
    for (const s of subs) { if (!s.pts.length) continue; this.ops.push(moveTo(s.pts[0].x, s.pts[0].y)); const m = s.closed ? s.pts.length : s.pts.length - 1; for (let i = 0; i < m; i++) { const p = s.pts[i], q = s.pts[(i + 1) % s.pts.length]; this.ops.push(p.ox !== undefined || q.ix !== undefined ? appendBezierCurve(p.ox ?? p.x, p.oy ?? p.y, q.ix ?? q.x, q.iy ?? q.y, q.x, q.y) : lineTo(q.x, q.y)); } if (s.closed) this.ops.push(closePath()); }
  }
  /** Text whose stretches differ: each in its own font, size and colour. */
  async lines(ls: Line[], s: Parameters<Painter['plainLines']>[1], x: number, y: number, color: string, alpha: number, blend: string) {
    if (!ls.some((l) => l.words?.some((w) => w.s))) return this.plainLines(ls, s, x, y, color, alpha, blend);
    for (const l of ls) for (const w of l.words ?? []) { if (!w.text) continue; const q = w.s ?? { ...s, back: undefined, fill: undefined, up: 0 }, by = l.y - (q.up ?? 0); if (q.back) { this.ops.push(pushGraphicsState()); const a = this.fillC(q.back); if (a * alpha < 1) this.gs(a * alpha, blend); this.ops.push(rectangle(x + w.x, y + by - q.size * 0.92, w.w ?? 0, q.size * 1.2), fill(), popGraphicsState()); } await this.plainLines([{ ...l, y: by, x: w.x, w: w.w ?? 0, text: w.text, words: [{ text: w.text, x: w.x }] }], q, x, y, q.fill || color, alpha, blend); }
  }
  async plainLines(ls: Line[], s: { font: string; size: number; weight: number; italic: boolean; letter: number; underline: boolean; strike: boolean }, x: number, y: number, color: string, alpha: number, blend: string) {
    const fn = await this.font(s.font, s.weight, s.italic), fam = family(s.font), name = this.page.node.newFontDictionary('F', fn.ref); const fakeBold = !fam.std && s.weight >= 600 && Math.max(...Object.keys(fam.ttf!).map(Number)) < 600, slant = s.italic && !fam.std && !fam.lean ? 0.25 : 0;
    this.ops.push(pushGraphicsState()); const a = this.fillC(color); if (a * alpha < 1) this.gs(a * alpha, blend); if (fakeBold) { this.lineC(color); this.ops.push(setLineWidth(s.size / 28)); }
    this.ops.push(beginText(), setFontAndSize(name, s.size), setCharacterSpacing(s.letter), setTextRenderingMode(fakeBold ? 2 : 0));
    for (const l of ls) for (const w of l.words ?? [{ text: l.text, x: l.x }]) if (w.text) this.ops.push(setTextMatrix(1, 0, slant, -1, x + w.x, y + l.y), showText(fn.encodeText(w.text)));
    this.ops.push(endText()); const t = Math.max(0.6, s.size / 16);
    for (const l of ls) if (l.w) { if (s.underline) this.ops.push(rectangle(x + l.x, y + l.y + s.size * 0.12, l.w, t), fill()); if (s.strike) this.ops.push(rectangle(x + l.x, y + l.y - s.size * 0.27, l.w, t), fill()); }
    this.ops.push(popGraphicsState());
  }
  xobj(img: PDFImage, x: number, y: number, w: number, h: number) { this.ops.push(pushGraphicsState(), concatTransformationMatrix(w, 0, 0, -h, x, y + h), drawObject(this.page.node.newXObject('Im', img.ref)), popGraphicsState()); }
  async node(n: Node): Promise<void> {
    if (n.hidden || n.type === 'field') return; const O = this.ops;
    if (n.type === 'group' && n.opacity >= 1 && n.blend === 'normal' && !n.shadow) { for (const k of n.kids) await this.node(k); return; }
    const texts = n.type === 'text' ? [{ t: show(n.text, this.d.fields), s: n }] : n.type === 'table' ? [...cellsOf(n, this.d.fields)].map((p) => ({ t: p.t, s: p.s })) : []; let ok = true; for (const x of texts) if (x.t && !(await this.covers(x.t, x.s) && ('marks' in x.s ? (await Promise.all((x.s.marks ?? []).filter((m) => m.font || m.weight || m.italic !== undefined).map((m) => this.covers(x.t.slice(m.a, m.b), { ...x.s, ...(m.font && { font: m.font }), ...(m.weight && { weight: m.weight }), italic: m.italic ?? x.s.italic })))).every(Boolean) : true))) { ok = false; break; }
    const filtered = n.adjust && Object.keys(n.adjust).length > 0;
    if (n.type === 'group' || filtered || n.shadow || n.grad || n.ink || !ok || (n.type === 'text' && n.stroke && n.strokeW)) {
      const pad = (n.shadow ? n.shadow.blur * 1.5 + Math.max(Math.abs(n.shadow.x), Math.abs(n.shadow.y)) : 0) + (n.adjust?.blur ?? 0) * 3 + Math.max(n.strokeW, reach(n)) + 2; const r = rasterNodes([{ ...n, opacity: 1, blend: 'normal' } as Node], this.d.fields, 3, pad); const img = await this.image(uid(), r.canvas);
      O.push(pushGraphicsState()); if (n.opacity < 1 || n.blend !== 'normal') this.gs(n.opacity, n.blend); this.xobj(img, r.x, r.y, r.w, r.h); O.push(popGraphicsState()); return;
    }
    O.push(pushGraphicsState()); if (n.opacity < 1 || n.blend !== 'normal') this.gs(n.opacity, n.blend);
    if (n.rot) { const c = Math.cos(rad(n.rot)), s = Math.sin(rad(n.rot)), cx = n.x + n.w / 2, cy = n.y + n.h / 2; O.push(concatTransformationMatrix(c, s, -s, c, cx - (c * n.w) / 2 + (s * n.h) / 2, cy - (s * n.w) / 2 - (c * n.h) / 2)); } else O.push(concatTransformationMatrix(1, 0, 0, 1, n.x, n.y));
    if (n.type === 'text') { for (const b of behind(n)) { O.push(pushGraphicsState()); this.fillC(b.fill); O.push(rectangle(b.x, b.y, b.w, b.h), fill(), popGraphicsState()); } const t = texts[0].t; if (t && n.fill) { const f = flow(t, n, n.w, n.list); await this.lines(f.lines, n, 0, n.valign === 'middle' ? (n.h - f.h) / 2 : n.valign === 'bottom' ? n.h - f.h : 0, n.fill, n.opacity, n.blend); } }
    else if (n.type === 'image') {
      const src = assets.get(n.asset)?.canvas;
      if (src) { let c = src, key = n.asset; if (n.crop || n.flipX || n.flipY) { const k = n.crop ?? { x: 0, y: 0, w: 1, h: 1 }; c = newCanvas(k.w * src.width, k.h * src.height); const x = c.getContext('2d', { willReadFrequently: true })!; x.translate(n.flipX ? c.width : 0, n.flipY ? c.height : 0); x.scale(n.flipX ? -1 : 1, n.flipY ? -1 : 1); x.drawImage(src, k.x * src.width, k.y * src.height, c.width, c.height, 0, 0, c.width, c.height); key = uid(); } const img = await this.image(key, c); if (n.radius) { O.push(pushGraphicsState()); this.trace(outline(n)); O.push(clip(), endPath()); } this.xobj(img, 0, 0, n.w, n.h); if (n.radius) O.push(popGraphicsState()); const l = lineOf(n); if (l) { const b = this.lineC(n.stroke!); if (b < 1) this.gs(b * n.opacity, n.blend); if (l.width && !l.keep) { this.pen(l); this.trace(outline(n)); O.push(stroke()); } else this.around(n, l); } }
    } else if (n.type === 'table') {
      if (n.fill) { this.fillC(n.fill); O.push(rectangle(0, 0, n.w, n.h), fill()); }
      const grid = () => { if (!n.stroke || !n.strokeW) return; this.lineC(n.stroke); O.push(setLineWidth(n.strokeW)); for (const [a, b, x, y] of gridOf(n)) O.push(moveTo(a, b), lineTo(x, y)); O.push(stroke()); }, all = [...cellsOf(n, this.d.fields)]; if (n.sheet) grid();
      for (const p of all) if (p.s.bg) { this.fillC(p.s.bg); O.push(rectangle(p.box.x, p.box.y, p.box.w, p.box.h), fill()); } for (const p of all) if (p.bar) { this.fillC(p.bar.color); O.push(rectangle(p.bar.x, p.bar.y, p.bar.w, p.bar.h), fill()); }
      for (const p of all) if (p.t) { O.push(pushGraphicsState(), rectangle(p.clip.x, p.clip.y, p.clip.w, p.clip.h), clip(), endPath()); await this.lines(p.lines, p.s, p.x, p.y, p.s.color, n.opacity, n.blend); O.push(popGraphicsState()); }
      if (!n.sheet) grid(); for (const p of all) for (const e of edgesOf(p)) { O.push(pushGraphicsState()); this.lineC(e.color); O.push(setLineWidth(e.w)); if (e.dash) O.push(setDashPattern(e.dash, 0)); O.push(moveTo(e.l[0], e.l[1]), lineTo(e.l[2], e.l[3]), stroke(), popGraphicsState()); }
    } else if (n.type === 'redact') { this.fillC('#000000'); O.push(rectangle(0, 0, n.w, n.h), fill()); }
    else {
      const l = lineOf(n), lined = !!l?.width && !l.keep; const a = n.fill ? this.fillC(n.fill) : 1, b = l ? this.lineC(n.stroke!) : 1; if (lined) this.pen(l!);
      const eo = n.type === 'path' && n.evenodd;
      if (n.fill && lined && a === 1 && b === 1 && !eo) { this.trace(outline(n)); O.push(fillAndStroke()); } else { if (n.fill) { if (a < 1) this.gs(a * n.opacity, n.blend); this.trace(outline(n)); O.push(eo ? fillEvenOdd() : fill()); } if (l) { if (a < 1 || b < 1) this.gs(b * n.opacity, n.blend); if (lined) { this.trace(outline(n)); O.push(stroke()); } } } if (l && !lined) this.around(n, l);
      if (l?.fill && lined) { this.fillC(n.stroke!); this.trace(l.fill); O.push(fill()); }
    }
    O.push(popGraphicsState());
  }
}
/** Our page space (y down, as displayed) to PDF user space, allowing for /Rotate and the crop box. */
function toUser(page: PDFPage): { m: M; back: (x: number, y: number, w: number, h: number) => { x: number; y: number; width: number; height: number } } {
  const b = page.getCropBox(), r = ((page.getRotation().angle % 360) + 360) % 360, x0 = b.x, y0 = b.y, x1 = b.x + b.width, y1 = b.y + b.height;
  const m: M = r === 90 ? [0, 1, 1, 0, x0, y0] : r === 180 ? [-1, 0, 0, 1, x1, y0] : r === 270 ? [0, -1, -1, 0, x1, y1] : [1, 0, 0, -1, x0, y1];
  return { m, back: (x, y, w, h) => { const P = (u: number, v: number) => [m[0] * u + m[2] * v + m[4], m[1] * u + m[3] * v + m[5]]; const [ax, ay] = P(x, y), [bx, by] = P(x + w, y + h); return { x: Math.min(ax, bx), y: Math.min(ay, by), width: Math.abs(bx - ax), height: Math.abs(by - ay) }; } };
}
const hasRedaction = (p: Page) => { let r = false; walk(p.nodes, (n) => { if (n.type === 'redact' && !n.hidden) r = true; }); return r; };
const fieldsOf = (p: Page) => { const o: FieldNode[] = []; walk(p.nodes, (n) => { if (n.type === 'field' && !n.hidden) o.push(n); }); return o; };
/** Keep web links; drop everything that can point at another page, which would drag that page's hidden content along. */
function scrub(p: PDFPage, keepLinks: boolean) {
  const an = p.node.Annots(); p.node.delete(PDFName.of('B')); p.node.delete(PDFName.of('StructParents')); if (!an) return; const keep: PDFDict[] = [];
  for (let i = 0; i < an.size(); i++) { const a = an.lookupMaybe(i, PDFDict); if (!a || a.lookupMaybe(PDFName.of('Subtype'), PDFName)?.asString() !== '/Link' || !keepLinks) continue; const act = a.lookupMaybe(PDFName.of('A'), PDFDict); if (act?.lookupMaybe(PDFName.of('S'), PDFName)?.asString() !== '/URI') continue; const uri = act.lookup(PDFName.of('URI')); if (!(uri instanceof PDFString || uri instanceof PDFHexString)) continue; const c = p.doc.context.obj({ Type: 'Annot', Subtype: 'Link', Border: [0, 0, 0], A: { Type: 'Action', S: 'URI', URI: uri } }) as PDFDict; c.set(PDFName.of('Rect'), a.lookup(PDFName.of('Rect'), PDFArray).clone()); keep.push(c); }
  p.node.set(PDFName.of('Annots'), p.doc.context.obj(keep));
}
export async function writePdf(d: Doc, opt: { flatten?: boolean; pages?: string[] } = {}): Promise<Uint8Array> {
  const pages = opt.pages ? d.pages.filter((p) => opt.pages!.includes(p.id)) : d.pages; const src = new Set(pages.map((p) => p.src?.asset)); const only = src.size === 1 ? assets.get([...src][0] ?? '') : undefined;
  // Untouched page order from one file: edit that file, so forms, links, bookmarks and metadata survive.
  const inPlace = !!only?.bytes && only.pdf!.numPages === pages.length && pages.every((p, i) => p.src?.index === i && !hasRedaction(p)); let out: PDFDocument;
  const targets: PDFPage[] = [];
  if (inPlace) { out = await PDFDocument.load(only!.bytes!, { updateMetadata: false }); targets.push(...out.getPages()); targets.forEach((t, i) => { const r = pages[i].src!.rot; if (r) t.setRotation({ type: 'degrees', angle: (t.getRotation().angle + r) % 360 } as never); }); }
  else {
    out = await PDFDocument.create(); out.setTitle(d.name); const secret = pages.some(hasRedaction); const open = new Map<string, PDFDocument>();
    for (const p of pages) {
      if (hasRedaction(p)) { const s = 200 / 72, c = await rasterPage(p, d.fields, Math.min(s, 6000 / Math.max(p.w, p.h))); const t = out.addPage([p.w, p.h]); t.drawImage(await out.embedJpg(await toBytes(c, 'image/jpeg', 0.92)), { x: 0, y: 0, width: p.w, height: p.h }); targets.push(t); continue; }
      if (!p.src) { targets.push(out.addPage([p.w, p.h])); continue; }
      let s = open.get(p.src.asset); if (!s) { s = await PDFDocument.load(assets.get(p.src.asset)!.bytes!, { updateMetadata: false }); s.getPages().forEach((x) => scrub(x, true)); open.set(p.src.asset, s); }
      const [t] = await out.copyPages(s, [p.src.index]); if (p.src.rot) t.setRotation({ type: 'degrees', angle: (t.getRotation().angle + p.src.rot) % 360 } as never); out.addPage(t); targets.push(t);
    }
    if (secret) { out.setProducer('JPXO Tools'); out.setCreator('JPXO Tools'); }
  }
  out.registerFontkit(fontkit); const paint = new Painter(out, d);
  for (let i = 0; i < pages.length; i++) {
    const p = pages[i], t = targets[i]; if (hasRedaction(p)) continue; standOn(p.id); const { m, back } = toUser(t); paint.page = t; paint.ops = [];
    if (!p.src && p.bg) { paint.fillC(p.bg); paint.ops.push(rectangle(0, 0, p.w, p.h), fill()); } for (const n of p.nodes) await paint.node(n);
    if (paint.ops.length) t.pushOperators(pushGraphicsState(), concatTransformationMatrix(...m), ...paint.ops, popGraphicsState());
    const fs = fieldsOf(p); if (!fs.length) continue; const form = out.getForm();
    for (const n of fs) {
      if (inPlace && n.origin) {
        const x = form.getFieldMaybe(n.key) as unknown as Record<string, (...a: unknown[]) => void> | undefined; if (!x) continue; const c = (x as object).constructor;
        try { if (n.kind === 'text' && 'setText' in x) { if (((x.getText as () => unknown)() ?? '') !== n.value) x.setText(n.value || undefined); } else if (n.kind === 'check' && 'check' in x) { n.value ? x.check() : x.uncheck(); } else if (n.kind === 'radio' && 'select' in x) { if (n.value && n.option) x.select(n.option); } else if (n.kind === 'select' && 'select' in x && n.value) x.select(n.value); } catch (e) { throw new Error(`The field “${n.key}” (${c.name}) could not be filled: ${e instanceof Error ? e.message : e}`); } continue;
      }
      const at = back(n.x, n.y, n.w, n.h); const paintBox = { ...at, borderWidth: n.origin ? 0 : n.strokeW }; const had = form.getFieldMaybe(n.key);
      if (n.kind === 'radio') { const g = (had as never) ?? form.createRadioGroup(n.key); (g as ReturnType<typeof form.createRadioGroup>).addOptionToPage(n.option || n.id, t, paintBox); if (n.value) (g as ReturnType<typeof form.createRadioGroup>).select(n.option || n.id); continue; }
      let key = n.key; for (let k = 2; form.getFieldMaybe(key); k++) key = `${n.key} ${k}`;
      if (n.kind === 'check') { const c = form.createCheckBox(key); c.addToPage(t, paintBox); if (n.value) c.check(); } else if (n.kind === 'select') { const c = form.createDropdown(key); c.addOptions(n.options ?? []); if (n.value) { if (!(n.options ?? []).includes(n.value)) c.addOptions([n.value]); c.select(n.value); } c.addToPage(t, paintBox); } else { const c = form.createTextField(key); if (n.multiline) c.enableMultiline(); if (n.value) c.setText(n.value); c.addToPage(t, paintBox); c.setFontSize(n.size); }
    }
  }
  if (inPlace) { const live = new Set(pages.flatMap((p) => fieldsOf(p).map((n) => n.key))); const known = new Set<string>(); for (let i = 1; i <= only!.pdf!.numPages; i++) for (const w of (await (await only!.pdf!.getPage(i)).getAnnotations()) as Record<string, any>[]) if (w.subtype === 'Widget' && w.fieldName && !w.pushButton && w.fieldType !== 'Sig' && !w.hidden) known.add(w.fieldName); for (const k of known) if (!live.has(k)) { const x = out.getForm().getFieldMaybe(k); if (x) out.getForm().removeField(x); } }
  standOn(); if (opt.flatten && (inPlace || pages.some((p) => fieldsOf(p).length))) out.getForm().flatten();
  return out.save();
}
