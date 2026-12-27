import { make, uid, type Board, type Node, type Page, type TextNode } from './model';
import { boardOf, loosePage, newPage, pagesOf } from './boards';
import { curPage, edit, get, type State } from './store';

/** Presentations: a canvas on which every page is a slide. */
export const SLIDE = { w: 960, h: 540 };
/** The kinds of slide one can begin with. */
export const LAYOUTS = [['title', 'Title'], ['content', 'Title and text'], ['two', 'Two columns'], ['picture', 'Text and picture'], ['section', 'Section'], ['blank', 'Blank']] as const;
export type Layout = (typeof LAYOUTS)[number][0];
/** What stands on a new slide. The places for words are empty: what they ask for shows while working, never in what is handed out. */
export function laidOut(kind: Layout, w = SLIDE.w, h = SLIDE.h): Node[] {
  const k = Math.min(w / SLIDE.w, h / SLIDE.h), X = w / SLIDE.w, Y = h / SLIDE.h;
  const say = (x: number, y: number, W: number, H: number, name: string, hint: string, size: number, p: Partial<TextNode> = {}) => make.text({ x: x * X, y: y * Y, w: W * X, h: H * Y }, '', { name, hint, size: size * k, auto: false, line: 1.15, ...p });
  const title = (q: Partial<TextNode> = {}) => say(56, 36, 848, 64, 'Title', 'Add a title', 38, { weight: 700, valign: 'middle', ...q }), points = (x: number, W: number, name = 'Text') => say(x, 124, W, 360, name, 'Add text', 22, { list: 'bullet', line: 1.4 });
  if (kind === 'title') return [say(96, 150, 768, 120, 'Title', 'Add a title', 56, { weight: 700, align: 'center', valign: 'bottom' }), say(96, 288, 768, 60, 'Subtitle', 'Add a subtitle', 24, { align: 'center', fill: '#5c676a' })];
  if (kind === 'section') return [say(56, 190, 848, 90, 'Title', 'Add a title', 48, { weight: 700, valign: 'bottom' }), say(56, 292, 848, 60, 'Text', 'Add text', 22, { fill: '#5c676a' })];
  if (kind === 'content') return [title(), points(56, 848)]; if (kind === 'two') return [title(), points(56, 412, 'Left'), points(492, 412, 'Right')];
  if (kind === 'picture') return [title(), points(56, 412), make.image({ x: 492 * X, y: 124 * Y, w: 412 * X, h: 360 * Y }, '', { name: 'Picture', hint: 'Add a picture' })]; return [];
}
export const slide = (kind: Layout, name: string, p: Partial<Page> = {}): Page => { const w = p.w ?? SLIDE.w, h = p.h ?? SLIDE.h; return make.page(w, h, name, { margin: 0, nodes: laidOut(kind, w, h), ...p }); };
/** A new presentation, with its first slide. */
export function deckOf(name = 'Slides'): { board: Board; pages: Page[] } { const id = uid('b'); return { board: { id, name, flow: 'column', kind: 'slides' }, pages: [slide('title', 'Slide 1', { board: id }), loosePage(id)] }; }
export function newSlides() { const no = (get().doc.boards ?? []).filter((b) => b.kind === 'slides').length + 1, { board, pages } = deckOf(`Slides${no > 1 ? ` ${no}` : ''}`); edit((d) => ({ ...d, boards: [...(d.boards ?? []), board], pages: [...d.pages, ...pages] }), '', { page: pages[0].id, sel: [], mask: null, cell: null }); return board.id; }
/** Adds a slide after the one worked on, as large and as coloured as that one. */
export function addSlide(kind: Layout = 'content', more: Partial<Page> = {}) { const s = get(), b = boardOf(s.doc, s.page), l = pagesOf(s.doc, b?.id).filter((p) => !p.loose), cur = curPage(), was = cur.loose ? l.at(-1) : cur, w = was?.w ?? SLIDE.w, h = was?.h ?? SLIDE.h; return newPage(w, h, undefined, { name: `Slide ${l.length + 1}`, margin: 0, bg: was?.bg ?? '#ffffff', ...more, nodes: laidOut(kind, w, h) }); }
/** Whether the page in hand is a slide. */
export const onSlides = (s: State = get()) => boardOf(s.doc, s.page)?.kind === 'slides';
