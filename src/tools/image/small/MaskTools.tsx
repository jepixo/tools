import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Download, Eye, RotateCcw, Undo2 } from 'lucide-react';
import { DropZone } from '../../../components/DropZone';
import { useI18n, type MessageKey } from '../../../i18n';
import type { ToolContextProps } from '../../../types/tool';
import { baseName, formatBytes, triggerDownload } from '../../../utils/format';
import { FORMAT_META, encodeCanvas, type OutputFormat } from '../../../utils/imageCodecs';
import { Color } from '../../parts/Color';
import { Select } from '../../parts/Select';
import { useResult } from '../../parts/files';
import { covered, drawMove, kept, mended, through, type Move, type Spot } from './bench';
import { behind, develop, photoOf, smaller } from './photo';
import './photo.css';

type Job = 'cut' | 'mend' | 'part';
type Way = 'smart-in' | 'smart-out' | 'exact-in' | 'exact-out' | 'colour' | 'box' | 'oval';
const WAYS: Record<Job, [Way, MessageKey][]> = { cut: [['smart-in', 'ph.keep-this'], ['smart-out', 'ph.take-away'], ['colour', 'ph.press-ground'], ['exact-in', 'ph.paint-back'], ['exact-out', 'ph.rub-out']], mend: [['exact-in', 'ph.brush'], ['box', 'ph.box'], ['oval', 'ph.oval']], part: [['box', 'ph.box'], ['oval', 'ph.oval'], ['exact-in', 'ph.brush'], ['exact-out', 'ph.rub-out']] };
const HINT: Record<Way, MessageKey> = { 'smart-in': 'ph.hint-keep', 'smart-out': 'ph.hint-away', colour: 'ph.hint-ground', 'exact-in': 'ph.hint-paint', 'exact-out': 'ph.hint-rub', box: 'ph.hint-drag', oval: 'ph.hint-drag' };
const TAG: Record<Job, string> = { cut: 'cutout', mend: 'cleaned', part: 'blurred' }, KINDS: OutputFormat[] = ['png', 'webp', 'jpeg'];
/** The same empty lists every time: a new one would look like a change and throw away the file that was just made. */
const UNTOUCHED: Move[] = [], UNMENDED: HTMLCanvasElement[] = [];
/** How finely what stays is found when the photo is saved. */
const FINE = 2600;

/** Works on a part of a photo: takes the background out, an object off, or blurs what nobody should see. */
export const MaskTool: React.FC<ToolContextProps> = ({ attachedFiles, preset }) => {
  const { t } = useI18n(), job = preset!.job as Job, file = attachedFiles[0] ?? null;
  const [photo, setPhoto] = useResult<{ full: HTMLCanvasElement; small: HTMLCanvasElement } | null>(file, null), [err, setErr] = useResult(file, ''), [moves, setMoves] = useResult(file, UNTOUCHED), [mends, setMends] = useResult(file, UNMENDED);
  const [whole, setWhole] = useState(false), [way, setWay] = useState<Way>(WAYS[job][0][0]), [size, setSize] = useState(job === 'cut' ? 4 : 6), [soft, setSoft] = useState(job === 'cut' ? 0 : 15), [wide, setWide] = useState(0), [reach, setReach] = useState(28);
  const [how, setHow] = useState<'blur' | 'blocks' | 'black'>('blur'), [much, setMuch] = useState(60), [back, setBack] = useState('none'), [scene, setScene] = useState<{ name: string; c: HTMLCanvasElement } | null>(null), [fmt, setFmt] = useState<OutputFormat>(job === 'cut' ? 'png' : 'jpeg'), [quality, setQuality] = useState(92);
  const [plain, setPlain] = useState(false), [busy, setBusy] = useState(false), [stroke, setStroke] = useState<Spot[] | null>(null), view = useRef<HTMLCanvasElement>(null), over = useRef<HTMLCanvasElement>(null), made = useRef<HTMLCanvasElement | null>(null);
  const state = useMemo(() => ({}), [file, moves, mends, whole, soft, wide, how, much, back, scene, fmt, quality]), [out, setOut] = useResult<{ blob: Blob; name: string } | null>(state, null);

  useEffect(() => {
    if (!file) return; let off = false; setErr(''); void (async () => { try { if (!file.size) throw new Error(); const full = await photoOf(file); if (off) return; if (!full.width || !full.height) throw new Error(); setPhoto({ full, small: smaller(full, 1200) }); } catch (e) { console.warn(e); if (!off) setErr(file.size ? t('daw.unreadable', { name: file.name }) : `${file.name}: ${t('sm.empty')}`); } })(); return () => { off = true; };
  }, [file]);

  const hazy = (c: HTMLCanvasElement) => { if (how === 'black') { const o = document.createElement('canvas'); o.width = c.width; o.height = c.height; const g = o.getContext('2d')!; g.fillStyle = '#000'; g.fillRect(0, 0, o.width, o.height); return o; } return develop(c, [how === 'blur' ? { id: 'n', fx: 'gauss', v: { 'f.gauss.size': 0.15 + (much / 100) * 0.85 } } : { id: 'n', fx: 'mosaic', v: { 'f.mosaic.size': 0.012 + (much / 100) * 0.09 } }]); };
  /** What the tool makes of a photo, of the size it is asked for. */
  const result = (c: HTMLCanvasElement): HTMLCanvasElement => {
    if (job === 'part') { if (!moves.length) return c; const mask = covered(smaller(c, FINE), moves, soft), twice = how === 'black' ? hazy(c) : hazy(hazy(c)); return behind(through(twice, mask), c); }
    const cut = through(c, kept(smaller(c, FINE), moves, { whole, soft, wide })); return back === 'none' ? cut : back === 'scene' ? (scene ? behind(cut, scene.c) : cut) : behind(cut, back);
  };
  const last = mends[mends.length - 1] ?? photo?.full ?? null;
  useEffect(() => {
    if (!photo) return; const id = setTimeout(() => { try { made.current = job === 'mend' ? smaller(last!, 1200) : result(photo.small); paint(); const c = view.current!; c.dataset.ready = String(Number(c.dataset.ready ?? 0) + 1); } catch (e) { console.warn(e); setErr(t((e as Error).message === 'graphics' ? 'ph.no-graphics' : 'img.conversionFailed')); } }, 30); return () => clearTimeout(id);
  }, [photo, moves, mends, whole, soft, wide, how, much, back, scene]);
  const paint = () => { const c = view.current, m = plain ? photo?.small : made.current; if (!c || !m) return; if (c.width !== m.width || c.height !== m.height) { c.width = m.width; c.height = m.height; } const g = c.getContext('2d')!; g.clearRect(0, 0, c.width, c.height); g.drawImage(m, 0, 0); };
  useEffect(paint, [plain]);
  // The stroke that is being made, over the photo.
  const step = (at: Spot[]): Move => { const s = size / 100; return way === 'colour' ? { kind: 'colour', at: at.slice(-1), reach } : way === 'box' || way === 'oval' ? { kind: way, at } : { kind: way.startsWith('smart') ? 'smart' : 'exact', out: way.endsWith('out'), size: s, at }; };
  useEffect(() => { const c = over.current; if (!c || !photo) return; c.width = photo.small.width; c.height = photo.small.height; if (!stroke || way === 'colour') return; const g = c.getContext('2d')!; drawMove(g, step(stroke)); g.globalCompositeOperation = 'source-in'; g.fillStyle = way.endsWith('out') ? '#e03030' : '#3fc557'; g.fillRect(0, 0, c.width, c.height); }, [stroke, photo]);

  const spot = (e: React.PointerEvent): Spot => { const b = view.current!.getBoundingClientRect(); return { x: Math.min(1, Math.max(0, (e.clientX - b.left) / b.width)), y: Math.min(1, Math.max(0, (e.clientY - b.top) / b.height)) }; };
  const done = () => {
    const at = stroke; setStroke(null); if (!at || !photo || ((way === 'box' || way === 'oval') && Math.hypot(at[0].x - at[at.length - 1].x, at[0].y - at[at.length - 1].y) < 0.01)) return; const m = step(at);
    if (job !== 'mend') { if (m.kind === 'colour' && !whole && !moves.length) setWhole(true); setMoves([...moves, m]); return; }
    setBusy(true); setTimeout(() => { try { setMends([...mends, mended(last!, [m])].slice(-8)); setMoves([...moves, m]); } catch (e) { console.warn(e); setErr(t('img.conversionFailed')); } setBusy(false); }, 30);
  };
  const undo = () => { if (job === 'mend') setMends(mends.slice(0, -1)); setMoves(moves.slice(0, -1)); };
  const openScene = async (f?: File) => { if (!f) return; setErr(''); try { setScene({ name: f.name, c: await photoOf(f) }); setBack('scene'); } catch { setErr(t('daw.unreadable', { name: f.name })); } };
  const save = async () => {
    if (!photo) return; setBusy(true); await new Promise((ok) => setTimeout(ok, 30));
    try { const c = job === 'mend' ? last! : result(photo.full), blob = await encodeCanvas(c, fmt, quality, '#ffffff'); setOut({ blob, name: `${baseName(file!.name)}-${TAG[job]}.${FORMAT_META[fmt].ext}` }); } catch (e) { console.warn(e); setErr(t((e as Error).message === 'graphics' ? 'ph.no-graphics' : 'img.conversionFailed')); } setBusy(false);
  };
  const slide = (name: MessageKey, v: number, on: (v: number) => void, min = 0, max = 100, unit = '') => <label className="field"><span className="field-label">{t(name)} ({v}{unit})</span><input type="range" min={min} max={max} value={v} aria-valuetext={`${v}${unit}`} onChange={(e) => on(Number(e.target.value))} /></label>;
  const brush = way !== 'colour' && way !== 'box' && way !== 'oval', touched = moves.length > 0 || whole;

  return (
    <div className="field pho" style={{ gap: 12 }}>
      <DropZone accept="image/*" label={t('ph.drop-one')} detail={photo ? `${photo.full.width} × ${photo.full.height}` : undefined} />
      {err && <div className="notice warn" role="alert">{err}</div>}
      {photo && <>
        <div className="pho-view">
          <div className="pho-stage"><canvas ref={view} className="is-live" role="img" aria-label={file!.name} style={{ aspectRatio: `${photo.small.width} / ${photo.small.height}` }} onPointerDown={(e) => { if (e.button || busy) return; e.currentTarget.setPointerCapture(e.pointerId); setStroke([spot(e)]); }} onPointerMove={(e) => { if (stroke) { const p = spot(e); setStroke((l) => l && [...l, p]); } }} onPointerUp={done} onPointerCancel={() => setStroke(null)} /><canvas ref={over} className="pho-over" aria-hidden /></div>
          <div className="pho-bar">
            <button type="button" aria-label={t('sm.undo')} disabled={!moves.length || (job === 'mend' && !mends.length)} onClick={undo}><Undo2 size={15} /></button>
            <button type="button" className="pho-eye" aria-pressed={plain} onPointerDown={() => setPlain(true)} onPointerUp={() => setPlain(false)} onPointerLeave={() => setPlain(false)} onBlur={() => setPlain(false)} onKeyDown={(e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); setPlain(true); } }} onKeyUp={() => setPlain(false)}><Eye size={15} /> {t('ph.hold')}</button>
          </div>
        </div>
        {job === 'part' && <div className="pho-picks" role="group" aria-label={t('ph.what-to-do')}>{([['blur', 'ph.blur-it'], ['blocks', 'ph.blocks-it'], ['black', 'ph.black-it']] as const).map(([k, name]) => <button key={k} type="button" className={`btn-ghost btn-sm${how === k ? ' btn-ye' : ''}`} aria-pressed={how === k} onClick={() => setHow(k)}>{t(name)}</button>)}</div>}
        <div className="pho-picks" role="group" aria-label={t('ph.tool')}>{WAYS[job].map(([k, name]) => <button key={k} type="button" className={`btn-ghost btn-sm${way === k ? ' btn-ye' : ''}`} aria-pressed={way === k} onClick={() => setWay(k)}>{t(name)}</button>)}{job === 'part' && <button type="button" className="btn-ghost btn-sm" onClick={() => setMoves([...moves, { kind: 'around' }])}>{t('ph.all-around')}</button>}</div>
        <p className="pho-hint" role="status">{busy ? t('common.working') : t(HINT[way])}</p>
        <div className="grid-3">
          {brush && slide('ph.brush-size', size, setSize, 1, 25)}
          {way === 'colour' && slide('ph.how-much-of-it', reach, setReach, 2, 100)}
          {job === 'part' && how !== 'black' && slide('ph.strength', much, setMuch, 5, 100)}
          {job !== 'mend' && slide('ph.softness', soft, setSoft)}
          {job === 'cut' && slide('ph.wider', wide, setWide, -50, 50)}
          {job === 'cut' && <div className="field"><span className="field-label">{t('ph.behind')}</span><Select label={t('ph.behind')} value={back === 'none' || back === 'scene' ? back : 'colour'} onChange={(x) => setBack(x === 'colour' ? '#ffffff' : x)}><option value="none">{t('ph.see-through')}</option><option value="colour">{t('ph.a-colour')}</option><option value="scene">{t('ph.a-picture')}</option></Select></div>}
          {job === 'cut' && back === 'scene' && <div className="field"><span className="field-label">{t('ph.a-picture')}</span><label className="btn-ghost pho-file">{scene?.name ?? t('ph.choose-picture')}<input type="file" accept="image/*" className="hide" aria-label={t('ph.choose-picture')} onChange={(e) => { void openScene(e.target.files?.[0]); e.target.value = ''; }} /></label></div>}
          {job === 'cut' && back.startsWith('#') && <div className="field"><span className="field-label">{t('ph.a-colour')}</span><Color label={t('ph.a-colour')} value={back} onChange={setBack} /></div>}
          <div className="field"><span className="field-label">{t('snd.save-as')}</span><Select label={t('snd.save-as')} value={fmt} onChange={setFmt}>{KINDS.map((x) => <option key={x} value={x}>{FORMAT_META[x].label === 'JPEG' ? 'JPG' : FORMAT_META[x].label}</option>)}</Select></div>
          {FORMAT_META[fmt].lossy && slide('snd.quality', quality, setQuality, 10, 100, '%')}
        </div>
      </>}
      <div className="row">
        <button type="button" className="btn" disabled={!photo || busy || (job !== 'cut' && !moves.length)} onClick={() => void save()}>{busy ? t('common.working') : t('sm.export', { format: fmt === 'jpeg' ? 'JPG' : FORMAT_META[fmt].label })}</button>
        {touched && <button type="button" className="btn-ghost" onClick={() => { setMoves([]); setMends([]); setWhole(false); }}><RotateCcw size={15} /> {t('ph.start-again')}</button>}
        {out && <button type="button" className="dl-link" onClick={() => triggerDownload(out.blob, out.name)}><Download size={15} /> {t('common.download', { name: out.name })} ({formatBytes(out.blob.size)})</button>}
      </div>
    </div>
  );
};
