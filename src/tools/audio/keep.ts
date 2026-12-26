import { decodeAudioFile } from '../../utils/audioCore';
import { SOUND, openSound, packSound, sizeOfSound } from '../media/keepSound';
import { uid } from '../media/kit';
import type { Keys, Fns } from '../media/keys';
import type { Op } from '../media/merge';
import type { Pack } from '../media/vault';
import { freshOf } from './devices';
import { totalOf, type Project } from './mixer';
import type { Out } from './Output';
import type { Sound } from './studio';

/** What a sound is called in storage, and the file it was read from if there is one. */
const names = new WeakMap<AudioBuffer, string>(), from = new WeakMap<AudioBuffer, File>();
export const cameFrom = (b: AudioBuffer, f: File) => { from.set(b, f); };
/** The file a sound came from, if that is smaller than the sound itself. */
export const fileOf = (b: AudioBuffer) => { const f = from.get(b); return f && f.size < sizeOfSound(b) ? f : undefined; };
/** Every sound of the open project by its name, as undoing can bring any of them back. */
const known = new Map<string, AudioBuffer>(); export const forget = () => known.clear();
const nameOf = (b: AudioBuffer) => { let n = names.get(b); if (!n) names.set(b, (n = uid())); known.set(n, b); return n; };
export interface Body { v: 1; project: unknown; sounds: { id: string; name: string; buffer: string }[]; at: number; out?: Partial<Out>; /** Only while others are here. */ name?: string }

/** Copies a project with something else in place of each sound. */
const swapped = (p: Project, how: (b: AudioBuffer) => unknown): Project => ({ ...p, tracks: p.tracks.map((k) => swappedIn(k, how)) });
const swappedIn = (k: Project['tracks'][number], how: (b: AudioBuffer) => unknown) => ({ ...k, clips: k.clips.map((c) => ({ ...c, buffer: how(c.buffer) as AudioBuffer, ...(c.voice && { voice: { ...c.voice, buffer: how(c.voice.buffer) as AudioBuffer } }) })) });
const plain = new WeakMap<object, Project['tracks'][number]>(), read = async (n: string, f: File) => { const s = f.type === SOUND ? await openSound(f) : await decodeAudioFile(f); names.set(s, n); if (f.type !== SOUND) from.set(s, f); known.set(n, s); return s; };

/* ---------- together with others ---------- */
/** The project with names in place of sounds. Tracks nobody touched are the very same as last time. */
export function takeAudio(project: Project, sounds: Sound[], out: Out, name: string): { body: unknown; files: Pack['files'] } {
  const all = new Map<string, AudioBuffer>(), called = (b: AudioBuffer) => { const n = nameOf(b); all.set(n, b); return n; }; sounds.forEach((s) => called(s.buffer)); project.tracks.forEach((k) => k.clips.forEach((c) => { called(c.buffer); if (c.voice) called(c.voice.buffer); }));
  return { body: { v: 1, project: { ...project, tracks: project.tracks.map((k) => { let o = plain.get(k); if (!o) plain.set(k, (o = swappedIn(k, nameOf))); return o; }) }, sounds: sounds.map((s) => ({ ...s, buffer: nameOf(s.buffer) })), out, name }, files: [...all].map(([n, b]) => [n, () => fileOf(b) ?? packSound(b)]) };
}
export async function readyAudio(files: Map<string, File>) { await Promise.all([...files].map(([n, f]) => (known.has(n) ? undefined : read(n, f).catch((e) => console.warn(e))))); }
/** Puts the sounds back into what others changed. One that could not be read is silent here, and stays for the others. */
export function heardAgain(ops: Op[]): Op[] {
  const sound = (n: string) => { let b = known.get(n); if (!b) { b = new AudioBuffer({ length: 1, sampleRate: 44100 }); names.set(b, n); known.set(n, b); } return b; };
  const walk = (v: unknown, key?: string): unknown => { if (key === 'buffer' && typeof v === 'string') return sound(v); if (Array.isArray(v)) return v.map((x) => walk(x)); if (v && typeof v === 'object' && Object.getPrototypeOf(v) === Object.prototype) return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, walk(x, k)])); return v; };
  return ops.map((o) => ('v' in o ? { ...o, v: walk(o.v, o.p.at(-1)) } : o));
}

/** The same project under new names, so that it can lie next to another one. */
export function renewed(p: Project): Project {
  const ids = new Map(p.tracks.map((k) => [k.id, uid()])), named = <T,>(o: Record<string, T> | undefined) => o && Object.fromEntries(Object.entries(o).map(([k, v]) => [ids.get(k) ?? k, v]));
  return { ...p, master: { ...p.master, fx: freshOf(p.master.fx) }, tracks: p.tracks.map((k) => ({ ...k, id: ids.get(k.id)!, fx: freshOf(k.fx), sends: named(k.sends)!, ...(k.keys && { keys: named(k.keys) as Keys }), ...(k.fns && { fns: named(k.fns) as Fns }), clips: k.clips.map((c) => ({ ...c, id: uid(), fx: freshOf(c.fx) })) })) };
}

/** The tracks with their clips and waves, as a small picture. */
function shot(p: Project): string | undefined {
  const total = totalOf(p.tracks); if (!total) return undefined; const c = document.createElement('canvas'), W = (c.width = 400), H = (c.height = 250), g = c.getContext('2d')!, l = p.tracks.slice(0, 7), h = Math.min(52, (H - 28) / l.length), top = (H - h * l.length) / 2;
  l.forEach((k, i) => k.clips.forEach((x) => {
    const y = top + i * h, x0 = 14 + (x.start / total) * (W - 28), w = Math.max(3, ((x.to - x.from) / total) * (W - 28)), d = x.buffer.getChannelData(0), n = Math.max(1, Math.floor(w / 3)), step = ((x.to - x.from) * x.buffer.sampleRate) / n; g.fillStyle = k.hue; g.globalAlpha = 0.32; g.beginPath(); g.roundRect(x0, y + 2, w, h - 4, 5); g.fill(); g.globalAlpha = 1;
    for (let q = 0; q < n; q++) { let top = 0; const a = Math.floor(x.from * x.buffer.sampleRate + q * step), hop = Math.max(1, Math.floor(step / 60)); for (let s = a; s < a + step; s += hop) top = Math.max(top, Math.abs(d[s] ?? 0)); const t = Math.max(1.5, Math.min(1, top) * (h - 12)); g.fillRect(x0 + q * 3 + 1, y + h / 2 - t / 2, 2, t); }
  })); return c.toDataURL('image/webp', 0.8);
}
export function packAudio(project: Project, sounds: Sound[], at: number, out?: Out): Pack {
  const all = new Map<string, AudioBuffer>(), name = (b: AudioBuffer) => { const n = nameOf(b); all.set(n, b); return n; }, body: Body = { v: 1, project: swapped(project, name), sounds: sounds.map((s) => ({ ...s, buffer: name(s.buffer) })), at, out };
  // The file as it came is smaller than the sound in it, unless it is a film.
  return { body, files: [...all].map(([n, b]) => [n, () => { const f = from.get(b); return f && f.size < sizeOfSound(b) ? f : packSound(b); }]), length: totalOf(project.tracks), thumb: shot(project), note: `${project.tracks.length} ${project.tracks.length === 1 ? 'track' : 'tracks'}` };
}
export async function openAudio(b: Body, files: Map<string, File>): Promise<{ project: Project; sounds: Sound[]; lost: number }> {
  const all = new Map<string, AudioBuffer>(); let lost = 0;
  await Promise.all([...files].map(async ([n, f]) => { try { all.set(n, await read(n, f)); } catch (e) { console.warn(e); } }));
  const p = swapped(b.project as Project, (n) => all.get(n as unknown as string)), tracks = p.tracks.map((k) => ({ ...k, clips: k.clips.filter((c) => { if (!c.buffer) lost++; return !!c.buffer; }).map((c) => (c.voice && !c.voice.buffer ? { ...c, voice: undefined } : c)) }));
  return { project: { ...p, tracks }, sounds: b.sounds.flatMap((s) => { const buffer = all.get(s.buffer); return buffer ? [{ ...s, buffer }] : []; }), lost };
}
