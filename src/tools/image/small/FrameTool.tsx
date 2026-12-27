import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Download } from 'lucide-react';
import { DropZone } from '../../../components/DropZone';
import { useI18n, type MessageKey } from '../../../i18n';
import type { ToolContextProps } from '../../../types/tool';
import { baseName, formatBytes, triggerDownload } from '../../../utils/format';
import { FORMAT_META, encodeCanvas, type OutputFormat } from '../../../utils/imageCodecs';
import { Color } from '../../parts/Color';
import { Select } from '../../parts/Select';
import { useFiles, useResult } from '../../parts/files';
import { framed, type Frame } from './bench';
import { photoOf, smaller } from './photo';
import './photo.css';

const PLAIN: Frame = { round: 0, edge: 0, foot: 0, edgeColour: '#ffffff', shade: 0, room: 0, ground: null, square: false };
const STYLES: [string, MessageKey, Frame][] = [
  ['round', 'ph.rounded', { ...PLAIN, round: 8 }], ['circle', 'ph.circle', { ...PLAIN, round: 50, square: true }], ['border', 'ph.border-look', { ...PLAIN, edge: 5 }], ['shadow', 'ph.shadow', { ...PLAIN, round: 4, shade: 30, room: 14 }],
  ['polaroid', 'ph.polaroid', { ...PLAIN, edge: 5, foot: 14, shade: 24, room: 12, square: true }], ['card', 'ph.card', { ...PLAIN, round: 6, edge: 3, shade: 24, room: 14, ground: '#d8e8f5' }],
];
const KINDS: OutputFormat[] = ['png', 'webp', 'jpeg'];

/** Round corners, a border and a shadow for one photo or many. */
export const FrameTool: React.FC<ToolContextProps> = ({ attachedFiles }) => {
  const { t } = useI18n(), [files] = useFiles(attachedFiles), file = files[0] ?? null, [photo, setPhoto] = useResult<{ small: HTMLCanvasElement; w: number; h: number } | null>(file, null), [err, setErr] = useResult(files, '');
  const [style, setStyle] = useState('round'), [f, setF] = useState<Frame>(STYLES[0][2]), [fmt, setFmt] = useState<OutputFormat>('png'), [quality, setQuality] = useState(92), [busy, setBusy] = useState(''), job = useRef(0), view = useRef<HTMLCanvasElement>(null);
  const state = useMemo(() => ({}), [files, f, fmt, quality]), [out, setOut] = useResult<{ blob: Blob; name: string } | null>(state, null);
  useEffect(() => { job.current++; setBusy(''); }, [state]); useEffect(() => () => { job.current++; }, []);
  const open = async (x: File) => { if (!x.size) throw new Error(t('sm.empty')); const c = await photoOf(x); if (!c.width || !c.height) throw new Error(); return c; };
  useEffect(() => { if (!file) return; let off = false; setErr(''); void open(file).then((c) => { if (!off) setPhoto({ small: smaller(c, 900), w: c.width, h: c.height }); }).catch((e) => { console.warn(e); if (!off) setErr(t('daw.unreadable', { name: file.name })); }); return () => { off = true; }; }, [file]);
  useEffect(() => { if (!photo) return; let off = false; const id = setTimeout(() => void framed(photo.small, f).then((c) => { const v = view.current; if (off || !v) return; v.width = c.width; v.height = c.height; v.getContext('2d')!.drawImage(c, 0, 0); v.dataset.ready = String(Number(v.dataset.ready ?? 0) + 1); }).catch((e) => { console.warn(e); setErr(t('img.conversionFailed')); }), 20); return () => { off = true; clearTimeout(id); }; }, [photo, f]);
  const save = async () => {
    const ask = ++job.current, gone = () => job.current !== ask, done: { blob: Blob; name: string }[] = [], failed: string[] = []; setErr(''); setBusy(' ');
    for (const [i, x] of files.entries()) { if (files.length > 1) setBusy(`${i + 1} / ${files.length}`); await new Promise((ok) => setTimeout(ok, 20)); if (gone()) return; try { const c = await framed(await open(x), f), blob = await encodeCanvas(c, fmt, quality, '#ffffff'); if (gone()) return; const name = (n: number) => `${baseName(x.name)}-framed${n > 1 ? `-${n}` : ''}.${FORMAT_META[fmt].ext}`; let n = 1; while (done.some((d) => d.name === name(n))) n++; done.push({ blob, name: name(n) }); } catch (e) { console.warn(e); failed.push(t('daw.unreadable', { name: x.name })); } }
    setErr(failed.join('\n')); setBusy(''); if (!done.length) return; if (done.length === 1) return setOut(done[0]); const { default: Zip } = await import('jszip'), z = new Zip(); done.forEach((d) => z.file(d.name, d.blob)); const blob = await z.generateAsync({ type: 'blob' }); if (!gone()) setOut({ blob, name: 'framed.zip' });
  };
  const put = (p: Partial<Frame>) => setF({ ...f, ...p }), slide = (name: MessageKey, k: 'round' | 'edge' | 'foot' | 'shade' | 'room', max: number) => <label className="field"><span className="field-label">{t(name)} ({f[k]}%)</span><input type="range" min={0} max={max} step={0.5} value={f[k]} aria-valuetext={`${f[k]}%`} onChange={(e) => put({ [k]: Number(e.target.value) })} /></label>;
  return (
    <div className="field pho" style={{ gap: 12 }}>
      <DropZone accept="image/*" multiple label={t('ph.drop')} detail={photo && files.length === 1 ? `${photo.w} × ${photo.h}` : undefined} />
      {err && <div className="notice warn" role="alert">{err}</div>}
      {photo && <div className="pho-view"><canvas ref={view} role="img" aria-label={file!.name} /></div>}
      <div className="pho-picks" role="group" aria-label={t('snd.style')}>{STYLES.map(([id, name, x]) => <button key={id} type="button" className={`btn-ghost btn-sm${id === style ? ' btn-ye' : ''}`} aria-pressed={id === style} onClick={() => { setStyle(id); setF(x); }}>{t(name)}</button>)}</div>
      <div className="grid-3">
        {slide('ph.corners', 'round', 50)}{slide('ph.border', 'edge', 25)}{slide('ph.foot', 'foot', 40)}{slide('ph.shadow', 'shade', 100)}{slide('ph.room', 'room', 50)}
        {f.edge + f.foot > 0 && <div className="field"><span className="field-label">{t('ph.border-colour')}</span><Color label={t('ph.border-colour')} value={f.edgeColour} onChange={(edgeColour) => put({ edgeColour })} /></div>}
        <div className="field"><span className="field-label">{t('ph.shape')}</span><Select label={t('ph.shape')} value={f.square ? 1 : 0} onChange={(v) => put({ square: !!v })}><option value={0}>{t('ph.as-it-is')}</option><option value={1}>{t('ph.square')}</option></Select></div>
        <div className="field"><span className="field-label">{t('ph.behind')}</span><Select label={t('ph.behind')} value={f.ground ? 1 : 0} onChange={(v) => put({ ground: v ? '#ffffff' : null })}><option value={0}>{t('ph.see-through')}</option><option value={1}>{t('ph.a-colour')}</option></Select></div>
        {f.ground && <div className="field"><span className="field-label">{t('ph.a-colour')}</span><Color label={t('ph.a-colour')} value={f.ground} onChange={(ground) => put({ ground })} /></div>}
        <div className="field"><span className="field-label">{t('snd.save-as')}</span><Select label={t('snd.save-as')} value={fmt} onChange={setFmt}>{KINDS.map((x) => <option key={x} value={x}>{FORMAT_META[x].label === 'JPEG' ? 'JPG' : FORMAT_META[x].label}</option>)}</Select></div>
        {FORMAT_META[fmt].lossy && <label className="field"><span className="field-label">{t('snd.quality')} ({quality}%)</span><input type="range" min={10} max={100} value={quality} onChange={(e) => setQuality(Number(e.target.value))} /></label>}
      </div>
      <div className="row">
        <button type="button" className="btn" disabled={!files.length || !!busy} onClick={() => void save()}>{busy ? `${t('common.working')} ${busy.trim()}` : files.length > 1 ? t('ph.save-all', { count: files.length }) : t('sm.export', { format: fmt === 'jpeg' ? 'JPG' : FORMAT_META[fmt].label })}</button>
        {busy && files.length > 1 && <button type="button" className="btn-ghost" onClick={() => { job.current++; setBusy(''); }}>{t('snd.cancel')}</button>}
        {out && <button type="button" className="dl-link" onClick={() => triggerDownload(out.blob, out.name)}><Download size={15} /> {t('common.download', { name: out.name })} ({formatBytes(out.blob.size)})</button>}
      </div>
    </div>
  );
};
