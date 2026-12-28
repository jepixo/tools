import { onPage, setHome, type Book, type Prop, type Sheet, type Thing, type V } from '../tools/media/links';
import { counted } from '../tools/video/numbers';
import { dialsIn, labelOf, named, nodeValue, type ColourNode } from '../tools/video/nodes';
import type { Fn, Fns, Keys } from '../tools/media/keys';
import { boxOf, mapNodes, walk, type Doc, type Node, type Page } from './model';
import { highOf, show } from './sheet/formula';
import { channel, channels, dialNow, moment } from './time';

/** Everything a formula can find in a document: its fields, tables, pages and layers with all of their dials. */
interface Graph { nodes?: ColourNode[]; comp?: ColourNode[]; nums?: ColourNode[]; keys?: Keys; fns?: Fns; drives?: Record<string, string> }
/** The dials of the effects and number nodes something carries, and what its number nodes give, as `o:` and their id. */
export function graphProps(x: Graph): Prop[] {
  const l: Prop[] = [], names = new Set<string>(), one = (s: string) => { let k = s, i = 2; while (names.has(k)) k = `${s} ${i++}`; names.add(k); return k; };
  for (const list of [x.nodes, x.comp, x.nums]) for (const n of list ?? []) { const own = one(labelOf(n, list!)); if (list === x.nums) l.push({ id: `o:${n.id}`, name: own }); for (const d of dialsIn(n)) { const id = named(n.id, d.id); if (d.few && !(d.id in n.v) && !x.keys?.[id] && !x.fns?.[id]) continue; l.push({ id, name: `${own}: ${d.name}`, unit: d.unit, dial: true }); } }
  return l;
}
/** What is only known while pages are shown: how often and which way one came, and what was tapped. */
export interface Live { /** Of the page that is up. */ next: number; back: number; link: number; from: string; came: string; state: string; /** Of every page, by its id. */ visits: Map<string, number>; /** Of every layer. */ taps: Map<string, number>; page: string }
const lives = new WeakMap<Doc, Live>(), STILL: Live = { next: 0, back: 0, link: 0, from: '', came: 'start', state: '', visits: new Map(), taps: new Map(), page: '' };
/** Gives a document, a copy made for showing it, what only a showing knows. */
export const enliven = (d: Doc, l: Live): Doc => { lives.set(d, l); return d; };
const liveThing = (d: Doc) => (name: string): Thing | undefined => {
  const l = lives.get(d) ?? STILL, k = name.toLowerCase(), one = (it: V, more: Record<string, V> = {}): Thing => ({ id: `~${k}`, name: k, kind: 'show', main: 'it', props: () => ['it', ...Object.keys(more)].map((id) => ({ id, name: id })), read: (id) => (id === 'it' ? it : more[id]) });
  return k === 'visits' ? one(l.visits.get(l.page) ?? 1, { next: l.next, back: l.back, link: l.link }) : k === 'from' ? one(l.from) : k === 'came' ? one(l.came) : k === 'state' ? one(l.state) : undefined;
};
const inks = (n: Node, of: 'fill' | 'stroke') => { const l = 'rgb'.split('').map((k) => channel(`${of}.${k}`)!.get(n)); return l.some((v) => v === undefined) ? n[of] ?? '' : l; };
export const layerProps = (n: Node): Prop[] => [
  ...(n.type === 'text' ? [{ id: 'text', name: 'Text' }] : n.type === 'field' ? [{ id: 'value', name: 'Value' }] : []),
  ...(n.type === 'group' ? (['x', 'y', 'w', 'h'] as const).map((id) => ({ id, name: channel(id)!.name, unit: 'px' })) : []),
  ...channels(n).map((c) => ({ id: c.id, name: c.name, unit: c.unit, dial: true })), ...(n.fill ? [{ id: 'fill', name: 'Colour' }] : []), ...(n.stroke ? [{ id: 'stroke', name: 'Outline colour' }] : []), { id: 'shown', name: 'Is visible' }, ...graphProps(n),
];
/** One property of a layer at a moment, in the units that are shown. */
export function readLayer(d: Doc, p: Page, n: Node, id: string, t: number, tag = ''): V | undefined {
  if (id === 'text' && n.type === 'text') return onPage(tag + p.id, () => show(n.text, d.fields)); if (id === 'value' && n.type === 'field') return n.value; if (id === 'shown') return !n.hidden;
  const at = p.time ? Math.min(t, p.time.len) : t; const now = (k: string) => { const c = channel(k), v = dialNow(n, k, at, !!p.time); return v === undefined ? undefined : v * (c?.scale ?? 1); };
  if (id === 'fill' || id === 'stroke') { const raw = inks(n, id); return typeof raw === 'string' ? raw : `#${'rgb'.split('').map((k, i) => Math.round(now(`${id}.${k}`) ?? raw[i]!).toString(16).padStart(2, '0')).join('')}`; }
  if (n.type === 'group' && (id === 'x' || id === 'y' || id === 'w' || id === 'h')) return boxOf(n)[id];
  const wire = n.drives?.[id], from = id.startsWith('o:') ? id.slice(2) : wire; if (from) { const v = counted(n.nums ?? [], n.drives ?? {}, at, (q, k) => dialNow(n, named(q.id, k), at, !!p.time) ?? nodeValue(q, k))(from); if (v !== undefined) return v; if (!wire) return undefined; }
  return now(id);
}
/** Only what says how long a page is, and what it is called. */
const pageProps: Prop[] = [{ id: 'number', name: 'Number' }, { id: 'w', name: 'Width' }, { id: 'h', name: 'Height' }, { id: 'len', name: 'Length in seconds' }];
export const tablesIn = (d: Doc, here?: string) => (name: string): Sheet | undefined => { const k = name.toLowerCase(); const own = d.pages.find((p) => p.id === here)?.board, near = (p?: Page) => (!p ? -1 : p.id === here ? 2 : p.board === own ? 1 : 0); let hit: Sheet | undefined, best = -1; for (const p of d.pages) walk(p.nodes, (n) => { if (n.type === 'table' && n.name.toLowerCase() === k && near(p) > best) { best = near(p); hit = { cells: n.cells, where: p.id, endless: n.sheet }; highOf.set(n.cells, n.rows); } }); if (!hit) { const l = d.pages.filter((q) => q.name.toLowerCase() === k), p = l.find((q) => q.board === own) ?? l[0], t = p?.nodes.find((n) => n.type === 'table'); if (t?.type === 'table') { hit = { cells: t.cells, where: p!.id, endless: t.sheet }; highOf.set(t.cells, t.rows); } } return hit; };
const TAPS: Prop[] = [{ id: 'taps', name: 'Taps' }], VISITS: Prop[] = [{ id: 'visits', name: 'Visits' }];
/** The layers of a document, its pages last. `of` turns the time of the file into its own. */
export function thingsOf(d: Doc, of: () => number, tag = ''): Thing[] {
  const l: Thing[] = [], groups: Thing[] = [], live = lives.get(d) ?? STILL;
  for (const p of d.pages) { const where = { id: tag + p.id, name: p.name }; walk(p.nodes, (n) => { l.push({ id: tag + n.id, name: n.name, kind: n.type, where, props: () => layerProps(n), read: (id) => (id === 'taps' ? live.taps.get(n.id) ?? 0 : readLayer(d, p, n, id, of(), tag)), also: () => TAPS, main: n.type === 'text' ? 'text' : n.type === 'field' ? 'value' : undefined, fns: () => n.fns }); });
    groups.push({ id: tag + p.id, name: p.name, kind: 'page', props: () => pageProps, also: () => VISITS, read: (id) => (id === 'visits' ? live.visits.get(p.id) ?? 0 : id === 'number' ? d.pages.indexOf(p) + 1 : id === 'len' ? p.time?.len ?? 0 : id === 'w' ? p.w : id === 'h' ? p.h : undefined) }); }
  return [...l, ...groups];
}
/** The document after a dial of one of its layers was given other functions, on whichever page it is. */
export const withFns = (d: Doc, id: string, dial: string, l: Fn[] | undefined): Doc => ({ ...d, pages: d.pages.map((p) => { const nodes = mapNodes(p.nodes, (n) => { if (n.id !== id) return n; const fns = { ...n.fns }; if (l?.length) fns[dial] = l; else delete fns[dial]; return { ...n, fns: Object.keys(fns).length ? fns : undefined }; }); return nodes === p.nodes ? p : { ...p, nodes }; }) });
const had = new WeakMap<Doc, Map<number, Book>>();
/** The book of a document at a moment. The last few moments are kept, so what was worked out stays. */
export function docBook(d: Doc, t: number): Book {
  let m = had.get(d); if (!m) had.set(d, (m = new Map())); let b = m.get(t); if (b) return b; if (m.size > 7) m.delete(m.keys().next().value!);
  let list: Thing[] | undefined; b = { of: d, by: 'doc', time: t, fields: d.fields, sheet: (name, here) => tablesIn(d, here)(name), things: () => (list ??= thingsOf(d, () => t)), also: liveThing(d), leaf: (id) => { const p = d.pages.find((q) => q.id === id), l = d.pages.filter((q) => !q.loose && q.board === p?.board); return { no: Math.max(1, l.indexOf(p!) + 1), of: Math.max(1, l.length) }; }, at: (x) => docBook(d, x) }; m.set(t, b); return b;
}
/** The open document at the moment that is drawn. */
export const homeBook = (doc: () => Doc) => setHome(() => docBook(doc(), moment.live));
