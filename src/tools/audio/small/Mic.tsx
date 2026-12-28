import React, { useContext, useEffect, useRef, useState } from 'react';
import { Mic as MicIcon, Pause, Play, Square, Trash2 } from 'lucide-react';
import { IntakeContext } from '../../../components/intake';
import { useI18n, type MessageKey } from '../../../i18n';
import { formatAudioTime } from '../../../utils/audioCore';
import { Select } from '../../parts/Select';
import { listen, type Take } from '../record';

/** Why there is no sound, in words that say what to do about it. */
const why = (e: unknown): MessageKey => { const n = e instanceof DOMException ? e.name : ''; return n === 'NotAllowedError' || n === 'SecurityError' ? 'snd.mic-refused' : n === 'NotFoundError' ? 'snd.mic-none' : n === 'NotReadableError' || n === 'AbortError' ? 'snd.mic-busy' : 'daw.noMic'; };
const ending = (mime: string) => (/mp4|aac/.test(mime) ? 'm4a' : /ogg/.test(mime) ? 'ogg' : 'webm');
const two = (n: number) => String(n).padStart(2, '0');

/** Records the microphone and puts what it heard with the other files, so that the tool and every other one can go on with it. */
export const Mic: React.FC<{ onStart: () => void }> = ({ onStart }) => {
  const { t } = useI18n(), intake = useContext(IntakeContext), [state, setState] = useState<'off' | 'asking' | 'on' | 'paused'>('off'), [err, setErr] = useState(''), [note, setNote] = useState(''), [clean, setClean] = useState(true), [mics, setMics] = useState<MediaDeviceInfo[]>([]), [mic, setMic] = useState('');
  const take = useRef<Take | null>(null), keep = useRef(true), here = useRef(true), asked = useRef(0), canvas = useRef<HTMLCanvasElement>(null), clock = useRef<HTMLSpanElement>(null), levels = useRef<number[]>([]), ran = useRef({ sum: 0, since: 0 }), add = useRef(intake?.add); add.current = intake?.add;
  const long = () => ran.current.sum + (ran.current.since ? performance.now() - ran.current.since : 0);
  // The names of microphones are only told to pages that may use one.
  const look = async () => { try { const l = (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === 'audioinput' && d.deviceId && d.label); if (here.current) setMics(l); } catch { /* there is just the one */ } };
  useEffect(() => { here.current = true; void look(); const l = navigator.mediaDevices; l?.addEventListener?.('devicechange', look); return () => { here.current = false; asked.current++; l?.removeEventListener?.('devicechange', look); if (take.current?.rec.state !== 'inactive') take.current?.rec.stop(); }; }, []);
  const live = state === 'on' || state === 'paused';
  useEffect(() => { if (!live) return; const f = (e: BeforeUnloadEvent) => e.preventDefault(); window.addEventListener('beforeunload', f); return () => window.removeEventListener('beforeunload', f); }, [live]);

  useEffect(() => {
    if (!live || !take.current) return; const ctx = new AudioContext(), src = ctx.createMediaStreamSource(take.current.stream), ears = ctx.createAnalyser(), d = new Float32Array(1024); ears.fftSize = 1024; src.connect(ears); void ctx.resume(); let id = 0, was = 0;
    const draw = (now: number) => {
      id = requestAnimationFrame(draw); if (clock.current) clock.current.textContent = formatAudioTime(long() / 1000); if (state === 'paused' || now - was < 45) return; was = now;
      ears.getFloatTimeDomainData(d); let top = 0; for (const x of d) top = Math.max(top, Math.abs(x)); const l = levels.current, c = canvas.current; l.push(top); if (l.length > 200) l.shift(); if (!c) return;
      const g = c.getContext('2d')!; g.fillStyle = '#1f1f1f'; g.fillRect(0, 0, c.width, c.height); l.forEach((v, i) => { const h = Math.max(2, Math.sqrt(v) * (c.height - 8)); g.fillStyle = v > 0.98 ? '#E03131' : '#3FC557'; g.fillRect(c.width - (l.length - i) * 4, (c.height - h) / 2, 3, h); });
    }; id = requestAnimationFrame(draw); return () => { cancelAnimationFrame(id); void ctx.close(); };
  }, [live, state]);

  const start = async () => {
    const ask = ++asked.current; setErr(''); setNote(''); setState('asking'); onStart();
    const want = (id: string): MediaTrackConstraints => ({ echoCancellation: clean, noiseSuppression: clean, autoGainControl: clean, ...(id && { deviceId: { exact: id } }) });
    try {
      let got: Take; try { got = await listen(want(mic)); } catch (e) { if (!mic || !(e instanceof DOMException) || !/Overconstrained|NotFound/.test(e.name)) throw e; setMic(''); got = await listen(want('')); }
      if (asked.current !== ask) { got.stream.getTracks().forEach((x) => x.stop()); return; }
      take.current = got; keep.current = true; levels.current = []; let gone = false; got.stream.getAudioTracks()[0].addEventListener('ended', () => { gone = true; if (got.rec.state !== 'inactive') got.rec.stop(); }); void look();
      void got.parts.then((l) => {
        take.current = null; if (here.current) setState('off'); if (!keep.current) return; const type = got.rec.mimeType || 'audio/webm', size = l.reduce((n, b) => n + b.size, 0); if (!size) { if (here.current) setErr(t('snd.mic-nothing')); return; }
        const d = new Date(), name = `${t('snd.recording')} ${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())} ${two(d.getHours())}.${two(d.getMinutes())}.${two(d.getSeconds())}`; add.current?.([new File(l, `${name}.${ending(type)}`, { type: type.split(';')[0] })]); if (gone && here.current) setNote(t('snd.mic-gone'));
      });
      ran.current = { sum: 0, since: performance.now() }; got.rec.start(1000); setState('on');
    } catch (e) { console.warn(e); if (asked.current === ask) { setState('off'); setErr(t(why(e))); } }
  };
  const pause = () => { const r = take.current?.rec; if (!r) return; if (r.state === 'recording') { r.pause(); ran.current = { sum: long(), since: 0 }; setState('paused'); } else if (r.state === 'paused') { r.resume(); ran.current.since = performance.now(); setState('on'); } };
  const stop = (save: boolean) => { keep.current = save; if (take.current && take.current.rec.state !== 'inactive') take.current.rec.stop(); };
  return (
    <div className="field snd-mic">
      {err && <div className="notice warn" role="alert">{err}</div>}{note && <div className="notice" role="status">{note}</div>}
      {live && <div className="snd-live"><canvas ref={canvas} width={800} height={96} aria-hidden /><span ref={clock} role="timer" aria-label={t('snd.length')} /></div>}
      <div className="row">
        {!live ? <button type="button" className="btn snd-rec" disabled={state === 'asking'} onClick={() => void start()}><MicIcon size={16} /> {t(state === 'asking' ? 'snd.mic-asking' : 'daw.record')}</button> : <>
          <button type="button" className="btn snd-rec" onClick={() => stop(true)}><Square size={15} /> {t('snd.mic-stop')}</button>
          <button type="button" className="btn-ghost" onClick={pause}>{state === 'paused' ? <Play size={15} /> : <Pause size={15} />} {t(state === 'paused' ? 'snd.mic-on' : 'snd.mic-pause')}</button>
          <button type="button" className="btn-ghost" onClick={() => stop(false)}><Trash2 size={15} /> {t('snd.mic-drop')}</button></>}
      </div>
      {!live && <>
        {mics.length > 1 && <div className="field"><span className="field-label">{t('snd.mic')}</span><Select label={t('snd.mic')} value={mics.some((m) => m.deviceId === mic) ? mic : ''} onChange={setMic}><option value="">{t('snd.mic-usual')}</option>{mics.filter((m) => m.deviceId !== 'default').map((m) => <option key={m.deviceId} value={m.deviceId}>{m.label}</option>)}</Select></div>}
        <label className="row" style={{ fontWeight: 600 }}><input type="checkbox" checked={clean} onChange={(e) => setClean(e.target.checked)} /> {t('snd.mic-clean')}</label></>}
    </div>
  );
};
