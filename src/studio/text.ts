import { cssFont } from './fonts';
import type { Mark, Par, TabStop, TextNode, TextStyle } from './model';
const probe = document.createElement('canvas').getContext('2d')!;
export interface Line { text: string; x: number; y: number; w: number; words?: Piece[]; /** The paragraph it belongs to. */ par?: number }
/** A stretch of a line. One with a look of its own carries it. */
export interface Piece { text: string; x: number; w?: number; s?: TextStyle & { fill?: string; back?: string; link?: string; up: number } }
type Spaced = CanvasRenderingContext2D & { letterSpacing: string; wordSpacing: string };
export function setType(c: CanvasRenderingContext2D, s: TextStyle) { c.font = cssFont(s); (c as Spaced).letterSpacing = `${s.letter}px`; (c as Spaced).wordSpacing = `${s.word}px`; c.textBaseline = 'alphabetic'; }
export const ASCENT = 0.8;
const roman = (n: number) => { let o = ''; for (const [v, t] of [[1000, 'm'], [900, 'cm'], [500, 'd'], [400, 'cd'], [100, 'c'], [90, 'xc'], [50, 'l'], [40, 'xl'], [10, 'x'], [9, 'ix'], [5, 'v'], [4, 'iv'], [1, 'i']] as [number, string][]) while (n >= v) { o += t; n -= v; } return o; };
const alpha = (n: number) => { let o = ''; while (n > 0) { n--; o = String.fromCharCode(97 + (n % 26)) + o; n = Math.floor(n / 26); } return o; };
/** The number of an item, written like the pattern: “1.”, “a)”, “(i)”, “2.1.”. */
export const counted = (pattern: string, no: number) => { const i = Math.max(...['1', 'a', 'A', 'i', 'I'].map((k) => pattern.lastIndexOf(k))); if (i < 0) return pattern; const k = pattern[i], t = k === '1' || no < 1 ? String(no) : k === 'a' ? alpha(no) : k === 'A' ? alpha(no).toUpperCase() : k === 'i' ? roman(no) : roman(no).toUpperCase(); return pattern.slice(0, i) + t + pattern.slice(i + 1); };
const signOf = (list: TextNode['list'], own: Partial<TextNode>, no: number) => (list === 'bullet' ? `${own.mark ?? '•'}  ` : `${counted(own.mark ?? '1.', no)}  `);
/** Break text to a width and place each baseline. The canvas and the PDF writer both draw these lines, so they cannot drift apart. */
export function flow(text: string, s: TextStyle, width: number | null, list: TextNode['list'] = 'none'): { lines: Line[]; w: number; h: number } {
  const own = s as Partial<TextNode>, dent = own.indent ?? 0; if (own.marks?.length || text.includes('\t')) return rich(text, s, width, list, (own.text === undefined || own.text === text ? own.marks : shiftMarks(own.marks, own.text, text)) ?? [], own);
  setType(probe, s); const wid = (t: string) => { const m = probe.measureText(t).width; return s.letter ? m - s.letter : m; };
  const lh = s.size * s.line, lines: Line[] = []; let y = (lh - s.size) / 2 + s.size * (ASCENT + 0.1), max = 0, nth = -1, no = (own.first ?? 1) - 1;
  for (const para of text.split('\n')) {
    nth++; const mark = list === 'none' || !para ? '' : signOf(list, own, ++no); const pad = mark ? Math.max(wid('00.  '), wid(mark)) : 0, wide = width === null ? Infinity : width - pad, inset = (i: number) => (i ? Math.max(0, -dent) : Math.max(0, dent)), roomAt = (i: number) => Math.max(s.size * 0.5, wide - inset(i)); let room = roomAt(0);
    const rows: string[] = []; let row = '';
    for (const w of para.split(/(?<=\s)/)) {
      if (row && wid((row + w).trimEnd()) > room) { rows.push(row.trimEnd()); row = ''; room = roomAt(rows.length); }
      row += w;
      while (wid(row.trimEnd()) > room && row.length > 1) { let k = row.length - 1; while (k > 1 && wid(row.slice(0, k)) > room) k--; rows.push(row.slice(0, k)); row = row.slice(k); room = roomAt(rows.length); }
    }
    rows.push(row.trimEnd());
    rows.forEach((t, i) => {
      const w = wid(t), W = width === null ? w : width - pad - inset(i), left = pad + inset(i); let x = left;
      if (s.align === 'center') x += (W - w) / 2; else if (s.align === 'right') x += W - w;
      const words = s.align === 'justify' && (i < rows.length - 1 || own.more) && t.includes(' ') ? (() => { const ws = t.split(/ +/), gap = (W - ws.reduce((a, q) => a + wid(q), 0)) / (ws.length - 1); let at = left; return ws.map((q) => { const r = { text: q, x: at }; at += wid(q) + gap; return r; }); })() : undefined;
      if (mark && i === 0) lines.push({ text: mark.trim(), x: Math.max(0, x - pad), y, w: 0, par: nth });
      lines.push({ text: t, x, y, w: words ? W : w, words, par: nth }); max = Math.max(max, w + left); y += lh;
    });
  }
  return { lines, w: max, h: y - ((lh - s.size) / 2 + s.size * (ASCENT + 0.1)) };
}
/** The address of the words at a place in the layer, in its own space. */
export function linkAt(n: TextNode, shown: string, x: number, y: number): string | undefined { if (n.along || !n.marks?.some((m) => m.link)) return undefined; const f = flow(shown, n, n.w, n.list), top = n.valign === 'middle' ? (n.h - f.h) / 2 : n.valign === 'bottom' ? n.h - f.h : 0; for (const l of f.lines) for (const [i, p] of (l.words ?? []).entries()) { const s = p.s; if (!s?.link) continue; const b = l.y + top - s.size * s.up, end = p.x + (p.w ?? ((l.words![i + 1]?.x ?? l.x + l.w) - p.x)); if (x >= p.x && x <= end && y >= b - s.size && y <= b + s.size * 0.35) return s.link; } return undefined; }
/** How far the words of a list stand in from their sign. */
/** What lies behind the words of a paragraph: a colour, and a line along its side. In the space of its layer. */
export const behind = (n: TextNode) => { const b = n.block; return b?.bg || b?.bar ? [...(b.bg ? [{ x: -8, y: -5, w: n.w + 16, h: n.h + 10, fill: b.bg }] : []), ...(b.bar ? [{ x: -12, y: 0, w: 3, h: n.h, fill: b.bar }] : [])] : []; };
export function padOf(n: TextNode): number { if (n.list === 'none') return 0; setType(probe, n); return Math.max(probe.measureText('00.  ').width, probe.measureText(signOf(n.list, n, n.first ?? 1)).width); }
/** Resolved text size back into the layer's box (auto-height, and auto-width until it is first resized). */
export function fit(n: TextNode, shown: string): TextNode { if (n.along) return n; const f = flow(shown, n, n.auto ? null : n.w, n.list); const w = n.auto ? Math.max(4, f.w + 1) : n.w, h = Math.max(n.size * n.line, f.h); if (Math.abs(w - n.w) < 0.05 && (n.valign !== 'top' ? h <= n.h : Math.abs(h - n.h) < 0.05)) return n; const dx = n.auto && n.align !== 'left' ? (n.w - w) * (n.align === 'center' ? 0.5 : 1) : 0; return { ...n, w, x: n.x + dx, h: n.valign === 'top' ? h : Math.max(h, n.h) }; }

/** Text whose stretches look different. Every line is as high as the largest of them asks for. */
function rich(text: string, s: TextStyle, width: number | null, list: TextNode['list'], marks: Mark[], own: Partial<TextNode>): { lines: Line[]; w: number; h: number } {
  type Bit = { text: string; s: TextStyle; mark?: Mark; w: number; lead?: { text: string; x: number; w: number }; tab?: boolean }; const lines: Line[] = []; let at = 0, y = 0, max = 0, nth = -1; const nos: number[] = [];
  const look = (m?: Mark): TextStyle => (m ? { ...s, font: m.font ?? s.font, size: s.size * (m.k ?? 1), weight: m.weight ?? s.weight, italic: m.italic ?? s.italic, underline: m.underline ?? s.underline, strike: m.strike ?? s.strike } : s), looks = new Map(marks.map((m) => [m, look(m)]));
  let last: TextStyle | null = null; const wid = (t: string, k: TextStyle) => { if (last !== k) { setType(probe, k); last = k; } return probe.measureText(t).width; };
  for (const para of text.split('\n')) {
    const from = at, end = at + para.length; at = end + 1; nth++; const pm = marks.find((m) => m.par && m.a <= end && m.b > from), par = pm?.par, kind = par?.list ?? list, deep = par?.deep ?? 0, al = par?.align ?? s.align, high = par?.line ?? s.line; if (par && nth) y += par.before ?? 0;
    if (kind !== 'none' && para) { nos.length = Math.min(nos.length, deep + 1); if (par && kind !== 'number') nos.length = Math.min(nos.length, deep); else nos[deep] = nos[deep] === undefined || (par?.first !== undefined && marks.find((m) => m.par === par) === pm && pm!.a >= from) ? par?.first ?? own.first ?? 1 : nos[deep] + 1; } else if (par && para) nos.length = Math.min(nos.length, deep);
    const mark = kind === 'none' || !para ? '' : signOf(kind, par?.mark ? { mark: par.mark } : own, nos[deep] ?? 1), dent = par?.hang !== undefined || par?.in !== undefined ? (mark ? 0 : -(par.hang ?? 0)) : own.indent ?? 0, sign = mark ? Math.max(wid('00.  ', s), wid(mark, s)) : 0, pad = par?.in !== undefined ? (mark ? Math.max(par.in, par.in - (par.hang ?? 0) + wid(mark.trim(), s)) : par.in - Math.max(0, par.hang ?? 0)) : sign + deep * s.size * 1.5, wide = width === null ? Infinity : width - pad, inset = (i: number) => (i ? Math.max(0, -dent) : Math.max(0, dent)), roomAt = (i: number) => Math.max(s.size * 0.5, wide - inset(i)); let room = roomAt(0);
    // A tab goes to the next stop to the right. Without one there is a stop every 36 points.
    const stopAt = (x: number, i: number): TabStop => { const from = pad + inset(i), at = from + x; return own.tabs?.find((t) => t.x > at + 0.5) ?? (i === 0 && dent < 0 && at < pad - dent - 0.5 ? { x: pad - dent } : { x: (Math.floor((at + 0.5) / 36) + 1) * 36 }); };
    const next = () => { rows.push(row); row = []; used = 0; room = roomAt(rows.length); };
    const cuts = [...new Set([from, end, ...marks.flatMap((m) => [m.a, m.b]).filter((c) => c > from && c < end)])].sort((a, b) => a - b), bits: Bit[] = [];
    for (let i = 0; i < cuts.length - 1; i++) { const m = marks.find((q) => q.a <= cuts[i] && q.b >= cuts[i + 1]), k = m ? looks.get(m)! : s; for (const t of text.slice(cuts[i], cuts[i + 1]).split(/(?<=\s)/)) bits.push({ text: t, s: k, mark: m, w: wid(t, k) }); }
    const rows: Bit[][] = []; let row: Bit[] = [], used = 0; const bare = (b: Bit) => wid(b.text.trimEnd(), b.s);
    for (let i = 0; i < bits.length; ) {
      // A word may run over several bits: it breaks only where there is a space.
      let j = i + 1, w = bits[i].w; while (j < bits.length && !/\s$/.test(bits[j - 1].text)) w += bits[j++].w; const word = bits.slice(i, j), tail = word[word.length - 1], real = w - tail.w + bare(tail); i = j;
      if (row.length && used + real > room) next();
      if (real <= room) { row.push(...word); used += w; if (tail.text.endsWith('\t')) { const st = stopAt(used - tail.w + bare(tail), rows.length); if (!st.to) used = Math.max(used, st.x - pad - inset(rows.length)); } continue; }
      for (const b of word) { let t = b.text; while (t) { let k = t.length; while (k > 1 && used + wid(t.slice(0, k).trimEnd(), b.s) > room) k--; if (k < t.length && k === 1 && row.length) { next(); continue; } const q = t.slice(0, k), qw = wid(q, b.s); row.push({ ...b, text: q, w: qw }); used += qw; t = t.slice(k); if (t) next(); } }
    }
    rows.push(row);
    rows.forEach((r, i) => {
      const said = r.map((b) => b.text).join('').trimEnd(), blank = !para && marks.find((m) => m.a <= from && m.b > from), big = r.length ? Math.max(...r.map((b) => b.s.size)) : blank ? looks.get(blank)!.size : s.size, lh = big * high; if (r.length) { const b = r[r.length - 1], t = b.text.trimEnd(); r = [...r.slice(0, -1), { ...b, text: t, w: wid(t, b.s) }]; }
      const left = pad + inset(i), tabbed = r.some((b) => b.text.includes('\t'));
      if (tabbed) { let at = 0; r = r.map((b, k) => { if (!b.text.endsWith('\t')) { at += b.w; return b; } const words = b.text.trimEnd(), real = words ? wid(words, b.s) : 0, st = stopAt(at + real, i); let tail = 0; for (let q = k + 1; q < r.length; q++) { const e = r[q].text.endsWith('\t'); tail += e ? bare(r[q]) : r[q].w; if (e) break; } const to = st.x - left - (st.to === 'right' ? tail : st.to === 'center' ? tail / 2 : 0), end = Math.max(at + real + s.size * 0.2, st.to && width !== null ? Math.min(to, width - left - tail) : to), gap = end - at - real, dot = st.lead ? wid(st.lead, b.s) : 0, n = dot ? Math.floor((gap - s.size * 0.5) / dot) : 0; at = end; return { ...b, text: words, w: real + gap, lead: n > 0 ? { text: st.lead!.repeat(n), x: real + gap - n * dot - s.size * 0.2, w: n * dot } : undefined, tab: true }; }); }
      const w = r.reduce((a, b) => a + b.w, 0), W = width === null ? w : width - left, gaps = tabbed ? 0 : r.slice(0, -1).filter((b) => /\s$/.test(b.text)).length, wide = al === 'justify' && (i < rows.length - 1 || own.more) && gaps ? (W - w) / gaps : 0, base = y + (lh - big) / 2 + big * (ASCENT + 0.1); let x = left + (tabbed ? 0 : al === 'center' ? (W - w) / 2 : al === 'right' ? W - w : 0); const x0 = x, words: Piece[] = [];
      let after = false; for (const b of r) { const p = words[words.length - 1], up = (b.mark?.up ?? 0) * s.size; if (p && !wide && !b.lead && !after && (p.s as unknown as { m?: Mark }).m === b.mark && p.s!.size === b.s.size) { p.text += b.text; p.w! += b.w; } else words.push({ text: b.text, x, w: b.w, s: { ...b.s, fill: b.mark?.fill, back: b.mark?.back, link: b.mark?.link, up, ...{ m: b.mark } } }); if (b.tab) { const q = words[words.length - 1]; q.w! -= b.w - (b.text ? wid(b.text, b.s) : 0); } if (b.lead) words.push({ text: b.lead.text, x: x + b.lead.x, w: b.lead.w, s: words[words.length - 1].s }); after = !!b.tab; x += b.w + (/\s$/.test(b.text) ? wide : 0); }
      if (mark && i === 0) { const f = r[0], sx = Math.max(0, x0 - (par?.in !== undefined ? par.hang ?? 0 : sign)), look = par && { ...s, ...(mark.trim() === '•' && { font: 'Arimo' }), size: (f?.s.size ?? s.size) * (par.k ?? 1), italic: false, underline: false, strike: false, letter: 0, weight: f && kind === 'number' ? f.s.weight : s.weight, fill: par.ink ?? f?.mark?.fill, up: 0 }; lines.push({ text: mark.trim(), x: sx, y: base, w: 0, par: nth, ...(look && { words: [{ text: mark.trim(), x: sx, w: wid(mark.trim(), look), s: look }] }) }); }
      lines.push({ par: nth, text: tabbed ? said : r.map((b) => b.text).join(''), x: x0, y: base, w: wide ? W : w, words: words.filter((q) => q.text) }); max = Math.max(max, w + left); y += lh;
    });
    if (par?.after && at <= text.length) y += par.after;
  }
  return { lines, w: max, h: y };
}
const KEYS = ['font', 'weight', 'italic', 'underline', 'strike', 'fill', 'back', 'link', 'k', 'up', 'par'] as const;
const bareMark = (m: Partial<Mark>) => { const o: Partial<Mark> = {}; KEYS.forEach((k) => { if (m[k] !== undefined) (o as Record<string, unknown>)[k] = m[k]; }); return o; };
/** Marks that lie apart and in order, neighbours that look the same joined. */
export function tidyMarks(marks: Mark[], len = Infinity): Mark[] | undefined {
  const cut = [...new Set(marks.flatMap((m) => [m.a, m.b]).map((c) => Math.min(len, Math.max(0, c))))].sort((a, b) => a - b), out: Mark[] = [];
  for (let i = 0; i < cut.length - 1; i++) { const p = Object.assign({}, ...marks.filter((m) => m.a <= cut[i] && m.b >= cut[i + 1]).map(({ a: _a, b: _b, ...r }) => r)) as Partial<Mark>, o = bareMark(p); if (!Object.keys(o).length) continue; const q = out[out.length - 1]; if (q && q.b === cut[i] && KEYS.every((k) => q[k] === o[k])) q.b = cut[i + 1]; else out.push({ a: cut[i], b: cut[i + 1], ...o }); }
  return out.length ? out : undefined;
}
/** Gives a stretch another look. Undefined takes a trait away again. */
export const markOn = (marks: Mark[] | undefined, a: number, b: number, p: Partial<Mark>): Mark[] | undefined => tidyMarks([...(marks ?? []), { ...p, a, b } as Mark]);
/** What a whole stretch has in common. */
export const markAt = (marks: Mark[] | undefined, a: number, b: number): Partial<Mark> => bareMark(marks?.find((m) => m.a <= a && m.b >= Math.max(b, a + 1)) ?? marks?.find((m) => a === b && m.a < a && m.b === a) ?? {});
/** The paragraphs a stretch touches, as they are set, and the change of how they are set. */
export const parsAt = (n: Pick<TextNode, 'text' | 'marks'>, a: number, b: number) => { const out: { a: number; b: number; par?: Par }[] = []; let at = 0; for (const p of n.text.split('\n')) { const end = at + p.length; if (at <= b && end >= a) out.push({ a: at, b: Math.min(n.text.length, end + 1), par: n.marks?.find((m) => m.par && m.a <= end && m.b > at)?.par }); at = end + 1; } return out; };
export const parOn = (n: TextNode, a: number, b: number, f: (p: Par, i: number) => Par): Mark[] | undefined => parsAt(n, a, b).reduce<Mark[] | undefined>((m, p, i) => { const q = f(p.par ?? {}, i); return markOn(m, p.a, p.b, { par: Object.keys(q).length ? q : undefined }); }, n.marks);
/** Keeps marks on their words after the text around them changed. */
export function shiftMarks(marks: Mark[] | undefined, was: string, now: string): Mark[] | undefined {
  if (!marks?.length || was === now) return marks; const m = Math.min(was.length, now.length); let p = 0, q = 0; while (p < m && was[p] === now[p]) p++; while (q < m - p && was[was.length - 1 - q] === now[now.length - 1 - q]) q++; const end = was.length - q, by = now.length - was.length;
  const to = (c: number, tail: boolean) => (c > end || (c === end && (tail || c > p)) ? c + by : c <= p ? c : p); return tidyMarks(marks.map((k) => ({ ...k, a: k.a === end && end === p ? k.a + (k.a === 0 ? 0 : by) : to(k.a, false), b: to(k.b, true) })).filter((k) => k.b > k.a), now.length);
}
