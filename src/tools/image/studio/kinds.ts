import { GRIDS, SLIDES, WORDS, type Gridded, type Slides } from '../../../studio/io/wordy';
import { CATEGORY_HUE } from '../../../app/ToolIcon';
import { bookOf, withBoards } from '../../../studio/boards';
import { deckOf } from '../../../studio/deck';
import type { Format } from '../../../studio/io/files';
import { newMirror } from '../../../studio/guide';
import { writingOf } from '../../../studio/write';
import { make, type Board, type Doc, type Mode, type Page } from '../../../studio/model';
import { startReel } from '../../../studio/play';
import { curPage, edit, get, newDoc, setPage, type Tool } from '../../../studio/store';
import type { Space } from '../../media/panes';
import { ship, shipPdf, shipVector } from './spaces';

/** Where a tool of its own lands: its workspace, its tool in hand and what is open on a phone. */
export interface Scope { space: string; tool?: Tool; sheet?: string; sign?: boolean; tools?: string; /** Where it differs from the studio it opens: what it begins with, and where its open file is kept. */ own?: Partial<Kind>; /** What is made ready on a new page before the first stroke. */ begin?: () => void; /** The tool stays in hand when a file is opened. */ stay?: boolean }
/** One studio serves pictures, documents and drawings. This is what tells them apart. */
export interface Kind { id: Mode; hue: string; blank: () => Doc; ship: () => Space[]; /** Where the workspaces are kept. */ spaces: string; /** Where the open file is kept, and where the one before it. */ slot: string; aside: string; /** Older files of the same kind. */ old: string; /** The tools shown while nothing is selected. */ tools?: string; formats: Format[]; whole: boolean; scale: number; scopes: Record<string, Scope> }
const page = (w: number, h: number, name: string) => withBoards(newDoc('Untitled', [make.page(w, h, name, { margin: 0 })]));
/** A studio of its own over the same engine, which begins with a canvas of its kind. */
const own = (slot: string, hue: string, tools: string, start: () => { board: Board; pages: Page[] }): Partial<Kind> => ({ hue, tools, slot: `${slot}-canvas`, old: `${slot}-canvas`, aside: `${slot}-before`, blank: () => { const { board, pages } = start(); return { ...newDoc('Untitled', pages), boards: [board] }; } });
const PX: Format[] = ['png', 'jpeg', 'webp', 'avif'], RARE: Format[] = ['tiff', 'gif', 'psd', 'bmp', 'ico', 'icns', 'tga', 'qoi', 'pnm'];
export const KINDS_OF: Record<Mode, Kind> = {
  image: { id: 'image', hue: CATEGORY_HUE.Images, blank: () => page(1600, 1000, 'Page 1'), ship, spaces: 'jpxo_image_spaces', slot: 'canvas', aside: 'canvas-before', old: 'image', formats: [...PX, 'pdf', 'svg', ...RARE, 'jpxo'], whole: false, scale: 1,
    scopes: { draw: { space: 'drawing', tool: 'brush', stay: true }, retouch: { space: 'photoshop', tool: 'heal', stay: true }, text: { space: 'studio', tool: 'text', stay: true }, mandala: { space: 'drawing', tool: 'brush', begin: () => edit((d) => setPage(d, get().page, (p) => ({ ...p, mirror: { ...newMirror('kaleido', { x: 0, y: 0, w: p.w, h: p.h }), n: 8 } }))) }, animate: { space: 'motion', tool: 'brush', begin: () => { if (!curPage().nodes.some((n) => n.type === 'group' && n.reel)) startReel(); } } } },
  pdf: {
    id: 'pdf', hue: CATEGORY_HUE.PDF, blank: () => withBoards(newDoc('Untitled', [make.page()]), 'pdf'), ship: shipPdf, spaces: 'jpxo_pdf_spaces', slot: 'pdf-canvas', aside: 'pdf-before', old: 'pdf', tools: 'pdf', formats: ['pdf', ...PX, 'svg', 'tiff', 'psd', ...WORDS, ...Object.keys(GRIDS) as Gridded[], ...Object.keys(SLIDES) as Slides[], 'jpxo'], whole: true, scale: 2,
    scopes: { read: { space: 'read', sheet: 'read', tools: 'reading' }, draw: { space: 'mark', tool: 'pencil', tools: 'mark' }, highlight: { space: 'mark', tool: 'highlight', tools: 'mark' }, text: { space: 'edit', tool: 'text' }, whiteout: { space: 'cover', tool: 'whiteout', tools: 'cover' }, redact: { space: 'cover', tool: 'redact', tools: 'cover' }, sign: { space: 'sign', sign: true, tools: 'signing' }, fill: { space: 'forms', sheet: 'fields', tools: 'forms' },
      write: { space: 'write', tools: 'write', own: own('write', CATEGORY_HUE.Text, 'write', () => writingOf()) }, sheets: { space: 'sheets', tools: 'sheet', own: own('sheet', CATEGORY_HUE.Calculators, 'sheet', () => bookOf()) }, slides: { space: 'slides', tools: 'slides', own: own('slides', CATEGORY_HUE.Images, 'slides', () => deckOf()) } },
  },
  vector: { id: 'vector', hue: CATEGORY_HUE.Images, blank: () => page(1000, 1000, 'Artboard'), ship: shipVector, spaces: 'jpxo_vector_spaces', slot: 'vector-canvas', aside: 'vector-before', old: 'vector', tools: 'vector', formats: ['svg', 'pdf', ...PX, 'tiff', 'psd', 'ico', 'icns', 'gif', 'jpxo'], whole: false, scale: 2, scopes: {} },
};
