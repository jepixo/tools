import { OLD, isOld, renewed, silent, soundOf } from './old';
import { RAWS, readRaw, type Deep } from './raw';
import { speaks } from '../video/film';
import type { Design } from '../video/model';
import { reading } from './Reading';
import { toast } from '../../ui/overlays';

/** Opens in the studios what the other tools of this site can read, by making something of it that every browser shows. */
const PICTURES = /\.(hei[cf]|tiff?|psd|psb|tga|qoi|pnm|ppm|pgm|pbm|ico)$/i, PAGES = /\.(pdf|ai)$/i, DESIGNS = /\.(fig|pen|sketch|jpxo|jpxvideo|jpxaudio)$/i, SOUNDS = /\.(aiff?|aifc)$/i;
export const SUBTITLES = /\.(srt|vtt)$/i;
const rest = (r: RegExp) => r.source.match(/\((.*)\)/)![1].replace('hei[cf]', 'heic|heif').replace('tiff?', 'tif|tiff').replace('aiff?', 'aif|aiff').split('|').map((x) => `.${x}`).join(',');
export const PICKS = ['video/*,image/*,.mkv,.mov,.m4v,.avi,.divx', ...[PICTURES, PAGES, DESIGNS, RAWS, SUBTITLES].map(rest)].join(','), HEARS = `audio/*,video/*,.mp3,.wav,.ogg,.flac,.m4a,.aac,.opus,.webm,.mkv,.mov,.avi,.divx,.jpxo,.jpxvideo,.jpxaudio,${rest(SOUNDS)}`;
export const opens = (f: File) => [PICTURES, PAGES, DESIGNS, RAWS, SOUNDS, OLD].some((r) => r.test(f.name)) || /^(video|image|audio)\//.test(f.type) || /\.(mp4|webm|mov|m4v|ogv|mkv|png|jpe?g|webp|gif|bmp|avif|svg|mp3|wav|ogg|m4a|aac|opus|flac)$/i.test(f.name);

/** A picture that moves, such as a GIF: its frames, and the second each one ends at. */
export interface Moving { frames: HTMLCanvasElement[]; ends: number[] }
export const frameAt = (m: Moving, t: number) => { const long = m.ends.at(-1)!, x = ((t % long) + long) % long, i = m.ends.findIndex((e) => x < e); return m.frames[i < 0 ? m.frames.length - 1 : i]; };
/** What comes along with an opened file: more bits than its picture shows, or its frames. */
export const extras = new WeakMap<File, { deep?: Deep; moving?: Moving; design?: Design }>();

const png = async (c: HTMLCanvasElement, name: string) => { const b = await new Promise<Blob | null>((ok) => c.toBlob(ok, 'image/png')); if (!b) throw new Error('This picture is too large'); return new File([b], `${name}.png`, { type: 'image/png' }); };
const sheet = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

/** Frames of a moving picture, a little smaller when there are many, so that they all fit in memory. */
export async function moving(file: File): Promise<Moving | undefined> {
  const kind = file.type || (/\.gif$/i.test(file.name) ? 'image/gif' : /\.webp$/i.test(file.name) ? 'image/webp' : /\.a?png$/i.test(file.name) ? 'image/png' : ''); if (!/gif|webp|png|avif/.test(kind)) return undefined;
  const buf = await file.arrayBuffer(), head = new TextDecoder('latin1').decode(new Uint8Array(buf, 0, Math.min(buf.byteLength, 4096))); if ((kind.includes('webp') && !head.includes('ANIM')) || (kind.includes('png') && !head.includes('acTL')) || (kind.includes('avif') && !head.includes('avis'))) return undefined;
  const out: Moving = { frames: [], ends: [] }, sized = (w: number, h: number, n: number) => Math.min(1, Math.sqrt(9e7 / (w * h * n)), 1920 / Math.max(w, h)); let t = 0;
  if (typeof ImageDecoder !== 'undefined' && (await ImageDecoder.isTypeSupported(kind))) {
    const dec = new ImageDecoder({ data: buf, type: kind, preferAnimation: true }); await dec.tracks.ready; await dec.completed; const n = Math.min(900, dec.tracks.selectedTrack?.frameCount ?? 1); if (n < 2) { dec.close(); return undefined; }
    for (let i = 0; i < n; i++) { const { image } = await dec.decode({ frameIndex: i }), k = sized(image.displayWidth, image.displayHeight, n), c = sheet(Math.max(1, Math.round(image.displayWidth * k)), Math.max(1, Math.round(image.displayHeight * k))); c.getContext('2d')!.drawImage(image, 0, 0, c.width, c.height); t += Math.max(0.02, (image.duration ?? 100000) / 1e6); image.close(); out.frames.push(c); out.ends.push(t); } dec.close(); return out;
  }
  if (!kind.includes('gif')) return undefined; const { parseGIF, decompressFrames } = await import('gifuct-js'), gif = parseGIF(buf), l = decompressFrames(gif, true); if (l.length < 2) return undefined;
  const W = gif.lsd.width, H = gif.lsd.height, all = sheet(W, H), g = all.getContext('2d')!, bit = sheet(1, 1), k = sized(W, H, l.length); let before: ImageData | null = null;
  for (const f of l) { const { width, height, left, top } = f.dims; if (f.disposalType === 3) before = g.getImageData(0, 0, W, H); bit.width = width; bit.height = height; bit.getContext('2d')!.putImageData(new ImageData(new Uint8ClampedArray(f.patch), width, height), 0, 0); g.drawImage(bit, left, top); const c = sheet(Math.max(1, Math.round(W * k)), Math.max(1, Math.round(H * k))); c.getContext('2d')!.drawImage(all, 0, 0, c.width, c.height); t += Math.max(0.02, (f.delay || 100) / 1000); out.frames.push(c); out.ends.push(t); if (f.disposalType === 2) g.clearRect(left, top, width, height); else if (f.disposalType === 3 && before) g.putImageData(before, 0, 0); }
  return out;
}

/** AIFF sound, which only some browsers know, as a WAV file. */
async function aiff(file: File): Promise<File> {
  const b = await file.arrayBuffer(), v = new DataView(b), word = (p: number) => String.fromCharCode(...new Uint8Array(b, p, 4)); if (word(0) !== 'FORM') throw new Error('Not an AIFF file'); let ch = 2, bits = 16, rate = 44100, from = 0, len = 0, how = 'NONE';
  for (let p = 12; p < b.byteLength - 8;) { const id = word(p), n = v.getUint32(p + 4); if (id === 'COMM') { ch = v.getInt16(p + 8); bits = v.getInt16(p + 14); rate = Math.round(v.getUint32(p + 18) * 2 ** ((v.getUint16(p + 16) & 0x7fff) - 16383 - 31)); if (n >= 22) how = word(p + 26); } else if (id === 'SSND') { from = p + 16 + v.getUint32(p + 8); len = Math.min(n - 8, b.byteLength - from); } p += 8 + n + (n & 1); }
  if (!from || !['NONE', 'sowt', 'twos', 'fl32', 'FL32'].includes(how)) throw new Error('This kind of AIFF is not known'); const float = how.toLowerCase() === 'fl32', size = Math.ceil(bits / 8), n = Math.floor(len / size), out = new Uint8Array(44 + n * size), o = new DataView(out.buffer), put = (p: number, s: string) => [...s].forEach((c, i) => (out[p + i] = c.charCodeAt(0)));
  put(0, 'RIFF'); o.setUint32(4, 36 + n * size, true); put(8, 'WAVEfmt '); o.setUint32(16, 16, true); o.setUint16(20, float ? 3 : 1, true); o.setUint16(22, ch, true); o.setUint32(24, rate, true); o.setUint32(28, rate * ch * size, true); o.setUint16(32, ch * size, true); o.setUint16(34, size * 8, true); put(36, 'data'); o.setUint32(40, n * size, true); const src = new Uint8Array(b, from, n * size);
  for (let i = 0; i < n; i++) for (let k = 0; k < size; k++) out[44 + i * size + k] = how === 'sowt' ? src[i * size + k] : src[i * size + size - 1 - k]; if (size === 1) for (let i = 0; i < n; i++) out[44 + i] ^= 128; return new File([out], file.name.replace(/\.[^.]+$/, '.wav'), { type: 'audio/wav' });
}

/** The files a browser can show for this one. A PDF gives one picture for each page, and a design stays as it is. */
export async function opened(file: File): Promise<File[]> {
  const name = file.name.replace(/\.[^.]+$/, '');
  if (RAWS.test(file.name)) { const { file: f, deep } = await readRaw(file); if (deep) extras.set(f, { deep }); return [f]; }
  if (SOUNDS.test(file.name)) return [await aiff(file)];
  if (await isOld(file)) { const strip = reading(file.name); try { const f = await renewed(file, strip.tell); if (f && silent.has(file)) toast(`The sound of ${file.name} is of a kind that cannot be read here`, 'bad', 6000); return f ? [f] : []; } finally { strip.done(); } }
  if (PAGES.test(file.name) || file.type === 'application/pdf') { const { openPdfJsDocument, renderPdfPageToCanvas } = await import('../../utils/pdfCore'), doc = await openPdfJsDocument(file), out: File[] = [], n = Math.min(60, doc.numPages); for (let i = 1; i <= n; i++) out.push(await png(await renderPdfPageToCanvas(doc, i, 2), n > 1 ? `${name} ${i}` : name)); return out; }
  if (DESIGNS.test(file.name)) {
    const doc = /\.jpxo$/i.test(file.name) ? (await (await import('../../studio/io/files')).readProject(file)).doc : await (await import('../../studio/io/design')).readDesign(file), { designs } = await import('../video/design');
    return (await designs(doc)).map((d) => { const f = new File([], `${d.name ? `${name} ${d.name}` : name}.jpxo`, { type: 'image/x-jpxo' }); extras.set(f, { design: d.design }); return f; });
  }
  if (PICTURES.test(file.name) || /image\/(hei[cf]|tiff|vnd\.adobe|x-(tga|portable|icon))/.test(file.type)) { const { decodeImageToCanvas } = await import('../../utils/imageCodecs'); return [await png(await decodeImageToCanvas(file), name)]; }
  try { const m = await moving(file); if (m) extras.set(file, { moving: m }); } catch (e) { console.warn('Shown as a still picture', e); } return [file];
}

/** A file whose sound the browser can read. Of a film only the sound is taken. */
export async function heard(file: File): Promise<File> { return SOUNDS.test(file.name) ? aiff(file) : (await isOld(file)) ? ((await soundOf(file).catch(() => undefined)) ?? file) : file; }

/** Whether this is a film without any sound. */
export async function mute(file: File): Promise<boolean> { if (await isOld(file)) return !(await soundOf(file).catch(() => file)); if (!/^video\//.test(file.type)) return false; const url = URL.createObjectURL(file); try { return !(await speaks(url)); } finally { URL.revokeObjectURL(url); } }

/** The lines of an .srt or .vtt file. */
export function subtitles(text: string): { from: number; to: number; text: string }[] {
  const s = (x: string) => x.replace(',', '.').split(':').reduce((a, p) => a * 60 + Number(p), 0);
  return text.replace(/\r/g, '').split(/\n{2,}/).flatMap((b) => { const m = /((?:\d+:)?\d+:\d+[.,]\d+)\s*-->\s*((?:\d+:)?\d+:\d+[.,]\d+)[^\n]*\n([\s\S]+)/.exec(b); return m ? [{ from: s(m[1]), to: s(m[2]), text: m[3].replace(/<[^>]+>|\{\\[^}]*\}/g, '').trim() }] : []; }).filter((x) => x.text && x.to > x.from);
}
