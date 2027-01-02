import { decodeAudioFile } from '../../utils/audioCore';
import { peaksOf, uid } from '../media/kit';
import { extras } from '../media/open';
import { PEAKS, type Asset } from './model';

export const kindOf = (f: File): Asset['kind'] | null =>
  f.type.startsWith('video/') || /\.(mp4|webm|mov|m4v|ogv|mkv)$/i.test(f.name) ? 'video' : f.type.startsWith('image/') || /\.(png|jpe?g|webp|gif|bmp|avif|svg)$/i.test(f.name) ? 'image' : f.type.startsWith('audio/') || /\.(mp3|wav|ogg|m4a|aac|opus|flac)$/i.test(f.name) ? 'audio' : null;

const once = (el: EventTarget, ok: string, ms = 8000) => new Promise<void>((yes, no) => {
  const end = (f: () => void) => () => { clearTimeout(timer); el.removeEventListener(ok, good); el.removeEventListener('error', bad); f(); };
  const good = end(yes), bad = end(() => no(new Error('This file could not be read'))), timer = setTimeout(bad, ms);
  el.addEventListener(ok, good); el.addEventListener('error', bad);
});

async function openVideo(url: string) {
  const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.preload = 'auto'; const ready = once(v, 'loadeddata'); v.src = url; await ready;
  // Recordings made in a browser do not say how long they are until they have been read to the end.
  if (!Number.isFinite(v.duration)) { const known = once(v, 'seeked').catch(() => undefined); v.currentTime = 1e7; await known; if (!Number.isFinite(v.duration)) throw new Error('This file has no length'); }
  return v;
}
const seek = async (v: HTMLVideoElement, t: number) => { if (Math.abs(v.currentTime - t) < 0.001) return; const there = once(v, 'seeked', 3000).catch(() => undefined); v.currentTime = t; await there; };

const small = (src: CanvasImageSource, w: number, h: number, wide: number) => { const c = document.createElement('canvas'); c.width = wide; c.height = Math.max(1, Math.round((wide * h) / w)); c.getContext('2d')!.drawImage(src, 0, 0, c.width, c.height); return c; };

const frames = async (v: HTMLVideoElement, w: number, h: number, duration: number): Promise<Asset['strip']> => {
  const count = Math.max(2, Math.min(40, Math.ceil(duration))), fh = 56, fw = Math.max(1, Math.round((fh * w) / h)), image = document.createElement('canvas'); image.width = fw * count; image.height = fh; const g = image.getContext('2d')!;
  for (let i = 0; i < count; i++) { await seek(v, Math.min(duration - 0.05, ((i + 0.5) / count) * duration)); g.drawImage(v, i * fw, 0, fw, fh); }
  v.removeAttribute('src'); v.load(); return { image, count, w: fw, h: fh };
};
/** The row of small frames for a file from a stored project. */
export async function stripOf(a: Asset): Promise<Asset['strip']> {
  if (a.kind === 'mesh' || a.live) return undefined;
  if (a.design) return (await import('./design')).facts(a.design).strip;
  if (a.kind === 'image') { const img = new Image(), ready = once(img, 'load'); img.src = a.url; await ready; const c = small(img, a.w, a.h, 240); return { image: c, count: 1, w: c.width, h: c.height }; }
  return frames(await openVideo(a.url), a.w, a.h, a.duration);
}

/** Reads a file into the library. The strip of small frames follows later through `more`, as it takes a moment. */
export async function loadAsset(file: File, more: (patch: Partial<Asset>) => void): Promise<Asset> {
  const design = extras.get(file)?.design; if (design) return { id: uid(), kind: 'image', name: file.name.replace(/\.[^.]+$/, ''), url: '', duration: 600, w: 0, h: 0, design, ...(await import('./design')).facts(design) };
  const kind = kindOf(file), url = URL.createObjectURL(file), base = { id: uid(), name: file.name.replace(/\.[^.]+$/, ''), url, file };
  try {
    if (kind === 'image') {
      const img = new Image(); const ready = once(img, 'load'); img.src = url; await ready; const w = img.naturalWidth || 800, h = img.naturalHeight || 600, c = small(img, w, h, 240);
      return { ...base, kind, duration: 600, w, h, thumb: c.toDataURL('image/webp', 0.7), strip: { image: c, count: 1, w: c.width, h: c.height }, ...extras.get(file) };
    }
    if (kind === 'audio') { const buffer = await decodeAudioFile(file); return { ...base, kind, duration: buffer.duration, w: 0, h: 0, peaks: peaksOf(buffer, PEAKS) }; }
    if (kind !== 'video') throw new Error('Not a video, picture or sound');
    const v = await openVideo(url); const w = v.videoWidth, h = v.videoHeight, duration = v.duration; if (!w) throw new Error('No picture in this file');
    await seek(v, Math.min(0.5, duration / 4)); const thumb = small(v, w, h, 240).toDataURL('image/webp', 0.7);
    void frames(v, w, h, duration).then((strip) => more({ strip }));
    return { ...base, kind, duration, w, h, thumb };
  } catch (e) { URL.revokeObjectURL(url); throw e; }
}
