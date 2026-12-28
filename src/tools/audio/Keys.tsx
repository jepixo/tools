import React, { useEffect, useRef, useState } from 'react';
import { PresetList } from './Inst';
import { unplayed } from './mixer';
import { IconChevronLeft, IconChevronRight, IconKeyboard, IconPlugConnected } from '@tabler/icons-react';
import { PickSound, PickTrack } from './PickTrack';
import { cx } from '../../ui';
import { HUE } from '../../app/ToolIcon';
import { IconButton, clamp } from '../media/kit';
import { Pop, type PaneProps } from '../media/panes';
import { drumKeys } from './Notes';
import { useDown } from './faces';
import { STAMPS, stamped } from './ideas';
import { useStudio } from './studio';
import { fits, keyOf, noteName, pulled } from './time';

/* Keys to play on, with a finger, a mouse, the computer's keys or a MIDI keyboard. */
const WHITE = [0, 2, 4, 5, 7, 9, 11], isBlack = (p: number) => !WHITE.includes(((p % 12) + 12) % 12);

export const KeysHead: React.FC<PaneProps> = ({ opt, set }) => {
  const s = useStudio(), b = s.band; if (!b) return null; const low = (opt.low as number) ?? 48, stamp = (opt.stamp as number) ?? 0, fit = !!opt.fit;
  return <><IconButton tip="Lower" onClick={() => set({ low: Math.max(0, low - 12) })}><IconChevronLeft size={17} /></IconButton><span className="ky-oct">{noteName(low)}</span><IconButton tip="Higher" onClick={() => set({ low: Math.min(96, low + 12) })}><IconChevronRight size={17} /></IconButton>
    <Pop tip="One key plays" button={<>{STAMPS[stamp][0]}</>}>{(shut) => STAMPS.map(([n], i) => <button key={n} type="button" aria-pressed={i === stamp} onClick={() => { shut(); set({ stamp: i }); }}>{n}</button>)}</Pop>
    <button type="button" className="pn-pop-b" aria-pressed={fit} data-tip="Every key plays a note of the scale" onClick={() => set({ fit: !fit })}>Only the scale</button>
    <span className="is-end">{!s.compact && <IconButton tip={b.typingOn ? 'The computer keys play notes' : 'Play with the computer keys'} on={b.typingOn} onClick={() => b.setTyping(!b.typingOn)}><IconKeyboard size={18} /></IconButton>}<Midi /></span></>;
};
/** The MIDI keyboards that are plugged in. Asks the browser for them once it is pressed. */
export const Midi: React.FC = () => { const b = useStudio().band!, m = b.midi; return <Pop tip="MIDI keyboards" button={<><IconPlugConnected size={17} />{m.names.length > 0 && <i className="au-dot" style={{ '--hue': HUE.green } as React.CSSProperties} />}</>}>{() => <div className="ky-midi">{m.state === 'none' ? <p className="ms-note">This browser cannot reach MIDI keyboards.</p> : m.names.length ? m.names.map((n) => <p key={n}>{n}</p>) : <p className="ms-note">{m.state === 'on' ? 'Nothing is plugged in yet. It will show up by itself.' : m.state === 'no' ? 'The browser was told not to allow MIDI.' : 'Plug a keyboard in and connect it.'}</p>}{m.state !== 'on' && m.state !== 'none' && <button type="button" onClick={() => void m.ask()}>Connect</button>}</div>}</Pop>; };

export const KeysBody: React.FC<PaneProps> = ({ opt, set, w, h }) => {
  const s = useStudio(), b = s.band, down = useDown(), held = useRef(new Map<number, { key: number; out: number[] }>()), low = (opt.low as number) ?? 48, stamp = (opt.stamp as number) ?? 0, fit = !!opt.fit, box = useRef<HTMLDivElement>(null), [mod, setMod] = useState(0), [bend, setBend] = useState(0);
  /* Lets go when the keys go away, and not with every change of the song while a key is held. */ const last = useRef(b); last.current = b; useEffect(() => () => { held.current.forEach((x) => x.out.forEach((p) => last.current?.release(p))); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  if (!b) return <p className="au-none">Open the Audio studio to play.</p>;
  if (unplayed(s.track)) return <div className="au-none nt-none"><p>{s.track.name} has no sound yet.</p><PickSound k={s.track} /></div>; const all = s.project.tracks.filter((k) => k.inst?.length && !k.bus), to = s.track?.inst ? s.track : all.length === 1 ? all[0] : undefined; if (!to && all.length) return <PickTrack only="notes" say="Tap the track you want to play." />; if (!to) return <div className="au-none nt-none"><p>There is no instrument to play yet.</p><Pop tip="Pick a sound" wide className="ms-btn is-main" button="Pick a sound">{(shut) => <PresetList onPick={(x) => { shut(); b.cast(x); }} />}</Pop></div>;
  const drums = drumKeys(s, to.id), key = keyOf(s.project), sizes = s.compact ? 40 : 34, room = w - (s.compact ? 0 : 74), whites = Math.max(7, Math.floor(room / sizes));
  const keys: number[] = []; if (drums) keys.push(...Object.keys(drums).map(Number)); else for (let p = low, n = 0; n < whites && p < 128; p++) { keys.push(p); if (!isBlack(p)) n++; }
  const plays = (p: number) => { if (drums) return [p]; const q = fit ? pulled(key, p) : p; return stamped(key, q, stamp).filter((x) => x >= 0 && x < 128); };
  const press = (id: number, p: number, v: number) => { const was = held.current.get(id); if (was?.key === p) return; const out = plays(p); was?.out.forEach((x) => { if (!out.includes(x)) b.release(x); }); out.forEach((x) => { if (!was?.out.includes(x)) b.strike(x, v, to.id, id < 0); }); held.current.set(id, { key: p, out }); }, lift = (id: number) => { held.current.get(id)?.out.forEach((x) => b.release(x)); held.current.delete(id); };
  const at = (e: React.PointerEvent) => { const el = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>('[data-key]'); if (!el || !box.current?.contains(el)) return null; const r = el.getBoundingClientRect(); return { p: Number(el.dataset.key), v: clamp(0.35 + ((e.clientY - r.top) / r.height) * 0.65, 0.3, 1) }; };
  const hands = { onPointerDown: (e: React.PointerEvent) => { if (e.button) return; const x = at(e); if (!x) return; e.preventDefault(); press(e.pointerId, x.p, x.v); }, onPointerMove: (e: React.PointerEvent) => { if (!held.current.has(e.pointerId)) return; const x = at(e); if (x) press(e.pointerId, x.p, x.v); }, onPointerUp: (e: React.PointerEvent) => lift(e.pointerId), onPointerCancel: (e: React.PointerEvent) => lift(e.pointerId), onPointerLeave: (e: React.PointerEvent) => lift(e.pointerId) };
  const press1 = (p: number) => ({ onKeyDown: (e: React.KeyboardEvent) => { if (e.key !== 'Enter' || e.repeat) return; e.preventDefault(); press(-1, p, 0.8); }, onKeyUp: (e: React.KeyboardEvent) => { if (e.key === 'Enter') lift(-1); } });
  if (drums) { const cols = w > h * 2.6 ? 8 : 4, n = keys.length, rows = Math.ceil(n / cols); return <div ref={box} className="ky-pads" style={{ '--hue': to.hue, gridTemplateColumns: `repeat(${cols}, 1fr)` } as React.CSSProperties} {...hands}>{Array.from({ length: n }, (_, i) => { const p = keys[(rows - 1 - Math.floor(i / cols)) * cols + (i % cols)]; return p === undefined ? <i key={i} /> : <button key={p} type="button" data-key={p} className={cx(down.has(p) && 'is-lit')} {...press1(p)}>{drums[p]}</button>; })}</div>; }
  const W = room / keys.filter((p) => !isBlack(p)).length; let n = 0;
  const wheel = (name: string, v: number, min: number, onV: (v: number) => void, spring: boolean) => <div className="ky-wheel"><div role="slider" tabIndex={0} aria-label={name} aria-valuemin={min} aria-valuemax={1} aria-valuenow={v} style={{ '--p': (v - min) / (1 - min) } as React.CSSProperties} onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); }} onPointerMove={(e) => { if (!e.currentTarget.hasPointerCapture(e.pointerId)) return; const r = e.currentTarget.getBoundingClientRect(); onV(clamp(min + (1 - min) * (1 - (e.clientY - r.top) / r.height), min, 1)); }} onPointerUp={() => { if (spring) onV(0); }} onKeyDown={(e) => { const by = { ArrowUp: 0.1, ArrowDown: -0.1 }[e.key]; if (by) { e.preventDefault(); e.stopPropagation(); onV(clamp(v + by, min, 1)); } }} /><small>{name}</small></div>;
  return <div className="ky-all">{!s.compact && <div className="ky-wheels">{wheel('Bend', bend, -1, (v) => { setBend(v); b.wheel({ bend: v }); }, true)}{wheel('Mod', mod, 0, (v) => { setMod(v); b.wheel({ mod: v }); }, false)}</div>}
    <div ref={box} className="ky-keys" style={{ '--hue': to.hue } as React.CSSProperties} onWheel={(e) => { if (Math.abs(e.deltaY) > 20) set({ low: clamp(low + (e.deltaY > 0 ? -12 : 12), 0, 96) }); }} {...hands}>{keys.map((p) => { const dark = isBlack(p), x = dark ? n * W - W * 0.31 : n++ * W; return <button key={p} type="button" tabIndex={dark ? -1 : 0} data-key={p} aria-label={noteName(p)} className={cx(dark && 'is-black', down.has(p) && 'is-lit', !fits(key, p) && 'is-out')} style={{ left: x, width: dark ? W * 0.62 : W }} {...press1(p)}>{!dark && (p % 12 === 0 || W > 36) && <span>{noteName(p)}</span>}</button>; })}</div></div>;
};
