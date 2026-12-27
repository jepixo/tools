import React, { useEffect, useRef, useState } from 'react';
import { DropZone } from '../../components/DropZone';
import type { ToolContextProps } from '../../types/tool';
import { useI18n } from '../../i18n';
import { canvasToBlob } from '../../utils/imageCodecs';
import { openPdfJsDocument, renderPdfPageToCanvas } from '../../utils/pdfCore';
import { FileOrder } from '../parts/FileOrder';
import { useFiles, useResult } from '../parts/files';
import { pageText, pdfTrouble } from '../parts/pdfPages';
import { compare, type Compared } from '../text/diff';
import { DiffView } from '../text/DiffView';
import { marked, pairs, type Pair } from './look';
import './compare.css';

interface Change extends Pair { pic?: string }
interface Found { pages: number; changes: Change[]; text: Compared; /** Neither file has any text in it, so only the look could be compared. */ blank: boolean }

/** Every page against its counterpart, by its words and by its look. */
export const PdfCompareTool: React.FC<ToolContextProps> = ({ attachedFiles }) => {
  const { t, intlLocale } = useI18n(), [files, setFiles] = useFiles(attachedFiles), [a, b] = files, [found, setFound] = useResult<Found | null>(files, null), [at, setAt] = useResult(files, 0), [err, setErr] = useResult(files, ''), [busy, setBusy] = useState(''), job = useRef(0), urls = useRef<string[]>([]);
  const drop = () => { urls.current.forEach(URL.revokeObjectURL); urls.current = []; }; useEffect(() => () => { job.current++; drop(); }, []);
  const run = async () => {
    if (!a || !b) return; const id = ++job.current, gone = () => id !== job.current; setErr(''); setFound(null); drop(); setBusy(t('pdf.comparing'));
    try {
      const [x, y] = await Promise.all([openPdfJsDocument(a), openPdfJsDocument(b)]), read = async (d: typeof x) => { const out: string[] = []; for (let i = 1; i <= d.numPages; i++) out.push(await pageText(d, i)); return out; };
      try {
        const [ta, tb] = [await read(x), await read(y)], all = pairs(ta, tb), changes: Change[] = [];
        for (const [n, p] of all.entries()) {
          if (gone()) return; setBusy(t('q.cmp.page', { page: n + 1, pages: all.length }));
          if (p.a === undefined || p.b === undefined) { const [d, k] = p.b === undefined ? [x, p.a!] : [y, p.b], c = await renderPdfPageToCanvas(d, k + 1, 1.3), u = URL.createObjectURL(await canvasToBlob(c, 'image/webp', 0.8)); c.width = 0; urls.current.push(u); changes.push({ ...p, pic: u }); continue; }
          const [ca, cb] = [await renderPdfPageToCanvas(x, p.a + 1, 1.3), await renderPdfPageToCanvas(y, p.b + 1, 1.3)], m = marked(ca, cb); ca.width = cb.width = 0;
          if (m.pic) { const u = URL.createObjectURL(await canvasToBlob(m.pic, 'image/webp', 0.8)); m.pic.width = 0; urls.current.push(u); changes.push({ ...p, pic: u }); }
        }
        if (gone()) return; setFound({ pages: all.length, changes, text: compare(ta.join('\n'), tb.join('\n'), { spaces: true }), blank: ![...ta, ...tb].some((s) => s.trim()) }); setAt(0);
      } finally { void x.loadingTask.destroy(); void y.loadingTask.destroy(); }
    } catch (e: any) { if (!gone()) { console.warn(e); setErr(pdfTrouble(e, t, t('pdf.opFailed'))); } } finally { if (!gone()) setBusy(''); }
  };
  const name = (c: Change) => (c.a === undefined ? t('q.cmp.new', { page: c.b! + 1 }) : c.b === undefined ? t('q.cmp.gone', { page: c.a + 1 }) : c.a === c.b ? t('pdf.pageN', { number: c.b + 1 }) : `${c.a + 1} → ${c.b + 1}`), one = found?.changes[Math.min(at, found.changes.length - 1)], n = (v: number) => v.toLocaleString(intlLocale);
  return (
    <div className="field" style={{ gap: 12 }}>
      <DropZone accept="application/pdf,.pdf" multiple label={t('pdf.dropMerge')} />
      <FileOrder files={files.slice(0, 2)} onOrder={(f) => setFiles([...f, ...files.slice(2)])} />
      <div className="row"><button type="button" className="btn" disabled={!a || !b || !!busy} onClick={() => void run()}>{t(busy ? 'pdf.comparing' : 'q.cmp.run')}</button>{busy && <button type="button" className="btn-ghost" onClick={() => { job.current++; setBusy(''); }}>{t('common.stop')}</button>}</div>
      {busy && <div className="notice" role="status">{busy}</div>}
      {err && <div className="notice warn" role="alert">{err}</div>}
      {found && <div className={`notice${found.changes.length || found.text.gone || found.text.added ? '' : ' ok'}`} role="status">{found.changes.length ? t('q.cmp.some', { count: found.changes.length, changed: n(found.changes.length), pages: n(found.pages) }) : found.text.gone || found.text.added ? t('q.cmp.hidden') : t('q.cmp.none')} {found.blank ? t('q.cmp.blank') : (found.text.gone > 0 || found.text.added > 0) && t('q.cmp.words', { gone: n(found.text.gone), added: n(found.text.added) })}</div>}
      {found && found.changes.length > 0 && <div className="cmp-pages" role="group" aria-label={t('q.changesList')}>{found.changes.map((c, i) => <button key={i} type="button" className="btn-ghost btn-sm" aria-pressed={i === at} onClick={() => setAt(i)}>{name(c)}</button>)}</div>}
      {one?.pic && <img className="cmp-pic" src={one.pic} alt={t('q.cmp.pic', { page: name(one) })} />}
      {found && (found.text.gone > 0 || found.text.added > 0) && <DiffView rows={found.text.rows} label={t('q.changesList')} />}
    </div>
  );
};
