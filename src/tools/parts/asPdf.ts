import { PDFDocument, type PDFImage } from 'pdf-lib';
import { classifyFile } from '../../utils/matcher';
import { turnOfJpeg } from './jpeg';
import { canvasToBlob, decodeImageToCanvas } from '../../utils/imageCodecs';

const clear = (c: HTMLCanvasElement) => { const px = c.getContext('2d', { willReadFrequently: true })!.getImageData(0, 0, c.width, c.height).data; for (let i = 3; i < px.length; i += 4) if (px[i] < 250) return true; return false; };
/** A picture ready to be put on a page. A JPG that stands upright goes in as it is, so nothing is lost and the PDF is no larger than its photos. `most` is its longest side in dots. */
export async function pictureIn(doc: PDFDocument, file: File | HTMLCanvasElement, most = Infinity, quality = 0.92): Promise<PDFImage> {
  if (file instanceof File && most === Infinity) { const b = new Uint8Array(await file.arrayBuffer()); if (b[0] === 0xff && b[1] === 0xd8 && turnOfJpeg(b) === 1) try { return await doc.embedJpg(b); } catch { /* it goes the long way round */ } }
  let c = file instanceof File ? await decodeImageToCanvas(file) : file; const k = Math.min(1, most / Math.max(c.width, c.height)); if (k < 1) { const s = document.createElement('canvas'); s.width = Math.max(1, Math.round(c.width * k)); s.height = Math.max(1, Math.round(c.height * k)); const g = s.getContext('2d')!; g.imageSmoothingQuality = 'high'; g.drawImage(c, 0, 0, s.width, s.height); c = s; }
  const see = clear(c), png = see || c.width * c.height < 160_000 ? await canvasToBlob(c, 'image/png') : null; if (see) return doc.embedPng(await png!.arrayBuffer());
  const jpg = await canvasToBlob(c, 'image/jpeg', quality); return png && png.size < jpg.size * 1.5 ? doc.embedPng(await png.arrayBuffer()) : doc.embedJpg(await jpg.arrayBuffer());
}

/** Any ticked file as a PDF: a PDF as it is, an image as one page. */
export async function asPdf(file: File, size: 'fit' | 'a4' = 'a4'): Promise<PDFDocument> {
  if (classifyFile(file) === 'pdf') return PDFDocument.load(await file.arrayBuffer());
  const pdf = await PDFDocument.create(), img = await pictureIn(pdf, file), wide = img.width > img.height * 1.02, [w, h, margin] = size === 'fit' ? [img.width, img.height, 0] : wide ? [841.89, 595.28, 24] : [595.28, 841.89, 24];
  const s = Math.min((w - margin * 2) / img.width, (h - margin * 2) / img.height); pdf.addPage([w, h]).drawImage(img, { x: (w - img.width * s) / 2, y: (h - img.height * s) / 2, width: img.width * s, height: img.height * s });
  // Saved and opened again, so its page can be copied like any other.
  return PDFDocument.load(await pdf.save());
}
