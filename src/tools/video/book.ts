import { graphProps, tablesIn, thingsOf } from '../../studio/book';
import { fnsOf, plugProps, readPlug, shelf, soundThings } from '../audio/book';
import { run } from '../media/keys';
import { follow } from '../media/names';
import type { Prop, Sheet, Thing, V } from '../media/links';
import { AUDIO_DIALS, CLIP_DIALS, GRADE_DIALS, TEXT_DIALS, assetOf, dialOf, inside, valueOf, wholeOf, type Asset, type AudioItem, type Clip, type Item, type Project, type TextItem } from './model';
import { nodeValue } from './nodes';
import { counted } from './numbers';
import { said } from './words';

/** Everything a formula can find in a video: its clips, texts and sounds, the mixer, and all that is in its designs. */
const dials = (x: Item) => ('text' in x ? TEXT_DIALS : 'grade' in x ? [...CLIP_DIALS, ...GRADE_DIALS] : 'asset' in x ? AUDIO_DIALS : []);
function numberOf(x: Item, id: string, t: number): number | undefined {
  const l = x as Clip, plain = (k: string) => { const d = dialOf(x, k); return d && run(l.keys?.[k], l.fns?.[k], valueOf(x, k), t, d); };
  const wire = l.drives?.[id], from = id.startsWith('o:') ? id.slice(2) : wire; if (from) { const v = counted(l.nums ?? [], l.drives ?? {}, t, (n, k) => plain(`n:${n.id}:${k}`) ?? nodeValue(n, k))(from); if (v !== undefined) return v; if (!wire) return undefined; }
  const v = plain(id); return v === undefined ? undefined : v * (dialOf(x, id).scale ?? 1);
}
const NAMES: Record<string, string> = { start: 'Start', end: 'End', len: 'Length', playing: 'Is playing' };
function thingOf(p: Project, x: Item, kind: 'clip' | 'text' | 'audio' | 'whole', name: string, of: () => number): Thing {
  const fx = (x as Clip | AudioItem).sfx, its = () => inside(p, { kind, id: x.id })!;
  return { id: x.id, name, kind, main: kind === 'text' ? 'text' : undefined, fns: () => fnsOf(x, fx),
    props: (): Prop[] => [...(kind === 'text' ? [{ id: 'text', name: 'Text' }, { id: 'color', name: 'Colour' }] : []), ...dials(x).map((d) => ({ id: d.id, name: d.name, unit: d.unit, dial: true })), ...(kind === 'audio' ? [] : graphProps(x as Clip)), ...plugProps(fx), ...Object.entries(NAMES).map(([id, n]) => ({ id, name: n }))],
    read: (id): V | undefined => { const i = its(); if (!i) return undefined; if (id === 'text' && kind === 'text') return said((x as TextItem).text); if (id === 'color' && kind === 'text') return (x as TextItem).color; if (id === 'start') return i.from; if (id === 'end') return i.to; if (id === 'len') return i.to - i.from; if (id === 'playing') return of() >= i.from && of() < i.to; if (id.startsWith('fx:')) return readPlug(fx, id, i.of(of())); return numberOf(x, id, i.of(of())); } };
}
type Files = Map<string, Asset>;
const designs = (p: Project, files: Files) => { const l: { id: string; at: number; doc: NonNullable<Asset['design']>['doc']; clip: Clip }[] = []; for (const c of p.clips) { const d = files.get(c.asset)?.design; if (d) l.push({ id: c.id, at: 0, doc: d.doc, clip: c }); } return l; };
const calls = (files: Files, x: Clip | AudioItem) => x.name || files.get(assetOf(x as Clip) ?? '')?.name || 'Clip';
/** What a text in a video is called: the start of what it says. */
export const titleOf = (x: TextItem) => x.text.replace(/\s+/g, ' ').trim().slice(0, 24).trim() || 'Text';
const opener = (files: Files) => shelf('video', (p: Project) => ({
  fields: designs(p, files).flatMap((d) => d.doc.fields), sheet: (name: string, here?: string) => { let s: Sheet | undefined; for (const d of designs(p, files)) if ((s = tablesIn(d.doc, here)(name))) break; return s; },
  things: (of) => [...p.texts.map((x) => thingOf(p, x, 'text', titleOf(x), of)), ...p.clips.map((x) => thingOf(p, x, 'clip', calls(files, x), of)), ...p.audios.map((x) => thingOf(p, x, 'audio', calls(files, x), of)), thingOf(p, wholeOf(p), 'whole', 'Whole video', of),
    ...(p.sound ? soundThings({ tracks: p.sound.tracks.map((k) => ({ ...k, clips: [] })), master: p.sound.master }, of) : []), ...designs(p, files).flatMap((d) => thingsOf(d.doc, () => inside(p, { kind: 'clip', id: d.id })!.of(of()), `${d.id}/`))],
}));
/** Designs and file names are kept beside the project, so every set of files has books of its own. */
const opened = new WeakMap<Files, ReturnType<typeof opener>>(); let last: Files = new Map();
const names = (p: Project) => new Map<string, string>([...p.texts.map((x) => [x.id, titleOf(x)] as const), ...[...p.clips, ...p.audios].map((x) => [x.id, calls(last, x)] as const), ...(p.sound?.tracks ?? []).map((k) => [k.id, k.name] as const)]);
/** Formulas follow a text, clip, sound or track that goes by another name now. */
export const renamedVideo = (made: Project, was: Project) => (made.texts === was.texts && made.clips === was.clips && made.audios === was.audios && made.sound === was.sound ? made : follow(made, names(was), names(made)));
export function videoBook(p: Project, assets: Map<string, Asset>, t: number) { last = assets; let open = opened.get(assets); if (!open) opened.set(assets, (open = opener(assets))); return open(p, t); }
