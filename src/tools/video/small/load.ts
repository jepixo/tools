import { opened } from '../../media/open';
import { isOld, renewed } from '../../media/old';
import { loadAsset } from '../assets';
import type { Asset } from '../model';

export interface Loaded { asset: Asset; /** Pictures a second. */ fps: number; /** An old film as it was written again. */ made?: File; /** The pages of a presentation, each as a picture. */ slides?: Asset[] }
const KNOWN = [5, 6, 8, 10, 12, 12.5, 15, 20, 24, 25, 30, 48, 50, 60];

/** How many pictures a second a film has. The browser does not say, so a few are watched as they come. */
export async function rateOf(url: string): Promise<number> {
  const v = document.createElement('video'); if (!('requestVideoFrameCallback' in v)) return 30; v.muted = true; v.playsInline = true; v.playbackRate = 0.5; const at: number[] = [];
  await new Promise<void>((ok) => { const end = setTimeout(ok, 1400), done = () => { clearTimeout(end); ok(); }, see = (_: number, m: { mediaTime: number }) => { at.push(m.mediaTime); if (at.length > 14) done(); else v.requestVideoFrameCallback(see); }; v.requestVideoFrameCallback(see); v.onended = v.onerror = done; v.src = url; v.play().catch(done); });
  v.pause(); v.removeAttribute('src'); v.load(); return fromTimes(at);
}
/** The rate behind the times of a few pictures, some of which may be missing. */
export function fromTimes(at: number[]): number {
  const gaps = at.slice(1).map((t, i) => t - at[i]).filter((d) => d > 0.004); if (gaps.length < 2) return 30; const least = Math.min(...gaps), near = gaps.filter((d) => d < least * 1.4), f = near.length / near.reduce((a, b) => a + b, 0);
  const whole = KNOWN.find((n) => Math.abs(f - n) < n * 0.02); if (whole) { const slow = (Math.round(whole) * 1000) / 1001; return [24, 30, 60].includes(whole) && Math.abs(f - slow) < whole * 1e-4 && Math.abs(f - whole) > whole * 5e-4 ? slow : whole; } return Math.min(60, Math.max(1, Math.round(f * 100) / 100));
}

/** Opens a file for a small tool. Films no browser plays are written again first; `tell` hears how far that is and can call it off. Nothing comes back then. */
export async function load(file: File, tell: (part: number) => boolean, more: () => void): Promise<Loaded | null> {
  const read = async (f: File) => { let a: Asset | undefined; const late: Partial<Asset> = {}; a = await loadAsset(f, (p) => { Object.assign(a ?? late, p); more(); }); return Object.assign(a, late); };
  if (await isOld(file)) { const made = await renewed(file, tell); if (!made) return null; const asset = await read(made); return { asset, made, fps: await rateOf(asset.url) }; }
  const [f] = await opened(file); if (!f) return null; const asset = await read(f); if (asset.kind !== 'video') { const m = asset.moving, gaps = m?.ends.map((e, i) => e - (m.ends[i - 1] ?? 0)) ?? []; return { asset, fps: gaps.length ? Math.min(50, Math.max(10, Math.round(1 / Math.min(...gaps)))) : 30 }; }
  return { asset, fps: await rateOf(asset.url) };
}

/** Every slide of a presentation as a picture, 1080 high or as close to it as its shape allows. Slides that are left out of the show stay out. */
export async function loadSlides(file: File, tell: (part: number) => boolean): Promise<Loaded | null> {
  const [{ readDoc }, { printable }, { rasterPage }] = await Promise.all([import('../../../studio/io/files'), import('../../../studio/boards'), import('../../../studio/render')]), { doc } = await readDoc(file), all = printable(doc), shown = all.filter((p) => !p.skip), pages = shown.length ? shown : all, slides: Asset[] = [];
  const free = () => slides.forEach((a) => URL.revokeObjectURL(a.url));
  try {
    for (const [i, p] of pages.entries()) {
      if (!tell(i / pages.length)) { free(); return null; } const c = await rasterPage(p, doc.fields, Math.min(1080 / Math.min(p.w, p.h), 3840 / Math.max(p.w, p.h))), b = await new Promise<Blob | null>((ok) => c.toBlob(ok, 'image/png')); c.width = c.height = 0; if (!b) throw new Error('A slide is too large');
      slides.push(await loadAsset(new File([b], `${i + 1}.png`, { type: 'image/png' }), () => {})); await new Promise((ok) => setTimeout(ok));
    }
  } catch (e) { free(); throw e; }
  if (!slides.length) throw new Error('There are no slides in it'); return { asset: slides[0], slides, fps: 30 };
}
