import { decodeImageToCanvas, fitted } from '../../../utils/imageCodecs';
import { RAWS, readRaw } from '../../media/raw';
import { Grader, touched } from '../../video/grader';
import type { ColourNode } from '../../video/nodes';
import type { Seen } from './recipes';

/** The longest side the graphics card is asked for, as in the studio. */
export const MOST = 8192;
let own: Grader | undefined;
/** Whether this browser can run the studio's effects at all. */
export const able = () => (own ??= new Grader()).ok;

const pixels = new WeakSet<HTMLCanvasElement>();
/** Runs the studio's graph over a picture and gives back a canvas of its own. */
export function develop(src: HTMLCanvasElement, nodes: ColourNode[], time = 0): HTMLCanvasElement {
  const k = Math.min(1, MOST / Math.max(src.width, src.height)), from = k < 1 ? fitted(src, Math.round(src.width * k), Math.round(src.height * k)) : src, out = document.createElement('canvas'); out.width = from.width; out.height = from.height;
  if (!pixels.has(from)) { pixels.add(from); touched(from); } const made = (own ??= new Grader()).run(from, from.width, from.height, nodes, time); if (!made) throw new Error('graphics'); out.getContext('2d')!.drawImage(made, 0, 0); return out;
}
/** Any photo as a canvas, those straight from a camera's sensor too. */
export async function photoOf(file: File): Promise<HTMLCanvasElement> { return decodeImageToCanvas(RAWS.test(file.name) ? (await readRaw(file)).file : file); }
export const smaller = (c: HTMLCanvasElement, side: number) => { const k = side / Math.max(c.width, c.height); return k >= 1 ? c : fitted(c, Math.max(1, Math.round(c.width * k)), Math.max(1, Math.round(c.height * k))); };
export function seenOf(c: HTMLCanvasElement): Seen { const s = smaller(c, 160), { data } = s.getContext('2d')!.getImageData(0, 0, s.width, s.height); return { px: data, w: s.width, h: s.height }; }
/** The colour around a point, given in shares of the picture. */
export function colourAt(c: HTMLCanvasElement, x: number, y: number): [number, number, number] {
  const r = Math.max(1, Math.round(Math.max(c.width, c.height) / 300)), l = Math.max(0, Math.min(c.width - 1, Math.floor(x * c.width) - r)), t = Math.max(0, Math.min(c.height - 1, Math.floor(y * c.height) - r)), { data } = c.getContext('2d')!.getImageData(l, t, Math.min(c.width - l, r * 2 + 1), Math.min(c.height - t, r * 2 + 1)), s = [0, 0, 0]; let n = 0;
  for (let i = 0; i < data.length; i += 4) if (data[i + 3] > 8) { s[0] += data[i]; s[1] += data[i + 1]; s[2] += data[i + 2]; n++; } return s.map((v) => v / Math.max(1, n)) as [number, number, number];
}
/** Puts a colour or another picture behind what is left of this one. */
export function behind(c: HTMLCanvasElement, back: string | HTMLCanvasElement): HTMLCanvasElement {
  const o = document.createElement('canvas'); o.width = c.width; o.height = c.height; const g = o.getContext('2d')!; if (typeof back === 'string') { g.fillStyle = back; g.fillRect(0, 0, o.width, o.height); } else { const k = Math.max(o.width / back.width, o.height / back.height), w = back.width * k, h = back.height * k; g.drawImage(back, (o.width - w) / 2, (o.height - h) / 2, w, h); } g.drawImage(c, 0, 0); return o;
}
