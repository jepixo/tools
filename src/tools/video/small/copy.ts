/* A trim that changes nothing else needs no drawing and no encoder: the packed pictures and sound of an MP4 or MOV are taken over as they are,
   and only the lists that say where each one lies are written again. Nothing is unpacked, so nothing gets worse. */

interface Box { type: string; body: Uint8Array }
interface Track {
  kids: Box[]; video: boolean; scale: number; count: number; dts: Float64Array; cts: Int32Array; sizes: Uint32Array; at: Float64Array; desc: Uint32Array;
  /** Which pictures can be shown on their own. Nothing when all of them can. */
  sync?: Set<number>; offsets?: number; /** Seconds before the track begins, and the moment of its own clock that is shown then. */ delay: number; zero: number;
}
/** The stretch of a track that goes into the new file. */
interface Kept { track: Track; first: number; last: number; /** Silence or nothing before it, and how long it is heard or seen, in seconds. */ gap: number; length: number; /** Where in the stretch to begin, on the track's clock. */ start: number; chunks: { n: number; desc: number; at: number }[] }

const view = (b: Uint8Array) => new DataView(b.buffer, b.byteOffset, b.byteLength), ascii = (s: string) => Uint8Array.from(s, (c) => c.charCodeAt(0));
const join = (parts: Uint8Array[]) => { const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0)); let at = 0; for (const p of parts) { out.set(p, at); at += p.length; } return out; };
const words = (...list: number[]) => { const out = new Uint8Array(list.length * 4), v = view(out); list.forEach((n, i) => v.setUint32(i * 4, n >>> 0)); return out; };
const longs = (list: number[]) => { const out = new Uint8Array(list.length * 8), v = view(out); list.forEach((n, i) => v.setBigUint64(i * 8, BigInt(n))); return out; };
const box = (type: string, ...parts: Uint8Array[]) => { const body = join(parts); return join([words(body.length + 8), ascii(type), body]); };

function boxes(b: Uint8Array): Box[] {
  const v = view(b), out: Box[] = [];
  for (let p = 0; p + 8 <= b.length;) {
    let n = v.getUint32(p), head = 8; if (n === 1) { n = Number(v.getBigUint64(p + 8)); head = 16; } else if (!n) n = b.length - p;
    if (n < head || p + n > b.length) throw new Error('A part of the file is cut off');
    out.push({ type: String.fromCharCode(...b.subarray(p + 4, p + 8)), body: b.subarray(p + head, p + n) }); p += n;
  }
  return out;
}
const find = (list: Box[], type: string) => list.find((x) => x.type === type);
const need = (list: Box[], type: string) => { const x = find(list, type); if (!x) throw new Error(`No ${type}`); return x.body; };

/** The part of the file that says what lies where. */
async function movieOf(file: Blob): Promise<Uint8Array | null> {
  for (let at = 0; at + 8 <= file.size;) {
    const h = new Uint8Array(await file.slice(at, at + 16).arrayBuffer()), v = view(h); let n = v.getUint32(0), head = 8; if (n === 1) { n = Number(v.getBigUint64(8)); head = 16; } else if (!n) n = file.size - at;
    const type = String.fromCharCode(...h.subarray(4, 8)); if (n < head || type === 'moof') return null;
    if (type === 'moov') return n < 2e8 ? new Uint8Array(await file.slice(at + head, at + n).arrayBuffer()) : null;
    at += n;
  }
  return null;
}

/** One track with every sample spelled out. Nothing for a kind that is left behind, such as a track of places or of subtitles. */
function trackOf(trak: Box, movieScale: number): Track | null {
  const kids = boxes(trak.body), mdia = boxes(need(kids, 'mdia')), kind = String.fromCharCode(...need(mdia, 'hdlr').subarray(8, 12));
  if (kind !== 'vide' && kind !== 'soun') return null;
  const video = kind === 'vide', mdhd = need(mdia, 'mdhd'), scale = view(mdhd).getUint32(mdhd[0] ? 20 : 12), stbl = boxes(need(boxes(need(mdia, 'minf')), 'stbl'));
  const codec = String.fromCharCode(...need(stbl, 'stsd').subarray(12, 16)); if (!(video ? /^(avc1|avc3|hvc1|hev1|av01|vp09)$/ : /^(mp4a|Opus)$/).test(codec)) throw new Error(`Cannot take over ${codec}`);
  const sz = view(need(stbl, 'stsz')), count = sz.getUint32(8), one = sz.getUint32(4); if (!count) throw new Error('No samples listed');
  const sizes = new Uint32Array(count); for (let i = 0; i < count; i++) sizes[i] = one || sz.getUint32(12 + i * 4);
  const dts = new Float64Array(count + 1), tt = view(need(stbl, 'stts')); for (let k = 0, i = 0; k < tt.getUint32(4); k++) for (let n = tt.getUint32(8 + k * 8), d = tt.getUint32(12 + k * 8); n > 0 && i < count; n--, i++) dts[i + 1] = dts[i] + d;
  const cts = new Int32Array(count), ctts = find(stbl, 'ctts')?.body; if (ctts) { const c = view(ctts); for (let k = 0, i = 0; k < c.getUint32(4); k++) for (let n = c.getUint32(8 + k * 8), d = c.getInt32(12 + k * 8); n > 0 && i < count; n--, i++) cts[i] = d; }
  const ss = find(stbl, 'stss')?.body, sync = ss && new Set(Array.from({ length: view(ss).getUint32(4) }, (_, i) => view(ss).getUint32(8 + i * 4) - 1));
  const narrow = find(stbl, 'stco')?.body, far = narrow ?? need(stbl, 'co64'), co = view(far), chunks = co.getUint32(4), sc = view(need(stbl, 'stsc')), runs = sc.getUint32(4);
  const at = new Float64Array(count), desc = new Uint32Array(count);
  for (let c = 0, r = 0, i = 0; c < chunks; c++) {
    while (r + 1 < runs && sc.getUint32(8 + (r + 1) * 12) - 1 <= c) r++;
    let off = narrow ? co.getUint32(8 + c * 4) : Number(co.getBigUint64(8 + c * 8));
    for (let k = sc.getUint32(12 + r * 12); k > 0 && i < count; k--, i++) { at[i] = off; desc[i] = sc.getUint32(16 + r * 12); off += sizes[i]; }
  }
  // The edit list says which moment of the track is seen first. One stretch at normal speed, perhaps after a wait, is all that is understood here.
  let delay = 0, zero: number | undefined; const elst = find(boxes(find(kids, 'edts')?.body ?? new Uint8Array()), 'elst')?.body;
  if (elst) { const e = view(elst), wide = elst[0] === 1; for (let k = 0; k < e.getUint32(4); k++) { const p = 8 + k * (wide ? 20 : 12), length = wide ? Number(e.getBigUint64(p)) : e.getUint32(p), time = wide ? Number(e.getBigInt64(p + 8)) : e.getInt32(p + 4), rate = e.getUint32(p + (wide ? 16 : 8)); if (time === -1) delay += length / movieScale; else if (zero !== undefined || rate !== 0x10000) throw new Error('Edited more than once'); else zero = time; } }
  zero ??= video ? Math.min(...Array.from(cts.subarray(0, 16), (c, i) => dts[i] + c)) : 0;
  return { kids, video, scale, count, dts, cts, sizes, at, desc, sync, delay, zero, offsets: ctts?.[0] };
}

/** Which samples are needed to show a track from `from` to `to`. A picture can only be decoded from a key picture on, so those before `from` come along unseen. */
function stretch(track: Track, from: number, to: number): Kept | null {
  const { dts, cts, count, scale, sync, video } = track, a = Math.round((from - track.delay) * scale) + track.zero, b = Math.round((to - track.delay) * scale) + track.zero, slack = scale / 1000;
  let first = 0, last = -1;
  for (let i = 0; i < count; i++) if (video ? (!sync || sync.has(i)) && dts[i] + cts[i] <= a + slack : dts[i] <= a) first = i;
  if (!video) first = Math.max(0, first - 2); // AAC needs a little run-up.
  for (let i = first; i < count; i++) if (video ? dts[i] + cts[i] < b - slack : dts[i] < b) last = i;
  if (last < first) return null;
  let low = Infinity, high = -Infinity; for (let i = first; i <= last; i++) { const p = dts[i] + cts[i]; low = Math.min(low, p); high = Math.max(high, p + dts[i + 1] - dts[i]); }
  const start = Math.max(a, low), length = (Math.min(b, high) - start) / scale; if (length <= 0) return null;
  return { track, first, last, gap: Math.max(0, track.delay - from) + Math.max(0, (start - a) / scale), length, start: start - dts[first], chunks: [] };
}

/** Numbers that follow one another and are the same, told as how many and which. */
const runs = (list: number[]) => { const out: number[] = []; for (const x of list) if (out.length && out[out.length - 1] === x) out[out.length - 2]++; else out.push(1, x); return out; };

function trakBox(k: Kept, movieScale: number, base: number, wide: boolean): Uint8Array {
  const { track: t, first, last } = k, n = last - first + 1, ids = Array.from({ length: n }, (_, i) => first + i), shown = Math.round(k.length * movieScale), wait = Math.round(k.gap * movieScale);
  const timed = (old: Uint8Array, narrow: number, long: number, value: number) => { const out = old.slice(), v = view(out); if (out[0]) v.setBigUint64(long, BigInt(value)); else v.setUint32(narrow, value); return out; };
  const stbl = () => {
    const stts = runs(ids.map((i) => t.dts[i + 1] - t.dts[i])), ctts = t.offsets === undefined ? undefined : runs(ids.map((i) => t.cts[i])), sync = t.sync && ids.filter((i) => t.sync!.has(i)).map((i) => i - first + 1);
    const stsc: number[] = []; k.chunks.forEach((c, i) => { if (!i || c.n !== k.chunks[i - 1].n || c.desc !== k.chunks[i - 1].desc) stsc.push(i + 1, c.n, c.desc); });
    const places = k.chunks.map((c) => c.at + base), old = boxes(need(boxes(need(boxes(need(t.kids, 'mdia')), 'minf')), 'stbl'));
    return box('stbl', box('stsd', need(old, 'stsd')), box('stts', words(0, stts.length / 2, ...stts)),
      ...(ctts ? [box('ctts', words(t.offsets! << 24, ctts.length / 2, ...ctts))] : []), ...(sync ? [box('stss', words(0, sync.length, ...sync))] : []),
      box('stsc', words(0, stsc.length / 3, ...stsc)), box('stsz', words(0, 0, n, ...ids.map((i) => t.sizes[i]))),
      wide ? box('co64', words(0, places.length), longs(places)) : box('stco', words(0, places.length, ...places)));
  };
  const edits = box('edts', box('elst', words(0, wait ? 2 : 1, ...(wait ? [wait, -1, 0x10000] : []), shown, Math.round(k.start), 0x10000)));
  return box('trak', box('tkhd', timed(need(t.kids, 'tkhd'), 20, 28, wait + shown)), edits, box('mdia', ...boxes(need(t.kids, 'mdia')).map((m) => (m.type === 'mdhd' ? box('mdhd', timed(m.body, 16, 24, t.dts[last + 1] - t.dts[first]))
    : m.type === 'minf' ? box('minf', ...boxes(m.body).map((x) => (x.type === 'stbl' ? stbl() : box(x.type, x.body)))) : box(m.type, m.body)))));
}

/** The film from `from` to `to` seconds with nothing encoded again. Nothing comes back for a file this cannot be done with, and it is then written the long way. */
export async function copied(file: Blob, from: number, to: number): Promise<Blob | null> {
  try {
    const movie = await movieOf(file); if (!movie) return null;
    const top = boxes(movie); if (find(top, 'mvex')) return null;
    const mvhd = need(top, 'mvhd'), movieScale = view(mvhd).getUint32(mvhd[0] ? 20 : 12);
    const kept = top.filter((x) => x.type === 'trak').flatMap((x) => { const t = trackOf(x, movieScale), k = t && stretch(t, from, to); return k ? [k] : []; });
    if (!kept.some((k) => k.track.video)) return null;
    // The samples keep the order they lie in, so picture and sound stay side by side.
    const all = kept.flatMap((k) => Array.from({ length: k.last - k.first + 1 }, (_, i) => ({ k, i: k.first + i, at: k.track.at[k.first + i], size: k.track.sizes[k.first + i] }))).sort((a, b) => a.at - b.at);
    const spans: [number, number][] = []; let total = 0; const seen = new Map<Kept, number>();
    for (let j = 0; j < all.length; j++) {
      const s = all[j], before = all[j - 1], span = spans[spans.length - 1], desc = s.k.track.desc[s.i];
      if (s.i !== (seen.get(s.k) ?? s.k.first - 1) + 1 || s.at + s.size > file.size) return null; seen.set(s.k, s.i);
      if (before && before.k === s.k && before.at + before.size === s.at && s.k.chunks[s.k.chunks.length - 1].desc === desc) s.k.chunks[s.k.chunks.length - 1].n++; else s.k.chunks.push({ n: 1, desc, at: total });
      if (span && span[1] === s.at) span[1] += s.size; else spans.push([s.at, s.at + s.size]);
      total += s.size;
    }
    const wide = total > 4e9, head = box('ftyp', ascii('isom'), words(512), ascii('isomiso2mp41')), mark = wide ? join([words(1), ascii('mdat'), longs([total + 16])]) : join([words(total + 8), ascii('mdat')]);
    const long = Math.round(Math.max(...kept.map((k) => k.gap + k.length)) * movieScale), header = mvhd.slice(); if (header[0]) view(header).setBigUint64(24, BigInt(long)); else view(header).setUint32(16, long);
    // Where the film was taken and by what is not carried over, as with every other export.
    const moov = (base: number) => box('moov', box('mvhd', header), ...kept.map((k) => trakBox(k, movieScale, base, wide)));
    const base = head.length + moov(0).length + mark.length;
    return new Blob([head, moov(base), mark, ...spans.map(([a, b]) => file.slice(a, b))] as BlobPart[], { type: 'video/mp4' });
  } catch (e) { console.warn(e); return null; }
}
