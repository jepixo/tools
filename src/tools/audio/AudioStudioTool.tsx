import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  IconDownload, IconFileMusic, IconMicrophone, IconPlayerPauseFilled, IconPlayerPlayFilled, IconPlayerSkipBackFilled, IconPlayerStopFilled, IconRepeat, IconWaveSine,
} from '@tabler/icons-react';
import type { ToolContextProps } from '../../types/tool';
import { HUE } from '../../app/ToolIcon';
import { useTheme } from '../../app/theme';
import { useI18n } from '../../i18n';
import { cx, toast } from '../../ui';
import { decodeAudioFile, formatAudioTime, getAudioContext } from '../../utils/audioCore';
import { formatBytes } from '../../utils/format';
import { MenuHost } from '../media/Ctx';
import { Reading } from '../media/Reading';
import { PROJECTS, heardIn, kindOfJpxo, laid } from '../media/jpxo';
import { HEARS, heard as soundIn, mute } from '../media/open';
import { ProjectButton, ProjectPicker } from '../media/Projects';
import { CrowdContext, useLook } from '../media/Others';
import { fromFile, useProject } from '../media/vault';
import { IconButton, TopBar, UndoContext, clamp, uid, useClock, useHistory, useMedia } from '../media/kit';
import { Panes, SpaceTabs, leavesOf, reveal, useSpaces } from '../media/panes';
import { EDITORS as SHARED, MAKERS, MAKER_SHELF, SHELF } from './editors';
import { cameFrom, forget, heardAgain, openAudio, packAudio, readyAudio, takeAudio, type Body } from './keep';
import { apply, under } from '../media/merge';
import { toDb } from './dsp';
import { setHome } from '../media/links';
import { WorksContext } from '../media/formulas';
import { audioBook, renamedSound, soundWorks } from './book';
import { DeskContext, OUT, OWN, write, type Out } from './Output';
import { forNotes, unplayed, EMPTY, MASTER, Player, pieceOf, totalOf, type Piece, type Project } from './mixer';
import { listen } from './record';
import { PhoneStage } from '../media/Phone';
import { StudioContext, showIn, type Band, type Sound, type Studio } from './studio';
import { useDaw } from './useDaw';
import { Beat, WayPick, Where } from './Beat';
import { SONGS, compose } from './songs/list';
import { STARTS, begun } from './starts';
import { WAYS, WayContext, combo, wayOf, type Ask } from './hands';
import { Take, lay as lay2, useLive } from './live';
import { playScene } from './Steps';
import { barOf, beatOf, inBars, joined } from './time';
import { useSelectionText } from './WaveEditor';

const MIDI = /\.(mid|midi|kar|rmi)$/i, SOUND = /\.(mp3|wav|ogg|oga|flac|aac|m4a|opus|webm|wma|aiff?|aifc|mp4|mov|m4v|mkv|avi|divx|ogv)$/i;
/** Seconds, or bars once the song has any. */
const Clock2: React.FC<{ player: Player; total: number }> = ({ player, total }) => { const p = React.useContext(StudioContext).project; return p.tracks.some(forNotes) || p.set?.bars !== undefined ? <Where player={player} total={total} /> : <Time player={player} total={total} />; };
const Time: React.FC<{ player: Player; total: number }> = ({ player, total }) => { const s = useClock(player.clock); return <span className="ms-clock"><b>{formatAudioTime(s)}</b><small>{formatAudioTime(total)}</small></span>; };

const EDITORS = { ...SHARED, ...OWN };
const SHOWN = { ...EDITORS, ...MAKERS };
const WAY = 'jpxo_audio_way', stored = () => { try { return localStorage.getItem(WAY) ?? 'own'; } catch { return 'own'; } };

export const AudioStudioTool: React.FC<ToolContextProps> = ({ attachedFiles }) => {
  const { t } = useI18n();
  const [theme, setTheme] = useTheme();
  const { value: project, edit: change, reset, rebase, undo, redo, canUndo, canRedo } = useHistory<Project>(EMPTY, renamedSound), tracks = project.tracks;
  const [wayId, setWayId] = useState(stored), way = wayOf(wayId), fits = (k: string) => k in SHOWN, layouts = [useSpaces('jpxo_audio_panels2', WAYS[0].spaces, fits), useSpaces('jpxo_audio_fl', WAYS[1].spaces, fits), useSpaces('jpxo_audio_ableton', WAYS[2].spaces, fits), useSpaces('jpxo_audio_protools', WAYS[3].spaces, fits), useSpaces('jpxo_audio_logic', WAYS[4].spaces, fits)], spaces = layouts[WAYS.indexOf(way)];
  const pickWay = (id: string) => { setWayId(id); try { localStorage.setItem(WAY, id); } catch { /* private window */ } };
  const [tick, setTick] = useState(false), [tidy, setTidy] = useState(0.25), [countIn, setCountIn] = useState(true), band = useRef<Band | undefined>(undefined), live = useLive(band, way.hands), take = useRef<Take | null>(null);
  const [name, setName] = useState(''), [sounds, setSounds] = useState<Sound[]>([]);
  const [trackId, setTrackId] = useState(''), [clipId, setClipId] = useState('');
  const [sheet, setSheet] = useState(''), [out, setOut_] = useState<Out>(OUT), [got, setGot] = useState(''), setOut = useCallback((p: Partial<Out>) => { setGot(''); setOut_((v) => ({ ...v, ...p })); }, []), [writing, setWriting] = useState(false), [phone, setPhone] = useState<Record<string, Record<string, unknown>>>({});
  const [snap, setSnap] = useState(true), [loop, setLoop] = useState(false), [playing, setPlaying] = useState(false), /** While a big song is made ready to play: how far that is, in percent. */ [waits, setWaits] = useState(0), [recording, setRecording] = useState(false);
  const [player] = useState(() => new Player());
  const compact = useMedia('(max-width: 900px), (max-height: 520px)'), lying = useMedia('(max-height: 520px) and (orientation: landscape)');
  const root = useRef<HTMLDivElement>(null), input = useRef<HTMLInputElement>(null), recorder = useRef<MediaRecorder | null>(null);
  const { studio: shared, setBusy } = useDaw({
    project, change, deck: player, playing, theme, compact, snap, setSnap, trackId, clipId, choose: useCallback((k: string, c: string) => { setTrackId(k); setClipId(c); }, []), graph: () => { if (compact) { setSheet(''); setPhone((v) => ({ ...v, tracks: { ...v.tracks, strips: true, folds: {} } })); } else spaces.setRoot(reveal(spaces.now.root, 'auto')); },
    rack: (home, dev) => { if (compact) setSheet('rack'); else spaces.setRoot(reveal(spaces.now.root, 'rack')); showIn(home === MASTER ? 'master' : tracks.some((k) => k.id === home) ? 'track' : 'clip', dev); },
    onKey: (p, v, k) => { if (take.current && k === take.current.track) take.current.key(p, v, player.clock.t); }, onBand: { tick, setTick, openSong: (n) => openSong.current(n), show: (panel, opt) => show(panel, opt, true), patterns: way.hands.patterns, typing: live.typing, typingOn: live.typingOn, setTyping: live.setTyping, midi: live.midi },
    onLay: (pieces) => setSounds((l) => [...l, ...pieces.filter((c, i) => !l.some((x) => x.buffer === c.buffer) && pieces.findIndex((x) => x.buffer === c.buffer) === i).map((c) => ({ id: uid(), name: c.name, buffer: c.buffer }))]),
  }), { track, clip, range, setRange, busy, pick, lay, split: doSplit, remove: doRemove, copy: doCopy } = shared, total = totalOf(tracks), any = tracks.length > 0;
  const now = useRef({ tracks }); now.current = { tracks };

  const held = useRef(project); held.current = project; useLayoutEffect(() => setHome(() => audioBook(held.current, player.clock.t)), [player]);
  useLayoutEffect(() => { player.load(project); }, [player, project]);
  band.current = shared.band; useEffect(() => { player.tick = tick; }, [player, tick]); useEffect(() => { player.hot = trackId; }, [player, trackId]);
  useEffect(() => { player.loop = loop; player.range = range; }, [player, loop, range]);
  useEffect(() => { player.onState = () => { setPlaying(player.playing); setWaits(player.waits ? Math.max(1, Math.round(player.share * 20) * 5) : 0); }; void player.boot().catch((e) => { console.warn(e); toast('The sound engine could not start', 'bad'); }); return () => { player.onState = () => undefined; recorder.current?.stop(); player.close(); }; }, [player]);
  // A browser lets sound begin only once the page was touched, and a finger counts when it is lifted. So the very first tap wakes it, whatever it was on.
  useEffect(() => { const wake = () => { const c = getAudioContext(); if (c.state === 'suspended') void c.resume(); else off(); }, l = ['pointerup', 'touchend', 'keydown'] as const, off = () => l.forEach((k) => window.removeEventListener(k, wake, true)); l.forEach((k) => window.addEventListener(k, wake, true)); return off; }, []);
  // An undo can take away what was selected.
  useEffect(() => { if (clipId && !tracks.some((k) => k.clips.some((c) => c.id === clipId))) { setClipId(''); setRange(null); } }, [tracks, clipId, setRange]);

  const [coming, setComing] = useState(''), openSong = useRef<(name: string) => Promise<void>>(async () => undefined), openIt = useRef<(id: string) => Promise<void>>(async () => undefined);
  const picked = useRef(''); picked.current = trackId;
  const open = useCallback(async (files: File[], into?: string, at = 0) => {
    setBusy(true); const pieces: Piece[] = []; let when = at;
    for (const g of files) { if (MIDI.test(g.name)) { try {
      const { read, tracksOf } = await import('./midi'), r = read(new Uint8Array(await g.arrayBuffer())); if (!r.parts.length) { toast(`${g.name} has no notes in it`, 'bad', 5000); continue; } const first = !now.current.tracks.length;
      change((p) => { const set = first ? { ...p.set, bpm: r.bpm, beats: r.beats, unit: r.unit, bars: true, ...(r.key !== undefined && { key: r.key, scale: r.minor ? 1 : 0 }) } : { ...p.set, bars: true }, q = { ...p, set }; return { ...q, tracks: [...p.tracks, ...tracksOf(r, q)] }; }); setName((n) => n || g.name.replace(/\.[^.]+$/, '')); const names = [...new Set(tracksOf(r, { ...EMPTY, ...now.current }).map((k) => k.inst![0].own!.from))]; toast(`A MIDI file has no sounds of its own, so these play it: ${names.join(', ')}. Tap one on its track to change it.`, 'ok', 7000); if (r.tempos > 1) toast(`${g.name} changes its tempo. The first one, ${Math.round(r.bpm)} bpm, is used throughout.`, 'ok', 6000);
    } catch (e) { console.warn(e); toast(`${g.name} could not be opened${e instanceof Error && e.message ? `: ${e.message}` : ''}`, 'bad', 6000); } continue; } if (PROJECTS.test(g.name)) { try {
      const kind = await kindOfJpxo(g); if (!kind) throw new Error('it is not a project file'); if (kind === 'image') { toast(`${g.name} is a design and has no sound in it`, 'bad', 5000); continue; } if (kind === 'audio') { await openIt.current(await fromFile(g)); continue; }
      const got = await heardIn(g); if (!got.desk.tracks.some((k) => k.clips.length)) { toast(`${g.name} has no sound in it`, 'bad', 5000); continue; } change((d) => laid(d, got.desk)); setSounds((l) => [...l, ...got.sounds.filter((s) => !l.some((x) => x.buffer === s.buffer)).map((s) => ({ id: uid(), ...s }))]); setName((n) => n || got.name); if (got.lost) toast(`${got.lost} clips have lost their sound`, 'bad', 6000);
    } catch (e) { console.warn(e); toast(`${g.name} could not be opened${e instanceof Error && e.message ? `: ${e.message}` : ''}`, 'bad', 6000); } continue; } try { const f = await soundIn(g), heard = await decodeAudioFile(f), c = pieceOf(g.name.replace(/\.[^.]+$/, ''), heard, into ? when : 0); cameFrom(heard, f); when += c.to; pieces.push(c); } catch (e) { console.warn(e); toast(await mute(g) ? `${g.name} has no sound in it` : t('daw.unreadable', { name: g.name }), 'bad', 5000); } }
    setBusy(false); if (!pieces.length) return; if (!now.current.tracks.length) setName((n) => n || pieces[0].name); { const k = now.current.tracks.find((x) => x.id === picked.current); lay(pieces, into ?? (pieces.length === 1 && unplayed(k) && !k.inst ? k.id : undefined)); }
  }, [lay, t, setBusy, change]);
  const all_ = useRef({ sounds, out, name }); all_.current = { sounds, out, name };
  const desk = useProject({
    share: {
      take: () => takeAudio(held.current, all_.current.sounds, all_.current.out, all_.current.name), ready: (_, files) => readyAudio(files), fits: () => true,
      put: (raw) => { const ops = heardAgain(raw), p = under(ops, 'project'); if (p.length) rebase((r) => apply(r, p)); setSounds((l) => apply(l, under(ops, 'sounds'))); setOut_((o) => apply(o, under(ops, 'out'))); setName((n) => apply(n, under(ops, 'name'))); },
    },
    kind: 'audio', name, files: attachedFiles, empty: !any && !sounds.length, live: [project, sounds, out], takes: (x) => /^(audio|video)\//.test(x.type) || SOUND.test(x.name) || MIDI.test(x.name) || PROJECTS.test(x.name), begin: (f) => void open(f), pack: () => packAudio(project, sounds, player.clock.t, out),
    load: async (p) => {
      forget(); const b = p?.body as Body | undefined, got = b && (await openAudio(b, p!.files)); if (got?.lost) toast(`${got.lost} clips have lost their sound`, 'bad', 6000);
      return () => { recorder.current?.stop(); player.stop(); setSheet(''); setGot(''); setOut_({ ...OUT, ...b?.out }); setRange(null); setSounds(got?.sounds ?? []); setName(p?.meta.name ?? ''); const k = got?.project.tracks[0]; setTrackId(k?.id ?? ''); setClipId(k?.clips[0]?.id ?? ''); reset(got?.project ?? EMPTY); requestAnimationFrame(() => player.seek(b?.at ?? 0)); };
    },
  }), { pick: pickProject, saveNow, picking } = desk; openIt.current = desk.open;
  openSong.current = async (n) => { setBusy(true); setComing(n); try { const { project: p, later } = await compose(n); if (now.current.tracks.length) await desk.create(); player.stop(); change(() => p); for (const x of later) void x.then((put) => rebase(put)).catch((e) => { console.warn(e); toast(`A sound of ${n} could not be made`, 'bad'); }); setName(n); setTrackId(p.tracks[0]!.id); setClipId(''); setSheet(''); const long = totalOf(p.tracks), whole = (w: number) => ({ pps: Math.max(2, w / long) }); if (compact) setPhone((v) => ({ ...v, tracks: { ...v.tracks, ...whole(innerWidth - 150) } })); else { spaces.show('notes'); setTimeout(() => spaces.show('tracks', whole((root.current?.querySelector('.ms-lines')?.clientWidth ?? innerWidth * 0.55) - 215)), 80); } requestAnimationFrame(() => player.seek(0)); } catch (e) { console.warn(e); toast(`${n} could not be opened`, 'bad'); } finally { setBusy(false); } };
  const { crowd } = desk, crowd_ = useMemo(() => ({ crowd, place: '' }), [crowd]); useLook(desk, player.clock, clipId || trackId, '');
  // A recording that is still going belongs to the project it was begun in.
  useEffect(() => { if (picking) recorder.current?.stop(); }, [picking]);

  const tone = () => { const ctx = getAudioContext(), sr = ctx.sampleRate, b = ctx.createBuffer(1, sr * 4, sr), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.sin((2 * Math.PI * 440 * i) / sr) * 0.35; lay([pieceOf(t('daw.toneName'), b)]); };
  /** Writes down what is played by hand, on the picked track. */
  const recordNotes = async (id: string) => {
    const b = band.current!; if (countIn && !playing && !(await player.count())) return; const from = player.clock.t; take.current = new Take(id, b.sheet?.track === id ? b.sheet : undefined, from); setRecording(true); player.open = true; if (!playing) void player.play(from);
  };
  const stopNotes = () => { const x = take.current!, b = band.current!; take.current = null; const t = player.clock.t; [...b.down].forEach((p) => x.key(p, 0, t)); setRecording(false); player.open = false; player.stop(); if (!lay2(x, b, player, held.current, t, tidy)) toast('No notes were played', 'bad'); };
  const record = async () => {
    if (take.current) { stopNotes(); return; } if (recorder.current) { recorder.current.stop(); return; } if (track?.inst && !track.bus) { await recordNotes(track.id); return; }
    try {
      const { rec, parts } = await listen(), at = player.clock.t; recorder.current = rec;
      void parts.then(async (l) => { recorder.current = null; setRecording(false); player.open = false; player.stop(); try { lay([pieceOf(`${t('daw.record')} ${now.current.tracks.length + 1}`, await decodeAudioFile(new File(l, 'voice')), at)], unplayed(track) && !track.inst ? track.id : undefined); } catch (e) { console.warn(e); } });
      rec.start(); setRecording(true); player.open = true; void player.play(at);
    } catch { recorder.current = null; toast(t('daw.noMic'), 'bad'); }
  };
  const run = useCallback(async () => {
    setWriting(true); setGot(''); try { const r = await write(out, project, range, name); toast(t('daw.exported', { name: r.file, size: formatBytes(r.size) }), 'ok'); setGot(r.word); } catch (e) { console.warn(e); toast('The export did not work', 'bad'); } finally { setWriting(false); }
  }, [out, project, range, name, t]);
  /** Shows the export settings first. Asked for again with them in sight, it writes the file. */
  const wanted = useRef(() => undefined as void); wanted.current = () => { if (!total || writing) return; if (compact) { if (sheet === 'export') void run(); else setSheet('export'); } else if (leavesOf(spaces.now.root).some((l) => l.kind === 'export')) void run(); else if (spaces.list.some((x) => x.id === 'export')) spaces.go('export'); else spaces.setRoot(reveal(spaces.now.root, 'export')); };
  /** Brings a panel up, wherever it is. On a phone it opens beside the tracks. */
  function show(panel: string, opt: Record<string, unknown> = {}, hold = false) { if (compact) { if (Object.keys(opt).length) setPhone((v) => ({ ...v, [panel]: { ...v[panel], ...opt } })); setSheet(hold || sheet !== panel ? panel : ''); } else spaces.show(panel, opt); }
  /** Plays the song, or the open pattern while there is no song yet. */
  const toggle = () => { const b = band.current; if (!player.playing && !player.stage.size && !totalOf(held.current.tracks) && b && held.current.tracks.some((k) => k.cells?.[b.scene])) { playScene(studio, b.scene); return; } player.toggle(); };
  /** Whatever a key asks for. */
  const ask = useRef((_: Ask) => undefined as void); ask.current = (a) => {
    const b = band.current!, lanes = held.current.tracks.filter((k) => !k.bus), i = lanes.findIndex((k) => k.id === trackId), flip = (id: string | undefined, what: 'muted' | 'solo') => { const k = held.current.tracks.find((x) => x.id === id); if (k) shared.patchTrack(k.id, { [what]: !k[what] }); };
    if (a.startsWith('show.')) { show(a.slice(5)); return; } if (a.startsWith('mute.')) { flip(lanes[Number(a.slice(5))]?.id, 'muted'); return; }
    switch (a) {
      case 'play': if (any) toggle(); return; case 'start': player.seek(0); return; case 'loop': setLoop((v) => !v); return; case 'snap': setSnap((v) => !v); return; case 'undo': undo(); return; case 'redo': redo(); return; case 'split': doSplit(); return; case 'copy': doCopy(); return; case 'remove': doRemove(); return; case 'export': wanted.current(); return; case 'record': void record(); return;
      case 'tick': setTick((v) => !v); return; case 'typing': live.setTyping(!live.typingOn); return; case 'escape': setRange(null); setSheet(''); if (live.typingOn) live.setTyping(false); return; case 'mute': flip(trackId, 'muted'); return; case 'solo': flip(trackId, 'solo'); return; case 'up': case 'down': { const k = lanes[clamp(i + (a === 'up' ? -1 : 1), 0, lanes.length - 1)]; if (k) pick(k.id, ''); return; }
      case 'pattern': if (player.stage.size) player.song(); else if (lanes.some((k) => k.cells?.[b.scene])) playScene(studio, b.scene); return; case 'timeline': player.song(); return; case 'newTrack': b.newTrack(); return; case 'newSound': b.newTrack('Recordings'); return; case 'newScene': b.addScene(); return; case 'capture': b.addScene(b.scene); return;
      case 'find': show('browser'); setTimeout(() => root.current?.querySelector<HTMLInputElement>('.au-top .au-find input')?.focus(), 80); return; case 'space.next': { const l = spaces.list.filter((x) => x.id !== 'export'), n = l.findIndex((x) => x.id === spaces.now.id); spaces.go(l[(n + 1) % Math.min(2, l.length)].id); return; }
      case 'merge': { const k = held.current.tracks.find((x) => x.id === trackId), l = [...(k?.clips ?? [])].sort((x, y) => x.start - y.start), n = l.findIndex((x) => x.id === clipId), x = l[n], y = l[n + 1]; if (!x?.notes || !y?.notes) { toast('Pick a clip of notes that has another one after it', 'bad'); return; } shared.edit((t) => t.map((q) => (q.id === k!.id ? { ...q, clips: [...q.clips.filter((c) => c !== x && c !== y), joined(held.current, x, y)] } : q))); return; }
    }
  };
  const studio: Studio = { ...shared, sounds, browse: () => input.current?.click(), open: (f, into, at) => void open(f, into, at) };

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement; if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && (e.key === 'o' || e.key === 's')) { e.preventDefault(); if (e.key === 'o') pickProject(true); else void saveNow().then(() => toast('Saved. This also happens by itself.', 'ok')); return; } if (picking || el.closest?.('textarea, select, [contenteditable], input:not([type=range])')) return; if (e.key === 'Escape' && document.querySelector('[popover]:popover-open')) return;
      if (live.typing(e)) return; const a = way.keys[combo(e)], slider = !!el.closest?.('input, [role=radiogroup], [role=slider]');
      if (!a || (e.repeat && ['record', 'play', 'tick', 'typing', 'loop'].includes(a))) return; if (a === 'play' && el.closest?.('button:focus-visible')) return; if (a === 'back' || a === 'on') { if (slider) return; e.preventDefault(); const by = inBars(held.current) ? barOf(held.current) * beatOf(held.current) * (e.shiftKey ? 4 : 1) : e.shiftKey ? 5 : 0.5; player.seek(a === 'back' ? player.clock.t - by : Math.min(totalOf(now.current.tracks), player.clock.t + by)); return; }
      if (slider && ['start', 'up', 'down'].includes(a)) return; e.preventDefault(); ask.current(a);
    };
    window.addEventListener('keydown', key); return () => window.removeEventListener('keydown', key);
  }, [player, way, live.typing, picking, pickProject, saveNow]);

  const back = <IconButton tip={t('daw.skipStart')} disabled={!any} onClick={() => player.seek(0)}><IconPlayerSkipBackFilled size={18} /></IconButton>;
  const play = <button type="button" className={cx('ms-play', waits > 0 && 'is-waiting')} aria-busy={waits > 0 || undefined} style={waits ? { '--share': `${waits}%` } as React.CSSProperties : undefined} aria-label={t(playing ? 'daw.pause' : 'daw.play')} data-tip={compact ? undefined : `${t(playing ? 'daw.pause' : 'daw.play')}  Space`} disabled={(!total && !shared.band?.player.stage.size && !tracks.some((k) => Object.values(k.cells ?? {}).some((c) => c.notes?.length || c.buffer))) || recording} onClick={toggle}>{playing ? <IconPlayerPauseFilled size={20} /> : <IconPlayerPlayFilled size={20} />}</button>;
  const rec = <button type="button" className={cx('ms-rec', recording && 'is-on')} aria-label={t(recording ? 'au.stopRecording' : 'daw.recordMic')} data-tip={recording ? t('au.stopRecording') : track?.inst ? 'Record what you play' : t('daw.recordMic')} onClick={() => void record()}>{recording ? <IconPlayerStopFilled size={18} /> : <i />}</button>;
  const round = <IconButton tip={t('daw.loop')} keys={compact ? undefined : 'L'} on={loop} onClick={() => setLoop(!loop)}><IconRepeat size={19} /></IconButton>;
  const key = (label: string, icon: React.ReactNode, on: () => void, off = false, lit?: boolean) => <button key={label} type="button" className={cx(lit && 'is-on')} aria-pressed={lit} disabled={off} onClick={on}>{icon}<span>{label}</span></button>;
  const said = useSelectionText(studio);
  const hello = <div className="ms-hello">
    <button type="button" className="ms-tray" onClick={() => input.current?.click()}><svg aria-hidden><rect x="1.5" y="1.5" rx="11" /></svg><IconFileMusic size={24} /><span>{t(busy ? 'au.rendering' : 'daw.openFile')}</span></button>
    <div><button type="button" className={cx('ms-btn', recording && 'is-hot')} onClick={() => void record()}><IconMicrophone size={18} />{t(recording ? 'au.stopRecording' : 'daw.recordMic')}</button><button type="button" className="ms-btn" onClick={tone}><IconWaveSine size={18} />{t('daw.addTone')}</button></div>
    <div className="bt-starts is-songs"><h4>Open a song and take it apart</h4>{SONGS.map((x) => <button key={x.name} type="button" disabled={busy} className={busy && coming === x.name ? 'is-coming' : undefined} style={{ '--hue': x.hue } as React.CSSProperties} onClick={() => void openSong.current(x.name)}><b>{x.name}</b><small>{x.about}</small><i>{busy && coming === x.name ? 'Opening' : x.long}</i></button>)}</div>
    <div className="bt-starts"><h4>Or begin with a few parts</h4>{STARTS.map((x) => <button key={x.name} type="button" style={{ '--hue': x.hue } as React.CSSProperties} onClick={() => { const p = begun(x); change(() => p); const k = compact ? undefined : p.tracks[1]; setTrackId(k?.id ?? ''); setClipId(k?.clips[0]?.id ?? ''); setName((n) => n || x.name); if (!compact) spaces.show('notes'); }}><b>{x.name}</b><small>{x.about}</small></button>)}<button type="button" style={{ '--hue': HUE.green } as React.CSSProperties} onClick={() => { shared.band!.newTrack(); }}><b>An empty track</b><small>Nothing on it yet</small></button></div>
  </div>;
  /** On a phone one editor opens at a time, next to the tracks. */
  const view = (id: string, w: number, h: number) => ({ id, opt: phone[id] ?? {}, set: (p: Record<string, unknown>) => setPhone((v) => ({ ...v, [id]: { ...v[id], ...p } })), w, h });
  const strips = !!phone.tracks?.strips, flip = (id: string) => { if (id === 'auto') { if (!strips) setSheet(''); setPhone((v) => ({ ...v, tracks: { ...v.tracks, strips: !strips, folds: {} } })); return; } setSheet(sheet === id ? '' : id); if (id in MAKERS || tracks.some(forNotes)) return; if (!clip && id !== 'mixer' && id !== 'loud' && !(id in OWN)) { const k = track?.clips.length ? track : tracks.find((x) => x.clips.length); if (k) pick(k.id, k.clips[0].id); } };

  // What cannot do anything in this song is not there: no notes without an instrument, no waveform without a recording. The button on top exports.
  const nav = tracks.some(forNotes) ? [...MAKER_SHELF, ...(tracks.some((k) => k.clips.some((c) => !c.notes)) ? ['wave'] : []), 'auto', ...SHELF.filter((x) => !MAKER_SHELF.includes(x) && x !== 'wave' && x !== 'auto'), ...Object.keys(OWN).filter((x) => x !== 'export')] : [...SHELF, ...Object.keys(OWN)];
  return (
    <WayContext.Provider value={way}><CrowdContext.Provider value={crowd_}><UndoContext.Provider value={compact && any ? { undo, redo, canUndo, canRedo } : null}><StudioContext.Provider value={studio}><WorksContext.Provider value={soundWorks(studio)}><DeskContext.Provider value={{ project, set: (p) => change((v) => ({ ...v, set: { ...v.set, ...p } })), name, setName, range, out, setOut, busy: writing, got, run: () => void run() }}>
      <div ref={root} className={cx('ms', 'is-audio', compact && 'is-compact')} data-theme={theme} style={{ '--hue': HUE.green } as React.CSSProperties} onWheel={(e) => { const row = (e.target as Element).closest('.pn-tools, .ms-keys, .pn-spaces'); if (row && !e.deltaX) row.scrollLeft += e.deltaY; }} onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); if (e.dataTransfer.files.length) void open([...e.dataTransfer.files]); }}>
        <input ref={input} type="file" accept={`${HEARS},.mid,.midi,.kar`} multiple hidden onChange={(e) => { if (e.target.files?.length) void open([...e.target.files]); e.target.value = ''; }} />
        <TopBar id="audio-studio" name="Jepixo Spectrum" project={name} onProject={setName} theme={theme} onTheme={setTheme} undo={undo} redo={redo} canUndo={canUndo} canRedo={canRedo} desk={<ProjectButton desk={desk} words={!compact} />} middle={compact ? undefined : <SpaceTabs spaces={spaces} />}>
          <WayPick onPick={pickWay} />
          <button type="button" className="ms-btn is-main" disabled={!total || busy || writing} onClick={() => wanted.current()}><IconDownload size={18} />{writing ? 'Mixing…' : 'Export'}</button>
        </TopBar>
        {compact ? <>
          {any ? <PhoneStage editors={SHOWN} open={sheet} onClose={() => setSheet('')} view={view} wide={lying} /> : <section className="ms-panel pn-phone">{hello}</section>}
          <section className="ms-panel ms-deck"><div>{back}{play}{rec}{round}{waits ? <span className="ms-clock au-wait" role="status" aria-label="Getting ready"><b>{waits}%</b><small>Getting ready</small></span> : <Clock2 player={player} total={total} />}{tracks.some(forNotes) ? <Beat {...{ tidy, setTidy, countIn, setCountIn }} /> : <Out player={player} />}</div></section>
          <nav className="ms-keys">{nav.map((id) => { const e = SHOWN[id]; return key(e.name, <e.icon size={22} />, () => flip(id), !any, any && (id === 'auto' ? strips : sheet === id)); })}</nav>
        </> : <>
          <div className="pn-stage">{any ? <Panes key={`${way.id}${spaces.now.id}`} root={spaces.now.root} onRoot={spaces.setRoot} editors={SHOWN} hue={HUE.green} /> : <section className="ms-panel">{hello}</section>}</div>
          <section className="ms-panel ms-deck"><div><p className="au-now">{said || clip?.name || track?.name}</p></div><div>{back}{play}{rec}{round}{waits ? <span className="ms-clock au-wait" role="status" aria-label="Getting ready"><b>{waits}%</b><small>Getting ready</small></span> : <Clock2 player={player} total={total} />}<Beat {...{ tidy, setTidy, countIn, setCountIn }} /></div><div><Out player={player} /></div></section>
        </>}
        {picking && <ProjectPicker desk={desk} title="Audio projects" />}<Reading /><MenuHost />
      </div>
    </DeskContext.Provider></WorksContext.Provider></StudioContext.Provider></UndoContext.Provider></CrowdContext.Provider></WayContext.Provider>
  );
};

/** The master's level, always in sight. */
const Out: React.FC<{ player: Player }> = ({ player }) => {
  const ref = useRef<HTMLDivElement>(null), v = useRef([-90, -90]);
  useEffect(() => { let id = 0; const go = () => { const p = player.ear()?.peaks() ?? [0, 0]; p.forEach((x, i) => { v.current[i] = Math.max(toDb(x), v.current[i] - 0.8); const el = ref.current?.children[i] as HTMLElement | undefined; if (el) { el.style.setProperty('--v', String(clamp((v.current[i] + 60) / 63, 0, 1))); el.dataset.hot = v.current[i] > -0.1 ? 'yes' : ''; } }); id = requestAnimationFrame(go); }; go(); return () => cancelAnimationFrame(id); }, [player]);
  return <div ref={ref} className="au-out" aria-hidden><i /><i /></div>;
};

Object.assign(AudioStudioTool, { studio: true });
