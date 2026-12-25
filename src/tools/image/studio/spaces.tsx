import React from 'react';
import { IconAdjustments, IconAdjustmentsHorizontal, IconScribble, IconBrush, IconChartHistogram, IconDownload, IconFiles, IconFrame, IconHistory, IconKeyframes, IconLayersSubtract, IconLibraryPhoto, IconListTree, IconPalette, IconRuler2, IconShadow } from '@tabler/icons-react';
import { CATEGORY_HUE, HUE } from '../../../app/ToolIcon';
import { COLOUR_EDITORS } from '../../video/colour';
import { ScopesBody, ScopesHead } from '../../video/Scopes';
import { leaf, split, type Editor, type PaneProps, type Space } from '../../media/panes';
import { useStudio } from '../../video/studio';
import { CanvasHead, CanvasPane } from './Canvas';
import { Library } from './library';
import { History, Layers, Outliner, Pages } from './lists';
import { BrushPane } from './brushes';
import { StrokePane } from './inkpane';
import { Timeline } from './timeline';
import { GuidePane } from './drawing';
import { Colour, ExportPane, Light, Properties, StylesPane } from './settings';

/** The colour panels of the video studio, on the layer that is selected. */
const onLayer = (e: Editor): Editor => { const Body = e.Body; return { ...e, group: 'Colour and effects', Body: (p: PaneProps) => (useStudio().sel ? <Body {...p} /> : <p className="ms-note im-none">Select a layer to work on it here.</p>) }; };
const { yellow, blue, green } = HUE, red = CATEGORY_HUE.Images;
export const EDITORS: Record<string, Editor> = {
  canvas: { name: 'Canvas', group: 'File', icon: IconFrame, hue: red, Head: CanvasHead, Body: CanvasPane },
  outliner: { name: 'Outliner', group: 'File', icon: IconListTree, hue: yellow, Body: Outliner }, pages: { name: 'Pages', group: 'File', icon: IconFiles, hue: yellow, Body: Pages }, layers: { name: 'Layers', group: 'File', icon: IconLayersSubtract, hue: yellow, Body: Layers },
  library: { name: 'Library', group: 'File', icon: IconLibraryPhoto, hue: yellow, Body: Library }, history: { name: 'History', group: 'File', icon: IconHistory, hue: yellow, Body: History }, export: { name: 'Export', group: 'File', icon: IconDownload, hue: yellow, Body: ExportPane },
  props: { name: 'Properties', group: 'Settings', icon: IconAdjustments, hue: red, Body: Properties }, light: { name: 'Light and colour', group: 'Settings', icon: IconAdjustmentsHorizontal, hue: red, Body: Light }, styles: { name: 'Styles', group: 'Settings', icon: IconShadow, hue: red, Body: StylesPane }, colour: { name: 'Colours', group: 'Settings', icon: IconPalette, hue: red, Body: Colour }, brush: { name: 'Brush', group: 'Settings', icon: IconBrush, hue: red, Body: BrushPane }, stroke: { name: 'Brush and steps', group: 'Settings', icon: IconScribble, hue: red, Body: StrokePane }, time: { name: 'Timeline', group: 'File', icon: IconKeyframes, hue: red, Body: Timeline }, guides: { name: 'Drawing guides', group: 'Settings', icon: IconRuler2, hue: red, Body: GuidePane },
  ...Object.fromEntries(Object.entries(COLOUR_EDITORS).map(([k, e]) => [k, onLayer(e)])),
  ...(COLOUR_EDITORS.track && { track: { ...COLOUR_EDITORS.track, Head: undefined, group: 'Colour and effects', Body: () => <p className="ms-note im-none">Tracking follows something through filmed footage, and a layer here is a single picture, so there is nothing to follow. To make a layer move, open the Timeline.</p> } }),
  scopes: { name: 'Scopes', group: 'Colour and effects', icon: IconChartHistogram, hue: green, Head: ScopesHead, Body: ScopesBody },
};
void blue;
const col = (...l: [number, ReturnType<typeof leaf>][]): ReturnType<typeof split> | ReturnType<typeof leaf> => l.length === 1 ? l[0][1] : split('y', l[0][0], l[0][1], col(...l.slice(1)));
/** Workspaces to start with. Each one lays things out as people know them from elsewhere. */
export const ship = (): Space[] => [
  { id: 'studio', name: 'Studio', root: split('x', 0.17, col([0.6, leaf('outliner')], [1, leaf('library', { tab: 'parts' })]), split('x', 0.73, leaf('canvas'), col([0.56, leaf('props')], [1, leaf('layers')]))) },
  { id: 'photoshop', name: 'Photoshop', root: split('x', 0.77, leaf('canvas', { tools: 'photo', rulers: true }), col([0.3, leaf('colour')], [0.45, leaf('props')], [1, leaf('layers')])) },
  { id: 'drawing', name: 'Drawing', root: split('x', 0.2, leaf('brush'), split('x', 0.77, leaf('canvas', { tools: 'photo' }), col([0.34, leaf('colour')], [0.45, leaf('guides')], [1, leaf('layers')]))) },
  { id: 'illustrator', name: 'Illustrator', root: split('x', 0.77, leaf('canvas', { tools: 'vector' }), col([0.5, leaf('props')], [0.36, leaf('colour')], [1, leaf('layers', { small: true })])) },
  { id: 'indesign', name: 'InDesign', root: split('x', 0.14, leaf('pages'), split('x', 0.74, leaf('canvas', { tools: 'layout', rulers: true }), col([0.62, leaf('props')], [1, leaf('layers', { small: true })]))) },
  { id: 'lightroom', name: 'Lightroom', root: split('x', 0.17, col([0.6, leaf('looks')], [1, leaf('history')]), split('x', 0.73, split('y', 0.8, leaf('canvas', { tools: 'light', noopts: false, clean: true }), leaf('library', { tab: 'media' })), col([0.24, leaf('scopes')], [1, leaf('light')]))) },
  { id: 'canva', name: 'Canva', root: split('x', 0.23, leaf('library', { tab: 'pages' }), split('x', 0.86, leaf('canvas', { tools: 'simple', side: 'bottom', clean: true }), leaf('pages'))) },
  { id: 'motion', name: 'Motion', root: split('x', 0.79, split('y', 0.62, leaf('canvas'), leaf('time')), col([0.6, leaf('props')], [1, leaf('layers')])) },
  { id: 'nodes', name: 'Nodes', root: split('x', 0.17, leaf('layers'), split('x', 0.76, split('y', 0.52, leaf('canvas'), split('x', 0.68, leaf('nodes'), leaf('scopes'))), col([0.5, leaf('effects')], [1, leaf('node')]))) },
];
