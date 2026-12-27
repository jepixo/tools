import React, { useEffect, useRef, useState } from 'react';
import { Download, Play, Square } from 'lucide-react';
import { DropZone } from '../../../components/DropZone';
import type { ToolContextProps } from '../../../types/tool';
import { useI18n } from '../../../i18n';
import { decodeAudioFile, formatAudioTime } from '../../../utils/audioCore';
import { baseName, formatBytes, triggerDownload } from '../../../utils/format';
import { HEARS, heard, mute } from '../../media/open';
import { useFiles, useResult } from '../../parts/files';
import { More } from '../../parts/quick';
import { canSing } from '../../video/film';
import { loudness } from '../dsp';
import { leveled } from '../mixer';
import { oneSide } from './recipes';
import { AS_WAV, HowFine, SaveAs, saved, type Written } from './save';
import './small.css';

interface Made { blob: Blob; name: string; seconds: number }

/** One sound or many into another kind of file. A film gives its sound. */
export const ConvertTool: React.FC<ToolContextProps> = ({ attachedFiles, preset, initialQuery }) => {
  const { t } = useI18n(), [files] = useFiles(attachedFiles), film = !!preset?.film;
  // Someone who looked for "mp3 to wav" wants a WAV.
  const asked = /\bto\s+(mp3|wav|m4a|opus)\b/i.exec(initialQuery ?? '')?.[1].toLowerCase() as Written['ext'] | undefined, [w, setW] = useState<Written>({ ...AS_WAV, ext: asked === 'mp3' || asked === 'wav' ? asked : (preset?.ext as Written['ext']) ?? 'mp3' });
  const [songs, setSongs] = useState<string[]>([]), [mono, setMono] = useState(false), [even, setEven] = useState(false), [made, setMade] = useResult<(Made | null)[]>(files, []), [err, setErr] = useResult(files, ''), [busy, setBusy] = useState(0), [playing, setPlaying] = useState(-1), job = useRef(0), sound = useRef<HTMLAudioElement | null>(null);
  useEffect(() => { let on = true; void canSing().then((l) => { if (!on) return; setSongs(l); if ((asked === 'm4a' || asked === 'opus') && l.includes(asked)) setW((x) => ({ ...x, ext: asked })); }); return () => { on = false; job.current++; }; }, []);
  const hush = () => { sound.current?.pause(); if (sound.current) URL.revokeObjectURL(sound.current.src); sound.current = null; setPlaying(-1); };
  useEffect(() => { job.current++; setBusy(0); hush(); return hush; }, [files]);
  // Files made with other settings are out of date.
  useEffect(() => { job.current++; setBusy(0); setMade([]); hush(); }, [w, mono, even]);
  const go = async () => {
    const ask = ++job.current, off = () => job.current !== ask, done: (Made | null)[] = [], bad: string[] = [], names = new Set<string>(); setErr(''); setMade([]); hush();
    for (const [i, file] of files.entries()) {
      setBusy(i + 1); await new Promise((ok) => setTimeout(ok, 20)); if (off()) return;
      try {
        let b = await decodeAudioFile(await heard(file)); if (off()) return; if (mono) b = oneSide(b);
        if (even && Number.isFinite(loudness(b))) b = await leveled(b, -16); if (off()) return; const blob = await saved(b, w, off); if (off()) return;
        let name = `${baseName(file.name)}.${w.ext}`; for (let n = 2; names.has(name); n++) name = `${baseName(file.name)}-${n}.${w.ext}`; names.add(name); done.push({ blob, name, seconds: b.duration });
      } catch (e) { if (off()) return; console.warn(e); done.push(null); bad.push(t((await mute(file).catch(() => false)) ? 'snd.none' : 'daw.unreadable', { name: file.name })); }
      setMade([...done]); setErr(bad.join('\n'));
    }
    if (!off()) setBusy(0);
  };
  const good = made.filter((m): m is Made => !!m), listen = (m: Made, i: number) => { if (playing === i) return hush(); hush(); const a = new Audio(URL.createObjectURL(m.blob)); sound.current = a; a.onended = hush; setPlaying(i); void a.play().catch(hush); };
  const zip = async () => { const { default: Zip } = await import('jszip'), z = new Zip(); good.forEach((m) => z.file(m.name, m.blob)); triggerDownload(await z.generateAsync({ type: 'blob' }), 'sounds.zip'); };
  return (
    <div className="field snd" style={{ gap: 12 }}>
      <DropZone accept={HEARS} multiple label={t(film ? 'snd.drop-film' : 'snd.drop')} />
      {err && <div className="notice warn" role="alert" style={{ whiteSpace: 'pre-line' }}>{err}</div>}
      <div className="grid-3"><SaveAs w={w} onW={setW} songs={songs} /></div>
      <More><div className="grid-3"><HowFine w={w} onW={setW} /></div><label className="row quick-tick"><input type="checkbox" checked={mono} onChange={(e) => setMono(e.target.checked)} /><span>{t('au.mono')}</span></label><label className="row quick-tick"><input type="checkbox" checked={even} onChange={(e) => setEven(e.target.checked)} /><span>{t('q.snd.even')}</span></label></More>
      <div className="row">
        <button type="button" className="btn" disabled={!files.length || !!busy} onClick={() => void go()}>{busy ? `${t('au.converting')} ${files.length > 1 ? `${busy} / ${files.length}` : ''}` : t('q.snd.go')}</button>
        {!!busy && <button type="button" className="btn-ghost" onClick={() => { job.current++; setBusy(0); }}>{t('snd.cancel')}</button>}
        {!busy && good.length > 1 && <button type="button" className="dl-link" onClick={() => void zip()}><Download size={15} /> {t('img.downloadAll', { count: good.length })}</button>}
      </div>
      {good.length > 0 && <ul className="snd-made">{made.map((m, i) => m && <li key={i}><button type="button" className="btn-ghost btn-sm" aria-label={`${t(playing === i ? 'common.stop' : 'daw.play')}: ${m.name}`} onClick={() => listen(m, i)}>{playing === i ? <Square size={14} /> : <Play size={14} />}</button><span><b>{m.name}</b><small>{formatAudioTime(m.seconds)} · {formatBytes(m.blob.size)}</small></span><button type="button" className={good.length > 1 ? 'btn-ghost btn-sm' : 'dl-link'} aria-label={t('common.download', { name: m.name })} onClick={() => triggerDownload(m.blob, m.name)}><Download size={15} /> {good.length < 2 && t('common.download', { name: w.ext === 'opus' ? 'Opus' : w.ext.toUpperCase() })}</button></li>)}</ul>}
    </div>
  );
};
