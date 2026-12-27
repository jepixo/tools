import { decodePDFRawStream, PDFArray, PDFDict, PDFDocument, PDFName, PDFNumber, PDFRawStream, PDFRef, PDFStream, type PDFObject } from 'pdf-lib';
import { canvasToBlob } from '../../utils/imageCodecs';

/*
 * Makes a PDF smaller without touching its text: pictures are brought down to the sharpness their place on the page needs, everything is
 * packed again, and what nothing in the file points to any more is left out.
 */
const N = (s: string) => PDFName.of(s);
export interface Squeeze { dpi: number; quality: number }
/** From nearly the same to as small as it gets while still being readable. */
export const LADDER: Squeeze[] = [{ dpi: 220, quality: 0.82 }, { dpi: 150, quality: 0.7 }, { dpi: 110, quality: 0.58 }, { dpi: 96, quality: 0.45 }, { dpi: 72, quality: 0.38 }, { dpi: 50, quality: 0.28 }];
export const LEVELS = { light: 0, balanced: 1, small: 3 } as const;
/** The same for pages turned into pictures. */
export const PAGES: Squeeze[] = [{ dpi: 150, quality: 0.6 }, { dpi: 120, quality: 0.5 }, { dpi: 100, quality: 0.42 }, { dpi: 80, quality: 0.36 }, { dpi: 64, quality: 0.3 }, { dpi: 50, quality: 0.24 }];

type Matrix = [number, number, number, number, number, number];
const times = (m: Matrix, n: Matrix): Matrix => [m[0] * n[0] + m[1] * n[2], m[0] * n[1] + m[1] * n[3], m[2] * n[0] + m[3] * n[2], m[2] * n[1] + m[3] * n[3], m[4] * n[0] + m[5] * n[2] + n[4], m[4] * n[1] + m[5] * n[3] + n[5]];
const unpacked = (s: PDFStream): Uint8Array => (s instanceof PDFRawStream ? decodePDFRawStream(s).decode() : s.getContents());

/** The signs of a page's drawing orders: numbers, /Names and the orders themselves. Text and pictures written into the page are passed over. */
export function* orders(b: Uint8Array): Generator<string> {
  const space = (c: number) => c === 32 || c === 10 || c === 13 || c === 9 || c === 12 || c === 0, stop = (c: number) => space(c) || '()<>[]{}/%'.includes(String.fromCharCode(c)); let i = 0;
  while (i < b.length) {
    const c = b[i];
    if (space(c)) i++;
    else if (c === 37) while (i < b.length && b[i] !== 10 && b[i] !== 13) i++;
    else if (c === 40) { let deep = 0; do { if (b[i] === 92) i++; else if (b[i] === 40) deep++; else if (b[i] === 41) deep--; i++; } while (deep && i < b.length); yield '()'; }
    else if (c === 60 && b[i + 1] !== 60) { while (i < b.length && b[i] !== 62) i++; i++; yield '()'; }
    else if (c !== 47 && stop(c)) i++;
    else { let e = i + 1; while (e < b.length && !stop(b[e])) e++; const word = String.fromCharCode(...b.subarray(i, Math.min(e, i + 200))); i = e;
      if (word === 'ID') { while (i < b.length && !(b[i] === 69 && b[i + 1] === 73 && space(b[i - 1]) && (i + 2 >= b.length || stop(b[i + 2])))) i++; i += 2; } else yield word; }
  }
}

/** How big each picture stands on paper, in points: the biggest place counts where it is used more than once. */
export function placesOf(doc: PDFDocument): Map<string, [number, number]> {
  const c = doc.context, found = new Map<string, [number, number]>();
  const walk = (bytes: Uint8Array, res: PDFDict | undefined, start: Matrix, depth: number) => {
    const things = c.lookup(res?.get(N('XObject'))); let m = start; const held: Matrix[] = [], args: string[] = [];
    for (const w of orders(bytes)) {
      if (w === 'q') held.push(m); else if (w === 'Q') m = held.pop() ?? start;
      else if (w === 'cm') { const n = args.slice(-6).map(Number); if (n.length === 6 && n.every(Number.isFinite)) m = times(n as Matrix, m); }
      else if (w === 'Do' && things instanceof PDFDict) {
        const ref = things.get(PDFName.of((args.at(-1) ?? '').slice(1).replace(/#([0-9a-f]{2})/gi, (_, h) => String.fromCharCode(parseInt(h, 16))))), x = c.lookup(ref); if (!(x instanceof PDFStream) || !(ref instanceof PDFRef)) { args.length = 0; continue; }
        if (x.dict.get(N('Subtype')) === N('Image')) { const now: [number, number] = [Math.hypot(m[0], m[1]), Math.hypot(m[2], m[3])], had = found.get(ref.tag) ?? [0, 0]; found.set(ref.tag, [Math.max(now[0], had[0]), Math.max(now[1], had[1])]); }
        else if (depth < 12) { const own = c.lookup(x.dict.get(N('Matrix'))), n = own instanceof PDFArray ? own.asArray().map((v) => (c.lookup(v) as PDFNumber).asNumber()) : [1, 0, 0, 1, 0, 0], inner = c.lookup(x.dict.get(N('Resources'))); try { walk(unpacked(x), inner instanceof PDFDict ? inner : res, times(n as Matrix, m), depth + 1); } catch { /* its pictures count as big as the page */ } }
      }
      if (/^[-+.\d/(]/.test(w)) args.push(w); else args.length = 0;
    }
  };
  for (const p of doc.getPages()) try {
    const all = c.lookup(p.node.get(N('Contents'))), parts = (all instanceof PDFArray ? all.asArray().map((x) => c.lookup(x)) : [all]).filter((x): x is PDFStream => x instanceof PDFStream).map(unpacked), bytes = new Uint8Array(parts.reduce((n, x) => n + x.length + 1, 0)); let at = 0; for (const x of parts) { bytes.set(x, at); at += x.length; bytes[at++] = 10; }
    walk(bytes, p.node.Resources(), [1, 0, 0, 1, 0, 0], 0);
  } catch { /* as above */ }
  return found;
}

/** Takes back the sums a PNG-like packing leaves in the rows; nothing if they are of a kind that is not known. */
export function rowsOf(b: Uint8Array, kind: number, wide: number, high: number, each: number): Uint8Array | null {
  const row = wide * each; if (kind === 1) return b.length >= row * high ? b.subarray(0, row * high) : null; const out = new Uint8Array(row * high);
  if (kind === 2) { if (b.length < out.length) return null; out.set(b.subarray(0, out.length)); for (let y = 0; y < high; y++) for (let x = each; x < row; x++) out[y * row + x] = (out[y * row + x] + out[y * row + x - each]) & 255; return out; }
  if (kind < 10 || b.length < (row + 1) * high) return null;
  for (let y = 0; y < high; y++) {
    const how = b[y * (row + 1)], from = y * (row + 1) + 1, to = y * row;
    for (let x = 0; x < row; x++) {
      const l = x >= each ? out[to + x - each] : 0, u = y ? out[to + x - row] : 0, ul = y && x >= each ? out[to + x - row - each] : 0; let add = 0;
      if (how === 1) add = l; else if (how === 2) add = u; else if (how === 3) add = (l + u) >> 1; else if (how === 4) { const p = l + u - ul, a = Math.abs(p - l), d = Math.abs(p - u), e = Math.abs(p - ul); add = a <= d && a <= e ? l : d <= e ? u : ul; } else if (how) return null;
      out[to + x] = (b[from + x] + add) & 255;
    }
  }
  return out;
}

export async function deflate(b: Uint8Array): Promise<Uint8Array> { return new Uint8Array(await new Response(new Blob([b as BlobPart]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer()); }

const number = (doc: PDFDocument, d: PDFDict, key: string) => { const v = doc.context.lookup(d.get(N(key))); return v instanceof PDFNumber ? v.asNumber() : 0; };
/** How many colours a dot has; 0 for ways of writing colour that are left alone. */
function coloursOf(doc: PDFDocument, o: PDFObject | undefined): number {
  const v = doc.context.lookup(o), name = v instanceof PDFName ? v.decodeText() : v instanceof PDFArray ? String(v.get(0)).slice(1) : '';
  if (name === 'DeviceRGB' || name === 'CalRGB') return 3; if (name === 'DeviceGray' || name === 'CalGray') return 1;
  if (name === 'ICCBased') { const s = doc.context.lookup((v as PDFArray).get(1)); return s instanceof PDFStream ? [0, 1, 0, 3][number(doc, s.dict, 'N')] ?? 0 : 0; } return 0;
}
const filtersOf = (doc: PDFDocument, d: PDFDict) => { const f = doc.context.lookup(d.get(N('Filter'))); return (f instanceof PDFArray ? f.asArray().map((x) => doc.context.lookup(x)) : f ? [f] : []).map((x) => (x as PDFName).decodeText()); };
const predictorOf = (doc: PDFDocument, d: PDFDict) => { let p = doc.context.lookup(d.get(N('DecodeParms'))); if (p instanceof PDFArray) p = doc.context.lookup(p.get(p.size() - 1)); return p instanceof PDFDict ? number(doc, p, 'Predictor') || 1 : 1; };

/** The dots of a packed picture, one byte for each colour. */
function dotsOf(doc: PDFDocument, s: PDFRawStream, w: number, h: number, colours: number): Uint8Array | null {
  const filters = filtersOf(doc, s.dict); if (number(doc, s.dict, 'BitsPerComponent') !== 8 || !filters.every((f) => ['FlateDecode', 'LZWDecode', 'RunLengthDecode', 'ASCII85Decode', 'ASCIIHexDecode'].includes(f))) return null;
  return rowsOf(filters.length ? decodePDFRawStream(s).decode() : s.contents, predictorOf(doc, s.dict), w, h, colours);
}
async function pictureOf(doc: PDFDocument, s: PDFRawStream, w: number, h: number, colours: number): Promise<ImageBitmap | HTMLCanvasElement | null> {
  const filters = filtersOf(doc, s.dict);
  if (filters.at(-1) === 'DCTDecode') {
    let bytes = s.contents; if (filters.length > 1) { const d = s.dict.clone(doc.context) as PDFDict; d.set(N('Filter'), doc.context.obj(filters.slice(0, -1))); d.delete(N('DecodeParms')); bytes = decodePDFRawStream(PDFRawStream.of(d, bytes)).decode(); }
    return createImageBitmap(new Blob([bytes as BlobPart], { type: 'image/jpeg' }), { colorSpaceConversion: 'none', imageOrientation: 'none' });
  }
  const b = dotsOf(doc, s, w, h, colours); if (!b) return null;
  const c = document.createElement('canvas'), g = c.getContext('2d')!, d = new ImageData(w, h), to = d.data; c.width = w; c.height = h;
  for (let i = 0, k = 0; i < w * h; i++) { const r = b[k++]; to[i * 4] = r; to[i * 4 + 1] = colours === 3 ? b[k++] : r; to[i * 4 + 2] = colours === 3 ? b[k++] : r; to[i * 4 + 3] = 255; } g.putImageData(d, 0, 0); return c;
}
/** Drawn smaller by halves first: in one big step fine lines would fall through. */
function smaller(pic: CanvasImageSource & { width: number; height: number }, w: number, h: number): HTMLCanvasElement {
  let from: CanvasImageSource = pic, fw = pic.width, fh = pic.height;
  for (;;) { const tw = Math.max(w, Math.ceil(fw / 2)), th = Math.max(h, Math.ceil(fh / 2)), c = document.createElement('canvas'), g = c.getContext('2d')!; c.width = tw; c.height = th; g.imageSmoothingQuality = 'high'; g.drawImage(from, 0, 0, fw, fh, 0, 0, tw, th); if (tw === w && th === h) return c; from = c; fw = tw; fh = th; }
}

export interface Work { /** Called between pictures; throws to stop. */ step?: (done: number, of: number) => Promise<void> | void }
export async function shrink(bytes: Uint8Array, by: Squeeze, work: Work = {}): Promise<Uint8Array> {
  const doc = await PDFDocument.load(bytes, { updateMetadata: false }), c = doc.context, places = placesOf(doc), sizes = doc.getPages().map((p) => p.getSize()), widest: [number, number] = [Math.max(...sizes.map((s) => s.width)), Math.max(...sizes.map((s) => s.height))], big = Math.max(...widest);
  const pics = c.enumerateIndirectObjects().filter((x): x is [PDFRef, PDFRawStream] => x[1] instanceof PDFRawStream && x[1].dict.get(N('Subtype')) === N('Image')), masks = new Set(pics.map(([, s]) => { const m = s.dict.get(N('SMask')); return m instanceof PDFRef ? m.tag : ''; }));
  for (const [i, [ref, s]] of pics.entries()) {
    await work.step?.(i, pics.length); const d = s.dict, w = number(doc, d, 'Width'), h = number(doc, d, 'Height'), colours = coloursOf(doc, d.get(N('ColorSpace')));
    if (masks.has(ref.tag) || !colours || s.contents.length < 3000 || w * h < 4096 || w * h > 2e8 || String(d.get(N('ImageMask'))) === 'true' || d.get(N('Decode')) || c.lookup(d.get(N('Mask'))) instanceof PDFArray) continue;
    const maskRef = d.get(N('SMask')), mask = c.lookup(maskRef); if (mask instanceof PDFStream && mask.dict.get(N('Matte'))) continue;
    try {
      const pic = await pictureOf(doc, s, w, h, colours); if (!pic) continue;
      const at = places.get(ref.tag) ?? [big, big], want = Math.min(1, Math.max(((at[0] || big) / 72) * by.dpi / w, ((at[1] || big) / 72) * by.dpi / h)), k = want > 0.85 ? 1 : want, tw = Math.max(1, Math.round(w * k)), th = Math.max(1, Math.round(h * k));
      const made = smaller(pic, tw, th), jpg = new Uint8Array(await (await canvasToBlob(made, 'image/jpeg', by.quality)).arrayBuffer()); if ('close' in pic) pic.close(); made.width = 0;
      if (jpg.length > s.contents.length * 0.92) continue;
      const n = d.clone(c) as PDFDict; for (const key of ['DecodeParms', 'Length']) n.delete(N(key)); n.set(N('Filter'), N('DCTDecode')); n.set(N('Width'), PDFNumber.of(tw)); n.set(N('Height'), PDFNumber.of(th)); n.set(N('BitsPerComponent'), PDFNumber.of(8)); if (colours === 1) n.set(N('ColorSpace'), N('DeviceRGB'));
      c.assign(ref, PDFRawStream.of(n, jpg));
      // What is see-through goes down with it.
      if (k < 1 && mask instanceof PDFRawStream && maskRef instanceof PDFRef) { const mw = number(doc, mask.dict, 'Width'), mh = number(doc, mask.dict, 'Height'), dots = mw * mh > tw * th * 1.5 ? dotsOf(doc, mask, mw, mh, 1) : null; if (dots) {
        const from = document.createElement('canvas'), id = new ImageData(mw, mh); from.width = mw; from.height = mh; for (let j = 0; j < dots.length; j++) { id.data[j * 4] = id.data[j * 4 + 1] = id.data[j * 4 + 2] = dots[j]; id.data[j * 4 + 3] = 255; } from.getContext('2d')!.putImageData(id, 0, 0);
        const px = smaller(from, tw, th).getContext('2d')!.getImageData(0, 0, tw, th).data, one = new Uint8Array(tw * th); for (let j = 0; j < one.length; j++) one[j] = px[j * 4];
        const packed = await deflate(one), md = mask.dict.clone(c) as PDFDict; for (const key of ['DecodeParms', 'Length']) md.delete(N(key)); md.set(N('Filter'), N('FlateDecode')); md.set(N('Width'), PDFNumber.of(tw)); md.set(N('Height'), PDFNumber.of(th)); if (packed.length < mask.contents.length) c.assign(maskRef, PDFRawStream.of(md, packed));
      } }
    } catch (e) { console.warn('A picture stays as it is', e); }
  }
  await work.step?.(pics.length, pics.length);
  // Small pictures of the pages, and what a drawing program keeps for itself.
  for (const p of doc.getPages()) for (const key of ['Thumb', 'PieceInfo']) p.node.delete(N(key)); doc.catalog.delete(N('PieceInfo')); sweep(doc);
  for (const [ref, s] of c.enumerateIndirectObjects()) if (s instanceof PDFRawStream && !s.dict.get(N('Filter')) && s.contents.length > 200 && s.dict.get(N('Type')) !== N('Metadata')) { const b = await deflate(s.contents); if (b.length < s.contents.length) { const d = s.dict.clone(c) as PDFDict; d.set(N('Filter'), N('FlateDecode')); d.delete(N('DecodeParms')); c.assign(ref, PDFRawStream.of(d, b)); } }
  return doc.save({ updateFieldAppearances: false });
}

/** Leaves out everything that cannot be reached from the top of the file, such as earlier versions of pages. */
export function sweep(doc: PDFDocument) {
  const c = doc.context, been = new Set<string>(), todo: (PDFObject | undefined)[] = [c.trailerInfo.Root, c.trailerInfo.Info, c.trailerInfo.Encrypt, c.trailerInfo.ID];
  while (todo.length) { const o = todo.pop(); if (o instanceof PDFRef) { if (!been.has(o.tag)) { been.add(o.tag); todo.push(c.lookup(o)); } } else if (o instanceof PDFDict) { for (const v of o.values()) todo.push(v); } else if (o instanceof PDFArray) { for (const v of o.asArray()) todo.push(v); } else if (o instanceof PDFStream) todo.push(o.dict); }
  for (const [ref] of c.enumerateIndirectObjects()) if (!been.has(ref.tag)) c.delete(ref);
}

/** The best step of a ladder that comes out within `most` bytes, or else the smallest. Goes by halves, as every step costs time. */
export async function within<T extends { length: number }>(steps: number, most: number, make: (step: number) => Promise<T>): Promise<{ made: T; fits: boolean }> {
  let lo = 0, hi = steps - 1, best: T | undefined, least: T | undefined;
  while (lo <= hi) { const mid = (lo + hi) >> 1, x = await make(mid); if (!least || x.length < least.length) least = x; if (x.length <= most) { best = x; hi = mid - 1; } else lo = mid + 1; }
  return best ? { made: best, fits: true } : { made: least!, fits: false };
}
