import { all, change, keepNew, read, type Meta } from '../../media/vault';
import type { Body } from '../keep';
import { packVideo } from '../keep';
import { BLANK, exact, newClip, nodesOf, setOf, type Clip, type Layer } from '../model';
import type { ColourNode } from '../nodes';
import { blank } from '../Sketch';
import { Reels } from '../sound';
import { run } from '../mesh/commands';
import { shapeOf, worldOf } from '../mesh/nodes';
import { startNodes } from '../mesh/start';
import { FRESH, Work, calledOf, isEmpty } from '../mesh/work';
import { FEW, meshOf, rawOf, take, toFile } from './dense';
import { Thing, type Desk } from './desk';
import type { Plain } from './engine';
import { MATS } from './mats';

/** Takes sculpts into scenes of the 3D Studio, and things from there back. Both keep their projects in the same place, so nothing has to be saved as a file in between. */
const NONE = 0xffffffff, id = () => Math.random().toString(36).slice(2, 11), M34 = (m: ArrayLike<number>) => [m[0], m[1], m[2], m[4], m[5], m[6], m[8], m[9], m[10], m[12], m[13], m[14]], M44 = (m: ArrayLike<number>) => Float32Array.from([m[0], m[1], m[2], 0, m[3], m[4], m[5], 0, m[6], m[7], m[8], 0, m[9], m[10], m[11], 1]);
type Asset = Parameters<typeof packVideo>[1][number];
/** The form of a thing without its holes in the list of faces. */
const bare = (t: Thing) => { const f = t.form.f, o = new Uint32Array(f.length); let n = 0; for (let i = 0; i < f.length; i += 4) if (f[i] !== NONE) { o[n++] = f[i]; o[n++] = f[i + 1]; o[n++] = f[i + 2]; o[n++] = f[i + 3]; } return { f: o.slice(0, n), p: t.form.p.slice(0, t.form.many * 3) }; };
const dense = (t: Thing, p: { f: Uint32Array; p: Float32Array }): Asset => { const file = new File([toFile(p.f, p.p)], `${t.name}.mesh`); return { id: id(), kind: 'mesh', name: t.name, url: '', duration: 0, w: 0, h: 0, file, hidden: true } as Asset; };
/** Puts the form of a sculpt into the node of a mesh: as points and faces, or as a file beside the project if there are too many. */
const fill = (w: Work, node: string, t: Thing, files: Asset[]) => { const x = bare(t), many = x.f.length / 4 > FEW; if (!many) { w.setMesh(node, meshOf(x.f, x.p)); w.update(node, ({ asset: _, ...n }) => n as ColourNode); return; } const a = dense(t, x); files.push(a); w.update(node, ({ mesh: _, ...n }) => ({ ...n, asset: a.id, v: Object.fromEntries(Object.entries(n.v).filter(([k]) => !k.startsWith('s.mesh3d.'))) }) as ColourNode); };
/** A new scene with these things in it, a light and a camera. */
export async function toScene(d: Desk, name: string, picture: HTMLCanvasElement) {
  const l = d.things.filter((t) => t.seen), sheet = blank(1920, 1080, exact(setOf(BLANK).fps), 'Scene'), nodes = startNodes(), files: Asset[] = [sheet], base: Clip = { ...newClip(sheet), to: 250 / exact(setOf(BLANK).fps), scale: 1, nodes }, scene = nodes.find((n) => n.op === 'scene3d')!.id, w = new Work(base as unknown as Layer, scene, FRESH, 0), cube = w.nodes.find((n) => n.op === 'object3d'); if (cube) { w.choose([cube.id]); run(w, 'object.delete'); }
  for (const t of l) { run(w, 'mesh.primitive_cube_add', { name: t.name }); const at = w.ui.active, m = w.meshOf(at)!; fill(w, m.node.id, t, files); w.stay(at, M34(t.matrix)); run(w, 'material.new', { like: 'Plain', name: MATS.find((x) => x.id === (t.look.mat ?? d.look.mat))?.name ?? 'Clay' }); const mat = MATS.find((x) => x.id === (t.look.mat ?? d.look.mat)), stuff = w.nodes.at(-1); if (mat && stuff?.op === 'stuff3d') w.update(stuff.id, (n) => ({ ...n, v: { ...n.v, ...Object.fromEntries((['r', 'g', 'b'] as const).map((k, i) => [`s.stuff3d.col.${k}`, mat.base[i]])) } })); t.home = undefined; }
  const clip = w.layer as unknown as Clip, project = { ...BLANK, clips: [clip] }; return keepNew('video', name, packVideo(project, files, [], true, new Reels(), picture, 0), '3d-studio');
}
/** Every 3D scene that is kept in this browser. */
export const scenes = async (): Promise<Meta[]> => all('video');
interface Found { clip: string; scene: string; node: string; name: string; at: number[]; x: Plain }
/** All meshes of a project, as they are with everything that is done to them. */
export async function thingsOf(project: string): Promise<Found[]> {
  const got = await read(project); if (!got) throw new Error('This project is gone'); const b = got.body as Body; for (const a of b.assets) if (a.kind === 'mesh') { const f = got.files.get(a.id); if (f) await take(a.id, f); }
  return b.project.clips.flatMap((c) => { const l = nodesOf(c as unknown as Layer), scene = l.find((n) => n.op === 'scene3d'); if (!scene) return []; return l.filter((n) => n.op === 'object3d' && !n.off && !isEmpty(n)).flatMap((n): Found[] => {
    const g = shapeOf(l, n), raw = g?.dense && l.map((q) => (q.asset && q.id === n.ins?.geo?.split(':')[0] ? rawOf(q.asset) : undefined)).find(Boolean); let x: Plain; if (raw) x = { f: raw.f.slice(), p: raw.p.slice() }; else { const m = g?.mesh; if (!m?.f.length) return []; const f: number[] = [], gr: number[] = []; m.f.forEach((q, i) => { const s = (m.slot?.[i] ?? 0) + 1; if (q.length <= 4) { f.push(q[0], q[1], q[2], q[3] ?? NONE); gr.push(s); } else for (let k = 1; k + 1 < q.length; k++) { f.push(q[0], q[k], q[k + 1], NONE); gr.push(s); } }); x = { f: Uint32Array.from(f), p: Float32Array.from(m.v), g: Uint16Array.from(gr) }; }
    return [{ clip: c.id, scene: scene.id, node: n.id, name: calledOf(n), at: [...worldOf(l, n)], x }]; }); });
}
/** Brings things of a project in as clay. Each remembers where it came from. */
export const fromScene = (d: Desk, project: string, l: Found[]) => d.list(l.length > 1 ? 'Bring things in' : `Bring ${l[0].name}`, () => { for (const q of l) { const t = new Thing(id(), q.name, d.core.form(q.x)); t.matrix = M44(q.at); t.home = { project, clip: q.clip, node: q.node }; d.add(t); } });
/** Takes a node out, and all that only it needed. */
const loose = (w: Work, ref?: string) => { const at = ref?.split(':')[0], n = at && w.node(at); if (!n || w.nodes.some((x) => Object.values(x.ins ?? {}).some((r) => r.split(':')[0] === at) || x.from?.some((r) => r.split(':')[0] === at))) return; if (!/^(mesh3d|geo)/.test(n.op ?? '')) return; w.nodes = w.nodes.filter((x) => x !== n && x.id !== at); Object.values(n.ins ?? {}).forEach((r) => loose(w, r)); };
/** Puts sculpts back where they came from. They were brought in with everything that modifiers had done, so those come off there. */
export async function putBack(l: Thing[]): Promise<number> {
  let n = 0; for (const p of new Set(l.flatMap((t) => t.home?.project ?? []))) await change(p, (body) => {
    const b = body as Body, files: Asset[] = [], clips = b.project.clips.map((c) => {
      const own = l.filter((t) => t.home?.project === p && t.home.clip === c.id), scene = nodesOf(c as unknown as Layer).find((x) => x.op === 'scene3d'); if (!own.length || !scene) return c; const w = new Work(c as unknown as Layer, scene.id, FRESH, 0);
      for (const t of own) { const o = w.node(t.home!.node); if (!o) continue; const m = w.add('mesh3d', {}, { frame: o.frame ?? o.name }), old = o.ins?.geo; fill(w, m.id, t, files); w.wire(o.id, 'geo', `${m.id}:g`); loose(w, old); w.stay(o.id, M34(t.matrix)); n++; }
      return w.layer as unknown as Clip;
    });
    return { body: { ...b, project: { ...b.project, clips }, assets: [...b.assets, ...files.map(({ url: _u, file: _f, ...a }) => a as unknown as Body['assets'][number])] } satisfies Body, files: files.map((a) => [a.id, () => a.file!]) };
  }, '3d-studio'); return n;
}
