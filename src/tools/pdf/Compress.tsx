import React, { useEffect, useRef, useState } from 'react';
import { Download } from 'lucide-react';
import { PDFDocument } from 'pdf-lib';
import { DropZone } from '../../components/DropZone';
import type { ToolContextProps } from '../../types/tool';
import { useI18n } from '../../i18n';
import { baseName, formatBytes, triggerDownload } from '../../utils/format';
import { canvasToBlob } from '../../utils/imageCodecs';
import { openPdfJsDocument, renderPdfPageToCanvas } from '../../utils/pdfCore';
import { useResult } from '../parts/files';
import { pdfTrouble } from '../parts/pdfPages';
import { numberIn } from '../parts/quick';
import { Select } from '../parts/Select';
import { LADDER, LEVELS, PAGES, shrink, within, type Squeeze } from './shrink';

type Level = keyof typeof LEVELS | 'under';
interface Made { name: string; before: number; blob?: Blob; /** The pages became pictures. */ flat?: boolean; /** It could not be brought under the size asked for. */ over?: boolean; wrong?: string }
class Stopped extends Error {}

/** Every page as one picture: smaller for scans, but the text in it can no longer be picked. */
async function flattened(file: File, by: Squeeze, step: () => Promise<void>): Promise<Uint8Array> {
  const from = await openPdfJsDocument(file), out = await PDFDocument.create();
  try { for (let i = 1; i <= from.numPages; i++) { await step(); const page = await from.getPage(i), { width, height } = page.getViewport({ scale: 1 }), c = await renderPdfPageToCanvas(from, i, by.dpi / 72), img = await out.embedJpg(await (await canvasToBlob(c, 'image/jpeg', by.quality)).arrayBuffer()); c.width = 0; out.addPage([width, height]).drawImage(img, { x: 0, y: 0, width, height }); page.cleanup(); } } finally { void from.loadingTask.destroy(); }
  return out.save();
}

export const PdfCompressTool: React.FC<ToolContextProps> = ({ attachedFiles, initialQuery }) => {
  const { t } = useI18n(), asked = /(\d+(?:\.\d+)?)\s*(kb|mb)\b/i.exec(initialQuery ?? ''), [level, setLevel] = useState<Level>(asked ? 'under' : 'balanced'), [kb, setKb] = useState(asked ? String(Number(asked[1]) * (/mb/i.test(asked[2]) ? 1024 : 1)) : '200');
  const [made, setMade] = useResult<Made[]>(attachedFiles, []), [busy, setBusy] = useState(''), job = useRef(0); useEffect(() => () => { job.current++; }, []);
  const limit = Math.max(1, numberIn(kb) || 0) * 1024;
  const one = async (file: File, look: (part: string) => Promise<void>): Promise<Made> => {
    const base = { name: `${baseName(file.name)}-compressed.pdf`, before: file.size };
    try {
      const bytes = new Uint8Array(await file.arrayBuffer()), pdf = (b: Uint8Array) => new Blob([b as BlobPart], { type: 'application/pdf' }), say = (d: number, of: number) => look(of ? ` ${Math.round((d / of) * 100)}%` : '');
      if (level !== 'under') { const b = await shrink(bytes, LADDER[LEVELS[level]], { step: say }); return { ...base, blob: b.length < file.size ? pdf(b) : file }; }
      if (file.size <= limit) return { ...base, blob: file };
      const kept = await within(LADDER.length, limit, (n) => shrink(bytes, LADDER[n], { step: say })); if (kept.fits) return { ...base, blob: pdf(kept.made) };
      const flat = await within(PAGES.length, limit, (n) => flattened(file, PAGES[n], () => look(''))), better = flat.made.length < kept.made.length;
      // Losing the text is only worth it where that reaches the size.
      return flat.fits ? { ...base, blob: pdf(flat.made), flat: true } : { ...base, blob: better && kept.made.length > limit * 2 ? pdf(flat.made) : pdf(kept.made), flat: better && kept.made.length > limit * 2, over: true };
    } catch (e: any) { if (e instanceof Stopped) throw e; console.warn(e); return { ...base, wrong: pdfTrouble(e, t, t('pdf.opFailed')) }; }
  };
  const run = async () => {
    const id = ++job.current, all: Made[] = []; setMade([]);
    try { for (const [i, f] of attachedFiles.entries()) { const look = async (part: string) => { if (id !== job.current) throw new Stopped(); setBusy(`${attachedFiles.length > 1 ? `${i + 1} / ${attachedFiles.length}: ` : ''}${f.name}${part}`); await new Promise((ok) => setTimeout(ok)); }; await look(''); all.push(await one(f, look)); if (id !== job.current) return; setMade([...all]); } }
    catch (e) { if (!(e instanceof Stopped)) throw e; } finally { if (id === job.current) setBusy(''); }
  };
  const good = made.filter((m) => m.blob), zip = async () => { const { default: JSZip } = await import('jszip'), z = new JSZip(), had = new Set<string>(); for (const m of good) { let n = m.name; for (let k = 2; had.has(n); k++) n = m.name.replace(/\.pdf$/, ` ${k}.pdf`); had.add(n); z.file(n, m.blob!); } triggerDownload(await z.generateAsync({ type: 'blob' }), 'compressed.zip'); };
  return (
    <div className="field" style={{ gap: 12 }}>
      <DropZone accept="application/pdf,.pdf" multiple label={t('pdf.dropCompress')} />
      <div className="grid-2">
        <label className="field"><span className="field-label">{t('q.comp.how')}</span><Select label={t('q.comp.how')} value={level} onChange={(v) => { setLevel(v); setMade([]); }}><option value="light">{t('q.comp.light')}</option><option value="balanced">{t('q.comp.balanced')}</option><option value="small">{t('q.comp.small')}</option><option value="under">{t('q.comp.under')}</option></Select></label>
        {level === 'under' && <label className="field"><span className="field-label">{t('q.comp.kb')}</span><input className="input" inputMode="decimal" value={kb} onChange={(e) => { setKb(e.target.value); setMade([]); }} /></label>}
      </div>
      {made.map((m, i) => { const pct = m.blob ? Math.round((1 - m.blob.size / m.before) * 100) : 0; return (
        <div key={i} className={`notice${m.wrong || m.over ? ' warn' : ''}`} role={m.wrong ? 'alert' : 'status'}>{made.length > 1 && <b>{m.name.replace(/-compressed\.pdf$/, '.pdf')}: </b>}{m.wrong ?? t(pct > 0 ? 'pdf.compressDone' : 'pdf.compressSame', { before: formatBytes(m.before), after: formatBytes(m.blob!.size), pct })}{m.flat && ` ${t('q.comp.flat')}`}{m.over && ` ${t('q.comp.over', { size: formatBytes(limit) })}`}</div>); })}
      {busy && <div className="notice" role="status">{busy}</div>}
      <div className="row">
        <button type="button" className="btn" disabled={!attachedFiles.length || !!busy} onClick={() => void run()}>{t(busy ? 'pdf.compressing' : 'pdf.compress')}</button>
        {busy ? <button type="button" className="btn-ghost" onClick={() => { job.current++; setBusy(''); }}>{t('common.stop')}</button>
          : good.length > 1 ? <button type="button" className="dl-link" onClick={() => void zip()}><Download size={16} /> {t('img.downloadAll', { count: good.length })}</button>
            : good.map((m) => <button key={m.name} type="button" className="dl-link" onClick={() => triggerDownload(m.blob!, m.name)}><Download size={16} /> {t('common.download', { name: m.name })} · {formatBytes(m.blob!.size)}</button>)}
      </div>
    </div>
  );
};
