import React, { useEffect, useMemo, useRef, useState } from 'react';
import { degrees, PDFDocument } from 'pdf-lib';
import { Download, X } from 'lucide-react';
import { IconChevronLeft, IconChevronRight, IconEraser, IconPlus } from '@tabler/icons-react';
import { DropZone } from '../../components/DropZone';
import type { ToolContextProps } from '../../types/tool';
import { useI18n, type MessageKey } from '../../i18n';
import { baseName, formatBytes, pdfToBlob, triggerDownload } from '../../utils/format';
import { decodeImageToCanvas } from '../../utils/imageCodecs';
import { useResult } from '../parts/files';
import { pdfTrouble, shown } from '../parts/pdfPages';
import { Select } from '../parts/Select';
import { scaled, whitened } from '../image/draw';
import { paintPage, soon, usePdf } from './Grid';
import './pages.css';

type Way = 'draw' | 'type' | 'photo';
interface Sig { url: string; w: number; h: number }
/** One signature on a page. Where it lies and how wide it is are shares of the page. */
interface Spot { id: number; page: number; x: number; y: number; w: number }
const KEEP = 'jpxo-signature', INKS = { black: '#111111', blue: '#1238a8' } as const, HAND = '"Segoe Script", "Snell Roundhand", "Bradley Hand", "Brush Script MT", "Dancing Script", cursive';
const kept = (): Sig | null => { try { const s = JSON.parse(localStorage.getItem(KEEP) ?? 'null') as Sig | null; return s && /^data:image\/png;base64,/.test(s.url) && s.w > 0 && s.h > 0 ? s : null; } catch { return null; } };
/** Only the ink, without the empty room around it. */
function trimmed(c: HTMLCanvasElement): Sig | null {
  const { width: w, height: h } = c, px = c.getContext('2d', { willReadFrequently: true })!.getImageData(0, 0, w, h).data; let a = w, b = h, r = -1, d = -1; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (px[(y * w + x) * 4 + 3] > 24) { if (x < a) a = x; if (x > r) r = x; if (y < b) b = y; if (y > d) d = y; } if (r < 0) return null;
  const o = document.createElement('canvas'), m = 4; o.width = r - a + 1 + m * 2; o.height = d - b + 1 + m * 2; o.getContext('2d')!.drawImage(c, m - a, m - b); return { url: o.toDataURL('image/png'), w: o.width, h: o.height };
}
/** A signature on paper: the paper becomes see-through and the ink stays. */
function lifted(c: HTMLCanvasElement, ink: string): HTMLCanvasElement { const s = whitened(scaled(c, Math.min(1, 1000 / Math.max(c.width, c.height))), 0.7), g = s.getContext('2d', { willReadFrequently: true })!, img = g.getImageData(0, 0, s.width, s.height), p = img.data, [r, gr, b] = [1, 3, 5].map((k) => parseInt(ink.slice(k, k + 2), 16)); for (let i = 0; i < p.length; i += 4) { const l = (p[i] * 77 + p[i + 1] * 151 + p[i + 2] * 28) >> 8, a = l > 215 ? 0 : Math.min(255, (215 - l) * 1.9); p[i] = r; p[i + 1] = gr; p[i + 2] = b; p[i + 3] = a; } g.putImageData(img, 0, 0); return s; }

/** Room to write on, with a finger, a pen or the mouse. */
const Pad: React.FC<{ ink: string; onInk: (c: HTMLCanvasElement) => void }> = ({ ink, onInk }) => {
  const own = useRef<HTMLCanvasElement>(null), at = useRef<{ x: number; y: number; w: number; t: number } | null>(null);
  useEffect(() => { const c = own.current!, k = Math.min(3, (devicePixelRatio || 1) * 1.5); c.width = Math.max(1, Math.round(c.clientWidth * k)); c.height = Math.max(1, Math.round(c.clientHeight * k)); }, []);
  const spot = (e: { clientX: number; clientY: number }) => { const c = own.current!, b = c.getBoundingClientRect(); return { x: ((e.clientX - b.left) / b.width) * c.width, y: ((e.clientY - b.top) / b.height) * c.height }; };
  const line = (e: PointerEvent) => { const c = own.current!, l = at.current!, p = spot(e), far = Math.hypot(p.x - l.x, p.y - l.y), k = c.width / c.clientWidth; if (far < 0.6) return; const fast = far / k / Math.max(1, e.timeStamp - l.t), w = l.w * 0.6 + Math.max(1.3, 3.4 - fast * 1.1) * k * 0.4, g = c.getContext('2d')!; g.strokeStyle = ink; g.lineCap = 'round'; g.lineWidth = w; g.beginPath(); g.moveTo(l.x, l.y); g.lineTo(p.x, p.y); g.stroke(); at.current = { ...p, w, t: e.timeStamp }; };
  const down = (e: React.PointerEvent) => { if (e.button) return; e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId); const c = own.current!, p = spot(e), w = 2.6 * (c.width / c.clientWidth), g = c.getContext('2d')!; g.fillStyle = ink; g.beginPath(); g.arc(p.x, p.y, w / 2, 0, 7); g.fill(); at.current = { ...p, w, t: e.timeStamp }; };
  return <div className="sig-pad"><canvas ref={own} role="img" aria-label="✍" onPointerDown={down} onPointerMove={(e) => { if (at.current) for (const x of e.nativeEvent.getCoalescedEvents?.().length ? e.nativeEvent.getCoalescedEvents() : [e.nativeEvent]) line(x); }} onPointerUp={() => { at.current = null; onInk(own.current!); }} onPointerCancel={() => { at.current = null; }} /><span /></div>;
};

let n = 0;
/** Puts a signature on a PDF: drawn, typed or from a photo, dragged to where it belongs. */
export const SignTool: React.FC<ToolContextProps> = ({ attachedFiles }) => {
  const { t } = useI18n(), file = attachedFiles[0] ?? null, { doc, err: broken } = usePdf(file), count = doc?.numPages ?? 0, [sig, setSig] = useState<Sig | null>(kept), [making, setMaking] = useState(!sig), [way, setWay] = useState<Way>('draw'), [ink, setInk] = useState<keyof typeof INKS>('black'), [name, setName] = useState(''), [draft, setDraft] = useState<Sig | null>(null), [fresh, setFresh] = useState(0), [keep, setKeep] = useState(true), [bad, setBad] = useState(''), chooser = useRef<HTMLInputElement>(null), photo = useRef<HTMLCanvasElement | null>(null);
  const [page, setPage] = useResult(file, 0), [size, setSize] = useResult<{ w: number; h: number } | null>(doc, null), [spots, setSpots] = useResult<Spot[]>(file, []), [every, setEvery] = useState(false), view = useRef<HTMLCanvasElement>(null), box = useRef<HTMLDivElement>(null), grip = useRef<{ id: number; x: number; y: number; from: Spot; grow: boolean } | null>(null);
  const state = useMemo(() => ({}), [file, sig, spots, every]), [out, setOut] = useResult<{ blob: Blob; name: string } | null>(state, null), [err, setErr] = useResult(state, ''), [busy, setBusy] = useState(false);
  useEffect(() => { if (!doc) return; let off = false; void soon(async () => { if (off) return; const v = (await doc.getPage(page + 1)).getViewport({ scale: 1 }); if (view.current) await paintPage(doc, page + 1, view.current, 1000, 1400); if (!off) setSize({ w: v.width, h: v.height }); }); return () => { off = true; }; }, [doc, page]);
  useEffect(() => { setDraft(null); photo.current = null; setBad(''); }, [way]);
  useEffect(() => { if (way !== 'type' || !making) return; const wait = setTimeout(() => { const s = name.trim(); if (!s) return setDraft(null); const c = document.createElement('canvas'), g = c.getContext('2d')!, font = `96px ${HAND}`; g.font = font; c.width = Math.min(3000, Math.ceil(g.measureText(s).width) + 120); c.height = 260; g.font = font; g.fillStyle = INKS[ink]; g.textBaseline = 'middle'; g.fillText(s, 60, 130); setDraft(trimmed(c)); }, 80); return () => clearTimeout(wait); }, [way, name, ink, making]);
  useEffect(() => { if (photo.current) setDraft(trimmed(lifted(photo.current, INKS[ink]))); if (way === 'draw') { setFresh((k) => k + 1); setDraft(null); } }, [ink]);
  const open = async (f?: File) => { if (!f) return; setBad(''); try { photo.current = await decodeImageToCanvas(f); const s = trimmed(lifted(photo.current, INKS[ink])); setDraft(s); if (!s) setBad(t('q.sg.empty')); } catch (e) { console.warn(e); setBad(t('daw.unreadable', { name: f.name })); } };
  const place = (s: Sig, at: Size | null) => { if (!at) return; const w = Math.min(0.32, (0.12 * at.h * s.w) / s.h / at.w); setSpots((l) => [...l, { id: ++n, page, w, x: Math.max(0, 0.92 - w), y: Math.max(0, 0.86 - (w * at.w * s.h) / s.w / at.h - 0.04 * (l.filter((q) => q.page === page).length % 8)) }]); };
  const use = () => { if (!draft) return; setSig(draft); setMaking(false); try { if (keep) localStorage.setItem(KEEP, JSON.stringify(draft)); else localStorage.removeItem(KEEP); } catch { /* it is used this once */ } if (size && !spots.length) place(draft, size); };
  // With a signature kept from last time, it lies on the page as soon as the page is there.
  const first = useRef<unknown>(null); useEffect(() => { if (size && sig && !making && first.current !== file) { first.current = file; if (!spots.length) place(sig, size); } }, [size, sig, making]);
  const high = (s: Spot) => (sig && size ? (s.w * size.w * sig.h) / sig.w / size.h : 0), fit = (s: Spot): Spot => { const w = Math.min(1, Math.max(0.03, s.w)), h = high({ ...s, w }); return { ...s, w, x: Math.min(1 - w, Math.max(0, s.x)), y: Math.min(Math.max(0, 1 - h), Math.max(0, s.y)) }; }, set = (s: Spot) => setSpots(spots.map((q) => (q.id === s.id ? fit(s) : q)));
  const down = (e: React.PointerEvent, s: Spot, grow: boolean) => { if (e.button) return; e.preventDefault(); e.stopPropagation(); e.currentTarget.setPointerCapture(e.pointerId); grip.current = { id: s.id, x: e.clientX, y: e.clientY, from: s, grow }; }, move = (e: React.PointerEvent) => { const g = grip.current; if (!g) return; const b = box.current!.getBoundingClientRect(), dx = (e.clientX - g.x) / b.width, dy = (e.clientY - g.y) / b.height; set(g.grow ? { ...g.from, w: g.from.w + Math.max(dx, (dy * b.height * (sig?.w ?? 1)) / (sig?.h ?? 1) / b.width) } : { ...g.from, x: g.from.x + dx, y: g.from.y + dy }); }, up = () => { grip.current = null; };
  const key = (e: React.KeyboardEvent, s: Spot) => { if (e.key === 'Delete' || e.key === 'Backspace') { setSpots(spots.filter((q) => q.id !== s.id)); return; } const by = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!by) return; e.preventDefault(); set(e.shiftKey ? { ...s, w: s.w + (by[0] - by[1]) * 0.01 } : { ...s, x: s.x + by[0] * 0.01, y: s.y + by[1] * 0.007 }); };
  const here = spots.filter((s) => every || s.page === page);
  const run = async () => {
    if (!file || !sig) return; setBusy(true); setErr('');
    try { const d = await PDFDocument.load(await file.arrayBuffer()), img = await d.embedPng(sig.url), pages = d.getPages(); for (const s of spots) for (const [i, p] of pages.entries()) { if (!every && i !== s.page) continue; const { width, height, turn, at } = shown(p), w = s.w * width, h = (w * sig.h) / sig.w, y = Math.max(0, height * (1 - s.y) - h); p.drawImage(img, { ...at(s.x * width, y), width: w, height: h, rotate: degrees(turn) }); } setOut({ blob: await pdfToBlob(d), name: `${baseName(file.name)}-signed.pdf` }); }
    catch (e) { console.warn(e); setErr(pdfTrouble(e, t, t('pdf.opFailed'))); } finally { setBusy(false); }
  };
  return (
    <div className="field" style={{ gap: 12 }}>
      <DropZone accept="application/pdf,.pdf" label={t('pdf.dropOne')} detail={count ? t('pdf.pageCount', { count }) : undefined} />
      {(broken || err) && <div className="notice warn" role="alert">{broken || err}</div>}
      {making ? <>
        <div className="row" role="group" aria-label={t('q.sg.how')} style={{ gap: 8 }}>{(['draw', 'type', 'photo'] as const).map((w) => <button key={w} type="button" className={w === way ? 'btn btn-sm' : 'btn-ghost btn-sm'} aria-pressed={w === way} onClick={() => setWay(w)}>{t(`q.sg.${w}` as MessageKey)}</button>)}</div>
        {way === 'draw' && <Pad key={fresh} ink={INKS[ink]} onInk={(c) => setDraft(trimmed(c))} />}
        {way === 'type' && <label className="field"><span className="field-label">{t('q.sg.name')}</span><input className="input" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} /></label>}
        {way === 'photo' && <><button type="button" className="btn-ghost" style={{ justifySelf: 'start' }} onClick={() => chooser.current?.click()}>{t('q.sg.choose')}</button><input ref={chooser} type="file" accept="image/*,.heic" className="hide" onChange={(e) => { void open(e.target.files?.[0]); e.target.value = ''; }} /><p className="quick-note">{t('q.sg.paper')}</p></>}
        {bad && <div className="notice warn" role="alert">{bad}</div>}{way !== 'draw' && draft && <img className="sig-kept" src={draft.url} alt={t('common.preview')} />}
        <div className="row"><div style={{ width: 130 }}><Select label={t('q.pic.colour')} value={ink} onChange={setInk}><option value="black">{t('q.sg.black')}</option><option value="blue">{t('q.sg.blue')}</option></Select></div><label className="row quick-tick"><input type="checkbox" checked={keep} onChange={(e) => setKeep(e.target.checked)} /><span>{t('q.sg.keep')}</span></label></div>
        <div className="row"><button type="button" className="btn" disabled={!draft} onClick={use}>{t('q.sg.use')}</button>{way === 'draw' && <button type="button" className="btn-ghost" disabled={!draft} onClick={() => { setFresh(fresh + 1); setDraft(null); }}><IconEraser size={17} /> {t('q.sg.clear')}</button>}{sig && <button type="button" className="btn-ghost" onClick={() => setMaking(false)}>{t('snd.cancel')}</button>}</div>
      </> : sig && <div className="row"><img className="sig-kept" src={sig.url} alt={t('q.sg.mine')} /><button type="button" className="btn-ghost btn-sm" onClick={() => { setMaking(true); setDraft(null); }}>{t('q.sg.other')}</button><button type="button" className="btn-ghost btn-sm" onClick={() => { try { localStorage.removeItem(KEEP); } catch { /* none was kept */ } setSig(null); setSpots([]); setMaking(true); first.current = null; }}>{t('q.sg.forget')}</button></div>}
      {doc && <div ref={box} className="sig-page" hidden={making}><canvas ref={view} role="img" aria-label={t('pdf.pageN', { number: page + 1 })} />
        {sig && size && here.map((s) => <div key={s.id} className="sig-on" role="application" tabIndex={0} aria-label={t('q.sg.mine')} style={{ left: `${s.x * 100}%`, top: `${s.y * 100}%`, width: `${s.w * 100}%`, height: `${high(s) * 100}%` }} onPointerDown={(e) => down(e, s, false)} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onKeyDown={(e) => key(e, s)}><img src={sig.url} alt="" draggable={false} /><button type="button" aria-label={t('common.remove')} onPointerDown={(e) => e.stopPropagation()} onClick={() => setSpots(spots.filter((q) => q.id !== s.id))}><X size={15} /></button><i onPointerDown={(e) => down(e, s, true)} onPointerMove={move} onPointerUp={up} onPointerCancel={up} /></div>)}</div>}
      {doc && sig && !making && <>
        <div className="row pg-tools">
          {count > 1 && <span className="pg-step"><button type="button" className="btn-ghost btn-sm" aria-label={t('sm.before')} disabled={!page} onClick={() => setPage(page - 1)}><IconChevronLeft size={18} /></button>{t('sm.page-of', { n: page + 1, count })}<button type="button" className="btn-ghost btn-sm" aria-label={t('sm.next')} disabled={page >= count - 1} onClick={() => setPage(page + 1)}><IconChevronRight size={18} /></button></span>}
          <button type="button" className="btn-ghost btn-sm" onClick={() => place(sig, size)}><IconPlus size={17} /> {t('q.sg.add')}</button>{count > 1 && <label className="row quick-tick"><input type="checkbox" checked={every} onChange={(e) => setEvery(e.target.checked)} /><span>{t('q.sg.every')}</span></label>}
        </div>
        <p className="quick-note">{t('q.sg.note')}</p>
        <div className="row"><button type="button" className="btn" disabled={busy || !spots.length} onClick={() => void run()}>{busy ? t('common.working') : t('q.sg.save')}</button>{out && <button type="button" className="dl-link" onClick={() => triggerDownload(out.blob, out.name)}><Download size={16} /> {t('common.download', { name: out.name })} · {formatBytes(out.blob.size)}</button>}</div>
      </>}
    </div>
  );
};
type Size = { w: number; h: number };
