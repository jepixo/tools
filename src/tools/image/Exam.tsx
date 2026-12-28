import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Download } from 'lucide-react';
import { DropZone } from '../../components/DropZone';
import type { ToolContextProps } from '../../types/tool';
import { useI18n } from '../../i18n';
import { baseName, formatBytes, triggerDownload } from '../../utils/format';
import { canvasToBlob, decodeImageToCanvas, flattenCanvas } from '../../utils/imageCodecs';
import { useResult } from '../parts/files';
import { More, Num, numberIn, within } from '../parts/quick';
import { Select } from '../parts/Select';
import { sheet, whitened } from './draw';
import { part, type Size, type View } from './passport/sheet';
import { fitBytes, padded } from './size';
import './pictures.css';

type What = 'photo' | 'signature';
/** What most Indian exam and job forms ask for. The form in hand has the last word. */
const ASKS: Record<What, { w: string; h: string; from: string; to: string }> = { photo: { w: '200', h: '230', from: '20', to: '50' }, signature: { w: '140', h: '60', from: '10', to: '20' } };
const START: View = { zoom: 1, x: 0.5, y: 0.42 };

/** A photo or a signature at the size and between the kilobytes that a form asks for. */
export const ExamTool: React.FC<ToolContextProps> = ({ attachedFiles }) => {
  const { t, intlLocale } = useI18n(), file = attachedFiles[0] ?? null, [pic, setPic] = useResult<HTMLCanvasElement | null>(file, null), [view, setView] = useResult<View>(file, START), [what, setWhat] = useState<What>('photo'), [ask, setAsk] = useState(ASKS.photo), [clean, setClean] = useState(false), [name, setName] = useState(''), [date, setDate] = useState(''), [err, setErr] = useResult(file, ''), frame = useRef<HTMLCanvasElement>(null), grip = useRef<{ x: number; y: number; from: View } | null>(null);
  useEffect(() => { if (file) decodeImageToCanvas(file).then((c) => { setPic(c); if (c.width > c.height * 1.6 && what === 'photo') choose('signature'); }).catch((e) => { console.warn(e); setErr(t('daw.unreadable', { name: file.name })); }); }, [file]);
  const choose = (w: What) => { setWhat(w); setAsk(ASKS[w]); setClean(w === 'signature'); setView({ ...START, y: w === 'photo' ? START.y : 0.5 }); };
  const size = useMemo<Size>(() => [Math.round(within(ask.w, 0, 4000)), Math.round(within(ask.h, 0, 4000))], [ask.w, ask.h]), from = Math.max(0, numberIn(ask.from) || 0), to = Math.max(0, numberIn(ask.to) || 0), wrong = size[0] < 10 || size[1] < 10 || to < 1 || from >= to;
  const base = useMemo(() => (pic && clean ? whitened(pic, 0.7) : pic), [pic, clean]);
  /** What the form gets: the part in the frame, and the name and date under it. */
  const shot = useMemo(() => {
    if (!base || size[0] < 10 || size[1] < 10) return null; const [w, h] = size, c = sheet(w, h), g = c.getContext('2d')!, lines = [name.trim(), date && new Date(`${date}T12:00`).toLocaleDateString('en-GB').replaceAll('/', '-')].filter(Boolean), strip = lines.length ? Math.round(h * (lines.length > 1 ? 0.19 : 0.12)) : 0, p = part(base, [w, h - strip], view); g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.imageSmoothingQuality = 'high'; g.drawImage(base, p.x, p.y, p.w, p.h, 0, 0, w, h - strip);
    if (strip) { const step = strip / lines.length; g.fillStyle = '#000'; g.textAlign = 'center'; g.textBaseline = 'middle'; lines.forEach((l, i) => { let px = step * 0.78; const font = () => { g.font = `600 ${px}px Mitr, "Noto Sans Devanagari", "Noto Sans Tamil", "Noto Sans Malayalam", system-ui, sans-serif`; return g.measureText(l).width; }; const wide = font(); if (wide > w * 0.96) { px *= (w * 0.96) / wide; font(); } g.fillText(l, w / 2, h - strip + step * (i + 0.52)); }); } return c;
  }, [base, size, view, name, date]);
  const [out, setOut] = useResult<{ blob: Blob; fits: boolean } | null>(shot && !wrong ? shot : null, null), key = `${from} ${to}`, [made, setMade] = useState('');
  useEffect(() => { const f = frame.current; if (!f || !shot) return; f.width = shot.width; f.height = shot.height; f.getContext('2d')!.drawImage(shot, 0, 0); }, [shot]);
  useEffect(() => {
    if (!shot || wrong) return; let off = false; const id = setTimeout(async () => {
      try { const flat = flattenCanvas(shot, '#ffffff'), r = await fitBytes((_, q) => canvasToBlob(flat, 'image/jpeg', q / 100), to * 1024, { lossy: true, scale: false, from: 100 }); let blob: Blob = r.made; if (r.fits && blob.size < from * 1024) blob = new Blob([padded(new Uint8Array(await blob.arrayBuffer()), Math.ceil(from * 1024) + 64) as BlobPart], { type: 'image/jpeg' }); if (!off) { setOut({ blob, fits: r.fits }); setMade(key); } } catch (e) { console.warn(e); if (!off) setErr(t('img.conversionFailed')); }
    }, 120); return () => { off = true; clearTimeout(id); };
  }, [shot, key]);
  const hold = (v: View) => { if (!base) return; const p = part(base, size, v); setView({ zoom: v.zoom, x: (p.x + p.w / 2) / base.width, y: (p.y + p.h / 2) / base.height }); }, move = (e: React.PointerEvent) => { const s = grip.current; if (!s || !base) return; const b = frame.current!.getBoundingClientRect(), p = part(base, size, s.from); hold({ ...s.from, x: (p.x + p.w / 2 - ((e.clientX - s.x) / b.width) * p.w) / base.width, y: (p.y + p.h / 2 - ((e.clientY - s.y) / b.height) * p.h) / base.height }); };
  const nudge = (e: React.KeyboardEvent) => { const by = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!by) return; e.preventDefault(); hold({ ...view, x: view.x + by[0] * 0.01, y: view.y + by[1] * 0.01 }); }, up = () => { grip.current = null; };
  const box = (k: keyof typeof ask, label: string) => <Num label={label} value={ask[k]} onChange={(s) => setAsk({ ...ask, [k]: s })} decimal={k === 'from' || k === 'to'} />, now = made === key ? out : null;
  return (
    <div className="field" style={{ gap: 12 }}>
      <DropZone accept="image/*,.heic,.heif" label={t('q.exam.drop')} />
      {err && <div className="notice warn" role="alert">{err}</div>}
      <div className="exam">
        {pic && size[0] >= 10 && size[1] >= 10 && <div className="exam-shot">
          <div className="exam-frame" style={{ aspectRatio: `${size[0]} / ${size[1]}` }} role="application" tabIndex={0} aria-label={t('q.pass.move')} onKeyDown={nudge} onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); grip.current = { x: e.clientX, y: e.clientY, from: view }; }} onPointerMove={move} onPointerUp={up} onPointerCancel={up}><canvas ref={frame} /></div>
          {now && <span className="exam-made" role="status"><b>{formatBytes(now.blob.size)}</b> · {size[0]} × {size[1]}</span>}
          <label className="field"><span className="field-label">{t('q.pass.zoom')}</span><input type="range" min={1} max={4} step={0.01} value={view.zoom} onChange={(e) => hold({ ...view, zoom: Number(e.target.value) })} /></label>
        </div>}
        <div className="field" style={{ gap: 12 }}>
          <div className="field"><span className="field-label">{t('q.exam.what')}</span><Select label={t('q.exam.what')} value={what} onChange={choose}><option value="photo">{t('q.exam.photo')}</option><option value="signature">{t('q.exam.signature')}</option></Select></div>
          <div className="quick-pair">{box('w', t('q.pic.width'))}{box('h', t('q.pic.height'))}</div>
          <div className="quick-pair">{box('from', t('q.exam.from'))}{box('to', t('q.exam.to'))}</div>
          <p className="quick-note">{t('q.exam.check')}</p>
          <label className="row quick-tick"><input type="checkbox" checked={clean} onChange={(e) => setClean(e.target.checked)} /><span>{t('q.exam.white')}</span></label>
          <More label={t('q.exam.under')}><div className="quick-pair"><label className="field"><span className="field-label">{t('q.exam.name')}</span><input className="input" value={name} onChange={(e) => setName(e.target.value)} /></label><label className="field"><span className="field-label">{t('q.exam.date')}</span><input className="input" type="date" lang={intlLocale} value={date} onChange={(e) => setDate(e.target.value)} /></label></div></More>
        </div>
      </div>
      {wrong && <div className="notice warn" role="alert">{t('q.exam.wrong')}</div>}
      {now && !now.fits && <div className="notice warn" role="alert">{t('q.exam.tight', { kb: to })}</div>}
      {pic && <div className="row"><button type="button" className="dl-link" disabled={!now?.fits || wrong} onClick={() => now && triggerDownload(now.blob, `${baseName(file!.name)}-${size.join('x')}.jpg`)}><Download size={16} /> {t('common.download', { name: 'JPG' })}{now && !wrong && ` · ${formatBytes(now.blob.size)}`}</button></div>}
    </div>
  );
};
