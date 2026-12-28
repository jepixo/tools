/** Pictures that move: read frame by frame, and written again as a GIF. */
import { applyPalette, GIFEncoder, quantize } from 'gifenc';
import { decompressFrames, parseGIF } from 'gifuct-js';
import { sheet } from './draw';

/** Every whole frame of a GIF in turn, on one canvas that is used again. `see` may wait. */
export async function gifFrames(bytes: ArrayBuffer, see: (c: HTMLCanvasElement, ms: number, i: number, all: number) => void | Promise<void>): Promise<number> {
  const gif = parseGIF(bytes), c = sheet(gif.lsd.width, gif.lsd.height), g = c.getContext('2d', { willReadFrequently: true })!, all = decompressFrames(gif, true); if (!all.length) throw new Error('no frames');
  for (const [i, f] of all.entries()) {
    const one = sheet(f.dims.width, f.dims.height); one.getContext('2d')!.putImageData(new ImageData(new Uint8ClampedArray(f.patch), f.dims.width, f.dims.height), 0, 0); const before = f.disposalType === 3 ? g.getImageData(0, 0, c.width, c.height) : null; g.drawImage(one, f.dims.left, f.dims.top); await see(c, f.delay || 100, i, all.length);
    // A frame can ask to be wiped, or undone, before the next one is drawn.
    if (f.disposalType === 2) g.clearRect(f.dims.left, f.dims.top, f.dims.width, f.dims.height); else if (before) g.putImageData(before, 0, 0);
  }
  return all.length;
}
/** How many pictures are in a file: the frames of a GIF, WebP or PNG, or 1 when it cannot be told. */
export async function movesIn(file: File): Promise<number> {
  if (!/\.(gif|webp|a?png)$/i.test(file.name) && !/image\/(gif|webp|png|apng)/.test(file.type)) return 1; const head = new Uint8Array(await file.slice(0, 4096).arrayBuffer()), text = String.fromCharCode(...head);
  if (text.startsWith('GIF8')) { try { return parseGIF(await file.arrayBuffer()).frames.filter((f: object) => 'image' in f).length || 1; } catch { return 1; } }
  if (text.startsWith('RIFF')) return text.includes('ANIM') ? 2 : 1; const at = text.indexOf('acTL'); return at > 0 ? new DataView(head.buffer).getUint32(at + 4) || 1 : 1;
}

/** Writes a GIF one frame at a time. What did not change since the frame before is left out, which keeps it small. */
export class GifWriter {
  private gif = GIFEncoder(); private last: Uint8ClampedArray | null = null; private first = true; private o: { loops: number; clear: boolean; colours: number };
  /** `clear` keeps see-through places see-through, and then every frame is written whole. */
  constructor(o: { loops: number; clear: boolean; colours: number }) { this.o = o; }
  add(c: HTMLCanvasElement, ms: number) {
    const { width: w, height: h } = c, { data } = c.getContext('2d', { willReadFrequently: true })!.getImageData(0, 0, w, h), old = this.last, clear = this.o.clear, most = Math.max(2, Math.min(255, this.o.colours)), same = new Uint8Array(w * h); let changed = 0;
    for (let i = 0, p = 0; i < data.length; i += 4, p++) { if (clear ? data[i + 3] < 128 : old && Math.abs(old[i] - data[i]) + Math.abs(old[i + 1] - data[i + 1]) + Math.abs(old[i + 2] - data[i + 2]) < 5) same[p] = 1; else changed++; }
    let from = data; if (changed < w * h) { from = new Uint8ClampedArray(Math.max(1, changed) * 4); let n = 0; for (let p = 0; p < same.length; p++) if (!same[p]) { from.set(data.subarray(p * 4, p * 4 + 4), n); n += 4; } }
    for (let i = 3; i < from.length; i += 4) from[i] = 255; const palette = (changed ? quantize(from, most) : [[0, 0, 0]]) as number[][], none = palette.length; palette.push([0, 0, 0]); const some = applyPalette(from, palette.slice(0, none)), index = new Uint8Array(w * h); for (let p = 0, n = 0; p < index.length; p++) index[p] = same[p] ? none : some[n++];
    this.gif.writeFrame(index, w, h, { palette, delay: Math.max(20, Math.round(ms)), transparent: changed < w * h, transparentIndex: none, dispose: clear ? 2 : 1, ...(this.first && { repeat: this.o.loops }) }); this.first = false;
    if (!clear) { if (!old) this.last = data; else for (let p = 0; p < same.length; p++) if (!same[p]) old.set(data.subarray(p * 4, p * 4 + 4), p * 4); }
  }
  done(): Blob { this.gif.finish(); return new Blob([this.gif.bytes() as BlobPart], { type: 'image/gif' }); }
}
/** Whether any of it is see-through. */
export const seeThrough = (c: HTMLCanvasElement) => { const d = c.getContext('2d', { willReadFrequently: true })!.getImageData(0, 0, c.width, c.height).data; for (let i = 3; i < d.length; i += 4) if (d[i] < 128) return true; return false; };
/** A GIF with every frame changed the same way, still moving. */
export async function remade(file: File, change: (c: HTMLCanvasElement) => HTMLCanvasElement, colours = 255): Promise<{ blob: Blob; w: number; h: number; frames: number }> {
  const bytes = await file.arrayBuffer(); let clear = false; await gifFrames(bytes, (c) => { clear ||= seeThrough(c); }); const loops = loopsOf(new Uint8Array(bytes)), out = new GifWriter({ loops, clear, colours }); let w = 0, h = 0;
  const frames = await gifFrames(bytes, async (c, ms, i) => { const made = change(c); w = made.width; h = made.height; out.add(made, ms); if (i % 5 === 4) await new Promise((ok) => setTimeout(ok)); }); return { blob: out.done(), w, h, frames };
}
/** How often a GIF plays: 0 for ever, -1 once. */
export function loopsOf(b: Uint8Array): number { const s = 'NETSCAPE2.0'; for (let i = 0; i < Math.min(b.length - 16, 4096); i++) { let j = 0; while (j < s.length && b[i + j] === s.charCodeAt(j)) j++; if (j === s.length) return b[i + 13] | (b[i + 14] << 8); } return -1; }

/** Says in an animated PNG how often it plays: 0 for ever. */
export function apngLoops(png: Uint8Array, loops: number): Uint8Array {
  const v = new DataView(png.buffer, png.byteOffset, png.byteLength); for (let at = 8; at < png.length; at += 12 + v.getUint32(at)) if (v.getUint32(at + 4) === 0x6163544c) { v.setUint32(at + 12, loops); let c = ~0; for (let i = at + 4; i < at + 16; i++) { c ^= png[i]; for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (c & 1 ? 0xedb88320 : 0); } v.setUint32(at + 16, ~c); break; } return png;
}
