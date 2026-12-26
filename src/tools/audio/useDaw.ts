import { useCallback, useRef, useState } from 'react';
import { HUE } from '../../app/ToolIcon';
import { useI18n } from '../../i18n';
import { mergeAudioBuffers, trimAudioBuffer } from '../../utils/audioCore';
import { clamp, uid } from '../media/kit';
import { putKey } from '../media/keys';
import { baseOf, find, nowOf, paramsIn, put, reTime, swap, withBase } from './auto';
import { freshOf, type Device } from './devices';
import { MASTER, endOf, halves, lengthOf, mixdown, pieceOf, trackOf, type Piece, type Project, type Track } from './mixer';
import type { Deck, Range, Studio } from './studio';

/** Yellow stays free for the trim handles. */
export const HUES = [HUE.green, HUE.blue, HUE.red];
interface Home {
  project: Project; change: (fn: (p: Project) => Project, tag?: string) => void; deck: Deck; playing: boolean; theme: string; compact: boolean; snap: boolean; setSnap: (v: boolean) => void;
  trackId: string; clipId: string; choose: (track: string, clip: string) => void; /** Hears of sounds that were laid on the tracks. */ onLay?: (p: Piece[]) => void; graph: () => void; rack: Studio['rack'];
}
/** All that can be done in the audio studio, wherever its panels are and whatever holds the project. */
export function useDaw({ project, change, deck, playing, theme, compact, snap, setSnap, trackId, clipId, choose, onLay, graph, rack }: Home) {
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
    setBusy(true); await new Promise((r) => setTimeout(r, 30));
    try { const dry = voice && c.voice ? c.voice : { buffer: c.buffer, from: c.from, to: c.to }, out = await how(trimAudioBuffer(dry.buffer, dry.from, dry.to)), long = voice ? 1 : out.duration / lengthOf(c); setClips((l) => (l.some((x) => x.id === c.id) ? l.map((x) => (x.id === c.id ? { ...reTime(x, -c.from * long, long), buffer: out, from: 0, to: out.duration, fadeIn: Math.min(c.fadeIn, out.duration / 2), fadeOut: Math.min(c.fadeOut, out.duration / 2), voice: voice ? { id: voice, buffer: dry.buffer, from: dry.from, to: dry.to } : undefined } : x)) : l)); }
    finally { setBusy(false); }
  };
  const merge = async (cross: number) => {
    setBusy(true); deck.stop();
    try {
      const parts: AudioBuffer[] = [], flat = { gain: 1, fx: [] }; for (const k of tracks) { if (!k.clips.length) continue; const first = Math.min(...k.clips.map((c) => c.start)), moved = reTime(k, -first); parts.push(await mixdown({ master: flat, tracks: [{ ...moved, muted: false, solo: false, sends: {}, clips: k.clips.map((c) => ({ ...c, start: c.start - first })) }] })); }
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
  const studio: Omit<Studio, 'sounds' | 'browse' | 'open'> = {
    project, player: deck, playing, theme, compact, busy, snap, setSnap, track, clip, range, setRange, pick, edit, patchTrack, patchClip: patch, setMaster: (gain) => change((p) => ({ ...p, master: { ...p.master, gain } }), 'master'), setFx, turn, putKeys, setFns, graph, rack,
    addDevice: (d, home, at) => { const to = home ?? clip?.id ?? track?.id ?? MASTER; setFx(to, (l) => [...l.slice(0, at ?? l.length), d, ...l.slice(at ?? l.length)]); },
    lay, addBus: () => { const n = now.current.tracks.filter((x) => x.bus).length + 1, b = trackOf(`Bus ${n}`, HUE.yellow, [], true); edit((l) => [...l, b]); choose(b.id, ''); },
    bake, split, remove, copy, keep, merge, board,
  };
  return { studio, setBusy };
}
