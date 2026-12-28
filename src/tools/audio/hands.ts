import { createContext, useContext } from 'react';
import { leaf, split, type Space } from '../media/panes';

/* Ways of working. One studio and one engine lie under all of them. A way only sets which panels stand where, what the mouse does and what the keys are, so changing it never touches a project. */

/** What can be asked for with a key, anywhere in the studio. */
export type Ask = 'play' | 'start' | 'back' | 'on' | 'record' | 'loop' | 'snap' | 'undo' | 'redo' | 'split' | 'copy' | 'remove' | 'export' | 'tick' | 'typing' | 'escape' | 'pattern' | 'mute' | 'solo' | 'up' | 'down' | 'newTrack' | 'newSound' | 'newScene' | 'capture' | 'timeline' | 'merge' | 'louder' | 'softer' | 'find'
  | 'show.tracks' | 'show.steps' | 'show.notes' | 'show.mixer' | 'show.browser' | 'show.inst' | 'show.launch' | 'show.rack' | 'show.auto' | 'space.next' | `space.${number}` | `mute.${number}`;
/** And in the note editor. */
export type NoteAsk = 'draw' | 'paint' | 'erase' | 'select' | 'mute' | 'slice' | 'slide' | 'zoom' | 'all' | 'none' | 'invert' | 'copy' | 'cut' | 'paste' | 'twice' | 'remove' | 'keyUp' | 'keyDown' | 'octUp' | 'octDown' | 'before' | 'after' | 'longer' | 'shorter' | 'louder' | 'softer' | 'off' | 'ghosts' | 'scale' | 'glue' | 'idea' | 'stamp' | 'fit' | 'only' | `do.${string}`;
export interface Hands {
  /** How a note is put down where nothing is. */ add: 'click' | 'double' | 'mod'; /** What the right button does to a note or a clip. */ right: 'menu' | 'erase'; /** Whether two clicks take a note away. */ twice: boolean;
  /** How a clip of notes comes to lie on a track. */ lane: 'click' | 'double'; /** Whether new notes go into patterns by themselves. */ patterns: boolean; /** One row of the computer's keys plays white keys, or two rows play two octaves. */ rows: 1 | 2;
}
export interface Way { id: string; name: string; /** For whom. */ about: string; hands: Hands; keys: Record<string, Ask>; notes: Record<string, NoteAsk>; spaces: () => Space[] }

/** A key with what is held beside it, such as `ctrl+shift+i`. Letters go by what is written on them, and with Alt by where they are, because Alt writes other signs on some keyboards. */
export function combo(e: { key: string; code: string; ctrlKey: boolean; metaKey: boolean; altKey: boolean; shiftKey: boolean }): string {
  const k = /^[a-z0-9]$/i.test(e.key) ? e.key.toLowerCase() : /^Key[A-Z]$/.test(e.code) && (e.altKey || e.ctrlKey || e.metaKey) ? e.code[3].toLowerCase() : /^Digit\d$/.test(e.code) ? e.code[5] : e.key === ' ' ? 'space' : e.key.toLowerCase();
  return `${e.ctrlKey || e.metaKey ? 'ctrl+' : ''}${e.altKey ? 'alt+' : ''}${e.shiftKey ? 'shift+' : ''}${k}`;
}
const SAID: Record<string, string> = { ctrl: 'Ctrl', alt: 'Alt', shift: 'Shift', space: 'Space', arrowup: '↑', arrowdown: '↓', arrowleft: '←', arrowright: '→', delete: 'Del', backspace: '⌫', enter: 'Enter', escape: 'Esc', tab: 'Tab', home: 'Home' };
export const spelt = (c: string) => c.split('+').map((x) => SAID[x] ?? x.toUpperCase()).join(' ');
/** The key that asks for something, in words, for menus and tips. */
export const keyFor = (map: Record<string, string>, ask: string) => { const c = Object.keys(map).find((k) => map[k] === ask && !TAKEN.has(k)); return c && spelt(c); };
/** A browser keeps these to itself, so each has another one beside it. In a window of its own the studio gets them. */
const TAKEN = new Set(['ctrl+t', 'ctrl+n', 'ctrl+w', 'ctrl+shift+t', 'ctrl+shift+n']);

const BASE: Record<string, Ask> = { space: 'play', home: 'start', arrowleft: 'back', arrowright: 'on', 'shift+arrowleft': 'back', 'shift+arrowright': 'on', 'ctrl+z': 'undo', 'ctrl+shift+z': 'redo', 'ctrl+y': 'redo', delete: 'remove', backspace: 'remove', escape: 'escape', 'ctrl+d': 'copy', arrowup: 'up', arrowdown: 'down' };
const NOTES: Record<string, NoteAsk> = {
  p: 'draw', b: 'paint', d: 'erase', e: 'select', t: 'mute', c: 'slice', s: 'slide', z: 'zoom', 'ctrl+a': 'all', 'ctrl+d': 'none', 'shift+i': 'invert', 'ctrl+c': 'copy', 'ctrl+x': 'cut', 'ctrl+v': 'paste', 'ctrl+b': 'twice', delete: 'remove', backspace: 'remove', escape: 'none',
  arrowup: 'keyUp', arrowdown: 'keyDown', arrowleft: 'before', arrowright: 'after', 'shift+arrowup': 'keyUp', 'shift+arrowdown': 'keyDown', 'shift+arrowleft': 'before', 'shift+arrowright': 'after', 'ctrl+arrowup': 'octUp', 'ctrl+arrowdown': 'octDown', 'ctrl+arrowright': 'longer', 'ctrl+arrowleft': 'shorter', 'alt+arrowup': 'louder', 'alt+arrowdown': 'softer',
  'alt+m': 'off', 'alt+v': 'ghosts', 'ctrl+g': 'glue', 'ctrl+l': 'do.Up to the next one', 'ctrl+q': 'do.Onto the grid', 'shift+q': 'do.Onto the grid', 'alt+q': 'do.Halfway to the grid', 'ctrl+u': 'do.Chop into steps', 'alt+u': 'do.Chop into steps', 'alt+s': 'do.Strum', 'alt+a': 'do.Arpeggio', 'alt+f': 'do.Flam', 'alt+r': 'do.By chance', 'alt+x': 'do.Grow', 'alt+y': 'do.Upside down', 'alt+k': 'do.Into the key', 'alt+l': 'do.Short', 'alt+e': 'idea', 'alt+p': 'stamp', 'ctrl+5': 'fit',
};
const own: Hands = { add: 'click', right: 'menu', twice: true, lane: 'double', patterns: false, rows: 2 };

/* ---------- The panels of each way ---------- */
const bottom = (a: ReturnType<typeof leaf>, b: ReturnType<typeof leaf>, at = 0.5) => split('x', at, a, b);
export const OWNSPACES = (): Space[] => [
  { id: 'edit', name: 'Edit', root: split('x', 0.78, split('y', 0.56, leaf('tracks'), split('x', 0.62, leaf('wave', { look: 'both' }), leaf('rack', { aim: 'track' }))), split('y', 0.62, leaf('browser', { shelf: 'plugins' }), leaf('props'))) },
  { id: 'make', name: 'Make', root: split('x', 0.19, leaf('browser', { shelf: 'presets' }), split('y', 0.42, split('x', 0.55, leaf('tracks'), leaf('inst')), split('x', 0.62, leaf('notes'), leaf('steps')))) },
  { id: 'launch', name: 'Launch', root: split('x', 0.19, leaf('browser', { shelf: 'ideas' }), split('y', 0.52, leaf('launch'), bottom(leaf('notes'), leaf('inst'), 0.56))) },
  { id: 'nodes', name: 'Nodes', root: split('x', 0.19, leaf('browser', { shelf: 'presets', find: 'nodes' }), split('y', 0.66, leaf('graph'), bottom(leaf('notes'), leaf('scope'), 0.66))) },
  { id: 'mix', name: 'Mix', root: split('y', 0.4, split('x', 0.72, leaf('tracks'), leaf('scope')), split('x', 0.6, leaf('mixer'), leaf('rack', { aim: 'track' }))) },
  { id: 'repair', name: 'Repair', root: split('x', 0.74, split('y', 0.24, leaf('tracks'), leaf('wave', { look: 'both' })), split('y', 0.7, leaf('rack', { aim: 'clip' }), leaf('scope', { of: 'track' }))) },
  { id: 'move', name: 'Automate', root: split('y', 0.52, leaf('tracks'), split('x', 0.58, leaf('auto', { aim: 'track' }), leaf('rack', { aim: 'track' }))) },
  { id: 'master', name: 'Master', root: split('y', 0.52, split('x', 0.6, leaf('scope', { of: 'master' }), leaf('loud')), split('x', 0.3, leaf('tracks'), leaf('rack', { aim: 'master' }))) },
  { id: 'export', name: 'Export', root: split('x', 0.36, split('y', 0.68, leaf('export'), leaf('project')), split('y', 0.62, leaf('tracks'), leaf('loud'))) },
];
const EXPORT = (): Space => ({ id: 'export', name: 'Export', root: split('x', 0.36, split('y', 0.68, leaf('export'), leaf('project')), split('y', 0.62, leaf('tracks'), leaf('loud'))) });
const flSpaces = (): Space[] => [
  { id: 'all', name: 'Everything', root: split('x', 0.17, leaf('browser', { shelf: 'presets' }), split('y', 0.5, split('x', 0.44, leaf('steps'), leaf('tracks')), split('x', 0.62, leaf('notes'), leaf('mixer')))) },
  { id: 'steps', name: 'Channel rack', root: split('x', 0.17, leaf('browser', { shelf: 'presets' }), split('y', 0.5, leaf('steps'), leaf('inst'))) },
  { id: 'roll', name: 'Piano roll', root: split('y', 0.74, leaf('notes'), leaf('keys')) },
  { id: 'list', name: 'Playlist', root: split('x', 0.17, leaf('browser', { shelf: 'fx' }), leaf('tracks')) },
  { id: 'mixer', name: 'Mixer', root: split('y', 0.66, leaf('mixer'), leaf('rack', { aim: 'track' })) }, { id: 'patch', name: 'Patcher', root: split('y', 0.74, leaf('graph'), leaf('keys')) }, EXPORT(),
];
const abletonSpaces = (): Space[] => [
  { id: 'session', name: 'Session', root: split('x', 0.2, leaf('browser', { shelf: 'presets' }), split('y', 0.64, leaf('launch', { mix: true }), bottom(leaf('inst'), leaf('rack', { aim: 'track' }), 0.6))) },
  { id: 'arrange', name: 'Arrangement', root: split('x', 0.2, leaf('browser', { shelf: 'fx' }), split('y', 0.62, leaf('tracks'), bottom(leaf('inst'), leaf('rack', { aim: 'track' }), 0.6))) },
  { id: 'clip', name: 'Clip', root: split('x', 0.2, leaf('browser', { shelf: 'ideas' }), split('y', 0.36, leaf('launch'), leaf('notes'))) }, { id: 'rack', name: 'Devices', root: split('y', 0.62, leaf('graph'), leaf('rack', { aim: 'track' })) }, EXPORT(),
];
const toolsSpaces = (): Space[] => [
  { id: 'edit', name: 'Edit', root: split('y', 0.68, leaf('tracks'), bottom(leaf('wave', { look: 'wave' }), leaf('props'), 0.72)) }, { id: 'mix', name: 'Mix', root: split('y', 0.7, leaf('mixer'), leaf('rack', { aim: 'track' })) },
  { id: 'midi', name: 'MIDI editor', root: split('y', 0.3, leaf('tracks'), split('x', 0.7, leaf('notes'), leaf('inst'))) }, { id: 'auto', name: 'Automation', root: split('y', 0.5, leaf('tracks'), leaf('auto', { aim: 'track' })) }, { id: 'master', name: 'Master', root: split('y', 0.5, split('x', 0.6, leaf('scope', { of: 'master' }), leaf('loud')), leaf('rack', { aim: 'master' })) }, EXPORT(),
];
const logicSpaces = (): Space[] => [
  { id: 'main', name: 'Tracks', root: split('x', 0.2, leaf('browser', { shelf: 'presets' }), split('y', 0.52, leaf('tracks'), leaf('notes'))) }, { id: 'live', name: 'Live loops', root: split('x', 0.2, leaf('browser', { shelf: 'ideas' }), split('y', 0.6, leaf('launch'), leaf('inst'))) },
  { id: 'steps', name: 'Step sequencer', root: split('x', 0.2, leaf('browser', { shelf: 'presets' }), split('y', 0.4, leaf('tracks'), leaf('steps'))) }, { id: 'smart', name: 'Smart controls', root: split('y', 0.45, leaf('tracks'), split('x', 0.62, leaf('inst'), leaf('rack', { aim: 'track' }))) }, { id: 'mixer', name: 'Mixer', root: split('y', 0.4, leaf('tracks'), leaf('mixer')) }, EXPORT(),
];

/* ---------- The ways ---------- */
const tracksOn = (n: number, pre = '') => Object.fromEntries(Array.from({ length: n }, (_, i) => [`${pre}${(i + 1) % 10}`, `mute.${i}`])) as Record<string, Ask>;
export const WAYS: Way[] = [
  { id: 'own', name: 'Jpxo', about: 'The studio as it is', hands: own, spaces: OWNSPACES, notes: NOTES, keys: { ...BASE, s: 'split', 'ctrl+b': 'split', l: 'loop', n: 'snap', 'ctrl+e': 'export', k: 'typing', c: 'tick', r: 'record', m: 'mute' } },
  { id: 'fl', name: 'FL Studio', about: 'Patterns, steps and a playlist. The right button deletes', hands: { add: 'click', right: 'erase', twice: false, lane: 'click', patterns: true, rows: 2 }, spaces: flSpaces, notes: NOTES,
    keys: { ...BASE, ...tracksOn(9), l: 'pattern', r: 'record', 'ctrl+m': 'tick', 'ctrl+t': 'typing', 'alt+t': 'typing', f5: 'show.tracks', f6: 'show.steps', f7: 'show.notes', f8: 'find', f9: 'show.mixer', f4: 'newScene', 'alt+f8': 'show.browser', backspace: 'snap', 'ctrl+b': 'copy', 'shift+c': 'split', 'ctrl+r': 'export', '/': 'start', 'ctrl+l': 'show.rack' } },
  { id: 'ableton', name: 'Ableton Live', about: 'Start clips from a grid, devices below. Two clicks add a note', hands: { add: 'double', right: 'menu', twice: true, lane: 'double', patterns: true, rows: 1 }, spaces: abletonSpaces,
    notes: { ...NOTES, b: 'draw', d: 'draw', 'ctrl+d': 'twice', 'shift+arrowup': 'octUp', 'shift+arrowdown': 'octDown', 'ctrl+arrowup': 'louder', 'ctrl+arrowdown': 'softer', 'shift+arrowright': 'longer', 'shift+arrowleft': 'shorter', 'ctrl+u': 'do.Onto the grid', 'ctrl+j': 'glue', 'ctrl+e': 'slice', '0': 'off', k: 'scale', f: 'only' },
    keys: { ...BASE, tab: 'space.next', 'shift+tab': 'show.notes', f12: 'show.notes', 'ctrl+alt+b': 'show.browser', 'ctrl+alt+m': 'show.mixer', 'ctrl+alt+l': 'show.inst', 'ctrl+i': 'newScene', 'ctrl+shift+i': 'capture', 'ctrl+t': 'newSound', 'alt+t': 'newSound', 'ctrl+shift+t': 'newTrack', 'alt+shift+t': 'newTrack', 'ctrl+e': 'split', 'ctrl+j': 'merge', 'ctrl+l': 'loop', 'ctrl+4': 'snap', 'ctrl+shift+r': 'export', s: 'solo', '0': 'mute', f9: 'record', f10: 'timeline', o: 'tick', m: 'typing', 'ctrl+f': 'find', a: 'show.auto', ...Object.fromEntries(Array.from({ length: 8 }, (_, i) => [`f${i + 1}`, `mute.${i}`])) as Record<string, Ask> } },
  { id: 'protools', name: 'Pro Tools', about: 'An edit window and a mix window. Ctrl and a click add a note', hands: { add: 'mod', right: 'menu', twice: true, lane: 'double', patterns: false, rows: 1 }, spaces: toolsSpaces, notes: { ...NOTES, 'ctrl+d': 'twice', 'ctrl+m': 'off', 'alt+0': 'do.Onto the grid', 'ctrl+e': 'slice' },
    keys: { ...BASE, 'ctrl+=': 'space.next', 'ctrl+e': 'split', b: 'split', 'ctrl+m': 'mute', 'ctrl+space': 'record', f12: 'record', enter: 'start', 'ctrl+shift+l': 'loop', 'ctrl+shift+n': 'newTrack', 'alt+shift+n': 'newTrack', '7': 'tick', 'ctrl+shift+k': 'typing', f4: 'snap', 'shift+m': 'mute', 'shift+s': 'solo', 'alt+=': 'show.notes', 'ctrl+alt+b': 'export' } },
  { id: 'logic', name: 'Logic Pro', about: 'Tracks above, an editor below, a library beside them', hands: { add: 'mod', right: 'menu', twice: true, lane: 'double', patterns: false, rows: 1 }, spaces: logicSpaces, notes: { ...NOTES, 'ctrl+d': 'twice', q: 'do.Onto the grid', 'ctrl+m': 'off', 'alt+shift+arrowup': 'octUp', 'alt+shift+arrowdown': 'octDown', 'ctrl+r': 'twice', 'ctrl+j': 'glue' },
    keys: { ...BASE, r: 'record', c: 'loop', k: 'tick', 'ctrl+k': 'typing', enter: 'start', ',': 'back', '.': 'on', m: 'mute', s: 'solo', p: 'show.notes', x: 'show.mixer', y: 'show.browser', b: 'show.inst', a: 'show.auto', o: 'show.browser', 'ctrl+t': 'split', 'alt+t': 'split', 'ctrl+r': 'copy', 'ctrl+j': 'merge', 'ctrl+b': 'export', 'ctrl+alt+s': 'newTrack', 'ctrl+alt+a': 'newSound', 'alt+l': 'space.next' } },
];
export const wayOf = (id: string) => WAYS.find((w) => w.id === id) ?? WAYS[0];
export const WayContext = createContext<Way>(WAYS[0]);
export const useWay = () => useContext(WayContext);
