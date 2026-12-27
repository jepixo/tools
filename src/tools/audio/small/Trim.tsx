import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Download, Play, Square } from 'lucide-react';
import { DropZone } from '../../../components/DropZone';
import type { ToolContextProps } from '../../../types/tool';
import { useI18n } from '../../../i18n';
import { decodeAudioFile, drawWaveform, formatAudioTime, getAudioContext } from '../../../utils/audioCore';
import { baseName, formatBytes, triggerDownload } from '../../../utils/format';
import { HEARS, heard, mute } from '../../media/open';
import { useResult } from '../../parts/files';
import { More } from '../../parts/quick';
import { Select } from '../../parts/Select';
import { canSing } from '../../video/film';
import { cutTo, timeIn, timeOut } from './cut';
import { AS_WAV, HowFine, kindFor, SaveAs, saved, type Written } from './save';
import './small.css';

/** Plays a sound that was worked out, and says where it is. */
export function useEar(of: unknown) {
  const node = useRef<AudioBufferSourceNode | null>(null), [since, setSince] = useState<number | null>(null);
  const stop = () => { const n = node.current; node.current = null; try { n?.stop(); } catch { /* it had ended */ } setSince(null); };
  const play = async (b: AudioBuffer) => { stop(); const ctx = getAudioContext(); if (ctx.state === 'suspended') await ctx.resume(); const n = ctx.createBufferSource(); n.buffer = b; n.connect(ctx.destination); n.onended = () => { if (node.current === n) { node.current = null; setSince(null); } }; node.current = n; n.start(); setSince(ctx.currentTime); };
  useEffect(() => stop, [of]); return { since, play, stop };
}

/** Cuts a sound: keep a part, or take a part out. The ends are dragged on the wave or typed. */
export const TrimTool: React.FC<ToolContextProps> = ({ attachedFiles, initialQuery }) => {
  const { t } = useI18n(), file = attachedFiles[0] ?? null, [buf, setBuf] = useResult<AudioBuffer | null>(file, null), [err, setErr] = useResult(file, ''), whole = useMemo<[number, number]>(() => [0, buf?.duration ?? 0], [buf]), [part, setPart] = useResult(buf, whole), [typed, setTyped] = useState<{ i: 0 | 1; s: string } | null>(null);
  const [how, setHow] = useState<'keep' | 'drop'>('keep'), [fades, setFades] = useState<[number, number]>([0, 0]), [songs, setSongs] = useState<string[]>([]), [w, setW] = useState<Written>(AS_WAV), [busy, setBusy] = useState(false), wave = useRef<HTMLCanvasElement>(null), box = useRef<HTMLDivElement>(null), line = useRef<HTMLElement>(null), held = useRef<0 | 1 | null>(null), job = useRef(0);
  const state = useMemo(() => ({}), [buf, part, how, fades, w]), [out, setOut] = useResult<{ blob: Blob; name: string } | null>(state, null), { since, play, stop } = useEar(file), total = buf?.duration ?? 0, [a, z] = part;
  useEffect(() => { let on = true; void canSing().then((l) => on && setSongs(l)); return () => { on = false; job.current++; }; }, []);
  useEffect(() => {
    if (!file) return; let off = false; setErr('');
    void (async () => { try { const b = await decodeAudioFile(await heard(file)); if (!off) { setBuf(b); setHow('keep'); const l = await canSing(); if (!off) setW((x) => ({ ...x, ext: kindFor(file.name, l) })); } } catch (e) { console.warn(e); const none = await mute(file).catch(() => false); if (!off) setErr(t(none ? 'snd.none' : 'daw.unreadable', { name: file.name })); } })();
    return () => { off = true; };
  }, [file]);
  useEffect(() => { if (buf) drawWaveform(wave.current!, buf, { waveColor: '#3FC557', bgColor: '#1f1f1f' }); }, [buf]);
  const least = Math.min(0.01, total), put = (i: 0 | 1, s: number) => { setTyped(null); if (!Number.isFinite(s)) return; setPart(i ? [a, Math.min(total, Math.max(a + least, s))] : [Math.max(0, Math.min(z - least, s)), z]); };
  const at = (e: React.PointerEvent) => { const b = box.current!.getBoundingClientRect(); return Math.min(1, Math.max(0, (e.clientX - b.left) / b.width)) * total; };
  const down = (e: React.PointerEvent) => { if (!buf || e.button) return; e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId); const s = at(e); held.current = Math.abs(s - a) < Math.abs(s - z) || (a === z && s < a) ? 0 : 1; box.current!.querySelectorAll<HTMLElement>('[role=slider]')[held.current].focus({ preventScroll: true }); put(held.current, s); };
  const key = (e: React.KeyboardEvent, i: 0 | 1) => { const by = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key]; if (!by) return; e.preventDefault(); put(i, part[i] + by * (e.shiftKey ? 1 : 0.05)); };
  const result = () => cutTo(buf!, a, z, how === 'drop', fades[0], fades[1]);
  // The line runs along with what plays, over the part that is left out.
  useEffect(() => { const l = line.current; if (!l) return; l.hidden = since === null; if (since === null || !buf) return; let id = 0; const ctx = getAudioContext(), step = () => { let s = ctx.currentTime - since; s = how === 'keep' ? a + s : s < a ? s : s + (z - a); l.style.left = `${(Math.min(total, s) / total) * 100}%`; id = requestAnimationFrame(step); }; step(); return () => cancelAnimationFrame(id); }, [since]);
  useEffect(stop, [part, how, fades]);
  const save = async () => { if (!buf || !file) return; const ask = ++job.current; setBusy(true); setErr(''); await new Promise((ok) => setTimeout(ok, 20)); try { const blob = await saved(result(), w, () => job.current !== ask); if (job.current === ask) setOut({ blob, name: `${baseName(file.name)}-trimmed.${w.ext}` }); } catch (e) { console.warn(e); if (job.current === ask) setErr(t('img.conversionFailed')); } finally { if (job.current === ask) setBusy(false); } };
  const time = (i: 0 | 1, name: string) => <label className="field"><span className="field-label">{name}</span><input className="input" inputMode="text" value={typed?.i === i ? typed.s : timeOut(part[i])} onChange={(e) => setTyped({ i, s: e.target.value })} onBlur={() => typed?.i === i && put(i, timeIn(typed.s))} onKeyDown={(e) => { if (e.key === 'Enter' && typed?.i === i) put(i, timeIn(typed.s)); }} /></label>;
  const fade = (i: 0 | 1, name: 'au.fadeInS' | 'au.fadeOutS') => <label className="field"><span className="field-label">{t(name, { value: fades[i].toFixed(1) })}</span><input type="range" min={0} max={10} step={0.1} value={fades[i]} onChange={(e) => setFades(i ? [fades[0], Number(e.target.value)] : [Number(e.target.value), fades[1]])} /></label>, len = how === 'keep' ? z - a : total - (z - a), pc = (s: number) => `${total ? (s / total) * 100 : 0}%`;
  return (
    <div className="field snd" style={{ gap: 12 }}>
      <DropZone accept={HEARS} label={t('au.dropTrim')} detail={buf ? formatAudioTime(total) : undefined} />
      {err && <div className="notice warn" role="alert">{err}</div>}
      {buf && <>
        <div ref={box} className={`cut-wave${how === 'drop' ? ' is-drop' : ''}`} onPointerDown={down} onPointerMove={(e) => { if (held.current !== null) put(held.current, at(e)); }} onPointerUp={() => { held.current = null; }} onPointerCancel={() => { held.current = null; }}>
          <canvas ref={wave} width={1000} height={120} /><b style={{ left: 0, width: pc(a) }} /><b className="is-mid" style={{ left: pc(a), width: pc(z - a) }} /><b style={{ left: pc(z), right: 0 }} />
          {([0, 1] as const).map((i) => <i key={i} role="slider" tabIndex={0} aria-label={t(i ? 'q.snd.to' : 'q.snd.from')} aria-valuemin={0} aria-valuemax={Number(total.toFixed(2))} aria-valuenow={Number(part[i].toFixed(2))} aria-valuetext={timeOut(part[i])} style={{ left: pc(part[i]) }} onKeyDown={(e) => key(e, i)} />)}<u ref={line} hidden />
        </div>
        <div className="grid-3">{time(0, t('q.snd.from'))}{time(1, t('q.snd.to'))}<div className="field"><span className="field-label">{t('q.snd.part')}</span><Select label={t('q.snd.part')} value={how} onChange={setHow}><option value="keep">{t('q.snd.keep')}</option><option value="drop">{t('q.snd.drop')}</option></Select></div></div>
        <div className="grid-2">{fade(0, 'au.fadeInS')}{fade(1, 'au.fadeOutS')}</div>
        <div className="grid-3"><SaveAs w={w} onW={setW} songs={songs} /></div>
        <More><div className="grid-3"><HowFine w={w} onW={setW} /></div><button type="button" className="btn-ghost" style={{ justifySelf: 'start' }} onClick={() => { const from = how === 'keep' ? a : 0; setHow('keep'); setTyped(null); setPart([Math.min(from, Math.max(0, total - Math.min(30, total))), Math.min(total, Math.min(from, Math.max(0, total - Math.min(30, total))) + 30)]); setFades([0, 1.5]); }}>{t('q.snd.ringtone')}</button></More>
        <p className="quick-note" role="status">{t('q.snd.left', { time: timeOut(Math.max(0, len)) })}</p>
        <div className="row">
          <button type="button" className="btn-ghost" onClick={() => (since !== null ? stop() : void play(result()))}>{since !== null ? <Square size={15} /> : <Play size={15} />} {t(since !== null ? 'common.stop' : 'daw.play')}</button>
          <button type="button" className="btn" disabled={busy} onClick={() => void save()}>{t(busy ? 'au.rendering' : 'q.snd.cut')}</button>
          {out && <button type="button" className="dl-link" onClick={() => triggerDownload(out.blob, out.name)}><Download size={15} /> {t('common.download', { name: out.name })} ({formatBytes(out.blob.size)})</button>}
        </div>
      </>}
    </div>
  );
};
