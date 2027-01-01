import { noise } from '../media/formula';
import type { Dial } from './model';
import type { ColourNode } from './nodes';
import { INPUTS, MOTIONS } from './physics/falls';
import { HEARD } from './hear';

/** Nodes that make a number instead of a picture. The number is what the slider at the end of the wire shows: 50 on an opacity is 50%. */
export type NumKind = 'number' | 'time' | 'wave' | 'wiggle' | 'random' | 'math' | 'range' | 'blend' | 'choose' | 'steps' | 'motion' | 'input' | 'value' | 'sound';
interface Maker { id: NumKind; name: string; hint: string; dials: Dial[]; run: (v: (id: string) => number, t: number, seed: number) => number }
const make = (id: NumKind, name: string, hint: string, dials: [string, string, number, number, number, Partial<Dial>?][], run: Maker['run']): Maker => ({ id, name, hint, run, dials: dials.map(([k, label, min, max, reset, more]) => ({ id: `u.${id}.${k}`, name: label, min, max, reset, step: 0.01, digits: 2, ...more })) });
const BIG = 1000, mod = (a: number, b: number) => (b ? a - b * Math.floor(a / b) : 0), safe = (x: number) => (Number.isFinite(x) ? x : 0), dice = (seed: number, i: number) => { const x = Math.sin(seed * 12.9898 + i * 78.233) * 43758.5453; return x - Math.floor(x); };
export const MATHS: [string, (a: number, b: number) => number][] = [['Add', (a, b) => a + b], ['Subtract', (a, b) => a - b], ['Multiply', (a, b) => a * b], ['Divide', (a, b) => a / b], ['Power', (a, b) => a ** b], ['Remainder', mod], ['Smaller one', Math.min], ['Larger one', Math.max], ['Without its sign', (a) => Math.abs(a)], ['Round to steps of B', (a, b) => (b ? Math.round(a / b) * b : a)], ['Sine of degrees', (a, b) => Math.sin((a * Math.PI) / 180) * (b || 1)]];
const whole = { step: 1, digits: 0 };
export const NUMBERS: Maker[] = [
  make('number', 'Number', 'One value for as many settings as you like', [['v', 'Value', -BIG, BIG, 50]], (v) => v('v')),
  make('time', 'Time', 'Counts the seconds', [['speed', 'Per second', -BIG, BIG, 1], ['from', 'Starts at', -BIG, BIG, 0]], (v, t) => v('from') + t * v('speed')),
  make('wave', 'Wave', 'Swings between two values', [['form', 'Form', 0, 3, 0, { ...whole, names: ['Sine', 'Triangle', 'Saw', 'On and off'] }], ['rate', 'Times a second', 0, 30, 1], ['low', 'Low', -BIG, BIG, 0], ['high', 'High', -BIG, BIG, 100], ['late', 'Shift', 0, 1, 0, { scale: 100, digits: 0, unit: '%', step: 0.01 }]],
    (v, t) => { const p = mod(t * v('rate') + v('late'), 1), f = Math.round(v('form')), k = f === 1 ? 1 - Math.abs(p * 2 - 1) : f === 2 ? p : f === 3 ? Number(p < 0.5) : 0.5 - Math.cos(p * Math.PI * 2) / 2; return v('low') + (v('high') - v('low')) * k; }),
  make('wiggle', 'Wiggle', 'Wanders about by chance', [['rate', 'Times a second', 0, 30, 2], ['low', 'Low', -BIG, BIG, 0], ['high', 'High', -BIG, BIG, 100], ['rough', 'Roughness', 1, 6, 1, whole], ['seed', 'Another way', 0, 99, 0, whole]], (v, t, s) => v('low') + (v('high') - v('low')) * (0.5 + noise(s + v('seed') * 101, t * v('rate'), v('rough')) / 2)),
  // What is heard comes in through `counted`, because only the film knows its sounds.
  make('sound', 'Sound', 'Goes up and down with the sound of the film', [['band', 'Listens to', 0, HEARD.length - 1, 0, { ...whole, names: HEARD }], ['low', 'Quiet', -BIG, BIG, 0], ['high', 'Loud', -BIG, BIG, 100], ['calm', 'Calms down in', 0, 2, 0.12, { unit: ' s' }]], (v) => v('low')),
  make('random', 'Random', 'Jumps to a new value', [['rate', 'Times a second', 0, 30, 2], ['low', 'Low', -BIG, BIG, 0], ['high', 'High', -BIG, BIG, 100], ['seed', 'Another way', 0, 99, 0, whole]], (v, t, s) => v('low') + (v('high') - v('low')) * dice((s % 9973) + Math.round(v('seed')) * 31, Math.floor(t * v('rate') + 1e-6))),
  make('math', 'Math', 'Works two values into one', [['op', 'What to do', 0, MATHS.length - 1, 0, { ...whole, names: MATHS.map(([n]) => n) }], ['a', 'A', -BIG, BIG, 0], ['b', 'B', -BIG, BIG, 0]], (v) => (MATHS[Math.round(v('op'))] ?? MATHS[0])[1](v('a'), v('b'))),
  make('range', 'Map range', 'Fits one stretch of values to another', [['v', 'Value', -BIG, BIG, 50], ['a0', 'From low', -BIG, BIG, 0], ['a1', 'From high', -BIG, BIG, 100], ['b0', 'To low', -BIG, BIG, 0], ['b1', 'To high', -BIG, BIG, 1], ['stop', 'At the ends', 0, 1, 0, { ...whole, names: ['Stop', 'Go on'] }], ['ease', 'Way', 0, 1, 0, { ...whole, names: ['Straight', 'Soft'] }]],
    (v) => { const w = v('a1') - v('a0'); let p = w ? (v('v') - v('a0')) / w : 0; if (!Math.round(v('stop'))) p = Math.min(1, Math.max(0, p)); if (Math.round(v('ease')) && p >= 0 && p <= 1) p = p * p * (3 - 2 * p); return v('b0') + (v('b1') - v('b0')) * p; }),
  make('blend', 'Mix two', 'Goes from A to B', [['a', 'A', -BIG, BIG, 0], ['b', 'B', -BIG, BIG, 100], ['k', 'How far', 0, 1, 0.5, { scale: 100, digits: 0, unit: '%' }]], (v) => v('a') + (v('b') - v('a')) * v('k')),
  make('choose', 'Choose', 'Gives one value or another', [['how', 'When A is', 0, 2, 0, { ...whole, names: ['above B', 'below B', 'the same as B'] }], ['a', 'A', -BIG, BIG, 0], ['b', 'B', -BIG, BIG, 0], ['yes', 'If so', -BIG, BIG, 100], ['no', 'If not', -BIG, BIG, 0]], (v) => { const a = v('a'), b = v('b'), h = Math.round(v('how')); return (h === 0 ? a > b : h === 1 ? a < b : Math.abs(a - b) < 1e-3) ? v('yes') : v('no'); }),
  make('steps', 'Steps', 'Moves in jumps instead of smoothly', [['v', 'Value', -BIG, BIG, 0], ['by', 'Steps of', 0, BIG, 10]], (v) => (v('by') ? Math.floor(v('v') / v('by') + 1e-6) * v('by') : v('v'))),
  // Which thing it is about stands in `say.thing`. The number itself comes from the physics, through `counted`.
  make('motion', 'Motion', 'How a thing with a Physics Body moves', [['what', 'What about it', 0, MOTIONS.length - 1, 0, { ...whole, names: [...MOTIONS] }], ['by', 'Times', -BIG, BIG, 1], ['add', 'And plus', -BIG, BIG, 0]], (v) => v('add')),
  // These two are alive while a game is played. In a film nobody plays, so they rest. A key and the name of a value stand in `say`.
  make('input', 'Player input', 'What whoever plays does: keys, sticks, taps', [['what', 'What', 0, INPUTS.length - 1, 0, { ...whole, names: [...INPUTS] }], ['by', 'Times', -BIG, BIG, 1], ['add', 'And plus', -BIG, BIG, 0]], (v) => v('add')),
  make('value', 'Game value', 'A value of the game by its name, such as the score', [['first', 'Begins with', -BIG, BIG, 0], ['by', 'Times', -BIG, BIG, 1], ['add', 'And plus', -BIG, BIG, 0]], (v) => v('first') * v('by') + v('add')),
];
const BY = new Map(NUMBERS.map((m) => [m.id, m]));
export const numOf = (n?: ColourNode) => BY.get(n?.num ?? 'number')!;
export const NUM_DIALS = NUMBERS.flatMap((m) => m.dials);
const seedOf = (id: string) => { let h = 7; for (let i = 0; i < id.length; i++) h = (Math.imul(h, 31) + id.charCodeAt(i)) | 0; return Math.abs(h); };

export type Drives = Record<string, string>;
/** What every number node gives at a moment. Wires that lead back to where they start count as not there. */
export function counted(nums: ColourNode[], drives: Drives, t: number, valueOf: (n: ColourNode, dial: string) => number, motion?: (thing: string, what: number) => number, given?: (n: ColourNode) => number | undefined, /** How loud a part of the sound is now, from 0 to 1. */ hear?: (band: number, calm: number) => number): (id: string) => number | undefined {
  const by = new Map(nums.map((n) => [n.id, n])), done = new Map<string, number>(), on = new Set<string>();
  const get = (id: string): number | undefined => {
    const n = by.get(id); if (!n || n.off || on.has(id)) return undefined; if (done.has(id)) return done.get(id); on.add(id); const m = numOf(n);
    const v = (k: string) => { const d = m.dials.find((x) => x.id === `u.${m.id}.${k}`)!, wire = drives[`n:${id}:${d.id}`], x = wire ? get(wire) : undefined; return x === undefined ? valueOf(n, d.id) : x / (d.scale ?? 1); };
    const now = given && (m.id === 'input' || m.id === 'value') ? given(n) : undefined, out = safe(now !== undefined ? now * v('by') + v('add') : m.id === 'motion' ? (motion && n.say?.thing ? motion(n.say.thing, Math.round(v('what'))) : 0) * v('by') + v('add') : m.id === 'sound' && hear ? v('low') + (v('high') - v('low')) * hear(Math.round(v('band')), v('calm')) : m.run(v, t, seedOf(id))); on.delete(id); done.set(id, out); return out;
  }; return get;
}
/** Whether a number node depends on another one, so that no circle can be wired. */
export const leans = (drives: Drives, id: string, on: string): boolean => { const seen = new Set<string>(), go = (x: string): boolean => x === on || (!seen.has(x) && !!seen.add(x) && Object.entries(drives).some(([k, from]) => k.startsWith(`n:${x}:`) && go(from))); return go(id); };
