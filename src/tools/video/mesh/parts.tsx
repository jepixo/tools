import React from 'react';
import { IconAdjustmentsHorizontal, IconArrowsMove, IconBinaryTree2, IconChartLine, IconCode, IconCube3dSphere, IconDownload, IconKeyframes, IconMovie, IconPlus, IconPointer, IconRotate, IconScale, IconSearch, IconTimeline, IconTopologyStar3, IconVector } from '@tabler/icons-react';
import { ScriptBody, ScriptHead } from '../script/ScriptPanel';
import { cx } from '../../../ui';
import { CurvesBody, CurvesHead, type CurvesProps } from '../../media/curves';
import { openMenu } from '../../media/Ctx';
import type { PaneProps } from '../../media/panes';
import { selOf } from '../model';
import { lanesOf } from '../rows';
import { useStudio } from '../studio';
import { KeysBody3, KeysHead3, nodesOf3 } from './Keys';
import { menuOf } from './menus';
import { OutlineBody, OutlineHead } from './Outline';
import { PropsBody3, PropsHead3 } from './Props';
import { tell, useDesk3, useSolid, type Tool } from './solid';
import { ViewBody, ViewHead, askFront } from './ViewPanel';

/** All panels for things in space, in one piece that is only loaded when one of them is open. */
/** The graph editor for what is chosen in the scene. */
function useCurves3(p: PaneProps): CurvesProps {
  const s = useStudio(), desk = useDesk3(), chosen = useSolid((d) => d.ui.sel), l = desk.home?.layer, sel = l && selOf(l), all = l && sel ? lanesOf(s, sel, (p.opt.lane as string) ?? '', true, nodesOf3(l.nodes ?? [], chosen, desk.home!.scene)) : [], lit = all.filter((x) => x.keys.length || x.fns.length || x.id === p.opt.lane), lanes = (lit.length ? lit : all).map((x) => ({ ...x, group: x.path?.slice(1).join(' › ').replace(/^\d+ /, '') }));
  return { ...p, lanes, how: 'smooth', total: s.total, clock: s.engine.clock, playing: s.playing, theme: s.theme, compact: s.compact, empty: 'Choose a thing to see its curves.', put: (x, keys, tag) => sel && s.setKeys(sel, x.id, keys, undefined, tag), putFns: (x, fns, tag) => sel && s.setFns(sel, x.id, fns, tag), seek: (t) => { s.engine.pause(); s.engine.seek(t); } };
}
const Curves3Head: React.FC<PaneProps> = (p) => <CurvesHead {...useCurves3(p)} />, Curves3Body: React.FC<PaneProps> = (p) => <CurvesBody {...useCurves3(p)} />;
const PARTS: Record<string, { Head: React.FC<PaneProps>; Body: React.FC<PaneProps> }> = { view3d: { Head: ViewHead, Body: ViewBody }, outline3d: { Head: OutlineHead, Body: OutlineBody }, props3d: { Head: PropsHead3, Body: PropsBody3 }, keys3d: { Head: KeysHead3, Body: KeysBody3 }, script3d: { Head: ScriptHead, Body: ScriptBody }, curves: { Head: Curves3Head, Body: Curves3Body } };
export const Part3: React.FC<PaneProps & { kind: string; head?: boolean }> = ({ kind, head, ...p }) => { const X = head ? PARTS[kind].Head : PARTS[kind].Body; return <X {...p} />; };

/** What the row of keys on a phone offers for things in space. */
export const Keys3: React.FC<{ sheet: string; open: (id: string, p?: Record<string, unknown>) => void }> = ({ sheet, open }) => {
  const desk = useDesk3(), tool = useSolid((d) => d.tool), mode = useSolid((d) => d.ui.mode), key = (name: string, icon: React.ReactNode, run: (e: React.MouseEvent) => void, on = false) => <button key={name} type="button" className={cx(on && 'is-on')} aria-pressed={on} onClick={run}>{icon}<span>{name}</span></button>, hold = (name: string, icon: React.ReactNode, t: Tool) => key(name, icon, () => tell({ tool: tool === t ? 'select' : t }), tool === t), list = (name: string) => (e: React.MouseEvent) => openMenu(e, menuOf(askFront, name, desk), name.replace(/^./, (x) => x.toUpperCase()));
  return <>{key('Add', <IconPlus size={22} />, list('add'))}{key(mode === 'edit' ? 'Edit' : mode === 'pose' ? 'Pose' : 'Object', <IconVector size={22} />, list('mode'), mode !== 'object')}{hold('Move', <IconArrowsMove size={22} />, 'move')}{hold('Rotate', <IconRotate size={22} />, 'turn')}{hold('Scale', <IconScale size={22} />, 'size')}{key('Actions', <IconPointer size={22} />, list('context'))}
    {([['props3d', 'Properties', IconAdjustmentsHorizontal], ['outline3d', 'Outliner', IconBinaryTree2], ['nodes', 'Nodes', IconTopologyStar3], ['keys3d', 'Keyframes', IconKeyframes], ['curves', 'Curves', IconChartLine], ['script3d', 'Script', IconCode], ['player', 'Render', IconCube3dSphere], ['timeline', 'Timeline', IconTimeline], ['library', 'Library', IconMovie], ['export', 'Export', IconDownload]] as const).map(([id, name, Icon]) => key(name, <Icon size={22} />, () => open(id), sheet === id))}{key('Search', <IconSearch size={22} />, () => askFront('menu:search'))}</>;
};
