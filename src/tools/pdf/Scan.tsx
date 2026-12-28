import React, { useContext, useEffect, useMemo, useRef, useState } from 'react';
import { PDFDocument } from 'pdf-lib';
import { Download } from 'lucide-react';
import { IconCamera, IconChevronLeft, IconChevronRight, IconRotateClockwise2 } from '@tabler/icons-react';
import { DropZone } from '../../components/DropZone';
import { IntakeContext } from '../../components/intake';
import type { ToolContextProps } from '../../types/tool';
import { useI18n } from '../../i18n';
import { baseName, formatBytes, pdfToBlob, triggerDownload } from '../../utils/format';
import { decodeImageToCanvas } from '../../utils/imageCodecs';
import { classifyFile } from '../../utils/matcher';
import { FileOrder } from '../parts/FileOrder';
import { pictureIn } from '../parts/asPdf';
import { useFiles, useResult } from '../parts/files';
import { pdfTrouble } from '../parts/pdfPages';
import { Select } from '../parts/Select';
import { scaled, turned, whitened } from '../image/draw';
import { corners, flatSize, flattened, wholeOf, type Quad } from './paper';
import { PAPERS } from './pages';
import '../image/pictures.css';
import '../parts/quick.css';
import './pages.css';

type Look = 'clean' | 'bw' | 'photo';
interface Sheet { /** Corners as shares of the photo. */ quad: Quad; found: boolean; turn: number }
const MOST = 2600, share = (q: Quad, w: number, h: number) => q.map((p) => ({ x: p.x / w, y: p.y / h })) as Quad;
const pixels = (c: HTMLCanvasElement) => c.getContext('2d', { willReadFrequently: true })!.getImageData(0, 0, c.width, c.height);
/** The paper in a photo, or the whole photo where none stands out. */
function find(c: HTMLCanvasElement): Sheet { const s = scaled(c, Math.min(1, 260 / Math.max(c.width, c.height))), q = corners(pixels(s).data, s.width, s.height); return { quad: share(q ?? wholeOf(s.width, s.height), s.width, s.height), found: !!q, turn: 0 }; }
/** The sheet by itself: straight, turned the right way, and white. */
function sheetOf(c: HTMLCanvasElement, s: Sheet, look: Look, most: number): HTMLCanvasElement {
  const q = s.quad.map((p) => ({ x: p.x * c.width, y: p.y * c.height })) as Quad, { w, h } = flatSize(q, most), o = document.createElement('canvas'); o.width = w; o.height = h; const g = o.getContext('2d', { willReadFrequently: true })!, img = g.createImageData(w, h); img.data.set(flattened(pixels(c), q, w, h)); g.putImageData(img, 0, 0);
  let r = look === 'photo' ? o : whitened(o, look === 'bw' ? 0.85 : 0.55); if (s.turn || look === 'bw') r = turned(r, { deg: s.turn, flipH: false, flipV: false, gray: look === 'bw' }); return r;
}
const small = async (f: File) => { const c = await decodeImageToCanvas(f); return scaled(c, Math.min(1, MOST / Math.max(c.width, c.height))); };

/** Photos of paper as a clean PDF: the sheet is found, laid straight and made white. */
export const ScanTool: React.FC<ToolContextProps> = ({ attachedFiles }) => {
  const { t } = useI18n(), intake = useContext(IntakeContext), [files, setFiles] = useFiles(attachedFiles), [at, setAt] = useState(0), file = files[Math.min(at, files.length - 1)] ?? null, isPdf = !!file && classifyFile(file) === 'pdf', [sheets, setSheets] = useState(() => new Map<File, Sheet>()), sheet = file ? sheets.get(file) : undefined;
  const [pic, setPic] = useResult<HTMLCanvasElement | null>(file, null), [bad, setBad] = useResult(file, ''), [look, setLook] = useState<Look>('clean'), [edit, setEdit] = useState(false), camera = useRef<HTMLInputElement>(null), view = useRef<HTMLCanvasElement>(null), box = useRef<HTMLDivElement>(null), held = useRef(-1);
  const state = useMemo(() => ({}), [files, sheets, look]), [out, setOut] = useResult<{ blob: Blob; name: string; pages: number } | null>(state, null), [err, setErr] = useResult(state, ''), [busy, setBusy] = useState('');
  useEffect(() => { if (!file || isPdf) return; let off = false; small(file).then((c) => { if (off) return; setPic(c); setSheets((m) => (m.has(file) ? m : new Map(m).set(file, find(c)))); }).catch((e) => { console.warn(e); if (!off) setBad(t('daw.unreadable', { name: file.name })); }); return () => { off = true; }; }, [file]);
  useEffect(() => { const v = view.current; if (!v || !pic || !sheet) return; const c = edit ? scaled(pic, Math.min(1, 1100 / Math.max(pic.width, pic.height))) : sheetOf(pic, sheet, look, 1100); v.width = c.width; v.height = c.height; v.getContext('2d')!.drawImage(c, 0, 0); }, [pic, edit, look, edit ? null : sheet]);
  const change = (p: Partial<Sheet>) => { if (file && sheet) setSheets(new Map(sheets).set(file, { ...sheet, ...p })); }, put = (i: number, x: number, y: number) => change({ quad: sheet!.quad.map((q, k) => (k === i ? { x: Math.min(1, Math.max(0, x)), y: Math.min(1, Math.max(0, y)) } : q)) as Quad });
  const move = (e: React.PointerEvent) => { if (held.current < 0) return; const b = box.current!.getBoundingClientRect(); put(held.current, (e.clientX - b.left) / b.width, (e.clientY - b.top) / b.height); };
  const run = async () => {
    setBusy(' '); setErr(''); setOut(null); let name = '';
    try {
      const pdf = await PDFDocument.create();
      for (const [i, f] of files.entries()) {
        name = f.name; setBusy(`${i + 1} / ${files.length}`); await new Promise((ok) => setTimeout(ok)); if (classifyFile(f) === 'pdf') { const src = await PDFDocument.load(await f.arrayBuffer()); (await pdf.copyPages(src, src.getPageIndices())).forEach((p) => pdf.addPage(p)); continue; }
        const c = f === file && pic ? pic : await small(f), s = sheetOf(c, sheets.get(f) ?? find(c), look, 2200), img = await pictureIn(pdf, s, Infinity, look === 'photo' ? 0.85 : 0.72), side = img.width > img.height, tall = Math.max(img.width, img.height) / Math.min(img.width, img.height), [a, b] = Math.abs(tall - 11 / 8.5) < 0.04 ? PAPERS.Letter : PAPERS.A4, fits = Math.abs(tall / (b / a) - 1) < 0.02;
        // Real paper fills its page. A receipt or a card gets a page of its own shape.
        const long = fits ? b : Math.min(b, Math.max(img.width, img.height) * 0.5), w = fits ? (side ? b : a) : side ? long : long / tall, h = fits ? (side ? a : b) : side ? long / tall : long; pdf.addPage([w, h]).drawImage(img, { x: 0, y: 0, width: w, height: h });
      }
      setOut({ blob: await pdfToBlob(pdf), name: `${baseName(files[0].name)}-scan.pdf`, pages: pdf.getPageCount() });
    } catch (e) { console.warn(e); setErr(`${name}: ${pdfTrouble(e, t, t('pdf.mergeFailed'))}`); } finally { setBusy(''); }
  };
  const step = (by: number) => { setAt(Math.min(files.length - 1, Math.max(0, Math.min(at, files.length - 1) + by))); };
  return (
    <div className="field" style={{ gap: 12 }}>
      <DropZone accept="image/*,.heic,.heif,application/pdf,.pdf" multiple label={t('q.sc.drop')} />
      {!files.length && <button type="button" className="btn" style={{ justifySelf: 'start' }} onClick={() => camera.current?.click()}><IconCamera size={18} /> {t('q.sc.camera')}</button>}
      <input ref={camera} type="file" accept="image/*" capture="environment" className="hide" onChange={(e) => { const f = [...(e.target.files ?? [])]; e.target.value = ''; if (f.length) intake?.add(f); }} />
      {bad && <div className="notice warn" role="alert">{bad}</div>}
      {pic && sheet && <>
        <div ref={box} className="cut scan" data-edit={edit || undefined}><canvas ref={view} role="img" aria-label={t('common.preview')} />
          {edit && <><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden><path fillRule="evenodd" d={`M0 0H100V100H0Z M${sheet.quad.map((p) => `${p.x * 100} ${p.y * 100}`).join('L')}Z`} /></svg>
            {sheet.quad.map((p, i) => <i key={i} role="slider" tabIndex={0} aria-label={t(`q.pic.p.${(['tl', 'tr', 'br', 'bl'] as const)[i]}`)} aria-valuenow={Math.round(p.x * 100)} aria-valuetext={`${Math.round(p.x * 100)}, ${Math.round(p.y * 100)}`} style={{ left: `${p.x * 100}%`, top: `${p.y * 100}%` }}
              onPointerDown={(e) => { e.preventDefault(); e.currentTarget.focus(); e.currentTarget.setPointerCapture(e.pointerId); held.current = i; }} onPointerMove={move} onPointerUp={() => { held.current = -1; }} onPointerCancel={() => { held.current = -1; }} onKeyDown={(e) => { const by = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (by) { e.preventDefault(); put(i, p.x + by[0] * 0.005, p.y + by[1] * 0.005); } }} />)}</>}</div>
        <div className="row pg-tools">
          {files.length > 1 && <span className="pg-step"><button type="button" className="btn-ghost btn-sm" aria-label={t('sm.before')} disabled={at <= 0} onClick={() => step(-1)}><IconChevronLeft size={18} /></button>{t('sm.page-of', { n: Math.min(at, files.length - 1) + 1, count: files.length })}<button type="button" className="btn-ghost btn-sm" aria-label={t('sm.next')} disabled={at >= files.length - 1} onClick={() => step(1)}><IconChevronRight size={18} /></button></span>}
          <button type="button" className="btn-ghost btn-sm" aria-pressed={edit} onClick={() => setEdit(!edit)}>{t(edit ? 'q.sc.done' : 'q.sc.corners')}</button>{edit ? <button type="button" className="btn-ghost btn-sm" onClick={() => change({ quad: wholeOf(1, 1) })}>{t('q.crop.whole')}</button> : <button type="button" className="btn-ghost btn-sm" aria-label={t('q.pic.right')} onClick={() => change({ turn: (sheet.turn + 90) % 360 })}><IconRotateClockwise2 size={18} /></button>}
          <button type="button" className="btn-ghost btn-sm" onClick={() => camera.current?.click()}><IconCamera size={18} /> {t('q.sc.more')}</button>
        </div>
        {!sheet.found && !edit && <p className="quick-note">{t('q.sc.unsure')}</p>}
        <div className="field" style={{ maxWidth: 320 }}><span className="field-label">{t('q.sc.look')}</span><Select label={t('q.sc.look')} value={look} onChange={setLook}><option value="clean">{t('q.sc.clean')}</option><option value="bw">{t('q.sc.bw')}</option><option value="photo">{t('q.sc.photo')}</option></Select></div>
      </>}
      <FileOrder files={files} onOrder={setFiles} />
      {err && <div className="notice warn" role="alert">{err}</div>}
      {files.length > 0 && <div className="row">
        <button type="button" className="btn" disabled={!!busy || (files.length === 1 && !!bad)} onClick={() => void run()}>{busy ? `${t('pdf.building')} ${busy.trim()}` : t('q.sc.make', { count: files.length })}</button>
        {out && <button type="button" className="dl-link" onClick={() => triggerDownload(out.blob, out.name)}><Download size={16} /> {t('common.download', { name: out.name })} · {t('pdf.pageCount', { count: out.pages })} · {formatBytes(out.blob.size)}</button>}
      </div>}
    </div>
  );
};
