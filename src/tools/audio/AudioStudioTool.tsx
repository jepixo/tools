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
import { Panes, SpaceTabs, leaf, leavesOf, reveal, split, useSpaces, type Space } from '../media/panes';
import { EDITORS as SHARED, SHELF } from './editors';
import { cameFrom, forget, heardAgain, openAudio, packAudio, readyAudio, takeAudio, type Body } from './keep';
import { apply, under } from '../media/merge';
import { toDb } from './dsp';
import { setHome } from '../media/links';
import { WorksContext } from '../media/formulas';
import { audioBook, renamedSound, soundWorks } from './book';
import { DeskContext, OUT, OWN, write, type Out } from './Output';
import { EMPTY, MASTER, Player, pieceOf, totalOf, type Piece, type Project } from './mixer';
import { PhoneStage } from '../media/Phone';
import { StudioContext, showIn, type Sound, type Studio } from './studio';
import { useDaw } from './useDaw';
import { useSelectionText } from './WaveEditor';

const SOUND = /\.(mp3|wav|ogg|oga|flac|aac|m4a|opus|webm|wma|aiff?|aifc|mp4|mov|m4v|mkv|avi|divx|ogv)$/i;
const Time: React.FC<{ player: Player; total: number }> = ({ player, total }) => { const s = useClock(player.clock); return <span className="ms-clock"><b>{formatAudioTime(s)}</b><small>{formatAudioTime(total)}</small></span>; };

const EDITORS = { ...SHARED, ...OWN };
const ship = (): Space[] => [
  { id: 'edit', name: 'Edit', root: split('x', 0.78, split('y', 0.56, leaf('tracks'), split('x', 0.62, leaf('wave', { look: 'both' }), leaf('rack', { aim: 'track' }))), split('y', 0.62, leaf('browser', { shelf: 'plugins' }), leaf('props'))) },
  { id: 'mix', name: 'Mix', root: split('y', 0.4, split('x', 0.72, leaf('tracks'), leaf('scope')), split('x', 0.6, leaf('mixer'), leaf('rack', { aim: 'track' }))) },
  { id: 'repair', name: 'Repair', root: split('x', 0.74, split('y', 0.24, leaf('tracks'), leaf('wave', { look: 'both' })), split('y', 0.7, leaf('rack', { aim: 'clip' }), leaf('scope', { of: 'track' }))) },
  { id: 'move', name: 'Automate', root: split('y', 0.52, leaf('tracks'), split('x', 0.58, leaf('auto', { aim: 'track' }), leaf('rack', { aim: 'track' }))) },
  { id: 'master', name: 'Master', root: split('y', 0.52, split('x', 0.6, leaf('scope', { of: 'master' }), leaf('loud')), split('x', 0.3, leaf('tracks'), leaf('rack', { aim: 'master' }))) },
  { id: 'export', name: 'Export', root: split('x', 0.36, split('y', 0.68, leaf('export'), leaf('project')), split('y', 0.62, leaf('tracks'), leaf('loud'))) },
];

export const AudioStudioTool: React.FC<ToolContextProps> = ({ attachedFiles }) => {
  const { t } = useI18n();
  const [theme, setTheme] = useTheme();
  const { value: project, edit: change, reset, rebase, undo, redo, canUndo, canRedo } = useHistory<Project>(EMPTY, renamedSound), tracks = project.tracks;
  const spaces = useSpaces('jpxo_audio_panels2', ship, (k) => k in EDITORS);
  const [name, setName] = useState(''), [sounds, setSounds] = useState<Sound[]>([]);
  const [trackId, setTrackId] = useState(''), [clipId, setClipId] = useState('');
  const [sheet, setSheet] = useState(''), [out, setOut_] = useState<Out>(OUT), [got, setGot] = useState(''), setOut = useCallback((p: Partial<Out>) => { setGot(''); setOut_((v) => ({ ...v, ...p })); }, []), [writing, setWriting] = useState(false), [phone, setPhone] = useState<Record<string, Record<string, unknown>>>({});
  const [snap, setSnap] = useState(true), [loop, setLoop] = useState(false), [playing, setPlaying] = useState(false), [recording, setRecording] = useState(false);
  const [player] = useState(() => new Player());
  const compact = useMedia('(max-width: 900px), (max-height: 520px)'), lying = useMedia('(max-height: 520px) and (orientation: landscape)');
  const root = useRef<HTMLDivElement>(null), input = useRef<HTMLInputElement>(null), recorder = useRef<MediaRecorder | null>(null);
  const { studio: shared, setBusy } = useDaw({
    project, change, deck: player, playing, theme, compact, snap, setSnap, trackId, clipId, choose: useCallback((k: string, c: string) => { setTrackId(k); setClipId(c); }, []), graph: () => { if (compact) { setSheet(''); setPhone((v) => ({ ...v, tracks: { ...v.tracks, strips: true, folds: {} } })); } else spaces.setRoot(reveal(spaces.now.root, 'auto')); },
    rack: (home, dev) => { if (compact) setSheet('rack'); else spaces.setRoot(reveal(spaces.now.root, 'rack')); showIn(home === MASTER ? 'master' : tracks.some((k) => k.id === home) ? 'track' : 'clip', dev); },
    onLay: (pieces) => setSounds((l) => [...l, ...pieces.filter((c, i) => !l.some((x) => x.buffer === c.buffer) && pieces.findIndex((x) => x.buffer === c.buffer) === i).map((c) => ({ id: uid(), name: c.name, buffer: c.buffer }))]),
  }), { track, clip, range, setRange, busy, pick, lay, split: doSplit, remove: doRemove, copy: doCopy } = shared, total = totalOf(tracks), any = tracks.length > 0;
  const now = useRef({ tracks }); now.current = { tracks };

  const held = useRef(project); held.current = project; useLayoutEffect(() => setHome(() => audioBook(held.current, player.clock.t)), [player]);
  useLayoutEffect(() => { player.load(project); }, [player, project]);
  useEffect(() => { player.loop = loop; player.range = range; }, [player, loop, range]);
  useEffect(() => { player.onState = () => setPlaying(player.playing); void player.boot().catch((e) => { console.warn(e); toast('The sound engine could not start', 'bad'); }); return () => { player.onState = () => undefined; recorder.current?.stop(); player.close(); }; }, [player]);
  // An undo can take away what was selected.
  useEffect(() => { if (clipId && !tracks.some((k) => k.clips.some((c) => c.id === clipId))) { setClipId(''); setRange(null); } }, [tracks, clipId, setRange]);

  const openIt = useRef<(id: string) => Promise<void>>(async () => undefined);
  const open = useCallback(async (files: File[], into?: string, at = 0) => {
    setBusy(true); const pieces: Piece[] = []; let when = at;
    for (const g of files) { if (PROJECTS.test(g.name)) { try {
      const kind = await kindOfJpxo(g); if (!kind) throw new Error('it is not a project file'); if (kind === 'image') { toast(`${g.name} is a design and has no sound in it`, 'bad', 5000); continue; } if (kind === 'audio') { await openIt.current(await fromFile(g)); continue; }
      const got = await heardIn(g); if (!got.desk.tracks.some((k) => k.clips.length)) { toast(`${g.name} has no sound in it`, 'bad', 5000); continue; } change((d) => laid(d, got.desk)); setSounds((l) => [...l, ...got.sounds.filter((s) => !l.some((x) => x.buffer === s.buffer)).map((s) => ({ id: uid(), ...s }))]); setName((n) => n || got.name); if (got.lost) toast(`${got.lost} clips have lost their sound`, 'bad', 6000);
    } catch (e) { console.warn(e); toast(`${g.name} could not be opened${e instanceof Error && e.message ? `: ${e.message}` : ''}`, 'bad', 6000); } continue; } try { const f = await soundIn(g), heard = await decodeAudioFile(f), c = pieceOf(g.name.replace(/\.[^.]+$/, ''), heard, into ? when : 0); cameFrom(heard, f); when += c.to; pieces.push(c); } catch (e) { console.warn(e); toast(await mute(g) ? `${g.name} has no sound in it` : t('daw.unreadable', { name: g.name }), 'bad', 5000); } }
    setBusy(false); if (!pieces.length) return; if (!now.current.tracks.length) setName((n) => n || pieces[0].name); lay(pieces, into);
  }, [lay, t, setBusy, change]);
  const all_ = useRef({ sounds, out, name }); all_.current = { sounds, out, name };
  const desk = useProject({
    share: {
      take: () => takeAudio(held.current, all_.current.sounds, all_.current.out, all_.current.name), ready: (_, files) => readyAudio(files), fits: () => true,
      put: (raw) => { const ops = heardAgain(raw), p = under(ops, 'project'); if (p.length) rebase((r) => apply(r, p)); setSounds((l) => apply(l, under(ops, 'sounds'))); setOut_((o) => apply(o, under(ops, 'out'))); setName((n) => apply(n, under(ops, 'name'))); },
    },
    kind: 'audio', name, files: attachedFiles, empty: !any && !sounds.length, live: [project, sounds, out], begin: (f) => { const l = f.filter((x) => /^(audio|video)\//.test(x.type) || SOUND.test(x.name) || PROJECTS.test(x.name)); if (l.length) void open(l); }, pack: () => packAudio(project, sounds, player.clock.t, out),
    load: async (p) => {
      forget(); const b = p?.body as Body | undefined, got = b && (await openAudio(b, p!.files)); if (got?.lost) toast(`${got.lost} clips have lost their sound`, 'bad', 6000);
      return () => { recorder.current?.stop(); player.stop(); setSheet(''); setGot(''); setOut_({ ...OUT, ...b?.out }); setRange(null); setSounds(got?.sounds ?? []); setName(p?.meta.name ?? ''); const k = got?.project.tracks[0]; setTrackId(k?.id ?? ''); setClipId(k?.clips[0]?.id ?? ''); reset(got?.project ?? EMPTY); requestAnimationFrame(() => player.seek(b?.at ?? 0)); };
    },
  }), { pick: pickProject, saveNow, picking } = desk; openIt.current = desk.open;
  const { crowd } = desk, crowd_ = useMemo(() => ({ crowd, place: '' }), [crowd]); useLook(desk, player.clock, clipId || trackId, '');
  // A recording that is still going belongs to the project it was begun in.
  useEffect(() => { if (picking) recorder.current?.stop(); }, [picking]);

  const tone = () => { const ctx = getAudioContext(), sr = ctx.sampleRate, b = ctx.createBuffer(1, sr * 4, sr), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.sin((2 * Math.PI * 440 * i) / sr) * 0.35; lay([pieceOf(t('daw.toneName'), b)]); };
  const record = async () => {
    if (recorder.current) { recorder.current.stop(); return; }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true }), rec = new MediaRecorder(stream), parts: Blob[] = [], at = player.clock.t; recorder.current = rec;
      rec.ondataavailable = (e) => { if (e.data.size) parts.push(e.data); };
      rec.onstop = async () => { stream.getTracks().forEach((x) => x.stop()); recorder.current = null; setRecording(false); player.open = false; player.stop(); try { lay([pieceOf(`${t('daw.record')} ${now.current.tracks.length + 1}`, await decodeAudioFile(new File(parts, 'voice')), at)]); } catch (e) { console.warn(e); } };
      rec.start(); setRecording(true); player.open = true; void player.play(at);
    } catch { recorder.current = null; toast(t('daw.noMic'), 'bad'); }
  };
  const run = useCallback(async () => {
    setWriting(true); setGot(''); try { const r = await write(out, project, range, name); toast(t('daw.exported', { name: r.file, size: formatBytes(r.size) }), 'ok'); setGot(r.word); } catch (e) { console.warn(e); toast('The export did not work', 'bad'); } finally { setWriting(false); }
  }, [out, project, range, name, t]);
  /** Shows the export settings first. Asked for again with them in sight, it writes the file. */
  const wanted = useRef(() => undefined as void); wanted.current = () => { if (!total || writing) return; if (compact) { if (sheet === 'export') void run(); else setSheet('export'); } else if (leavesOf(spaces.now.root).some((l) => l.kind === 'export')) void run(); else if (spaces.list.some((x) => x.id === 'export')) spaces.go('export'); else spaces.setRoot(reveal(spaces.now.root, 'export')); };
  const studio: Studio = { ...shared, sounds, browse: () => input.current?.click(), open: (f, into, at) => void open(f, into, at) };

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement; if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && (e.key === 'o' || e.key === 's')) { e.preventDefault(); if (e.key === 'o') pickProject(true); else void saveNow().then(() => toast('Saved. This also happens by itself.', 'ok')); return; } if (picking || e.altKey || el.closest?.('textarea, select, [contenteditable], input:not([type=range])')) return; if (e.key === 'Escape' && document.querySelector('[popover]:popover-open')) return;
      const mod = e.ctrlKey || e.metaKey, k = e.key.toLowerCase(), slider = !!el.closest?.('input, [role=radiogroup], [role=slider]');
      const does: (() => void) | undefined = mod ? (k === 'z' ? (e.shiftKey ? redo : undo) : k === 'y' ? redo : k === 'b' ? doSplit : k === 'd' ? doCopy : k === 'e' ? () => wanted.current() : undefined)
        : k === ' ' ? (el.closest?.('button:focus-visible') ? undefined : () => player.toggle()) : k === 's' ? doSplit : k === 'l' ? () => setLoop((v) => !v) : k === 'n' ? () => setSnap((v) => !v) : k === 'delete' || k === 'backspace' ? doRemove : k === 'escape' ? () => { setRange(null); setSheet(''); }
          : slider ? undefined : k === 'arrowleft' ? () => player.seek(player.clock.t - (e.shiftKey ? 5 : 0.5)) : k === 'arrowright' ? () => player.seek(Math.min(totalOf(now.current.tracks), player.clock.t + (e.shiftKey ? 5 : 0.5))) : k === 'home' ? () => player.seek(0) : undefined;
      if (does) { e.preventDefault(); does(); }
    };
    window.addEventListener('keydown', key); return () => window.removeEventListener('keydown', key);
  }, [player, undo, redo, doSplit, doCopy, doRemove, setRange, picking, pickProject, saveNow]);

  const back = <IconButton tip={t('daw.skipStart')} disabled={!any} onClick={() => player.seek(0)}><IconPlayerSkipBackFilled size={18} /></IconButton>;
  const play = <button type="button" className="ms-play" aria-label={t(playing ? 'daw.pause' : 'daw.play')} data-tip={compact ? undefined : `${t(playing ? 'daw.pause' : 'daw.play')}  Space`} disabled={!total || recording} onClick={() => player.toggle()}>{playing ? <IconPlayerPauseFilled size={20} /> : <IconPlayerPlayFilled size={20} />}</button>;
  const rec = <button type="button" className={cx('ms-rec', recording && 'is-on')} aria-label={t(recording ? 'au.stopRecording' : 'daw.recordMic')} data-tip={t(recording ? 'au.stopRecording' : 'daw.recordMic')} onClick={() => void record()}>{recording ? <IconPlayerStopFilled size={18} /> : <i />}</button>;
  const round = <IconButton tip={t('daw.loop')} keys={compact ? undefined : 'L'} on={loop} onClick={() => setLoop(!loop)}><IconRepeat size={19} /></IconButton>;
  const key = (label: string, icon: React.ReactNode, on: () => void, off = false, lit?: boolean) => <button key={label} type="button" className={cx(lit && 'is-on')} aria-pressed={lit} disabled={off} onClick={on}>{icon}<span>{label}</span></button>;
  const said = useSelectionText(studio);
  const hello = <div className="ms-hello">
    <button type="button" className="ms-tray" onClick={() => input.current?.click()}><svg aria-hidden><rect x="1.5" y="1.5" rx="11" /></svg><IconFileMusic size={24} /><span>{t(busy ? 'au.rendering' : 'daw.openFile')}</span></button>
    <div><button type="button" className={cx('ms-btn', recording && 'is-hot')} onClick={() => void record()}><IconMicrophone size={18} />{t(recording ? 'au.stopRecording' : 'daw.recordMic')}</button><button type="button" className="ms-btn" onClick={tone}><IconWaveSine size={18} />{t('daw.addTone')}</button></div>
  </div>;
  /** On a phone one editor opens at a time, next to the tracks. */
  const view = (id: string, w: number, h: number) => ({ id, opt: phone[id] ?? {}, set: (p: Record<string, unknown>) => setPhone((v) => ({ ...v, [id]: { ...v[id], ...p } })), w, h });
  const strips = !!phone.tracks?.strips, show = (id: string) => { if (id === 'auto') { if (!strips) setSheet(''); setPhone((v) => ({ ...v, tracks: { ...v.tracks, strips: !strips, folds: {} } })); return; } setSheet(sheet === id ? '' : id); if (!clip && id !== 'mixer' && id !== 'loud' && !(id in OWN)) { const k = track?.clips.length ? track : tracks.find((x) => x.clips.length); if (k) pick(k.id, k.clips[0].id); } };

  return (
    <CrowdContext.Provider value={crowd_}><UndoContext.Provider value={compact && any ? { undo, redo, canUndo, canRedo } : null}><StudioContext.Provider value={studio}><WorksContext.Provider value={soundWorks(studio)}><DeskContext.Provider value={{ project, set: (p) => change((v) => ({ ...v, set: { ...v.set, ...p } })), name, setName, range, out, setOut, busy: writing, got, run: () => void run() }}>
      <div ref={root} className={cx('ms', 'is-audio', compact && 'is-compact')} data-theme={theme} style={{ '--hue': HUE.green } as React.CSSProperties} onWheel={(e) => { const row = (e.target as Element).closest('.pn-tools, .ms-keys, .pn-spaces'); if (row && !e.deltaX) row.scrollLeft += e.deltaY; }} onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); if (e.dataTransfer.files.length) void open([...e.dataTransfer.files]); }}>
        <input ref={input} type="file" accept={HEARS} multiple hidden onChange={(e) => { if (e.target.files?.length) void open([...e.target.files]); e.target.value = ''; }} />
        <TopBar id="audio-studio" name="Audio Studio" project={name} onProject={setName} theme={theme} onTheme={setTheme} undo={undo} redo={redo} canUndo={canUndo} canRedo={canRedo} desk={<ProjectButton desk={desk} words={!compact} />} middle={compact ? undefined : <SpaceTabs spaces={spaces} />}>
          <button type="button" className="ms-btn is-main" disabled={!total || busy || writing} onClick={() => wanted.current()}><IconDownload size={18} />{writing ? 'Mixing…' : 'Export'}</button>
        </TopBar>
        {compact ? <>
          {any ? <PhoneStage editors={EDITORS} open={sheet} onClose={() => setSheet('')} view={view} wide={lying} /> : <section className="ms-panel pn-phone">{hello}</section>}
          <section className="ms-panel ms-deck"><div>{back}{play}{rec}{round}<Time player={player} total={total} /><Out player={player} /></div></section>
          <nav className="ms-keys">{[...SHELF, ...Object.keys(OWN)].map((id) => { const e = EDITORS[id]; return key(e.name, <e.icon size={22} />, () => show(id), !any, any && (id === 'auto' ? strips : sheet === id)); })}</nav>
        </> : <>
          <div className="pn-stage">{any ? <Panes key={spaces.now.id} root={spaces.now.root} onRoot={spaces.setRoot} editors={EDITORS} hue={HUE.green} /> : <section className="ms-panel">{hello}</section>}</div>
          <section className="ms-panel ms-deck"><div><p className="au-now">{said || clip?.name || track?.name}</p></div><div>{back}{play}{rec}{round}<Time player={player} total={total} /></div><div><Out player={player} /></div></section>
        </>}
        {picking && <ProjectPicker desk={desk} title="Audio projects" />}<Reading /><MenuHost />
      </div>
    </DeskContext.Provider></WorksContext.Provider></StudioContext.Provider></UndoContext.Provider></CrowdContext.Provider>
  );
};

/** The master's level, always in sight. */
const Out: React.FC<{ player: Player }> = ({ player }) => {
  const ref = useRef<HTMLDivElement>(null), v = useRef([-90, -90]);
  useEffect(() => { let id = 0; const go = () => { const p = player.rig?.tap?.peaks() ?? [0, 0]; p.forEach((x, i) => { v.current[i] = Math.max(toDb(x), v.current[i] - 0.8); const el = ref.current?.children[i] as HTMLElement | undefined; if (el) { el.style.setProperty('--v', String(clamp((v.current[i] + 60) / 63, 0, 1))); el.dataset.hot = v.current[i] > -0.1 ? 'yes' : ''; } }); id = requestAnimationFrame(go); }; go(); return () => cancelAnimationFrame(id); }, [player]);
  return <div ref={ref} className="au-out" aria-hidden><i /><i /></div>;
};

Object.assign(AudioStudioTool, { studio: true });
