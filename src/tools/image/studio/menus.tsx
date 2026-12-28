import { useSyncExternalStore } from 'react';
import { askDxf } from '../../../studio/pattern/bring';
import { addBoard, boardOf, copyBoard, copyPage, dropPage, goBoard, newBook, newPage, newPattern, pageTo, pagesOf, patchBoard, removeBoard } from '../../../studio/boards';
import { hasClip, paste, selectAll } from '../../../studio/commands';
import { onPage, flattenPage } from '../../../studio/flatten';
import { GUIDES, MIRRORS, UNITS } from '../../../studio/guide';
import type { Page } from '../../../studio/model';
import { mergeAll, setGuides, sizePage, trimPage, turnPage } from '../../../studio/ops';
import { fitAll, fitPage } from '../../../studio/Stage';
import { edit, get, goTo, redo, set, setPage, timeline, undo } from '../../../studio/store';
import { LAYOUTS, addSlide, newSlides } from '../../../studio/deck';
import { present } from '../../../studio/present';
import { newWriting } from '../../../studio/write';
import { goSheet } from '../../../studio/sheet/look';
import { toast } from '../../../ui';
import type { Acts } from '../../media/Ctx';
import { adjustList } from './adjust';
import { setGuide, setMirror } from './drawing';
import { sheetIn } from '../../../studio/sheet/make';
import { sheetTabActs } from './sheet';

export const SIZES: [string, [string, number, number][]][] = [
  ['Paper', [['A3', 842, 1191], ['A4', 595, 842], ['A5', 420, 595], ['Letter', 612, 792], ['Business card', 241, 156]]], ['Screen', [['HD', 1920, 1080], ['4K', 3840, 2160], ['Phone', 390, 844], ['Tablet', 820, 1180], ['Link preview', 1200, 630]]], ['Social', [['Square', 1080, 1080], ['Portrait', 1080, 1350], ['Story', 1080, 1920], ['Banner', 1500, 500], ['Thumbnail', 1280, 720]]], ['Photo', [['3:2', 2400, 1600], ['4:3', 2400, 1800], ['10 × 15', 1200, 1800], ['Poster', 2400, 3600]]],
];
/** Every ready size, grouped, for a menu. */
const sizes = (go: (w: number, h: number, name: string) => void): Acts => SIZES.map(([g, l]) => ({ name: g, more: () => l.map(([name, w, h]) => ({ name, keys: `${w} × ${h}`, run: () => go(w, h, name) })) }));
const later = (f: () => void) => requestAnimationFrame(f);

/* ---------- what is being given a name ---------- */
let naming = ''; const hear = new Set<() => void>();
export const nameIt = (id: string) => { naming = id; hear.forEach((f) => f()); };
export const useNaming = () => useSyncExternalStore((f) => { hear.add(f); return () => hear.delete(f); }, () => naming);
/** Opens the name of a page where it stands, and brings it into view if it is not. */
export const namePage = (id: string) => { set({ page: id }); if (!document.querySelector(`.im-tag[data-page="${id}"]`)) fitPage(id); nameIt(id); };

/* ---------- pages ---------- */
export const deletePage = (id: string) => { const p = get().doc.pages.find((q) => q.id === id); if (!p || p.loose) return; dropPage(id); toast(`${p.name} is deleted. Ctrl Z brings it back.`); };
const steps = (): Acts => [{ name: 'Undo', keys: 'Ctrl Z', off: !get().past, run: undo }, { name: 'Redo', keys: 'Ctrl Y', off: !get().future, run: redo }];
const guides = (p: Page): Acts => [{ name: 'Drawing guide', more: () => [{ name: 'None', on: !p.draw, run: () => setGuide(null) }, ...GUIDES.map(([k, name]) => ({ name, on: p.draw?.kind === k, run: () => setGuide(k) }))] }, { name: 'Symmetry', more: () => [{ name: 'None', on: !p.mirror, run: () => setMirror(null) }, ...MIRRORS.map(([k, name]) => ({ name, on: p.mirror?.kind === k, run: () => setMirror(k) }))] }];
/** Everything one can do with a page. `at` is the place pressed, when it was pressed on the canvas. */
export const pageActs = (p: Page, rename?: () => void, at?: { x: number; y: number }): Acts => {
  if (p.loose) return canvasActs(at); if (sheetIn(p)) return sheetTabActs(p); const d = get().doc, b = boardOf(d, p.id), mates = pagesOf(d, b?.id).filter((q) => !q.loose), i = mates.findIndex((q) => q.id === p.id), on = (f: () => void) => () => { if (get().page !== p.id) set({ page: p.id, sel: [], mask: null }); f(); };
  return [
    { name: 'Rename', keys: 'F2', run: rename ?? (() => namePage(p.id)) }, { name: 'Show it whole', keys: 'Ctrl 0', run: () => fitPage(p.id) }, null,
    { name: 'Paste', keys: 'Ctrl V', off: !hasClip(), run: on(() => paste(undefined, at)) }, { name: 'Select all on it', keys: 'Ctrl A', off: !p.nodes.length, run: on(selectAll) }, ...(at ? steps() : []), null,
    b?.kind === 'slides' && { name: 'Present from here', run: () => { on(() => {})(); present(true); } }, b?.kind === 'slides' && { name: 'Leave out when presenting', on: p.skip, run: () => edit((o) => setPage(o, p.id, (q) => ({ ...q, skip: q.skip ? undefined : true }))) }, { name: `Duplicate ${b?.kind === 'slides' ? 'slide' : 'page'}`, run: () => { copyPage(p.id); } }, b?.kind !== 'slides' && { name: 'Add a page like it', run: on(() => { newPage(p.w, p.h, undefined, { bg: p.bg, margin: p.margin, cols: p.cols, bleed: p.bleed }); }) }, b?.kind === 'slides' && { name: 'Add a slide', more: () => LAYOUTS.map(([k, name]) => ({ name, run: () => { on(() => addSlide(k))(); later(() => fitPage()); } })) }, b?.kind !== 'slides' && { name: 'Add a page', more: () => sizes((w, h, name) => { on(() => newPage(w, h, undefined, { name }))(); later(() => fitPage()); }) },
    mates.length > 1 && { name: 'Order', more: () => [{ name: 'Earlier', off: i < 1, run: () => pageTo(p.id, b!.id, mates[i - 1]?.id) }, { name: 'Later', off: i > mates.length - 2, run: () => pageTo(p.id, b!.id, mates[i + 2]?.id) }, { name: 'To the start', off: i < 1, run: () => pageTo(p.id, b!.id, mates[0].id) }, { name: 'To the end', off: i > mates.length - 2, run: () => pageTo(p.id, b!.id) }] },
    (d.boards?.length ?? 0) > 1 && { name: 'Move to canvas', more: () => d.boards!.map((x) => ({ name: x.name, off: x.id === b?.id, run: () => { pageTo(p.id, x.id); later(() => fitAll()); } })) }, null,
    { name: 'Size', keys: `${Math.round(p.w)} × ${Math.round(p.h)}`, more: () => [{ name: 'Fit to what is on it', off: !p.nodes.length, run: on(trimPage) }, { name: 'Swap width and height', run: on(() => sizePage(p.h, p.w, 0, 0)) }, null, ...sizes((w, h) => on(() => sizePage(w, h, 0, 0))())] },
    { name: 'Turn', more: () => [{ name: 'To the right', run: on(() => turnPage(90)) }, { name: 'To the left', run: on(() => turnPage(-90)) }] },
    { name: 'Colour', more: () => [{ name: 'See-through', on: !p.bg, run: () => edit((o) => setPage(o, p.id, (q) => ({ ...q, bg: null }))) }, ...[...new Set(['#ffffff', '#000000', ...(d.swatches ?? ['#f4efe6', '#293132', '#e03131', '#f2aa00', '#3fc557', '#2450d6'])])].slice(0, 14).map((c) => ({ name: c, hue: c, on: p.bg === c, run: () => edit((o) => setPage(o, p.id, (q) => ({ ...q, bg: c }))) }))] },
    ...(at ? guides(p) : []), { name: 'Add an adjustment', more: () => (at && set({ sel: [] }), adjustList()) },
    { name: 'Flatten', off: !p.nodes.length && !p.src, more: () => ['To pixels', { name: 'The page into one picture', run: on(() => void flattenPage(p.id)) }, { name: 'Every layer into pixels', off: !p.nodes.length, run: () => onPage('pixels', p.id) }, 'To shapes', { name: 'All text into shapes', off: !p.nodes.length, run: () => onPage('text', p.id) }, { name: 'Everything but pictures into shapes', off: !p.nodes.length, run: () => onPage('shapes', p.id) }] }, null,
    { name: `Delete ${b?.kind === 'slides' ? 'slide' : 'page'}`, keys: 'Del', bad: true, off: d.pages.filter((q) => !q.loose).length < 2 && !d.boards, run: () => deletePage(p.id) },
  ];
};

/* ---------- canvases ---------- */
let view: Acts = []; /** The open canvas panel tells which of its parts can be switched. */
export const setView = (l: Acts) => { view = l; };
const flows = (id: string): Acts => { const b = get().doc.boards?.find((x) => x.id === id); return ([['free', 'Freely'], ['row', 'In a row'], ['column', 'In a column'], ['spread', 'As a booklet']] as const).map(([f, name]) => ({ name, on: (b?.flow ?? 'column') === f, run: () => patchBoard(id, { flow: f }) })); };
export const deleteBoard = (id: string) => { const l = get().doc.boards ?? [], b = l.find((x) => x.id === id); if (!b) return; if (l.length < 2) { toast('A file needs at least one canvas.'); return; } removeBoard(id); toast(`${b.name} is deleted. Ctrl Z brings it back.`); };
export const boardActs = (id: string, rename: () => void): Acts => { const d = get().doc, go = (f: () => void) => () => { goBoard(id); later(f); }; return [{ name: 'Rename', keys: 'F2', run: rename }, { name: 'Show it whole', keys: 'Ctrl 1', run: go(() => fitAll()) }, { name: 'Duplicate canvas', run: () => copyBoard(id) }, d.boards!.find((x) => x.id === id)?.kind === 'sheet' ? { name: 'Add a sheet', run: go(() => { newPage(1, 1); goSheet(get().page); }) } : d.boards!.find((x) => x.id === id)?.kind === 'slides' ? { name: 'Add a slide', more: () => LAYOUTS.map(([k, name]) => ({ name, run: go(() => { addSlide(k); later(() => fitPage()); }) })) } : { name: 'Add a page', more: () => sizes((w, h, name) => go(() => { newPage(w, h, undefined, { name }); later(() => fitPage()); })()) }, { name: 'Add a canvas', more: newCanvases }, 'Pages lie', ...flows(id), null, { name: 'Delete canvas', keys: 'Del', bad: true, off: d.boards!.length < 2, run: () => deleteBoard(id) }]; };
export const newCanvases = (): Acts => { const add = (k: 'pages' | 'sketch', s?: { w: number; h: number; n?: number }) => () => { addBoard(k, s); later(() => fitAll()); }; return [{ name: 'Document', keys: 'A4, written', run: () => { newWriting(); later(() => fitPage()); } }, { name: 'Spreadsheet', keys: 'rows and columns', run: () => { newBook(); later(() => goSheet(get().page)); } }, { name: 'Presentation', keys: '16 : 9 slides', run: () => { newSlides(); later(() => fitPage()); } }, { name: 'Sketchboard', keys: 'no edges', run: add('sketch') }, { name: 'Sewing pattern', keys: 'in centimetres', run: () => { newPattern(); later(() => fitAll()); } }, { name: 'Pattern from CLO or Marvelous', keys: 'a DXF file', run: () => askDxf(() => later(() => fitAll())) }, { name: 'Magazine', keys: '10 × A4', run: add('pages', { w: 595, h: 842, n: 10 }) }, { name: 'Carousel', keys: '5 × square', run: add('pages', { w: 1080, h: 1080, n: 5 }) }, { name: 'Screen', keys: '1920 × 1080', run: add('pages', { w: 1920, h: 1080, n: 1 }) }, { name: 'One page', keys: '1600 × 1000', run: add('pages', { w: 1600, h: 1000 }) }]; };
/** The canvas itself, around and between the pages. */
export const canvasActs = (at?: { x: number; y: number }): Acts => {
  const d = get().doc, b = boardOf(d, get().page), room = pagesOf(d, b?.id).find((q) => q.loose), on = (f: () => void) => () => { if (room && get().page !== room.id) set({ page: room.id, sel: [], mask: null }); f(); }, n = room?.nodes.length ?? 0;
  return [
    { name: 'Paste', keys: 'Ctrl V', off: !hasClip(), run: on(() => paste(undefined, at)) }, { name: 'Select all on the canvas', keys: 'Ctrl A', off: !n, run: on(selectAll) }, ...steps(), null,
    { name: 'Add a page here', more: () => sizes((w, h, name) => { newPage(w, h, at && { x: Math.round(at.x), y: Math.round(at.y) }, { name }); if (!at) later(() => fitPage()); }) }, { name: 'Add a canvas', more: newCanvases }, { name: 'Show everything', keys: 'Ctrl 1', run: () => fitAll() }, b && { name: 'Pages lie', more: () => flows(b.id) }, room && { name: 'Guides', more: () => guides(room) }, view.length > 0 && { name: 'View', more: () => view }, null,
    { name: 'Flatten', off: !n, more: () => ['To pixels', { name: 'Everything here into one picture', off: n < 2, run: on(mergeAll) }, { name: 'Every layer into pixels', run: () => onPage('pixels', room!.id) }, 'To shapes', { name: 'All text into shapes', run: () => onPage('text', room!.id) }, { name: 'Everything but pictures into shapes', run: () => onPage('shapes', room!.id) }] },
    b && { name: 'Rename canvas', run: () => nameIt(b.id) }, b && { name: 'Delete canvas', bad: true, off: d.boards!.length < 2, run: () => deleteBoard(b.id) },
  ];
};

/* ---------- lines, rulers and steps ---------- */
export const guideActs = (p: Page, k: 'x' | 'y', i: number): Acts => { const g = p.guides!, put = (v: number[]) => () => setGuides({ ...g, [k]: v }), max = k === 'x' ? p.w : p.h; return [{ name: k === 'x' ? 'Put it in the middle across' : 'Put it in the middle down', run: put(g[k].map((v, j) => (j === i ? max / 2 : v))) }, { name: 'Another one opposite', run: put([...g[k], max - g[k][i]]) }, { name: 'Same guides on every page here', run: () => edit((d) => ({ ...d, pages: d.pages.map((q) => (q.board === p.board && !q.loose ? { ...q, guides: g } : q)) })) }, null, { name: 'Delete', bad: true, run: put(g[k].filter((_, j) => j !== i)) }, { name: 'Delete all guides', bad: true, run: () => setGuides({ x: [], y: [] }) }]; };
export const rulerActs = (p: Page, hide: () => void): Acts => { const g = p.guides ?? { x: [], y: [] }, unit = get().doc.unit ?? 'px'; return ['Counts in', ...UNITS.map(([k, name]) => ({ name, on: unit === k, run: () => edit((d) => ({ ...d, unit: k })) })), null, !p.loose && { name: 'Guide down the middle', run: () => setGuides({ ...g, x: [...g.x, p.w / 2] }) }, !p.loose && { name: 'Guide across the middle', run: () => setGuides({ ...g, y: [...g.y, p.h / 2] }) }, { name: 'Delete all guides', off: !g.x.length && !g.y.length, run: () => setGuides({ x: [], y: [] }) }, null, { name: 'Hide the rulers', run: hide }]; };
export const historyActs = (i: number): Acts => { const { docs, now } = timeline(); return [{ name: i > now ? 'Go forward to here' : 'Go back to here', off: i === now, run: () => goTo(i) }, { name: 'Undo this step and those after it', off: i < 1 || i > now, run: () => goTo(i - 1) }, null, { name: 'Undo everything', off: !now, run: () => goTo(0) }, { name: 'Redo everything', off: now === docs.length - 1, run: () => goTo(docs.length - 1) }]; };
