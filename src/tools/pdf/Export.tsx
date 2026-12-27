import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Download } from 'lucide-react';
import { DropZone } from '../../components/DropZone';
import type { ToolContextProps } from '../../types/tool';
import { useI18n } from '../../i18n';
import { baseName, formatBytes, triggerDownload } from '../../utils/format';
import { openPdfJsDocument } from '../../utils/pdfCore';
import { useIdentity } from '../parts/identity';
import { useResult } from '../parts/files';
import { pagePieces, pageText, pdfTrouble } from '../parts/pdfPages';
import { MultiSelect } from '../parts/Select';
import { tableOf, valueOf } from './tables';
import '../parts/quick.css';
import './export.css';

type Exports = 'txt' | 'docx' | 'xlsx' | 'csv' | 'pptx' | 'html' | 'json';
const EXPORTS: Exports[] = ['txt', 'docx', 'xlsx', 'csv', 'pptx', 'html', 'json'], EXPORT_IDS = Object.fromEntries(EXPORTS.map((f) => [f, `pdf2${f}`]));
/** These two want rows and columns, not lines of text. */
const GRID = (f: Exports) => f === 'xlsx' || f === 'csv', WORDS = (f: Exports) => f === 'txt' || f === 'json';
/** The most text one Excel cell may hold, and how many rows are shown to look at. */
const CELL = 32_000, SHOWN = 15;
class Stopped extends Error {}

/** A PDF as Word, PowerPoint, Excel, CSV, a web page, plain text or JSON. */
export const PdfExportTool: React.FC<ToolContextProps> = ({ attachedFiles, preset, onOpenTool }) => {
  const { t } = useI18n(), file = attachedFiles[0] ?? null, [formats, setFormats] = useState<Exports[]>((preset?.formats as Exports[]) || [(preset?.format as Exports) || 'txt']); useIdentity(EXPORT_IDS, formats, { formats });
  const [apart, setApart] = useState(false), state = useMemo(() => ({}), [file, formats, apart]), [words, setWords] = useResult(file, ''), [grid, setGrid] = useResult<{ rows: string[][]; more: number } | null>(file, null), [scan, setScan] = useResult(file, false);
  const [err, setErr] = useResult(state, ''), [busy, setBusy] = useState(''), [out, setOut] = useResult<{ blob: Blob; name: string; note?: string } | null>(state, null), job = useRef(0); useEffect(() => () => { job.current++; }, []);

  const run = async () => {
    if (!file) return; const id = ++job.current, step = async (page: number, of: number) => { if (id !== job.current) throw new Stopped(); setBusy(of > 1 ? t('q.pageOf', { page, total: of }) : ' '); await new Promise((ok) => setTimeout(ok)); };
    setBusy(' '); setOut(null); setErr(''); setScan(false); setGrid(null); setWords(''); let doc: Awaited<ReturnType<typeof openPdfJsDocument>> | null = null;
    try {
      doc = await openPdfJsDocument(file); const d = doc, pages: string[] = []; for (let i = 1; i <= d.numPages; i++) { await step(i, d.numPages); pages.push(await pageText(d, i)); }
      // Pictures of pages hold no text at all: an empty file would help nobody.
      if (!pages.some((s) => s.trim())) return setScan(true);
      const stem = baseName(file.name), joined = pages.map((s, i) => `--- Page ${i + 1} ---\n${s}`).join('\n\n'), table = formats.some(GRID) ? tableOf(await Promise.all(pages.map((_, i) => pagePieces(d, i + 1)))) : null; let note: string | undefined;
      if (table) { const full = table.all.filter((r) => r.length); setGrid({ rows: full.slice(0, SHOWN), more: full.length - SHOWN }); } if (formats.some(WORDS)) setWords(joined);
      const make = async (format: Exports): Promise<Blob> => {
        switch (format) {
          case 'txt': return new Blob([joined], { type: 'text/plain' });
          case 'json': return new Blob([JSON.stringify({ file: file.name, pages: pages.map((text, i) => ({ page: i + 1, text })) }, null, 2)], { type: 'application/json' });
          case 'docx': case 'html': { const { written } = await import('./office'), { blob, counts } = await written(d, stem, format, step); note = [counts.tables && t('q.exp.tables', { count: counts.tables }), counts.pictures && t('q.exp.pictures', { count: counts.pictures })].filter(Boolean).join(', '); return blob; }
          case 'pptx': { const { slides } = await import('./office'); return slides(d, step); }
          case 'csv': { const { writeCsv } = await import('../dev/csv'); return new Blob(['\ufeff', writeCsv(table!.all.map((r) => (r.length ? r : [''])), ',').replace(/\r?\n/g, '\r\n')], { type: 'text/csv' }); }
          case 'xlsx': {
            const XLSX = await import('xlsx'), wb = XLSX.utils.book_new();
            for (const [i, rows] of (apart ? table!.pages : [table!.all]).entries()) {
              const ws: import('xlsx').WorkSheet = {}, wide: number[] = []; let last = 0;
              rows.forEach((row, r) => row.forEach((text, c) => { if (!text) return; const { v, z } = valueOf(text.slice(0, CELL)); ws[XLSX.utils.encode_cell({ r, c })] = typeof v === 'number' ? { t: 'n', v, ...(z ? { z } : {}) } : { t: 's', v }; wide[c] = Math.min(60, Math.max(wide[c] ?? 8, text.length + 2)); last = Math.max(last, c); }));
              ws['!ref'] = XLSX.utils.encode_range({ s: { r: 0, c: 0 }, e: { r: Math.max(0, rows.length - 1), c: last } }); ws['!cols'] = Array.from({ length: last + 1 }, (_, c) => ({ wch: wide[c] ?? 8 })); XLSX.utils.book_append_sheet(wb, ws, apart ? `Page ${i + 1}` : 'PDF');
            }
            return new Blob([XLSX.write(wb, { type: 'array', bookType: 'xlsx', compression: true })], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
          }
        }
      };
      const made: { ext: Exports; blob: Blob }[] = []; for (const ext of formats) made.push({ ext, blob: await make(ext) }); if (id !== job.current) return;
      if (made.length === 1) return setOut({ blob: made[0].blob, name: `${stem}.${made[0].ext}`, note }); const { default: JSZip } = await import('jszip'), zip = new JSZip(); made.forEach((m) => zip.file(`${m.ext}/${stem}.${m.ext}`, m.blob)); setOut({ blob: await zip.generateAsync({ type: 'blob' }), name: `${stem}-export.zip`, note });
    } catch (e) { if (e instanceof Stopped || id !== job.current) return; console.warn(e); setErr(pdfTrouble(e, t, t('pdf.opFailed'))); } finally { void doc?.loadingTask.destroy(); if (id === job.current) setBusy(''); }
  };
  return (
    <div className="field" style={{ gap: 12 }}>
      <DropZone accept="application/pdf,.pdf" label={t('pdf.dropExport')} />
      <div className="row">
        <MultiSelect<Exports> style={{ maxWidth: 320 }} label={t('img.outputFormat')} value={formats} onChange={setFormats} choices={EXPORTS.map((f) => ({ value: f, label: t(`pdf.fmt.${f}`) }))} />
        {formats.includes('xlsx') && <label className="row"><input type="checkbox" checked={apart} onChange={(e) => setApart(e.target.checked)} /><span>{t('q.sheetEach')}</span></label>}
      </div>
      <div className="row">
        <button type="button" className="btn" disabled={!file || !!busy} onClick={() => void run()}>{busy ? `${t('pdf.extracting')} ${busy.trim()}` : t('pdf.extractExport')}</button>
        {busy ? <button type="button" className="btn-ghost" onClick={() => { job.current++; setBusy(''); }}>{t('common.stop')}</button> : out && <button type="button" className="dl-link" onClick={() => triggerDownload(out.blob, out.name)}><Download size={16} /> {t('common.download', { name: out.name })} · {formatBytes(out.blob.size)}</button>}
      </div>
      {err && <div className="notice warn">{err}</div>}
      {out?.note && <p className="quick-note">{t('q.exp.kept')} {out.note}</p>}
      {scan && <div className="notice warn" role="alert">{t('q.scan')} <button type="button" className="btn-ghost btn-sm" onClick={() => onOpenTool('ocr-text')}>{t('q.scanOpen')}</button></div>}
      {grid && <div className="pdf-grid" role="region" tabIndex={0} aria-label={t('common.preview')}><table><tbody>{grid.rows.map((r, i) => <tr key={i}>{r.map((c, k) => <td key={k} className={typeof valueOf(c).v === 'number' ? 'is-number' : undefined}>{c}</td>)}</tr>)}</tbody></table></div>}
      {grid && grid.more > 0 && <p className="quick-note">{t('q.moreRows', { count: grid.more })}</p>}
      {words && <textarea className="textarea mono" rows={8} readOnly value={words} />}
    </div>
  );
};
