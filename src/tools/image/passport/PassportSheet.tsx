import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Download } from 'lucide-react';
import { DropZone } from '../../../components/DropZone';
import type { ToolContextProps } from '../../../types/tool';
import { useI18n, type MessageKey } from '../../../i18n';
import { baseName, triggerDownload } from '../../../utils/format';
import { canvasToBlob, decodeImageToCanvas } from '../../../utils/imageCodecs';
import { useResult } from '../../parts/files';
import { numberIn } from '../../parts/quick';
import { Select } from '../../parts/Select';
import { dots, layout, PAPERS, part, PHOTOS, withDpi, type Paper, type PhotoSize, type Sheet, type Size, type View } from './sheet';
import './passport.css';

const START: View = { zoom: 1, x: 0.5, y: 0.42 }, PT = 72 / 25.4;
/** The photo at its size in print. */
function photoOf(pic: HTMLCanvasElement, size: Size, view: View): HTMLCanvasElement {
  const c = document.createElement('canvas'), g = c.getContext('2d')!, p = part(pic, size, view); c.width = dots(size[0]); c.height = dots(size[1]); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.imageSmoothingQuality = 'high'; g.drawImage(pic, p.x, p.y, p.w, p.h, 0, 0, c.width, c.height); return c;
}
function draw(sheet: Sheet, photo: HTMLCanvasElement, to: HTMLCanvasElement, scale = 1) {
  const g = to.getContext('2d')!, at = (mm: number) => Math.round(dots(mm) * scale), w = at(sheet.photo[0]), h = at(sheet.photo[1]); to.width = at(sheet.paper[0]); to.height = at(sheet.paper[1]); g.imageSmoothingQuality = 'high'; g.fillStyle = '#fff'; g.fillRect(0, 0, to.width, to.height);
  // A hairline round each photo to cut along.
  g.strokeStyle = '#b5b5b5'; g.lineWidth = Math.max(1, Math.round(2 * scale)); for (const [x, y] of sheet.at) { g.drawImage(photo, at(x), at(y), w, h); g.strokeRect(at(x), at(y), w, h); }
}

/** The photo is moved into its frame, and the finished sheet shows beside it straight away. */
export const PassportSheetTool: React.FC<ToolContextProps> = ({ attachedFiles }) => {
  const { t } = useI18n(), file = attachedFiles[0] ?? null, [pic, setPic] = useResult<HTMLCanvasElement | null>(file, null), [err, setErr] = useResult(file, ''), [view, setView] = useResult<View>(file, START);
  const [size, setSize] = useState<PhotoSize>('35x45'), [own, setOwn] = useState(['35', '45']), [paper, setPaper] = useState<Paper>('4x6'), [busy, setBusy] = useState(false), frame = useRef<HTMLCanvasElement>(null), page = useRef<HTMLCanvasElement>(null), grip = useRef<{ x: number; y: number; from: View } | null>(null);
  useEffect(() => { if (file) decodeImageToCanvas(file).then(setPic).catch((e) => { console.warn(e); setErr(t('daw.unreadable', { name: file.name })); }); }, [file]);
  const photo = useMemo<Size>(() => (size === 'own' ? [numberIn(own[0]) || 0, numberIn(own[1]) || 0] : PHOTOS[size]), [size, own]), sheet = useMemo(() => layout(photo, paper), [photo, paper]);
  useEffect(() => {
    if (!pic || !sheet) return; const one = photoOf(pic, photo, view), f = frame.current!, g = f.getContext('2d')!; f.width = one.width; f.height = one.height; g.drawImage(one, 0, 0); draw(sheet, one, page.current!, 0.4);
  }, [pic, sheet, photo, view]);
  const move = (e: React.PointerEvent) => { const s = grip.current; if (!s || !pic) return; const box = frame.current!.getBoundingClientRect(), p = part(pic, photo, s.from), x = (p.x + p.w / 2 - ((e.clientX - s.x) / box.width) * p.w) / pic.width, y = (p.y + p.h / 2 - ((e.clientY - s.y) / box.height) * p.h) / pic.height; hold({ ...s.from, x, y }); };
  /** Kept to where it can really go, or dragging back would first have to undo what went too far. */
  const hold = (v: View) => { const p = part(pic!, photo, v); setView({ zoom: v.zoom, x: (p.x + p.w / 2) / pic!.width, y: (p.y + p.h / 2) / pic!.height }); };
  const nudge = (e: React.KeyboardEvent) => { const by = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!by || !pic) return; e.preventDefault(); const p = part(pic, photo, view); hold({ ...view, x: (p.x + p.w / 2 + by[0] * p.w * 0.02) / pic.width, y: (p.y + p.h / 2 + by[1] * p.h * 0.02) / pic.height }); };
  const save = async (as: 'jpg' | 'pdf') => {
    if (!pic || !sheet) return; setBusy(true);
    try {
      const c = document.createElement('canvas'); draw(sheet, photoOf(pic, photo, view), c); const jpg = withDpi(new Uint8Array(await (await canvasToBlob(c, 'image/jpeg', 0.95)).arrayBuffer())), name = `${baseName(file!.name)}-${size === 'own' ? photo.join('x') : size}-sheet.${as}`;
      if (as === 'jpg') return triggerDownload(new Blob([jpg as BlobPart], { type: 'image/jpeg' }), name);
      const { PDFDocument, PrintScaling } = await import('pdf-lib'), doc = await PDFDocument.create(), w = sheet.paper[0] * PT, h = sheet.paper[1] * PT; doc.addPage([w, h]).drawImage(await doc.embedJpg(jpg), { x: 0, y: 0, width: w, height: h });
      // Asks the printer window for the real size instead of "fit to page".
      doc.catalog.getOrCreateViewerPreferences().setPrintScaling(PrintScaling.None); triggerDownload(new Blob([(await doc.save()) as BlobPart], { type: 'application/pdf' }), name);
    } catch (e) { console.warn(e); setErr(t('q.pass.failed')); } finally { setBusy(false); }
  };
  const small = pic && sheet ? part(pic, photo, view).w < dots(photo[0]) * 0.6 : false;
  return (
    <div className="field" style={{ gap: 12 }}>
      <DropZone accept="image/*,.heic,.heif" label={t('img.dropPassport')} />
      {err && <div className="notice warn" role="alert">{err}</div>}
      <div className="grid-2">
        <label className="field"><span className="field-label">{t('q.pass.size')}</span><Select label={t('q.pass.size')} value={size} onChange={setSize}>{[...Object.keys(PHOTOS), 'own'].map((s) => <option key={s} value={s}>{t(`q.pass.${s}` as MessageKey)}</option>)}</Select></label>
        <label className="field"><span className="field-label">{t('q.pass.paper')}</span><Select label={t('q.pass.paper')} value={paper} onChange={setPaper}>{Object.keys(PAPERS).map((p) => <option key={p} value={p}>{t(`q.paper.${p}` as MessageKey)}</option>)}</Select></label>
        {size === 'own' && ([['q.pass.width', 0], ['q.pass.height', 1]] as const).map(([k, i]) => <label key={k} className="field"><span className="field-label">{t(k)}</span><input className="input" inputMode="decimal" value={own[i]} onChange={(e) => setOwn(own.map((x, n) => (n === i ? e.target.value : x)))} /></label>)}
      </div>
      {!sheet && <div className="notice warn" role="alert">{t('q.pass.tooBig')}</div>}
      {pic && sheet && <div className="pass">
        <div className="pass-photo">
          <div className="pass-frame" style={{ aspectRatio: `${photo[0]} / ${photo[1]}` }} role="application" tabIndex={0} aria-label={t('q.pass.move')} onKeyDown={nudge} onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); grip.current = { x: e.clientX, y: e.clientY, from: view }; }} onPointerMove={move} onPointerUp={() => { grip.current = null; }} onPointerCancel={() => { grip.current = null; }}><canvas ref={frame} /><i aria-hidden /></div>
          <label className="field"><span className="field-label">{t('q.pass.zoom')}</span><input type="range" min={1} max={4} step={0.01} value={view.zoom} onChange={(e) => hold({ ...view, zoom: Number(e.target.value) })} /></label>
          <p className="quick-note">{t('q.pass.move')}</p>
        </div>
        <figure className="pass-sheet"><canvas ref={page} role="img" aria-label={t('img.passportAlt')} /><figcaption className="quick-note">{t('q.pass.count', { count: sheet.at.length })}</figcaption></figure>
      </div>}
      {small && <div className="notice warn" role="status">{t('q.pass.small')}</div>}
      {pic && sheet && <div className="row"><button type="button" className="btn" disabled={busy} onClick={() => void save('jpg')}><Download size={16} /> {t('common.download', { name: 'JPG' })}</button><button type="button" className="btn-ghost" disabled={busy} onClick={() => void save('pdf')}><Download size={16} /> {t('common.download', { name: 'PDF' })}</button></div>}
      {pic && sheet && <p className="quick-note">{t('q.pass.print')}</p>}
    </div>
  );
};
