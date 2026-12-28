import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Download, Play, Square } from 'lucide-react';
import { DropZone } from '../../../components/DropZone';
import type { ToolContextProps } from '../../../types/tool';
import { useI18n } from '../../../i18n';
import { decodeAudioFile, formatAudioTime } from '../../../utils/audioCore';
import { formatBytes, triggerDownload } from '../../../utils/format';
import { HEARS, heard } from '../../media/open';
import { FileOrder } from '../../parts/FileOrder';
import { useFiles, useResult } from '../../parts/files';
import { More } from '../../parts/quick';
import { Select } from '../../parts/Select';
import { canSing } from '../../video/film';
import { loudness, peakOf, toAmp } from '../dsp';
import { joined } from './cut';
import { AS_WAV, HowFine, kindFor, rated, SaveAs, saved, type Written } from './save';
import { useEar } from './Trim';
import './small.css';

type Between = 'fade' | 'none' | 'pause';
/** Sounds one after the other, in the order they are put in: faded over into each other, end to end, or with a pause. */
export const JoinTool: React.FC<ToolContextProps> = ({ attachedFiles }) => {
  const { t } = useI18n(), [files, setFiles] = useFiles(attachedFiles), [bufs, setBufs] = useState(() => new Map<File, AudioBuffer>()), [err, setErr] = useResult(files, ''), [between, setBetween] = useState<Between>('fade'), [secs, setSecs] = useState(1), [even, setEven] = useState(false);
  const [songs, setSongs] = useState<string[]>([]), [own, setOwn] = useState<Written | null>(null), [busy, setBusy] = useState(false), job = useRef(0), first = files[0]?.name ?? '', w: Written = own ?? { ...AS_WAV, ext: first ? kindFor(first, songs) : 'mp3' }, state = useMemo(() => ({}), [files, between, secs, even, w.ext, w.bits, w.rate, w.kbps]), [out, setOut] = useResult<{ blob: Blob; name: string } | null>(state, null), { since, play, stop } = useEar(state);
  const ready = files.length > 1 && files.every((f) => bufs.has(f)), gap = between === 'none' ? 0 : between === 'pause' ? secs : -secs;
  useEffect(() => { let on = true; void canSing().then((l) => on && setSongs(l)); return () => { on = false; job.current++; }; }, []);
  useEffect(() => {
    let off = false; const bad: string[] = [];
    void (async () => { for (const f of files) { if (bufs.has(f)) continue; try { const b = await decodeAudioFile(await heard(f)); if (off) return; setBufs((m) => new Map(m).set(f, b)); } catch (e) { console.warn(e); bad.push(t('daw.unreadable', { name: f.name })); } if (off) return; } setErr(bad.join('\n')); })();
    return () => { off = true; };
  }, [files]);
  const make = async () => { const l = await Promise.all(files.map((f) => rated(bufs.get(f)!, bufs.get(files[0])!.sampleRate))), gains = even ? l.map((b) => { const now = loudness(b), top = peakOf(b); return Number.isFinite(now) ? Math.min(toAmp(-16 - now), top ? 0.98 / top : 1) : 1; }) : []; return joined(l, gap, gains); };
  const work = async (then: (b: AudioBuffer, off: () => boolean) => Promise<void>) => { const ask = ++job.current, off = () => job.current !== ask; setBusy(true); setErr(''); await new Promise((ok) => setTimeout(ok, 20)); try { const b = await make(); if (!off()) await then(b, off); } catch (e) { console.warn(e); if (!off()) setErr(t('img.conversionFailed')); } finally { if (!off()) setBusy(false); } };
  useEffect(() => { job.current++; setBusy(false); }, [state]);
  return (
    <div className="field snd" style={{ gap: 12 }}>
      <DropZone accept={HEARS} multiple label={t('au.dropMerge')} />
      {err && <div className="notice warn" style={{ whiteSpace: 'pre-line' }} role="alert">{err}</div>}
      <FileOrder files={files} onOrder={setFiles} detail={(f) => (bufs.has(f) ? formatAudioTime(bufs.get(f)!.duration) : '…')} />
      <div className="grid-3">
        <div className="field"><span className="field-label">{t('q.snd.between')}</span><Select label={t('q.snd.between')} value={between} onChange={setBetween}><option value="fade">{t('q.snd.crossfade')}</option><option value="none">{t('q.snd.straight')}</option><option value="pause">{t('q.snd.pause')}</option></Select></div>
        {between !== 'none' && <label className="field"><span className="field-label">{t('q.snd.howLong', { seconds: secs.toFixed(1) })}</span><input type="range" min={0.1} max={10} step={0.1} value={secs} onChange={(e) => setSecs(Number(e.target.value))} /></label>}
        <SaveAs w={w} onW={setOwn} songs={songs} />
      </div>
      <label className="row quick-tick"><input type="checkbox" checked={even} onChange={(e) => setEven(e.target.checked)} /><span>{t('q.snd.even')}</span></label>
      <More><div className="grid-3"><HowFine w={w} onW={setOwn} /></div></More>
      <div className="row">
        <button type="button" className="btn-ghost" disabled={!ready || busy} onClick={() => (since !== null ? stop() : void work((b) => play(b)))}>{since !== null ? <Square size={15} /> : <Play size={15} />} {t(since !== null ? 'common.stop' : 'daw.play')}</button>
        <button type="button" className="btn" disabled={!ready || busy} onClick={() => void work(async (b, off) => { const blob = await saved(b, w, off); if (!off()) setOut({ blob, name: `merged-audio.${w.ext}` }); })}>{t(busy ? 'au.rendering' : 'q.snd.join')}</button>
        {out && <button type="button" className="dl-link" onClick={() => triggerDownload(out.blob, out.name)}><Download size={15} /> {t('common.download', { name: out.name })} ({formatBytes(out.blob.size)})</button>}
      </div>
    </div>
  );
};
