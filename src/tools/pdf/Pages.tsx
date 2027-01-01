import React, { useEffect, useMemo, useRef, useState } from 'react';
import { PDFDocument } from 'pdf-lib';
import { IconArrowLeft, IconArrowRight, IconChevronLeft, IconChevronRight, IconRotateClockwise2, IconTrash } from '@tabler/icons-react';
import { Download } from 'lucide-react';
import { DropZone } from '../../components/DropZone';
import type { ToolContextProps } from '../../types/tool';
import { useI18n, type MessageKey } from '../../i18n';
import { baseName, formatBytes, parsePageRanges, pdfToBlob, triggerDownload } from '../../utils/format';
import { useResult } from '../parts/files';
import { pdfTrouble } from '../parts/pdfPages';
import { More, Num, numberIn } from '../parts/quick';
import { Select } from '../parts/Select';
import { CutFrame } from '../image/Crop.tsx';
import { inside, type Cut } from '../image/crop';
import { Grid, paintPage, soon, usePdf, type Pdf } from './Grid';
import { lift } from './lift';
import { BLANK, cropped, MM, PAPERS, printed, rangeOf, resized, sheets, turnBy, type Edges, type Paper } from './pages';

type Action = 'extract' | 'remove' | 'reorder' | 'rotate' | 'reverse' | 'duplicate' | 'insert-blank' | 'remove-blank' | 'crop' | 'resize' | 'nup';
const PICKS: Action[] = ['extract', 'remove', 'duplicate', 'insert-blank', 'remove-blank', 'rotate'];
/** A page by itself, to see whether it is empty or where its print lies. */
async function look(doc: Pdf, page: number) { const c = document.createElement('canvas'); await paintPage(doc, page + 1, c, 420, 600); return printed(c.getContext('2d', { willReadFrequently: true })!.getImageData(0, 0, c.width, c.height).data, c.width, c.height); }
/** A lone page number is so little ink that only its text tells it from dust. */
const words = async (doc: Pdf, page: number) => (await (await doc.getPage(page + 1)).getTextContent()).items.some((x) => 'str' in x && x.str.trim());

/** Picks, turns, moves, cuts and arranges the pages of a PDF. Which of these it does is up to the tool it is opened as. */
export const PdfPagesTool: React.FC<ToolContextProps> = ({ attachedFiles, preset, initialQuery }) => {
  const { t } = useI18n(), action = ((preset?.action as Action) ?? 'extract'), file = attachedFiles[0] ?? null, { doc, err: broken } = usePdf(file), count = doc?.numPages ?? 0;
  const [text, setText] = useResult(file, ''), picks = useMemo(() => (text.trim() && count ? parsePageRanges(text, count) : []), [text, count]), picked = useMemo(() => new Set(picks), [picks]), last = useRef(-1);
  const [order, setOrder] = useResult<{ page: number; turn: number; key: string }[] | null>(file, null), tiles = order ?? Array.from({ length: count }, (_, page) => ({ page, turn: 0, key: `${page}` })), [at, setAt] = useResult(file, -1), [to, setTo] = useState('');
  const [turn, setTurn] = useState(90), [blank, setBlank] = useResult<number[] | null>(file, null), [seen, setSeen] = useResult(file, 0);
  const [each, setEach] = useState(Number(/\b(16|9|6|4|2)\b/.exec(initialQuery ?? '')?.[1] ?? 2)), [folded, setFolded] = useState(/booklet|heft|brosch|folleto|बुकलेट|पुस्तिका|പുസ്തക|கையேடு/i.test(initialQuery ?? '')), [paper, setPaper] = useState<Paper | 'own'>('A4'), [own, setOwn] = useState({ w: '210', h: '297' }), [gap, setGap] = useState('5'), [margin, setMargin] = useState('0'), [lines, setLines] = useState(false);
  const [edges, setEdges] = useResult<Edges | null>(file, null), [shot, setShot] = useResult<{ pic: HTMLCanvasElement; w: number; h: number } | null>(file, null), [page, setPage] = useResult(file, 0), [auto, setAuto] = useState(true);
  const state = useMemo(() => ({}), [file, text, order, turn, each, folded, paper, own, gap, margin, lines, edges]), [out, setOut] = useResult<{ blob: Blob; name: string; pages: number } | null>(state, null), [err, setErr] = useResult(state, ''), [busy, setBusy] = useState(false), first = useRef<HTMLCanvasElement>(null);

  // Empty pages are looked for as soon as the file is here, and shown before anything is removed.
  useEffect(() => { if (action !== 'remove-blank' || !doc) return; let off = false; void (async () => { const found: number[] = []; for (let i = 0; i < doc.numPages && !off; i++) { const r = await soon(() => look(doc, i)); if (off) return; if (r && r.ink < BLANK && !(await words(doc, i))) found.push(i); if (i % 5 === 4) setSeen(i + 1); } if (!off) { setBlank(found); setText(rangeOf(found)); } })(); return () => { off = true; }; }, [doc, action]);
  // The frame begins at the print: the white edges all pages have in common can go.
  const findEdges = async (d: Pdf) => { const m: Edges = { t: Infinity, r: Infinity, b: Infinity, l: Infinity }, step = Math.max(1, Math.ceil(d.numPages / 40)); for (let i = 0; i < d.numPages; i += step) { const r = await soon(() => look(d, i)); if (!r || !r.box) continue; const v = (await d.getPage(i + 1)).getViewport({ scale: 1 }); m.l = Math.min(m.l, r.box.x * v.width); m.t = Math.min(m.t, r.box.y * v.height); m.r = Math.min(m.r, (1 - r.box.x - r.box.w) * v.width); m.b = Math.min(m.b, (1 - r.box.y - r.box.h) * v.height); } return Object.fromEntries(Object.entries(m).map(([k, v]) => [k, Number.isFinite(v) ? Math.max(0, v - 4 * MM) : 0])) as unknown as Edges; };
  useEffect(() => { if (action !== 'crop' || !doc) return; let off = false; void findEdges(doc).then((m) => { if (!off) setEdges(m); }).catch((e) => console.warn(e)); return () => { off = true; }; }, [doc, action]);
  useEffect(() => { if (action !== 'crop' || !doc) return; let off = false; void soon(async () => { const v = (await doc.getPage(page + 1)).getViewport({ scale: 1 }), pic = document.createElement('canvas'); await paintPage(doc, page + 1, pic, 900, 1100); if (!off) setShot({ pic, w: v.width, h: v.height }); }); return () => { off = true; }; }, [doc, action, page]);

  const pick = (i: number, more: boolean) => { const now = new Set(picked); if (more && last.current >= 0) for (let k = Math.min(i, last.current); k <= Math.max(i, last.current); k++) now.add(k); else if (now.has(i)) now.delete(i); else now.add(i); last.current = i; setText(rangeOf([...now])); };
  const shift = (from: number, dest: number) => { const n = [...tiles], d = Math.max(0, Math.min(n.length - 1, dest)), [x] = n.splice(from, 1); n.splice(d, 0, x); setOrder(n); setAt(at < 0 ? -1 : d); };
  const wanted = Math.max(0, count - picked.size), free = ['reorder', 'reverse', 'crop', 'resize', 'nup', 'rotate'].includes(action) || picks.length > 0;

  const run = async () => {
    if (!file) return; setBusy(true); setOut(null); setErr('');
    try {
      const src = await PDFDocument.load(await file.arrayBuffer()), all = src.getPageIndices(); let made: PDFDocument, name = action as string;
      const take = async (list: number[]) => { const d = await PDFDocument.create(); lift(d, src, list).forEach((p) => d.addPage(p)); return d; };
      switch (action) {
        case 'extract': made = await take(picks); break;
        case 'remove': case 'remove-blank': { const keep = all.filter((i) => !picked.has(i)); if (!keep.length) throw new Error(t('pdf.cannotRemoveAll')); made = await take(keep); break; }
        case 'duplicate': made = await take(all.flatMap((i) => (picked.has(i) ? [i, i] : [i]))); break;
        case 'reverse': made = await take([...all].reverse()); break;
        case 'reorder': { const l = tiles.length ? tiles : all.map((page) => ({ page, turn: 0 })); if (!l.length) throw new Error(t('pdf.cannotRemoveAll')); made = await take(l.map((x) => x.page)); made.getPages().forEach((p, i) => { if (l[i].turn) turnBy(p, l[i].turn); }); break; }
        case 'rotate': made = await take(all); made.getPages().forEach((p, i) => { if (!picked.size || picked.has(i)) turnBy(p, turn); }); break;
        case 'insert-blank': { made = await PDFDocument.create(); const d = made; lift(d, src, all).forEach((p, i) => { d.addPage(p); if (picked.has(i)) { const b = p.getCropBox(); d.addPage([b.width, b.height]).setRotation(p.getRotation()); } }); break; }
        case 'crop': made = await take(all); made.getPages().forEach((p) => cropped(p, edges ?? { t: 0, r: 0, b: 0, l: 0 })); break;
        case 'resize': { const w = numberIn(own.w) * MM, h = numberIn(own.h) * MM; if (paper === 'own' && !(w >= 20 && h >= 20 && w <= 14400 && h <= 14400)) throw new Error(t('q.pg.badSize')); made = await resized(src, paper === 'own' ? [w, h] : PAPERS[paper], Math.max(0, numberIn(margin) || 0) * MM); break; }
        default: made = await sheets(src, { each, paper: paper === 'own' ? 'A4' : paper, gap: Math.min(40, Math.max(0, numberIn(gap) || 0)), lines, booklet: folded }); if (folded) name = 'booklet';
      }
      const blob = await pdfToBlob(made); setOut({ blob, name: `${baseName(file.name)}-${name}.pdf`, pages: made.getPageCount() });
    } catch (e) { console.warn(e); setErr(pdfTrouble(e, t, t('pdf.opFailed'))); } finally { setBusy(false); }
  };
  // What a sheet looks like shows best on the sheet itself.
  useEffect(() => { if (!out || (action !== 'nup' && action !== 'resize')) return; let off = false; void (async () => { const { openPdfJsDocument } = await import('../../utils/pdfCore'), d = await openPdfJsDocument(new Uint8Array(await out.blob.arrayBuffer())); if (!off && first.current) await paintPage(d, 1, first.current, 700, 900); void d.loadingTask.destroy(); })().catch((e) => console.warn(e)); return () => { off = true; }; }, [out]);

  const cut: Cut | null = shot && edges ? (() => { const k = shot.pic.width / shot.w, w = Math.max(8, (shot.w - edges.l - edges.r) * k), h = Math.max(8, (shot.h - edges.t - edges.b) * k); return inside({ x: edges.l * k, y: edges.t * k, w, h }, shot.pic); })() : null;
  const frame = (c: Cut) => { if (!shot) return; const k = shot.w / shot.pic.width; setEdges({ l: c.x * k, t: c.y * k, r: Math.max(0, shot.w - (c.x + c.w) * k), b: Math.max(0, shot.h - (c.y + c.h) * k) }); };
  const go: Record<Action, string> = { extract: t('q.pg.extract', { count: picks.length }), remove: t('q.pg.remove', { count: picks.length }), 'remove-blank': t('q.pg.remove', { count: picks.length }), duplicate: t('q.pg.duplicate', { count: picks.length }), 'insert-blank': t('q.pg.blank', { count: picks.length }), rotate: t(picks.length ? 'q.pg.turn' : 'q.pg.turnAll', { count: picks.length }), reorder: t('q.pg.save'), reverse: t('q.pg.reverse'), crop: t('q.pg.crop'), resize: t('q.pg.resize'), nup: t(folded ? 'q.pg.booklet' : 'q.pg.sheets') };
  const papers = ([['A4'], ['A3'], ['A5'], ['Letter', 'US Letter'], ['Legal', 'US Legal']] as const).map(([v, name]) => <option key={v} value={v}>{name ?? v}</option>);

  return (
    <div className="field" style={{ gap: 12 }}>
      <DropZone accept="application/pdf,.pdf" label={t('pdf.dropOne')} detail={count ? t('pdf.pageCount', { count }) : undefined} />
      {(err || broken) && <div className="notice warn" role="alert">{err || broken}</div>}
      {doc && PICKS.includes(action) && <>
        {action === 'remove-blank' ? <p className="quick-note" role="status">{!blank ? t('q.pg.looking', { page: seen, total: count }) : blank.length ? t('q.pg.found', { count: blank.length }) : t('q.pg.none')}</p> : <p className="quick-note">{t(`q.pg.how.${action}` as MessageKey)}</p>}
        <Grid doc={doc} tiles={Array.from({ length: count }, (_, i) => ({ page: i, turn: action === 'rotate' && (!picked.size || picked.has(i)) ? turn : 0 }))} picked={picked} onPick={pick} sign={action === 'remove' || action === 'remove-blank' ? 'cross' : 'tick'} />
        <div className="grid-2">
          <label className="field"><span className="field-label">{t('pdf.rangeHint')}</span><input className="input" placeholder="1-3, 5" value={text} onChange={(e) => setText(e.target.value)} /></label>
          {action === 'rotate' && <div className="field"><span className="field-label">{t('pdf.rotation')}</span><Select label={t('pdf.rotation')} value={turn} onChange={setTurn}><option value={90}>{t('pdf.cw')}</option><option value={180}>180°</option><option value={270}>{t('pdf.ccw')}</option></Select></div>}
        </div>
        {text.trim() && !picks.length && <div className="notice warn">{t('pdf.noSuchPages', { total: count })}</div>}
      </>}
      {doc && action === 'reorder' && <>
        <p className="quick-note">{t('q.pg.how.reorder')}</p>
        <Grid doc={doc} tiles={tiles} picked={at >= 0 ? new Set([at]) : undefined} onPick={(i) => { setAt(at === i ? -1 : i); setTo(''); }} onMove={(a, b) => { setAt(-1); const n = [...tiles], [x] = n.splice(a, 1); n.splice(b, 0, x); setOrder(n); }} />
        {tiles[at] && <div className="row pg-tools" role="group" aria-label={t('pdf.pageN', { number: tiles[at].page + 1 })}>
          <button type="button" className="btn-ghost btn-sm" disabled={!at} aria-label={t('q.pg.earlier')} onClick={() => shift(at, at - 1)}><IconArrowLeft size={18} /></button><button type="button" className="btn-ghost btn-sm" disabled={at === tiles.length - 1} aria-label={t('q.pg.later')} onClick={() => shift(at, at + 1)}><IconArrowRight size={18} /></button>
          <button type="button" className="btn-ghost btn-sm" aria-label={t('q.pic.right')} onClick={() => setOrder(tiles.map((x, i) => (i === at ? { ...x, turn: (x.turn + 90) % 360 } : x)))}><IconRotateClockwise2 size={18} /></button><button type="button" className="btn-ghost btn-sm" aria-label={t('q.pg.drop')} disabled={tiles.length < 2} onClick={() => { setOrder(tiles.filter((_, i) => i !== at)); setAt(-1); }}><IconTrash size={18} /></button>
          <form className="row" style={{ gap: 6, flexWrap: 'nowrap' }} onSubmit={(e) => { e.preventDefault(); const n = numberIn(to); if (n >= 1) shift(at, Math.round(n) - 1); setTo(''); }}><input className="input pg-to" inputMode="numeric" aria-label={t('q.pg.place')} placeholder={String(at + 1)} value={to} onChange={(e) => setTo(e.target.value)} /><button type="submit" className="btn-ghost btn-sm" disabled={!(numberIn(to) >= 1)}>{t('q.pg.moveTo')}</button></form>
        </div>}
      </>}
      {doc && action === 'reverse' && <Grid doc={doc} tiles={Array.from({ length: count }, (_, i) => ({ page: count - 1 - i }))} />}
      {doc && action === 'crop' && (cut && shot ? <>
        <CutFrame pic={shot.pic} cut={cut} onCut={frame} ratio={0} label={t('q.crop.frame')} />
        <div className="row pg-tools">
          {count > 1 && <span className="pg-step"><button type="button" className="btn-ghost btn-sm" aria-label={t('sm.before')} disabled={!page} onClick={() => setPage(page - 1)}><IconChevronLeft size={18} /></button>{t('sm.page-of', { n: page + 1, count })}<button type="button" className="btn-ghost btn-sm" aria-label={t('sm.next')} disabled={page >= count - 1} onClick={() => setPage(page + 1)}><IconChevronRight size={18} /></button></span>}
          <button type="button" className="btn-ghost btn-sm" onClick={() => { setAuto(!auto); void (auto ? Promise.resolve({ t: 0, r: 0, b: 0, l: 0 }) : findEdges(doc)).then(setEdges); }}>{t(auto ? 'q.pg.wholePage' : 'q.pg.findEdges')}</button>
        </div>
        <More label={t('q.pg.edges')}><div className="pg-mm">{(['t', 'r', 'b', 'l'] as const).map((k) => <Mm key={k} label={t(`q.pic.p.${k}` as MessageKey)} value={edges![k] / MM} onValue={(v) => setEdges({ ...edges!, [k]: v * MM })} />)}</div><p className="quick-note">{t('q.pg.hidden')}</p></More>
      </> : !err && !broken && <p className="quick-note" role="status">{t('common.working')}</p>)}
      {(action === 'resize' || action === 'nup') && <div className="grid-3">
        {action === 'nup' && <div className="field"><span className="field-label">{t('pdf.pagesPerSheet')}</span><Select label={t('pdf.pagesPerSheet')} value={folded ? 0 : each} onChange={(v: number) => { setFolded(!v); if (v) setEach(v); }}>{[2, 4, 6, 9, 16].map((n) => <option key={n} value={n}>{n}</option>)}<option value={0}>{t('q.pg.folded')}</option></Select></div>}
        <div className="field"><span className="field-label">{t('pdf.paperSize')}</span><Select label={t('pdf.paperSize')} value={paper} onChange={setPaper}>{papers}{action === 'resize' && <option value="own">{t('q.pic.own')}</option>}</Select></div>
        {action === 'resize' && paper === 'own' && <><Num label={`${t('q.pic.width')} (mm)`} value={own.w} onChange={(w) => setOwn({ ...own, w })} /><Num label={`${t('q.pic.height')} (mm)`} value={own.h} onChange={(h) => setOwn({ ...own, h })} /></>}
      </div>}
      {folded && action === 'nup' && <p className="quick-note">{t('q.pg.fold')}</p>}
      {action === 'resize' && <More><Num label={t('q.pg.margin')} value={margin} onChange={setMargin} /></More>}
      {action === 'nup' && !folded && <More><div className="grid-2"><Num label={t('q.pg.gap')} value={gap} onChange={setGap} /><label className="row quick-tick"><input type="checkbox" checked={lines} onChange={(e) => setLines(e.target.checked)} /><span>{t('q.pg.lines')}</span></label></div></More>}
      {out && (action === 'nup' || action === 'resize') && <div className="pg-shot"><canvas ref={first} role="img" aria-label={t('common.preview')} /></div>}
      {action === 'remove' && picked.size > 0 && picked.size === count && <div className="notice warn">{t('pdf.cannotRemoveAll')}</div>}
      <div className="row">
        <button type="button" className="btn" disabled={!file || busy || !!broken || !free || (action === 'crop' && !edges) || ((action === 'remove' || action === 'remove-blank') && !wanted)} onClick={() => void run()}>{busy ? t('common.working') : go[action]}</button>
        {out && <button type="button" className="dl-link" onClick={() => triggerDownload(out.blob, out.name)}><Download size={16} /> {t('common.download', { name: out.name })} · {t('pdf.pageCount', { count: out.pages })} · {formatBytes(out.blob.size)}</button>}
      </div>
    </div>
  );
};
/** Millimeters that keep what is being typed. */
const Mm: React.FC<{ label: string; value: number; onValue: (v: number) => void }> = ({ label, value, onValue }) => { const [typed, setTyped] = useState<string | null>(null); return <label className="field"><span className="field-label">{label}</span><input className="input" inputMode="decimal" value={typed ?? String(Math.round(value * 10) / 10)} onBlur={() => setTyped(null)} onChange={(e) => { setTyped(e.target.value); const n = numberIn(e.target.value); if (n >= 0) onValue(Math.min(2000, n)); else if (!e.target.value.trim()) onValue(0); }} /></label>; };
