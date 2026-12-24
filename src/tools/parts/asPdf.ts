import { PDFDocument } from 'pdf-lib';
import { classifyFile } from '../../utils/matcher';
import { canvasToBlob, decodeImageToCanvas } from '../../utils/imageCodecs';

/** Any ticked file as a PDF: a PDF as it is, an image as one page. */
export async function asPdf(file: File, size: 'fit' | 'a4' = 'a4'): Promise<PDFDocument> {
  if (classifyFile(file) === 'pdf') return PDFDocument.load(await file.arrayBuffer());
  const canvas = await decodeImageToCanvas(file), pdf = await PDFDocument.create();
  const img = await pdf.embedPng(await (await canvasToBlob(canvas, 'image/png')).arrayBuffer());
  const [w, h, margin] = size === 'fit' ? [canvas.width, canvas.height, 0] : [595.28, 841.89, 24];
  const s = Math.min((w - margin * 2) / canvas.width, (h - margin * 2) / canvas.height);
  pdf.addPage([w, h]).drawImage(img, { x: (w - canvas.width * s) / 2, y: (h - canvas.height * s) / 2, width: canvas.width * s, height: canvas.height * s });
  // Saved and opened again, so its page can be copied like any other.
  return PDFDocument.load(await pdf.save());
}
