import React, { useContext, useMemo, useState } from 'react';
import { PDFDocument } from 'pdf-lib';
import { DropZone } from '../../../components/DropZone';
import { IntakeContext } from '../../../components/intake';
import { useI18n, type MessageKey } from '../../../i18n';
import { docBook } from '../../../studio/book';
import { baseName } from '../../../utils/format';
import { setHome } from '../../media/links';
import { FileOrder } from '../../parts/FileOrder';
import { useFiles } from '../../parts/files';
import { Select } from '../../parts/Select';
import { lift } from '../../pdf/lift';
import { Go, Stopped, useMany, type Out } from '../../pdf/many';
import { sheets } from '../../pdf/pages';
import { isBook, made, readDoc } from './paper';

export const ON_A_PAGE = [1, 2, 4, 6];
/** Several slides on each page, with a line around each. */
export async function together(pdf: Blob, each: number): Promise<Blob> { if (each < 2) return pdf; const d = await sheets(await PDFDocument.load(await pdf.arrayBuffer()), { each, paper: 'A4', gap: 6, lines: true, booklet: false }); return new Blob([(await d.save()) as BlobPart], { type: 'application/pdf' }); }
export const Slides: React.FC<{ each: number; onEach: (n: number) => void }> = ({ each, onEach }) => { const { t } = useI18n(); return <div className="field"><span className="field-label">{t('q.off.slides')}</span><Select label={t('q.off.slides')} value={each} onChange={onEach}>{ON_A_PAGE.map((n) => <option key={n} value={n}>{n}</option>)}</Select></div>; };

/** Word, PowerPoint or Excel files made into a PDF each, or all into one. */
export const ManyToPdf: React.FC<{ files: File[]; opens: string; drop: string }> = ({ files, opens, drop }) => {
  const { t } = useI18n(), intake = useContext(IntakeContext), [list, setList] = useFiles(files), [one, setOne] = useState(false), [each, setEach] = useState(1), [sideways, setSideways] = useState(false), state = useMemo(() => ({}), [list.map((f) => `${f.name}${f.size}${f.lastModified}`).join('|'), one, each, sideways]), many = useMany(list, state), slides = drop === 'slides', book = drop === 'excel';
  const run = () => {
    let all: PDFDocument | null = null, gone = false; const names: string[] = [];
    return many.run(async (f, tell, i): Promise<Out[]> => {
      const last = i === list.length - 1, finish = async (): Promise<Out[]> => { if (!last || !all) return []; await tell(); return [{ name: `${baseName(names[0])}-merged.pdf`, blob: new Blob([(await all.save()) as BlobPart], { type: 'application/pdf' }) }]; };
      try {
        let locked = false; if (!f.size) throw new Error(t('sm.empty')); const { doc } = await readDoc(f, async () => { locked = true; return null; }).catch((e) => { throw locked ? new Error(t('q.off.locked')) : e; }), off = setHome(() => docBook(doc, 0)); let pdf: Blob;
        try { pdf = (await made(doc, { to: 'pdf', scale: 2, quality: 0.9, sideways: sideways && isBook(doc) }, (n, of) => { void tell(of > 1 ? `${Math.round((n / of) * 100)}%` : '').catch(() => { gone = true; }); return gone; })).blob; } finally { off(); } await tell(); pdf = await together(pdf, slides ? each : 1);
        if (!one) return [{ name: `${baseName(f.name)}.pdf`, blob: pdf }];
        all ??= await PDFDocument.create(); const src = await PDFDocument.load(await pdf.arrayBuffer()); lift(all, src, src.getPageIndices()).forEach((p) => all!.addPage(p)); names.push(f.name); return finish();
      } catch (e) { if (gone || e instanceof Stopped) throw new Stopped(); const said = (e as Error)?.message; return [{ name: f.name, wrong: said === 'empty' ? t('sm.empty') : said || t('img.conversionFailed') }, ...(await finish())]; }
    });
  };
  return (
    <div className="field pap" style={{ gap: 12 }}>
      <IntakeContext value={intake && one ? { ...intake, note: t('shell.uses.toPdf', { files: t('q.off.files', { count: list.length }) }) } : intake}><DropZone accept={opens} multiple label={t(`sm.drop-${drop}` as MessageKey)} /></IntakeContext>
      <FileOrder files={list} onOrder={setList} />
      {(slides || book) && <div className="grid-3">{slides ? <Slides each={each} onEach={setEach} /> : <div className="field"><span className="field-label">{t('sm.paper')}</span><Select label={t('sm.paper')} value={sideways ? 1 : 0} onChange={(v) => setSideways(!!v)}><option value={0}>{t('sm.upright')}</option><option value={1}>{t('sm.sideways')}</option></Select></div>}</div>}
      <label className="row quick-tick"><input type="checkbox" checked={one} onChange={(e) => setOne(e.target.checked)} /><span>{t('q.off.one')}</span></label>
      <Go many={many} onGo={() => void run()} label={t('sm.export', { format: 'PDF' })} zip="pdf" />
    </div>
  );
};
