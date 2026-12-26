import type { Block, Cell, Doc, Node, TableNode, TextNode } from '../model';
import { asBlock, para, ruled } from '../written';
import { nearest, notes, weight } from './kit';
import { dataPicture, documentOf, tableOf, Words, type Look } from './writing';

/** Reads web pages, and whatever else was turned into their tags first. Nothing in them runs and nothing is fetched. */
const BLOCKS = new Set('ADDRESS ARTICLE ASIDE BLOCKQUOTE BODY CENTER DD DETAILS DIV DL DT FIELDSET FIGCAPTION FIGURE FOOTER FORM H1 H2 H3 H4 H5 H6 HEADER HR LI MAIN NAV OL P PRE SECTION SUMMARY TABLE UL'.split(' ')), SKIP = new Set('SCRIPT STYLE HEAD TITLE TEMPLATE NOSCRIPT META LINK IFRAME OBJECT EMBED SELECT BUTTON TEXTAREA AUDIO VIDEO CANVAS'.split(' '));
let pen: CanvasRenderingContext2D | null = null;
export function colour(v: string | null | undefined): string | undefined { if (!v || /^(inherit|initial|transparent|currentcolor|auto|none|unset|var\()/i.test(v.trim())) return undefined; pen ??= document.createElement('canvas').getContext('2d'); if (!pen) return undefined; pen.fillStyle = '#010203'; pen.fillStyle = v.trim(); const c = String(pen.fillStyle); if (c === '#010203') return undefined; const m = /^rgba?\((\d+), (\d+), (\d+), ([\d.]+)\)/.exec(c); return m ? (+m[4] === 0 ? undefined : `#${[m[1], m[2], m[3]].map((x) => (+x).toString(16).padStart(2, '0')).join('')}`) : c; }
/** A length in points. */
const pts = (v: string | null | undefined, em = 11): number | undefined => { const m = /^\s*(-?[\d.]+)\s*(px|pt|em|rem|%|cm|mm|in)?/i.exec(v ?? ''); if (!m || !Number.isFinite(+m[1])) return undefined; const n = +m[1]; switch ((m[2] ?? 'px').toLowerCase()) { case 'pt': return n; case 'em': case 'rem': return n * em; case '%': return (n / 100) * em; case 'cm': return n * 28.3465; case 'mm': return n * 2.83465; case 'in': return n * 72; default: return n * 0.75; } };
interface Ctx { look: Look; size: number; pre?: boolean; list?: { num: boolean; deep: number; mark?: string }; item?: { first: boolean; start?: number; done?: boolean }; quote: number; align?: TextNode['align']; is?: Block['is']; fill?: string }
const SIGNS = ['•', '◦', '▪'], NUMS: Record<string, string> = { a: 'a.', A: 'A.', i: 'i.', I: 'I.' };

export async function blocksOf(root: Element): Promise<Node[]> {
  const out: Node[] = []; let words = new Words(), space = false;
  const put = (t: string, c: Ctx) => { if (c.pre) { words.add(t, c.look); return; } let s = t.replace(/[ \t\r\n\f]+/g, ' '); if (s.startsWith(' ') && (space || !words.text || words.text.endsWith('\n'))) s = s.slice(1); if (!s) return; space = s.endsWith(' '); words.add(s, c.look); };
  const flush = (c: Ctx) => {
    const w = c.pre ? words : words.trim(); words = new Words(); space = false; if (!w.text.trim()) return; if (c.pre) { w.text = w.text.replace(/\n+$/, ''); w.marks = w.marks.filter((m) => m.a < w.text.length); }
    const is = c.pre ? 'code' : c.is ?? (c.list ? 'list' : c.quote ? 'quote' : 'p'), t: Partial<TextNode> = { ...w.own, ...(c.align && { align: c.align }), ...(c.fill && { fill: c.fill }) }, b: Partial<Block> = {}; if (c.size !== 11 && is !== 'code' && !/^h/.test(is)) t.size = c.size;
    if (c.list) { b.in = 18 * c.list.deep; b.deep = c.list.deep; if (c.item) { Object.assign(t, c.list.num ? { list: 'number', mark: c.list.mark } : { list: 'bullet', mark: c.item.done === undefined ? SIGNS[c.list.deep % 3] : c.item.done ? '☑' : '☐' }); if (c.item.done !== undefined) b.done = c.item.done; if (c.item.first && c.list.num) b.start = c.item.start ?? 1; } else b.in += 16; c.item = undefined; }
    if (c.quote) { b.in = (b.in ?? 0) + 18 * c.quote; b.bar = '#c9d1d8'; } out.push(para(is, w.text, t, b));
  };
  const look = (e: Element, c: Ctx): Ctx => {
    const n = e.tagName, l: Look = { ...c.look }, s = (e as HTMLElement).style, o: Ctx = { ...c, look: l }; if (/^(B|STRONG|TH|DT)$/.test(n)) l.weight = 700; if (/^(I|EM|CITE|DFN|VAR)$/.test(n)) l.italic = true; if (/^(U|INS)$/.test(n)) l.underline = true; if (/^(S|DEL|STRIKE)$/.test(n)) l.strike = true; if (n === 'SUP') { l.up = 0.35; l.k = 0.68; } if (n === 'SUB') { l.up = -0.15; l.k = 0.68; } if (n === 'MARK') l.back = '#fff3a3'; if (n === 'SMALL') l.k = 0.85;
    if (/^(CODE|KBD|SAMP|TT)$/.test(n) && !c.pre) { l.font = 'Courier'; l.back = '#eef1f4'; } if (n === 'A') { const h = e.getAttribute('href') ?? ''; if (/^(https?:|mailto:|tel:|#)/i.test(h)) { l.link = h; l.fill = '#1a5fd0'; l.underline = true; } } if (n === 'FONT') { l.fill = colour(e.getAttribute('color')) ?? l.fill; if (e.getAttribute('face')) l.font = nearest(e.getAttribute('face')!.split(',')[0].trim()); }
    if (s) { const f = colour(s.color); if (f) l.fill = f; const g = colour(s.backgroundColor); if (g && !BLOCKS.has(n) && !/^T[DHR]$/.test(n)) l.back = g; if (s.fontWeight) { const w = s.fontWeight === 'bold' ? 700 : s.fontWeight === 'normal' ? 400 : +s.fontWeight; if (w) l.weight = weight(w); } if (s.fontStyle) l.italic = /italic|oblique/.test(s.fontStyle); if (/underline/.test(s.textDecoration)) l.underline = true; if (/line-through/.test(s.textDecoration)) l.strike = true; if (s.fontFamily) l.font = nearest(s.fontFamily.split(',')[0].replace(/["']/g, '').trim()); const z = pts(s.fontSize, c.size); if (z) { if (BLOCKS.has(n)) o.size = z; else if (Math.abs(z / o.size - 1) > 0.02) l.k = z / o.size; } }
    const al = (s?.textAlign || e.getAttribute('align') || (n === 'CENTER' ? 'center' : '')).toLowerCase(); if (/^(left|center|right|justify)$/.test(al)) o.align = al as TextNode['align']; return o;
  };
  const table = async (e: Element, c: Ctx) => {
    const rows: Cell[][] = [], joins: NonNullable<TableNode['joins']> = [], held = new Set<string>(), trs = [...e.querySelectorAll('tr')].filter((r) => r.closest('table') === e); let head = false;
    for (const [r, tr] of trs.entries()) { rows[r] ??= []; let k = 0; const tds = [...tr.children].filter((x) => /^T[DH]$/.test(x.tagName)); if (!r && tds.length && tds.every((x) => x.tagName === 'TH')) head = true;
      for (const td of tds) { while (held.has(`${r},${k}`)) k++; const cs = Math.max(1, Math.min(200, +(td.getAttribute('colspan') ?? 1) || 1)), rs = Math.max(1, Math.min(trs.length - r, +(td.getAttribute('rowspan') ?? 1) || 1)), inner = await blocksOf2(td, { ...look(td, c), align: undefined, look: {}, list: undefined, quote: 0 }), w = new Words(); inner.forEach((n, i) => { if (n.type !== 'text') { if (n.type === 'image') notes.add('Pictures inside tables were left out.'); return; } if (i) w.add('\n'); const o = new Words(); o.text = (n.list === 'bullet' ? `${n.mark} ` : n.list === 'number' ? `${n.first ?? 1}. ` : '') + n.text; const d = o.text.length - n.text.length; o.marks = (n.marks ?? []).map((m) => ({ ...m, a: m.a + d, b: m.b + d })); w.join(o); });
        const st = (td as HTMLElement).style, own = look(td, { look: {}, size: 11, quote: 0 }), bg = colour(st?.backgroundColor) ?? colour(td.getAttribute('bgcolor')), cell: Cell = { t: w.text, ...(w.marks.length && { marks: w.marks }), ...(own.align && { align: own.align }), ...(td.tagName === 'TH' && r && { bold: true }), ...(bg && { fill: bg }), ...(own.look.fill && { color: own.look.fill }) };
        rows[r][k] = cell; if (cs > 1 || rs > 1) { joins.push([r, k, rs, cs]); for (let a = 0; a < rs; a++) for (let b = 0; b < cs; b++) if (a || b) { held.add(`${r + a},${k + b}`); (rows[r + a] ??= [])[k + b] = { t: '' }; } } k += cs; } }
    if (rows.length) out.push(tableOf(rows.map((r) => Array.from(r, (x) => x ?? { t: '' })), { head }, joins));
  };
  const walk = async (e: Element, c: Ctx): Promise<void> => {
    for (const k of [...e.childNodes]) {
      if (k.nodeType === 3) { put(k.nodeValue ?? '', c); continue; } if (k.nodeType !== 1) continue; const x = k as Element, n = x.tagName.toUpperCase(); if (SKIP.has(n) || (x as HTMLElement).hidden || (x as HTMLElement).style?.display === 'none') continue; const o = look(x, c);
      if (n === 'BR') { words.add('\n'); space = false; continue; } if (n === 'INPUT') { if (x.getAttribute('type') === 'checkbox' && c.item) c.item.done = x.hasAttribute('checked'); continue; }
      if (n === 'IMG') { const src = x.getAttribute('src') ?? '', alt = x.getAttribute('alt') ?? '', q = await dataPicture(src, alt, pts(x.getAttribute('width') ?? (x as HTMLElement).style?.width), pts(x.getAttribute('height') ?? (x as HTMLElement).style?.height)); if (q) { flush(c); out.push(asBlock(q, 'image', { ...(c.align === 'center' && { align: 'center' }), ...(c.align === 'right' && { align: 'right' }) })); } else { if (alt || src) put(alt || src.split('/').pop() || '', { ...c, look: { ...c.look, ...(/^https?:/i.test(src) && { link: src, fill: '#1a5fd0', underline: true }) } }); notes.add('Pictures that lie outside this file are not fetched. Their names stand in their places.'); } continue; }
      if (!BLOCKS.has(n)) { await walk(x, o); if (o.item !== c.item) c.item = o.item; continue; }
      flush(c); if (n === 'HR') { out.push(ruled()); continue; } if (n === 'TABLE') { await table(x, o); continue; }
      if (/^H\d$/.test(n)) o.is = n.toLowerCase() as Block['is']; if (n === 'BLOCKQUOTE') o.quote++; if (n === 'PRE') { o.pre = true; o.look = {}; } if (n === 'FIGCAPTION') { o.look = { ...o.look, italic: true }; } if (n === 'DD') o.list = o.list ?? { num: false, deep: 0 };
      if (n === 'UL' || n === 'OL') { const list = { num: n === 'OL', deep: c.list ? c.list.deep + 1 : 0, mark: NUMS[x.getAttribute('type') ?? ''] }; let first = true; for (const li of x.children) { if (li.tagName === 'UL' || li.tagName === 'OL') { const w = document.createElement('div'); w.append(li.cloneNode(true)); await walk(w, { ...o, list }); continue; } if (li.tagName !== 'LI') continue; const v = li.getAttribute('value') ?? (first ? x.getAttribute('start') : null), q: Ctx = { ...look(li, o), list, item: { first: first || !!v, start: v ? +v : undefined } }; await walk(li, q); flush(q); first = false; } if (!c.list && out.length) { const l = out[out.length - 1]; if (l.block) l.block = { ...l.block, after: 8 }; } continue; }
      await walk(x, o); flush(o); if (o.item === undefined) c.item = undefined;
    }
  };
  async function blocksOf2(e: Element, c: Ctx) { const keep = out.length, w = words, s = space; words = new Words(); space = false; await walk(e, c); flush(c); words = w; space = s; return out.splice(keep); }
  const c: Ctx = { look: {}, size: 11, quote: 0 }; await walk(root, c); flush(c); return out;
}
export const htmlBlocks = (html: string) => blocksOf(new DOMParser().parseFromString(html, 'text/html').body);
export async function readHtml(name: string, html: string): Promise<Doc> { return documentOf(name, await htmlBlocks(html)); }
/** Plain words: a paragraph for every line. */
export const readTxt = (name: string, t: string): Doc => documentOf(name, t.replace(/\r\n?/g, '\n').replace(/\n+$/, '').split('\n').map((l) => para('p', l, {}, { after: 0 })));
