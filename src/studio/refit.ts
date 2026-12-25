import { onFonts, wordsReady } from './fonts';
import { mapNodes, type Doc, type Node, type TextNode } from './model';
import { get, set } from './store';
import { fit } from './text';
import { show } from './sheet/formula';
const every = (ns: Node[], f: (n: Node) => void) => ns.forEach((n) => { f(n); if (n.type === 'group') every(n.kids, f); });
const fontOf = (n: Node) => (n.type === 'text' || n.type === 'table' ? (n as TextNode).font : null);
/** The document with the text in these families measured again. Layers that have none stay the very same. */
export const refit = (d: Doc, names?: string[]): Doc => { let hit = false; const pages = d.pages.map((p) => { let any = false; every(p.nodes, (n) => { const f = fontOf(n); if (f && (!names || names.includes(f))) any = true; }); if (!any) return p; hit = true; return { ...p, nodes: mapNodes(p.nodes, (n) => { const f = fontOf(n); return !f || (names && !names.includes(f)) ? n : n.type === 'text' ? fit({ ...n }, show(n.text, d.fields)) : { ...n }; }) }; }); return hit ? { ...d, pages } : d; };
/** Waits for the fonts of a document. */
export const fontsOf = (d: Doc, ms?: number) => { const m = new Map<string, { font: string; weight: number; italic: boolean; text: string }>(); for (const p of d.pages) every(p.nodes, (n) => { if (!fontOf(n)) return; const t = n as TextNode, k = `${t.font}/${t.weight}/${t.italic}`, w = n.type === 'text' ? n.text : n.type === 'table' ? n.cells.flat().map((c) => c.t).join('') : '', o = m.get(k); if (o) o.text = [...new Set(o.text + w)].join(''); else m.set(k, { font: t.font, weight: t.weight, italic: t.italic, text: w }); }); return wordsReady([...m.values()], ms); };
// Letters that arrive late: measure and draw the text again, without a step to undo.
onFonts((names) => { const d = get().doc, q = refit(d, names); if (q !== d) set({ doc: q }); });
