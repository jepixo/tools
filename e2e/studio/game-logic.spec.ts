// Games, worked out without a browser: the language of scripts, rules, characters, and things that come and go.
import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { still, type Clip, type Layer } from '../../src/tools/video/model';
import { drop } from '../../src/tools/video/physics/falls';
import { ready as load } from '../../src/tools/video/physics/film';
import { makeSolver, WIDE } from '../../src/tools/video/physics/solver';
import { Game, Store, check, type Stage } from '../../src/tools/video/game/play';
import { STARTS, begun } from '../../src/tools/video/game/starts';
import { Pad } from '../../src/tools/video/game/pad';
import { hintsAt } from '../../src/tools/video/game/gd/hints';
import { KINDS } from '../../src/tools/video/game/kinds';
import { hull, planned, tileAt } from '../../src/tools/video/mesh/sprite';
import { flatsOf } from '../../src/tools/video/render/flats';
import { FLAT } from '../../src/tools/video/render/nodes';
import { lensOf, mapOf, shapeOf, worldOf } from '../../src/tools/video/mesh/nodes';
import { DRAW_, GLOSSY_ } from '../../src/tools/video/render/real';
import type { ColourNode } from '../../src/tools/video/nodes';

type V = Record<string, number | number[]>;
const flat = (op: string, v: V = {}) => Object.fromEntries(Object.entries(v).flatMap(([k, x]) => (Array.isArray(x) ? ['x', 'y', 'z'].map((c, i) => [`s.${op}.${k}.${c}`, x[i]]) : [[`s.${op}.${k}`, x]]))) as Record<string, number>;
const node = (id: string, op: string, v: V = {}, ins: Record<string, string> = {}, more: Partial<ColourNode> = {}): ColourNode => ({ id, name: id, kind: 'shade', op, from: [], v: flat(op, v), ins, ...more });
const thing = (id: string, v: V, ins: Record<string, string> = {}, more: Partial<ColourNode> = {}) => node(id, 'object3d', v, ins, more), code = (id: string, s: string) => node(id, 'script3d', {}, {}, { say: { code: s } });
const FLOOR = thing('Floor', { kind: 5, size: [90, 1, 90] });
const layer = (l: ColourNode[], ins: Record<string, string> = {}, more: object = {}) => ({ id: 'whole', nodes: [...l, node('scene', 'scene3d', {}, { ...Object.fromEntries(l.filter((n) => n.op === 'object3d').map((n, i) => [`t${i + 1}`, `${n.id}:t`])), ...ins }, { out: true })], ...more }) as unknown as Layer;
/** Plays a layer, and tells what came of it. */
const play = async (x: Layer, store = new Store(), scene = 'scene') => { const said: string[] = [], bad: string[] = [], did: string[] = [], pad = new Pad(), stage: Stage = { touch: false, sound: (n) => did.push(`sound ${n}`), hush: () => {}, go: (n) => did.push(`go ${n ?? ''}`), end: (n) => did.push(`end ${n ?? ''}`), print: (s, b) => (b ? bad : said).push(s), say: (s) => did.push(`say ${s}`) }; const g = new Game(x, scene, pad, store, stage, await makeSolver()); let t = 0; const nodes = () => still(g.raw as unknown as Clip, t).nodes!; return { g, pad, store, said, bad, did, nodes, go: (s: number) => { const end = t + s; while (t < end - 1e-9) { t = Math.min(end, t + 1 / 60); g.go(t); } nodes(); }, at: (id: string) => { const l = nodes(), n = mapOf(l).get(id); if (!n || n.off) return undefined; const m = worldOf(l, n); return [m[9], m[10], m[11]]; } }; };
/** Runs steps of a script and gives what they print. */
const run = async (body: string, rest = '') => { const p = await play(layer([thing('It', { pos: [0, 0, 0] }, { acts: 'c:s' }), code('c', `extends Node3D\n${rest}\nfunc _ready():\n${body.split('\n').map((l) => `\t${l}`).join('\n')}\n`)])); p.go(0.05); if (p.bad.length) throw new Error(p.bad.join('\n')); return p.said; };
test.describe.configure({ mode: 'default' });
test.beforeAll(async () => { await load(readFileSync('src/tools/video/physics/world.wasm'), readFileSync('src/tools/video/paths/paths.wasm')); drop.exact = true; });

test('the language counts, branches, loops and formats as Godot does', async () => {
  expect(await run('print(7 / 2, " ", 7 / 2.0, " ", 7 % 3, " ", 2 ** 3, " ", -7 / 2)')).toEqual(['3 3.5 1 8 -3']);
  expect(await run('var a := [3, 1, 2]\na.sort()\na.append_array([9])\nprint(a, a[-1], a.map(func(x): return x * 2))')).toEqual(['[1, 2, 3, 9]9[2, 4, 6, 18]']);
  expect(await run('var s = 0\nfor i in range(10, 0, -3):\n\ts += i\nfor i in 3:\n\tif i == 1: continue\n\ts += i\nvar n = 0\nwhile true:\n\tn += 1\n\tif n > 4: break\nprint(s, " ", n)')).toEqual(['24 5']);
  expect(await run('print("%s has %03d and %.2f%%" % ["He", 7, 12.345])\nprint("a,b".split(","), " ", "Hi".to_upper() + "!")')).toEqual(['He has 007 and 12.35%', '["a", "b"] HI!']);
  expect(await run('var d = {"a": 1, b = 2}\nd["c"] = 3\nd.a += 5\nprint(d.a, d.get("z", 9), d.has("b"), d.size())\nfor k in d: print(k)')).toEqual(['69true3', 'a', 'b', 'c']);
  expect(await run('print(kind(4), kind([1, 2]), kind("x"), kind(-1))', 'func kind(x):\n\tmatch x:\n\t\t1, 2, 4: return "few"\n\t\t[1, var b]: return "list %d" % b\n\t\t"x" when true: return "x!"\n\t\t_: return "else"\n')).toEqual(['fewlist 2x!else']);
  expect(await run('print(1 if 2 > 1 else 0, " ", not true or false, " ", 3 in [1, 3], " ", 5 not in [5])')).toEqual(['1 false true false']);
});
test('vectors are values, and parts of them can be set', async () => {
  expect(await run('var v = Vector3(1, 2, 3)\nvar w = v\nw.x = 9\nw += Vector3.UP * 2\nprint(v, w, v.dot(w), Vector3(3, 0, 4).length())\nposition.y = 4\nposition.x += 1\nprint(position)\nrotation_degrees.y = 90\nprint((-transform.basis.z).round())')).toEqual(['(1, 2, 3)(9, 4, 3)265', '(1, 4, 0)', '(-1, 0, 0)']);
  expect(await run('var l = [Vector2(1, 1)]\nl[0].y = 5\nprint(l[0], Color.RED.g, Color("#00ff00").g)\nvar t = Transform3D(Basis(Vector3.UP, PI / 2), Vector3(1, 0, 0))\nprint((t * Vector3(0, 0, -1)).snapped(Vector3.ONE * 0.01))')).toEqual(['(1, 5)01', '(0, 0, 0)']);
});
test('classes, signals, setters, enums, lambdas and waiting', async () => {
  const p = await play(layer([thing('It', {}, { acts: 'c:s' }), code('c', `extends Node3D
class_name Boss
signal hurt(by)
enum Mood { CALM, ANGRY = 5, WILD }
const MAX := 10
@export var speed := 2.5
@export_range(0, 5) var lives: int = 3
var hp := MAX:
	set(v):
		hp = clamp(v, 0, MAX)
		hurt.emit(hp)
	get:
		return hp
class Pet:
	var name := "Rex"
	func _init(n = "Rex"): name = n
	func bark() -> String: return name + "!"
class Cat extends Pet:
	func bark() -> String: return super.bark() + " meow"
static func twice(x: int) -> int: return x * 2
func _ready() -> void:
	hurt.connect(func(h): print("hp ", h))
	hp -= 3
	hp -= 30
	print(Mood.WILD, Mood.keys(), twice(4), Boss.twice(5), speed)
	print(Pet.new("Bo").bark(), Cat.new().bark())
	var f := func(a, b := 2): return a * b
	print(f.call(4), f.bind(3).call(5))
	await get_tree().create_timer(0.5).timeout
	print("later ", snappedf(Game.time, 0.1))
	hurt.connect(_once, CONNECT_ONE_SHOT)
	hp = 4
	hp = 5
func _once(h):
	print("once ", h)
`)])); for (let i = 0; i < 12; i++) { p.go(0.1); await new Promise((ok) => setTimeout(ok, 0)); } expect(p.bad).toEqual([]);
  expect(p.said).toEqual(['hp 7', 'hp 0', '6["CALM", "ANGRY", "WILD"]8102.5', 'Bo!Rex! meow', '815', 'later 0.5', 'hp 4', 'once 4', 'hp 5']);
  const c = check([{ id: 'c', name: 'c', code: (p.g.raw.nodes!.find((n) => n.id === 'c')!.say!).code }]).get('c')!; expect(c.exports.map((e) => [e.name, e.type, e.def, e.to])).toEqual([['speed', 'float', 2.5, undefined], ['lives', 'int', 3, 5]]);
});
test('what is wrong in a script is told with its line, and nothing outside can be reached', async () => {
  const wrong = (s: string) => check([{ id: 'c', name: 'c', code: s }]).get('c')!.wrong; expect(wrong('extends Node3D\nfunc _ready():\n\tvar x = 1\n\tprint(y)\n')).toEqual({ said: 'y is not known here', line: 4, script: 'c' }); expect(wrong('func a():\n\tif true\n\t\tpass\n')!.line).toBe(2); expect(wrong('func a():\nprint(1)\n')!.line).toBe(2);
  for (const s of ['window', 'document', 'fetch("x")', 'globalThis', 'eval("1")', 'Function', 'process', 'self.constructor', '"".constructor', 'Vector3.constructor', 'print.constructor', 'R', 'G']) expect(wrong(`func a():\n\treturn ${s}\n`), s).toBeTruthy();
  for (const s of ['var o = {}\nprint(self.get("constructor"))', 'print(self["constructor"])', 'self.call("constructor")', 'var k = "__proto__"\nprint(Vector3.UP[k])', 'self.set("$g", 1)', 'print(self.get("$g"))']) await expect(run(s), s).rejects.toThrow();
  const p = await play(layer([thing('It', {}, { acts: 'c:s' }), code('c', 'extends Node3D\nfunc _process(_d):\n\tvar n = null\n\tn.foo()\nfunc _ready():\n\tprint("fine")\n')])); p.go(0.1); expect(p.said).toEqual(['fine']); expect(p.bad).toEqual(['c, line 4: There is nothing here that could do foo']);
  const q = await play(layer([thing('It', {}, { acts: 'c:s' }), code('c', 'extends Node3D\nfunc _ready():\n\twhile true:\n\t\tpass\n')])); expect(q.bad[0]).toContain('does not come to an end');
});
test('a character is steered by keys, and one with a script moves as move_and_slide does', async () => {
  const p = await play(layer([FLOOR, thing('Hero', { kind: 8, pos: [0, 0, 0] }, { body: 'go:b' }), node('go', 'walker3d', { way: 2 })])); p.go(0.3); p.pad.press('KeyW'); p.go(1); p.pad.lift('KeyW'); p.go(0.5); const z = p.at('Hero')![2]; expect(z).toBeLessThan(-3.4); expect(z).toBeGreaterThan(-4.6); p.pad.press('Space'); p.go(0.05); p.pad.lift('Space'); p.go(0.15); expect(p.at('Hero')![1]).toBeGreaterThan(0.3);
  const q = await play(layer([FLOOR, thing('Hero', { pos: [0, 2, 0], size: [0.6, 1.8, 0.6] }, { acts: 'c:s' }), code('c', `extends CharacterBody3D
const SPEED = 5.0
const JUMP_VELOCITY = 4.5
func _physics_process(delta: float) -> void:
	if not is_on_floor():
		velocity += get_gravity() * delta
	if Input.is_action_just_pressed("ui_accept") and is_on_floor():
		velocity.y = JUMP_VELOCITY
	var input_dir := Input.get_vector("ui_left", "ui_right", "ui_up", "ui_down")
	var direction := (transform.basis * Vector3(input_dir.x, 0, input_dir.y)).normalized()
	if direction:
		velocity.x = direction.x * SPEED
		velocity.z = direction.z * SPEED
	else:
		velocity.x = move_toward(velocity.x, 0, SPEED)
		velocity.z = move_toward(velocity.z, 0, SPEED)
	move_and_slide()
`)])); q.go(1); expect(q.bad).toEqual([]); expect(q.at('Hero')![1]).toBeCloseTo(0.9, 1); q.pad.press('ArrowRight'); q.go(1); expect(q.at('Hero')![0]).toBeGreaterThan(4.7); expect(q.at('Hero')![0]).toBeLessThan(5.2); q.pad.press('Space'); q.go(0.25); expect(q.at('Hero')![1]).toBeGreaterThan(1.5);
});
test('a game that begins anew goes on at once, although the clock was further on before', async () => {
  const p = await play(layer([FLOOR, thing('Ball', { kind: 1, pos: [0, 5, 0] }, { body: 'b:b' }), node('b', 'body3d')])), clip = p.g.raw as unknown as Clip; p.g.go(2.7); still(clip, 9); p.g.start(0); const high = p.at('Ball')![1]; p.go(0.5); expect(high - p.at('Ball')![1]).toBeGreaterThan(0.8);
});
test('asking where things are while a step is being made does not make another step', async () => {
  const p = await play(layer([FLOOR, thing('Ball', { kind: 1, pos: [0, 5, 0] }, { body: 'b:b', acts: 'c:s' }), node('b', 'body3d'), code('c', 'extends RigidBody3D\nvar n = 0\nfunc _process(_d):\n\tn += 1\n\tif n == 60:\n\t\tprint("sixty")\n')])), clip = p.g.raw as unknown as Clip, before = p.g.before.bind(p.g); let asked = 0; p.g.before = (...a) => { asked++; still(clip, 1000 + asked); before(...a); };
  p.go(1.1); expect(asked).toBeGreaterThan(50); expect(asked).toBeLessThan(80); expect(p.bad).toEqual([]); expect(p.said).toEqual(['sixty']);
});
test('rules: a coin is taken, counted and heard, and three of them win', async () => {
  const coins = [1, 2, 3].map((i) => thing(`Coin${i}`, { kind: 1, pos: [i * 1.5, 0.3, 0], size: [0.4, 0.4, 0.4] }, { body: 'area:b' })), rules = coins.flatMap((c, i) => [node(`r${i}`, 'rule3d', { when: 1, does: 0 }, { a: `${c.id}:t`, b: 'Hero:t' }), node(`s${i}`, 'rule3d', { when: 1, does: 7 }, { a: `${c.id}:t`, b: 'Hero:t' }), node(`p${i}`, 'rule3d', { when: 1, does: 9 }, { a: `${c.id}:t`, b: 'Hero:t' }, { say: { name: 'ding' } })]), win = node('win', 'rule3d', { when: 3, does: 14 }, {}, { say: { name: 'You win' } });
  const x = layer([FLOOR, thing('Hero', { kind: 8 }, { body: 'go:b' }), node('go', 'walker3d', { way: 2 }), ...coins, node('area', 'body3d', { kind: 3 }), ...rules, win, node('game', 'game3d', {}, Object.fromEntries([...rules, win].map((r, i) => [`r${i + 1}`, `${r.id}:r`])))], { game: 'game:g' }, { nums: [{ id: 'v', num: 'value', v: {}, say: { name: 'score' } }, { id: 'm', num: 'choose', v: { 'u.choose.b': 2.5, 'u.choose.yes': 1, 'u.choose.no': 0 } }], drives: { 'n:m:u.choose.a': 'v', 'n:win:s.rule3d.num': 'm' } });
  const p = await play(x); p.go(0.2); p.pad.press('KeyD'); p.go(0.5); expect(p.store.get('score')).toBe(1); expect(p.at('Coin1')).toBeUndefined(); expect(p.at('Coin2')).toBeTruthy(); p.go(1.2); expect(p.bad).toEqual([]); expect(p.store.get('score')).toBe(3); expect(p.did).toEqual(['sound ding', 'sound ding', 'sound ding', 'end You win']);
});
test('a script makes more of a thing, throws it, and is told what it hits', async () => {
  const p = await play(layer([FLOOR, thing('Bullet', { kind: 1, size: [0.2, 0.2, 0.2] }, { body: 'b:b' }, { off: true }), node('b', 'body3d', { mass: 1, falls: 0, slows: 0 }), thing('Wall', { pos: [0, 0, -5], size: [4, 4, 0.5] }), thing('Gun', { kind: 8, pos: [0, 1, 0] }, { acts: 'c:s' }), code('c', `extends Node3D
@onready var bullet = preload("res://bullet.tscn")
var shot
func _ready():
	add_to_group("guns")
	shot = bullet.instantiate()
	get_tree().root.add_child(shot)
	shot.global_position = global_position + Vector3(0, 0, -1)
	shot.linear_velocity = Vector3(0, 0, -10)
	shot.body_entered.connect(_hit)
	var t = create_tween()
	t.tween_property(self, "position:x", 2.0, 0.5).set_trans(Tween.TRANS_SINE)
	t.tween_callback(func(): Game.score += 5)
func _hit(what):
	print("hit ", what.name, " ", get_tree().get_nodes_in_group("guns").size())
	shot.queue_free()
`)])); expect(p.bad).toEqual([]); p.go(0.2); expect(p.at('Bullet')).toBeUndefined(); expect(p.at('Bullet~1')![2]).toBeCloseTo(-3, 0); p.go(0.6); expect(p.bad).toEqual([]); expect(p.said).toEqual(['hit Wall 1']); expect(p.at('Bullet~1')).toBeUndefined(); expect(p.at('Gun')![0]).toBeCloseTo(2, 2); expect(p.store.get('score')).toBe(5);
});
test('a script opens a door, sets any slider, and what is moved pushes', async () => {
  const p = await play(layer([FLOOR, thing('Door', { pos: [0, 0, 0], size: [1, 2, 0.2] }, { acts: 'c:s' }), thing('Ball', { kind: 1, pos: [1.2, 0, 0] }, { body: 'b:b' }), node('b', 'body3d'), code('c', 'extends Node3D\nfunc _process(d):\n\tif position.x < 1.0:\n\t\tposition.x += d\n\t$"../scene".slide("Exposure", 2.0)\n')])); p.go(1.5); expect(p.at('Door')![0]).toBeCloseTo(1, 1); expect(p.at('Ball')![0]).toBeGreaterThan(1.6); expect(p.nodes().find((n) => n.id === 'scene')!.v['s.scene3d.expo']).toBe(2); expect(p.bad).toEqual([]);
});
test('the games that come with it begin, can be steered, and say nothing wrong', async () => {
  for (const s of STARTS) {
    const made = begun(s), p = await play({ id: 'whole', nodes: made.nodes, nums: made.nums ?? [], drives: made.drives } as unknown as Layer, new Store(), made.nodes.find((n) => n.op === 'scene3d')!.id), of = (name: string) => made.nodes.find((n) => n.name === name)!.id; p.go(0.6); expect(p.bad, s.name).toEqual([]);
    if (s.id === 'islands') { const a = p.at(of('Player'))!; expect(a[1]).toBeGreaterThan(0.4); expect(a[1]).toBeLessThan(0.75); p.pad.press('KeyW'); p.go(0.9); const b = p.at(of('Player'))!; expect(b[2]).toBeLessThan(a[2] - 2.5); expect(p.store.get('rings')).toBe(1); const glitter = () => p.nodes().find((n) => n.name === 'Glitter')!.v['s.swarm.cue']; expect(glitter()).toBe(1); expect(p.nodes().find((n) => n.name === 'Where it glitters')!.v['s.fireshape.pos.z']).toBeCloseTo(-3, 0); expect(p.at(of('Ring 1'))).toBeUndefined(); p.go(4); expect(p.at(of('Player'))![1]).toBeGreaterThan(-6); const lift = p.at(of('Lift'))![2]; p.go(1.5); expect(Math.abs(p.at(of('Lift'))![2] - lift)).toBeGreaterThan(0.4); }
    if (s.id === 'marble') { const a = p.at(of('Marble'))!; p.pad.press('KeyD'); p.go(0.6); expect(p.at(of('Marble'))![0]).toBeGreaterThan(a[0] + 0.3); expect(p.store.get('time')).toBeGreaterThan(0.8); }
    if (s.id === 'cans') { p.pad.press('KeyF'); p.go(0.05); p.pad.lift('KeyF'); p.go(2.5); expect(p.store.get('balls')).toBe(11); expect(p.store.get('down') ?? 0, 'cans that fell').toBeGreaterThan(0); }
    if (s.id === 'fire') { const fuel = () => p.nodes().find((n) => n.name === 'Fire Emitter')!.v['s.fireemit.fuel']; const a = fuel(); expect(a).toBeGreaterThan(0.8); p.go(8); const b = fuel(); expect(b).toBeLessThan(a - 0.2); p.pad.press('KeyD'); p.go(1); p.pad.lift('KeyD'); p.go(1); expect(p.store.get('heat')).toBeLessThan(0.6); expect(p.nodes().filter((n) => n.name?.startsWith('Wood ')).length).toBe(9); p.go(16); expect(p.did).toContain('end The fire went out'); }
    if (s.id === 'hunt') { /* One that is near comes round the walls, and whoever is caught begins again. */ const far = () => Math.hypot(...[0, 2].map((k) => p.at(of('Hunter 1'))![k] - p.at(of('Player'))![k])); p.store.set('keys', 3); p.go(2); expect(p.at(of('Gate'))![1]).toBeLessThan(-1); p.pad.press('KeyA'); p.go(1.2); p.pad.lift('KeyA'); const a = far(); p.go(2.6); expect(far()).toBeLessThan(a - 2); p.go(5); expect(p.did).toContain('go '); }
    if (s.id === 'plain') { p.pad.press('KeyD'); p.go(1); expect(p.at(of('Player'))![0]).toBeGreaterThan(1.2); }
    expect(p.bad, s.name).toEqual([]);
  }
});
test('particles wait for a game: a script lets them fly once, somewhere, or all the time', async () => {
  const p = await play(layer([FLOOR, thing('Box', { pos: [0, 0, 0] }, { acts: 'c:s' }), node('sh', 'fireshape'), node('Dust', 'swarm', { rate: 30 }, { shape: 'sh:h' }), code('c', 'extends Node3D\nvar t = 0.0\nfunc _ready():\n\t$"../Dust".emitting = false\nfunc _process(d):\n\tt += d\n\tif t > 0.5 and t - d <= 0.5:\n\t\t$"../Dust".burst(Vector3(1, 2, 3))\n\t\t$"../Dust".burst(Vector3(4, 5, 6))\n\tif t > 1 and t - d <= 1:\n\t\t$"../Dust".emitting = true\n')], { swarm: 'Dust:s' })), cue = () => p.nodes().find((n) => n.id === 'Dust')!.v['s.swarm.cue'], at = () => p.nodes().find((n) => n.id === 'sh')!.v['s.fireshape.pos.x'];
  p.go(0.2); expect(p.bad).toEqual([]); expect(cue()).toBe(0); p.go(0.5); expect(cue()).toBe(2); expect(at()).toBe(4); p.go(0.6); expect(cue()).toBe(-1); expect(p.bad).toEqual([]);
});
test('no drawing asks a device for more than 16 pictures', async () => {
  const many = (s: string) => { const body = s.replace(/uniform[^;]*;/g, ''), all = new Set<string>(); for (const m of s.matchAll(/uniform (?:lowp |mediump |highp )?u?sampler\w+ ([^;]+);/g)) for (const n of m[1].split(',')) { const k = n.trim().replace(/\[.*/, ''); if (new RegExp(`\\b${k}\\b`).test(body)) all.add(k); } return all.size; }, on = [false, true];
  for (const cloth of on) for (const rays of on) for (const small of on) for (const holed of on) for (const burns of on) for (const found of on) { if ((found && (!rays || holed)) || (cloth && rays)) continue; expect(many(DRAW_(cloth, rays, small, holed, burns, found)), JSON.stringify({ cloth, rays, small, holed, burns, found })).toBeLessThanOrEqual(16); } for (const burns of on) expect(many(GLOSSY_(burns))).toBeLessThanOrEqual(16);
});
test('one that goes after something walks round a wall, without a script and with one', async () => {
  const wall = thing('Wall', { pos: [0, 0, 0], size: [8, 2, 0.4] }), foot = (id: string, v: V, ins: Record<string, string> = {}) => thing(id, { kind: 2, size: [0.6, 1.6, 0.6], ...v }, ins), p = await play(layer([FLOOR, wall, foot('Prey', { pos: [0, 0, 4] }), foot('Hunter', { pos: [1, 0, -4] }, { body: 'w:b' }), node('w', 'walker3d', { by: 2, near: 1, speed: 5 }, { after: 'Prey:t' })]));
  p.go(0.8); expect(p.at('Hunter')![0]).toBeGreaterThan(2); expect(p.at('Hunter')![2]).toBeLessThan(0); p.go(2.2); const a = p.at('Hunter')!; expect(Math.hypot(a[0], a[2] - 4)).toBeLessThan(1.1); expect(p.bad).toEqual([]);
  const q = await play(layer([FLOOR, wall, foot('Prey', { pos: [0, 0, 4] }), foot('Hunter', { pos: [-1, 0, -4] }, { body: 'w:b', acts: 'c:s' }), node('w', 'walker3d', { by: 1 }), code('c', 'extends CharacterBody3D\n@onready var agent = $NavigationAgent3D\nfunc _physics_process(d):\n\tagent.target_position = $"../Prey".global_position\n\tif agent.is_navigation_finished():\n\t\tvelocity = Vector3.ZERO\n\telse:\n\t\tvelocity = global_position.direction_to(agent.get_next_path_position()) * 5\n\tmove_and_slide()\n')]));
  q.go(0.8); expect(q.bad).toEqual([]); expect(q.at('Hunter')![0]).toBeLessThan(-2); q.go(2.2); const b = q.at('Hunter')!; /* The prey stands in the way itself, so the way ends beside it. */ expect(Math.hypot(b[0], b[2] - 4)).toBeLessThan(1.8);
});
test('every kind of game begins, and its player goes where it is steered', async () => {
  for (const k of KINDS) {
    const made = begun(k.start), p = await play({ id: 'whole', nodes: made.nodes, nums: made.nums ?? [], drives: made.drives } as unknown as Layer, new Store(), made.nodes.find((n) => n.op === 'scene3d')!.id), of = (name: string) => made.nodes.find((n) => n.name === name)!.id, at = () => p.at(of('Player'))!; p.go(0.6); expect(p.bad, k.name).toEqual([]); if (k.id === 'empty') continue;
    const a = at(); expect(a[1], k.name).toBeLessThan(1); p.pad.press('KeyD'); p.go(1); p.pad.lift('KeyD'); const b = at(); expect(Math.hypot(b[0] - a[0], b[2] - a[2]), k.name).toBeGreaterThan(2); expect(p.bad, k.name).toEqual([]);
    const l = p.nodes(), eye = l.find((n) => n.op === 'cam3d')!, v = lensOf(l, eye); expect(!!v.back, k.name).toBe(['iso', '2d', '2dtop'].includes(k.id)); if (k.id !== 'first') { const way = [0, 1, 2].map((i) => b[i] - v.eye[i]), deep = way.reduce((s, x, i) => s + x * v.z[i], 0), off = Math.abs(way.reduce((s, x, i) => s + x * v.x[i], 0)) / deep / v.tall; expect(deep, k.name).toBeGreaterThan(0); expect(off, `${k.name} is in the picture`).toBeLessThan(1); }
    if (k.id === '2d') { /* Flat pictures: one each for what is seen, the nearest last. */ const fl = flatsOf(l, l.filter((n) => n.op === 'object3d'), FLAT, 1, v); expect(fl.length).toBeGreaterThan(20); expect(fl[0].id).toBe(of('Sky')); const me = fl.find((f) => f.id === of('Player'))!; expect(me.rows[10]).toBeCloseTo(0); expect(b[2]).toBeCloseTo(0, 3); p.pad.press('KeyD'); p.go(2.2); expect(p.store.get('coins') ?? 0).toBeGreaterThanOrEqual(0); p.pad.press('Space'); p.go(0.25); const up = at(); expect(up[1]).toBeGreaterThan(0.4); const jump = flatsOf(p.nodes(), p.nodes().filter((n) => n.name === 'Player'), FLAT, 1, v)[0]; expect(Math.round(jump.rows[9] * 8)).toBe(6); }
    if (k.id === '2dtop') { const way = (key: string, n: number) => { p.pad.press(key); p.go(0.5); const m = p.nodes(), f = flatsOf(m, m.filter((x) => x.name === 'Player'), FLAT, 0, lensOf(m, m.find((x) => x.op === 'cam3d')!))[0]; p.pad.lift(key); p.go(0.2); expect(Math.round(f.rows[10] * 3), key).toBe(n); return f; }; way('KeyS', 0); way('KeyW', 1); expect(way('KeyD', 2).rows[3]).toBeGreaterThan(0); expect(way('KeyA', 2).rows[3]).toBeLessThan(0); }
  }
});
test('a level of tiles is one closed mesh, and painting in it makes it grow and shrink', () => {
  const kinds = [{ c: '#', n: 'G', t: 0, solid: true }, { c: ',', n: 'T', t: 1 }], m = hull({ x: 0, y: 0, rows: ['#.#', '###'] }, kinds, 1, 2, false), sides = new Map<string, number>(); expect(m.slot!.filter((s) => s === 1).length).toBe(3);
  const size = (f: number[]) => { let s = [0, 0, 0]; const p = (i: number) => m.v.slice(i * 3, i * 3 + 3), [a] = f.map(p); for (let i = 1; i + 1 < f.length; i++) { const u = p(f[i]).map((x, k) => x - a[k]), w = p(f[i + 1]).map((x, k) => x - a[k]); s = [s[0] + (u[1] * w[2] - u[2] * w[1]) / 2, s[1] + (u[2] * w[0] - u[0] * w[2]) / 2, s[2] + (u[0] * w[1] - u[1] * w[0]) / 2]; } return { s, a }; };
  let all = 0; for (const f of m.f) { const { s, a } = size(f); all += (s[0] * a[0] + s[1] * a[1] + s[2] * a[2]) / 3; sides.set(s.map(Math.sign).join(), 1); } expect(all).toBeCloseTo(5 * 2); expect(sides.size).toBe(6); const lying = hull({ x: 0, y: 0, rows: ['#'] }, kinds, 1, 1, true); expect(Math.min(...lying.v.filter((_, i) => i % 3 === 1))).toBe(0);
  let p = planned({ x: 0, y: 0, rows: ['#.#', '###'] }, [{ x: -2, y: 3, c: '#' }]); expect(p).toEqual({ x: -2, y: 0, rows: ['#....', '.....', '..#.#', '..###'] }); expect(tileAt(p, 0, 1)).toBe('#'); p = planned(p, [{ x: -2, y: 3, c: '.' }]); expect(p).toEqual({ x: 0, y: 0, rows: ['#.#', '###'] });
});
test('a script plays a movement of a sprite, and says so when it has none of that name', async () => {
  const made = begun(KINDS.find((k) => k.id === '2d')!.start), player = made.nodes.find((n) => n.name === 'Player')!, nodes = made.nodes.map((n) => (n.id === player.id ? { ...n, ins: { ...n.ins, acts: 'c:s' } } : n)).concat(code('c', 'extends CharacterBody3D\nfunc _ready():\n\tprint(sprite_frames.size())\n\tplay("blink")\n\tprint(animation)\n\tawait get_tree().create_timer(0.3).timeout\n\tstop()\n\tplay("nap")\n')), p = await play({ id: 'whole', nodes, nums: [], drives: {} } as unknown as Layer, new Store(), made.nodes.find((n) => n.op === 'scene3d')!.id);
  const frame = () => { const l = p.nodes(); return Math.round(flatsOf(l, l.filter((n) => n.id === player.id), FLAT, 5, lensOf(l, l.find((n) => n.op === 'cam3d')!))[0].rows[9] * 8); }; p.go(0.2); expect(p.said).toEqual(['6', 'blink']); expect(frame()).toBe(1); p.go(0.4); await new Promise((ok) => setTimeout(ok)); p.go(0.1); expect(frame()).toBe(0); expect(p.bad.join()).toContain('no movement called nap');
});
test('nobody and nothing goes through what is solid in the games that come with the studio, however it is steered', async () => {
  test.setTimeout(240_000); const KEYS = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'Space', 'ShiftLeft', 'KeyF'], all = [...STARTS, ...KINDS.map((k) => k.start)], through: string[] = [], deep = new Map<string, number>(), middles = new Map<number, number[]>();
  for (const s of all) for (const seed of [1, 2]) {
    let z = seed * 7919; const dice = () => (z = (z * 16807) % 2147483647) / 2147483647, made = begun(s), p = await play({ id: 'whole', nodes: made.nodes, nums: made.nums ?? [], drives: made.drives } as unknown as Layer, new Store(), made.nodes.find((n) => n.op === 'scene3d')!.id), was = new Map<number, number[]>(); middles.clear();
    for (let i = 0; i < 60 * 20 && !p.did.some((d) => d.startsWith('end')); i++) {
      if (i % 20 === 0) for (const k of KEYS) { const on = dice(); if (on < 0.35) p.pad.press(k); else if (on < 0.8) p.pad.lift(k); } p.go(1 / 60); const run = (p.g as any).run, solver = run.s, st = solver.state;
      for (const x of run.recs) { if (x.gone || !['free', 'walker'].includes(x.kind)) continue; const o = x.b * WIDE; let mid = middles.get(x.b)!; if (!mid) { const v = shapeOf(run.nodes, mapOf(run.nodes).get(x.id)!)!.mesh.v, lo = [9, 9, 9], hi = [-9, -9, -9]; v.forEach((q: number, j: number) => { lo[j % 3] = Math.min(lo[j % 3], q); hi[j % 3] = Math.max(hi[j % 3], q); }); mid = lo.map((q, k) => ((q + hi[k]) / 2) * x.size[k]); const half = lo.map((q, k) => Math.abs(((hi[k] - q) / 2) * x.size[k])); /* Somebody who walks is where their feet are. */ if (x.kind === 'walker') mid[1] += half[1]; middles.set(x.b, (mid = [...mid, Math.min(...half)])); }
        const [qx, qy, qz, qw] = [3, 4, 5, 6].map((k) => st[o + k]), c = [qy * mid[2] - qz * mid[1] + qw * mid[0], qz * mid[0] - qx * mid[2] + qw * mid[1], qx * mid[1] - qy * mid[0] + qw * mid[2]], at = [mid[0] + 2 * (qy * c[2] - qz * c[1]) + st[o], mid[1] + 2 * (qz * c[0] - qx * c[2]) + st[o + 1], mid[2] + 2 * (qx * c[1] - qy * c[0]) + st[o + 2]], old = was.get(x.b); was.set(x.b, at); if (!old) continue; const way = at.map((q, k) => q - old[k]), far = Math.hypot(...way); if (far > 2 || far < 1e-4) continue;
        const hit = solver.ray(old, way, 0x7fff, x.b), r = hit && run.recs.find((y: any) => y.b === hit.body); if (r && ['still', 'led'].includes(r.kind)) through.push(`${s.name} ${x.id} through ${r.id} at ${i}`);
        /* Nor does it sink in by more than a few centimetres, for the one step in which something hits hard. */ const big = mid[3]; for (const d of [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [0, -1, 0]]) { const h = solver.ray(at, d.map((q) => q * big), 0x7fff, x.b), y = h && run.recs.find((e: any) => e.b === h.body); if (y && ['still', 'led'].includes(y.kind) && 1 - h.share > 0.45) { const k = `${s.name} ${x.id} in ${y.id}`; deep.set(k, Math.max(deep.get(k) ?? 0, +(1 - h.share).toFixed(2))); } } }
    }
  }
  expect(through).toEqual([]); expect([...deep]).toEqual([]);
});
test('a script is told what may come next, from what things really can do', () => {
  const things = new Map([['Player', 'CharacterBody3D'], ['Door', 'Area3D'], ['Big box', 'RigidBody3D']]), at = (code: string) => hintsAt(code, code.length, things).l, names = (code: string) => at(code).map((h) => h.name), f = (row: string) => `extends CharacterBody3D\nvar speed := 4.0\nvar home := Vector3(1, 2, 3)\n@onready var door: Area3D = $Door\nfunc go(body):\n\t${row}`;
  expect(names(f('velo'))[0]).toBe('velocity'); expect(names(f('spe'))[0]).toBe('speed'); expect(at(f('move_and_sl'))[0]).toMatchObject({ name: 'move_and_slide', put: 'move_and_slide()', back: 0 }); expect(names(f('velocity.'))).toEqual(expect.arrayContaining(['x', 'y', 'z', 'length', 'normalized'])); expect(names(f('velocity.'))).not.toContain('velocity');
  expect(names(f('home.nor'))[0]).toBe('normalized'); expect(names(f('door.body_'))).toEqual(expect.arrayContaining(['body_entered', 'body_exited'])); expect(at(f('$"Big box".apply'))[0].name).toContain('apply'); expect(names(f('$Pl'))).toEqual(['Player']); expect(at(f('$B'))[0].put).toBe('"Big box"'); expect(names(f('Input.is_action_pr'))[0]).toBe('is_action_pressed'); expect(names(f('if Input.is_action_pressed("ju'))).toEqual(['jump']); expect(names(f('Vector3.U'))[0]).toBe('UP');
  expect(names('extends Char')[0]).toBe('CharacterBody3D'); expect(names('extends Node3D\nfunc _pro')[0]).toBe('_process'); expect(at('extends Node3D\nfunc _pro')[0].put).toBe('_process(delta):\n\t'); for (const no of ['# velo', 'print("velo', 'var spe', '4']) expect(names(f(no)), no).toEqual([]);
  /* Nothing is promised that the language then does not know. */ for (const h of at(f('self.')).slice(0, 40)) expect(check([{ id: 'x', name: 'x', code: f(`var q = self.${h.put.replace('()', '')}`) }]).get('x')?.wrong, h.name).toBeUndefined();
});
