import type { Doc } from '../../../studio/model';
import { printable } from '../../../studio/boards';
import { resumed, settled } from '../../../studio/clips';
import { poseDoc } from '../../../studio/time';
import { fresh, get, open, rebase, set } from '../../../studio/store';
import { assetBlob, readProject, revive, takeOld, tidy, usedAssets, type Body } from '../../../studio/io/files';
import { apply, type Op } from '../../media/merge';
import type { Side } from '../../media/together';
import { keepNew, type Design, type Meta, type Pack } from '../../media/vault';
import { easel } from '../../video/model';
import '../../video/design';
import { toast } from '../../../ui';
import type { Kind } from './kinds';

/* A design as a project: how it is stored, opened and shared with the other tabs that have it open. */

/** Each studio has projects of its own. */
export const designOf = (k: Kind) => (k.slot.replace(/-?canvas$/, '') || 'image') as Design;
const PIC = '~pic/', bodies = new WeakMap<Doc, Body>();
/** The design as it is stored. Where the playhead stands makes no difference to it. */
function bodyOf(d: Doc): Body {
  let b = bodies.get(d); if (!b) { b = { v: 1, designs: [{ id: d.id, doc: poseDoc(settled(d), 0), pictures: usedAssets(d).map((a) => ({ id: a.id, name: a.name, kind: a.kind })) }] }; bodies.set(d, b); } return b;
}
const filesOf = (d: Doc) => usedAssets(d).map((a): [string, () => Promise<Blob>] => [PIC + a.id, () => assetBlob(a.id, a)]);
function face(d: Doc): Pick<Pack, 'thumb' | 'note'> {
  const l = printable(d), p = l[0]; if (!p) return {}; const note = l.length > 1 ? `${l.length} pages` : `${Math.round(p.w)} × ${Math.round(p.h)}`;
  try { return { note, thumb: easel.draw!({ doc: d, page: p.id }, (p.time?.len ?? 0) / 2, 240, true)?.toDataURL('image/webp', 0.7) }; } catch (e) { console.warn('No picture of this design', e); return { note }; }
}
const packed = (doc: Doc): Pack => ({ body: bodyOf(doc), files: filesOf(doc), length: 0, ...face(doc) });
let last: Doc | undefined;
export const pack = (): Pack => packed((last = get().doc));
/** What was stored is still what is on the screen, so there is nothing to store. */
export const kept = () => { tidy(); if (get().doc === last) set({ saved: true }); };
export const calm = () => get().saved;

/** Gets a stored design ready. What it returns puts it on the screen at once. */
export async function load(p: { meta: Meta; body: unknown; files: Map<string, File> }, kind: Kind): Promise<() => void> {
  const d = (p.body as Body).designs?.[0]; if (!d?.doc?.pages?.length) throw new Error('This project cannot be read');
  for (const a of d.pictures) { const f = p.files.get(PIC + a.id); if (f) { await revive(a.id, a.name, a.kind, f); fresh.add(a.id); } }
  return () => { open({ ...d.doc, name: p.meta.name }, kind.id); d.pictures.forEach((a) => fresh.delete(a.id)); };
}

/** Whether a project file can be opened. If not, it says why. */
export const readable = async (f: File) => { try { await readProject(f); return true; } catch (e) { console.warn(e); toast(`${f.name}: ${e instanceof Error && e.message ? e.message : 'could not be opened'}`, 'bad', 6000); return false; } };

type Pic = Body['designs'][number]['pictures'][number];
/** The names of the pictures that come with a change. */
function told(v: unknown, to: Map<string, Pic>) { if (Array.isArray(v)) v.forEach((x) => told(x, to)); else if (v && typeof v === 'object') { const x = v as Partial<Pic> & { pictures?: unknown }; if (x.pictures) told(x.pictures, to); else if (x.id && (x.kind === 'image' || x.kind === 'pdf')) to.set(x.id, x as Pic); } }
const held = new Set<string>();
export const share: Pick<Side, 'take' | 'ready' | 'fits'> & { put: (ops: Op[]) => void } = {
  take: () => { const { doc } = get(); return { body: bodyOf(doc), files: filesOf(doc) }; },
  ready: async (ops, files) => {
    const names = new Map<string, Pic>(); ops.forEach((o) => told(o.v, names));
    for (const [key, f] of files) { if (!key.startsWith(PIC)) continue; const id = key.slice(PIC.length), n = names.get(id); await revive(id, n?.name ?? 'Picture', n?.kind ?? (f.type.startsWith('image/') ? 'image' : 'pdf'), f); fresh.add(id); held.add(id); }
  },
  fits: (_, now) => !!(now as Body).designs[0]?.doc.pages.some((p) => !p.loose),
  put: (ops) => { rebase((d) => { const n = apply(bodyOf(d), ops).designs[0]?.doc; return n?.pages.length ? poseDoc(resumed(n, d)) : d; }); set({ saved: false }); held.forEach((id) => fresh.delete(id)); held.clear(); },
};

/** Files from before there were projects become projects, so that nothing is lost. What was open then opens first. */
export async function bringOver(kind: Kind) {
  const go = () => takeOld([kind.slot, kind.old, kind.aside], (doc, slot) => keepNew(designOf(kind), doc.name, packed(doc), slot !== kind.aside));
  await (navigator.locks ? navigator.locks.request('jpxo-old-designs', go) : go());
}
