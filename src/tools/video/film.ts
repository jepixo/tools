import { clamp } from '../media/kit';
import { mp4, ogg, webm, type Film, type Heard, type Packet } from './mux';

export const RATE = 48000;
export const fade = (at: number, len: number, a: number, b: number) => clamp(Math.min(a > 0 ? at / a : 1, b > 0 ? (len - at) / b : 1), 0, 1);
const breathe = () => new Promise<void>((ok) => setTimeout(ok, 0));

/** Plays sound faster or slower at the same pitch: short overlapping pieces, each moved to where it fits the one before best. */
export async function paced(list: Float32Array[], speed: number): Promise<Float32Array[]> {
  const n = list[0].length, out = Math.round(n / speed), W = 1920, H = W / 2, reach = 480, res = list.map(() => new Float32Array(out + W)), mono = new Float32Array(n), win = Float32Array.from({ length: W }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / W)); let mark = performance.now();
  for (const d of list) for (let i = 0; i < n; i++) mono[i] += d[i];
  for (let o = 0, last = -1; o < out; o += H) {
    const ideal = Math.round(o * speed); let from = ideal;
    if (last >= 0) {
      const like = last + H; let best = -Infinity; const score = (s: number, step: number) => { let dot = 0, e = 1e-9; for (let i = 0; i < W; i += step) { const x = mono[s + i] ?? 0; dot += x * (mono[like + i] ?? 0); e += x * x; } return dot / Math.sqrt(e); };
      const look = (a: number, b: number, by: number, step: number) => { for (let s = Math.max(0, a); s <= b; s += by) { const v = score(s, step); if (v > best) { best = v; from = s; } } }; look(ideal - reach, ideal + reach, 8, 8); const near = from; best = -Infinity; look(near - 8, near + 8, 1, 2);
    }
    list.forEach((d, c) => { for (let i = 0; i < W; i++) res[c][o + i] += (d[from + i] ?? 0) * (o === 0 && i < H ? 1 : win[i]); }); last = from;
    if (performance.now() - mark > 30) { await breathe(); mark = performance.now(); }
  }
  return res.map((r) => r.subarray(0, out));
}

/** Whether a film has any sound, as far as the browser tells. */
export const speaks = (url: string) => new Promise<boolean>((ok) => { const v = document.createElement('video') as HTMLVideoElement & { captureStream?: () => MediaStream; mozHasAudio?: boolean }; v.muted = true; v.onerror = () => ok(false); v.onloadeddata = () => { let has = !!v.mozHasAudio; try { has ||= !!v.captureStream?.().getAudioTracks().length; } catch { /* not told */ } v.removeAttribute('src'); v.load(); ok(has); }; v.src = url; });

const AVC = ['avc1.640028', 'avc1.64002a', 'avc1.640033', 'avc1.640034', 'avc1.4d0033', 'avc1.42e033'], VP9 = ['vp09.00.40.08', 'vp09.00.51.08', 'vp09.00.10.08'];
interface Want { ext: string; w: number; h: number; fps: number; bits: number; /** Keeps see-through parts see-through. Only WebM can. */ clear?: boolean }
export const videoSetup = async ({ ext, w, h, fps, bits }: Want): Promise<VideoEncoderConfig | undefined> => { if (typeof VideoEncoder === 'undefined') return undefined; for (const codec of ext === 'mp4' ? AVC : VP9) { const c: VideoEncoderConfig = { codec, width: w, height: h, bitrate: bits, framerate: fps, latencyMode: 'quality', ...(ext === 'mp4' && { avc: { format: 'avc' as const } }) }; if ((await VideoEncoder.isConfigSupported(c).catch(() => undefined))?.supported) return c; } return undefined; };
export const soundSetup = async (ext: string, bitrate = 192_000, sampleRate = RATE): Promise<AudioEncoderConfig | undefined> => { if (typeof AudioEncoder === 'undefined') return undefined; for (const codec of ext === 'mp4' ? ['mp4a.40.2', 'opus'] : ['opus']) { const c: AudioEncoderConfig = { codec, sampleRate, numberOfChannels: 2, bitrate }; if ((await AudioEncoder.isConfigSupported(c).catch(() => undefined))?.supported) return c; } return undefined; };
export const canFilm = async (want: Want) => !!(await videoSetup(want)) && !!(await soundSetup(want.ext));

export const copy = (c: { byteLength: number; copyTo: (b: Uint8Array) => void }) => { const b = new Uint8Array(c.byteLength); c.copyTo(b); return b; };
export const raw = (d?: AllowSharedBufferSource) => (!d ? new Uint8Array() : d instanceof ArrayBuffer ? new Uint8Array(d.slice(0)) : new Uint8Array((d as ArrayBufferView).buffer as ArrayBuffer, (d as ArrayBufferView).byteOffset, (d as ArrayBufferView).byteLength).slice());

/** Stereo at 48 kHz, whole or in stretches. */
export type Sound = AudioBuffer | AsyncIterable<AudioBuffer>;
/** Draws every single frame, however long each takes, and writes the file. `frame` draws the picture at a time. */
export async function film(want: Want, seconds: number, picture: HTMLCanvasElement, sound: Sound | undefined, frame: (t: number) => Promise<void>, off: () => boolean): Promise<Blob | null> {
  const vc = await videoSetup(want); if (!vc || (sound && !(await soundSetup(want.ext)))) throw new Error('This browser cannot do that');
  // The sound comes first, so that the pictures can go into the file as they are made and do not pile up.
  const audio = sound && (await voice(want.ext, sound, off)); if (audio === null) return null;
  const about: Film = { w: want.w, h: want.h, fps: want.fps, video: true, clear: want.clear && want.ext === 'webm', audio }, file = (want.ext === 'mp4' ? mp4 : webm)(about); let setup = new Uint8Array(), bad: unknown; const fail = (e: unknown) => { bad ??= e; };
  // See-through video is two films in one: the colours, and the holes as shades of grey.
  const line: Packet[] = [], holes = new Map<number, Uint8Array>(), split = want.clear && want.ext === 'webm' ? splitter(want.w, want.h) : undefined, put = () => { while (line.length) { const [p] = line, at = Math.round(p.at * 1e6); if (split) { p.clear = holes.get(at); if (!p.clear) return; holes.delete(at); } file.add(p); line.shift(); } };
  const ve = new VideoEncoder({ error: fail, output: (c, m) => { if (m?.decoderConfig?.description) setup = raw(m.decoderConfig.description); if (m?.decoderConfig?.colorSpace) about.full = !!m.decoderConfig.colorSpace.fullRange; line.push({ data: copy(c), at: c.timestamp / 1e6, key: c.type === 'key' }); put(); } }); ve.configure(vc);
  const he = split && new VideoEncoder({ error: fail, output: (c) => { holes.set(c.timestamp, copy(c)); put(); } }); he?.configure({ ...vc, bitrate: Math.max(200_000, Math.round(want.bits / 3)) });
  const total = Math.max(1, Math.round(seconds * want.fps));
  try {
    for (let i = 0; i < total; i++) {
      await file.ready(); await frame(i / want.fps); if (off()) return null; if (bad) throw bad;
      const when = { timestamp: Math.round((i * 1e6) / want.fps), duration: Math.round(1e6 / want.fps) }, keyFrame = i % Math.max(1, Math.round(want.fps * 2)) === 0;
      if (split && he) { const h = new VideoFrame(split.holes(picture), { ...when, format: 'I420', codedWidth: want.w, codedHeight: want.h }); he.encode(h, { keyFrame }); h.close(); }
      const f = new VideoFrame(split ? split.colours(picture) : picture, when); ve.encode(f, { keyFrame }); f.close();
      do await breathe(); while ((ve.encodeQueueSize > 6 || (he?.encodeQueueSize ?? 0) > 6) && !bad);
    }
    await ve.flush(); await he?.flush(); if (bad) throw bad;
    return await file.end(total / want.fps, setup);
  } finally { file.stop(); if (ve.state !== 'closed') ve.close(); if (he && he.state !== 'closed') he.close(); }
}

/** Takes a see-through picture apart. The colours run on a little past their edges, or the black next to them would shine through. */
function splitter(w: number, h: number) {
  const solid = document.createElement('canvas'), s = solid.getContext('2d')!, soft = [8, 32].map((by) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w / by)); c.height = Math.max(1, Math.round(h / by)); return c; }), size = w * h, half = Math.ceil(w / 2) * Math.ceil(h / 2), out = new Uint8Array(size + half * 2).fill(128, size); solid.width = w; solid.height = h;
  return {
    colours: (from: HTMLCanvasElement) => {
      s.globalCompositeOperation = 'copy'; s.drawImage(from, 0, 0); s.globalCompositeOperation = 'destination-over'; let was: HTMLCanvasElement = from;
      for (const c of soft) { const g = c.getContext('2d')!; g.globalCompositeOperation = 'copy'; g.drawImage(was, 0, 0, c.width, c.height); was = c; for (let i = 0; i < 6; i++) s.drawImage(c, 0, 0, w, h); }
      s.fillStyle = '#000'; s.fillRect(0, 0, w, h); return solid;
    },
    holes: (from: HTMLCanvasElement) => { const { data } = from.getContext('2d')!.getImageData(0, 0, w, h); for (let i = 0, j = 3; i < size; i++, j += 4) out[i] = data[j]; return out; },
  };
}

/** Encodes sound for a file of this kind. Nothing comes back when it was called off. */
async function voice(ext: string, sound: Sound, off: () => boolean, bitrate = 192_000): Promise<(Heard & { /** Samples there are to hear. */ length: number }) | null> {
  const ac = await soundSetup(ext, bitrate); if (!ac) throw new Error('This browser cannot do that'); const a = { packets: [] as Packet[], setup: new Uint8Array() }; let bad: unknown; const fail = (e: unknown) => { bad ??= e; };
  const ae = new AudioEncoder({ error: fail, output: (c, m) => { a.packets.push({ data: copy(c), at: c.timestamp / 1e6, key: true }); if (m?.decoderConfig?.description) a.setup = raw(m.decoderConfig.description); } }); ae.configure(ac);
  const aac = ac.codec !== 'opus', run = aac ? 2048 : 0, n = 4800; let length = 0, at = 0, room = new Float32Array(n * 2), held = 0;
  const send = async () => { const d = new AudioData({ format: 'f32-planar', sampleRate: RATE, numberOfFrames: n, numberOfChannels: 2, timestamp: Math.round((at / RATE) * 1e6), data: room }); ae.encode(d); d.close(); at += n; held = 0; room = new Float32Array(n * 2); while (ae.encodeQueueSize > 50 && !off() && !bad) await breathe(); };
  const put = async (L: Float32Array, R: Float32Array) => { for (let i = 0; i < L.length;) { const k = Math.min(n - held, L.length - i); room.set(L.subarray(i, i + k), held); room.set(R.subarray(i, i + k), n + held); held += k; i += k; if (held === n) { await send(); if (off() || bad) return; } } };
  try {
    // AAC loses its first moment, so it gets a run-up that players then skip. A little silence follows too, so that nothing is left waiting inside the encoder.
    const quiet = (k: number) => put(new Float32Array(k), new Float32Array(k)); await quiet(run);
    for await (const b of sound instanceof AudioBuffer ? [sound] : sound) { length += b.length; await put(b.getChannelData(0), b.getChannelData(b.numberOfChannels > 1 ? 1 : 0)); if (bad) throw bad; if (off()) return null; }
    if (off()) return null; await quiet(4096); if (held) await send(); await ae.flush(); if (bad) throw bad;
  } finally { if (ae.state !== 'closed') ae.close(); }
  const head = a.setup, audio = { ...a, codec: aac ? ('aac' as const) : ('opus' as const), rate: RATE, size: aac ? 1024 : 960, skip: aac ? run + (await warmup(ac)) : head.length > 11 ? head[10] | (head[11] << 8) : 312, length };
  if (!aac && !head.length) audio.setup = Uint8Array.from([...'OpusHead'].map((c) => c.charCodeAt(0)).concat([1, 2, 56, 1, 0x80, 0xbb, 0, 0, 0, 0, 0]));
  return audio;
}
/** The kinds of small sound file this browser can write. */
export const canSing = async () => { const l: ('m4a' | 'opus')[] = []; if ((await soundSetup('mp4'))?.codec.startsWith('mp4a')) l.push('m4a'); if (await soundSetup('webm')) l.push('opus'); return l; };
/** Writes a file with nothing but sound. It has to come at 48 kHz. */
export async function song(kind: 'm4a' | 'opus', sound: Sound, bitrate = 192_000, off = () => false): Promise<Blob | null> { const audio = await voice(kind === 'm4a' ? 'mp4' : 'webm', sound, off, bitrate); return audio && (kind === 'm4a' ? mp4({ w: 0, h: 0, fps: 30, audio }).end(audio.length / RATE) : ogg(audio, audio.length)); }

const shotOf = (c: HTMLCanvasElement) => new Promise<Blob>((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error('A picture is too large'))), 'image/png'));
/** Every frame as a picture of its own, in one folder. */
export async function stillsOf(name: string, fps: number, seconds: number, picture: HTMLCanvasElement, frame: (t: number) => Promise<void>, off: () => boolean): Promise<Blob | null> {
  const { default: JSZip } = await import('jszip'), zip = new JSZip(), n = Math.max(1, Math.round(seconds * fps)), size = Math.max(4, String(n).length);
  for (let i = 0; i < n; i++) { await frame(i / fps); if (off()) return null; zip.file(`${name} ${String(i + 1).padStart(size, '0')}.png`, await shotOf(picture)); await breathe(); } return zip.generateAsync({ type: 'blob' });
}
export async function gifOf(fps: number, clear: boolean, seconds: number, picture: HTMLCanvasElement, frame: (t: number) => Promise<void>, off: () => boolean): Promise<Blob | null> {
  const { GIFEncoder, applyPalette, quantize } = await import('gifenc'), gif = GIFEncoder(), n = Math.max(1, Math.round(seconds * fps)); let due = 0, was: { data: Uint8ClampedArray; w: number; h: number; wait: number } | undefined;
  const put = () => { if (!was) return; const { data, w, h, wait } = was, format = clear ? 'rgba4444' : 'rgb565', palette = quantize(data, 256, clear ? { format, oneBitAlpha: true } : { format }), hole = clear ? palette.findIndex((c) => c[3] === 0) : -1; gif.writeFrame(applyPalette(data, palette, format), w, h, { palette, delay: wait * 10, repeat: 0, transparent: hole >= 0, transparentIndex: Math.max(0, hole), dispose: clear ? 2 : 1 }); };
  // GIF counts in hundredths of a second, so what is rounded off one frame goes to the next. Frames that look alike become one that stays longer.
  for (let i = 0; i < n; i++) {
    await frame(i / fps); if (off()) return null; const { width: w, height: h } = picture, { data } = picture.getContext('2d')!.getImageData(0, 0, w, h), end = Math.round(((i + 1) * 100) / fps), wait = end - due, old = was && new Uint32Array(was.data.buffer), now = new Uint32Array(data.buffer); due = end;
    if (was && old && was.wait + wait < 6000 && now.every((v, k) => v === old[k])) was.wait += wait; else { put(); was = { data, w, h, wait }; } await breathe();
  }
  put(); gif.finish(); return new Blob([gif.bytes().buffer as ArrayBuffer], { type: 'image/gif' });
}
/** How many samples an AAC encoder puts in front differs from system to system, so a short tick is sent through and looked for. */
export async function warmup(ac: AudioEncoderConfig): Promise<number> {
  try {
    const got: EncodedAudioChunk[] = [], heard: number[] = [], none = () => undefined; let told: AudioDecoderConfig | undefined;
    const e = new AudioEncoder({ error: none, output: (c, m) => { got.push(c); told ??= m?.decoderConfig; } }), n = 9600, HIT = 4000; e.configure(ac);
    const data = new Float32Array(n * 2); for (let i = 0; i < 480; i++) data[HIT + i] = data[n + HIT + i] = Math.sin(i / 6) * 0.9; const s = new AudioData({ format: 'f32-planar', sampleRate: ac.sampleRate, numberOfFrames: n, numberOfChannels: 2, timestamp: 0, data }); e.encode(s); s.close(); await e.flush(); e.close(); if (!told) return 0;
    const d = new AudioDecoder({ error: none, output: (a) => { const b = new Float32Array(a.numberOfFrames); a.copyTo(b, { planeIndex: 0, format: 'f32-planar' }); for (const v of b) heard.push(v); a.close(); } }); d.configure(told); got.forEach((c) => d.decode(c)); await d.flush(); d.close();
    const at = heard.findIndex((v) => Math.abs(v) > 0.45); return at < 0 ? 0 : Math.max(0, at - HIT - 3);
  } catch { return 0; }
}
