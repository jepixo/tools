import { decodeImageToCanvas } from '../../utils/imageCodecs';
import { addCanvas } from '../assets';
import { make, type Cell, type Doc, type Mark, type Node, type Page, type TableNode, type TextNode } from '../model';
import { fit } from '../text';
import { asBlock, para, relay, tableFit } from '../written';
import { docOf, notes } from './kit';

/** What every reader of written documents shares: words with their looks, and the canvas they become. */
export type Look = Omit<Mark, 'a' | 'b'>;
const same = (a: Look, b: Look) => (['font', 'weight', 'italic', 'underline', 'strike', 'fill', 'back', 'link', 'k', 'up'] as const).every((k) => a[k] === b[k]);
const bare = (l: Look) => Object.values(l).every((v) => v === undefined);
export class Words {
  text = ''; marks: Mark[] = [];
  add(t: string, l: Look = {}) { if (!t) return this; const a = this.text.length, b = a + t.length, p = this.marks[this.marks.length - 1]; this.text += t; if (bare(l)) return this; if (p && p.b === a && same(p, l)) p.b = b; else this.marks.push({ ...l, a, b }); return this; }
  join(o: Words) { const at = this.text.length; this.text += o.text; this.marks.push(...o.marks.map((m) => ({ ...m, a: m.a + at, b: m.b + at }))); return this; }
  /** Without spaces at its ends. */
  trim() { const s = this.text.length - this.text.trimStart().length, e = this.text.trimEnd().length; if (!s && e === this.text.length) return this; const o = new Words(); if (e > s) { o.text = this.text.slice(s, e); o.marks = this.marks.filter((m) => m.b > s && m.a < e).map((m) => ({ ...m, a: Math.max(0, m.a - s), b: Math.min(e, m.b) - s })); } return o; }
  /** What all of its words have in common becomes the look of the paragraph itself. */
  get own(): Partial<TextNode> {
    let marks = this.marks.map((m) => Object.fromEntries(Object.entries(m).filter(([, v]) => v !== undefined)) as unknown as Mark); const t: Record<string, unknown> = {}; let at = 0; const all = marks.length > 0 && marks.every((m) => { const y = !this.text.slice(at, m.a).trim(); at = m.b; return y; }) && !this.text.slice(at).trim(), link = marks.some((m) => m.link);
    if (all) for (const k of ['font', 'weight', 'italic', 'underline', 'strike', 'fill'] as const) { if ((link && k === 'underline') || !marks.every((m) => m[k] !== undefined || (k === 'fill' && m.link))) continue; const much = new Map<unknown, number>(); for (const m of marks) if (!(k === 'fill' && m.link)) much.set(m[k], (much.get(m[k]) ?? 0) + m.b - m.a); const v = [...much].sort((a, b) => b[1] - a[1])[0]?.[0]; if (v === undefined) continue; t[k] = v; marks = marks.map((m) => { if (m[k] !== v) return m; const { [k]: _, ...o } = m; return o as Mark; }); }
    marks = marks.filter((m) => Object.keys(m).length > 2); return { ...t, ...(marks.length && { marks }) };
  }
}

/** A table whose columns get room by how much is written in them. */
export function tableOf(rows: Cell[][], p: Partial<TableNode> = {}, joins: TableNode['joins'] = []): TableNode {
  const n = Math.max(1, ...rows.map((r) => r.length)), cells = rows.map((r) => Array.from({ length: n }, (_, i) => r[i] ?? { t: '' })), t = make.table(0, 0, 451, Math.max(1, cells.length), n), need = Array.from({ length: n }, (_, c) => Math.min(60, Math.max(5, ...cells.map((r) => Math.max(...r[c].t.split('\n').map((l) => l.length)))))), all = need.reduce((a, b) => a + b, 0);
  return asBlock({ ...t, size: 10, line: 1.4, pad: 6, stroke: '#c9d1d8', strokeW: 0.75, headFill: '#eef1f4', headColor: '#1f2933', name: 'Table', cols: need.map((v) => (v / all) * 451), rows: cells.length ? cells.map(() => 0) : t.rows, cells: cells.length ? cells : t.cells, joins: joins.length ? joins : undefined, ...p }, 'table');
}

const KIND: Record<string, string> = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', bmp: 'image/bmp', webp: 'image/webp', svg: 'image/svg+xml', tif: 'image/tiff', tiff: 'image/tiff', avif: 'image/avif' };
/** A picture that came inside a file. `w` and `h` are in points; without them it is shown at 96 dots to the inch. */
export async function pictureOf(bytes: BlobPart, name: string, w?: number, h?: number): Promise<Node | null> {
  try { const ext = name.split('.').pop()?.toLowerCase() ?? '', c = await decodeImageToCanvas(new File([bytes], name, { type: KIND[ext] ?? '' })), a = addCanvas(c, name), W = w ?? (h ? (h * c.width) / c.height : c.width * 0.75); return make.image({ x: 0, y: 0, w: W, h: h ?? (W * c.height) / c.width }, a.id, { name: name.replace(/\.[^.]+$/, '') || 'Picture' }); } catch { notes.add('Some pictures are in a form that cannot be shown, so they were left out.'); return null; }
}
export async function dataPicture(src: string, name: string, w?: number, h?: number) { const m = /^data:image\/([a-z+.-]+)(;[^,]*)?,(.*)$/is.exec(src); if (!m) return null; const kind = m[1].replace('+xml', '').replace('x-icon', 'ico'); try { const bytes = /base64/i.test(m[2] ?? '') ? Uint8Array.from(atob(m[3].replace(/\s/g, '')), (c) => c.charCodeAt(0)) : new TextEncoder().encode(decodeURIComponent(m[3])); return await pictureOf(bytes, `${name.replace(/[\\/:.]+/g, ' ').trim() || 'Picture'}.${kind}`, w, h); } catch { return null; } }

/** A canvas of written pages out of blocks in their order. */
export function documentOf(name: string, blocks: Node[], p: Partial<Page> = {}): Doc {
  const list = blocks.length ? blocks : [para('p', '')], page = make.page(p.w ?? 595.28, p.h ?? 841.89, 'Page 1', { margin: 72, ...p, nodes: [...(p.nodes ?? []), ...list] });
  return relay(docOf(name, [{ name: name.replace(/\.[^.]+$/, ''), kind: 'text', flow: 'column', pages: [page] }]), null);
}
/** Blocks one under another, as they stand above or below the text of every page. */
export function standing(blocks: Node[], p: { w: number; h: number; left: number; right: number }, top: boolean, off: number, key: string): { nodes: Node[]; high: number } {
  const l: Node[] = [], room = p.w - p.left - p.right; let y = 0, gap = 0;
  for (let n of blocks) { const b = n.block!, x = p.left + (b.in ?? 0), wide = Math.max(24, room - (b.in ?? 0) - (b.right ?? 0)); y += l.length ? gap + b.before : b.before; if (n.type === 'text') n = fit({ ...n, x, w: wide, auto: false }, n.text.replace(/\{\{=PAGES?\(\)\}\}/g, '1')); else if (n.type === 'table') n = tableFit(n, wide, []); else if (b.is === 'rule') n = { ...n, w: wide } as Node; const at = n.type === 'text' || b.is === 'rule' ? x : x + (b.align === 'center' ? (wide - n.w) / 2 : b.align === 'right' ? wide - n.w : 0); l.push({ ...n, x: at, y, block: undefined } as Node); y += n.h; gap = b.after; }
  if (l.every((n) => n.type === 'text' && !n.text.trim())) return { nodes: [], high: 0 }; const y0 = top ? off : p.h - off - y;
  return { nodes: l.map((n, i) => ({ ...n, y: n.y + y0, name: n.type === 'text' ? (top ? 'Header' : 'Footer') : n.name, every: `${key}#${i}` }) as Node), high: y + off };
}
/** Pages already made for their sections, with the text laid down them. */
export function written(name: string, pages: Page[]): Doc {
  const doc = relay(docOf(name, [{ name: name.replace(/\.[^.]+$/, ''), kind: 'text', flow: 'column', pages }]), null), full2 = doc.pages.filter((p) => p.nodes.some((n) => n.block)); return full2.length === doc.pages.length || !full2.length ? doc : { ...doc, pages: full2.map((p, i) => (/^Page \d+$/.test(p.name) ? { ...p, name: `Page ${i + 1}` } : p)) };
}
export const textBlock = (n: Node): n is TextNode & Node => n.type === 'text';
