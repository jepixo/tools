import type { Browser, Page } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { webm, type Packet } from '../src/tools/video/mux';
import { FILES } from './fixtures';

/* Short films of whatever a test needs to see, drawn and encoded in the browser, and the eyes and ears that look at what a tool made of them. */

const DIR = path.join(FILES, 'clips'), HOME = 'http://localhost:4173/xo.svg'; // Encoders only exist on a safe origin.
export interface Clip { seconds: number; w?: number; h?: number; fps?: number; /** Draws one picture: g, w, h, the time t and the number of the picture n. */ draw: string; /** The pitch of its sound, or none. */ hz?: number; bits?: number }
/** Every second is one of these colours. */
export const COLOURS = [[200, 30, 30], [30, 160, 40], [40, 60, 200], [220, 200, 40], [200, 60, 200], [40, 200, 200]];
export const SECONDS = `const C = ${JSON.stringify(COLOURS)}; g.fillStyle = 'rgb(' + C[Math.floor(t + 1e-6) % 6] + ')'; g.fillRect(0, 0, w, h);`;
/** Left red, right blue, with a white square in the top left corner that says which way up it is. */
export const CORNER = `g.fillStyle = 'rgb(200,30,30)'; g.fillRect(0, 0, w / 2, h); g.fillStyle = 'rgb(40,60,200)'; g.fillRect(w / 2, 0, w / 2, h); g.fillStyle = '#fff'; g.fillRect(0, 0, w / 4, h / 4);`;
/** A red block in front of a green screen. */
export const GREEN = `g.fillStyle = 'rgb(40,200,70)'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgb(220,40,40)'; g.fillRect(w * .35, h * .3, w * .3, h * .7);`;
/** Fine stripes, for whatever changes detail. */
export const DETAIL = `g.fillStyle = 'rgb(70,90,130)'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgb(225,180,120)'; for (let i = 0; i < 8; i++) g.fillRect(w * i / 8 + (n % 5), h * .15, w / 16, h * .7); g.fillStyle = '#fff'; g.beginPath(); g.arc(w * .7, h * .3, h * .12, 0, 7); g.fill();`;
/** Snow that needs many bits. */
export const NOISE = `const d = new ImageData(w, h); for (let i = 0; i < d.data.length; i += 65536) crypto.getRandomValues(d.data.subarray(i, i + 65536)); for (let i = 3; i < d.data.length; i += 4) d.data[i] = 255; g.putImageData(d, 0, 0);`;

/** Puts a finished clip in its place. When two tests make the same one the first stays, because a browser refuses a file that was replaced while it is open. */
const settle = (part: string, to: string) => { try { fs.linkSync(part, to); } catch (e) { if ((e as NodeJS.ErrnoException).code !== 'EEXIST') throw e; } finally { fs.rmSync(part); } };
/** Makes a clip once and gives its path. */
export async function clip(browser: Browser, name: string, c: Clip): Promise<string> {
  const to = path.join(DIR, `${name}.webm`); if (fs.existsSync(to)) return to; fs.mkdirSync(DIR, { recursive: true }); const { w = 320, h = 180, fps = 10 } = c, page = await browser.newPage();
  try {
    await page.goto(HOME); const count = Math.max(1, Math.round(c.seconds * fps));
    const made = await page.evaluate(async ({ w, h, fps, count, draw, hz, bits, seconds }) => {
      const b64 = (b: Uint8Array) => { let s = ''; for (let i = 0; i < b.length; i += 32768) s += String.fromCharCode(...b.subarray(i, i + 32768)); return btoa(s); }, take = (l: string[]) => (p: EncodedVideoChunk | EncodedAudioChunk) => { const b = new Uint8Array(p.byteLength); p.copyTo(b); l.push(`${p.timestamp / 1e6}|${p.type}|${b64(b)}`); };
      const film: string[] = [], sound: string[] = [], k = new OffscreenCanvas(w, h), g = k.getContext('2d')!, paint = new Function('g', 'w', 'h', 't', 'n', draw); let bad = '', head = '', put = take(film);
      const v = new VideoEncoder({ error: (e) => { bad = String(e); }, output: put }); v.configure({ codec: 'vp09.00.41.08', width: w, height: h, framerate: fps, bitrate: bits, latencyMode: bits > 5e6 ? 'realtime' : 'quality' });
      for (let n = 0; n < count; n++) { paint(g, w, h, n / fps, n); const f = new VideoFrame(k, { timestamp: Math.round((n * 1e6) / fps) }); v.encode(f, { keyFrame: n % Math.max(1, Math.round(fps)) === 0 }); f.close(); while (v.encodeQueueSize > 4) await new Promise((r) => setTimeout(r, 1)); if (bad) throw new Error(bad); }
      await v.flush(); if (hz) { put = take(sound); const a = new AudioEncoder({ error: (e) => { throw e; }, output: (p, m) => { put(p); const d = m?.decoderConfig?.description; if (d && !head) head = b64(new Uint8Array(d as ArrayBuffer)); } }); a.configure({ codec: 'opus', sampleRate: 48000, numberOfChannels: 2, bitrate: 96000 });
        for (let at = 0; at < seconds * 48000; at += 960) { const d = new Float32Array(1920); for (let i = 0; i < 960; i++) d[i] = d[960 + i] = Math.sin(((at + i) / 48000) * 2 * Math.PI * hz) * 0.4; const x = new AudioData({ format: 'f32-planar', sampleRate: 48000, numberOfFrames: 960, numberOfChannels: 2, timestamp: Math.round((at * 1e6) / 48000), data: d }); a.encode(x); x.close(); } await a.flush(); }
      return { film, sound, head };
    }, { w, h, fps, count, draw: c.draw, hz: c.hz ?? 0, bits: c.bits ?? 8e5, seconds: c.seconds });
    const read = (s: string): Packet => { const [at, kind, data] = s.split('|'); return { at: Number(at), key: kind === 'key', data: Buffer.from(data, 'base64') }; }, setup = new Uint8Array(Buffer.from(made.head, 'base64')), seconds = count / fps;
    const out = webm({ w, h, fps, video: true, ...(c.hz && { audio: { packets: made.sound.map(read), setup, codec: 'opus' as const, rate: 48000, size: 960, skip: new DataView(setup.buffer).getUint16(10, true) } }) }); made.film.map(read).forEach((p) => out.add(p));
    const part = `${to}.${process.pid}`; fs.writeFileSync(part, Buffer.from(await (await out.end(seconds)).arrayBuffer())); settle(part, to); return to;
  } finally { await page.close(); }
}

export interface Made { name: string; bytes: Buffer }
export interface Seen { w: number; h: number; seconds: number; /** Colours, [time][point]. */ at: number[][][]; /** How loud each tenth of a second is; nothing if there is no sound at all. */ loud: number[] | null; /** How strong these pitches are. */ tones: number[] }
/** Opens a film in the browser and looks at it at these times and places (0 to 1), and listens for these pitches. */
export const watch = (page: Page, f: Made, times: number[] = [], points: [number, number][] = [[0.5, 0.5]], tones: number[] = []): Promise<Seen> => page.evaluate(async ({ b64, type, times, points, tones }) => {
  const raw = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)), url = URL.createObjectURL(new Blob([raw], { type })), v = document.createElement('video'); v.muted = true; v.preload = 'auto'; v.src = url;
  await new Promise<void>((ok, no) => { v.onloadeddata = () => ok(); v.onerror = () => no(new Error(`The film does not open: ${v.error?.message}`)); });
  const c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true })!; c.width = v.videoWidth; c.height = v.videoHeight; const at: number[][][] = [];
  for (const t of times) { await new Promise<void>((ok) => { v.onseeked = () => ok(); v.currentTime = Math.min(t, v.duration - 0.001) || 0.0001; }); await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); g.clearRect(0, 0, c.width, c.height); g.drawImage(v, 0, 0); at.push(points.map(([x, y]) => { const n = 3, d = g.getImageData(Math.max(0, Math.min(c.width - n, Math.floor(x * c.width) - 1)), Math.max(0, Math.min(c.height - n, Math.floor(y * c.height) - 1)), n, n).data, s = [0, 0, 0, 0]; d.forEach((p, i) => { s[i % 4] += p / (n * n); }); return s.map(Math.round); })); }
  let loud: number[] | null = null, strong: number[] = []; try { const a = await new OfflineAudioContext(1, 48000, 48000).decodeAudioData(raw.buffer.slice(0)), d = a.getChannelData(0), step = 4800; loud = Array.from({ length: Math.floor(d.length / step) }, (_, i) => { let m = 0; for (let k = i * step; k < (i + 1) * step; k++) m = Math.max(m, Math.abs(d[k])); return m; }); strong = tones.map((hz) => { let x = 0, y = 0; const a = Math.floor(d.length * 0.2), b = Math.floor(d.length * 0.8); for (let i = a; i < b; i++) { x += d[i] * Math.cos((2 * Math.PI * hz * i) / 48000); y += d[i] * Math.sin((2 * Math.PI * hz * i) / 48000); } return (2 * Math.hypot(x, y)) / (b - a); }); } catch { /* a film without sound */ }
  const out = { w: v.videoWidth, h: v.videoHeight, seconds: v.duration, at, loud, tones: strong }; v.removeAttribute('src'); v.load(); URL.revokeObjectURL(url); return out;
}, { b64: f.bytes.toString('base64'), type: f.name.endsWith('.webm') ? 'video/webm' : 'video/mp4', times, points, tones });
/** The pictures of a moving GIF: how many, how large, how long, and the colour in the middle of some of them. */
export const gif = (page: Page, f: Made, ...ask: number[]) => page.evaluate(async ({ b64, ask }) => {
  const raw = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)), d = new ImageDecoder({ data: raw, type: 'image/gif' }); await d.tracks.ready; await d.completed; const count = d.tracks.selectedTrack!.frameCount, at: number[][] = []; let w = 0, h = 0, seconds = 0;
  for (let i = 0; i < count; i++) { const { image } = await d.decode({ frameIndex: i }); w = image.displayWidth; h = image.displayHeight; seconds += (image.duration ?? 0) / 1e6; if (ask.includes(i)) { const c = new OffscreenCanvas(w, h), g = c.getContext('2d')!; g.drawImage(image, 0, 0); at.push([...g.getImageData(w >> 1, h >> 1, 1, 1).data]); } image.close(); } return { count, w, h, seconds, at };
}, { b64: f.bytes.toString('base64'), ask });

/** An old film as cameras once wrote them: AVI, with a JPEG for each picture and plain sound. */
export async function avi(browser: Browser, name: string, { seconds = 2, w = 160, h = 120, fps = 10, draw = SECONDS, hz = 440 } = {}): Promise<string> {
  const to = path.join(DIR, `${name}.avi`); if (fs.existsSync(to)) return to; fs.mkdirSync(DIR, { recursive: true }); const page = await browser.newPage(), rate = 22050, each = rate / fps;
  try {
    await page.goto(HOME); const shots = (await page.evaluate(async ({ w, h, fps, count, draw }) => { const k = new OffscreenCanvas(w, h), g = k.getContext('2d')!, paint = new Function('g', 'w', 'h', 't', 'n', draw), out: string[] = []; for (let n = 0; n < count; n++) { paint(g, w, h, n / fps, n); const b = new Uint8Array(await (await k.convertToBlob({ type: 'image/jpeg', quality: 0.9 })).arrayBuffer()); let s = ''; b.forEach((x) => { s += String.fromCharCode(x); }); out.push(btoa(s)); } return out; }, { w, h, fps, count: seconds * fps, draw })).map((s) => Buffer.from(s, 'base64'));
    const u32 = (...l: number[]) => { const b = Buffer.alloc(l.length * 4); l.forEach((n, i) => b.writeUInt32LE(n >>> 0, i * 4)); return b; }, u16 = (...l: number[]) => { const b = Buffer.alloc(l.length * 2); l.forEach((n, i) => b.writeUInt16LE(n, i * 2)); return b; };
    const box = (id: string, ...l: Buffer[]) => { const b = Buffer.concat(l); return Buffer.concat([Buffer.from(id), u32(b.length), b, Buffer.alloc(b.length % 2)]); }, list = (id: string, ...l: Buffer[]) => box('LIST', Buffer.from(id), ...l), four = (s: string) => Buffer.from(s), big = Math.max(...shots.map((s) => s.length));
    const strf = Buffer.concat([u32(40, w, h), u16(1, 24), four('MJPG'), u32(w * h * 3, 0, 0, 0, 0)]), wave = Buffer.concat([u16(1, 1), u32(rate, rate * 2), u16(2, 16)]);
    const movi: Buffer[] = [], index: Buffer[] = []; let off = 4; const add = (id: string, b: Buffer) => { const x = box(id, b); index.push(four(id), u32(16, off, b.length)); off += x.length; movi.push(x); };
    shots.forEach((s, n) => { add('00dc', s); const b = Buffer.alloc(each * 2); for (let i = 0; i < each; i++) b.writeInt16LE(Math.round(Math.sin(((n * each + i) / rate) * 2 * Math.PI * hz) * 12000), i * 2); add('01wb', b); });
    const hdrl = list('hdrl', box('avih', u32(1e6 / fps, 1e6, 0, 0x10, shots.length, 0, 2, big, w, h, 0, 0, 0, 0)), list('strl', box('strh', four('vidsMJPG'), u32(0, 0, 0, 1, fps, 0, shots.length, big, 0xffffffff, 0), u16(0, 0, w, h)), box('strf', strf)), list('strl', box('strh', four('auds'), u32(0, 0, 0, 0, 2, rate * 2, 0, shots.length * each, each * 2, 0xffffffff, 2), u16(0, 0, 0, 0)), box('strf', wave)));
    const part = `${to}.${process.pid}`; fs.writeFileSync(part, box('RIFF', four('AVI '), hdrl, list('movi', ...movi), box('idx1', ...index))); settle(part, to); return to;
  } finally { await page.close(); }
}
/** Writes into the head of an MP4 that it has to be turned by a quarter, as phones do. */
export function phone(bytes: Buffer): Buffer { const b = Buffer.from(bytes); for (let at = b.indexOf('tkhd'); at > 0; at = b.indexOf('tkhd', at + 4)) { const m = at + 4 + (b[at + 4] === 1 ? 52 : 40); if (b.readUInt32BE(m + 36) === 0) continue; [0, 0x10000, 0, 0xffff0000, 0, 0, b.readUInt32BE(m + 40), 0, 0x40000000].forEach((n, i) => b.writeUInt32BE(n >>> 0, m + i * 4)); } return b; }
