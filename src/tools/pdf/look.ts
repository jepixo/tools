import pixelmatch from 'pixelmatch';
import { diffArrays } from 'diff';

export interface Pair { a?: number; b?: number }
/** Which page of the old file goes with which of the new one. Pages with the same words find each other, so one that was put in does not make all after it look changed. */
export function pairs(a: string[], b: string[]): Pair[] {
  const out: Pair[] = []; let i = 0, j = 0, dels: number[] = [], adds: number[] = [];
  const settle = () => { for (let k = 0; k < Math.max(dels.length, adds.length); k++) out.push({ a: dels[k], b: adds[k] }); dels = []; adds = []; };
  const key = (s: string) => s.replace(/\s+/g, ' ').trim();
  for (const p of diffArrays(a.map(key), b.map(key))) { const n = p.value.length; if (p.removed) for (let k = 0; k < n; k++) dels.push(i++); else if (p.added) for (let k = 0; k < n; k++) adds.push(j++); else { settle(); for (let k = 0; k < n; k++) out.push({ a: i++, b: j++ }); } }
  settle(); return out;
}

/** How much of two pictures differs, and the new one with every change marked. Both lie on a sheet big enough for either, so another size counts as a change. */
export function marked(a: HTMLCanvasElement, b: HTMLCanvasElement): { changed: number; pic?: HTMLCanvasElement } {
  const w = Math.max(a.width, b.width), h = Math.max(a.height, b.height), on = (c: HTMLCanvasElement) => { const s = document.createElement('canvas'), g = s.getContext('2d', { willReadFrequently: true })!; s.width = w; s.height = h; g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.drawImage(c, 0, 0); return { s, g, d: g.getImageData(0, 0, w, h) }; };
  const x = on(a), y = on(b), mask = new Uint8ClampedArray(w * h * 4), odd = a.width !== b.width || a.height !== b.height, changed = pixelmatch(x.d.data, y.d.data, mask, w, h, { threshold: 0.15, diffMask: true });
  if (!changed && !odd) return { changed: 0 };
  // Boxes read more easily than dots: the page is looked at in small squares, and squares that touch make one box.
  const S = 12, cols = Math.ceil(w / S), rows = Math.ceil(h / S), hit = new Uint8Array(cols * rows); for (let i = 3, p = 0; i < mask.length; i += 4, p++) if (mask[i]) hit[Math.floor(Math.floor(p / w) / S) * cols + Math.floor((p % w) / S)] = 1;
  const g = y.g; g.lineWidth = 3; g.strokeStyle = '#e03131'; g.fillStyle = 'rgba(224,49,49,.14)';
  for (let q = 0; q < hit.length; q++) { if (hit[q] !== 1) continue; let l = cols, t = rows, r = 0, b2 = 0; const todo = [q]; hit[q] = 2; while (todo.length) { const n = todo.pop()!, cx = n % cols, cy = Math.floor(n / cols); l = Math.min(l, cx); r = Math.max(r, cx); t = Math.min(t, cy); b2 = Math.max(b2, cy); for (let dy = -1; dy <= 1; dy++) for (let dx = -2; dx <= 2; dx++) { const nx = cx + dx, ny = cy + dy, m = ny * cols + nx; if (nx >= 0 && ny >= 0 && nx < cols && ny < rows && hit[m] === 1) { hit[m] = 2; todo.push(m); } } } g.fillRect(l * S - 3, t * S - 3, (r - l + 1) * S + 6, (b2 - t + 1) * S + 6); g.strokeRect(l * S - 3, t * S - 3, (r - l + 1) * S + 6, (b2 - t + 1) * S + 6); }
  return { changed: Math.max(changed, odd ? 1 : 0), pic: y.s };
}
