import React, { useEffect, useMemo } from 'react';
import type { ToolContextProps } from '../../../types/tool';
import { HUE } from '../../../app/ToolIcon';
import type { Editor } from '../../media/panes';
import { leavesOf } from '../../media/panes';
import { WayPick } from '../../media/WayPick';
import { EDITORS } from '../panels';
import { VideoStudioTool, type Own } from '../VideoStudioTool';
import { CURVES3 } from './panels';
import { Keys3 } from './parts';
import { Agent } from './agent';
import { Export3Body, PICKS3, Taker, bring, isModel } from './Models';
import { startNodes, untouched } from './start';
import { WAYS, takeWay, useWay } from './ways';
import { speak3 } from './words';
import './solid.css';

/** Those that belong to things in space first, then all others. */
const MINE = ['view3d', 'outline3d', 'props3d', 'keys3d', 'curves', 'nodes', 'script3d'];
const PANELS: Record<string, Editor> = (() => { const all: Record<string, Editor> = { ...EDITORS, curves: CURVES3 }, order = [...MINE.filter((k) => k in all), ...Object.keys(all).filter((k) => !MINE.includes(k))]; return Object.fromEntries(order.map((k) => [k, { ...all[k], ...(k === 'timeline' && { name: 'Clips' }), ...(k === 'export' && { Body: Export3Body }), ...(k === 'player' && { name: 'Camera' }), ...(MINE.includes(k) && { group: '3D' }) }])); })();
/** Layouts whose panels are all there. */
const layouts = WAYS.map((w) => ({ id: w.id, spaces: () => w.spaces().filter((x) => leavesOf(x.root).every((l) => l.kind in EDITORS)) }));
const Inside3: React.FC = () => <><Agent /><Taker /></>;
/** The 3D Studio: the Video Studio with other panels in front. Its projects are the same, so a scene can go on as a film, and a film can take in a scene. */
export const Solid3DTool: React.FC<ToolContextProps> = (p) => {
  const way = useWay(), own = useMemo((): Own => ({ id: '3d-studio', name: '3D Studio', hue: HUE.blue, className: 'is-3d', theme: { key: 'jpxo_3d_theme', first: 'dark' }, layouts, now: way.id, editors: PANELS, main: 'view3d', rest: 'props3d', untitled: 'Untitled scene', blind: ['view3d', 'outline3d', 'props3d', 'keys3d', 'script3d', 'curves', 'timeline', 'library', 'project', 'export'], start: startNodes, untouched, Keys: Keys3, Inside: Inside3, takes: { picks: PICKS3, is: isModel, take: bring }, pick: <WayPick ways={WAYS} now={way.id} onPick={takeWay} note="Panels, mouse and keys change. Your scene stays as it is." /> }), [way]);
  speak3(way.axes); useEffect(() => { speak3(way.axes); return () => speak3(); }, [way]);
  return <VideoStudioTool {...p} own={own} />;
};
