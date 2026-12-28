import React, { useEffect, useMemo, useRef, useState } from 'react';
import { PDFDocument } from 'pdf-lib';
import { DropZone } from '../../components/DropZone';
import type { ToolContextProps } from '../../types/tool';
import { useI18n, type MessageKey } from '../../i18n';
import { baseName, parsePageRanges, pdfToBlob } from '../../utils/format';
import { canvasToBlob, decodeImageToCanvas } from '../../utils/imageCodecs';
import { openPdfJsDocument } from '../../utils/pdfCore';
import { useResult } from '../parts/files';
import { Color } from '../parts/Color';
import { More, Num, numberIn } from '../parts/quick';
import { Select } from '../parts/Select';
import { paintPage, soon } from './Grid';
import { lift } from './lift';
import { Go, useMany } from './many';
import { labelOf, stamp, type Count, type Place, type Stamp } from './stamp';

const PLACES: Place[] = ['b', 'br', 'bl', 't', 'tr', 'tl'], COUNTS: Count[] = ['1', 'i', 'I', 'a', 'A'];

/** Page numbers, Bates numbers or a watermark on one or several PDFs, with the first page to look at. */
export const PdfStampTool: React.FC<ToolContextProps> = ({ attachedFiles, preset }) => {
  const { t } = useI18n(), kind = (preset?.kind as Stamp['is']) || 'numbers', file = attachedFiles[0] ?? null;
  const texts = useMemo(() => ({ plain: '{n}', of: '{n} / {total}', page: t('q.st.page', { n: '{n}' }), pageOf: t('q.st.pageOf', { n: '{n}', total: '{total}' }) }), [t]);
  const [look, setLook] = useState<keyof typeof texts | 'own'>('plain'), [own, setOwn] = useState('– {n} –'), [place, setPlace] = useState<Place>(kind === 'bates' ? 'br' : 'b'), [first, setFirst] = useState('1'), [cover, setCover] = useState(false), [as, setAs] = useState<Count>('1'), [mirror, setMirror] = useState(false), [small, setSmall] = useState(kind === 'bates' ? 10 : 11);
  const [before, setBefore] = useState('EX-'), [after, setAfter] = useState(''), [digits, setDigits] = useState('5');
  const [words, setWords] = useState('CONFIDENTIAL'), [logo, setLogo] = useState<{ name: string; bytes: Uint8Array } | null>(null), [withLogo, setWithLogo] = useState(false), [colour, setColour] = useState('#808080'), [strength, setStrength] = useState(30), [angle, setAngle] = useState(35), [size, setSize] = useState(70), [all, setAll] = useState(false), [range, setRange] = useState(''), chooser = useRef<HTMLInputElement>(null), [bad, setBad] = useState('');
  const n = numberIn(first), begin = first.trim() && Number.isFinite(n) ? Math.max(0, Math.round(n)) : 1;
  const make = (total: number): Stamp => (kind === 'numbers' ? { is: 'numbers', text: look === 'own' ? own : texts[look], place, first: begin, skip: cover ? 1 : 0, as, size: small, mirror } : kind === 'bates' ? { is: 'bates', before, after, first: begin, digits: Math.min(12, Math.max(1, Math.round(numberIn(digits)) || 1)), place, size: small } : { is: 'watermark', text: words, logo: withLogo ? logo?.bytes ?? null : null, colour, strength, angle, size, all, pages: range.trim() ? parsePageRanges(range, total) : null });
  const state = useMemo(() => ({}), [attachedFiles, look, own, place, first, cover, as, mirror, small, before, after, digits, words, logo, withLogo, colour, strength, angle, size, all, range]), many = useMany(attachedFiles, state), empty = kind === 'watermark' && (withLogo ? !logo : !words.trim());

  // The page as it will be, drawn again shortly after something is changed.
  const shot = useRef<HTMLCanvasElement>(null), [src, setSrc] = useResult<{ one: PDFDocument; total: number } | null>(file, null), [seen, setSeen] = useResult(file, false);
  useEffect(() => { if (!file) return; let off = false; void (async () => { try { const d = await PDFDocument.load(await file.arrayBuffer()), one = await PDFDocument.create(), total = d.getPageCount(), at = Math.min(total, 2); lift(one, d, Array.from({ length: at }, (_, i) => i)).forEach((p) => one.addPage(p)); if (!off) setSrc({ one: await PDFDocument.load(await one.save()), total }); } catch (e) { console.warn(e); /* pressing the button says what is wrong */ } })(); return () => { off = true; }; }, [file]);
  useEffect(() => {
    if (!src) return; let off = false; const wait = setTimeout(() => void soon(async () => {
      if (off) return; const d = await PDFDocument.create(), at = kind === 'numbers' && cover && src.total > 1 ? 1 : 0, s = make(src.total); (await d.copyPages(src.one, src.one.getPageIndices())).forEach((p) => d.addPage(p));
      // The two pages stand for all of them, so the label is written out here with the true total.
      if (s.is === 'numbers') { const text = labelOf(s, at, src.total); d.getPageCount() > 1 && d.removePage(at ? 0 : 1); await stamp(d, { ...s, text, skip: 0, mirror: false }); } else { if (d.getPageCount() > 1) d.removePage(1); await stamp(d, s.is === 'watermark' ? { ...s, pages: null } : s); }
      const v = await openPdfJsDocument(await d.save()); if (!off && shot.current) { await paintPage(v, 1, shot.current, 640, 800); setSeen(true); } void v.loadingTask.destroy();
    }), 160); return () => { off = true; clearTimeout(wait); };
  }, [src, state]);

  const run = () => { let had = 0; return many.run(async (f, tell) => { const d = await PDFDocument.load(await f.arrayBuffer()), total = d.getPageCount(), s = make(total); if (s.is === 'watermark' && s.pages && !s.pages.length) throw new Error(t('pdf.noSuchPages', { total })); await tell(); await stamp(d, s, had); had += total; return { name: `${baseName(f.name)}-${kind}.pdf`, blob: await pdfToBlob(d) }; }); };
  const open = async (f?: File) => { if (!f) return; setBad(''); try { const c = await decodeImageToCanvas(f), k = Math.min(1, 1600 / Math.max(c.width, c.height)), o = document.createElement('canvas'); o.width = Math.max(1, Math.round(c.width * k)); o.height = Math.max(1, Math.round(c.height * k)); o.getContext('2d')!.drawImage(c, 0, 0, o.width, o.height); setLogo({ name: f.name, bytes: new Uint8Array(await (await canvasToBlob(o, 'image/png')).arrayBuffer()) }); } catch (e) { console.warn(e); setBad(t('daw.unreadable', { name: f.name })); } };
  const Range = (label: string, value: number, set: (v: number) => void, min: number, max: number, step = 1) => <label className="field"><span className="field-label">{label}</span><input type="range" min={min} max={max} step={step} value={value} onChange={(e) => set(Number(e.target.value))} /></label>;
  const where = <div className="field"><span className="field-label">{t('q.pic.where')}</span><Select label={t('q.pic.where')} value={place} onChange={setPlace}>{PLACES.map((p) => <option key={p} value={p}>{t(`q.pic.p.${p}` as MessageKey)}</option>)}</Select></div>;
  return (
    <div className="field" style={{ gap: 12 }}>
      <DropZone accept="application/pdf,.pdf" multiple label={t('pdf.dropOne')} />
      {src && <div className="pg-shot"><canvas ref={shot} role="img" aria-label={t('common.preview')} hidden={!seen} /></div>}
      {kind === 'numbers' && <>
        <div className="grid-3"><div className="field"><span className="field-label">{t('q.st.look')}</span><Select label={t('q.st.look')} value={look} onChange={setLook}><option value="plain">1</option><option value="of">1 / 12</option><option value="page">{t('q.st.page', { n: 1 })}</option><option value="pageOf">{t('q.st.pageOf', { n: 1, total: 12 })}</option><option value="own">{t('q.st.own')}</option></Select></div>{where}<label className="row quick-tick"><input type="checkbox" checked={cover} onChange={(e) => setCover(e.target.checked)} /><span>{t('q.st.cover')}</span></label></div>
        {look === 'own' && <label className="field"><span className="field-label">{t('q.st.ownHow')}</span><input className="input" value={own} onChange={(e) => setOwn(e.target.value)} /></label>}
        <More><div className="grid-3"><Num label={t('q.st.first')} value={first} onChange={setFirst} decimal={false} /><div className="field"><span className="field-label">{t('q.st.as')}</span><Select label={t('q.st.as')} value={as} onChange={setAs}>{COUNTS.map((c) => <option key={c} value={c}>{{ 1: '1, 2, 3', i: 'i, ii, iii', I: 'I, II, III', a: 'a, b, c', A: 'A, B, C' }[c]}</option>)}</Select></div>{Range(`${t('q.pic.size')} (${small})`, small, setSmall, 6, 36)}</div><label className="row quick-tick"><input type="checkbox" checked={mirror} disabled={place === 'b' || place === 't'} onChange={(e) => setMirror(e.target.checked)} /><span>{t('q.st.mirror')}</span></label></More>
      </>}
      {kind === 'bates' && <>
        <div className="grid-3"><label className="field"><span className="field-label">{t('q.st.before')}</span><input className="input" value={before} onChange={(e) => setBefore(e.target.value)} /></label><Num label={t('q.st.first')} value={first} onChange={setFirst} decimal={false} />{where}</div>
        {attachedFiles.length > 1 && <p className="quick-note">{t('q.st.onward')}</p>}
        <More><div className="grid-3"><Num label={t('q.st.digits')} value={digits} onChange={setDigits} decimal={false} /><label className="field"><span className="field-label">{t('q.st.after')}</span><input className="input" value={after} onChange={(e) => setAfter(e.target.value)} /></label>{Range(`${t('q.pic.size')} (${small})`, small, setSmall, 6, 36)}</div></More>
      </>}
      {kind === 'watermark' && <>
        <div className="grid-2"><div className="field"><span className="field-label">{t('q.pic.markWith')}</span><Select label={t('q.pic.markWith')} value={withLogo ? 1 : 0} onChange={(v) => setWithLogo(!!v)}><option value={0}>{t('q.pic.withText')}</option><option value={1}>{t('q.pic.withLogo')}</option></Select></div>
          {withLogo ? <div className="field"><span className="field-label">{t('q.pic.withLogo')}</span><button type="button" className="btn-ghost pic-open" onClick={() => chooser.current?.click()}>{logo?.name ?? t('q.pic.openLogo')}</button><input ref={chooser} type="file" accept="image/*,.heic,.svg" className="hide" onChange={(e) => { void open(e.target.files?.[0]); e.target.value = ''; }} /></div> : <label className="field"><span className="field-label">{t('q.pic.mark')}</span><input className="input" value={words} onChange={(e) => setWords(e.target.value)} /></label>}</div>
        {bad && <div className="notice warn" role="alert">{bad}</div>}
        <div className="grid-2">{Range(`${t('q.pic.size')} (${size}%)`, size, setSize, 10, 100, 5)}{Range(`${t('q.pic.strength')} (${strength}%)`, strength, setStrength, 5, 100, 5)}</div>
        <More><div className="grid-3">{!withLogo && <Color label={t('q.pic.colour')} value={colour} onChange={setColour} />}{Range(`${t('q.pic.turn')} (${angle}°)`, angle, setAngle, -90, 90, 5)}<label className="field"><span className="field-label">{t('q.pg.which')}</span><input className="input" placeholder={t('q.pg.allPages')} value={range} onChange={(e) => setRange(e.target.value)} /></label></div><label className="row quick-tick"><input type="checkbox" checked={all} onChange={(e) => setAll(e.target.checked)} /><span>{t('q.st.tile')}</span></label></More>
      </>}
      <Go many={many} onGo={() => void run()} label={t(kind === 'watermark' ? 'q.st.mark' : 'q.st.number', { count: attachedFiles.length })} disabled={!file || empty} zip={kind} />
    </div>
  );
};
