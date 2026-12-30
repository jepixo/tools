import { leaf, split, type Space } from '../../media/panes';
import { keyFor } from '../../media/ways';
import { Y_UP, Z_UP, solid, tell, useSolid, type Axis } from './solid';

/** Ways of working, for people who come from another program. A way sets which panels stand where and what they are called, what the pointer and the keys do, and which axis points up. The scene stays as it is. */
/** What can be asked for: `cmd` runs a command at once, `act` lets the pointer go on with it, `view` and `tool` are about the viewport, and `menu` opens a list. */
export type Ask = string;
export interface Hands { /** The button that turns the view, and what is held with it. Moving and zooming are the same with Shift and Ctrl, or with the other two buttons. */ orbit: 'middle' | 'alt' | 'altmiddle'; /** The tool one begins with: a box that chooses, or handles on what is chosen. */ tool: 'select' | 'move'; /** A press with nothing held adds to what is chosen or takes its place. */ add: 'shift' }
export interface Way { id: string; name: string; /** For whom. */ about: string; hands: Hands; axes: Axis[]; keys: { any: Record<string, Ask>; object: Record<string, Ask>; edit: Record<string, Ask>; pose: Record<string, Ask> }; /** What panels are called there. */ names: Record<string, string>; spaces: () => Space[] }
const cmd = (id: string, args?: Record<string, unknown>) => `cmd:${id}${args ? JSON.stringify(args) : ''}`;

const VIEWS: Record<string, Ask> = { num1: 'view:front', num3: 'view:right', num7: 'view:top', 'ctrl+num1': 'view:back', 'ctrl+num3': 'view:left', 'ctrl+num7': 'view:bottom', num0: 'view:camera', num5: 'view:flat', num9: 'view:opposite', num4: 'view:roundleft', num6: 'view:roundright', num8: 'view:roundup', num2: 'view:rounddown', 'num.': 'view:selected', home: 'view:all', 'num/': 'view:alone', numplus: 'view:closer', 'num-': 'view:farther', 'ctrl+alt+num0': 'view:cameraHere', 'ctrl+num0': cmd('view.camera_to_view') };
const COMMON: Record<string, Ask> = { delete: 'menu:delete', f3: 'menu:search', f2: 'view:rename', f9: 'view:adjust' };
const BLENDER: Way['keys'] = {
  any: { ...VIEWS, ...COMMON, g: 'act:move', r: 'act:turn', s: 'act:size', a: cmd('select.all'), 'alt+a': cmd('select.all', { to: 'Deselect' }), 'ctrl+i': cmd('select.all', { to: 'Invert' }), tab: 'view:edit', 'ctrl+tab': 'menu:mode', 'shift+a': 'menu:add', 'shift+s': 'menu:snap', x: 'menu:delete', n: 'view:sidebar', t: 'view:toolbar', z: 'menu:shading', 'alt+z': 'view:xray', 'alt+shift+z': 'view:overlays', '`': 'menu:view', o: 'view:fall', 'shift+tab': 'view:snap', ',': 'menu:space', '.': 'menu:pivot', b: 'tool:select', w: 'tool:next', i: cmd('anim.keyframe_insert'), 'alt+i': cmd('anim.keyframe_delete'), 'shift+c': 'view:cursorHome', 'shift+r': 'view:again', 'shift+space': 'menu:tools', 'ctrl+m': cmd('transform.mirror') },
  object: { 'shift+d': 'act:copy', 'alt+d': 'act:linked', 'ctrl+j': cmd('object.join'), 'ctrl+p': 'menu:parent', 'alt+p': 'menu:unparent', 'ctrl+a': 'menu:apply', 'alt+g': cmd('object.location_clear'), 'alt+r': cmd('object.rotation_clear'), 'alt+s': cmd('object.scale_clear'), h: cmd('object.hide'), 'shift+h': cmd('object.hide', { others: true }), 'alt+h': cmd('object.show'), 'ctrl+0': 'view:rounder0', 'ctrl+1': 'view:rounder1', 'ctrl+2': 'view:rounder2', 'ctrl+3': 'view:rounder3', m: 'menu:material' },
  edit: { 1: 'view:points', 2: 'view:edges', 3: 'view:faces', e: 'act:extrude', 'alt+e': 'menu:extrude', i: 'act:inset', 'ctrl+b': 'act:bevel', 'ctrl+shift+b': 'act:corners', 'ctrl+r': 'tool:loopcut', k: 'tool:knife', f: cmd('mesh.fill'), m: 'menu:merge', p: 'menu:separate', y: cmd('mesh.split'), 'ctrl+e': 'menu:edge', 'ctrl+f': 'menu:face', 'ctrl+v': 'menu:vertex', l: 'view:linked', 'ctrl+l': cmd('select.linked'), 'ctrl+numplus': cmd('select.more'), 'ctrl+num-': cmd('select.less'), 'alt+s': 'act:fatten', 'alt+shift+s': cmd('transform.tosphere'), 'alt+j': cmd('mesh.tris_to_quads'), 'shift+n': cmd('mesh.normals_make_consistent'), 'alt+n': 'menu:normals', u: 'menu:uv', 'shift+d': 'act:copy', 'ctrl+x': cmd('mesh.dissolve') },
  pose: { 'alt+g': cmd('armature.pose_clear', { what: 'Location' }), 'alt+r': cmd('armature.pose_clear', { what: 'Rotation' }), 'alt+s': cmd('armature.pose_clear', { what: 'Scale' }), 'shift+i': cmd('armature.ik_add'), 'ctrl+shift+v': cmd('armature.pose_flip') },
};
const MAYA: Way['keys'] = {
  any: { ...VIEWS, ...COMMON, q: 'tool:select', w: 'tool:move', e: 'tool:turn', r: 'tool:size', f: 'view:selected', a: 'view:all', f8: 'view:edit', 4: 'view:wire', 5: 'view:solid', 6: 'view:material', 7: 'view:rendered', s: cmd('anim.keyframe_insert'), 'shift+w': cmd('anim.keyframe_insert', { what: 'Location' }), 'shift+e': cmd('anim.keyframe_insert', { what: 'Rotation' }), 'shift+r': cmd('anim.keyframe_insert', { what: 'Scale' }), g: 'view:again', 'ctrl+a': 'view:sidebar', b: 'view:fall', x: 'view:snap', tab: 'menu:add', 'ctrl+shift+i': cmd('select.all', { to: 'Invert' }), f9: 'view:points', f10: 'view:edges', f11: 'view:faces' },
  object: { 'ctrl+d': 'cmd:object.duplicate', 'ctrl+h': cmd('object.hide'), h: cmd('object.hide'), 'shift+h': cmd('object.show'), p: cmd('object.parent_set'), 'shift+p': cmd('object.parent_clear'), 1: 'view:rounder0', 2: 'view:rounder1', 3: 'view:rounder2' },
  edit: { 'ctrl+e': 'act:extrude', 'ctrl+b': 'act:bevel', 'ctrl+d': 'act:copy', '>': cmd('select.more'), 'shift+>': cmd('select.more'), '<': cmd('select.less'), 'shift+<': cmd('select.less') }, pose: {},
};
const CINEMA: Way['keys'] = {
  any: { ...COMMON, e: 'tool:move', r: 'tool:turn', t: 'tool:size', 9: 'tool:select', 0: 'tool:select', s: 'view:selected', o: 'view:selected', h: 'view:all', f1: 'view:free', f2: 'view:top', f3: 'view:right', f4: 'view:front', enter: 'view:edit', c: cmd('object.convert'), 'n a': 'view:material', 'n b': 'view:lined', 'n g': 'view:wire', 'n q': 'view:solid', 'n r': 'view:rendered', 'ctrl+a': cmd('select.all'), 'ctrl+shift+a': cmd('select.all', { to: 'Deselect' }), 'shift+c': 'menu:search', f9: cmd('anim.keyframe_insert'), l: 'view:snap', 'shift+s': 'view:snap' },
  object: { 'alt+g': cmd('object.empty_add'), 'ctrl+d': 'cmd:object.duplicate' },
  edit: { d: 'act:extrude', i: 'act:inset', 'm t': 'act:extrude', 'm s': 'act:bevel', 'm w': 'act:inset', 'k l': 'tool:loopcut', 'k k': 'tool:knife', 'k j': 'tool:knife', 'm b': cmd('mesh.bridge'), 'm d': cmd('mesh.fill'), 'm n': cmd('mesh.dissolve'), 'u l': cmd('select.loop'), 'u b': cmd('select.ring'), 'u w': cmd('select.linked'), 'u y': cmd('select.more'), 'u k': cmd('select.less'), 'u i': cmd('select.all', { to: 'Invert' }), 'u o': cmd('mesh.weld', {}), 'u p': cmd('mesh.separate'), 'u r': cmd('mesh.flip_normals'), 'u a': cmd('mesh.normals_make_consistent'), 'u s': cmd('mesh.subdivide') }, pose: {},
}; delete CINEMA.edit['u o']; CINEMA.edit['u o'] = cmd('mesh.remove_doubles');
const MAX: Way['keys'] = {
  any: { ...COMMON, q: 'tool:select', w: 'tool:move', e: 'tool:turn', r: 'tool:size', z: 'view:selected', 'ctrl+shift+z': 'view:all', f3: 'view:wireflip', f4: 'view:lined', t: 'view:top', f: 'view:front', l: 'view:left', p: 'view:free', c: 'view:camera', u: 'view:flat', 'ctrl+a': cmd('select.all'), 'ctrl+d': cmd('select.all', { to: 'Deselect' }), 'ctrl+i': cmd('select.all', { to: 'Invert' }), s: 'view:snap', x: 'menu:search', k: cmd('anim.keyframe_insert'), 'alt+x': 'view:xray', 'alt+q': 'view:alone', g: 'view:grid', tab: 'view:edit' },
  object: { 'ctrl+v': 'cmd:object.duplicate', 'ctrl+c': 'view:cameraHere' }, edit: { 1: 'view:points', 2: 'view:edges', 3: 'view:edges', 4: 'view:faces', 5: cmd('select.linked'), 'shift+e': 'act:extrude', 'ctrl+shift+c': 'act:bevel', 'ctrl+shift+e': cmd('mesh.subdivide'), 'ctrl+pageup': cmd('select.more'), 'ctrl+pagedown': cmd('select.less'), 'alt+l': cmd('select.loop'), 'alt+r': cmd('select.ring'), 'alt+p': cmd('mesh.fill') }, pose: {},
};

/* ---------- where the panels stand ---------- */
const view = (o: Record<string, unknown> = {}) => leaf('view3d', o), tree = () => leaf('outline3d'), props = (tab?: string) => leaf('props3d', tab ? { tab } : {}), side = (at = 0.3, tab?: string) => split('y', at, tree(), props(tab)), line = () => leaf('keys3d'), nodes = () => leaf('nodes', { mode: 'nodes', fx: false }), curves = () => leaf('curves');
const four = () => split('x', 0.5, split('y', 0.5, view({ start: 'top', rail: false }), view({ start: 'front', rail: false })), split('y', 0.5, view({ rail: false }), view({ start: 'right', rail: false })));
export const WAYS: Way[] = [
  { id: 'blender', name: 'Blender', about: 'G, R and S move, rotate and scale. The middle button turns the view. Z is up.', hands: { orbit: 'middle', tool: 'select', add: 'shift' }, axes: Z_UP, keys: BLENDER, names: { view3d: '3D Viewport', outline3d: 'Outliner', props3d: 'Properties', keys3d: 'Timeline', curves: 'Graph Editor', nodes: 'Node Editor', timeline: 'Video Sequencer', library: 'Asset Browser', script3d: 'Text Editor', player: 'Camera View', export: 'Output' }, spaces: () => [
    { id: 'layout', name: 'Layout', root: split('x', 0.79, split('y', 0.86, view(), line()), side()) },
    { id: 'modeling', name: 'Modeling', root: split('x', 0.8, view({ mode: 'edit' }), side(0.26, 'modifiers')) },
    { id: 'shading', name: 'Shading', root: split('x', 0.8, split('y', 0.55, view({ shading: 'material' }), nodes()), side(0.3, 'material')) },
    { id: 'rigging', name: 'Rigging', root: split('x', 0.8, split('y', 0.86, view(), line()), side(0.34, 'bone')) },
    { id: 'animation', name: 'Animation', root: split('x', 0.8, split('y', 0.6, split('x', 0.5, leaf('player'), view()), split('y', 0.4, line(), curves())), side()) },
    { id: 'rendering', name: 'Rendering', root: split('x', 0.78, split('y', 0.82, leaf('player'), leaf('timeline')), split('y', 0.42, leaf('export'), props('render'))) },
    { id: 'compositing', name: 'Compositing', root: split('x', 0.8, split('y', 0.42, leaf('player'), nodes()), side(0.3, 'render')) },
    { id: 'geometry', name: 'Geometry Nodes', root: split('x', 0.8, split('y', 0.5, view(), nodes()), side(0.3, 'modifiers')) },
    { id: 'scripting', name: 'Scripting', root: split('x', 0.8, split('x', 0.45, view(), leaf('script3d')), side()) },
  ] },
  { id: 'maya', name: 'Maya', about: 'W, E and R are the handles. Alt and the mouse turn the view. Y is up.', hands: { orbit: 'alt', tool: 'move', add: 'shift' }, axes: Y_UP, keys: MAYA, names: { view3d: 'Viewport', outline3d: 'Outliner', props3d: 'Attribute Editor', keys3d: 'Time Slider', curves: 'Graph Editor', nodes: 'Node Editor', timeline: 'Sequencer', library: 'Content Browser', script3d: 'Script Editor', player: 'Render View', export: 'Render Settings' }, spaces: () => [
    { id: 'classic', name: 'Classic', root: split('y', 0.89, split('x', 0.16, tree(), split('x', 0.75, view(), props())), line()) },
    { id: 'quad', name: 'Four Views', root: split('y', 0.89, split('x', 0.16, tree(), split('x', 0.76, four(), props())), line()) },
    { id: 'modeling', name: 'Modeling', root: split('x', 0.15, tree(), split('x', 0.76, view({ mode: 'edit' }), props('modifiers'))) },
    { id: 'animation', name: 'Animation', root: split('y', 0.9, split('x', 0.16, tree(), split('y', 0.62, split('x', 0.6, view(), leaf('player')), curves())), line()) },
    { id: 'hypershade', name: 'Hypershade', root: split('x', 0.72, split('y', 0.45, view({ shading: 'material' }), nodes()), props('material')) },
    { id: 'rendering', name: 'Rendering', root: split('x', 0.74, split('y', 0.84, leaf('player'), leaf('timeline')), split('y', 0.45, leaf('export'), props('render'))) },
    { id: 'scripting', name: 'Scripting', root: split('x', 0.5, view(), leaf('script3d')) },
  ] },
  { id: 'cinema', name: 'Cinema 4D', about: 'E, R and T are the handles. Alt and the mouse turn the view. Y is up.', hands: { orbit: 'alt', tool: 'move', add: 'shift' }, axes: Y_UP, keys: CINEMA, names: { view3d: 'Viewport', outline3d: 'Object Manager', props3d: 'Attribute Manager', keys3d: 'Timeline', curves: 'F-Curves', nodes: 'Node Editor', timeline: 'Takes', library: 'Asset Browser', script3d: 'Script Manager', player: 'Picture Viewer', export: 'Render Settings' }, spaces: () => [
    { id: 'standard', name: 'Standard', root: split('x', 0.76, split('y', 0.88, view(), line()), side(0.45)) },
    { id: 'model', name: 'Model', root: split('x', 0.76, view({ mode: 'edit' }), side(0.4, 'modifiers')) },
    { id: 'animate', name: 'Animate', root: split('x', 0.76, split('y', 0.58, view(), split('y', 0.36, line(), curves())), side(0.45)) },
    { id: 'quad', name: 'Four Views', root: split('x', 0.78, split('y', 0.9, four(), line()), side(0.45)) },
    { id: 'nodes', name: 'Nodes', root: split('x', 0.76, split('y', 0.45, view({ shading: 'material' }), nodes()), side(0.4, 'material')) },
    { id: 'render', name: 'Render', root: split('x', 0.76, split('y', 0.84, leaf('player'), leaf('timeline')), split('y', 0.45, leaf('export'), props('render'))) },
    { id: 'script', name: 'Script', root: split('x', 0.5, view(), leaf('script3d')) },
  ] },
  { id: 'max', name: '3ds Max', about: 'W, E and R are the handles, and four views stand side by side. Z is up.', hands: { orbit: 'altmiddle', tool: 'move', add: 'shift' }, axes: Z_UP, keys: MAX, names: { view3d: 'Viewport', outline3d: 'Scene Explorer', props3d: 'Command Panel', keys3d: 'Track Bar', curves: 'Curve Editor', nodes: 'Slate Editor', timeline: 'Track View', library: 'Asset Library', script3d: 'Script Editor', player: 'Rendered Frame', export: 'Render Setup' }, spaces: () => [
    { id: 'default', name: 'Default', root: split('y', 0.9, split('x', 0.14, tree(), split('x', 0.8, four(), props('modifiers'))), line()) },
    { id: 'one', name: 'One View', root: split('y', 0.9, split('x', 0.14, tree(), split('x', 0.8, view(), props('modifiers'))), line()) },
    { id: 'curves', name: 'Animation', root: split('x', 0.14, tree(), split('x', 0.8, split('y', 0.55, view(), split('y', 0.35, line(), curves())), props())) },
    { id: 'slate', name: 'Materials', root: split('x', 0.76, split('y', 0.45, view({ shading: 'material' }), nodes()), props('material')) },
    { id: 'render', name: 'Render', root: split('x', 0.76, split('y', 0.84, leaf('player'), leaf('timeline')), split('y', 0.45, leaf('export'), props('render'))) },
    { id: 'script', name: 'Script', root: split('x', 0.5, view(), leaf('script3d')) },
  ] },
];
export const wayOf = (id: string) => WAYS.find((w) => w.id === id) ?? WAYS[0];
export const useWay = () => wayOf(useSolid((d) => d.way));
export const takeWay = (id: string) => { const w = wayOf(id); tell({ way: w.id, axes: w.axes, tool: w.hands.tool }); };
/** The keys that count in a mode. What a mode says goes first. */
export const keysIn = (w: Way, mode: 'object' | 'edit' | 'pose') => ({ ...w.keys.any, ...w.keys[mode] });
/** The key for something, in words, for menus and tips. */
export const keyOf = (ask: Ask, mode = solid().ui.mode) => keyFor(keysIn(wayOf(solid().way), mode), ask);
