export interface AudioEffectOptions {
  gain?: number;
  speed?: number;
  bassDb?: number;
  midDb?: number;
  trebleDb?: number;
  reverbPreset?: 'none' | 'room' | 'hall' | 'cathedral' | 'plate';
  reverbMix?: number;
  echoDelay?: number;
  echoFeedback?: number;
  distortion?: number;
  bandpass?: { freq: number; q: number } | null;
  robotHz?: number;
  fadeIn?: number;
  fadeOut?: number;
}

export interface VoicePreset {
  id: string;
  name: string;
  desc: string;
  effects: AudioEffectOptions;
}

export const VOICE_PRESETS: VoicePreset[] = [
  {
    id: 'chipmunk',
    name: 'Chipmunk / High Pitch',
    desc: 'Fast, bright high-pitched voice',
    effects: { speed: 1.5, trebleDb: 4, bassDb: -4 },
  },
  {
    id: 'deep',
    name: 'Deep / Villain',
    desc: 'Low-pitched cinematic bass voice',
    effects: { speed: 0.74, bassDb: 7, trebleDb: -3 },
  },
  {
    id: 'robot',
    name: 'Robot / Vocoder',
    desc: 'Metallic ring-modulated synth voice',
    effects: { robotHz: 52, distortion: 0.22, midDb: 4 },
  },
  {
    id: 'radio',
    name: 'Walkie-Talkie / Radio',
    desc: 'Crisp filtered comms transmission',
    effects: { bandpass: { freq: 1850, q: 2.6 }, distortion: 0.32, gain: 1.25 },
  },
  {
    id: 'megaphone',
    name: 'Megaphone / PA',
    desc: 'Punchy bullhorn speaker overdrive',
    effects: { bandpass: { freq: 1400, q: 1.5 }, distortion: 0.45, gain: 1.35 },
  },
  {
    id: 'cathedral',
    name: 'Cathedral Choir',
    desc: 'Lush long-tail cathedral reverb',
    effects: { reverbPreset: 'cathedral', reverbMix: 0.55 },
  },
  {
    id: 'stadium',
    name: 'Stadium Announcer',
    desc: 'Arena echo + hall ambience',
    effects: { reverbPreset: 'hall', reverbMix: 0.38, echoDelay: 0.26, echoFeedback: 0.32 },
  },
  {
    id: 'underwater',
    name: 'Underwater',
    desc: 'Muffled deep low-pass submersion',
    effects: { bassDb: 10, trebleDb: -15, reverbPreset: 'hall', reverbMix: 0.42 },
  },
];

let sharedCtx: AudioContext | null = null;
export function getAudioContext(): AudioContext {
  if (!sharedCtx || sharedCtx.state === 'closed') {
    const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    sharedCtx = new Ctor();
  }
  return sharedCtx;
}

export async function decodeAudioFile(file: File): Promise<AudioBuffer> {
  const ctx = getAudioContext();
  const buf = await file.arrayBuffer();
  return ctx.decodeAudioData(buf.slice(0));
}

export function formatAudioTime(sec: number): string {
  if (!isFinite(sec) || sec < 0) sec = 0;
  const mins = Math.floor(sec / 60);
  const secs = Math.floor(sec % 60);
  const ms = Math.floor((sec % 1) * 100);
  const past = mins >= 60 ? `${Math.floor(mins / 60)}:` : '';
  return `${past}${String(mins % 60).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${String(ms).padStart(2, '0')}`;
}

export function cloneAudioBuffer(src: AudioBuffer): AudioBuffer {
  const ctx = getAudioContext();
  const out = ctx.createBuffer(src.numberOfChannels, src.length, src.sampleRate);
  for (let ch = 0; ch < src.numberOfChannels; ch++) {
    out.getChannelData(ch).set(src.getChannelData(ch));
  }
  return out;
}

export function trimAudioBuffer(
  src: AudioBuffer,
  startSec: number,
  endSec: number,
  fadeInSec = 0,
  fadeOutSec = 0,
): AudioBuffer {
  const sr = src.sampleRate;
  const sIdx = Math.max(0, Math.floor(startSec * sr));
  const eIdx = Math.min(src.length, Math.floor(endSec * sr));
  const len = Math.max(1, eIdx - sIdx);
  const ctx = getAudioContext();
  const out = ctx.createBuffer(src.numberOfChannels, len, sr);
  const fiSamples = Math.min(len, Math.floor(fadeInSec * sr));
  const foSamples = Math.min(len, Math.floor(fadeOutSec * sr));

  for (let ch = 0; ch < src.numberOfChannels; ch++) {
    const srcData = src.getChannelData(ch);
    const dstData = out.getChannelData(ch);
    for (let i = 0; i < len; i++) {
      let v = srcData[sIdx + i] || 0;
      if (fiSamples > 0 && i < fiSamples) {
        v *= i / fiSamples;
      }
      if (foSamples > 0 && i >= len - foSamples) {
        v *= (len - 1 - i) / foSamples;
      }
      dstData[i] = v;
    }
  }
  return out;
}

export function cutRegionFromBuffer(src: AudioBuffer, startSec: number, endSec: number): AudioBuffer {
  const sr = src.sampleRate;
  const sIdx = Math.max(0, Math.floor(startSec * sr));
  const eIdx = Math.min(src.length, Math.floor(endSec * sr));
  const cutLen = Math.max(0, eIdx - sIdx);
  const newLen = Math.max(1, src.length - cutLen);
  const ctx = getAudioContext();
  const out = ctx.createBuffer(src.numberOfChannels, newLen, sr);

  for (let ch = 0; ch < src.numberOfChannels; ch++) {
    const sd = src.getChannelData(ch);
    const dd = out.getChannelData(ch);
    dd.set(sd.subarray(0, sIdx), 0);
    if (eIdx < src.length) {
      dd.set(sd.subarray(eIdx), sIdx);
    }
  }
  return out;
}

export function mergeAudioBuffers(buffers: AudioBuffer[], crossfadeSec = 0): AudioBuffer {
  if (buffers.length === 0) throw new Error('No audio buffers to merge');
  if (buffers.length === 1) return cloneAudioBuffer(buffers[0]);

  const sr = buffers[0].sampleRate;
  const chCount = Math.max(...buffers.map((b) => b.numberOfChannels));
  const cfSamples = Math.max(0, Math.floor(crossfadeSec * sr));

  // A crossfade takes at most half of either sound, so that the two at the ends of a short one never meet.
  const lens = buffers.map((b) => Math.max(1, Math.round((b.length / b.sampleRate) * sr)));
  const overlaps = lens.map((n, i) => (i === 0 ? 0 : Math.min(cfSamples, Math.floor(lens[i - 1] / 2), Math.floor(n / 2))));
  const totalLen = lens.reduce((sum, n, i) => sum + n - overlaps[i], 0);

  const ctx = getAudioContext();
  const out = ctx.createBuffer(chCount, totalLen, sr);

  let writeOffset = 0;
  for (let bi = 0; bi < buffers.length; bi++) {
    const b = buffers[bi];
    const ratio = b.sampleRate / sr;
    const bLen = lens[bi], overlap = overlaps[bi];
    const startAt = writeOffset - overlap;

    for (let ch = 0; ch < chCount; ch++) {
      const sd = b.getChannelData(Math.min(ch, b.numberOfChannels - 1));
      const dd = out.getChannelData(ch);
      for (let i = 0; i < bLen; i++) {
        const srcPos = i * ratio;
        const idx0 = Math.min(sd.length - 1, Math.floor(srcPos));
        const frac = srcPos - idx0;
        const idx1 = Math.min(sd.length - 1, idx0 + 1);
        const sample = sd[idx0] * (1 - frac) + sd[idx1] * frac;

        if (i < overlap) {
          const t = i / overlap;
          const fadeOut = Math.cos(t * Math.PI * 0.5);
          const fadeIn = Math.sin(t * Math.PI * 0.5);
          dd[startAt + i] = dd[startAt + i] * fadeOut + sample * fadeIn;
        } else {
          dd[startAt + i] = sample;
        }
      }
    }
    writeOffset = startAt + bLen;
  }

  return out;
}

export function normalizeAudioBuffer(src: AudioBuffer, targetPeak = 0.96): AudioBuffer {
  let maxAbs = 0;
  for (let ch = 0; ch < src.numberOfChannels; ch++) {
    const d = src.getChannelData(ch);
    for (let i = 0; i < d.length; i++) {
      const a = Math.abs(d[i]);
      if (a > maxAbs) maxAbs = a;
    }
  }
  const out = cloneAudioBuffer(src);
  if (maxAbs < 1e-6) return out;
  const gain = targetPeak / maxAbs;
  for (let ch = 0; ch < out.numberOfChannels; ch++) {
    const d = out.getChannelData(ch);
    for (let i = 0; i < d.length; i++) {
      d[i] = Math.max(-1, Math.min(1, d[i] * gain));
    }
  }
  return out;
}

export function reverseAudioBuffer(src: AudioBuffer): AudioBuffer {
  const out = cloneAudioBuffer(src);
  for (let ch = 0; ch < out.numberOfChannels; ch++) {
    out.getChannelData(ch).reverse();
  }
  return out;
}

const REVERB_SECONDS = { room: 0.6, plate: 1.3, hall: 2.2, cathedral: 3.8 };

function createImpulseResponse(ctx: BaseAudioContext, preset: 'room' | 'hall' | 'cathedral' | 'plate'): AudioBuffer {
  const sr = ctx.sampleRate;
  const dur = REVERB_SECONDS[preset];
  const decay = preset === 'room' ? 3.5 : preset === 'plate' ? 2.8 : preset === 'hall' ? 2.2 : 1.7;
  const len = Math.floor(sr * dur);
  const ir = ctx.createBuffer(2, len, sr);
  for (let ch = 0; ch < 2; ch++) {
    const d = ir.getChannelData(ch);
    for (let i = 0; i < len; i++) {
      d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
    }
  }
  return ir;
}

function makeDistortionCurve(amount: number): Float32Array<ArrayBuffer> {
  const k = amount * 120;
  const n = 44100;
  const buf = new ArrayBuffer(n * 4);
  const curve = new Float32Array(buf);
  const deg = Math.PI / 180;
  for (let i = 0; i < n; i++) {
    const x = (i * 2) / n - 1;
    curve[i] = ((3 + k) * x * 20 * deg) / (Math.PI + k * Math.abs(x));
  }
  return curve;
}

export async function applyAudioEffects(src: AudioBuffer, opts: AudioEffectOptions): Promise<AudioBuffer> {
  const speed = Math.max(0.25, Math.min(3, opts.speed ?? 1));
  // Room at the end for the reverb to fade and for the echoes to drop below 0.3 %.
  const feedback = Math.min(0.8, opts.echoFeedback ?? 0.35);
  const ring = opts.reverbPreset && opts.reverbPreset !== 'none' && opts.reverbMix !== 0 ? REVERB_SECONDS[opts.reverbPreset] : 0;
  const echoes = opts.echoDelay ? opts.echoDelay * (1 + Math.ceil(Math.log(0.003) / Math.log(Math.max(0.01, feedback)))) : 0;
  const tailSec = Math.max(0.05, ring + echoes);
  const outLen = Math.max(1, Math.ceil((src.length / speed) + tailSec * src.sampleRate));
  const offline = new OfflineAudioContext(src.numberOfChannels, outLen, src.sampleRate);

  const source = offline.createBufferSource();
  source.buffer = src;
  source.playbackRate.value = speed;

  let head: AudioNode = source;

  // 3-Band EQ
  if (opts.bassDb) {
    const low = offline.createBiquadFilter();
    low.type = 'lowshelf';
    low.frequency.value = 120;
    low.gain.value = opts.bassDb;
    head.connect(low);
    head = low;
  }
  if (opts.midDb) {
    const mid = offline.createBiquadFilter();
    mid.type = 'peaking';
    mid.frequency.value = 1000;
    mid.Q.value = 1.0;
    mid.gain.value = opts.midDb;
    head.connect(mid);
    head = mid;
  }
  if (opts.trebleDb) {
    const high = offline.createBiquadFilter();
    high.type = 'highshelf';
    high.frequency.value = 4500;
    high.gain.value = opts.trebleDb;
    head.connect(high);
    head = high;
  }

  // Bandpass (Telephone / Radio / Megaphone)
  if (opts.bandpass) {
    const bp = offline.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = opts.bandpass.freq;
    bp.Q.value = opts.bandpass.q;
    head.connect(bp);
    head = bp;
  }

  // Distortion
  if (opts.distortion && opts.distortion > 0) {
    const shaper = offline.createWaveShaper();
    shaper.curve = makeDistortionCurve(opts.distortion);
    shaper.oversample = '2x';
    head.connect(shaper);
    head = shaper;
  }

  // Robot Ring Modulator
  if (opts.robotHz && opts.robotHz > 0) {
    const osc = offline.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.value = opts.robotHz;
    const modGain = offline.createGain();
    modGain.gain.value = 0.5;
    osc.connect(modGain.gain);
    head.connect(modGain);
    osc.start(0);
    head = modGain;
  }

  // Master Gain + Fades
  const master = offline.createGain();
  const baseGain = opts.gain ?? 1;
  const dur = src.duration / speed;
  master.gain.setValueAtTime(opts.fadeIn && opts.fadeIn > 0 ? 0.0001 : baseGain, 0);
  if (opts.fadeIn && opts.fadeIn > 0) {
    master.gain.linearRampToValueAtTime(baseGain, Math.min(dur, opts.fadeIn));
  }
  if (opts.fadeOut && opts.fadeOut > 0 && dur > opts.fadeOut) {
    master.gain.setValueAtTime(baseGain, dur - opts.fadeOut);
    master.gain.linearRampToValueAtTime(0.0001, dur);
  }

  // Echo / Delay
  if (opts.echoDelay && opts.echoDelay > 0) {
    const delay = offline.createDelay(2.0);
    delay.delayTime.value = opts.echoDelay;
    const fb = offline.createGain();
    fb.gain.value = feedback;
    head.connect(delay);
    delay.connect(fb);
    fb.connect(delay);
    delay.connect(master);
  }

  // Reverb
  if (opts.reverbPreset && opts.reverbPreset !== 'none') {
    const mix = Math.min(1, Math.max(0, opts.reverbMix ?? 0.35));
    const dry = offline.createGain();
    dry.gain.value = 1 - mix * 0.5;
    const wet = offline.createGain();
    wet.gain.value = mix;
    const convolver = offline.createConvolver();
    convolver.buffer = createImpulseResponse(offline, opts.reverbPreset);
    head.connect(dry);
    dry.connect(master);
    head.connect(convolver);
    convolver.connect(wet);
    wet.connect(master);
  } else {
    head.connect(master);
  }

  master.connect(offline.destination);
  source.start(0);
  return offline.startRendering();
}

/** Left and right of a sound. Surround sound is folded into them, so the voices in its centre channel are kept. */
function leftRight(b: AudioBuffer): [Float32Array, Float32Array] {
  const n = b.numberOfChannels, first = b.getChannelData(0); if (n < 3) return [first, n > 1 ? b.getChannelData(1) : first];
  // Left, right, centre, bass, then the ones beside and behind in pairs. Three, four and five channels leave some of these out.
  const centre = n === 4 ? -1 : 2, sides = n === 4 || n === 3 ? n - 1 : n === 5 ? 3 : 4, sum = [0, 1].map((side) => {
    const out = b.getChannelData(side).slice(), add = [centre]; for (let c = n === 4 ? 2 + side : sides + side; n > 3 && c < n; c += 2) add.push(c);
    for (const c of add) if (c >= 0) { const d = b.getChannelData(c); for (let i = 0; i < out.length; i++) out[i] += d[i] * Math.SQRT1_2; }
    return out;
  }) as [Float32Array, Float32Array];
  let top = 1; for (const d of sum) for (let i = 0; i < d.length; i++) if (Math.abs(d[i]) > top) top = Math.abs(d[i]);
  if (top > 1) for (const d of sum) for (let i = 0; i < d.length; i++) d[i] /= top;
  return sum;
}

export function encodeWavBlob(buffer: AudioBuffer, mono = false): Blob {
  const numCh = mono ? 1 : Math.min(2, buffer.numberOfChannels);
  const sr = buffer.sampleRate;
  const len = buffer.length;
  const dataSize = len * numCh * 2;
  const ab = new ArrayBuffer(44 + dataSize);
  const view = new DataView(ab);

  const writeStr = (off: number, s: string) => {
    for (let i = 0; i < s.length; i++) view.setUint8(off + i, s.charCodeAt(i));
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, numCh, true);
  view.setUint32(24, sr, true);
  view.setUint32(28, sr * numCh * 2, true);
  view.setUint16(32, numCh * 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, dataSize, true);

  let offset = 44;
  const [ch0, ch1] = leftRight(buffer);

  for (let i = 0; i < len; i++) {
    if (mono && buffer.numberOfChannels > 1) {
      const s = Math.max(-1, Math.min(1, (ch0[i] + ch1[i]) * 0.5));
      view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
      offset += 2;
    } else {
      const s0 = Math.max(-1, Math.min(1, ch0[i]));
      view.setInt16(offset, s0 < 0 ? s0 * 0x8000 : s0 * 0x7fff, true);
      offset += 2;
      if (numCh === 2) {
        const s1 = Math.max(-1, Math.min(1, ch1[i]));
        view.setInt16(offset, s1 < 0 ? s1 * 0x8000 : s1 * 0x7fff, true);
        offset += 2;
      }
    }
  }

  return new Blob([ab], { type: 'audio/wav' });
}

export function drawWaveform(
  canvas: HTMLCanvasElement,
  buffer: AudioBuffer,
  opts?: {
    waveColor?: string;
    bgColor?: string;
    selStart?: number;
    selEnd?: number;
    playhead?: number;
  },
) {
  const w = canvas.width;
  const h = canvas.height;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = opts?.bgColor ?? '#181818';
  ctx.fillRect(0, 0, w, h);

  // Centerline
  ctx.strokeStyle = 'rgba(255,255,255,0.12)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, h / 2);
  ctx.lineTo(w, h / 2);
  ctx.stroke();

  // Selection highlight
  if (
    typeof opts?.selStart === 'number' &&
    typeof opts?.selEnd === 'number' &&
    opts.selEnd > opts.selStart
  ) {
    const sx = (opts.selStart / buffer.duration) * w;
    const ex = (opts.selEnd / buffer.duration) * w;
    ctx.fillStyle = 'rgba(76, 175, 80, 0.25)';
    ctx.fillRect(sx, 0, ex - sx, h);
  }

  const data = buffer.getChannelData(0);
  const step = Math.max(1, Math.floor(data.length / w));
  const amp = h / 2;
  ctx.fillStyle = opts?.waveColor ?? '#4caf50';

  for (let x = 0; x < w; x++) {
    let min = 1.0;
    let max = -1.0;
    const start = x * step;
    for (let j = 0; j < step; j++) {
      const v = data[start + j] ?? 0;
      if (v < min) min = v;
      if (v > max) max = v;
    }
    const yTop = (1 - max) * amp;
    const yBot = (1 - min) * amp;
    ctx.fillRect(x, yTop, 1, Math.max(1, yBot - yTop));
  }

  // Playhead
  if (typeof opts?.playhead === 'number' && buffer.duration > 0) {
    const px = Math.min(w - 1, Math.max(0, (opts.playhead / buffer.duration) * w));
    ctx.strokeStyle = '#f9dc5c';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(px, 0);
    ctx.lineTo(px, h);
    ctx.stroke();
  }
}
