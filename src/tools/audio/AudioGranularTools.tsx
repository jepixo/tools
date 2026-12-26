import React, { useContext, useEffect, useRef, useState } from 'react';
import { Download, Mic, Play, Square } from 'lucide-react';
import { DropZone } from '../../components/DropZone';
import { IntakeContext } from '../../components/intake';
import { FileOrder } from '../parts/FileOrder';
import { useFiles, useResult } from '../parts/files';
import { baseName, formatBytes, triggerDownload } from '../../utils/format';
import {
  applyAudioEffects,
  decodeAudioFile,
  drawWaveform,
  encodeWavBlob,
  formatAudioTime,
  getAudioContext,
  mergeAudioBuffers,
  normalizeAudioBuffer,
  reverseAudioBuffer,
  trimAudioBuffer,
  VOICE_PRESETS,
  type AudioEffectOptions,
} from '../../utils/audioCore';
import type { ToolContextProps } from '../../types/tool';
import { useI18n } from '../../i18n';
import type { MessageKey } from '../../i18n';
import { Select } from '../parts/Select';

/** Plays a sound. It stops when another file is ticked. */
function useAudioPreview(of: File | null) {
  const nodeRef = useRef<AudioBufferSourceNode | null>(null);
  const [playing, setPlaying] = useState(false);

  const stop = () => {
    try {
      nodeRef.current?.stop();
    } catch {
      // ignore
    }
    nodeRef.current = null;
    setPlaying(false);
  };

  const play = async (buf: AudioBuffer) => {
    stop();
    const ctx = getAudioContext();
    if (ctx.state === 'suspended') await ctx.resume();
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.connect(ctx.destination);
    src.onended = () => { if (nodeRef.current === src) setPlaying(false); };
    nodeRef.current = src;
    src.start(0);
    setPlaying(true);
  };

  useEffect(() => () => stop(), [of]);
  return { playing, play, stop };
}

/* 1. Trim & Fade Audio */
export const AudioTrimTool: React.FC<ToolContextProps> = ({ attachedFiles }) => {
  const { t, intlLocale } = useI18n();
  const file = attachedFiles[0] ?? null;
  const [buf, setBuf] = useResult<AudioBuffer | null>(file, null);
  const [err, setErr] = useResult(file, '');
  const [startSec, setStartSec] = useState(0);
  const [endSec, setEndSec] = useState(0);
  const [fadeIn, setFadeIn] = useState(0);
  const [fadeOut, setFadeOut] = useState(0);
  const [out, setOut] = useResult<{ blob: Blob; name: string } | null>(file, null);
  const waveRef = useRef<HTMLCanvasElement>(null);
  const { playing, play, stop } = useAudioPreview(file);

  useEffect(() => {
    if (!file) return;
    let off = false;
    setErr('');
    decodeAudioFile(file).then((b) => {
      if (off) return;
      setBuf(b);
      setStartSec(0);
      setEndSec(b.duration);
      setOut(null);
    }).catch((e) => { console.warn(e); setErr(t('daw.unreadable', { name: file.name })); });
    return () => { off = true; };
  }, [file]);

  useEffect(() => {
    if (!waveRef.current || !buf) return;
    drawWaveform(waveRef.current, buf, {
      waveColor: '#3FC557',
      bgColor: '#1f1f1f',
      selStart: startSec,
      selEnd: endSec,
    });
  }, [buf, startSec, endSec]);

  const runTrim = () => {
    if (!buf || !file) return;
    const trimmed = trimAudioBuffer(buf, startSec, endSec, fadeIn, fadeOut);
    const blob = encodeWavBlob(trimmed);
    setOut({ blob, name: `${baseName(file.name)}-trimmed.wav` });
  };

  return (
    <div className="field" style={{ gap: 12 }}>
      <DropZone
        accept="audio/*,.mp3,.wav,.ogg,.flac,.m4a,.aac,.opus,.webm"
        label={t('au.dropTrim')}
      />
      {err && <div className="notice warn" role="alert">{err}</div>}
      {buf && (
        <>
          <canvas ref={waveRef} width={800} height={110} style={{ width: '100%', height: 110, borderRadius: 14 }} />
          <div className="grid-2">
            <label className="field">
              <span className="field-label">{t('au.start', { time: formatAudioTime(startSec) })}</span>
              <input type="range" min={0} max={Math.max(0, endSec - 0.1)} step={0.05} value={startSec} onChange={(e) => setStartSec(Number(e.target.value))} />
            </label>
            <label className="field">
              <span className="field-label">{t('au.end', { time: formatAudioTime(endSec) })}</span>
              <input type="range" min={Math.min(buf.duration, startSec + 0.1)} max={buf.duration} step={0.05} value={endSec} onChange={(e) => { const v = Number(e.target.value); setEndSec(v > buf.duration - 0.05 ? buf.duration : v); }} />
            </label>
            <label className="field">
              <span className="field-label">{t('au.fadeInS', { value: fadeIn.toFixed(1) })}</span>
              <input type="range" min={0} max={5} step={0.1} value={fadeIn} onChange={(e) => setFadeIn(Number(e.target.value))} />
            </label>
            <label className="field">
              <span className="field-label">{t('au.fadeOutS', { value: fadeOut.toFixed(1) })}</span>
              <input type="range" min={0} max={5} step={0.1} value={fadeOut} onChange={(e) => setFadeOut(Number(e.target.value))} />
            </label>
          </div>
          <div className="row">
            <button type="button" className="btn-ghost" onClick={() => (playing ? stop() : play(trimAudioBuffer(buf, startSec, endSec, fadeIn, fadeOut)))}>
              {playing ? <Square size={15} /> : <Play size={15} />} {t(playing ? 'common.stop' : 'au.previewSelection')}
            </button>
            <button type="button" className="btn" onClick={runTrim}>{t('au.trimExport')}</button>
            {out && (
              <button type="button" className="dl-link" onClick={() => triggerDownload(out.blob, out.name)}>
                <Download size={15} /> {t('common.download', { name: out.name })} ({formatBytes(out.blob.size)})
              </button>
            )}
          </div>
        </>
      )}
    </div>
  );
};

/* 2. Merge Audio with Crossfade Transitions */
export const AudioMergeTool: React.FC<ToolContextProps> = ({ attachedFiles }) => {
  const { t, intlLocale } = useI18n();
  const [files, setFiles] = useFiles(attachedFiles);
  const [decoded, setDecoded] = useState(() => new Map<File, AudioBuffer>());
  const [crossfade, setCrossfade] = useState(1.0);
  const [err, setErr] = useResult(files, '');
  const [out, setOut] = useResult<{ blob: Blob; name: string } | null>(files, null);

  const ready = files.length > 1 && files.every((f) => decoded.has(f));

  useEffect(() => {
    let off = false;
    void (async () => {
      const bad: string[] = [];
      for (const f of files) {
        if (decoded.has(f)) continue;
        try {
          const buf = await decodeAudioFile(f);
          if (off) return;
          setDecoded((d) => new Map(d).set(f, buf));
        } catch (e) { console.warn(e); bad.push(t('daw.unreadable', { name: f.name })); }
        if (off) return;
      }
      setErr(bad.join('\n'));
    })();
    return () => { off = true; };
  }, [files]);

  const runMerge = () => {
    if (!ready) return;
    const merged = mergeAudioBuffers(
      files.map((f) => decoded.get(f)!),
      crossfade,
    );
    const blob = encodeWavBlob(merged);
    setOut({ blob, name: 'merged-audio.wav' });
  };

  return (
    <div className="field" style={{ gap: 12 }}>
      <DropZone
        accept="audio/*,.mp3,.wav,.ogg,.flac,.m4a,.aac,.opus,.webm"
        multiple
        label={t('au.dropMerge')}
      />
      {err && <div className="notice warn" style={{ whiteSpace: 'pre-line' }} role="alert">{err}</div>}
      <FileOrder files={files} onOrder={setFiles} detail={(f) => (decoded.has(f) ? formatAudioTime(decoded.get(f)!.duration) : '…')} />
      <label className="field">
        <span className="field-label">{t('au.crossfade', { value: crossfade.toFixed(1) })}</span>
        <input type="range" min={0} max={5} step={0.1} value={crossfade} onChange={(e) => setCrossfade(Number(e.target.value))} />
      </label>
      <div className="row">
        <button type="button" className="btn" disabled={!ready} onClick={runMerge}>
          {t('au.mergeN', { count: files.length })}
        </button>
        {out && (
          <button type="button" className="dl-link" onClick={() => triggerDownload(out.blob, out.name)}>
            <Download size={15} /> {t('common.download', { name: out.name })} ({formatBytes(out.blob.size)})
          </button>
        )}
      </div>
    </div>
  );
};

/* 3. Audio Effects (Reverb, Echo, EQ, Normalize, Reverse) */
export const AudioEffectsTool: React.FC<ToolContextProps> = ({ attachedFiles, preset }) => {
  const { t, intlLocale } = useI18n();
  const file = attachedFiles[0] ?? null;
  const [buf, setBuf] = useResult<AudioBuffer | null>(file, null);
  const [err, setErr] = useResult(file, '');
  const [reverbPreset, setReverbPreset] = useState<NonNullable<AudioEffectOptions['reverbPreset']>>((preset?.reverb as any) || 'hall');
  const [reverbMix, setReverbMix] = useState(0.4);
  const [echoDelay, setEchoDelay] = useState(0);
  const [bassDb, setBassDb] = useState(0);
  const [midDb, setMidDb] = useState(0);
  const [trebleDb, setTrebleDb] = useState(0);
  const [speed, setSpeed] = useState(1);
  const [normalize, setNormalize] = useState(false);
  const [reverse, setReverse] = useState(false);
  const [busy, setBusy] = useState(false);
  const [out, setOut] = useResult<{ blob: Blob; name: string } | null>(file, null);
  const { playing, play, stop } = useAudioPreview(file);

  useEffect(() => {
    if (!file) return;
    let off = false;
    setErr('');
    decodeAudioFile(file).then((b) => {
      if (off) return;
      setBuf(b);
      setOut(null);
    }).catch((e) => { console.warn(e); setErr(t('daw.unreadable', { name: file.name })); });
    return () => { off = true; };
  }, [file]);

  const processBuffer = async (): Promise<AudioBuffer | null> => {
    if (!buf) return null;
    let cur = await applyAudioEffects(buf, { reverbPreset, reverbMix, echoDelay, bassDb, midDb, trebleDb, speed });
    if (reverse) cur = reverseAudioBuffer(cur);
    if (normalize) cur = normalizeAudioBuffer(cur);
    return cur;
  };

  const runRender = async () => {
    if (!file) return;
    setBusy(true); setErr('');
    try {
      const processed = await processBuffer();
      if (!processed) return;
      const blob = encodeWavBlob(processed);
      setOut({ blob, name: `${baseName(file.name)}-fx.wav` });
    } catch (e) {
      console.warn(e); setErr(t('img.conversionFailed'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="field" style={{ gap: 12 }}>
      <DropZone
        accept="audio/*,.mp3,.wav,.ogg,.flac,.m4a,.aac,.opus,.webm"
        label={t('au.dropEffects')}
      />
      {err && <div className="notice warn" role="alert">{err}</div>}
      {buf && (
        <>
          <div className="grid-3">
            <div className="field">
              <span className="field-label">{t('au.reverbSpace')}</span>
              <Select label={t('au.reverbSpace')} value={reverbPreset} onChange={(v) => setReverbPreset(v)}>
                <option value="none">{t('common.none')}</option>
                <option value="room">{t('au.room')}</option>
                <option value="plate">{t('au.plate')}</option>
                <option value="hall">{t('au.hall')}</option>
                <option value="cathedral">{t('au.cathedral')}</option>
              </Select>
            </div>
            <label className="field">
              <span className="field-label">{t('au.reverbMix')} ({Math.round(reverbMix * 100)}%)</span>
              <input type="range" min={0} max={0.9} step={0.05} value={reverbMix} onChange={(e) => setReverbMix(Number(e.target.value))} />
            </label>
            <label className="field">
              <span className="field-label">{t('au.echoDelay')} ({echoDelay.toFixed(2)}s)</span>
              <input type="range" min={0} max={0.8} step={0.02} value={echoDelay} onChange={(e) => setEchoDelay(Number(e.target.value))} />
            </label>
            <label className="field">
              <span className="field-label">{t('au.bass')} ({bassDb} dB)</span>
              <input type="range" min={-15} max={15} value={bassDb} onChange={(e) => setBassDb(Number(e.target.value))} />
            </label>
            <label className="field">
              <span className="field-label">{t('au.mid')} ({midDb} dB)</span>
              <input type="range" min={-15} max={15} value={midDb} onChange={(e) => setMidDb(Number(e.target.value))} />
            </label>
            <label className="field">
              <span className="field-label">{t('au.treble')} ({trebleDb} dB)</span>
              <input type="range" min={-15} max={15} value={trebleDb} onChange={(e) => setTrebleDb(Number(e.target.value))} />
            </label>
          </div>
          <div className="row">
            <label className="field" style={{ flex: 1 }}>
              <span className="field-label">{t('au.speed')} ({speed.toFixed(2)}×)</span>
              <input type="range" min={0.4} max={2.2} step={0.05} value={speed} onChange={(e) => setSpeed(Number(e.target.value))} />
            </label>
            <label className="row" style={{ fontWeight: 600 }}><input type="checkbox" checked={normalize} onChange={(e) => setNormalize(e.target.checked)} /> {t('au.normalizePeak')}</label>
            <label className="row" style={{ fontWeight: 600 }}><input type="checkbox" checked={reverse} onChange={(e) => setReverse(e.target.checked)} /> {t('au.reverse')}</label>
          </div>
          <div className="row">
            <button
              type="button"
              className="btn-ghost"
              disabled={busy}
              onClick={async () => {
                if (playing) { stop(); return; }
                setBusy(true); setErr('');
                try { const p = await processBuffer(); if (p) await play(p); } catch (e) { console.warn(e); setErr(t('img.conversionFailed')); } finally { setBusy(false); }
              }}
            >
              {playing ? <Square size={15} /> : <Play size={15} />} {t(playing ? 'common.stop' : 'common.preview')}
            </button>
            <button type="button" className="btn" disabled={busy} onClick={runRender}>
              {t(busy ? 'au.rendering' : 'au.renderExport')}
            </button>
            {out && (
              <button type="button" className="dl-link" onClick={() => triggerDownload(out.blob, out.name)}>
                <Download size={15} /> {t('common.download', { name: out.name })} ({formatBytes(out.blob.size)})
              </button>
            )}
          </div>
        </>
      )}
    </div>
  );
};

/* 4. Voice Changer Presets */
export const VoiceChangerTool: React.FC<ToolContextProps> = ({ attachedFiles }) => {
  const { t, intlLocale } = useI18n();
  const intake = useContext(IntakeContext);
  const file = attachedFiles[0] ?? null;
  const [buf, setBuf] = useResult<AudioBuffer | null>(file, null);
  const [err, setErr] = useResult(file, '');
  const [selectedId, setSelectedId] = useState(VOICE_PRESETS[0].id);
  const [recording, setRecording] = useState(false);
  const [busy, setBusy] = useState(false);
  const [out, setOut] = useResult<{ blob: Blob; name: string } | null>(file, null);
  const recRef = useRef<MediaRecorder | null>(null), gone = useRef(false);
  // Leaving the tool while it records lets go of the microphone.
  useEffect(() => { gone.current = false; return () => { gone.current = true; if (recRef.current?.state === 'recording') recRef.current.stop(); }; }, []);
  const { playing, play, stop } = useAudioPreview(file);

  useEffect(() => {
    if (!file) return;
    let off = false;
    setErr('');
    decodeAudioFile(file).then((b) => {
      if (off) return;
      setBuf(b);
      setOut(null);
    }).catch((e) => { console.warn(e); setErr(t('daw.unreadable', { name: file.name })); });
    return () => { off = true; };
  }, [file]);

  const toggleMic = async () => {
    if (recording && recRef.current) {
      recRef.current.stop();
      setRecording(false);
      return;
    }
    setErr('');
    let stream: MediaStream, rec: MediaRecorder;
    // Also fails where there is no mediaDevices at all, such as on a page without https.
    try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch (e) { console.warn(e); setErr(t('daw.noMic')); return; }
    try { rec = new MediaRecorder(stream); } catch (e) { console.warn(e); stream.getTracks().forEach((x) => x.stop()); setErr(t('daw.noMic')); return; }
    const chunks: BlobPart[] = [];
    rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
    rec.onstop = () => {
      stream.getTracks().forEach((x) => x.stop());
      if (gone.current) return;
      const blob = new Blob(chunks, { type: rec.mimeType || 'audio/webm' });
      intake?.add([new File([blob], 'voice-clip.webm', { type: blob.type })]);
    };
    recRef.current = rec;
    rec.start();
    setRecording(true);
  };

  const applyPreset = async (previewOnly: boolean) => {
    if (!buf) return;
    const presetObj = VOICE_PRESETS.find((v) => v.id === selectedId) || VOICE_PRESETS[0];
    setBusy(true); setErr('');
    try {
      const processed = await applyAudioEffects(buf, presetObj.effects);
      if (previewOnly) {
        await play(processed);
      } else {
        const blob = encodeWavBlob(processed);
        setOut({ blob, name: `${baseName(file?.name || 'voice')}-${presetObj.id}.wav` });
      }
    } catch (e) {
      console.warn(e); setErr(t('img.conversionFailed'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="field" style={{ gap: 12 }}>
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <DropZone
          accept="audio/*,.mp3,.wav,.ogg,.flac,.m4a,.aac,.opus,.webm"
          label={t('au.dropVoice')}
        />
      </div>
      {err && <div className="notice warn" role="alert">{err}</div>}
      <button type="button" className={`btn-ghost ${recording ? 'btn-coral' : ''}`} onClick={toggleMic} style={{ alignSelf: 'flex-start' }}>
        <Mic size={15} /> {t(recording ? 'au.stopRecording' : 'au.orRecord')}
      </button>

      <div className="grid-2" style={{ gap: 8 }}>
        {VOICE_PRESETS.map((vp) => (
          <button
            key={vp.id}
            type="button"
            className={`tool-card ${selectedId === vp.id ? 'top-match' : ''}`}
            style={{ padding: '10px 12px' }}
            onClick={() => setSelectedId(vp.id)}
          >
            <span className="tool-card-title">{t(`au.voice.${vp.id}.name` as MessageKey)}</span>
            <span className="tool-card-desc">{t(`au.voice.${vp.id}.desc` as MessageKey)}</span>
          </button>
        ))}
      </div>

      {buf && (
        <div className="row">
          <button type="button" className="btn-ghost" disabled={busy} onClick={() => (playing ? stop() : applyPreset(true))}>
            {playing ? <Square size={15} /> : <Play size={15} />} {t(playing ? 'common.stop' : 'au.previewPreset')}
          </button>
          <button type="button" className="btn" disabled={busy} onClick={() => applyPreset(false)}>
            {t(busy ? 'au.rendering' : 'au.applyExport')}
          </button>
          {out && (
            <button type="button" className="dl-link" onClick={() => triggerDownload(out.blob, out.name)}>
              <Download size={15} /> {t('common.download', { name: out.name })} ({formatBytes(out.blob.size)})
            </button>
          )}
        </div>
      )}
    </div>
  );
};

/* 5. Audio Converter & Normalizer */
export const AudioConvertTool: React.FC<ToolContextProps> = ({ attachedFiles }) => {
  const { t, intlLocale } = useI18n();
  const file = attachedFiles[0] ?? null;
  const [mono, setMono] = useState(false);
  const [normalize, setNormalize] = useState(true);
  const [busy, setBusy] = useState(false);
  const [out, setOut] = useResult<{ blob: Blob; name: string } | null>(file, null);
  const [err, setErr] = useResult(file, '');

  const runConvert = async () => {
    if (!file) return;
    setBusy(true); setErr(''); setOut(null);
    try {
      let buf = await decodeAudioFile(file);
      if (normalize) buf = normalizeAudioBuffer(buf);
      const blob = encodeWavBlob(buf, mono);
      setOut({ blob, name: `${baseName(file.name)}.wav` });
    } catch (e) {
      console.warn(e); setErr(t('daw.unreadable', { name: file.name }));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="field" style={{ gap: 12 }}>
      <DropZone
        accept="audio/*,.mp3,.wav,.ogg,.flac,.m4a,.aac,.opus,.webm"
        label={t('au.dropConvert')}
      />
      {err && <div className="notice warn" role="alert">{err}</div>}
      <div className="row">
        <label className="row" style={{ fontWeight: 600 }}><input type="checkbox" checked={mono} onChange={(e) => setMono(e.target.checked)} /> {t('au.mono')}</label>
        <label className="row" style={{ fontWeight: 600 }}><input type="checkbox" checked={normalize} onChange={(e) => setNormalize(e.target.checked)} /> {t('au.normalizeVolume')}</label>
      </div>
      <div className="row">
        <button type="button" className="btn" disabled={!file || busy} onClick={runConvert}>
          {t(busy ? 'au.converting' : 'au.convert')}
        </button>
        {out && (
          <button type="button" className="dl-link" onClick={() => triggerDownload(out.blob, out.name)}>
            <Download size={15} /> {t('common.download', { name: out.name })} ({formatBytes(out.blob.size)})
          </button>
        )}
      </div>
    </div>
  );
};
