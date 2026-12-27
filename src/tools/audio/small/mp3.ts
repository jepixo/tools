/** Writes MP3 files. The encoder (LAME, see public/licenses/mp3-encoder.txt) is loaded only when the first one is saved. */
export const MP3_RATES = [32000, 44100, 48000];
export type Kbps = 64 | 96 | 128 | 192 | 256 | 320;
interface Sides { length: number; numberOfChannels: number; sampleRate: number; getChannelData(c: number): Float32Array }

/** How long one frame is in bytes, as its own first bytes say. MPEG-1 layer 3 only, which is all that is written here. */
export function frameSize(b: Uint8Array, at = 0): number {
  if (b[at] !== 0xff || (b[at + 1] & 0xfe) !== 0xfa) return 0; const kbps = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320][b[at + 2] >> 4], rate = [44100, 48000, 32000][(b[at + 2] >> 2) & 3];
  return kbps && rate ? Math.floor((144_000 * kbps) / rate) + ((b[at + 2] >> 1) & 1) : 0;
}
const LATE = 576;
/** A first frame without sound that says how long the music really is, so that players leave out the silence every MP3 has around it. */
export function headed(mp3: Uint8Array, samples: number): Uint8Array {
  let frames = 0; for (let at = 0; at < mp3.length;) { const n = frameSize(mp3, at); if (!n) break; frames++; at += n; } if (!frames) return mp3;
  const head = mp3.slice(0, 4); head[2] &= ~2; const size = frameSize(head), one = new Uint8Array(size), v = new DataView(one.buffer), mono = head[3] >> 6 === 3, at = 4 + (mono ? 17 : 32); if (size < at + 156) return mp3; one.set(head);
  const say = (s: string, i: number) => { for (let k = 0; k < s.length; k++) one[i + k] = s.charCodeAt(k); }, total = mp3.length + size; say('Info', at); v.setUint32(at + 4, 15); v.setUint32(at + 8, frames); v.setUint32(at + 12, total); for (let i = 0; i < 100; i++) one[at + 16 + i] = Math.min(255, Math.floor((i * 256) / 100)); v.setUint32(at + 116, 60);
  const lame = at + 120, pad = Math.min(4095, Math.max(0, frames * 1152 - LATE - samples)); say('LAME3.100', lame); one[lame + 9] = 1; one[lame + 20] = 255; one[lame + 21] = LATE >> 4; one[lame + 22] = ((LATE & 15) << 4) | (pad >> 8); one[lame + 23] = pad & 255; v.setUint32(lame + 28, total);
  let crc = 0; const eat = (x: number) => { crc ^= x; for (let k = 0; k < 8; k++) crc = crc & 1 ? (crc >>> 1) ^ 0xa001 : crc >>> 1; }; for (const x of mp3) eat(x); v.setUint16(lame + 32, crc); crc = 0; for (let i = 0; i < lame + 34; i++) eat(one[i]); v.setUint16(lame + 34, crc);
  const out = new Uint8Array(total); out.set(one); out.set(mp3, size); return out;
}

/** A sound that comes piece by piece, as an MP3, always stereo. Only what is already written stays in memory. */
export async function mp3Of(pieces: AsyncIterable<Sides>, rate: number, kbps: Kbps = 192): Promise<Blob> {
  const worker = new Worker(new URL('./mp3.worker.ts', import.meta.url), { type: 'module' }), parts: Uint8Array[] = []; let n = 0;
  const ask = (m: object) => new Promise<Uint8Array>((ok, no) => { worker.onmessage = (e) => (e.data instanceof Uint8Array ? ok(e.data) : no(new Error(String(e.data)))); worker.onerror = (e) => no(new Error(e.message || 'mp3')); worker.postMessage(m); });
  try {
    await ask({ rate, channels: 2, kbps }); for await (const p of pieces) { n += p.length; parts.push(await ask({ sides: [0, 1].map((c) => p.getChannelData(Math.min(c, p.numberOfChannels - 1)).slice()) })); }
    parts.push(await ask({ end: true })); const all = new Uint8Array(parts.reduce((s, p) => s + p.length, 0)); let at = 0; for (const p of parts) { all.set(p, at); at += p.length; } return new Blob([headed(all, n) as BlobPart], { type: 'audio/mpeg' });
  } finally { worker.terminate(); }
}

/** The sound as an MP3 of one steady bitrate. It has to come at one of `MP3_RATES`. Nothing comes back when it was called off. */
export async function mp3(sound: Sides, kbps: Kbps = 192, off = () => false): Promise<Blob | null> {
  const n = sound.length, channels = Math.min(2, sound.numberOfChannels), worker = new Worker(new URL('./mp3.worker.ts', import.meta.url), { type: 'module' }), parts: Uint8Array[] = [], STEP = 1152 * 200;
  const ask = (m: object, move: Transferable[] = []) => new Promise<Uint8Array>((ok, no) => { worker.onmessage = (e) => (e.data instanceof Uint8Array ? ok(e.data) : no(new Error(String(e.data)))); worker.onerror = (e) => no(new Error(e.message || 'mp3')); worker.postMessage(m, move); });
  try {
    await ask({ rate: sound.sampleRate, channels, kbps });
    for (let at = 0; at < n; at += STEP) { if (off()) return null; const sides = Array.from({ length: channels }, (_, c) => sound.getChannelData(c).slice(at, at + STEP)); parts.push(await ask({ sides }, sides.map((s) => s.buffer))); }
    parts.push(await ask({ end: true })); if (off()) return null; const all = new Uint8Array(parts.reduce((s, p) => s + p.length, 0)); let at = 0; for (const p of parts) { all.set(p, at); at += p.length; } return new Blob([headed(all, n) as BlobPart], { type: 'audio/mpeg' });
  } finally { worker.terminate(); }
}
