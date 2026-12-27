import { boardOf, pagesOf } from '../boards';
import { walk, type Doc } from '../model';

/** The kinds of file that hold words, not looks. What writes them loads only when asked for. */
export const WORDY = { docx: ['Word', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'], md: ['Markdown', 'text/markdown'], html: ['HTML', 'text/html'], rtf: ['RTF', 'application/rtf'], txt: ['Text', 'text/plain'] } as const;
export type Wordy = keyof typeof WORDY;
export const WORDS = Object.keys(WORDY) as Wordy[];
export const isWordy = (f: string): f is Wordy => f in WORDY;
/** The kinds that hold slides. */
export const SLIDES = { pptx: ['PowerPoint', 'application/vnd.openxmlformats-officedocument.presentationml.presentation'] } as const;
export type Slides = keyof typeof SLIDES;
export const isSlides = (f: string): f is Slides => f in SLIDES;
/** The kinds that hold tables. */
export const GRIDS = { xlsx: 'Excel', csv: 'CSV' } as const;
export type Gridded = keyof typeof GRIDS;
export const isGridded = (f: string): f is Gridded => f in GRIDS;
export function hasTables(d: Doc, page: string): boolean { let y = false; for (const p of pagesOf(d, boardOf(d, page)?.id)) if (!y) walk(p.nodes, (n) => { if (!n.hidden && n.type === 'table') y = true; }); return y; }
/** If this canvas has words that can be saved as words. A picture of a page has none. */
export function hasWords(d: Doc, page: string): boolean { let y = false; for (const p of pagesOf(d, boardOf(d, page)?.id)) if (!y) walk(p.nodes, (n) => { if (!n.hidden && ((n.type === 'text' && n.text.trim()) || n.type === 'table')) y = true; }); return y; }
