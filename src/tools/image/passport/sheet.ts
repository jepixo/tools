/** Photos on paper, in millimetres. */
export type Size = [w: number, h: number];
export const PHOTOS = { '35x45': [35, 45], '2x2': [50.8, 50.8], stamp: [20, 25], '33x48': [33, 48], '50x70': [50, 70] } satisfies Record<string, Size>;
export type PhotoSize = keyof typeof PHOTOS | 'own';
/** Paper lying on its side; which way round it is used depends on what fits. */
export const PAPERS = { '4x6': [152.4, 101.6], '5x7': [177.8, 127], a4: [297, 210], letter: [279.4, 215.9] } satisfies Record<string, Size>;
export type Paper = keyof typeof PAPERS;
export const DPI = 300;
export const dots = (mm: number) => Math.round((mm / 25.4) * DPI);
export interface Sheet { paper: Size; photo: Size; across: number; down: number; gap: number; /** The corner of each photo. */ at: [x: number, y: number][] }

/** As many photos of exactly this size as fit. They stand apart for easy cutting, unless side by side far more of them fit: six of 2×2 inch cover a 4×6 print without a gap. */
export function layout(photo: Size, paper: Paper): Sheet | null {
  const [w, h] = photo; if (!(w >= 5 && h >= 5)) return null;
  const ways = ([PAPERS[paper], [...PAPERS[paper]].reverse()] as Size[]).flatMap((p) => [[4, 2], [3, 1.5], [0, 0]].map(([edge, gap]) => {
    const fit = (room: number, one: number) => Math.max(0, Math.floor((room - edge * 2 + gap + 0.01) / (one + gap))), across = fit(p[0], w), down = fit(p[1], h); return { p, gap, across, down, n: across * down };
  }));
  const most = Math.max(...ways.map((x) => x.n)); if (!most) return null;
  const best = ways.filter((x) => x.gap && x.n >= most * 0.8).sort((a, b) => b.n - a.n)[0] ?? ways.find((x) => x.n === most)!;
  const { p, gap, across, down } = best, left = (p[0] - across * w - (across - 1) * gap) / 2, top = (p[1] - down * h - (down - 1) * gap) / 2;
  return { paper: p, photo, across, down, gap, at: Array.from({ length: across * down }, (_, i) => [left + (i % across) * (w + gap), top + Math.floor(i / across) * (h + gap)]) };
}

/** Which part of the picture is on the photo: how far in, and where its middle is, from 0 to 1. */
export interface View { zoom: number; x: number; y: number }
/** That part in the picture's own dots, always of the photo's shape and never past an edge. */
export function part(pic: { width: number; height: number }, photo: Size, v: View) {
  const shape = photo[0] / photo[1], wide = pic.width / pic.height > shape, w = (wide ? pic.height * shape : pic.width) / v.zoom, h = w / shape, at = (mid: number, all: number, own: number) => Math.min(all - own, Math.max(0, mid * all - own / 2));
  return { x: at(v.x, pic.width, w), y: at(v.y, pic.height, h), w, h };
}

/** Writes into a JPEG how many dots go into an inch, so that a print at its own size comes out right. */
export function withDpi(jpeg: Uint8Array, dpi = DPI): Uint8Array {
  const own = new Uint8Array([0xff, 0xe0, 0, 16, 0x4a, 0x46, 0x49, 0x46, 0, 1, 1, 1, dpi >> 8, dpi & 255, dpi >> 8, dpi & 255, 0, 0]), had = jpeg[2] === 0xff && jpeg[3] === 0xe0 ? 4 + ((jpeg[4] << 8) | jpeg[5]) : 2, out = new Uint8Array(2 + own.length + jpeg.length - had);
  out.set(jpeg.subarray(0, 2)); out.set(own, 2); out.set(jpeg.subarray(had), 2 + own.length); return out;
}
