import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Copy, Download } from 'lucide-react';
import { DropZone } from '../../../components/DropZone';
import { useI18n, type MessageKey } from '../../../i18n';
import type { ToolContextProps } from '../../../types/tool';
import { baseName, formatBytes, triggerDownload } from '../../../utils/format';
import { docBook } from '../../../studio/book';
import { printable } from '../../../studio/boards';
import { setHome } from '../../media/links';
import { Select } from '../../parts/Select';
import { usedOf } from '../../../studio/cells';
import { sheetIn } from '../../../studio/sheet/make';
import { useResult } from '../../parts/files';
import { tabsIn, type Doc } from './from';
import { arranged, headed, orderOf, wordsOf, type Sort } from './arranged';
import { ManyToPdf, Slides, together } from './ManyToPdf';
import { Pages } from './Pages';
import { PICTURES, TO, counted, isBook, made, plainText, readDoc, typedDoc, type To } from './paper';
import { Sheets } from './Sheets';
import { turned } from './turned';
import './paper.css';

/** What a small document tool reads, shows and writes. */
interface Paper { opens: string; /** What it can be saved as, the first one unless told otherwise. */ to: To[]; /** Words can be typed or pasted in as well. */ types?: 'md' | 'html' | 'txt'; shows?: 'pages' | 'words' | 'count' | 'notes'; drop: string; tag?: string; /** Rows become columns. */ turns?: boolean; /** Several files at once. */ many?: boolean }
const DOC = '.docx,.docm,.dotx,.dotm,.doc,.odt', DECK = '.pptx,.pptm,.ppsx,.ppsm,.potx,.potm,.ppt', BOOK = '.xlsx,.xlsm,.xltx,.xltm,.xls,.xlsb,.ods', COMMAS = '.csv,.tsv,.tab', ART = '.psd,.psb,.ai,.ait,.fig,.pen,.sketch,.xd,.idml,.ora,.kra,.svg';
const PAPERS: Record<string, Paper> = {
  word: { opens: DOC, to: ['pdf', 'txt', 'html'], drop: 'word' }, word2pdf: { opens: `${DOC},.rtf`, to: ['pdf'], drop: 'word', many: true }, word2text: { opens: `${DOC},.rtf`, to: ['txt', 'html', 'md', 'rtf'], shows: 'words', drop: 'word' }, word2pictures: { opens: `${DOC},.rtf`, to: PICTURES, drop: 'word' }, count: { opens: `${DOC},.rtf,.md,.txt,.html,.htm`, to: [], shows: 'count', drop: 'word' },
  markdown: { opens: '.md,.markdown,.mdown', to: ['pdf', 'docx', 'html', 'txt'], types: 'md', drop: 'markdown' }, html: { opens: '.html,.htm', to: ['pdf', 'docx', 'md', 'txt'], types: 'html', drop: 'html' }, text: { opens: '.txt,.text,.log', to: ['pdf', 'docx', 'rtf'], types: 'txt', drop: 'text' }, rtf: { opens: '.rtf', to: ['docx', 'pdf', 'txt', 'html'], drop: 'rtf' },
  design: { opens: ART, to: ['png', 'pdf'], drop: 'design' }, design2: { opens: ART, to: ['png', 'pdf', 'jpeg', 'svg'], drop: 'design' },
  slides: { opens: DECK, to: ['pdf', 'png'], drop: 'slides' }, slides2pdf: { opens: DECK, to: ['pdf'], drop: 'slides', many: true }, slides2pictures: { opens: DECK, to: PICTURES, drop: 'slides' }, notes: { opens: DECK, to: ['txt', 'docx', 'md'], shows: 'notes', drop: 'slides', tag: 'notes' },
  excel: { opens: BOOK, to: ['xlsx', 'pdf', 'csv'], drop: 'excel' }, commas: { opens: COMMAS, to: ['csv', 'xlsx', 'pdf'], drop: 'csv' }, csv2excel: { opens: COMMAS, to: ['xlsx'], drop: 'csv' }, excel2csv: { opens: BOOK, to: ['csv'], drop: 'excel' }, excel2pdf: { opens: `${BOOK},${COMMAS}`, to: ['pdf'], drop: 'excel', many: true }, old2excel: { opens: '.xls,.ods,.xlsb,.xlt', to: ['xlsx'], drop: 'old' },
  svg2pdf: { opens: '.svg', to: ['pdf'], drop: 'svg' }, svg: { opens: '.svg', to: ['png', 'jpeg', 'webp', 'pdf'], drop: 'svg' }, ai2svg: { opens: '.ai,.ait', to: ['svg', 'pdf', 'png'], drop: 'ai' },
  flip: { opens: `${BOOK},${COMMAS}`, to: ['xlsx', 'csv', 'pdf'], drop: 'csv-excel', tag: 'flipped', turns: true },
  flatten: { opens: '.pdf', to: ['pdf'], drop: 'pdf', tag: 'flat' },
};
const SIZES = [1, 2, 3, 4];

/** The pages of the notes, as a text to read on its own. */
const notesOf = (d: Doc, t: (n: number) => string) => tabsIn(d).map((p, i) => ({ name: t(i + 1), text: (p.notes ?? '').trim() }));
const safe = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');

/** One small document tool. Several files at once have a page of their own, without a look into each. */
export const PaperTool: React.FC<ToolContextProps> = (props) => { const r = PAPERS[props.preset!.paper as string]; return r.many && props.attachedFiles.length > 1 ? <ManyToPdf files={props.attachedFiles} opens={r.opens} drop={r.drop} /> : <OnePaper {...props} />; };

/** Put a file in, look at it, take it out as something else. */
const OnePaper: React.FC<ToolContextProps> = ({ attachedFiles, attachedText, preset }) => {
  const { t, intlLocale } = useI18n(), r = PAPERS[preset!.paper as string], file = attachedFiles[0] ?? null, table = r.drop.startsWith('csv'), [text, setText] = useState(file || !(r.types || table || r.shows === 'count') ? '' : attachedText), typed = !file && !!text.trim();
  const from = useMemo(() => file ?? (typed ? text : null), [file, typed, text]);
  /** Kept letter by letter, as in 007, until it goes to Excel. */
  const raw = r === PAPERS.commas || (!!r.turns && (typeof from === 'string' || !!from && COMMAS.split(',').some((x) => from.name.toLowerCase().endsWith(x))));
  const [base, setDoc] = useResult<Doc | null>(file, null), [told, setTold] = useResult(file, ''), [err, setErr] = useResult(from, ''), [reading, setReading] = useState(false), [busy, setBusy] = useState(''), [words, setWords] = useResult<string | null>(base, null);
  const [to, setTo] = useState<To>(r.to[0]), [scale, setScale] = useState(2), [quality, setQuality] = useState(90), [sideways, setSideways] = useState(false), [one, setOne] = useState(false), [page, setPage] = useState(''), job = useRef(0), [lock, setLock] = useResult<{ again: boolean; ok: (word: string | null) => void } | null>(file, null), [word, setWord] = useState('');
  const [q, setQ] = useState(''), [each, setEach] = useState(1), [sort, setSort] = useResult<Sort | null>(from, null), [only, setOnly] = useResult(from, false), [head, setHead] = useResult<boolean | null>(from, null);
  // The rows of a CSV can be sorted and picked. What is saved is what is seen.
  const rows = useMemo(() => { const n = r === PAPERS.commas && base ? tabsIn(base).map(sheetIn).find(Boolean) : null; return n ? wordsOf(n, usedOf(n)) : null; }, [base]), first = head ?? (rows ? headed(rows) : false);
  const order = useMemo(() => (rows ? orderOf(rows, sort, only ? q : '', first, intlLocale) : null), [rows, sort, only, only && q, first, intlLocale]), moved = (d: Doc): Doc => (order ? { ...d, pages: d.pages.map((p) => { const n = sheetIn(p); return n ? { ...p, nodes: p.nodes.map((k) => (k === n ? arranged(n, order, usedOf(n).rows) : k)) } : p; }) } : d), doc = useMemo(() => (base ? moved(base) : null), [base, order]);
  const state = useMemo(() => ({}), [each, doc, to, scale, quality, sideways, one, one && page]), [out, setOut] = useResult<{ blob: Blob; name: string; note?: string } | null>(state, null);
  useEffect(() => () => { job.current++; }, []);

  useEffect(() => {
    job.current++; setBusy(''); if (!from) { setDoc(null); return; } let off = false; setErr(''); setReading(true);
    const wait = setTimeout(async () => {
      try {
        let got: { doc: Doc; told: string };
        if (typeof from !== 'string' && !from.size) throw new Error(t('sm.empty')); if (typeof from === 'string') got = { doc: table ? (await readDoc(new File([from], 'table.csv'), undefined, raw)).doc : await typedDoc(r.types ?? 'txt', 'text', from), told: '' }; else got = await readDoc(from, (again) => new Promise((ok) => { if (!off) setLock({ again, ok }); }), raw);
        if (r.turns) { const d = turned(got.doc); if (!d) throw new Error(t('sm.too-long')); got = { ...got, doc: d }; }
        if (off) return; setDoc(got.doc); setTold(got.told); setPage(''); if (got.doc.pages.length && r.to.includes('pdf') === false) setOne(false);
      } catch (e) { if (!off) { setDoc(null); setErr(`${typeof from === 'string' ? '' : `${from.name}: `}${e instanceof Error && /call stack|array length|allocation/i.test(e.message) ? t('sm.too-big') : (e as Error).message || t('img.conversionFailed')}`); } } finally { if (!off) setReading(false); }
    }, typeof from === 'string' ? 350 : 0);
    return () => { off = true; clearTimeout(wait); };
  }, [from]);
  useEffect(() => { if (!doc || (r.shows !== 'words' && r.shows !== 'count')) return; let off = false; void plainText(doc).then((x) => { if (!off) setWords(x); }); return () => { off = true; }; }, [doc]);
  // What the cells and formulas of this file come to is worked out from this file, not from one that is open in a studio.
  useEffect(() => { if (!doc) return; return setHome(() => docBook(doc, 0)); }, [doc]);
  const book = !!doc && isBook(doc), pages = useMemo(() => (!doc ? [] : book ? tabsIn(doc) : printable(doc)), [doc, book]), at = pages.find((p) => p.id === page) ?? pages[0], notes = useMemo(() => (doc && r.shows === 'notes' ? notesOf(doc, (n) => t('sm.slide', { n })) : []), [doc]);
  const number = (n: number) => n.toLocaleString(intlLocale), count = useMemo(() => (words !== null && r.shows === 'count' ? counted(words) : null), [words]);

  const save = async () => {
    if (!doc) return; const ask = ++job.current, gone = () => job.current !== ask, tell = (i: number, of: number) => { if (!gone() && of > 1) setBusy(`${i + 1} / ${of}`); return gone(); }; setErr(''); setBusy(' ');
    try {
      await new Promise((ok) => setTimeout(ok, 20)); let d = to === 'xlsx' && raw ? moved((await readDoc(typeof from === 'string' ? new File([from], 'table.csv') : from!)).doc) : doc; if (r.turns && d !== doc) d = turned(d)!;
      if (r.shows === 'notes') { const l = notes.filter((n) => n.text); if (!l.length) throw new Error(t('sm.no-notes')); d = await typedDoc('html', doc.name, l.map((n) => `<h2>${n.name}</h2>${n.text.split(/\n+/).map((x) => `<p>${safe(x)}</p>`).join('')}`).join('')); }
      const got = await made(d, { to, scale, quality: quality / 100, sideways, flat: r.tag === 'flat', page: one && at && pages.length > 1 ? at.id : undefined }, tell); if (gone()) return;
      const ext = got.file.split('.').pop(), name = typeof from === 'string' ? t(table ? 'sm.table' : 'sm.text') : baseName((from as File).name);
      const blob = r === PAPERS.slides2pdf && !one ? await together(got.blob, each) : got.blob; if (gone()) return; setOut({ blob, name: `${name}${r.tag ? `-${r.tag}` : ''}${one && pages.length > 1 && at ? `-${pages.indexOf(at) + 1}` : ''}.${ext}`, note: got.lost ? t('sm.lost', { count: got.lost }) : undefined });
    } catch (e) { if (gone() || (e as Error).name === 'AbortError') return; console.warn(e); setErr((e as Error).message === 'empty' ? t('sm.empty') : (e as Error).message || t('img.conversionFailed')); } finally { if (!gone()) setBusy(''); }
  };
  const halt = () => { job.current++; setBusy(''); };
  const pictures = PICTURES.includes(to), Stat = ({ name, value }: { name: string; value: string }) => <div className="stat-card"><span className="stat-val">{value}</span><span className="stat-label">{name}</span></div>;
  const time = (m: number) => (m < 1 ? t('sm.seconds', { count: Math.round(m * 60) }) : t('text.minutes', { count: number(Math.round(m)) }));
  const detail = doc && !book && r.shows !== 'notes' && file ? t('sm.pages', { count: pages.length }) : book ? t('sm.sheets', { count: pages.length }) : undefined;

  return (
    <div className="field pap" style={{ gap: 12 }}>
      <DropZone accept={r.opens} multiple={r.many} label={t(`sm.drop-${r.drop}` as MessageKey)} detail={detail} />
      {(r.types || table || r.shows === 'count') && !file && <textarea className="mono" rows={r.shows === 'count' ? 8 : 9} aria-label={t('sm.type-here')} placeholder={t('text.pastePlaceholder')} value={text} onChange={(e) => setText(e.target.value)} />}
      {err && <div className="notice warn" role="alert">{err}</div>}
      {told && <div className="notice" role="status">{told}</div>}
      {lock && <form className="field" onSubmit={(e) => { e.preventDefault(); lock.ok(word); setLock(null); setWord(''); }}><span className="field-label">{t(lock.again ? 'sm.wrong-password' : 'sm.needs-password')}</span><div className="row"><input type="password" autoComplete="off" aria-label={t('sm.password')} value={word} onChange={(e) => setWord(e.target.value)} /><button type="submit" className="btn" disabled={!word}>{t('sm.open')}</button></div></form>}
      {reading && !lock && <p className="pap-wait" role="status">{t('common.working')}</p>}
      {doc && at && <>
        {count ? <>
          <div className="grid-3"><Stat name={t('text.words')} value={number(count.words)} /><Stat name={t('text.characters')} value={number(count.all)} /><Stat name={t('text.noSpaces')} value={number(count.letters)} /><Stat name={t('text.sentences')} value={number(count.sentences)} /><Stat name={t('sm.paragraphs')} value={number(count.paragraphs)} />{file && <Stat name={t('sm.pages-name')} value={number(pages.length)} />}<Stat name={t('text.readTime')} value={time(count.minutes)} /><Stat name={t('sm.aloud')} value={time(count.aloud)} /></div>
          {count.often.length > 0 && <p className="pap-often"><b>{t('sm.often')}</b> {count.often.map(([w, n]) => `${w} (${number(n)})`).join(', ')}</p>}
        </> : r.shows === 'words' ? words !== null && <textarea readOnly rows={14} aria-label={t('sm.words-in-it')} value={words} />
          : r.shows === 'notes' ? <ol className="pap-notes">{notes.map((n, i) => <li key={i}><b>{n.name}</b><p>{n.text || <i>{t('sm.no-note')}</i>}</p></li>)}</ol>
            : book ? <Sheets doc={doc} at={at} tabs={pages} onTab={setPage} q={q} onQ={setQ} {...(rows && { sort, onSort: (c: number) => setSort(sort?.c !== c ? { c, down: false } : sort.down ? null : { c, down: true }), names: order ?? undefined })}>
              {rows && (q.trim() || sort) && <div className="row pap-ticks">{q.trim() && <label className="row quick-tick"><input type="checkbox" checked={only} onChange={(e) => setOnly(e.target.checked)} /><span>{t('q.sh.only')}</span></label>}<label className="row quick-tick"><input type="checkbox" checked={first} onChange={(e) => setHead(e.target.checked)} /><span>{t('q.sh.head')}</span></label></div>}
            </Sheets> : r.shows !== 'count' && <Pages doc={doc} pages={pages} onPage={setPage} />}
        {rows && <p className="quick-note" role="status">{only && q.trim() && order ? t('q.sh.rows', { count: Math.max(0, order.length - (first ? 1 : 0)), total: rows.length - (first ? 1 : 0) }) : t('q.sh.how')}</p>}
        {r.to.length > 0 && <div className="grid-3">
          {r === PAPERS.slides2pdf && !one && pages.length > 1 && <Slides each={each} onEach={setEach} />}
          {r.to.length > 1 && <div className="field"><span className="field-label">{t('snd.save-as')}</span><Select label={t('snd.save-as')} value={to} onChange={setTo}>{r.to.map((k) => <option key={k} value={k}>{TO[k]}</option>)}</Select></div>}
          {pictures && <div className="field"><span className="field-label">{t('sm.size')}</span><Select label={t('sm.size')} value={scale} onChange={setScale}>{SIZES.map((k) => <option key={k} value={k}>{book ? `${k}×` : `${k}× (${Math.round(at.w * k)} × ${Math.round(at.h * k)})`}</option>)}</Select></div>}
          {book && (to === 'pdf' || pictures) && <div className="field"><span className="field-label">{t('sm.paper')}</span><Select label={t('sm.paper')} value={sideways ? 1 : 0} onChange={(v) => setSideways(!!v)}><option value={0}>{t('sm.upright')}</option><option value={1}>{t('sm.sideways')}</option></Select></div>}
          {pages.length > 1 && r.shows !== 'notes' && <div className="field"><span className="field-label">{t('sm.which')}</span><Select label={t('sm.which')} value={one ? 1 : 0} onChange={(v) => setOne(!!v)}><option value={0}>{t(book ? 'sm.all-sheets' : 'sm.all-pages')}</option><option value={1}>{t(book ? 'sm.this-sheet' : 'sm.this-page')}</option></Select></div>}
          {(to === 'jpeg' || to === 'webp') && <label className="field"><span className="field-label">{t('snd.quality')} ({quality}%)</span><input type="range" min={10} max={100} value={quality} onChange={(e) => setQuality(Number(e.target.value))} /></label>}
        </div>}
        {out?.note && <div className="notice" role="status">{out.note}</div>}
      </>}
      {r.to.length > 0 && <div className="row">
        <button type="button" className="btn" disabled={!doc || !!busy || reading} onClick={() => void save()}>{busy ? `${t('common.working')} ${busy.trim()}` : t('sm.export', { format: TO[to].replace(/ \(.*/, '') })}</button>
        {busy && <button type="button" className="btn-ghost" onClick={halt}>{t('snd.cancel')}</button>}
        {(r.shows === 'words' && words || r.shows === 'notes' && notes.some((n) => n.text)) && <button type="button" className="btn-ghost" onClick={() => void navigator.clipboard.writeText(r.shows === 'words' ? words! : notes.filter((n) => n.text).map((n) => `${n.name}\n${n.text}`).join('\n\n'))}><Copy size={15} /> {t('common.copy')}</button>}
        {out && <button type="button" className="dl-link" onClick={() => triggerDownload(out.blob, out.name)}><Download size={15} /> {t('common.download', { name: out.name })} ({formatBytes(out.blob.size)})</button>}
      </div>}
    </div>
  );
};
