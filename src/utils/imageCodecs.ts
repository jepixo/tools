import UTIF from 'utif';
import { readPsd, writePsd } from 'ag-psd';
import { GIFEncoder, quantize, applyPalette } from 'gifenc';
import UPNG from 'upng-js';
import { PDFDocument } from 'pdf-lib';

export type OutputFormat =
  | 'jpeg'
  | 'png'
  | 'webp'
  | 'avif'
  | 'gif'
  | 'bmp'
  | 'ico'
  | 'icns'
  | 'tiff'
  | 'psd'
  | 'tga'
  | 'qoi'
  | 'pnm'
  | 'pdf'
  | 'svg'
  | 'base64';

export const FORMAT_META: Record<
  OutputFormat,
  { label: string; ext: string; mime: string; lossy: boolean; note: string }
> = {
  jpeg: { label: 'JPEG', ext: 'jpg', mime: 'image/jpeg', lossy: true, note: 'Smaller photos; flattens transparency' },
  png: { label: 'PNG', ext: 'png', mime: 'image/png', lossy: false, note: 'Lossless; preserves transparency' },
  webp: { label: 'WebP', ext: 'webp', mime: 'image/webp', lossy: true, note: 'Modern web format with alpha' },
  avif: { label: 'AVIF', ext: 'avif', mime: 'image/avif', lossy: true, note: 'High compression via WASM (slower)' },
  gif: { label: 'GIF', ext: 'gif', mime: 'image/gif', lossy: false, note: '256-color palette' },
  bmp: { label: 'BMP', ext: 'bmp', mime: 'image/bmp', lossy: false, note: 'Uncompressed bitmap' },
  ico: { label: 'ICO', ext: 'ico', mime: 'image/x-icon', lossy: false, note: 'Windows multi-size icon (16–256px)' },
  icns: { label: 'ICNS', ext: 'icns', mime: 'image/icns', lossy: false, note: 'macOS icon container' },
  tiff: { label: 'TIFF', ext: 'tiff', mime: 'image/tiff', lossy: false, note: 'Lossless archival raster' },
  psd: { label: 'PSD', ext: 'psd', mime: 'image/vnd.adobe.photoshop', lossy: false, note: 'Photoshop document (flat layer)' },
  tga: { label: 'TGA', ext: 'tga', mime: 'image/x-tga', lossy: false, note: 'Truevision Targa 32-bit' },
  qoi: { label: 'QOI', ext: 'qoi', mime: 'image/qoi', lossy: false, note: 'Quite OK Image lossless format' },
  pnm: { label: 'PNM (PPM)', ext: 'ppm', mime: 'image/x-portable-pixmap', lossy: false, note: 'Portable Pixmap P6' },
  pdf: { label: 'PDF', ext: 'pdf', mime: 'application/pdf', lossy: false, note: 'Image embedded in a PDF page' },
  svg: { label: 'SVG', ext: 'svg', mime: 'image/svg+xml', lossy: false, note: 'SVG container with embedded raster' },
  base64: { label: 'Base64', ext: 'txt', mime: 'text/plain', lossy: false, note: 'Data URL text string' },
};

export async function decodeImageToCanvas(file: File): Promise<HTMLCanvasElement> {
  const name = file.name.toLowerCase();
  const type = file.type.toLowerCase();

  if (/\.(hei[cf])$/i.test(name) || type.includes('heic') || type.includes('heif')) {
    const mod = await import('heic2any');
    const heic2any = mod.default;
    const blob = (await heic2any({ blob: file, toType: 'image/png' })) as Blob;
    return bitmapToCanvas(await createImageBitmap(blob));
  }

  if (/\.(tiff?)$/i.test(name) || type === 'image/tiff') {
    const buf = await file.arrayBuffer();
    const ifds = UTIF.decode(buf);
    if (!ifds.length) throw new Error('Empty TIFF file');
    UTIF.decodeImage(buf, ifds[0]);
    const rgba = UTIF.toRGBA8(ifds[0]);
    return rgbaToCanvas(new Uint8ClampedArray(rgba), ifds[0].width, ifds[0].height);
  }

  if (name.endsWith('.psd') || type.includes('photoshop')) {
    const buf = await file.arrayBuffer();
    const psd = readPsd(buf);
    if (!psd.canvas) throw new Error('PSD has no composite image data');
    return psd.canvas as HTMLCanvasElement;
  }

  if (name.endsWith('.tga')) {
    return decodeTga(new Uint8Array(await file.arrayBuffer()));
  }

  if (name.endsWith('.qoi')) {
    return decodeQoi(new Uint8Array(await file.arrayBuffer()));
  }

  if (/\.(pnm|ppm|pgm|pbm)$/i.test(name)) {
    return decodePnm(new Uint8Array(await file.arrayBuffer()));
  }

  if (name.endsWith('.pdf') || type === 'application/pdf') {
    const { openPdfJsDocument, renderPdfPageToCanvas } = await import('./pdfCore');
    const doc = await openPdfJsDocument(file);
    return renderPdfPageToCanvas(doc, 1, 2);
  }

  // Standard browser decode (JPEG, PNG, WebP, AVIF, GIF, BMP, ICO, SVG)
  try {
    const bmp = await createImageBitmap(file);
    return bitmapToCanvas(bmp);
  } catch {
    // Fallback via HTMLImageElement (e.g. some SVGs)
    const url = URL.createObjectURL(file);
    try {
      const img = await new Promise<HTMLImageElement>((res, rej) => {
        const el = new Image();
        el.onload = () => res(el);
        el.onerror = () => rej(new Error(`Cannot decode ${file.name}`));
        el.src = url;
      });
      const c = document.createElement('canvas');
      c.width = img.naturalWidth || 512;
      c.height = img.naturalHeight || 512;
      c.getContext('2d')!.drawImage(img, 0, 0);
      return c;
    } finally {
      URL.revokeObjectURL(url);
    }
  }
}

/** Every page of a TIFF, or nothing for any other file. Small previews inside a file do not count as pages. */
export async function tiffPages(file: File): Promise<HTMLCanvasElement[] | null> {
  if (!/\.tiff?$/i.test(file.name) && file.type !== 'image/tiff') return null;
  const buf = await file.arrayBuffer(), out: HTMLCanvasElement[] = [];
  for (const ifd of UTIF.decode(buf)) {
    if (((ifd as unknown as { t254?: number[] }).t254?.[0] ?? 0) & 1) continue;
    UTIF.decodeImage(buf, ifd); if (ifd.width && ifd.height) out.push(rgbaToCanvas(new Uint8ClampedArray(UTIF.toRGBA8(ifd)), ifd.width, ifd.height));
  }
  if (!out.length) throw new Error('Empty TIFF file');
  return out;
}

function bitmapToCanvas(bmp: ImageBitmap): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = bmp.width;
  c.height = bmp.height;
  c.getContext('2d')!.drawImage(bmp, 0, 0);
  bmp.close();
  return c;
}

function rgbaToCanvas(rgba: Uint8ClampedArray, w: number, h: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  const imgData = new ImageData(new Uint8ClampedArray(rgba), w, h);
  ctx.putImageData(imgData, 0, 0);
  return c;
}

export async function encodeCanvas(
  canvas: HTMLCanvasElement,
  format: OutputFormat,
  quality = 85,
  bgHex = '#ffffff',
): Promise<Blob> {
  const q = Math.max(0.05, Math.min(1, quality / 100));
  const w = canvas.width;
  const h = canvas.height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;

  // For formats written without transparency, which would turn see-through areas black.
  const flatPixels = () => flattenCanvas(canvas, bgHex).getContext('2d')!.getImageData(0, 0, w, h);

  if (format === 'jpeg') {
    const flat = flattenCanvas(canvas, bgHex);
    return canvasToBlob(flat, 'image/jpeg', q);
  }
  if (format === 'png') {
    return canvasToBlob(canvas, 'image/png');
  }
  if (format === 'webp') {
    const blob = await canvasToBlob(canvas, 'image/webp', q);
    if (blob.type === 'image/webp') return blob;
    const { encode } = await import('@jsquash/webp');
    const buf = await encode(ctx.getImageData(0, 0, w, h), { quality });
    return new Blob([buf], { type: 'image/webp' });
  }
  if (format === 'avif') {
    const { encode } = await import('@jsquash/avif');
    const buf = await encode(ctx.getImageData(0, 0, w, h), { quality });
    return new Blob([buf], { type: 'image/avif' });
  }
  if (format === 'gif') {
    const { data } = flatPixels();
    const palette = quantize(data, 256);
    const index = applyPalette(data, palette);
    const gif = GIFEncoder();
    gif.writeFrame(index, w, h, { palette });
    gif.finish();
    return new Blob([gif.bytes().buffer as ArrayBuffer], { type: 'image/gif' });
  }
  if (format === 'tiff') {
    const { data } = ctx.getImageData(0, 0, w, h);
    const buf = UTIF.encodeImage(data, w, h);
    return new Blob([buf], { type: 'image/tiff' });
  }
  if (format === 'psd') {
    const buf = writePsd({ width: w, height: h, canvas });
    return new Blob([buf], { type: 'image/vnd.adobe.photoshop' });
  }
  if (format === 'bmp') {
    return new Blob([encodeBmp(flatPixels()).buffer as ArrayBuffer], { type: 'image/bmp' });
  }
  if (format === 'ico') {
    return encodeIco(canvas);
  }
  if (format === 'icns') {
    return encodeIcns(canvas);
  }
  if (format === 'tga') {
    return new Blob([encodeTga(ctx.getImageData(0, 0, w, h)).buffer as ArrayBuffer], { type: 'image/x-tga' });
  }
  if (format === 'qoi') {
    return new Blob([encodeQoi(ctx.getImageData(0, 0, w, h)).buffer as ArrayBuffer], { type: 'image/qoi' });
  }
  if (format === 'pnm') {
    return new Blob([encodePpm(flatPixels()).buffer as ArrayBuffer], { type: 'image/x-portable-pixmap' });
  }
  if (format === 'pdf') {
    const pngBlob = await canvasToBlob(canvas, 'image/png');
    const pdf = await PDFDocument.create();
    const img = await pdf.embedPng(await pngBlob.arrayBuffer());
    const page = pdf.addPage([w, h]);
    page.drawImage(img, { x: 0, y: 0, width: w, height: h });
    const bytes = await pdf.save();
    return new Blob([bytes.buffer as ArrayBuffer], { type: 'application/pdf' });
  }
  if (format === 'svg') {
    const dataUrl = canvas.toDataURL('image/png');
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><image href="${dataUrl}" width="${w}" height="${h}"/></svg>`;
    return new Blob([svg], { type: 'image/svg+xml' });
  }
  if (format === 'base64') {
    return new Blob([canvas.toDataURL('image/png')], { type: 'text/plain' });
  }
  return canvasToBlob(canvas, 'image/png');
}

export function flattenCanvas(src: HTMLCanvasElement, bgHex: string): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = src.width;
  c.height = src.height;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.drawImage(src, 0, 0);
  return c;
}

export function canvasToBlob(canvas: HTMLCanvasElement, type: string, quality?: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error(`Failed to encode ${type}`))),
      type,
      quality,
    );
  });
}

/** The picture centred in a box of this size, as large as it fits without changing its shape. */
export function fitted(src: HTMLCanvasElement, w: number, h: number, bgHex?: string): HTMLCanvasElement {
  const c = document.createElement('canvas'), k = Math.min(w / src.width, h / src.height), sw = src.width * k, sh = src.height * k;
  c.width = w; c.height = h;
  const ctx = c.getContext('2d')!; ctx.imageSmoothingQuality = 'high';
  if (bgHex) { ctx.fillStyle = bgHex; ctx.fillRect(0, 0, w, h); }
  ctx.drawImage(src, (w - sw) / 2, (h - sh) / 2, sw, sh);
  return c;
}

export async function encodeApngFromCanvases(frames: HTMLCanvasElement[], delayMs: number): Promise<Blob> {
  const w = frames[0].width;
  const h = frames[0].height;
  const bufs = frames.map((f) => fitted(f, w, h).getContext('2d')!.getImageData(0, 0, w, h).data.buffer);
  const delays = frames.map(() => delayMs);
  const apngBuf = UPNG.encode(bufs, w, h, 0, delays);
  return new Blob([apngBuf], { type: 'image/png' });
}

function encodeBmp(img: ImageData): Uint8Array {
  const { width: w, height: h, data } = img;
  const rowSize = w * 4;
  const pixelBytes = rowSize * h;
  const buf = new ArrayBuffer(54 + pixelBytes);
  const dv = new DataView(buf);
  dv.setUint8(0, 0x42);
  dv.setUint8(1, 0x4d);
  dv.setUint32(2, 54 + pixelBytes, true);
  dv.setUint32(10, 54, true);
  dv.setUint32(14, 40, true);
  dv.setInt32(18, w, true);
  dv.setInt32(22, -h, true); // top-down
  dv.setUint16(26, 1, true);
  dv.setUint16(28, 32, true);
  const out = new Uint8Array(buf);
  for (let i = 0; i < data.length; i += 4) {
    const o = 54 + i;
    out[o] = data[i + 2];
    out[o + 1] = data[i + 1];
    out[o + 2] = data[i];
    out[o + 3] = data[i + 3];
  }
  return out;
}

/** Icons are square; the picture keeps its shape and is centred in them. */
export function square(canvas: HTMLCanvasElement, size: number): HTMLCanvasElement {
  const c = document.createElement('canvas'), k = size / Math.max(canvas.width, canvas.height), w = canvas.width * k, h = canvas.height * k;
  c.width = size; c.height = size;
  const ctx = c.getContext('2d')!; ctx.imageSmoothingQuality = 'high'; ctx.drawImage(canvas, (size - w) / 2, (size - h) / 2, w, h);
  return c;
}

async function encodeIco(canvas: HTMLCanvasElement, sizes = [16, 32, 48, 256]): Promise<Blob> {
  const payloads: { size: number; data: Uint8Array }[] = [];
  for (const s of sizes) {
    const b = await canvasToBlob(square(canvas, s), 'image/png');
    payloads.push({ size: s, data: new Uint8Array(await b.arrayBuffer()) });
  }
  const headerSize = 6 + 16 * payloads.length;
  const totalSize = headerSize + payloads.reduce((a, p) => a + p.data.length, 0);
  const out = new Uint8Array(totalSize);
  const dv = new DataView(out.buffer);
  dv.setUint16(0, 0, true);
  dv.setUint16(2, 1, true);
  dv.setUint16(4, payloads.length, true);
  let offset = headerSize;
  payloads.forEach((p, i) => {
    const entry = 6 + i * 16;
    out[entry] = p.size >= 256 ? 0 : p.size;
    out[entry + 1] = p.size >= 256 ? 0 : p.size;
    dv.setUint16(entry + 4, 1, true);
    dv.setUint16(entry + 6, 32, true);
    dv.setUint32(entry + 8, p.data.length, true);
    dv.setUint32(entry + 12, offset, true);
    out.set(p.data, offset);
    offset += p.data.length;
  });
  return new Blob([out.buffer as ArrayBuffer], { type: 'image/x-icon' });
}

async function encodeIcns(canvas: HTMLCanvasElement): Promise<Blob> {
  const entries: { type: string; size: number }[] = [
    { type: 'ic07', size: 128 },
    { type: 'ic08', size: 256 },
    { type: 'ic09', size: 512 },
  ];
  const chunks: { type: string; data: Uint8Array }[] = [];
  for (const e of entries) {
    const b = await canvasToBlob(square(canvas, e.size), 'image/png');
    chunks.push({ type: e.type, data: new Uint8Array(await b.arrayBuffer()) });
  }
  const total = 8 + chunks.reduce((a, ch) => a + 8 + ch.data.length, 0);
  const out = new Uint8Array(total);
  const dv = new DataView(out.buffer);
  out.set([0x69, 0x63, 0x6e, 0x73], 0); // 'icns'
  dv.setUint32(4, total, false);
  let pos = 8;
  for (const ch of chunks) {
    for (let i = 0; i < 4; i++) out[pos + i] = ch.type.charCodeAt(i);
    dv.setUint32(pos + 4, 8 + ch.data.length, false);
    out.set(ch.data, pos + 8);
    pos += 8 + ch.data.length;
  }
  return new Blob([out.buffer as ArrayBuffer], { type: 'image/icns' });
}

function encodeTga(img: ImageData): Uint8Array {
  const { width: w, height: h, data } = img;
  const out = new Uint8Array(18 + w * h * 4);
  const dv = new DataView(out.buffer);
  out[2] = 2; // uncompressed true-color
  dv.setUint16(12, w, true);
  dv.setUint16(14, h, true);
  out[16] = 32;
  out[17] = 0x28; // top-left origin + 8 alpha bits
  for (let i = 0; i < data.length; i += 4) {
    const o = 18 + i;
    out[o] = data[i + 2];
    out[o + 1] = data[i + 1];
    out[o + 2] = data[i];
    out[o + 3] = data[i + 3];
  }
  return out;
}

function decodeTga(bytes: Uint8Array): HTMLCanvasElement {
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  // 2 is colour and 3 is grey; 10 and 11 are the same, packed.
  const packed = bytes[2] === 10 || bytes[2] === 11, grey = bytes[2] === 3 || bytes[2] === 11;
  if (!packed && !grey && bytes[2] !== 2) throw new Error('This kind of TGA is not supported');
  const w = dv.getUint16(12, true);
  const h = dv.getUint16(14, true);
  const bpp = bytes[16];
  const topDown = (bytes[17] & 0x20) !== 0;
  const idLen = bytes[0];
  if (!w || !h || (grey ? bpp !== 8 : bpp !== 24 && bpp !== 32)) throw new Error('This kind of TGA is not supported');
  let offset = 18 + idLen;
  const rgba = new Uint8ClampedArray(w * h * 4);
  const step = bpp / 8;
  if (packed) {
    const flat = new Uint8Array(w * h * step);
    for (let at = 0; at < flat.length && offset < bytes.length;) {
      const head = bytes[offset++], n = ((head & 127) + 1) * step;
      if (head & 128) { for (let i = 0; i < n && at + i < flat.length; i++) flat[at + i] = bytes[offset + (i % step)]; offset += step; }
      else { flat.set(bytes.subarray(offset, offset + Math.min(n, flat.length - at)), at); offset += n; }
      at += n;
    }
    bytes = flat; offset = 0;
  }
  for (let y = 0; y < h; y++) {
    const dstY = topDown ? y : h - 1 - y;
    for (let x = 0; x < w; x++) {
      const dst = (dstY * w + x) * 4;
      rgba[dst] = bytes[offset + (grey ? 0 : 2)];
      rgba[dst + 1] = bytes[offset + (grey ? 0 : 1)];
      rgba[dst + 2] = bytes[offset];
      rgba[dst + 3] = step === 4 ? bytes[offset + 3] : 255;
      offset += step;
    }
  }
  return rgbaToCanvas(rgba, w, h);
}

function encodeQoi(img: ImageData): Uint8Array {
  const { width: w, height: h, data } = img;
  const out = new Uint8Array(14 + w * h * 5 + 8);
  const dv = new DataView(out.buffer);
  out.set([0x71, 0x6f, 0x69, 0x66], 0); // 'qoif'
  dv.setUint32(4, w, false);
  dv.setUint32(8, h, false);
  out[12] = 4;
  out[13] = 0;
  let p = 14;
  const index = new Uint8Array(64 * 4);
  let pr = 0, pg = 0, pb = 0, pa = 255;
  let run = 0;
  const len = data.length;
  for (let i = 0; i < len; i += 4) {
    const r = data[i], g = data[i + 1], b = data[i + 2], a = data[i + 3];
    if (r === pr && g === pg && b === pb && a === pa) {
      run++;
      if (run === 62 || i + 4 >= len) {
        out[p++] = 0xc0 | (run - 1);
        run = 0;
      }
    } else {
      if (run > 0) {
        out[p++] = 0xc0 | (run - 1);
        run = 0;
      }
      const idx = ((r * 3 + g * 5 + b * 7 + a * 11) & 63) * 4;
      if (index[idx] === r && index[idx + 1] === g && index[idx + 2] === b && index[idx + 3] === a) {
        out[p++] = idx >> 2;
      } else {
        index[idx] = r; index[idx + 1] = g; index[idx + 2] = b; index[idx + 3] = a;
        if (a === pa) {
          const vr = ((r - pr) << 24) >> 24;
          const vg = ((g - pg) << 24) >> 24;
          const vb = ((b - pb) << 24) >> 24;
          if (vr > -3 && vr < 2 && vg > -3 && vg < 2 && vb > -3 && vb < 2) {
            out[p++] = 0x40 | ((vr + 2) << 4) | ((vg + 2) << 2) | (vb + 2);
          } else {
            const vgr = vr - vg;
            const vgb = vb - vg;
            if (vgr > -9 && vgr < 8 && vg > -33 && vg < 32 && vgb > -9 && vgb < 8) {
              out[p++] = 0x80 | (vg + 32);
              out[p++] = ((vgr + 8) << 4) | (vgb + 8);
            } else {
              out[p++] = 0xfe; out[p++] = r; out[p++] = g; out[p++] = b;
            }
          }
        } else {
          out[p++] = 0xff; out[p++] = r; out[p++] = g; out[p++] = b; out[p++] = a;
        }
      }
      pr = r; pg = g; pb = b; pa = a;
    }
  }
  out.set([0, 0, 0, 0, 0, 0, 0, 1], p);
  return out.subarray(0, p + 8);
}

function decodeQoi(bytes: Uint8Array): HTMLCanvasElement {
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (bytes[0] !== 0x71 || bytes[1] !== 0x6f || bytes[2] !== 0x69 || bytes[3] !== 0x66) {
    throw new Error('Invalid QOI header');
  }
  const w = dv.getUint32(4, false);
  const h = dv.getUint32(8, false);
  const rgba = new Uint8ClampedArray(w * h * 4);
  const index = new Uint8Array(64 * 4);
  let r = 0, g = 0, b = 0, a = 255;
  let run = 0;
  let p = 14;
  for (let px = 0; px < rgba.length; px += 4) {
    if (run > 0) {
      run--;
    } else if (p < bytes.length - 8) {
      const b1 = bytes[p++];
      if (b1 === 0xfe) {
        r = bytes[p++]; g = bytes[p++]; b = bytes[p++];
      } else if (b1 === 0xff) {
        r = bytes[p++]; g = bytes[p++]; b = bytes[p++]; a = bytes[p++];
      } else if ((b1 & 0xc0) === 0x00) {
        const idx = b1 * 4;
        r = index[idx]; g = index[idx + 1]; b = index[idx + 2]; a = index[idx + 3];
      } else if ((b1 & 0xc0) === 0x40) {
        r = (r + ((b1 >> 4) & 3) - 2) & 255;
        g = (g + ((b1 >> 2) & 3) - 2) & 255;
        b = (b + (b1 & 3) - 2) & 255;
      } else if ((b1 & 0xc0) === 0x80) {
        const b2 = bytes[p++];
        const vg = (b1 & 0x3f) - 32;
        r = (r + vg - 8 + ((b2 >> 4) & 0xf)) & 255;
        g = (g + vg) & 255;
        b = (b + vg - 8 + (b2 & 0xf)) & 255;
      } else if ((b1 & 0xc0) === 0xc0) {
        run = b1 & 0x3f;
      }
      const idx = ((r * 3 + g * 5 + b * 7 + a * 11) & 63) * 4;
      index[idx] = r; index[idx + 1] = g; index[idx + 2] = b; index[idx + 3] = a;
    }
    rgba[px] = r; rgba[px + 1] = g; rgba[px + 2] = b; rgba[px + 3] = a;
  }
  return rgbaToCanvas(rgba, w, h);
}

function encodePpm(img: ImageData): Uint8Array {
  const { width: w, height: h, data } = img;
  const header = new TextEncoder().encode(`P6\n${w} ${h}\n255\n`);
  const out = new Uint8Array(header.length + w * h * 3);
  out.set(header, 0);
  let p = header.length;
  for (let i = 0; i < data.length; i += 4) {
    out[p++] = data[i];
    out[p++] = data[i + 1];
    out[p++] = data[i + 2];
  }
  return out;
}

/** Reads all six kinds: P1 to P3 are written as text, P4 to P6 as bytes; black and white, grey, colour. */
function decodePnm(bytes: Uint8Array): HTMLCanvasElement {
  let p = 0;
  const skip = () => { for (; p < bytes.length; p++) { if (bytes[p] === 35) while (p < bytes.length && bytes[p] !== 10) p++; else if (bytes[p] > 32) return; } };
  const token = () => { skip(); const from = p; while (p < bytes.length && bytes[p] > 32 && bytes[p] !== 35) p++; return new TextDecoder().decode(bytes.subarray(from, p)); };
  const kind = Number(/^P([1-6])$/.exec(token())?.[1]); if (!kind) throw new Error('This is not a PNM picture');
  const w = parseInt(token(), 10), h = parseInt(token(), 10), bits = kind === 1 || kind === 4, max = bits ? 1 : parseInt(token(), 10), colours = kind === 3 || kind === 6 ? 3 : 1;
  if (!(w > 0 && h > 0 && max > 0) || w * h > bytes.length * 8) throw new Error('This PNM picture is damaged');
  p++; // the one space after the numbers
  const rgba = new Uint8ClampedArray(w * h * 4), row = Math.ceil(w / 8), start = p;
  const next = (i: number): number => {
    if (kind === 1) { skip(); return bytes[p++] === 49 ? 0 : 1; }
    if (kind === 4) return (bytes[start + Math.floor(i / w) * row + ((i % w) >> 3)] >> (7 - ((i % w) & 7))) & 1 ? 0 : 1;
    if (kind < 4) return parseInt(token(), 10) || 0;
    return max > 255 ? (bytes[p++] << 8) | bytes[p++] : bytes[p++];
  };
  for (let i = 0; i < w * h; i++) {
    const r = next(i), g = colours === 3 ? next(i) : r, b = colours === 3 ? next(i) : r;
    rgba[i * 4] = (r / max) * 255; rgba[i * 4 + 1] = (g / max) * 255; rgba[i * 4 + 2] = (b / max) * 255; rgba[i * 4 + 3] = 255;
  }
  return rgbaToCanvas(rgba, w, h);
}
