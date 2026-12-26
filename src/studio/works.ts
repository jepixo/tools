import { inWords } from '../tools/media/formula';
import { spoken } from '../tools/media/finder';
import type { Line, Works } from '../tools/media/formulas';
import { FormulaError, within, type Book } from '../tools/media/links';
import { withFns } from './book';
import { mapNodes, walk, type Doc } from './model';
import { value } from './sheet/formula';
import { goPage } from './Stage';
import { edit, endGesture, get, set } from './store';
import { colName } from './sheet/formula';

/** What the formulas panel needs to know to work on documents. */
interface Paper { doc: Doc; tag: string; write: (fn: (d: Doc) => Doc, tag?: string) => void; go?: (page: string, id: string, cell?: { r: number; c: number }) => void }
const said = (f: () => unknown): { v?: string; bad?: string } => { try { const v = f(); return typeof v === 'string' && /^#[A-Z/0]+[!?]?$/.test(v) ? { bad: inWords(v) } : { v: spoken(v as string) }; } catch (e) { if (e instanceof FormulaError || e instanceof RangeError) return { bad: inWords(e instanceof RangeError ? '#LOOP' : e.message) }; throw e; } };
/** The formulas in the cells and labels of some documents. */
export function sheetLines(b: Book, papers: Paper[]): Line[] {
  const l: Line[] = [];
  for (const { doc, tag, write, go } of papers) {
    doc.fields.forEach((f, i) => { if (f.value.startsWith('=')) l.push({ id: `${tag}@${f.name}`, name: `@${f.name}`, where: 'Label', text: f.value, value: () => said(() => within(b, () => value(f.value, doc.fields))), set: (text, key) => write((d) => ({ ...d, fields: d.fields.map((x, k) => (k === i ? { ...x, value: text } : x)) }), key && `@${i}${key}`) }); });
    for (const p of doc.pages) walk(p.nodes, (n) => { if (n.type !== 'table') return; n.cells.forEach((row, r) => row.forEach((c, k) => { if (c.t[0] !== '=' || c.t.length < 2) return; const at = colName(k) + (r + 1);
      l.push({ id: `${tag}${n.id}!${at}`, name: `${n.name}!${at}`, where: p.name === n.name ? undefined : p.name, text: c.t, value: () => said(() => within(b, () => value(c.t, doc.fields, n.cells, at), tag + p.id)), go: go && (() => go(p.id, n.id, { r, c: k })),
        set: (text, key) => write((d) => ({ ...d, pages: d.pages.map((q) => (q.id !== p.id ? q : { ...q, nodes: mapNodes(q.nodes, (x) => (x.id === n.id && x.type === 'table' ? { ...x, cells: x.cells.map((w, i) => (i === r ? w.map((y, j) => (j === k ? { ...y, t: text } : y)) : w)) } : x)) })) }), key && `${n.id}${at}${key}`) }); })); });
  }
  return l;
}
const go: Paper['go'] = (page, id, cell) => { if (get().page !== page) goPage(page); set({ sel: [id], cell: cell ?? null }); };
export const WORKS: Works = {
  setFns: (t, id, l, tag) => edit((d) => withFns(d, t.id, id, l), tag ? `${t.id}${id}${tag}` : ''), go: (t) => { if (t.where) go(t.where.id, t.id); }, end: endGesture,
  lines: (b) => sheetLines(b, [{ doc: b.of as Doc, tag: '', write: (fn, tag) => edit(fn, tag), go }]),
};
