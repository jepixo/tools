import React, { useEffect, useRef, useState } from 'react';
import { PDFDocument, type PDFPage } from 'pdf-lib';
import { ArrowDown, ArrowUp, Download } from 'lucide-react';
import { IconSortAZ } from '@tabler/icons-react';
import { DropZone } from '../../components/DropZone';
import type { ToolContextProps } from '../../types/tool';
import { useI18n } from '../../i18n';
import { baseName, formatBytes, parsePageRanges, pdfToBlob, triggerDownload } from '../../utils/format';
import { classifyFile } from '../../utils/matcher';
import { asPdf } from '../parts/asPdf';
import { useFiles, useResult } from '../parts/files';
import { pdfTrouble } from '../parts/pdfPages';
import { paintPage, soon, usePdf } from './Grid';
import { lift } from './lift';
import './pages.css';

/** One file of the pile: how it looks, how many pages it has, and which of them take part. */
const Item: React.FC<{ file: File; at: number; last: boolean; pages: string; onPages: (s: string) => void; onMove: (by: -1 | 1) => void }> = ({ file, at, last, pages, onPages, onMove }) => {
  const { t } = useI18n(), pdf = classifyFile(file) === 'pdf', { doc, err } = usePdf(pdf ? file : null), pic = useRef<HTMLCanvasElement>(null), count = doc?.numPages ?? 0, none = !!pages.trim() && count > 0 && !parsePageRanges(pages, count).length;
  useEffect(() => { let off = false; if (doc) void soon(async () => { if (!off && pic.current) await paintPage(doc, 1, pic.current, 80, 108); }); else if (!pdf) createImageBitmap(file, { resizeWidth: 80 }).then((b) => { const c = pic.current; if (off || !c) return; c.width = b.width; c.height = b.height; c.getContext('2d')!.drawImage(b, 0, 0); }).catch(() => undefined); return () => { off = true; }; }, [doc, file]);
  return <div className="list-item pg-file"><canvas ref={pic} width={40} height={52} />
    <span title={file.name}><b>{at + 1}.</b> {file.name} <small style={{ color: 'var(--mute)' }}>({count ? t('pdf.pageCount', { count }) : formatBytes(file.size)})</small></span>
    <div className="row" style={{ gap: 4, flexWrap: 'nowrap' }}><button type="button" className="btn-ghost btn-sm" disabled={!at} onClick={() => onMove(-1)} aria-label={t('common.moveUp')}><ArrowUp size={14} /></button><button type="button" className="btn-ghost btn-sm" disabled={last} onClick={() => onMove(1)} aria-label={t('common.moveDown')}><ArrowDown size={14} /></button></div>
    {pdf && count !== 1 && <input className="input" aria-label={`${t('q.pg.which')}: ${file.name}`} aria-invalid={none || undefined} placeholder={t('q.pg.allPages')} value={pages} onChange={(e) => onPages(e.target.value)} />}
    {(err || none) && <small className="notice warn" style={{ gridColumn: '1 / -1' }}>{err || t('pdf.noSuchPages', { total: count })}</small>}
  </div>;
};

/** Puts PDFs and pictures into one PDF, whole or some of their pages, one after the other or page by page in turns. */
export const PdfMergeTool: React.FC<ToolContextProps> = ({ attachedFiles, preset }) => {
  const { t, intlLocale } = useI18n(), [files, setFiles] = useFiles(attachedFiles), turns = !!preset?.interleave, [back, setBack] = useState(false), [pages, setPages] = useState(() => new Map<File, string>());
  const key = `${files.map((f) => `${f.name}${f.lastModified}${pages.get(f) ?? ''}`).join('|')}${back}`, [out, setOut] = useResult<{ blob: Blob; name: string; count: number } | null>(key, null), [err, setErr] = useResult(key, ''), [busy, setBusy] = useState('');
  const run = async () => {
    setBusy(' '); setErr(''); setOut(null); let name = '';
    try {
      const merged = await PDFDocument.create(), stacks: PDFPage[][] = [];
      for (const [i, f] of files.entries()) { name = f.name; setBusy(`${i + 1} / ${files.length}`); await new Promise((ok) => setTimeout(ok)); const src = await asPdf(f), list = parsePageRanges(pages.get(f) ?? '', src.getPageCount()); if (!list.length) throw new Error(t('pdf.noSuchPages', { total: src.getPageCount() })); if (turns && back && i === 1) list.reverse(); stacks.push(lift(merged, src, list)); }
      name = ''; const longest = Math.max(...stacks.map((s) => s.length)); if (turns) for (let i = 0; i < longest; i++) stacks.forEach((s) => s[i] && merged.addPage(s[i])); else stacks.flat().forEach((p) => merged.addPage(p));
      setOut({ blob: await pdfToBlob(merged), name: `${baseName(files[0].name)}-merged.pdf`, count: merged.getPageCount() });
    } catch (e) { console.warn(e); setErr(`${name ? `${name}: ` : ''}${pdfTrouble(e, t, t('pdf.mergeFailed'))}`); } finally { setBusy(''); }
  };
  const move = (i: number, by: number) => { const n = [...files]; [n[i], n[i + by]] = [n[i + by], n[i]]; setFiles(n); }, sorted = [...files].sort((a, b) => a.name.localeCompare(b.name, intlLocale, { numeric: true })), neat = sorted.every((f, i) => f === files[i]);
  return (
    <div className="field" style={{ gap: 12 }}>
      <DropZone accept="application/pdf,.pdf,image/*" multiple label={t('pdf.dropMerge')} />
      {files.length > 0 && <div className="field" style={{ gap: 6 }}>{files.map((f, i) => <Item key={`${f.name}-${f.lastModified}-${files.slice(0, i).filter((x) => x.name === f.name).length}`} file={f} at={i} last={i === files.length - 1} pages={pages.get(f) ?? ''} onPages={(s) => setPages(new Map(pages).set(f, s))} onMove={(by) => move(i, by)} />)}</div>}
      {turns && files.length > 1 && <label className="row quick-tick"><input type="checkbox" checked={back} onChange={(e) => setBack(e.target.checked)} /><span>{t('pdf.reverseSecond')}</span></label>}
      {err && <div className="notice warn" role="alert">{err}</div>}
      <div className="row">
        <button type="button" className="btn" disabled={files.length < 2 || !!busy} onClick={() => void run()}>{busy ? `${t('pdf.merging')} ${busy.trim()}` : t('pdf.mergeN', { count: files.length })}</button>
        {files.length > 2 && !neat && <button type="button" className="btn-ghost" onClick={() => setFiles(sorted)}><IconSortAZ size={18} /> {t('q.pg.byName')}</button>}
        {out && <button type="button" className="dl-link" onClick={() => triggerDownload(out.blob, out.name)}><Download size={16} /> {t('common.download', { name: out.name })} · {t('pdf.pageCount', { count: out.count })} · {formatBytes(out.blob.size)}</button>}
      </div>
    </div>
  );
};
