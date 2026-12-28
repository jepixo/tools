import React, { useMemo, useState } from 'react';
import { PDFDocument } from 'pdf-lib';
import { DropZone } from '../../components/DropZone';
import type { ToolContextProps } from '../../types/tool';
import { useI18n } from '../../i18n';
import { baseName, formatBytes, parsePageRanges } from '../../utils/format';
import { useIdentity } from '../parts/identity';
import { Num, numberIn } from '../parts/quick';
import { Select } from '../parts/Select';
import { lift } from './lift';
import { Go, useMany, type Out } from './many';
import { partsUnder } from './pages';

const SPLITS = { every: 'pdf-split-n', ranges: 'pdf-split-ranges', size: 'pdf-split-size' };
/** Cuts a PDF into several: every few pages, at the pages someone names, or so that none is larger than a size. */
export const PdfSplitTool: React.FC<ToolContextProps> = ({ attachedFiles, preset, initialQuery }) => {
  const { t } = useI18n(), asked = /(\d+(?:\.\d+)?)\s*(kb|mb)\b/i.exec(initialQuery ?? ''), [mode, setMode] = useState((preset?.mode as keyof typeof SPLITS) || 'every'); useIdentity(SPLITS, [mode], { mode });
  const [each, setEach] = useState('1'), [ranges, setRanges] = useState('1-2, 3-4'), [size, setSize] = useState(asked?.[1] ?? '10'), [unit, setUnit] = useState<'mb' | 'kb'>(asked && /kb/i.test(asked[2]) ? 'kb' : 'mb');
  const file = attachedFiles.slice(0, 1), state = useMemo(() => ({}), [attachedFiles[0], mode, each, ranges, size, unit]), many = useMany(file, state), most = Math.max(1, (numberIn(size) || 0) * (unit === 'mb' ? 1024 * 1024 : 1024));
  const run = () => many.run(async (f, tell) => {
    const src = await PDFDocument.load(await f.arrayBuffer()), total = src.getPageCount(), stem = baseName(f.name), out: Out[] = [];
    const part = async (pages: number[]) => { const d = await PDFDocument.create(); lift(d, src, pages).forEach((p) => d.addPage(p)); return d.save(); }, put = (bytes: Uint8Array, note?: string) => out.push({ name: `${stem}-part-${out.length + 1}.pdf`, blob: new Blob([bytes as BlobPart], { type: 'application/pdf' }), note });
    if (mode === 'every') { const n = Math.max(1, Math.floor(numberIn(each)) || 1); for (let i = 0; i < total; i += n) { await tell(`${i + 1} / ${total}`); put(await part(Array.from({ length: Math.min(n, total - i) }, (_, k) => i + k))); } }
    // Each part becomes a file. With no semicolon, the commas are what separates them.
    else if (mode === 'ranges') { for (const g of ranges.split(ranges.includes(';') ? ';' : ',').map((s) => s.trim()).filter(Boolean)) { const l = parsePageRanges(g, total); if (l.length) put(await part(l)); } if (!out.length) throw new Error(t('pdf.noSuchPages', { total })); }
    else for (const p of await partsUnder(total, most, async (from, n) => { await tell(`${from + 1} / ${total}`); return part(Array.from({ length: n }, (_, k) => from + k)); })) put(p.made, p.over ? t('q.pg.tooLarge', { page: p.from + 1, size: formatBytes(p.made.length) }) : undefined);
    return out;
  });
  const parts = many.made.filter((m) => m.blob);
  return (
    <div className="field" style={{ gap: 12 }}>
      <DropZone accept="application/pdf,.pdf" label={t('pdf.dropOne')} />
      <div className="grid-3">
        <div className="field"><span className="field-label">{t('pdf.splitMode')}</span><Select label={t('pdf.splitMode')} value={mode} onChange={setMode}><option value="every">{t('pdf.everyN')}</option><option value="ranges">{t('pdf.byRanges')}</option><option value="size">{t('pdf.bySize')}</option></Select></div>
        {mode === 'every' && <Num label={t('pdf.pagesPerFile')} value={each} onChange={setEach} decimal={false} />}
        {mode === 'ranges' && <label className="field"><span className="field-label">{t('pdf.rangesLabel')}</span><input className="input" value={ranges} onChange={(e) => setRanges(e.target.value)} /></label>}
        {mode === 'size' && <><Num label={t('q.pg.most')} value={size} onChange={setSize} /><div className="field"><span className="field-label">{t('q.pic.unit')}</span><Select label={t('q.pic.unit')} value={unit} onChange={setUnit}><option value="mb">MB</option><option value="kb">KB</option></Select></div></>}
      </div>
      {parts.length > 0 && <p className="quick-note" role="status">{t('q.pg.parts', { count: parts.length })}</p>}
      <Go many={many} onGo={() => void run()} label={t('pdf.split')} disabled={!file.length || (mode === 'size' && !(numberIn(size) > 0))} zip={file[0] && `${baseName(file[0].name)}-split`} />
    </div>
  );
};
