import { boardOf, loosePage } from './boards';
import { find, make, mapNodes, uid, type Block, type Board, type Doc, type Mark, type Node, type Page, type TextNode } from './model';
import { show } from './sheet/formula';
import { curPage, edit, get, selected, set, setNodes, type State } from './store';
import { fit, markAt, shiftMarks, tidyMarks } from './text';
import { asBlock, isBlock, isHead, lookOf, para, type Placed } from './written';

/** Writing: what a key press does to the words of a layer, and to the paragraphs of a written document. */
type Text = TextNode & Placed;
interface At { page: string; n: Placed }
const chain = (d: Doc, page: string): At[] => { const b = boardOf(d, page); return d.pages.filter((p) => !p.loose && (p.board ?? d.boards?.[0].id) === b?.id).flatMap((p) => p.nodes.filter(isBlock).map((n) => ({ page: p.id, n }))); };
export const headOf = (n: Node) => n.block?.run ?? n.id;
/** Everything a paragraph is made of, where pages cut it. */
const partsOf = (d: Doc, page: string, head: string) => chain(d, page).filter((x) => x.n.id === head || x.n.block.run === head);
export const written = (d = get().doc, page = get().page) => boardOf(d, page)?.kind === 'text';

/** Sets the caret at a letter of a paragraph, on whichever page it is now. */
export function caret(page: string, head: string, a: number, b = a, next?: Partial<Mark>) {
  const l = partsOf(get().doc, page, head).filter((x): x is At & { n: Text } => x.n.type === 'text'); let at = 0; if (!l.length) return;
  for (let i = 0; i < l.length; i++) { const { page: p, n } = l[i], end = at + n.text.length; if (a < end || i === l.length - 1) { return set({ page: p, sel: [n.id], editing: n.id, cell: null, range: { a: Math.max(0, a - at), b: Math.min(n.text.length, Math.max(a, b) - at), next } }); } at = end; }
}
/** Where a letter of one part lies in the whole paragraph. */
export const wholeAt = (page: string, n: Node) => { let at = 0; for (const x of partsOf(get().doc, page, headOf(n))) { if (x.n.id === n.id) break; if (x.n.type === 'text') at += x.n.text.length; } return at; };

/** New words for the layer that is edited, and where the caret goes. */
export function write(n: TextNode, text: string, marks: Mark[] | undefined, a: number, b = a, key = `text:${n.id}`, next?: Partial<Mark>) {
  const { page } = get(), doc = get().doc, from = isBlock(n) ? wholeAt(page, n) : 0;
  edit((d) => setNodes(d, page, (ns) => mapNodes(ns, (q) => (q.id === n.id && q.type === 'text' ? fit({ ...q, text, marks }, show(text, doc.fields)) : q))), key, { range: { a, b, next } }); if (isBlock(n)) caret(page, headOf(n), from + a, from + b, next);
}
/** New words for a layer from outside the page, such as the settings. Its looks stay on the letters they were on. */
export const retext = (n: TextNode, text: string) => { const { page } = get(); edit((d) => setNodes(d, page, (ns) => mapNodes(ns, (q) => (q.id === n.id && q.type === 'text' ? fit({ ...q, text, marks: q.marks && shiftMarks(q.marks, q.text, text) }, show(text, d.fields)) : q))), `text:${n.id}`); };
/** Puts words in the place of a stretch. They look like the letter before them unless told otherwise. */
export function splice(text: string, marks: Mark[] | undefined, a: number, b: number, t: string, look?: Mark[] | Partial<Mark>): { text: string; marks?: Mark[] } {
  if (!look && t && b > a) look = [{ ...markAt(marks, a, a + 1), a: 0, b: t.length }]; const own = Array.isArray(look), len = t.length, back = (c: number) => (c <= a ? c : Math.max(a, c - (b - a)));
  const l = (marks ?? []).map((m) => ({ ...m, a: back(m.a), b: back(m.b) })).filter((m) => m.b > m.a).flatMap((m): Mark[] => { const to = { ...m, a: m.a + len, b: m.b + len }; if (own) return m.b <= a ? [m] : m.a >= a ? [to] : [{ ...m, b: a }, { ...to, a: a + len }]; return m.b < a || (m.b === a && m.link) ? [m] : m.a > a || (m.a === a && a > 0) ? [to] : [{ ...m, b: m.b + len }]; });
  if (Array.isArray(look)) l.push(...look.map((m) => ({ ...m, a: m.a + a, b: m.b + a }))); else if (look && t) l.push({ ...look, a, b: a + len }); const made = text.slice(0, a) + t + text.slice(b); return { text: made, marks: tidyMarks(l, made.length) };
}
const cutMarks = (n: TextNode, from: number, to: number) => { const l = (n.marks ?? []).filter((q) => q.b > from && q.a < to).map((q) => ({ ...q, a: Math.max(q.a, from) - from, b: Math.min(q.b, to) - from })); return l.length ? l : undefined; };

/** How a kind of paragraph looks in this document: as the others of that kind, else as usual but in the font of the rest. */
export function styleHere(is: Block['is'], not?: string): { t: Partial<TextNode>; b: Block } {
  const l = lookOf(is), all = chain(get().doc, get().page).map((x) => x.n).filter((n): n is Text => n.type === 'text' && headOf(n) !== not), same = all.find((n) => n.block.is === is && !n.block.run && n.list === 'none'), body = all.find((n) => n.block.is === 'p') ?? all[0];
  const T = (n: TextNode): Partial<TextNode> => ({ font: n.font, size: n.size, weight: n.weight, italic: n.italic, underline: n.underline, strike: n.strike, align: n.align, line: n.line, letter: n.letter, word: n.word, fill: n.fill });
  if (same) return { t: { ...T(same), indent: same.indent }, b: { is, before: same.block.before, after: same.block.after || l.b.after, in: same.block.in, right: same.block.right, bg: same.block.bg, bar: same.block.bar } }; if (is === 'list' && body) return { t: { ...T(body), align: 'left' }, b: l.b };
  return { t: { ...l.t, ...(body && is !== 'code' && { font: body.font, fill: isHead(l.b) ? l.t.fill && body.fill : l.t.fill }) }, b: l.b };
}
const SIGNS = ['•', '◦', '▪']; type List = 'none' | 'bullet' | 'number' | 'todo';
export const listOf = (n: Node | undefined): List => (n?.type !== 'text' ? 'none' : n.block?.done !== undefined ? 'todo' : n.list);
export const heads = (st: State = get()) => new Set(selected(st).filter((n) => isBlock(n)).map(headOf));
/** Changes whole paragraphs, however many parts they are in. */
export const onHeads = (ids: Set<string>, fn: (n: Text) => TextNode, key = '') => { const s = get(), b = boardOf(s.doc, s.page)?.id, r = s.range; edit((d) => ({ ...d, pages: d.pages.map((p) => { if ((p.board ?? d.boards?.[0].id) !== b || p.loose) return p; let hit = false; const nodes = p.nodes.map((n) => (isBlock(n) && n.type === 'text' && ids.has(n.id) ? ((hit = true), fn(n as Text)) : n)); return hit ? { ...p, nodes } : p; }) }), key, { range: r }); };
/** Makes the chosen paragraphs a heading, a quote and so on. */
export const setKind = (is: Block['is'], ids = heads()) => { onHeads(ids, (n) => { const l = styleHere(is, n.id); return { ...n, indent: undefined, ...l.t, list: 'none', mark: undefined, first: undefined, block: { ...l.b, fresh: n.block.fresh } }; }); };
const signed = (n: Text, to: List, deep: number): Text => ({ ...n, list: to === 'none' ? 'none' : to === 'number' ? 'number' : 'bullet', mark: to === 'todo' ? (n.block.done ? '☑' : '☐') : to === 'bullet' ? SIGNS[deep % 3] : undefined, first: undefined, indent: undefined, block: { ...n.block, deep: to === 'none' ? undefined : deep, in: to === 'none' ? undefined : deep * 18 || undefined, num: undefined, start: undefined, done: to === 'todo' ? !!n.block.done : undefined } });
/** Makes the chosen paragraphs a list, or takes it away again when they are one already. */
export function setList(to: List, ids = heads()) {
  const l = chain(get().doc, get().page).map((x) => x.n), on = l.filter((n) => ids.has(n.id)); if (on.length && on.every((n) => listOf(n) === to)) to = 'none'; const first = l.findIndex((n) => ids.has(n.id)), before = l.slice(0, Math.max(0, first)).reverse().find((n) => !n.block.run), goes = before && listOf(before) === to; let begun = false;
  onHeads(ids, (n) => { const p = to === 'none' ? styleHere('p', n.id) : styleHere('list', n.id), plain = isHead(n.block) || (n.block.is !== 'list' && to === 'none') ? {} : { block: { ...p.b, ...(n.block.fresh && { fresh: true }), done: n.block.done, deep: n.block.deep } }, q = signed({ ...n, ...plain } as Text, to, n.block.deep ?? (goes ? before.block.deep ?? 0 : 0)); if (to === 'number' && !goes && !begun) { begun = true; q.block.start = 1; } return q; });
}
/** One level further in, or out. */
export const deepen = (by: number, ids = heads()) => onHeads(ids, (n) => { const l = listOf(n), deep = Math.min(8, Math.max(0, (n.block.deep ?? 0) + by)); return l === 'none' ? { ...n, block: { ...n.block, in: Math.max(0, (n.block.in ?? 0) + by * 18) || undefined } } : { ...signed(n, l, deep), block: { ...signed(n, l, deep).block, in: Math.max(0, (n.block.in ?? 0) + (deep - (n.block.deep ?? 0)) * 18) || undefined, num: n.block.num } }; });
/** Ticks a thing to do. */
export const tick = (id: string) => onHeads(new Set([id]), (n) => ({ ...n, mark: n.block.done ? '☐' : '☑', block: { ...n.block, done: !n.block.done } }));

/** Puts blocks behind another one, or at the end, and says which page they went to. */
export function putAfter(id: string | null, nodes: Node[], extra: (d: Doc) => Doc = (d) => d) {
  const s = get(), l = chain(s.doc, s.page), all = id ? partsOf(s.doc, s.page, headOf(l.find((x) => x.n.id === id)?.n ?? ({ id } as Node))) : [], after = all[all.length - 1] ?? l[l.length - 1], page = after?.page ?? s.page;
  edit((d) => setNodes(extra(d), page, (ns) => { const i = after ? ns.findIndex((n) => n.id === after.n.id) : ns.length - 1, y = after ? after.n.y + after.n.h : 0; return [...ns.slice(0, i + 1), ...nodes.map((n) => ({ ...n, y, h: n.type === 'text' ? 0 : n.h }) as Node), ...ns.slice(i + 1)]; })); return page;
}
/** Enter: the paragraph is cut in two at the caret. */
export function split(n: Text, a: number, b: number) {
  const { page, doc } = get(), parts = partsOf(doc, page, headOf(n)), k = parts.findIndex((x) => x.n.id === n.id), head = parts[0].n as Text, last = parts[parts.length - 1].n, rest = parts.slice(k + 1), list = listOf(head);
  if (list !== 'none' && !head.text && parts.length === 1) { if (head.block.deep) deepen(-1, new Set([head.id])); else setKind('p', new Set([head.id])); return; }
  const id = uid(), tail = n.text.slice(b), end = !tail && !rest.length, l = end && isHead(head.block) && list === 'none' ? styleHere('p') : null;
  const { run: _r, fresh: _f, start: _s, ...block } = head.block, made: Text = { ...head, id, name: 'Paragraph', text: tail, marks: cutMarks(n, b, n.text.length), more: undefined, x: head.x, y: n.y + n.h, h: 0, ...l?.t, block: l ? l.b : { ...block, after: last.block.after, ...(block.done !== undefined && { done: false }) } } as Text; if (made.block.done === false) made.mark = '☐';
  const mine = new Set(rest.map((x) => x.n.id)); edit((d) => ({ ...d, pages: d.pages.map((p) => { if (!p.nodes.some((q) => q.id === n.id || mine.has(q.id))) return p; return { ...p, nodes: p.nodes.flatMap((q) => (q.id === n.id ? [{ ...n, text: n.text.slice(0, a), marks: cutMarks(n, 0, a), more: undefined, block: { ...n.block, after: last.block.after } } as Node, made] : mine.has(q.id) ? [{ ...q, block: { ...q.block!, run: id } } as Node] : [q])) }; }) })); caret(page, id, 0);
}
/** Backspace at the very start: out of the list, further out, or on to the paragraph before. */
export function joinBack(n: Text) {
  const { page, doc } = get(), l = chain(doc, page), i = l.findIndex((x) => x.n.id === n.id); if (n.block.run) { const p = l[i - 1]?.n; if (p?.type !== 'text' || !p.text) return; const from = wholeAt(page, n) - 1; edit((d) => setNodes(d, l[i - 1].page, (ns) => ns.map((q) => (q.id === p.id ? { ...p, ...splice(p.text, p.marks, p.text.length - 1, p.text.length, '') } : q))), `text:${headOf(n)}`); return caret(page, headOf(n), from); }
  const one = new Set([n.id]); if (listOf(n) !== 'none') { if (n.block.deep) deepen(-1, one); else setKind('p', one); return; } if (n.block.fresh) { onHeads(one, (q) => ({ ...q, block: { ...q.block, fresh: undefined } })); return caret(page, n.id, 0); } if (n.block.is !== 'p' && (!i || !n.text)) return setKind('p', one);
  const q = l[i - 1]; if (!q) return; if (q.n.type !== 'text') { if (q.n.block.is === 'rule') { edit((d) => setNodes(d, q.page, (ns) => ns.filter((x) => x.id !== q.n.id))); return caret(page, n.id, 0); } return set({ page: q.page, sel: [q.n.id], editing: null, range: null }); }
  const p = q.n as Text, to = headOf(p), at = wholeAt(q.page, p) + p.text.length, empty = !at;
  edit((d) => ({ ...d, pages: d.pages.map((g) => { if (!g.nodes.some((x) => x.id === n.id || x.id === p.id || x.block?.run === n.id)) return g; return { ...g, nodes: g.nodes.flatMap((x): Node[] => { if (x.id === p.id) return empty ? [] : [{ ...p, ...splice(p.text, p.marks, p.text.length, p.text.length, n.text, n.marks ?? []), more: undefined, block: { ...p.block, after: n.block.after } }]; if (x.id === n.id) return empty ? [{ ...n, block: { ...n.block, fresh: p.block.fresh } }] : []; return x.block?.run === n.id && !empty ? [{ ...x, block: { ...x.block, run: to } } as Node] : [x]; }) }; }) })); caret(q.page, empty ? n.id : to, at);
}
/** Delete at the very end: what follows comes up. */
export function joinNext(n: Text) {
  const { page, doc } = get(), l = chain(doc, page), i = l.findIndex((x) => x.n.id === n.id), q = l[i + 1]; if (!q) return; const from = wholeAt(page, n) + n.text.length, head = headOf(n);
  if (q.n.block.run === head && q.n.type === 'text') { const t = q.n; edit((d) => setNodes(d, q.page, (ns) => ns.map((x) => (x.id === t.id ? { ...t, ...splice(t.text, t.marks, 0, 1, '') } : x))), `text:${head}`); return caret(page, head, from); }
  if (q.n.type !== 'text') { if (q.n.block.is === 'rule') { edit((d) => setNodes(d, q.page, (ns) => ns.filter((x) => x.id !== q.n.id))); return caret(page, head, from); } return set({ page: q.page, sel: [q.n.id], editing: null, range: null }); }
  if (!n.text && !n.block.run) { edit((d) => setNodes(d, page, (ns) => ns.filter((x) => x.id !== n.id))); return caret(q.page, q.n.id, 0); }
  onHeads(new Set([q.n.id]), (x) => ({ ...x, list: 'none', block: { ...x.block, is: 'p', fresh: undefined, done: undefined, deep: undefined } })); const now = chain(get().doc, page).find((x) => x.n.id === q.n.id); if (now) joinBack(now.n as Text);
}
/** To the paragraph above or below. True when there was one. */
/** To the very start or end of the document. */
export function goEnd(to: 'start' | 'end') { const { page, doc } = get(), l = chain(doc, page).filter((x) => x.n.type === 'text'), q = to === 'start' ? l[0] : l[l.length - 1]; if (q?.n.type === 'text') { const c = to === 'start' ? 0 : q.n.text.length; set({ page: q.page, sel: [q.n.id], editing: q.n.id, cell: null, range: { a: c, b: c } }); } }
export function goBlock(n: Node, by: 1 | -1, to: 'start' | 'end'): boolean { const { page, doc } = get(), l = chain(doc, page), i = l.findIndex((x) => x.n.id === n.id); for (let k = i + by; l[k]; k += by) { const q = l[k]; if (q.n.type !== 'text') continue; const c = to === 'start' ? 0 : q.n.text.length; set({ page: q.page, sel: [q.n.id], editing: q.n.id, cell: null, range: { a: c, b: c } }); return true; } return false; }
/** The words nearest to a point of a page, so that a click beside them still finds a place for the caret. */
export function nearest(p: Page, y: number): TextNode | undefined { const l = p.nodes.filter((n): n is TextNode & Node => isBlock(n) && n.type === 'text' && !n.hidden && !n.locked); return l.reduce<TextNode | undefined>((a, n) => { const d = (q: TextNode) => Math.max(q.y - y, y - q.y - q.h, 0); return !a || d(n) < d(a) ? n : a; }, undefined); }

/** Pastes blocks at the caret: one paragraph flows into the line, more of them follow one another. */
export function pour(n: TextNode, a: number, b: number, nodes: Node[]) {
  const f = nodes[0]; if (!f) return; if (!isBlock(n) || (nodes.length === 1 && f.type === 'text')) { let text = '', marks: Mark[] = []; for (const q of nodes) if (q.type === 'text') { if (text) text += '\n'; marks.push(...(q.marks ?? []).map((m) => ({ ...m, a: m.a + text.length, b: m.b + text.length }))); text += q.text; } if (!text) return; const o = splice(n.text, n.marks, a, b, text, marks); marks = []; return write(n, o.text, o.marks, a + text.length, a + text.length, ''); }
  const { page } = get(); if (!n.text && !n.block.run) { const at = putAfter(n.id, nodes, (d) => d); edit((d) => setNodes(d, at, (ns) => ns.filter((x) => x.id !== n.id))); } else { split(n as Text, a, b); const cut = get().editing!; const l = chain(get().doc, page), i = l.findIndex((x) => x.n.id === cut); putAfter(l[i - 1].n.id, nodes); const c = find(curPage().nodes, cut); if (c?.type === 'text' && !c.text) edit((d) => ({ ...d, pages: d.pages.map((p) => (p.nodes.some((x) => x.id === cut) ? { ...p, nodes: p.nodes.filter((x) => x.id !== cut) } : p)) })); }
  const t = [...nodes].reverse().find((x) => x.type === 'text') as TextNode | undefined; if (t) caret(page, t.id, t.text.length); else set({ editing: null, sel: [] });
}
/** Puts something behind the paragraph with the caret, and goes on writing below it. */
export function insertBlock(node: Node) {
  const s = get(), on = s.editing ?? s.sel[0] ?? null, n = on ? find(curPage().nodes, on) : undefined, id = n && isBlock(n) ? n.id : null, l = chain(s.doc, s.page), all = id ? partsOf(s.doc, s.page, headOf(n!)) : [], i = l.findIndex((x) => x.n.id === all[all.length - 1]?.n.id), last = i < 0 || i === l.length - 1, more = last && node.type !== 'text' ? [para('p', '', styleHere('p').t, styleHere('p').b)] : [];
  const gone = n?.type === 'text' && isBlock(n) && !n.text && !n.block.run && l.length > 1 && !n.block.fresh ? n.id : ''; const at = putAfter(id, [node, ...more], gone ? (d) => d : undefined); if (gone) edit((d) => ({ ...d, pages: d.pages.map((p) => (p.nodes.some((x) => x.id === gone) ? { ...p, nodes: p.nodes.filter((x) => x.id !== gone) } : p)) }));
  const page = get().doc.pages.find((p) => p.nodes.some((x) => x.id === node.id))?.id ?? at; const below = node.block?.is === 'rule' ? chain(get().doc, page) : [], next = below[below.findIndex((x) => x.n.id === node.id) + 1]; if (more[0]) caret(page, more[0].id, 0); else if (next?.n.type === 'text') caret(next.page, headOf(next.n), 0); else set({ page, sel: [node.id], editing: node.type === 'text' ? node.id : null, range: null });
}
/** What follows the caret begins on a new page. */
export function breakPage() {
  const s = get(), id = s.editing ?? s.sel[0], n = id ? find(curPage().nodes, id) : undefined; if (n?.type === 'text' && isBlock(n) && s.editing) { const r = s.range ?? { a: n.text.length, b: n.text.length }; if (r.a === 0 && !n.block.run && chain(s.doc, s.page)[0]?.n.id !== n.id) { onHeads(new Set([n.id]), (q) => ({ ...q, block: { ...q.block, fresh: true } })); return caret(s.page, n.id, 0); } const list = listOf(n); if (list !== 'none' && !n.text) setKind('p', new Set([headOf(n)])); split(n as Text, r.a, r.b); const q = get().editing!; onHeads(new Set([q]), (x) => ({ ...x, block: { ...x.block, fresh: true } })); const p = get().doc.pages.find((g) => g.nodes.some((x) => x.id === q)); if (p) caret(p.id, q, 0); return; }
  const l = styleHere('p'); insertBlock(para('p', '', l.t, { ...l.b, fresh: true }));
}
/** What a paragraph becomes when it begins like Markdown. Gives back how many letters of it were the sign. */
export function asTyped(n: Text, before: string): (() => void) | null {
  const one = new Set([n.id]); if (n.block.run || n.block.is === 'code' || listOf(n) !== 'none') return null; const h = /^(#{1,4})$/.exec(before); if (h) return () => setKind(`h${h[1].length}` as Block['is'], one); if (/^[-*+•]$/.test(before)) return () => setList('bullet', one); if (/^1[.)]$/.test(before)) return () => setList('number', one); if (/^\[[ x]?\]$/i.test(before)) return () => setList('todo', one); if (before === '>') return () => setKind('quote', one); if (before === '```') return () => setKind('code', one); return null;
}
/** An empty written document: its canvas, its first page and the room around it. */
export function writingOf(name = 'Document', size = { w: 595.28, h: 841.89 }): { board: Board; pages: Page[] } { const id = uid('b'); return { board: { id, name, flow: 'column', kind: 'text' }, pages: [make.page(size.w, size.h, 'Page 1', { board: id, margin: 72, nodes: [para('p', '')] }), loosePage(id)] }; }
/** A written document of its own, empty, with the caret on it. */
export function newWriting(size = { w: 595.28, h: 841.89 }) { const no = (get().doc.boards ?? []).filter((b) => b.kind === 'text').length + 1, { board, pages } = writingOf(`Document${no > 1 ? ` ${no}` : ''}`, size), id = board.id, p = pages[0], n = p.nodes[0]; edit((d) => ({ ...d, boards: [...(d.boards ?? []), board], pages: [...d.pages, ...pages] }), '', { page: p.id, sel: [n.id], editing: n.id, range: { a: 0, b: 0 }, mask: null, tool: 'select' }); return id; }
/** Changes how paragraphs, tables and pictures of the text stand. */
export const setBlock = (p: Partial<Block>, key = '') => { const ids = heads(); edit((d) => ({ ...d, pages: d.pages.map((g) => (g.nodes.some((n) => isBlock(n) && ids.has(n.id)) ? { ...g, nodes: g.nodes.map((n) => (isBlock(n) && ids.has(n.id) ? ({ ...n, block: { ...n.block, ...p } } as Node) : n)) } : g)) }), key, { range: get().range }); };
/** A new page of a document, behind the one in view, with the caret on it. */
export function freshPage() {
  const { doc, page } = get(), l = chain(doc, page), mine = l.filter((x) => x.page === page), last = mine[mine.length - 1], end = last && partsOf(doc, page, headOf(last.n)).pop(), next = end && l[l.findIndex((x) => x.n.id === end.n.id) + 1], look = styleHere('p'), n = para('p', '', look.t, { ...look.b, fresh: true });
  putAfter(last?.n.id ?? null, [n], (d) => (next && !next.n.block.fresh ? { ...d, pages: d.pages.map((p) => (p.id === next.page ? { ...p, nodes: p.nodes.map((x) => (x.id === next.n.id ? ({ ...x, block: { ...next.n.block, fresh: true } } as Node) : x)) } : p)) } : d)); caret(page, n.id, 0); return get().page;
}
/** Layers that lie freely on a page of text become part of it, at the height where they are. */
export function intoText(ids = get().sel) {
  const { page } = get(), own = new Set(ids), free = curPage().nodes.filter((n) => own.has(n.id) && !n.block && !n.every).sort((a, b) => a.y - b.y); if (!free.length) return;
  edit((d) => setNodes(d, page, (all) => { const ns = all.filter((n) => !free.some((f) => f.id === n.id)); for (const n of free) { const mid = n.y + n.h / 2; let i = -1; ns.forEach((x, k) => { if (isBlock(x) && x.y + x.h / 2 <= mid) i = k; }); const was = i < 0 ? undefined : ns[i], at = i < 0 ? Math.max(0, ns.findIndex(isBlock)) : i + 1, y = was ? was.y + was.h : 0; ns.splice(at, 0, n.type === 'text' ? ({ ...n, auto: false, rot: 0, y, h: 0, block: lookOf('p').b } as Node) : ({ ...asBlock(n, n.type === 'table' ? 'table' : 'image'), rot: 0, y } as Node)); } return ns; }));
}
/** And the other way: they stay where they are while the text closes up behind them. */
export const outOfText = (ids = get().sel) => { const own = new Set(ids), { page } = get(); edit((d) => setNodes(d, page, (ns) => { const go = ns.filter((n) => own.has(n.id) && isBlock(n)).map((n) => ({ ...n, block: undefined }) as Node); return [...ns.filter((n) => !go.some((g) => g.id === n.id)), ...go]; }), '', { editing: null }); };
/** The headings of a document, with the page each one is on. */
export const outline = (d = get().doc, page = get().page) => { const no = new Map<string, number>(); let i = 0; const b = boardOf(d, page)?.id; for (const p of d.pages) if (!p.loose && (p.board ?? d.boards?.[0].id) === b) no.set(p.id, ++i); return chain(d, page).filter((x) => isHead(x.n.block) && !x.n.block.run && x.n.type === 'text' && x.n.text.trim()).map((x) => ({ id: x.n.id, page: x.page, no: no.get(x.page) ?? 1, deep: x.n.block.is === 'title' ? 0 : +x.n.block.is.slice(1) - 1, text: (x.n as TextNode).text.replace(/\s+/g, ' ').trim() })); };
/** Everything that is written in it, as plain text. */
export const wordsOf = (d = get().doc, page = get().page) => chain(d, page).map((x) => (x.n.type === 'text' ? (x.n.block.run ? '' : '\n') + x.n.text : x.n.type === 'table' ? '\n' + x.n.cells.map((r) => r.map((c) => c.t).join('\t')).join('\n') : '')).join('');
