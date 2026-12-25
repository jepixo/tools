/** Writes encoded picture and sound into an MP4 or WebM file. */
export interface Packet { data: Uint8Array; /** Seconds. */ at: number; key: boolean; /** The see-through part of a picture, encoded on its own. */ clear?: Uint8Array }
export interface Lane { packets: Packet[]; /** What the decoder needs to know first. */ setup: Uint8Array }
export interface Film { w: number; h: number; fps: number; seconds: number; video?: Lane; audio?: Lane & { codec: 'aac' | 'opus'; rate: number; /** Samples in a packet, and how many at the start are only the encoder warming up. */ size: number; skip: number } }

type Bit = number[] | Uint8Array | string;
const text = new TextEncoder(), bytes = (b: Bit) => (typeof b === 'string' ? text.encode(b) : b instanceof Uint8Array ? b : Uint8Array.from(b));
const join = (parts: Bit[]) => { const list = parts.map(bytes), out = new Uint8Array(list.reduce((n, b) => n + b.length, 0)); let at = 0; for (const b of list) { out.set(b, at); at += b.length; } return out; };
const be = (n: number, size: number) => { const out = new Uint8Array(size); for (let i = size - 1; i >= 0; i--) { out[i] = n % 256; n = Math.floor(n / 256); } return out; }, u16 = (n: number) => be(n, 2), u32 = (n: number) => be(n, 4);
const longs = (list: number[]) => { const v = new DataView(new ArrayBuffer(list.length * 4)); list.forEach((n, i) => v.setUint32(i * 4, n)); return new Uint8Array(v.buffer); };

/* MP4 */
const box = (name: string, ...parts: Bit[]) => { const b = join(parts); return join([u32(b.length + 8), name, b]); }, full = (name: string, flags: number, ...parts: Bit[]) => box(name, u32(flags), ...parts);
const TURN = longs([0x10000, 0, 0, 0, 0x10000, 0, 0, 0, 0x40000000]), CLOCK = 1000;

export function mp4(f: Film): Blob {
  const tracks = [...(f.video ? [{ lane: f.video, scale: f.fps % 1 ? Math.round(f.fps * 1001) : f.fps * 512, step: f.fps % 1 ? 1001 : 512, skip: 0, sound: undefined as Film['audio'] }] : []), ...(f.audio ? [{ lane: f.audio as Lane, scale: f.audio.rate, step: f.audio.size, skip: f.audio.skip, sound: f.audio }] : [])];
  // Picture and sound lie side by side in pieces of about a second, so a player never has to jump far.
  const head = f.video ? box('ftyp', 'isom', u32(512), 'isomiso2avc1mp41') : box('ftyp', 'M4A ', u32(512), 'M4A isomiso2'), chunks = tracks.map(() => ({ at: [] as number[], many: [] as number[] })), next = tracks.map(() => 0), body: Uint8Array[] = []; let size = 0;
  for (let until = 1; next.some((n, i) => n < tracks[i].lane.packets.length); until++) tracks.forEach((tr, i) => {
    const from = next[i]; while (next[i] < tr.lane.packets.length && (next[i] * tr.step) / tr.scale < until) next[i]++; if (next[i] === from) return;
    chunks[i].at.push(size); chunks[i].many.push(next[i] - from); for (let k = from; k < next[i]; k++) { body.push(tr.lane.packets[k].data); size += tr.lane.packets[k].data.length; }
  });
  const track = (tr: (typeof tracks)[number], i: number, shift: number) => {
    const { packets, setup } = tr.lane, ticks = packets.length * tr.step, length = Math.round(Math.min(f.seconds, (ticks - tr.skip) / tr.scale) * CLOCK), a = tr.sound, many = chunks[i].many, runs = many.flatMap((n, k) => (k && many[k - 1] === n ? [] : [k + 1, n, 1]));
    const tell = (tag: number, ...parts: Bit[]) => { const b = join(parts); return join([[tag, 0x80, 0x80, 0x80, b.length], b]); };
    const entry = a ? box(a.codec === 'aac' ? 'mp4a' : 'Opus', [0, 0, 0, 0, 0, 0, 0, 1], [0, 0, 0, 0, 0, 0, 0, 0], u16(2), u16(16), u32(0), u32(a.rate * 65536),
      a.codec === 'aac' ? full('esds', 0, tell(3, u16(1), [0], tell(4, [0x40, 0x15, 0, 0, 0], u32(192_000), u32(192_000), tell(5, setup)), tell(6, [2]))) : box('dOps', [0, 2], u16(a.skip), u32(a.rate), [0, 0, 0]))
      : box('avc1', [0, 0, 0, 0, 0, 0, 0, 1], new Uint8Array(16), u16(f.w), u16(f.h), u32(0x480000), u32(0x480000), u32(0), u16(1), new Uint8Array(32), u16(24), u16(0xffff), box('avcC', setup), box('colr', 'nclx', u16(1), u16(1), u16(1), [0]));
    const keys = packets.flatMap((p, k) => (p.key ? [k + 1] : []));
    return box('trak',
      full('tkhd', 3, u32(0), u32(0), u32(i + 1), u32(0), u32(length), u32(0), u32(0), u16(0), u16(0), u16(a ? 256 : 0), u16(0), TURN, u32(a ? 0 : f.w * 65536), u32(a ? 0 : f.h * 65536)),
      box('edts', full('elst', 0, u32(1), u32(length), u32(tr.skip), u32(65536))),
      box('mdia', full('mdhd', 0, u32(0), u32(0), u32(tr.scale), u32(ticks), u16(0x55c4), u16(0)), full('hdlr', 0, u32(0), a ? 'soun' : 'vide', new Uint8Array(12), a ? 'Sound\0' : 'Picture\0'),
        box('minf', a ? full('smhd', 0, u32(0)) : full('vmhd', 1, new Uint8Array(8)), box('dinf', full('dref', 0, u32(1), full('url ', 1))),
          box('stbl', full('stsd', 0, u32(1), entry), full('stts', 0, u32(1), u32(packets.length), u32(tr.step)), a ? [] : full('stss', 0, u32(keys.length), longs(keys)), full('stsc', 0, u32(runs.length / 3), longs(runs)),
            full('stsz', 0, u32(0), u32(packets.length), longs(packets.map((p) => p.data.length))), full('stco', 0, u32(chunks[i].at.length), longs(chunks[i].at.map((n) => n + shift)))))));
  };
  const moov = (shift: number) => box('moov', full('mvhd', 0, u32(0), u32(0), u32(CLOCK), u32(Math.round(f.seconds * CLOCK)), u32(0x10000), u16(0x100), new Uint8Array(10), TURN, new Uint8Array(24), u32(tracks.length + 1)), ...tracks.map((t, i) => track(t, i, shift)));
  const shift = head.length + moov(0).length + 8; return new Blob([head, moov(shift), u32(size + 8) as BlobPart, 'mdat', ...body] as BlobPart[], { type: f.video ? 'video/mp4' : 'audio/mp4' });
}

/* WebM */
const vint = (n: number) => { let len = 1; while (n >= 2 ** (7 * len) - 1) len++; const b = be(n, len); b[0] |= 1 << (8 - len); return b; };
const el = (id: number[], ...parts: Bit[]) => { const b = join(parts); return join([id, vint(b.length), b]); };
const num = (id: number[], n: number) => { let size = 1; while (n >= 256 ** size) size++; return el(id, be(n, size)); }, float = (id: number[], n: number) => { const v = new DataView(new ArrayBuffer(8)); v.setFloat64(0, n); return el(id, new Uint8Array(v.buffer)); };

export function webm(f: Film): Blob {
  const a = f.audio, seen = f.video?.packets ?? [], clear = seen.some((p) => p.clear), all = [...seen.map((p) => ({ p, track: 1, at: Math.round(p.at * 1000) })), ...(a ? a.packets.slice(0, Math.ceil((f.seconds * a.rate + a.skip) / a.size)).map((p, i) => ({ p, track: 2, at: Math.round((i * a.size * 1000) / a.rate) })) : [])].sort((x, y) => x.at - y.at || y.track - x.track);
  const groups: { at: number; size: number; parts: Uint8Array[] }[] = []; let before = 0;
  for (const { p, track, at } of all) {
    let g = groups.at(-1); if (!g || (track === 1 && p.key && at > g.at) || at - g.at > 30_000) groups.push((g = { at, size: 0, parts: [num([0xe7], at)] }));
    if (p.clear) { const last = before; before = at; g.parts.push(el([0xa0], el([0xa1], [0x80 | track], u16(at - g.at), [0], p.data), el([0x75, 0xa1], el([0xa6], num([0xee], 1), el([0xa5], p.clear))), ...(p.key ? [] : [el([0xfb], u16(65536 + last - at))]))); continue; }
    g.parts.push(join([[0xa3], vint(p.data.length + 4), [0x80 | track], u16(at - g.at), [p.key ? 0x80 : 0]]), p.data);
  }
  const info = el([0x15, 0x49, 0xa9, 0x66], num([0x2a, 0xd7, 0xb1], 1_000_000), float([0x44, 0x89], f.seconds * 1000), el([0x4d, 0x80], 'JPXO Tools'), el([0x57, 0x41], 'JPXO Tools'));
  const tracks = el([0x16, 0x54, 0xae, 0x6b],
    el([0xae], num([0xd7], 1), num([0x73, 0xc5], 1), num([0x83], 1), num([0x9c], 0), num([0x23, 0xe3, 0x83], Math.round(1e9 / f.fps)), el([0x86], 'V_VP9'), clear ? num([0x55, 0xee], 1) : [], el([0xe0], clear ? num([0x53, 0xc0], 1) : [], num([0xb0], f.w), num([0xba], f.h), el([0x55, 0xb0], num([0x55, 0xb1], 1), num([0x55, 0xb9], 1), num([0x55, 0xba], 1), num([0x55, 0xbb], 1)))),
    a ? el([0xae], num([0xd7], 2), num([0x73, 0xc5], 2), num([0x83], 2), num([0x9c], 0), el([0x86], 'A_OPUS'), num([0x56, 0xaa], Math.round((a.skip / 48000) * 1e9)), num([0x56, 0xbb], 80_000_000), el([0xe1], float([0xb5], a.rate), num([0x9f], 2)), el([0x63, 0xa2], a.setup)) : []);
  const blocks = groups.map((g) => { const size = g.parts.reduce((n, b) => n + b.length, 0); return [join([[0x1f, 0x43, 0xb6, 0x75], vint(size)]), ...g.parts]; });
  // The list of places to jump to stands before the pictures, so its own length matters: it always writes places in five bytes.
  const cues = (base: number) => { let at = base; return el([0x1c, 0x53, 0xbb, 0x6b], ...groups.map((g, i) => { const here = at; at += blocks[i].reduce((n, b) => n + b.length, 0); return el([0xbb], num([0xb3], g.at), el([0xb7], num([0xf7], 1), el([0xf1], be(here, 5)))); })); };
  const base = info.length + tracks.length + cues(0).length, inner = [info, tracks, cues(base), ...blocks.flat()], size = inner.reduce((n, b) => n + b.length, 0);
  return new Blob([el([0x1a, 0x45, 0xdf, 0xa3], num([0x42, 0x86], 1), num([0x42, 0xf7], 1), num([0x42, 0xf2], 4), num([0x42, 0xf3], 8), el([0x42, 0x82], 'webm'), num([0x42, 0x87], 4), num([0x42, 0x85], 2)), join([[0x18, 0x53, 0x80, 0x67], vint(size)]), ...inner] as BlobPart[], { type: 'video/webm' });
}

/* Ogg */
const CRC = Uint32Array.from({ length: 256 }, (_, i) => { let r = i << 24; for (let k = 0; k < 8; k++) r = r & 0x80000000 ? (r << 1) ^ 0x04c11db7 : r << 1; return r >>> 0; }), le = (n: number, size: number) => be(n, size).reverse();
/** Opus sound alone. `length` is how many samples there are to hear. */
export function ogg(a: NonNullable<Film['audio']>, length: number): Blob {
  const out: Uint8Array[] = []; let count = 0;
  const page = (packs: Uint8Array[], flag: number, at: number) => {
    const sizes = packs.flatMap((p) => [...Array<number>(Math.floor(p.length / 255)).fill(255), p.length % 255]), b = join(['OggS', [0, flag], le(at, 8), le(0x4a50584f, 4), le(count++, 4), [0, 0, 0, 0], [sizes.length], sizes, ...packs]); let c = 0;
    for (const v of b) c = ((c << 8) ^ CRC[((c >>> 24) ^ v) & 255]) >>> 0; b.set(le(c, 4), 22); out.push(b);
  };
  page([a.setup], 2, 0); page([join(['OpusTags', le(10, 4), 'JPXO Tools', le(0, 4)])], 0, 0);
  const end = length + a.skip, packs = a.packets.slice(0, Math.ceil(end / a.size)).map((p) => p.data); let held: Uint8Array[] = [], room = 0;
  packs.forEach((p, i) => { held.push(p); room += Math.floor(p.length / 255) + 1; const last = i === packs.length - 1, next = packs[i + 1]; if (last || held.length >= 50 || room + Math.floor(next.length / 255) + 1 > 255) { page(held, last ? 4 : 0, last ? end : (i + 1) * a.size); held = []; room = 0; } });
  return new Blob(out as BlobPart[], { type: 'audio/ogg' });
}
