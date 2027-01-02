import { leaf, split } from '../../media/panes';
import { MORE, wayOf, type Way } from '../mesh/ways';
import { Y_UP, Z_UP } from '../mesh/solid';

/** Ways of working for people who come from another game engine. They are ways of the 3D viewport as well, so its tools and commands are all there. */
const maya = wayOf('maya'), { h: _h, w: _w, ...rest } = maya.keys.any; void _h; void _w;
const shared = { ...rest, q: 'tool:select', w: 'tool:move', e: 'tool:turn', r: 'tool:size', f: 'view:selected', 'ctrl+p': 'view:play', 'alt+p': 'view:play', f6: 'view:play' }, copy = { 'ctrl+d': 'cmd:object.duplicate' };
const view = (o: Record<string, unknown> = {}) => leaf('view3d', { shading: 'material', ...o }), tree = () => leaf('outline3d'), props = (tab?: string) => leaf('props3d', tab ? { tab } : {}), files = () => leaf('gamefiles'), sig = () => leaf('signals'), draw = () => leaf('gamedraw'), play = () => leaf('play'), out = () => leaf('output'), code = () => leaf('script3d'), nodes = () => leaf('nodes', { mode: 'nodes', fx: false }), line = () => leaf('keys3d'), film = () => leaf('timeline');
export const GAME_WAYS: Way[] = [
  { id: 'g.scenes', name: 'Scenes', like: 'Godot', about: 'The scene and its files on the left, settings on the right, output below. The middle button turns the view. Y is up.', hands: { orbit: 'middle', tool: 'select', add: 'shift' }, axes: Y_UP, keys: { ...maya.keys, any: shared, object: { ...maya.keys.object, ...copy } }, spaces: () => [
    { id: 'build', name: 'Build', root: split('x', 0.2, split('y', 0.55, tree(), files()), split('x', 0.74, split('y', 0.76, view(), out()), split('y', 0.66, props('game'), sig()))) },
    { id: 'flat', name: '2D', root: split('x', 0.17, split('y', 0.55, tree(), files()), split('x', 0.52, view(), split('y', 0.66, draw(), props('game')))) },
    { id: 'code', name: 'Script', root: split('x', 0.2, split('y', 0.55, tree(), files()), split('x', 0.56, split('y', 0.8, code(), out()), split('y', 0.52, play(), props('game')))) },
    { id: 'nodes', name: 'Nodes', root: split('x', 0.77, split('y', 0.5, split('x', 0.5, view(), play()), nodes()), split('y', 0.4, tree(), props('game'))) },
    { id: 'move', name: 'Animate', root: split('x', 0.77, split('y', 0.62, view(), split('y', 0.5, line(), leaf('curves'))), split('y', 0.4, tree(), props())) },
    { id: 'words', name: 'Screen', root: split('y', 0.66, split('x', 0.2, leaf('library'), split('x', 0.7, leaf('player'), leaf('props'))), film()) },
    { id: 'play', name: 'Play', root: split('x', 0.72, play(), split('y', 0.5, out(), props('game'))) },
    { id: 'export', name: 'Export', root: split('x', 0.36, leaf('export'), play()) },
  ] },
  { id: 'g.assets', name: 'Assets', like: 'Unity', about: 'View and game side by side, your files along the bottom. Alt and the mouse turn the view. Y is up.', hands: { orbit: 'alt', tool: 'move', add: 'shift' }, axes: Y_UP, keys: { ...maya.keys, any: shared, object: { ...maya.keys.object, ...copy } }, spaces: () => [
    { id: 'default', name: 'Build', root: split('x', 0.77, split('y', 0.68, split('x', 0.22, tree(), view()), split('x', 0.6, files(), out())), props()) },
    { id: 'flat', name: '2D', root: split('x', 0.17, split('y', 0.55, tree(), files()), split('x', 0.52, view(), split('y', 0.66, draw(), props('game')))) },
    { id: 'two', name: 'Side by side', root: split('x', 0.45, split('y', 0.5, view(), play()), split('x', 0.32, split('y', 0.5, tree(), files()), props())) },
    { id: 'code', name: 'Script', root: split('x', 0.5, split('y', 0.78, code(), out()), split('y', 0.5, play(), split('x', 0.4, tree(), props('game')))) },
    { id: 'move', name: 'Animate', root: split('x', 0.77, split('y', 0.6, split('x', 0.22, tree(), view()), split('x', 0.5, line(), leaf('curves'))), props()) },
    { id: 'words', name: 'Screen', root: split('y', 0.66, split('x', 0.2, leaf('library'), split('x', 0.7, leaf('player'), leaf('props'))), film()) },
    { id: 'play', name: 'Play', root: split('x', 0.72, play(), split('y', 0.5, out(), props('game'))) },
    { id: 'export', name: 'Export', root: split('x', 0.36, leaf('export'), play()) },
  ] },
  { id: 'g.levels', name: 'Levels', like: 'Unreal', about: 'A wide view with the outliner and details beside it, and a big graph for the rules. Alt and the mouse turn the view. Z is up.', hands: { orbit: 'alt', tool: 'move', add: 'shift' }, axes: Z_UP, keys: { ...maya.keys, any: shared, object: { ...maya.keys.object, ...copy } }, spaces: () => [
    { id: 'level', name: 'Level', root: split('x', 0.79, split('y', 0.74, view(), files()), split('y', 0.38, tree(), props())) },
    { id: 'flat', name: '2D', root: split('x', 0.17, split('y', 0.55, tree(), files()), split('x', 0.52, view(), split('y', 0.66, draw(), props('game')))) },
    { id: 'graph', name: 'Rules', root: split('x', 0.78, split('y', 0.42, split('x', 0.5, view(), play()), nodes()), split('y', 0.38, tree(), props('game'))) },
    { id: 'code', name: 'Script', root: split('x', 0.52, split('y', 0.8, code(), out()), split('y', 0.5, play(), props('game'))) },
    { id: 'move', name: 'Animate', root: split('x', 0.79, split('y', 0.62, view(), split('y', 0.5, line(), leaf('curves'))), split('y', 0.38, tree(), props())) },
    { id: 'words', name: 'Screen', root: split('y', 0.66, split('x', 0.2, leaf('library'), split('x', 0.7, leaf('player'), leaf('props'))), film()) },
    { id: 'play', name: 'Play', root: split('x', 0.72, play(), split('y', 0.5, out(), props('game'))) },
    { id: 'export', name: 'Export', root: split('x', 0.36, leaf('export'), play()) },
  ] },
];
for (const w of GAME_WAYS) if (!MORE.some((x) => x.id === w.id)) MORE.push(w);
