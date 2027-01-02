import React, { Suspense, lazy, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { IconArrowsLeftRight, IconAdjustments, IconAspectRatio, IconBrush, IconPlus, IconChartHistogram, IconChevronLeft, IconColorFilter, IconCopy, IconDownload, IconGauge, IconKeyframes, IconLetterT, IconMathFunction, IconTypography, IconMoon, IconPlug, IconResize, IconSlice, IconSparkles, IconMovie, IconStack2, IconSun, IconTrash, IconVolume } from '@tabler/icons-react';
import type { ToolContextProps } from '../../types/tool';
import { HUE } from '../../app/ToolIcon';
import { useTheme } from '../../app/theme';
import { cx, toast } from '../../ui';
import { decodeAudioFile, encodeWavBlob } from '../../utils/audioCore';
import { triggerDownload } from '../../utils/format';
import { putKey, type Fn, type Key } from '../media/keys';
import { Mini, touch } from './Mini';
import { DRAW, drawing, isDraw, others, stampOf, tell, useDrawing } from './drawing';
import { onFonts } from '../../studio/fonts';
import { lettered, remeasure } from './words';
import { IconButton, TopBar, UndoContext, uid, useHistory, useMedia } from '../media/kit';
import { MenuHost } from '../media/Ctx';
import { Panes, SpaceTabs, leavesOf, reveal, useSpaces, type Editor, type Space } from '../media/panes';
import { PhoneStage } from '../media/Phone';
import { Sideways } from '../media/Sideways';
import { ProjectButton, ProjectPicker } from '../media/Projects';
import { CrowdContext, useLook } from '../media/Others';
import { fromFile, useProject } from '../media/vault';
import { loadAsset } from './assets';
import { keptOf, missing, openVideo, packVideo, type Body } from './keep';
import { Library, fits } from './share';
import { apply, under } from '../media/merge';
import { Reading } from '../media/Reading';
import { PROJECTS, heardIn, kindOfJpxo, laid } from '../media/jpxo';
import { HEARS, PICKS, SUBTITLES, opened, opens, subtitles } from '../media/open';
import { Engine } from './engine';
import { setHome } from '../media/links';
import { videoBook } from './book';
import { copiedLine, emptyLike, foldItem, foldPart, freshName, lineAssets, lineNamed, lineUsed, pictured, projectOf, renamedLines, sameTop, stuck, timeIn, unfold, withLine, withoutLine, writeIn, type Look } from './lines';
import { ExportRun, OUT, type Out } from './Export';
import type { ClipTab } from './Inspector';
import { TABS, type LibraryTab } from './Library';
import { layerOf, TEXT_STYLES, BLANK, PLAIN, endOf, inside, lifted, isTall, setOf, sizeOf, exact, lengthOf, newAudio, newClip, listOf, withNode, marked, mergedAll, placesOf, removed, split, still, valueOf, wholeOf, type Whole, type Asset, type AudioItem, type Clip, type Item, type Layer, type Project, type Selection, type TextItem } from './model';
import { PeekSync } from './colour';
import { NodeCrumb, NodeTools } from './NodeTools';
import { LayerTray } from './NodeGraph';
import { AUDIO, COLOUR, EDITORS, asNodes, besidePlayer, mended, renewed, ship } from './panels';
import { isNamed, newNode, partsOf, type ColourNode } from './nodes';
import { FIRE_SETS, handheld, ignite, type FireSet } from './fire/presets';
import { WATER_SETS } from './water/presets';
import { room } from './graph';
import { Reels, carried, deskOf, filmed, itemOf, pieceOf, tidy } from './sound';
import { StudioContext as AudioContext, showIn, type Studio as AudioStudio } from '../audio/studio';
import { useDaw } from '../audio/useDaw';
import { MASTER, bounced, type Project as Desk } from '../audio/mixer';
import type { Suit, Worn } from './suit';
import { StudioContext, type ColourView, type Still, type Studio } from './studio';
import { DRAG_TYPE } from './Timeline';
import { WorksContext, type Works } from '../media/formulas';
import { soundWorks } from '../audio/book';
import { withFns } from '../../studio/book';
import { sheetLines } from '../../studio/works';
import { keyed, poseDoc } from '../../studio/time';
import type { Doc } from '../../studio/model';

const DrawHost = lazy(() => import('./Sketch').then((m) => ({ default: m.DrawHost })));
/** Editors that need more height than the space over the timeline when a phone lies on its side. */
const onAll = (p: Project, id: string, on: <T extends Layer>(c: T) => T): Project => (id === 'whole' ? { ...p, whole: on(wholeOf(p)) } : { ...p, clips: p.clips.map(on), texts: p.texts.map(on) });
const BIG = new Set([...COLOUR, 'effects', ...AUDIO, 'curves', 'scopes', 'project', 'export']);
/** Scrolls the row of keys to the one that is open. */
const inView = (el: HTMLElement | null) => el?.scrollIntoView({ block: 'nearest', inline: 'center' });
/** What a studio of its own brings that is made of this one: its name, its panels and what it begins with. */
export interface Own { id: string; name: string; hue: string; /** Its own light or dark. */ theme?: { key: string; first: 'light' | 'dark' }; className: string; /** Sets of workspaces. Which one counts is said by `now`, and there are always as many. */ layouts: { id: string; spaces: () => Space[] }[]; now: string; editors: Record<string, Editor>; /** The panel that stays on a phone, and the one below it. */ main: string; rest: string; untitled: string; /** Panels that do not need the finished picture. */ blind: string[]; /** The nodes of the picture that a new project begins with. */ start: () => ColourNode[]; /** Pictures as they began. */ untouched: WeakSet<object>; /** More keys for the row on a phone. */ Keys: React.FC<{ sheet: string; open: (id: string, p?: Record<string, unknown>) => void }>; /** Stands at the top, before the export. */ pick?: React.ReactNode; /** Works along without being seen. */ Inside?: React.FC; /** Files that it takes for itself. */ takes?: { picks: string; is: (files: File[]) => boolean; take: (files: File[]) => Promise<void> } }
const FILM: Suit = { id: 'video-studio', name: 'Jepixo Kinora', kind: 'video', hue: HUE.red, untitled: 'Untitled video', projects: 'Video projects', store: 'jpxo_video_panels8', editors: EDITORS, ship, main: 'player', rest: 'timeline', timed: true };
const bareHands = (): Worn => ({}), fresh_ = (suit: Suit) => suit.begin?.(BLANK) ?? { project: BLANK, open: '' };
export const VideoStudioTool: React.FC<ToolContextProps & { own?: Own }> = (p) => <Film {...p} suit={FILM} />;
/** The studio itself. With `own` it is still about films and scenes, with other panels in front; in another suit it is about something else. */
export const Film: React.FC<ToolContextProps & { own?: Own; suit: Suit }> = ({ attachedFiles, own, suit }) => {
  const untitled = own?.untitled ?? suit.untitled, editors = own?.editors ?? suit.editors, takes = own?.takes, hue = own?.hue ?? suit.hue, [first] = useState(() => fresh_(suit)), useSuit = suit.use ?? bareHands;
  const [theme, setTheme] = useTheme(own?.theme);
  /* The whole project with every timeline in it. `project` is the timeline on the table: the main one, or one that was opened. */
  const { value: root, edit: writeRoot, reset, rebase, undo: undoRoot, redo: redoRoot, canUndo, canRedo } = useHistory<Project>(first.project, (made, was) => { const p = renamedLines(made, was); return suit.after?.(p) ?? p; });
  const [path, setPath] = useState<string[]>(first.open ? [first.open] : []), [looks, setLooks] = useState<Map<string, Look>>(new Map()), trail = useMemo(() => { const l = path.map((id) => root.lines?.find((x) => x.id === id)), gone = l.findIndex((x) => !x); return (gone < 0 ? l : l.slice(0, gone)).map((x) => x!); }, [path, root.lines]);
  const inLine = trail.at(-1), opened_ = inLine?.id ?? '', project = inLine?.project ?? root, openRef = useRef(opened_), rootRef = useRef(root); openRef.current = opened_; rootRef.current = root;
  const write = useCallback((fn: (p: Project) => Project, tag?: string) => { const id = openRef.current; writeRoot((r) => writeIn(r, id, fn), tag && `${id}${tag}`); }, [writeRoot]);
  const stepped = useRef(false), undo = useCallback(() => { stepped.current = true; undoRoot(); }, [undoRoot]), redo = useCallback(() => { stepped.current = true; redoRoot(); }, [redoRoot]);
  const [assets, setAssets] = useState<Asset[]>([]);
  const [name, setName] = useState(untitled);
  const [sel, setSel] = useState<Selection>(null);
  const [sheet, setSheet] = useState(''), [phone, setPhone] = useState<Record<string, Record<string, unknown>>>({});
  const [plainSet] = useState(() => [{ id: '', spaces: suit.ship }]), sets = own?.layouts ?? plainSet; /* There are always as many sets as there were at first. */ // eslint-disable-next-line react-hooks/rules-of-hooks
  const all3 = sets.map((x) => useSpaces(own ? `jpxo_3d_${x.id}` : suit.store, x.spaces, (k) => k in editors, own ? undefined : mended, own ? undefined : renewed)), spaces = all3[Math.max(0, sets.findIndex((x) => x.id === own?.now))], [snap, setSnap] = useState(true);
  const [colour, setView] = useState<ColourView>({ node: '', board: 'nodes', view: '', shape: '', tool: '', curve: 'y', peek: 0, before: false, window: false, size: 0.06 }), [stills, setStills] = useState<Still[]>([]), setColour = useCallback((p: Partial<ColourView>) => setView((v) => ({ ...v, ...p, ...(p.board === 'comp' && { board: 'nodes' as const }) })), []);
  const [playing, setPlaying] = useState(false), [loop, setLoop] = useState(false), [chessBy, setChess] = useState<boolean>(), [quality, setQuality] = useState(1);
  const [busy, setBusy] = useState(false), [recording, setRecording] = useState(false), [exporting, setExporting] = useState(false), [out, setOut_] = useState<Out>(OUT), setOut = useCallback((p: Partial<Out>) => setOut_((v) => ({ ...v, ...p })), []);
  const [reels] = useState(() => new Reels()), [engine] = useState(() => new Engine(reels)), read = useSyncExternalStore(reels.sub, reels.count);
  /** Sounds that belong to a clip follow it through every change. */
  const edit = useCallback((fn: (p: Project) => Project, tag?: string) => write((p) => tidy(p, fn(p)), tag), [write]);
  useEffect(() => { engine.quality = quality; if (!engine.playing) engine.draw(); }, [engine, quality]);
  const compact = useMedia('(max-width: 900px), (max-height: 520px)'), lying = useMedia('(max-height: 520px) and (orientation: landscape)');
  const [shelves] = useState((): Studio['shelves'] => new Map()), mediaIn = useRef<HTMLInputElement>(null), audioIn = useRef<HTMLInputElement>(null);
  const shaped = useRef(false), recorder = useRef<MediaRecorder | null>(null);
  /** The files and the timelines that may go into the one on the table. Only `assets` are files. */
  const items = useMemo(() => [...assets.filter((a) => !missing.has(a)), ...lineAssets(root, opened_, looks)], [assets, root, opened_, looks]), byId = useMemo(() => new Map(items.map((a) => [a.id, a])), [items]);
  const total = endOf(project), tall = isTall(project);
  const now = useRef({ project, sel, byId, assets }); now.current = { project, sel, byId, assets };

  /** The sound of the video as the audio studio knows it, and its changes on their way back. */
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const desk = useMemo(() => suit.desk?.(root, byId) ?? deskOf(project, reels, byId), [suit, suit.desk && root, project, reels, byId, read]);
  const change = useCallback((fn: (d: Desk) => Desk, tag?: string) => suit.desk ? writeRoot((r) => { const a = suit.desk!(r, now.current.byId), b = fn(a); return a === b ? r : suit.desked!(r, a, b); }, tag && `au${tag}`) : write((p) => { const a = deskOf(p, reels, now.current.byId), b = fn(a); return a === b ? p : tidy(p, carried(p, a, b, reels), true); }, tag && `au${tag}`), [write, writeRoot, suit, reels]);
  useEffect(() => { reels.onMade = (a) => setAssets((l) => (l.some((x) => x.id === a.id) ? l : [...l, a])); reels.onPeaks = (id, peaks) => { if (rootRef.current.lines?.some((x) => x.id === id)) setLooks((m) => new Map(m).set(id, { ...m.get(id), peaks })); else setAssets((l) => l.map((x) => (x.id === id ? { ...x, peaks } : x))); }; }, [reels]);
  useEffect(() => { if (suit.timed) void reels.want(project, byId, false, [root, ...(root.lines ?? []).map((l) => l.project)].filter((p) => p !== project)).catch((e) => console.warn(e)); }, [reels, project, byId, root, suit]);
  const held = useRef({ project, byId }); held.current = { project, byId }; useLayoutEffect(() => setHome(() => videoBook(held.current.project, held.current.byId, engine.clock.t)), [engine]);
  useLayoutEffect(() => { engine.load(project, byId, desk); }, [engine, project, byId, desk]);
  /** Where the playhead was in each timeline. */ const times = useRef(new Map<string, number>()), openWas = useRef('');
  useLayoutEffect(() => {
    if (openWas.current === opened_) return; openWas.current = opened_; shapeWas.current = tall; setSel(null); setSheet(''); setRange(null); setColour({ node: '', view: '', shape: '', tool: '', peek: 0, before: false });
    engine.seek(Math.min(times.current.get(opened_) ?? 0, total));
  // Only when another timeline is on the table.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [opened_, engine]);
  /** Puts a timeline on the table. No ids at all means the main one. */
  const goTo = useCallback((ids: string[], at?: number) => { if (recorder.current) { toast('Stop the recording first'); return; } engine.pause(); times.current.set(openRef.current, engine.clock.t); if (at !== undefined) times.current.set(ids.at(-1) ?? '', at); setPath(ids); }, [engine]);
  // Timelines get new pictures once they have been left alone for a moment.
  const drawnOf = useRef(new Map<string, Project>()); useEffect(() => {
    const due = root.lines?.filter((l) => l.id !== opened_ && drawnOf.current.get(l.id) !== l.project) ?? []; if (!due.length || playing || exporting || !suit.timed) return; let on = true;
    const timer = setTimeout(async () => { const all = new Map([...assets, ...lineAssets(root)].map((a) => [a.id, a])); for (const l of due) { if (!on) return; const got = await pictured(l, all, reels, () => on).catch((e) => { console.warn(e); return {} as Look; }); if (!got || !on) return; drawnOf.current.set(l.id, l.project); setLooks((m) => new Map(m).set(l.id, { peaks: m.get(l.id)?.peaks, ...got })); } }, 900);
    return () => { on = false; clearTimeout(timer); };
  }, [root, opened_, playing, exporting, assets, reels, suit]);
  // Undo and redo show the timeline they changed.
  const rootWas = useRef(root); useEffect(() => {
    const was = rootWas.current; rootWas.current = root; if (!stepped.current || was === root) return; stepped.current = false; const id = openRef.current, changed = (x: string) => projectOf(root, x) !== projectOf(was, x);
    if (id ? changed(id) : !sameTop(root, was)) return; const l = root.lines?.filter((x) => was.lines?.some((y) => y.id === x.id) && changed(x.id)) ?? [], deep = l.find((x) => !l.some((y) => y !== x && x.project.clips.some((c) => c.asset === y.id)));
    if (deep) goTo([deep.id]); else if (id && !sameTop(root, was)) goTo([]);
  }, [root, goTo]);
  const calm = useRef(!!own);
  useEffect(() => { engine.onState = () => setPlaying(engine.playing); const boot = () => void engine.boot().catch((e) => { console.warn(e); toast('The mixer could not start, so clips play without plugins', 'bad'); }); /* A studio for pictures shows itself first. */ let soon = 0; if (calm.current) soon = window.setTimeout(boot, 2500); else boot(); return () => { clearTimeout(soon); engine.onState = () => undefined; recorder.current?.stop(); engine.dispose(); now.current.assets.forEach((a) => URL.revokeObjectURL(a.url)); }; }, [engine]);
  useEffect(() => { engine.loop = loop; }, [engine, loop]);
  // Once something is cut out, black would hide whether it worked.
  const chess = chessBy ?? [...project.clips, ...project.texts, wholeOf(project)].some((x) => x.nodes?.some((n) => n.alpha) || x.comp?.some((n) => n.alpha || n.fx || n.kind)); useEffect(() => { engine.chess = chess; if (!engine.playing) engine.draw(); }, [engine, chess]);
  useEffect(() => { const again = () => { remeasure(); if (!engine.playing) engine.draw(); }; void document.fonts.ready.then(again); if (project.texts.length) void lettered(project.texts).then(again); return onFonts(again); }, [engine, project.texts]);
  // An undo can take away what was selected.
  useEffect(() => { if (sel && sel.kind !== 'whole' && !(sel.kind === 'text' ? project.texts : sel.kind === 'audio' ? project.audios : project.clips).some((x) => x.id === sel.id)) setSel(null); }, [project, sel]);
  useEffect(() => { if (!compact) setSheet(''); }, [compact]);
  // The two main workspaces follow the shape of the video. Any other one is left alone.
  const shapeWas = useRef<boolean | null>(null), space = spaces.now.id, { go } = spaces;
  useEffect(() => { if (!suit.timed || !project.clips.length || shapeWas.current === tall) return; shapeWas.current = tall; if (space === (tall ? 'wide' : 'tall') && spaces.list.some((x) => x.id === (tall ? 'tall' : 'wide'))) go(tall ? 'tall' : 'wide'); }, [project.clips.length, tall, space, go, spaces.list, suit]);

  const setOn = useCallback((id: string, p: Record<string, unknown>) => setPhone((v) => ({ ...v, [id]: { ...v[id], ...p } })), []);
  /** Shows a shelf of the library: on a phone over the timeline, otherwise in the library used last, unless one shows it already. */
  const openTab = useCallback((t: LibraryTab) => { if (compact) { if (t === 'effects') { setSheet('effects'); return; } setOn('library', { tab: t }); setSheet('library'); return; } const all = [...shelves.values()]; if (!all.some((x) => x.tab === t)) all.at(-1)?.show(t); }, [compact, setOn, shelves]);
  const select = useCallback((s: Selection) => { setSel(s); if (s?.kind === 'cut') openTab('transitions'); else setSheet((v) => (AUDIO.includes(v) || (s && ['props', 'effects', 'curves', 'scopes', ...COLOUR].includes(v)) || isDraw(v) ? v : '')); }, [openTab]);

  /** Puts something from the library on the timeline: a clip at the cut nearest to `at`, a sound right at it. */
  const place = useCallback((list: Asset[], at = engine.clock.t, over = false, /** A track of the audio studio. */ track?: string) => {
    const bare = list.filter((a) => a.line && !a.duration); if (bare.length) { toast(`${bare[0].name} is still empty. Open it and put something in first.`); list = list.filter((a) => !bare.includes(a)); }
    let from = at; const films = list.filter((a) => a.kind !== 'audio').map((a) => newClip(a, setOf(now.current.project).still)).map((c): Clip => { if (!over) return c; const x = { ...c, over: from, scale: 0.5 }; from += lengthOf(c); return x; }); let when = at; const sounds = list.filter((a) => a.kind === 'audio').map((a) => { const s = { ...newAudio(a, when), track }; when += a.duration; return s; });
    if (!films.length && !sounds.length) return; if (suit.place) { edit((p) => suit.place!(p, list)); return; }
    const first = list.find((a) => a.kind !== 'audio'), fresh = !now.current.project.clips.length && first && !shaped.current && !openRef.current; if (fresh) shaped.current = true;
    edit((p) => {
      const spots = placesOf(p.clips); const next = spots.find((x) => at < (x.start + x.end) / 2), i = next ? p.clips.indexOf(next.clip) : p.clips.length;
      return { ...p, aspect: fresh ? (first.h > first.w * 1.1 ? '9:16' : first.w > first.h * 1.1 ? '16:9' : '1:1') : p.aspect, clips: [...p.clips.slice(0, i), ...films, ...p.clips.slice(i)], audios: [...p.audios, ...sounds] };
    });
    setSel(films[0] ? { kind: 'clip', id: films[0].id } : { kind: 'audio', id: sounds[0].id });
  }, [edit, engine, suit]);

  /** A see-through picture as large as the video that holds a 3D scene. */
  const scened = async (long?: number) => { const [{ blank }, { startNodes, untouched }] = await Promise.all([import('./blank'), import('./mesh/start')]), p = now.current.project, { w, h } = sizeOf(p, 1080), set_ = setOf(p), asset = blank(w, h, exact(set_.fps), 'Scene'), nodes = room(startNodes()), clip: Clip = { ...newClip(asset), to: long ?? 250 / exact(set_.fps), scale: 1, nodes }; untouched.add(nodes); return { asset, clip }; };
  const solid = (bare = false) => void scened(bare ? undefined : 10).then(({ asset, clip }) => { engine.pause(); setAssets((l) => [...l, asset]); const c = bare || !now.current.project.clips.length ? clip : { ...clip, over: Math.max(0, engine.clock.t) }; if (bare) { shaped.current = true; reset(mergedAll({ ...BLANK, clips: [c] })); } else { edit((q) => ({ ...q, clips: [...q.clips, c] })); setSel({ kind: 'clip', id: c.id }); studioRef.current?.show('view3d'); } }).catch((e) => { console.warn(e); toast('The 3D scene could not be made', 'bad'); }), studioRef = useRef<Studio | null>(null);
  const worn = useRef<Worn>({}), /** What there is before anything is done. */ blank = useRef(first.project), openIt = useRef<(id: string) => Promise<void>>(async () => undefined);
  /** Projects of the studios: a video opens, and the tracks of a sound project go under this one. A design is left for the library. */
  const projects = useCallback(async (files: File[]) => {
    const rest: File[] = []; for (const f of files) {
      if (!PROJECTS.test(f.name)) { rest.push(f); continue; } setBusy(true);
      try {
        const kind = await kindOfJpxo(f); if (kind === 'image') { rest.push(f); continue; } if (!kind) throw new Error('it is not a project file');
        if (kind === suit.kind || (kind === 'video' && !suit.timed)) { await openIt.current(await fromFile(f)); continue; }
        const got = await heardIn(f), more = filmed(await bounced(got.desk)); change((d) => laid(d, more)); got.sounds.forEach((s) => reels.home(s.buffer, s.name, false)); setName((n) => (n === untitled ? got.name || n : n)); if (got.lost) toast(`${got.lost} clips have lost their sound`, 'bad', 6000); else toast(`The tracks of ${got.name || f.name} are on the timeline`, 'ok');
      } catch (e) { console.warn(e); toast(`${f.name} could not be opened${e instanceof Error && e.message ? `: ${e.message}` : ''}`, 'bad', 6000); } finally { setBusy(false); }
    } return rest;
  }, [change, reels]);
  /** Reads files into the library and, if asked, onto the timeline. */
  const take = useCallback(async (given: File[], put: boolean) => {
    if (takes?.is(given)) { await takes.take(given); return []; }
    const files = given.some((f) => PROJECTS.test(f.name)) ? await projects(given) : given;
    const subs = files.filter((f) => SUBTITLES.test(f.name)), good = files.filter(opens), no = files.filter((f) => !opens(f) && !subs.includes(f)); if (no.length) toast(`These cannot be opened here: ${no.map((f) => f.name).slice(0, 3).join(', ')}`, 'bad', 5000);
    for (const f of subs) { const l = subtitles(await f.text()); if (!l.length) { toast(`${f.name} has no lines in it`, 'bad', 5000); continue; } edit((p) => ({ ...p, texts: [...p.texts, ...l.map((x): TextItem => ({ ...TEXT_STYLES.find((q) => q.name === 'Caption')!.style, id: uid(), text: x.text, start: x.from, duration: x.to - x.from }))] })); toast(`${l.length} subtitles are on the timeline`); }
    if (!good.length) return []; setBusy(true); const done: Asset[] = [];
    for (const g of good) for (const f of await opened(g).catch((e: unknown) => { console.warn(e); toast(`${g.name} could not be opened${e instanceof Error && e.message ? `: ${e.message}` : ''}`, 'bad', 6000); return [] as File[]; })) {
      try { const late: Partial<Asset> = {}; let id = ''; const a = await loadAsset(f, (patch) => { if (id) setAssets((l) => l.map((x) => (x.id === id ? { ...x, ...patch } : x))); else Object.assign(late, patch); }); id = a.id; done.push(a); setAssets((l) => [...l, { ...a, ...late }]); }
      catch (e) { console.warn(e); toast(`${f.name} could not be opened in this browser`, 'bad', 5000); }
    }
    setBusy(false); if (!done.length) return done;
    if (!now.current.project.clips.length && !now.current.project.audios.length) setName((n) => (n === untitled ? done[0].name : n));
    if (put) place(done); if (!compact) openTab(done.some((a) => a.kind !== 'audio') ? 'media' : 'audio'); return done;
  }, [place, compact, openTab, projects, takes]);

  const [library] = useState(() => new Library(reels, (id, patch) => setAssets((l) => l.map((a) => (a.id === id ? { ...a, ...patch } : a))))), all_ = useRef({ assets, stills, out, name }); all_.current = { assets, stills, out, name };
  const desk_ = useProject({
    share: {
      take: () => { const { assets: l, ...x } = all_.current, { files, ...kept } = keptOf(l, reels); return { body: { v: 1, project: rootRef.current, shaped: shaped.current, ...kept, ...x }, files }; }, fits,
      ready: (ops, files) => library.ready(all_.current.assets, ops, files),
      put: (ops) => {
        const p = under(ops, 'project'); if (p.length) rebase((r) => apply(r, p)); others.put(ops); setAssets((l) => library.put(l, ops)); setStills((l) => apply(l, under(ops, 'stills'))); setOut_((o) => apply(o, under(ops, 'out'))); setName((n) => apply(n, under(ops, 'name'))); shaped.current = apply(shaped.current, under(ops, 'shaped'));
      },
    },
    kind: suit.kind, slot: own?.id, fresh: own && (() => void solid(true)), name, files: attachedFiles, empty: (!assets.length && !root.texts.length && (!suit.timed ? root === blank.current : !root.lines)) || (!!own && !root.texts.length && !root.lines && assets.length === 1 && root.clips.length === 1 && own.untouched.has(root.clips[0].nodes ?? root)), live: [root, stills, out, assets.map((a) => a.id + (a.hidden ? '-' : '') + (a.peaks ? '~' : '') + (a.name + a.duration) + stampOf(a)).join()],
    takes: (x) => opens(x) || SUBTITLES.test(x.name), begin: (f) => void take(f, true), pack: () => packVideo(root, assets, stills, shaped.current, reels, engine.cover(), opened_ ? times.current.get('') ?? 0 : engine.clock.t, out),
    load: async (p) => {
      const begun = !p && own ? await scened() : undefined, b = p?.body as Body | undefined, got = b && (await openVideo(b, p!.files, (id, patch) => setAssets((l) => l.map((a) => (a.id === id ? { ...a, ...patch } : a))))); if (got?.lost.length) toast(`Missing from this project: ${got.lost.slice(0, 3).join(', ')}`, 'bad', 6000);
      return () => { const put = suit.begin?.(b?.project ?? BLANK) ?? { project: b?.project ?? (begun ? { ...BLANK, clips: [begun.clip] } : BLANK), open: '' }; worn.current.clear?.(); recorder.current?.stop(); engine.clear(b?.at ?? 0); times.current = new Map([['', b?.at ?? 0]]); setPath(put.open ? [put.open] : []); library.reset(); setLooks(new Map()); drawnOf.current.clear(); now.current.assets.forEach((a) => URL.revokeObjectURL(a.url)); reels.reset(got?.made ?? []); shaped.current = b?.shaped ?? false; shapeWas.current = null; setSel(null); setSheet(''); setExporting(false); setOut_({ ...OUT, ...b?.out }); setRange(null); setColour({ node: '', view: '', shape: '', tool: '', peek: 0, before: false }); setAssets(got?.assets ?? (begun ? [begun.asset] : [])); setStills(b?.stills ?? []); setName(p?.meta.name ?? untitled); { const now_ = mergedAll(put.project); if (!b) blank.current = now_; reset(now_); } got?.start(); };
    },
  }), { pick: pickProject, saveNow } = desk_; openIt.current = desk_.open;
  const where = trail.at(-1)?.id ?? '', { crowd } = desk_, crowd_ = useMemo(() => ({ crowd, place: where }), [crowd, where]); useLook(desk_, engine.clock, sel?.id ?? '', where);
  // A recording that is still going belongs to the project it was begun in.
  useEffect(() => { if (desk_.picking) recorder.current?.stop(); }, [desk_.picking]);

  const patchIn = <T extends { id: string }>(l: T[], id: string, patch: Partial<T>) => l.map((x) => (x.id === id ? { ...x, ...patch } : x));
  const onClip = (id: string, patch: Partial<Clip>, tag?: string) => edit((p) => ({ ...p, clips: patchIn(p.clips, id, patch) }), tag && `${id}${tag}`);
  const onText = (id: string, patch: Partial<TextItem>, tag?: string) => edit((p) => ({ ...p, texts: patchIn(p.texts, id, patch) }), tag && `${id}${tag}`);
  const onAudio = (id: string, patch: Partial<AudioItem>, tag?: string) => edit((p) => ({ ...p, audios: patchIn(p.audios, id, patch) }), tag && `${id}${tag}`);
  const onProject = (patch: Partial<Project>, tag?: string) => { if (patch.aspect && !openRef.current) shaped.current = true; edit((p) => ({ ...p, ...patch }), tag); };
  const addText = (style: Omit<TextItem, 'id' | 'start' | 'duration'>) => { const id = uid(); edit((p) => ({ ...p, texts: [...p.texts, { ...style, id, start: Math.min(engine.clock.t, Math.max(0, endOf(p) - 0.5)), duration: 3 }] })); setSel({ kind: 'text', id }); if (compact) setSheet(style.sticker ? '' : 'props'); };
  const doSplit = useCallback(() => { const next = split(now.current.project, now.current.sel, engine.clock.t); if (!next) { toast('Put the playhead inside a clip to split it'); return; } edit(() => next.project); setSel(next.sel); }, [edit, engine]);
  const doRemove = useCallback(() => { const s = now.current.sel; if (!s) return; if (s.kind === 'whole') edit((p) => ({ ...p, whole: undefined })); else edit((p) => removed(p, s)); setSel(null); setSheet(''); }, [edit]);
  const doCopy = useCallback(() => {
    const s = now.current.sel; if (!s || s.kind === 'cut' || s.kind === 'whole') return; const id = uid(), again = <T extends { id: string }>(l: T[], change: (x: T) => T) => l.flatMap((x) => (x.id === s.id ? [x, change(x)] : [x]));
    edit((p) => (s.kind === 'clip' ? { ...p, clips: again(p.clips, (c) => ({ ...c, id, ...(c.over !== undefined && { over: c.over + lengthOf(c) }) })) } : s.kind === 'text' ? { ...p, texts: again(p.texts, (x) => ({ ...x, id, start: x.start + x.duration })) } : { ...p, audios: again(p.audios, (a) => ({ ...a, id, start: a.start + a.to - a.from })) })); setSel({ kind: s.kind, id });
  }, [edit]);
  /** Takes away everything of the clip before or after the playhead. */
  const cutOff = useCallback((side: 'left' | 'right') => {
    const { project: p, sel: s } = now.current, t = engine.clock.t, cut = split(p, s, t); if (!cut?.sel) { toast('Put the playhead inside a clip to trim it'); return; }
    const kind = cut.sel.kind as 'clip' | 'text' | 'audio', list = kind === 'clip' ? cut.project.clips : kind === 'text' ? cut.project.texts : cut.project.audios, half = list.findIndex((x) => x.id === cut.sel!.id), first = list[half - 1], kept = side === 'left' ? cut.sel : { kind, id: first.id };
    edit(() => removed(cut.project, side === 'left' ? { kind, id: first.id } : cut.sel)); setSel(kept); if (side === 'left' && kind === 'clip' && (list[half] as Clip).over === undefined) { const at = placesOf(p.clips).find((x) => t > x.start && t < x.end); if (at) requestAnimationFrame(() => engine.seek(at.start)); }
  }, [edit, engine]);


  const swap = useCallback((s: NonNullable<Selection>, fn: (x: Item, p: Project) => Item, tag?: string) => edit((p) => { const on = <T extends Item>(l: T[]) => l.map((x) => (x.id === s.id ? (fn(x, p) as T) : x)); return s.kind === 'whole' ? { ...p, whole: fn(wholeOf(p), p) as Whole } : s.kind === 'text' ? { ...p, texts: on(p.texts) } : s.kind === 'audio' ? { ...p, audios: on(p.audios) } : { ...p, clips: on(p.clips) }; }, tag), [edit]);
  const base = (x: Item, id: string, v: number): Item => (isNamed(id) ? withNode(x, id, v) : 'grade' in x && id in PLAIN ? { ...x, grade: { ...x.grade, [id]: v } } : { ...x, [id]: v });
  const turn: Studio['turn'] = (s, patch, tag) => { touch(s.id, Object.keys(patch)); swap(s, (x, p) => { const k = inside(p, s)!.of(engine.clock.t); return Object.entries(patch).reduce<Item>((it, [id, v]) => (it.keys?.[id] ? { ...it, keys: { ...it.keys, [id]: putKey(it.keys[id], k, v, 'smooth') } } : base(it, id, v)), x); }, tag && `${s.id}${tag}`); };
  const setKeys: Studio['setKeys'] = (s, id, keys: Key[] | undefined, last, tag) => { touch(s.id, [id]); swap(s, (x, p) => { if (keys) return { ...x, keys: { ...x.keys, [id]: keys } }; const rest = { ...x.keys }; delete rest[id]; return { ...base(x, id, last ?? valueOf(still(x, inside(p, s)!.of(engine.clock.t), true), id)), keys: Object.keys(rest).length ? rest : undefined } as Item; }, tag && `${s.id}${id}${tag}`); };
  const setMany: Studio['setMany'] = (s, all, tag) => { touch(s.id, Object.keys(all)); swap(s, (x, p) => { const k = inside(p, s)!.of(engine.clock.t), now = still(x, k, true); let it = x; const keys = { ...x.keys }; for (const [id, w] of Object.entries(all)) if (w.keys?.length) keys[id] = w.keys; else { delete keys[id]; it = base(it, id, w.last ?? valueOf(now, id)); } return { ...it, keys: Object.keys(keys).length ? keys : undefined } as Item; }, tag && `${s.id}${tag}`); };
  // Values of a node that is gone go with it.
  const onNodes: Studio['onNodes'] = (id, fn, tag, on_ = 'nodes', then) => edit((p) => { const board = on_ === 'nums' ? on_ : 'nodes', on = <T extends Layer>(c: T): T => { if (c.id !== id) return c; const nodes = fn(listOf(c, board)), both = (['nodes', 'comp', 'nums'] as const).flatMap((b) => (b === board ? nodes : listOf(c, b))), here = <V,>(all?: Record<string, V>) => { if (!all) return all; const l = Object.entries(all).filter(([k]) => !isNamed(k) || both.some((n) => n.id === partsOf(k)[0])); return l.length ? Object.fromEntries(l) : undefined; }; const fed = here(c.drives), live = fed && Object.entries(fed).filter(([, from]) => both.some((n) => n.id === from)); const out = { ...c, [board]: nodes, keys: here(c.keys), fns: here(c.fns), drives: live?.length ? Object.fromEntries(live) : undefined }; return then ? then(out) : out; }; return onAll(p, id, on); }, tag && `${id}${tag}`);
  const plain = <V,>(all?: Record<string, V>) => { const rest = Object.fromEntries(Object.entries(all ?? {}).filter(([id]) => !(id in PLAIN))); return Object.keys(rest).length ? rest : undefined; };
  const setFns: Studio['setFns'] = (s, id, fns: Fn[] | undefined, tag) => swap(s, (x) => { const all = { ...x.fns }; if (fns) all[id] = fns; else delete all[id]; return { ...x, fns: Object.keys(all).length ? all : undefined }; }, tag && `${s.id}${id}${tag}`);
  const transition: Studio['transition'] = (id, kind) => { const at = placesOf(project.clips).find((x) => x.clip.id === id); if (!at) return; onClip(id, { enter: kind ? { kind, duration: at.clip.enter?.duration ?? setOf(project).cut } : undefined }); setSel({ kind: 'cut', id }); if (kind) { engine.pause(); engine.seek(Math.max(0, at.start - 0.4)); requestAnimationFrame(() => engine.play()); } };
  /** Turns the chosen strip, or the marked part, into a timeline of its own that stands in its place. */
  const fold = (of: 'sel' | 'range') => {
    const p = now.current.project, id = uid(), called_ = freshName(root), s = now.current.sel, made = of === 'sel' ? (s ? foldItem(p, s, id, called_) : null) : foldPart(p, engine.range, id, called_); if (!made) { toast(of === 'sel' ? 'Choose a clip, a text or a sound first' : 'There is nothing in that part'); return; }
    const o = openRef.current; writeRoot((r) => withLine(writeIn(r, o, () => made.project), made.line)); if (of === 'range') setRange(null); setSel({ kind: 'clip', id: made.clip }); toast(`${called_} holds it now. Open it to change what is inside.`, 'ok');
  };
  const lines_: Pick<Studio, 'root' | 'trail' | 'openLine' | 'closeLine' | 'addLine' | 'fold' | 'unfold' | 'renameLine' | 'copyLine' | 'dropLine'> = {
    root, trail, fold,
    openLine: (id, clip) => { if (!root.lines?.some((l) => l.id === id)) return; const at = clip ? inside(project, { kind: 'clip', id: clip }) : undefined, t = engine.clock.t, within_ = at && t >= at.from && t < at.to; goTo([...path.slice(0, trail.length), id], within_ ? timeIn(project, clip!, t) : undefined); },
    closeLine: (to) => goTo(to === undefined ? trail.slice(0, -1).map((l) => l.id) : trail.slice(0, trail.findIndex((l) => l.id === to) + 1).map((l) => l.id)),
    addLine: () => { const id = uid(); writeRoot((r) => withLine(r, { id, name: freshName(r), project: emptyLike(project) })); goTo([...trail.map((l) => l.id), id], 0); },
    unfold: (clip) => { const c = project.clips.find((x) => x.id === clip), l = root.lines?.find((x) => x.id === c?.asset); if (!l) return; const why = stuck(project, clip, l); if (why) { toast(why, 'bad', 6000); return; } edit((p) => unfold(p, clip, l)); setSel(null); },
    renameLine: (id, to) => { if (to.trim()) writeRoot((r) => lineNamed(r, id, to), `name${id}`); }, copyLine: (id) => writeRoot((r) => copiedLine(r, id, uid())),
    dropLine: (id) => { const l = root.lines?.find((x) => x.id === id); if (!l) return; if (lineUsed(root, id)) { toast(`${l.name} is still used in a timeline. Delete its strips there first.`, 'bad', 5000); return; } writeRoot((r) => withoutLine(r, id)); },
  };
  const save = async () => { const b = await engine.photo(); if (b) { const file = `${name || 'video'} ${engine.clock.t.toFixed(1)}s.png`; triggerDownload(b, file); toast(`Saved ${file}`, 'ok'); } };
  const startExport = useCallback(() => { if (!endOf(now.current.project)) return; engine.pause(); setSel(null); requestAnimationFrame(() => setExporting(true)); }, [engine]);
  /** Shows the export settings first. Asked for again with them in sight, it writes the file. */
  const wanted = useRef(() => undefined as void); wanted.current = () => { if (!total) return; if (compact) { if (sheet === 'export') startExport(); else setSheet('export'); } else if (leavesOf(spaces.now.root).some((l) => l.kind === 'export')) startExport(); else if (spaces.list.some((x) => x.id === 'export')) spaces.go('export'); else spaces.setRoot(reveal(spaces.now.root, 'export')); };

  const record = async () => {
    if (recorder.current) { recorder.current.stop(); return; }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true }), rec = new MediaRecorder(stream), parts: Blob[] = [], at = engine.clock.t >= total - 0.05 ? 0 : engine.clock.t; recorder.current = rec;
      rec.ondataavailable = (e) => { if (e.data.size) parts.push(e.data); };
      rec.onstop = async () => {
        stream.getTracks().forEach((x) => x.stop()); recorder.current = null; setRecording(false); engine.pause();
        // Kept as WAV: what the recorder makes has no length and cannot be searched.
        try { const wav = encodeWavBlob(await decodeAudioFile(new File(parts, 'voice'))), a = await loadAsset(new File([wav], 'Voiceover.wav', { type: 'audio/wav' }), () => undefined); setAssets((l) => [...l, a]); place([a], at); } catch (e) { console.warn(e); toast('The recording was empty', 'bad'); }
      };
      engine.seek(at); rec.start(); setRecording(true); engine.play();
    } catch { recorder.current = null; toast('The microphone is not available', 'bad'); }
  };

  /* The audio studio on the sound of this video. */
  const [trackBy, setTrackBy] = useState(''), clipId = sel && (sel.kind === 'clip' || sel.kind === 'audio') ? pieceOf(project, sel.kind, sel.id) : '', trackId = desk.tracks.find((k) => k.clips.some((c) => c.id === clipId))?.id ?? (desk.tracks.some((k) => k.id === trackBy) ? trackBy : desk.tracks[0]?.id ?? '');
  const choose = useCallback((track: string, clip: string) => { setTrackBy(track); setSel((v) => (clip ? itemOf(now.current.project, clip) ?? { kind: 'audio', id: clip } : v?.kind === 'clip' || v?.kind === 'audio' ? null : v)); }, []);
  const { studio: shared } = useDaw({ project: desk, change, deck: engine, playing, theme, compact, snap, setSnap, trackId, clipId, choose, graph: () => { if (compact) setSheet('au.auto'); else spaces.setRoot(reveal(spaces.now.root, 'au.auto')); },
    rack: (home, dev) => { if (compact) setSheet('au.rack'); else spaces.setRoot(reveal(spaces.now.root, 'au.rack')); showIn(home === MASTER ? 'master' : desk.tracks.some((k) => k.id === home) ? 'track' : 'clip', dev); } }), { range, setRange } = shared;
  const mark = useCallback((side: 'i' | 'o') => setRange(marked(engine.range, side, engine.clock.t, endOf(now.current.project))), [engine, setRange]);
  useEffect(() => { engine.range = range; }, [engine, range]);
  const sounds = useMemo(() => assets.flatMap((a) => { const buffer = a.kind === 'audio' && !a.hidden && reels.get(a.id); return buffer ? [{ id: a.id, name: a.name, buffer }] : []; }), [assets, reels, read]);
  const audio: AudioStudio = { ...shared, busy: shared.busy || busy, sounds, browse: () => audioIn.current?.click(), open: (f, into, at) => void take(f, false).then((l) => { if (l?.length) place(l, at, false, into); }) };
  /** Whether the last press was in a panel of the audio studio. Its keys then do what they do there. */
  const inAudio = useRef(false), does = useRef({ split: doSplit, copy: doCopy, remove: doRemove }); does.current = inAudio.current ? shared : { split: doSplit, copy: doCopy, remove: doRemove };
  /** Whether the last press was on the drawing. Keys and undo then belong to it. */
  const [inDraw, setInDraw] = useState(false), pressed = (e: React.PointerEvent) => { const el = e.target as Element; if (el.closest('.is-ctx, .ms-top, .ms-keys, dialog, [popover]')) return; setInDraw(!!el.closest('.is-image'));  inAudio.current = !!el.closest('.is-daw'); does.current = inAudio.current ? shared : { split: doSplit, copy: doCopy, remove: doRemove }; };

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement; if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && (e.key === 'o' || e.key === 's')) { e.preventDefault(); if (e.key === 'o') pickProject(true); else void saveNow().then(() => toast('Saved. This also happens by itself.', 'ok')); return; } if (drawn.current && !exporting && !desk_.picking && drawing().key(e)) { e.preventDefault(); return; } if (!exporting && !desk_.picking && !e.altKey && !el.closest?.('textarea, select, [contenteditable], input:not([type=range])') && worn.current.key?.(e)) { e.preventDefault(); return; } if (exporting || desk_.picking || e.altKey || el.closest?.('textarea, select, [contenteditable], input:not([type=range])')) return;
      const mod = e.ctrlKey || e.metaKey, k = e.key.toLowerCase(), step = (d: number) => { engine.pause(); engine.seek(engine.clock.t + d); };
      const act: (() => void) | undefined = mod
        ? k === 'z' ? (e.shiftKey ? redo : undo) : k === 'y' ? redo : k === 'b' ? () => does.current.split() : k === 'd' ? () => does.current.copy() : k === 'e' ? () => wanted.current() : undefined
        : k === ' ' ? (el.closest?.('button:focus-visible') ? undefined : () => engine.toggle()) : k === 's' ? () => does.current.split() : k === 'q' ? () => cutOff('left') : k === 'w' ? () => cutOff('right') : k === 'n' ? () => setSnap((v) => !v) : k === 'i' || k === 'o' ? () => mark(k)
          : k === 'delete' || k === 'backspace' ? () => does.current.remove() : k === 'escape' ? document.querySelector('[popover]:popover-open') ? undefined : () => { setSel(null); setSheet(''); setRange(null); } : el.closest?.('input, [role=radiogroup], .pn-bar, [role=separator]') ? undefined
            : k === 'arrowleft' ? () => step(e.shiftKey ? -1 : -1 / exact(setOf(project).fps)) : k === 'arrowright' ? () => step(e.shiftKey ? 1 : 1 / exact(setOf(project).fps)) : k === 'home' ? () => step(-1e9) : k === 'end' ? () => step(1e9) : undefined;
      if (act) { e.preventDefault(); act(); }
    };
    window.addEventListener('keydown', key); return () => window.removeEventListener('keydown', key);
  }, [engine, exporting, undo, redo, cutOff, mark, setRange, desk_.picking, pickProject, saveNow]);

  /* Drawing: the design in hand, the panels for it, and a new one over the video. */
  const drawOpen = compact ? isDraw(sheet) : leavesOf(spaces.now.root).some((x) => isDraw(x.kind)), drawClip = useDrawing((d) => d.clip), dPast = useDrawing((d) => d.past), dFuture = useDrawing((d) => d.future);
  const toDraw = drawOpen && !!drawClip && (compact || inDraw), drawn = useRef(false); drawn.current = toDraw;
  const back_ = toDraw ? { undo: () => drawing().undo(), redo: () => drawing().redo(), canUndo: dPast > 0, canRedo: dFuture > 0 } : { undo, redo, canUndo, canRedo };
  const showDraw = () => { if (compact) setSheet('d.canvas'); else if (!drawOpen) { const l = spaces.list.find((x) => leavesOf(x.root).some((n) => n.kind === 'd.canvas')); if (l) spaces.go(l.id); else spaces.setRoot((r) => reveal(r, 'd.canvas')); } };
  const draw = () => void import('./blank').then(({ blank }) => {
    const p = now.current.project, { w, h } = sizeOf(p, 1080), set_ = setOf(p), a = blank(w, h, exact(set_.fps), `Drawing ${assets.filter((x) => x.design).length + 1}`), c = { ...newClip(a, set_.still), over: Math.max(0, engine.clock.t), scale: 1 };
    engine.pause(); setAssets((l) => [...l, a]); edit((q) => ({ ...q, clips: [...q.clips, c] })); setSel({ kind: 'clip', id: c.id }); showDraw(); setInDraw(true);
  }).catch(() => toast('Drawing could not be opened', 'bad'));

  const pattern = (layer: string, node: string, how?: string, calm?: boolean) => void import('./cloth/bench').then(({ pointed }) => {
    const x = layerOf(now.current.project, layer), got = x && pointed(x.nodes ?? [], node, assets, how); if (!got) return; engine.pause(); if (got.made) setAssets((l) => [...l, got.made!]); if (got.list !== x.nodes) onNodes(layer, () => got.list); if (calm) return; tell({ paper: { asset: got.asset, page: got.page, layer } }); if (compact) setSheet('d.canvas'); else spaces.setRoot(besidePlayer); setInDraw(true);
  }).catch((e) => { console.error(e); toast('The pattern could not be opened', 'bad'); });

  /** A see-through picture as large as the video, with a fire or water in its graph. */
  const burns = (name: string, set: FireSet) => void import('./blank').then(({ blank }) => {
    const p = now.current.project, { w, h } = sizeOf(p, 1080), set_ = setOf(p), a = blank(w, h, exact(set_.fps), `${name} ${assets.filter((x) => x.design && x.name.startsWith(name)).length + 1}`), made = ignite([newNode()], set, handheld()), c = { ...newClip(a, set_.still), over: Math.max(0, engine.clock.t), scale: 1, nodes: room(made.list) };
    engine.pause(); setAssets((l) => [...l, a]); edit((q) => ({ ...q, clips: [...q.clips, c] })); setSel({ kind: 'clip', id: c.id }); studio.setColour({ board: 'nodes', node: made.id }); studio.show('nodes', { mode: 'nodes' });
  }).catch(() => toast(`The ${name.toLowerCase()} could not be made`, 'bad'));
  const fire = () => burns('Fire', FIRE_SETS[0]), water = (id?: string) => burns('Water', WATER_SETS.find((x) => x.id === id) ?? WATER_SETS[0]);

  const studio: Studio = {
    draw, fire, water, solid: () => solid(), pattern, store: (a) => setAssets((l) => (l.some((x) => x.id === a.id) ? l.map((x) => (x.id === a.id ? a : x)) : [...l, a])),
    ...lines_, engine, project, assets: suit.timed ? items : assets, untimed: !suit.timed, byId, sel, name, setName, total, theme, compact, playing, busy, recording, snap, loop, chess, setChess, quality, setQuality, range, setRange, out, setOut, startExport, setSnap, setLoop, select, setProject: (p) => edit(() => mergedAll(p)), onProject, onAll: edit, onClip, onText, onAudio, turn, setKeys, setFns, setMany, show: (what, more, calm) => { const [kind, opt] = compact && what === 'props' && more?.tab === 'fx' ? ['effects', undefined] : asNodes(what, more, leavesOf(spaces.now.root)); if (compact) { if (opt) setOn(kind, opt); if (!calm) setSheet(kind); } else if (!calm || leavesOf(spaces.now.root).some((x) => x.kind === kind)) spaces.setRoot((r) => reveal(r, kind, opt)); }, graph: (lane) => { const o = { lane, points: [] }; if (compact) { setOn('curves', o); setSheet('curves'); } else spaces.setRoot(reveal(spaces.now.root, 'curves', o)); }, onNodes, onLayer: (id, patch, tag) => edit((p) => ({ ...p, clips: patchIn(p.clips, id, patch), texts: patchIn(p.texts, id, patch), ...(id === 'whole' && { whole: { ...wholeOf(p), ...patch, id: 'whole' as const } }) }), tag && `${id}${tag}`), feed: (id, dial, from, tag) => edit((p) => { const on = <T extends Layer>(c: T): T => { if (c.id !== id) return c; const d = { ...c.drives }; if (from) d[dial] = from; else delete d[dial]; return { ...c, drives: Object.keys(d).length ? d : undefined }; }; return onAll(p, id, on); }, tag && `${id}${tag}`), dropKeys: (id, node) => edit((p) => { const on = <T extends Layer>(c: T): T => { if (c.id !== id) return c; const left = <V,>(all?: Record<string, V>) => { const l = Object.entries(all ?? {}).filter(([k]) => !isNamed(k) || partsOf(k)[0] !== node); return l.length ? Object.fromEntries(l) : undefined; }; return { ...c, keys: left(c.keys), fns: left(c.fns) }; }; return onAll(p, id, on); }), colour, setColour, stills, keepStill: (x) => setStills((l) => [x, ...l]), dropStill: (id) => setStills((l) => l.filter((x) => x.id !== id)), transition, addText, take, openTab, shelves,
    clearGrade: (id, tag) => edit((p) => ({ ...p, clips: p.clips.map((c) => (c.id === id ? { ...c, grade: PLAIN, keys: plain(c.keys), fns: plain(c.fns) } : c)) }), tag && `${id}${tag}`), gradeAll: (grade) => edit((p) => ({ ...p, clips: p.clips.map((c) => (c.id === sel?.id ? c : { ...c, grade, keys: plain(c.keys), fns: plain(c.fns) })) })),
    cutAll: (id) => edit((p) => { const enter = p.clips.find((c) => c.id === id)?.enter; return { ...p, clips: p.clips.map((c, i) => (i && c.over === undefined ? { ...c, enter } : c)) }; }),
    browse: (k) => (k === 'audio' ? audioIn : mediaIn).current?.click(), place: (l, at, over) => { place(l, at, over); if (compact) setSheet(''); }, hide: (a) => a.line ? lines_.dropLine(a.id) : setAssets((l) => l.map((x) => (x.id === a.id ? { ...x, hidden: true } : x))), record: () => void record(), save: () => void save(), split: doSplit, copy: doCopy, remove: doRemove, cutOff,
  };
  studioRef.current = studio;
  const blind = !!own && !exporting && (compact ? [own.main, sheet || own.rest] : leavesOf(spaces.now.root).map((l) => l.kind)).every((k) => own.blind.includes(k)); useEffect(() => { engine.resting = blind; }, [engine, blind]);
  const item = sel && sel.kind !== 'cut' ? sel : null, film = item?.kind === 'clip' && byId.get(project.clips.find((c) => c.id === item.id)?.asset ?? '')?.kind === 'video';
  const open = (id: string, p?: Record<string, unknown>) => { if (p) setOn(id, p); setSheet((v) => (v === id && (!p || Object.entries(p).every(([k, x]) => phone[id]?.[k] === x)) ? '' : id)); };
  const key = (label: string, icon: React.ReactNode, on: () => void, lit = false) => <button key={label} type="button" className={cx(lit && 'is-on')} aria-pressed={lit} ref={lit ? inView : undefined} onClick={on}>{icon}<span>{label}</span></button>;
  const clipKey = (label: string, icon: React.ReactNode, tab: ClipTab) => key(label, icon, () => open('props', { tab }), sheet === 'props' && (phone.props?.tab ?? 'video') === tab);

  const drawKey = key('Draw', <IconBrush size={22} />, () => (assets.some((a) => a.design && project.clips.some((c) => c.asset === a.id)) ? (tell({ paper: undefined }), showDraw()) : draw()));
  const fxKey = key('Effects', <IconSparkles size={22} />, () => open('effects', { node: false }), sheet === 'effects');

  /** What the row of tools offers: the colour tools, what can be done with the selection, or what can be added. */
  /** Formulas are changed where they are: on an item, on the mixer or on a layer of a design. */
  const heard = soundWorks(shared), works: Works = {
    setFns: (t, id, l, tag) => { const [clip, layer] = t.id.split('/'); if (layer) { const c = project.clips.find((x) => x.id === clip); setAssets((all) => all.map((a) => { if (a.id !== c?.asset || !a.design) return a; const was = a.design.doc; return { ...a, design: { ...a.design, doc: poseDoc(keyed(withFns(was, layer, id, l), was)) } }; })); } else if (id.startsWith('fx:') || t.kind === 'track' || t.kind === 'master') heard.setFns(t, id, l, tag); else setFns({ kind: t.kind as 'clip', id: t.id }, id, l, tag); },
    go: (t) => { if (t.kind === 'track') heard.go(t); else if (t.kind !== 'master') setSel({ kind: t.id.includes('/') ? 'clip' : (t.kind as 'clip'), id: t.id.split('/')[0] }); },
    lines: (b) => sheetLines(b, project.clips.flatMap((c) => { const d = byId.get(c.asset)?.design; return d ? [{ doc: d.doc, tag: `${c.id}/`, write: (fn: (d: Doc) => Doc) => setAssets((all) => all.map((a) => (a.id === c.asset && a.design ? { ...a, design: { ...a.design, doc: poseDoc(fn(a.design.doc)) } } : a))) }] : []; })),
  };
  const inStrip = item?.kind === 'clip' ? project.clips.find((c) => c.id === item.id && !!byId.get(c.asset)?.line) : undefined;
  const line = (AUDIO.includes(sheet) ? AUDIO : isDraw(sheet) ? DRAW : undefined)?.filter((id) => id in editors), /* A panel that belongs to a node, on a phone. */ ofNode = (COLOUR.includes(sheet) && sheet !== 'nodes' && sheet !== 'colour') || (sheet === 'effects' && !!phone.effects?.node), main = isDraw(sheet) ? 'd.canvas' : own ? own.main : suit.main !== 'player' && (item || (sheet && !suit.stays?.includes(sheet) && !AUDIO.includes(sheet))) ? 'player' : suit.main, beside = sheet === 'd.canvas' ? '' : sheet;
  const keys = <>{line ? <>
            {line.map((id) => { const { name: word, icon: Icon } = editors[id]; return key(word, <Icon size={22} />, () => setSheet(id), sheet === id); })}{isDraw(sheet) && key('New', <IconPlus size={22} />, draw)}
          </> : own && !item ? <own.Keys sheet={sheet} open={open} /> : item ? <>
            {key('Split', <IconSlice size={22} />, doSplit)}
            {item.kind === 'text' && <>{clipKey('Edit', <IconLetterT size={22} />, 'video')}{!project.texts.find((x) => x.id === item.id)?.sticker && key('Styles', <IconTypography size={22} />, () => openTab('text'))}{fxKey}{key('Colour', <IconAdjustments size={22} />, () => open('wheels'))}{key('Nodes', <EDITORS.nodes.icon size={22} />, () => open('nodes', { mode: 'nodes', pin: undefined }), sheet === 'nodes' && phone.nodes?.mode !== 'whole')}</>}
            {item.kind === 'whole' && <>{key('Nodes', <EDITORS.nodes.icon size={22} />, () => open('nodes', { mode: 'whole' }))}{key('Colour', <IconAdjustments size={22} />, () => open('wheels'))}{fxKey}</>}
            {item.kind === 'audio' && <>{key('Volume', <IconVolume size={22} />, () => open('props'), sheet === 'props')}{key('Plugins', <IconPlug size={22} />, () => open('au.rack', { aim: 'clip' }))}</>}
            {item.kind === 'clip' && <>{inStrip && key('Open', <IconMovie size={22} />, () => lines_.openLine(inStrip.asset, inStrip.id))}{byId.get(project.clips.find((c) => c.id === item.id)?.asset ?? '')?.design && key('Draw', <IconBrush size={22} />, showDraw)}{film && clipKey('Speed', <IconGauge size={22} />, 'speed')}{film && clipKey('Volume', <IconVolume size={22} />, 'audio')}{clipKey('Position', <IconResize size={22} />, 'video')}{key('Colour', <IconAdjustments size={22} />, () => open('colour'), sheet === 'colour')}{fxKey}{key('Nodes', <EDITORS.nodes.icon size={22} />, () => open('nodes', { mode: 'nodes', pin: undefined }), sheet === 'nodes' && phone.nodes?.mode !== 'whole')}{key('Filters', <IconColorFilter size={22} />, () => open('library', { tab: 'filters' }), sheet === 'library' && phone.library?.tab === 'filters')}</>}
            {item.kind === 'clip' && (() => { const c = project.clips.find((x) => x.id === item.id); return c && key(c.over === undefined ? 'Overlay' : 'Main track', <IconStack2 size={22} />, () => edit((p) => lifted(p, c.id))); })()}{key('Keyframes', <IconKeyframes size={22} />, () => open('curves'), sheet === 'curves')}{item.kind !== 'whole' && key('Copy', <IconCopy size={22} />, doCopy)}{(item.kind !== 'whole' || !!project.whole) && key('Delete', <IconTrash size={22} />, doRemove)}
          </> : <>{TABS.map((x) => x.id === 'effects' ? fxKey : key(x.name, x.id === 'transitions' ? <IconArrowsLeftRight size={22} /> : x.icon, () => open('library', { tab: x.id }), sheet === 'library' && (phone.library?.tab ?? 'media') === x.id))}{drawKey}{key('Project', <IconAspectRatio size={22} />, () => open('project'), sheet === 'project')}{key('Export', <IconDownload size={22} />, () => open('export'), sheet === 'export')}{key('Colour', <IconAdjustments size={22} />, () => open('colour'), sheet === 'colour')}{total > 0 && key('Whole video', <EDITORS.nodes.icon size={22} />, () => { setSel({ kind: 'whole', id: 'whole' }); open('nodes', { mode: 'whole' }); })}{key('Audio Studio', <IconVolume size={22} />, () => open('au.tracks'))}{key('Scopes', <IconChartHistogram size={22} />, () => open('scopes'), sheet === 'scopes')}{key('Formulas', <IconMathFunction size={22} />, () => open('formulas'), sheet === 'formulas')}</>}</>;
  const toNodes = () => { if (!phone.nodes?.mode) setOn('nodes', { mode: sel?.kind === 'whole' ? 'whole' : 'nodes' }); setSheet('nodes'); }, crumb = ofNode && <NodeCrumb back={toNodes} />, tools = (ofNode || sheet === 'nodes') && <NodeTools open={sheet} go={(id) => { setOn('effects', { node: id === 'effects' }); setSheet(id); }} />;
  const back = line ? () => setSheet('') : item ? () => { setSel(null); setSheet(''); } : inLine && suit.timed ? () => lines_.closeLine() : undefined, backKey = back && <button type="button" className="ms-back" aria-label={!line && !item && inLine ? `Back to ${trail.at(-2)?.name ?? 'the main timeline'}` : 'Back'} onClick={back}><IconChevronLeft size={24} /></button>;
  /** Panels that have nothing to do with a moment in time get no small timeline. */
  const lined = suit.timed && !!sheet && total > 0 && !['project', 'export', 'au.tracks', 'd.canvas', 'd.time'].includes(sheet);
  const closeSheet = () => { if (isDraw(sheet) && sheet !== 'd.canvas') { setSheet('d.canvas'); return; } setSheet(''); if (sel?.kind === 'cut') setSel(null); }, view = (id: string, w: number, h: number) => ({ id, opt: phone[id] ?? {}, set: (p: Record<string, unknown>) => setOn(id, p), w, h });
  const export_ = <button type="button" className="ms-btn is-main" disabled={!total} onClick={() => wanted.current()}><IconDownload size={18} />Export</button>, called = item && (project.texts.find((x) => x.id === item.id)?.text ?? [...project.clips, ...project.audios].find((x) => x.id === item.id)?.name ?? byId.get([...project.clips, ...project.audios].find((x) => x.id === item.id)?.asset ?? '')?.name);

  const { wrap = (x: React.ReactNode) => x, acts, keys: foot } = (worn.current = useSuit({ studio, reels, root, open: opened_, goTo, writeRoot, setAssets, setSel, sheet, setSheet, away: desk_.picking })), lead = foot && !item && !line ? foot(key) : keys;

  return (
    <CrowdContext.Provider value={crowd_}><UndoContext.Provider value={compact && !lying ? back_ : null}><StudioContext.Provider value={studio}><AudioContext.Provider value={audio}><WorksContext.Provider value={works}>{wrap(<>
      <div className={cx('ms', 'is-video', own?.className, compact && 'is-compact', compact && isDraw(sheet) && lined && 'is-drawing')} data-theme={theme} style={{ '--hue': hue } as React.CSSProperties} onWheel={(e) => { const row = (e.target as Element).closest('.pn-tools, .ms-keys, .pn-spaces'); if (row && !e.deltaX) row.scrollLeft += e.deltaY; }}
        onPointerDownCapture={pressed} onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); const a = byId.get(e.dataTransfer.getData(DRAG_TYPE)); if (a) place([a]); else if (e.dataTransfer.files.length) void take([...e.dataTransfer.files], true); }}>
        <input ref={mediaIn} type="file" accept={takes ? `${PICKS},${takes.picks}` : PICKS} multiple hidden onChange={(e) => { if (e.target.files?.length) void take([...e.target.files], compact || !project.clips.length); e.target.value = ''; }} />
        <input ref={audioIn} type="file" accept={HEARS} multiple hidden onChange={(e) => { if (e.target.files?.length) { void take([...e.target.files], compact); if (compact) setSheet(''); } e.target.value = ''; }} />
        {!lying && <TopBar id={own?.id ?? suit.id} name={own?.name ?? suit.name} project={compact && inLine && suit.timed ? inLine.name : name} onProject={compact && inLine && suit.timed ? (v) => lines_.renameLine(inLine.id, v) : setName} theme={theme} onTheme={setTheme} {...back_} desk={<ProjectButton desk={desk_} words={!compact} />} middle={compact ? undefined : <SpaceTabs spaces={spaces} />}>
          {own?.pick}{acts ?? export_}
        </TopBar>}
        {lying ? <Sideways editors={editors} view={view} main={main} line={suit.rest} open={beside} onClose={closeSheet} big={BIG.has(sheet)} {...back_} keys={lead} strip={line ? keys : tools || undefined} crumb={crumb} now={lined && !isDraw(sheet) && <Mini bare />} slim={lined && <Mini />}
          head={<>{backKey}{item ? <b>{called}</b> : <><ProjectButton desk={desk_} /><input className="ms-project" aria-label={inLine ? 'Timeline name' : 'Project name'} placeholder="Untitled" value={inLine?.name ?? name} spellCheck={false} onChange={(e) => (inLine ? lines_.renameLine(inLine.id, e.target.value) : setName(e.target.value))} /><IconButton tip={theme === 'dark' ? 'Light' : 'Dark'} onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}>{theme === 'dark' ? <IconSun size={19} /> : <IconMoon size={19} />}</IconButton></>}{acts ?? export_}</>} />
        : compact ? <>
          <PhoneStage editors={editors} open={beside} onClose={closeSheet} view={view} wide={false} main={main} bare rest={own?.rest ?? suit.rest} first={{ x: 0.5, y: own ? 0.4 : 0.46 }} line={lined ? <Mini /> : undefined} crumb={crumb} />
          {/* The node's own tools stand above the main row, and take its place once one is open. */}<div className="ms-foot">{tools && <nav className={cx('ms-keys', !ofNode && 'is-node')} aria-label="Tools of the node">{tools}</nav>}{!ofNode && <nav className="ms-keys" aria-label="Tools">{backKey}{lead}</nav>}</div>
        </> : <div className="pn-stage"><Panes key={`${own?.now ?? ''}${spaces.now.id}`} root={spaces.now.root} onRoot={spaces.setRoot} editors={editors} hue={hue} /></div>}
        {desk_.picking && <ProjectPicker desk={desk_} title={own ? 'Projects' : suit.projects} />}<Reading /><MenuHost />{own?.Inside && <own.Inside />}<PeekSync />{drawOpen && <Suspense fallback={null}><DrawHost onAssets={setAssets} /></Suspense>}{compact && <LayerTray />}{exporting && <ExportRun engine={engine} project={project} out={out} total={total} range={range} name={inLine?.name ?? name} onClose={() => setExporting(false)} />}
      </div>
    </>)}</WorksContext.Provider></AudioContext.Provider></StudioContext.Provider></UndoContext.Provider></CrowdContext.Provider>
  );
};

Object.assign(VideoStudioTool, { studio: true });
