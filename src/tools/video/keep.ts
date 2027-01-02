import { openSound, packSound } from '../media/keepSound';
import { moving } from '../media/open';
import type { Pack } from '../media/vault';
import { stripOf } from './assets';
import { easel, endOf, sizeOf, type Asset, type Project } from './model';
import type { Doc } from '../../studio/model';
import { poseDoc } from '../../studio/time';
import type { Deep } from '../media/raw';
import type { Out } from './Export';
import type { Reels } from './sound';
import type { Still } from './studio';

/** What of a library file is written down. The file lies next to it, and what can be made from it again is left out. */
export type Kept = Omit<Asset, 'url' | 'strip' | 'deep' | 'moving' | 'file' | 'design'> & { how?: 'made' | 'moving'; /** The page of a design, which is written down on its own as several pages can share one. */ design?: { doc: string; page: string } };
export interface Drawn { id: string; doc: Doc; pictures: { id: string; name: string; kind: string }[] }
export interface Body { v: 1; project: Project; shaped: boolean; assets: Kept[]; designs?: Drawn[]; stills: Still[]; at: number; out?: Partial<Out>; /** Only while others are here. */ name?: string }

const packDeep = (d: Deep) => new Blob([new Uint32Array([d.w, d.h]), d.data as Uint16Array<ArrayBuffer>], { type: 'application/x-jpxo-deep' }), openDeep = async (f: Blob): Promise<Deep> => { const b = await f.arrayBuffer(), [w, h] = new Uint32Array(b, 0, 2); return { w, h, data: new Uint16Array(b, 8) }; };
const shot = (c: HTMLCanvasElement) => { try { const k = 400 / Math.max(c.width, c.height), s = document.createElement('canvas'); s.width = Math.max(1, Math.round(c.width * k)); s.height = Math.max(1, Math.round(c.height * k)); s.getContext('2d')!.drawImage(c, 0, 0, s.width, s.height); return s.toDataURL('image/webp', 0.75); } catch { return undefined; } };

/** Things of the library whose file could not be had here. They stay in the project for everybody else. */
export const missing = new WeakMap<Asset, Kept>();
/** A design as it is at its beginning, so that it reads the same wherever the playhead was. */
const calm = new WeakMap<Doc, Doc>(), calmed = (d: Doc) => { let o = calm.get(d); if (!o) { calm.set(d, (o = poseDoc(d, 0))); calm.set(o, o); } return o; };
export const drawnIn = (assets: Asset[]): Drawn[] => [...new Map(assets.flatMap((a) => (a.design ? [[a.design.doc.id, a.design.doc]] : []))).values()].map((doc) => ({ id: doc.id, doc: calmed(doc), pictures: easel.pictures!(doc).map(({ get: _, ...p }) => p) }));
/** What is written down of the library, and the files that go with it. */
export function keptOf(assets: Asset[], reels: Reels): { assets: Kept[]; designs: Drawn[]; files: Pack['files'] } {
  const files: Pack['files'] = [], docs = [...new Map(assets.flatMap((a) => (a.design ? [[a.design.doc.id, a.design.doc]] : []))).values()], designs = docs.map((doc) => ({ id: doc.id, doc: calmed(doc), pictures: easel.pictures!(doc).map(({ get, ...p }) => { if (!files.some((f) => f[0] === `~pic/${p.id}`)) files.push([`~pic/${p.id}`, get]); return p; }) })), kept = assets.flatMap((all): Kept[] => { const gone = missing.get(all); if (gone) return [gone]; const { url: _u, strip: _s, deep, moving: m, file, design, line: _l, ...a } = all;
    if (a.live) return [a]; if (design) return [{ ...a, design: { doc: design.doc.id, page: design.page } }];
    const made = file ? undefined : reels.get(a.id); if (!file && !made) return []; files.push([a.id, () => file ?? packSound(made!)]); if (deep) files.push([`${a.id}~deep`, () => packDeep(deep)]); return [{ ...a, how: made ? 'made' : m ? 'moving' : undefined }];
  });
  return { assets: kept, designs, files };
}
export function packVideo(project: Project, assets: Asset[], stills: Still[], shaped: boolean, reels: Reels, picture: HTMLCanvasElement, at: number, out?: Out): Pack {
  const { assets: kept, designs, files } = keptOf(assets, reels), total = endOf(project), { w, h } = sizeOf(project); return { body: { v: 1, project, shaped, assets: kept, ...(designs.length && { designs }), stills, at, out } satisfies Body, files, length: total, thumb: total ? shot(picture) : kept.find((a) => a.thumb)?.thumb, note: `${w} × ${h}` };
}
/** Makes a library out of what was written down. The rows of small frames follow through `more`. */
export async function openVideo(b: Body, files: Map<string, File>, more: (id: string, patch: Partial<Asset>) => void): Promise<{ assets: Asset[]; made: [string, AudioBuffer][]; lost: string[]; start: () => void }> {
  const assets: Asset[] = [], made: [string, AudioBuffer][] = [], lost: string[] = [], docs = new Map<string, Doc>();
  if (b.designs?.length) { const { revive, open } = await import('./design'); for (const { doc, pictures } of b.designs) { for (const p of pictures) { const f = files.get(`~pic/${p.id}`); if (f) await revive(p, f).catch((e) => console.warn(e)); else lost.push(p.name); } docs.set(doc.id, await open(doc)); } }
  for (const { how, design, ...a } of b.assets) {
    if (design) { const doc = docs.get(design.doc); if (doc) assets.push({ ...a, url: '', design: { doc, page: design.page } }); else lost.push(a.name); continue; }
    if (a.live) { assets.push({ ...a, url: '' }); continue; }
    const file = files.get(a.id); if (!file) { lost.push(a.name); continue; } if (how === 'made') { made.push([a.id, await openSound(file)]); assets.push({ ...a, url: '' }); continue; }
    if (a.kind === 'mesh') await (await import('./sculpt/dense')).take(a.id, file).catch(() => lost.push(a.name));
    const deep = files.get(`${a.id}~deep`); assets.push({ ...a, file, url: URL.createObjectURL(file), ...(deep && { deep: await openDeep(deep) }), ...(how === 'moving' && { moving: await moving(file).catch(() => undefined) }) });
  }
  return { assets, made, lost, start: () => void (async () => { for (const a of assets) if (a.kind !== 'audio') await stripOf(a).then((strip) => more(a.id, { strip })).catch((e) => console.warn(e)); })() };
}
