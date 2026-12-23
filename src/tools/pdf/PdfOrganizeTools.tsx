import React, { useEffect, useState } from 'react';
import { PDFDocument, PageSizes, degrees } from 'pdf-lib';
import JSZip from 'jszip';
import { ArrowDown, ArrowUp, Trash2, Download, Sparkles } from 'lucide-react';
import { DropZone } from '../../components/DropZone';
import { baseName, formatBytes, parsePageRanges, pdfToBlob, triggerDownload } from '../../utils/format';
import { isCanvasBlank, openPdfJsDocument, renderPdfPageToCanvas } from '../../utils/pdfCore';
import type { ToolContextProps } from '../../types/tool';
import { useI18n } from '../../i18n';

/* 1. Merge PDFs (supports normal + odd/even interleave) */
export const PdfMergeTool: React.FC<ToolContextProps> = ({ attachedFiles, preset }) => {
  const { t, intlLocale } = useI18n();
  const [files, setFiles] = useState<File[]>(() => attachedFiles.filter((f) => /\.pdf$/i.test(f.name) || f.type === 'application/pdf'));
  const [interleave, setInterleave] = useState(Boolean(preset?.interleave));
  const [reverseSecond, setReverseSecond] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [out, setOut] = useState<{ blob: Blob; name: string } | null>(null);

  useEffect(() => {
    const pdfs = attachedFiles.filter((f) => /\.pdf$/i.test(f.name) || f.type === 'application/pdf');
    if (pdfs.length) setFiles((prev) => (prev.length ? prev : pdfs));
  }, [attachedFiles]);

  const move = (idx: number, dir: -1 | 1) => {
    const next = [...files];
    const target = idx + dir;
    if (target < 0 || target >= next.length) return;
    [next[idx], next[target]] = [next[target], next[idx]];
    setFiles(next);
  };

  const runMerge = async () => {
    if (files.length < 2) return;
    setBusy(true);
    setErr('');
    setOut(null);
    try {
      const merged = await PDFDocument.create();
      if (interleave && files.length >= 2) {
        const docA = await PDFDocument.load(await files[0].arrayBuffer());
        const docB = await PDFDocument.load(await files[1].arrayBuffer());
        const pagesA = await merged.copyPages(docA, docA.getPageIndices());
        const bIndices = docB.getPageIndices();
        if (reverseSecond) bIndices.reverse();
        const pagesB = await merged.copyPages(docB, bIndices);
        const max = Math.max(pagesA.length, pagesB.length);
        for (let i = 0; i < max; i++) {
          if (i < pagesA.length) merged.addPage(pagesA[i]);
          if (i < pagesB.length) merged.addPage(pagesB[i]);
        }
      } else {
        for (const f of files) {
          const src = await PDFDocument.load(await f.arrayBuffer());
          const copied = await merged.copyPages(src, src.getPageIndices());
          copied.forEach((p) => merged.addPage(p));
        }
      }
      const blob = await pdfToBlob(merged);
      setOut({ blob, name: `${baseName(files[0].name)}-merged.pdf` });
    } catch (e: any) {
      setErr(/encrypted/i.test(e?.message) ? t('pdf.encryptedInput') : e?.message || t('pdf.mergeFailed'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="field" style={{ gap: 12 }}>
      <DropZone accept="application/pdf,.pdf" multiple label={t('pdf.dropMerge')} onFiles={(fs) => setFiles((p) => [...p, ...fs])} />
      {files.length > 0 && (
        <div className="field" style={{ gap: 6 }}>
          {files.map((f, i) => (
            <div key={`${f.name}-${i}`} className="list-item">
              <span><b>{i + 1}.</b> {f.name} <small style={{ color: 'var(--mute)' }}>({formatBytes(f.size)})</small></span>
              <div className="row">
                <button type="button" className="btn-ghost btn-sm" onClick={() => move(i, -1)} aria-label={t('common.moveUp')}><ArrowUp size={14} /></button>
                <button type="button" className="btn-ghost btn-sm" onClick={() => move(i, 1)} aria-label={t('common.moveDown')}><ArrowDown size={14} /></button>
                <button type="button" className="btn-ghost btn-sm" onClick={() => setFiles((p) => p.filter((_, idx) => idx !== i))} aria-label={t('common.remove')}><Trash2 size={14} /></button>
              </div>
            </div>
          ))}
        </div>
      )}
      {files.length >= 2 && (
        <div className="row">
          <label className="row" style={{ gap: 6 }}>
            <input type="checkbox" checked={interleave} onChange={(e) => setInterleave(e.target.checked)} />
            <span>{t('pdf.interleave')}</span>
          </label>
          {interleave && (
            <label className="row" style={{ gap: 6 }}>
              <input type="checkbox" checked={reverseSecond} onChange={(e) => setReverseSecond(e.target.checked)} />
              <span>{t('pdf.reverseSecond')}</span>
            </label>
          )}
        </div>
      )}
      <div className="row">
        <button type="button" className="btn" disabled={files.length < 2 || busy} onClick={runMerge}>
          {busy ? t('pdf.merging') : t('pdf.mergeN', { count: files.length })}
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

/* 2. Split PDF (by ranges, every N pages, or max file size) */
export const PdfSplitTool: React.FC<ToolContextProps> = ({ attachedFiles, preset }) => {
  const { t, intlLocale } = useI18n();
  const [file, setFile] = useState<File | null>(() => attachedFiles.find((f) => /\.pdf$/i.test(f.name)) || null);
  const [mode, setMode] = useState<'every' | 'ranges' | 'size'>((preset?.mode as any) || 'every');
  const [everyN, setEveryN] = useState(1);
  const [ranges, setRanges] = useState('1-2, 3-4');
  const [maxKb, setMaxKb] = useState(500);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [zipOut, setZipOut] = useState<{ blob: Blob; name: string; count: number } | null>(null);

  const runSplit = async () => {
    if (!file) return;
    setBusy(true);
    setErr('');
    setZipOut(null);
    try {
      const src = await PDFDocument.load(await file.arrayBuffer());
      const total = src.getPageCount();
      const zip = new JSZip();
      const stem = baseName(file.name);
      let partIdx = 1;

      if (mode === 'every') {
        const n = Math.max(1, everyN);
        for (let i = 0; i < total; i += n) {
          const outDoc = await PDFDocument.create();
          const slice = Array.from({ length: Math.min(n, total - i) }, (_, k) => i + k);
          const pages = await outDoc.copyPages(src, slice);
          pages.forEach((p) => outDoc.addPage(p));
          zip.file(`${stem}-part-${partIdx++}.pdf`, await outDoc.save());
        }
      } else if (mode === 'ranges') {
        for (const group of ranges.split(';').map((s) => s.trim()).filter(Boolean)) {
          const idxs = parsePageRanges(group, total);
          if (!idxs.length) continue;
          const outDoc = await PDFDocument.create();
          const pages = await outDoc.copyPages(src, idxs);
          pages.forEach((p) => outDoc.addPage(p));
          zip.file(`${stem}-part-${partIdx++}.pdf`, await outDoc.save());
        }
        if (partIdx === 1) {
          const idxs = parsePageRanges(ranges, total);
          for (const idx of idxs) {
            const outDoc = await PDFDocument.create();
            const [p] = await outDoc.copyPages(src, [idx]);
            outDoc.addPage(p);
            zip.file(`${stem}-p${idx + 1}.pdf`, await outDoc.save());
            partIdx++;
          }
        }
      } else {
        const limitBytes = Math.max(50, maxKb) * 1024;
        let current = await PDFDocument.create();
        let hasPages = false;
        for (let i = 0; i < total; i++) {
          const [p] = await current.copyPages(src, [i]);
          current.addPage(p);
          hasPages = true;
          const bytes = await current.save();
          if (bytes.length > limitBytes && current.getPageCount() > 1) {
            current.removePage(current.getPageCount() - 1);
            zip.file(`${stem}-part-${partIdx++}.pdf`, await current.save());
            current = await PDFDocument.create();
            const [pAgain] = await current.copyPages(src, [i]);
            current.addPage(pAgain);
          }
        }
        if (hasPages && current.getPageCount() > 0) {
          zip.file(`${stem}-part-${partIdx++}.pdf`, await current.save());
        }
      }

      const blob = await zip.generateAsync({ type: 'blob' });
      setZipOut({ blob, name: `${stem}-split.zip`, count: partIdx - 1 });
    } catch (e: any) {
      setErr(e?.message || t('pdf.splitFailed'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="field" style={{ gap: 12 }}>
      <DropZone accept="application/pdf,.pdf" label={file ? t('pdf.selectedSize', { name: file.name, size: formatBytes(file.size) }) : t('pdf.dropOne')} onFiles={(fs) => setFile(fs[0])} />
      <div className="grid-2">
        <div className="field">
          <span className="field-label">{t('pdf.splitMode')}</span>
          <select className="select" value={mode} onChange={(e) => setMode(e.target.value as any)}>
            <option value="every">{t('pdf.everyN')}</option>
            <option value="ranges">{t('pdf.byRanges')}</option>
            <option value="size">{t('pdf.bySize')}</option>
          </select>
        </div>
        {mode === 'every' && (
          <div className="field">
            <span className="field-label">{t('pdf.pagesPerFile')}</span>
            <input className="input" type="number" min={1} value={everyN} onChange={(e) => setEveryN(Number(e.target.value))} />
          </div>
        )}
        {mode === 'ranges' && (
          <div className="field">
            <span className="field-label">{t('pdf.rangesLabel')}</span>
            <input className="input" value={ranges} onChange={(e) => setRanges(e.target.value)} />
          </div>
        )}
        {mode === 'size' && (
          <div className="field">
            <span className="field-label">{t('pdf.maxSize')}</span>
            <input className="input" type="number" min={50} value={maxKb} onChange={(e) => setMaxKb(Number(e.target.value))} />
          </div>
        )}
      </div>
      <div className="row">
        <button type="button" className="btn" disabled={!file || busy} onClick={runSplit}>{t(busy ? 'pdf.splitting' : 'pdf.split')}</button>
        {zipOut && (
          <button type="button" className="dl-link" onClick={() => triggerDownload(zipOut.blob, zipOut.name)}>
            <Download size={16} /> {t('pdf.downloadSplit', { name: zipOut.name, count: zipOut.count, size: formatBytes(zipOut.blob.size) })}
          </button>
        )}
      </div>
      {err && <div className="notice warn">{err}</div>}
    </div>
  );
};

/* 3. Unified Page Organizer (Extract, Remove, Rotate, Reorder, Reverse, Remove Blank, Crop, Resize, N-up) */
export const PdfPageWorkshopTool: React.FC<ToolContextProps> = ({ attachedFiles, preset }) => {
  const { t, intlLocale } = useI18n();
  const [file, setFile] = useState<File | null>(() => attachedFiles.find((f) => /\.pdf$/i.test(f.name)) || null);
  const [pageCount, setPageCount] = useState(0);
  const [thumbs, setThumbs] = useState<string[]>([]);
  const [order, setOrder] = useState<number[]>([]);
  const [rotations, setRotations] = useState<Record<number, number>>({});
  const [action, setAction] = useState<string>((preset?.action as string) || 'extract');
  const [rangeText, setRangeText] = useState('');
  const [rotDeg, setRotDeg] = useState(90);
  const [targetSize, setTargetSize] = useState<'A4' | 'Letter' | 'Legal'>('A4');
  const [cropMargin, setCropMargin] = useState(24);
  const [nup, setNup] = useState<2 | 4>(2);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('');
  const [out, setOut] = useState<{ blob: Blob; name: string } | null>(null);

  useEffect(() => {
    if (!file) return;
    let cancelled = false;
    (async () => {
      setStatus(t('pdf.loadingThumbs'));
      try {
        const doc = await openPdfJsDocument(file);
        if (cancelled) return;
        const n = doc.numPages;
        setPageCount(n);
        setOrder(Array.from({ length: n }, (_, i) => i));
        setRotations({});
        const urls: string[] = [];
        for (let i = 1; i <= Math.min(n, 30); i++) {
          const c = await renderPdfPageToCanvas(doc, i, 0.35);
          urls.push(c.toDataURL('image/jpeg', 0.7));
        }
        if (!cancelled) {
          setThumbs(urls);
          setStatus('');
        }
      } catch (e: any) {
        if (!cancelled) setStatus(e?.message || t('pdf.previewFailed'));
      }
    })();
    return () => { cancelled = true; };
  }, [file]);

  const runAction = async () => {
    if (!file) return;
    setBusy(true);
    setOut(null);
    setStatus(t('pdf.processing'));
    try {
      const src = await PDFDocument.load(await file.arrayBuffer());
      const total = src.getPageCount();
      const outDoc = await PDFDocument.create();
      const selected = parsePageRanges(rangeText, total);

      if (action === 'extract') {
        const pages = await outDoc.copyPages(src, selected);
        pages.forEach((p) => outDoc.addPage(p));
      } else if (action === 'remove') {
        const drop = new Set(selected);
        const keep = Array.from({ length: total }, (_, i) => i).filter((i) => !drop.has(i));
        if (!keep.length) throw new Error(t('pdf.cannotRemoveAll'));
        const pages = await outDoc.copyPages(src, keep);
        pages.forEach((p) => outDoc.addPage(p));
      } else if (action === 'reorder') {
        const pages = await outDoc.copyPages(src, order);
        pages.forEach((p, idx) => {
          const r = rotations[order[idx]] || 0;
          if (r) p.setRotation(degrees((p.getRotation().angle + r) % 360));
          outDoc.addPage(p);
        });
      } else if (action === 'reverse') {
        const rev = Array.from({ length: total }, (_, i) => total - 1 - i);
        const pages = await outDoc.copyPages(src, rev);
        pages.forEach((p) => outDoc.addPage(p));
      } else if (action === 'rotate') {
        const targetSet = new Set(rangeText.trim() ? selected : Array.from({ length: total }, (_, i) => i));
        const pages = await outDoc.copyPages(src, src.getPageIndices());
        pages.forEach((p, i) => {
          if (targetSet.has(i)) p.setRotation(degrees((p.getRotation().angle + rotDeg) % 360));
          outDoc.addPage(p);
        });
      } else if (action === 'duplicate') {
        const idxs = rangeText.trim() ? selected : [0];
        const all = src.getPageIndices();
        const expanded: number[] = [];
        all.forEach((i) => {
          expanded.push(i);
          if (idxs.includes(i)) expanded.push(i);
        });
        const pages = await outDoc.copyPages(src, expanded);
        pages.forEach((p) => outDoc.addPage(p));
      } else if (action === 'insert-blank') {
        const pages = await outDoc.copyPages(src, src.getPageIndices());
        const afterSet = new Set(rangeText.trim() ? selected : [0]);
        pages.forEach((p, i) => {
          outDoc.addPage(p);
          if (afterSet.has(i)) outDoc.addPage([p.getWidth(), p.getHeight()]);
        });
      } else if (action === 'remove-blank') {
        const pdfJs = await openPdfJsDocument(file);
        const keep: number[] = [];
        for (let i = 1; i <= total; i++) {
          const c = await renderPdfPageToCanvas(pdfJs, i, 0.5);
          if (!isCanvasBlank(c)) keep.push(i - 1);
        }
        if (!keep.length) throw new Error(t('pdf.allBlank'));
        const pages = await outDoc.copyPages(src, keep);
        pages.forEach((p) => outDoc.addPage(p));
      } else if (action === 'crop') {
        const pages = await outDoc.copyPages(src, src.getPageIndices());
        pages.forEach((p) => {
          const { width, height } = p.getSize();
          const m = Math.min(cropMargin, Math.floor(Math.min(width, height) / 3));
          p.setCropBox(m, m, width - m * 2, height - m * 2);
          outDoc.addPage(p);
        });
      } else if (action === 'resize') {
        const dims = PageSizes[targetSize];
        for (const p of src.getPages()) {
          const embedded = await outDoc.embedPage(p);
          const page = outDoc.addPage(dims);
          const scale = Math.min(dims[0] / embedded.width, dims[1] / embedded.height);
          const w = embedded.width * scale;
          const h = embedded.height * scale;
          page.drawPage(embedded, { x: (dims[0] - w) / 2, y: (dims[1] - h) / 2, width: w, height: h });
        }
      } else if (action === 'nup') {
        const cols = 2;
        const rows = nup === 4 ? 2 : 1;
        const sheetW = nup === 2 ? PageSizes.A4[1] : PageSizes.A4[0];
        const sheetH = nup === 2 ? PageSizes.A4[0] : PageSizes.A4[1];
        const cellW = sheetW / cols;
        const cellH = sheetH / rows;
        const srcPages = src.getPages();
        for (let i = 0; i < srcPages.length; i += nup) {
          const sheet = outDoc.addPage([sheetW, sheetH]);
          for (let j = 0; j < nup && i + j < srcPages.length; j++) {
            const emb = await outDoc.embedPage(srcPages[i + j]);
            const scale = Math.min((cellW - 16) / emb.width, (cellH - 16) / emb.height);
            const col = j % cols;
            const row = Math.floor(j / cols);
            const w = emb.width * scale;
            const h = emb.height * scale;
            const x = col * cellW + (cellW - w) / 2;
            const y = sheetH - (row + 1) * cellH + (cellH - h) / 2;
            sheet.drawPage(emb, { x, y, width: w, height: h });
          }
        }
      }

      const blob = await pdfToBlob(outDoc);
      setOut({ blob, name: `${baseName(file.name)}-${action}.pdf` });
      setStatus(t('pdf.done', { count: outDoc.getPageCount() }));
    } catch (e: any) {
      setStatus(e?.message || t('pdf.opFailed'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="field" style={{ gap: 12 }}>
      <DropZone accept="application/pdf,.pdf" label={file ? t('pdf.selectedPages', { name: file.name, count: pageCount || '?' }) : t('pdf.dropOne')} onFiles={(fs) => setFile(fs[0])} />
      <div className="grid-2">
        <div className="field">
          <span className="field-label">{t('pdf.operation')}</span>
          <select className="select" value={action} onChange={(e) => setAction(e.target.value)}>
            <option value="extract">{t('pdf.op.extract')}</option>
            <option value="remove">{t('pdf.op.remove')}</option>
            <option value="reorder">{t('pdf.op.reorder')}</option>
            <option value="rotate">{t('pdf.op.rotate')}</option>
            <option value="reverse">{t('pdf.op.reverse')}</option>
            <option value="duplicate">{t('pdf.op.duplicate')}</option>
            <option value="insert-blank">{t('pdf.op.insert-blank')}</option>
            <option value="remove-blank">{t('pdf.op.remove-blank')}</option>
            <option value="crop">{t('pdf.op.crop')}</option>
            <option value="resize">{t('pdf.op.resize')}</option>
            <option value="nup">{t('pdf.op.nup')}</option>
          </select>
        </div>

        {['extract', 'remove', 'rotate', 'duplicate', 'insert-blank'].includes(action) && (
          <div className="field">
            <span className="field-label">{t('pdf.rangeHint')}</span>
            <input className="input" placeholder="1-3, 5" value={rangeText} onChange={(e) => setRangeText(e.target.value)} />
          </div>
        )}
        {action === 'rotate' && (
          <div className="field">
            <span className="field-label">{t('pdf.rotation')}</span>
            <select className="select" value={rotDeg} onChange={(e) => setRotDeg(Number(e.target.value))}>
              <option value={90}>{t('pdf.cw')}</option>
              <option value={180}>180°</option>
              <option value={270}>{t('pdf.ccw')}</option>
            </select>
          </div>
        )}
        {action === 'crop' && (
          <div className="field">
            <span className="field-label">{t('pdf.margin')}</span>
            <input className="input" type="number" min={4} max={200} value={cropMargin} onChange={(e) => setCropMargin(Number(e.target.value))} />
          </div>
        )}
        {action === 'resize' && (
          <div className="field">
            <span className="field-label">{t('pdf.paperSize')}</span>
            <select className="select" value={targetSize} onChange={(e) => setTargetSize(e.target.value as any)}>
              <option value="A4">A4</option>
              <option value="Letter">US Letter</option>
              <option value="Legal">US Legal</option>
            </select>
          </div>
        )}
        {action === 'nup' && (
          <div className="field">
            <span className="field-label">{t('pdf.pagesPerSheet')}</span>
            <select className="select" value={nup} onChange={(e) => setNup(Number(e.target.value) as 2 | 4)}>
              <option value={2}>{t('pdf.2up')}</option>
              <option value={4}>{t('pdf.4up')}</option>
            </select>
          </div>
        )}
      </div>

      {action === 'reorder' && order.length > 0 && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(110px, 1fr))', gap: 8 }}>
          {order.map((origIdx, pos) => (
            <div key={`${origIdx}-${pos}`} style={{ border: '2px solid var(--k)', padding: 6, background: 'var(--bg)', textAlign: 'center' }}>
              {thumbs[origIdx] ? (
                <img
                  src={thumbs[origIdx]}
                  alt={t('pdf.pageN', { number: origIdx + 1 })}
                  style={{ width: '100%', height: 110, objectFit: 'contain', transform: `rotate(${rotations[origIdx] || 0}deg)` }}
                />
              ) : (
                <div style={{ height: 110, display: 'grid', placeItems: 'center' }}>{t('pdf.pageN', { number: origIdx + 1 })}</div>
              )}
              <div style={{ fontSize: 12, fontWeight: 700, margin: '4px 0' }}>P.{origIdx + 1}</div>
              <div className="row" style={{ justifyContent: 'center', gap: 4 }}>
                <button type="button" className="btn-ghost btn-sm" onClick={() => {
                  if (pos === 0) return;
                  const n = [...order];[n[pos - 1], n[pos]] = [n[pos], n[pos - 1]]; setOrder(n);
                }}>◀</button>
                <button type="button" className="btn-ghost btn-sm" onClick={() => setRotations((r) => ({ ...r, [origIdx]: ((r[origIdx] || 0) + 90) % 360 }))}>↻</button>
                <button type="button" className="btn-ghost btn-sm" onClick={() => {
                  if (pos === order.length - 1) return;
                  const n = [...order];[n[pos + 1], n[pos]] = [n[pos], n[pos + 1]]; setOrder(n);
                }}>▶</button>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="row">
        <button type="button" className="btn" disabled={!file || busy} onClick={runAction}>
          <Sparkles size={16} /> {t(busy ? 'common.working' : 'pdf.apply')}
        </button>
        {out && (
          <button type="button" className="dl-link" onClick={() => triggerDownload(out.blob, out.name)}>
            <Download size={16} /> {t('common.download', { name: out.name })} · {formatBytes(out.blob.size)}
          </button>
        )}
      </div>
      {status && <div className="notice">{status}</div>}
    </div>
  );
};
