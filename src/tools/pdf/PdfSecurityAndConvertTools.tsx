import React, { useMemo, useState } from 'react';
import ocrWorker from 'tesseract.js/dist/worker.min.js?url';
import ocrCore from 'tesseract.js-core/tesseract-core-lstm.wasm.js?url';
import ocrCoreSimd from 'tesseract.js-core/tesseract-core-simd-lstm.wasm.js?url';
import { PDFDocument } from 'pdf-lib';
import { Download, Lock, Unlock, Wrench } from 'lucide-react';
import { DropZone } from '../../components/DropZone';
import { baseName, formatBytes, pdfToBlob, triggerDownload } from '../../utils/format';
import { openPdfJsDocument, renderPdfPageToCanvas, runQpdf, WrongPassword } from '../../utils/pdfCore';
import { decodeImageToCanvas, canvasToBlob } from '../../utils/imageCodecs';
import type { ToolContextProps } from '../../types/tool';
import { useI18n } from '../../i18n';
import { FileOrder } from '../parts/FileOrder';
import { asPdf } from '../parts/asPdf';
import { pageText, pdfTrouble } from '../parts/pdfPages';
import { useFiles, useResult } from '../parts/files';
import { MultiSelect, Select } from '../parts/Select';
import { useIdentity } from '../parts/identity';

type Exports = 'txt' | 'docx' | 'xlsx' | 'pptx' | 'html' | 'json';
const EXPORTS: Exports[] = ['txt', 'docx', 'xlsx', 'pptx', 'html', 'json'];
const EXPORT_IDS = Object.fromEntries(EXPORTS.map((f) => [f, `pdf2${f}`]));
const SECURITY = { protect: 'pdf-protect', unlock: 'pdf-unlock', repair: 'pdf-repair' };
const OCR = { text: 'ocr-text', 'searchable-pdf': 'ocr-pdf' };
type Shots = 'png' | 'jpeg' | 'webp';
/** A module with one SIMD instruction: the faster OCR engine runs where this is accepted. */
const SIMD = () => WebAssembly.validate(new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0, 1, 5, 1, 96, 0, 1, 123, 3, 2, 1, 0, 10, 10, 1, 8, 0, 65, 0, 253, 15, 253, 98, 11]));
/** The most text one Excel cell may hold, and what fits on one slide. */
const CELL = 32_000, SLIDE = 1800;
const pieces = (text: string, size: number) => Array.from({ length: Math.max(1, Math.ceil(text.length / size)) }, (_, i) => text.slice(i * size, (i + 1) * size));
const escaped = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/* 1. Protect / Unlock / Repair PDF via QPDF WASM */
export const PdfSecurityTool: React.FC<ToolContextProps> = ({ attachedFiles, preset }) => {
  const { t, intlLocale } = useI18n();
  const file = attachedFiles[0] ?? null;
  const [mode, setMode] = useState<'protect' | 'unlock' | 'repair'>((preset?.mode as any) || 'protect');
  useIdentity(SECURITY, [mode], { mode });
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useResult(file, '');
  const [out, setOut] = useResult<{ blob: Blob; name: string } | null>(file, null);

  const run = async () => {
    if (!file) return;
    setBusy(true);
    setErr('');
    setOut(null);
    try {
      const bytes = new Uint8Array(await file.arrayBuffer());
      let outBytes: Uint8Array;
      if (mode === 'protect') {
        if (!password) throw new Error(t('pdf.enterPassword'));
        outBytes = await runQpdf(bytes, (inP, outP) => ['--encrypt', password, password, '256', '--', inP, outP]);
      } else if (mode === 'unlock') {
        outBytes = await runQpdf(bytes, (inP, outP) =>
          password ? [`--password=${password}`, '--decrypt', inP, outP] : ['--decrypt', inP, outP],
        );
      } else {
        outBytes = await runQpdf(bytes, (inP, outP) => [inP, outP]).catch(async (e) => {
          // QPDF gives up when the list of where things are is broken. pdf-lib finds them by reading through the file.
          if (e instanceof WrongPassword) throw e;
          try {
            const found = await PDFDocument.load(bytes, { throwOnInvalidObject: false });
            if (!found.getPageCount()) throw e;
            return await found.save();
          } catch { throw e; }
        });
      }
      const blob = new Blob([outBytes.buffer as ArrayBuffer], { type: 'application/pdf' });
      setOut({ blob, name: `${baseName(file.name)}-${mode}.pdf` });
    } catch (e: any) {
      setErr(e instanceof WrongPassword ? t(mode === 'unlock' ? 'pdf.wrongPassword' : 'pdf.encryptedInput') : e?.message || t('pdf.qpdfFailed'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="field" style={{ gap: 12 }}>
      <DropZone accept="application/pdf,.pdf" label={t('pdf.dropOne')} />
      <div className="grid-2">
        <div className="field">
          <span className="field-label">{t('pdf.securityAction')}</span>
          <Select label={t('pdf.securityAction')} value={mode} onChange={(v) => setMode(v)}>
            <option value="protect">{t('pdf.sec.protect')}</option>
            <option value="unlock">{t('pdf.sec.unlock')}</option>
            <option value="repair">{t('pdf.sec.repair')}</option>
          </Select>
        </div>
        {mode !== 'repair' && (
          <div className="field">
            <span className="field-label">{t(mode === 'protect' ? 'pdf.newPassword' : 'pdf.passwordIf')}</span>
            <input className="input" type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder={t('pdf.passwordPlaceholder')} />
          </div>
        )}
      </div>
      <div className="row">
        <button type="button" className="btn" disabled={!file || busy} onClick={run}>
          {mode === 'protect' ? <Lock size={16} /> : mode === 'unlock' ? <Unlock size={16} /> : <Wrench size={16} />}
          {t(busy ? 'common.working' : mode === 'protect' ? 'pdf.encrypt' : mode === 'unlock' ? 'pdf.unlock' : 'pdf.repair')}
        </button>
        {out && (
          <button type="button" className="dl-link" onClick={() => triggerDownload(out.blob, out.name)}>
            <Download size={16} /> {t('common.download', { name: out.name })} · {formatBytes(out.blob.size)}
          </button>
        )}
      </div>
      {err && <div className="notice warn">{err}</div>}
    </div>
  );
};

/* 2. Compress PDF */
export const PdfCompressTool: React.FC<ToolContextProps> = ({ attachedFiles }) => {
  const { t, intlLocale } = useI18n();
  const file = attachedFiles[0] ?? null;
  const [quality, setQuality] = useState(65);
  const [scale, setScale] = useState(110);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useResult(file, '');
  const [err, setErr] = useResult(file, '');
  const [out, setOut] = useResult<{ blob: Blob; name: string } | null>(file, null);

  const run = async () => {
    if (!file) return;
    setBusy(true);
    setOut(null);
    setErr('');
    try {
      const pdfJs = await openPdfJsDocument(file);
      const outDoc = await PDFDocument.create();
      for (let i = 1; i <= pdfJs.numPages; i++) {
        setProgress(t('pdf.compressingPage', { page: i, total: pdfJs.numPages }));
        const canvas = await renderPdfPageToCanvas(pdfJs, i, scale / 72);
        const jpgBlob = await canvasToBlob(canvas, 'image/jpeg', quality / 100);
        const img = await outDoc.embedJpg(await jpgBlob.arrayBuffer());
        const { width, height } = (await pdfJs.getPage(i)).getViewport({ scale: 1 });
        outDoc.addPage([width, height]).drawImage(img, { x: 0, y: 0, width, height });
      }
      // Pages of plain text are often smaller as they were: the smallest is what comes out.
      const asIs = await PDFDocument.load(await file.arrayBuffer(), { updateMetadata: false }).then(pdfToBlob).catch(() => file);
      const blob = [await pdfToBlob(outDoc), asIs, file].reduce((a, b) => (b.size < a.size ? b : a));
      setOut({ blob, name: `${baseName(file.name)}-compressed.pdf` });
      const pct = Math.round((1 - blob.size / file.size) * 100);
      setProgress(t(pct > 0 ? 'pdf.compressDone' : 'pdf.compressSame', { before: formatBytes(file.size), after: formatBytes(blob.size), pct }));
    } catch (e: any) {
      setProgress('');
      setErr(pdfTrouble(e, t, t('pdf.opFailed')));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="field" style={{ gap: 12 }}>
      <DropZone accept="application/pdf,.pdf" label={t('pdf.dropCompress')} />
      <div className="grid-2">
        <div className="field">
          <span className="field-label">{t('pdf.jpegQuality', { value: quality })}</span>
          <input type="range" min={20} max={95} value={quality} onChange={(e) => setQuality(Number(e.target.value))} />
        </div>
        <div className="field">
          <span className="field-label">{t('pdf.resolution')}</span>
          <Select label={t('pdf.resolution')} value={scale} onChange={(v) => setScale(v)}>
            <option value={80}>{t('pdf.res.compact')}</option>
            <option value={110}>{t('pdf.res.balanced')}</option>
            <option value={150}>{t('pdf.res.crisp')}</option>
          </Select>
        </div>
      </div>
      <div className="row">
        <button type="button" className="btn" disabled={!file || busy} onClick={run}>{t(busy ? 'pdf.compressing' : 'pdf.compress')}</button>
        {out && (
          <button type="button" className="dl-link" onClick={() => triggerDownload(out.blob, out.name)}>
            <Download size={16} /> {t('common.download', { name: out.name })} · {formatBytes(out.blob.size)}
          </button>
        )}
      </div>
      {progress && <div className="notice">{progress}</div>}
      {err && <div className="notice warn">{err}</div>}
    </div>
  );
};

/* 3. PDF to Images */
export const PdfToImagesTool: React.FC<ToolContextProps> = ({ attachedFiles }) => {
  const { t, intlLocale } = useI18n();
  const file = attachedFiles[0] ?? null;
  const [fmts, setFmts] = useState<Shots[]>(['png']);
  const [scale, setScale] = useState(2);
  const job = useMemo(() => ({}), [file, fmts, scale]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useResult(job, '');
  const [zipOut, setZipOut] = useResult<{ blob: Blob; name: string; count: number } | null>(job, null);

  const run = async () => {
    if (!file) return;
    setBusy(true);
    setZipOut(null);
    setErr('');
    try {
      const doc = await openPdfJsDocument(file);
      const { default: JSZip } = await import('jszip');
      const zip = new JSZip();
      const stem = baseName(file.name);
      for (let i = 1; i <= doc.numPages; i++) {
        const c = await renderPdfPageToCanvas(doc, i, scale);
        for (const fmt of fmts) {
          const ext = fmt === 'jpeg' ? 'jpg' : fmt;
          zip.file(`${fmts.length > 1 ? `${ext}/` : ''}${stem}-p${String(i).padStart(3, '0')}.${ext}`, await canvasToBlob(c, `image/${fmt}`, 0.92));
        }
      }
      const blob = await zip.generateAsync({ type: 'blob' });
      setZipOut({ blob, name: `${stem}-images.zip`, count: doc.numPages * fmts.length });
    } catch (e: any) {
      setErr(pdfTrouble(e, t, t('pdf.opFailed')));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="field" style={{ gap: 12 }}>
      <DropZone accept="application/pdf,.pdf" label={t('pdf.dropRender')} />
      <div className="grid-2">
        <div className="field">
          <span className="field-label">{t('pdf.imageFormat')}</span>
          <MultiSelect<Shots> label={t('pdf.imageFormat')} value={fmts} onChange={setFmts} choices={[{ value: 'png', label: t('pdf.pngLossless') }, { value: 'jpeg', label: t('pdf.jpegCompact') }, { value: 'webp', label: 'WebP' }]} />
        </div>
        <div className="field">
          <span className="field-label">{t('pdf.renderScale')}</span>
          <Select label={t('pdf.renderScale')} value={scale} onChange={(v) => setScale(v)}>
            <option value={1}>1x (72 DPI)</option>
            <option value={2}>2x (144 DPI)</option>
            <option value={3}>3x (216 DPI)</option>
          </Select>
        </div>
      </div>
      <div className="row">
        <button type="button" className="btn" disabled={!file || busy} onClick={run}>{t(busy ? 'pdf.rendering' : 'pdf.exportZip')}</button>
        {zipOut && (
          <button type="button" className="dl-link" onClick={() => triggerDownload(zipOut.blob, zipOut.name)}>
            <Download size={16} /> {t('pdf.downloadImages', { name: zipOut.name, count: zipOut.count, size: formatBytes(zipOut.blob.size) })}
          </button>
        )}
      </div>
      {err && <div className="notice warn">{err}</div>}
    </div>
  );
};

/* 4. Images / Scans to PDF */
export const ImagesToPdfTool: React.FC<ToolContextProps> = ({ attachedFiles }) => {
  const { t, intlLocale } = useI18n();
  const [files, setFiles] = useFiles(attachedFiles);
  const [pageSize, setPageSize] = useState<'fit' | 'a4'>('a4');
  const [busy, setBusy] = useState(false);
  const [out, setOut] = useResult<{ blob: Blob; name: string } | null>(files, null);
  const [err, setErr] = useResult(files, '');

  const run = async () => {
    if (!files.length) return;
    setBusy(true);
    setOut(null);
    setErr('');
    try {
      const pdf = await PDFDocument.create();
      for (const f of files) {
        const src = await asPdf(f, pageSize);
        (await pdf.copyPages(src, src.getPageIndices())).forEach((page) => pdf.addPage(page));
      }
      const blob = await pdfToBlob(pdf);
      setOut({ blob, name: `${baseName(files[0].name)}-images.pdf` });
    } catch (e: any) {
      setErr(pdfTrouble(e, t, t('pdf.mergeFailed')));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="field" style={{ gap: 12 }}>
      <DropZone accept="image/*,.heic,.heif,.tiff,.bmp,.webp,application/pdf,.pdf" multiple label={t('pdf.dropImages')} />
      <FileOrder files={files} onOrder={setFiles} />
      <div className="row">
        <Select style={{ maxWidth: 240 }} value={pageSize} onChange={(v) => setPageSize(v)}>
          <option value="a4">{t('pdf.fitA4')}</option>
          <option value="fit">{t('pdf.matchSize')}</option>
        </Select>
      </div>
      <div className="row">
        <button type="button" className="btn" disabled={!files.length || busy} onClick={run}>{busy ? t('pdf.building') : t('pdf.createN', { count: files.length })}</button>
        {out && (
          <button type="button" className="dl-link" onClick={() => triggerDownload(out.blob, out.name)}>
            <Download size={16} /> {t('common.download', { name: out.name })} · {formatBytes(out.blob.size)}
          </button>
        )}
      </div>
      {err && <div className="notice warn">{err}</div>}
    </div>
  );
};

/* 5. Export PDF (Text, Word .docx, Excel .xlsx, PowerPoint .pptx, HTML, JSON) */
export const PdfExportTool: React.FC<ToolContextProps> = ({ attachedFiles, preset }) => {
  const { t, intlLocale } = useI18n();
  const file = attachedFiles[0] ?? null;
  const [formats, setFormats] = useState<Exports[]>((preset?.formats as Exports[]) || [(preset?.format as Exports) || 'txt']);
  useIdentity(EXPORT_IDS, formats, { formats });
  const job = useMemo(() => ({}), [file, formats]);
  const [previewText, setPreviewText] = useResult(file, '');
  const [err, setErr] = useResult(job, '');
  const [busy, setBusy] = useState(false);
  const [out, setOut] = useResult<{ blob: Blob; name: string } | null>(job, null);

  const run = async () => {
    if (!file) return;
    setBusy(true);
    setOut(null);
    setErr('');
    try {
      const doc = await openPdfJsDocument(file);
      const pagesText: string[] = [];
      for (let i = 1; i <= doc.numPages; i++) pagesText.push(await pageText(doc, i));
      const joined = pagesText.map((t, i) => `--- Page ${i + 1} ---\n${t}`).join('\n\n');
      setPreviewText(joined);
      const stem = baseName(file.name);

      const make = async (format: Exports): Promise<Blob> => {
        if (format === 'txt') {
          return new Blob([joined], { type: 'text/plain' });
        }
        if (format === 'json') {
          const json = JSON.stringify({ file: file.name, pages: pagesText.map((text, i) => ({ page: i + 1, text })) }, null, 2);
          return new Blob([json], { type: 'application/json' });
        }
        if (format === 'html') {
          const html = `<!doctype html><html><meta charset="utf-8"><title>${escaped(stem)}</title><body>${pagesText.map((t, i) => `<section><h2>Page ${i + 1}</h2><p>${escaped(t).replaceAll('\n', '<br>\n')}</p></section>`).join('')}</body></html>`;
          return new Blob([html], { type: 'text/html' });
        }
        if (format === 'docx') {
          const { Document, Packer, Paragraph } = await import('docx');
          const docx = new Document({
            sections: [{ children: pagesText.flatMap((t, i) => [new Paragraph({ text: `Page ${i + 1}` }), ...t.split('\n').map((line) => new Paragraph({ text: line }))]) }],
          });
          const blob = await Packer.toBlob(docx);
          return blob;
        }
        if (format === 'xlsx') {
          const XLSX = await import('xlsx');
          const wb = XLSX.utils.book_new();
          const rows = pagesText.flatMap((t, i) => pieces(t, CELL).map((Text) => ({ Page: i + 1, Text })));
          XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rows), 'PDF Text');
          const buf = XLSX.write(wb, { type: 'array', bookType: 'xlsx' });
          return new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
        }
        if (format === 'pptx') {
          const { default: PptxGenJS } = await import('pptxgenjs');
          const pptx = new PptxGenJS();
          pagesText.forEach((t, i) => pieces(t, SLIDE).forEach((part) => {
            const slide = pptx.addSlide();
            slide.addText(`Page ${i + 1}`, { x: 0.5, y: 0.3, fontSize: 18, bold: true });
            slide.addText(part, { x: 0.5, y: 0.9, w: 9, h: 4.5, fontSize: 12 });
          }));
          const blob = (await pptx.write({ outputType: 'blob' })) as Blob;
          return blob;
        }
      };
      const made: { folder: string; blob: Blob }[] = [];
      for (const f of formats) made.push({ folder: f, blob: await make(f) });
      if (made.length === 1) return setOut({ blob: made[0].blob, name: `${stem}.${made[0].folder}` });
      const { default: JSZip } = await import('jszip');
      const zip = new JSZip();
      made.forEach((m) => zip.file(`${m.folder}/${stem}.${m.folder}`, m.blob));
      setOut({ blob: await zip.generateAsync({ type: 'blob' }), name: `${stem}-export.zip` });
    } catch (e: any) {
      setErr(pdfTrouble(e, t, t('pdf.opFailed')));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="field" style={{ gap: 12 }}>
      <DropZone accept="application/pdf,.pdf" label={t('pdf.dropExport')} />
      <div className="row">
        <MultiSelect<Exports> style={{ maxWidth: 320 }} label={t('img.outputFormat')} value={formats} onChange={setFormats} choices={EXPORTS.map((f) => ({ value: f, label: t(`pdf.fmt.${f}`) }))} />
      </div>
      <div className="row">
        <button type="button" className="btn" disabled={!file || busy} onClick={run}>{t(busy ? 'pdf.extracting' : 'pdf.extractExport')}</button>
        {out && (
          <button type="button" className="dl-link" onClick={() => triggerDownload(out.blob, out.name)}>
            <Download size={16} /> {t('common.download', { name: out.name })} · {formatBytes(out.blob.size)}
          </button>
        )}
      </div>
      {err && <div className="notice warn">{err}</div>}
      {previewText && <textarea className="textarea mono" rows={8} readOnly value={previewText} />}
    </div>
  );
};

/* 6. OCR (Image or PDF -> Text or Searchable PDF) */
export const PdfOcrTool: React.FC<ToolContextProps> = ({ attachedFiles, preset }) => {
  const { t, intlLocale } = useI18n();
  const file = attachedFiles[0] ?? null;
  const [lang, setLang] = useState('eng');
  const [outputMode, setOutputMode] = useState<'text' | 'searchable-pdf'>((preset?.mode as any) || 'text');
  useIdentity(OCR, [outputMode], { mode: outputMode });
  const [text, setText] = useResult(file, '');
  const [status, setStatus] = useResult(file, '');
  const [err, setErr] = useResult(file, '');
  const [busy, setBusy] = useState(false);
  const [outPdf, setOutPdf] = useResult<{ blob: Blob; name: string } | null>(file, null);

  const run = async () => {
    if (!file) return;
    setBusy(true);
    setText('');
    setOutPdf(null);
    setErr('');
    setStatus(t('pdf.ocrInit'));
    let worker: import('tesseract.js').Worker | null = null;
    try {
      const { createWorker } = await import('tesseract.js');
      worker = await createWorker(lang, 1, {
        workerPath: ocrWorker,
        corePath: SIMD() ? ocrCoreSimd : ocrCore,
        langPath: './lib/ocr/lang',
        logger: (m: any) => {
          if (m.status) setStatus(`${m.status} ${m.progress ? `${Math.round(m.progress * 100)}%` : ''}`);
        },
      });

      const isPdf = /\.pdf$/i.test(file.name) || file.type === 'application/pdf';
      const canvases: HTMLCanvasElement[] = [];
      const scale = isPdf ? 2 : 1;
      if (isPdf) {
        const doc = await openPdfJsDocument(file);
        for (let i = 1; i <= doc.numPages; i++) {
          canvases.push(await renderPdfPageToCanvas(doc, i, scale));
        }
      } else {
        canvases.push(await decodeImageToCanvas(file));
      }

      const outDoc = outputMode === 'searchable-pdf' ? await PDFDocument.create() : null;
      const allText: string[] = [];

      for (let i = 0; i < canvases.length; i++) {
        setStatus(t('pdf.ocrPage', { page: i + 1, total: canvases.length }));
        const res = await worker.recognize(canvases[i], {}, { text: true, pdf: !!outDoc });
        allText.push(res.data.text);
        // Tesseract lays invisible text of any script over the picture; the page then goes back to its own size.
        if (outDoc && res.data.pdf) {
          const [page] = await outDoc.copyPages(await PDFDocument.load(new Uint8Array(res.data.pdf)), [0]);
          page.scale(canvases[i].width / scale / page.getWidth(), canvases[i].height / scale / page.getHeight());
          outDoc.addPage(page);
        }
      }
      setText(allText.join('\n\n'));
      if (outDoc) {
        const blob = await pdfToBlob(outDoc);
        setOutPdf({ blob, name: `${baseName(file.name)}-searchable.pdf` });
      }
      setStatus(t('pdf.ocrDone'));
    } catch (e: any) {
      setStatus('');
      setErr(pdfTrouble(e, t, t('pdf.ocrFailed')));
    } finally {
      await worker?.terminate();
      setBusy(false);
    }
  };

  return (
    <div className="field" style={{ gap: 12 }}>
      <DropZone accept="image/*,application/pdf,.pdf" label={t('pdf.dropOcr')} />
      <div className="grid-2">
        <div className="field">
          <span className="field-label">{t('pdf.ocrLanguage')}</span>
          <Select label={t('pdf.ocrLanguage')} value={lang} onChange={(v) => setLang(v)}>
            <option value="eng">English (eng)</option>
            <option value="hin">Hindi (hin)</option>
            <option value="mar">Marathi (mar)</option>
          </Select>
        </div>
        <div className="field">
          <span className="field-label">{t('pdf.output')}</span>
          <Select label={t('pdf.output')} value={outputMode} onChange={(v) => setOutputMode(v)}>
            <option value="text">{t('pdf.extractText')}</option>
            <option value="searchable-pdf">{t('pdf.searchable')}</option>
          </Select>
        </div>
      </div>
      <div className="row">
        <button type="button" className="btn" disabled={!file || busy} onClick={run}>{t(busy ? 'pdf.recognizing' : 'pdf.runOcr')}</button>
        {outPdf && (
          <button type="button" className="dl-link" onClick={() => triggerDownload(outPdf.blob, outPdf.name)}>
            <Download size={16} /> {t('common.download', { name: outPdf.name })} · {formatBytes(outPdf.blob.size)}
          </button>
        )}
      </div>
      {status && <div className="notice">{status}</div>}
      {err && <div className="notice warn">{err}</div>}
      {text && <textarea className="textarea mono" rows={8} readOnly value={text} />}
    </div>
  );
};

/* 7. Compare Two PDFs (Text Diff + Visual Pixel Diff) */
export const PdfCompareTool: React.FC<ToolContextProps> = ({ attachedFiles }) => {
  const { t, intlLocale } = useI18n();
  const [files, setFiles] = useFiles(attachedFiles);
  const [fileA, fileB] = files;
  const [diffHtml, setDiffHtml] = useResult<{ added?: boolean; removed?: boolean; value: string }[]>(files, []);
  const [visualUrl, setVisualUrl] = useResult(files, '');
  const [diffPixels, setDiffPixels] = useResult<number | null>(files, null);
  const [err, setErr] = useResult(files, '');
  const [busy, setBusy] = useState(false);

  const run = async () => {
    if (!fileA || !fileB) return;
    setBusy(true);
    setErr('');
    try {
      const [docA, docB] = await Promise.all([openPdfJsDocument(fileA), openPdfJsDocument(fileB)]);
      const extract = async (d: any) => {
        const out: string[] = [];
        for (let i = 1; i <= d.numPages; i++) out.push(await pageText(d, i));
        return `${out.join('\n')}\n`;
      };
      const [{ diffLines }, { default: pixelmatch }] = await Promise.all([
        import('diff'),
        import('pixelmatch'),
      ]);
      const [tA, tB] = await Promise.all([extract(docA), extract(docB)]);
      setDiffHtml(diffLines(tA, tB));

      // Visual diff on page 1
      const [cA, cB] = await Promise.all([renderPdfPageToCanvas(docA, 1, 1.2), renderPdfPageToCanvas(docB, 1, 1.2)]);
      // Both on one sheet big enough for either, so a page of another size counts as different.
      const w = Math.max(cA.width, cB.width);
      const h = Math.max(cA.height, cB.height);
      const pixels = (c: HTMLCanvasElement) => {
        const sheet = document.createElement('canvas'), g = sheet.getContext('2d')!;
        sheet.width = w; sheet.height = h; g.drawImage(c, 0, 0);
        return g.getImageData(0, 0, w, h).data;
      };
      const outCanvas = document.createElement('canvas');
      outCanvas.width = w;
      outCanvas.height = h;
      const outCtx = outCanvas.getContext('2d')!;
      const imgA = pixels(cA);
      const imgB = pixels(cB);
      const diffImg = outCtx.createImageData(w, h);
      const changed = pixelmatch(imgA, imgB, diffImg.data, w, h, { threshold: 0.15 });
      outCtx.putImageData(diffImg, 0, 0);
      setDiffPixels(changed);
      setVisualUrl(outCanvas.toDataURL('image/png'));
    } catch (e: any) {
      setErr(pdfTrouble(e, t, t('pdf.opFailed')));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="field" style={{ gap: 12 }}>
      <DropZone accept="application/pdf,.pdf" multiple label={t('pdf.dropMerge')} />
      {diffPixels !== null && (
        <div className="notice">{t('pdf.visualDiff', { count: diffPixels.toLocaleString(intlLocale) })}</div>
      )}
      {visualUrl && <img src={visualUrl} alt={t('pdf.visualDiffAlt')} style={{ maxWidth: '100%', borderRadius: 14 }} />}
      <FileOrder files={files} onOrder={setFiles} />
      <button type="button" className="btn" disabled={!fileA || !fileB || busy} onClick={run}>{t(busy ? 'pdf.comparing' : 'pdf.compare')}</button>
      {err && <div className="notice warn">{err}</div>}
      {diffHtml.length > 0 && (
        <div style={{ maxHeight: 260, overflow: 'auto', borderRadius: 14, padding: 10, fontFamily: 'var(--mono)', fontSize: 12, background: 'var(--well)' }}>
          {diffHtml.map((part, i) => (
            <div key={i} style={{ background: part.added ? 'var(--added)' : part.removed ? 'var(--removed)' : 'transparent', whiteSpace: 'pre-wrap' }}>
              {part.value.replace(/\n$/, '').split('\n').map((line) => `${part.added ? '+' : part.removed ? '-' : ' '} ${line}`).join('\n')}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
