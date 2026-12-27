import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, ChevronLeft, ChevronRight, Dices, Download, Eye, RotateCcw } from 'lucide-react';
import { DropZone } from '../../../components/DropZone';
import { useI18n, type I18n, type MessageKey } from '../../../i18n';
import type { ToolContextProps } from '../../../types/tool';
import { baseName, formatBytes, triggerDownload } from '../../../utils/format';
import { FORMAT_META, encodeCanvas, type OutputFormat } from '../../../utils/imageCodecs';
import { fromHsva, toHsva } from '../../../ui/ColorPicker';
import { Color } from '../../parts/Color';
import { Select } from '../../parts/Select';
import { useFiles, useResult } from '../../parts/files';
import { nodeDial, named, readCube, restOf, type CurveId, type Lut, type Pt } from '../../video/nodes';
import { Curve } from './Curve';
import { behind, colourAt, develop, photoOf, seenOf, smaller } from './photo';
import { RECIPES, greyOf, keyOf, nodesOf, startOf, type Knob, type Pick, type Recipe, type Seen, type Values } from './recipes';
import './photo.css';

const word = (t: I18n['t'], s: string) => t(`ph.${s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}` as MessageKey);
const RAW = '.dng,.cr2,.cr3,.crw,.nef,.nrw,.arw,.srf,.sr2,.raf,.orf,.rw2,.pef,.srw,.3fr,.fff,.erf,.kdc,.dcr,.mrw,.iiq,.rwl', KINDS: OutputFormat[] = ['jpeg', 'png', 'webp', 'avif'];
/** Saved as what it was, where that is something a browser can write well. */
const same = (f: File): OutputFormat => { const e = f.name.split('.').pop()!.toLowerCase(); return /^jpe?g$/.test(e) || /^hei[cf]$/.test(e) ? 'jpeg' : e === 'webp' ? 'webp' : e === 'avif' ? 'avif' : 'png'; };
interface Photo { full: HTMLCanvasElement; small: HTMLCanvasElement; seen: Seen }

/** A small picture of the photo in one of the styles. */
const Swatch: React.FC<{ photo: Photo; pick: Pick }> = ({ photo, pick }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => { let on = true; const id = setTimeout(() => { const c = ref.current; if (!on || !c) return; try { const s = smaller(photo.small, 180), made = develop(s, nodesOf(pick, startOf(pick)), 1); c.width = made.width; c.height = made.height; c.getContext('2d')!.drawImage(made, 0, 0); } catch { /* the photo itself says what is wrong */ } }, 60); return () => { on = false; clearTimeout(id); }; }, [photo, pick]);
  return <canvas ref={ref} width={90} height={60} aria-hidden />;
};

/** One small photo tool, whichever recipe it is opened with: put photos in, turn a few knobs, save them. */
export const PhotoTool: React.FC<ToolContextProps> = ({ attachedFiles, preset }) => {
  const { t } = useI18n(), r: Recipe = RECIPES[preset!.photo as string], [files] = useFiles(attachedFiles), [turn, setTurn] = useState(0), file = files[Math.min(turn, files.length - 1)] ?? null;
  const [photo, setPhoto] = useResult<Photo | null>(file, null), [err, setErr] = useResult(files, ''), [bad, setBad] = useResult(file, '');
  const [picked, setPicked] = useState(r.picks[0].id), pick = r.picks.find((p) => p.id === picked)!, [touched, setTouched] = useState<Record<string, Values>>({}), mine = touched[picked];
  const [lut, setLut] = useState<Lut | null>(null), [curves, setCurves] = useState<Partial<Record<CurveId, Pt[]>>>({}), [curve, setCurve] = useState<CurveId>('y'), [chance, setChance] = useState(1);
  const [fmt, setFmt] = useState<OutputFormat | 'same'>(r.jpeg ? 'jpeg' : r.behind ? 'png' : 'same'), [quality, setQuality] = useState(92), [back, setBack] = useState('none'), [scene, setScene] = useState<{ name: string; c: HTMLCanvasElement } | null>(null);
  const [open, setOpen] = useState(false), [plain, setPlain] = useState(false), [busy, setBusy] = useState(''), job = useRef(0), view = useRef<HTMLCanvasElement>(null), drag = useRef(false);
  useEffect(() => () => { job.current++; }, []);

  const base = useMemo(() => startOf(pick), [pick]);
  /** What a photo's dials stand at: the style's own, what was worked out from the photo, then what the person turned. */
  const valuesFor = (seen: Seen | null): Values => ({ ...base, ...(seen && pick.auto ? pick.auto(seen) : {}), ...mine }), v = useMemo(() => valuesFor(photo?.seen ?? null), [base, mine, photo]);
  const graph = (x: Values) => nodesOf(pick, x, { ...(r.curves && Object.keys(curves).length && { curves }), ...(lut && { lut }) });
  const finish = (c: HTMLCanvasElement) => (!r.behind || back === 'none' ? c : back === 'scene' ? (scene ? behind(c, scene.c) : c) : behind(c, back));
  const state = useMemo(() => ({}), [files, picked, mine, lut, curves, chance, fmt, quality, back, scene]), [out, setOut] = useResult<{ blob: Blob; name: string } | null>(state, null);
  useEffect(() => { job.current++; setBusy(''); }, [state]);

  useEffect(() => {
    if (!file) return; let off = false; setBad('');
    void (async () => { try { if (!file.size) throw new Error(t('sm.empty')); const full = await photoOf(file); if (off) return; if (!full.width || !full.height) throw new Error(); const small = smaller(full, 1400); setPhoto({ full, small, seen: seenOf(small) }); } catch (e) { console.warn(e); if (!off) setBad(t('daw.unreadable', { name: file.name })); } })();
    return () => { off = true; };
  }, [file]);

  // The picture on the screen, made anew at the next frame after a change.
  useEffect(() => {
    if (!photo) return; const id = requestAnimationFrame(() => {
      const c = view.current; if (!c) return; try { const made = plain ? photo.small : finish(develop(photo.small, graph(v), chance)); if (c.width !== made.width || c.height !== made.height) { c.width = made.width; c.height = made.height; } const g = c.getContext('2d')!; g.clearRect(0, 0, c.width, c.height); g.drawImage(made, 0, 0); c.dataset.ready = String(Number(c.dataset.ready ?? 0) + 1); }
      catch (e) { console.warn(e); setErr(t('ph.no-graphics')); }
    }); return () => cancelAnimationFrame(id);
  }, [photo, v, lut, curves, chance, plain, back, scene, pick]);

  const put = (more: Values) => setTouched((o) => ({ ...o, [picked]: { ...o[picked], ...more } })), rest = (q: Knob) => nodeDial(named('x', q.dial)), read = (q: Knob) => v[keyOf(q)] ?? rest(q).reset;
  const turned = (q: Knob, x: number): Values => Object.fromEntries([q.dial, ...(q.also ?? [])].map((dial) => [keyOf({ ...q, dial }), x]));
  const knob = (q: Knob) => { const d = rest(q), min = q.min ?? d.min, max = q.max ?? d.max, x = read(q), scale = d.scale ?? 1, unit = d.unit ?? '', text = `${(x * scale).toFixed(d.digits ?? (scale >= 100 ? 0 : 2)).replace(/^-(0(\.0+)?)$/, '$1')}${unit}`, name = word(t, q.name);
    return <label key={keyOf(q)} className="field"><span className="field-label">{name} ({text})</span><input type="range" aria-valuetext={text} min={min} max={max} step={d.step ?? (max - min) / 200} value={Math.min(max, Math.max(min, x))} onChange={(e) => put(turned(q, Number(e.target.value)))} onDoubleClick={() => put(Object.fromEntries([q.dial, ...(q.also ?? [])].map((dial) => { const key = keyOf({ ...q, dial }); return [key, base[key] ?? d.reset]; })))} /></label>; };
  const hue = pick.hue ? v[`0:${pick.hue}`] ?? rest({ at: 0, dial: pick.hue, name: '' }).reset : 0;

  const press = (e: React.PointerEvent) => {
    const c = view.current!, b = c.getBoundingClientRect(), x = Math.min(1, Math.max(0, (e.clientX - b.left) / b.width)), y = Math.min(1, Math.max(0, (e.clientY - b.top) / b.height)), wide = c.width / c.height, hold = (id: string, n: number) => { const d = nodeDial(named('x', id)); return Math.min(d.max, Math.max(d.min, n)); };
    if (pick.dip && e.type === 'pointerdown') { const [red, g, bl] = colourAt(photo!.small, x, y); if (pick.dip === 'grey') put(greyOf(red, g, bl)); else { const h = toHsva(`#${[red, g, bl].map((n) => Math.round(n).toString(16).padStart(2, '0')).join('')}`); put({ [`0:${pick.hue}`]: h.h }); } return; }
    if (pick.spot) put({ [`${pick.spot[0]}:${pick.spot[1]}`]: hold(pick.spot[1], (x - 0.5) * wide), [`${pick.spot[0]}:${pick.spot[2]}`]: hold(pick.spot[2], y - 0.5) });
    if (pick.level) { const [at, dial, angle] = pick.level, a = ((v[`${at}:${angle}`] ?? 0) * Math.PI) / 180; put({ [`${at}:${dial}`]: hold(dial, (y - 0.5) * Math.cos(a) - (x - 0.5) * wide * Math.sin(a)) }); }
  };
  const openLut = async (f?: File) => { if (!f) return; setErr(''); try { setLut(readCube(await f.text(), baseName(f.name))); } catch (e) { console.warn(e); setErr(t('ph.bad-lut', { name: f.name })); } };
  const openScene = async (f?: File) => { if (!f) return; setErr(''); try { setScene({ name: f.name, c: await photoOf(f) }); setBack('scene'); } catch { setErr(t('daw.unreadable', { name: f.name })); } };

  const save = async () => {
    const ask = ++job.current, gone = () => job.current !== ask, failed: string[] = [], done: { blob: Blob; name: string }[] = []; setErr(''); setBusy(' ');
    for (const [i, f] of files.entries()) {
      if (files.length > 1) setBusy(`${i + 1} / ${files.length}`); await new Promise((ok) => setTimeout(ok, 20)); if (gone()) return;
      try {
        const own = f === file && photo ? photo.full : await photoOf(f); if (gone()) return; const kind = fmt === 'same' ? same(f) : fmt, made = finish(develop(own, graph(valuesFor(f === file && photo ? photo.seen : pick.auto ? seenOf(own) : null)), chance)), blob = await encodeCanvas(made, kind, quality, '#ffffff'); if (gone()) return;
        let name = `${baseName(f.name)}-${r.tag}.${FORMAT_META[kind].ext}`; for (let n = 2; done.some((d) => d.name === name); n++) name = `${baseName(f.name)}-${r.tag}-${n}.${FORMAT_META[kind].ext}`; done.push({ blob, name });
      } catch (e) { console.warn(e); failed.push((e as Error).message === 'graphics' ? t('ph.no-graphics') : t('daw.unreadable', { name: f.name })); }
    }
    const tell = () => { if (failed.length) setErr([...new Set(failed)].join('\n')); setBusy(''); }; if (done.length < 2) { tell(); if (done.length) setOut(done[0]); return; } const { default: Zip } = await import('jszip'), z = new Zip(); done.forEach((d) => z.file(d.name, d.blob)); const blob = await z.generateAsync({ type: 'blob' }); if (gone()) return; tell(); setOut({ blob, name: `${r.tag}.zip` });
  };

  const kind = fmt === 'same' ? (file ? same(file) : 'png') : fmt, lossy = files.some((f) => FORMAT_META[fmt === 'same' ? same(f) : fmt].lossy), big = photo && Math.max(photo.full.width, photo.full.height) > 8192, hint = pick.dip === 'grey' ? 'ph.press-grey' : pick.dip ? 'ph.press-colour' : pick.spot || pick.level ? 'ph.press-place' : null, ready = !!files.length && (!r.lut || !!lut);
  return (
    <div className="field pho" style={{ gap: 12 }}>
      <DropZone accept={r.raw ? `${RAW},image/*` : 'image/*'} multiple label={t(r.raw ? 'ph.drop-raw' : 'ph.drop')} detail={photo ? `${photo.full.width} × ${photo.full.height}` : undefined} />
      {(err || bad) && <div className="notice warn" role="alert">{[bad, err].filter(Boolean).join('\n')}</div>}
      {photo && <>
        <div className="pho-view">
          <canvas ref={view} className={hint ? 'is-live' : ''} role="img" aria-label={file!.name} style={{ aspectRatio: `${photo.small.width} / ${photo.small.height}` }} onPointerDown={(e) => { if (e.button || !hint) return; e.currentTarget.setPointerCapture(e.pointerId); drag.current = true; press(e); }} onPointerMove={(e) => { if (drag.current) press(e); }} onPointerUp={() => { drag.current = false; }} onPointerCancel={() => { drag.current = false; }} />
          <div className="pho-bar">
            {files.length > 1 && <><button type="button" aria-label={t('ph.photo-before')} disabled={!turn} onClick={() => setTurn(turn - 1)}><ChevronLeft size={16} /></button><span>{t('sm.page-of', { n: Math.min(turn, files.length - 1) + 1, count: files.length })}</span><button type="button" aria-label={t('ph.next-photo')} disabled={turn >= files.length - 1} onClick={() => setTurn(turn + 1)}><ChevronRight size={16} /></button></>}
            <button type="button" className="pho-eye" aria-pressed={plain} onPointerDown={() => setPlain(true)} onPointerUp={() => setPlain(false)} onPointerLeave={() => setPlain(false)} onBlur={() => setPlain(false)} onKeyDown={(e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); setPlain(true); } }} onKeyUp={() => setPlain(false)}><Eye size={15} /> {t('ph.hold')}</button>
          </div>
        </div>
        {hint && <p className="pho-hint">{t(hint)}</p>}
        {big && <div className="notice" role="status">{t('ph.too-big', { side: 8192 })}</div>}
      </>}
      {r.lut && <div className="row"><label className="btn-ghost pho-file">{lut ? lut.name : t('ph.choose-lut')}<input type="file" accept=".cube" className="hide" aria-label={t('ph.choose-lut')} onChange={(e) => { void openLut(e.target.files?.[0]); e.target.value = ''; }} /></label></div>}
      {r.picks.length > 1 && <div className={r.shown && photo ? 'pho-looks' : 'pho-picks'} role="group" aria-label={t('snd.style')}>{r.picks.map((p) => <button key={p.id} type="button" className={r.shown && photo ? 'pho-look' : `btn-ghost btn-sm${p.id === picked ? ' btn-ye' : ''}`} aria-pressed={p.id === picked} onClick={() => setPicked(p.id)}>{r.shown && photo && <Swatch photo={photo} pick={p} />}<span>{word(t, p.name)}</span></button>)}</div>}
      {r.curves && <><div className="pho-picks" role="group" aria-label={t('ph.curve')}>{(['y', 'r', 'g', 'b'] as CurveId[]).map((c, i) => <button key={c} type="button" className={`btn-ghost btn-sm${c === curve ? ' btn-ye' : ''}`} aria-pressed={c === curve} onClick={() => setCurve(c)}>{t((['ph.light', 'ph.red', 'ph.green', 'ph.blue'] as const)[i])}</button>)}</div><Curve id={curve} label={t('ph.curve')} points={curves[curve] ?? restOf(curve)} seen={photo?.seen ?? null} onChange={(p) => setCurves({ ...curves, [curve]: p })} /></>}
      <div className="grid-3">
        {pick.hue && <div className="field"><span className="field-label">{t('ph.this-colour')}</span><Color label={t('ph.this-colour')} value={fromHsva({ h: hue, s: 1, v: 0.9, a: 1 })} onChange={(c) => put({ [`0:${pick.hue}`]: toHsva(c).h })} /></div>}
        {pick.knobs.map(knob)}
        {r.behind && <div className="field"><span className="field-label">{t('ph.behind')}</span><Select label={t('ph.behind')} value={back === 'none' || back === 'scene' ? back : 'colour'} onChange={(x) => setBack(x === 'colour' ? '#ffffff' : x)}><option value="none">{t('ph.see-through')}</option><option value="colour">{t('ph.a-colour')}</option><option value="scene">{t('ph.a-picture')}</option></Select></div>}
        {r.behind && back === 'scene' && <div className="field"><span className="field-label">{t('ph.a-picture')}</span><label className="btn-ghost pho-file">{scene?.name ?? t('ph.choose-picture')}<input type="file" accept="image/*" className="hide" aria-label={t('ph.choose-picture')} onChange={(e) => { void openScene(e.target.files?.[0]); e.target.value = ''; }} /></label></div>}
        {r.behind && back.startsWith('#') && <div className="field"><span className="field-label">{t('ph.a-colour')}</span><Color label={t('ph.a-colour')} value={back} onChange={setBack} /></div>}
      </div>
      {pick.more && <div className="field"><button type="button" className="btn-ghost btn-sm pho-more" aria-expanded={open} onClick={() => setOpen(!open)}><ChevronDown size={15} /> {t('snd.more')}</button>{open && <div className="grid-3">{pick.more.map(knob)}</div>}</div>}
      <div className="grid-3">
        <div className="field"><span className="field-label">{t('snd.save-as')}</span><Select label={t('snd.save-as')} value={fmt} onChange={setFmt}>{!r.jpeg && <option value="same">{t('ph.same')}</option>}{KINDS.map((x) => <option key={x} value={x}>{FORMAT_META[x].label === 'JPEG' ? 'JPG' : FORMAT_META[x].label}</option>)}</Select></div>
        {lossy && <label className="field"><span className="field-label">{t('snd.quality')} ({quality}%)</span><input type="range" min={10} max={100} value={quality} onChange={(e) => setQuality(Number(e.target.value))} /></label>}
      </div>
      <div className="row">
        <button type="button" className="btn" disabled={!ready || !!busy} onClick={() => void save()}>{busy ? `${t('common.working')} ${busy.trim()}` : files.length > 1 ? t('ph.save-all', { count: files.length }) : t('sm.export', { format: kind === 'jpeg' ? 'JPG' : FORMAT_META[kind].label })}</button>
        {busy && files.length > 1 && <button type="button" className="btn-ghost" onClick={() => { job.current++; setBusy(''); }}>{t('snd.cancel')}</button>}
        {pick.chance && photo && <button type="button" className="btn-ghost" onClick={() => setChance(chance + 1.37)}><Dices size={15} /> {t('ph.another')}</button>}
        {(mine || Object.keys(curves).length > 0) && <button type="button" className="btn-ghost" onClick={() => { setTouched(({ [picked]: _, ...o }) => o); setCurves({}); }}><RotateCcw size={15} /> {t('ph.reset')}</button>}
        {out && <button type="button" className="dl-link" onClick={() => triggerDownload(out.blob, out.name)}><Download size={15} /> {t('common.download', { name: out.name })} ({formatBytes(out.blob.size)})</button>}
      </div>
    </div>
  );
};
