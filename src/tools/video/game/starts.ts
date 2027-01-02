import { uid } from '../../media/small';
import { TEXT_STYLES, type TextItem } from '../model';
import type { ColourNode } from '../nodes';
import { STUFFS, tint, v3 } from '../render/presets';

/** Games that are ready to play and to take apart. Each is a scene like any other, with a few layers of words over it. */
export type P3 = [number, number, number]; export type Piece = Partial<ColourNode> & { op: string; in?: Record<string, string>; d?: Record<string, number> };
export interface Start { id: string; name: string; about: string; words?: string; nodes: Record<string, Piece>; texts?: (Partial<TextItem> & { text: string })[]; /** Game values that move sliders: `node.dial` goes along with the value of that name. */ goes?: Record<string, { name: string; first: number; by?: number; add?: number }>; /** What goes into the scene beside its things. */ into?: Record<string, string> }
export const BOX = 0, BALL = 1, TUBE = 2, CONE = 3, RING = 4, FLOOR = 6, EMPTY = 8;
export const stuff = (hex: string, d: Record<string, number> = {}, name?: string): Piece => ({ op: 'stuff3d', name, d: { ...tint('col', hex), rough: 0.6, ...d } }), ready = (id: string): Piece => ({ op: 'stuff3d', name: STUFFS.find((s) => s.id === id)!.name, d: STUFFS.find((s) => s.id === id)!.v });
export const thing = (name: string, kind: number, at: P3, size: P3, of: string, more: Record<string, string> = {}, d: Record<string, number> = {}): Piece => ({ op: 'object3d', name, d: { kind, ...v3('pos', at), ...(kind === EMPTY ? {} : v3('size', size)), ...d }, in: { ...(of && { stuff: of }), ...more } });
export const rule = (name: string, when: number, does: number, more: { in?: Record<string, string>; d?: Record<string, number>; say?: Record<string, string> } = {}): Piece => ({ op: 'rule3d', name, d: { when, does, ...more.d }, in: more.in, say: more.say });
export const script = (name: string, code: string): Piece => ({ op: 'script3d', name, say: { code } });
export const words = (text: string, x: number, y: number, size: number, more: Partial<TextItem> = {}) => ({ text, x, y, size, ...more });
/** Things that hang on others by nothing but their place, such as eyes, stay where they are told in the space of what they hang on. */
const onto = (up: string, p: Piece, at: P3): Piece => ({ ...p, in: { ...p.in, up }, d: { ...p.d, ...v3('pos', at) } });
export const hero = (at: P3, colour = 'ff7a3d'): Record<string, Piece> => ({ skin: stuff(colour, { rough: 0.45, coat: 0.4 }, 'Skin'), white: stuff('ffffff', { rough: 0.2 }, 'Eye white'), black: stuff('17181b', { rough: 0.15 }, 'Pupil'), walks: { op: 'walker3d', name: 'Player body', d: { speed: 5, run: 8, high: 1.7, again: 1 } }, player: thing('Player', TUBE, at, [0.64, 1.15, 0.64], 'skin', { body: 'walks' }, { round: 0.31, 'turn.y': 180 }),
  ...Object.fromEntries([-1, 1].flatMap((s): [string, Piece][] => [[`eye${s > 0 ? 'r' : 'l'}`, onto('player', thing(s > 0 ? 'Right eye' : 'Left eye', BALL, [0, 0, 0], [0.17, 0.21, 0.09], 'white'), [s * 0.13, 0.16, 0.27])], [`pupil${s > 0 ? 'r' : 'l'}`, onto('player', thing(s > 0 ? 'Right pupil' : 'Left pupil', BALL, [0, 0, 0], [0.08, 0.11, 0.05], 'black'), [s * 0.125, 0.2, 0.315])]])) });
export const camera = (of: string, d: Record<string, number>): Record<string, Piece> => ({ eye: { op: 'cam3d', name: 'Camera', d: { lens: 32, ...v3('pos', [0, 4, 9]), ...v3('turn', [-18, 0, 0]) }, in: { arm: 'arm' } }, arm: { op: 'chase3d', name: 'Follow camera', d, in: { of } } });

const SPIN = `extends Node3D
# Turns on the spot and bobs up and down.
@export var turns := 120.0
@export var bobs := 0.12
var home := 0.0
var time := 0.0

func _ready():
\thome = position.y
\ttime = position.x

func _process(delta):
\ttime += delta
\trotate_y(deg_to_rad(turns) * delta)
\tposition.y = home + sin(time * 3.0) * bobs
`, SLIDE = `extends AnimatableBody3D
# Goes there and back again. Whoever stands on it is carried along.
@export var way := Vector3(0, 0, -5)
@export var seconds := 3.0
var home := Vector3.ZERO
var time := 0.0

func _ready():
\thome = position

func _physics_process(delta):
\ttime += delta
\tposition = home + way * (0.5 - 0.5 * cos(time * TAU / (seconds * 2.0)))
`;
/* ---------- a run over islands ---------- */
const COINS: P3[] = [[0, 0.7, -3], [2.2, 0.7, -5], [-2.2, 0.7, -5], [0, 2.2, -10.4], [4.6, 3.1, -14], [4.6, 4.4, -18.5], [0, 4.7, -24], [-3, 4.7, -26]];
const isle = (name: string, at: P3, size: P3, more: Record<string, string> = {}): Piece => thing(name, BOX, at, size, 'grass', more, { round: 0.12 });
const RUN: Start = { id: 'islands', name: 'Island run', about: 'Run and jump from island to island, take the rings and reach the flag.', words: 'platformer jump run coins', nodes: {
  grass: stuff('6fae4f', { rough: 0.9 }, 'Grass'), gold: ready('gold'), pole: ready('steel'), red: stuff('e2413b', { rough: 0.5 }, 'Red'), wood: stuff('b07a45', { rough: 0.7 }, 'Wood'), sea: stuff('3b93b8', { rough: 0.25, coat: 0.6 }, 'Sea'), ...hero([0, 0.01, 1]),
  spin: script('Spin', SPIN), slide: script('Back and forth', SLIDE), ring: { op: 'body3d', name: 'Ring area', d: { kind: 3 } }, stays: { op: 'body3d', name: 'Moves by its script', d: { kind: 2, grip: 1 } },
  start: isle('Start', [0, -1, -1.5], [7, 1, 9]), step1: isle('Step 1', [0, 0.1, -10.4], [2.6, 1, 2.6]), step2: isle('Step 2', [4.6, 1, -14.3], [3.6, 1, 3.6]), lift: { ...thing('Lift', BOX, [4.6, 1.9, -17.4], [2.2, 0.3, 2.2], 'wood', { body: 'stays', acts: 'slide' }, { round: 0.05 }) }, end: isle('Finish', [-1, 2.6, -26], [9, 1.2, 6]),
  sea1: { ...thing('Sea', FLOOR, [0, -6, -12], [160, 1, 160], 'sea') }, crate1: thing('Crate 1', BOX, [2.4, 0.01, 0.2], [0.8, 0.8, 0.8], 'wood', { body: 'loose' }, { round: 0.04 }), crate2: thing('Crate 2', BOX, [2.4, 0.82, 0.2], [0.8, 0.8, 0.8], 'wood', { body: 'loose' }, { round: 0.04, 'turn.y': 18 }), loose: { op: 'body3d', name: 'Crates', d: { mass: 12 } },
  ...Object.fromEntries(COINS.map((at, i) => [`coin${i + 1}`, thing(`Ring ${i + 1}`, RING, at, [0.7, 0.16, 0.7], 'gold', { body: 'ring', acts: 'spin' }, { ...v3('turn', [90, 0, 0]), hole: 0.2 })])),
  mast: thing('Flag pole', TUBE, [-1, 3.8, -27.4], [0.12, 3.2, 0.12], 'pole'), flag: thing('Flag', BOX, [-0.42, 6, -27.4], [1.1, 0.75, 0.05], 'red'), goal: thing('Goal', BOX, [-1, 3.8, -27.2], [1.6, 3, 1.6], '', { body: 'ring' }, { as: 3 }),
  ...Object.fromEntries(COINS.flatMap((_, i): [string, Piece][] => [[`shine${i + 1}`, rule(`Ring ${i + 1} glitters`, 1, 16, { in: { a: `coin${i + 1}`, b: 'player' }, say: { name: 'Glitter' } })], [`ting${i + 1}`, rule(`Ring ${i + 1} rings`, 1, 9, { in: { a: `coin${i + 1}`, b: 'player' }, d: { loud: 0.6 }, say: { name: 'Coin' } })], [`take${i + 1}`, rule(`Take ring ${i + 1}`, 1, 0, { in: { a: `coin${i + 1}`, b: 'player' } })], [`count${i + 1}`, rule(`Count ring ${i + 1}`, 1, 7, { in: { a: `coin${i + 1}`, b: 'player' }, d: { much: 1 }, say: { name: 'rings' } })]])),
  drown: rule('Back to the start', 6, 2, { in: { a: 'player' }, d: { low: -5 } }), hops: rule('Jump sound', 4, 9, { d: { loud: 0.35 }, say: { name: 'Jump', key: 'Space' } }), cheer: rule('Cheer', 1, 9, { in: { a: 'goal', b: 'player' }, d: { loud: 0.7 }, say: { name: 'Level complete' } }), win: rule('Reaches the flag', 1, 14, { in: { a: 'goal', b: 'player' }, say: { name: 'You made it' } }), hello: rule('Hello', 0, 10, { d: { long: 4 }, say: { name: 'Take the rings and reach the flag' } }),
  glint: { op: 'fireshape', name: 'Where it glitters', d: { kind: 0, ...v3('size', [0.25, 0.25, 0.25]) } }, glitter: { op: 'swarm', name: 'Glitter', in: { shape: 'glint' }, d: { as: 1, rate: 0, pop: 70, life: 0.7, vary: 0.6, speed: 2.6, spread: 180, fall: 5, drag: 1.5, size: 0.035, size2: 0.2, trail: 0.05, glow: 14, blink: 0.4, 'col.r': 1, 'col.g': 0.78, 'col.b': 0.25, 'col2.r': 1, 'col2.g': 0.45, 'col2.b': 0.1 } },
  game: { op: 'game3d', name: 'Game', d: { deep: -40 } }, ...camera('player', { far: 6.5, high: 0.7, up: 20, slow: 0.1 }), room: { op: 'room3d', name: 'Sky', d: { kind: 1, turn: 40 } },
}, into: { swarm: 'glitter' }, texts: [words('Rings {rings} of 8', -0.36, -0.42, 44, { align: 'left' })] };
/* ---------- a marble ---------- */
const MARBLE = `extends RigidBody3D
# Rolls the way you steer, as the camera sees it.
@export var power := 9.0
@export var jump := 4.0

func _physics_process(_delta):
\tvar hand = Input.get_vector("move_left", "move_right", "move_forward", "move_back")
\tvar eye = get_viewport().get_camera_3d()
\tvar ahead = -eye.global_transform.basis.z
\tahead.y = 0
\tahead = ahead.normalized()
\tvar side = ahead.cross(Vector3.UP)
\tapply_central_force((side * hand.x - ahead * hand.y) * power * mass)
\tif Input.is_action_just_pressed("jump") and get_colliding_bodies().size() > 0:
\t\tapply_central_impulse(Vector3.UP * jump * mass)
\tif global_position.y < -6:
\t\tglobal_position = Vector3(0, 1.5, 6)
\t\tlinear_velocity = Vector3.ZERO
\t\tangular_velocity = Vector3.ZERO
`, CLOCK = `extends Node3D
# Counts the seconds until the marble is home.
var time := 0.0

func _process(delta):
\ttime += delta
\tGame.set_value("time", snappedf(time, 0.1))
`;
const wall = (name: string, x: number, z: number, w: number, d: number): Piece => thing(name, BOX, [x, 0, z], [w, 0.5, d], 'edge', {}, { round: 0.05 });
const ROLL: Start = { id: 'marble', name: 'Marble', about: 'Roll a glass marble over a wooden board to its golden ring, against the clock.', words: 'ball roll maze physics', nodes: {
  board: stuff('c99b63', { rough: 0.55, coat: 0.3 }, 'Board'), edge: stuff('8a5a34', { rough: 0.6 }, 'Edges'), glass: stuff('2c7be0', { rough: 0.08, coat: 1 }, 'Blue glass'), gold: ready('gold'), table: stuff('2c3440', { rough: 0.8 }, 'Dark'), soft: stuff('e8574a', { rough: 0.4 }, 'Bumpers'),
  ball: thing('Marble', BALL, [0, 0.6, 6], [0.8, 0.8, 0.8], 'glass', { body: 'rolls', acts: 'steer' }), rolls: { op: 'body3d', name: 'Marble body', d: { mass: 1, grip: 1.2, bounce: 0.2, tires: 0.4 } }, steer: script('Steering', MARBLE), clock: script('Clock', CLOCK), hop: { op: 'body3d', name: 'Bumper', d: { kind: 1, bounce: 1.3 } }, area: { op: 'body3d', name: 'Goal area', d: { kind: 3 } },
  plate1: thing('Board 1', BOX, [0, -0.4, 4], [8, 0.4, 8], 'board'), ramp: thing('Ramp', BOX, [0, 0.03, -2.4], [3, 0.3, 5.2], 'board', {}, v3('turn', [12, 0, 0])), plate2: thing('Board 2', BOX, [0, 0.67, -9], [8, 0.4, 8.2], 'board'), under: thing('Table', FLOOR, [0, -8, -4], [120, 1, 120], 'table'),
  w1: wall('Edge 1', -4, 4, 0.3, 8), w2: wall('Edge 2', 4, 4, 0.3, 8), w3: wall('Edge 3', 0, 8, 8.3, 0.3), w4: wall('Edge 4', -2.8, 0, 2.6, 0.3), w5: wall('Edge 5', 2.8, 0, 2.6, 0.3), w6: wall('Turn 1', -1.2, 4.4, 5.4, 0.3), w7: wall('Turn 2', 1.6, 2, 4.8, 0.3),
  ...Object.fromEntries(([[-2.2, -7], [2, -8.2], [-0.4, -10], [-2.6, -11.4]] as const).map(([x, z], i) => [`b${i + 1}`, thing(`Bumper ${i + 1}`, TUBE, [x, 1.07, z], [0.8, 0.6, 0.8], 'soft', { body: 'hop' }, { round: 0.12 })])), rim1: { ...wall('Rim 1', -4, -9, 0.3, 8.2), d: { ...wall('', -4, -9, 0.3, 8.2).d, 'pos.y': 1.07 } }, rim2: { ...wall('Rim 2', 4, -9, 0.3, 8.2), d: { ...wall('', 4, -9, 0.3, 8.2).d, 'pos.y': 1.07 } }, rim3: { ...wall('Rim 3', 0, -13, 8.3, 0.3), d: { ...wall('', 0, -13, 8.3, 0.3).d, 'pos.y': 1.07 } },
  hoop: thing('Goal ring', RING, [2.4, 1.1, -11.6], [1.7, 0.2, 1.7], 'gold'), goal: thing('Goal', TUBE, [2.4, 1.1, -11.6], [0.9, 1, 0.9], '', { body: 'area' }, { as: 3 }), cheer: rule('Cheer', 1, 9, { in: { a: 'goal', b: 'ball' }, d: { loud: 0.7 }, say: { name: 'Level complete' } }), win: rule('Home', 1, 14, { in: { a: 'goal', b: 'ball' }, say: { name: 'Home' } }), hello: rule('Hello', 0, 10, { d: { long: 4 }, say: { name: 'Roll the marble into the golden ring' } }), game: { op: 'game3d', name: 'Game', in: { acts: 'clock' } },
  ...camera('ball', { round: 180, far: 6, high: 0.2, up: 34, slow: 0.14 }), room: { op: 'room3d', name: 'Light', d: { kind: 0 } },
}, texts: [words('{time} s', 0.4, -0.42, 44)] };
/* ---------- knock it down ---------- */
const THROW = `extends Node3D
# Throws a ball where you look, each time you press Fire or tap.
@export var speed := 16.0
var ball_scene = preload("Ball")
var left := 12

func _ready():
\tGame.set_value("balls", left)

func _process(_delta):
\tif Input.is_action_just_pressed("fire") and left > 0:
\t\tleft -= 1
\t\tGame.set_value("balls", left)
\t\tvar eye = get_viewport().get_camera_3d()
\t\tvar ball = ball_scene.instantiate()
\t\tadd_child(ball)
\t\tball.global_position = eye.global_position - eye.global_transform.basis.z * 1.0
\t\tball.linear_velocity = -eye.global_transform.basis.z * speed + Vector3.UP * 1.5
\t\tGame.play("Whip crack", 0.3)
\tvar down := 0
\tfor can in get_children():
\t\tif can.name.begins_with("Can") and can.global_position.y < 0.75:
\t\t\tdown += 1
\tif down != Game.get_value("down", 0):
\t\tGame.play("Tin can kick", 0.6)
\t\tGame.set_value("down", down)
\t\tif down == 10:
\t\t\tGame.end("All of them")
`;
const CANS: P3[] = [0, 1, 2, 3].flatMap((row) => Array.from({ length: 4 - row }, (_, i): P3 => [(i - (3 - row) / 2) * 0.46, 0.9 + row * 0.52, -5]));
const KNOCK: Start = { id: 'cans', name: 'Knock them down', about: 'Look around, throw balls and knock ten cans off their table.', words: 'throw shoot first person aim fair', nodes: {
  red: stuff('d63b35', { rough: 0.3, metal: 0.6 }, 'Can red'), steel: ready('steel'), wood: stuff('a9764a', { rough: 0.7 }, 'Wood'), ground: stuff('7c9b61', { rough: 0.95 }, 'Ground'), skin: stuff('f4c33a', { rough: 0.4 }, 'Yellow'), blue: stuff('3f6fb5', { rough: 0.8 }, 'Blue'),
  walks: { op: 'walker3d', name: 'Player body', d: { speed: 3, run: 5, high: 0.8, faces: 2 } }, player: thing('Player', TUBE, [0, 0, 1.5], [0.6, 1.7, 0.6], '', { body: 'walks' }, { as: 2, 'turn.y': 180 }), can: { op: 'body3d', name: 'Can', d: { mass: 0.25, grip: 0.6 } }, solid: { op: 'body3d', name: 'Ball body', d: { mass: 0.8, bounce: 0.35, fast: 1 } },
  table: thing('Table', BOX, [0, 0.76, -5], [3, 0.14, 1], 'wood'), leg1: thing('Leg 1', BOX, [-1.3, 0, -5], [0.14, 0.76, 0.7], 'wood'), leg2: thing('Leg 2', BOX, [1.3, 0, -5], [0.14, 0.76, 0.7], 'wood'), floor: thing('Ground', FLOOR, [0, 0, 0], [80, 1, 80], 'ground'), back: thing('Wall', BOX, [0, 0, -9], [9, 3.4, 0.3], 'blue'), rail: thing('Rail', BOX, [0, 0, -1.2], [5, 0.9, 0.16], 'wood'),
  ...Object.fromEntries(CANS.map((at, i) => [`can${i + 1}`, thing(`Can ${i + 1}`, TUBE, at, [0.36, 0.5, 0.36], i % 3 ? 'red' : 'steel', { body: 'can' }, { round: 0.03 })])), ball: { ...thing('Ball', BALL, [0, -3, 0], [0.24, 0.24, 0.24], 'skin', { body: 'solid' }), off: true },
  throws: script('Throw', THROW), hello: rule('Hello', 0, 10, { d: { long: 4 }, say: { name: 'Look around and press Fire' } }), game: { op: 'game3d', name: 'Game', in: { acts: 'throws' } }, ...camera('player', { how: 1, high: 1.55, slow: 0 }), room: { op: 'room3d', name: 'Sky', d: { kind: 1, turn: -30 } },
}, texts: [words('Down {down}   Balls {balls}', 0, -0.42, 40)] };
/* ---------- a fire at night ---------- */
const TEND = `extends Node3D
# The fire burns down. Wood brought to it makes it burn up again.
@export var night := 60.0
@export var burns := 0.035
var heat := 0.8
var carried := 0
@onready var player = $Player

func _ready():
\tGame.set_value("wood", 0)

func _process(delta):
\tnight -= delta
\theat = maxf(heat - burns * delta, 0.0)
\tfor log in get_children():
\t\tif log is Node3D and log.name.begins_with("Wood") and log.visible and log.global_position.distance_to(player.global_position) < 1.0:
\t\t\tlog.hide()
\t\t\tcarried += 1
\t\t\tGame.play("Crate drop", 0.5)
\tvar near = Vector2(player.global_position.x, player.global_position.z).length()
\tif carried > 0 and near < 1.9:
\t\theat = minf(heat + 0.3 * carried, 1.3)
\t\tcarried = 0
\t\tGame.play("Catching fire", 0.7)
\t\tGame.say("It burns up again", 1.5)
\tGame.set_value("heat", heat)
\tGame.set_value("wood", carried)
\tGame.set_value("night", ceili(night))
\tif heat <= 0.0:
\t\tGame.end("The fire went out")
\telif night <= 0.0:
\t\tGame.end("Morning. It never went out")
`;
const LOGS: P3[] = [[5, 0.15, -3], [-6, 0.15, -4], [2, 0.15, -8], [-3.5, 0.15, 6.5], [7.5, 0.15, 4], [-8, 0.15, 2], [-1, 0.15, -10], [4, 0.15, 8.5]], TREES: P3[] = Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * Math.PI * 2 + 0.2, r = 11.5 + ((i * 7) % 5) * 0.6; return [Math.cos(a) * r, 0, Math.sin(a) * r]; });
const NIGHT: Start = { id: 'fire', name: 'Keep the fire', about: 'Bring wood to a real fire and keep it burning until the morning.', words: 'campfire night survive wood flames fire', nodes: {
  earth: stuff('5d5a40', { rough: 0.95 }, 'Ground'), stone: stuff('7c7770', { rough: 0.9 }, 'Stones'), bark: stuff('5b3b22', { rough: 0.9 }, 'Bark'), pale: stuff('b98a55', { rough: 0.8 }, 'Wood'), leaf: stuff('2f5a3a', { rough: 0.9 }, 'Needles'), ...hero([0, 0.01, 3.2], 'f0b23c'),
  floor: thing('Ground', FLOOR, [0, 0, 0], [60, 1, 60], 'earth'), ...Object.fromEntries(Array.from({ length: 8 }, (_, i): [string, Piece] => { const a = (i / 8) * Math.PI * 2; return [`stone${i + 1}`, thing(`Stone ${i + 1}`, BOX, [Math.cos(a) * 0.72, -0.05, Math.sin(a) * 0.72], [0.36, 0.28, 0.3], 'stone', {}, { ...v3('turn', [4, i * 47, -5]), round: 0.09 })]; })),
  log1: thing('Log 1', TUBE, [-0.2, -0.3, 0.1], [0.12, 0.84, 0.12], 'bark', {}, { ...v3('turn', [0, 14, -74]), round: 0.015 }), log2: thing('Log 2', TUBE, [0.2, -0.25, -0.1], [0.11, 0.8, 0.11], 'bark', {}, { ...v3('turn', [0, -34, 68]), round: 0.015 }),
  ...Object.fromEntries(LOGS.map((at, i) => [`wood${i + 1}`, thing(`Wood ${i + 1}`, TUBE, at, [0.24, 0.9, 0.24], 'pale', { body: 'pick' }, { ...v3('turn', [0, i * 50, 90]), round: 0.03 })])), pick: { op: 'body3d', name: 'Wood area', d: { kind: 3 } },
  ...Object.fromEntries(TREES.flatMap((at, i): [string, Piece][] => { const h = 3.4 + ((i * 5) % 4) * 0.5; return [[`trunk${i + 1}`, thing(`Trunk ${i + 1}`, TUBE, at, [0.4, 1.2, 0.4], 'bark')], [`tree${i + 1}`, thing(`Tree ${i + 1}`, CONE, [at[0], 0.9, at[2]], [2.4, h, 2.4], 'leaf')]]; })),
  shape: { op: 'fireshape', name: 'Shape of the fire', d: { ...v3('pos', [0, 0.1, 0]), ...v3('size', [0.5, 0.06, 0.42]), rough: 3.2, grain: 8, pace: 3 } }, wind: { op: 'fireforce', name: 'Wind', d: { power: 0, gust: 0.5, pace: 0.8 } }, emit: { op: 'fireemit', name: 'Fire Emitter', in: { shape: 'shape' } }, sparks: { op: 'firespark', name: 'Sparks', in: { shape: 'shape' }, d: { rate: 65, life: 1.7, speed: 2.2, spread: 42, vary: 1, pops: 0.8, fall: 0.9, follow: 5.5, wild: 1.4, size: 0.006, streak: 0.045, bright: 70, blink: 0.6 } },
  sim: { op: 'firesim', name: 'Fire', in: { o1: 'wind', e1: 'emit', k1: 'sparks' }, d: { detail: 56, curls: 0.1, 'size.x': 2, swirl: 1, shred: 20, life: 0.16, before: 1 } }, dye: { op: 'firedye', name: 'Fire Colours', d: { kelvin: 2150, contrast: 2.4, bright: 9, thick: 2.5, blue: 0.2, dense: 4 } },
  tends: script('Tend the fire', TEND), hello: rule('Hello', 0, 10, { d: { long: 4 }, say: { name: 'Bring wood to the fire' } }), game: { op: 'game3d', name: 'Game', in: { acts: 'tends' } }, ...camera('player', { far: 6.5, high: 0.7, up: 24, slow: 0.1 }), room: { op: 'room3d', name: 'Night', d: { kind: 3, bright: 1.2 } },
}, into: { fire: 'sim', dye: 'dye' }, goes: { 'emit.fuel': { name: 'heat', first: 0.8, by: 1.1, add: 0.05 }, 'sim.life': { name: 'heat', first: 0.8, by: 0.16, add: 0.05 } }, texts: [words('Wood {wood}   Morning in {night} s', 0, -0.42, 40)] };
/* ---------- keys and hunters ---------- */
const GATE = `extends Node3D
# Goes down once all keys are there.
@export var keys := 3
var open := false

func _process(_delta):
\tif not open and Game.get_value("keys", 0) >= keys:
\t\topen = true
\t\tGame.say("The gate is open", 2)
\t\tGame.play("Garage door", 0.5)
\t\tvar way = create_tween()
\t\tway.tween_property(self, "position:y", position.y - 2.2, 1.2)
`;
const WALLS: [number, number, number, number][] = [[0, -12, 26, 0.5], [-7.5, 12, 11, 0.5], [7.5, 12, 11, 0.5], [-12.8, 0, 0.5, 24.5], [12.8, 0, 0.5, 24.5], [-7, 6, 8, 0.5], [6, 7, 0.5, 6], [0, 2, 9, 0.5], [-4.2, -2.5, 0.5, 8.6], [7.5, -1.5, 7, 0.5], [2, -6.5, 0.5, 6], [-9, -6.5, 4, 0.5], [7.5, -7.5, 0.5, 5]], KEYS: P3[] = [[-10, 0.7, -9.5], [10, 0.7, -9.8], [10, 0.7, 2]];
const HUNT: Start = { id: 'hunt', name: 'Three keys', about: 'Find the three keys and get out. The hunters find their own way to you.', words: 'maze chase enemy stealth keys ai path', nodes: {
  ground: stuff('4b5563', { rough: 0.85 }, 'Ground'), stone: stuff('94a3b8', { rough: 0.7 }, 'Walls'), gold: ready('gold'), red: stuff('e23d4e', { rough: 0.35, coat: 0.5 }, 'Hunters'), iron: stuff('3b82f6', { rough: 0.3, metal: 0.6 }, 'Blue iron'), ...hero([0, 0.01, 9.5], '34d399'),
  floor: thing('Ground', BOX, [0, -0.5, 1.5], [27, 0.5, 30], 'ground'), ...Object.fromEntries(WALLS.map(([x, z, w, d], i) => [`wall${i + 1}`, thing(`Wall ${i + 1}`, BOX, [x, 0, z], [w, 1.5, d], 'stone', {}, { round: 0.06 })])),
  opens: script('Opens with the keys', GATE), slides: { op: 'body3d', name: 'Gate body', d: { kind: 2 } }, gate: thing('Gate', BOX, [0, 0, 12], [4, 1.4, 0.35], 'iron', { body: 'slides', acts: 'opens' }, { round: 0.06 }), goal: thing('Way out', BOX, [0, 0, 14.6], [4, 2, 1.5], '', { body: 'area' }, { as: 3 }), area: { op: 'body3d', name: 'Area', d: { kind: 3 } }, spin: script('Spin', SPIN),
  ...Object.fromEntries(KEYS.flatMap((at, i): [string, Piece][] => [[`key${i + 1}`, thing(`Key ${i + 1}`, RING, at, [0.7, 0.18, 0.7], 'gold', { body: 'area', acts: 'spin' }, { ...v3('turn', [90, 0, 0]), hole: 0.24 })], [`get${i + 1}`, rule(`Take key ${i + 1}`, 1, 7, { in: { a: `key${i + 1}`, b: 'player' }, d: { much: 1 }, say: { name: 'keys' } })], [`ting${i + 1}`, rule(`Key ${i + 1} rings`, 1, 9, { in: { a: `key${i + 1}`, b: 'player' }, d: { loud: 0.6 }, say: { name: 'Keys jingle' } })], [`gone${i + 1}`, rule(`Key ${i + 1} is gone`, 1, 0, { in: { a: `key${i + 1}`, b: 'player' } })]])),
  hunts: { op: 'walker3d', name: 'Hunter body', in: { after: 'player' }, d: { by: 2, near: 0.5, sees: 11, speed: 3.6 } }, ...Object.fromEntries(([[-9, 0.01, 1], [4.5, 0.01, -4]] as P3[]).flatMap((at, i): [string, Piece][] => [[`hunter${i + 1}`, thing(`Hunter ${i + 1}`, CONE, at, [0.9, 1.3, 0.9], 'red', { body: 'hunts' })], [`caught${i + 1}`, rule(`Caught by hunter ${i + 1}`, 1, 13, { in: { a: `hunter${i + 1}`, b: 'player' } })]])),
  win: rule('Gets out', 1, 14, { in: { a: 'goal', b: 'player' }, say: { name: 'You got out' } }), hello: rule('Hello', 0, 10, { d: { long: 4 }, say: { name: 'Find three keys. Keep away from the hunters' } }), game: { op: 'game3d', name: 'Game' }, ...camera('player', { far: 10, high: 0.6, up: 52, slow: 0.12, walls: 1 }), room: { op: 'room3d', name: 'Light', d: { kind: 1, turn: 30 } },
}, texts: [words('Keys {keys} of 3', -0.36, -0.42, 44, { align: 'left' })] };
/* ---------- an empty one ---------- */
const PLAIN: Start = { id: 'plain', name: 'A player on a floor', about: 'A character that walks and jumps, a camera behind it and a box to push. Build your own from here.', words: 'empty blank start', nodes: {
  ground: stuff('8b8f94', { rough: 0.9 }, 'Ground'), wood: stuff('b07a45', { rough: 0.7 }, 'Wood'), ...hero([0, 0.01, 0], '4a90e2'), loose: { op: 'body3d', name: 'Box body', d: { mass: 8 } }, floor: thing('Ground', FLOOR, [0, 0, 0], [60, 1, 60], 'ground'), box: thing('Box', BOX, [1.6, 0.01, -2], [0.8, 0.8, 0.8], 'wood', { body: 'loose' }, { round: 0.04 }), game: { op: 'game3d', name: 'Game' }, ...camera('player', { far: 5.5, high: 0.6 }), room: { op: 'room3d', name: 'Sky', d: { kind: 1, turn: 40 } },
} };
export const STARTS: Start[] = [RUN, ROLL, KNOCK, NIGHT, HUNT]; export { PLAIN };

/** Turns a start into nodes with ids of their own, and its layers of words. */
export function begun(s: Start, seconds = 10): { nodes: ColourNode[]; nums?: ColourNode[]; drives?: Record<string, string>; texts: TextItem[]; /** The one that is played. */ hero?: string } {
  const ids = new Map(Object.keys(s.nodes).map((k) => [k, `${k}${uid().slice(0, 6)}`])), scene = `sc${uid().slice(0, 6)}`, OUT: Record<string, string> = { stuff3d: 'm', body3d: 'b', walker3d: 'b', chase3d: 'a', object3d: 't', rule3d: 'r', script3d: 's', mesh3d: 'g', geomove: 'g', game3d: 'g', room3d: 'r', fireshape: 'h', fireemit: 'e', fireforce: 'o', firespark: 'r', firesim: 'm', firedye: 'd', swarm: 's', sprite3d: 'g', tiles3d: 'g' }, ref = (k: string) => `${ids.get(k)}:${OUT[s.nodes[k].op]}`;
  const nodes = Object.entries(s.nodes).map(([k, p]): ColourNode => { const { op, in: ins = {}, d = {}, ...more } = p; return { ...more, id: ids.get(k)!, kind: 'shade', op, from: [], v: Object.fromEntries(Object.entries(d).map(([x, y]) => [`s.${op}.${x}`, y])), ins: Object.fromEntries(Object.entries(ins).map(([x, y]) => [x, ref(y)])) }; });
  const game = nodes.find((n) => n.op === 'game3d'), rules = nodes.filter((n) => n.op === 'rule3d'); if (game) game.ins = { ...game.ins, ...Object.fromEntries(rules.map((n, i) => [`r${i + 1}`, `${n.id}:r`])) }; const stands = nodes.filter((n) => n.op === 'object3d' || n.op === 'cam3d'), eye = nodes.find((n) => n.op === 'cam3d'), room = nodes.find((n) => n.op === 'room3d');
  nodes.push({ id: scene, kind: 'shade', op: 'scene3d', name: 'Scene', from: [], v: { 's.scene3d.behind': 1 }, ins: { ...Object.fromEntries(stands.map((n, i) => [`t${i + 1}`, `${n.id}:t`])), ...(eye && { eye: `${eye.id}:y` }), ...(room && { room: `${room.id}:r` }), ...(game && { game: `${game.id}:g` }), ...Object.fromEntries(Object.entries(s.into ?? {}).map(([k, y]) => [k, ref(y)])) } }, { id: `o${uid().slice(0, 6)}`, v: {}, from: [scene], out: true });
  const nums: ColourNode[] = [], drives: Record<string, string> = {}; for (const [at, g] of Object.entries(s.goes ?? {})) { const [k, dial] = at.split('.'), id = `u${uid().slice(0, 6)}`; nums.push({ id, num: 'value', name: g.name, from: [], v: { 'u.value.first': g.first, 'u.value.by': g.by ?? 1, 'u.value.add': g.add ?? 0 }, say: { name: g.name } }); drives[`n:${ids.get(k)}:s.${s.nodes[k].op}.${dial}`] = id; }
  const style = TEXT_STYLES[0].style; return { nodes, nums: nums.length ? nums : undefined, drives: nums.length ? drives : undefined, hero: ids.get(s.nodes.player ? 'player' : 'ball'), texts: (s.texts ?? []).map((t) => ({ ...style, ...t, id: uid(), start: 0, duration: seconds }) as TextItem) };
}
