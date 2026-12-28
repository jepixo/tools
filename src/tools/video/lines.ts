import type { Reels } from './sound';
import { uid } from '../media/small';
import { renamedVideo } from './book';
import { BLANK, endOf, inside, lengthOf, newClip, oversOf, placeOf, placesOf, sizeOf, split, wholeOf, type Asset, type AudioItem, type Clip, type Layer, type Project, type Selection, type TextItem } from './model';

/* Timelines inside a timeline. They all lie side by side in the project, and a clip shows one like it shows a film. */
/** A timeline of its own. Its project never holds timelines itself. */
export interface Line { id: string; name: string; project: Project }

const inGraph = (x: Layer) => [...(x.nodes ?? []), ...(x.comp ?? [])].flatMap((n) => (n.asset ? [n.asset] : []));
/** Every file and timeline something uses. */
export const usedIn = (p: Project) => new Set([...p.clips.flatMap((c) => [c.asset, ...inGraph(c)]), ...p.texts.flatMap(inGraph), ...inGraph(wholeOf(p)), ...p.audios.flatMap((a) => (a.voice ? [a.asset, a.voice.asset] : [a.asset]))]);
/** Whether a timeline is `other`, or has it somewhere inside. */
export function holds(lines: Line[], id: string, other: string, seen = new Set<string>()): boolean {
  if (id === other) return true; if (seen.has(id)) return false; seen.add(id); const l = lines.find((x) => x.id === id); return !!l && [...usedIn(l.project)].some((k) => holds(lines, k, other, seen));
}
/** Whether a timeline is on the main one or on any other. */
export const lineUsed = (root: Project, id: string) => usedIn(root).has(id) || !!root.lines?.some((l) => l.id !== id && usedIn(l.project).has(id));

export type Look = Pick<Asset, 'thumb' | 'strip' | 'peaks'>;
const known = new WeakMap<Line, { look?: Look; asset: Asset }>();
/** A timeline as the library knows it. The same one as before while nothing in it changes. */
export function assetOfLine(l: Line, look?: Look): Asset {
  const had = known.get(l); if (had && had.look === look) return had.asset;
  const asset: Asset = { id: l.id, kind: 'video', name: l.name, url: '', duration: endOf(l.project), ...sizeOf(l.project), ...look, line: l.project }; known.set(l, { look, asset }); return asset;
}
/** All timelines that can be shown while `open` is worked on: not itself, nor one it is in. */
export const lineAssets = (root: Project, open = '', looks?: Map<string, Look>) => (root.lines ?? []).filter((l) => !open || !holds(root.lines!, l.id, open)).map((l) => assetOfLine(l, looks?.get(l.id)));

/** Small pictures of a timeline for the library and its strips, drawn by an engine of their own. Null if it was stopped. */
export async function pictured(l: Line, assets: Map<string, Asset>, reels: Reels, go: () => boolean): Promise<Look | null> {
  const total = endOf(l.project); if (!total) return {}; const [{ Engine }, { deskOf }] = await Promise.all([import('./engine'), import('./sound')]), e = new Engine(reels), { w, h } = sizeOf(l.project), tall = 60, wide = Math.max(1, Math.round((tall * w) / h)), count = Math.min(12, Math.max(2, Math.ceil(total / 2))), c = document.createElement('canvas'), one = document.createElement('canvas');
  c.width = wide * count; c.height = tall; one.width = Math.round(w > h ? 240 : (240 * w) / h); one.height = Math.round(w > h ? (240 * h) / w : 240);
  try {
    e.load(l.project, assets, deskOf(l.project, reels, assets)); const g = c.getContext('2d')!;
    for (let i = 0; i < count; i++) { const p = await e.shown_(((i + 0.5) / count) * total); if (!go()) return null; g.drawImage(p, i * wide, 0, wide, tall); if (!i) one.getContext('2d')!.drawImage(p, 0, 0, one.width, one.height); }
    return { thumb: one.toDataURL('image/webp', 0.7), strip: { image: c, count, w: wide, h: tall } };
  } finally { e.dispose(); }
}

/** A strip that reached the end of its timeline goes on doing so, and none is longer than there is something to see. */
const fitted = (p: Project, id: string, was: number, now: number): Project => {
  if (!now || Math.abs(was - now) < 1e-6 || !p.clips.some((c) => c.asset === id) && !p.audios.some((a) => a.asset === id)) return p;
  const fit = <T extends { asset: string; from: number; to: number }>(c: T): T => { if (c.asset !== id) return c; const to = c.to >= was - 0.001 ? now : Math.min(c.to, now), from = Math.max(0, Math.min(c.from, to - 0.1)); return to === c.to && from === c.from ? c : { ...c, from, to }; };
  return { ...p, clips: p.clips.map(fit), audios: p.audios.map(fit) };
};
/** Changes what is in a timeline, and the length of its strips along with it. */
export function writeLine(root: Project, id: string, fn: (p: Project) => Project): Project {
  const l = root.lines?.find((x) => x.id === id); if (!l) return root; const { lines: _, ...made } = fn(l.project); if (Object.keys(made).length === Object.keys(l.project).length && Object.entries(made).every(([k, v]) => l.project[k as keyof Project] === v)) return root;
  let out: Project = { ...root, lines: root.lines!.map((x) => (x === l ? { ...x, project: made } : x)) };
  const grow = (which: string, was: number, now: number, deep = 0) => {
    if (deep > 16 || Math.abs(was - now) < 1e-6) return; out = fitted(out, which, was, now);
    for (const x of out.lines!) { if (x.id === which) continue; const next = fitted(x.project, which, was, now); if (next === x.project) continue; const a = endOf(x.project), b = endOf(next); out = { ...out, lines: out.lines!.map((y) => (y.id === x.id ? { ...y, project: next } : y)) }; grow(x.id, a, b, deep + 1); }
  };
  grow(id, endOf(l.project), endOf(made)); return out;
}
/** Applies a change to the main timeline, or to the one that is open. */
export const writeIn = (root: Project, open: string, fn: (p: Project) => Project) => (open && root.lines?.some((l) => l.id === open) ? writeLine(root, open, fn) : fn(root));

export const freshName = (root: Project, word = 'Timeline') => { const had = new Set(root.lines?.map((l) => l.name)); for (let i = 1; ; i++) if (!had.has(`${word} ${i}`)) return `${word} ${i}`; };
/** An empty timeline of the same shape. */
export const emptyLike = (p: Project): Project => ({ ...BLANK, aspect: p.aspect, ...(p.set && { set: p.set }) });
export const withLine = (root: Project, l: Line): Project => ({ ...root, lines: [...(root.lines ?? []), l] });
export const lineNamed = (root: Project, id: string, name: string): Project => ({ ...root, lines: root.lines?.map((l) => (l.id === id ? { ...l, name } : l)) });
/** A second timeline with the same things in it, right behind the first. */
export const copiedLine = (root: Project, id: string, to: string): Project => ({ ...root, lines: root.lines?.flatMap((l) => (l.id === id ? [l, { ...l, id: to, name: `${l.name} copy` }] : [l])) });
/** The timeline with this id; '' is the main one. */
export const projectOf = (root: Project, id: string) => (id ? root.lines?.find((l) => l.id === id)?.project : root);
/** Whether the main timeline itself is the same in both, whatever happened to the others. */
export const sameTop = (a: Project, b: Project) => ([...new Set([...Object.keys(a), ...Object.keys(b)])] as (keyof Project)[]).every((k) => k === 'lines' || a[k] === b[k]);
export const withoutLine = (root: Project, id: string): Project => { const lines = root.lines?.filter((l) => l.id !== id); const { lines: _, ...rest } = root; return lines?.length ? { ...rest, lines } : rest; };

/** Cuts everything at a time. */
const cutAt = (p: Project, t: number): Project => {
  let out = p; for (const sel of [...placesOf(p.clips), ...oversOf(p.clips)].filter((x) => t > x.start && t < x.end).map((x) => ({ kind: 'clip' as const, id: x.clip.id })).concat(p.texts.filter((x) => t > x.start && t < x.start + x.duration).map((x) => ({ kind: 'text' as never, id: x.id })), p.audios.filter((a) => t > a.start && t < a.start + a.to - a.from).map((a) => ({ kind: 'audio' as never, id: a.id })))) out = split(out, sel, t)?.project ?? out; return out;
};
const strip = (l: Line, how: Partial<Clip>): Clip => ({ ...newClip(assetOfLine(l)), ...how });
/** Puts one clip or text into a timeline of its own. In its place stands a strip that shows it. */
export function foldItem(p: Project, sel: NonNullable<Selection>, id: string, name: string): { project: Project; line: Line; clip: string } | null {
  if (sel.kind === 'text') { const x = p.texts.find((t) => t.id === sel.id); if (!x) return null; const line = { id, name, project: { ...emptyLike(p), texts: [{ ...x, start: 0 }], ...(p.tracks && { tracks: p.tracks }) } }, c = strip(line, { over: x.start }); return { project: { ...p, texts: p.texts.filter((t) => t !== x), clips: [...p.clips, c] }, line, clip: c.id }; }
  const c = sel.kind === 'clip' ? p.clips.find((y) => y.id === sel.id) : undefined; if (!c) return null;
  const line: Line = { id, name, project: { ...emptyLike(p), quiet: p.quiet, clips: [{ ...c, over: undefined, enter: undefined, mix: undefined }], ...(p.tracks && { tracks: p.tracks }) } }, s = strip(line, { over: c.over, enter: c.enter, mix: c.mix }), own = p.audios.filter((a) => a.of === c.id), at = placeOf(p.clips, c.id)!.start;
  if (own.length) line.project.audios = own.map((a) => ({ ...a, start: Math.max(0, a.start - at) })); return { project: { ...p, clips: p.clips.map((y) => (y === c ? s : y)), audios: p.audios.filter((a) => !own.includes(a)) }, line, clip: s.id };
}
/** Puts everything between two times, or simply everything, into a timeline of its own. */
export function foldPart(p: Project, range: { a: number; b: number } | null, id: string, name: string): { project: Project; line: Line; clip: string } | null {
  const end = endOf(p), a = Math.max(0, range?.a ?? 0), b = Math.min(end, range?.b ?? end); if (b - a < 0.1) return null; const all = !range || (a < 0.001 && b > end - 0.001), q = all ? p : cutAt(cutAt(p, a), b);
  const mid = (s: number, e: number) => (s + e) / 2 > a && (s + e) / 2 < b, main = placesOf(q.clips), mine = main.filter((x) => mid(x.start, x.end)), over = oversOf(q.clips).filter((x) => mid(x.start, x.end)), texts = q.texts.filter((x) => mid(x.start, x.start + x.duration)), audios = q.audios.filter((x) => mid(x.start, x.start + x.to - x.from)); if (!mine.length && !over.length && !texts.length && !audios.length) return null;
  const gone = new Set([...mine, ...over].map((x) => x.clip.id)), base = mine[0]?.start ?? a, off = Math.min(a, base), { lines: _, ...rest } = q;
  const inner: Project = { ...(all ? rest : { ...emptyLike(p), back: p.back, quiet: p.quiet, sound: p.sound, ...(p.tracks && { tracks: p.tracks }) }), clips: [...mine.map((x, i) => (i ? x.clip : { ...x.clip, enter: undefined })), ...over.map((x) => ({ ...x.clip, over: Math.max(0, x.start - off) }))], texts: texts.map((x) => ({ ...x, start: Math.max(0, x.start - off) })), audios: audios.map((x) => ({ ...x, start: Math.max(0, x.start - off) })) };
  const line = { id, name, project: inner }, s = strip(line, mine.length ? { enter: mine[0].clip.enter } : { over: off }), i = mine.length ? q.clips.indexOf(mine[0].clip) : q.clips.length, left = q.clips.filter((c) => !gone.has(c.id)), k = q.clips.slice(0, i).filter((c) => !gone.has(c.id)).length;
  if (mine.length && endOf(inner) > mine.at(-1)!.end - base + 0.001) s.to = mine.at(-1)!.end - base; // What hangs over would push the clips after it.
  if (mine.length && k === left.filter((c) => c.over === undefined).length) s.to = endOf(inner);
  return { project: { ...(all ? { ...q, whole: undefined, sound: undefined } : q), clips: [...left.slice(0, k), s, ...left.slice(k)], texts: q.texts.filter((x) => !texts.includes(x)), audios: q.audios.filter((x) => !audios.includes(x)) }, line, clip: s.id };
}
/** Why a strip cannot be laid open into what is in it, or nothing if it can. */
export function stuck(p: Project, id: string, line: Line): string {
  const at = placeOf(p.clips, id); if (!at) return 'It is not on this timeline'; const c = at.clip; if (Math.abs(c.speed - 1) > 1e-6) return 'Set its speed to 1× first';
  if (c.nodes || c.comp || line.project.whole) return 'Take off its nodes first'; if (c.keys || c.fns || c.rotation || c.scale !== 1 || c.x || c.y || c.flipX || c.flipY || c.opacity !== 1) return 'Reset its size, place and opacity first'; if (line.project.sound) return 'It has a mixer of its own';
  const main = placesOf(cropped(line.project, c).clips).at(-1)?.end ?? 0; return c.over === undefined && Math.abs(main - lengthOf(c)) > 0.01 && placesOf(p.clips).at(-1)?.clip !== c ? 'The clips after it would move' : '';
}
/** Only what a strip shows of its timeline, from its first moment on. */
function cropped(l: Project, c: Clip): Project {
  const q = cutAt(cutAt(l, c.from), c.to), mid = (s: number, e: number) => (s + e) / 2 > c.from && (s + e) / 2 < c.to, over = oversOf(q.clips).filter((x) => mid(x.start, x.end)), main = placesOf(q.clips).filter((x) => mid(x.start, x.end));
  return { ...q, clips: [...main.map((x) => x.clip), ...over.map((x) => ({ ...x.clip, over: Math.max(0, x.start - c.from) }))], texts: q.texts.filter((x) => mid(x.start, x.start + x.duration)).map((x) => ({ ...x, start: Math.max(0, x.start - c.from) })), audios: q.audios.filter((x) => mid(x.start, x.start + x.to - x.from)).map((x) => ({ ...x, start: Math.max(0, x.start - c.from) })) };
}
/** Lays a strip open: what is in its timeline stands in its place. */
export function unfold(p: Project, id: string, line: Line): Project {
  const at = placeOf(p.clips, id); if (!at || stuck(p, id, line)) return p; const c = at.clip, ids = new Map<string, string>(), re = (k: string) => { let n = ids.get(k); if (!n) ids.set(k, (n = uid())); return n; }, q = cropped(line.project, c), on = c.over === undefined;
  const main = placesOf(q.clips).map((x, i): Clip => ({ ...x.clip, id: re(x.clip.id), ...(on ? !i && { enter: c.enter } : { over: at.start + x.start, enter: undefined, mix: x.clip.mix ?? c.mix }) })), over = oversOf(q.clips).map((x): Clip => ({ ...x.clip, id: re(x.clip.id), over: at.start + x.start })), i = p.clips.indexOf(c), quiet = c.muted || line.project.quiet;
  const hush = (x: Clip): Clip => (quiet && !x.muted ? { ...x, muted: true } : c.volume === 1 ? x : { ...x, volume: x.volume * c.volume });
  const new_ = q.tracks?.filter((t) => !p.tracks?.some((x) => x.id === t.id)) ?? []; return { ...p, ...(new_.length && { tracks: [...(p.tracks ?? []), ...new_] }), clips: [...p.clips.slice(0, i), ...[...main, ...over].map(hush), ...p.clips.slice(i + 1)], texts: [...p.texts, ...q.texts.map((x): TextItem => ({ ...x, id: re(x.id), start: x.start + at.start }))], audios: [...p.audios, ...q.audios.map((x): AudioItem => ({ ...x, id: uid(), of: x.of && ids.get(x.of), track: undefined, start: x.start + at.start, muted: x.muted || c.muted, volume: x.volume * c.volume }))] };
}
/** Where a strip's timeline stands when the strip is at `t`. */
export const timeIn = (p: Project, clip: string, t: number) => inside(p, { kind: 'clip', id: clip })?.of(t) ?? 0;
/** Names in formulas are followed in every timeline. */
export function renamedLines(made: Project, was: Project): Project {
  const out = renamedVideo(made, was); if (out.lines === was.lines || !out.lines || !was.lines) return out;
  const lines = out.lines.map((l) => { const o = was.lines!.find((x) => x.id === l.id); if (!o || o === l) return l; const project = renamedVideo(l.project, o.project); return project === l.project ? l : { ...l, project }; }); return lines.every((l, i) => l === out.lines![i]) ? out : { ...out, lines };
}
