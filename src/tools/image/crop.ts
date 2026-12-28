/** The frame of the crop tool, in the picture's own dots. */
export interface Cut { x: number; y: number; w: number; h: number }
type Sized = { width: number; height: number };
export const SHAPES = { free: 0, '1:1': 1, '4:5': 4 / 5, '3:4': 3 / 4, '2:3': 2 / 3, '9:16': 9 / 16, '5:4': 5 / 4, '4:3': 4 / 3, '3:2': 3 / 2, '16:9': 16 / 9, circle: 1 } as const;
export type CutShape = keyof typeof SHAPES;
const clamp = (v: number, lo: number, hi: number) => Math.min(Math.max(v, lo), Math.max(lo, hi));

/** Whole dots inside the picture, at least one each way. */
export function inside(c: Cut, pic: Sized): Cut { const w = clamp(Math.round(c.w) || 1, 1, pic.width), h = clamp(Math.round(c.h) || 1, 1, pic.height); return { w, h, x: clamp(Math.round(c.x) || 0, 0, pic.width - w), y: clamp(Math.round(c.y) || 0, 0, pic.height - h) }; }
/** The largest frame of a shape, a little smaller than the picture, around the middle of the old one. */
export function shaped(pic: Sized, ratio: number, from?: Cut): Cut {
  if (!ratio) return from ?? inside({ x: pic.width * 0.1, y: pic.height * 0.1, w: pic.width * 0.8, h: pic.height * 0.8 }, pic);
  let w = pic.width, h = w / ratio; if (h > pic.height) { h = pic.height; w = h * ratio; } const cx = from ? from.x + from.w / 2 : pic.width / 2, cy = from ? from.y + from.h / 2 : pic.height / 2; return inside({ w, h, x: cx - w / 2, y: cy - h / 2 }, pic);
}
/** Drags an edge or a corner. `side` holds the edges that move: n, e, s, w. */
export function pulled(from: Cut, side: string, dx: number, dy: number, pic: Sized, ratio: number): Cut {
  let { x, y } = from, r = from.x + from.w, b = from.y + from.h; if (side.includes('w')) x = clamp(x + dx, 0, r - 1); if (side.includes('e')) r = clamp(r + dx, x + 1, pic.width); if (side.includes('n')) y = clamp(y + dy, 0, b - 1); if (side.includes('s')) b = clamp(b + dy, y + 1, pic.height);
  if (!ratio) return inside({ x, y, w: r - x, h: b - y }, pic);
  // The shape stays: the longer pull decides, held by the corner or the middle of the edge across from it, and never past the picture.
  const flat = side === 'n' || side === 's', tall = side === 'e' || side === 'w', ax = side.includes('w') ? from.x + from.w : flat ? from.x + from.w / 2 : from.x, ay = side.includes('n') ? from.y + from.h : tall ? from.y + from.h / 2 : from.y;
  const roomW = side.includes('w') ? ax : flat ? 2 * Math.min(ax, pic.width - ax) : pic.width - ax, roomH = side.includes('n') ? ay : tall ? 2 * Math.min(ay, pic.height - ay) : pic.height - ay, want = flat ? (b - y) * ratio : tall ? r - x : Math.max(r - x, (b - y) * ratio), w = Math.max(1, Math.min(want, roomW, roomH * ratio)), h = w / ratio;
  return inside({ w, h, x: side.includes('w') ? ax - w : flat ? ax - w / 2 : ax, y: side.includes('n') ? ay - h : tall ? ay - h / 2 : ay }, pic);
}
