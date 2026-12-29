import React, { useContext, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { IconArrowDown, IconArrowUp, IconChevronDown, IconChevronRight, IconCopy, IconDots, IconGripVertical, IconPiano, IconPlus, IconPower, IconSearch, IconX } from '@tabler/icons-react';
import { HUE } from '../../app/ToolIcon';
import { getAudioContext } from '../../utils/audioCore';
import { cx, toast } from '../../ui';
import { Pick, clamp } from '../media/kit';
import { menu } from '../media/Ctx';
import { DialActs, DialFn, dialMenu, typedIn, typedStart } from '../media/dial';
import { Pop, type PaneProps } from '../media/panes';
import { deviceActs } from './menus';
import { deviceAt, find, glides, varied, type Spot } from './auto';
import { Moves } from './Automation';
import { BANDS, EFFECTS, KINDS, kept, newDevice, paramsOf, type Device, type Param } from './devices';
import { noisePrint } from './dsp';
import { unplayed, MASTER, type Ear, type Track } from './mixer';
import { GraphBody } from './Graph';
import { InstCard } from './Inst';
import { PickSound, PickTrack, playedWith } from './PickTrack';
import { aimed, cargo, carry, freqAt, freqTo, fromP, hearRack, hz, receive, say, setLastAim, sheet, tint, toP, useFrame, useStudio, type Aim } from './studio';
import { Select } from '../media/Select';
import { EFFECT_GRAPHS } from './synth/presets';

const ARC = 2 * Math.PI * 17, SWEEP = 0.75;

/** Turn it by dragging up and down. Shift is finer, a double click puts it back, and the number can be typed. */
export const Knob: React.FC<{ param: Param; value: number; onChange: (v: number) => void; small?: boolean; extra?: React.ReactNode }> = ({ param: q, value, onChange, small, extra }) => {
  const drag = useRef<{ x: number; y: number; p: number } | null>(null), ref = useRef<HTMLDivElement>(null), [typed, setTyped] = useState<string>(), p = toP(q, value), now = useRef({ p, onChange }); now.current = { p, onChange };
  const more = useContext(DialActs), fn = useContext(DialFn), two = q.min < 0 && !q.log, zero = two ? toP(q, 0) : 0, a = Math.min(p, zero), len = Math.abs(p - zero);
  useEffect(() => { const el = ref.current!, f = (e: WheelEvent) => { if (e.ctrlKey) return; e.preventDefault(); e.stopPropagation(); now.current.onChange(fromP(q, clamp(now.current.p - Math.sign(e.deltaY) * (q.digits === 0 && !q.log ? 1 / (q.max - q.min) : e.shiftKey ? 0.005 : 0.025), 0, 1))); }; el.addEventListener('wheel', f, { passive: false }); return () => el.removeEventListener('wheel', f); }, [q]);
  const done = () => { if (typed !== undefined) { if (typed !== typedStart(fn, say(q, value))) typedIn(fn, typed, () => { const k = /k/i.test(typed) ? 1000 : 1, v = parseFloat(typed.replace(',', '.')); if (Number.isFinite(v)) onChange(clamp((v * k) / (q.scale ?? 1), q.min, q.max)); }); setTyped(undefined); } };
  return (
    <div className={cx('au-knob', small && 'is-small')} {...dialMenu({ name: q.name, value, min: q.min, max: q.max, say: (v) => say(q, v), def: q.def, set: onChange, type: (el) => el.querySelector('input')?.focus() }, more)}>
      <span>{q.name}</span>{extra}
      <div ref={ref} role="slider" tabIndex={0} aria-label={q.name} aria-valuemin={q.min} aria-valuemax={q.max} aria-valuenow={value} aria-valuetext={say(q, value)}
        onPointerDown={(e) => { if (e.button) return; e.preventDefault(); e.currentTarget.focus(); e.currentTarget.setPointerCapture(e.pointerId); drag.current = { x: e.clientX, y: e.clientY, p }; }}
        onPointerMove={(e) => { const d = drag.current; if (!d) return; const next = clamp(d.p + (d.y - e.clientY + (e.pointerType === 'touch' ? e.clientX - d.x : 0)) / (e.shiftKey ? 1200 : 170), 0, 1); drag.current = { x: e.clientX, y: e.clientY, p: next }; onChange(fromP(q, next)); }}
        onPointerUp={() => { drag.current = null; }} onPointerCancel={() => { drag.current = null; }} onDoubleClick={() => onChange(q.def)}
        onKeyDown={(e) => { const by = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 }[e.key]; if (by) { e.preventDefault(); e.stopPropagation(); onChange(fromP(q, clamp(p + by * (q.digits === 0 && !q.log ? 1 / (q.max - q.min) : 0.02), 0, 1))); } }}>
        <svg viewBox="0 0 40 40" aria-hidden><g transform="rotate(135 20 20)"><circle cx="20" cy="20" r="17" strokeDasharray={`${ARC * SWEEP} ${ARC}`} /><circle className="is-on" cx="20" cy="20" r="17" strokeDasharray={`${Math.max(0.01, ARC * SWEEP * len)} ${ARC}`} strokeDashoffset={-ARC * SWEEP * a} /></g><g style={{ transform: `rotate(${-135 + p * 270}deg)`, transformOrigin: '20px 20px' }}><circle className="is-cap" cx="20" cy="20" r="12.5" /><rect x="18.6" y="9" width="2.8" height="8" rx="1.4" /></g></svg>
      </div>
      <input className={cx(fn?.text !== undefined && 'is-driven', !!typed && typed.startsWith('=') && 'is-formula')} title={fn?.text} aria-label={q.name} value={typed ?? say(q, value)} onFocus={(e) => { setTyped(typedStart(fn, say(q, value))); const el = e.currentTarget; requestAnimationFrame(() => el.select()); }} onChange={(e) => setTyped(e.target.value)} onBlur={done} onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }} />
    </div>
  );
};
const Control: React.FC<{ q: Param; v: number; on: (v: number) => void; at: Spot }> = ({ q, v, on, at }) => (q.options
  ? <label className="au-choice"><span>{q.name}</span><Select label={q.name} value={Math.round(v)} items={q.options.map((o, i) => [i, o] as const)} onChange={on} /></label>
  : q.still ? <Knob param={q} value={v} onChange={on} /> : <Moves at={at} q={q}>{(x, turn, extra) => <Knob param={q} value={x} onChange={turn} extra={extra} />}</Moves>);

/** Frequencies along the bottom of a picture. */
export function rule(g: CanvasRenderingContext2D, w: number, h: number, line: string, ink: string) { g.lineWidth = 1; g.font = '400 10px Lexend, sans-serif'; g.textAlign = 'center'; for (const f of [50, 100, 200, 500, 1000, 2000, 5000, 10000]) { const x = Math.round(freqTo(f) * w) + 0.5; g.strokeStyle = line; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h - 15); g.stroke(); g.fillStyle = ink; g.fillText(hz(f), x, h - 4); } }
/** How loud the sound is now at each spot from low to high, 0 to 1. */
export function heights(f: AnalyserNode, n: number, data: Uint8Array<ArrayBuffer>) { f.getByteFrequencyData(data); const k = f.fftSize / f.context.sampleRate, out = new Float32Array(n); for (let i = 0; i < n; i++) { const a = freqAt(i / n) * k, b = freqAt((i + 1) / n) * k, j = Math.floor(a), t = a - j; let v = (data[j] ?? 0) * (1 - t) + (data[j + 1] ?? 0) * t; for (let q = j + 1; q < b; q++) v = Math.max(v, data[q] ?? 0); out[i] = v / 255; } return out; }
/** The same as a filled hill. */
export function hill(g: CanvasRenderingContext2D, tap: Ear | undefined, w: number, h: number, data: Uint8Array<ArrayBuffer>) { if (!tap?.f) return; const l = heights(tap.f, Math.ceil(w / 2) + 1, data); g.beginPath(); g.moveTo(0, h); l.forEach((v, i) => g.lineTo(i * 2, h - v * h * 0.94)); g.lineTo(w, h); g.closePath(); g.fill(); return l; }

const probe: BiquadFilterNode[] = [];
/** The equaliser's picture: drag a dot for pitch and level, scroll on it for its width. The browser's shelves and cuts lack some controls, so those are not shown. */
const EqFace: React.FC<{ d: Device; at: Spot; tap?: Ear; set: (p: Record<string, number>, tag?: string) => void }> = ({ d, at: spot0, tap, set }) => {
  const ref = useRef<HTMLCanvasElement>(null), [at, setAt] = useState(2), drag = useRef(-1), data = useRef(new Uint8Array(4096)), now = useRef({ d, set }); now.current = { d, set }; const k = KINDS.eq, p = d.p, FOOT = 16;
  const y = (g: number, h: number) => ((24 - g) / 48) * (h - FOOT);
  const spot = (i: number, w: number, h: number) => { const flat = i === 0 || i === 6; return { x: freqTo(p[`f${i}`]) * w, y: y(flat ? 0 : p[`g${i}`], h) }; };
  useFrame(() => {
    const c = ref.current, s = sheet(c); if (!s || !c) return; const { g, w, h } = s, ink = tint(c, '--quiet'), hue = tint(c, '--hue'), text = tint(c, '--text'); rule(g, w, h, tint(c, '--grid'), ink); g.textAlign = 'left'; for (const v of [12, 0, -12]) { const Y = Math.round(y(v, h)) + 0.5; g.strokeStyle = tint(c, '--grid'); g.beginPath(); g.moveTo(0, Y); g.lineTo(w, Y); g.stroke(); g.fillStyle = ink; g.fillText(`${v > 0 ? '+' : ''}${v}`, 5, Y - 3); }
    g.save(); g.beginPath(); g.rect(0, 0, w, h - FOOT); g.clip(); g.fillStyle = hue; g.globalAlpha = 0.28; hill(g, tap, w, h - FOOT, data.current); g.globalAlpha = 1;
    const n = Math.max(2, Math.ceil(w / 2)), F = new Float32Array(n), M = new Float32Array(n), Q = new Float32Array(n), sum = new Float32Array(n); for (let i = 0; i < n; i++) F[i] = freqAt(i / (n - 1));
    if (!probe.length) BANDS.forEach((b) => { const f = getAudioContext().createBiquadFilter(); f.type = b.type; probe.push(f); });
    probe.forEach((f, i) => { f.frequency.value = Math.min(p[`f${i}`], f.frequency.maxValue); f.gain.value = p[`g${i}`]; f.Q.value = i === 0 || i === 6 ? 20 * Math.log10(p[`q${i}`]) : p[`q${i}`]; f.getFrequencyResponse(F, M, Q); for (let j = 0; j < n; j++) sum[j] += 20 * Math.log10(M[j] + 1e-9); });
    g.beginPath(); for (let i = 0; i < n; i++) { const Y = y(sum[i], h); if (i) g.lineTo((i / (n - 1)) * w, Y); else g.moveTo(0, Y); } g.strokeStyle = d.on ? text : ink; g.lineWidth = 2.5; g.lineJoin = 'round'; g.stroke(); g.lineTo(w, y(0, h)); g.lineTo(0, y(0, h)); g.closePath(); g.fillStyle = hue; g.globalAlpha = 0.22; g.fill(); g.globalAlpha = 1; g.restore();
    BANDS.forEach((b, i) => { const o = spot(i, w, h), X = clamp(o.x, 9, w - 9); g.beginPath(); g.arc(X, o.y, i === at ? 10 : 8, 0, 7); g.fillStyle = b.hue; g.fill(); if (i === at) { g.lineWidth = 2.5; g.strokeStyle = text; g.stroke(); } g.fillStyle = '#1f1f1f'; g.textAlign = 'center'; g.font = '500 10.5px Lexend, sans-serif'; g.fillText(String(i + 1), X, o.y + 4); });
  });
  const near = (e: { clientX: number; clientY: number }) => { const r = ref.current!.getBoundingClientRect(); let best = -1, gap = 26; for (let i = 0; i < 7; i++) { const o = spot(i, r.width, r.height), v = Math.hypot(clamp(o.x, 9, r.width - 9) - e.clientX + r.left, o.y - e.clientY + r.top); if (v < gap) { gap = v; best = i; } } return best; };
  useEffect(() => { const c = ref.current!, f = (e: WheelEvent) => { const i = near(e); if (i < 0 || i === 1 || i === 5) return; e.preventDefault(); e.stopPropagation(); const v = now.current.d.p[`q${i}`]; now.current.set({ [`q${i}`]: clamp(v * Math.exp(-e.deltaY / 500), 0.2, 18) }, `q${i}`); }; c.addEventListener('wheel', f, { passive: false }); return () => c.removeEventListener('wheel', f); });
  return (
    <div className="au-eq">
      <canvas ref={ref} aria-label="Equaliser curve" onPointerDown={(e) => { if (e.button) return; const i = near(e); if (i < 0) return; e.preventDefault(); setAt(i); drag.current = i; e.currentTarget.setPointerCapture(e.pointerId); }}
        onPointerMove={(e) => { const i = drag.current; if (i < 0) return; const r = e.currentTarget.getBoundingClientRect(), f = clamp(freqAt((e.clientX - r.left) / r.width), 20, 20000), v = clamp(24 - ((e.clientY - r.top) / (r.height - FOOT)) * 48, -24, 24); set(i === 0 || i === 6 ? { [`f${i}`]: f } : { [`f${i}`]: f, [`g${i}`]: Math.abs(v) < 0.4 ? 0 : v }, `band${i}`); }}
        onPointerUp={() => { drag.current = -1; }} onPointerCancel={() => { drag.current = -1; }} onDoubleClick={(e) => { const i = near(e); if (i >= 0) set({ [`g${i}`]: 0, [`f${i}`]: BANDS[i].f, [`q${i}`]: k.params[i * 3 + 2].def }); }} />
      <div className="au-knobs" style={{ '--hue': BANDS[at].hue } as React.CSSProperties}><b className="au-band">{['Low cut', 'Low shelf', 'Bell', 'Bell', 'Bell', 'High shelf', 'High cut'][at]}</b>{k.params.slice(at * 3, at * 3 + 3).filter((q) => !(q.id[0] === 'g' ? at === 0 || at === 6 : q.id[0] === 'q' && (at === 1 || at === 5))).map((q) => <Moves key={q.id} at={spot0} q={q}>{(v, on, extra) => <Knob param={q} value={v} onChange={on} extra={extra} />}</Moves>)}</div>
    </div>
  );
};

const Plot: React.FC<{ d: Device }> = ({ d }) => {
  const ref = useRef<HTMLCanvasElement>(null), s = useStudio(), k = KINDS[d.kind], held = useRef(0);
  useFrame(() => {
    const c = ref.current, o = sheet(c); if (!o || !c) return; const { g, w, h } = o, hue = tint(c, '--hue'), grid = tint(c, '--grid'), unit = s.player.rig?.units.get(d.id); g.lineWidth = 1; g.strokeStyle = grid; for (const q of [0.25, 0.5, 0.75]) { g.beginPath(); g.moveTo(Math.round(w * q) + 0.5, 0); g.lineTo(Math.round(w * q) + 0.5, h); g.moveTo(0, Math.round(h * q) + 0.5); g.lineTo(w, Math.round(h * q) + 0.5); g.stroke(); }
    if (k.plot) { g.beginPath(); for (let x = 0; x <= w; x++) { const Y = h - clamp(k.plot(x / w, d.p), 0, 1) * (h - 6) - 3; if (x) g.lineTo(x, Y); else g.moveTo(x, Y); } g.strokeStyle = hue; g.lineWidth = 2.5; g.lineJoin = 'round'; g.stroke(); g.lineTo(w, h); g.lineTo(0, h); g.closePath(); g.fillStyle = hue; g.globalAlpha = 0.2; g.fill(); g.globalAlpha = 1; }
    if (unit?.guts.meter) { const gr = s.playing ? unit.gr : 0; held.current += (gr - held.current) * 0.3; const H = clamp(-held.current / 24, 0, 1) * h; g.fillStyle = tint(c, '--rail'); g.fillRect(w - 9, 0, 9, h); g.fillStyle = HUE.yellow; g.fillRect(w - 9, 0, 9, H); if (held.current < -0.2) { g.fillStyle = tint(c, '--text'); g.font = '500 11px Lexend, sans-serif'; g.textAlign = 'right'; g.fillText(`${held.current.toFixed(1)} dB`, w - 14, 14); } }
  });
  return k.plot || k.group === 'Level' || d.kind === 'deess' ? <canvas ref={ref} className="au-plot" aria-hidden /> : null;
};

const Learn: React.FC<{ d: Device; home: string }> = ({ d, home }) => {
  const s = useStudio(), c = s.clip, r = s.range;
  return <div className="au-learn"><button type="button" className={cx('ms-btn', d.data && 'is-main')} disabled={!c || !r} onClick={() => { const at = (t: number) => clamp(t - c!.start + c!.from, 0, c!.buffer.duration), data = noisePrint(c!.buffer, at(r!.a), at(r!.b)); if (!data) { toast('Mark a longer piece of noise', 'bad'); return; } s.setFx(home, (l) => l.map((x) => (x.id === d.id ? { ...x, data } : x))); toast('Noise learnt', 'ok'); }}>{d.data ? 'Learn again' : 'Learn from selection'}</button><small>{d.data ? 'Using the learnt noise' : 'Mark a stretch of only noise, or leave it to follow the noise by itself'}</small></div>;
};

/** The list of everything a rack can hold. */
export const DeviceMenu: React.FC<{ onPick: (kind: string) => void }> = ({ onPick }) => {
  const [find, setFind] = useState(''), hit = Object.entries(EFFECTS).filter(([, k]) => `${k.name} ${k.about}`.toLowerCase().includes(find.trim().toLowerCase()));
  return <><label className="au-find"><IconSearch size={16} /><input value={find} autoFocus={matchMedia('(pointer: fine)').matches} placeholder="Search plugins" aria-label="Search plugins" onChange={(e) => setFind(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && hit[0]) onPick(hit[0][0]); }} /></label>
    <div className="pn-kinds">{[...new Set(hit.map(([, k]) => k.group))].map((g) => <div key={g}><h4>{g}</h4>{hit.filter(([, k]) => k.group === g).map(([id, k]) => <button key={id} type="button" style={{ '--hue': k.hue } as React.CSSProperties} onClick={() => onPick(id)}><i className="au-dot" />{k.name}</button>)}</div>)}{!hit.length && <p className="ms-note">No plugin matches</p>}</div></>;
};

/** What dragging does, without dragging: order, copies, and other racks. */
const CardMenu: React.FC<{ d: Device; home: string; at: number; close: () => void }> = ({ d, home, at, close }) => {
  const s = useStudio(), [copy, setCopy] = useState(false), rack = home === MASTER ? s.project.master.fx : [...s.project.tracks, ...s.project.tracks.flatMap((k) => k.clips)].find((x) => x.id === home)?.fx ?? [];
  const send = (to: string, n?: number, dup = copy) => { close(); if (dup && to === home) { s.addDevice({ ...d, id: Math.random().toString(36).slice(2, 10) }, home, at + 1); return; } cargo.now = { type: 'move', home, id: d.id }; receive(s, to, n, dup); };
  const homes = [...(s.clip ? [{ id: s.clip.id, name: `Clip: ${s.clip.name}`, hue: s.track?.hue }] : []), ...s.project.tracks, { id: MASTER, name: 'Master', hue: undefined }].filter((x) => x.id !== home);
  return <>
    <button type="button" disabled={at < 1} onClick={() => send(home, at - 1, false)}><IconArrowUp size={17} />Earlier</button><button type="button" disabled={at >= rack.length - 1} onClick={() => send(home, at + 2, false)}><IconArrowDown size={17} />Later</button><button type="button" onClick={() => send(home, undefined, true)}><IconCopy size={17} />Duplicate</button>
    <div className="au-send"><Pick label="Send" value={copy ? 'copy' : 'move'} items={[{ value: 'move', label: 'Move to' }, { value: 'copy', label: 'Copy to' }]} onChange={(v) => setCopy(v === 'copy')} /></div>
    {homes.map((x) => <button key={x.id} type="button" onClick={() => send(x.id)}><i className="au-dot" style={{ '--hue': x.hue ?? 'var(--text)' } as React.CSSProperties} />{x.name}</button>)}
  </>;
};

/** A plugin with its knobs where they are right now. */
function useMoved(d: Device, at: Spot): Device { const s = useStudio(), on = varied(d); useSyncExternalStore(on ? s.player.clock.sub : idle, () => (on ? s.player.clock.t : 0)); if (!on) return d; const f = find(s.project, at); return f ? deviceAt(d, clamp(s.player.clock.t, f.from, f.to) - f.by) : d; }
const idle = () => () => undefined;
const Card: React.FC<{ d: Device; home: string; at: number; tap?: Ear; shut: boolean; onShut?: () => void; row: boolean; w: number; h: number }> = ({ d: raw, home, at, tap, shut, onShut, row, w, h }) => {
  const s = useStudio(), k = KINDS[raw.kind], at0: Spot = { home, dev: raw.id }, d = useMoved(raw, at0), [edge, setEdge] = useState(0);
  const put = (p: Partial<Device>, tag?: string) => s.setFx(home, (l) => l.map((x) => (x.id === d.id ? { ...x, ...p } : x)), tag), set = (p: Record<string, number>, tag?: string) => { const steady = (id: string) => { const q = k.params.find((x) => x.id === id); return !q || !glides(q); }, l = Object.entries(p); if (l.every(([id]) => !steady(id))) s.turn(at0, p, tag); else put({ p: { ...raw.p, ...p } }, tag && `${d.id}${tag}`); };
  const nodes = d.kind === 'patch', shown = k.params.filter((q) => !q.slot);
  const preset = useMemo(() => Object.entries(k.presets).find(([, v]) => { const f = paramsOf(d.kind, v); return k.params.every((q) => q.slot || Math.abs(f[q.id] - raw.p[q.id]) < 1e-6); })?.[0], [k, raw.kind, raw.p]);
  return (
    <article data-dev={d.id} className={cx('au-dev', !d.on && 'is-off', shut && 'is-shut', d.kind === 'eq' && 'is-eq', edge < 0 && 'is-before', edge > 0 && 'is-after')} style={{ '--hue': k.hue, width: nodes && row ? w : row && d.kind !== 'eq' ? Math.max(270, Math.ceil(k.params.filter((q) => !q.slot).length / 2) * 70 + 34) : undefined } as React.CSSProperties}
      {...menu(() => deviceActs(s, home, raw), k.name)}
      onDragOver={(e) => { e.preventDefault(); const r = e.currentTarget.getBoundingClientRect(); setEdge((row ? e.clientX - r.left < r.width / 2 : e.clientY - r.top < r.height / 2) ? -1 : 1); }} onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setEdge(0); }} onDrop={(e) => { e.preventDefault(); e.stopPropagation(); receive(s, home, at + (edge > 0 ? 1 : 0), e.ctrlKey); setEdge(0); }}>
      <header {...carry({ type: 'move', home, id: d.id }, k.name)}>
        <button type="button" className="au-power" aria-pressed={d.on} aria-label={d.on ? 'Bypass' : 'Turn on'} data-tip={d.on ? 'Bypass' : 'Turn on'} onClick={() => put({ on: !d.on })}><IconPower size={15} stroke={2.8} /></button>
        <b>{nodes ? raw.own?.from ?? k.name : k.name}</b><IconGripVertical size={15} className="au-grip" />
        <Pop tip="Presets" className="au-preset" button={<><span>{preset ?? 'Preset'}</span><IconChevronDown size={12} stroke={2.6} /></>}>{(close) => <><button type="button" onClick={() => { close(); put({ p: paramsOf(d.kind, kept(raw)), ...(nodes && { own: undefined }) }); }}>Default</button>{nodes && EFFECT_GRAPHS.map((x) => <button key={x.name} type="button" onClick={() => { close(); put({ p: paramsOf('patch', { ...kept(raw), ...x.p }), own: x.own, keys: undefined, fns: undefined }); }}>{x.name}</button>)}{Object.entries(k.presets).map(([n, v]) => <button key={n} type="button" onClick={() => { close(); put({ p: paramsOf(d.kind, { ...kept(raw), ...v }) }); }}>{n}</button>)}</>}</Pop>
        <Pop tip="Move or copy" className="au-more" button={<IconDots size={16} />}>{(close) => <CardMenu d={d} home={home} at={at} close={close} />}</Pop>
        {!row && onShut && <button type="button" className="au-fold" aria-label={shut ? 'Open' : 'Fold'} aria-expanded={!shut} onClick={onShut}><IconChevronDown size={16} stroke={2.4} /></button>}
        <button type="button" className="au-fold" aria-label={`Remove ${k.name}`} onClick={() => s.setFx(home, (l) => l.filter((x) => x.id !== d.id))}><IconX size={15} stroke={2.6} /></button>
      </header>
      {!shut && nodes && <GraphBody d={raw} home={home} w={w} h={h} opt={{}} set={() => undefined} />}
      {!shut && !nodes && (d.kind === 'eq' ? <EqFace d={d} at={at0} tap={tap} set={set} /> : <div className="au-face"><Plot d={d} />{d.kind === 'denoise' && <Learn d={d} home={home} />}<div className="au-knobs">{shown.map((q) => <Control key={q.id} at={at0} q={q} v={d.p[q.id]} on={(v) => set({ [q.id]: v }, q.id)} />)}</div></div>)}
    </article>
  );
};

const played = (s: ReturnType<typeof useStudio>, aim: Aim) => (aim === 'track' && s.band && s.track?.inst?.length && !s.track.bus ? s.track : undefined);
export const RackHead: React.FC<PaneProps> = (p) => {
  const { opt, set } = p, s = useStudio(), aim = (opt.aim as Aim) ?? 'track', a = aimed(s, aim), tracks = s.project.tracks;
  return <><Pick label="Plugins on" value={aim} items={[...(aim === 'clip' || (s.clip && !s.clip.notes) || !s.band ? [{ value: 'clip', label: 'Clip' }] : []), { value: 'track', label: 'Track' }, { value: 'master', label: 'Master' }]} onChange={(v) => set({ aim: v })} />
    {a && aim === 'clip' && <span className="au-aim"><i style={{ background: a.hue }} />{a.name}</span>}
    {aim === 'track' && tracks.length > 0 && <Pop tip="Choose a track" className="au-aim" button={<>{a && <i style={{ background: a.hue }} />}<span>{a?.name ?? 'Choose a track'}</span><IconChevronDown size={12} stroke={2.6} /></>}>{(shut) => tracks.map((k) => <button key={k.id} type="button" onClick={() => { shut(); s.pick(k.id, k.inst?.length ? '' : k.clips[0]?.id ?? ''); }}><i className="au-dot" style={{ '--hue': k.hue } as React.CSSProperties} />{k.name}{!!k.inst?.length && <kbd>{playedWith(k)}</kbd>}</button>)}</Pop>}</>;
};
/** Plugins one after another, top to bottom or, in a wide panel, left to right. An instrument comes first, because everything after it changes its sound. */
export const RackBody: React.FC<PaneProps> = (p) => {
  const { opt, set, w, h } = p, s = useStudio(), aim = (opt.aim as Aim) ?? 'track', a = aimed(s, aim), row = w > 620 && h < 430 && !s.compact, shut = (opt.shut as string[]) ?? [], k = played(s, aim), high = s.compact ? h - (k ? 46 : 50) : row ? h - 60 : clamp(h - 118, 250, 620);
  useEffect(() => setLastAim(aim), [aim]);
  const box = useRef<HTMLDivElement>(null), to = useRef({ set, shut }); to.current = { set, shut };
  useEffect(() => hearRack(({ aim: x, dev }) => { to.current.set({ aim: x, dev, node: undefined, shut: to.current.shut.filter((i) => i !== dev) }); setTimeout(() => box.current?.querySelector(`[data-dev="${dev}"]`)?.scrollIntoView({ block: 'start', inline: 'start', behavior: 'smooth' }), 60); }), []);
  if (!a) return aim === 'clip' ? <p className="au-none">Select a clip to see its plugins.</p> : s.project.tracks.length ? <PickTrack say="Tap a track to see its instrument and effects." /> : <p className="au-none">Select a track to see its plugins.</p>;
  const effect = (d: Device, i: number, fold = true) => KINDS[d.kind] && <Card key={d.id} d={d} home={a.home} at={i} tap={a.tap} row={row} shut={fold && !row && shut.includes(d.id)} w={row ? Math.min(960, Math.max(430, w * 0.64)) : w} h={s.compact && k ? high - 46 : high} onShut={fold ? () => set({ shut: shut.includes(d.id) ? shut.filter((x) => x !== d.id) : [...shut, d.id] }) : undefined} />;
  const add = (close: () => void) => <DeviceMenu onPick={(kind) => { close(); const d = newDevice(kind); s.addDevice(d, a.home); set({ dev: d.id }); }} />, drop = { onPointerDownCapture: () => setLastAim(aim), onDragOver: (e: React.DragEvent) => e.preventDefault(), onDrop: (e: React.DragEvent) => { e.preventDefault(); receive(s, a.home, undefined, e.ctrlKey); } };
  // On a phone the chain is a row of names, and the one that is picked is open under it.
  if (k && s.compact) {
    const l = [...k.inst!, ...a.fx].filter((d) => KINDS[d.kind]), on = l.find((d) => d.id === opt.dev) ?? l[0], inst = k.inst!.includes(on);
    const link = (d: Device) => <button key={d.id} type="button" className={cx('au-link', !d.on && 'is-off')} aria-pressed={d === on} style={{ '--hue': KINDS[d.kind].hue } as React.CSSProperties} onClick={() => set({ dev: d.id, node: undefined })}>{k.inst!.includes(d) ? <IconPiano size={15} /> : <i className="au-dot" />}{d.own?.from ?? KINDS[d.kind].name}</button>, more = <Pop tip="Add an effect" wide className="au-link-new" button={<><IconPlus size={15} />Effect</>}>{add}</Pop>;
    return <div ref={box} className="au-chain" {...drop}>{inst ? <InstCard d={on} k={k} w={w} h={high} opt={opt} set={set} rest={<div className="au-links" role="group" aria-label={`Effects of ${k.name}`}>{l.filter((d) => d !== on).map((d) => <React.Fragment key={d.id}><IconChevronRight size={13} />{link(d)}</React.Fragment>)}<IconChevronRight size={13} />{more}</div>} /> : <><div className="au-links is-row" role="group" aria-label={`Plugins of ${k.name}`}>{l.map((d, i) => <React.Fragment key={d.id}>{i > 0 && <IconChevronRight size={13} />}{link(d)}</React.Fragment>)}{more}</div><div className="au-one" data-guard="off">{effect(on, a.fx.indexOf(on), false)}</div></>}</div>;
  }
  return (
    <div ref={box} className={cx('au-rack', row && 'is-row', k && 'has-inst')} {...drop}>
      {aim === 'track' && s.band && unplayed(s.track) && <PickSound k={s.track} className="au-add is-inst"><IconPiano size={18} />Add an instrument</PickSound>}
      {k?.inst!.map((d) => <InstCard key={d.id} d={d} k={k} w={row ? Math.min(1100, Math.max(430, w * 0.7)) : w - 12} h={high} opt={opt} set={set} shut={!row && shut.includes(d.id)} onShut={row ? undefined : () => set({ shut: shut.includes(d.id) ? shut.filter((x) => x !== d.id) : [...shut, d.id] })} />)}
      {a.fx.map((d, i) => effect(d, i))}
      <Pop tip="Add plugin" wide className="au-add" button={<><IconPlus size={18} />{a.fx.length ? 'Add plugin' : k || (aim === 'track' && s.band && unplayed(s.track)) ? 'Add an effect' : 'Add the first plugin'}</>}>{add}</Pop>
    </div>
  );
};
