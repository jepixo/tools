import { type Plan, type Tile } from '../mesh/sprite';
import { v3 } from '../render/presets';
import { CLOUD, COIN, FLAG, GEM, HILLS, HILLS_NEAR, ROAMER, ROAMER_MOVES, SIDE_TILES, SKY, SLIME, SPIKES, TOP_TILES, WALKER, WALKER_MOVES, type Sheet } from './art';
import { BOX, EMPTY, FLOOR, PLAIN, camera, hero, rule, script, stuff, thing, words, type P3, type Piece, type Start } from './starts';

/** The kinds of game that one can begin with. Each is a small scene with the camera, the physics, the controls and the view of the editor that fit, and any of them can be turned into another one later. They all are the same scene with the same nodes: 2D is made of flat pictures in it. */
export interface Sight { /** How the editor looks at it. */ face: '' | 'front' | 'top'; cam: Record<string, number>; arm: Record<string, number>; walk: Record<string, number> }
const KEPT = { side: 0, round: 0, slow: 0.12, feel: 1 };
export const SIGHTS: Record<string, Sight> = {
  behind: { face: '', cam: { sees: 0, lens: 32 }, arm: { ...KEPT, how: 0, far: 5.5, high: 0.6, up: 18, turns: 0, walls: 0 }, walk: { flat: 0, way: 0, faces: 0 } },
  eyes: { face: '', cam: { sees: 0, lens: 20 }, arm: { ...KEPT, how: 1, far: 0, high: 1.05, up: 0, slow: 0, turns: 0, walls: 1 }, walk: { flat: 0, way: 0, faces: 2 } },
  above: { face: '', cam: { sees: 0, lens: 32 }, arm: { ...KEPT, how: 2, far: 13, high: 0.5, up: 58, turns: 1, walls: 1 }, walk: { flat: 0, way: 0, faces: 0 } },
  iso: { face: '', cam: { sees: 1, high: 11 }, arm: { ...KEPT, how: 2, far: 30, high: 0.5, up: 35.26, round: 45, turns: 1, walls: 1 }, walk: { flat: 0, way: 0, faces: 0 } },
  side: { face: 'front', cam: { sees: 0, lens: 34 }, arm: { ...KEPT, how: 2, far: 11, high: 1.2, up: 9, turns: 1, walls: 1 }, walk: { flat: 1, way: 2, faces: 0 } },
  flat: { face: 'front', cam: { sees: 1, high: 11 }, arm: { ...KEPT, how: 2, far: 20, high: 2, up: 0, turns: 1, walls: 1 }, walk: { flat: 1, way: 2, faces: 0 } },
  map: { face: 'top', cam: { sees: 1, high: 11 }, arm: { ...KEPT, how: 2, far: 20, high: 0, up: 89, turns: 1, walls: 1 }, walk: { flat: 0, way: 2, faces: 0 } },
};
export interface Kind { id: string; name: string; about: string; /** What works today. */ can: string; sight?: keyof typeof SIGHTS; start: Start }

/* ---------- 2D ---------- */
const sprite = (name: string, s: Sheet, high: number, d: Record<string, number> = {}, moves?: object[]): Piece => ({ op: 'sprite3d', name, d: { high, cols: s.cols, rows: s.rows, ...d }, say: { art: s.art, ...(moves && { plays: JSON.stringify(moves) }) } });
const flat = (name: string, geo: string, at: P3, more: Record<string, string> = {}, d: Record<string, number> = {}): Piece => thing(name, EMPTY, at, [1, 1, 1], '', { geo, ...more }, d);
const tiles = (name: string, s: Sheet, kinds: Tile[], rows: string[], x: number, y: number, d: Record<string, number> = {}): Piece => ({ op: 'tiles3d', name, d: { cols: s.cols, rows: s.rows, ...d }, say: { art: s.art, tiles: JSON.stringify(kinds), map: JSON.stringify({ x, y, rows } satisfies Plan) } });
export const SIDE_KINDS: Tile[] = [{ c: '#', n: 'Grass', t: 1, top: 0, solid: true }, { c: 't', n: 'Stone', t: 2, solid: true }, { c: '=', n: 'Platform', t: 3, solid: true }, { c: 'x', n: 'Box', t: 7, solid: true }, { c: ',', n: 'Tuft', t: 4 }, { c: 'f', n: 'Flower', t: 5 }, { c: 'b', n: 'Bush', t: 6 }];
export const TOP_KINDS: Tile[] = [{ c: 'g', n: 'Grass', t: 0 }, { c: 'f', n: 'Flowers', t: 1 }, { c: 'p', n: 'Path', t: 2 }, { c: 'w', n: 'Water', t: 3, solid: true }, { c: '#', n: 'Wall', t: 4, low: 5, solid: true }, { c: 'T', n: 'Tree', t: 6, solid: true }, { c: 's', n: 'Stump', t: 7, solid: true }];
const PATROL = `extends Node3D
# Goes to and fro beside where it was put.
@export var far := 2.0
@export var speed := 1.5
var home := 0.0
var time := 0.0

func _ready():
\thome = position.x

func _physics_process(delta):
\ttime += delta
\tposition.x = home + sin(time * speed / far) * far
`;
const LEVEL = [
  'tt......................................................................',
  'tt......................................................====............',
  'tt........................===...................................===.....',
  'ttt...............................=====......tt.........................',
  'ttt....b.........===........................tttt....,f..................',
  'tttt..,...b,.........,f.b......tt,.........tttttt...####.......x...,b...',
  '##########################..########..############..####..##############',
  '##########################..########..############..####..##############',
  '##########################..########..############..####..##############',
], GOLD: P3[] = [[2.5, 2.3, 0], [3.5, 2.3, 0], [11.5, 4.3, 0], [12.5, 4.3, 0], [20.5, 3.3, 0], [22.5, 3.3, 0], [31, 5.3, 0], [42.5, 5.3, 0], [43.5, 5.3, 0], [50.5, 4.3, 0]], SHARP: P3[] = [[8.5, 0, 0], [26.5, 0, 0], [45.5, 0, 0]], SLIMES: P3[] = [[5, 0, 0], [51, 0, 0]];
const each = <T,>(l: T[], f: (x: T, i: number) => [string, Piece][]) => Object.fromEntries(l.flatMap(f));
const FLAT: Start = { id: '2d-side', name: '2D from the side', about: 'Run and jump over a level of tiles, take the coins and reach the flag.', nodes: {
  look: sprite('Sprout', WALKER, 1.625, { plays: 1, slim: 0.6, tall: 0.85 }, WALKER_MOVES), walks: { op: 'walker3d', name: 'Player body', d: { speed: 6, run: 9, high: 3.1, again: 1, falls: 2.6, quick: 60, stops: 70, air: 0.7, turns: 7200, snap: 0.1, ...SIGHTS.flat.walk } }, player: flat('Player', 'look', [-3, 0.01, 0], { body: 'walks' }, { 'turn.y': 90 }),
  ground: tiles('Level tiles', SIDE_TILES, SIDE_KINDS, LEVEL, -15, -3, { order: -1 }), level: flat('Level', 'ground', [0, 0, 0]),
  sky: sprite('Sky picture', SKY, 60, { order: -10, away: 1, flip: 1, foot: 1, crisp: 1, across: 12 }), heaven: flat('Sky', 'sky', [0, 8, -20], {}, { as: 1 }), far: sprite('Hills picture', HILLS, 9, { order: -9, away: 0.8, flip: 1, across: 5 }), hills: flat('Hills', 'far', [5, -1.5, -16]), near: sprite('Near hills picture', HILLS_NEAR, 6, { order: -8, away: 0.6, flip: 1, across: 6 }), hills2: flat('Near hills', 'near', [5, -1.5, -14]),
  puff: sprite('Cloud', CLOUD, 1.6, { order: -9, away: 0.9, flip: 1, fade: 0.1 }), ...each([[-5, 6, -18], [3, 7.6, -18], [11, 5.8, -18]] as P3[], (at, i) => [[`cloud${i + 1}`, flat(`Cloud ${i + 1}`, 'puff', at)]]),
  area: { op: 'body3d', name: 'Touch area', d: { kind: 3 } }, gold: sprite('Coin', COIN, 0.8, { plays: 2, flip: 1, foot: 1 }, [{ n: 'turn', a: 0, b: 3, f: 8 }]), sharp: sprite('Spikes', SPIKES, 1, { flip: 1, tall: 0.5 }), ooze: sprite('Slime', SLIME, 1, { plays: 2, tall: 0.7 }, [{ n: 'wobble', a: 0, b: 1, f: 3 }]), cloth: sprite('Flag picture', FLAG, 2.6, { plays: 2, flip: 1, order: 0 }, [{ n: 'wave', a: 0, b: 1, f: 4 }]), patrol: script('Patrol', PATROL),
  ...each(GOLD, (at, i) => [[`coin${i + 1}`, flat(`Coin ${i + 1}`, 'gold', at, { body: 'area' })], [`count${i + 1}`, rule(`Count coin ${i + 1}`, 1, 7, { in: { a: `coin${i + 1}`, b: 'player' }, d: { much: 1 }, say: { name: 'coins' } })], [`ting${i + 1}`, rule(`Coin ${i + 1} rings`, 1, 9, { in: { a: `coin${i + 1}`, b: 'player' }, d: { loud: 0.5 }, say: { name: 'Coin' } })], [`take${i + 1}`, rule(`Take coin ${i + 1}`, 1, 0, { in: { a: `coin${i + 1}`, b: 'player' } })]]),
  ...each(SHARP, (at, i) => [[`spikes${i + 1}`, flat(`Spikes ${i + 1}`, 'sharp', at, { body: 'area' })], [`hurt${i + 1}`, rule(`Touches spikes ${i + 1}`, 1, 2, { in: { a: 'player', b: `spikes${i + 1}` } })]]),
  ...each(SLIMES, (at, i) => [[`slime${i + 1}`, flat(`Slime ${i + 1}`, 'ooze', at, { body: 'area', acts: 'patrol' })], [`caught${i + 1}`, rule(`Touches slime ${i + 1}`, 1, 2, { in: { a: 'player', b: `slime${i + 1}` } })]]),
  goal: flat('Flag', 'cloth', [54, 0, 0], { body: 'area' }), cheer: rule('Cheer', 1, 9, { in: { a: 'goal', b: 'player' }, d: { loud: 0.7 }, say: { name: 'Level complete' } }), win: rule('Reaches the flag', 1, 14, { in: { a: 'goal', b: 'player' }, say: { name: 'You made it' } }), drown: rule('Falls down', 6, 2, { in: { a: 'player' }, d: { low: -6 } }), hops: rule('Jump sound', 4, 9, { d: { loud: 0.3 }, say: { name: 'Jump', key: 'Space' } }),
  game: { op: 'game3d', name: 'Game', d: { deep: -30 } }, ...camera('player', SIGHTS.flat.arm), room: { op: 'room3d', name: 'Backdrop', d: { kind: 4, 'col.r': 0.35, 'col.g': 0.63, 'col.b': 0.88 } },
}, texts: [words('Coins {coins} of 10', -0.36, -0.42, 44, { align: 'left' })] };

const GARDEN = [
  'TTTTTTTTTTTTTTTTTTTTTTTTTTTT',
  'TggfggggT#######ggggwwwwwwgT',
  'Tggggggggg#ggg#gggggwwwwwwgT',
  'TgsgggggTg#gfg#ggfgggwwwwggT',
  'TggppppppppgggppppppggwwgggT',
  'TgfpggggTg#ggg#ggggpgggggfgT',
  'Tggpggsgg###p###gggpggTggggT',
  'TTgpggggggggpggggggpggggggTT',
  'TgfpppppppppppppppppppppgfgT',
  'TggpgggTggggpggggsgggggpgggT',
  'Tgsggwwwggggpggggggg####p##T',
  'TgggwwwwwgggpgfgTggg#gggfg#T',
  'TgfgwwwwwggTpgggggggggfggg#T',
  'TggggwwwgggppppppppppggggT#T',
  'TgTggggggfggggggggTg#######T',
  'TTTTTTTTTTTTTTTTTTTTTTTTTTTT',
], GEMS: P3[] = [[-1.5, 0.4, -5], [11.5, 0.4, -0.5], [9.5, 0.4, 4], [-10.5, 0.4, 5.5], [-11.5, 0.4, -5.5], [5.5, 0.4, -4.5]];
const MAP: Start = { id: '2d-above', name: '2D from above', about: 'Walk through a garden of tiles and find six crystals.', nodes: {
  look: sprite('Sprout', ROAMER, 1.4, { plays: 1, slim: 0.5, tall: 0.7, foot: 1 }, ROAMER_MOVES), walks: { op: 'walker3d', name: 'Player body', d: { speed: 4.5, run: 7, high: 0, quick: 60, stops: 70, turns: 7200, ...SIGHTS.map.walk } }, player: flat('Player', 'look', [-1.5, 0.55, 1], { body: 'walks' }),
  ground: tiles('Garden tiles', TOP_TILES, TOP_KINDS, GARDEN, -14, -8, { order: -1, lay: 1 }), level: flat('Garden', 'ground', [0, 0, 0]), floor: thing('Floor', FLOOR, [0, 0, 0], [60, 1, 60], '', {}, { as: 3 }),
  area: { op: 'body3d', name: 'Touch area', d: { kind: 3 } }, shard: sprite('Crystal', GEM, 0.9, { plays: 2, flip: 1, foot: 1 }, [{ n: 'float', a: 0, b: 1, f: 3 }]),
  ...each(GEMS, (at, i) => [[`gem${i + 1}`, flat(`Crystal ${i + 1}`, 'shard', at, { body: 'area' })], [`count${i + 1}`, rule(`Count crystal ${i + 1}`, 1, 7, { in: { a: `gem${i + 1}`, b: 'player' }, d: { much: 1 }, say: { name: 'crystals' } })], [`ting${i + 1}`, rule(`Crystal ${i + 1} rings`, 1, 9, { in: { a: `gem${i + 1}`, b: 'player' }, d: { loud: 0.5 }, say: { name: 'Coin' } })], [`take${i + 1}`, rule(`Take crystal ${i + 1}`, 1, 0, { in: { a: `gem${i + 1}`, b: 'player' } })]]),
  game: { op: 'game3d', name: 'Game' }, ...camera('player', SIGHTS.map.arm), room: { op: 'room3d', name: 'Backdrop', d: { kind: 4, 'col.r': 0.1, 'col.g': 0.3, 'col.b': 0.12 } },
}, texts: [words('Crystals {crystals} of 6', -0.36, -0.42, 44, { align: 'left' })] };

/* ---------- 3D ---------- */
const seen = (s: Start, k: keyof typeof SIGHTS, more: Partial<Start>, nodes: Record<string, Piece | undefined> = {}): Start => { const { cam, arm, walk } = SIGHTS[k], all = { ...s.nodes, ...nodes }; for (const [id, p] of Object.entries(all)) { if (!p) delete all[id]; else if (p.op === 'cam3d') all[id] = { ...p, d: { ...p.d, ...cam } }; else if (p.op === 'chase3d') all[id] = { ...p, d: { ...p.d, ...arm } }; else if (p.op === 'walker3d' && !p.d?.by) all[id] = { ...p, d: { ...p.d, ...walk } }; } return { ...s, ...more, nodes: all as Record<string, Piece> }; };
const LOOSE: Piece = { op: 'body3d', name: 'Box body', d: { mass: 8 } }, WOOD = stuff('b07a45', { rough: 0.7 }, 'Wood'), DAY: Piece = { op: 'room3d', name: 'Sky', d: { kind: 1, turn: 40 } }, GAME: Piece = { op: 'game3d', name: 'Game' };
const box = (name: string, at: P3, size: P3, of: string, more: Record<string, string> = {}) => thing(name, BOX, at, size, of, more, { round: 0.05 });
const YARD: Record<string, Piece> = { ground: stuff('5f9a4c', { rough: 0.9 }, 'Grass'), wood: WOOD, stone: stuff('989da6', { rough: 0.8 }, 'Stone'), loose: LOOSE, floor: thing('Ground', FLOOR, [0, 0, 0], [60, 1, 60], 'ground'), wall1: box('Wall 1', [-4, 0, -4], [5, 1.4, 0.6], 'stone'), wall2: box('Wall 2', [-6.2, 0, -1.9], [0.6, 1.4, 4.2], 'stone'), step1: box('Step 1', [4, 0, -3], [2.4, 0.5, 2.4], 'stone'), step2: box('Step 2', [5.6, 0, -4.4], [2.4, 1, 2.4], 'stone'), box1: box('Box 1', [1.6, 0.01, -2], [0.8, 0.8, 0.8], 'wood', { body: 'loose' }), box2: box('Box 2', [2.6, 0.01, 1.4], [0.8, 0.8, 0.8], 'wood', { body: 'loose' }), box3: box('Box 3', [-2.4, 0.01, 2], [0.8, 0.8, 0.8], 'wood', { body: 'loose' }), ...hero([0, 0.01, 0], '4a90e2'), game: GAME, room: DAY };
const yard = (k: keyof typeof SIGHTS, id: string, name: string, about: string, more: Record<string, Piece | undefined> = {}) => seen({ id, name, about, nodes: { ...YARD, ...camera('player', {}) } }, k, {}, more);
const SIDE25: Start = seen({ id: '25d', name: '2.5D', about: 'A 3D world that you run through from the side.', nodes: {
  grass: stuff('6fae4f', { rough: 0.9 }, 'Grass'), earth: stuff('8f6a4a', { rough: 0.95 }, 'Earth'), wood: WOOD, loose: { ...LOOSE, name: 'Box body', d: { mass: 8 } }, ground: { op: 'tiles3d', name: 'Level tiles', d: { shown: 1, thick: 3, cols: SIDE_TILES.cols, rows: SIDE_TILES.rows }, say: { art: SIDE_TILES.art, tiles: JSON.stringify(SIDE_KINDS), map: JSON.stringify({ x: -15, y: -3, rows: LEVEL.map((r) => r.replace(/[,fb]/g, '.')) }) } }, level: thing('Level', EMPTY, [0, 0, 0], [1, 1, 1], 'earth', { geo: 'ground', stuff2: 'grass' }), box1: box('Box 1', [3, 0.01, 0], [0.8, 0.8, 0.8], 'wood', { body: 'loose' }), ...hero([-3, 0.01, 0], '4a90e2'),
  drown: rule('Falls down', 6, 2, { in: { a: 'player' }, d: { low: -6 } }), game: { ...GAME, d: { deep: -30 } }, room: DAY, ...camera('player', {}),
} }, 'side', {}); SIDE25.nodes.player = { ...SIDE25.nodes.player, d: { ...SIDE25.nodes.player.d, 'turn.y': 90 } }; SIDE25.nodes.walks = { ...SIDE25.nodes.walks, d: { ...SIDE25.nodes.walks.d, high: 3, falls: 2.2 } };

export const KINDS: Kind[] = [
  { id: '3d', name: '3D', about: 'From behind somebody who walks, runs and jumps', can: 'Physics, slopes, steps, a camera that goes round walls', sight: 'behind', start: PLAIN },
  { id: 'first', name: 'First person', about: 'Through the eyes of whoever plays', can: 'Mouse or finger to look, physics, clicking on things', sight: 'eyes', start: yard('eyes', 'first', 'First person', 'You look through the eyes of whoever plays.', { eyel: undefined, eyer: undefined, pupill: undefined, pupilr: undefined, white: undefined, black: undefined, player: { ...YARD.player, d: { ...YARD.player.d, as: 2, ...v3('pos', [0, 0.01, 7]) } } }) },
  { id: 'above', name: 'Top-down', about: 'A 3D world from above', can: 'Physics, chasers that find their way, rules and scripts', sight: 'above', start: yard('above', 'above', 'Top-down', 'A 3D world from above.') },
  { id: 'iso', name: 'Isometric', about: 'From a corner, everything the same size near and far', can: 'The flat camera, physics, everything that 3D has', sight: 'iso', start: yard('iso', 'iso', 'Isometric', 'A 3D world from a corner, without perspective.') },
  { id: '25d', name: '2.5D', about: 'A 3D world from the side, left and right only', can: 'Tiles as 3D blocks, physics, jumps', sight: 'side', start: SIDE25 },
  { id: '2d', name: '2D side-on', about: 'Flat pictures and tiles, run and jump', can: 'Sprites that move, tile maps, physics, a backdrop in layers', sight: 'flat', start: seen(FLAT, 'flat', {}) },
  { id: '2dtop', name: '2D top-down', about: 'Flat pictures and tiles, seen from above', can: 'Four directions, tile maps, walls and water', sight: 'map', start: seen(MAP, 'map', {}) },
  { id: 'empty', name: 'Empty', about: 'A camera and nothing else', can: 'Add what you like', start: { id: 'empty', name: 'Empty', about: 'A camera and nothing else.', nodes: { game: GAME, eye: { op: 'cam3d', name: 'Camera', d: { lens: 32, ...v3('pos', [0, 3, 9]), ...v3('turn', [-12, 0, 0]) } }, room: DAY } } },
];
/** Which kind a scene is, from how its camera and its player are. */
export const kindOf = (d: { how?: number; sees?: number; up?: number; flat?: number; round?: number }): string | undefined => (d.how === undefined ? undefined : d.how === 1 ? 'first' : d.how === 0 ? '3d' : d.flat ? (d.sees ? '2d' : '25d') : d.sees ? ((d.up ?? 0) > 80 ? '2dtop' : 'iso') : 'above');
/** Everything that a new game can begin with. */ export const ALL = KINDS.map((k) => k.start);
