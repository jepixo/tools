import React, { useEffect } from 'react';
import { setOf, exact } from '../model';
import { nodeValue } from '../nodes';
import { useStudio } from '../studio';
import { COMMANDS, run, usual, type Args } from './commands';
import { countOf } from './mesh';
import { chainOf, mapOf } from './nodes';
import { inSize, inward, outward, outSize, solid, tell, useDesk3, type Desk3 } from './solid';
import { openModels, saveModel } from './Models';
import { pictureOf3 } from './ViewPanel';
import { calledOf, everythingIn, isEmpty } from './work';
import type { V3 } from './mesh';

/** The studio for programs and agents: everything that people can do here, as functions of the page. Numbers are as people see them, with the axes of the layout that is chosen. What goes wrong is told in words, and a batch either happens as a whole or not at all. */
export interface Answer { ok: boolean; /** What went wrong, or what the command had to say. */ said?: string; at?: number }
const bare = (r?: string) => r?.split(':')[0] ?? '';
/** Directions and places of a command, turned from what people count in to what is kept, or back. */
export const turned = (id: string, args: Args, way: 'in' | 'out'): Args => { const c = COMMANDS.find((x) => x.id === id), { axes } = solid(); if (!c) return args; /* A slider with three numbers is a place, a turn or a size. */ if (id === 'object.set' && Array.isArray(args.to) && args.to.length === 3 && /^(pos|turn|stands at|location|rotation|by)$/i.test(String(args.socket))) return { ...args, to: (way === 'in' ? inward : outward)(axes, args.to as unknown as V3) as never }; if (id === 'object.set' && Array.isArray(args.to) && args.to.length === 3 && /^(size|scale)$/i.test(String(args.socket))) return { ...args, to: (way === 'in' ? inSize : outSize)(axes, args.to as unknown as V3) as never }; return Object.fromEntries(Object.entries(args).map(([k, v]) => { const p = c.args.find((x) => x.id === k); if (p?.t !== 'v' || !Array.isArray(v)) return [k, v]; if (p.space === 'size') { if (way === 'out') return [k, outSize(axes, v as V3)]; const o: V3 = [1, 1, 1]; axes.forEach((a, i) => { o[a.i] = (v as V3)[i]; }); return [k, o]; } return [k, way === 'in' ? inward(axes, v as V3) : outward(axes, v as V3)]; })); };
export const apiOf = (desk: Desk3) => {
  const seen = (v: ArrayLike<number>): V3 => outward(solid().axes, [v[0], v[1], v[2]]).map((x) => +x.toFixed(4)) as V3;
  const batch = (list: [id: string, args?: Args][]): Answer => { const w = desk.work(); if (!w) return { ok: false, said: 'There is no 3D scene' }; let said = ''; for (const [i, [id, args]] of list.entries()) { const why = run(w, id, turned(id, args ?? {}, 'in')); if (why) return { ok: false, said: why, at: i }; if (w.said) { said = w.said; w.said = ''; } } desk.keep(w, `api${Date.now()}`); return said ? { ok: true, said } : { ok: true }; };
  return {
    version: 1,
    /** Every command: what it is called, what it does, and its settings with what they are when nothing is said. */
    commands: (find = '') => COMMANDS.filter((c) => `${c.id} ${c.name} ${c.group} ${c.about}`.toLowerCase().includes(find.toLowerCase())).map((c) => ({ id: c.id, name: c.name, group: c.group, about: c.about, modes: c.modes, args: Object.fromEntries(c.args.map((p) => [p.id, { name: p.name, type: p.t, ...(p.names && { names: p.names }), ...(p.min !== undefined && { min: p.min }), ...(p.max !== undefined && { max: p.max }), usual: turned(c.id, usual(c), 'out')[p.id] }])) })),
    run: (id: string, args?: Args) => batch([[id, args]]), batch,
    /** All things in the scene, as they are at this moment. */
    scene: () => { const h = desk.home; if (!h) return undefined; const l = desk.nodes(), w = desk.work()!, all = mapOf(l), sc = all.get(h.scene)!, { ui } = solid(); return { frame: Math.round(desk.s.engine.clock.t * exact(setOf(desk.s.project).fps)) + 1, up: solid().axes[2].i === 1 ? 'Z' : 'Y', mode: ui.mode, active: ui.active && calledOf(all.get(ui.active) ?? sc), chosen: ui.sel.flatMap((i) => (all.has(i) ? [calledOf(all.get(i)!)] : [])), camera: all.has(bare(sc.ins?.eye)) ? calledOf(all.get(bare(sc.ins?.eye))!) : undefined, things: everythingIn(l, h.scene).map((n) => { const m = w.world(n.id), g = (k: string): V3 => ['x', 'y', 'z'].map((q) => nodeValue(n, `s.${n.op}.${k}.${q}`)) as V3, mesh = n.op === 'object3d' && !isEmpty(n) ? w.shape(n.id) : undefined; return { name: calledOf(n), type: n.op === 'firelamp' ? 'Light' : n.op === 'cam3d' ? 'Camera' : n.op === 'rig3d' ? 'Armature' : mesh ? 'Mesh' : 'Empty', at: seen([m[9], m[10], m[11]]), ...(n.op !== 'firelamp' && { turn: seen(g('turn')) }), ...(n.ins?.up && { parent: calledOf(all.get(bare(n.ins.up))!) }), ...(n.off && { hidden: true }), ...(mesh && { vertices: countOf(mesh), faces: mesh.f.length, modifiers: chainOf(l, n).mods.map((x) => x.op), materials: ['stuff', 'stuff2', 'stuff3', 'stuff4'].flatMap((k) => { const s = all.get(bare(n.ins?.[k])); return s ? [s.name ?? 'Material'] : []; }) }), ...(n.bones && { bones: n.bones.map((b) => b.name) }) }; }) }; },
    /** Runs a script in Python or Blood, and gives back what it printed. It is one step to undo, and does nothing if it goes wrong. */
    script: async (tongue: 'python' | 'blood', code: string) => { const t = tongue === 'python' ? 'py' : 'blood', m = await import('../script/ScriptPanel'), ok = await m.runScript(desk, 'agent', t, code); return { ok, printed: m.printed('agent') }; },
    /** Opens models (.glb, .gltf, .obj, .stl) and puts them into the scene. */
    open: async (files: File[]): Promise<Answer> => { try { return { ok: true, said: await openModels(desk, files) }; } catch (e) { return { ok: false, said: (e as Error).message }; } },
    /** The scene, or only what is chosen, as files. */
    save: (kind: 'glb' | 'obj' | 'stl' = 'glb', o: { name?: string; only?: boolean; moves?: boolean } = {}) => saveModel(desk, kind, o.name ?? 'scene', o.only, o.moves),
    /** The points and faces of a mesh, with its modifiers unless `raw`. */
    mesh: (name: string, raw = false) => { const w = desk.work(), n = w?.things.find((x) => calledOf(x) === name || x.id === name); if (!w || !n) return undefined; const m = raw ? w.meshOf(n.id)?.mesh ?? w.shape(n.id) : w.shape(n.id); return { points: Array.from({ length: countOf(m) }, (_, i) => outward(solid().axes, [m.v[i * 3], m.v[i * 3 + 1], m.v[i * 3 + 2]])), faces: m.f.map((f) => f.slice()) }; },
    /** Goes to a frame, counted from 1. */
    frame: (n: number) => { const { s } = desk; s.engine.pause(); s.engine.seek(Math.max(0, (n - 1) / exact(setOf(s.project).fps))); }, 
    /** A picture of the 3D view as it stands, as the address of a PNG. */
    look: (o: { view?: string; shading?: 'wire' | 'solid' | 'material' | 'rendered' } = {}) => pictureOf3(o),
    get chosen() { return solid().ui.sel; }, set chosen(l: string[]) { tell({ ui: { ...solid().ui, sel: l, active: l.at(-1) ?? '', mode: 'object' } }); },
  };
};
export type Studio3 = ReturnType<typeof apiOf>;
declare global { interface Window { studio3d?: Studio3 } }
export const Agent: React.FC = () => { const desk = useDesk3(), s = useStudio(); void s; useEffect(() => { const api = apiOf(desk); window.studio3d = api; return () => { if (window.studio3d === api) delete window.studio3d; }; }, [desk]); return null; };
