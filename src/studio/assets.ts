import type { openPdfJsDocument } from '../utils/pdfCore';
import { uid } from './model';

type PdfDoc = Awaited<ReturnType<typeof openPdfJsDocument>>;
/** Pixels and source files live outside the document so undo snapshots stay tiny. Assets are never mutated: a paint stroke makes a new one. */
export interface Asset { id: string; name: string; kind: 'image' | 'pdf'; w: number; h: number; canvas?: HTMLCanvasElement; bytes?: Uint8Array; pdf?: PdfDoc }
export const assets = new Map<string, Asset>();
export const newCanvas = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
export const ctx2d = (c: HTMLCanvasElement) => c.getContext('2d', { willReadFrequently: true })!;
export function addCanvas(canvas: HTMLCanvasElement, name: string, id = uid('a')): Asset { const a: Asset = { id, name, kind: 'image', canvas, w: canvas.width, h: canvas.height }; assets.set(id, a); return a; }
export async function addPdf(bytes: Uint8Array, name: string, id = uid('a')): Promise<Asset> { const { openPdfJsDocument: read } = await import('../utils/pdfCore'), pdf = await read(bytes.slice()); const a: Asset = { id, name, kind: 'pdf', bytes, pdf, w: 0, h: 0 }; assets.set(id, a); return a; }
export const cloneCanvas = (src: HTMLCanvasElement) => { const c = newCanvas(src.width, src.height); ctx2d(c).drawImage(src, 0, 0); return c; };

/* Rendered source pages, re-rasterised as you zoom in. */
interface Shot { canvas: HTMLCanvasElement; scale: number }
const shots = new Map<string, Shot>(); const pending = new Map<string, { scale: number; job: Promise<Shot | null>; tell: Set<() => void> }>();
export async function shootPage(id: string, index: number, rot: number, scale: number): Promise<Shot | null> {
  const a = assets.get(id); if (!a?.pdf) return null;
  const page = await a.pdf.getPage(index + 1); let vp = page.getViewport({ scale, rotation: (page.rotate + rot) % 360 });
  const big = Math.max(vp.width, vp.height); if (big > 6000) vp = page.getViewport({ scale: (scale * 6000) / big, rotation: (page.rotate + rot) % 360 });
  const canvas = newCanvas(vp.width, vp.height);
  // Form widgets are drawn by our own field layers, so the page is rendered without them.
  await page.render({ canvas, canvasContext: canvas.getContext('2d')!, viewport: vp, annotationMode: 2, intent: document.hidden ? 'print' : 'display' }).promise;
  return { canvas, scale };
}
export function pageShot(id: string, index: number, rot: number, scale: number, ready: () => void): HTMLCanvasElement | null {
  const key = `${id}/${index}/${rot}`; const have = shots.get(key); const want = Math.min(8, Math.max(0.5, 2 ** Math.ceil(Math.log2(Math.max(0.01, scale)))));
  if (have) { shots.delete(key); shots.set(key, have); }
  const due = pending.get(key); if ((!have || have.scale < want) && due && due.scale >= want) due.tell.add(ready); // Everyone waiting for the page hears when it is there.
  else if (!have || have.scale < want) {
    const job = shootPage(id, index, rot, want).catch((e) => { console.error(e); return null; }); const tell = new Set([ready]); pending.set(key, { scale: want, job, tell });
    job.then((s) => { if (pending.get(key)?.job === job) pending.delete(key); if (!s) return; if ((shots.get(key)?.scale ?? 0) < s.scale) shots.set(key, s); while (shots.size > 24) shots.delete(shots.keys().next().value!); tell.forEach((f) => f()); });
  }
  return have?.canvas ?? null;
}
