import React, { useCallback, useEffect, useRef, useState } from 'react';
import type { ToolContextProps } from '../../../types/tool';
import { HUE } from '../../../app/ToolIcon';
import { useTheme } from '../../../app/theme';
import { cx, toast } from '../../../ui';
import { TopBar, UndoContext, useMedia } from '../../media/kit';
import { MenuHost } from '../../media/Ctx';
import { PhoneStage } from '../../media/Phone';
import { Panes, SpaceTabs, leaf, split, useSpaces, type Space } from '../../media/panes';
import { load, open, pack } from './file';
import { keep, kept } from './keep';
import { SCULPT } from './panels';
import { SculptContext, begin, useSculpt, type Sculpt } from './studio';
import './sculpt.css';

/** The studio one sculpts in: clay in the middle, brushes at one side, things and settings at the other. */
const ship = (): Space[] => [
  { id: 'sculpt', name: 'Sculpt', root: split('x', 0.16, leaf('brushes'), split('x', 0.76, leaf('view'), split('y', 0.3, leaf('things'), leaf('brush')))) },
  { id: 'form', name: 'Form', root: split('x', 0.72, leaf('view'), split('y', 0.32, leaf('things'), leaf('form'))) },
  { id: 'paint', name: 'Paint', root: split('x', 0.19, split('y', 0.62, leaf('colour'), leaf('picture')), split('x', 0.76, leaf('view'), split('y', 0.5, leaf('brush'), leaf('look')))) },
  { id: 'detail', name: 'Detail', root: split('x', 0.2, split('y', 0.5, leaf('surface'), leaf('mask')), split('x', 0.74, leaf('view'), split('y', 0.5, leaf('brush'), leaf('bend')))) },
  { id: 'files', name: 'Files', root: split('x', 0.74, leaf('view'), split('y', 0.5, leaf('files'), leaf('maps'))) },
];
const LINE = ['brushes', 'brush', 'things', 'form', 'colour', 'look', 'mask', 'bend', 'surface', 'picture', 'maps', 'files'];
const Shell: React.FC<{ name: string; setName: (v: string) => void }> = ({ name, setName }) => {
  const s = useSculpt(), d = s.desk, [theme, setTheme] = useTheme(), compact = useMedia('(max-width: 900px), (max-height: 520px)'), lying = useMedia('(max-height: 520px) and (orientation: landscape)'), spaces = useSpaces('jpxo_sculpt_panels2', ship, (k) => k in SCULPT), [sheet, setSheet] = useState(''), [opts, setOpts] = useState<Record<string, Record<string, unknown>>>({}), back = { undo: () => s.undo(), redo: () => s.redo(), canUndo: d.past.length > 0, canRedo: d.next.length > 0 };
  const take = useCallback(async (l: File[]) => { for (const f of l) await open(d, f).catch((x: unknown) => toast(x instanceof Error ? x.message : 'This file could not be opened', 'bad')); s.fit(true); }, [d, s]);
  return <UndoContext.Provider value={null}><div className={cx('ms is-video is-sculpt', compact && 'is-compact')} data-theme={theme} style={{ '--hue': HUE.red } as React.CSSProperties} onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); if (e.dataTransfer.files.length) void take([...e.dataTransfer.files]); }}>
    <TopBar id="sculpt-studio" name="Sculpt Studio" project={name} onProject={setName} theme={theme} onTheme={setTheme} {...back} middle={compact ? undefined : <SpaceTabs spaces={spaces} />} />
    {compact ? <><PhoneStage editors={SCULPT} open={sheet} onClose={() => setSheet('')} main="view" bare wide={lying} first={{ x: 0.44, y: 0.42 }} view={(id, w, h) => ({ id, w, h, opt: opts[id] ?? {}, set: (p) => setOpts((o) => ({ ...o, [id]: { ...o[id], ...p } })) })} /><div className="ms-foot"><nav className="ms-keys" aria-label="Tools">{LINE.map((id) => { const { name: word, icon: Icon } = SCULPT[id]; return <button key={id} type="button" aria-pressed={sheet === id} onClick={() => setSheet(sheet === id ? '' : id)}><Icon size={22} /><span>{word}</span></button>; })}</nav></div></>
      : <div className="pn-stage"><Panes key={spaces.now.id} root={spaces.now.root} onRoot={spaces.setRoot} editors={SCULPT} hue={HUE.red} /></div>}
    <MenuHost />
  </div></UndoContext.Provider>;
};
export const SculptStudioTool: React.FC<ToolContextProps> = ({ attachedFiles }) => {
  const [s, setS] = useState<Sculpt>(), [bad, setBad] = useState(''), [name, setName] = useState('Untitled sculpt'), given = useRef(attachedFiles), nameNow = useRef(name); nameNow.current = name;
  useEffect(() => { let on = true; void (async () => { try { const x = await begin(); const was = await kept().catch(() => undefined); if (was) try { load(x.desk, await was.b.arrayBuffer()); setName(was.name); } catch (e) { console.warn(e); } if (!on) return; setS(x); for (const f of given.current ?? []) await open(x.desk, f).catch((e: unknown) => toast(e instanceof Error ? e.message : 'This file could not be opened', 'bad')); } catch (e) { if (on) setBad(e instanceof Error ? e.message : String(e)); } })(); return () => { on = false; }; }, []);
  /* Everything is kept a moment after the hand has come to rest. */
  useEffect(() => { if (!s) return; let had = s.desk.forms, timer = 0, told = false; const save = () => { timer = 0; if (s.hand.doing || s.desk.busy) { timer = window.setTimeout(save, 1500); return; } if (had === s.desk.forms) return; had = s.desk.forms; void keep(pack(s.desk), nameNow.current).then(() => { told = false; }).catch((e) => { console.warn('The sculpt could not be kept', e); if (!told) { told = true; toast('This sculpt is too large to keep in the browser. Save it as a file under Files.', 'bad', 9000); } }); }, off = s.desk.sub(() => { if (!timer && had !== s.desk.forms) timer = window.setTimeout(save, 2500); }), hide = () => { if (document.hidden && timer) { clearTimeout(timer); save(); } }; document.addEventListener('visibilitychange', hide); return () => { off(); if (timer) { clearTimeout(timer); save(); clearTimeout(timer); } document.removeEventListener('visibilitychange', hide); }; }, [s]);
  if (!s) return <div className="ms is-video is-sculpt" data-theme="dark"><p className="sc-wait">{bad || 'Getting the clay ready'}</p></div>;
  return <SculptContext.Provider value={s}><Shell name={name} setName={setName} /></SculptContext.Provider>;
};
Object.assign(SculptStudioTool, { studio: true });
