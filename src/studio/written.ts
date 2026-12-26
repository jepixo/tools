import { onPage, within } from '../tools/media/links';
import { docBook } from './book';
import { cellStyle, joinAt, shownOf, startsOf, tallEnough } from './cells';
import { make, mapNodes, moveBy, reId, roomOf, uid, type Block, type Cell, type Doc, type Field, type Mark, type Node, type Page, type TableNode, type TextNode } from './model';
import { formed, show } from './sheet/formula';
import { counted, fit, flow, padOf } from './text';
import { moment } from './time';

/** Written documents. The words, tables and pictures of a canvas made for text are ordinary layers that follow one another down the pages. After every change they are laid again: what grew pushes the rest on, a long paragraph is cut where the page ends, and pages come and go as needed. */
export type Placed = Node & { block: Block };
export const isBlock = (n: Node): n is Placed => !!n.block && !n.every;
export const isHead = (b?: Block) => !!b && (b.is === 'title' || /^h\d$/.test(b.is));

/** How each kind of paragraph looks until it is changed. */
const INK = '#1f2933', LOOKS: Record<Block['is'], { t: Partial<TextNode>; b: Omit<Block, 'is'> }> = {
  p: { t: { size: 11, line: 1.5 }, b: { before: 0, after: 8 } }, title: { t: { size: 28, weight: 700, line: 1.2 }, b: { before: 0, after: 12 } },
  h1: { t: { size: 22, weight: 700, line: 1.25 }, b: { before: 20, after: 8 } }, h2: { t: { size: 17, weight: 600, line: 1.3 }, b: { before: 16, after: 6 } }, h3: { t: { size: 14, weight: 600, line: 1.3 }, b: { before: 12, after: 5 } },
  h4: { t: { size: 12, weight: 600, line: 1.35 }, b: { before: 10, after: 4 } }, h5: { t: { size: 11, weight: 600, line: 1.4 }, b: { before: 8, after: 4 } }, h6: { t: { size: 11, weight: 600, line: 1.4, fill: '#64707a' }, b: { before: 8, after: 4 } },
  quote: { t: { size: 11, line: 1.5, fill: '#4b5763' }, b: { before: 2, after: 10, in: 18, bar: '#c9d1d8' } }, code: { t: { font: 'Courier', size: 9.5, line: 1.45 }, b: { before: 6, after: 14, in: 8, right: 8, bg: '#f3f5f7' } },
  list: { t: { size: 11, line: 1.5 }, b: { before: 0, after: 3 } }, table: { t: {}, b: { before: 4, after: 12 } }, image: { t: {}, b: { before: 4, after: 12 } }, rule: { t: {}, b: { before: 8, after: 14 } },
};
export const KINDS: [Block['is'], string][] = [['p', 'Body text'], ['title', 'Title'], ['h1', 'Heading 1'], ['h2', 'Heading 2'], ['h3', 'Heading 3'], ['h4', 'Heading 4'], ['quote', 'Quote'], ['code', 'Code']];
const PLAIN: Partial<TextNode> = { font: 'Lexend', weight: 400, italic: false, underline: false, strike: false, align: 'left', letter: 0, word: 0, fill: INK };
export const lookOf = (is: Block['is']) => ({ t: { ...PLAIN, ...LOOKS[is].t }, b: { is, ...LOOKS[is].b } as Block });
/** A paragraph in the look of its kind. */
export const para = (is: Block['is'], text: string, p: Partial<TextNode> = {}, b: Partial<Block> = {}): TextNode => { const l = lookOf(is); return make.text({ x: 0, y: 0, w: 100, h: 10 }, text, { ...l.t, auto: false, name: nameOf(is, text), ...p, block: { ...l.b, ...b } }); };
const nameOf = (is: Block['is'], text: string) => text.trim().replace(/\s+/g, ' ').slice(0, 40) || (is === 'p' ? 'Paragraph' : KINDS.find((k) => k[0] === is)?.[1] ?? 'Paragraph');
export const ruled = (): Node => ({ ...make.rect({ x: 0, y: 0, w: 100, h: 1 }, { fill: '#c9d1d8', name: 'Line' }), block: { is: 'rule', ...LOOKS.rule.b } }) as Node;
export const asBlock = <N extends Node>(n: N, is: 'image' | 'table', b: Partial<Block> = {}): N => ({ ...n, block: { is, ...LOOKS[is].b, ...b } });

/** The same thing in another object. */
function eq(a: unknown, b: unknown): boolean {
  if (a === b) return true; if (typeof a === 'number' && typeof b === 'number') return Math.abs(a - b) < 0.005; if (!a || !b || typeof a !== 'object' || typeof b !== 'object') return false;
  if (Array.isArray(a)) return Array.isArray(b) && a.length === b.length && a.every((v, i) => eq(v, b[i])); const k = Object.keys(a), l = Object.keys(b), A = a as Record<string, unknown>, B = b as Record<string, unknown>;
  return k.every((i) => eq(A[i], B[i])) && l.every((i) => i in A || B[i] === undefined);
}
const LOOK = ['font', 'size', 'weight', 'italic', 'underline', 'strike', 'align', 'line', 'letter', 'word', 'fill', 'opacity', 'list', 'mark'] as const;

/** Rows as high as their words need, and columns no wider than there is room. `tall` holds the least height of each row. */
export function tableFit(n: TableNode, room: number, fields: Field[], was?: Node): TableNode {
  const sum = n.cols.reduce((a, b) => a + b, 0), cols = sum > room + 0.5 ? n.cols.map((c) => (c * room) / sum) : n.cols; let tall = n.tall ?? n.rows; if (was?.type === 'table' && n.tall && was.rows.length === n.rows.length) { const o = was.rows; if (n.rows.some((h, i) => Math.abs(h - o[i]) > 0.5)) tall = n.rows.map((h, i) => (Math.abs(h - o[i]) > 0.5 ? h : tall[i] ?? h)); }
  const t = { ...n, cols, tall }, X = startsOf(cols), high = (r: number, c: number, wide: number) => { const s = cellStyle(t, r, c), q = shownOf(t, r, c, fields).t; return q ? flow(q, s, Math.max(4, X[Math.min(cols.length, c + wide)] - X[c] - 2 * n.pad)).h + 2 * n.pad : 0; };
  const rows = n.rows.map((_, r) => { let h = Math.max(tall[r] ?? 0, n.size * n.line * 0.8 + 2 * n.pad); for (let c = 0; c < cols.length; c++) { if (!n.cells[r]?.[c]?.t) continue; const j = joinAt(n, r, c); if (j && (j[2] > 1 || j[0] !== r || j[1] !== c)) continue; h = Math.max(h, high(r, c, j?.[3] ?? 1)); } return h; });
  for (const [r, c, a, b] of n.joins ?? []) if (a > 1 && n.cells[r]?.[c]?.t) { const need = high(r, c, b), have = rows.slice(r, r + a).reduce((x, y) => x + y, 0); if (need > have) rows[Math.min(rows.length, r + a) - 1] += need - have; }
  return { ...t, rows, w: cols.reduce((a, b) => a + b, 0), h: rows.reduce((a, b) => a + b, 0) };
}

/** Blocks in their order, with those that pages cut in two made whole. */
export function whole(l: Placed[]): Placed[] { const by = new Map<string, Placed[]>(); for (const n of l) { const k = n.block.run ?? n.id; by.set(k, [...(by.get(k) ?? []), n]); } return [...by.values()].map((p) => joinedUp(p, new Map())); }
/** Puts the parts of something that was cut by a page end together again. */
function joinedUp(parts: Placed[], before: Map<string, { n: Node; page: string }>): Placed {
  let head = parts[0]; if (parts.length === 1) return head.block.run || (head as TextNode).more ? ({ ...head, more: undefined, block: { ...head.block, run: undefined } } as Placed) : head;
  // Another look given to any part is meant for all of it.
  const hit = parts.slice(1).find((p) => { const o = before.get(p.id)?.n as TextNode | undefined; return o && o !== p && LOOK.some((k) => k !== 'list' && k !== 'mark' && (p as TextNode)[k] !== o[k]); }); if (hit) head = { ...head, ...Object.fromEntries(LOOK.filter((k) => k !== 'list' && k !== 'mark').map((k) => [k, (hit as TextNode)[k]])) } as Placed;
  const kind = parts.slice(1).find((p) => { const o = before.get(p.id)?.n.block; return o && o.is !== p.block.is; }); const block: Block = { ...head.block, run: undefined, after: parts[parts.length - 1].block.after, ...(kind && { is: kind.block.is, before: head.block.before || kind.block.before, after: kind.block.after }) };
  if (head.type === 'text') { let text = '', marks: Mark[] = []; for (const p of parts as (TextNode & Placed)[]) { marks.push(...(p.marks ?? []).map((m) => ({ ...m, a: m.a + text.length, b: m.b + text.length }))); text += p.text; } marks = marks.reduce<Mark[]>((l, m) => { const q = l[l.length - 1]; if (q && q.b === m.a && eq({ ...q, a: 0, b: 0 }, { ...m, a: 0, b: 0 })) l[l.length - 1] = { ...q, b: m.b }; else l.push(m); return l; }, []); return { ...head, text, marks: marks.length ? marks : undefined, more: undefined, block }; }
  if (head.type === 'table') { const l = parts as (TableNode & Placed)[], rows: number[] = [], tall: number[] = [], cells: Cell[][] = [], joins: NonNullable<TableNode['joins']> = []; for (const p of l) { joins.push(...(p.joins ?? []).map((j) => [j[0] + rows.length, j[1], j[2], j[3]] as [number, number, number, number])); rows.push(...p.rows); tall.push(...(p.tall ?? p.rows)); cells.push(...p.cells); } return { ...head, rows, tall, cells, joins: joins.length ? joins : undefined, block } as Placed; }
  return { ...head, block };
}

/** Cuts a paragraph or a table so that the first part is no higher than `room`. Nothing if it cannot be cut there. */
function cutAt(n: Placed, room: number, fields: Field[], must: boolean): [Placed, Placed] | null {
  const b = n.block, on = { ...b, before: 0, fresh: undefined, start: undefined };
  if (n.type === 'text') {
    if (n.list !== 'none' && n.text.includes('\n')) return null; const t = show(n.text, fields); if (t !== n.text) return null; const f = flow(t, n, n.w, n.list), rows = f.lines.filter((l, i) => !(l.w === 0 && f.lines[i + 1]?.y === l.y)); if (rows.length < 2) return null;
    let k = 0; while (k < rows.length && (k + 1 < rows.length ? rows[k + 1].y - rows[0].y : f.h) <= room + 0.5) k++; if (rows.length - k < 2 && !must) k = rows.length - 2; if (k < (must ? 1 : 2) || k >= rows.length) return null;
    let at = 0; for (let i = 0; i < k; i++) { at = Math.max(at, t.indexOf(rows[i].text, at)) + rows[i].text.length; while (t[at] === ' ' || t[at] === '\t') at++; if (t[at] === '\n') at++; } if (at <= 0 || at >= t.length) return null;
    const part = (from: number, to: number) => { const m = (n.marks ?? []).filter((q) => q.b > from && q.a < to).map((q) => ({ ...q, a: Math.max(q.a, from) - from, b: Math.min(q.b, to) - from })); return { text: t.slice(from, to), marks: m.length ? m : undefined }; }, dent = n.indent ?? 0, wrap = t[at - 1] !== '\n', pad = padOf(n) + Math.max(0, -dent);
    return [{ ...n, ...part(0, at), more: wrap || undefined, h: rows[k].y - rows[0].y, block: { ...b, after: 0 } }, { ...n, ...part(at, t.length), list: 'none', indent: undefined, tabs: n.tabs?.map((s) => ({ ...s, x: s.x - pad })), w: n.w - pad, x: n.x + pad, block: { ...on, in: (b.in ?? 0) + pad || undefined } }];
  }
  if (n.type === 'table' && n.rows.length > 1) {
    let k = 0, h = 0; while (k < n.rows.length && h + n.rows[k] <= room + 0.5) h += n.rows[k++]; while (k > 0 && n.joins?.some((j) => j[0] < k && j[0] + j[2] > k)) k--; if (n.head && k === 1 && !must) k = 0; if (k < 1 || k >= n.rows.length) return null;
    const part = (a: number, z: number): Partial<TableNode> => { const joins = n.joins?.filter((j) => j[0] >= a && j[0] < z).map((j) => [j[0] - a, j[1], j[2], j[3]] as [number, number, number, number]), rows = n.rows.slice(a, z); return { rows, tall: n.tall?.slice(a, z), cells: n.cells.slice(a, z), joins: joins?.length ? joins : undefined, h: rows.reduce((x, y) => x + y, 0) }; };
    return [{ ...n, ...part(0, k), block: { ...b, after: 0 } } as Placed, { ...n, ...part(k, n.rows.length), head: false, block: on } as Placed];
  }
  return null;
}

/** What stands on every page: a change to one copy goes to all of them, and so does taking it away. */
function spread(pages: Page[], old: Page[]): Page[] {
  const keys = new Set(pages.concat(old).flatMap((p) => p.nodes.flatMap((n) => (n.every ? [n.every] : [])))); if (!keys.size) return pages; const was = new Map(old.map((p) => [p.id, p])), of = (p: Page | undefined, k: string) => p?.nodes.find((n) => n.every === k);
  for (const k of keys) {
    let from: Node | undefined, gone = false, known = false; for (const p of pages) { const a = of(was.get(p.id), k), b = of(p, k); if (a) known = true; if (a && b && a !== b && !eq(a, b)) from = b; if (a && !b && !p.nodes.some((n) => n.id === a.id)) gone = true; }
    if (gone) pages = pages.map((p) => (of(p, k) ? { ...p, nodes: p.nodes.filter((n) => n.every !== k) } : p));
    else if (!known && !old.some((p) => of(p, k))) { const one = pages.map((p) => of(p, k)).find(Boolean); if (one && old.length) pages = pages.map((p) => (of(p, k) ? p : { ...p, nodes: [{ ...reId(one) }, ...p.nodes] })); }
    else if (from) { const src = from; pages = pages.map((p) => { const own = of(p, k); return !own || own === src ? p : { ...p, nodes: p.nodes.map((n) => (n === own ? { ...reId(src), id: own.id } : n)) }; }); }
  }
  return pages;
}

const laid = new WeakMap<Node, number>();
const mid = (n: Node) => n.y + n.h / 2;
const alike = (a: Page, b: Page) => a.w === b.w && a.h === b.h && eq(roomOf(a), roomOf(b));

function lay(d: Doc, was: Doc | null, board: string): Doc {
  const mineOf = (x: Doc) => x.pages.filter((p) => !p.loose && (p.board ?? x.boards?.[0].id) === board), mine = mineOf(d), old = was ? mineOf(was) : [], F = d.fields; if (!mine.length) return d;
  if (was && F === was.fields && mine.length === old.length && mine.every((p, i) => p === old[i])) return d;
  const before = new Map<string, { n: Node; page: string }>(); old.forEach((p) => p.nodes.forEach((n) => before.set(n.id, { n, page: p.id }))); const pages = was ? spread(mine, old) : mine, oldPage = new Map(old.map((p) => [p.id, p]));

  // What was put somewhere else goes between the ones it now lies between.
  const seq: { n: Placed; from: number }[] = [];
  pages.forEach((p, from) => {
    let order = p.nodes.filter(isBlock); if (was) {
      const moved = new Set(order.filter((n) => { const o = before.get(n.id); return !o || o.page !== p.id || Math.abs(o.n.y - n.y) > 0.01; }));
      for (const m of [...moved].sort((a, b) => mid(a) - mid(b))) { const i = order.indexOf(m), prev = order.slice(0, i).reverse().find((n) => !moved.has(n)), next = order.slice(i + 1).find((n) => !moved.has(n)), c = mid(m); if (Math.abs(m.y - (prev ? prev.y + prev.h : 0)) < 0.001) continue; if ((!prev || mid(prev) <= c + 0.01) && (!next || mid(next) >= c - 0.01)) continue; order = order.filter((n) => n !== m); const k = order.findIndex((n) => (!moved.has(n) || order.indexOf(n) < 0) && mid(n) > c); if (k < 0) order.push(m); else order.splice(k, 0, m); }
    }
    order.forEach((n) => seq.push({ n, from }));
  });
  if (!seq.length && !old.some((p) => p.nodes.some(isBlock))) return done(pages);

  const ids = new Set(seq.map((s) => s.n.id)), rests = new Map<string, Placed[]>(), leader = new Map<string, string>();
  for (const { n } of seq) { const r = n.block.run; if (!r || (before.size && !before.has(n.id) && before.has(r))) continue; const to = ids.has(r) ? r : leader.get(r); if (!to) { leader.set(r, n.id); continue; } if (to !== n.id) rests.set(to, [...(rests.get(to) ?? []), n]); }
  const later = new Set([...rests.values()].flat()), units = seq.filter((s) => !later.has(s.n)).map((s) => { const parts = [s.n, ...(rests.get(s.n.id) ?? [])]; return { parts, from: s.from, n: joinedUp(parts, before) }; });

  // Numbers count on by level. A deeper level begins again after a higher one.
  const counts: { no: number; sign: string }[][] = [[], []];
  for (const u of units) { const n = u.n; if (n.type !== 'text' || n.list === 'none') continue; const l = counts[isHead(n.block) ? 1 : 0], lv = Math.min(8, n.block.deep ?? Math.round((n.block.in ?? 0) / 18)); if (l.length > lv + 1) l.length = lv + 1; while (l.length < lv + 1) l.push({ no: 0, sign: '1' }); if (n.list !== 'number') continue; const c = l[lv]; c.no = n.block.start ?? c.no + 1;
    let own = '1'; const num = n.block.num, mark = num ? num.replace(/%(\d)([1aAiI])?/g, (_, a, k) => { if (+a === lv + 1) return (own = k ?? '1'); const up = l[+a - 1]; return up ? counted(k ?? up.sign, up.no || 1) : '1'; }) : n.mark; c.sign = own; if ((n.first ?? 1) !== c.no || mark !== n.mark) u.n = { ...n, first: c.no, mark }; }

  const sheets: { p: Page; put: Placed[] }[] = pages.map((p) => ({ p, put: [] })), here = () => sheets[at].p; let at = Math.max(0, pages.findIndex((p) => p.nodes.some(isBlock) || oldPage.get(p.id)?.nodes.some(isBlock))), top = 0, end = 0, left = 0, wide = 0, y = 0, gap = 0, any = false;
  const enter = () => { const [a, b, c, e] = roomOf(here()); top = y = a; end = here().h - c; left = e; wide = Math.max(24, here().w - e - b); gap = 0; any = false; };
  const blank = (like: Page): { p: Page; put: Placed[] } => ({ p: { ...like, id: uid('p'), name: 'Page 0', at: undefined, notes: undefined, src: undefined, nodes: like.nodes.filter((n) => n.every).map(reId) }, put: [] });
  const starts = new Set(units.filter((u) => u.n.block.fresh).map((u) => pages[u.from].id));
  const turn = (origin?: Page) => {
    const next = sheets[at + 1]; if (origin) { const i = sheets.findIndex((s) => s.p === origin); if (i > at) at = i; else { sheets.splice(at + 1, 0, blank(next && alike(next.p, origin) ? next.p : alike(here(), origin) ? here() : origin)); at++; } }
    else if (next && alike(next.p, here()) && !starts.has(next.p.id)) at++; else { sheets.splice(at + 1, 0, blank(here())); at++; } enter();
  };
  enter();
  const sized = (n: Placed): Placed => {
    let b = n.block; const o = before.get(n.id)?.n; if (o && o !== n && o.type === n.type && n.type === 'text' && Math.abs(o.w - n.w) > 0.5 && eq(o.block, n.block)) { const i = Math.max(0, Math.min(wide - 24, n.x - left)), r = Math.max(0, wide - i - n.w); b = { ...b, in: i > 0.5 ? i : undefined, right: r > 0.5 ? r : undefined }; }
    const x = left + (b.in ?? 0), w = Math.max(24, wide - (b.in ?? 0) - (b.right ?? 0)); if (n.type === 'text') { if (laid.get(n) === w && b === n.block && !formed(n.text)) return n; const q = fit({ ...n, x, w, auto: false, valign: 'top', block: b }, onPage(here().id, () => show(n.text, F))) as Placed; laid.set(q, w); return q; }
    let q: Node = n; if (n.type === 'table') { if (laid.get(n) !== w) { q = tableFit(n, w, F, o); laid.set(q, w); } } else if (b.is === 'rule') q = { ...n, w } as Node; else if (n.type !== 'group') { const k = Math.min(1, w / n.w, (end - top) / n.h); if (k < 0.999) q = { ...n, w: n.w * k, h: n.h * k } as Node; }
    const to = x + (b.align === 'center' ? (w - q.w) / 2 : b.align === 'right' ? w - q.w : 0); if (Math.abs(q.x - to) > 0.01) { const keep = laid.get(q); q = moveBy(q, to - q.x, 0); if (keep) laid.set(q, keep); } return q as Placed;
  };
  const put = (n: Placed) => { const q = Math.abs(n.y - y) > 0.004 ? (moveBy(n, 0, y - n.y) as Placed) : n, w = laid.get(n); if (w) laid.set(q, w); sheets[at].put.push(q); y += n.h; any = true; };
  /** The least of a block that should stand below a heading. */
  const least = (n: Placed) => (n.type === 'text' ? Math.min(n.h, n.size * n.line * 2) : n.type === 'table' ? (n.rows[0] ?? 0) + (n.head ? n.rows[1] ?? 0 : 0) : n.h);
  let first = true;
  units.forEach((u, i) => {
    if (u.n.block.fresh && !first) { if (any || pages[u.from] !== here()) turn(pages[u.from]); } let n = sized(u.n), part = 0; const lead = first || u.n.block.fresh ? n.block.before : 0; first = false; const id = u.n.id; let space = any ? gap + n.block.before : lead;
    if (any && isHead(n.block)) { let need = space + n.h, k = i + 1, last = n.block.after; for (; k < units.length && k < i + 5; k++) { const q = sized(units[k].n); if (q.block.fresh) break; need += last + q.block.before + (isHead(q.block) ? q.h : least(q)); last = q.block.after; if (!isHead(q.block)) break; } if (y + need > end + 0.5) { turn(); n = sized(u.n); space = 0; } }
    const give = (q: Placed) => { const old = u.parts[part], made = { ...q, id: part ? old?.id ?? uid() : id, ...(part && { block: { ...q.block, run: id } }) } as Placed; part++; y += space; const w = laid.get(q); if (w && q === n && part === 1) { if (made.id === q.id) put(q); else put(made); } else put(made); };
    for (let guard = 0; guard < 2000; guard++) {
      if (y + space + n.h <= end + 0.5) { give(n); break; }
      const cut = onPage(here().id, () => cutAt(n, end - y - space, F, !any)); if (cut) { give(cut[0]); n = cut[1]; const w0 = wide; turn(); space = 0; if (wide !== w0) n = sized(n); else if (n.type === 'text') n = { ...n, h: fit(n, n.text).h }; continue; }
      if (any) { turn(); n = part ? n : sized(u.n); space = 0; continue; } give(n); break;
    }
    gap = n.block.after;
  });

  const all = new Map<string, Placed>(); units.forEach((u) => u.parts.forEach((p) => all.set(p.id, p)));
  const made = sheets.flatMap(({ p, put: l }): Page[] => {
    const had = p.nodes.some(isBlock) || !!oldPage.get(p.id)?.nodes.some(isBlock), k = p.nodes.findIndex(isBlock), loose = p.nodes.filter((n) => !isBlock(n)); if (!l.length && had && sheets.some((s) => s.put.length) && !loose.some((n) => !n.every)) return [];
    const kept = l.map((n) => { const o = all.get(n.id); if (o && o !== n && eq(o, n)) { const w = laid.get(n); if (w) laid.set(o, w); return o; } return n; }), below = k < 0 ? loose.filter((n) => n.every) : p.nodes.slice(0, k), nodes = [...below, ...kept, ...loose.filter((n) => !below.includes(n))];
    return [nodes.length === p.nodes.length && nodes.every((n, i) => n === p.nodes[i]) ? p : { ...p, nodes }];
  });
  return done(made);

  function done(l: Page[]): Doc {
    l = l.map((p, i) => { const name = /^Page \d+$/.test(p.name) ? `Page ${i + 1}` : p.name; return name === p.name ? p : { ...p, name }; }); if (l.length === mine.length && l.every((p, i) => p === mine[i])) return d;
    const own = new Set(mine); let set = false; return { ...d, pages: d.pages.flatMap((p) => { if (!own.has(p)) return [p]; if (set) return []; set = true; return l; }) };
  }
}

/** Tables outside a written document whose rows follow their words. */
function grown(now: Doc, was: Doc | null): Doc {
  const old = was && now.fields === was.fields ? new Set(was.pages) : null, has = (l: Node[]): boolean => l.some((n) => (n.type === 'table' ? n.up !== undefined : n.type === 'group' && has(n.kids))); let hit = false;
  const pages = now.pages.map((p) => { if (old?.has(p) || !has(p.nodes)) return p; let more = false; const nodes = onPage(p.id, () => mapNodes(p.nodes, (n) => { if (n.type !== 'table') return n; const m = tallEnough(n, now.fields); if (m !== n) more = true; return m; })); if (!more) return p; hit = true; return { ...p, nodes }; }); return hit ? { ...now, pages } : now;
}
/** Lays every written document of a file again. `was` tells what was moved by hand; without it everything keeps its order. */
export function relay(now: Doc, was: Doc | null): Doc {
  if (!now.boards || (was && now.pages === was.pages && now.fields === was.fields && now.boards === was.boards)) return now; let d = was && now.pages === was.pages && now.fields === was.fields ? now : within(docBook(now, moment.t), () => grown(now, was)); for (const b of now.boards) if (b.kind === 'text') { const x = d; d = within(docBook(x, moment.t), () => lay(x, was, b.id)); } return d;
}
/** Where a layer is after its document was laid again: on another page, or in the part it was joined to. */
export function whereNow(d: Doc, was: Doc, id: string): { page: string; id: string } | undefined { for (const p of d.pages) if (p.nodes.some((n) => n.id === id)) return { page: p.id, id }; for (const p of was.pages) { const r = p.nodes.find((n) => n.id === id)?.block?.run; if (r && r !== id) return whereNow(d, was, r); } return undefined; }
/** Copies whose parts belong to one another, not to what they were copied from. */
export function copied(nodes: Node[]): Node[] { const m = new Map<string, string>(), l = nodes.map((n) => { const q = reId(n); m.set(n.id, q.id); return q; }); return l.map((n) => (n.block?.run ? { ...n, block: { ...n.block, run: m.get(n.block.run) } } : n)); }
