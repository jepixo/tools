import type { Project as Desk } from '../audio/mixer';
import type { Body as Sounds } from '../audio/keep';
import type { Body as Film } from '../video/keep';
import type { Doc } from '../../studio/model';
import { labelOf, type Studio } from './pack';
import { unpack } from './vault';

/* One ending and one format for the projects of every studio. Designs were zips before, and those still open. */
export const PROJECTS = /\.jpx(o|video|audio)$/i;

export async function kindOfJpxo(file: Blob): Promise<Studio | null> {
  const head = new Uint8Array(await file.slice(0, 2).arrayBuffer()); return head[0] === 0x50 && head[1] === 0x4b ? 'image' : ((await labelOf(file))?.kind ?? null);
}

/** The designs inside a video project, still as designs, and the pictures and films' stills that are not one. The pictures of a design are ready to be drawn. */
export async function designsIn(file: Blob): Promise<{ docs: Doc[]; pictures: File[] }> {
  const { meta, body, files } = await unpack(file); if (meta.kind !== 'video' && meta.kind !== 'live') return { docs: [], pictures: [] };
  const b = body as Film, docs: Doc[] = []; if (b.designs?.length) { const { revive, open } = await import('../video/design'); for (const { doc, pictures } of b.designs) { for (const p of pictures) { const f = files.get(`~pic/${p.id}`); if (f) await revive(p, f).catch((e) => console.warn(e)); } docs.push(await open(doc)); } }
  return { docs, pictures: b.assets.flatMap((a) => { const f = a.kind === 'image' && !a.design && !a.hidden ? files.get(a.id) : undefined; return f ? [f] : []; }) };
}

export interface Heard { name: string; desk: Desk; /** Sounds that lie in the library, on a track or not. */ sounds: { name: string; buffer: AudioBuffer }[]; lost: number }
/** All that can be heard in a project, as tracks that keep their clips, plugins and moving knobs. Its names are new, so it can be laid next to other tracks. */
export async function heardIn(file: Blob): Promise<Heard> {
  const { meta, body, files } = await unpack(file), { renewed } = await import('../audio/keep'); if (meta.kind === 'audio') { const { openAudio } = await import('../audio/keep'), got = await openAudio(body as Sounds, files); return { name: meta.name, desk: renewed(got.project), sounds: got.sounds, lost: got.lost }; }
  const [{ openVideo }, { Reels, deskOf }, { cameFrom }, { lineAssets }] = await Promise.all([import('../video/keep'), import('../video/sound'), import('../audio/keep'), import('../video/lines')]), b = body as Film, { designs: _, ...rest } = b, reels = new Reels();
  const got = await openVideo({ ...rest, assets: b.assets.filter((a) => a.kind !== 'image') }, files, () => undefined), byId = new Map([...got.assets, ...lineAssets(b.project)].map((a) => [a.id, a]));
  try {
    reels.reset(got.made); await reels.want(b.project, byId, true); const parts = await reels.parts(b.project, 0, Infinity, 3600), sounds: Heard['sounds'] = [];
    for (const a of got.assets) { const buffer = a.kind === 'audio' && !a.hidden && reels.get(a.id); if (!buffer) continue; if (a.file) cameFrom(buffer, a.file); sounds.push({ name: a.name, buffer }); }
    const desk = deskOf(b.project, reels, byId, parts); for (const t of desk.tracks) t.clips = t.clips.map(({ zero, ...c }) => (zero === undefined ? c : { ...c, from: Math.max(0, c.from - zero), to: Math.min(c.to - zero, c.buffer.duration) })); const { unbounced } = await import('../audio/mixer'); return { name: meta.name, desk: renewed(unbounced({ ...desk, tracks: desk.tracks.filter((t) => t.clips.length || t.bus || t.fx.length) })), sounds, lost: got.lost.length };
  } finally { got.assets.forEach((a) => a.url && URL.revokeObjectURL(a.url)); }
}
/** Tracks put behind the ones that are there. The first ones bring their master along. */
export const laid = (d: Desk, more: Desk): Desk => { const bare = !d.tracks.some((t) => t.clips.length || t.fx.length); return { ...d, tracks: [...d.tracks, ...more.tracks], master: bare && !d.master.fx.length ? more.master : d.master, ...(bare && more.set && { set: { ...d.set, ...more.set } }), ...(bare && more.scenes && { scenes: more.scenes }) }; };
