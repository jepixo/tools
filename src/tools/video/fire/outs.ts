import type { Card, Tex } from './grid';

/** The finished picture of a simulation, as the nodes take it. */
export interface Out { canvas: HTMLCanvasElement; stamp: string; /** The picture, where the nodes are put together in the same graphics context. The canvas is empty then, and only stands for it. */ tex?: Tex; /** The same with points that can be read. */ flat?: HTMLCanvasElement; /** Only a quick picture, as while a film plays. */ rough?: boolean; /** Drawn for an export. A picture of the preview will not do for one, because less may have been worked out for it. */ whole?: boolean }
/** Where the graphics context of somebody else is, who can take a texture instead of a canvas. Going from one context to another costs more than drawing the fire: about two copies of every picture, and waiting for both. */
export interface Host { canvas: HTMLCanvasElement; g: WebGL2RenderingContext; hand: (c: HTMLCanvasElement, t: WebGLTexture, read: () => HTMLCanvasElement) => void }
/** Makes room for a picture. From here on, what the card draws onto the canvas goes there. */
export const room = (canvas: HTMLCanvasElement, card: Card, hosted: boolean, o: Out, w: number, h: number) => {
  if (hosted) { if (o.tex?.w !== w || o.tex.h !== h) { card.free(o.tex); o.tex = card.tex(w, h, 'rgba8'); } } else if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  card.onto(o.tex); if (o.canvas.width !== w || o.canvas.height !== h) { o.canvas.width = w; o.canvas.height = h; }
};
/** Hands over what was drawn. */
export const give = (canvas: HTMLCanvasElement, card: Card, host: Host | undefined, o: Out) => { o.flat = undefined; if (host && o.tex) { host.hand(o.canvas, o.tex.t, () => read(card, o)); return; } const g = o.canvas.getContext('2d')!; g.globalCompositeOperation = 'copy'; g.drawImage(canvas, 0, 0); };
/** The points of a picture that only is on the graphics card. */
export const read = (card: Card, o: Out): HTMLCanvasElement => {
  if (!o.tex) return o.canvas; if (o.flat) return o.flat; const { w, h } = o.tex, d = card.bytes(o.tex), c = document.createElement('canvas'), out = new ImageData(w, h), to = out.data; c.width = w; c.height = h;
  for (let y = 0; y < h; y++) for (let x = 0, i = (h - 1 - y) * w * 4, k = y * w * 4; x < w; x++, i += 4, k += 4) { const a = d[i + 3]; if (!a) continue; const q = 255 / a; to[k] = d[i] * q; to[k + 1] = d[i + 1] * q; to[k + 2] = d[i + 2] * q; to[k + 3] = a; } c.getContext('2d')!.putImageData(out, 0, 0); o.flat = c; return c;
};
