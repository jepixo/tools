import { getAudioContext } from '../../utils/audioCore';
import { spool } from '../media/spool';

export const FRAME = 2048;
const HOP = 512, HALF = FRAME / 2;
const COS = Float32Array.from({ length: HALF }, (_, i) => Math.cos((2 * Math.PI * i) / FRAME)), SIN = Float32Array.from({ length: HALF }, (_, i) => Math.sin((2 * Math.PI * i) / FRAME));
const REV = Uint16Array.from({ length: FRAME }, (_, i) => { let r = 0; for (let b = 0; b < 11; b++) r |= ((i >> b) & 1) << (10 - b); return r; });
const HANN = Float32Array.from({ length: FRAME }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / FRAME));

export function fft(re: Float32Array, im: Float32Array, back = false) {
  for (let i = 0; i < FRAME; i++) { const j = REV[i]; if (j > i) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
  for (let s = 2; s <= FRAME; s *= 2) {
    const h = s / 2, k = FRAME / s;
    for (let i = 0; i < FRAME; i += s) for (let j = 0; j < h; j++) { const c = COS[j * k], d = back ? SIN[j * k] : -SIN[j * k], q = i + j + h, x = re[q] * c - im[q] * d, y = re[q] * d + im[q] * c; re[q] = re[i + j] - x; im[q] = im[i + j] - y; re[i + j] += x; im[i + j] += y; }
  }
}
export const toDb = (v: number) => 20 * Math.log10(Math.max(v, 1e-7));
export const toAmp = (d: number) => 10 ** (d / 20);
/** Decibels as text, without a minus in front of nothing. */
export const dbText = (v: number) => toDb(v).toFixed(1).replace(/^-0\.0$/, '0.0');

const re = new Float32Array(FRAME), im = new Float32Array(FRAME);
/** Loudness of every pitch around one sample, in dB below full. */
export function column(data: Float32Array, centre: number, out: Float32Array) {
  const from = Math.round(centre) - HALF; for (let i = 0; i < FRAME; i++) { re[i] = (data[from + i] ?? 0) * HANN[i]; im[i] = 0; }
  fft(re, im); for (let k = 0; k < HALF; k++) out[k] = 10 * Math.log10((re[k] * re[k] + im[k] * im[k]) / (HALF * HALF / 4) + 1e-13);
}

export const like = (b: AudioBuffer, length = b.length) => getAudioContext().createBuffer(b.numberOfChannels, Math.max(1, length), b.sampleRate);
export function mapBuffer(b: AudioBuffer, fn: (from: Float32Array, to: Float32Array, ch: number) => void, length = b.length) { const out = like(b, length); for (let c = 0; c < b.numberOfChannels; c++) fn(b.getChannelData(c), out.getChannelData(c), c); return out; }

/** Changes a stretch of time, and only the pitches between `lo` and `hi`. "heal" rebuilds it from the sound on either side. What is outside stays as it was, sample for sample. */
export function repaint(b: AudioBuffer, a: number, z: number, lo: number, hi: number, how: 'heal' | number): AudioBuffer {
  const sr = b.sampleRate, s0 = a * sr, s1 = z * sr, k0 = Math.floor((lo * FRAME) / sr), k1 = Math.ceil((hi * FRAME) / sr);
  return mapBuffer(b, (src, out) => {
    out.set(src); const xr = new Float32Array(FRAME), xi = new Float32Array(FRAME);
    const load = (at: number) => { for (let i = 0; i < FRAME; i++) { xr[i] = (src[at + i] ?? 0) * HANN[i]; xi[i] = 0; } fft(xr, xi); };
    const around = (from: number) => { const m = new Float32Array(HALF + 1); let n = 0; for (let j = 0; j < 6; j++) { const at = Math.round(from + j * HOP); if (at < 0 || at + FRAME > src.length) continue; load(at); for (let k = 0; k <= HALF; k++) m[k] += Math.hypot(xr[k], xi[k]); n++; } if (n) for (let k = 0; k <= HALF; k++) m[k] /= n; return n ? m : null; };
    let before: Float32Array | null = null, after: Float32Array | null = null; if (how === 'heal') { before = around(s0 - FRAME - 5 * HOP); after = around(s1); before ??= after; after ??= before; }
    for (let at = Math.floor((s0 - FRAME) / HOP) * HOP; at < s1; at += HOP) {
      const mid = at + HALF, edge = Math.min(1, Math.max(0, Math.min(mid - s0, s1 - mid) / HALF + 0.75)); if (edge <= 0) continue; load(at); const p = Math.min(1, Math.max(0, (mid - s0) / Math.max(1, s1 - s0)));
      for (let k = 0; k <= HALF; k++) {
        const side = Math.min(1, Math.max(0, Math.min(k - k0, k1 - k) / 2 + 0.5)); let g = 0;
        if (side > 0) { if (how === 'heal') { const m = Math.hypot(xr[k], xi[k]), want = before && after ? before[k] * (1 - p) + after[k] * p : 0; g = m > want ? want / m - 1 : 0; } else g = how - 1; g *= side * edge; }
        xr[k] *= g; xi[k] *= g; if (k && k < HALF) { xr[FRAME - k] = xr[k]; xi[FRAME - k] = -xi[k]; }
      }
      fft(xr, xi, true); for (let i = 0; i < FRAME; i++) if (at + i >= 0 && at + i < out.length) out[at + i] += (xr[i] / FRAME) * HANN[i] / 1.5;
    }
  });
}

/** What the noise looks like, for the Noise Reduction plugin. Its frames are windowed the same way the plugin does. */
export function noisePrint(b: AudioBuffer, a: number, z: number): Float32Array | null {
  const out = new Float32Array(HALF + 1), d = b.getChannelData(0), from = Math.round(a * b.sampleRate), to = Math.round(z * b.sampleRate); let n = 0;
  for (let at = from; at + FRAME <= to; at += HOP) { for (let i = 0; i < FRAME; i++) { re[i] = d[at + i] * Math.sqrt(HANN[i]); im[i] = 0; } fft(re, im); for (let k = 0; k <= HALF; k++) out[k] += re[k] * re[k] + im[k] * im[k]; n++; }
  if (!n) return null; for (let k = 0; k <= HALF; k++) out[k] = Math.sqrt(out[k] / n) * 1.15; return out;
}

/** Swaps samples `a` to `z` for another sound, or for nothing, with a tiny fade over the joins so they do not click. */
export function splice(b: AudioBuffer, a: number, z: number, put?: AudioBuffer): AudioBuffer {
  const sr = b.sampleRate, i0 = Math.round(a * sr), i1 = Math.round(z * sr), mid = put?.length ?? 0, f = Math.min(Math.round(sr * 0.003), Math.floor(i0 / 2), Math.floor((b.length - i1) / 2));
  return mapBuffer(b, (src, out, c) => {
    out.set(src.subarray(0, i0)); if (put) out.set(put.getChannelData(Math.min(c, put.numberOfChannels - 1)), i0); out.set(src.subarray(i1), i0 + mid);
    for (const [joint, l, r] of put ? [[i0, src[i0 - 1] ?? 0, out[i0] ?? 0], [i0 + mid, out[i0 + mid - 1] ?? 0, src[i1] ?? 0]] : [[i0, src[i0 - 1] ?? 0, src[i1] ?? 0]]) { const d = (r - l) / 2; for (let i = 0; i < f; i++) { const w = 1 - i / f; if (joint - 1 - i >= 0) out[joint - 1 - i] += d * w; if (joint + i < out.length) out[joint + i] -= d * w; } }
  }, b.length - (i1 - i0) + mid);
}
export const slice = (b: AudioBuffer, a: number, z: number) => { const i = Math.round(a * b.sampleRate), n = Math.max(1, Math.round(z * b.sampleRate) - i); return mapBuffer(b, (src, out) => out.set(src.subarray(i, i + n)), n); };
export const shape = (b: AudioBuffer, a: number, z: number, gain: (p: number) => number) => { const i0 = Math.round(a * b.sampleRate), i1 = Math.min(b.length, Math.round(z * b.sampleRate)); return mapBuffer(b, (src, out) => { out.set(src); for (let i = i0; i < i1; i++) out[i] *= gain((i - i0) / Math.max(1, i1 - i0)); }); };
export function peakOf(b: AudioBuffer, a = 0, z = b.duration) { let m = 0; for (let c = 0; c < b.numberOfChannels; c++) { const d = b.getChannelData(c); for (let i = Math.round(a * b.sampleRate), e = Math.min(d.length, Math.round(z * b.sampleRate)); i < e; i++) { const v = Math.abs(d[i]); if (v > m) m = v; } } return m; }

/** Whole-programme loudness in LUFS (ITU-R BS.1770). */
export function loudness(b: AudioBuffer): number { const m = meter(b.sampleRate); m.add(b); return m.value(); }
/** The same for sound that comes in stretches. Every one but the last has to be a whole number of tenths of a second long. */
export function meter(sr: number) {
  const kf = (f: number) => Math.tan((Math.PI * f) / sr), k1 = kf(1681.974450955533), q1 = 0.7071752369554196, vh = 10 ** (3.999843853973347 / 20), vb = vh ** 0.4996667741545416, a0 = 1 + k1 / q1 + k1 * k1, k2 = kf(38.13547087602444), q2 = 0.5003270373238773, c0 = 1 + k2 / q2 + k2 * k2;
  const F = [[(vh + (vb * k1) / q1 + k1 * k1) / a0, (2 * (k1 * k1 - vh)) / a0, (vh - (vb * k1) / q1 + k1 * k1) / a0, (2 * (k1 * k1 - 1)) / a0, (1 - k1 / q1 + k1 * k1) / a0], [1, -2, 1, (2 * (k2 * k2 - 1)) / c0, (1 - k2 / q2 + k2 * k2) / c0]];
  const hop = Math.round(sr / 10), all: Float64Array[] = [], zs = [new Float64Array(8), new Float64Array(8)];
  return {
    add: (b: AudioBuffer) => {
      const steps = new Float64Array(Math.floor(b.length / hop)); all.push(steps);
      for (let c = 0; c < 2; c++) { const d = b.getChannelData(Math.min(c, b.numberOfChannels - 1)), z = zs[c]; for (let i = 0; i < steps.length * hop; i++) { let x = d[i]; for (let k = 0; k < 2; k++) { const f = F[k], o = k * 4, y = f[0] * x + f[1] * z[o] + f[2] * z[o + 1] - f[3] * z[o + 2] - f[4] * z[o + 3]; z[o + 1] = z[o]; z[o] = x; z[o + 3] = z[o + 2]; z[o + 2] = y; x = y; } steps[(i / hop) | 0] += (x * x) / hop; } }
    },
    value: (): number => {
      const steps = all.flatMap((x) => [...x]), lufs = (v: number) => -0.691 + 10 * Math.log10(v + 1e-12), mean = (l: number[]) => l.reduce((x, y) => x + y, 0) / l.length, blocks: number[] = []; for (let i = 0; i + 4 <= steps.length; i++) blocks.push((steps[i] + steps[i + 1] + steps[i + 2] + steps[i + 3]) / 4);
      const loud = blocks.filter((v) => lufs(v) > -70); if (!loud.length) return -Infinity; const gate = lufs(mean(loud)) - 10; return lufs(mean(loud.filter((v) => lufs(v) > gate)));
    },
  };
}

type Bits = 16 | 24 | 32;
/** The start of a WAV file. One that is too large for the usual kind says so, in the way broadcasters agreed on. */
function wavHead(ch: number, rate: number, bits: Bits, frames: number): Uint8Array<ArrayBuffer> {
  const by = bits / 8, size = frames * ch * by, wide = size > 0xfffffff0 - 100, at = wide ? 36 : 0, v = new DataView(new ArrayBuffer(44 + at)), text = (o: number, s: string) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
  text(0, wide ? 'RF64' : 'RIFF'); v.setUint32(4, wide ? 0xffffffff : 36 + size, true); text(8, 'WAVE'); if (wide) { text(12, 'ds64'); v.setUint32(16, 28, true); v.setBigUint64(20, BigInt(36 + at + size), true); v.setBigUint64(28, BigInt(size), true); v.setBigUint64(36, BigInt(frames), true); }
  text(at + 12, 'fmt '); v.setUint32(at + 16, 16, true); v.setUint16(at + 20, bits === 32 ? 3 : 1, true); v.setUint16(at + 22, ch, true); v.setUint32(at + 24, rate, true); v.setUint32(at + 28, rate * ch * by, true); v.setUint16(at + 32, ch * by, true); v.setUint16(at + 34, bits, true); text(at + 36, 'data'); v.setUint32(at + 40, wide ? 0xffffffff : size, true);
  return new Uint8Array(v.buffer);
}
function wavBody(b: AudioBuffer, bits: Bits): ArrayBuffer {
  const ch = Math.min(2, b.numberOfChannels), n = b.length, d = Array.from({ length: ch }, (_, c) => b.getChannelData(c));
  if (bits === 32) { const v = new Float32Array(n * ch); for (let c = 0; c < ch; c++) for (let i = 0, o = c, s = d[c]; i < n; i++, o += ch) v[o] = s[i]; return v.buffer; }
  if (bits === 16) { const v = new Int16Array(n * ch); for (let c = 0; c < ch; c++) for (let i = 0, o = c, s = d[c]; i < n; i++, o += ch) v[o] = Math.max(-32768, Math.min(32767, Math.round(Math.max(-1, Math.min(1, s[i])) * 32767 + Math.random() - Math.random()))); return v.buffer; }
  const v = new Uint8Array(n * ch * 3); for (let c = 0; c < ch; c++) for (let i = 0, o = c * 3, s = d[c]; i < n; i++, o += ch * 3) { const x = Math.round(Math.max(-1, Math.min(1, s[i])) * 8388607); v[o] = x; v[o + 1] = x >> 8; v[o + 2] = x >> 16; } return v.buffer;
}
/** WAV at 16 or 24 bits, or 32-bit float. */
export const wav = (b: AudioBuffer, bits: Bits): Blob => new Blob([wavHead(Math.min(2, b.numberOfChannels), b.sampleRate, bits, b.length), wavBody(b, bits)], { type: 'audio/wav' });
/** The same for stereo that comes in stretches. */
export async function wavOf(sound: AsyncIterable<AudioBuffer>, bits: Bits, off = () => false): Promise<Blob> { const out = spool(); let n = 0, rate = 48000; try { for await (const b of sound) { out.push(new Uint8Array(wavBody(b, bits))); n += b.length; rate = b.sampleRate; await out.ready(); } if (off()) throw new Error('Stopped'); return await out.end([wavHead(2, rate, bits, n)], 'audio/wav'); } finally { out.stop(); } }
