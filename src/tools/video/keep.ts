import { openSound, packSound } from '../media/keepSound';
import { moving } from '../media/open';
import type { Pack } from '../media/vault';
import { stripOf } from './assets';
import { endOf, sizeOf, type Asset, type Project } from './model';
import type { Deep } from '../media/raw';
import type { Out } from './Export';
import type { Reels } from './sound';
import type { Still } from './studio';

/** What of a library file is written down. The file lies next to it, and what can be made from it again is left out. */
type Kept = Omit<Asset, 'url' | 'strip' | 'deep' | 'moving' | 'file'> & { how?: 'made' | 'moving' };
export interface Body { v: 1; project: Project; shaped: boolean; assets: Kept[]; stills: Still[]; at: number; out?: Partial<Out> }

const packDeep = (d: Deep) => new Blob([new Uint32Array([d.w, d.h]), d.data as Uint16Array<ArrayBuffer>], { type: 'application/x-jpxo-deep' }), openDeep = async (f: Blob): Promise<Deep> => { const b = await f.arrayBuffer(), [w, h] = new Uint32Array(b, 0, 2); return { w, h, data: new Uint16Array(b, 8) }; };
const shot = (c: HTMLCanvasElement) => { try { const k = 400 / Math.max(c.width, c.height), s = document.createElement('canvas'); s.width = Math.max(1, Math.round(c.width * k)); s.height = Math.max(1, Math.round(c.height * k)); s.getContext('2d')!.drawImage(c, 0, 0, s.width, s.height); return s.toDataURL('image/webp', 0.75); } catch { return undefined; } };

export function packVideo(project: Project, assets: Asset[], stills: Still[], shaped: boolean, reels: Reels, picture: HTMLCanvasElement, at: number, out?: Out): Pack {
  const files: Pack['files'] = [], kept = assets.flatMap(({ url: _u, strip: _s, deep, moving: m, file, ...a }): Kept[] => {
    const made = file ? undefined : reels.get(a.id); if (!file && !made) return []; files.push([a.id, () => file ?? packSound(made!)]); if (deep) files.push([`${a.id}~deep`, () => packDeep(deep)]); return [{ ...a, how: made ? 'made' : m ? 'moving' : undefined }];
  });
  const total = endOf(project), { w, h } = sizeOf(project); return { body: { v: 1, project, shaped, assets: kept, stills, at, out } satisfies Body, files, length: total, thumb: total ? shot(picture) : kept.find((a) => a.thumb)?.thumb, note: `${w} × ${h}` };
}
/** Makes a library out of what was written down. The rows of small frames follow through `more`. */
export async function openVideo(b: Body, files: Map<string, File>, more: (id: string, patch: Partial<Asset>) => void): Promise<{ assets: Asset[]; made: [string, AudioBuffer][]; lost: string[]; start: () => void }> {
  const assets: Asset[] = [], made: [string, AudioBuffer][] = [], lost: string[] = [];
  for (const { how, ...a } of b.assets) {
    const file = files.get(a.id); if (!file) { lost.push(a.name); continue; } if (how === 'made') { made.push([a.id, await openSound(file)]); assets.push({ ...a, url: '' }); continue; }
    const deep = files.get(`${a.id}~deep`); assets.push({ ...a, file, url: URL.createObjectURL(file), ...(deep && { deep: await openDeep(deep) }), ...(how === 'moving' && { moving: await moving(file).catch(() => undefined) }) });
  }
  return { assets, made, lost, start: () => void (async () => { for (const a of assets) if (a.kind !== 'audio') await stripOf(a).then((strip) => more(a.id, { strip })).catch((e) => console.warn(e)); })() };
}
