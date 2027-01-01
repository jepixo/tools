import React from 'react';
import { IconPresentation, IconListDetails, IconMathFunction, IconBook2, IconForms, IconSignature, IconAdjustments, IconPlayerPlay, IconTypography, IconAdjustmentsHorizontal, IconScribble, IconBrush, IconChartHistogram, IconColorSwatch, IconDownload, IconFiles, IconFrame, IconHistory, IconKeyframes, IconLibraryPhoto, IconListTree, IconSitemap, IconPalette, IconRuler2, IconShadow } from '@tabler/icons-react';
import { CATEGORY_HUE, HUE } from '../../../app/ToolIcon';
import { COLOUR_EDITORS, LooksBody, LooksHead } from '../../video/colour';
import { ScopesBody, ScopesHead } from '../../video/Scopes';
import { leaf, leavesOf, split, type Editor, type PaneProps, type Space } from '../../media/panes';
import { useStudio } from '../../video/studio';
import { CanvasHead, CanvasPane } from './Canvas';
import { Library, MovesPane, WordsPane } from './library';
import { Chain } from './chain';
import { History, Outliner, Pages } from './lists';
import { BrushPane } from './brushes';
import { StrokePane } from './inkpane';
import { Timeline } from './timeline';
import { GuidePane } from './drawing';
import { FieldsPane, ReadPane, SignPane } from './papers';
import { ContentsPane } from './writing';
import { Colour, ExportPane, Light, Properties, StylesPane } from './settings';
import { BuildsPane } from './builds';
import { FormulasBody } from '../../media/formulas';

/** The colour panels of the video studio, on the layer that is selected. */
const onLayer = (e: Editor): Editor => { const Body = e.Body; return { ...e, group: 'Colour and effects', Body: (p: PaneProps) => (useStudio().sel ? <Body {...p} /> : <p className="ms-note im-none">Select a layer to work on it here.</p>) }; };
const { yellow, blue, green } = HUE, red = CATEGORY_HUE.Images;
export const EDITORS: Record<string, Editor> = {
  canvas: { name: 'Canvas', group: 'File', icon: IconFrame, hue: red, Head: CanvasHead, Body: CanvasPane },
  outliner: { name: 'Layers', group: 'File', icon: IconListTree, hue: yellow, Body: Outliner }, pages: { name: 'Pages', group: 'File', icon: IconFiles, hue: yellow, Body: Pages },
  library: { name: 'Library', group: 'File', icon: IconLibraryPhoto, hue: yellow, Body: Library }, history: { name: 'History', group: 'File', icon: IconHistory, hue: yellow, Body: History }, export: { name: 'Export', group: 'File', icon: IconDownload, hue: yellow, Body: ExportPane },
  builds: { name: 'Presenting', group: 'Settings', icon: IconPresentation, hue: red, Body: BuildsPane }, formulas: { name: 'Formulas', group: 'Settings', icon: IconMathFunction, hue: red, Body: FormulasBody },
  contents: { name: 'Contents', group: 'Documents', icon: IconListDetails, hue: green, Body: ContentsPane }, fields: { name: 'Form and labels', group: 'Documents', icon: IconForms, hue: green, Body: FieldsPane }, read: { name: 'Read and find', group: 'Documents', icon: IconBook2, hue: green, Body: ReadPane }, sign: { name: 'Sign', group: 'Documents', icon: IconSignature, hue: green, Body: SignPane },
  props: { name: 'Properties', group: 'Settings', icon: IconAdjustments, hue: red, Body: Properties }, light: { name: 'Light and colour', group: 'Settings', icon: IconAdjustmentsHorizontal, hue: red, Body: Light }, styles: { name: 'Styles', group: 'Settings', icon: IconShadow, hue: red, Body: StylesPane }, words: { name: 'Text styles', group: 'Settings', icon: IconTypography, hue: red, Body: WordsPane }, moves: { name: 'Animate', group: 'Settings', icon: IconPlayerPlay, hue: red, Body: MovesPane }, colour: { name: 'Colours', group: 'Settings', icon: IconPalette, hue: red, Body: Colour }, brush: { name: 'Brush', group: 'Settings', icon: IconBrush, hue: red, Body: BrushPane }, stroke: { name: 'Brush and steps', group: 'Settings', icon: IconScribble, hue: red, Body: StrokePane }, time: { name: 'Timeline', group: 'File', icon: IconKeyframes, hue: red, Body: Timeline }, guides: { name: 'Drawing guides', group: 'Settings', icon: IconRuler2, hue: red, Body: GuidePane },
  ...Object.fromEntries(Object.entries(COLOUR_EDITORS).map(([k, e]) => [k, onLayer(e)])),
  looks: onLayer({ name: 'Looks', group: 'Colour', icon: IconColorSwatch, hue: blue, Head: LooksHead, Body: LooksBody }),
  ...(COLOUR_EDITORS.track && { track: { ...COLOUR_EDITORS.track, Head: undefined, group: 'Colour and effects', Body: () => <p className="ms-note im-none">Tracking follows something through filmed footage, and a layer here is a single picture, so there is nothing to follow. To make a layer move, open the Timeline.</p> } }),
  chain: { name: 'Layer nodes', group: 'Colour and effects', icon: IconSitemap, hue: green, Body: Chain },
  scopes: { name: 'Scopes', group: 'Colour and effects', icon: IconChartHistogram, hue: green, Head: ScopesHead, Body: ScopesBody },
};
void blue;
const col = (...l: [number, ReturnType<typeof leaf>][]): ReturnType<typeof split> | ReturnType<typeof leaf> => l.length === 1 ? l[0][1] : split('y', l[0][0], l[0][1], col(...l.slice(1)));
/** Workspaces to start with. Each one lays things out as people know them from elsewhere. */
/** Layers and the outliner were two panels once. */
export const mend = (l: ReturnType<typeof leaf>): ReturnType<typeof leaf> => (l.kind === 'layers' ? { ...l, kind: 'outliner', opt: { ...l.opt, scope: 'page' } } : l);
/** Takes the second of the two out where both were open. */
export const renew = (s: Space): Space => { type At = Space['root']; const all = leavesOf(s.root); if (!all.some((l) => l.kind === 'layers') || !all.some((l) => l.kind === 'outliner')) return s; let done = false; const go = (n: At): At | null => { if ('kind' in n) { if (n.kind === 'outliner' && !done) { done = true; return null; } return n; } const a = go(n.a), b = go(n.b); return a && b ? { ...n, a, b } : a ?? b; }; return { ...s, root: go(s.root) ?? s.root }; };
export const ship = (): Space[] => [
  { id: 'studio', name: 'Studio', root: split('x', 0.17, leaf('library', { tab: 'parts' }), split('x', 0.73, leaf('canvas'), col([0.5, leaf('props')], [1, leaf('outliner')]))) },
  { id: 'photoshop', name: 'Photoshop', root: split('x', 0.77, leaf('canvas', { tools: 'photo', rulers: true }), col([0.3, leaf('colour')], [0.45, leaf('props')], [1, leaf('outliner', { scope: 'page' })])) },
  { id: 'drawing', name: 'Drawing', root: split('x', 0.2, leaf('brush'), split('x', 0.77, leaf('canvas', { tools: 'photo' }), col([0.34, leaf('colour')], [0.45, leaf('guides')], [1, leaf('outliner', { scope: 'page' })]))) },
  { id: 'illustrator', name: 'Illustrator', root: split('x', 0.77, leaf('canvas', { tools: 'vector' }), col([0.5, leaf('props')], [0.36, leaf('colour')], [1, leaf('outliner', { small: true, scope: 'page' })])) },
  { id: 'indesign', name: 'InDesign', root: split('x', 0.14, leaf('pages'), split('x', 0.74, leaf('canvas', { tools: 'layout', rulers: true }), col([0.62, leaf('props')], [1, leaf('outliner', { small: true, scope: 'page' })]))) },
  { id: 'lightroom', name: 'Lightroom', root: split('x', 0.17, col([0.6, leaf('looks')], [1, leaf('history')]), split('x', 0.73, split('y', 0.8, leaf('canvas', { tools: 'light', noopts: false, clean: true }), leaf('library', { tab: 'media' })), col([0.24, leaf('scopes')], [1, leaf('light')]))) },
  { id: 'canva', name: 'Canva', root: split('x', 0.23, leaf('library', { tab: 'pages' }), split('x', 0.86, leaf('canvas', { tools: 'simple', side: 'bottom', clean: true }), leaf('pages'))) },
  { id: 'motion', name: 'Motion', root: split('x', 0.79, split('y', 0.62, leaf('canvas'), leaf('time')), col([0.6, leaf('props')], [1, leaf('outliner', { scope: 'page' })])) },
  { id: 'nodes', name: 'Nodes', root: split('x', 0.17, leaf('outliner', { scope: 'page' }), split('x', 0.76, split('y', 0.46, leaf('canvas'), split('y', 0.45, leaf('chain'), leaf('nodes'))), col([0.5, leaf('effects')], [1, leaf('node')]))) },
];
/** The same for documents. */
export const shipPdf = (): Space[] => [
  { id: 'edit', name: 'Edit', root: split('x', 0.13, leaf('pages'), split('x', 0.75, leaf('canvas', { tools: 'pdf' }), col([0.62, leaf('props')], [1, leaf('outliner', { small: true, scope: 'page' })]))) },
  { id: 'write', name: 'Write', root: split('x', 0.17, col([0.5, leaf('contents')], [1, leaf('pages')]), split('x', 0.76, leaf('canvas', { tools: 'write' }), leaf('props'))) },
  { id: 'sheets', name: 'Sheets', root: split('x', 0.82, leaf('canvas', { tools: 'sheet' }), col([0.62, leaf('props')], [1, leaf('outliner', { small: true })])) },
  { id: 'slides', name: 'Slides', root: split('x', 0.14, leaf('pages'), split('x', 0.74, split('y', 0.76, leaf('canvas', { tools: 'slides' }), split('x', 0.6, leaf('time'), leaf('builds'))), col([0.62, leaf('props')], [1, leaf('library', { tab: 'moves' })]))) },
  { id: 'read', name: 'Read', root: split('x', 0.13, leaf('pages'), split('x', 0.75, leaf('canvas', { tools: 'reading', clean: true }), leaf('read'))) },
  { id: 'mark', name: 'Mark up', root: split('x', 0.13, leaf('pages'), split('x', 0.77, leaf('canvas', { tools: 'mark', clean: true }), col([0.55, leaf('props')], [1, leaf('colour')]))) },
  { id: 'sign', name: 'Sign', root: split('x', 0.13, leaf('pages'), split('x', 0.77, leaf('canvas', { tools: 'signing', clean: true }), col([0.42, leaf('sign')], [1, leaf('props')]))) },
  { id: 'forms', name: 'Forms', root: split('x', 0.13, leaf('pages'), split('x', 0.72, leaf('canvas', { tools: 'forms', clean: true }), col([0.6, leaf('fields')], [1, leaf('props')]))) },
  { id: 'cover', name: 'Redact', root: split('x', 0.13, leaf('pages'), split('x', 0.75, leaf('canvas', { tools: 'cover', clean: true }), col([0.5, leaf('read')], [1, leaf('outliner', { small: true, scope: 'page' })]))) },
  { id: 'pages', name: 'Pages', root: split('x', 0.45, leaf('pages'), split('x', 0.62, leaf('canvas', { tools: 'reading', clean: true }), leaf('props'))) },
  { id: 'design', name: 'Design', root: split('x', 0.17, leaf('library', { tab: 'parts' }), split('x', 0.73, leaf('canvas', { tools: 'layout', rulers: true }), col([0.55, leaf('props')], [1, leaf('outliner')]))) },
];
/** And for drawings made of lines. */
export const shipVector = (): Space[] => [
  { id: 'draw', name: 'Draw', root: split('x', 0.77, leaf('canvas', { tools: 'vector' }), col([0.5, leaf('props')], [0.42, leaf('colour')], [1, leaf('outliner', { small: true, scope: 'page' })])) },
  { id: 'logo', name: 'Logo', root: split('x', 0.17, leaf('library', { tab: 'parts' }), split('x', 0.73, leaf('canvas', { tools: 'vector', rulers: true }), col([0.6, leaf('props')], [1, leaf('styles')]))) },
  { id: 'ink', name: 'Ink', root: split('x', 0.2, leaf('stroke'), split('x', 0.77, leaf('canvas', { tools: 'vector' }), col([0.4, leaf('colour')], [0.45, leaf('guides')], [1, leaf('outliner', { small: true, scope: 'page' })]))) },
  { id: 'boards', name: 'Artboards', root: split('x', 0.16, leaf('outliner'), split('x', 0.76, leaf('canvas', { tools: 'layout', rulers: true }), leaf('props'))) },
  ...ship().filter((s) => s.id === 'motion' || s.id === 'nodes'),
];
