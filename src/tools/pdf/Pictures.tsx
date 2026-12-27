import React, { useMemo, useState } from 'react';
import { PDFDocument } from 'pdf-lib';
import { Download } from 'lucide-react';
import { DropZone } from '../../components/DropZone';
import type { ToolContextProps } from '../../types/tool';
import { useI18n } from '../../i18n';
import { baseName, formatBytes, pdfToBlob, triggerDownload } from '../../utils/format';
import { classifyFile } from '../../utils/matcher';
import { FileOrder } from '../parts/FileOrder';
import { pictureIn } from '../parts/asPdf';
import { useFiles, useResult } from '../parts/files';
import { pdfTrouble } from '../parts/pdfPages';
import { More } from '../parts/quick';
import { Select } from '../parts/Select';
import { laid, MM, PAPERS } from './pages';

const MARGINS = { none: 0, small: 8, large: 20 }, FINE = { best: [Infinity, 0.92], good: [2400, 0.85], small: [1500, 0.72] } as const;
/** Photos on pages: one or several on each, or each page as large as its photo. */
export const ImagesToPdfTool: React.FC<ToolContextProps> = ({ attachedFiles }) => {
  const { t } = useI18n(), [files, setFiles] = useFiles(attachedFiles), [paper, setPaper] = useState<'A4' | 'Letter' | 'fit'>('A4'), [way, setWay] = useState<'auto' | 'up' | 'side'>('auto'), [margin, setMargin] = useState<keyof typeof MARGINS>('small'), [each, setEach] = useState(1), [fine, setFine] = useState<keyof typeof FINE>('best');
  const state = useMemo(() => ({}), [files, paper, way, margin, each, fine]), [out, setOut] = useResult<{ blob: Blob; name: string; pages: number } | null>(state, null), [err, setErr] = useResult(state, ''), [busy, setBusy] = useState('');
  const run = async () => {
    setBusy(' '); setOut(null); setErr(''); let name = '';
    try {
      const pdf = await PDFDocument.create(), [most, quality] = FINE[fine]; let sheet: ReturnType<typeof pdf.addPage> | null = null, l = { cols: 1, rows: 1, w: 0, h: 0 }, at = 0;
      for (const [i, f] of files.entries()) {
        name = f.name; setBusy(`${i + 1} / ${files.length}`); await new Promise((ok) => setTimeout(ok));
        if (classifyFile(f) === 'pdf') { const src = await PDFDocument.load(await f.arrayBuffer()); (await pdf.copyPages(src, src.getPageIndices())).forEach((p) => pdf.addPage(p)); sheet = null; at = 0; continue; }
        const img = await pictureIn(pdf, f, most, quality); if (paper === 'fit') { const k = Math.min(1, 14400 / Math.max(img.width, img.height)); pdf.addPage([img.width * k, img.height * k]).drawImage(img, { x: 0, y: 0, width: img.width * k, height: img.height * k }); continue; }
        const size = PAPERS[paper], gap = MARGINS[margin] * MM;
        if (!sheet || at >= each) { l = laid(each, { w: img.width, h: img.height }, way === 'side' ? [size[1], size[0]] : size, gap, way !== 'auto'); sheet = pdf.addPage([l.w, l.h]); at = 0; }
        const cw = (l.w - gap * (l.cols + 1)) / l.cols, ch = (l.h - gap * (l.rows + 1)) / l.rows, k = Math.min(cw / img.width, ch / img.height), w = img.width * k, h = img.height * k, x = gap + (at % l.cols) * (cw + gap), y = l.h - (Math.floor(at / l.cols) + 1) * (ch + gap); sheet.drawImage(img, { x: x + (cw - w) / 2, y: y + (ch - h) / 2, width: w, height: h }); at++;
      }
      setOut({ blob: await pdfToBlob(pdf), name: `${baseName(files[0].name)}-images.pdf`, pages: pdf.getPageCount() });
    } catch (e) { console.warn(e); setErr(`${name}: ${pdfTrouble(e, t, t('pdf.mergeFailed'))}`); } finally { setBusy(''); }
  };
  return (
    <div className="field" style={{ gap: 12 }}>
      <DropZone accept="image/*,.heic,.heif,.tiff,.bmp,.webp,application/pdf,.pdf" multiple label={t('pdf.dropImages')} />
      <FileOrder files={files} onOrder={setFiles} />
      <div className="grid-3">
        <div className="field"><span className="field-label">{t('pdf.paperSize')}</span><Select label={t('pdf.paperSize')} value={paper} onChange={setPaper}><option value="A4">A4</option><option value="Letter">US Letter</option><option value="fit">{t('pdf.matchSize')}</option></Select></div>
        {paper !== 'fit' && <div className="field"><span className="field-label">{t('q.im.each')}</span><Select label={t('q.im.each')} value={each} onChange={setEach}>{[1, 2, 4, 6, 9].map((n) => <option key={n} value={n}>{n}</option>)}</Select></div>}
        {paper !== 'fit' && <div className="field"><span className="field-label">{t('q.im.margin')}</span><Select label={t('q.im.margin')} value={margin} onChange={setMargin}><option value="none">{t('q.im.none')}</option><option value="small">{t('q.im.small')}</option><option value="large">{t('q.im.large')}</option></Select></div>}
      </div>
      <More><div className="grid-2">
        {paper !== 'fit' && <div className="field"><span className="field-label">{t('q.im.way')}</span><Select label={t('q.im.way')} value={way} onChange={setWay}><option value="auto">{t('q.im.auto')}</option><option value="up">{t('sm.upright')}</option><option value="side">{t('sm.sideways')}</option></Select></div>}
        <div className="field"><span className="field-label">{t('q.im.fine')}</span><Select label={t('q.im.fine')} value={fine} onChange={setFine}><option value="best">{t('q.im.best')}</option><option value="good">{t('q.im.good')}</option><option value="small">{t('q.im.tiny')}</option></Select></div>
      </div></More>
      {err && <div className="notice warn" role="alert">{err}</div>}
      <div className="row">
        <button type="button" className="btn" disabled={!files.length || !!busy} onClick={() => void run()}>{busy ? `${t('pdf.building')} ${busy.trim()}` : t('pdf.createN', { count: files.length })}</button>
        {out && <button type="button" className="dl-link" onClick={() => triggerDownload(out.blob, out.name)}><Download size={16} /> {t('common.download', { name: out.name })} · {t('pdf.pageCount', { count: out.pages })} · {formatBytes(out.blob.size)}</button>}
      </div>
    </div>
  );
};
