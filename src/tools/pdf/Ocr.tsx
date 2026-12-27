import React, { useEffect, useMemo, useRef, useState } from 'react';
import ocrWorker from 'tesseract.js/dist/worker.min.js?url';
import ocrCore from 'tesseract.js-core/tesseract-core-lstm.wasm.js?url';
import ocrCoreSimd from 'tesseract.js-core/tesseract-core-simd-lstm.wasm.js?url';
import { PDFDocument } from 'pdf-lib';
import { Download } from 'lucide-react';
import { DropZone } from '../../components/DropZone';
import type { ToolContextProps } from '../../types/tool';
import { useI18n } from '../../i18n';
import { baseName, parsePageRanges, pdfToBlob, triggerDownload } from '../../utils/format';
import { decodeImageToCanvas } from '../../utils/imageCodecs';
import { classifyFile } from '../../utils/matcher';
import { openPdfJsDocument, renderPdfPageToCanvas } from '../../utils/pdfCore';
import { useIdentity } from '../parts/identity';
import { Copy, More } from '../parts/quick';
import { MultiSelect, Select } from '../parts/Select';
import { Go, useMany } from './many';

const OCR = { text: 'ocr-text', 'searchable-pdf': 'ocr-pdf' };
/** A module with one SIMD instruction: the faster engine runs where this is accepted. */
const SIMD = () => WebAssembly.validate(new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0, 1, 5, 1, 96, 0, 1, 123, 3, 2, 1, 0, 10, 10, 1, 8, 0, 65, 0, 253, 15, 253, 98, 11]));
const LANGS = { eng: 'English', hin: 'हिन्दी', mar: 'मराठी', tam: 'தமிழ்', mal: 'മലയാളം', deu: 'Deutsch', spa: 'Español' } as const;
type Lang = keyof typeof LANGS;
const FIRST: Record<string, Lang[]> = { hi: ['hin', 'eng'], mr: ['mar', 'eng'], ta: ['tam', 'eng'], ml: ['mal', 'eng'], de: ['deu'], es: ['spa'] };
const spread = (c: HTMLCanvasElement, k: number) => { const o = document.createElement('canvas'); o.width = Math.round(c.width * k); o.height = Math.round(c.height * k); const g = o.getContext('2d')!; g.imageSmoothingQuality = 'high'; g.drawImage(c, 0, 0, o.width, o.height); c.width = 0; return o; };

/** Reads the words in photos and scans, as text or as a PDF whose words can be picked. */
export const PdfOcrTool: React.FC<ToolContextProps> = ({ attachedFiles, preset }) => {
  const { t, locale } = useI18n(), [langs, setLangs] = useState<Lang[]>(FIRST[locale] ?? ['eng']), [mode, setMode] = useState<'text' | 'searchable-pdf'>((preset?.mode as 'text') || 'text'), [range, setRange] = useState(''); useIdentity(OCR, [mode], { mode });
  const state = useMemo(() => ({}), [attachedFiles, langs, mode, range]), many = useMany(attachedFiles, state), [text, setText] = useState(''), engine = useRef<import('tesseract.js').Worker | null>(null), done = useRef<string[]>([]);
  useEffect(() => { setText(''); }, [attachedFiles]); useEffect(() => () => { void engine.current?.terminate(); }, []);
  const run = async () => {
    setText(''); done.current = []; let say = (_: string) => {};
    try {
      await many.run(async (f, tell) => {
        say = (p) => { void tell(p).catch(() => undefined); };
        if (!engine.current) { await tell(t('pdf.ocrInit')); const { createWorker } = await import('tesseract.js'); let part = 0; engine.current = await createWorker(langs, 1, { workerPath: ocrWorker, corePath: SIMD() ? ocrCoreSimd : ocrCore, langPath: './lib/ocr/lang', logger: (m: { status?: string; progress?: number }) => { const p = Math.floor((m.progress ?? 0) * 10); if (m.status === 'recognizing text' && p !== part) { part = p; say(`${where} · ${p * 10}%`); } } }); }
        let where = ''; const pdf = classifyFile(f) === 'pdf', doc = pdf ? await openPdfJsDocument(f) : null, pages = doc ? parsePageRanges(range, doc.numPages) : [0]; if (!pages.length) throw new Error(t('pdf.noSuchPages', { total: doc!.numPages })); const out = mode === 'text' ? null : await PDFDocument.create(), said: string[] = [];
        try {
          // One page after the other, and each is let go of again, so that a long scan does not fill the memory.
          for (const [i, p] of pages.entries()) {
            where = t('q.pageOf', { page: i + 1, total: pages.length }); await tell(where); let c = doc ? await renderPdfPageToCanvas(doc, p + 1, 2.4) : await decodeImageToCanvas(f); const own = doc ? 1 / 2.4 : 1, long = Math.max(c.width, c.height); let k = 1;
            // Small letters are read better enlarged, and nothing is gained by more than this.
            if (long < 1100) k = Math.min(3, 1600 / long); else if (long > 4200) k = 4200 / long; if (k !== 1) c = spread(c, k); const w = (c.width * own) / k, h = (c.height * own) / k;
            const { data } = await engine.current.recognize(c, mode === 'text' ? { rotateAuto: true } : {}, { text: true, pdf: !!out }); c.width = 0; said.push(data.text.trim());
            // Tesseract lays invisible words of any script over the picture; the page then goes back to its own size.
            if (out && data.pdf) { const [page] = await out.copyPages(await PDFDocument.load(new Uint8Array(data.pdf)), [0]); page.scale(w / page.getWidth(), h / page.getHeight()); out.addPage(page); }
          }
        } finally { void doc?.loadingTask.destroy(); }
        const all = said.filter(Boolean).join('\n\n'); if (all) done.current.push(all); setText(done.current.join('\n\n')); const note = all ? undefined : t('q.oc.none');
        return out ? { name: `${baseName(f.name)}-searchable.pdf`, blob: await pdfToBlob(out), note } : { name: f.name, note };
      }, (e) => (e as Error)?.message || t('pdf.ocrFailed'));
    } finally { void engine.current?.terminate(); engine.current = null; }
  };
  return (
    <div className="field" style={{ gap: 12 }}>
      <DropZone accept="image/*,.heic,.tiff,application/pdf,.pdf" multiple label={t('pdf.dropOcr')} />
      <div className="grid-2">
        <div className="field"><span className="field-label">{t('pdf.ocrLanguage')}</span><MultiSelect<Lang> label={t('pdf.ocrLanguage')} value={langs} onChange={(l) => l.length && setLangs(l)} choices={(Object.keys(LANGS) as Lang[]).map((value) => ({ value, label: LANGS[value] }))} /></div>
        <div className="field"><span className="field-label">{t('pdf.output')}</span><Select label={t('pdf.output')} value={mode} onChange={setMode}><option value="text">{t('pdf.extractText')}</option><option value="searchable-pdf">{t('pdf.searchable')}</option></Select></div>
      </div>
      {attachedFiles.some((f) => classifyFile(f) === 'pdf') && <More><label className="field"><span className="field-label">{t('q.pg.which')}</span><input className="input" placeholder={t('q.pg.allPages')} value={range} onChange={(e) => setRange(e.target.value)} /></label></More>}
      <Go many={many} onGo={() => void run()} label={t('pdf.runOcr')} disabled={!attachedFiles.length} zip="searchable">
        {text && !many.busy && <><Copy text={text} /><button type="button" className="btn-ghost" onClick={() => triggerDownload(new Blob([text], { type: 'text/plain' }), `${baseName(attachedFiles[0]?.name ?? 'text')}.txt`)}><Download size={16} /> {t('q.oc.save')}</button></>}
      </Go>
      {text && <textarea className="textarea grow" rows={10} aria-label={t('q.oc.words')} value={text} onChange={(e) => setText(e.target.value)} />}
    </div>
  );
};
