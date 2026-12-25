import { cssFont } from './fonts';
import type { TextNode, TextStyle } from './model';
const probe = document.createElement('canvas').getContext('2d')!;
export interface Line { text: string; x: number; y: number; w: number; words?: { text: string; x: number }[] }
type Spaced = CanvasRenderingContext2D & { letterSpacing: string; wordSpacing: string };
export function setType(c: CanvasRenderingContext2D, s: TextStyle) { c.font = cssFont(s); (c as Spaced).letterSpacing = `${s.letter}px`; (c as Spaced).wordSpacing = `${s.word}px`; c.textBaseline = 'alphabetic'; }
export const ASCENT = 0.8;
/** Break text to a width and place each baseline. The canvas and the PDF writer both draw these lines, so they cannot drift apart. */
export function flow(text: string, s: TextStyle, width: number | null, list: TextNode['list'] = 'none'): { lines: Line[]; w: number; h: number } {
  setType(probe, s); const wid = (t: string) => { const m = probe.measureText(t).width; return s.letter ? m - s.letter : m; };
  const lh = s.size * s.line, lines: Line[] = []; let y = (lh - s.size) / 2 + s.size * (ASCENT + 0.1), max = 0, no = 0;
  for (const para of text.split('\n')) {
    const mark = list === 'none' || !para ? '' : list === 'bullet' ? '•  ' : `${++no}.  `; const pad = mark ? wid('00.  ') : 0; const room = width === null ? Infinity : Math.max(s.size * 0.5, width - pad);
    const rows: string[] = []; let row = '';
    for (const w of para.split(/(?<=\s)/)) {
      if (row && wid((row + w).trimEnd()) > room) { rows.push(row.trimEnd()); row = ''; }
      row += w;
      while (wid(row.trimEnd()) > room && row.length > 1) { let k = row.length - 1; while (k > 1 && wid(row.slice(0, k)) > room) k--; rows.push(row.slice(0, k)); row = row.slice(k); }
    }
    rows.push(row.trimEnd());
    rows.forEach((t, i) => {
      const w = wid(t), W = width === null ? w : width - pad; let x = pad;
      if (s.align === 'center') x += (W - w) / 2; else if (s.align === 'right') x += W - w;
      const words = s.align === 'justify' && i < rows.length - 1 && t.includes(' ') ? (() => { const ws = t.split(/ +/), gap = (W - ws.reduce((a, q) => a + wid(q), 0)) / (ws.length - 1); let at = pad; return ws.map((q) => { const r = { text: q, x: at }; at += wid(q) + gap; return r; }); })() : undefined;
      if (mark && i === 0) lines.push({ text: mark.trim(), x: Math.max(0, x - pad), y, w: 0 });
      lines.push({ text: t, x, y, w: words ? W : w, words }); max = Math.max(max, w + pad); y += lh;
    });
  }
  return { lines, w: max, h: y - ((lh - s.size) / 2 + s.size * (ASCENT + 0.1)) };
}
/** Resolved text size back into the layer's box (auto-height, and auto-width until it is first resized). */
export function fit(n: TextNode, shown: string): TextNode { if (n.along) return n; const f = flow(shown, n, n.auto ? null : n.w, n.list); const w = n.auto ? Math.max(4, f.w + 1) : n.w, h = Math.max(n.size * n.line, f.h); if (Math.abs(w - n.w) < 0.05 && (n.valign !== 'top' ? h <= n.h : Math.abs(h - n.h) < 0.05)) return n; const dx = n.auto && n.align !== 'left' ? (n.w - w) * (n.align === 'center' ? 0.5 : 1) : 0; return { ...n, w, x: n.x + dx, h: n.valign === 'top' ? h : Math.max(h, n.h) }; }
