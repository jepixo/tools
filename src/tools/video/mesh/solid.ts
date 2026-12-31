import { useMemo, useRef, useSyncExternalStore } from 'react';
import { toast } from '../../../ui';
import { inside, layerOf, nodesOf, setOf, still, selOf, type Layer } from '../model';
import type { ColourNode } from '../nodes';
import { exact } from '../model';
import { useStudio, type Studio } from '../studio';
import { HOME, type Cam, type Sight } from './cam';
import { commandOf, run, type Args } from './commands';
import { add, cross, len, unit, wayOf, type V3 } from './mesh';
import { mapOf, poseNow } from './nodes';
import { points } from './bones';
import { facesOf } from './edit';
import type { Overlay, Shading } from './view';
import { OVERLAY } from './view';
import { FRESH, Work, isThing, type Ui } from './work';
import { drop, falls } from '../physics/falls';

/** What all panels of the 3D studio share: what is chosen, the tool in hand and how things are shown. The scene itself is in the project, as nodes of a layer. */
export type Tool = 'select' | 'cursor' | 'move' | 'turn' | 'size' | 'all' | 'extrude' | 'inset' | 'bevel' | 'loopcut' | 'knife' | 'measure';
export interface Last { id: string; args: Args; /** How everything was before, to do it again with other settings. */ before: { layer: Layer; ui: Ui }; after: Layer }
export interface Solid {
  ui: Ui; tool: Tool; shading: Shading; xray: boolean; over: Overlay; snap: { on: boolean; to: 'Increment' | 'Grid' | 'Vertex' | 'Face' }; pivot: 'Median' | '3D Cursor' | 'Individual' | 'Active'; space: 'Global' | 'Local' | 'Normal' | 'View'; fall: { on: boolean; kind: string; size: number; linked: boolean }; /** Every change makes a key. */ auto: boolean; way: string; last?: Last; /** A change that is being tried out, before it is part of the project. */ draft?: { layer: Layer; ui: Ui }; /** How each viewport looks at the scene. */ cams: Record<string, Cam>; /** What the axes are called here. */ axes: Axis[]; /** The viewport used last. */ front: string; /** The tab of the properties. */ tab: string; /** What the outliner shows of things: which are unfolded. */ open: Record<string, boolean>;
}
/* ---------- which way is up ---------- */
/** In some programs Z points up and in others Y does. Inside it is always Y, and this says what the axes are called and which way they count. */
export interface Axis { name: string; /** Which of the inner axes it is. */ i: 0 | 1 | 2; /** -1 when it counts the other way. */ s: 1 | -1 }
export const Z_UP: Axis[] = [{ name: 'X', i: 0, s: 1 }, { name: 'Y', i: 2, s: -1 }, { name: 'Z', i: 1, s: 1 }], Y_UP: Axis[] = [{ name: 'X', i: 0, s: 1 }, { name: 'Y', i: 1, s: 1 }, { name: 'Z', i: 2, s: 1 }];
export const HUES: [number, number, number, number][] = [[0.878, 0.192, 0.192, 1], [0.247, 0.773, 0.341, 1], [0.247, 0.784, 1, 1]];
/** Colours of the inner axes. */
export const huesOf = (a: Axis[]) => { const o = [...HUES] as [typeof HUES[0], typeof HUES[0], typeof HUES[0]]; a.forEach((x, k) => { o[x.i] = HUES[k]; }); return o; };
/** From the numbers people see to the inner ones, and back. */
export const inward = (a: Axis[], v: V3): V3 => { const o: V3 = [0, 0, 0]; a.forEach((x, k) => { o[x.i] = v[k] * x.s; }); return o; }, outward = (a: Axis[], v: V3): V3 => a.map((x) => v[x.i] * x.s) as V3;
/** The same for sizes, which have no sign. */
export const inSize = (a: Axis[], v: V3): V3 => { const o: V3 = [1, 1, 1]; a.forEach((x, k) => { o[x.i] = v[k]; }); return o; }, outSize = (a: Axis[], v: V3): V3 => a.map((x) => v[x.i]) as V3;

const KEEP = 'jpxo_3d', kept = (() => { try { return JSON.parse(localStorage.getItem(KEEP) ?? '{}') as Partial<Solid>; } catch { return {}; } })();
let now: Solid = { ui: FRESH, tool: 'select', shading: 'solid', xray: false, over: { ...OVERLAY, ...kept.over }, snap: { on: false, to: 'Increment', ...kept.snap }, pivot: 'Median', space: 'Global', fall: { on: false, kind: 'Smooth', size: 1, linked: false }, auto: false, way: kept.way ?? 'blender', axes: ['blender', 'max'].includes(kept.way ?? 'blender') ? Z_UP : Y_UP, cams: {}, front: '', tab: 'object', open: {} };
const subs = new Set<() => void>(); let timer: ReturnType<typeof setTimeout> | undefined;
export const solid = () => now;
export const tell = (p: Partial<Solid>) => { now = { ...now, ...p }; subs.forEach((f) => f()); if (p.over || p.snap || p.way) { clearTimeout(timer); timer = setTimeout(() => { try { localStorage.setItem(KEEP, JSON.stringify({ over: now.over, snap: now.snap, way: now.way.includes('.') ? kept.way : now.way })); } catch { /* private window */ } }, 400); } };
export const onSolid = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };
export const useSolid = <T,>(pick: (d: Solid) => T): T => useSyncExternalStore(onSolid, () => pick(now));
export const camOf = (id: string): Cam => now.cams[id] ?? HOME;
export const setCam = (id: string, c: Partial<Cam>) => tell({ cams: { ...now.cams, [id]: { ...camOf(id), ...c } }, front: id });
export const setUi = (p: Partial<Ui>) => tell({ ui: { ...now.ui, ...p } });

/** The scene that is worked on: the one of the chosen layer, or else the first there is. */
export interface Home { layer: Layer; scene: string }
export const homeOf = (s: Studio): Home | undefined => {
  const has = (x?: Layer): Home | undefined => { const l = x && nodesOf(x), at = l?.find((n) => n.id === s.colour.node && n.op === 'scene3d') ?? l?.find((n) => n.op === 'scene3d' && !n.off) ?? l?.find((n) => n.op === 'scene3d'); return x && at ? { layer: x, scene: at.id } : undefined; };
  const chosen = s.sel && s.sel.kind !== 'cut' && s.sel.kind !== 'audio' ? has(layerOf(s.project, s.sel.id)) : undefined; if (chosen) return chosen; for (const x of [...s.project.clips, ...s.project.texts]) { const h = has(x); if (h) return h; } return undefined;
};
/** Everything a panel needs to show the scene and to change it. */
export interface Desk3 { s: Studio; home?: Home; /** The moment in the layer's own time. */ at: () => number; /** The nodes as they are right now, with a change that is being tried out. */ nodes: () => ColourNode[]; work: () => Work | undefined; keep: (w: Work, tag?: string) => void; /** Runs a command and puts what it did into the project. */ run: (id: string, args?: Args, quiet?: boolean) => boolean; /** Changes the last command afterwards. */ again: (args: Args) => void }
const moments = new WeakMap<Layer, { t: number; n: number; l: ColourNode[] }>();
export const nodesAt = (x: Layer, t: number): ColourNode[] => { const had = moments.get(x); if (had?.t === t && had.n === drop.round) return had.l; const l = nodesOf(x.keys || x.fns || x.drives || falls(x) ? still(x, t) : x); moments.set(x, { t, n: drop.round, l }); return l; };
export function useDesk3(): Desk3 {
  const s = useStudio(), home = homeOf(s), live = useRef({ s, home }); live.current = { s, home };
  return useMemo(() => {
    const at = () => { const { s: q, home: h } = live.current; return h ? inside(q.project, selOf(h.layer))?.of(q.engine.clock.t) ?? 0 : 0; };
    const work = () => { const { s: q, home: h } = live.current; return h && new Work(h.layer, h.scene, tidy(now.ui, h.layer), at(), exact(setOf(q.project).fps), now.auto); };
    const keep = (w: Work, tag?: string) => { const { s: q } = live.current; if (w.layer.nodes !== (live.current.home?.layer as { nodes?: ColourNode[] })?.nodes || w.layer.keys !== live.current.home?.layer.keys) q.onNodes(w.layer.id, () => w.nodes, tag, 'nodes', (x) => ({ ...x, keys: w.layer.keys, fns: w.layer.fns, drives: (w.layer as { drives?: Record<string, string> }).drives })); if (live.current.home) live.current.home = { ...live.current.home, layer: w.layer }; tell({ ui: w.ui, draft: undefined }); if (w.ui.active && w.ui.active !== q.colour.node) q.setColour({ node: w.ui.active }); };
    const doIt = (id: string, args: Args = {}, quiet = false) => { const w = work(); if (!w) { if (!quiet) toast('There is no 3D scene yet'); return false; } const before = { layer: w.layer, ui: w.ui }, was = { ...before, ui: { ...w.ui, on: new Set(w.ui.on), sel: w.ui.sel.slice(), bones: w.ui.bones.slice() } }, why = run(w, id, args); if (why) { if (!quiet) toast(why); return false; } const c = commandOf(id)!; keep(w); if (c.args.length && c.group !== 'Mode') tell({ last: { id, args, before: was, after: w.layer } }); return true; };
    return { get s() { return live.current.s; }, get home() { return live.current.home; }, at, nodes: () => (now.draft && now.draft.layer.id === live.current.home?.layer.id ? nodesAt(now.draft.layer, at()) : live.current.home ? nodesAt(live.current.home.layer, at()) : []), work, keep, run: doIt,
      again: (args) => { const l = now.last, { s: q, home: h } = live.current; if (!l || !h || nodesOf(l.after) !== nodesOf(h.layer)) return; const w = new Work(l.before.layer, h.scene, l.before.ui, at(), exact(setOf(q.project).fps), now.auto), why = run(w, l.id, args); if (why) { toast(why); return; } keep(w, `again${l.id}`); tell({ last: { ...l, args, after: w.layer } }); } };
  }, []);
}
/** What was chosen, without what is no longer there. An undo can take anything away. */
export const tidy = (u: Ui, x: Layer): Ui => { const m = mapOf(nodesOf(x)), sel = u.sel.filter((id) => isThing(m.get(id))), active = sel.includes(u.active) ? u.active : sel.at(-1) ?? '', lost = active !== u.active; return lost || sel.length !== u.sel.length ? { ...u, sel, active, ...(lost && { mode: 'object' as const }) } : u; };


/** Three ways to go by, as X, Y and Z are called: those of the scene, of the chosen thing, of its faces or of the screen. */
export const axesNow = (desk: Desk3, sight: Sight, space: Solid['space'], base?: { layer: Layer; ui: Ui }): [V3, V3, V3] => {
  if (space === 'View') return [sight.x, sight.y, sight.z]; const inner = (m: V3[]): [V3, V3, V3] => now.axes.map((x) => m[x.i].map((q) => q * x.s) as V3) as [V3, V3, V3], plain: V3[] = [[1, 0, 0], [0, 1, 0], [0, 0, 1]], h = desk.home; if (space === 'Global' || !h) return inner(plain);
  const b = base ?? now.draft ?? { layer: h.layer, ui: now.ui }, w = new Work(b.layer, h.scene, b.ui, desk.at()), m = w.world(b.ui.active), own = [0, 3, 6].map((k) => unit([m[k], m[k + 1], m[k + 2]])); if (space === 'Local') { if (w.live(b.ui.active)?.op === 'rig3d' && b.ui.mode === 'pose' && b.ui.bone) { const n = w.live(b.ui.active)!, p = poseNow(w.now, n).get(b.ui.bone); if (p) return [0, 3, 6].map((k) => unit(points(m, [p[k], p[k + 1], p[k + 2]]))) as [V3, V3, V3]; } return inner(own); }
  const x = b.ui.mode === 'edit' ? w.meshOf() : undefined, f = x && facesOf(x.mesh, w.pick); let n: V3 = [0, 0, 0]; if (x && f?.size) for (const i of f) n = add(n, wayOf(x.mesh.v, x.mesh.f[i])); if (len(n) < 1e-9) return inner(own); n = unit(points(m, n)); const a = unit(cross(Math.abs(n[1]) > 0.99 ? [0, 0, -1] : [0, 1, 0], n)); return [a, cross(n, a), n];
};
