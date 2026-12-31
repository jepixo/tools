import { decodeAudioFile } from '../../utils/audioCore';
import { SOUND, openSound, packSound, sizeOfSound } from '../media/keepSound';
import { uid } from '../media/small';
import type { Keys, Fns } from '../media/keys';
import type { Op } from '../media/merge';
import type { Pack } from '../media/vault';
import { freshOf, type Device } from './devices';
import { isSilent, silent, totalOf, type Project } from './mixer';
import type { Zone } from './synth/instruments';
import type { Out } from './Output';
import type { Sound } from './studio';
import { beatOf } from './time';

/** What a sound is called in storage, and the file it was read from if there is one. */
const names = new WeakMap<AudioBuffer, string>(), from = new WeakMap<AudioBuffer, File>();
export const cameFrom = (b: AudioBuffer, f: File) => { from.set(b, f); };
/** The file a sound came from, if that is smaller than the sound itself. */
export const fileOf = (b: AudioBuffer) => { const f = from.get(b); return f && f.size < sizeOfSound(b) ? f : undefined; };
/** Every sound of the open project by its name, as undoing can bring any of them back. */
const known = new Map<string, AudioBuffer>(); export const forget = () => known.clear();
const nameOf = (b: AudioBuffer) => { if (isSilent(b)) return ''; let n = names.get(b); if (!n) names.set(b, (n = uid())); known.set(n, b); return n; };
export interface Body { v: 1; project: unknown; sounds: { id: string; name: string; buffer: string }[]; at: number; out?: Partial<Out>; /** Only while others are here. */ name?: string }

/** The recordings that instruments and node effects play. */
const zonesOf = (l: Device[] | undefined) => (l ?? []).flatMap((d) => d.own?.zones ?? []);
const plugged = (l: Device[], how: (b: AudioBuffer) => unknown): Device[] => (l.some((d) => d.own?.zones) ? l.map((d) => (d.own?.zones ? { ...d, own: { ...d.own, zones: d.own.zones.map((z) => ({ ...z, buffer: how(z.buffer) as AudioBuffer })) } } : d)) : l);
/** Every sound a project holds. */
export const soundsIn = (p: Project): AudioBuffer[] => [...p.tracks.flatMap((k) => [...k.clips.flatMap((c) => [...(c.notes ? [] : [c.buffer]), ...(c.voice ? [c.voice.buffer] : []), ...zonesOf(c.fx).map((z) => z.buffer)]), ...zonesOf(k.fx).map((z) => z.buffer), ...zonesOf(k.inst).map((z) => z.buffer), ...Object.values(k.cells ?? {}).flatMap((c) => (c.buffer ? [c.buffer] : []))]), ...zonesOf(p.master.fx).map((z) => z.buffer)];
/** Copies a project with something else in place of each sound. */
const swapped = (p: Project, how: (b: AudioBuffer) => unknown): Project => ({ ...p, master: { ...p.master, fx: plugged(p.master.fx, how) }, tracks: p.tracks.map((k) => swappedIn(k, how)) });
const swappedIn = (k: Project['tracks'][number], how: (b: AudioBuffer) => unknown) => ({ ...k, fx: plugged(k.fx, how), ...(k.inst && { inst: plugged(k.inst, how) }), ...(k.cells && { cells: Object.fromEntries(Object.entries(k.cells).map(([id, c]) => [id, c.buffer ? { ...c, buffer: how(c.buffer) as AudioBuffer } : c])) }), clips: k.clips.map((c) => ({ ...c, fx: plugged(c.fx, how), buffer: (c.notes ? (typeof c.buffer === 'string' ? silent() : '') : how(c.buffer)) as AudioBuffer, ...(c.voice && { voice: { ...c.voice, buffer: how(c.voice.buffer) as AudioBuffer } }) })) });
const plain = new WeakMap<object, Project['tracks'][number]>(), read = async (n: string, f: File) => { const s = f.type === SOUND ? await openSound(f) : await decodeAudioFile(f); names.set(s, n); if (f.type !== SOUND) from.set(s, f); known.set(n, s); return s; };

/* ---------- together with others ---------- */
/** The project with names in place of sounds. Tracks nobody touched are the very same as last time. */
export function takeAudio(project: Project, sounds: Sound[], out: Out, name: string): { body: unknown; files: Pack['files'] } {
  const all = new Map<string, AudioBuffer>(), called = (b: AudioBuffer) => { const n = nameOf(b); all.set(n, b); return n; }; sounds.forEach((s) => called(s.buffer)); soundsIn(project).forEach(called);
  return { body: { v: 1, project: { ...project, master: { ...project.master, fx: plugged(project.master.fx, nameOf) }, tracks: project.tracks.map((k) => { let o = plain.get(k); if (!o) plain.set(k, (o = swappedIn(k, nameOf))); return o; }) }, sounds: sounds.map((s) => ({ ...s, buffer: nameOf(s.buffer) })), out, name }, files: [...all].map(([n, b]) => [n, () => fileOf(b) ?? packSound(b)]) };
}
export async function readyAudio(files: Map<string, File>) { await Promise.all([...files].map(([n, f]) => (known.has(n) ? undefined : read(n, f).catch((e) => console.warn(e))))); }
/** Puts the sounds back into what others changed. One that could not be read is silent here, and stays for the others. */
export function heardAgain(ops: Op[]): Op[] {
  const sound = (n: string) => { if (!n) return silent(); let b = known.get(n); if (!b) { b = new AudioBuffer({ length: 1, sampleRate: 44100 }); names.set(b, n); known.set(n, b); } return b; };
  const walk = (v: unknown, key?: string): unknown => { if (key === 'buffer' && typeof v === 'string') return sound(v); if (Array.isArray(v)) return v.map((x) => walk(x)); if (v && typeof v === 'object' && Object.getPrototypeOf(v) === Object.prototype) return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, walk(x, k)])); return v; };
  return ops.map((o) => ('v' in o ? { ...o, v: walk(o.v, o.p.at(-1)) } : o));
}

/** The same project under new names, so that it can lie next to another one. */
export function renewed(p: Project): Project {
  const ids = new Map(p.tracks.map((k) => [k.id, uid()])), named = <T,>(o: Record<string, T> | undefined) => o && Object.fromEntries(Object.entries(o).map(([k, v]) => [ids.get(k) ?? k, v]));
  return { ...p, master: { ...p.master, fx: freshOf(p.master.fx) }, tracks: p.tracks.map((k) => ({ ...k, id: ids.get(k.id)!, fx: freshOf(k.fx), ...(k.inst && { inst: freshOf(k.inst) }), sends: named(k.sends)!, ...(k.keys && { keys: named(k.keys) as Keys }), ...(k.fns && { fns: named(k.fns) as Fns }), clips: k.clips.map((c) => ({ ...c, id: uid(), fx: freshOf(c.fx) })) })) };
}

/** The tracks with their clips and waves, as a small picture. */
function shot(p: Project): string | undefined {
  const total = totalOf(p.tracks); if (!total) return undefined; const c = document.createElement('canvas'), W = (c.width = 400), H = (c.height = 250), g = c.getContext('2d')!, l = p.tracks.slice(0, 7), h = Math.min(52, (H - 28) / l.length), top = (H - h * l.length) / 2;
  l.forEach((k, i) => k.clips.forEach((x) => {
    const y = top + i * h, x0 = 14 + (x.start / total) * (W - 28), w = Math.max(3, ((x.to - x.from) / total) * (W - 28)); if (x.notes) { g.fillStyle = k.hue; g.globalAlpha = 0.32; g.beginPath(); g.roundRect(x0, y + 2, w, h - 4, 5); g.fill(); g.globalAlpha = 1; const lo = Math.min(...x.notes.map((n) => n.p)), hi = Math.max(...x.notes.map((n) => n.p)), beat = beatOf(p), span = (x.span ?? 0) * beat || Infinity; for (let r = Math.floor(x.from / span) || 0, n = 0; (r * span || 0) < x.to && n < 64; r++, n++) { for (const o of x.notes) { const t = (r * span || 0) + o.t * beat - x.from; if (t >= 0 && t < x.to - x.from) g.fillRect(x0 + (t / total) * (W - 28), y + 5 + (hi > lo ? (hi - o.p) / (hi - lo) : 0.5) * (h - 13), Math.max(2, ((o.d * beat) / total) * (W - 28) - 1), 3); } if (span === Infinity) break; } return; } const d = x.buffer.getChannelData(0), n = Math.max(1, Math.floor(w / 3)), step = ((x.to - x.from) * x.buffer.sampleRate) / n; g.fillStyle = k.hue; g.globalAlpha = 0.32; g.beginPath(); g.roundRect(x0, y + 2, w, h - 4, 5); g.fill(); g.globalAlpha = 1;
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
  const p = swapped(b.project as Project, (n) => all.get(n as unknown as string)), whole = (l: Device[]) => (l.some((d) => d.own?.zones?.some((z: Zone) => !z.buffer)) ? l.map((d) => (d.own?.zones ? { ...d, own: { ...d.own, zones: d.own.zones.filter((z) => { if (!z.buffer) lost++; return !!z.buffer; }) } } : d)) : l), tracks = p.tracks.map((k) => ({ ...k, fx: whole(k.fx), ...(k.inst && { inst: whole(k.inst) }), clips: k.clips.filter((c) => { if (!c.buffer) lost++; return !!c.buffer; }).map((c) => (c.voice && !c.voice.buffer ? { ...c, voice: undefined } : c)) }));
  return { project: { ...p, tracks }, sounds: b.sounds.flatMap((s) => { const buffer = all.get(s.buffer); return buffer ? [{ ...s, buffer }] : []; }), lost };
}
