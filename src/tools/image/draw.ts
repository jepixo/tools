/** Drawing on whole pictures: a new size, a turn, a watermark, white paper. */
import { place, type Goal } from './size';
export const sheet = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const g2 = (c: HTMLCanvasElement) => { const g = c.getContext('2d', { willReadFrequently: false }); if (!g) throw new Error('too big'); g.imageSmoothingQuality = 'high'; return g; };

/** Halves a picture until it is less than twice what is wanted, so that fine lines do not turn into dots. */
function near(src: HTMLCanvasElement, w: number, h: number): HTMLCanvasElement {
  let at = src; while (at.width > w * 2 && at.height > h * 2 && at.width > 2 && at.height > 2) { const c = sheet(Math.ceil(at.width / 2), Math.ceil(at.height / 2)); g2(c).drawImage(at, 0, 0, c.width, c.height); at = c; } return at;
}
/** The picture in its new size. */
export function sized(src: HTMLCanvasElement, goal: Goal, ground?: string): HTMLCanvasElement {
  const p = place(src, goal); if (p.w === src.width && p.h === src.height && p.bw === p.w && p.bh === p.h) return src;
  const c = sheet(p.w, p.h), g = g2(c), from = near(src, p.bw, p.bh); if (ground && (p.bw < p.w - 0.5 || p.bh < p.h - 0.5)) { g.fillStyle = ground; g.fillRect(0, 0, p.w, p.h); } g.drawImage(from, p.x, p.y, p.bw, p.bh); return c;
}
export const scaled = (src: HTMLCanvasElement, k: number) => (k >= 1 ? src : sized(src, { unit: 'px', w: Math.max(1, Math.round(src.width * k)), h: Math.max(1, Math.round(src.height * k)), dpi: 0, shape: 'stretch' }));
export interface Turn { deg: number; flipH: boolean; flipV: boolean; gray: boolean }
export function turned(src: HTMLCanvasElement, t: Turn): HTMLCanvasElement {
  if (!t.deg && !t.flipH && !t.flipV && !t.gray) return src;
  const side = t.deg % 180 !== 0, c = sheet(side ? src.height : src.width, side ? src.width : src.height), g = g2(c); g.translate(c.width / 2, c.height / 2); if (t.deg) g.rotate((t.deg * Math.PI) / 180); g.scale(t.flipH ? -1 : 1, t.flipV ? -1 : 1); if (t.gray) g.filter = 'grayscale(100%)'; g.drawImage(src, -src.width / 2, -src.height / 2); return c;
}

/** Nine places, from the top left to the bottom right, or all over. */
export type Spot = 'tl' | 't' | 'tr' | 'l' | 'c' | 'r' | 'bl' | 'b' | 'br' | 'all';
export interface Mark { text: string; logo: HTMLCanvasElement | null; spot: Spot; /** How wide a logo is, or how tall the letters are, out of 100. */ size: number; colour: string; /** Out of 100. */ strength: number; turn: number }
const dark = (hex: string) => { const n = parseInt(hex.slice(1, 7), 16); return ((n >> 16) * 299 + ((n >> 8) & 255) * 587 + (n & 255) * 114) / 1000 < 128; };
/** Puts words or a logo on the picture, which is changed. */
export function mark(c: HTMLCanvasElement, m: Mark) {
  const words = m.text.trim(); if (!m.logo && !words) return; const g = g2(c), side = Math.min(c.width, c.height), room = Math.max(1, c.width * 0.94);
  let stamp: HTMLCanvasElement;
  if (m.logo) { const w = Math.max(1, (c.width * m.size) / 100), k = Math.min(w / m.logo.width, (c.height * 0.94) / m.logo.height); stamp = sheet(Math.max(1, Math.round(m.logo.width * k)), Math.max(1, Math.round(m.logo.height * k))); const s = g2(stamp); s.drawImage(near(m.logo, stamp.width, stamp.height), 0, 0, stamp.width, stamp.height); }
  else {
    const lines = words.split('\n'), probe = g2(sheet(1, 1)), font = (px: number) => `600 ${px}px Mitr, "Noto Sans Devanagari", "Noto Sans Tamil", "Noto Sans Malayalam", system-ui, sans-serif`; let px = Math.max(4, side * (m.size / 100)); probe.font = font(px);
    const wide = Math.max(...lines.map((l) => probe.measureText(l).width)), cap = m.spot === 'all' ? room * 0.6 : room; if (wide > cap) px = Math.max(1, (px * cap) / wide); probe.font = font(px); const w = Math.max(...lines.map((l) => probe.measureText(l).width)), pad = px * 0.15, step = px * 1.25;
    stamp = sheet(Math.max(1, Math.ceil(w + pad * 2)), Math.max(1, Math.ceil(step * lines.length + pad * 2))); const s = g2(stamp); s.font = font(px); s.textBaseline = 'middle'; s.textAlign = 'center'; s.lineJoin = 'round'; s.lineWidth = Math.max(1, px * 0.06); s.strokeStyle = dark(m.colour) ? '#ffffff88' : '#00000088'; s.fillStyle = m.colour; lines.forEach((l, i) => { const y = pad + step * (i + 0.5); s.strokeText(l, stamp.width / 2, y); s.fillText(l, stamp.width / 2, y); });
  }
  g.save(); g.globalAlpha = m.strength / 100; const a = (m.turn * Math.PI) / 180, bw = Math.abs(stamp.width * Math.cos(a)) + Math.abs(stamp.height * Math.sin(a)), bh = Math.abs(stamp.width * Math.sin(a)) + Math.abs(stamp.height * Math.cos(a)), at = (x: number, y: number) => { g.save(); g.translate(x, y); g.rotate(a); g.drawImage(stamp, -stamp.width / 2, -stamp.height / 2); g.restore(); };
  if (m.spot === 'all') {
    // In slanted rows, each row half a step further on.
    g.translate(c.width / 2, c.height / 2); g.rotate(a); const reach = Math.hypot(c.width, c.height) / 2, dx = Math.max(stamp.width * 1.35, side * 0.08), dy = Math.max(stamp.height * 2.2, side * 0.08); for (let y = 0, row = 0; y <= reach + stamp.height; y += dy, row++) for (const s of row ? [1, -1] : [1]) for (let x = -Math.ceil(reach / dx) * dx - (row % 2 ? dx / 2 : 0); x <= reach + stamp.width; x += dx) g.drawImage(stamp, x - stamp.width / 2, y * s - stamp.height / 2);
  } else {
    const edge = side * 0.03, x = /l$/.test(m.spot) ? edge + bw / 2 : /r$/.test(m.spot) ? c.width - edge - bw / 2 : c.width / 2, y = /^t/.test(m.spot) ? edge + bh / 2 : /^b/.test(m.spot) ? c.height - edge - bh / 2 : c.height / 2; at(x, y);
  }
  g.restore();
}

/** Turns photographed paper white and what is written on it dark, whatever shadow lies across it. `ink` from 0 to 1 says how strongly. */
export function whitened(src: HTMLCanvasElement, ink = 0.6): HTMLCanvasElement {
  // The paper itself, seen from so far away that the writing is gone: the brightest of what lies near each spot.
  const k = 48 / Math.max(src.width, src.height), w = Math.max(2, Math.round(src.width * Math.min(1, k * 3))), h = Math.max(2, Math.round(src.height * Math.min(1, k * 3))), tiny = sheet(w, h), t = g2(tiny); t.fillStyle = '#fff'; t.fillRect(0, 0, w, h); t.drawImage(near(src, w, h), 0, 0, w, h);
  const img = t.getImageData(0, 0, w, h); let d = img.data; for (let pass = 0; pass < 5; pass++) { const o = new Uint8ClampedArray(d); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) for (let c = 0; c < 3; c++) { let m = 0; for (let j = Math.max(0, y - 1); j <= Math.min(h - 1, y + 1); j++) for (let i = Math.max(0, x - 1); i <= Math.min(w - 1, x + 1); i++) m = Math.max(m, d[(j * w + i) * 4 + c]); o[(y * w + x) * 4 + c] = m; } d = o; }
  img.data.set(d); t.putImageData(img, 0, 0);
  const paper = sheet(src.width, src.height), p = g2(paper); p.filter = `blur(${Math.max(1, src.width / w)}px)`; p.drawImage(tiny, 0, 0, src.width, src.height); p.filter = 'none';
  const out = sheet(src.width, src.height), g = out.getContext('2d', { willReadFrequently: true })!; g.fillStyle = '#fff'; g.fillRect(0, 0, out.width, out.height); g.drawImage(src, 0, 0); const px = g.getImageData(0, 0, out.width, out.height), a = px.data, b = p.getImageData(0, 0, out.width, out.height).data, lo = 0.15 + ink * 0.45, hi = 0.94 - ink * 0.08;
  for (let i = 0; i < a.length; i += 4) for (let c = 0; c < 3; c++) { const v = a[i + c] / Math.max(24, b[i + c]); a[i + c] = 255 * Math.min(1, Math.max(0, (v - lo) / (hi - lo))); }
  g.putImageData(px, 0, 0); return out;
}
