import { canFilm, film, RATE } from '../video/film';
import { IMA, MICROSOFT, unpacked } from './adpcm';
import { seeThrough, type Shot } from './prores';
import type { Film4 } from './xvid';

/** Films no browser opens, AVI and ProRes, are read here and written again as a film every browser plays. */
interface Bit { at: number; size: number }
interface Sound { /** The start of a WAV file, or nothing when the pieces are a file of their own. */ head?: Uint8Array; bits: Bit[]; /** The highest byte comes first, in numbers this long. */ flip?: number; adts?: (n: number) => Uint8Array; /** Small sound that is unpacked here. */ small?: { tag: number; ch: number; rate: number; block: number }; name: string }
interface Reel { w: number; h: number; fps: number; kind: string; frames: Bit[]; /** The second each picture starts at, if they are not equally long. */ starts?: number[]; seconds: number; setup?: Uint8Array; depth?: number; /** Rows run from the top. */ down?: boolean; sound?: Sound; /** Ask the browser for the sound of the whole file. */ whole?: boolean }
export type Tell = (part: number) => boolean | void;

const chars = (b: Uint8Array, p: number) => String.fromCharCode(b[p], b[p + 1], b[p + 2], b[p + 3]), view = (b: Uint8Array) => new DataView(b.buffer, b.byteOffset, b.byteLength);
const slice = async (f: Blob, at: number, size: number) => new Uint8Array(await f.slice(at, at + size).arrayBuffer());
/** The last place in a rising list that is not above `x`, or -1. */
const lastOf = (l: number[], x: number) => { let a = -1, b = l.length; while (b - a > 1) { const m = (a + b) >> 1; if (l[m] <= x) a = m; else b = m; } return a; };
/** Reads small bits all over a big file without asking for each one. */
const reader = (f: Blob) => { let from = 0, have = new Uint8Array(0); return async (at: number, size: number) => { if (at < from || at + size > from + have.length) { from = at; have = await slice(f, at, Math.max(size, 1 << 18)); } return have.subarray(at - from, at - from + size); }; };

const wave = (fmt: Uint8Array, size: number) => { const pad = fmt.length & 1, o = new Uint8Array(28 + fmt.length + pad), v = view(o), put = (p: number, s: string) => [...s].forEach((c, i) => (o[p + i] = c.charCodeAt(0))); put(0, 'RIFF'); v.setUint32(4, Math.min(0xffffffff, o.length - 8 + size), true); put(8, 'WAVEfmt '); v.setUint32(16, fmt.length + pad, true); o.set(fmt, 20); put(20 + fmt.length + pad, 'data'); v.setUint32(24 + fmt.length + pad, Math.min(0xffffffff, size), true); return o; };
const plain = (tag: number, ch: number, rate: number, bits: number) => { const b = new Uint8Array(16), v = view(b), size = (ch * bits) / 8; v.setUint16(0, tag, true); v.setUint16(2, ch, true); v.setUint32(4, rate, true); v.setUint32(8, rate * size, true); v.setUint16(12, size, true); v.setUint16(14, bits, true); return b; };
const RATES = [96000, 88200, 64000, 48000, 44100, 32000, 24000, 22050, 16000, 12000, 11025, 8000, 7350], many = (l: Bit[]) => l.reduce((n, b) => n + b.size, 0);

/* AVI */
async function avi(file: File): Promise<Reel> {
  const read = reader(file), r: Reel = { w: 0, h: 0, fps: 25, kind: '', frames: [], seconds: 0 }; let streams = -1, eye = -1, ear = -1, fmt: Uint8Array | undefined, type = '', rate = 0; const heard: Bit[] = [];
  const walk = async (at: number, end: number): Promise<void> => {
    while (at + 8 <= end) {
      const h = await read(at, 12); if (h.length < 8) return; const id = chars(h, 0), size = view(h).getUint32(4, true), body = at + 8, stop = Math.min(end, body + size);
      if (id === 'RIFF' || id === 'LIST') { if (h.length < 12) return; await walk(at + 12, size && size < 0xfffffff0 ? stop : end); }
      else if (id === 'strh') { const b = (await read(body, 48)).slice(), v = view(b); streams++; type = chars(b, 0); if (type === 'iavs') throw new Error('it is a DV film from a tape camera, and those cannot be read yet'); if (type === 'vids' && eye < 0) { eye = streams; r.fps = v.getUint32(24, true) / Math.max(1, v.getUint32(20, true)) || 25; r.kind = chars(b, 4); } else if (type === 'auds' && ear < 0) ear = streams; }
      else if (id === 'strf' && streams === eye && type === 'vids') { const b = (await read(body, size)).slice(), v = view(b), high = v.getInt32(8, true); r.w = v.getInt32(4, true); r.h = Math.abs(high); r.down = high < 0; r.depth = v.getUint16(14, true); r.setup = b.subarray(40); const four = v.getUint32(16, true); r.kind = four > 3 ? chars(b, 16) : four ? 'RLE ' : 'RGB '; }
      else if (id === 'strf' && streams === ear && type === 'auds') fmt = (await read(body, size)).slice();
      else if (/^\d\d(d[bc]|wb)$/.test(id)) { const n = Number(id.slice(0, 2)); if (n === eye && id[2] === 'd') r.frames.push({ at: body, size: stop - body }); else if (n === ear && id[2] === 'w' && size) heard.push({ at: body, size: stop - body }); }
      at = body + size + (size & 1);
    }
  };
  await walk(0, file.size); if (!r.w || !r.frames.length) throw new Error('there is no film in it');
  if (fmt && heard.length) {
    const v = view(fmt), tag = v.getUint16(0, true), ch = v.getUint16(2, true); rate = v.getUint32(4, true);
    if (tag === 0x55 || tag === 0x50 || tag === 0x2000) r.sound = { bits: heard, name: tag === 0x2000 ? 'AC-3' : 'MP3' };
    else if (tag === 0xff || tag === 0x1610 || tag === 0x706d) { const f = Math.max(0, RATES.indexOf(rate)); r.sound = { bits: heard, name: 'AAC', adts: (n) => { const s = n + 7; return Uint8Array.of(0xff, 0xf1, 0x40 | (f << 2) | (ch >> 2), ((ch & 3) << 6) | (s >> 11), (s >> 3) & 255, ((s & 7) << 5) | 31, 0xfc); } }; }
    else if ((tag === IMA || tag === MICROSOFT) && ch && v.getUint16(12, true) > ch * 7 && v.getUint16(14, true) === 4) r.sound = { bits: heard, name: 'ADPCM', small: { tag, ch, rate, block: v.getUint16(12, true) } };
    else r.sound = { bits: heard, name: `kind ${tag}`, head: wave(tag === 1 ? plain(1, ch, rate, v.getUint16(14, true)) : fmt, many(heard)) };
  }
  r.seconds = r.frames.length / r.fps; return r;
}

/* MOV */
const PRORES = /^ap(c[hnso]|4[hx])$/;
/** The part of a MOV file that says what is where. */
async function moov(file: File) { for (let at = 0; at + 8 <= file.size;) { const h = await slice(file, at, 16), v = view(h); if (h.length < 8) return; let n = v.getUint32(0); if (n === 1) n = v.getUint32(8) * 2 ** 32 + v.getUint32(12); else if (!n) n = file.size - at; const id = chars(h, 4); if (id === 'moov') return n < 2e8 ? slice(file, at, n) : undefined; if (n < 8 || !/^[\w ]{4}$/.test(id)) return; at += n; } }
async function mov(file: File): Promise<Reel | undefined> {
  const b = await moov(file); if (!b) return; const v = view(b), r: Reel = { w: 0, h: 0, fps: 25, kind: '', frames: [], seconds: 0 };
  const kids = (from: number, to: number) => { const l: { id: string; at: number; end: number }[] = []; for (let p = from; p + 8 <= to;) { const n = v.getUint32(p); if (n < 8) break; l.push({ id: chars(b, p + 4), at: p + 8, end: Math.min(to, p + n) }); p += n; } return l; };
  const down = (at: { at: number; end: number }, ...path: string[]) => { let x: { at: number; end: number } | undefined = at; for (const id of path) x = x && kids(x.at, x.end).find((k) => k.id === id); return x; };
  for (const t of kids(8, b.length).filter((k) => k.id === 'trak')) {
    const mdhd = down(t, 'mdia', 'mdhd'), table = down(t, 'mdia', 'minf', 'stbl'), hdlr = down(t, 'mdia', 'hdlr'); if (!mdhd || !table || !hdlr) continue; const get = (id: string) => down(table, id), sd = get('stsd'), sz = get('stsz'), sc = get('stsc'), tt = get('stts'), co = get('stco'), far = get('co64'); if (!sd || !sc || !tt || !(co ?? far)) continue;
    const scale = v.getUint32(mdhd.at + (b[mdhd.at] ? 20 : 12)), e = sd.at + 8, kind = chars(b, e + 4), what = chars(b, hdlr.at + 8), offs = Array.from({ length: v.getUint32((co ?? far)!.at + 4) }, (_, i) => (co ? v.getUint32(co.at + 8 + i * 4) : v.getUint32(far!.at + 8 + i * 8) * 2 ** 32 + v.getUint32(far!.at + 12 + i * 8)));
    const runs = Array.from({ length: v.getUint32(sc.at + 4) }, (_, i) => ({ first: v.getUint32(sc.at + 8 + i * 12) - 1, n: v.getUint32(sc.at + 12 + i * 12) })), firsts = runs.map((x) => x.first), per = (c: number) => runs[lastOf(firsts, c)]?.n ?? 0;
    if (what === 'vide' && !r.w) {
      r.kind = kind; r.w = v.getUint16(e + 32); r.h = v.getUint16(e + 34); if (!sz) return; const one = v.getUint32(sz.at + 4), size = (i: number) => one || v.getUint32(sz.at + 12 + i * 4), total = v.getUint32(sz.at + 8); let i = 0; offs.forEach((o, c) => { for (let k = per(c); k > 0 && i < total; k--) { const n = size(i++); r.frames.push({ at: o, size: n }); o += n; } });
      const steps = Array.from({ length: v.getUint32(tt.at + 4) }, (_, k) => ({ n: v.getUint32(tt.at + 8 + k * 8), d: v.getUint32(tt.at + 12 + k * 8) })), main = steps.reduce((a, x) => (x.n > a.n ? x : a), { n: 0, d: 1 }), odd = steps.some((x, k) => x.d !== main.d && !(k === steps.length - 1 && x.n === 1)); r.fps = scale / Math.max(1, main.d); if (r.fps > 120) r.fps = 60;
      let at = 0; const starts: number[] = []; for (const x of steps) for (let k = 0; k < x.n; k++) { starts.push(at / scale); at += x.d; } r.seconds = at / scale; if (odd) r.starts = starts;
    } else if (what === 'soun' && !r.sound) {
      const ver = v.getUint16(e + 16); let ch = v.getUint16(e + 24), bits = v.getUint16(e + 26), rate = v.getUint16(e + 32), flip = kind !== 'sowt', float = false; if (ver === 2) { rate = v.getFloat64(e + 40); ch = v.getUint32(e + 48); bits = v.getUint32(e + 56); const f = v.getUint32(e + 60); float = !!(f & 1); flip = !!(f & 2); }
      const little = () => { const w = kids(e + (ver === 1 ? 52 : ver === 2 ? 72 : 36), sd.end).find((k) => k.id === 'wave'), en = w && down(w, 'enda'); return !!en && v.getUint16(en.at) === 1; };
      if (kind === 'in24' || kind === 'in32' || kind === 'fl32' || kind === 'fl64') { bits = Number(kind.slice(2)); float = kind[0] === 'f'; flip = !little(); } else if (!['sowt', 'twos', 'lpcm', 'raw '].includes(kind)) { r.whole = true; continue; }
      const wide = (ch * bits) / 8, l: Bit[] = []; offs.forEach((o, c) => l.push({ at: o, size: per(c) * wide })); r.sound = { bits: l, name: kind, flip: flip && bits > 8 ? bits / 8 : undefined, head: wave(plain(float ? 3 : 1, ch, rate, bits), many(l)) };
    }
  }
  return r.w ? r : undefined;
}

/* Sound */
async function hear(file: File, r: Reel): Promise<File | undefined> {
  const s = r.sound; if (!s) return undefined; if (many(s.bits) > (s.small ? 4e8 : 1.5e9)) throw new Error('its sound is too long'); const parts: BlobPart[] = s.head ? [s.head as BlobPart] : [];
  if (s.small) {
    const { tag, ch, rate, block } = s.small, all = new Uint8Array(await new Blob(s.bits.map((b) => file.slice(b.at, b.at + b.size))).arrayBuffer()), out: Int16Array<ArrayBuffer>[] = []; for (let at = 0; at < all.length; at += block * 2048) { out.push(unpacked(all.subarray(at, at + block * 2048), tag, ch, block)); if (out.length % 16 === 0) await new Promise((ok) => setTimeout(ok)); }
    return new File([wave(plain(1, ch, rate, 16), out.reduce((n, x) => n + x.byteLength, 0)) as BlobPart, ...out], file.name.replace(/\.[^.]+$/, '.wav'), { type: 'audio/wav' });
  }
  for (const b of s.bits) { if (s.adts) parts.push(s.adts(b.size) as BlobPart); if (!s.flip) { parts.push(file.slice(b.at, b.at + b.size)); continue; } const d = await slice(file, b.at, b.size), n = s.flip; for (let i = 0; i + n <= d.length; i += n) for (let a = i, z = i + n - 1; a < z; a++, z--) { const t = d[a]; d[a] = d[z]; d[z] = t; } parts.push(d); }
  return new File(parts, file.name.replace(/\.[^.]+$/, s.head ? '.wav' : s.adts ? '.aac' : '.mp3'), { type: s.head ? 'audio/wav' : s.adts ? 'audio/aac' : 'audio/mpeg' });
}
const listen = async (f: Blob) => new OfflineAudioContext(2, 1, RATE).decodeAudioData(await f.arrayBuffer());

/* Pictures */
type Eye = { see: (i: number) => Promise<CanvasImageSource | undefined>; close: () => void };
/** JPEG pictures in old films leave out the tables that all of them share. */
const TABLES = (() => { const hex = (s: string) => Uint8Array.from(s.match(/../g)!, (x) => parseInt(x, 16)); return hex('ffc401a20000010501010101010100000000000000000102030405060708090a0b0100030101010101010101010000000000000102030405060708090a0b100002010303020403050504040000017d01020300041105122131410613516107227114328191a1082342b1c11552d1f02433627282090a161718191a25262728292a3435363738393a434445464748494a535455565758595a636465666768696a737475767778797a838485868788898a92939495969798999aa2a3a4a5a6a7a8a9aab2b3b4b5b6b7b8b9bac2c3c4c5c6c7c8c9cad2d3d4d5d6d7d8d9dae1e2e3e4e5e6e7e8e9eaf1f2f3f4f5f6f7f8f9fa1100020102040403040705040400010277000102031104052131061241510761711322328108144291a1b1c109233352f0156272d10a162434e125f11718191a262728292a35363738393a434445464748494a535455565758595a636465666768696a737475767778797a82838485868788898a92939495969798999aa2a3a4a5a6a7a8a9aab2b3b4b5b6b7b8b9bac2c3c4c5c6c7c8c9cad2d3d4d5d6d7d8d9dae2e3e4e5e6e7e8e9eaf2f3f4f5f6f7f8f9fa'); })();
const jpeg = async (d: Uint8Array) => { let p = 2, has = false; while (p + 4 < d.length && d[p] === 0xff && d[p + 1] !== 0xda) { if (d[p + 1] === 0xc4) has = true; p += 2 + ((d[p + 2] << 8) | d[p + 3]); } return createImageBitmap(new Blob((has ? [d] : [d.subarray(0, 2), TABLES, d.subarray(2)]) as BlobPart[], { type: 'image/jpeg' })); };
const stills = (file: File, r: Reel, make: (d: Uint8Array) => Promise<CanvasImageSource>): Eye => { let last: CanvasImageSource | undefined; return { see: async (i) => { const f = r.frames[i]; if (f?.size) { if (last instanceof ImageBitmap) last.close(); last = undefined; last = await make(await slice(file, f.at, f.size)); } return last; }, close: () => { if (last instanceof ImageBitmap) last.close(); } }; };

/** Pictures without any squeezing: rows of colours, or of brightness and colour. */
function bare(r: Reel) {
  const { w, h, depth = 24 } = r, c = document.createElement('canvas'), g = c.getContext('2d')!, img = g.createImageData(w, h), o = img.data, kind = r.kind.toUpperCase(); c.width = w; c.height = h; const rgb = kind === 'RGB ', mix = (p: number, y: number, u: number, v: number) => { const l = 1.164 * (y - 16); o[p] = l + 1.596 * (v - 128); o[p + 1] = l - 0.813 * (v - 128) - 0.391 * (u - 128); o[p + 2] = l + 2.018 * (u - 128); o[p + 3] = 255; };
  const colours = r.setup; return async (d: Uint8Array) => {
    if (rgb) { const row = (((w * depth + 31) >> 5) << 2), n = depth >> 3; for (let y = 0; y < h; y++) { let s = (r.down ? y : h - 1 - y) * row, p = y * w * 4; for (let x = 0; x < w; x++, s += n, p += 4) { if (n >= 3) { o[p] = d[s + 2]; o[p + 1] = d[s + 1]; o[p + 2] = d[s]; } else if (n === 2) { const v = d[s] | (d[s + 1] << 8); o[p] = ((v >> 10) & 31) * 8.226; o[p + 1] = ((v >> 5) & 31) * 8.226; o[p + 2] = (v & 31) * 8.226; } else { const k = d[s] * 4; if (colours && colours.length > k + 2) { o[p] = colours[k + 2]; o[p + 1] = colours[k + 1]; o[p + 2] = colours[k]; } else o[p] = o[p + 1] = o[p + 2] = d[s]; } o[p + 3] = 255; } } }
    else if (/^(YUY2|YUYV|UYVY|2VUY|HDYC)$/.test(kind)) { const k = kind[0] === 'Y' ? 0 : 1, row = ((w + 1) >> 1) * 4; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const s = y * row + (x >> 1) * 4; mix((y * w + x) * 4, d[s + k + (x & 1) * 2], d[s + 1 - k], d[s + 3 - k]); } }
    else { const cw = (w + 1) >> 1, size = w * h, q = cw * ((h + 1) >> 1), swap = kind === 'YV12'; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const s = (y >> 1) * cw + (x >> 1), nv = kind === 'NV12', a = nv ? d[size + s * 2] : d[size + s], b = nv ? d[size + s * 2 + 1] : d[size + q + s]; mix((y * w + x) * 4, d[y * w + x], swap ? b : a, swap ? a : b); } }
    g.putImageData(img, 0, 0); return c;
  };
}

/** Kinds the browser reads itself once they are out of the file. Pictures come out in the order they are shown. */
async function coded(file: File, r: Reel, codec: string, key: (d: Uint8Array) => boolean, setup?: Uint8Array): Promise<Eye> {
  const config: VideoDecoderConfig = { codec, codedWidth: r.w, codedHeight: r.h, ...(setup && { description: setup }) }; if (typeof VideoDecoder === 'undefined' || !(await VideoDecoder.isConfigSupported(config).catch(() => undefined))?.supported) throw new Error(`this browser cannot read its pictures (${r.kind})`);
  const ready: VideoFrame[] = []; let bad: unknown, fed = 0, shown = -1, now: VideoFrame | undefined, begun = false, done = false; const full = r.frames.map((f, i) => (f.size > 1 ? i : -1)).filter((i) => i >= 0), dec = new VideoDecoder({ output: (f) => ready.push(f), error: (e) => { bad ??= e; } }); dec.configure(config);
  const next = async () => { while (!ready.length && !bad && !done) { if (fed >= full.length) { await dec.flush().catch((e) => { bad ??= e; }); done = true; break; } if (dec.decodeQueueSize > 8) { await new Promise((ok) => setTimeout(ok, 2)); continue; } const f = r.frames[full[fed]], data = await slice(file, f.at, f.size), k = key(data); if (k) begun = true; if (begun) dec.decode(new EncodedVideoChunk({ type: k ? 'key' : 'delta', timestamp: Math.round((fed * 1e6) / r.fps), data })); fed++; if (dec.decodeQueueSize > 4) await new Promise((ok) => setTimeout(ok, 0)); } if (bad) throw bad; return ready.shift(); };
  return { see: async (i) => { const want = lastOf(full, i); while (shown < want) { const f = await next(); if (!f) break; now?.close(); now = f; shown++; } return now; }, close: () => { now?.close(); ready.forEach((f) => f.close()); if (dec.state !== 'closed') dec.close(); } };
}
const starts = (d: Uint8Array) => !d[0] && !d[1] && (d[2] === 1 || (!d[2] && d[3] === 1));
function* units(d: Uint8Array) { for (let i = 0; i + 3 < d.length; i++) if (!d[i] && !d[i + 1] && d[i + 2] === 1) { yield i + 3; i += 3; } }
async function h264(file: File, r: Reel) {
  const f = r.frames.find((x) => x.size > 8), d = f ? await slice(file, f.at, f.size) : new Uint8Array(8); const hex = (p: Uint8Array, at: number) => `avc1.${[...p.subarray(at, at + 3)].map((x) => x.toString(16).padStart(2, '0')).join('')}`;
  if (!starts(d) && r.setup?.[0] === 1) { const s = r.setup, n = (s[4] & 3) + 1; return coded(file, r, hex(s, 1), (b) => { for (let p = 0; p + n < b.length;) { let z = 0; for (let k = 0; k < n; k++) z = z * 256 + b[p + k]; if ((b[p + n] & 31) === 5) return true; p += n + z; } return false; }, s); }
  let codec = 'avc1.640028'; for (const p of units(d)) if ((d[p] & 31) === 7) { codec = hex(d, p + 1); break; } return coded(file, r, codec, (b) => { for (const p of units(b)) { const k = b[p] & 31; if (k === 5 || k === 7) return true; if (k === 1) return false; } return false; });
}

/** ProRes takes long to work out, so several pictures are done side by side, a little ahead. */
function proresEye(file: File, r: Reel): Eye {
  const crew = Array.from({ length: Math.min(8, Math.max(1, (navigator.hardwareConcurrency || 4) - 1)) }, () => new Worker(new URL('./prores.worker.ts', import.meta.url), { type: 'module' })), jobs = new Map<number, Promise<Shot>>(), c = document.createElement('canvas'), g = c.getContext('2d')!; let shown = -1;
  const work = (i: number) => { let j = jobs.get(i); if (!j) { const w = crew[i % crew.length], f = r.frames[i]; j = slice(file, f.at, f.size).then((data) => new Promise<Shot>((ok, no) => { const hear = (e: MessageEvent<{ id: number; shot?: Shot; bad?: string }>) => { if (e.data.id !== i) return; w.removeEventListener('message', hear); if (e.data.shot) ok(e.data.shot); else no(new Error(e.data.bad)); }; w.addEventListener('message', hear); w.onerror = () => no(new Error('ProRes could not be read')); w.postMessage({ id: i, data }, [data.buffer]); })); j.catch(() => undefined); jobs.set(i, j); } return j; };
  return { see: async (i) => { if (i === shown) return c; for (let k = i; k < Math.min(r.frames.length, i + crew.length + 1); k++) void work(k); try { const s = await work(i); c.width = s.w; c.height = s.h; g.putImageData(new ImageData(s.rgba, s.w, s.h), 0, 0); } catch (e) { if (shown < 0) throw e; console.warn('A picture is damaged', e); } shown = i; for (const k of jobs.keys()) if (k < i) jobs.delete(k); return c; }, close: () => crew.forEach((w) => w.terminate()) };
}

/** Xvid and DivX. Each picture builds on the ones before it, so one helper takes the whole film in order, a little ahead. */
function xvidEye(file: File, r: Reel): Eye {
  type Said = { films: Film4[]; bad?: string; plan: boolean }; const w = new Worker(new URL('./xvid.worker.ts', import.meta.url), { type: 'module' }), full = r.frames.map((f, i) => (f.size > 1 ? i : -1)).filter((i) => i >= 0), ready: Film4[] = []; let fed = 0, heard = 0, shown = -1, now: VideoFrame | undefined, bad: string | undefined, known = false, wake = () => {};
  w.onmessage = (e: MessageEvent<Said>) => { heard++; ready.push(...e.data.films); known ||= e.data.plan; if (e.data.bad) { bad = e.data.bad; console.warn(bad); } wake(); }; w.onerror = () => { bad = 'its pictures could not be read'; heard = Infinity; wake(); }; if (r.setup?.length) w.postMessage({ setup: r.setup.slice() });
  const next = async () => { for (;;) { while (fed <= full.length && fed - heard < 6 && ready.length < 12) { const f = r.frames[full[fed++]], data = f && (await slice(file, f.at, f.size)); w.postMessage({ data }, data ? [data.buffer] : []); } if (ready.length) return ready.shift(); if (heard > full.length) return; await new Promise<void>((ok) => { const at = heard; wake = ok; if (heard !== at || ready.length) ok(); }); } };
  const show = (f: Film4, i: number) => new VideoFrame(f.data as BufferSource, { format: 'I420', codedWidth: f.w, codedHeight: f.h, timestamp: Math.round((i * 1e6) / r.fps), colorSpace: { matrix: 'smpte170m', primaries: 'smpte170m', transfer: 'smpte170m', fullRange: false } });
  return { see: async (i) => { const want = lastOf(full, i); let f: Film4 | undefined; while (shown < want) { const n = await next(); if (!n) break; f = n; shown++; } if (f) { now?.close(); now = show(f, shown); } if (!now) throw new Error(bad && known ? bad.toLowerCase() : `its pictures could not be read (${r.kind.trim()})`); return now; }, close: () => { now?.close(); w.terminate(); wake(); } };
}

async function eyeOf(file: File, r: Reel): Promise<Eye> {
  const k = r.kind.toUpperCase();
  if (PRORES.test(r.kind)) return proresEye(file, r);
  if (/^(XVID|XVIX|DIVX|DX50|DIV5|DIVF|MP4V|FMP4|FFDS|3IV[X12]|RMP4|SEDG|M4S2|MP4S|BLZ0|UMP4|WV1F|HDX4|DM4V|DXGM|SMP4|GEOX|LMP4|NDIG|PM4V|VIDM|SM4V|QMP4)$/.test(k)) return xvidEye(file, r);
  if (/^(MJPG|JPEG|AVRN|LJPG|DMB1|MJPA)$/.test(k)) return stills(file, r, jpeg);
  if (/^(H264|X264|AVC1|DAVC|VSSH)$/.test(k)) return h264(file, r);
  if (/^(HEVC|H265|X265|HVC1|HEV1)$/.test(k)) return coded(file, r, 'hev1.1.6.L153.B0', (b) => { for (const p of units(b)) { const t = (b[p] >> 1) & 63; if (t >= 16 && t <= 21) return true; if (t < 10) return false; } return false; });
  if (k === 'VP80') return coded(file, r, 'vp8', (b) => !(b[0] & 1)); if (k === 'VP90') return coded(file, r, 'vp09.00.51.08', (b) => !(b[0] & 4)); if (k === 'AV01') return coded(file, r, 'av01.0.12M.08', () => true);
  if (/^(RGB |YUY2|YUYV|UYVY|2VUY|HDYC|I420|IYUV|YV12|NV12)$/.test(k)) return stills(file, r, bare(r));
  if (/^(DVSD|DV25|DV50|DVCS|DVC |DVH.|DVSL|DVHD)$/.test(k)) throw new Error('it is a DV film from a tape camera, and those cannot be read yet');
  throw new Error(`its pictures are of a kind that is not known here (${r.kind.trim()})`);
}

/** Whether a film has to be read here. MOV files only when there is ProRes in them. */
export const OLD = /\.(avi|divx)$/i;
export const isOld = async (f: File) => OLD.test(f.name) || (/\.(mov|qt|mp4|m4v)$/i.test(f.name) && !!(await kindOf(f)));
const kindOf = async (f: File) => { try { const r = await mov(f); return r && PRORES.test(r.kind) ? r : undefined; } catch { return undefined; } };

/** Only the sound of such a film. */
export async function soundOf(file: File): Promise<File | undefined> { const r = OLD.test(file.name) ? await avi(file) : await mov(file); return r && hear(file, r); }

/** The film again, as one that every browser plays. Nothing comes back when it was called off. */
export async function renewed(file: File, tell: Tell = () => undefined): Promise<File | null> {
  const r = OLD.test(file.name) ? await avi(file) : await kindOf(file); if (!r) throw new Error('there is no film in it');
  const eye = await eyeOf(file, r); try {
    const clear = PRORES.test(r.kind) && seeThrough(await slice(file, r.frames[0].at, 64)), k = Math.min(1, 4096 / r.w, 2304 / r.h), c = document.createElement('canvas'); c.width = Math.max(2, Math.round((r.w * k) / 2) * 2); c.height = Math.max(2, Math.round((r.h * k) / 2) * 2); const g = c.getContext('2d', { alpha: clear, willReadFrequently: clear })!;
    const fps = Math.min(120, Math.max(1, Math.abs(r.fps - Math.round(r.fps)) < 0.002 ? Math.round(r.fps) : r.fps)), want = { ext: 'mp4', w: c.width, h: c.height, fps, bits: Math.min(8e7, Math.max(4e6, c.width * c.height * fps * 0.2)), clear }; if (clear || !(await canFilm(want))) want.ext = 'webm';
    let sound: AudioBuffer | undefined; try { const s = r.whole ? file : await hear(file, r); if (s) sound = await listen(s); } catch (e) { console.warn('The sound could not be read', e); silent.add(file); }
    let off = false; const blob = await film(want, r.seconds, c, sound, async (t) => { const i = r.starts ? Math.max(0, lastOf(r.starts, t + 1e-4)) : Math.min(r.frames.length - 1, Math.round(t * r.fps)), p = await eye.see(i); if (clear) g.clearRect(0, 0, c.width, c.height); if (p) g.drawImage(p, 0, 0, c.width, c.height); off = tell(t / r.seconds) === false; }, () => off);
    return blob && new File([blob], file.name.replace(/\.[^.]+$/, `.${want.ext}`), { type: blob.type });
  } finally { eye.close(); }
}
/** Films whose sound could not be brought along. */
export const silent = new WeakSet<File>();
