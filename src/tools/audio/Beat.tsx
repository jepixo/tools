import React, { useRef, useState } from 'react';
import { IconKeyboard, IconMetronome } from '@tabler/icons-react';
import { cx } from '../../ui';
import { formatAudioTime } from '../../utils/audioCore';
import { IconButton, clamp, useClock } from '../media/kit';
import { Pop } from '../media/panes';
import { WAYS, keyFor, useWay } from './hands';
import type { Player } from './mixer';
import { useStudio } from './studio';
import { KEYS, SCALES, bpmOf, inBars, spoken } from './time';

/* The part of the transport that keeps time. */

/** Tempo: drag it, type it or tap it. */
const Tempo: React.FC = () => {
  const s = useStudio(), b = s.band!, bpm = bpmOf(s.project), from = useRef<{ y: number; v: number; moved: boolean } | null>(null), slid = useRef(false), [typed, setTyped] = useState<string>(), put = (v: number) => b.tune({ bpm: clamp(Math.round(v * 100) / 100, 20, 400) }, 'bpm');
  if (typed !== undefined) return <input className="bt-tempo" autoFocus aria-label="Beats a minute" inputMode="decimal" value={typed} onFocus={(e) => e.currentTarget.select()} onChange={(e) => setTyped(e.target.value)} onBlur={() => { const v = parseFloat(typed.replace(',', '.')); if (Number.isFinite(v)) put(v); setTyped(undefined); }} onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); if (e.key === 'Escape') setTyped(undefined); }} />;
  return <button type="button" className="bt-tempo" role="slider" aria-label="Beats a minute" aria-valuemin={20} aria-valuemax={400} aria-valuenow={bpm} data-tip="Drag it, or click to type" onPointerDown={(e) => { if (e.button) return; e.currentTarget.setPointerCapture(e.pointerId); from.current = { y: e.clientY, v: bpm, moved: false }; }} onPointerMove={(e) => { const f = from.current; if (!f) return; const d = f.y - e.clientY; if (!f.moved && Math.abs(d) < 4) return; f.moved = true; put(Math.round(f.v + d / (e.shiftKey ? 20 : 3))); }} onPointerUp={() => { slid.current = !!from.current?.moved; from.current = null; }} onClick={() => { if (!slid.current) setTyped(String(bpm)); slid.current = false; }} onPointerCancel={() => { from.current = null; }} onKeyDown={(e) => { const by = { ArrowUp: 1, ArrowDown: -1 }[e.key]; if (by) { e.preventDefault(); e.stopPropagation(); put(bpm + by); } else if (e.key === 'Enter') { e.preventDefault(); setTyped(String(bpm)); } }}><b>{Math.round(bpm * 100) / 100}</b><small>bpm</small></button>;
};
const METRES: [number, number][] = [[4, 4], [3, 4], [2, 4], [5, 4], [6, 4], [7, 4], [6, 8], [7, 8], [9, 8], [12, 8]];
const TIDY: [number, string][] = [[0, 'As I played it'], [0.25, 'To the nearest 1/16'], [0.5, 'To the nearest 1/8'], [1 / 3, 'To the nearest triplet'], [0.125, 'To the nearest 1/32']];
export const Beat: React.FC<{ tidy: number; setTidy: (v: number) => void; countIn: boolean; setCountIn: (v: boolean) => void }> = ({ tidy, setTidy, countIn, setCountIn }) => {
  const s = useStudio(), b = s.band!, way = useWay(), p = s.project, beats = p.set?.beats ?? 4, unit = p.set?.unit ?? 4, taps = useRef<number[]>([]);
  const tap = () => { const t = performance.now(), l = taps.current; if (l.length && t - l[l.length - 1] > 2200) l.length = 0; l.push(t); if (l.length > 8) l.shift(); if (l.length > 2) b.tune({ bpm: clamp(Math.round(60000 / ((l[l.length - 1] - l[0]) / (l.length - 1))), 20, 400) }, 'bpm'); };
  return <div className="bt"><Tempo />{!s.compact && <button type="button" className="ms-tog bt-tap" data-tip="Tap along to set the tempo" onPointerDown={tap} onKeyDown={(e) => { if (e.key === 'Enter') tap(); }}>Tap</button>}
    <Pop tip="Beats in a bar" className="bt-metre" button={<>{beats}/{unit}</>}>{(shut) => METRES.map(([a, z]) => <button key={`${a}/${z}`} type="button" aria-pressed={a === beats && z === unit} onClick={() => { shut(); b.tune({ beats: a, unit: z }); }}>{a}/{z}</button>)}</Pop>
    {!s.compact && <Pop tip="Key of the song" wide className="bt-key" button={<>{KEYS[p.set?.key ?? 0]} {SCALES[p.set?.scale ?? 0][0].toLowerCase()}</>}>{() => <div className="nt-scale"><div className="nt-keys12">{KEYS.map((k, i) => <button key={k} type="button" aria-pressed={i === (p.set?.key ?? 0)} onClick={() => b.tune({ key: i })}>{k}</button>)}</div><div className="nt-list">{SCALES.map(([n], i) => <button key={n} type="button" aria-pressed={i === (p.set?.scale ?? 0)} onClick={() => b.tune({ scale: i })}>{n}</button>)}</div></div>}</Pop>}
    <IconButton tip="Click on every beat" keys={keyFor(way.keys, 'tick')} on={b.tick} onClick={() => b.setTick(!b.tick)}><IconMetronome size={18} /></IconButton>
    <Pop tip="Keeping time" className="pn-more bt-more" button="⋯">{(shut) => <div className="bt-opts"><button type="button" aria-pressed={countIn} onClick={() => setCountIn(!countIn)}>Count in one bar before recording</button><button type="button" aria-pressed={inBars(p)} onClick={() => b.tune({ bars: !inBars(p) })}>Timeline in bars and beats</button><label><span>Swing</span><input type="range" aria-label="Swing" min={0} max={1} step={0.01} value={p.set?.swing ?? 0} style={{ '--p': p.set?.swing ?? 0 } as React.CSSProperties} onChange={(e) => b.tune({ swing: Number(e.target.value) }, 'swing')} /></label><h4>Notes I record go</h4>{TIDY.map(([v, n]) => <button key={n} type="button" aria-pressed={v === tidy} onClick={() => { shut(); setTidy(v); }}>{n}</button>)}</div>}</Pop>
    {!s.compact && <IconButton tip="Play with the computer keys" keys={keyFor(way.keys, 'typing')} on={b.typingOn} onClick={() => b.setTyping(!b.typingOn)}><IconKeyboard size={18} /></IconButton>}</div>;
};
/** Where the song is, in bars or in seconds. A press changes which. */
export const Where: React.FC<{ player: Player; total: number }> = ({ player, total }) => { const s = useStudio(), t = useClock(player.clock), bars = inBars(s.project); return <button type="button" className="ms-clock" data-tip="Bars or seconds" onClick={() => s.band!.tune({ bars: !bars })}><b>{bars ? spoken(s.project, t) : formatAudioTime(t)}</b><small>{bars ? formatAudioTime(t) : formatAudioTime(total)}</small></button>; };
/** The way of working, at the top right. */
export const WayPick: React.FC<{ onPick: (id: string) => void }> = ({ onPick }) => { const now = useWay(); return <Pop tip="Work the way you are used to" wide className="wy-b" button={<><span>{now.id === 'own' ? 'Mode' : now.name}</span></>}>{(shut) => <div className="wy"><h4>Work the way you are used to</h4>{WAYS.map((w) => <button key={w.id} type="button" className={cx(w === now && 'is-on')} aria-pressed={w === now} onClick={() => { shut(); onPick(w.id); }}><b>{w.name}</b><small>{w.about}</small></button>)}<p className="ms-note">Panels, mouse and keys change. Your song and its sound stay as they are.</p></div>}</Pop>; };
