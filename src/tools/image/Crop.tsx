import React, { useEffect, useRef, useState } from 'react';
import { Download } from 'lucide-react';
import { DropZone } from '../../components/DropZone';
import type { ToolContextProps } from '../../types/tool';
import { useI18n, type MessageKey } from '../../i18n';
import { baseName, triggerDownload } from '../../utils/format';
import { decodeImageToCanvas, encodeCanvas, FORMAT_META, type OutputFormat } from '../../utils/imageCodecs';
import { useResult } from '../parts/files';
import { Num, numberIn } from '../parts/quick';
import { Select } from '../parts/Select';
import { inside, pulled, shaped, SHAPES, type Cut, type CutShape } from './crop';
import { sheet } from './draw';
import './pictures.css';

const SIDES = ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'];
const at = (s: string) => ({ left: s.includes('w') ? '0%' : s.includes('e') ? '100%' : '50%', top: s.includes('n') ? '0%' : s.includes('s') ? '100%' : '50%', cursor: s === 'n' || s === 's' ? 'ns-resize' : s === 'e' || s === 'w' ? 'ew-resize' : s === 'nw' || s === 'se' ? 'nwse-resize' : 'nesw-resize' });

/** A frame that is dragged on the picture, by its middle, its edges or its corners. */
export const CutFrame: React.FC<{ pic: HTMLCanvasElement; cut: Cut; onCut: (c: Cut) => void; ratio: number; round?: boolean; label: string }> = ({ pic, cut, onCut, ratio, round, label }) => {
  const view = useRef<HTMLCanvasElement>(null), box = useRef<HTMLDivElement>(null), grip = useRef<{ x: number; y: number; side: string; from: Cut } | null>(null);
  useEffect(() => { const v = view.current!, k = Math.min(1, 1200 / Math.max(pic.width, pic.height)); v.width = Math.max(1, Math.round(pic.width * k)); v.height = Math.max(1, Math.round(pic.height * k)); const g = v.getContext('2d')!; g.imageSmoothingQuality = 'high'; g.drawImage(pic, 0, 0, v.width, v.height); }, [pic]);
  // Near an edge it changes the size, further in it moves. On a small frame that edge is thinner, or there would be no middle to hold.
  const sideAt = (e: React.PointerEvent) => { const b = e.currentTarget.getBoundingClientRect(), x = Math.min(18, b.width / 4), y = Math.min(18, b.height / 4); return `${e.clientY < b.top + y ? 'n' : e.clientY > b.bottom - y ? 's' : ''}${e.clientX < b.left + x ? 'w' : e.clientX > b.right - x ? 'e' : ''}`; };
  const down = (e: React.PointerEvent) => { if (e.button) return; e.preventDefault(); (e.currentTarget as HTMLElement).focus(); e.currentTarget.setPointerCapture(e.pointerId); grip.current = { x: e.clientX, y: e.clientY, side: sideAt(e), from: cut }; };
  const move = (e: React.PointerEvent) => { const g = grip.current; if (!g) return; const b = box.current!.getBoundingClientRect(), dx = ((e.clientX - g.x) / b.width) * pic.width, dy = ((e.clientY - g.y) / b.height) * pic.height; onCut(g.side ? pulled(g.from, g.side, dx, dy, pic, ratio) : inside({ ...g.from, x: g.from.x + dx, y: g.from.y + dy }, pic)); };
  // Arrows move the frame, and with Shift they change its size.
  const key = (e: React.KeyboardEvent) => { const by = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!by) return; e.preventDefault(); const step = Math.max(1, Math.round(Math.max(pic.width, pic.height) * (e.altKey ? 0 : 0.01))), dx = by[0] * step, dy = by[1] * step; onCut(e.shiftKey ? pulled(cut, by[0] ? 'e' : 's', dx, dy, pic, ratio) : inside({ ...cut, x: cut.x + dx, y: cut.y + dy }, pic)); };
  const up = () => { grip.current = null; }, pc = (n: number, of: number) => `${(n / of) * 100}%`;
  return <div ref={box} className="cut"><canvas ref={view} />
    <div className={`cut-box${round ? ' is-round' : ''}`} role="application" tabIndex={0} aria-label={label} style={{ left: pc(cut.x, pic.width), top: pc(cut.y, pic.height), width: pc(cut.w, pic.width), height: pc(cut.h, pic.height) }} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onKeyDown={key}>{!round && <u />}{SIDES.map((s) => <i key={s} data-side={s} style={at(s)} />)}</div>
  </div>;
};

/** Cuts a picture to a frame. The file keeps its format, and nothing else in it changes. */
export const CropImageTool: React.FC<ToolContextProps> = ({ attachedFiles }) => {
  const { t } = useI18n(), file = attachedFiles[0] ?? null, [pic, setPic] = useResult<HTMLCanvasElement | null>(file, null), [cut, setCut] = useResult<Cut | null>(file, null), [shape, setShape] = useState<CutShape>('free'), [typed, setTyped] = useState<{ w?: string; h?: string }>({}), [err, setErr] = useResult(file, ''), [busy, setBusy] = useState(false), [fmt, setFmt] = useState<'same' | 'jpeg' | 'png' | 'webp'>('same');
  useEffect(() => { if (file) decodeImageToCanvas(file).then((c) => { setPic(c); setCut(shaped(c, SHAPES[shape])); }).catch((e) => { console.warn(e); setErr(t('daw.unreadable', { name: file.name })); }); }, [file]);
  const ratio = SHAPES[shape], take = (c: Cut) => { setTyped({}); setCut(c); };
  const type = (k: 'w' | 'h', s: string) => { setTyped({ [k]: s }); const n = numberIn(s); if (!pic || !cut || !(n >= 1)) return; const want = k === 'w' ? { w: n, h: ratio ? n / ratio : cut.h } : { h: n, w: ratio ? n * ratio : cut.w }, r = Math.min(1, pic.width / want.w, pic.height / want.h), k2 = ratio ? r : 1; setCut(inside({ w: want.w * k2, h: want.h * k2, x: cut.x + (cut.w - want.w * k2) / 2, y: cut.y + (cut.h - want.h * k2) / 2 }, pic)); };
  const save = async () => {
    if (!pic || !cut || !file) return; setBusy(true); setErr('');
    try {
      const c = sheet(cut.w, cut.h), g = c.getContext('2d')!; if (shape === 'circle') { g.beginPath(); g.ellipse(cut.w / 2, cut.h / 2, cut.w / 2, cut.h / 2, 0, 0, Math.PI * 2); g.clip(); } g.drawImage(pic, cut.x, cut.y, cut.w, cut.h, 0, 0, cut.w, cut.h);
      // A circle has see-through corners, which a JPG cannot hold.
      const ext = /\.(\w+)$/.exec(file.name)?.[1].toLowerCase(), was: OutputFormat = ext === 'png' || ext === 'webp' ? ext : /^(jpe?g|jfif|heic|heif|avif)$/.test(ext ?? '') || file.type === 'image/jpeg' ? 'jpeg' : 'png', as: OutputFormat = shape === 'circle' && (fmt === 'jpeg' || (fmt === 'same' && was === 'jpeg')) ? 'png' : fmt === 'same' ? was : fmt;
      triggerDownload(await encodeCanvas(c, as, 95), `${baseName(file.name)}-cropped.${FORMAT_META[as].ext}`);
    } catch (e) { console.warn(e); setErr(t('img.conversionFailed')); } finally { setBusy(false); }
  };
  return (
    <div className="field" style={{ gap: 12 }}>
      <DropZone accept="image/*,.heic,.heif" label={t('img.dropCrop')} />
      {err && <div className="notice warn" role="alert">{err}</div>}
      {pic && cut && <>
        <CutFrame pic={pic} cut={cut} onCut={take} ratio={ratio} round={shape === 'circle'} label={t('q.crop.frame')} />
        <div className="grid-3">
          <div className="field"><span className="field-label">{t('q.pic.shape')}</span><Select label={t('q.pic.shape')} value={shape} onChange={(s: CutShape) => { setShape(s); take(shaped(pic, SHAPES[s], cut)); }}>{(Object.keys(SHAPES) as CutShape[]).map((s) => <option key={s} value={s}>{s === 'free' || s === 'circle' ? t(`q.crop.${s}` as MessageKey) : s}</option>)}</Select></div>
          <Num label={t('q.pic.width')} value={typed.w ?? String(cut.w)} onChange={(s) => type('w', s)} decimal={false} /><Num label={t('q.pic.height')} value={typed.h ?? String(cut.h)} onChange={(s) => type('h', s)} decimal={false} />
          <div className="field"><span className="field-label">{t('img.outputFormat')}</span><Select label={t('img.outputFormat')} value={fmt} onChange={setFmt}><option value="same">{t('q.pic.same')}</option><option value="jpeg">JPG</option><option value="png">PNG</option><option value="webp">WebP</option></Select></div>
        </div>
        <div className="row"><button type="button" className="btn" disabled={busy} onClick={() => void save()}><Download size={16} /> {t('q.crop.save')} · {cut.w} × {cut.h}</button><button type="button" className="btn-ghost" onClick={() => { setShape('free'); take(inside({ x: 0, y: 0, w: pic.width, h: pic.height }, pic)); }}>{t('q.crop.whole')}</button></div>
      </>}
    </div>
  );
};
