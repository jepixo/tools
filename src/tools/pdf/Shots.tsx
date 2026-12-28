import React, { useMemo, useState } from 'react';
import { DropZone } from '../../components/DropZone';
import type { ToolContextProps } from '../../types/tool';
import { useI18n } from '../../i18n';
import { baseName, parsePageRanges } from '../../utils/format';
import { canvasToBlob } from '../../utils/imageCodecs';
import { openPdfJsDocument, renderPdfPageToCanvas } from '../../utils/pdfCore';
import { More } from '../parts/quick';
import { MultiSelect, Select } from '../parts/Select';
import { Go, useMany, type Out } from './many';

type Shots = 'png' | 'jpeg' | 'webp';
/** Browsers draw no picture larger than this. */
const SIDE = 16_000, AREA = 180_000_000;
/** Pages of PDFs as pictures: a file for each, or all in one long one. */
export const PdfToImagesTool: React.FC<ToolContextProps> = ({ attachedFiles, initialQuery }) => {
  const { t } = useI18n(), [fmts, setFmts] = useState<Shots[]>([/jpe?g|photo|foto/i.test(initialQuery ?? '') ? 'jpeg' : 'png']), [dpi, setDpi] = useState(150), [range, setRange] = useState(''), [long, setLong] = useState(false);
  const state = useMemo(() => ({}), [attachedFiles, fmts, dpi, range, long]), many = useMany(attachedFiles, state);
  const run = () => many.run(async (f, tell) => {
    const doc = await openPdfJsDocument(f), stem = baseName(f.name), out: Out[] = [];
    try {
      const pages = parsePageRanges(range, doc.numPages); if (!pages.length) throw new Error(t('pdf.noSuchPages', { total: doc.numPages })); const sizes = await Promise.all(pages.map(async (p) => (await doc.getPage(p + 1)).getViewport({ scale: 1 })));
      const save = async (c: HTMLCanvasElement, name: string, note?: string) => { for (const fmt of fmts) out.push({ name: `${name}.${fmt === 'jpeg' ? 'jpg' : fmt}`, blob: await canvasToBlob(c, `image/${fmt}`, 0.92), note }); c.width = 0; };
      // A picture too large for the browser is made as large as it can be, and says so.
      const fit = (w: number, h: number) => { const k = dpi / 72, most = Math.min(k, SIDE / w, SIDE / h, Math.sqrt(AREA / (w * h))); return { k: most, note: most < k * 0.99 ? t('q.sh.smaller', { dpi: Math.round(most * 72) }) : undefined }; };
      if (long && pages.length > 1) {
        const w = Math.max(...sizes.map((s) => s.width)), high = sizes.map((s) => (s.height * w) / s.width), { k, note } = fit(w, high.reduce((a, b) => a + b, 0)), c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(high.reduce((a, b) => a + b, 0) * k); const g = c.getContext('2d')!; let y = 0;
        for (const [i, p] of pages.entries()) { await tell(t('q.pageOf', { page: i + 1, total: pages.length })); const s = await renderPdfPageToCanvas(doc, p + 1, (w / sizes[i].width) * k); g.drawImage(s, 0, Math.round(y * k), c.width, Math.round(high[i] * k)); s.width = 0; y += high[i]; } await save(c, stem, note);
      } else for (const [i, p] of pages.entries()) { await tell(t('q.pageOf', { page: i + 1, total: pages.length })); const { k, note } = fit(sizes[i].width, sizes[i].height); await save(await renderPdfPageToCanvas(doc, p + 1, k), doc.numPages > 1 ? `${stem}-p${String(p + 1).padStart(Math.max(2, String(doc.numPages).length), '0')}` : stem, note); }
    } finally { void doc.loadingTask.destroy(); } return out;
  });
  const n = many.made.filter((m) => m.blob).length;
  return (
    <div className="field" style={{ gap: 12 }}>
      <DropZone accept="application/pdf,.pdf" multiple label={t('pdf.dropRender')} />
      <div className="grid-3">
        <div className="field"><span className="field-label">{t('pdf.imageFormat')}</span><MultiSelect<Shots> label={t('pdf.imageFormat')} value={fmts} onChange={setFmts} choices={[{ value: 'png', label: t('pdf.pngLossless') }, { value: 'jpeg', label: t('pdf.jpegCompact') }, { value: 'webp', label: 'WebP' }]} /></div>
        <div className="field"><span className="field-label">{t('q.sh.sharp')}</span><Select label={t('q.sh.sharp')} value={dpi} onChange={setDpi}><option value={72}>{t('q.sh.screen')} (72 DPI)</option><option value={150}>{t('q.sh.good')} (150 DPI)</option><option value={300}>{t('q.sh.print')} (300 DPI)</option><option value={600}>{t('q.sh.finest')} (600 DPI)</option></Select></div>
        <label className="field"><span className="field-label">{t('q.pg.which')}</span><input className="input" placeholder={t('q.pg.allPages')} value={range} onChange={(e) => setRange(e.target.value)} /></label>
      </div>
      <More><label className="row quick-tick"><input type="checkbox" checked={long} onChange={(e) => setLong(e.target.checked)} /><span>{t('q.sh.long')}</span></label></More>
      {n > 1 && <p className="quick-note" role="status">{t('q.sh.made', { count: n })}</p>}
      <Go many={many} onGo={() => void run()} label={t('q.sh.go')} disabled={!attachedFiles.length || !fmts.length} zip={attachedFiles[0] && `${baseName(attachedFiles[0].name)}-images`} />
    </div>
  );
};
