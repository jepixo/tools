import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Download,
  GripHorizontal,
  Mic,
  Minus,
  Pause,
  Play,
  Plus,
  Redo2,
  Repeat,
  Scissors,
  SkipBack,
  Sliders,
  Sparkles,
  Square,
  Trash2,
  Undo2,
  Upload,
  Volume2,
  Wand2,
} from 'lucide-react';
import { formatBytes, triggerDownload } from '../../utils/format';
import {
  applyAudioEffects,
  cloneAudioBuffer,
  cutRegionFromBuffer,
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

interface AudioTrack {
  id: string;
  name: string;
  buffer: AudioBuffer;
  offsetSec: number;
  gain: number;
  muted: boolean;
  solo: boolean;
}

const TimeRulerCanvas: React.FC<{
  duration: number;
  pxPerSec: number;
  playhead: number;
  onSeek: (t: number) => void;
}> = ({ duration, pxPerSec, playhead, onSeek }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  const width = Math.max(800, Math.ceil(Math.max(12, duration + 2) * pxPerSec));

  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    c.width = width;
    c.height = 28;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#eaeaea';
    ctx.fillRect(0, 0, width, 28);

    ctx.strokeStyle = 'rgba(41, 49, 50, 0.45)';
    ctx.fillStyle = '#293132';
    ctx.font = '600 10px "JetBrains Mono", monospace';

    const stepSec = pxPerSec >= 120 ? 1 : pxPerSec >= 60 ? 2 : 5;
    const totalSec = Math.ceil(Math.max(12, duration + 2));
    for (let s = 0; s <= totalSec; s++) {
      const x = Math.round(s * pxPerSec) + 0.5;
      const major = s % stepSec === 0;
      ctx.beginPath();
      ctx.moveTo(x, major ? 12 : 20);
      ctx.lineTo(x, 28);
      ctx.stroke();
      if (major) {
        const m = Math.floor(s / 60);
        const rem = s % 60;
        ctx.fillText(`${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`, x + 3, 12);
      }
    }

    const px = Math.min(width - 1, Math.max(0, playhead * pxPerSec));
    ctx.fillStyle = '#4caf50';
    ctx.beginPath();
    ctx.moveTo(px - 6, 0);
    ctx.lineTo(px + 6, 0);
    ctx.lineTo(px, 10);
    ctx.closePath();
    ctx.fill();
  }, [width, duration, pxPerSec, playhead]);

  return (
    <canvas
      ref={ref}
      onClick={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        onSeek(Math.max(0, (e.clientX - r.left) / pxPerSec));
      }}
      style={{ display: 'block', width, height: 28, cursor: 'pointer' }}
    />
  );
};

const TrackClip: React.FC<{
  track: AudioTrack;
  pxPerSec: number;
  selStart: number | null;
  selEnd: number | null;
  playhead: number;
  active: boolean;
  onSelectRange: (s: number | null, e: number | null) => void;
  onSeek: (t: number) => void;
  onMoveOffset: (nextOffset: number) => void;
  onTrimEdges: (trimStartSec: number, trimEndSec: number, nextOffsetSec: number) => void;
}> = ({ track, pxPerSec, selStart, selEnd, playhead, active, onSelectRange, onSeek, onMoveOffset, onTrimEdges }) => {
  const { t, intlLocale } = useI18n();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const modeRef = useRef<'none' | 'select' | 'move' | 'trim-l' | 'trim-r'>('none');
  const startClientX = useRef(0);
  const origOffset = useRef(0);
  const startTimeRef = useRef(0);

  const [trimPreviewL, setTrimPreviewL] = useState(0);
  const [trimPreviewR, setTrimPreviewR] = useState(0);

  const clipWidth = Math.max(48, Math.ceil(track.buffer.duration * pxPerSec));
  const leftPx = Math.round(track.offsetSec * pxPerSec);
  const localPlayhead = playhead - track.offsetSec;

  useEffect(() => {
    if (!canvasRef.current) return;
    canvasRef.current.width = clipWidth;
    canvasRef.current.height = 76;
    drawWaveform(canvasRef.current, track.buffer, {
      waveColor: active ? '#4caf50' : '#5c6566',
      bgColor: '#ffffff',
      selStart: active && selStart !== null ? selStart : undefined,
      selEnd: active && selEnd !== null ? selEnd : undefined,
      playhead: localPlayhead >= 0 && localPlayhead <= track.buffer.duration ? localPlayhead : undefined,
    });
  }, [track.buffer, clipWidth, selStart, selEnd, localPlayhead, active]);

  const localTimeAt = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return Math.min(track.buffer.duration, Math.max(0, (e.clientX - r.left) / pxPerSec));
  };

  return (
    <div
      style={{
        position: 'relative',
        marginLeft: leftPx,
        width: clipWidth,
        flexShrink: 0,
        borderRadius: 8,
        border: `1.5px solid ${active ? '#293132' : '#9aa0a2'}`,
        background: '#fff',
        boxShadow: active ? '2px 2px 0 #293132' : 'none',
        overflow: 'hidden',
      }}
    >
      {/* Draggable Clip Move Bar */}
      <div
        onPointerDown={(e) => {
          e.stopPropagation();
          e.currentTarget.setPointerCapture(e.pointerId);
          modeRef.current = 'move';
          startClientX.current = e.clientX;
          origOffset.current = track.offsetSec;
        }}
        onPointerMove={(e) => {
          if (modeRef.current !== 'move') return;
          const dx = e.clientX - startClientX.current;
          const next = Math.max(0, Number((origOffset.current + dx / pxPerSec).toFixed(2)));
          onMoveOffset(next);
        }}
        onPointerUp={() => {
          modeRef.current = 'none';
        }}
        title={t('daw.dragClip')} aria-label={t('daw.dragClip')}
        style={{
          height: 22,
          background: active ? '#293132' : '#5c6566',
          color: '#fff',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '0 8px',
          fontSize: 10.5,
          fontWeight: 600,
          cursor: 'grab',
          touchAction: 'none',
        }}
      >
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          <GripHorizontal size={12} /> {track.name}
        </span>
        <span style={{ fontFamily: 'var(--mono)', color: '#f9dc5c', marginLeft: 6 }}>
          @{formatAudioTime(track.offsetSec)}
        </span>
      </div>

      {/* Waveform + Left/Right Trim Handles */}
      <div style={{ position: 'relative', height: 76 }}>
        <canvas
          ref={canvasRef}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            modeRef.current = 'select';
            const t = localTimeAt(e);
            startTimeRef.current = t;
            onSeek(track.offsetSec + t);
            onSelectRange(null, null);
          }}
          onPointerMove={(e) => {
            if (modeRef.current !== 'select') return;
            const t = localTimeAt(e);
            const s = Math.min(startTimeRef.current, t);
            const en = Math.max(startTimeRef.current, t);
            if (en - s > 0.03) onSelectRange(s, en);
          }}
          onPointerUp={() => {
            modeRef.current = 'none';
          }}
          style={{ width: '100%', height: 76, display: 'block', cursor: 'text', touchAction: 'none' }}
        />

        {/* Left Trim Handle */}
        <div
          title={t('daw.trimStart')} aria-label={t('daw.trimStart')}
          onPointerDown={(e) => {
            e.stopPropagation();
            e.currentTarget.setPointerCapture(e.pointerId);
            modeRef.current = 'trim-l';
            startClientX.current = e.clientX;
            setTrimPreviewL(0);
          }}
          onPointerMove={(e) => {
            if (modeRef.current !== 'trim-l') return;
            const dx = Math.max(0, e.clientX - startClientX.current);
            const maxPx = clipWidth - 16;
            setTrimPreviewL(Math.min(maxPx, dx));
          }}
          onPointerUp={() => {
            if (modeRef.current === 'trim-l') {
              modeRef.current = 'none';
              const trimSec = trimPreviewL / pxPerSec;
              setTrimPreviewL(0);
              if (trimSec > 0.03 && trimSec < track.buffer.duration - 0.05) {
                onTrimEdges(trimSec, track.buffer.duration, track.offsetSec + trimSec);
              }
            }
          }}
          style={{
            position: 'absolute',
            left: trimPreviewL,
            top: 0,
            bottom: 0,
            width: 10,
            background: 'rgba(249, 220, 92, 0.85)',
            borderRight: '1.5px solid #293132',
            cursor: 'ew-resize',
            touchAction: 'none',
          }}
        />

        {/* Right Trim Handle */}
        <div
          title={t('daw.trimEnd')} aria-label={t('daw.trimEnd')}
          onPointerDown={(e) => {
            e.stopPropagation();
            e.currentTarget.setPointerCapture(e.pointerId);
            modeRef.current = 'trim-r';
            startClientX.current = e.clientX;
            setTrimPreviewR(0);
          }}
          onPointerMove={(e) => {
            if (modeRef.current !== 'trim-r') return;
            const dx = Math.max(0, startClientX.current - e.clientX);
            const maxPx = clipWidth - 16;
            setTrimPreviewR(Math.min(maxPx, dx));
          }}
          onPointerUp={() => {
            if (modeRef.current === 'trim-r') {
              modeRef.current = 'none';
              const trimEnd = track.buffer.duration - trimPreviewR / pxPerSec;
              setTrimPreviewR(0);
              if (trimEnd > 0.05 && trimEnd < track.buffer.duration - 0.03) {
                onTrimEdges(0, trimEnd, track.offsetSec);
              }
            }
          }}
          style={{
            position: 'absolute',
            right: trimPreviewR,
            top: 0,
            bottom: 0,
            width: 10,
            background: 'rgba(249, 220, 92, 0.85)',
            borderLeft: '1.5px solid #293132',
            cursor: 'ew-resize',
            touchAction: 'none',
          }}
        />
      </div>
    </div>
  );
};

export const AudioStudioTool: React.FC<ToolContextProps> = ({ attachedFiles }) => {
  const { t, intlLocale } = useI18n();
  const [tracks, setTracks] = useState<AudioTrack[]>([]);
  const [activeId, setActiveId] = useState('');
  const [history, setHistory] = useState<AudioTrack[][]>([]);
  const [histIdx, setHistIdx] = useState(-1);
  const [pxPerSec, setPxPerSec] = useState(80);

  // Playback
  const [playing, setPlaying] = useState(false);
  const [loop, setLoop] = useState(false);
  const [playhead, setPlayhead] = useState(0);
  const [selStart, setSelStart] = useState<number | null>(null);
  const [selEnd, setSelEnd] = useState<number | null>(null);

  // Recording
  const [recording, setRecording] = useState(false);
  const mediaRecRef = useRef<MediaRecorder | null>(null);

  // Effects Rack
  const [rightTab, setRightTab] = useState<'effects' | 'voice' | 'mix'>('effects');
  const [speed, setSpeed] = useState(1);
  const [bassDb, setBassDb] = useState(0);
  const [midDb, setMidDb] = useState(0);
  const [trebleDb, setTrebleDb] = useState(0);
  const [reverbPreset, setReverbPreset] = useState<NonNullable<AudioEffectOptions['reverbPreset']>>('none');
  const [reverbMix, setReverbMix] = useState(0.35);
  const [echoDelay, setEchoDelay] = useState(0);
  const [echoFeedback, setEchoFeedback] = useState(0.35);
  const [distortion, setDistortion] = useState(0);
  const [crossfadeSec, setCrossfadeSec] = useState(1.0);

  const [busy, setBusy] = useState(false);
  const [out, setOut] = useState<{ blob: Blob; name: string } | null>(null);

  const fileAddRef = useRef<HTMLInputElement>(null);
  const activeNodesRef = useRef<AudioBufferSourceNode[]>([]);
  const rafRef = useRef<number>(0);
  const playStartCtxRef = useRef<number>(0);
  const playStartOffsetRef = useRef<number>(0);

  const activeTrack = tracks.find((t) => t.id === activeId) || tracks[0];
  const maxDuration = tracks.length
    ? Math.max(...tracks.map((t) => t.offsetSec + t.buffer.duration))
    : 15;

  const pushHist = useCallback(
    (next: AudioTrack[]) => {
      const cloned = next.map((t) => ({ ...t, buffer: cloneAudioBuffer(t.buffer) }));
      setHistory((prev) => {
        const sliced = prev.slice(0, histIdx + 1);
        const updated = [...sliced, cloned].slice(-15);
        setHistIdx(updated.length - 1);
        return updated;
      });
    },
    [histIdx],
  );

  const loadFiles = async (files: File[]) => {
    setBusy(true);
    try {
      const added: AudioTrack[] = [];
      for (const f of files) {
        const buf = await decodeAudioFile(f);
        added.push({
          id: Math.random().toString(36).slice(2, 9),
          name: f.name.replace(/\.[^.]+$/, ''),
          buffer: buf,
          offsetSec: 0,
          gain: 1,
          muted: false,
          solo: false,
        });
      }
      const next = [...tracks, ...added];
      setTracks(next);
      if (!activeId && added[0]) setActiveId(added[0].id);
      pushHist(next);
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    const auds = attachedFiles.filter(
      (f) => f.type.startsWith('audio/') || /\.(mp3|wav|ogg|flac|aac|m4a|opus|webm|wma|aiff?)$/i.test(f.name),
    );
    if (auds.length && tracks.length === 0) {
      loadFiles(auds);
    }
  }, [attachedFiles]);

  const stopPlayback = useCallback(() => {
    for (const n of activeNodesRef.current) {
      try {
        n.stop();
      } catch {
        // ignore
      }
    }
    activeNodesRef.current = [];
    cancelAnimationFrame(rafRef.current);
    setPlaying(false);
  }, []);

  useEffect(() => () => stopPlayback(), [stopPlayback]);

  const startPlayback = async (fromTime = playhead) => {
    if (!tracks.length) return;
    stopPlayback();
    const ctx = getAudioContext();
    if (ctx.state === 'suspended') await ctx.resume();

    const anySolo = tracks.some((t) => t.solo);
    const playable = tracks.filter((t) => !t.muted && (!anySolo || t.solo));
    if (!playable.length) return;

    const maxDur = Math.max(...playable.map((t) => t.offsetSec + t.buffer.duration));
    const startAt = fromTime >= maxDur ? 0 : fromTime;
    const nodes: AudioBufferSourceNode[] = [];

    for (const tr of playable) {
      const trEnd = tr.offsetSec + tr.buffer.duration;
      if (startAt >= trEnd) continue;
      const src = ctx.createBufferSource();
      src.buffer = tr.buffer;
      const gn = ctx.createGain();
      gn.gain.value = tr.gain;
      src.connect(gn);
      gn.connect(ctx.destination);

      if (startAt <= tr.offsetSec) {
        src.start(ctx.currentTime + (tr.offsetSec - startAt), 0);
      } else {
        src.start(0, startAt - tr.offsetSec);
      }
      nodes.push(src);
    }

    activeNodesRef.current = nodes;
    playStartCtxRef.current = ctx.currentTime;
    playStartOffsetRef.current = startAt;
    setPlaying(true);

    const tick = () => {
      const elapsed = ctx.currentTime - playStartCtxRef.current;
      const cur = playStartOffsetRef.current + elapsed;
      if (cur >= maxDur) {
        if (loop) {
          startPlayback(0);
          return;
        }
        setPlayhead(0);
        stopPlayback();
        return;
      }
      setPlayhead(cur);
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
  };

  const toggleMicRecord = async () => {
    if (recording && mediaRecRef.current) {
      mediaRecRef.current.stop();
      setRecording(false);
      return;
    }
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const rec = new MediaRecorder(stream);
    const chunks: BlobPart[] = [];
    rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
    rec.onstop = async () => {
      stream.getTracks().forEach((t) => t.stop());
      const blob = new Blob(chunks, { type: rec.mimeType || 'audio/webm' });
      const file = new File([blob], `mic-recording-${tracks.length + 1}.webm`, { type: blob.type });
      await loadFiles([file]);
    };
    mediaRecRef.current = rec;
    rec.start();
    setRecording(true);
  };

  const generateTone = () => {
    const ctx = getAudioContext();
    const sr = ctx.sampleRate;
    const len = sr * 4;
    const buf = ctx.createBuffer(1, len, sr);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      d[i] = Math.sin((2 * Math.PI * 440 * i) / sr) * 0.35;
    }
    const tr: AudioTrack = {
      id: Math.random().toString(36).slice(2, 9),
      name: t('daw.toneName'),
      buffer: buf,
      offsetSec: 0,
      gain: 1,
      muted: false,
      solo: false,
    };
    const next = [...tracks, tr];
    setTracks(next);
    setActiveId(tr.id);
    pushHist(next);
  };

  const updateActiveBuffer = (newBuf: AudioBuffer, nextOffset?: number) => {
    if (!activeTrack) return;
    stopPlayback();
    const next = tracks.map((t) =>
      t.id === activeTrack.id ? { ...t, buffer: newBuf, offsetSec: nextOffset ?? t.offsetSec } : t,
    );
    setTracks(next);
    setSelStart(null);
    setSelEnd(null);
    pushHist(next);
  };

  const applyCustomEffects = async () => {
    if (!activeTrack) return;
    setBusy(true);
    try {
      const processed = await applyAudioEffects(activeTrack.buffer, {
        speed,
        bassDb,
        midDb,
        trebleDb,
        reverbPreset,
        reverbMix,
        echoDelay,
        echoFeedback,
        distortion,
      });
      updateActiveBuffer(processed);
    } finally {
      setBusy(false);
    }
  };

  const applyVoicePreset = async (opts: AudioEffectOptions) => {
    if (!activeTrack) return;
    setBusy(true);
    try {
      const processed = await applyAudioEffects(activeTrack.buffer, opts);
      updateActiveBuffer(processed);
    } finally {
      setBusy(false);
    }
  };

  const mergeAllTracks = () => {
    if (tracks.length < 2) return;
    stopPlayback();
    const merged = mergeAudioBuffers(tracks.map((t) => t.buffer), crossfadeSec);
    const next: AudioTrack[] = [
      { id: Math.random().toString(36).slice(2, 9), name: t('daw.mergedName'), buffer: merged, offsetSec: 0, gain: 1, muted: false, solo: false },
    ];
    setTracks(next);
    setActiveId(next[0].id);
    setPlayhead(0);
    pushHist(next);
  };

  const exportWav = () => {
    if (!tracks.length) return;
    // Mix all non-muted tracks respecting their offsetSec & gain
    const ctx = getAudioContext();
    const sr = tracks[0].buffer.sampleRate;
    const totalLen = Math.max(1, Math.ceil(maxDuration * sr));
    const mixBuf = ctx.createBuffer(2, totalLen, sr);
    for (const tr of tracks) {
      if (tr.muted) continue;
      const startSample = Math.floor(tr.offsetSec * sr);
      for (let ch = 0; ch < 2; ch++) {
        const sd = tr.buffer.getChannelData(Math.min(ch, tr.buffer.numberOfChannels - 1));
        const dd = mixBuf.getChannelData(ch);
        for (let i = 0; i < sd.length && startSample + i < totalLen; i++) {
          dd[startSample + i] = Math.max(-1, Math.min(1, dd[startSample + i] + sd[i] * tr.gain));
        }
      }
    }
    const blob = encodeWavBlob(mixBuf);
    const name = `${activeTrack?.name || 'mix'}-studio.wav`;
    setOut({ blob, name });
    triggerDownload(blob, name);
  };

  return (
    <div className="studio-shell">
      <input
        ref={fileAddRef}
        type="file"
        accept="audio/*,.mp3,.wav,.ogg,.flac,.m4a,.aac,.opus,.webm"
        multiple
        className="hide"
        onChange={(e) => {
          if (e.target.files?.length) loadFiles(Array.from(e.target.files));
          e.target.value = '';
        }}
      />

      {/* Top Transport & Edit Bar */}
      <div className="studio-topbar">
        <div className="studio-group">
          <button
            type="button"
            className="btn-ghost btn-sm"
            disabled={!tracks.length}
            onClick={() => { stopPlayback(); setPlayhead(0); }}
            title={t('daw.skipStart')} aria-label={t('daw.skipStart')}
          >
            <SkipBack size={14} />
          </button>
          <button
            type="button"
            className="btn btn-sm"
            disabled={!tracks.length}
            onClick={() => (playing ? stopPlayback() : startPlayback(playhead))}
          >
            {playing ? <Pause size={14} /> : <Play size={14} />}
            {t(playing ? 'daw.pause' : 'daw.play')}
          </button>
          <button
            type="button"
            className="btn-ghost btn-sm"
            disabled={!tracks.length}
            onClick={() => { stopPlayback(); setPlayhead(0); }}
            title={t('common.stop')} aria-label={t('common.stop')}
          >
            <Square size={14} />
          </button>
          <button
            type="button"
            className={`btn-ghost btn-sm ${loop ? 'btn-ye' : ''}`}
            onClick={() => setLoop((l) => !l)}
            title={t('daw.loop')} aria-label={t('daw.loop')}
          >
            <Repeat size={14} />
          </button>

          <span style={{ fontFamily: 'var(--mono)', fontSize: 13, fontWeight: 700, background: 'var(--ink)', color: 'var(--ye)', padding: '4px 10px', borderRadius: 8 }}>
            {formatAudioTime(playhead)} / {formatAudioTime(maxDuration)}
          </span>
        </div>

        {/* Region Quick Actions */}
        <div className="studio-group">
          {selStart !== null && selEnd !== null && selEnd - selStart > 0.03 && activeTrack && (
            <>
              <button type="button" className="btn-ye btn btn-sm" onClick={() => updateActiveBuffer(trimAudioBuffer(activeTrack.buffer, selStart, selEnd), activeTrack.offsetSec + selStart)}>
                <Scissors size={13} /> {t('daw.trimSelection')}
              </button>
              <button type="button" className="btn-ghost btn-sm" onClick={() => updateActiveBuffer(cutRegionFromBuffer(activeTrack.buffer, selStart, selEnd))}>
                {t('daw.cut')}
              </button>
            </>
          )}
          {activeTrack && (
            <>
              <button type="button" className="btn-ghost btn-sm" onClick={() => updateActiveBuffer(trimAudioBuffer(activeTrack.buffer, 0, activeTrack.buffer.duration, 1.0, 0))}>
                {t('daw.fadeIn')}
              </button>
              <button type="button" className="btn-ghost btn-sm" onClick={() => updateActiveBuffer(trimAudioBuffer(activeTrack.buffer, 0, activeTrack.buffer.duration, 0, 1.0))}>
                {t('daw.fadeOut')}
              </button>
              <button type="button" className="btn-ghost btn-sm" onClick={() => updateActiveBuffer(normalizeAudioBuffer(activeTrack.buffer))}>
                {t('daw.normalize')}
              </button>
              <button type="button" className="btn-ghost btn-sm" onClick={() => updateActiveBuffer(reverseAudioBuffer(activeTrack.buffer))}>
                {t('au.reverse')}
              </button>
            </>
          )}
        </div>

        <div className="studio-group">
          <button type="button" className="btn-ghost btn-sm" onClick={() => fileAddRef.current?.click()}>
            <Upload size={14} /> {t('daw.addTrack')}
          </button>
          <button type="button" className={`btn-ghost btn-sm ${recording ? 'btn-coral' : ''}`} onClick={toggleMicRecord}>
            <Mic size={14} /> {t(recording ? 'common.stop' : 'daw.record')}
          </button>
          <button
            type="button"
            className="btn-ghost btn-sm"
            disabled={histIdx <= 0}
            aria-label={t('daw.undo')}
            onClick={() => {
              const prev = history[histIdx - 1];
              if (prev) {
                setTracks(prev.map((t) => ({ ...t, buffer: cloneAudioBuffer(t.buffer) })));
                setHistIdx(histIdx - 1);
              }
            }}
          >
            <Undo2 size={14} />
          </button>
          <button
            type="button"
            className="btn-ghost btn-sm"
            disabled={histIdx >= history.length - 1}
            aria-label={t('daw.redo')}
            onClick={() => {
              const nxt = history[histIdx + 1];
              if (nxt) {
                setTracks(nxt.map((t) => ({ ...t, buffer: cloneAudioBuffer(t.buffer) })));
                setHistIdx(histIdx + 1);
              }
            }}
          >
            <Redo2 size={14} />
          </button>
          <button type="button" className="btn-ghost btn-sm" onClick={() => setPxPerSec((p) => Math.max(30, p - 20))} title={t('daw.zoomOut')} aria-label={t('daw.zoomOut')}>
            <Minus size={13} />
          </button>
          <button type="button" className="btn-ghost btn-sm" onClick={() => setPxPerSec((p) => Math.min(240, p + 20))} title={t('daw.zoomIn')} aria-label={t('daw.zoomIn')}>
            <Plus size={13} />
          </button>
          <button type="button" className="btn btn-sm" onClick={exportWav} disabled={busy || !tracks.length}>
            <Download size={14} /> {t('daw.exportWav')}
          </button>
        </div>
      </div>

      {/* Main DAW Body */}
      <div className="studio-body" style={{ gridTemplateColumns: '1fr 300px', minHeight: 0, flex: 1 }}>
        {/* Multi-Track Timeline Area */}
        <div
          style={{ display: 'flex', flexDirection: 'column', overflow: 'auto', background: 'var(--secondary)' }}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            if (e.dataTransfer.files?.length) loadFiles(Array.from(e.dataTransfer.files));
          }}
        >
          {/* Sticky Time Ruler Row */}
          <div style={{ display: 'flex', position: 'sticky', top: 0, zIndex: 10, borderBottom: '1.5px solid var(--ink)', background: 'var(--secondary)' }}>
            <div style={{ width: 210, flexShrink: 0, padding: '5px 10px', background: '#fff', color: 'var(--ink)', fontSize: 11, fontWeight: 700, borderRight: '1.5px solid var(--ink)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span>{t('daw.tracksHeader', { count: tracks.length })}</span>
              <span style={{ fontFamily: 'var(--mono)', color: 'var(--bl-dark)' }}>{pxPerSec}px/s</span>
            </div>
            <div style={{ flex: 1, overflow: 'hidden' }}>
              <TimeRulerCanvas duration={maxDuration} pxPerSec={pxPerSec} playhead={playhead} onSeek={(t) => setPlayhead(t)} />
            </div>
          </div>

          {tracks.length === 0 ? (
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: 32, gap: 14, textAlign: 'center' }}>
              <div style={{ fontSize: 18, fontWeight: 800 }}>{t('daw.empty')}</div>
              <div style={{ fontSize: 13.5, color: 'var(--mute)', maxWidth: 440 }}>
                {t('daw.emptyHelp')}
              </div>
              <div className="row">
                <button type="button" className="btn" onClick={() => fileAddRef.current?.click()}>
                  <Upload size={15} /> {t('daw.openFile')}
                </button>
                <button type="button" className="btn-ye btn" onClick={toggleMicRecord}>
                  <Mic size={15} /> {t(recording ? 'au.stopRecording' : 'daw.recordMic')}
                </button>
                <button type="button" className="btn-ghost" onClick={generateTone}>
                  <Volume2 size={15} /> {t('daw.addTone')}
                </button>
              </div>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              {tracks.map((tr) => {
                const isAct = tr.id === activeTrack?.id;
                return (
                  <div
                    key={tr.id}
                    onClick={() => setActiveId(tr.id)}
                    style={{
                      display: 'flex',
                      borderBottom: '1.5px solid var(--line)',
                      background: isAct ? 'var(--green-soft)' : '#f4f5f4',
                    }}
                  >
                    {/* Track Control Header */}
                    <div
                      style={{
                        width: 210,
                        flexShrink: 0,
                        padding: '10px 10px',
                        background: '#fff',
                        borderRight: '1.5px solid var(--ink)',
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between',
                        gap: 6,
                      }}
                    >
                      <div className="row" style={{ justifyContent: 'space-between', flexWrap: 'nowrap' }}>
                        <b style={{ fontSize: 12.5, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{tr.name}</b>
                        <button
                          type="button"
                          className="btn-ghost btn-sm"
                          style={{ padding: '2px 5px', border: 0, color: 'var(--err)' }}
                          aria-label={t('common.remove')}
                          onClick={(e) => {
                            e.stopPropagation();
                            const next = tracks.filter((x) => x.id !== tr.id);
                            setTracks(next);
                            if (activeId === tr.id && next[0]) setActiveId(next[0].id);
                          }}
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>

                      <span style={{ fontSize: 10.5, fontFamily: 'var(--mono)', color: 'var(--mute)' }}>
                        {formatAudioTime(tr.buffer.duration)} · {t('daw.trackStart', { time: formatAudioTime(tr.offsetSec) })}
                      </span>

                      <div className="row" style={{ gap: 4 }} onClick={(e) => e.stopPropagation()}>
                        <button
                          type="button"
                          className={`btn-ghost btn-sm ${tr.muted ? 'btn-coral' : ''}`}
                          title={t('daw.mute')}
                          style={{ padding: '2px 7px' }}
                          onClick={() => setTracks((p) => p.map((x) => (x.id === tr.id ? { ...x, muted: !x.muted } : x)))}
                        >
                          M
                        </button>
                        <button
                          type="button"
                          className={`btn-ghost btn-sm ${tr.solo ? 'btn-ye' : ''}`}
                          title={t('daw.solo')}
                          style={{ padding: '2px 7px' }}
                          onClick={() => setTracks((p) => p.map((x) => (x.id === tr.id ? { ...x, solo: !x.solo } : x)))}
                        >
                          S
                        </button>
                        <input
                          type="range"
                          min={0}
                          max={1.5}
                          step={0.05}
                          value={tr.gain}
                          onChange={(e) => {
                            const g = Number(e.target.value);
                            setTracks((p) => p.map((x) => (x.id === tr.id ? { ...x, gain: g } : x)));
                          }}
                          style={{ width: 80 }}
                        />
                      </div>
                    </div>

                    {/* Track Clip (Draggable + Edge-Trimmable) */}
                    <div style={{ flex: 1, padding: '8px 12px', overflow: 'visible' }}>
                      <TrackClip
                        track={tr}
                        pxPerSec={pxPerSec}
                        selStart={selStart}
                        selEnd={selEnd}
                        playhead={playhead}
                        active={isAct}
                        onSelectRange={(s, e) => { setSelStart(s); setSelEnd(e); }}
                        onSeek={(t) => setPlayhead(t)}
                        onMoveOffset={(nextOffset) =>
                          setTracks((p) => p.map((x) => (x.id === tr.id ? { ...x, offsetSec: nextOffset } : x)))
                        }
                        onTrimEdges={(trimStart, trimEnd, nextOffset) => {
                          const trimmed = trimAudioBuffer(tr.buffer, trimStart, trimEnd);
                          const next = tracks.map((x) =>
                            x.id === tr.id ? { ...x, buffer: trimmed, offsetSec: nextOffset } : x,
                          );
                          setTracks(next);
                          pushHist(next);
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Docked Inspector */}
        <div className="studio-inspector">
          <div className="inspector-tabs">
            <button type="button" className={`inspector-tab ${rightTab === 'effects' ? 'active' : ''}`} onClick={() => setRightTab('effects')}>
              <Sliders size={12} style={{ verticalAlign: -2, marginRight: 4 }} /> {t('daw.tabEffects')}
            </button>
            <button type="button" className={`inspector-tab ${rightTab === 'voice' ? 'active' : ''}`} onClick={() => setRightTab('voice')}>
              <Wand2 size={12} style={{ verticalAlign: -2, marginRight: 4 }} /> {t('daw.tabVoice')}
            </button>
            <button type="button" className={`inspector-tab ${rightTab === 'mix' ? 'active' : ''}`} onClick={() => setRightTab('mix')}>
              <Plus size={12} style={{ verticalAlign: -2, marginRight: 4 }} /> {t('daw.tabMix')}
            </button>
          </div>

          {rightTab === 'effects' && (
            <div className="inspector-section" style={{ flex: 1 }}>
              <label className="field" style={{ gap: 2 }}>
                <div className="row" style={{ justifyContent: 'space-between', fontSize: 12 }}>
                  <span style={{ fontWeight: 600 }}>{t('au.speed')}</span>
                  <span style={{ fontFamily: 'var(--mono)' }}>{speed.toFixed(2)}×</span>
                </div>
                <input type="range" min={0.4} max={2.2} step={0.05} value={speed} onChange={(e) => setSpeed(Number(e.target.value))} />
              </label>

              <label className="field" style={{ gap: 2 }}>
                <div className="row" style={{ justifyContent: 'space-between', fontSize: 12 }}>
                  <span style={{ fontWeight: 600 }}>{t('au.bass')} (120Hz)</span>
                  <span style={{ fontFamily: 'var(--mono)' }}>{bassDb} dB</span>
                </div>
                <input type="range" min={-15} max={15} value={bassDb} onChange={(e) => setBassDb(Number(e.target.value))} />
              </label>

              <label className="field" style={{ gap: 2 }}>
                <div className="row" style={{ justifyContent: 'space-between', fontSize: 12 }}>
                  <span style={{ fontWeight: 600 }}>{t('au.mid')} (1kHz)</span>
                  <span style={{ fontFamily: 'var(--mono)' }}>{midDb} dB</span>
                </div>
                <input type="range" min={-15} max={15} value={midDb} onChange={(e) => setMidDb(Number(e.target.value))} />
              </label>

              <label className="field" style={{ gap: 2 }}>
                <div className="row" style={{ justifyContent: 'space-between', fontSize: 12 }}>
                  <span style={{ fontWeight: 600 }}>{t('au.treble')} (4.5kHz)</span>
                  <span style={{ fontFamily: 'var(--mono)' }}>{trebleDb} dB</span>
                </div>
                <input type="range" min={-15} max={15} value={trebleDb} onChange={(e) => setTrebleDb(Number(e.target.value))} />
              </label>

              <div className="field">
                <span className="field-label">{t('au.reverbSpace')}</span>
                <select className="select" value={reverbPreset} onChange={(e) => setReverbPreset(e.target.value as any)}>
                  <option value="none">{t('common.none')}</option>
                  <option value="room">{t('au.room')}</option>
                  <option value="plate">{t('au.plate')}</option>
                  <option value="hall">{t('au.hall')}</option>
                  <option value="cathedral">{t('au.cathedral')}</option>
                </select>
              </div>

              {reverbPreset !== 'none' && (
                <label className="field" style={{ gap: 2 }}>
                  <div className="row" style={{ justifyContent: 'space-between', fontSize: 12 }}>
                    <span style={{ fontWeight: 600 }}>{t('au.reverbMix')}</span>
                    <span style={{ fontFamily: 'var(--mono)' }}>{Math.round(reverbMix * 100)}%</span>
                  </div>
                  <input type="range" min={0.05} max={0.9} step={0.05} value={reverbMix} onChange={(e) => setReverbMix(Number(e.target.value))} />
                </label>
              )}

              <label className="field" style={{ gap: 2 }}>
                <div className="row" style={{ justifyContent: 'space-between', fontSize: 12 }}>
                  <span style={{ fontWeight: 600 }}>{t('au.echoDelay')}</span>
                  <span style={{ fontFamily: 'var(--mono)' }}>{echoDelay.toFixed(2)}s</span>
                </div>
                <input type="range" min={0} max={0.8} step={0.02} value={echoDelay} onChange={(e) => setEchoDelay(Number(e.target.value))} />
              </label>

              <label className="field" style={{ gap: 2 }}>
                <div className="row" style={{ justifyContent: 'space-between', fontSize: 12 }}>
                  <span style={{ fontWeight: 600 }}>{t('au.distortion')}</span>
                  <span style={{ fontFamily: 'var(--mono)' }}>{Math.round(distortion * 100)}%</span>
                </div>
                <input type="range" min={0} max={1} step={0.05} value={distortion} onChange={(e) => setDistortion(Number(e.target.value))} />
              </label>

              <button type="button" className="btn" disabled={busy || !activeTrack} onClick={applyCustomEffects}>
                <Sparkles size={14} /> {t(busy ? 'au.rendering' : 'daw.applyToTrack')}
              </button>
            </div>
          )}

          {rightTab === 'voice' && (
            <div className="inspector-section" style={{ flex: 1 }}>
              <span className="field-label">{t('daw.voicePresets')}</span>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {VOICE_PRESETS.map((vp) => (
                  <button
                    key={vp.id}
                    type="button"
                    className="btn-ghost"
                    style={{ justifyContent: 'flex-start', textAlign: 'left', flexDirection: 'column', alignItems: 'flex-start', gap: 2 }}
                    disabled={busy || !activeTrack}
                    onClick={() => applyVoicePreset(vp.effects)}
                  >
                    <b style={{ fontSize: 13 }}>{t(`au.voice.${vp.id}.name` as MessageKey)}</b>
                    <span style={{ fontSize: 11.5, color: 'var(--mute)', fontWeight: 400 }}>{t(`au.voice.${vp.id}.desc` as MessageKey)}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {rightTab === 'mix' && (
            <div className="inspector-section" style={{ flex: 1 }}>
              <span className="field-label">{t('daw.multiMerge')}</span>
              <label className="field" style={{ gap: 2 }}>
                <div className="row" style={{ justifyContent: 'space-between', fontSize: 12 }}>
                  <span style={{ fontWeight: 600 }}>{t('daw.crossfade')}</span>
                  <span style={{ fontFamily: 'var(--mono)' }}>{crossfadeSec.toFixed(1)}s</span>
                </div>
                <input type="range" min={0} max={5} step={0.1} value={crossfadeSec} onChange={(e) => setCrossfadeSec(Number(e.target.value))} />
              </label>
              <button type="button" className="btn" disabled={tracks.length < 2} onClick={mergeAllTracks}>
                {t('au.mergeN', { count: tracks.length })}
              </button>
              {out && (
                <div className="notice ok">
                  {t('daw.exported', { name: out.name, size: formatBytes(out.blob.size) })}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Status Bar */}
      <div className="studio-statusbar">
        <span>{t('daw.status', { count: tracks.length })}</span>
        <span>{t(busy ? 'au.rendering' : 'daw.ready')}</span>
      </div>
    </div>
  );
};
