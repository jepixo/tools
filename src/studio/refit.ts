import { onFonts, wordsReady } from './fonts';
import { mapNodes, type Doc, type Mark, type Node, type TextStyle } from './model';
import { get, set } from './store';
import { fit } from './text';
import { relay } from './written';
import { show } from './sheet/formula';
const every = (ns: Node[], f: (n: Node) => void) => ns.forEach((n) => { f(n); if (n.type === 'group') every(n.kids, f); });
const facesOf = (n: Node): { font: string; weight: number; italic: boolean; text: string }[] => { if (n.type !== 'text' && n.type !== 'table') return []; const of = (s: TextStyle, t: string, ms?: Mark[]) => [{ font: s.font, weight: s.weight, italic: s.italic, text: t }, ...(ms ?? []).filter((m) => m.font || m.weight || m.italic !== undefined).map((m) => ({ font: m.font ?? s.font, weight: m.weight ?? s.weight, italic: m.italic ?? s.italic, text: t.slice(m.a, m.b) }))]; if (n.type === 'text') return of(n, n.text, n.marks); const plain = { font: n.font, weight: n.weight, italic: n.italic, text: '' }; return [plain, ...n.cells.flatMap((l, r) => l.flatMap((c) => { if (!c.t) return []; if (!c.font && !c.bold && !c.italic && !c.marks && !(n.head && !r)) { plain.text += c.t; return []; } return of({ ...n, font: c.font ?? n.font, weight: (c.bold ?? (n.head && !r)) ? 700 : n.weight, italic: c.italic ?? n.italic }, c.t, c.marks); }))]; };
const uses = (n: Node, names?: string[]) => { const l = facesOf(n); return l.length > 0 && (!names || l.some((f) => names.includes(f.font))); };
/** The document with the text in these families measured again. Layers that have none stay the very same. */
export const refit = (d: Doc, names?: string[]): Doc => { let hit = false; const pages = d.pages.map((p) => { let any = false; every(p.nodes, (n) => { if (!any && uses(n, names)) any = true; }); if (!any) return p; hit = true; return { ...p, nodes: mapNodes(p.nodes, (n) => (!uses(n, names) ? n : n.type === 'text' ? fit({ ...n }, show(n.text, d.fields)) : { ...n })) }; }); return hit ? relay({ ...d, pages }, d) : d; };
/** Waits for the fonts of a document. */
export const fontsOf = (d: Doc, ms?: number) => { const m = new Map<string, { font: string; weight: number; italic: boolean; text: string }>(); for (const p of d.pages) every(p.nodes, (n) => { for (const f of facesOf(n)) { const k = `${f.font}/${f.weight}/${f.italic}`, o = m.get(k); if (o) o.text = [...new Set(o.text + f.text)].join(''); else m.set(k, f); } }); return wordsReady([...m.values()], ms); };
// Letters that arrive late: measure and draw the text again, without a step to undo.
onFonts((names) => { const d = get().doc, q = refit(d, names); if (q !== d) set({ doc: q }); });
