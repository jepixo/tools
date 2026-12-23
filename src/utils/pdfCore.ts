import * as pdfjsLib from 'pdfjs-dist';
import pdfjsWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfjsWorkerUrl;

export { pdfjsLib };

export async function openPdfJsDocument(fileOrBytes: File | Uint8Array | ArrayBuffer) {
  const data =
    fileOrBytes instanceof File
      ? new Uint8Array(await fileOrBytes.arrayBuffer())
      : fileOrBytes instanceof ArrayBuffer
        ? new Uint8Array(fileOrBytes)
        : fileOrBytes;
  return pdfjsLib.getDocument({ data }).promise;
}

export async function renderPdfPageToCanvas(
  pdfDoc: pdfjsLib.PDFDocumentProxy,
  pageNumber: number,
  scale = 1.5,
): Promise<HTMLCanvasElement> {
  const page = await pdfDoc.getPage(pageNumber);
  const viewport = page.getViewport({ scale });
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.floor(viewport.width));
  canvas.height = Math.max(1, Math.floor(viewport.height));
  const ctx = canvas.getContext('2d')!;
  await page.render({ canvasContext: ctx, viewport, canvas, intent: document.hidden ? 'print' : 'display' }).promise;
  return canvas;
}

export function isCanvasBlank(canvas: HTMLCanvasElement, threshold = 250): boolean {
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return false;
  const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
  let nonWhite = 0;
  const totalPixels = data.length / 4;
  // Sample every 4th pixel for speed
  for (let i = 0; i < data.length; i += 16) {
    if (data[i] < threshold || data[i + 1] < threshold || data[i + 2] < threshold) {
      nonWhite++;
      if (nonWhite > totalPixels * 0.002) return false;
    }
  }
  return true;
}

type QpdfModule = {
  FS: {
    writeFile: (path: string, data: Uint8Array) => void;
    readFile: (path: string) => Uint8Array;
    unlink: (path: string) => void;
  };
  callMain: (args: string[]) => number;
};

let qpdfFactoryPromise: Promise<(opts: { locateFile: (f: string) => string }) => Promise<QpdfModule>> | null = null;

export async function runQpdf(inputBytes: Uint8Array, argsForIo: (inPath: string, outPath: string) => string[]): Promise<Uint8Array> {
  if (!qpdfFactoryPromise) {
    qpdfFactoryPromise = new Promise((resolve, reject) => {
      const w = window as unknown as { createQpdf?: (opts: { locateFile: (f: string) => string }) => Promise<QpdfModule> };
      if (w.createQpdf) {
        resolve(w.createQpdf);
        return;
      }
      const script = document.createElement('script');
      script.src = './lib/qpdf.js';
      script.onload = () => {
        if (w.createQpdf) resolve(w.createQpdf);
        else reject(new Error('QPDF module failed to initialize.'));
      };
      script.onerror = () => reject(new Error('Could not load ./lib/qpdf.js'));
      document.head.appendChild(script);
    });
  }

  const createQpdf = await qpdfFactoryPromise;
  const qpdf = await createQpdf({
    locateFile: (file: string) => `./lib/${file}`,
  });

  const inPath = '/in.pdf';
  const outPath = '/out.pdf';
  try {
    qpdf.FS.writeFile(inPath, inputBytes);
    const code = qpdf.callMain(argsForIo(inPath, outPath));
    if (code !== 0 && code !== 3) {
      throw new Error(`QPDF exited with code ${code}`);
    }
    return qpdf.FS.readFile(outPath);
  } finally {
    try { qpdf.FS.unlink(inPath); } catch { /* ignore */ }
    try { qpdf.FS.unlink(outPath); } catch { /* ignore */ }
  }
}
