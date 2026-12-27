/** How big a picture gets, and where the old one goes in it. No pictures here, only numbers. */
export type Unit = 'px' | 'percent' | 'cm' | 'inch';
/** What to do when both sides are given and the picture has another shape. */
export type Shape = 'cut' | 'fill' | 'inside' | 'stretch';
export interface Goal { unit: Unit; /** 0 or less leaves a side to the other one. */ w: number; h: number; dpi: number; shape: Shape }
export interface Box { w: number; h: number; x: number; y: number; bw: number; bh: number }
type Sized = { width: number; height: number };

export const READY = { square: [1080, 1080], portrait: [1080, 1350], story: [1080, 1920], thumb: [1280, 720], hd: [1920, 1080] } satisfies Record<string, [number, number]>;
export type Ready = keyof typeof READY;

/** The new size, and where the whole old picture lies on it (partly outside when it is cut). */
export function place(src: Sized, g: Goal): Box {
  const per = g.unit === 'percent' ? 0 : g.unit === 'px' ? 1 : g.unit === 'cm' ? g.dpi / 2.54 : g.dpi, dot = (n: number) => Math.max(1, Math.round(n)), big = (n: number) => Number.isFinite(n) && n > 0;
  const plain = (w: number, h: number): Box => ({ w: dot(w), h: dot(h), x: 0, y: 0, bw: dot(w), bh: dot(h) });
  let w = big(g.w) ? (per ? g.w * per : (src.width * g.w) / 100) : 0, h = big(g.h) ? (per ? g.h * per : (src.height * g.h) / 100) : 0;
  if (!w && !h) return plain(src.width, src.height);
  if (!w) return plain((src.width * h) / src.height, h);
  if (!h) return plain(w, (src.height * w) / src.width);
  if (g.shape === 'stretch') return plain(w, h);
  if (g.shape === 'inside') { const k = Math.min(w / src.width, h / src.height); return plain(src.width * k, src.height * k); }
  w = dot(w); h = dot(h); const k = g.shape === 'cut' ? Math.max(w / src.width, h / src.height) : Math.min(w / src.width, h / src.height), bw = src.width * k, bh = src.height * k;
  return { w, h, bw, bh, x: (w - bw) / 2, y: (h - bh) / 2 };
}
/** Both sides are given and the picture has another shape, so something has to give. */
export const clashes = (src: Sized, g: Goal) => { if (!(g.w > 0 && g.h > 0)) return false; const a = place(src, { ...g, shape: 'inside' }), b = place(src, { ...g, shape: 'stretch' }); return Math.abs(a.w - b.w) > 1 || Math.abs(a.h - b.h) > 1; };

/**
 * The best file of at most `most` bytes. The quality goes down first, and only when it would start to look bad does the picture get smaller.
 * `make` writes the picture at a scale from 0 to 1 and a quality from 1 to 100; without `lossy` only the scale counts.
 */
export async function fitBytes<T extends { size: number }>(make: (scale: number, quality: number) => Promise<T>, most: number, o: { lossy: boolean; scale: boolean; from?: number }): Promise<{ made: T; fits: boolean; scale: number }> {
  const best = o.from ?? 92; let scale = 1, least: T | null = null, at = 1;
  const keep = (m: T) => { if (!least || m.size < least.size) { least = m; at = scale; } return m; };
  for (let round = 0; round < 9; round++) {
    // At the worst quality that still looks right, or as low as it goes when the size may not change.
    const floor = o.lossy ? (o.scale ? 50 : 5) : best, low = keep(await make(scale, floor));
    if (low.size <= most) {
      let made = low, lo = floor + 1, hi = best;
      while (o.lossy && lo <= hi) { const mid = (lo + hi) >> 1, m = await make(scale, mid); if (m.size <= most) { made = m; lo = mid + 1; } else hi = mid - 1; }
      return { made, fits: true, scale };
    }
    if (!o.scale || scale < 0.01) break;
    scale *= Math.min(0.9, Math.max(0.15, Math.sqrt(most / low.size) * 0.98));
  }
  return { made: least!, fits: false, scale: at };
}

/** A JPEG made up to a lowest size with an empty comment, for forms that refuse a file for being too small. */
export function padded(jpeg: Uint8Array, least: number): Uint8Array {
  let miss = least - jpeg.length; if (miss <= 0 || jpeg[0] !== 0xff || jpeg[1] !== 0xd8) return jpeg;
  const parts: Uint8Array[] = []; while (miss > 0) { const n = Math.min(65_537, Math.max(4, miss)), c = new Uint8Array(n); c.set([0xff, 0xfe, (n - 2) >> 8, (n - 2) & 255]); parts.push(c); miss -= n; }
  const out = new Uint8Array(jpeg.length + parts.reduce((n, p) => n + p.length, 0)); out.set(jpeg.subarray(0, 2)); let at = 2; for (const p of parts) { out.set(p, at); at += p.length; } out.set(jpeg.subarray(2), at); return out;
}
