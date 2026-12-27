import { startOf } from '../clips';
import JSZip from 'jszip';
import { GIFEncoder, applyPalette, quantize } from 'gifenc';
import { triggerDownload } from '../../utils/format';
import { addCanvas, newCanvas } from '../assets';
import { make, type GroupNode, type Page } from '../model';
import { posePage, onShow } from '../play';
import { rasterPage } from '../render';
import { curPage, get, newDoc, redraw } from '../store';
import { moment } from '../time';

import { fontsOf } from '../refit';
export type Film = 'gif' | 'mp4' | 'webm' | 'png';
export interface FilmOpts { kind: Film; scale: number; transparent: boolean; /** Frames each second, at most as many as the page has. */ fps?: number; loop: boolean }
export const FILMS: [Film, string][] = [['gif', 'Moving GIF'], ['mp4', 'MP4 video'], ['webm', 'WebM video'], ['png', 'Pictures']];
/** Draws a page from its first frame to its last and saves it. `tell` hears how far it is and answers whether to go on. */
export async function exportFilm(o: FilmOpts, tell: (part: number) => boolean): Promise<boolean> {
  const p = curPage(), time = p.time; if (!time) throw new Error('Nothing on this page moves'); const { fields, name } = get().doc; await fontsOf({ ...get().doc, pages: [p] }); const title = `${name.trim() || 'Untitled'}`, fps = Math.min(o.fps ?? time.fps, time.fps, o.kind === 'gif' ? 50 : 120), s = startOf(time), n = Math.max(1, Math.round((time.len - s) * fps));
  const even = o.kind === 'mp4' || o.kind === 'webm', big = Math.max(p.w, p.h) * o.scale; if (big > (even ? 4096 : 8000)) throw new Error('That is too large. Choose a smaller size.'); const w = Math.max(2, even ? Math.round((p.w * o.scale) / 2) * 2 : Math.round(p.w * o.scale)), h = Math.max(2, even ? Math.round((p.h * o.scale) / 2) * 2 : Math.round(p.h * o.scale));
  const out = newCanvas(w, h), g = out.getContext('2d', { willReadFrequently: o.kind === 'gif' })!, clear = o.transparent && !even, was = moment.live;
  const frame = async (i: number) => { const t = s + i / fps; moment.live = t; const c = await rasterPage(posePage(clear ? { ...p, bg: null } : p, t, fields) as Page, fields, o.scale, clear, true); g.clearRect(0, 0, w, h); if (even || (!p.bg && !clear && o.kind === 'gif')) { g.fillStyle = p.bg ?? '#ffffff'; g.fillRect(0, 0, w, h); } g.drawImage(c, 0, 0, w, h); c.width = c.height = 0; };
  const rest = () => new Promise((ok) => setTimeout(ok));
  try {
    if (even) {
      const { film } = await import('../../tools/video/film'), bits = Math.min(40e6, Math.max(2e6, w * h * fps * 0.16)); let on = true; const b = await film({ ext: o.kind, w, h, fps, bits }, n / fps, out, undefined, async (t) => { await frame(Math.round(t * fps)); on = tell((t * fps) / n); }, () => !on);
      if (!b) return false; triggerDownload(b, `${title}.${o.kind}`); return true;
    }
    if (o.kind === 'png') { const zip = new JSZip(); for (let i = 0; i < n; i++) { await frame(i); const b = await new Promise<Blob | null>((ok) => out.toBlob(ok, 'image/png')); if (!b) throw new Error('A frame is too large'); zip.file(`${title} ${String(i + 1).padStart(4, '0')}.png`, b); if (!tell(i / n)) return false; } triggerDownload(await zip.generateAsync({ type: 'blob' }), `${title}.zip`); return true; }
    const gif = GIFEncoder(); let due = 0, same: { data: Uint8ClampedArray; index: Uint8Array; palette: number[][]; hole: number; wait: number } | undefined; const put = () => { if (same) gif.writeFrame(same.index, w, h, { palette: same.palette, delay: same.wait * 10, repeat: o.loop ? 0 : -1, transparent: same.hole >= 0, transparentIndex: Math.max(0, same.hole), dispose: clear ? 2 : 1 }); };
    // GIF counts in hundredths of a second, so what is rounded off one frame goes to the next. Frames that look alike become one that stays longer.
    for (let i = 0; i < n; i++) {
      await frame(i); const { data } = g.getImageData(0, 0, w, h), end = Math.round(((i + 1) * 100) / fps), wait = end - due; due = end; if (same && alike(same.data, data) && same.wait + wait < 6000) same.wait += wait;
      else { put(); const format = clear ? 'rgba4444' : 'rgb565', palette = quantize(data, 256, clear ? { format, oneBitAlpha: true } : { format }), index = applyPalette(data, palette, format); same = { data, palette, index, hole: clear ? palette.findIndex((c) => c[3] === 0) : -1, wait }; }
      if (!tell(i / n)) return false; await rest();
    }
    put(); gif.finish(); triggerDownload(new Blob([gif.bytes().buffer as ArrayBuffer], { type: 'image/gif' }), `${title}.gif`); return true;
  } finally { moment.live = was; redraw(); }
}
const alike = (a: Uint8ClampedArray, b: Uint8ClampedArray) => { const x = new Uint32Array(a.buffer), y = new Uint32Array(b.buffer); for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) return false; return true; };

/** A moving picture as a stack of frames that can be drawn on. Nothing for a picture that stands still. */
export async function openMoving(f: File) {
  if (!/\.(gif|webp|a?png)$/i.test(f.name)) return null; const { moving } = await import('../../tools/media/open'), m = await moving(f).catch(() => undefined); if (!m) return null; const name = f.name.replace(/\.[^.]+$/, ''), { width: w, height: h } = m.frames[0], len = m.ends.at(-1)!;
  // Frames of uneven length are counted in the shortest one.
  const least = Math.max(1 / 60, Math.min(...m.ends.map((e, i) => e - (m.ends[i - 1] ?? 0)))), even = m.ends.every((e, i) => { const q = (e - (m.ends[i - 1] ?? 0)) / least; return Math.abs(q - Math.round(q)) < 0.2; }), step = even ? least : 1 / 20, kids = m.frames.flatMap((c, i) => { const a = addCanvas(c, `${name} ${i + 1}`), long = m.ends[i] - (m.ends[i - 1] ?? 0); return Array.from({ length: Math.max(1, Math.round(long / step)) }, () => make.image({ x: 0, y: 0, w, h }, a.id, { name: `Frame ${i + 1}`, ...(i > 0 && { hidden: true }) })); });
  const fps = Math.min(60, Math.max(1, Math.round(1 / step))), g = { ...make.group(kids), name, open: false, reel: { hold: 1, way: 'loop' as const } } as GroupNode; void onShow;
  return { w, h, name, group: g, time: { fps, len: Math.max(1 / fps, kids.length / fps), loop: true }, seconds: len };
}
export const movingDoc = (m: NonNullable<Awaited<ReturnType<typeof openMoving>>>) => newDoc(m.name, [{ ...make.page(m.w, m.h, 'Page 1', { bg: null, margin: 0, nodes: [m.group] }), time: m.time }]);
