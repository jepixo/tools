import React, { useRef, useState } from 'react';
import { IconArrowBackUp, IconArrowForwardUp, IconArrowsMaximize, IconArrowsMinimize } from '@tabler/icons-react';
import { cx } from '../../../ui';
import { isPaint, sample } from '../../../studio/brush';
import { get, redo, set, undo, useStudio } from '../../../studio/store';
import { recent, takeUp } from './brushes';
import { useImage } from './context';
import type { Kit } from './kits';

/** A slider at the edge, for the thumb of the hand that does not draw. */
const Slide: React.FC<{ label: string; value: number; word: string; onChange: (v: number) => void; children?: React.ReactNode }> = ({ label, value, word, onChange, children }) => {
  const at = useRef<HTMLDivElement>(null), from = useRef<{ y: number; v: number } | null>(null), [on, setOn] = useState(false), fit = (v: number) => Math.min(1, Math.max(0, v));
  return <div ref={at} className={cx('im-thumb', on && 'is-on')} role="slider" tabIndex={0} aria-label={label} aria-orientation="vertical" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(value * 100)} aria-valuetext={word} style={{ '--v': value } as React.CSSProperties}
    onPointerDown={(e) => { e.stopPropagation(); at.current!.setPointerCapture(e.pointerId); from.current = { y: e.clientY, v: value }; setOn(true); }} onPointerMove={(e) => { const f = from.current; if (f) onChange(fit(f.v + (f.y - e.clientY) / at.current!.clientHeight)); }} onPointerUp={() => { from.current = null; setOn(false); }} onPointerCancel={() => { from.current = null; setOn(false); }}
    onKeyDown={(e) => { const d = { ArrowUp: 0.02, ArrowRight: 0.02, ArrowDown: -0.02, ArrowLeft: -0.02 }[e.key]; if (d) { e.preventDefault(); onChange(fit(value + d)); } }}><i />{on && <output>{children}<b>{word}</b></output>}</div>;
};
const Last: React.FC<{ kit: Kit }> = ({ kit }) => { const put = (el: HTMLSpanElement | null) => { if (el && !el.firstChild) el.append(sample({ flow: 1, hard: 0.9, tolerance: 0, ...kit }, 44, 30)); }; return <span ref={put} className="im-stroke" />; };
/** What a hand needs while it draws: size, strength, and the last brushes. */
export const HandBar: React.FC<{ on: boolean }> = ({ on }) => {
  const tool = useStudio((s) => s.tool), b = useStudio((s) => s.brush), z = useStudio((s) => s.view.z), { full } = useImage(); if (!isPaint(tool) || !(on || full)) return null; const up = (p: object) => set({ brush: { ...get().brush, ...p } }), d = Math.min(180, Math.max(2, b.size * z)), v = Math.sqrt((b.size - 1) / 999);
  return <><div className="im-hand stage-ui"><Slide label="Size" value={Math.min(1, v)} word={`${b.size} px`} onChange={(k) => up({ size: Math.max(1, Math.round(1 + k * k * 999)) })}><span style={{ width: d, height: d }} /></Slide>{tool !== 'heal' && <Slide label="Opacity" value={b.flow} word={`${Math.round(b.flow * 100)}%`} onChange={(flow) => up({ flow: Math.max(0.01, flow) })} />}</div>
    {recent().length > 1 && <div className="im-hand is-right stage-ui" role="group" aria-label="Last brushes">{recent().map(([name, kit]) => <button key={name} type="button" aria-label={name} data-tip={name} aria-pressed={b.name === name} onClick={() => takeUp(name, kit)}><Last kit={kit} /></button>)}</div>}</>;
};
/** Everything but the canvas out of the way, and back. */
export const FullButton: React.FC = () => { const { full, setFull, rail } = useImage(), past = useStudio((s) => s.past), future = useStudio((s) => s.future); const pair = <><button type="button" aria-label="Undo" disabled={!past} onClick={undo}><IconArrowBackUp size={20} /></button><button type="button" aria-label="Redo" disabled={!future} onClick={redo}><IconArrowForwardUp size={20} /></button></>;
  return full ? <div className="im-full stage-ui">{pair}<button type="button" aria-label="Show the panels again" data-tip="Show the panels again  Ctrl Space" onClick={() => setFull(false)}><IconArrowsMinimize size={20} /></button></div> : <div className="im-full stage-ui">{/* The tools are in the rail then, which has no room for these two. */ rail && pair}<button type="button" aria-label="Only the canvas" data-tip="Only the canvas  Ctrl Space" onClick={() => setFull(true)}><IconArrowsMaximize size={20} /></button></div>; };
