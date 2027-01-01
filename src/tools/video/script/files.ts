import { inside, selOf } from '../model';
import { named, type ColourNode } from '../nodes';
import { calledOf, everythingIn, Work } from '../mesh/work';
import { chainOf } from '../mesh/nodes';
import { solid, type Desk3 } from '../mesh/solid';
import { scriptOf } from './node';
import { FIRST as PLAY } from '../game/nodes';

/** Scripts lie in the project, with the scene. The code of a modifier lies with the modifier, and is opened in the same place. */
export type Tongue = 'py' | 'blood' | /** GDScript, for games. */ 'gd';
export interface Script { id: string; name: string; tongue: Tongue; code: string; /** The modifier or the game script it belongs to. */ node?: string }
const KEY = 'script:';
export const FIRST: Record<Tongue, string> = {
  gd: PLAY,
  blood: `// A stair that winds up. Press Run, change a slider, and press it again.
param steps: i32 = 24 in 3..120
param rise: f64 = 0.16 in 0.05..0.5
param turn: f64 = 15 in 0..60

fn main() {
  for i in 0..steps {
    let a = radians(f64(i) * turn)
    mesh.primitive_cube_add(
      name: "Step \${i + 1}", across: 1,
      at: vec3(cos(a) * 2, sin(a) * 2, f64(i) * rise),
      turn: vec3(0, 0, degrees(a)), size: vec3(1.6, 0.5, 0.12))
  }
  print("Made \${steps} steps")
}
`,
  py: `# Balls in a ring, each a little higher than the last.
import math, studio

for i in range(12):
    a = i / 12 * math.tau
    ball = studio.mesh.primitive_uv_sphere_add(
        name=f"Ball {i + 1}", across=0.6,
        at=(3 * math.cos(a), 3 * math.sin(a), 0.3 + i * 0.1))
    studio.object.shade(how="Smooth")

print("There are", len(studio.things), "things now")
`,
};
const sceneOf = (desk: Desk3) => desk.nodes().find((n) => n.id === desk.home?.scene);
export const scriptsIn = (desk: Desk3): Script[] => {
  const s = sceneOf(desk); if (!s) return []; const own = Object.entries(s.say ?? {}).filter(([k]) => k.startsWith(KEY)).map(([k, code]): Script => ({ id: k, name: k.slice(KEY.length), tongue: k.endsWith('.py') ? 'py' : 'blood', code })), l = desk.nodes();
  return [...l.filter((n) => n.op === 'script3d' && n.kind === 'shade').map((n): Script => ({ id: n.id, node: n.id, name: `${n.name ?? 'Script'}.gd`, tongue: 'gd', code: n.say?.code ?? PLAY })), ...own, ...everythingIn(l, s.id).filter((n) => n.op === 'object3d').flatMap((n) => chainOf(l, n).mods.filter((m) => m.op === 'geocode').map((m): Script => ({ id: m.id, node: m.id, name: `${calledOf(n)}: ${m.name ?? 'Script'}`, tongue: 'blood', code: m.say?.code ?? '' })))];
};
const say = (w: Work, id: string, f: (s: Record<string, string>) => void) => w.update(id, (n: ColourNode) => { const next = { ...n.say }; f(next); return { ...n, say: next }; });
const put = (desk: Desk3, f: (w: Work) => void, tag?: string) => { const w = desk.work(); if (!w) return; f(w); desk.keep(w, tag); };
export const write = (desk: Desk3, x: Script, code: string) => put(desk, (w) => say(w, x.node ?? desk.home!.scene, (s) => { s[x.node ? 'code' : x.id] = code; }), `code${x.id}`);
const free = (desk: Desk3, name: string) => { const used = new Set(scriptsIn(desk).map((s) => s.name)), [, a, b] = /^(.*)(\.\w+)$/.exec(name)!; for (let i = 1, n = name; ; n = `${a} ${++i}${b}`) if (!used.has(n)) return n; };
export const create = (desk: Desk3, tongue: Tongue, code = FIRST[tongue], name = `Script.${tongue}`): string => { if (tongue === 'gd') { let made = ''; put(desk, (w) => { const n = w.add('script3d', {}, { name: w.free(name.replace(/\.gd$/, '')), say: { code } }), x = w.active?.op === 'object3d' ? w.active : undefined; if (x && !x.ins?.acts) w.wire(x.id, 'acts', `${n.id}:s`); made = n.id; }); return made; } const id = KEY + free(desk, name); put(desk, (w) => say(w, desk.home!.scene, (s) => { s[id] = code; })); return id; };
export const rename = (desk: Desk3, x: Script, to: string): string => { if (x.node) { put(desk, (w) => w.update(x.node!, { name: to.replace(/\.gd$/i, '') })); return x.id; } const id = KEY + free(desk, `${to.replace(/\.(py|blood)$/i, '')}.${x.tongue}`); put(desk, (w) => say(w, desk.home!.scene, (s) => { s[id] = s[x.id]; delete s[x.id]; })); return id; };
export const remove = (desk: Desk3, x: Script) => put(desk, (w) => x.node ? w.drop([x.node]) : say(w, desk.home!.scene, (s) => { delete s[x.id]; }));
/** Puts a script on the active thing as a modifier. Its time runs along with the scene. */
export const putOn = (desk: Desk3, code: string): string => { const w = desk.work()!, a = w.active; if (a?.op !== 'object3d') return 'Choose a mesh first.'; if (!desk.run('object.modifier_add', { type: 'Script' }, true)) return 'A script cannot go on this.'; put(desk, (v) => { const n = v.active!, m = chainOf(v.nodes, n).mods.at(-1)!, s = scriptOf(code); say(v, m.id, (q) => { q.code = code; }); v.put(m.id, { 's.geocode.up': zUp() ? 1 : 0, ...Object.fromEntries(s.sliders.map((p, i) => [`s.geocode.${'abcd'[i]}`, Number(p.def)])) }); const p = inside(desk.s.project, selOf(desk.home!.layer)), from = p ? p.of(p.from) : 0, end = p ? p.of(p.to) : 10; v.layer = { ...v.layer, keys: { ...v.layer.keys, [named(m.id, 's.geocode.time')]: [{ t: from, v: 0, how: 'line' }, { t: end, v: end - from, how: 'line' }] } }; }); return ''; };
const zUp = () => solid().axes[2].i === 1;
