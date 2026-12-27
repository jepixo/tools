/** Movements that are worked out while a layer is drawn: each letter, word or line on its own. Any other layer falls into tiles, columns or bands. */
import { dress, drawPlate, finish, grain, hasStyles, looks, once, type Sprite, type Way } from './fx';
import { newCanvas } from './assets';
import type { Node, Play, Show } from './model';
import { rad, styleReach } from './model';
import { moment } from './time';
import type { Piece as Words } from './text';

/** How a piece differs from where it rests. Distances are in letter heights. */
export interface Look {
  x?: number; y?: number; /** Size, and size in one direction. */ s?: number; sx?: number; sy?: number; /** Turned and slanted, in degrees. */ r?: number; k?: number; a?: number; blur?: number; /** What part of the piece shows, from and to, along x or y. */ cutx?: [number, number]; cuty?: [number, number];
  /** Another letter in its place. */ as?: string; /** Coloured ghosts to both sides. */ split?: number; /** Bands pushed sideways by this much. */ torn?: number; hue?: number; light?: number; /** Faint copies behind it. */ trail?: [n: number, x: number, y: number]; /** The point it turns and grows around, 0 to 1. */ px?: number; py?: number;
}
export interface Ctx { i: number; n: number; /** Chance, always the same for the same piece. */ rnd: (k: number) => number; /** Seconds. */ t: number; ch: string; /** Where the piece lies in the layer, 0 to 1. */ u: number; v: number }
export type Kind = 'in' | 'loop';
export interface Act { id: string; name: string; set: string; by: Play['by']; long: number; gap: number; order?: Play['order']; look: (p: number, c: Ctx) => Look }

/* ---------- ways to arrive ---------- */
const { sin, cos, PI, min, max, abs, floor, pow } = Math, TAU = PI * 2;
const out = (p: number) => 1 - pow(1 - p, 3), far = (p: number) => 1 - pow(1 - p, 5), both = (p: number) => (p < 0.5 ? 4 * p * p * p : 1 - pow(-2 * p + 2, 3) / 2), back = (p: number) => 1 + 2.7 * pow(p - 1, 3) + 1.7 * pow(p - 1, 2);
const spring = (p: number) => (p <= 0 ? 0 : p >= 1 ? 1 : pow(2, -9 * p) * sin((p * 8 - 0.75) * (TAU / 3)) + 1), drop = (p: number): number => { const n = 7.5625, d = 2.75; return p < 1 / d ? n * p * p : p < 2 / d ? n * (p -= 1.5 / d) * p + 0.75 : p < 2.5 / d ? n * (p -= 2.25 / d) * p + 0.9375 : n * (p -= 2.625 / d) * p + 0.984375; };
const soon = (p: number, k = 3) => min(1, p * k), ODD = '!<>-_\\/[]{}=+*^?#01ABCDEFXYZ%&$@'.split('');
type Row = [id: string, name: string, by: Play['by'], long: number, gap: number, look: Act['look'], order?: Play['order']];
const set = (name: string, l: Row[]): Act[] => l.map(([id, n, by, long, gap, look, order]) => ({ id, name: n, set: name, by, long, gap, look, order }));
/** The same lists serve for coming in and, backwards, for leaving. `p` runs from 0, away, to 1, at rest. */
export const ARRIVE: Act[] = [
  ...set('Simple', [
    ['fade', 'Fade', 'whole', 0.6, 0, (p) => ({ a: p })], ['fade-letters', 'Fade letters', 'letter', 1, 0.7, (p) => ({ a: p })], ['fade-words', 'Fade words', 'word', 1, 0.7, (p) => ({ a: p })], ['fade-mixed', 'Appear at random', 'letter', 1.2, 0.8, (p) => ({ a: p }), 'mixed'],
    ['rise', 'Rise', 'whole', 0.7, 0, (p) => ({ a: soon(p), y: (1 - out(p)) * 0.8 })], ['sink', 'Sink in', 'whole', 0.7, 0, (p) => ({ a: soon(p), y: (out(p) - 1) * 0.8 })], ['left', 'From the left', 'whole', 0.7, 0, (p) => ({ a: soon(p), x: (far(p) - 1) * 3 })], ['right', 'From the right', 'whole', 0.7, 0, (p) => ({ a: soon(p), x: (1 - far(p)) * 3 })],
    ['zoom', 'Zoom in', 'whole', 0.6, 0, (p) => ({ a: soon(p), s: out(p) })], ['zoom-out', 'Zoom out', 'whole', 0.6, 0, (p) => ({ a: soon(p, 2), s: 1 + (1 - out(p)) * 1.6 })], ['wipe', 'Wipe', 'whole', 0.8, 0, (p) => ({ cutx: [0, both(p)] })], ['open', 'Open from the middle', 'whole', 0.8, 0, (p) => ({ cutx: [0.5 - both(p) / 2, 0.5 + both(p) / 2] })],
  ]),
  ...set('Typing', [
    ['type', 'Typewriter', 'letter', 1.4, 0.95, (p) => ({ a: p > 0.02 ? 1 : 0 })], ['type-words', 'Word by word', 'word', 1.4, 0.95, (p) => ({ a: p > 0.02 ? 1 : 0 })], ['stamp-type', 'Hard keys', 'letter', 1.6, 0.85, (p) => ({ a: p > 0 ? 1 : 0, s: 1 + (1 - out(p)) * 0.5 })], ['spoken', 'As it is spoken', 'word', 1.8, 0.8, (p) => ({ a: soon(p, 5), s: p <= 0 ? 0.6 : 0.7 + 0.3 * back(p) })],
    ['decode', 'Decode', 'letter', 1.6, 0.6, (p, c) => ({ a: p > 0 ? 1 : 0, as: p < 1 ? ODD[floor(c.rnd(floor(p * 9)) * ODD.length)] : undefined })], ['matrix', 'Falling code', 'letter', 1.6, 0.6, (p, c) => ({ a: soon(p, 2), y: (out(p) - 1) * 2, as: p < 0.85 ? ODD[floor(c.rnd(floor(p * 12)) * ODD.length)] : undefined }), 'mixed'], ['counter', 'Rolling numbers', 'letter', 1.4, 0.4, (p, c) => ({ a: p > 0 ? 1 : 0, as: p < 1 ? String(floor(c.rnd(floor(p * 14)) * 10)) : undefined, y: p < 1 ? ((p * 14) % 1) * 0.3 - 0.15 : 0, cuty: [0, 1] })],
  ]),
  ...set('Bouncy', [
    ['pop', 'Pop', 'whole', 0.6, 0, (p) => ({ a: soon(p, 5), s: back(p) })], ['pop-letters', 'Pop letters', 'letter', 1, 0.65, (p) => ({ a: soon(p, 5), s: max(0, back(p)) })], ['pop-words', 'Pop words', 'word', 1, 0.6, (p) => ({ a: soon(p, 5), s: max(0, back(p)) })], ['spring', 'Spring', 'letter', 1.4, 0.45, (p) => ({ a: soon(p, 6), s: spring(p) })],
    ['jelly', 'Jelly', 'whole', 1.1, 0, (p) => ({ a: soon(p, 8), sx: spring(p), sy: 2 - spring(min(1, p + 0.04)) })], ['drop', 'Drop', 'letter', 1.3, 0.5, (p) => ({ a: soon(p, 8), y: (drop(p) - 1) * 3 })], ['drop-words', 'Falling words', 'word', 1.3, 0.5, (p) => ({ a: soon(p, 8), y: (drop(p) - 1) * 4 })], ['hop', 'Hop up', 'letter', 1.1, 0.6, (p) => ({ a: soon(p, 5), y: (1 - back(p)) * 1.2 })],
    ['squash', 'Splat', 'letter', 1.1, 0.5, (p) => ({ a: soon(p, 8), y: p < 0.45 ? (pow(p / 0.45, 2) - 1) * 2.4 : 0, sy: p < 0.45 ? 1.25 : 0.45 + 0.55 * spring((p - 0.45) / 0.55), sx: p < 0.45 ? 0.8 : 1.6 - 0.6 * spring((p - 0.45) / 0.55), py: 1 })], ['swing-in', 'Swing in', 'word', 1.3, 0.4, (p) => ({ a: soon(p, 5), r: (1 - spring(p)) * 60, py: 0 })], ['rubber', 'Rubber band', 'whole', 1, 0, (p) => ({ a: soon(p, 8), sx: 1 + (1 - p) * sin(p * PI * 5) * 0.6, sy: 1 - (1 - p) * sin(p * PI * 5) * 0.4 })],
  ]),
  ...set('Sliding', [
    ['up', 'Up through a slot', 'letter', 1, 0.6, (p) => ({ y: (1 - far(p)) * 1.2, cuty: [0, 1] })], ['down', 'Down through a slot', 'letter', 1, 0.6, (p) => ({ y: (far(p) - 1) * 1.2, cuty: [0, 1] })], ['up-lines', 'Lines through a slot', 'line', 1.1, 0.4, (p) => ({ y: (1 - far(p)) * 1.3, cuty: [0, 1] })], ['up-words', 'Words through a slot', 'word', 1.1, 0.5, (p) => ({ y: (1 - far(p)) * 1.2, cuty: [0, 1] })], ['zip', 'Zipper', 'letter', 1, 0.5, (p, c) => ({ y: (1 - far(p)) * (c.i % 2 ? 1.4 : -1.4), cuty: [0, 1] })],
    ['cascade', 'Cascade', 'letter', 1.1, 0.7, (p) => ({ a: soon(p, 2), x: (1 - out(p)) * 0.9 })], ['fly', 'Fly in', 'letter', 1.1, 0.6, (p) => ({ a: soon(p, 3), x: (1 - far(p)) * 9 })], ['rush', 'Rush in', 'whole', 0.7, 0, (p) => ({ x: (1 - far(p)) * -14, k: (1 - far(p)) * 35, blur: (1 - far(p)) * 0.12 })], ['sides', 'From both sides', 'line', 0.9, 0.2, (p, c) => ({ a: soon(p), x: (1 - far(p)) * (c.i % 2 ? 6 : -6) })], ['split-x', 'Meet in the middle', 'letter', 1, 0.2, (p, c) => ({ a: soon(p), x: (1 - far(p)) * (c.u < 0.5 ? -4 : 4) })], ['spread', 'Spread out', 'letter', 1, 0, (p, c) => ({ a: soon(p), x: (out(p) - 1) * (c.u - 0.5) * c.n * 0.5 })], ['gather', 'Draw together', 'letter', 1.2, 0, (p, c) => ({ a: out(p), x: (1 - out(p)) * (c.u - 0.5) * c.n * 0.7 })], ['wave-in', 'Come in on a wave', 'letter', 1.4, 0.6, (p) => ({ a: soon(p, 3), y: sin(p * PI * 2) * (1 - p) * 1.1, x: (1 - out(p)) * 0.8 })],
  ]),
  ...set('Turning', [
    ['flip', 'Flip', 'letter', 1, 0.6, (p) => ({ a: soon(p, 4), sx: cos((1 - out(p)) * PI * 0.5) * (p > 0 ? 1 : 0) })], ['tilt', 'Fold up', 'letter', 1, 0.6, (p) => ({ a: soon(p, 4), sy: sin(out(p) * PI * 0.5), k: (1 - out(p)) * -30, py: 1 })], ['fold', 'Fold down', 'line', 1, 0.5, (p) => ({ a: soon(p, 4), sy: sin(out(p) * PI * 0.5), py: 0 })], ['spin-3d', 'Turning coins', 'letter', 1.4, 0.4, (p) => ({ a: soon(p, 5), sx: cos((1 - out(p)) * PI * 3) })], ['tumble', 'Tumble', 'letter', 1.2, 0.5, (p) => ({ a: soon(p, 3), sy: cos((1 - out(p)) * PI * 2.5), y: (out(p) - 1) * 1.6 })],
    ['spin', 'Spin in', 'whole', 0.8, 0, (p) => ({ a: soon(p), s: out(p), r: (out(p) - 1) * 360 })], ['roll', 'Roll in', 'letter', 1.1, 0.6, (p) => ({ a: soon(p, 4), x: (out(p) - 1) * 1.8, r: (out(p) - 1) * 220 })], ['twist', 'Twist', 'letter', 1, 0.6, (p) => ({ a: soon(p), r: (1 - back(p)) * 90, s: out(p) })], ['swirl', 'Whirl', 'letter', 1.5, 0.35, (p, c) => { const q = 1 - out(p), w = q * 7 + c.rnd(1) * TAU; return { a: soon(p, 2), x: cos(w) * q * 3, y: sin(w) * q * 3, r: q * 540, s: 1 - q * 0.7 }; }], ['door', 'Hinge', 'word', 1, 0.4, (p) => ({ a: soon(p, 4), sx: sin(out(p) * PI * 0.5), k: (1 - out(p)) * 24, px: 0 })],
  ]),
  ...set('Soft and light', [
    ['blur', 'Out of focus', 'whole', 0.9, 0, (p) => ({ a: soon(p, 1.5), blur: (1 - out(p)) * 0.5 })], ['blur-letters', 'Letters come into focus', 'letter', 1.3, 0.6, (p) => ({ a: p, blur: (1 - out(p)) * 0.35 })], ['blur-words', 'Words come into focus', 'word', 1.3, 0.6, (p) => ({ a: p, blur: (1 - out(p)) * 0.35, y: (1 - out(p)) * 0.3 })], ['haze', 'Drift out of the haze', 'letter', 1.6, 0.5, (p, c) => ({ a: p, blur: (1 - p) * 0.4, x: (1 - out(p)) * (c.rnd(1) - 0.5) * 2, y: (1 - out(p)) * (c.rnd(2) - 0.5) * 2 }), 'mixed'], ['film', 'Film title', 'letter', 1.8, 0.2, (p, c) => ({ a: p, s: 1.12 - 0.12 * out(p), x: (out(p) - 1) * (c.u - 0.5) * -c.n * 0.18, blur: (1 - p) * 0.12 }), 'middle'],
    ['flash', 'Flash', 'whole', 0.6, 0, (p) => ({ a: soon(p, 6), light: 1 + (1 - p) * 4, blur: (1 - p) * 0.1, s: 1 + (1 - out(p)) * 0.2 })], ['flash-letters', 'Sparks', 'letter', 1.2, 0.7, (p) => ({ a: soon(p, 5), light: 1 + (1 - p) * 5, s: 1 + (1 - out(p)) * 0.6 }), 'mixed'], ['neon', 'Neon tube', 'letter', 1.5, 0.35, (p, c) => ({ a: p >= 1 ? 1 : p <= 0 ? 0 : c.rnd(floor(p * 12)) < p ? 1 : 0.12, light: p < 1 ? 1.5 : 1 }), 'mixed'], ['rainbow', 'Through the rainbow', 'letter', 1.4, 0.5, (p) => ({ a: soon(p, 3), hue: (1 - p) * 360, y: (1 - out(p)) * 0.6 })],
  ]),
  ...set('Glitch', [
    ['glitch', 'Glitch', 'whole', 0.8, 0, (p, c) => { const f = floor(p * 14), q = 1 - p; return { a: p <= 0 ? 0 : c.rnd(f) > q * 0.6 ? 1 : 0.25, x: (c.rnd(f + 20) - 0.5) * q * 0.8, split: q * 0.35, torn: c.rnd(f + 40) > 0.35 ? q * 0.9 : 0 }; }], ['split', 'Colours fall apart', 'whole', 0.7, 0, (p) => ({ a: soon(p, 3), split: (1 - out(p)) * 0.8 })], ['torn', 'Torn strips', 'whole', 0.8, 0, (p) => ({ a: soon(p, 3), torn: (1 - far(p)) * 6 })], ['static', 'Bad signal', 'letter', 1.1, 0.5, (p, c) => ({ a: p <= 0 ? 0 : p >= 1 ? 1 : c.rnd(floor(p * 10)) > 0.4 ? 1 : 0, x: p < 1 ? (c.rnd(floor(p * 10) + 9) - 0.5) * 0.5 : 0, y: p < 1 ? (c.rnd(floor(p * 10) + 30) - 0.5) * 0.5 : 0, split: p < 1 ? 0.12 : 0 }), 'mixed'], ['screen', 'Old television', 'whole', 0.7, 0, (p) => ({ a: p > 0 ? 1 : 0, sy: p < 0.5 ? 0.03 : 0.03 + 0.97 * out(p * 2 - 1), sx: out(min(1, p * 2)), light: 1 + (1 - p) * 4 })], ['shake-in', 'Shake into place', 'letter', 0.9, 0, (p, c) => ({ a: soon(p, 3), x: (c.rnd(floor(p * 18)) - 0.5) * (1 - p) * 1.4, y: (c.rnd(floor(p * 18) + 50) - 0.5) * (1 - p) * 1.4 })],
  ]),
  ...set('Wild', [
    ['slam', 'Slam', 'whole', 0.6, 0, (p) => ({ a: soon(p, 4), s: p < 0.4 ? 5 - 4 * pow(p / 0.4, 2) : 1 + sin((p - 0.4) * 40) * (1 - p) * 0.08, r: p < 0.4 ? (1 - p / 0.4) * -8 : 0 })], ['slam-words', 'Words slam down', 'word', 1.4, 0.65, (p) => ({ a: soon(p, 4), s: p < 0.5 ? 4 - 3 * pow(p / 0.5, 2) : 1 + sin((p - 0.5) * 36) * (1 - p) * 0.12 })], ['explode', 'Out of an explosion', 'letter', 1.1, 0, (p, c) => { const q = 1 - far(p), w = c.rnd(1) * TAU, d = 3 + c.rnd(2) * 7; return { a: soon(p, 3), x: cos(w) * q * d, y: sin(w) * q * d, r: q * (c.rnd(3) - 0.5) * 900, s: 1 + q * (c.rnd(4) * 3 - 0.8) }; }], ['implode', 'Out of one point', 'letter', 1.1, 0.2, (p, c) => { const q = 1 - back(p); return { a: soon(p, 5), x: -(c.u - 0.5) * c.n * 0.55 * q, y: sin(p * PI) * (c.i % 2 ? 1 : -1), s: max(0, 1 - q), r: q * 360 }; }],
    ['rain', 'Rain', 'letter', 1.6, 0.6, (p, c) => ({ a: soon(p, 4), y: (drop(p) - 1) * (5 + c.rnd(1) * 6), sy: p < 0.36 ? 1.6 : 1 }), 'mixed'], ['meteor', 'Meteors', 'letter', 1.2, 0.6, (p) => ({ a: soon(p, 5), x: (1 - far(p)) * 7, y: (far(p) - 1) * 7, s: 1 + (1 - far(p)) * 1.5, trail: [5, (1 - far(p)) * 1.2, (far(p) - 1) * 1.2], light: 1 + (1 - p) * 2 }), 'mixed'], ['ghosts', 'Trailing ghosts', 'whole', 0.9, 0, (p) => ({ a: soon(p, 4), x: (far(p) - 1) * 6, trail: [6, (far(p) - 1) * 1.1, 0] })], ['tunnel', 'Tunnel', 'letter', 1.3, 0.5, (p) => ({ a: soon(p, 2), s: 1 + (1 - far(p)) * 9, blur: (1 - far(p)) * 0.2 }), 'mixed'], ['stretch', 'Stretched', 'letter', 1, 0.5, (p) => ({ a: soon(p, 4), sy: 1 + (1 - far(p)) * 6, sx: 0.3 + 0.7 * out(p), py: 1 })], ['stretch-x', 'Chewing gum', 'whole', 0.9, 0, (p) => ({ a: soon(p, 5), sx: 1 + (1 - spring(p)) * 3, sy: min(1, 0.2 + p * 1.6) })],
    ['magnet', 'Magnet', 'letter', 1.3, 0.3, (p, c) => ({ a: soon(p, 3), x: (1 - far(p)) * (c.rnd(1) - 0.5) * 12, y: (1 - far(p)) * (c.rnd(2) - 0.5) * 6, k: (1 - p) * 50 }), 'edges'], ['orbit', 'Orbit', 'letter', 1.5, 0, (p, c) => { const q = 1 - out(p), w = (c.i / c.n) * TAU + q * 6; return { a: soon(p, 3), x: q * (cos(w) * 3 - (c.u - 0.5) * c.n * 0.55), y: q * sin(w) * 3, r: q * 180 }; }], ['domino', 'Dominoes', 'letter', 1.3, 0.6, (p) => ({ a: soon(p, 6), r: (1 - drop(p)) * -95, px: 0, py: 1 })],
  ]),
];

/* ---------- ways to go on moving: `p` runs from 0 to 1 again and again ---------- */
const wave = (p: number, c: Ctx, k = 1) => sin((p - (c.i / max(1, min(c.n, 14))) * k) * TAU);
export const KEEP: Act[] = [
  ...set('Gentle', [
    ['float', 'Float', 'whole', 2.4, 0, (p) => ({ y: sin(p * TAU) * 0.14 })], ['breathe', 'Breathe', 'whole', 2.4, 0, (p) => ({ s: 1 + sin(p * TAU) * 0.05 })], ['sway', 'Sway', 'whole', 2.4, 0, (p) => ({ r: sin(p * TAU) * 4 })], ['pendulum', 'Pendulum', 'whole', 2, 0, (p) => ({ r: sin(p * TAU) * 9, py: 0 })], ['pulse', 'Pulse', 'whole', 1, 0, (p) => ({ s: 1 + pow(max(0, sin(p * TAU)), 3) * 0.12 })], ['heart', 'Heartbeat', 'whole', 1.1, 0, (p) => ({ s: 1 + (p < 0.15 ? sin((p / 0.15) * PI) * 0.16 : p > 0.25 && p < 0.4 ? sin(((p - 0.25) / 0.15) * PI) * 0.1 : 0) })], ['glow-in-out', 'Dim and bright', 'whole', 1.6, 0, (p) => ({ a: 0.65 + 0.35 * cos(p * TAU) })],
  ]),
  ...set('Letters', [
    ['wave', 'Wave', 'letter', 1.4, 0, (p, c) => ({ y: wave(p, c) * 0.2 })], ['wave-size', 'Growing wave', 'letter', 1.4, 0, (p, c) => ({ s: 1 + max(0, wave(p, c)) * 0.28 })], ['wave-turn', 'Rocking letters', 'letter', 1.4, 0, (p, c) => ({ r: wave(p, c) * 14 })], ['jump', 'Jumping letters', 'letter', 1.4, 0, (p, c) => { const q = (((p - (c.i / c.n) * 0.6) % 1) + 1) % 1; return { y: q < 0.35 ? -sin((q / 0.35) * PI) * 0.55 : 0, sy: q > 0.35 && q < 0.5 ? 1 - sin(((q - 0.35) / 0.15) * PI) * 0.2 : 1, py: 1 }; }], ['coins', 'Turning letters', 'letter', 2.4, 0, (p, c) => { const q = (((p - (c.i / c.n) * 0.5) % 1) + 1) % 1; return { sx: q < 0.4 ? cos(both(q / 0.4) * TAU) : 1 }; }], ['snake', 'Snake', 'letter', 2, 0, (p, c) => ({ y: wave(p, c, 1.6) * 0.24, r: cos((p - (c.i / min(c.n, 14)) * 1.6) * TAU) * 14 })], ['drunk', 'Tipsy', 'letter', 3, 0, (p, c) => ({ y: sin(p * TAU + c.rnd(1) * 9) * 0.12, r: sin(p * TAU + c.rnd(2) * 9) * 12 })], ['words-jump', 'Dancing words', 'word', 1.2, 0, (p, c) => ({ y: -abs(sin((p + c.i * 0.25) * PI * 2)) * 0.25, r: sin((p + c.i * 0.25) * TAU) * 4 })],
  ]),
  ...set('Light', [
    ['shine', 'Shine', 'letter', 2, 0, (p, c) => ({ light: 1 + pow(max(0, cos((p * 1.6 - 0.3 - c.u) * 3.4)), 14) * 1.3 })], ['rainbow', 'Rainbow', 'letter', 2, 0, (p, c) => ({ hue: ((p - c.u) * 360 + 720) % 360 })], ['hue', 'Changing colour', 'whole', 3, 0, (p) => ({ hue: p * 360 })], ['blink', 'Blink', 'whole', 1, 0, (p) => ({ a: p < 0.5 ? 1 : 0 })], ['strobe', 'Strobe', 'whole', 0.3, 0, (p) => ({ a: p < 0.5 ? 1 : 0.15 })], ['neon', 'Faulty neon', 'letter', 3, 0, (_p, c) => ({ a: c.rnd(floor(c.t * 14)) > 0.93 || (c.i % 5 === 2 && c.rnd(floor(c.t * 9) + 99) > 0.6) ? 0.25 : 1 })], ['candle', 'Candle light', 'whole', 2, 0, (_p, c) => ({ light: 0.85 + c.rnd(floor(c.t * 16)) * 0.35 })],
  ]),
  ...set('Wild', [
    ['shake', 'Shake', 'whole', 0.5, 0, (_p, c) => { const f = floor(c.t * 24); return { x: (c.rnd(f) - 0.5) * 0.16, y: (c.rnd(f + 500) - 0.5) * 0.16, r: (c.rnd(f + 900) - 0.5) * 3 }; }], ['tremble', 'Trembling letters', 'letter', 0.5, 0, (_p, c) => { const f = floor(c.t * 18); return { x: (c.rnd(f) - 0.5) * 0.12, y: (c.rnd(f + 500) - 0.5) * 0.12, r: (c.rnd(f + 900) - 0.5) * 8 }; }], ['hand', 'Drawn by hand', 'letter', 0.8, 0, (_p, c) => { const f = floor(c.t * 5); return { r: (c.rnd(f) - 0.5) * 7, y: (c.rnd(f + 500) - 0.5) * 0.06, s: 0.97 + c.rnd(f + 900) * 0.06 }; }], ['glitch', 'Glitch', 'whole', 2, 0, (p, c) => { const f = floor(c.t * 18), on = p > 0.72; return on ? { x: (c.rnd(f) - 0.5) * 0.3, split: 0.05 + c.rnd(f + 5) * 0.16, torn: c.rnd(f + 9) > 0.4 ? 0.7 : 0 } : { split: 0.02 }; }], ['split', 'Colours apart', 'whole', 1.2, 0, (p) => ({ split: 0.05 + abs(sin(p * TAU)) * 0.1 })],
    ['spin', 'Spin', 'whole', 2.4, 0, (p) => ({ r: p * 360 })], ['flip', 'Flip over', 'whole', 2, 0, (p) => ({ sx: cos(p * TAU) })], ['jelly', 'Jelly', 'whole', 1, 0, (p) => ({ sx: 1 + sin(p * TAU) * 0.1, sy: 1 - sin(p * TAU) * 0.1, py: 1 })], ['bounce', 'Bounce', 'whole', 1, 0, (p) => ({ y: -abs(sin(p * PI)) * 0.7, sy: 1 - pow(abs(cos(p * PI)), 12) * 0.2, sx: 1 + pow(abs(cos(p * PI)), 12) * 0.14, py: 1 })], ['tick', 'Ticking', 'whole', 1, 0, (p) => ({ r: p < 0.5 ? -6 : 6 })], ['magma', 'Heat', 'letter', 2, 0, (p, c) => ({ sy: 1 + wave(p, c, 2) * 0.16, k: wave(p, c, 1.4) * 9, py: 1 })],
  ]),
];
const HERE = new Map(ARRIVE.map((a) => [a.id, a])), ON = new Map(KEEP.map((a) => [a.id, a]));
export const actOf = (id: string, kind: keyof Show) => (kind === 'loop' ? ON : HERE).get(id);
/** The settings a movement starts with. */
export const playOf = (a: Act): Play => ({ id: a.id, long: a.long, by: a.by, gap: a.gap, ...(a.order && { order: a.order }) });

/** How far a movement started at a moment has come. Used while pages are shown, where clicks set the time. */
export const actedAt = (n: Node, now: number, from: number | null, to: number | null): Acting | null => { const s = n.show; if (!s) return null; const li = s.in?.long || 0.001, lo = s.out?.long || 0.001, a = from === null ? (s.in ? 0 : 1) : max(0, min(1, (now - from) / li)), b = to === null ? 1 : 1 - max(0, min(1, (now - to) / lo)); return a < 1 || b < 1 || s.loop ? { in: a, out: b, at: now - (from ?? 0), show: s } : null; };

/* ---------- when ---------- */
export interface Acting { in: number; out: number; at: number; show: Show; /** Not there at all: it has yet to come, or has left. */ gone?: boolean; /** Where the paragraphs of a text move one after another: what each of them is doing. */ parts?: (par: number) => { in: number; out: number; at: number; gone?: boolean } }
const free = new WeakMap<Show, { s: Show | null }>();
/** The movements that follow the timeline. Those that something sets off wait until the pages are shown. */
const untied = (s: Show): Show | null => { let v = free.get(s); if (!v) { const o = Object.fromEntries(Object.entries(s).filter(([, p]) => p && !p.on)) as Show; free.set(s, (v = { s: Object.keys(o).length ? o : null })); } return v.s; };
/** What a layer is doing right now, or nothing while it rests. */
export function acting(n: Node, t = moment.live, len = moment.len): Acting | null {
  return moment.cues ? moment.cues(n) : onTimeline(n, t, len);
}
/** What the timeline alone makes a layer do. */
export function onTimeline(n: Node, t: number, len: number): Acting | null {
  const s = n.show && untied(n.show); if (!s || !len) return null; const from = n.span?.[0] ?? 0, to = min(n.span?.[1] ?? len, len), li = s.in?.long ?? 0, lo = s.out?.long ?? 0, k = li + lo > to - from ? (to - from) / (li + lo) : 1;
  const a = li ? (t - from) / (li * k) : 1, b = lo ? (to - t) / (lo * k) : 1; return a < 1 || b < 1 || s.loop ? { in: max(0, min(1, a)), out: max(0, min(1, b)), at: t - from, show: s } : null;
}
const chance = (i: number, k: number) => { let h = Math.imul(i * 374761393 + k * 668265263 + 1274126177, 1103515245); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const turnIn = (i: number, n: number, o: Play['order']) => { if (n < 2) return 0; const u = i / (n - 1); switch (o) { case 'last': return 1 - u; case 'middle': return abs(u - 0.5) * 2; case 'edges': return 1 - abs(u - 0.5) * 2; case 'mixed': { const k = Array.from({ length: n }, (_, j) => chance(j, 77)), me = k[i]; return k.filter((x) => x < me).length / (n - 1); } default: return u; } };
const mixedUp = new Map<string, number>(); const turnOf = (i: number, n: number, o: Play['order']) => { if (o !== 'mixed') return turnIn(i, n, o); const key = `${i}/${n}`; let v = mixedUp.get(key); if (v === undefined) { if (mixedUp.size > 5000) mixedUp.clear(); v = turnIn(i, n, o); mixedUp.set(key, v); } return v; };
const strong = (l: Look, m: number): Look => { if (m === 1) return l; const o = { ...l }; for (const k of ['x', 'y', 'r', 'k', 'blur', 'split', 'torn'] as const) if (o[k]) o[k] = o[k]! * m; for (const k of ['s', 'sx', 'sy'] as const) if (o[k] !== undefined && o[k]! > 1) o[k] = 1 + (o[k]! - 1) * m; return o; };
/** Two movements at once. */
const sum = (a: Look, b: Look): Look => ({ ...a, ...b, x: (a.x ?? 0) + (b.x ?? 0), y: (a.y ?? 0) + (b.y ?? 0), r: (a.r ?? 0) + (b.r ?? 0), k: (a.k ?? 0) + (b.k ?? 0), s: (a.s ?? 1) * (b.s ?? 1), sx: (a.sx ?? 1) * (b.sx ?? 1), sy: (a.sy ?? 1) * (b.sy ?? 1), a: (a.a ?? 1) * (b.a ?? 1), blur: (a.blur ?? 0) + (b.blur ?? 0), split: (a.split ?? 0) + (b.split ?? 0), torn: (a.torn ?? 0) + (b.torn ?? 0), hue: (a.hue ?? 0) + (b.hue ?? 0), light: (a.light ?? 1) * (b.light ?? 1) });
function lookNow(w: Acting, i: number, n: number, ch: string, u: number, v: number): Look {
  const c: Ctx = { i, n, rnd: (k) => chance(i, k), t: w.at, ch, u, v }; let o: Look = {}, any = false; const put = (l: Look) => { o = any ? sum(o, l) : l; any = true; };
  const step = (p: Play, q: number, kind: 'in' | 'out') => { const a = actOf(p.id, kind); if (!a || q >= 1) return; const g = n > 1 ? min(0.95, p.gap) : 0, at = kind === 'out' ? 1 - turnOf(i, n, p.order) : turnOf(i, n, p.order); put(strong(a.look(max(0, min(1, (q - at * g) / (1 - g))), c), p.much ?? 1)); };
  if (w.show.in) step(w.show.in, w.in, 'in'); if (w.show.out) step(w.show.out, w.out, 'out'); const l = w.show.loop, a = l && actOf(l.id, 'loop'); if (l && a) put(strong(a.look((((w.at / max(0.05, l.long)) % 1) + 1) % 1, c), l.much ?? 1)); return o;
}
/** The finest cut that any of the movements asks for. */
const FINE = { letter: 0, word: 1, line: 2, whole: 3 } as const;
const cutOf = (w: Acting): Play['by'] => ([w.in < 1 && w.show.in, w.out < 1 && w.show.out, w.show.loop].filter(Boolean) as Play[]).map((p) => p.by).sort((a, b) => FINE[a] - FINE[b])[0] ?? 'whole';

/* ---------- pieces ---------- */
type Bit = Words;
interface Piece { text: string; /** Its cell in the layer's box. */ x: number; y: number; w: number; h: number; base: number; s?: Bit['s']; par?: number }
let cutter: Intl.Segmenter | undefined; const letters = (t: string) => (typeof Intl !== 'undefined' && 'Segmenter' in Intl ? [...(cutter ??= new Intl.Segmenter(undefined, { granularity: 'grapheme' })).segment(t)].map((x) => x.segment) : [...t]);
/** Scripts whose letters join up, or run the other way, are not taken apart. */
const JOINED = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufeff]/;
const measure = newCanvas(1, 1).getContext('2d')!;
function piecesOf(n: Node & { type: 'text' }, e: Way, by: Play['by']): Piece[] {
  const { lines, y } = e.words!.lines(), out: Piece[] = [], lh = n.size * n.line; let styled = false; e.words!.write(measure, ''); const wid = (t: string) => measure.measureText(t).width;
  for (const l of lines) for (const r of (l.words ?? [{ text: l.text, x: l.x }]) as Bit[]) { if (r.s || styled) { e.words!.write(measure, '', r.s); styled = !!r.s; } const base = y + l.y - (r.s?.up ?? 0), size = r.s?.size ?? n.size, how = JOINED.test(r.text) ? 'line' : by, bits = how === 'letter' ? letters(r.text) : how === 'word' ? r.text.split(/(?<=\s)(?=\S)/) : [r.text]; let done = ''; for (const b of bits) { const x = r.x + wid(done); done += b; const t = b.trimEnd(); if (t) out.push({ text: t, x, w: max(1, wid(t)), y: base - size * 0.95, h: max((lh * size) / n.size, size * 1.25), base, s: r.s, par: l.par }); } } return out;
}
/** The pieces of each paragraph and the room they take. */
function groups(l: Piece[]) { const o = new Map<number, { at: number; n: number; box: { x: number; y: number; w: number; h: number } }>(); l.forEach((p, i) => { const g = o.get(p.par ?? 0), b = g?.box; if (!g || !b) return void o.set(p.par ?? 0, { at: i, n: 1, box: { x: p.x, y: p.y, w: p.w, h: p.h } }); g.n++; const x = min(b.x, p.x), y = min(b.y, p.y); g.box = { x, y, w: max(b.x + b.w, p.x + p.w) - x, h: max(b.y + b.h, p.y + p.h) - y }; }); return o; }
const kinds = { back: 'b', front: 'f' } as const;
/** One piece of a text with all its looks. What lies behind the letters comes on its own, so that no letter covers its neighbour. */
function written(n: Node & { type: 'text' }, e: Way, k: number, p: Piece, text: string, part: 'back' | 'front'): Sprite {
  const s = n.styles && { ...n.styles, plate: undefined }, pad = n.size * 0.35 + n.strokeW;
  return once(`${n.id}@${k.toFixed(3)}:${kinds[part]}${p.x.toFixed(1)},${p.base.toFixed(1)},${text}`, [...looks(n), ...e.extra, n.styles], true, () => {
    e.words!.write(measure, '', p.s); const w = max(p.w, measure.measureText(text).width) + pad * 2, h = p.h + pad * 2, c = newCanvas(w * k, h * k), g = c.getContext('2d')!; g.scale(c.width / w, c.height / h);
    // The colours of a run across the whole text stay where they are.
    if (n.grad) { const o = newCanvas(c.width, c.height), q = o.getContext('2d')!; q.scale(c.width / w, c.height / h); q.translate(pad, pad + p.base - p.y); e.words!.write(q, text, p.s); q.setTransform(1, 0, 0, 1, 0, 0); q.globalCompositeOperation = 'source-in'; q.scale(c.width / w, c.height / h); q.translate(pad - p.x, pad - p.y); q.fillStyle = e.grad(q, { grad: n.grad, amount: 1 }); q.fillRect(p.x - pad, p.y - pad, w, h); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(o, 0, 0); } else { g.translate(pad, pad + p.base - p.y); e.words!.write(g, text, p.s); }
    if (!hasStyles(s)) return { canvas: c, x: p.x - pad, y: p.y - pad, w, h };
    const r = dress(c, s!, c.width / w, (q) => { q.scale(k, k); q.translate(pad - p.x, pad - p.y); return s!.blendGrad ? e.grad(q, s!.blendGrad) : null; }, undefined, part), d = r.pad / (c.width / w); return { canvas: r.canvas, x: p.x - pad - d, y: p.y - pad - d, w: w + d * 2, h: h + d * 2 };
  });
}
/** Draws a layer while it moves. The canvas already stands in the layer's box, with its strength and shadow set. */
export function drawShow(c: CanvasRenderingContext2D, n: Node, e: Way, w: Acting, filter: string, /** A picture made already, in place of the layer's own. */ made?: Sprite) {
  if (w.gone) return; const apart = !!w.parts && n.type === 'text', by = n.styles?.hollow && n.styles.plate ? 'whole' : cutOf(w), alpha = c.globalAlpha, base = filter && filter !== 'none' ? `${filter} ` : '', shade = c.shadowColor, k = grain(n, e.scale, e.edit); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
  const worded = n.type === 'text' && !!e.words && !n.nodes && !n.comp && !n.mask && !n.cut && (by !== 'whole' || apart), em = n.type === 'text' ? n.size : max(8, min(n.w, n.h) * 0.4);
  /** One picture, moved. */
  const put = (s: Sprite, l: Look, cell: { x: number; y: number; w: number; h: number }, from?: { x: number; y: number; w: number; h: number }) => {
    const a = max(0, min(1, l.a ?? 1)); if (a <= 0.002 || !(l.s ?? 1)) return; const sc = l.s ?? 1, cx = cell.x + cell.w * (l.px ?? 0.5), cy = cell.y + cell.h * (l.py ?? 0.5), q = from ?? { x: s.x, y: s.y, w: s.w, h: s.h }, ux = s.canvas.width / s.w, uy = s.canvas.height / s.h;
    const paint = (dx: number, dy: number, al: number, extra = '') => {
      c.save(); c.globalAlpha = alpha * al; if (l.cuty) { c.beginPath(); c.rect(q.x - em * 40, cell.y + cell.h * l.cuty[0], q.w + em * 80, cell.h * (l.cuty[1] - l.cuty[0])); c.clip(); }
      c.translate(cx + ((l.x ?? 0) + dx) * em, cy + (l.y ?? 0) * (l.cuty ? max(em, cell.h) : em) + dy * em); if (l.r) c.rotate(rad(l.r)); if (l.k) c.transform(1, 0, Math.tan(rad(-max(-80, min(80, l.k)))), 1, 0, 0); c.scale(sc * (l.sx ?? 1), sc * (l.sy ?? 1)); c.translate(-cx, -cy); if (l.cutx) { c.beginPath(); c.rect(q.x + q.w * l.cutx[0], q.y - em * 4, q.w * (l.cutx[1] - l.cutx[0]), q.h + em * 8); c.clip(); }
      const f = `${base}${l.blur && l.blur > 0.004 ? `blur(${(l.blur * em * e.scale).toFixed(2)}px) ` : ''}${l.light && abs(l.light - 1) > 0.01 ? `brightness(${l.light.toFixed(3)}) ` : ''}${l.hue ? `hue-rotate(${l.hue.toFixed(1)}deg) ` : ''}${extra}`; c.filter = f || 'none';
      const shoot = (x: number, y: number, W: number, H: number, ox: number) => { const X = max(s.x, x), Y = max(s.y, y), R = min(s.x + s.w, x + W), B = min(s.y + s.h, y + H); if (R > X && B > Y) c.drawImage(s.canvas, (X - s.x) * ux, (Y - s.y) * uy, (R - X) * ux, (B - Y) * uy, X + ox, Y, R - X, B - Y); };
      if (l.torn && l.torn > 0.01) { const m = 9, f2 = floor(w.at * 14); for (let i = 0; i < m; i++) shoot(q.x, q.y + (q.h * i) / m, q.w, q.h / m, (chance(i, f2) - 0.5) * 2 * l.torn * em); } else shoot(q.x, q.y, q.w, q.h, 0); c.restore();
    };
    if (l.trail) for (let i = l.trail[0]; i > 0; i--) paint(l.trail[1] * i, l.trail[2] * i, a * 0.45 * (1 - i / (l.trail[0] + 1)));
    if (l.split && l.split > 0.005) { const deep = 'grayscale(1) brightness(0.55) sepia(1) saturate(9) '; paint(-l.split, 0, a * 0.7, `${deep}hue-rotate(-50deg) `); paint(l.split, 0, a * 0.7, `${deep}hue-rotate(140deg) `); } paint(0, 0, a);
  };
  if (worded) {
    const t = n as Node & { type: 'text' }, l = piecesOf(t, e, by === 'whole' ? 'line' : by), rich = hasStyles(n.styles && { ...n.styles, plate: undefined }), of = apart ? groups(l) : null, now = l.map((p, i) => { const g = of?.get(p.par ?? 0), x = g ? { ...w, ...w.parts!(p.par ?? 0) } : w; return 'gone' in x && x.gone ? { a: 0 } : lookNow(x, by === 'whole' ? 0 : g ? i - g.at : i, by === 'whole' ? 1 : g ? g.n : l.length, p.text, (p.x + p.w / 2) / max(1, n.w), (p.y + p.h / 2) / max(1, n.h)); });
    if (n.styles?.plate) { c.save(); const q = min(w.show.in ? w.in : 1, w.show.out ? w.out : 1), r = out(min(1, q * 2)); c.globalAlpha = alpha * min(1, q * 4); drawPlate(c, n.styles.plate, { x: 0, y: 0, w: n.w, h: n.h }, r); c.restore(); }
    for (const part of rich ? (['back', 'front'] as const) : (['front'] as const)) { l.forEach((p, i) => { const q = now[i], as = q.as && q.as !== p.text ? q.as : undefined; const s = written(t, e, k, p, as ?? p.text, part); put(as ? { ...s, x: s.x + (p.w - (s.w - (p.x - s.x) * 2)) / 2 } : s, q, by === 'whole' && of ? of.get(p.par ?? 0)!.box : p, p); }); if (part === 'back') c.shadowColor = 'transparent'; } c.shadowColor = shade; return;
  }
  if (w.parts) w = { ...w, ...w.parts(0) }; const s = made ?? finish(n, e); if (by === 'whole') { put(s, lookNow(w, 0, 1, '', 0.5, 0.5), { x: 0, y: 0, w: n.w, h: n.h }); return; }
  const cols = by === 'line' ? 1 : by === 'word' ? 9 : max(2, min(14, Math.round(Math.sqrt((36 * n.w) / n.h)))), rows = by === 'word' ? 1 : by === 'line' ? 9 : max(2, min(14, Math.round(36 / cols))), all = cols * rows, W = s.w / cols, H = s.h / rows;
  for (let i = 0; i < all; i++) { const x = s.x + (i % cols) * W, y = s.y + floor(i / cols) * H, q = { x, y, w: W, h: H }; put(s, lookNow(w, i, all, '', (i % cols + 0.5) / cols, (floor(i / cols) + 0.5) / rows), q, q); }
}
