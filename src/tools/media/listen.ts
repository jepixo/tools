/* Reads the sound of a stretch out of a film or a sound file, without loading the rest of it. For films of hours, whose whole sound does not fit into memory. */

/** A file that can be listened to anywhere. */
export interface Tap { /** There is a picture, but no sound at all. */ silent?: boolean; /** The sound between two seconds of the file. It starts at `at`, which is where was asked for or a hair before. */ read: (from: number, to: number) => Promise<{ buffer: AudioBuffer; at: number } | null> }
interface Pack { at: number; data: Uint8Array }
/** What a file says about its sound: how to decode it, and the pieces that cover a stretch. */
interface Source { config: AudioDecoderConfig; packs: (from: number, to: number) => Promise<Pack[]> }
const SILENT: Tap = { silent: true, read: () => Promise.resolve(null) };
type Raw = { rate: number; ch: number; bits: number; float: boolean; big: boolean };

const bytesOf = async (f: Blob, from: number, to: number) => new Uint8Array(await f.slice(from, to).arrayBuffer());
const viewOf = (b: Uint8Array) => new DataView(b.buffer, b.byteOffset, b.byteLength), word = (b: Uint8Array, at: number, n = 4) => String.fromCharCode(...b.subarray(at, at + n));
/** A run-up lets a decoder find its feet before the part that is kept. */
const LEAD = 0.25;

/* ---------- Plain samples ---------- */
function plain(b: Uint8Array, { ch, bits, float, big }: Raw): Float32Array[] {
  const by = bits / 8, n = Math.floor(b.length / (by * ch)), v = viewOf(b), out = Array.from({ length: ch }, () => new Float32Array(n)), le = !big;
  for (let i = 0, o = 0; i < n; i++) for (let c = 0; c < ch; c++, o += by) out[c][i] = float ? (bits === 64 ? v.getFloat64(o, le) : v.getFloat32(o, le)) : bits === 16 ? v.getInt16(o, le) / 32768 : bits === 24 ? (big ? (v.getInt8(o) << 16) | (b[o + 1] << 8) | b[o + 2] : (v.getInt8(o + 2) << 16) | (b[o + 1] << 8) | b[o]) / 8388608 : bits === 32 ? v.getInt32(o, le) / 2147483648 : big ? v.getInt8(o) / 128 : (b[o] - 128) / 128;
  return out;
}
const filled = (list: Float32Array[], rate: number) => { const b = new AudioBuffer({ length: Math.max(1, list[0].length), numberOfChannels: list.length, sampleRate: rate }); list.forEach((d, i) => b.copyToChannel(d as Float32Array<ArrayBuffer>, i)); return b; };

/* ---------- Encoded sound ---------- */
async function decoded({ config, packs }: Source, from: number, to: number) {
  const list = await packs(Math.max(0, from - LEAD), to + 0.1); if (!list.length) return null;
  let out: Float32Array[] = [], rate = 0, zero = from, bad: unknown;
  const d = new AudioDecoder({ error: (e) => { bad ??= e; }, output: (a) => {
    if (!rate) { rate = a.sampleRate; zero = Math.round(from * rate) / rate; out = Array.from({ length: a.numberOfChannels }, () => new Float32Array(Math.max(1, Math.round((to - zero) * rate)))); }
    const at = Math.round((a.timestamp / 1e6 - zero) * rate), n = a.numberOfFrames, skip = Math.max(0, -at), keep = Math.min(n, out[0].length - at) - skip;
    if (keep > 0) for (let c = 0; c < Math.min(out.length, a.numberOfChannels); c++) a.copyTo(out[c].subarray(at + skip, at + skip + keep) as Float32Array<ArrayBuffer>, { planeIndex: c, format: 'f32-planar', frameOffset: skip, frameCount: keep });
    a.close();
  } });
  try {
    d.configure(config); for (const p of list) { if (bad) break; d.decode(new EncodedAudioChunk({ type: 'key', timestamp: Math.round(p.at * 1e6), data: p.data as Uint8Array<ArrayBuffer> })); if (d.decodeQueueSize > 200) await new Promise((ok) => setTimeout(ok)); }
    await d.flush();
  } catch (e) { bad ??= e; } finally { if (d.state !== 'closed') d.close(); }
  if (!rate) { if (bad) throw bad; return null; } return { buffer: filled(out, rate), at: zero };
}
/** The first in a rising list that is not below `x`. */
const first = (l: ArrayLike<number>, x: number) => { let a = 0, b = l.length; while (a < b) { const m = (a + b) >> 1; if (l[m] < x) a = m + 1; else b = m; } return a; };
/** Fetches pieces that lie in many places, in as few reads as make sense. */
async function gather(f: Blob, l: { pos: number; size: number; at: number }[]): Promise<Pack[]> {
  const out: Pack[] = []; for (let i = 0; i < l.length;) { let k = i + 1, end = l[i].pos + l[i].size; while (k < l.length && l[k].pos >= end && l[k].pos - end < 65536 && end - l[i].pos < 8e6) { end = l[k].pos + l[k].size; k++; } const b = await bytesOf(f, l[i].pos, end); for (; i < k; i++) { const o = l[i].pos - (end - b.length); out.push({ at: l[i].at, data: b.subarray(o, o + l[i].size) }); } } return out;
}

/* ---------- MP4 and MOV ---------- */
type Box = { name: string; b: Uint8Array };
function boxes(b: Uint8Array, at = 0): Box[] { const v = viewOf(b), out: Box[] = []; while (at + 8 <= b.length) { let size = v.getUint32(at), head = 8; if (size === 1 && at + 16 <= b.length) { size = Number(v.getBigUint64(at + 8)); head = 16; } if (size === 0) size = b.length - at; if (size < head || at + size > b.length) break; out.push({ name: word(b, at + 4), b: b.subarray(at + head, at + size) }); at += size; } return out; }
const down = (l: Box[], ...path: string[]): Uint8Array | undefined => { let b: Uint8Array | undefined; for (const name of path) { b = l.find((x) => x.name === name)?.b; if (!b) return undefined; l = boxes(b); } return b; };
async function fromMp4(f: Blob): Promise<Tap | null> {
  let moov: Uint8Array | undefined; for (let at = 0; at + 8 <= f.size;) { const h = await bytesOf(f, at, at + 16), v = viewOf(h); let size = v.getUint32(0); if (size === 1) size = Number(v.getBigUint64(8)); if (size === 0) size = f.size - at; if (size < 8) break; if (word(h, 4) === 'moov') { moov = await bytesOf(f, at + 8, at + size); break; } at += size; }
  if (!moov) return null; const trak = boxes(moov).filter((x) => x.name === 'trak').map((x) => boxes(x.b)).find((t) => { const h = down(t, 'mdia', 'hdlr'); return h && word(h, 8) === 'soun'; }); if (!trak) return boxes(moov).some((x) => x.name === 'mvex') ? null : SILENT;
  const mdhd = down(trak, 'mdia', 'mdhd')!, scale = viewOf(mdhd).getUint32(mdhd[0] ? 20 : 12), elst = down(trak, 'edts', 'elst'), stbl = boxes(down(trak, 'mdia', 'minf', 'stbl')!), part = (n: string) => stbl.find((x) => x.name === n)?.b;
  const stsd = part('stsd'), stts = part('stts'), stsc = part('stsc'), stsz = part('stsz'), stco = part('stco'), co64 = part('co64'); if (!stsd || !stts || !stsc || !stsz || !(stco || co64)) return null;
  // An empty stretch in front holds the sound back, and a place inside the sound skips what only warms the decoder up.
  let shift = 0; if (elst) { const v = viewOf(elst), wide = elst[0] === 1, n = v.getUint32(4), mvhd = down(boxes(moov), 'mvhd')!, clock = viewOf(mvhd).getUint32(mvhd[0] ? 20 : 12); for (let i = 0, o = 8; i < n; i++, o += wide ? 20 : 12) { const long = wide ? Number(v.getBigUint64(o)) : v.getUint32(o), at = wide ? Number(v.getBigInt64(o + 8)) : v.getInt32(o + 4); if (at < 0) shift += long / clock; else { shift -= at / scale; break; } } }
  const [{ name: kind, b: e }] = boxes(stsd, 8), ev = viewOf(e), version = ev.getUint16(8), inner = boxes(e, version === 1 ? 44 : version === 2 ? 64 : 28), wave = down(inner, 'wave'), all = wave ? [...inner, ...boxes(wave)] : inner;
  let ch = version === 2 ? ev.getUint32(40) : ev.getUint16(16), rate = version === 2 ? ev.getFloat64(32) : ev.getUint16(24), bits = version === 2 ? ev.getUint32(48) : ev.getUint16(18);
  const sz = viewOf(stsz), same = sz.getUint32(4), many = sz.getUint32(8), cv = viewOf(stsc), runs = cv.getUint32(4), places = viewOf((co64 ?? stco)!), chunks = places.getUint32(4), place = (i: number) => (co64 ? Number(places.getBigUint64(8 + i * 8)) : places.getUint32(8 + i * 4)); if (!many || !chunks) return null;
  const each = (fn: (chunk: number, n: number) => void) => { for (let r = 0; r < runs; r++) { const a = cv.getUint32(8 + r * 12) - 1, b = r + 1 < runs ? cv.getUint32(8 + (r + 1) * 12) - 1 : chunks, n = cv.getUint32(12 + r * 12); for (let c = a; c < b; c++) fn(c, n); } };
  const flat: Partial<Raw> | undefined = kind === 'sowt' ? { big: false } : kind === 'twos' ? { big: true } : kind === 'in24' ? { bits: 24 } : kind === 'in32' ? { bits: 32 } : kind === 'fl32' ? { bits: 32, float: true } : kind === 'lpcm' && version === 2 ? { float: !!(ev.getUint32(52) & 1), big: !!(ev.getUint32(52) & 2) } : undefined;
  if (flat) {
    const enda = down(all, 'enda'), raw: Raw = { rate, ch, bits: flat.bits ?? bits, float: !!flat.float, big: flat.big ?? !(enda && enda[1]) }, by = (raw.bits / 8) * ch, from: number[] = [], pos: number[] = []; let n = 0; if (![8, 16, 24, 32].includes(raw.bits) || !rate) return null; each((c, k) => { from.push(n); pos.push(place(c)); n += k; });
    return { read: async (a, b) => { const x = Math.max(0, Math.round((a - shift) * rate)), y = Math.min(n, Math.round((b - shift) * rate)); if (y <= x) return null; const out = Array.from({ length: ch }, () => new Float32Array(y - x)); for (let i = Math.max(0, first(from, x + 1) - 1); i < from.length && from[i] < y; i++) { const s = Math.max(x, from[i]), t = Math.min(y, from[i + 1] ?? n); plain(await bytesOf(f, pos[i] + (s - from[i]) * by, pos[i] + (t - from[i]) * by), raw).forEach((d, c) => out[c].set(d, s - x)); } return { buffer: filled(out, rate), at: x / rate + shift }; } };
  }
  let config: AudioDecoderConfig | undefined;
  if (kind === 'mp4a') {
    const es = down(all, 'esds'); if (!es) return null; let at = 4, type = 0, setup: Uint8Array | undefined;
    while (at < es.length) { const tag = es[at++]; let len = 0; for (let k = 0; k < 4; k++) { const c = es[at++]; len = (len << 7) | (c & 127); if (!(c & 128)) break; } if (tag === 3) { const flags = es[at + 2]; at += 3 + (flags & 128 ? 2 : 0) + (flags & 32 ? 2 : 0); if (flags & 64) at += 1 + es[at]; } else if (tag === 4) { type = es[at]; at += 13; } else if (tag === 5) { setup = es.slice(at, at + len); break; } else at += len; }
    if (type === 0x6b || type === 0x69) config = { codec: 'mp3', sampleRate: rate, numberOfChannels: ch }; else if (setup) { let object = setup[0] >> 3; if (object === 31) object = 32 + (((setup[0] & 7) << 3) | (setup[1] >> 5)); const c = object === 5 ? 0 : (setup[1] >> 3) & 15; if (c) ch = c === 7 ? 8 : c; config = { codec: `mp4a.40.${object}`, sampleRate: rate, numberOfChannels: ch, description: setup }; }
  } else if (kind === 'Opus') { const o = down(all, 'dOps'); if (!o) return null; const v = viewOf(o), h = new Uint8Array(19), w = new DataView(h.buffer); [...'OpusHead'].forEach((x, i) => { h[i] = x.charCodeAt(0); }); h[8] = 1; h[9] = o[1]; w.setUint16(10, 0, true); w.setUint32(12, v.getUint32(4), true); w.setInt16(16, v.getInt16(8), true); rate = 48000; ch = o[1]; if (o[10]) return null; config = { codec: 'opus', sampleRate: rate, numberOfChannels: ch, description: h }; }
  else if (kind === '.mp3') config = { codec: 'mp3', sampleRate: rate, numberOfChannels: ch };
  if (!config || !(await AudioDecoder.isConfigSupported(config).catch(() => undefined))?.supported) return null;
  const pos = new Float64Array(many), size = new Uint32Array(many), at = new Float64Array(many); let i = 0;
  each((c, n) => { let p = place(c); for (let k = 0; k < n && i < many; k++, i++) { pos[i] = p; size[i] = same || sz.getUint32(12 + i * 4); p += size[i]; } });
  const tv = viewOf(stts); let t = 0, k = 0; for (let r = 0; r < tv.getUint32(4); r++) { const n = tv.getUint32(8 + r * 8), by = tv.getUint32(12 + r * 8); for (let j = 0; j < n && k < many; j++, k++) { at[k] = t / scale + shift; t += by; } }
  const c = config; return { read: (a, b) => decoded({ config: c, packs: (x, y) => { const s = Math.max(0, first(at, x) - 1), e = first(at, y); return gather(f, Array.from({ length: Math.max(0, e - s) }, (_, j) => ({ pos: pos[s + j], size: size[s + j], at: at[s + j] }))); } }, a, b) };
}

/* ---------- WebM and Matroska ---------- */
/** Reads a file forwards through a window, so that thousands of small looks are a few reads. */
function through(f: Blob, room = 1 << 18) { let from = 0, b = new Uint8Array(); return async (at: number, n: number) => { if (at < from || at + n > from + b.length) { from = at; b = await bytesOf(f, at, at + Math.max(n, room)); } return b.subarray(at - from, at - from + n); }; }
/** The name, the size and the length of the head of an element. A size of -1 means it was not known when it was written. */
function headOf(b: Uint8Array, at = 0): { id: number; size: number; head: number } | null { if (!b[at]) return null; const a = Math.clz32(b[at]) - 23; let id = 0; for (let i = 0; i < a; i++) id = id * 256 + b[at + i]; const s = b[at + a]; if (!s) return null; const n = Math.clz32(s) - 23; let size = s & ((1 << (8 - n)) - 1), full = size === (1 << (8 - n)) - 1; for (let i = 1; i < n; i++) { const c = b[at + a + i]; full &&= c === 255; size = size * 256 + c; } return at + a + n > b.length ? null : { id, size: full ? -1 : size, head: a + n }; }
function parts(b: Uint8Array): { id: number; b: Uint8Array }[] { const out: { id: number; b: Uint8Array }[] = []; for (let at = 0; at < b.length;) { const h = headOf(b, at); if (!h) break; const end = h.size < 0 ? b.length : at + h.head + h.size; out.push({ id: h.id, b: b.subarray(at + h.head, end) }); at = end; } return out; }
const uint = (b?: Uint8Array) => (b ? b.reduce((n, x) => n * 256 + x, 0) : 0), real = (b?: Uint8Array) => (!b ? 0 : b.length === 8 ? viewOf(b).getFloat64(0) : b.length === 4 ? viewOf(b).getFloat32(0) : 0);
const TOP = new Set([0x1f43b675, 0x1c53bb6b, 0x1254c367, 0x1941a469, 0x1043a770, 0x114d9b74, 0x1549a966, 0x1654ae6b]);
async function fromWebm(f: Blob): Promise<Tap | null> {
  const look = through(f), top = headOf(await look(0, 16)); if (!top || top.id !== 0x1a45dfa3) return null; let at = top.head + top.size; const seg = headOf(await look(at, 16)); if (!seg || seg.id !== 0x18538067) return null; at += seg.head;
  let tick = 1e6, track = 0, lag = 0, config: AudioDecoderConfig | undefined, raw: Raw | undefined; const from: number[] = [], pos: number[] = [], ends: number[] = [];
  while (at < f.size) {
    const h = headOf(await look(at, 16)); if (!h) break; const body = at + h.head;
    if (h.id === 0x1549a966) { const s = parts(await bytesOf(f, body, body + h.size)).find((x) => x.id === 0x2ad7b1); if (s) tick = uint(s.b); }
    if (h.id === 0x1654ae6b) {
      for (const { b } of parts(await bytesOf(f, body, body + h.size))) {
        const e = parts(b), get = (id: number) => e.find((x) => x.id === id)?.b; if (uint(get(0x83)) !== 2) continue; const a = parts(get(0xe1) ?? new Uint8Array()), rate = real(a.find((x) => x.id === 0xb5)?.b) || 8000, ch = uint(a.find((x) => x.id === 0x9f)?.b) || 1, bits = uint(a.find((x) => x.id === 0x6264)?.b) || 16, codec = String.fromCharCode(...(get(0x86) ?? [])), setup = get(0x63a2)?.slice(); if (get(0x6d80)) return null;
        track = uint(get(0xd7)); lag = uint(get(0x56aa)) / 1e9; const base = { sampleRate: rate, numberOfChannels: ch };
        if (codec === 'A_OPUS' && setup) { const s = setup.slice(); s[10] = s[11] = 0; config = { codec: 'opus', ...base, sampleRate: 48000, description: s }; } else if (codec === 'A_VORBIS' && setup) config = { codec: 'vorbis', ...base, description: setup }; else if (codec === 'A_FLAC' && setup) config = { codec: 'flac', ...base, description: setup }; else if (codec === 'A_MPEG/L3') config = { codec: 'mp3', ...base };
        else if (codec.startsWith('A_AAC') && setup) config = { codec: `mp4a.40.${setup[0] >> 3}`, ...base, description: setup }; else if (codec.startsWith('A_PCM')) raw = { rate, ch, bits, float: codec.includes('FLOAT'), big: codec.endsWith('BIG') }; break;
      }
      if (!raw && (!config || !(await AudioDecoder.isConfigSupported(config).catch(() => undefined))?.supported)) return null;
    }
    if (h.id === 0x1f43b675) {
      if (!track) return SILENT; const t = headOf(await look(body, 16)); let time = 0, end = body + h.size, go = body;
      // The time stands first in nearly every file. One recorded live does not say how long a cluster is, so its end has to be looked for.
      if (t?.id === 0xe7) time = uint(await look(body + t.head, t.size)); else while (go < f.size) { const x = headOf(await look(go, 16)); if (!x || x.size < 0) return null; if (x.id === 0xe7) { time = uint(await look(go + x.head, x.size)); break; } go += x.head + x.size; }
      if (h.size < 0) { end = body; while (end < f.size) { const x = headOf(await look(end, 16)); if (!x || TOP.has(x.id)) break; end += x.head + x.size; } }
      from.push((time * tick) / 1e9); pos.push(body); ends.push(Math.min(end, f.size)); at = end; continue;
    }
    if (h.size < 0) return null; at = body + h.size;
  }
  if (!from.length) return null;
  const packs = async (a: number, b: number) => {
    const out: Pack[] = [];
    for (let i = Math.max(0, first(from, a + lag) - 1); i < from.length && from[i] < b + lag; i++) {
      const found: { pos: number; size: number; at: number }[] = [], look2 = through(f, Math.min(1 << 20, ends[i] - pos[i]));
      const block = async (p: number, size: number) => { const h = await look2(p, Math.min(size, 12)), n = Math.clz32(h[0]) - 23; if ((h[0] & ((1 << (8 - n)) - 1)) !== track && n === 1) return; if (n > 1 && ((h[0] & ((1 << (8 - n)) - 1)) << 8 | h[1]) !== track) return; if (h[n + 2] & 6) throw new Error('Sound in bundles'); const rel = ((h[n] << 8) | h[n + 1]) << 16 >> 16; found.push({ pos: p + n + 3, size: size - n - 3, at: from[i] + (rel * tick) / 1e9 - lag }); };
      for (let p = pos[i]; p < ends[i];) { const h = headOf(await look2(p, Math.min(16, f.size - p))); if (!h || h.size < 0) break; const body = p + h.head; if (h.id === 0xa3) await block(body, h.size); if (h.id === 0xa0) for (let q = body; q < body + h.size;) { const g = headOf(await look2(q, Math.min(16, f.size - q))); if (!g || g.size < 0) break; if (g.id === 0xa1) await block(q + g.head, g.size); q += g.head + g.size; } p = body + h.size; }
      out.push(...(await gather(f, found.filter((x) => x.at >= a - 0.2 && x.at < b))));
    }
    return out;
  };
  if (raw) { const r = raw; return { read: async (a, b) => { const n = Math.round((b - a) * r.rate), out = Array.from({ length: r.ch }, () => new Float32Array(Math.max(1, n))); for (const p of await packs(a, b)) plain(p.data, r).forEach((d, c) => { const o = Math.round((p.at - a) * r.rate), s = Math.max(0, -o), e = Math.min(d.length, n - o); if (e > s) out[c].set(d.subarray(s, e), o + s); }); return { buffer: filled(out, r.rate), at: a }; } }; }
  const c = config!; return { read: (a, b) => decoded({ config: c, packs }, a, b) };
}

/* ---------- WAV ---------- */
async function fromWav(f: Blob): Promise<Tap | null> {
  const h = await bytesOf(f, 0, 12); if (!/^(RIFF|RF64)$/.test(word(h, 0)) || word(h, 8) !== 'WAVE') return null; let raw: Raw | undefined, wide = 0;
  for (let at = 12; at + 8 <= f.size;) {
    const c = await bytesOf(f, at, at + 48), v = viewOf(c), name = word(c, 0), size = v.getUint32(4, true);
    if (name === 'ds64') wide = Number(v.getBigUint64(16, true)); if (name === 'fmt ') { let kind = v.getUint16(8, true); if (kind === 0xfffe) kind = v.getUint16(32, true); raw = { ch: v.getUint16(10, true), rate: v.getUint32(12, true), bits: v.getUint16(22, true), float: kind === 3, big: false }; if (kind !== 1 && kind !== 3) return null; }
    if (name === 'data') { if (!raw) return null; const r = raw, by = (r.bits / 8) * r.ch, n = Math.floor(Math.min(size === 0xffffffff && wide ? wide : size, f.size - at - 8) / by), zero = at + 8; return { read: async (a, b) => { const x = Math.max(0, Math.round(a * r.rate)), y = Math.min(n, Math.round(b * r.rate)); return y <= x ? null : { buffer: filled(plain(await bytesOf(f, zero + x * by, zero + y * by), r), r.rate), at: x / r.rate }; } }; }
    at += 8 + size + (size & 1);
  }
  return null;
}

/* ---------- MP3 ---------- */
const KBPS = [[0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320], [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160]], HZ = [44100, 48000, 32000];
async function fromMp3(f: Blob): Promise<Tap | null> {
  const look = through(f, 1 << 20), h = await look(0, 10); let at = word(h, 0, 3) === 'ID3' ? 10 + ((h[6] << 21) | (h[7] << 14) | (h[8] << 7) | h[9]) : 0; const pos: number[] = [], sizes: number[] = []; let rate = 0, ch = 2, per = 1152, skip = 0, wrong = 0;
  while (at + 4 <= f.size) {
    const b = await look(at, 4), version = (b[1] >> 3) & 3, kbps = KBPS[version === 3 ? 0 : 1][b[2] >> 4], hz = HZ[(b[2] >> 2) & 3] / (version === 3 ? 1 : version === 2 ? 2 : 4);
    if (b[0] !== 255 || (b[1] & 0xe6) !== 0xe2 || version === 1 || !kbps || !hz || (rate && hz !== rate)) { if (++wrong > 100_000) return null; at++; continue; }
    const mono = b[3] >> 6 === 3, size = Math.floor(((version === 3 ? 144000 : 72000) * kbps) / hz) + ((b[2] >> 1) & 1);
    if (!rate) { rate = hz; ch = mono ? 1 : 2; per = version === 3 ? 1152 : 576; const o = (version === 3 ? (mono ? 21 : 36) : mono ? 13 : 21), x = await look(at, Math.min(size, 200)); if (/^(Xing|Info)$/.test(word(x, o))) { const flags = x[o + 7], tag = o + 8 + (flags & 1 ? 4 : 0) + (flags & 2 ? 4 : 0) + (flags & 4 ? 100 : 0) + (flags & 8 ? 4 : 0); if (tag + 24 < x.length && x[tag]) skip = ((x[tag + 21] << 4) | (x[tag + 22] >> 4)) + 529; at += size; continue; } }
    pos.push(at); sizes.push(size); at += size;
  }
  const config: AudioDecoderConfig = { codec: 'mp3', sampleRate: rate, numberOfChannels: ch }; if (pos.length < 10 || !(await AudioDecoder.isConfigSupported(config).catch(() => undefined))?.supported) return null; const time = (i: number) => (i * per - skip) / rate;
  return { read: (a, b) => decoded({ config, packs: (x, y) => { const s = Math.max(0, Math.floor((x * rate + skip) / per) - 1), e = Math.min(pos.length, Math.ceil((y * rate + skip) / per)); return gather(f, Array.from({ length: Math.max(0, e - s) }, (_, j) => ({ pos: pos[s + j], size: sizes[s + j], at: time(s + j) }))); } }, a, b) };
}

/** Opens a file for listening, or gives nothing if it is of a kind that has to be read whole. */
export async function tapOf(f: Blob): Promise<Tap | null> {
  if (typeof AudioDecoder === 'undefined') return null; const h = await bytesOf(f, 0, 12), kind = word(h, 4);
  try { return await (h[0] === 0x1a && h[1] === 0x45 ? fromWebm(f) : /^(RIFF|RF64)$/.test(word(h, 0)) ? fromWav(f) : /^(ftyp|moov|mdat|wide|free|skip)$/.test(kind) ? fromMp4(f) : word(h, 0, 3) === 'ID3' || (h[0] === 255 && (h[1] & 0xe6) === 0xe2) ? fromMp3(f) : null); } catch (e) { console.warn(e); return null; }
}
