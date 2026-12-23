import React, { useState } from 'react';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import { Download, Lock, Unlock, Wrench } from 'lucide-react';
import { DropZone } from '../../components/DropZone';
import { baseName, formatBytes, pdfToBlob, triggerDownload } from '../../utils/format';
import { openPdfJsDocument, renderPdfPageToCanvas, runQpdf } from '../../utils/pdfCore';
import { decodeImageToCanvas, canvasToBlob } from '../../utils/imageCodecs';
import type { ToolContextProps } from '../../types/tool';
import { useI18n } from '../../i18n';

/* 1. Protect / Unlock / Repair PDF via QPDF WASM */
export const PdfSecurityTool: React.FC<ToolContextProps> = ({ attachedFiles, preset }) => {
  const { t, intlLocale } = useI18n();
  const [file, setFile] = useState<File | null>(() => attachedFiles.find((f) => /\.pdf$/i.test(f.name)) || null);
  const [mode, setMode] = useState<'protect' | 'unlock' | 'repair'>((preset?.mode as any) || 'protect');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [out, setOut] = useState<{ blob: Blob; name: string } | null>(null);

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
        outBytes = await runQpdf(bytes, (inP, outP) => [inP, outP]);
      }
      const blob = new Blob([outBytes.buffer as ArrayBuffer], { type: 'application/pdf' });
      setOut({ blob, name: `${baseName(file.name)}-${mode}.pdf` });
    } catch (e: any) {
      setErr(e?.message || t('pdf.qpdfFailed'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="field" style={{ gap: 12 }}>
      <DropZone accept="application/pdf,.pdf" label={file ? t('common.selected', { name: file.name }) : t('pdf.dropOne')} onFiles={(fs) => setFile(fs[0])} />
      <div className="grid-2">
        <div className="field">
          <span className="field-label">{t('pdf.securityAction')}</span>
          <select className="select" value={mode} onChange={(e) => setMode(e.target.value as any)}>
            <option value="protect">{t('pdf.sec.protect')}</option>
            <option value="unlock">{t('pdf.sec.unlock')}</option>
            <option value="repair">{t('pdf.sec.repair')}</option>
          </select>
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
  const [file, setFile] = useState<File | null>(() => attachedFiles.find((f) => /\.pdf$/i.test(f.name)) || null);
  const [quality, setQuality] = useState(65);
  const [scale, setScale] = useState(1.2);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState('');
  const [out, setOut] = useState<{ blob: Blob; name: string } | null>(null);

  const run = async () => {
    if (!file) return;
    setBusy(true);
    setOut(null);
    try {
      const pdfJs = await openPdfJsDocument(file);
      const outDoc = await PDFDocument.create();
      for (let i = 1; i <= pdfJs.numPages; i++) {
        setProgress(t('pdf.compressingPage', { page: i, total: pdfJs.numPages }));
        const canvas = await renderPdfPageToCanvas(pdfJs, i, scale);
        const jpgBlob = await canvasToBlob(canvas, 'image/jpeg', quality / 100);
        const img = await outDoc.embedJpg(await jpgBlob.arrayBuffer());
        const page = outDoc.addPage([canvas.width, canvas.height]);
        page.drawImage(img, { x: 0, y: 0, width: canvas.width, height: canvas.height });
      }
      const blob = await pdfToBlob(outDoc);
      setOut({ blob, name: `${baseName(file.name)}-compressed.pdf` });
      const pct = Math.round((1 - blob.size / file.size) * 100);
      setProgress(t(pct > 0 ? 'pdf.compressDone' : 'pdf.compressSame', { before: formatBytes(file.size), after: formatBytes(blob.size), pct }));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="field" style={{ gap: 12 }}>
      <DropZone accept="application/pdf,.pdf" label={file ? t('pdf.selectedSize', { name: file.name, size: formatBytes(file.size) }) : t('pdf.dropCompress')} onFiles={(fs) => setFile(fs[0])} />
      <div className="grid-2">
        <div className="field">
          <span className="field-label">{t('pdf.jpegQuality', { value: quality })}</span>
          <input type="range" min={20} max={95} value={quality} onChange={(e) => setQuality(Number(e.target.value))} />
        </div>
        <div className="field">
          <span className="field-label">{t('pdf.resolution')}</span>
          <select className="select" value={scale} onChange={(e) => setScale(Number(e.target.value))}>
            <option value={0.9}>{t('pdf.res.compact')}</option>
            <option value={1.2}>{t('pdf.res.balanced')}</option>
            <option value={1.6}>{t('pdf.res.crisp')}</option>
          </select>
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
    </div>
  );
};

/* 3. PDF to Images */
export const PdfToImagesTool: React.FC<ToolContextProps> = ({ attachedFiles }) => {
  const { t, intlLocale } = useI18n();
  const [file, setFile] = useState<File | null>(() => attachedFiles.find((f) => /\.pdf$/i.test(f.name)) || null);
  const [fmt, setFmt] = useState<'png' | 'jpeg' | 'webp'>('png');
  const [scale, setScale] = useState(2);
  const [busy, setBusy] = useState(false);
  const [zipOut, setZipOut] = useState<{ blob: Blob; name: string; count: number } | null>(null);

  const run = async () => {
    if (!file) return;
    setBusy(true);
    setZipOut(null);
    try {
      const doc = await openPdfJsDocument(file);
      const { default: JSZip } = await import('jszip');
      const zip = new JSZip();
      const stem = baseName(file.name);
      const ext = fmt === 'jpeg' ? 'jpg' : fmt;
      for (let i = 1; i <= doc.numPages; i++) {
        const c = await renderPdfPageToCanvas(doc, i, scale);
        const b = await canvasToBlob(c, `image/${fmt}`, 0.92);
        zip.file(`${stem}-p${String(i).padStart(3, '0')}.${ext}`, b);
      }
      const blob = await zip.generateAsync({ type: 'blob' });
      setZipOut({ blob, name: `${stem}-images.zip`, count: doc.numPages });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="field" style={{ gap: 12 }}>
      <DropZone accept="application/pdf,.pdf" label={file ? t('common.selected', { name: file.name }) : t('pdf.dropRender')} onFiles={(fs) => setFile(fs[0])} />
      <div className="grid-2">
        <div className="field">
          <span className="field-label">{t('pdf.imageFormat')}</span>
          <select className="select" value={fmt} onChange={(e) => setFmt(e.target.value as any)}>
            <option value="png">{t('pdf.pngLossless')}</option>
            <option value="jpeg">{t('pdf.jpegCompact')}</option>
            <option value="webp">WebP</option>
          </select>
        </div>
        <div className="field">
          <span className="field-label">{t('pdf.renderScale')}</span>
          <select className="select" value={scale} onChange={(e) => setScale(Number(e.target.value))}>
            <option value={1}>1x (72 DPI)</option>
            <option value={2}>2x (144 DPI)</option>
            <option value={3}>3x (216 DPI)</option>
          </select>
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
    </div>
  );
};

/* 4. Images / Scans to PDF */
export const ImagesToPdfTool: React.FC<ToolContextProps> = ({ attachedFiles }) => {
  const { t, intlLocale } = useI18n();
  const [files, setFiles] = useState<File[]>(() => attachedFiles.filter((f) => f.type.startsWith('image/') || /\.(png|jpe?g|webp|bmp|gif|heic)$/i.test(f.name)));
  const [pageSize, setPageSize] = useState<'fit' | 'a4'>('a4');
  const [busy, setBusy] = useState(false);
  const [out, setOut] = useState<{ blob: Blob; name: string } | null>(null);

  const run = async () => {
    if (!files.length) return;
    setBusy(true);
    setOut(null);
    try {
      const pdf = await PDFDocument.create();
      for (const f of files) {
        const canvas = await decodeImageToCanvas(f);
        const pngBlob = await canvasToBlob(canvas, 'image/png');
        const img = await pdf.embedPng(await pngBlob.arrayBuffer());
        if (pageSize === 'fit') {
          const p = pdf.addPage([canvas.width, canvas.height]);
          p.drawImage(img, { x: 0, y: 0, width: canvas.width, height: canvas.height });
        } else {
          const p = pdf.addPage([595.28, 841.89]);
          const margin = 24;
          const maxW = 595.28 - margin * 2;
          const maxH = 841.89 - margin * 2;
          const s = Math.min(maxW / canvas.width, maxH / canvas.height);
          const w = canvas.width * s;
          const h = canvas.height * s;
          p.drawImage(img, { x: (595.28 - w) / 2, y: (841.89 - h) / 2, width: w, height: h });
        }
      }
      const blob = await pdfToBlob(pdf);
      setOut({ blob, name: `${baseName(files[0].name)}-images.pdf` });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="field" style={{ gap: 12 }}>
      <DropZone accept="image/*,.heic,.heif,.tiff,.bmp,.webp" multiple label={t('pdf.dropImages')} onFiles={(fs) => setFiles((p) => [...p, ...fs])} />
      {files.length > 0 && (
        <div className="row" style={{ gap: 6 }}>
          {files.map((f, i) => (
            <span key={`${f.name}-${i}`} className="file-chip">
              {i + 1}. {f.name}
              <button type="button" aria-label={t('common.remove')} onClick={() => setFiles((p) => p.filter((_, idx) => idx !== i))}>✕</button>
            </span>
          ))}
        </div>
      )}
      <div className="row">
        <select className="select" style={{ maxWidth: 240 }} value={pageSize} onChange={(e) => setPageSize(e.target.value as any)}>
          <option value="a4">{t('pdf.fitA4')}</option>
          <option value="fit">{t('pdf.matchSize')}</option>
        </select>
        <button type="button" className="btn" disabled={!files.length || busy} onClick={run}>{busy ? t('pdf.building') : t('pdf.createN', { count: files.length })}</button>
        {out && (
          <button type="button" className="dl-link" onClick={() => triggerDownload(out.blob, out.name)}>
            <Download size={16} /> {t('common.download', { name: out.name })} · {formatBytes(out.blob.size)}
          </button>
        )}
      </div>
    </div>
  );
};

/* 5. Export PDF (Text, Word .docx, Excel .xlsx, PowerPoint .pptx, HTML, JSON) */
export const PdfExportTool: React.FC<ToolContextProps> = ({ attachedFiles, preset }) => {
  const { t, intlLocale } = useI18n();
  const [file, setFile] = useState<File | null>(() => attachedFiles.find((f) => /\.pdf$/i.test(f.name)) || null);
  const [format, setFormat] = useState<'txt' | 'docx' | 'xlsx' | 'pptx' | 'html' | 'json'>((preset?.format as any) || 'txt');
  const [previewText, setPreviewText] = useState('');
  const [busy, setBusy] = useState(false);
  const [out, setOut] = useState<{ blob: Blob; name: string } | null>(null);

  const run = async () => {
    if (!file) return;
    setBusy(true);
    setOut(null);
    try {
      const doc = await openPdfJsDocument(file);
      const pagesText: string[] = [];
      for (let i = 1; i <= doc.numPages; i++) {
        const page = await doc.getPage(i);
        const tc = await page.getTextContent();
        pagesText.push(tc.items.map((it: any) => it.str).join(' '));
      }
      const joined = pagesText.map((t, i) => `--- Page ${i + 1} ---\n${t}`).join('\n\n');
      setPreviewText(joined);
      const stem = baseName(file.name);

      if (format === 'txt') {
        setOut({ blob: new Blob([joined], { type: 'text/plain' }), name: `${stem}.txt` });
      } else if (format === 'json') {
        const json = JSON.stringify({ file: file.name, pages: pagesText.map((text, i) => ({ page: i + 1, text })) }, null, 2);
        setOut({ blob: new Blob([json], { type: 'application/json' }), name: `${stem}.json` });
      } else if (format === 'html') {
        const html = `<!doctype html><html><meta charset="utf-8"><title>${stem}</title><body>${pagesText.map((t, i) => `<section><h2>Page ${i + 1}</h2><p>${t.replace(/</g, '&lt;')}</p></section>`).join('')}</body></html>`;
        setOut({ blob: new Blob([html], { type: 'text/html' }), name: `${stem}.html` });
      } else if (format === 'docx') {
        const { Document, Packer, Paragraph } = await import('docx');
        const docx = new Document({
          sections: [{ children: pagesText.flatMap((t, i) => [new Paragraph({ text: `Page ${i + 1}` }), new Paragraph({ text: t })]) }],
        });
        const blob = await Packer.toBlob(docx);
        setOut({ blob, name: `${stem}.docx` });
      } else if (format === 'xlsx') {
        const XLSX = await import('xlsx');
        const wb = XLSX.utils.book_new();
        const rows = pagesText.map((t, i) => ({ Page: i + 1, Text: t }));
        XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rows), 'PDF Text');
        const buf = XLSX.write(wb, { type: 'array', bookType: 'xlsx' });
        setOut({ blob: new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), name: `${stem}.xlsx` });
      } else if (format === 'pptx') {
        const { default: PptxGenJS } = await import('pptxgenjs');
        const pptx = new PptxGenJS();
        pagesText.forEach((t, i) => {
          const slide = pptx.addSlide();
          slide.addText(`Page ${i + 1}`, { x: 0.5, y: 0.3, fontSize: 18, bold: true });
          slide.addText(t.slice(0, 1800), { x: 0.5, y: 0.9, w: 9, h: 4.5, fontSize: 12 });
        });
        const blob = (await pptx.write({ outputType: 'blob' })) as Blob;
        setOut({ blob, name: `${stem}.pptx` });
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="field" style={{ gap: 12 }}>
      <DropZone accept="application/pdf,.pdf" label={file ? t('common.selected', { name: file.name }) : t('pdf.dropExport')} onFiles={(fs) => setFile(fs[0])} />
      <div className="row">
        <select className="select" style={{ maxWidth: 260 }} value={format} onChange={(e) => setFormat(e.target.value as any)}>
          <option value="txt">{t('pdf.fmt.txt')}</option>
          <option value="docx">{t('pdf.fmt.docx')}</option>
          <option value="xlsx">{t('pdf.fmt.xlsx')}</option>
          <option value="pptx">{t('pdf.fmt.pptx')}</option>
          <option value="html">{t('pdf.fmt.html')}</option>
          <option value="json">{t('pdf.fmt.json')}</option>
        </select>
        <button type="button" className="btn" disabled={!file || busy} onClick={run}>{t(busy ? 'pdf.extracting' : 'pdf.extractExport')}</button>
        {out && (
          <button type="button" className="dl-link" onClick={() => triggerDownload(out.blob, out.name)}>
            <Download size={16} /> {t('common.download', { name: out.name })} · {formatBytes(out.blob.size)}
          </button>
        )}
      </div>
      {previewText && <textarea className="textarea mono" rows={8} readOnly value={previewText} />}
    </div>
  );
};

/* 6. OCR (Image or PDF -> Text or Searchable PDF) */
export const PdfOcrTool: React.FC<ToolContextProps> = ({ attachedFiles, preset }) => {
  const { t, intlLocale } = useI18n();
  const [file, setFile] = useState<File | null>(() => attachedFiles[0] || null);
  const [lang, setLang] = useState('eng');
  const [outputMode, setOutputMode] = useState<'text' | 'searchable-pdf'>((preset?.mode as any) || 'text');
  const [text, setText] = useState('');
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);
  const [outPdf, setOutPdf] = useState<{ blob: Blob; name: string } | null>(null);

  const run = async () => {
    if (!file) return;
    setBusy(true);
    setText('');
    setOutPdf(null);
    setStatus(t('pdf.ocrInit'));
    try {
      const { createWorker } = await import('tesseract.js');
      const worker = await createWorker(lang, 1, {
        langPath: './lib/ocr/lang',
        logger: (m: any) => {
          if (m.status) setStatus(`${m.status} ${m.progress ? `${Math.round(m.progress * 100)}%` : ''}`);
        },
      });

      const isPdf = /\.pdf$/i.test(file.name) || file.type === 'application/pdf';
      const canvases: HTMLCanvasElement[] = [];
      if (isPdf) {
        const doc = await openPdfJsDocument(file);
        for (let i = 1; i <= doc.numPages; i++) {
          canvases.push(await renderPdfPageToCanvas(doc, i, 2));
        }
      } else {
        canvases.push(await decodeImageToCanvas(file));
      }

      const outDoc = outputMode === 'searchable-pdf' ? await PDFDocument.create() : null;
      const font = outDoc ? await outDoc.embedFont(StandardFonts.Helvetica) : null;
      const allText: string[] = [];

      for (let i = 0; i < canvases.length; i++) {
        setStatus(t('pdf.ocrPage', { page: i + 1, total: canvases.length }));
        const res = await worker.recognize(canvases[i]);
        allText.push(res.data.text);
        if (outDoc && font) {
          const pngBlob = await canvasToBlob(canvases[i], 'image/png');
          const img = await outDoc.embedPng(await pngBlob.arrayBuffer());
          const page = outDoc.addPage([canvases[i].width, canvases[i].height]);
          page.drawImage(img, { x: 0, y: 0, width: canvases[i].width, height: canvases[i].height });
          // Invisible selectable text overlay
          const words = (res.data as any).words || [];
          for (const w of words) {
            if (!w.text?.trim()) continue;
            const x = w.bbox.x0;
            const y = canvases[i].height - w.bbox.y1;
            const h = Math.max(8, w.bbox.y1 - w.bbox.y0);
            page.drawText(w.text, { x, y, size: h * 0.85, font, color: rgb(0, 0, 0), opacity: 0.01 });
          }
        }
      }
      await worker.terminate();
      setText(allText.join('\n\n'));
      if (outDoc) {
        const blob = await pdfToBlob(outDoc);
        setOutPdf({ blob, name: `${baseName(file.name)}-searchable.pdf` });
      }
      setStatus(t('pdf.ocrDone'));
    } catch (e: any) {
      setStatus(e?.message || t('pdf.ocrFailed'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="field" style={{ gap: 12 }}>
      <DropZone accept="image/*,application/pdf,.pdf" label={file ? t('common.selected', { name: file.name }) : t('pdf.dropOcr')} onFiles={(fs) => setFile(fs[0])} />
      <div className="grid-2">
        <div className="field">
          <span className="field-label">{t('pdf.ocrLanguage')}</span>
          <select className="select" value={lang} onChange={(e) => setLang(e.target.value)}>
            <option value="eng">English (eng)</option>
            <option value="hin">Hindi (hin)</option>
            <option value="mar">Marathi (mar)</option>
          </select>
        </div>
        <div className="field">
          <span className="field-label">{t('pdf.output')}</span>
          <select className="select" value={outputMode} onChange={(e) => setOutputMode(e.target.value as any)}>
            <option value="text">{t('pdf.extractText')}</option>
            <option value="searchable-pdf">{t('pdf.searchable')}</option>
          </select>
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
      {text && <textarea className="textarea mono" rows={8} readOnly value={text} />}
    </div>
  );
};

/* 7. Compare Two PDFs (Text Diff + Visual Pixel Diff) */
export const PdfCompareTool: React.FC<ToolContextProps> = ({ attachedFiles }) => {
  const { t, intlLocale } = useI18n();
  const [fileA, setFileA] = useState<File | null>(() => attachedFiles[0] || null);
  const [fileB, setFileB] = useState<File | null>(() => attachedFiles[1] || null);
  const [diffHtml, setDiffHtml] = useState<{ added?: boolean; removed?: boolean; value: string }[]>([]);
  const [visualUrl, setVisualUrl] = useState('');
  const [diffPixels, setDiffPixels] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);

  const run = async () => {
    if (!fileA || !fileB) return;
    setBusy(true);
    try {
      const [docA, docB] = await Promise.all([openPdfJsDocument(fileA), openPdfJsDocument(fileB)]);
      const extract = async (d: any) => {
        const out: string[] = [];
        for (let i = 1; i <= d.numPages; i++) {
          const p = await d.getPage(i);
          const tc = await p.getTextContent();
          out.push(tc.items.map((it: any) => it.str).join(' '));
        }
        return out.join('\n');
      };
      const [{ diffLines }, { default: pixelmatch }] = await Promise.all([
        import('diff'),
        import('pixelmatch'),
      ]);
      const [tA, tB] = await Promise.all([extract(docA), extract(docB)]);
      setDiffHtml(diffLines(tA, tB));

      // Visual diff on page 1
      const [cA, cB] = await Promise.all([renderPdfPageToCanvas(docA, 1, 1.2), renderPdfPageToCanvas(docB, 1, 1.2)]);
      const w = Math.min(cA.width, cB.width);
      const h = Math.min(cA.height, cB.height);
      const outCanvas = document.createElement('canvas');
      outCanvas.width = w;
      outCanvas.height = h;
      const outCtx = outCanvas.getContext('2d')!;
      const imgA = cA.getContext('2d')!.getImageData(0, 0, w, h).data;
      const imgB = cB.getContext('2d')!.getImageData(0, 0, w, h).data;
      const diffImg = outCtx.createImageData(w, h);
      const changed = pixelmatch(imgA, imgB, diffImg.data, w, h, { threshold: 0.15 });
      outCtx.putImageData(diffImg, 0, 0);
      setDiffPixels(changed);
      setVisualUrl(outCanvas.toDataURL('image/png'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="field" style={{ gap: 12 }}>
      <div className="grid-2">
        <DropZone accept="application/pdf,.pdf" label={fileA ? t('pdf.compareA', { name: fileA.name }) : t('pdf.dropOriginal')} onFiles={(fs) => setFileA(fs[0])} />
        <DropZone accept="application/pdf,.pdf" label={fileB ? t('pdf.compareB', { name: fileB.name }) : t('pdf.dropRevised')} onFiles={(fs) => setFileB(fs[0])} />
      </div>
      <button type="button" className="btn" disabled={!fileA || !fileB || busy} onClick={run}>{t(busy ? 'pdf.comparing' : 'pdf.compare')}</button>
      {diffPixels !== null && (
        <div className="notice">{t('pdf.visualDiff', { count: diffPixels.toLocaleString(intlLocale) })}</div>
      )}
      {visualUrl && <img src={visualUrl} alt={t('pdf.visualDiffAlt')} style={{ maxWidth: '100%', border: '2px solid var(--k)' }} />}
      {diffHtml.length > 0 && (
        <div style={{ maxHeight: 260, overflow: 'auto', border: '2px solid var(--k)', padding: 10, fontFamily: 'var(--mono)', fontSize: 12, background: '#fafafa' }}>
          {diffHtml.map((part, i) => (
            <div key={i} style={{ background: part.added ? '#d4f8d4' : part.removed ? '#ffd6d6' : 'transparent', whiteSpace: 'pre-wrap' }}>
              {part.added ? '+ ' : part.removed ? '- ' : '  '}{part.value}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
