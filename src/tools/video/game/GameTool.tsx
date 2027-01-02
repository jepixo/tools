import React, { useEffect, useMemo } from 'react';
import { IconAdjustmentsHorizontal, IconArrowsMove, IconBinaryTree2, IconCode, IconCube, IconDeviceGamepad2, IconDownload, IconFolders, IconListDetails, IconMovie, IconPlayerPlay, IconPlayerStop, IconPlugConnected, IconGridDots, IconPlus, IconPointer, IconRotate, IconScale, IconSettings, IconTimeline, IconTopologyStar3 } from '@tabler/icons-react';
import type { ToolContextProps } from '../../../types/tool';
import { HUE } from '../../../app/ToolIcon';
import { cx } from '../../../ui';
import { openMenu } from '../../media/Ctx';
import { leavesOf, type Editor } from '../../media/panes';
import { WayPick } from '../../media/WayPick';
import { EDITORS } from '../panels';
import { useStudio } from '../studio';
import { VideoStudioTool, type Own } from '../VideoStudioTool';
import { Agent } from '../mesh/agent';
import { menuOf } from '../mesh/menus';
import { CURVES3 } from '../mesh/panels';
import { solid, tell, useDesk3, useSolid, type Tool } from '../mesh/solid';
import { untouched } from '../mesh/start';
import { askFront } from '../mesh/ViewPanel';
import { takeWay, useWay } from '../mesh/ways';
import { speak3 } from '../mesh/words';
import { ask, halt, start as begin, useLive } from './live';
import { PLAIN, begun } from './starts';
import { Boxes, PlayBar } from './deck';
import { Stage } from './parts';
import { GameExport, saveGame } from './Export';
import { ExportBody } from '../Export';
import { GAME_WAYS } from './ways';
import '../mesh/solid.css';
import './game.css';

const MINE = ['play', 'view3d', 'outline3d', 'props3d', 'signals', 'gamedraw', 'gamefiles', 'script3d', 'nodes', 'output', 'keys3d', 'curves'], NAMES: Record<string, string> = { player: 'Screen', timeline: 'Layers', library: 'Library', outline3d: 'Scene', props3d: 'Inspector' };
const PANELS: Record<string, Editor> = (() => { const all: Record<string, Editor> = { ...EDITORS, curves: CURVES3 }, order = [...MINE.filter((k) => k in all), ...Object.keys(all).filter((k) => !MINE.includes(k))]; const View = all.view3d.Body; all.view3d = { ...all.view3d, Body: (p) => <Stage {...p} View={View} /> }; all.script3d = { ...all.script3d, full: true }; for (const k of ['props3d', 'outline3d', 'gamefiles', 'signals', 'library']) if (all[k]) all[k] = { ...all[k], tall: true }; all.export = { ...all.export, Body: () => <div className="gs-export"><GameExport /><ExportBody /></div> }; return Object.fromEntries(order.map((k) => [k, { ...all[k], ...(NAMES[k] && { name: NAMES[k] }), ...(MINE.includes(k) && { group: 'Game' }) }])); })();
const layouts = GAME_WAYS.map((w) => ({ id: w.id, spaces: () => w.spaces().filter((x) => leavesOf(x.root).every((l) => l.kind in PANELS)) }));
const KEEP = 'jpxo_game_way', kept = () => { try { return localStorage.getItem(KEEP) ?? ''; } catch { return ''; } }, keep = (id: string) => { try { localStorage.setItem(KEEP, id); } catch { /* private window */ } takeWay(id); };
/** The row of keys on a phone. */
const Keys: Own['Keys'] = ({ sheet, open }) => {
  const s = useStudio(), desk = useDesk3(), l = useLive(), tool = useSolid((d) => d.tool), key = (name: string, icon: React.ReactNode, run: (e: React.MouseEvent) => void, on = false) => <button key={name} type="button" className={cx(on && 'is-on')} aria-pressed={on} onClick={run}>{icon}<span>{name}</span></button>, hold = (name: string, icon: React.ReactNode, t: Tool) => key(name, icon, () => tell({ tool: tool === t ? 'select' : t }), tool === t), list = (name: string) => (e: React.MouseEvent) => openMenu(e, menuOf(askFront, name, desk), name.replace(/^./, (x) => x.toUpperCase()));
  return <>{l.on ? key('Stop', <IconPlayerStop size={22} />, halt, true) : key('Play', <IconPlayerPlay size={22} />, () => { open('play'); s.engine.pause(); begin(s.trail.at(-1)?.id ?? ''); })}{key('Add', <IconPlus size={22} />, () => ask('add'))}{hold('Move', <IconArrowsMove size={22} />, 'move')}{hold('Rotate', <IconRotate size={22} />, 'turn')}{hold('Scale', <IconScale size={22} />, 'size')}{key('Actions', <IconPointer size={22} />, list('context'))}
    {([['props3d', 'Inspector', IconAdjustmentsHorizontal], ['outline3d', 'Scene', IconBinaryTree2], ['script3d', 'Script', IconCode], ['nodes', 'Nodes', IconTopologyStar3], ['play', 'Game', IconDeviceGamepad2], ['gamedraw', '2D', IconGridDots], ['signals', 'Signals', IconPlugConnected], ['gamefiles', 'Files', IconFolders], ['output', 'Output', IconListDetails], ['player', 'Screen', IconCube], ['timeline', 'Layers', IconTimeline], ['library', 'Library', IconMovie], ['export', 'Export', IconDownload]] as const).map(([id, name, Icon]) => key(name, <Icon size={22} />, () => open(id), sheet === id))}{key('Settings', <IconSettings size={22} />, () => ask('set'))}</>;
};
/** A new game is asked what kind it is to be, once. */
let greeted = false; const Inside: React.FC = () => { const s = useStudio(), first = s.project.clips[0]?.nodes; useEffect(() => () => halt(), []); useEffect(() => { if (greeted || !first) return; greeted = true; if (untouched.has(first) && !(window as unknown as { tellGame?: boolean }).tellGame) ask('new'); }, [first]); return <><Agent /><Boxes /></>; };
/** The Game Studio: the 3D Studio and the Video Studio with a play button. A game is a project like any other, and everything the other studios make can be in it. */
export const GameTool: React.FC<ToolContextProps> = (p) => {
  const was = useMemo(() => { const { way } = solid(), mine = kept(); takeWay(GAME_WAYS.some((w) => w.id === mine) ? mine : GAME_WAYS[0].id); return way; }, []), way = useWay(), now = GAME_WAYS.some((w) => w.id === way.id) ? way.id : GAME_WAYS[0].id;
  const own = useMemo((): Own => ({ id: 'game-studio', name: 'Game Studio', hue: HUE.green, className: 'is-3d is-game', theme: { key: 'jpxo_3d_theme', first: 'dark' }, layouts, now, editors: PANELS, main: 'view3d', rest: 'props3d', untitled: 'Untitled game', rooms: ['gamedraw', 'script3d'], blind: ['output', 'signals', 'gamedraw', 'gamefiles', 'view3d', 'outline3d', 'props3d', 'keys3d', 'script3d', 'curves', 'timeline', 'library', 'project', 'export'], save: (s) => void saveGame(s), start: () => begun(PLAIN).nodes, untouched, Keys, Inside, pick: <><PlayBar /><WayPick ways={GAME_WAYS} now={now} onPick={keep} note="Panels, mouse and keys change. Your game stays as it is." /></> }), [now]);
  speak3(way.axes); useEffect(() => { speak3(way.axes); return () => speak3(); }, [way]); useEffect(() => () => takeWay(was), [was]);
  return <VideoStudioTool {...p} own={own} />;
};
