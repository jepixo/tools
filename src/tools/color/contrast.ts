import { ofOk, okOf, readColor, rgbOf, writeColor, type Paint, type V3 } from './spaces';
const lum = ([r, g, b]: V3) => { const l = (c: number) => { const v = Math.round(Math.min(1, Math.max(0, c)) * 255) / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * l(r) + 0.7152 * l(g) + 0.0722 * l(b); };
/** A see-through colour is seen on what lies behind it. */
const over = (p: Paint, back: V3): V3 => rgbOf(p.xyz).map((c, i) => Math.min(1, Math.max(0, c)) * p.alpha + back[i] * (1 - p.alpha)) as V3;
export function ratioOf(front: Paint, back: Paint): number { const b = over(back, [1, 1, 1]), l1 = lum(over(front, b)), l2 = lum(b); return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05); }
/** The closest colour of the same tone that reaches a contrast: lighter or darker, whichever has the shorter way. Null when neither gets there. */
export function nearest(front: Paint, back: Paint, want: number): string | null {
  const [l, a, b] = okOf(front.xyz), at = (x: number) => { const k = x <= 0 || x >= 1 ? 0 : 1; return writeColor({ xyz: ofOk([x, a * k, b * k]), alpha: 1 }).solid; }, good = (x: number) => ratioOf(readColor(at(x))!, back) >= want; let best: [number, string] | null = null;
  for (const end of [0, 1]) { if (!good(end)) continue; let bad = l, ok = end; for (let i = 0; i < 24; i++) { const m = (bad + ok) / 2; if (good(m)) ok = m; else bad = m; } if (!best || Math.abs(ok - l) < best[0]) best = [Math.abs(ok - l), at(ok)]; }
  return best && best[1].toUpperCase();
}
