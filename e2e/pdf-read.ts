import { PDFDocument } from 'pdf-lib';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import JSZip from 'jszip';

/** The text of each page of a PDF. */
export async function texts(bytes: Uint8Array): Promise<string[]> {
  const doc = await getDocument({ data: new Uint8Array(bytes), verbosity: 0 }).promise, out: string[] = [];
  for (let i = 1; i <= doc.numPages; i++) out.push((await (await doc.getPage(i)).getTextContent()).items.map((it) => ('str' in it ? it.str : '')).join(' ').trim());
  return out;
}
/** Just the page numbers from "Test page 3". */
export const numbers = async (bytes: Uint8Array) => (await texts(bytes)).map((t) => t.match(/\d+/)?.[0] ?? '-').join(' ');
export const load = (bytes: Uint8Array) => PDFDocument.load(bytes);
export async function unzip(bytes: Uint8Array): Promise<Record<string, Buffer>> {
  const zip = await JSZip.loadAsync(bytes), out: Record<string, Buffer> = {};
  for (const name of Object.keys(zip.files)) if (!zip.files[name].dir) out[name] = await zip.files[name].async('nodebuffer');
  return out;
}
