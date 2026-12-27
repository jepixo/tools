import { tabsIn, type Doc, type Field, type Node, type Page } from './from';
import { boxOf, make, moveBy, uid, type Cell, type TableNode } from '../../../studio/model';
import { cellsOf, startsOf, usedOf } from '../../../studio/cells';
import { printable } from '../../../studio/boards';
import { docFile, readDoc } from '../../../studio/io/files';
import { NONE, sheetIn } from '../../../studio/sheet/make';
import { onPage } from '../../media/links';
import type { OutputFormat } from '../../../utils/imageCodecs';

export type To = 'pdf' | 'png' | 'jpeg' | 'webp' | 'svg' | 'docx' | 'html' | 'md' | 'rtf' | 'txt' | 'xlsx' | 'csv';
export const TO: Record<To, string> = { pdf: 'PDF', png: 'PNG', jpeg: 'JPG', webp: 'WebP', svg: 'SVG', docx: 'Word (.docx)', html: 'HTML', md: 'Markdown', rtf: 'RTF', txt: 'Text (.txt)', xlsx: 'Excel (.xlsx)', csv: 'CSV' };
export const PICTURES: To[] = ['png', 'jpeg', 'webp'];
export { readDoc };

/* ---------- typed text ---------- */
export async function typedDoc(kind: 'md' | 'html' | 'txt', name: string, text: string): Promise<Doc> { return (await readDoc(new File([text], `${name}.${kind}`))).doc; }

/* ---------- sheets on paper ---------- */
/** Every sheet cut into pages of paper, each as wide as the sheet needs. What the cells show is worked out before the cut, and rows that stay put come again on every page. */
export function ruled(d: Doc, sideways: boolean): Doc {
  const pages: Page[] = [], m = 28, ratio = sideways ? 595 / 842 : 842 / 595;
  for (const p of tabsIn(d)) {
    const n = sheetIn(p); if (!n) { pages.push(p); continue; }
    const u = usedOf(n), things = p.nodes.filter((x) => x !== n && !x.hidden), low = Math.max(0, ...things.map((x) => { const b = boxOf(x); return b.y + b.h; })), far = Math.max(0, ...things.map((x) => { const b = boxOf(x); return b.x + b.w; }));
    let rows = u.rows, cols = u.cols; const X = startsOf(n.cols), Y = startsOf(n.rows); while (rows < n.rows.length && Y[rows] < low) rows++; while (cols < n.cols.length && X[cols] < far) cols++; if (!rows || !cols) continue;
    const cut: TableNode = { ...n, rows: n.rows.slice(0, rows), cols: n.cols.slice(0, cols) }, cells: Cell[][] = Array.from({ length: rows }, () => Array<Cell>(cols).fill(NONE));
    for (const q of onPage(p.id, () => [...cellsOf(cut, d.fields as Field[])])) { const own = n.cells[q.r]?.[q.c] ?? NONE; if (cells[q.r]) cells[q.r][q.c] = { ...own, t: q.t, num: '@', align: q.s.align, bold: q.s.weight >= 600, italic: q.s.italic, underline: q.s.underline, strike: q.s.strike, size: q.s.size, color: q.s.color, fill: q.s.bg, marks: q.t === own.t ? own.marks : undefined }; }
    const w = Math.max(sideways ? 842 : 595, X[cols] + m * 2), h = w * ratio, room = h - m * 2, held = Math.min(n.hold?.r ?? 0, rows), top = Y[held] < room / 2 ? held : 0;
    for (let r = 0, no = 1; r < rows; no++) {
      const head = r && top ? Array.from({ length: top }, (_, i) => i) : [], over = head.length ? Y[top] : 0; let e = r + 1; while (e < rows && Y[e + 1] - Y[r] + over <= room) e++;
      const at = [...head, ...Array.from({ length: e - r }, (_, i) => r + i)], tall = at.map((i) => n.rows[i]), high = tall.reduce((a, b) => a + b, 0);
      const joins = (n.joins ?? []).flatMap((j) => { const from = at.findIndex((i) => i >= j[0] && i < j[0] + j[2]); if (from < 0 || j[1] >= cols) return []; let long = 0; while (from + long < at.length && at[from + long] < j[0] + j[2] && at[from + long] >= j[0]) long++; return [[from, j[1], long, Math.min(j[3], cols - j[1])]] as NonNullable<TableNode['joins']>; });
      const part: TableNode = { ...n, id: uid(), x: m, y: m, w: X[cols], h: high, cols: cut.cols, rows: tall, tall: undefined, cells: at.map((i) => cells[i]), joins, rules: undefined, band: undefined, sift: undefined, hold: undefined };
      const lies = things.filter((x) => { const y = Math.max(0, boxOf(x).y); return y >= Y[r] && y < Y[e] || (e === rows && y >= Y[e]); }).map((x) => moveBy(x, m, m + over - Y[r]));
      pages.push(make.page(w, h, `${p.name} ${no}`, { margin: 0, nodes: [{ ...make.group([part, ...lies] as Node[], p.name) }] })); r = e;
    }
  }
  if (!pages.length) throw new Error('empty'); return { ...d, boards: undefined, pages: pages.map((p) => ({ ...p, board: undefined })) };
}

/* ---------- what comes out ---------- */
export interface Ways { to: To; scale: number; quality: number; page?: string; sideways: boolean; flat?: boolean }
export const isBook = (d: Doc) => d.boards?.some((b) => b.kind === 'sheet') ?? false;
/** The finished file. `halt` says between the pages that nobody waits for it any more. */
export async function made(d: Doc, o: Ways, halt: (done: number, of: number) => boolean): Promise<{ blob: Blob; file: string; lost?: number }> {
  const first = o.page ?? printable(d)[0]?.id ?? d.pages[0].id, all = !o.page;
  if (o.to === 'xlsx') { const { bookFile } = await import('../../../studio/io/sheets'), { blob, lost } = await bookFile(d, first, all); return { blob, file: `${d.name}.xlsx`, lost }; }
  if (o.to === 'csv') {
    const { commas } = await import('../../../studio/io/sheets'), tabs = tabsIn(d).filter((p) => sheetIn(p) ? usedOf(sheetIn(p)!).rows : p.nodes.some((n) => n.type === 'table')); if (!tabs.length) throw new Error('empty'); if (!all || tabs.length === 1) return { blob: commas(d, all ? tabs[0].id : first), file: `${d.name}.csv` };
    const { default: Zip } = await import('jszip'), z = new Zip(), had = new Set<string>(); for (const p of tabs) { let name = p.name.replace(/[\\/:*?"<>|]+/g, ' ').trim() || 'Sheet'; while (had.has(name.toLowerCase())) name += ' 2'; had.add(name.toLowerCase()); z.file(`${name}.csv`, commas(d, p.id)); if (halt(had.size, tabs.length)) throw new DOMException('Stopped', 'AbortError'); } return { blob: await z.generateAsync({ type: 'blob', compression: 'DEFLATE' }), file: `${d.name}.zip` };
  }
  if (['docx', 'html', 'md', 'rtf', 'txt'].includes(o.to)) { const { wordsFile } = await import('../../../studio/io/writes'); return { blob: await wordsFile(d, o.to as 'docx', first, all ? 'all' : 'page', []), file: `${d.name}.${o.to}` }; }
  const doc = isBook(d) && (o.to === 'pdf' || PICTURES.includes(o.to)) ? ruled(all ? d : { ...d, pages: d.pages.filter((p) => p.id === o.page) }, o.sideways) : d, cur = (o.page && doc.pages.find((p) => p.id === o.page)) || doc.pages[0];
  return docFile(doc, { format: o.to as OutputFormat, scale: o.scale, quality: o.quality, scope: all || doc !== d ? 'all' : 'page', flatten: !!o.flat, transparent: false }, cur, [], halt);
}

/* ---------- counting ---------- */
export async function plainText(d: Doc): Promise<string> { const { wordsFile } = await import('../../../studio/io/writes'); try { return (await (await wordsFile(d, 'txt', d.pages[0].id, 'all', [])).text()).replace(/^\ufeff/, ''); } catch { return ''; } }
export function counted(t: string) {
  const words = [...new Intl.Segmenter(undefined, { granularity: 'word' }).segment(t)].filter((s) => s.isWordLike), n = words.length, often = new Map<string, number>(); for (const w of words) { const k = w.segment.toLowerCase(); if (k.length > 3) often.set(k, (often.get(k) ?? 0) + 1); }
  return { words: n, letters: [...t.replace(/\s/g, '')].length, all: [...t.replace(/\r?\n/g, '')].length, sentences: t.trim() ? [...new Intl.Segmenter(undefined, { granularity: 'sentence' }).segment(t)].filter((s) => /[\p{L}\p{N}]/u.test(s.segment)).length : 0, paragraphs: t.split(/\n+/).filter((l) => l.trim()).length, minutes: n / 238, aloud: n / 150, often: [...often].sort((a, b) => b[1] - a[1]).slice(0, 8).filter(([, k]) => k > 1) };
}
