import React, { useMemo, useRef } from 'react';
import { IconKey, IconKeyframe, IconPlayerPauseFilled, IconPlayerPlayFilled, IconPlayerSkipBackFilled, IconPlayerSkipForwardFilled, IconPlayerTrackNextFilled, IconPlayerTrackPrevFilled, IconZoomScan } from '@tabler/icons-react';
import { cx } from '../../../ui';
import { Channels, type Folds } from '../../media/Channels';
import { IconButton, Playhead, Ruler, Zoom, clamp, useClock, widest } from '../../media/kit';
import type { PaneProps } from '../../media/panes';
import { exact, selOf, setOf } from '../model';
import { partsOf, type ColourNode } from '../nodes';
import { lanesOf, putLanes } from '../rows';
import { useStudio } from '../studio';
import { Num } from './menus';
import { chainOf, mapOf } from './nodes';
import { tell, useDesk3, useSolid } from './solid';

/** The keys of what is chosen, over time: the timeline and the dope sheet. The rows are those that the timeline of the Video Studio unfolds, for the chosen things only. */
const bare = (r?: string) => r?.split(':')[0] ?? '';
/** Everything that belongs to a thing: itself, its mesh, its modifiers and its materials. With nothing chosen it is the whole scene. */
export const nodesOf3 = (l: ColourNode[], ids: string[], scene: string): Set<string> => { const all = mapOf(l), out = new Set<string>(ids); if (!ids.length) { const sc = all.get(scene); return new Set([scene, bare(sc?.ins?.room), bare(sc?.ins?.eye)].filter(Boolean)); } for (const id of ids) { const n = all.get(id); if (!n) continue; if (n.op === 'object3d') { const { base, mods } = chainOf(l, n); if (base) out.add(base.id); mods.forEach((m) => out.add(m.id)); } for (const k of ['stuff', 'stuff2', 'stuff3', 'stuff4']) { const m = bare(n.ins?.[k]); if (m) out.add(m); } } return out; };
const PAD = 14, useFrame = () => { const s = useStudio(), fps = exact(setOf(s.project).fps), t = useClock(s.engine.clock); return { fps, at: Math.round(t * fps) + 1 }; };
const zoomOf = (o: PaneProps['opt'], w: number, total: number) => (o.pps as number) ?? clamp((w - (w > 520 ? 230 : 40)) / Math.max(1, total), widest(total, 2), 400);
export const KeysHead3: React.FC<PaneProps> = ({ opt, set, w }) => {
  const s = useStudio(), desk = useDesk3(), auto = useSolid((d) => d.auto), sel = useSolid((d) => d.ui.sel), { fps, at } = useFrame(), l = desk.home?.layer, last = Math.max(1, Math.round(s.total * fps)), go = (f: number) => { s.engine.pause(); s.engine.seek(clamp((f - 1) / fps, 0, s.total)); };
  const times = () => { if (!l) return []; const ids = nodesOf3(l.nodes ?? [], sel, desk.home!.scene), t = new Set<number>(); for (const [k, v] of Object.entries(l.keys ?? {})) if (k.startsWith('n:') && ids.has(partsOf(k)[0])) v.forEach((x) => t.add(x.t)); return [...t].sort((a, b) => a - b); }, hop = (d: 1 | -1) => { const now = desk.at(), all = times(), to = d > 0 ? all.find((x) => x > now + 0.4 / fps) : all.reverse().find((x) => x < now - 0.4 / fps); if (to !== undefined) { s.engine.pause(); s.engine.seek(s.engine.clock.t + (to - now)); } };
  return <><IconButton tip="Auto keying: every change makes a key" on={auto} onClick={() => tell({ auto: !auto })}><IconKeyframe size={17} /></IconButton>
    <div className="v3-set">{w > 420 && <button type="button" aria-label="First frame" onClick={() => go(1)}><IconPlayerSkipBackFilled size={14} /></button>}<button type="button" aria-label="Key before" onClick={() => hop(-1)}><IconPlayerTrackPrevFilled size={14} /></button><button type="button" aria-label={s.playing ? 'Pause' : 'Play'} disabled={!s.total} onClick={() => s.engine.toggle()}>{s.playing ? <IconPlayerPauseFilled size={15} /> : <IconPlayerPlayFilled size={15} />}</button><button type="button" aria-label="Key after" onClick={() => hop(1)}><IconPlayerTrackNextFilled size={14} /></button>{w > 420 && <button type="button" aria-label="Last frame" onClick={() => go(last)}><IconPlayerSkipForwardFilled size={14} /></button>}</div>
    <div className="p3-frame"><Num label="Frame" value={at} step={1} min={1} max={last} digits={0} onChange={(v) => go(Math.round(v))} /></div>{w > 560 && <span className="p3-of">of {last}</span>}<button type="button" className="v3-drop" data-tip="Insert a key for what is chosen" disabled={!sel.length} onClick={() => desk.run('anim.keyframe_insert')}><IconKey size={15} />{w > 640 && 'Key'}</button><span className="is-end" />
    {w > 520 && <button type="button" className="ms-chip" aria-pressed={!opt.all} onClick={() => set({ all: !opt.all })}>Only animated</button>}{w > 720 && <Zoom pps={zoomOf(opt, w, s.total)} min={widest(s.total, 2)} max={400} label="Zoom" onChange={(pps) => set({ pps })} />}<IconButton tip="Fit everything" onClick={() => set({ pps: undefined })}><IconZoomScan size={17} /></IconButton></>;
};
export const KeysBody3: React.FC<PaneProps> = ({ id, opt, set, w, h }) => {
  const s = useStudio(), desk = useDesk3(), scroller = useRef<HTMLDivElement>(null), chosen = useSolid((d) => d.ui.sel), l = desk.home?.layer, sel = l && selOf(l), wide = w > 520, head = wide ? 206 : 0, pps = zoomOf(opt, w, s.total), width = Math.max(w - head - 4, s.total * pps + PAD * 2 + 20), folds = (opt.folds as Folds) ?? {}, seek = (t: number) => { s.engine.pause(); s.engine.seek(clamp(t, 0, s.total)); };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const lanes = useMemo(() => { if (!l || !sel) return []; const all = lanesOf(s, sel, '', true, nodesOf3(l.nodes ?? [], chosen, desk.home!.scene)); return (opt.all ? all : all.filter((x) => x.keys.length || x.fns.length || x.fed)).map((x) => ({ ...x, path: x.path?.slice(1).map((y, i) => (i ? y : y.replace(/^\d+ /, ''))) })); }, [s.project, chosen, opt.all]);
  return <div className="ms-time-line p3-keys"><div className={cx('ms-lines', s.compact && 'is-compact', wide && 'is-wide')} ref={scroller} style={{ '--head': `${head}px` } as React.CSSProperties}><div className="ms-lines-in" style={{ width: head + width }}>
    <div className="ms-row is-ruler">{wide && <div className="ms-head" />}<Ruler scroller={scroller} pps={pps} pad={PAD} head={head} width={width} theme={s.theme} onSeek={seek} fps={exact(setOf(s.project).fps)} /></div>
    {h > 60 && sel && (lanes.length ? <Channels id={id} lanes={lanes} how="smooth" pps={pps} pad={PAD} head={wide} clock={s.engine.clock} snap={s.snap} folds={folds} setFolds={(f) => set({ folds: f })} put={(list, tag) => putLanes(s, sel, list, tag)} turn={(x, v, tag) => s.turn(sel, { [x.id]: v }, tag)} clearFns={(x) => s.setFns(sel, x.id, undefined)} graph={(x) => { s.select(sel); s.graph(x.id); }} seek={seek} /> : h > 90 && <p className="ms-note p3-empty">{chosen.length ? 'Nothing moves yet. Press I over the 3D view, or the diamond beside a number.' : 'Choose a thing to see its keys.'}</p>)}
    <Playhead clock={s.engine.clock} scroller={scroller} pps={pps} pad={PAD} head={head} playing={s.playing} /></div></div></div>;
};
