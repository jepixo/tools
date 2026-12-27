import { type Browser, type Page } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { mp4, webm, type Packet } from '../../src/tools/video/mux';
import { FILES } from '../fixtures';

/* Test films, made here so that nothing has to be downloaded. Every second of a film shows its own number as sixteen black or white
   fields along the top, so that a test can read from the picture which second it sees. Every second starts with a short beep. */

export interface Kind { seconds: number; w?: number; h?: number; fps?: number; /** Megabits a second: noise is drawn that needs them. */ heavy?: number; /** Only so many seconds are encoded; the film repeats them. */ loop?: number; silent?: boolean; hz?: number }
const DIR = path.join(FILES, 'films'), HOME = () => 'http://localhost:' + (process.env.E2E_PORT ?? 4173) + '/xo.svg'; // Encoders only exist on a safe origin.
/** Puts a finished film in its place. Several tests may make the same one at once: the first stays, because another test may have it open, and a browser refuses a file that was replaced. */
const settle = (part: string, to: string) => { try { fs.linkSync(part, to); } catch (e) { if ((e as NodeJS.ErrnoException).code !== 'EEXIST') throw e; } finally { fs.rmSync(part); } };
/** Works through a long film in pieces, several pages at a time. The pieces come back in order. */
async function inPieces<T>(browser: Browser, first: Page, long: number, step: number, one: (page: Page, from: number, to: number) => Promise<T>): Promise<T[]> {
  const count = Math.ceil(long / step), out: T[] = [], many = Math.min(count, long > 600 ? 6 : 1); let next = 0;
  const run = async (page: Page) => { while (next < count) { const i = next++; out[i] = await one(page, i * step, Math.min(long, (i + 1) * step)); } };
  const more = await Promise.all(Array.from({ length: many - 1 }, async () => { const p = await browser.newPage(); await p.goto(HOME()); return p; }));
  try { await Promise.all([first, ...more].map(run)); } finally { await Promise.all(more.map((p) => p.close())); } return out;
}

/** Makes a film once and gives its path. */
export async function filmFile(browser: Browser, name: string, k: Kind): Promise<string> {
  const to = path.join(DIR, `${name}.webm`); if (fs.existsSync(to)) return to; fs.mkdirSync(DIR, { recursive: true });
  const { w = 320, h = 180, fps = 10, loop = k.seconds } = k, page = await browser.newPage();
  try {
    await page.goto(HOME());
    const packets: Packet[] = [], sound: Packet[] = []; let setup = new Uint8Array(), skip = 0;
    const pieces = await inPieces(browser, page, loop, 60, (page, from, to) => page.evaluate(async ({ w, h, fps, from, to, heavy }) => {
        const c = new OffscreenCanvas(w, h), g = c.getContext('2d')!, out: [string, number, boolean][] = []; let bad = '';
        const b64 = (b: Uint8Array) => { let s = ''; for (let i = 0; i < b.length; i += 32768) s += String.fromCharCode(...b.subarray(i, i + 32768)); return btoa(s); };
        const enc = new VideoEncoder({ error: (e) => { bad = String(e); }, output: (p) => { const b = new Uint8Array(p.byteLength); p.copyTo(b); out.push([b64(b), p.timestamp / 1e6, p.type === 'key']); } });
        enc.configure({ codec: 'vp09.00.41.08', width: w, height: h, framerate: fps, bitrate: (heavy ?? 0.4) * 1e6, latencyMode: heavy ? 'realtime' : 'quality' });
        const noise = heavy ? new ImageData(w, h) : undefined;
        for (let f = from * fps; f < to * fps; f++) {
          const s = Math.floor(f / fps);
          if (noise) { for (let i = 0; i < noise.data.length; i += 65536) crypto.getRandomValues(noise.data.subarray(i, i + 65536)); for (let i = 3; i < noise.data.length; i += 4) noise.data[i] = 255; g.putImageData(noise, 0, 0); } else { g.fillStyle = '#203a60'; g.fillRect(0, 0, w, h); g.fillStyle = '#e08020'; g.fillRect(((f % fps) / fps) * w * 0.8, h * 0.5, w * 0.2, h * 0.3); }
          for (let i = 0; i < 16; i++) { g.fillStyle = (s >> i) & 1 ? '#fff' : '#000'; g.fillRect((i * w) / 16, 0, w / 16, h * 0.25); }
          const v = new VideoFrame(c, { timestamp: Math.round((f * 1e6) / fps) }); enc.encode(v, { keyFrame: f % fps === 0 }); v.close(); while (enc.encodeQueueSize > 4) await new Promise((r) => setTimeout(r, 1)); if (bad) throw new Error(bad);
        }
        await enc.flush(); return out;
      }, { w, h, fps, from, to, heavy: k.heavy }));
    for (const got of pieces) for (const [b, at, key] of got) packets.push({ data: Buffer.from(b, 'base64'), at, key });
    const all = Array.from({ length: Math.ceil(k.seconds / loop) }, (_, i) => packets.map((p) => ({ ...p, at: p.at + i * loop }))).flat();
    if (!k.silent) {
      const part = Math.min(k.seconds, 10), r = await page.evaluate(async ({ part, hz }) => {
        const out: string[] = []; let head = ''; const b64 = (b: Uint8Array) => btoa(String.fromCharCode(...b));
        const enc = new AudioEncoder({ error: (e) => { throw e; }, output: (p, m) => { const b = new Uint8Array(p.byteLength); p.copyTo(b); out.push(b64(b)); const d = m?.decoderConfig?.description; if (d && !head) head = b64(new Uint8Array(d as ArrayBuffer)); } });
        enc.configure({ codec: 'opus', sampleRate: 48000, numberOfChannels: 2, bitrate: 64000 });
        for (let at = 0; at < part * 48000; at += 4800) { const d = new Float32Array(9600); for (let i = 0; i < 4800; i++) { const t = (at + i) / 48000, v = Math.sin(t * 2 * Math.PI * hz) * (t % 1 < 0.1 ? 0.5 : 0.02); d[i] = v; d[4800 + i] = v; } const a = new AudioData({ format: 'f32-planar', sampleRate: 48000, numberOfFrames: 4800, numberOfChannels: 2, timestamp: Math.round((at * 1e6) / 48000), data: d }); enc.encode(a); a.close(); }
        await enc.flush(); return { out, head };
      }, { part, hz: k.hz ?? 1000 });
      setup = new Uint8Array(Buffer.from(r.head, 'base64')); skip = new DataView(setup.buffer).getUint16(10, true);
      const once = r.out.slice(0, part * 50).map((b) => Buffer.from(b, 'base64')); for (let i = 0; i < k.seconds * 50 + 50; i++) sound.push({ data: once[i % once.length], at: i * 0.02, key: true });
    }
    const out = webm({ w, h, fps, video: true, ...(!k.silent && { audio: { packets: sound, setup, codec: 'opus' as const, rate: 48000, size: 960, skip } }) }); for (const p of all) if (p.at < k.seconds) out.add(p); const blob = await out.end(k.seconds);
    const part = `${to}.${process.pid}`; await fs.promises.writeFile(part, blob.stream()); settle(part, to); return to;
  } finally { await page.close(); }
}

/** A film as a camera leaves it: MP4 with H.264 at 30 pictures a second, and its table at the very end. `weight` is how many bytes a second takes up on the disk.
    The pictures themselves are small: what lies between them is empty, and on most disks takes no room. Null where the browser cannot write H.264. */
export async function cameraFile(browser: Browser, name: string, { seconds, weight, w = 640, h = 360, fps = 30, hz = 1000 }: { seconds: number; weight: number; w?: number; h?: number; fps?: number; hz?: number }): Promise<string | null> {
  const to = path.join(DIR, `${name}.mp4`); if (fs.existsSync(to)) return to; fs.mkdirSync(DIR, { recursive: true }); const page = await browser.newPage();
  try {
    await page.goto(HOME()); const codec = 'avc1.42E01F', cfg = { codec, width: w, height: h, framerate: fps, bitrate: 2e6, avc: { format: 'avc' as const }, hardwareAcceleration: 'prefer-software' as const };
    if (!(await page.evaluate(async (cfg) => (await VideoEncoder.isConfigSupported(cfg)).supported, cfg))) return null;
    // Only the first picture of a second tells which one it is. The others move a bar below it, and are the same in every second.
    const draw = (page: Page, from: number, to: number, rest: boolean) => page.evaluate(async ({ cfg, w, h, fps, from, to, rest }) => {
      const c = new OffscreenCanvas(w, h), g = c.getContext('2d')!, out: string[] = []; let bad = '', head = ''; const b64 = (b: Uint8Array) => { let s = ''; for (let i = 0; i < b.length; i += 32768) s += String.fromCharCode(...b.subarray(i, i + 32768)); return btoa(s); };
      const enc = new VideoEncoder({ error: (e) => { bad = String(e); }, output: (p, m) => { const b = new Uint8Array(p.byteLength); p.copyTo(b); out.push(b64(b)); const d = m?.decoderConfig?.description; if (d && !head) head = b64(new Uint8Array(d as ArrayBuffer)); } }); enc.configure(cfg);
      for (let s = from; s < to; s++) for (let f = 0; f < (rest ? fps : 1); f++) {
        g.fillStyle = '#203a60'; g.fillRect(0, 0, w, h); g.fillStyle = '#e08020'; g.fillRect((f / fps) * w * 0.8, h * 0.5, w * 0.2, h * 0.3); for (let i = 0; i < 16; i++) { g.fillStyle = (s >> i) & 1 ? '#fff' : '#000'; g.fillRect((i * w) / 16, 0, w / 16, h * 0.25); }
        const v = new VideoFrame(c, { timestamp: Math.round((((s - from) * fps + f) * 1e6) / fps) }); enc.encode(v, { keyFrame: f === 0 }); v.close(); while (enc.encodeQueueSize > 8) await new Promise((r) => setTimeout(r, 0)); if (bad) throw new Error(bad);
      }
      await enc.flush(); return { out, head };
    }, { cfg, w, h, fps, from, to, rest });
    const whole = await draw(page, 0, 1, true), same = whole.out.slice(1).map((b) => Buffer.from(b, 'base64')), firsts = await inPieces(browser, page, seconds, 300, (p, a, b) => draw(p, a, b, false)); if (firsts.some((x) => x.head !== whole.head)) throw new Error('The pieces do not belong together');
    // Eight seconds of AAC are a whole number of its packets, so they can follow each other for hours. The second round is taken, as the first has the run-up in it.
    const heard = await page.evaluate(async ({ hz }) => {
      const cfg = { codec: 'mp4a.40.2', sampleRate: 48000, numberOfChannels: 2, bitrate: 128000 }; if (!(await AudioEncoder.isConfigSupported(cfg)).supported) return null; const out: string[] = []; let head = ''; const b64 = (b: Uint8Array) => btoa(String.fromCharCode(...b));
      const enc = new AudioEncoder({ error: (e) => { throw e; }, output: (p, m) => { const b = new Uint8Array(p.byteLength); p.copyTo(b); out.push(b64(b)); const d = m?.decoderConfig?.description; if (d && !head) head = b64(new Uint8Array(d as ArrayBuffer)); } }); enc.configure(cfg);
      for (let at = 0; at < 24 * 48000; at += 4800) { const d = new Float32Array(9600); for (let i = 0; i < 4800; i++) { const t = (at + i) / 48000, v = Math.sin(t * 2 * Math.PI * hz) * (t % 1 < 0.1 ? 0.5 : 0.02); d[i] = v; d[4800 + i] = v; } const a = new AudioData({ format: 'f32-planar', sampleRate: 48000, numberOfFrames: 4800, numberOfChannels: 2, timestamp: Math.round((at * 1e6) / 48000), data: d }); enc.encode(a); a.close(); } await enc.flush(); return { out, head };
    }, { hz }); if (!heard) return null;
    const round = heard.out.slice(375, 750).map((b) => Buffer.from(b, 'base64')), sound = Array.from({ length: Math.ceil((seconds * 48000) / 1024) + 3 }, (_, i): Packet => ({ data: round[i % 375], at: (i * 1024) / 48000, key: true }));
    const film = mp4({ w, h, fps, video: true, audio: { packets: sound, setup: new Uint8Array(Buffer.from(heard.head, 'base64')), codec: 'aac', rate: 48000, size: 1024, skip: 0 } });
    firsts.flatMap((x) => x.out).forEach((b, s) => { film.add({ data: Buffer.from(b, 'base64'), at: s, key: true }); same.forEach((d, i) => film.add({ data: d, at: s + (i + 1) / fps, key: false })); });
    const small = Buffer.from(await (await film.end(seconds, new Uint8Array(Buffer.from(whole.head, 'base64')))).arrayBuffer()), part = `${to}.${process.pid}`; spread(small, part, weight); settle(part, to); return to;
  } finally { await page.close(); }
}

type Table = { name: string; body: Buffer | Table[] };
const NESTS = ['moov', 'trak', 'mdia', 'minf', 'stbl'];
const parts = (b: Buffer): Table[] => { const out: Table[] = []; for (let at = 0; at < b.length;) { const size = b.readUInt32BE(at), name = b.toString('latin1', at + 4, at + 8), body = b.subarray(at + 8, at + size); out.push({ name, body: NESTS.includes(name) ? parts(body) : body }); at += size; } return out; };
const whole = (t: Table): Buffer => { const b = Array.isArray(t.body) ? Buffer.concat(t.body.map(whole)) : t.body, h = Buffer.alloc(8); h.writeUInt32BE(b.length + 8); h.write(t.name, 4, 'latin1'); return Buffer.concat([h, b]); };
/** Writes a small film out again with every second of it `weight` bytes after the last, and its table behind everything. */
function spread(b: Buffer, to: string, weight: number) {
  const ftyp = b.subarray(0, b.readUInt32BE(0)), moov = b.subarray(ftyp.length, ftyp.length + b.readUInt32BE(ftyp.length)), top = parts(moov)[0], lists: Table[] = [], look = (l: Table[]) => l.forEach((t) => (Array.isArray(t.body) ? look(t.body) : t.name === 'stco' && lists.push(t))); look(top.body as Table[]);
  const places = lists.map((t) => { const x = t.body as Buffer; return Array.from({ length: x.readUInt32BE(4) }, (_, i) => x.readUInt32BE(8 + i * 4)); }), firsts = places[0], front = ftyp.length + 16, whereto = (at: number, k: number) => front + k * weight + at - firsts[k], end = front + firsts.length * weight;
  lists.forEach((t, n) => { const l = places[n], x = Buffer.alloc(8 + l.length * 8); x.writeUInt32BE(l.length, 4); l.forEach((at, i) => { let k = Math.min(i, firsts.length - 1); while (k && firsts[k] > at) k--; x.writeBigUInt64BE(BigInt(whereto(at, k)), 8 + i * 8); }); t.name = 'co64'; t.body = x; });
  const out = fs.openSync(to, 'w'); try {
    if (process.platform === 'win32') execFileSync('fsutil', ['sparse', 'setflag', to]); const head = Buffer.alloc(16); head.writeUInt32BE(1); head.write('mdat', 4, 'latin1'); head.writeBigUInt64BE(BigInt(end - ftyp.length), 8); fs.writeSync(out, Buffer.concat([ftyp, head]), 0, undefined, 0);
    firsts.forEach((at, k) => { const next = firsts[k + 1] ?? b.length; if (next - at > weight) throw new Error('A second does not fit into its weight'); fs.writeSync(out, b, at, next - at, whereto(at, k)); }); const table = whole(top); fs.writeSync(out, table, 0, table.length, end);
  } finally { fs.closeSync(out); }
}
/** Bytes left on the disk the test films are on. */
export const roomLeft = () => { fs.mkdirSync(DIR, { recursive: true }); const s = fs.statfsSync(DIR); return s.bavail * s.bsize; };
