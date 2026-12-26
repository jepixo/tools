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

/** Whether nothing is printed on the page. A single short word already counts as something; a speck of dust does not. */
export function isCanvasBlank(canvas: HTMLCanvasElement, threshold = 250): boolean {
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return false;
  const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
  let nonWhite = 0;
  const totalPixels = data.length / 4;
  const specks = Math.max(4, totalPixels * 0.00005);
  for (let i = 0; i < data.length; i += 4) {
    if (data[i] < threshold || data[i + 1] < threshold || data[i + 2] < threshold) {
      nonWhite++;
      if (nonWhite > specks) return false;
    }
  }
  return true;
}

/** The PDF needs a password, or a different one. */
export class WrongPassword extends Error {}

type QpdfModule = {
  FS: {
    writeFile: (path: string, data: Uint8Array) => void;
    readFile: (path: string) => Uint8Array;
    unlink: (path: string) => void;
  };
  callMain: (args: string[]) => number;
};

type QpdfFactory = (opts: { locateFile: (f: string) => string }) => Promise<QpdfModule>;
let qpdfFactoryPromise: Promise<QpdfFactory> | null = null;

export async function runQpdf(inputBytes: Uint8Array, argsForIo: (inPath: string, outPath: string) => string[]): Promise<Uint8Array> {
  if (!qpdfFactoryPromise) {
    qpdfFactoryPromise = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = './lib/qpdf.js';
      script.onload = () => {
        // The file declares its factory as a global called Module.
        const made = (window as unknown as { Module?: QpdfFactory }).Module;
        if (typeof made === 'function') resolve(made);
        else reject(new Error('QPDF module failed to initialize.'));
      };
      script.onerror = () => reject(new Error('Could not load ./lib/qpdf.js'));
      document.head.appendChild(script);
    });
    qpdfFactoryPromise.catch(() => { qpdfFactoryPromise = null; }); // the next run tries again
  }

  const createQpdf = await qpdfFactoryPromise;
  const said: string[] = [];
  // This build ignores printErr and takes hold of console.error as it starts, so that is what listens in.
  const consoleError = console.error;
  console.error = (line: unknown) => { said.push(String(line)); };
  let starting: Promise<QpdfModule>;
  try { starting = createQpdf({ locateFile: (file: string) => `./lib/${file}` }); } finally { console.error = consoleError; }
  const qpdf = await starting;

  const inPath = '/in.pdf';
  const outPath = '/out.pdf';
  try {
    qpdf.FS.writeFile(inPath, inputBytes);
    const code = qpdf.callMain(argsForIo(inPath, outPath));
    if (code !== 0 && code !== 3) {
      if (said.some((l) => /invalid password/i.test(l))) throw new WrongPassword();
      throw new Error(said.find((l) => l.trim())?.replace(/^[^:]*:\s*(\/in\.pdf[^:]*:\s*)?/, '') || `QPDF exited with code ${code}`);
    }
    return qpdf.FS.readFile(outPath);
  } finally {
    try { qpdf.FS.unlink(inPath); } catch { /* ignore */ }
    try { qpdf.FS.unlink(outPath); } catch { /* ignore */ }
  }
}
