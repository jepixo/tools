import { decodeImageToCanvas } from '../../utils/imageCodecs';
import { addCanvas } from '../assets';
import { make, type Cell, type Doc, type Mark, type Node, type Page, type TableNode, type TextNode } from '../model';
import { asBlock, para, relay } from '../written';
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
  get own() { return this.marks.length ? { marks: this.marks } : {}; }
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
export const textBlock = (n: Node): n is TextNode & Node => n.type === 'text';
