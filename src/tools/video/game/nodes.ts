import type { Choice, Shader, Sock, SockKind } from '../shaders';
import { learn } from '../fire/nodes';

/** The nodes that make a game of a 3D scene. All else in it stays what it is: things, bodies, lights, fire, water, layers of words and sounds are those of the other studios. */
export const GAME_GROUP = 'Games';
type More = Partial<Pick<Sock, 'when' | 'fold' | 'step' | 'unit' | 'many'>>;
const f = (id: string, name: string, def: number, min: number, max: number, more: More = {}): Sock => ({ id, name, t: 'f', def: [def], min, max, ...more }), v = (id: string, name: string, def: number[], min: number, max: number, more: More = {}): Sock => ({ id, name, t: 'v', def, min, max, ...more }), w = (id: string, name: string, t: SockKind, more: More = {}): Sock => ({ id, name, t, def: [], min: 0, max: 0, ...more }), o = (id: string, name: string, names: string[], reset = 0, when?: Choice['when']): Choice => ({ id, name, names, reset, when });
const node = (id: string, name: string, ins: Sock[], outs: Sock[], opts: Choice[], help: string, keys = '', more: Partial<Shader> = {}): Shader => ({ id, name, group: GAME_GROUP, keys: `game engine play ${keys}`, ins, outs, opts, help, code: () => Object.fromEntries(outs.map((x) => [x.id, '0.'])), ...more });
export const SCRIPT = 'C', RULE = 'D', GAME = 'E', THING = 'T', RULES = 300;

/** When a rule does something, and what. Their order is kept in projects, so new ones go to the end. */
export const WHENS = ['The game begins', 'It touches the other thing', 'It lets go of the other thing', 'The number goes up past a half', 'A key is pressed', 'Every so often', 'It is lower than', 'It is tapped or clicked', 'A signal comes'] as const;
export const DOES = ['Remove it', 'Remove the other thing', 'Put it back where it began', 'Move it to a place', 'Knock it', 'Hide it', 'Show it', 'Add to a value', 'Set a value', 'Play a sound', 'Say words', 'Make another one', 'Go to a scene', 'Begin the scene again', 'End the game', 'Send a signal', 'Let particles fly', 'Run a function'] as const;
const when = (...l: number[]) => (q: Record<string, number>) => l.includes(q.when), does = (...l: number[]) => (q: Record<string, number>) => l.includes(q.does);
/** What a new script begins with. */
export const FIRST = `extends Node3D

@export var speed := 90.0

func _ready():
\tprint("Hello from ", name)

func _process(delta):
\trotate_y(deg_to_rad(speed) * delta)
`;
export const GAME_NODES: Shader[] = [
  node('game3d', 'Game', [...Array.from({ length: RULES }, (_, i) => w(`r${i + 1}`, `Rule ${i + 1}`, RULE, { many: true })), w('acts', 'Script', SCRIPT), f('sharp', 'Sharpness', 1, 0.3, 2, { step: 0.05, fold: 'Picture' }), f('deep', 'Falls out of the world below', -50, -10000, 0, { unit: ' m', step: 1 })],
    [w('g', 'Game', GAME)], [o('pad', 'On a touch screen', ['Sticks and buttons', 'Only taps', 'Nothing']), o('grab', 'The mouse', ['Turns the camera', 'Turns it while pressed', 'Stays free']), o('pace', 'Pictures a second', ['As many as the screen', '60', '30']), o('eases', 'When it gets slow', ['Fewer dots', 'Stays sharp']), o('fits', 'Its picture', ['Fills the screen', 'Keeps its shape'])], 'Makes a scene playable. Wire it into Game of the 3D Scene, and press Play in the Game Studio. A scene plays without it too, and it then has no rules. The scene is played as its layer shows it, with every other layer of the timeline: words over it are its score, sounds are its music, and a layer that ends takes itself away.', 'settings input touch mouse rules score'),
  node('rule3d', 'Rule', [w('a', 'Thing', THING), w('b', 'Other thing', THING), w('on', 'Whose function', THING, { when: does(17) }), f('num', 'Number', 0, -1000, 1000, { when: when(3) }), f('each', 'Every', 1, 0.02, 3600, { unit: ' s', step: 0.05, when: when(5) }), f('low', 'Lower than', -10, -10000, 10000, { unit: ' m', step: 0.1, when: when(6) }), f('late', 'Waits', 0, 0, 3600, { unit: ' s', step: 0.05 }), f('much', 'So much', 1, -100000, 100000, { step: 1, when: does(7, 8) }), v('to', 'Place', [0, 0, 0], -10000, 10000, { when: does(3, 11) }), v('by', 'Knock', [0, 5, 0], -1000, 1000, { step: 0.1, when: does(4) }), f('long', 'For', 2, 0, 3600, { unit: ' s', step: 0.1, when: does(10) }), f('loud', 'Loudness', 1, 0, 4, { when: does(9) })],
    [w('r', 'Rule', RULE)], [o('when', 'When', [...WHENS], 1), o('does', 'Then', [...DOES], 1), o('often', 'Happens', ['Every time', 'Once'])], 'One thing that happens in a game: when this, then that. Wire it into the Game node. Without another thing, touching counts for whatever it touches. Name says which value, key, sound, scene, signal, function, particles or words are meant: a value can be shown by a layer of words that has its name in curly brackets, such as {score}.', 'event trigger when then action score collect win lose visual scripting blueprint', { show: 'text', says: [['name', 'Name', 'score'], ['key', 'Key or signal', 'E']] }),
  node('script3d', 'Game Script', [], [w('s', 'Script', SCRIPT)], [], 'A script in GDScript, the language of Godot, for the thing it is wired into, or for the whole scene when it is wired into the Game node. What is marked with @export can be set for each thing.', 'gdscript code godot', { show: 'code', says: [['code', 'Script', FIRST]] }),
];
learn(GAME_NODES);
export const GAME_OPS = new Set(['game3d', 'rule3d', 'script3d']);
