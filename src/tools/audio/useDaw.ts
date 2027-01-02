import { useCallback, useEffect, useRef, useState } from 'react';
import { HUE } from '../../app/ToolIcon';
import { useI18n } from '../../i18n';
import { decodeAudioFile, mergeAudioBuffers, getAudioContext, trimAudioBuffer } from '../../utils/audioCore';
import { clamp, uid } from '../media/kit';
import { heard as soundIn } from '../media/open';
import { toast } from '../../ui';
import { cameFrom } from './keep';
import { wholeZone } from './zones';
import { putKey } from '../media/keys';
import { baseOf, find, nowOf, paramsIn, put, reTime, swap, withBase } from './auto';
import { freshOf, paramsOf, type Device } from './devices';
import { MASTER, SET, endOf, halves, lengthOf, mixdown, notesPiece, pieceOf, sung, unplayed, trackOf, type Piece, totalOf, type Player, type Project, type Rig, type Track } from './mixer';
import { atTempo, barOf, beatOf, bpmOf, keyOf, type Note } from './time';
import { INSTRUMENTS } from './synth/instruments';
import { IDEAS, VOICE } from './ideas';
import { along } from './scales';
import { PRESETS, type Cat, type Preset } from './synth/presets';
import { still, type Band, type Deck, type Range, type Ready, type Sheet, type Studio } from './studio';

/** Yellow stays free for the trim handles. */
export const HUES = [HUE.green, HUE.blue, HUE.red];
const NONE: Note[] = [];
interface Home {
  project: Project; change: (fn: (p: Project) => Project, tag?: string) => void; deck: Deck; playing: boolean; theme: string; compact: boolean; snap: boolean; setSnap: (v: boolean) => void;
  trackId: string; clipId: string; choose: (track: string, clip: string) => void; /** Hears of sounds that were laid on the tracks. */ onLay?: (p: Piece[]) => void; graph: () => void; rack: Studio['rack']; /** Set in a studio that has instruments. */ onBand?: Pick<Band, 'tick' | 'setTick' | 'show' | 'openSong' | 'typing' | 'typingOn' | 'setTyping' | 'midi'> & { /** New notes go into the open pattern and not into a clip. */ patterns?: boolean }; /** Hears every key that is struck or let go by hand. */ onKey?: (p: number, v: number, track?: string) => void;
}
/** All that can be done in the audio studio, wherever its panels are and whatever holds the project. */
const ROLE: Partial<Record<Cat, string>> = { 'Bell and mallet': 'Bells', 'Brass and wind': 'Brass', Sequence: 'Sequence', 'Hit and riser': 'Effects', Chip: 'Chip', 'Made of nodes': 'Synth' };
/** What a track with this sound is called: by its part in the song, since what plays it stands beside the name. */
export const roleOf = (r: Ready) => { const cat = (r as Partial<Preset>).cat ?? PRESETS.find((p) => p.name === r.name)?.cat; return cat ? ROLE[cat] ?? cat : r.kind === 'sampler' ? r.name || 'Sampler' : 'Synth'; };
export function useDaw({ project, change, deck, playing, theme, compact, snap, setSnap, trackId, clipId, choose, onLay, graph, rack, onBand, onKey }: Home) {
  const { t } = useI18n(), tracks = project.tracks, [range, setRange] = useState<Range | null>(null), [busy, setBusy] = useState(false), board = useRef<AudioBuffer | null>(null);
  const clip = tracks.flatMap((k) => k.clips).find((c) => c.id === clipId), track = tracks.find((k) => k.id === trackId);
  const now = useRef({ tracks, clipId, trackId, range, choose, onLay }); now.current = { tracks, clipId, trackId, range, choose, onLay };
  const edit = useCallback((fn: (l: Track[]) => Track[], tag?: string) => change((p) => { const n = fn(p.tracks); return n === p.tracks ? p : { ...p, tracks: n }; }, tag), [change]);
  const pick = useCallback((track: string, clip: string) => { now.current.choose(track, clip); if (clip !== now.current.clipId) setRange(null); }, []);
  const lay = useCallback((pieces: Piece[], into?: string) => {
    const fresh: Track[] = into ? [] : pieces.map((c, i) => trackOf(c.name, HUES[(now.current.tracks.length + i) % HUES.length], [c])); now.current.onLay?.(pieces);
    edit((l) => (into ? l.map((k) => (k.id === into ? { ...k, clips: [...k.clips, ...pieces] } : k)) : [...l, ...fresh]));
    now.current.choose(into ?? fresh[0].id, pieces[0].id); setRange(null);
  }, [edit]);

  const setClips = useCallback((fn: (clips: Piece[], k: Track) => Piece[], tag?: string) => edit((l) => { let hit = false; const next = l.map((k) => { const c = fn(k.clips, k); if (c === k.clips) return k; hit = true; return { ...k, clips: c }; }); return hit ? next : l; }, tag), [edit]);
  const patch = (id: string, p: Partial<Piece>, tag?: string) => setClips((l) => (l.some((c) => c.id === id) ? l.map((c) => (c.id === id ? { ...c, ...p } : c)) : l), tag);
  const patchTrack = (id: string, p: Partial<Track>, tag?: string) => edit((l) => l.map((k) => (k.id === id ? { ...k, ...p } : k)), tag);

  const split = useCallback(() => {
    const s = deck.clock.t, id = now.current.clipId, sel = now.current.tracks.flatMap((k) => k.clips).find((c) => c.id === id), only = !!sel && !!halves(sel, s); let on = '';
    if (!now.current.tracks.some((k) => k.clips.some((c) => halves(c, s)))) return;
    setClips((l, k) => { if (!l.some((c) => (!only || c.id === id) && halves(c, s))) return l; return l.flatMap((c) => { const h = !only || c.id === id ? halves(c, s) : null; if (h && (only || c.id === id)) on = k.id; return h ?? [c]; }); });
    requestAnimationFrame(() => { const half = now.current.tracks.find((k) => k.id === on)?.clips.find((c) => Math.abs(c.start - s) < 1e-6); if (half) now.current.choose(on, half.id); });
  }, [deck, setClips]);
  /** Takes the marked range out and closes the gap, or removes the clip, or else the track. */
  const remove = useCallback(() => {
    const { clipId: id, range: r, trackId: k } = now.current;
    if (id && r) setClips((l) => l.flatMap((c) => { if (c.id !== id) return [c]; const h = halves(c, r.a), tail = halves(c, r.b); return [...(h ? [h[0]] : []), ...(tail ? [{ ...tail[1], start: Math.max(c.start, r.a) }] : [])]; }));
    else if (id) setClips((l) => (l.some((c) => c.id === id) ? l.filter((c) => c.id !== id) : l));
    else if (k) edit((l) => l.filter((x) => x.id !== k)); setRange(null);
  }, [edit, setClips]);
  const keep = () => { if (!clip || !range) return; const a = Math.max(range.a, clip.start), b = Math.min(range.b, endOf(clip)); patch(clip.id, { start: a, from: clip.from + a - clip.start, to: clip.from + b - clip.start, fadeIn: 0, fadeOut: 0, voice: undefined }); setRange(null); };
  const copy = useCallback(() => { const id = uid(), { clipId: was, trackId: k } = now.current; if (!was) return; setClips((l) => { const c = l.find((x) => x.id === was); return c ? [...l, { ...c, id, start: endOf(c), fx: freshOf(c.fx) }] : l; }); now.current.choose(k, id); }, [setClips]);

  /** Runs a sound through something and puts the result in its place. */
  const bake: Studio['bake'] = async (c, how, voice) => {
    if (c.notes) return;
    setBusy(true); await new Promise((r) => setTimeout(r, 30));
    try { const dry = voice && c.voice ? c.voice : { buffer: c.buffer, from: c.from, to: c.to }, out = await how(trimAudioBuffer(dry.buffer, dry.from, dry.to)), long = voice ? 1 : out.duration / lengthOf(c); setClips((l) => (l.some((x) => x.id === c.id) ? l.map((x) => (x.id === c.id ? { ...reTime(x, -c.from * long, long), buffer: out, from: 0, to: out.duration, fadeIn: Math.min(c.fadeIn, out.duration / 2), fadeOut: Math.min(c.fadeOut, out.duration / 2), voice: voice ? { id: voice, buffer: dry.buffer, from: dry.from, to: dry.to } : undefined } : x)) : l)); }
    finally { setBusy(false); }
  };
  const merge = async (cross: number) => {
    setBusy(true); deck.stop();
    try {
      const parts: AudioBuffer[] = [], flat = { gain: 1, fx: [] }; for (const k of tracks) { if (!k.clips.length) continue; const first = Math.min(...k.clips.map((c) => c.start)), moved = reTime(k, -first); parts.push(await mixdown({ set: project.set, master: flat, tracks: [{ ...moved, muted: false, solo: false, sends: {}, clips: k.clips.map((c) => ({ ...c, start: c.start - first })) }] })); }
      const c = pieceOf(t('daw.mergedName'), mergeAudioBuffers(parts, cross)), k = trackOf(c.name, HUES[0], [c]);
      edit((l) => [k, ...l.filter((x) => x.bus)]); now.current.choose(k.id, c.id); deck.seek(0);
    } finally { setBusy(false); }
  };
  const setFx = useCallback((home: string, fn: (l: Device[]) => Device[], tag?: string) => change((p) => (home === MASTER ? { ...p, master: { ...p.master, fx: fn(p.master.fx) } } : { ...p, tracks: p.tracks.map((k) => (k.id === home ? { ...k, fx: fn(k.fx) } : k.clips.some((c) => c.id === home) ? { ...k, clips: k.clips.map((c) => (c.id === home ? { ...c, fx: fn(c.fx) } : c)) } : k)) }), tag), [change]);
  /** Where a knob was last recorded while playing, so a new pass takes the place of the old one. */
  const pass = useRef<{ tag: string; t: number; at: number } | null>(null);
  const turn: Studio['turn'] = (at, all, tag) => {
    const now = deck.clock.t, key = `${at.home}${at.dev}${tag}`, was = pass.current, over = deck.playing && was?.tag === key && performance.now() - was.at < 600 && now > was.t ? was.t : null; pass.current = { tag: key, t: now, at: performance.now() };
    change((p) => { const f = find(p, at); if (!f) return p; const t = clamp(now, f.from, f.to) - f.by; return swap(p, at, (x) => Object.entries(all).reduce((o, [id, v]) => { const keys = o.keys?.[id]; return keys ? put(o, 'keys', id, putKey(over === null ? keys : keys.filter((k) => k.t <= over - f.by + 1e-6 || k.t > t), t, v, keys.filter((k) => k.t < t).at(-1)?.how ?? 'line')) : withBase(o, id, v); }, x)); }, key);
  };
  const putKeys: Studio['putKeys'] = (list, tag) => change((p) => list.reduce((q, { at, id, keys, last }) => { const f = find(q, at); return f ? swap(q, at, (x) => { const g = paramsIn(q, x).find((k) => k.id === id), n = put(x, 'keys', id, keys); return keys?.length || !g ? n : withBase(n, id, last ?? (x.keys?.[id] ? nowOf({ ...x, fns: undefined }, g, clamp(deck.clock.t, f.from, f.to) - f.by) : baseOf(x, id))); }) : q; }, p), tag && `keys${tag}`);
  const setFns: Studio['setFns'] = (at, id, fns, tag) => change((p) => swap(p, at, (x) => put(x, 'fns', id, fns)), tag && `${at.home}${at.dev}${id}${tag}`);
  /* ---------- instruments and notes ---------- */
  const held = useRef(project); held.current = project;
  const tune: Band['tune'] = useCallback((p, tag) => change((q) => { const { bpm, ...rest } = p, n = bpm === undefined ? q : atTempo(q, bpm); return Object.keys(rest).length ? { ...n, set: { ...n.set, ...rest } } : n; }, tag ?? 'tune'), [change]);
  const deviceFrom = (r: Ready): Device => ({ id: uid(), kind: r.kind, on: true, p: { ...paramsOf(r.kind, r.p) }, own: { ...r.own, from: r.name } });
  const cast: Band['cast'] = useCallback((r, into) => {
    const k = now.current.tracks.find((x) => x.id === into && !x.bus), called = (but?: Track) => { const n = roleOf(r), has = (y: string) => now.current.tracks.some((x) => x !== but && x.name === y); if (!has(n)) return n; for (let i = 2; ; i++) if (!has(`${n} ${i}`)) return `${n} ${i}`; };
    // It takes the place of the one before under the same name, so the engine goes on with the notes that sound and only changes what plays them.
    const d: Device = { ...deviceFrom(r), ...(k?.inst?.[0] && { id: k.inst[0].id }) }; if (k) { const auto = !k.inst?.length ? /^(Track \d+|Recordings)$/.test(k.name) : k.name === k.inst[0].own?.from || new RegExp(`^${roleOf({ kind: k.inst[0].kind, name: k.inst[0].own?.from ?? '' })}( \\d+)?$`).test(k.name); edit((l) => l.map((x) => (x.id === k.id ? { ...x, inst: [d], ...(auto && { name: called(k) }), ...(r.fx && !x.fx.length && { fx: freshOf(r.fx) }) } : x))); return k.id; }
    const own = HUE[INSTRUMENTS[r.kind].hue], used = (h: string) => now.current.tracks.filter((k) => k.hue === h).length, n: Track = { ...trackOf(called(), HUES.includes(own) && !used(own) ? own : HUES.reduce((a, h) => (used(h) < used(a) ? h : a))), inst: [d], fx: freshOf(r.fx ?? []) }; edit((l) => { const at = l.findIndex((x) => x.bus); return at < 0 ? [...l, n] : [...l.slice(0, at), n, ...l.slice(at)]; }); now.current.choose(n.id, ''); setRange(null); return n.id;
  }, [edit]);
  const newTrack: Band['newTrack'] = useCallback((name) => { const free = (i: number): string => (now.current.tracks.some((k) => k.name === `Track ${i}`) ? free(i + 1) : `Track ${i}`), n = trackOf(name ?? free(now.current.tracks.filter((k) => !k.bus).length + 1), HUES[now.current.tracks.length % HUES.length]); edit((l) => { const at = l.findIndex((x) => x.bus); return at < 0 ? [...l, n] : [...l.slice(0, at), n, ...l.slice(at)]; }); now.current.choose(n.id, ''); return n.id; }, [edit]);
  const isKit: Band['isKit'] = (id) => !!held.current.tracks.find((k) => k.id === id)?.inst?.some((d) => INSTRUMENTS[d.kind]?.keys);
  const setInst: Band['setInst'] = useCallback((id, fn, tag) => edit((l) => l.map((k) => { if (k.id !== id) return k; const inst = fn(k.inst ?? []), notes = k.clips.some((c) => c.notes) || Object.values(k.cells ?? {}).some((c) => c.notes); /* A track that has lost its last instrument is as empty as a new one, unless there are notes on it. */ return { ...k, inst: inst.length || notes ? inst : undefined }; }), tag), [edit]);
  const write: Band['write'] = useCallback((id, name, notes, span, at = 0, long) => { const c = notesPiece(name, notes, span, at, beatOf(held.current), long); edit((l) => l.map((k) => (k.id === id ? { ...k, inst: k.inst ?? [], clips: [...k.clips, c] } : k))); now.current.choose(id, c.id); return c.id; }, [edit]);
  const [patterned, setPatterned] = useState(false), [scene_, setScene] = useState(''), scenes = project.scenes ?? [], scene = scenes.some((x) => x.id === scene_) ? scene_ : scenes[0]?.id ?? 'first';
  const sceneOf = (p: Project, id: string): Project => (p.scenes?.some((x) => x.id === id) ? p : { ...p, scenes: [...(p.scenes ?? []), { id, name: `Pattern ${(p.scenes?.length ?? 0) + 1}` }] });
  const setCell: Band['setCell'] = useCallback((id, at, cell, tag) => change((p) => { const q = cell ? sceneOf(p, at) : p; return { ...q, tracks: q.tracks.map((k) => { if (k.id !== id) return k; const { [at]: _, ...rest } = k.cells ?? {}; return { ...k, cells: cell ? { ...rest, [at]: cell } : rest }; }) }; }, tag), [change]);
  const setNotes: Band['setNotes'] = useCallback(({ track: id, clip: c, scene: at }, fn, tag, span) => change((p) => {
    const q = at ? sceneOf(p, at) : p, bar = barOf(q), beat = beatOf(q), k = q.tracks.find((x) => x.id === id); if (!k) return p; const was = (at ? k.cells?.[at] : undefined) ?? (c && k.clips.find((x) => x.id === c.id)), notes = fn((was?.notes ?? []) as Note[]), long = span ?? was?.span ?? bar, end = Math.max(0, ...notes.map((n) => n.t + 0.01)), next = end > long ? Math.ceil(end / bar) * bar : long;
    const grown = (x: Piece): Piece => ({ ...x, notes, span: next, ...(next !== x.span && Math.abs(x.to - (x.span ?? 0) * beat) < 0.01 && { to: next * beat }) });
    return { ...q, tracks: q.tracks.map((x) => (x.id !== id ? x : { ...x, inst: x.inst ?? [], ...(at && { cells: { ...x.cells, [at]: { ...(x.cells?.[at] ?? { id: uid(), name: x.name }), notes, span: next } } }), clips: x.clips.map((y) => ((at ? y.cell === at : y.id === c?.id) ? grown(y) : y)) })) };
  }, tag), [change]);
  const addScene: Band['addScene'] = useCallback((from) => { const id = uid(); change((p) => { const q = p.scenes?.length ? p : p.tracks.some((k) => k.cells && Object.keys(k.cells).length) ? p : sceneOf(p, 'first'), n = sceneOf(q, id); return from ? { ...n, tracks: n.tracks.map((k) => (k.cells?.[from] ? { ...k, cells: { ...k.cells, [id]: { ...k.cells[from], id: uid(), notes: k.cells[from].notes?.map((x) => ({ ...x, id: uid() })) } } } : k)) } : n; }); setScene(id); return id; }, [change]);
  const dropScene: Band['dropScene'] = useCallback((id) => change((p) => ({ ...p, scenes: p.scenes?.filter((x) => x.id !== id), tracks: p.tracks.map((k) => { if (!k.cells?.[id] && !k.clips.some((c) => c.cell === id)) return k; const { [id]: _, ...cells } = k.cells ?? {}; return { ...k, cells, clips: k.clips.map((c) => (c.cell === id ? { ...c, cell: undefined } : c)) }; }) })), [change]);
  const nameScene: Band['nameScene'] = (id, name) => change((p) => { const q = sceneOf(p, id); return { ...q, scenes: q.scenes!.map((x) => (x.id === id ? { ...x, name } : x)) }; });
  const place: Band['place'] = (id, at, times = 1) => change((p) => { const beat = beatOf(p), name = p.scenes?.find((x) => x.id === id)?.name ?? '', most = Math.max(0, ...p.tracks.map((k) => k.cells?.[id]?.span ?? 0)); return most ? { ...p, tracks: p.tracks.map((k) => { const c = k.cells?.[id]; if (!c) return k; const x: Piece = c.buffer ? { ...pieceOf(name, c.buffer, at), from: c.from ?? 0, to: Math.min(c.buffer.duration, (c.from ?? 0) + most * times * beat), gain: c.gain ?? 0 } : { ...notesPiece(name, c.notes ?? [], c.span, at, beat, most * times), cell: id }; return { ...k, clips: [...k.clips, x] }; }) } : p; });
  const idea: Band['idea'] = (name, into, at) => {
    const i = IDEAS.find((x) => x.name === name); if (!i) return; const p = held.current, drum = i.kind === 'Drums', fit = (id?: string) => { const k = p.tracks.find((x) => x.id === id); return !!k?.inst?.length && !k.bus && isKit(k.id) === drum; }, voice = PRESETS.find((x) => x.name === VOICE[i.kind])!, own = fit(into), id = own ? into! : cast(voice, unplayed(p.tracks.find((x) => x.id === into)) ? into : undefined), l = i.make(keyOf(p), Math.floor(Math.random() * 1e6)), bar = barOf(p), span = Math.ceil(i.beats / bar) * bar;
    if (!own) toast(`${i.name} is played by ${voice.name}. Tap that name on the track for another sound.`, 'ok', 5000);
    if (i.bpm && !p.set?.bpm && !p.tracks.some((k) => k.clips.length || Object.keys(k.cells ?? {}).length)) tune({ bpm: i.bpm });
    if (at) { change((q) => { const n = sceneOf(q, at); return { ...n, tracks: n.tracks.map((k) => (k.id === id ? { ...k, cells: { ...k.cells, [at]: { id: uid(), name, notes: l, span } } } : k)) }; }); setScene(at); setPatterned(true); } else write(id, name, l, span, Math.floor(deck.clock.t / (bar * beatOf(p)) + 0.01) * bar * beatOf(p));
  };
  const sampled: Band['sampled'] = (x) => { cast({ kind: 'sampler', name: x.name, own: { zones: [wholeZone(x.name, x.buffer)] } }); };
  const tryIdea: Band['tryIdea'] = (name) => { const i = IDEAS.find((x) => x.name === name); if (!i) return; const p = held.current, k = p.tracks.find((x) => x.id === now.current.trackId), d = k?.inst && isKit(k.id) === (i.kind === 'Drums') ? k.inst[0] : null, r: Ready = d ? { kind: d.kind, name: `${k!.id}`, p: d.p, own: d.own } : PRESETS.find((x) => x.name === VOICE[i.kind])!, beat = p.set?.bpm ? beatOf(p) : 60 / (i.bpm ?? 120); audition(r, i.make(keyOf(p), 0).filter((n) => n.t < 16).flatMap((n) => [n.t * beat, n.p, n.v, n.d * beat, 1])); };
  const part: Band['part'] = (id) => setClips((l) => (l.some((c) => c.id === id && c.cell) ? l.map((c) => (c.id === id ? { ...c, cell: undefined, notes: c.notes?.map((n) => ({ ...n, id: uid() })) } : c)) : l));
  const capture: Band['capture'] = () => {
    const pl = deck as Player, log = pl.log, now = pl.clock.t; if (!log.length) return; const start = totalOf(held.current.tracks) ? Math.ceil(totalOf(held.current.tracks) / (barOf(held.current) * beatOf(held.current)) - 1e-6) * barOf(held.current) * beatOf(held.current) : 0, first = Math.min(...log.map((x) => x.at)); pl.log = [];
    change((p) => ({ ...p, tracks: p.tracks.map((k) => { const mine = log.filter((x) => x.track === k.id).sort((a, b) => a.at - b.at); const more = mine.flatMap((x, i): Piece[] => { const c = x.scene ? k.cells?.[x.scene] : undefined, end = Math.min(mine[i + 1]?.at ?? now, now), long = end - x.at; if (!c || long < 0.05) return []; const at = start + x.at - first, name = p.scenes?.find((y) => y.id === x.scene)?.name ?? c.name; if (!c.buffer) return [{ ...notesPiece(name, c.notes ?? [], c.span, at, beatOf(p), long / beatOf(p)), cell: x.scene! }]; const step = Math.min(c.buffer.duration - (c.from ?? 0), c.span * beatOf(p)), l: Piece[] = []; for (let t = 0; t < long - 1e-3; t += step) l.push({ ...pieceOf(name, c.buffer, at + t), from: c.from ?? 0, to: (c.from ?? 0) + Math.min(step, long - t), gain: c.gain ?? 0 }); return l; }); return more.length ? { ...k, clips: [...k.clips, ...more] } : k; }) }));
  };
  const decode: Studio['decode'] = useCallback(async (f) => { try { const x = await soundIn(f), b = await decodeAudioFile(x); cameFrom(b, x); return { id: uid(), name: f.name.replace(/\.[^.]+$/, ''), buffer: b }; } catch (e) { console.warn(e); toast(`${f.name} cannot be read as a sound`, 'bad', 5000); return null; } }, []);
  const bounce: Band['bounce'] = async (id, only) => {
    const p = held.current, k = p.tracks.find((x) => x.id === id), l = k?.clips.filter((c) => c.notes && (!only || c.id === only)) ?? []; if (!k?.inst || !l.length) return; setBusy(true); await new Promise((r) => setTimeout(r, 30));
    try { const b = await sung(p, k, l, { ...SET, ...p.set }.rate), c = pieceOf(only ? l[0].name : k.name, b, Math.min(...l.map((x) => x.start))); now.current.onLay?.([c]); edit((t) => t.map((x) => (x.id === id ? { ...x, clips: [...x.clips.filter((y) => !l.some((z) => z.id === y.id)), c] } : x))); now.current.choose(id, c.id); } finally { setBusy(false); }
  };
  const keys = useRef({ down: new Set<number>(), subs: new Set<() => void>(), /** On which tracks a key sounds. */ on: new Map<number, Set<string>>(), /** Keys whose end is seen to elsewhere, such as those of a MIDI keyboard. */ own: new Set<number>(), /** Keys that end by themselves. */ ends: new Map<number, number>() }).current, tell = () => keys.subs.forEach((f) => f());
  const player = deck as unknown as Partial<{ boot: () => Promise<Rig> }>, rouse = async () => { const c = getAudioContext(); if (c.state === 'suspended') await c.resume(); return player.boot?.(); };
  const asked = useRef(-1e9), strike: Band['strike'] = (p, v = 0.8, to, own) => { clearTimeout(keys.ends.get(p)); keys.ends.delete(p); if (own) keys.own.add(p); else keys.own.delete(p); const mine = now.current.tracks.find((k) => k.id === (to ?? now.current.trackId)); /* Where a panel says so already, once is enough. */ if (unplayed(mine) && !document.querySelector('.nt-mute, .nt-none') && performance.now() - asked.current > 6000) { asked.current = performance.now(); toast(`${mine.name} has no sound yet. Pick one with the button under its name.`, 'info', 4500); } const id = to ?? (unplayed(mine) || mine?.inst ? now.current.trackId : now.current.tracks.find((k) => k.inst)?.id); keys.down.add(p); if (id) keys.on.set(p, (keys.on.get(p) ?? new Set()).add(id)); tell(); onKey?.(p, v, id); if (!id) return; const go = (r?: Rig, late = false) => { const on = !!keys.on.get(p)?.has(id); if (on || late) r?.boxes(id).forEach((b) => { b.on(p, v); if (!on) setTimeout(() => b.off(p), 160); }); }; if (deck.rig && getAudioContext().state === 'running') go(deck.rig); else void rouse().then((r) => go(r, true)); };
  const release: Band['release'] = (p) => { clearTimeout(keys.ends.get(p)); keys.ends.delete(p); keys.own.delete(p); const ids = [...(keys.on.get(p) ?? [undefined])]; keys.down.delete(p); keys.on.delete(p); tell(); for (const id of ids) { onKey?.(p, 0, id); if (id) deck.rig?.boxes(id).forEach((b) => b.off(p)); } };
  const ping: Band['ping'] = (p, v, to, ms = 220) => { strike(p, v, to); keys.ends.set(p, window.setTimeout(() => letGo.current(p), ms)); }, letGo = useRef(release); letGo.current = release;
  // Every key ends for sure: at the latest when the last finger leaves the glass, when the page goes out of sight, or when everything is silenced.
  useEffect(() => {
    if (!onBand) return; const on = new Set<number>(), rest = () => [...keys.down].forEach((p) => letGo.current(p)), down = (e: PointerEvent) => { on.add(e.pointerId); }, gone = () => { if (document.visibilityState === 'hidden') rest(); }, away = () => rest();
    const up = (e: PointerEvent) => { on.delete(e.pointerId); if (!on.size) setTimeout(() => { if (!on.size) [...keys.down].forEach((p) => { if (!keys.own.has(p) && !keys.ends.has(p)) letGo.current(p); }); }, 60); };
    (deck as Player).onStill = () => { rest(); still.forEach((f) => f()); }; window.addEventListener('pointerdown', down, true); window.addEventListener('pointerup', up, true); window.addEventListener('pointercancel', up, true); window.addEventListener('blur', away); window.addEventListener('pagehide', away); document.addEventListener('visibilitychange', gone);
    return () => { rest(); (deck as Player).onStill = () => undefined; window.removeEventListener('pointerdown', down, true); window.removeEventListener('pointerup', up, true); window.removeEventListener('pointercancel', up, true); window.removeEventListener('blur', away); window.removeEventListener('pagehide', away); document.removeEventListener('visibilitychange', gone); };
  }, [!!onBand]); // eslint-disable-line react-hooks/exhaustive-deps
  // The first touch wakes the sound, so that the first key that is played is heard at once.
  const plays = useRef(false); plays.current = tracks.some((k) => k.inst); useEffect(() => { if (!onBand) return; const wake = () => { if ((deck as Partial<Player>).apart) return; if (plays.current && (!deck.rig || getAudioContext().state === 'suspended')) void rouse().catch(() => undefined); }; window.addEventListener('pointerdown', wake, true); window.addEventListener('keydown', wake, true); return () => { window.removeEventListener('pointerdown', wake, true); window.removeEventListener('keydown', wake, true); }; }); // eslint-disable-line react-hooks/exhaustive-deps
  const trial = useRef<{ key: string; p?: Record<string, number>; d: Device } | null>(null);
  /** A few notes that show what a preset is for, in the key of the song. */
  const phrase = (r: Ready): number[] => {
    const k = keyOf(held.current), cat = (r as Partial<Preset>).cat ?? (INSTRUMENTS[r.kind]?.keys ? 'Drums' : 'Lead'), at = (o: number, by = 0) => along(k, 12 * o + k.root, by), n = (t: number, p: number, d: number, v = 0.8) => [t, p, v, d, 1];
    if (cat === 'Drums') return [[0, 36], [0, 42], [0.25, 42], [0.5, 38], [0.5, 42], [0.75, 46], [1, 36], [1.125, 36], [1.25, 42], [1.5, 39], [1.5, 42], [1.75, 45]].flatMap(([t, q]) => n(t, q, 0.2, q === 42 ? 0.55 : 0.85)); if (cat === 'Bass') return [n(0, at(3), 0.42, 0.9), n(0.5, at(3), 0.18, 0.7), n(0.75, at(3, 2), 0.2), n(1, at(3, 4), 0.6, 0.9)].flat();
    if (cat === 'Lead' || cat === 'Pluck' || cat === 'Bell and mallet') return [0, 2, 4, 7].flatMap((x, i) => n(i * 0.2, at(5, x), i === 3 ? 0.7 : 0.17)); if (cat === 'Sequence') return n(0, at(4), 2); return [0, 2, 4].flatMap((x) => n(0, at(5, x), 1.8, 0.7)).concat(n(0, at(4), 1.8, 0.7));
  };
  const audition: Band['audition'] = (r, notes = phrase(r)) => { const key = `${r.kind}/${r.name}`; if (trial.current?.key !== key || trial.current.p !== r.p) trial.current = { key, p: r.p, d: deviceFrom(r) }; const d = trial.current.d; void rouse().then((g) => g?.audition(d, notes)); };
  useEffect(() => { if (clipId) setPatterned(false); }, [clipId]);
  const openScene = (id: string) => { setPatterned(true); setScene(id); if (clipId) choose(trackId, ''); };
  const sheet = ((): Sheet | undefined => {
    if (!track?.inst || track.bus) return undefined; const of = (c: Piece): Sheet => ({ key: c.id, track: track.id, name: c.name, notes: c.notes!, span: c.span ?? barOf(project), clip: c, scene: c.cell }); if (clip?.notes) return of(clip);
    const first = track.clips.filter((c) => c.notes).sort((x, y) => x.start - y.start)[0], cell = track.cells?.[scene]; if (first && !patterned) return of(first); if (!patterned && !scenes.length && !onBand?.patterns) return undefined; return { key: `${track.id}/${scene}`, track: track.id, name: scenes.find((x) => x.id === scene)?.name ?? 'Pattern 1', notes: cell?.notes ?? NONE, span: cell?.span ?? barOf(project), scene };
  })();
  const band: Band | undefined = onBand && { tune, cast, setInst, write, setNotes, bounce, strike, release, ping, wheel: (w) => { const id = now.current.trackId; deck.rig?.boxes(id).forEach((b) => b.say({ k: 'wheel', ...w })); }, audition, hush: () => deck.rig?.away(), down: keys.down, hear: (f) => { keys.subs.add(f); return () => { keys.subs.delete(f); }; }, sheet, scene, setScene: openScene, addScene: (from) => { setPatterned(true); if (clipId) choose(trackId, ''); return addScene(from); }, dropScene, nameScene, setCell, place, part, capture, newTrack, isKit, idea, sampled, tryIdea, piece: (c) => trimAudioBuffer(c.buffer, c.from, c.to), player: deck as Player, ...onBand };
  const studio: Omit<Studio, 'sounds' | 'browse' | 'open'> = {
    project, player: deck, playing, theme, compact, busy, snap, setSnap, track, clip, range, setRange, pick, edit, patchTrack, patchClip: patch, setMaster: (gain) => change((p) => ({ ...p, master: { ...p.master, gain } }), 'master'), setFx, turn, putKeys, setFns, graph, rack, decode,
    addDevice: (d, home, at) => { const to = home ?? (clip?.notes ? track?.id : clip?.id) ?? track?.id ?? MASTER; if (project.set?.bpm && 'bpm' in d.p && d.p.bpm === 120 && !d.keys) d = { ...d, p: { ...d.p, bpm: clamp(Math.round(bpmOf(project)), 40, 220) } }; setFx(to, (l) => [...l.slice(0, at ?? l.length), d, ...l.slice(at ?? l.length)]); },
    lay, addBus: () => { const n = now.current.tracks.filter((x) => x.bus).length + 1, b = trackOf(`Bus ${n}`, HUE.yellow, [], true); edit((l) => [...l, b]); choose(b.id, ''); },
    bake, split, remove, copy, keep, merge, board, band,
  };
  return { studio, setBusy };
}
