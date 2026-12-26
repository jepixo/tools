import React, { Suspense, lazy, useEffect, useRef, useState } from 'react';
import {
  IconAdjustments, IconArrowBarToLeft, IconArrowBarToRight, IconArrowsMaximize, IconCamera, IconGridPattern, IconChartHistogram, IconCopy, IconDownload, IconKeyframes, IconSettings, IconLayoutGrid, IconListDetails, IconMagnet, IconMicrophone, IconMovie, IconPlayerPauseFilled, IconPlayerPlayFilled,
  IconBrush, IconCategory, IconStack2, IconPalette, IconPencil, IconRoute, IconWaveSine, IconPlayerSkipBackFilled, IconPlayerSkipForwardFilled, IconRepeat, IconSlice, IconTimeline, IconTrash, IconZoomScan,
} from '@tabler/icons-react';
import { HUE } from '../../app/ToolIcon';
import { EDITORS as AUDIO_EDITORS, SHELF } from '../audio/editors';
import { useI18n } from '../../i18n';
import { cx } from '../../ui';
import { CurvesBody, CurvesHead, type CurvesProps } from '../media/curves';
import type { Folds } from '../media/Channels';
import { IconButton, Pick, UndoKeys, Zoom, clamp, useClock, widest } from '../media/kit';
import { Pop, leaf, leavesOf, split, type Editor, type Leaf, type PaneProps, type Space } from '../media/panes';
import { Shape } from './AspectPicker';
import { ExportBody } from './Export';
import { AspectPicker, ProjectSettings } from './Settings';
import { COLOUR_EDITORS, EffectStack, EffectsShelf, Over, useOver } from './colour';
import { Grading, Inspector, tabsOf, type ClipTab } from './Inspector';
import { Library, TABS, Tray, type LibraryTab } from './Library';
import { inside, ratioOf, setOf, still, timecode, valueOf } from './model';
import { hushed } from './sound';
import { ScopesBody, ScopesHead } from './Scopes';
import { Stage } from './Stage';
import { useCut, useLayer, useNear, useStudio } from './studio';
import { openMenu } from '../media/Ctx';
import { assetActs, itemActs, playerActs } from './menus';
import { lanesOf } from './rows';
import { Timeline } from './Timeline';
import { FX_CARD, layEffect } from './NodeGraph';
import { DRAW } from './drawing';
import { IconMathFunction } from '@tabler/icons-react';
import { FormulasBody } from '../media/formulas';

/* Player */
const Time: React.FC = () => { const { engine, total, project } = useStudio(), t = useClock(engine.clock), { fps } = setOf(project); return <span className="ms-time"><b>{timecode(t, fps)}</b> / {timecode(total, fps)}</span>; };
export const Play: React.FC = () => { const { t } = useI18n(), s = useStudio(), name = t(s.playing ? 'daw.pause' : 'daw.play'); return <button type="button" className="ms-play" aria-label={name} data-tip={s.compact ? undefined : `${name}  Space`} disabled={!s.total} onClick={() => s.engine.toggle()}>{s.playing ? <IconPlayerPauseFilled size={20} /> : <IconPlayerPlayFilled size={20} />}</button>; };
const PlayerHead: React.FC<PaneProps> = () => {
  const { t } = useI18n(), s = useStudio();
  return <><span className="is-end" /><IconButton tip={t('daw.loop')} on={s.loop} onClick={() => s.setLoop(!s.loop)}><IconRepeat size={17} /></IconButton><IconButton tip="Save this frame" disabled={!s.total} onClick={s.save}><IconCamera size={17} /></IconButton><IconButton tip="Squares where it is see-through" on={s.chess} onClick={() => s.setChess(!s.chess)}><IconGridPattern size={17} /></IconButton>
    <Pop tip="Shape" button={<><Shape ratio={ratioOf(s.project)} size={15} />{s.project.aspect === 'own' ? ratioOf(s.project).join(' × ') : s.project.aspect}</>}>{(shut) => <AspectPicker project={s.project} onChange={(p) => { s.onProject(p); shut(); if (p.aspect === 'own') s.show('project'); }} />}</Pop></>;
};
const PlayerBody: React.FC<PaneProps> = ({ w }) => {
  const { t } = useI18n(), s = useStudio(), { engine, project, total, compact } = s, box = useRef<HTMLDivElement>(null), over = useOver(), near = useLayer(s), [goal, setGoal] = useState(false);
  return (
    <div ref={box} className={cx('ms-player', w < 330 && 'is-slim', goal && 'is-goal')} onDragOver={(e) => { if (!e.dataTransfer.types.includes(FX_CARD)) return; e.preventDefault(); e.dataTransfer.dropEffect = near ? 'copy' : 'none'; setGoal(!!near); }} onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setGoal(false); }}
      onDrop={(e) => { setGoal(false); const fx = e.dataTransfer.getData(FX_CARD); if (!fx) return; e.preventDefault(); e.stopPropagation(); const r = e.currentTarget.querySelector('.ms-frame')?.getBoundingClientRect(), hit = r && engine.hit((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height), id = hit?.kind === 'clip' || hit?.kind === 'text' ? hit.id : near?.id; if (id) layEffect(s, id, fx); }}>
      {total || compact ? <Stage plain={over} onMenu={(e, hit) => { if (hit) { s.select(hit); openMenu(e, itemActs(s, hit), 'On the picture'); } else openMenu(e, playerActs(s), 'Player'); }} engine={engine} project={project} sel={s.sel} onSelect={s.select} onShape={(sel, was, patch) => {
        const its = inside(was, sel)!, old = still(its.item, its.of(engine.clock.t), true), out: Record<string, number> = {};
        if (patch.grow) { if (sel.kind === 'text') out.size = clamp(valueOf(old, 'size') * patch.grow, 12, 400); else out.scale = clamp(valueOf(old, 'scale') * patch.grow, 0.1, 4); } if (patch.x !== undefined) { out.x = patch.x; out.y = patch.y!; } if (patch.rotation !== undefined) out.rotation = patch.rotation; s.turn(sel, out, 'shape');
      }}>{over && <Over />}{!total && <div className="ms-cover"><Tray label={s.busy ? 'Reading…' : 'New video'} icon={<IconCamera size={22} />} onClick={() => s.browse('media')} /></div>}</Stage>
        : <div className="ms-stage"><div className="ms-welcome"><Tray label={s.busy ? 'Reading…' : 'Drop a video here'} icon={<IconCamera size={24} />} onClick={() => s.browse('media')} /><p>or pick a shape to start with</p><AspectPicker project={project} onChange={(p) => { s.onProject(p); if (p.aspect === 'own') s.show('project'); }} /></div></div>}
      <div className="ms-transport">
        <Time />
        <div>{!compact && w >= 330 && <IconButton tip={t('daw.skipStart')} disabled={!total} onClick={() => engine.seek(0)}><IconPlayerSkipBackFilled size={17} /></IconButton>}<Play />{!compact && w >= 330 && <IconButton tip="Skip to end" disabled={!total} onClick={() => engine.seek(total)}><IconPlayerSkipForwardFilled size={17} /></IconButton>}</div>
        <div>{compact && w >= 330 && <><IconButton tip={t('daw.loop')} on={s.loop} onClick={() => s.setLoop(!s.loop)}><IconRepeat size={18} /></IconButton><IconButton tip="Save this frame" disabled={!total} onClick={s.save}><IconCamera size={18} /></IconButton></>}
          <IconButton tip="Full screen" onClick={() => { if (document.fullscreenElement) void document.exitFullscreen(); else void box.current?.requestFullscreen?.(); }}><IconArrowsMaximize size={18} /></IconButton></div>
      </div>
    </div>
  );
};

/* Timeline */
const PPS = [2, 400] as const, zoomOf = (opt: PaneProps['opt']) => (opt.pps as number) ?? 60;
const TimelineHead: React.FC<PaneProps> = ({ opt, set, w }) => {
  const s = useStudio(), item = s.sel && s.sel.kind !== 'cut', none = !s.total;
  return <>
    <UndoKeys /><IconButton tip="Split" keys="S" disabled={none} onClick={s.split}><IconSlice size={17} /></IconButton><IconButton tip="Trim everything before" keys="Q" disabled={none} onClick={() => s.cutOff('left')}><IconArrowBarToRight size={17} /></IconButton><IconButton tip="Trim everything after" keys="W" disabled={none} onClick={() => s.cutOff('right')}><IconArrowBarToLeft size={17} /></IconButton>
    <IconButton tip="Duplicate" keys="Ctrl D" disabled={!item} onClick={s.copy}><IconCopy size={17} /></IconButton><IconButton tip="Delete" keys="Del" disabled={!s.sel} onClick={s.remove}><IconTrash size={17} /></IconButton>
    <span className="is-end" /><IconButton tip={s.recording ? 'Stop recording' : 'Record voiceover'} on={s.recording} onClick={s.record}><IconMicrophone size={17} /></IconButton><IconButton tip="Snap to edges" keys="N" on={s.snap} onClick={() => s.setSnap(!s.snap)}><IconMagnet size={17} /></IconButton>
    {!(s.compact && w < 560) && <Zoom pps={zoomOf(opt)} min={widest(s.total, PPS[0])} max={PPS[1]} label="Zoom" onChange={(pps) => set({ pps })} />}<IconButton tip="Fit the whole video" disabled={none} onClick={() => set({ pps: clamp((w - (s.compact ? 40 : 100)) / s.total, widest(s.total, PPS[0]), PPS[1]) })}><IconZoomScan size={17} /></IconButton>
  </>;
};
const TimelineBody: React.FC<PaneProps> = ({ opt, set }) => {
  const s = useStudio();
  return <div className={cx('ms-time-line', s.compact && 'is-centre')}><Timeline engine={s.engine} project={s.project} assets={s.byId} pps={zoomOf(opt)} setPps={(pps) => set({ pps })} sel={s.sel} onSelect={s.select} snap={s.snap} compact={s.compact} playing={s.playing} theme={s.theme} folds={(opt.folds as Folds) ?? {}} setFolds={(folds) => set({ folds })} onDrop={s.setProject} onQuiet={() => s.onProject(hushed(s.project))}
    onAdd={(what) => (what === 'media' ? s.browse('media') : s.openTab(what))} onAsset={(id, at) => { const a = s.byId.get(id); if (a) s.place([a], at); }} onFiles={(f) => void s.take(f, true)} /></div>;
};

/* Library */
const tabOf = (opt: PaneProps['opt']) => (TABS.some((x) => x.id === opt.tab) ? opt.tab : 'media') as LibraryTab;
const LibraryHead: React.FC<PaneProps> = ({ opt }) => (useStudio().compact ? <b>{TABS.find((x) => x.id === tabOf(opt))!.name}</b> : null);
const LibraryBody: React.FC<PaneProps> = ({ id, opt, set, w, h }) => {
  const s = useStudio(), tab = tabOf(opt), near = useNear(s), cut = useCut(s), show = useRef(set); show.current = set;
  useEffect(() => { const { shelves } = s; shelves.set(id, { tab, show: (t) => show.current({ tab: t }) }); return () => { shelves.delete(id); }; }, [s, id, tab]);
  return (
    <div className={cx('ms-library', (w < 350 || h < 230) && 'is-tight')} onPointerDownCapture={() => { const me = s.shelves.get(id); if (me) { s.shelves.delete(id); s.shelves.set(id, me); } }}>
      {!s.compact && <div className="ms-libtabs" role="tablist">{TABS.map((x) => <button key={x.id} type="button" role="tab" aria-selected={x.id === tab} aria-label={x.name} data-tip={w < 350 || h < 230 ? x.name : undefined} onClick={() => set({ tab: x.id })}>{x.icon}<span>{x.name}</span></button>)}</div>}
      {tab === 'effects' ? <EffectsShelf id={id} opt={opt} set={set} w={w} h={h} /> : <Library tab={tab} assets={s.assets} used={new Set([...s.project.clips, ...s.project.audios].map((x) => x.asset))} busy={s.busy} recording={s.recording} onDraw={s.draw} theme={s.theme} clip={near} still={near && s.byId.get(near.asset)?.thumb} cut={cut} canCut={s.project.clips.length > 1}
        actsOf={(a) => assetActs(s, a)} onImport={s.browse} onAdd={(a) => s.place([a])} onHide={s.hide} onRecord={s.record} onText={s.addText} onGrade={(g) => near && s.turn({ kind: 'clip', id: near.id }, { ...g })} onTransition={(kind) => cut && s.transition(cut.id, kind)} onLength={(duration) => cut?.enter && s.onClip(cut.id, { enter: { ...cut.enter, duration } }, 'enter')} onAllCuts={() => cut?.enter && s.cutAll(cut.id)} />}
    </div>
  );
};

/* Settings of what is selected */
const clipTab = (opt: PaneProps['opt']) => (opt.tab ?? 'video') as ClipTab;
const PropsHead: React.FC<PaneProps> = ({ opt, set }) => {
  const s = useStudio(), clip = s.sel?.kind === 'clip' ? s.project.clips.find((c) => c.id === s.sel!.id) : undefined;
  if (s.sel?.kind === 'whole') return <b>Whole video</b>;
  // On a phone the row of tools says what is shown.
  if (s.compact && clip) return <b>{{ video: 'Position', audio: 'Volume', speed: 'Speed', adjust: 'Adjust', fx: 'Effects' }[clipTab(opt)]}</b>;
  if (clip) { const items = tabsOf(s.byId.get(clip.asset)?.kind === 'video'); return <Pick<ClipTab> label="Settings" value={items.some((x) => x.value === clipTab(opt)) ? clipTab(opt) : 'video'} items={items} onChange={(tab) => set({ tab })} />; }
  const text = s.sel?.kind === 'text' && s.project.texts.find((x) => x.id === s.sel!.id), audio = s.sel?.kind === 'audio' && s.project.audios.find((x) => x.id === s.sel!.id);
  if (text && s.compact) return <b>{text.sticker ? 'Sticker' : 'Text'}</b>;
  if (text) return <Pick<ClipTab> label="Settings" value={clipTab(opt) === 'fx' ? 'fx' : 'video'} items={[{ value: 'video', label: text.sticker ? 'Sticker' : 'Text' }, { value: 'fx', label: 'Effects' }]} onChange={(tab) => set({ tab })} />;
  return <b>{audio ? audio.name ?? s.byId.get(audio.asset)?.name ?? 'Audio' : s.sel?.kind === 'cut' ? 'Transition' : 'Project'}</b>;
};
const PropsBody: React.FC<PaneProps> = ({ opt }) => { const s = useStudio(); return s.sel?.kind === 'whole' || clipTab(opt) === 'fx' && (s.sel?.kind === 'clip' || s.sel?.kind === 'text') ? <EffectStack /> : <Inspector tab={clipTab(opt)} />; };

/* Colour */
const ColourHead: React.FC<PaneProps> = () => { const s = useStudio(), c = useNear(s); return <>{c && <b>{s.byId.get(c.asset)?.name}</b>}<span className="is-end" /><button type="button" className="ms-chip kf-clear" disabled={!c} onClick={() => c && s.clearGrade(c.id)}>Reset</button><button type="button" className="ms-chip kf-clear" disabled={!c || s.project.clips.length < 2} onClick={() => { const its = inside(s.project, { kind: 'clip', id: c!.id })!; s.gradeAll(still(c!, its.of(s.engine.clock.t), true).grade); }}>Use on all clips</button></>; };
const ColourBody: React.FC<PaneProps> = () => { const c = useNear(useStudio()); return c ? <div className="ms-insp-body is-many"><Grading clip={c} /></div> : <p className="ms-note kf-empty">Put a clip on the timeline to change its colours.</p>; };

/* Keyframes */
function useCurves(p: PaneProps): CurvesProps {
  const s = useStudio(), { sel } = s, lanes = lanesOf(s, sel, (p.opt.lane as string) ?? '');
  return { ...p, lanes, how: 'smooth', total: s.total, clock: s.engine.clock, playing: s.playing, theme: s.theme, compact: s.compact, empty: 'Select a clip, a text or a sound to change its sliders over time.', put: (l, keys, tag) => sel && s.setKeys(sel, l.id, keys, undefined, tag), putFns: (l, fns, tag) => sel && s.setFns(sel, l.id, fns, tag), seek: (t) => { s.engine.pause(); s.engine.seek(t); } };
}
const KeysHead: React.FC<PaneProps> = (p) => <CurvesHead {...useCurves(p)} />;
const KeysBody: React.FC<PaneProps> = (p) => <CurvesBody {...useCurves(p)} />;

/** Everything a panel can be. */
/* Drawing on the video: panels of the Image Studio, which is only loaded when one of them is open. */
const Part = lazy(() => import('./Sketch'));
const part = (kind: string, name: string, icon: Editor['icon']): Editor => ({ name, group: 'Draw', icon, hue: HUE.green, own: 'is-image', Head: (p) => <Suspense fallback={null}><Part {...p} kind={kind} head /></Suspense>, Body: (p) => <Suspense fallback={null}><Part {...p} kind={kind} /></Suspense> });
const LOOKS: [string, Editor['icon']][] = [['Drawing', IconPencil], ['Brush', IconBrush], ['Paint colour', IconPalette], ['Brush steps', IconRoute], ['Shape settings', IconAdjustments], ['Layers', IconStack2], ['Movement', IconWaveSine], ['Drawing timeline', IconTimeline], ['Shapes and pictures', IconCategory]];
const DRAWN = Object.fromEntries(DRAW.map((id, i) => [id, part(id.slice(2), ...LOOKS[i])]));

export const EDITORS: Record<string, Editor> = {
  player: { name: 'Player', group: 'Edit', icon: IconMovie, hue: HUE.red, Head: PlayerHead, Body: PlayerBody },
  timeline: { name: 'Timeline', group: 'Edit', icon: IconTimeline, hue: HUE.red, Head: TimelineHead, Body: TimelineBody },
  library: { name: 'Library', group: 'Edit', icon: IconLayoutGrid, hue: HUE.yellow, Head: LibraryHead, Body: LibraryBody },
  props: { name: 'Settings', group: 'Edit', icon: IconListDetails, hue: HUE.blue, Head: PropsHead, Body: PropsBody },
  curves: { name: 'Keyframes', group: 'Change', icon: IconKeyframes, hue: HUE.yellow, Head: KeysHead, Body: KeysBody },
  colour: { name: 'Adjust', group: 'Colour', icon: IconAdjustments, hue: HUE.blue, Head: ColourHead, Body: ColourBody },
  ...COLOUR_EDITORS,
  ...DRAWN,
  project: { name: 'Project', group: 'Project', icon: IconSettings, hue: HUE.yellow, Body: () => <ProjectSettings /> },
  formulas: { name: 'Formulas', group: 'Project', icon: IconMathFunction, hue: HUE.blue, Body: FormulasBody },
  export: { name: 'Export', group: 'Project', icon: IconDownload, hue: HUE.green, Body: ExportBody },
  scopes: { name: 'Scopes', group: 'Measure', icon: IconChartHistogram, hue: HUE.red, Head: ScopesHead, Body: ScopesBody },
  // The audio studio, with the sound of the video on its tracks.
  ...Object.fromEntries(Object.entries(AUDIO_EDITORS).map(([id, e]) => [`au.${id}`, { ...e, group: 'Audio' }])),
};
/** Its panels in the order a phone lists them. */
export const AUDIO = ['tracks', ...SHELF].map((id) => `au.${id}`);
/** Every layer has one graph. Finds the one that shows what is asked for, or says what to set. */
export const asNodes = (kind: string, opt: Record<string, unknown> | undefined, all: Leaf[]): [string, Record<string, unknown> | undefined] => { if (kind !== 'comp' && kind !== 'nodes') return [kind, opt]; const mode = opt?.mode === 'whole' ? 'whole' : 'nodes', shows = (l: Leaf) => (l.opt.mode === 'whole' ? 'whole' : 'nodes'); return ['nodes', all.some((l) => l.kind === 'nodes' && shows(l) === mode) ? undefined : { ...opt, mode }]; };
/** Layouts from before had a panel for each. The settings of a node are on the node now. */
export const mended = (l: Leaf): Leaf => (l.kind === 'comp' || l.kind === 'node' || (l.kind === 'nodes' && l.opt.mode === 'comp') ? { ...l, kind: 'nodes', opt: { tools: true, ...l.opt, mode: 'nodes' } } : l.kind === 'sound' ? { ...l, kind: 'au.mixer', opt: {} } : l);
/** The simple sound workspace from before is the audio studio now. */
export const renewed = (s: Space): Space => (s.id === 'sound' && leavesOf(s.root).some((l) => l.kind === 'sound') ? ship().find((x) => x.id === 'sound')! : s);
/** The colour panels, in the order a phone lists them. */
export const COLOUR = ['colour', 'looks', 'wheels', 'hdr', 'huecurves', 'warper', 'raw', 'nodes', 'track', 'mask', 'window', 'mixer', 'detail'];
export const ship = (): Space[] => [
  { id: 'wide', name: 'Landscape', root: split('y', 0.58, split('x', 0.27, leaf('library'), split('x', 0.7, leaf('player'), leaf('props'))), leaf('timeline')) },
  { id: 'tall', name: 'Portrait', root: split('x', 0.67, split('y', 0.56, split('x', 0.52, leaf('library'), leaf('props')), leaf('timeline')), leaf('player')) },
  { id: 'move', name: 'Animate', root: split('y', 0.7, split('x', 0.42, leaf('player'), leaf('nodes', { tools: true })), split('x', 0.55, leaf('timeline', { folds: { main: true } }), leaf('curves'))) },
  { id: 'colour', name: 'Colour', root: split('y', 0.82, split('y', 0.5, split('x', 0.17, leaf('looks'), split('x', 0.5, leaf('player'), leaf('nodes'))), split('x', 0.4, leaf('wheels'), split('x', 0.38, leaf('huecurves'), split('x', 0.52, leaf('mask'), leaf('scopes'))))), leaf('timeline')) },
  { id: 'draw', name: 'Draw', root: split('y', 0.7, split('x', 0.2, split('y', 0.6, leaf('d.brush'), leaf('d.colour')), split('x', 0.72, leaf('d.canvas'), split('y', 0.55, leaf('d.props'), leaf('d.outliner')))), leaf('timeline')) },
  { id: 'sound', name: 'Audio', root: split('x', 0.6, split('y', 0.58, leaf('au.tracks'), split('x', 0.58, leaf('au.wave'), leaf('au.rack', { aim: 'track' }))), split('y', 0.42, leaf('player'), leaf('au.mixer'))) },
  { id: 'export', name: 'Export', root: split('x', 0.36, split('y', 0.62, leaf('export'), leaf('project')), split('y', 0.66, leaf('player'), leaf('timeline'))) },
];
